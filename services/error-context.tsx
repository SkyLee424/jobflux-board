// Error Provider Context for React components
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { UserFriendlyError } from "./api";
import { ErrorState, ErrorAction, ErrorManager } from "./error-handling";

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
