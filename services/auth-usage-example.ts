// AuthService Usage Examples
// This file demonstrates how to use the AuthService in your application

import { authService } from './auth';

/**
 * Example 1: User Registration
 */
export async function exampleRegister() {
    try {
        const response = await authService.register({
            email: 'newuser@example.com',
            username: 'newuser',
            password: 'securePassword123',
        });

        console.log('Registration successful!');
        console.log('Access token:', response.access_token);

        // Token is automatically stored and set in API client
        console.log('Is authenticated:', authService.isAuthenticated());

        // Fetch user profile after registration
        const profile = await authService.getProfile();
        console.log('User profile:', profile);

    } catch (error) {
        console.error('Registration failed:', error);
    }
}

/**
 * Example 2: User Login
 */
export async function exampleLogin() {
    try {
        const response = await authService.login({
            username: 'existinguser',
            password: 'userPassword123',
        });

        console.log('Login successful!');
        console.log('Access token:', response.access_token);

        // Get user profile
        const profile = await authService.getProfile();
        console.log('Welcome back,', profile.username);

    } catch (error) {
        console.error('Login failed:', error);
    }
}

/**
 * Example 3: Get User Profile
 */
export async function exampleGetProfile() {
    try {
        // Check if user is authenticated first
        if (!authService.isAuthenticated()) {
            console.log('User is not authenticated. Please login first.');
            return;
        }

        const profile = await authService.getProfile();
        console.log('User ID:', profile.user_id);
        console.log('Username:', profile.username);
        console.log('Email:', profile.email);
        console.log('Is Admin:', profile.is_admin);

    } catch (error) {
        console.error('Failed to get profile:', error);
    }
}

/**
 * Example 4: Update User Profile
 */
export async function exampleUpdateProfile() {
    try {
        // Update username
        await authService.updateProfile({
            username: 'newusername',
        });

        console.log('Profile updated successfully!');

        // Profile is automatically refreshed
        const updatedProfile = authService.getUser();
        console.log('Updated profile:', updatedProfile);

    } catch (error) {
        console.error('Failed to update profile:', error);
    }
}

/**
 * Example 5: Logout
 */
export function exampleLogout() {
    // Logout clears token and user data
    authService.logout();

    console.log('Logged out successfully');
    console.log('Is authenticated:', authService.isAuthenticated());
    console.log('Token:', authService.getToken());
    console.log('User:', authService.getUser());
}

/**
 * Example 6: Check Authentication Status
 */
export function exampleCheckAuth() {
    const isAuthenticated = authService.isAuthenticated();
    const token = authService.getToken();
    const user = authService.getUser();

    console.log('Authentication Status:');
    console.log('- Is Authenticated:', isAuthenticated);
    console.log('- Has Token:', token !== null);
    console.log('- Has User Data:', user !== null);

    if (user) {
        console.log('- Current User:', user.username);
    }
}

/**
 * Example 7: Complete Authentication Flow
 */
export async function exampleCompleteFlow() {
    console.log('=== Complete Authentication Flow ===\n');

    // Step 1: Check initial state
    console.log('Step 1: Check initial authentication state');
    exampleCheckAuth();
    console.log('');

    // Step 2: Register or Login
    console.log('Step 2: Login');
    try {
        await exampleLogin();
    } catch (error) {
        console.log('Login failed, trying registration...');
        await exampleRegister();
    }
    console.log('');

    // Step 3: Get profile
    console.log('Step 3: Get user profile');
    await exampleGetProfile();
    console.log('');

    // Step 4: Update profile
    console.log('Step 4: Update profile');
    await exampleUpdateProfile();
    console.log('');

    // Step 5: Logout
    console.log('Step 5: Logout');
    exampleLogout();
    console.log('');

    // Step 6: Check final state
    console.log('Step 6: Check final authentication state');
    exampleCheckAuth();
    console.log('');

    console.log('=== Flow Complete ===');
}

/**
 * Example 8: Error Handling
 */
export async function exampleErrorHandling() {
    try {
        // Attempt login with invalid credentials
        await authService.login({
            username: 'nonexistent',
            password: 'wrongpassword',
        });
    } catch (error) {
        // Handle authentication errors
        if (error instanceof Error) {
            if (error.message.includes('用户名或密码错误')) {
                console.log('Invalid credentials. Please try again.');
            } else if (error.message.includes('登录已失效')) {
                console.log('Session expired. Please login again.');
                // Redirect to login page
            } else {
                console.log('An error occurred:', error.message);
            }
        }
    }
}

/**
 * Example 9: Using with React Component
 */
export const ReactComponentExample = `
import { useEffect, useState } from 'react';
import { authService } from './services/auth';

function LoginComponent() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            await authService.login({ username, password });
            // Redirect to dashboard or home page
            window.location.href = '/dashboard';
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Login failed');
        }
    };

    return (
        <form onSubmit={handleLogin}>
            <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
            />
            <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
            />
            {error && <div className="error">{error}</div>}
            <button type="submit">Login</button>
        </form>
    );
}
`;

/**
 * Example 10: Protected Route Pattern
 */
export const ProtectedRouteExample = `
import { useEffect } from 'react';
import { authService } from './services/auth';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (!authService.isAuthenticated()) {
            // Redirect to login page
            window.location.href = '/login';
        }
    }, []);

    if (!authService.isAuthenticated()) {
        return null; // or loading spinner
    }

    return <>{children}</>;
}
`;
