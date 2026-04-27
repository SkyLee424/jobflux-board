export const ROUTES = {
    LANDING: "/",
    DASHBOARD: "/dashboard",
    SETUP: "/setup",
    INTERVIEW: "/interview",
    INTERVIEW_WITH_ID: (id: string) => `/interview/${id}`,
    EVALUATION: (id: string) => `/evaluation/${id}`,
    PROFILE: "/profile",
    SESSIONS: "/sessions",
    CONFIGURATION: "/configuration",
} as const;

export type RouteKey = keyof typeof ROUTES;
