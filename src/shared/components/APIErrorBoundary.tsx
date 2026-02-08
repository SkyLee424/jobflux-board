// API Error Boundary component for catching and handling React errors
import React, { Component, ErrorInfo, ReactNode } from "react";
import { ErrorManager } from "@shared/services/error-handling";

// Error boundary state
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// Error boundary props
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  errorManager?: ErrorManager;
}

// Default fallback component
const DefaultErrorFallback: React.FC<{
  error: Error;
  resetError: () => void;
}> = ({ error, resetError }) => {
  return (
    <div
      style={{
        padding: "20px",
        margin: "20px",
        border: "1px solid #f5c6cb",
        borderRadius: "4px",
        backgroundColor: "#f8d7da",
        color: "#721c24",
      }}
    >
      <h2 style={{ marginTop: 0 }}>应用遇到错误</h2>
      <p>{error.message}</p>
      <button
        onClick={resetError}
        style={{
          padding: "8px 16px",
          backgroundColor: "#721c24",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        重试
      </button>
    </div>
  );
};

// API Error Boundary class component
export class APIErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  // Catch errors in child components
  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  // Handle error after catching
  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Store error info in state
    this.setState({
      errorInfo,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Integrate with ErrorManager if available
    const errorManager = this.props.errorManager || ErrorManager.getInstance();
    if (errorManager) {
      errorManager.handleBoundaryError(error, errorInfo);
    } else {
      // Fallback logging if no error manager
      console.error("Error boundary caught error:", error, errorInfo);
    }
  }

  // Reset error state
  resetError = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback or default
      const FallbackComponent = this.props.fallback || DefaultErrorFallback;

      return (
        <FallbackComponent
          error={this.state.error}
          resetError={this.resetError}
        />
      );
    }

    // Render children normally
    return this.props.children;
  }
}
