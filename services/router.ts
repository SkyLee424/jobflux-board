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

/**
 * AppPhase represents the different pages/views in the application
 */
export type AppPhase =
    | "LANDING"
    | "AUTH"
    | "DASHBOARD"
    | "SETUP"
    | "INTERVIEW"
    | "EVALUATION"
    | "PROFILE"
    | "SESSIONS_HISTORY"
    | "CONFIGURATION";

/**
 * PhaseRouter implements the Router interface for the phase-based routing system
 * This router manages navigation between different application phases and handles
 * path preservation for authentication redirects
 */
export class PhaseRouter implements Router {
    private currentPhase: AppPhase;
    private setPhase: (phase: AppPhase) => void;
    private savedPath: string | null = null;
    private readonly STORAGE_KEY = "jobflux-redirect-path";

    constructor(currentPhase: AppPhase, setPhase: (phase: AppPhase) => void) {
        this.currentPhase = currentPhase;
        this.setPhase = setPhase;

        // Load saved redirect path from localStorage on initialization
        const saved = localStorage.getItem(this.STORAGE_KEY);
        if (saved) {
            this.savedPath = saved;
        }
    }

    /**
     * Navigate to a new phase
     * @param path - The target phase to navigate to
     * @param state - Optional state to pass (not used in phase-based routing)
     */
    push(path: string, state?: any): void {
        const phase = this.pathToPhase(path);
        this.currentPhase = phase;
        this.setPhase(phase);
    }

    /**
     * Replace current phase with a new one
     * @param path - The target phase to navigate to
     * @param state - Optional state to pass (not used in phase-based routing)
     */
    replace(path: string, state?: any): void {
        // In phase-based routing, replace behaves the same as push
        this.push(path, state);
    }

    /**
     * Get the current phase as a path string
     * @returns The current phase in lowercase format
     */
    getCurrentPath(): string {
        return this.phaseToPath(this.currentPhase);
    }

    /**
     * Save the current path for later restoration
     * Typically called before redirecting to login
     */
    saveCurrentPath(): void {
        const currentPath = this.getCurrentPath();

        // Don't save AUTH or LANDING pages as redirect targets
        if (currentPath !== "auth" && currentPath !== "landing") {
            this.savedPath = currentPath;
            localStorage.setItem(this.STORAGE_KEY, currentPath);
        }
    }

    /**
     * Get the previously saved redirect path
     * @returns The saved path or null if none exists
     */
    getRedirectPath(): string | null {
        return this.savedPath;
    }

    /**
     * Clear the saved redirect path
     * Typically called after successful redirect
     */
    clearRedirectPath(): void {
        this.savedPath = null;
        localStorage.removeItem(this.STORAGE_KEY);
    }

    /**
     * Convert a path string to an AppPhase
     * @param path - The path string (e.g., "dashboard", "setup")
     * @returns The corresponding AppPhase
     */
    private pathToPhase(path: string): AppPhase {
        const normalized = path.toLowerCase().replace(/^\//, "");

        switch (normalized) {
            case "landing":
                return "LANDING";
            case "auth":
            case "login":
                return "AUTH";
            case "dashboard":
                return "DASHBOARD";
            case "setup":
                return "SETUP";
            case "interview":
                return "INTERVIEW";
            case "evaluation":
                return "EVALUATION";
            case "profile":
                return "PROFILE";
            case "sessions":
            case "history":
                return "SESSIONS_HISTORY";
            case "configuration":
            case "config":
                return "CONFIGURATION";
            default:
                return "DASHBOARD";
        }
    }

    /**
     * Convert an AppPhase to a path string
     * @param phase - The AppPhase to convert
     * @returns The path string in lowercase
     */
    private phaseToPath(phase: AppPhase): string {
        return phase.toLowerCase().replace(/_/g, "-");
    }

    /**
     * Update the current phase reference
     * Should be called when the phase changes externally
     * @param phase - The new current phase
     */
    updateCurrentPhase(phase: AppPhase): void {
        this.currentPhase = phase;
    }
}

/**
 * Create a router instance for the application
 * @param currentPhase - The current application phase
 * @param setPhase - Function to update the application phase
 * @returns A Router instance
 */
export function createRouter(
    currentPhase: AppPhase,
    setPhase: (phase: AppPhase) => void
): Router {
    return new PhaseRouter(currentPhase, setPhase);
}
