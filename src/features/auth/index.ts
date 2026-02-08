// Auth module exports
export { default as Auth } from './components/Auth';
export { default as Landing } from './components/Landing';
export { authService } from './services/auth-service';

// Re-export types from auth service
export type {
    RegisterRequest,
    LoginRequest,
    AuthResponse,
    UserProfile,
    UpdateProfileRequest,
} from './services/auth-service';
