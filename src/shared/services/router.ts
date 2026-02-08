/**
 * Router interface for handling page navigation and path management
 * Used primarily for authentication redirect flows
 */

export interface Router {
    push(path: string, state?: any): void;
    replace(path: string, state?: any): void;
    getCurrentPath(): string;
    saveCurrentPath(): void;
    getRedirectPath(): string | null;
    clearRedirectPath(): void;
}
