// Error Provider Context for React components
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { UserFriendlyError } from "@shared/services/api";
import {
  ErrorState,
  ErrorAction,
  ErrorManager,
} from "@shared/services/error-handling";

// Error context value interface
export interface ErrorContextValue {
  errors: ErrorState[];
  addError: (error: UserFriendlyError, source?: string) => string;
  removeError: (errorId: string) => void;
  clearErrors: (source?: string) => void;
  handleError: (error: UserFriendlyError, source?: string) => Promise<void>;
}

// Create context
const ErrorContext = createContext<ErrorContextValue | null>(null);

// Error Provider props
interface ErrorProviderProps {
  children: React.ReactNode;
  errorManager: ErrorManager;
}

// Generate unique error ID
const generateErrorId = (): string => {
  return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Error Provider component
export const ErrorProvider: React.FC<ErrorProviderProps> = ({
  children,
  errorManager,
}) => {
  const [errors, setErrors] = useState<ErrorState[]>([]);

  // Add error to state
  const addError = useCallback(
    (error: UserFriendlyError, source?: string): string => {
      const errorId = generateErrorId();
      const errorState: ErrorState = {
        id: errorId,
        code: error.code,
        message: error.message,
        action: error.action as ErrorAction,
        requestId: error.requestId,
        timestamp: Date.now(),
        source,
        retryCount: 0,
        maxRetries: 3,
        retryable: error.action === "RETRY",
      };

      setErrors((prev) => [...prev, errorState]);
      return errorId;
    },
    [],
  );

  // Remove error from state
  const removeError = useCallback((errorId: string): void => {
    setErrors((prev) => prev.filter((err) => err.id !== errorId));
  }, []);

  // Clear all errors or errors from specific source
  const clearErrors = useCallback((source?: string): void => {
    if (source) {
      setErrors((prev) => prev.filter((err) => err.source !== source));
    } else {
      setErrors([]);
    }
  }, []);

  // Handle error - add to state and execute action
  const handleError = useCallback(
    async (error: UserFriendlyError, source?: string): Promise<void> => {
      // Add error to state
      const errorId = addError(error, source);

      // Execute error action through ErrorManager
      try {
        await errorManager.executeAction(error, source);
      } catch (e) {
        console.error("Failed to execute error action:", e);
      }

      // Auto-remove error after timeout for certain actions
      if (error.action === "SHOW_MESSAGE") {
        setTimeout(() => {
          removeError(errorId);
        }, 5000);
      }
    },
    [addError, removeError, errorManager],
  );

  // Context value
  const value: ErrorContextValue = {
    errors,
    addError,
    removeError,
    clearErrors,
    handleError,
  };

  return (
    <ErrorContext.Provider value={value}>{children}</ErrorContext.Provider>
  );
};

// Custom hook to use error context
export const useErrorContext = (): ErrorContextValue => {
  const context = useContext(ErrorContext);
  if (!context) {
    throw new Error("useErrorContext must be used within ErrorProvider");
  }
  return context;
};

// useErrorHandler return type
export interface UseErrorHandlerReturn {
  handleError: (
    error: Error | UserFriendlyError,
    source?: string,
  ) => Promise<void>;
  clearErrors: (source?: string) => void;
  errors: ErrorState[];
  isLoading: boolean;
}

// Custom hook for component-level error handling
export const useErrorHandler = (source?: string): UseErrorHandlerReturn => {
  const context = useErrorContext();
  const [isLoading, setIsLoading] = useState(false);

  // Filter errors by source if provided
  const errors = source
    ? context.errors.filter((err) => err.source === source)
    : context.errors;

  // Handle error with loading state
  const handleError = useCallback(
    async (error: Error | UserFriendlyError, errorSource?: string) => {
      setIsLoading(true);
      try {
        // Determine the actual source to use
        const actualSource = errorSource || source;

        // Check if error is UserFriendlyError
        const isUserFriendlyError = (err: any): err is UserFriendlyError => {
          return (
            err &&
            typeof err.code === "number" &&
            typeof err.message === "string" &&
            typeof err.action === "string"
          );
        };

        if (isUserFriendlyError(error)) {
          // Handle UserFriendlyError directly
          await context.handleError(error, actualSource);
        } else {
          // Convert generic Error to UserFriendlyError
          const userFriendlyError: UserFriendlyError = {
            code: 10001, // Generic system error code
            message: error.message || "发生未知错误",
            action: "SHOW_MESSAGE",
          };
          await context.handleError(userFriendlyError, actualSource);
        }
      } catch (e) {
        console.error("Failed to handle error:", e);
      } finally {
        setIsLoading(false);
      }
    },
    [context, source],
  );

  // Clear errors for this source
  const clearErrorsForSource = useCallback(
    (errorSource?: string) => {
      const actualSource = errorSource || source;
      context.clearErrors(actualSource);
    },
    [context, source],
  );

  // Cleanup errors when component unmounts
  useEffect(() => {
    return () => {
      if (source) {
        context.clearErrors(source);
      }
    };
  }, [source, context]);

  return {
    handleError,
    clearErrors: clearErrorsForSource,
    errors,
    isLoading,
  };
};
