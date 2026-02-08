// Unit tests for ErrorProvider Context
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, renderHook, act, waitFor } from "@testing-library/react";
import React from "react";
import { ErrorProvider, useErrorContext } from "@shared/contexts/error-context";
import {
  ErrorManager,
  NotificationSystem,
  Router,
} from "@shared/services/error-handling";
import { UserFriendlyError } from "@shared/services/api";

// Mock NotificationSystem
const createMockNotificationSystem = (): NotificationSystem => ({
  showMessage: vi.fn().mockReturnValue("msg-1"),
  showNotification: vi.fn().mockReturnValue("notif-1"),
  showRetryPrompt: vi.fn().mockReturnValue("retry-1"),
  hideMessage: vi.fn(),
  hideNotification: vi.fn(),
});

// Mock Router
const createMockRouter = (): Router => ({
  push: vi.fn(),
  replace: vi.fn(),
  getCurrentPath: vi.fn().mockReturnValue("/current"),
  saveCurrentPath: vi.fn(),
  getRedirectPath: vi.fn().mockReturnValue(null),
  clearRedirectPath: vi.fn(),
});

describe("ErrorProvider", () => {
  let mockNotificationSystem: NotificationSystem;
  let mockRouter: Router;
  let errorManager: ErrorManager;

  beforeEach(() => {
    mockNotificationSystem = createMockNotificationSystem();
    mockRouter = createMockRouter();
    errorManager = new ErrorManager(mockRouter, mockNotificationSystem);
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("should provide error context to children", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    expect(result.current).toBeDefined();
    expect(result.current.errors).toEqual([]);
    expect(typeof result.current.addError).toBe("function");
    expect(typeof result.current.removeError).toBe("function");
    expect(typeof result.current.clearErrors).toBe("function");
    expect(typeof result.current.handleError).toBe("function");
  });

  it("should throw error when useErrorContext is used outside provider", () => {
    // Suppress console.error for this test
    const consoleError = console.error;
    console.error = vi.fn();

    expect(() => {
      renderHook(() => useErrorContext());
    }).toThrow("useErrorContext must be used within ErrorProvider");

    console.error = consoleError;
  });

  it("should add error to state", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const testError: UserFriendlyError = {
      code: 30001,
      message: "Test error message",
      action: "SHOW_MESSAGE",
      requestId: "req-123",
    };

    act(() => {
      const errorId = result.current.addError(testError, "test-source");
      expect(errorId).toBeDefined();
      expect(errorId).toMatch(/^error_/);
    });

    expect(result.current.errors).toHaveLength(1);
    expect(result.current.errors[0].code).toBe(30001);
    expect(result.current.errors[0].message).toBe("Test error message");
    expect(result.current.errors[0].source).toBe("test-source");
  });

  it("should remove error from state", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const testError: UserFriendlyError = {
      code: 30001,
      message: "Test error",
      action: "SHOW_MESSAGE",
    };

    let errorId: string;
    act(() => {
      errorId = result.current.addError(testError);
    });

    expect(result.current.errors).toHaveLength(1);

    act(() => {
      result.current.removeError(errorId);
    });

    expect(result.current.errors).toHaveLength(0);
  });

  it("should clear all errors", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const error1: UserFriendlyError = {
      code: 30001,
      message: "Error 1",
      action: "SHOW_MESSAGE",
    };

    const error2: UserFriendlyError = {
      code: 30002,
      message: "Error 2",
      action: "SHOW_MESSAGE",
    };

    act(() => {
      result.current.addError(error1, "source-1");
      result.current.addError(error2, "source-2");
    });

    expect(result.current.errors).toHaveLength(2);

    act(() => {
      result.current.clearErrors();
    });

    expect(result.current.errors).toHaveLength(0);
  });

  it("should clear errors from specific source", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const error1: UserFriendlyError = {
      code: 30001,
      message: "Error 1",
      action: "SHOW_MESSAGE",
    };

    const error2: UserFriendlyError = {
      code: 30002,
      message: "Error 2",
      action: "SHOW_MESSAGE",
    };

    act(() => {
      result.current.addError(error1, "source-1");
      result.current.addError(error2, "source-2");
    });

    expect(result.current.errors).toHaveLength(2);

    act(() => {
      result.current.clearErrors("source-1");
    });

    expect(result.current.errors).toHaveLength(1);
    expect(result.current.errors[0].source).toBe("source-2");
  });

  it("should handle error and execute action", async () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const testError: UserFriendlyError = {
      code: 30001,
      message: "Test error",
      action: "SHOW_MESSAGE",
    };

    await act(async () => {
      await result.current.handleError(testError, "test-source");
    });

    expect(result.current.errors).toHaveLength(1);
    expect(mockNotificationSystem.showMessage).toHaveBeenCalledWith(
      "Test error",
      "warning", // User errors (3xxxx) use warning type
      expect.objectContaining({
        duration: 5000,
        closable: true,
        position: "top", // User errors display at top
      }),
    );
  });

  it("should auto-remove SHOW_MESSAGE errors after timeout", async () => {
    vi.useFakeTimers();

    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const testError: UserFriendlyError = {
      code: 30001,
      message: "Test error",
      action: "SHOW_MESSAGE",
    };

    await act(async () => {
      await result.current.handleError(testError);
    });

    expect(result.current.errors).toHaveLength(1);

    // Fast-forward time by 5 seconds
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current.errors).toHaveLength(0);

    vi.useRealTimers();
  });

  it("should set retryable flag based on action", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const retryError: UserFriendlyError = {
      code: 10001,
      message: "System error",
      action: "RETRY",
    };

    const messageError: UserFriendlyError = {
      code: 30001,
      message: "User error",
      action: "SHOW_MESSAGE",
    };

    act(() => {
      result.current.addError(retryError);
      result.current.addError(messageError);
    });

    expect(result.current.errors[0].retryable).toBe(true);
    expect(result.current.errors[1].retryable).toBe(false);
  });

  it("should handle multiple errors independently", () => {
    const { result } = renderHook(() => useErrorContext(), {
      wrapper: ({ children }) => (
        <ErrorProvider errorManager={errorManager}>{children}</ErrorProvider>
      ),
    });

    const error1: UserFriendlyError = {
      code: 30001,
      message: "Error 1",
      action: "SHOW_MESSAGE",
    };

    const error2: UserFriendlyError = {
      code: 30002,
      message: "Error 2",
      action: "SHOW_MESSAGE",
    };

    let errorId1: string;
    let errorId2: string;

    act(() => {
      errorId1 = result.current.addError(error1, "source-1");
      errorId2 = result.current.addError(error2, "source-2");
    });

    expect(result.current.errors).toHaveLength(2);

    // Remove only first error
    act(() => {
      result.current.removeError(errorId1);
    });

    expect(result.current.errors).toHaveLength(1);
    expect(result.current.errors[0].message).toBe("Error 2");
  });
});
