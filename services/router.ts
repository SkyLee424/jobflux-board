// Router implementation for error handling navigation
import { Router } from './error-handling';

// Storage key for redirect path
const REDIRECT_PATH_KEY = 'error_redirect_path';

// Basic router implementation using browser history API
export class BrowserRouter implements Router {
    push(path: string, state?: any): void {
        window.history.pushState(state || {}, '', path);
        // Trigger popstate event for React Router or other listeners
        window.dispatchEvent(new PopStateEvent('popstate', { state }));
    }

    replace(path: string, state?: any): void {
        window.history.replaceState(state || {}, '', path);
        // Trigger popstate event
        window.dispatchEvent(new PopStateEvent('popstate', { state }));
    }

    getCurrentPath(): string {
        return window.location.pathname;
    }

    saveCurrentPath(): void {
        const currentPath = this.getCurrentPath();
        try {
            localStorage.setItem(REDIRECT_PATH_KEY, currentPath);
        } catch (e) {
            console.error('Failed to save redirect path:', e);
        }
    }

    getRedirectPath(): string | null {
        try {
            return localStorage.getItem(REDIRECT_PATH_KEY);
        } catch (e) {
            console.error('Failed to get redirect path:', e);
            return null;
        }
    }

    clearRedirectPath(): void {
        try {
            localStorage.removeItem(REDIRECT_PATH_KEY);
        } catch (e) {
            console.error('Failed to clear redirect path:', e);
        }
    }
}
