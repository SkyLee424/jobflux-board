// Authentication Service for jobflux-service integration
import { basicServiceAPIClient, cognitiveServiceAPIClient } from '@shared/services/api';
import { BaseService } from '@shared/services/base-service';
import { ErrorManager } from '@shared/services/error-handling';

// Authentication request/response types
export interface RegisterRequest {
    email: string;
    username: string;
    password: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface AuthResponse {
    access_token: string;
}

export interface UserProfile {
    user_id: string;
    username: string;
    email: string;
    is_admin: boolean;
}

export interface UpdateProfileRequest {
    username?: string;
    email?: string;
    is_admin?: boolean;
}

// Token storage keys
const TOKEN_KEY = 'access_token';
const USER_KEY = 'user_profile';

/**
 * AuthService handles user authentication and profile management
 */
export class AuthService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }
    /**
     * Register a new user
     * @param userData - User registration data
     * @returns Authentication response with access token
     */
    async register(userData: RegisterRequest): Promise<AuthResponse> {
        const response = await this.handleAPICall(
            () => basicServiceAPIClient.post<AuthResponse>('/users/register', userData),
            'auth-register'
        );

        // Store token after successful registration
        this.storeToken(response.access_token);
        basicServiceAPIClient.setToken(response.access_token);
        cognitiveServiceAPIClient.setToken(response.access_token);

        return response;
    }

    /**
     * Login with username and password
     * @param credentials - User login credentials
     * @returns Authentication response with access token
     */
    async login(credentials: LoginRequest): Promise<AuthResponse> {
        const response = await this.handleAPICall(
            () => basicServiceAPIClient.post<AuthResponse>('/users/login', credentials),
            'auth-login'
        );

        // Store token after successful login
        this.storeToken(response.access_token);
        basicServiceAPIClient.setToken(response.access_token);
        cognitiveServiceAPIClient.setToken(response.access_token);

        return response;
    }

    /**
     * Get current user profile
     * @returns User profile information
     */
    async getProfile(): Promise<UserProfile> {
        const profile = await this.handleAPICall(
            () => basicServiceAPIClient.get<UserProfile>('/users/profile'),
            'auth-profile'
        );

        // Cache user profile in localStorage
        this.storeUser(profile);

        return profile;
    }

    /**
     * Update user profile
     * @param data - Profile update data
     * @returns void
     */
    async updateProfile(data: UpdateProfileRequest): Promise<void> {
        await this.handleAPICall(
            () => basicServiceAPIClient.put<void>('/users/profile', data),
            'auth-update-profile'
        );

        // Refresh user profile after update
        await this.getProfile();
    }

    /**
     * Logout current user
     * Clears token and user data from storage
     */
    logout(): void {
        this.clearToken();
        this.clearUser();
        basicServiceAPIClient.setToken(null);
        cognitiveServiceAPIClient.setToken(null);
    }

    /**
     * Check if user is authenticated
     * @returns true if user has a valid token
     */
    isAuthenticated(): boolean {
        return this.getToken() !== null;
    }

    // Token storage management

    /**
     * Store authentication token in localStorage
     * @param token - JWT access token
     */
    private storeToken(token: string): void {
        try {
            localStorage.setItem(TOKEN_KEY, token);
        } catch (error) {
            console.error('Failed to store token:', error);
        }
    }

    /**
     * Get authentication token from localStorage
     * @returns JWT access token or null
     */
    getToken(): string | null {
        try {
            return localStorage.getItem(TOKEN_KEY);
        } catch (error) {
            console.error('Failed to get token:', error);
            return null;
        }
    }

    /**
     * Clear authentication token from localStorage
     */
    private clearToken(): void {
        try {
            localStorage.removeItem(TOKEN_KEY);
        } catch (error) {
            console.error('Failed to clear token:', error);
        }
    }

    // User profile storage management

    /**
     * Store user profile in localStorage
     * @param user - User profile data
     */
    private storeUser(user: UserProfile): void {
        try {
            localStorage.setItem(USER_KEY, JSON.stringify(user));
        } catch (error) {
            console.error('Failed to store user profile:', error);
        }
    }

    /**
     * Get user profile from localStorage
     * @returns User profile or null
     */
    getUser(): UserProfile | null {
        try {
            const userJson = localStorage.getItem(USER_KEY);
            return userJson ? JSON.parse(userJson) : null;
        } catch (error) {
            console.error('Failed to get user profile:', error);
            return null;
        }
    }

    /**
     * Clear user profile from localStorage
     */
    private clearUser(): void {
        try {
            localStorage.removeItem(USER_KEY);
        } catch (error) {
            console.error('Failed to clear user profile:', error);
        }
    }

    /**
     * Initialize auth service
     * Loads token from storage and sets it in API client
     */
    initialize(): void {
        const token = this.getToken();
        if (token) {
            basicServiceAPIClient.setToken(token);
            cognitiveServiceAPIClient.setToken(token);
        }
    }
}

// Create singleton instance
export const authService = new AuthService();

// Initialize on module load
authService.initialize();
