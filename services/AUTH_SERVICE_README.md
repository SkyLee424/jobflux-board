# AuthService Documentation

## Overview

`AuthService` provides a complete authentication solution for the JobFlux AI Interviewer platform, integrating with the jobflux-service backend API.

## Features

- ✅ User registration
- ✅ User login
- ✅ User profile management
- ✅ Token storage and management (localStorage)
- ✅ Automatic token injection in API requests
- ✅ Authentication state checking
- ✅ Logout functionality

## Installation

The AuthService is already integrated into the project. Simply import it:

```typescript
import { authService } from "./services/auth";
```

## API Reference

### Registration

Register a new user account.

```typescript
const response = await authService.register({
  email: "user@example.com",
  username: "username",
  password: "securePassword123",
});

console.log("Access token:", response.access_token);
```

**Parameters:**

- `email` (string): User's email address
- `username` (string): Desired username
- `password` (string): User's password

**Returns:** `AuthResponse` with `access_token`

**Side Effects:**

- Stores token in localStorage
- Sets token in API client for subsequent requests

---

### Login

Authenticate an existing user.

```typescript
const response = await authService.login({
  username: "username",
  password: "password123",
});

console.log("Access token:", response.access_token);
```

**Parameters:**

- `username` (string): User's username
- `password` (string): User's password

**Returns:** `AuthResponse` with `access_token`

**Side Effects:**

- Stores token in localStorage
- Sets token in API client for subsequent requests

---

### Get Profile

Retrieve the current user's profile information.

```typescript
const profile = await authService.getProfile();

console.log("User ID:", profile.user_id);
console.log("Username:", profile.username);
console.log("Email:", profile.email);
console.log("Is Admin:", profile.is_admin);
```

**Returns:** `UserProfile` object

**Side Effects:**

- Caches user profile in localStorage

---

### Update Profile

Update the current user's profile information.

```typescript
await authService.updateProfile({
  username: "newusername",
  email: "newemail@example.com",
});
```

**Parameters:**

- `username` (optional): New username
- `email` (optional): New email address
- `is_admin` (optional): Admin status (typically managed by backend)

**Returns:** `void`

**Side Effects:**

- Automatically refreshes user profile after update

---

### Logout

Log out the current user and clear all authentication data.

```typescript
authService.logout();
```

**Side Effects:**

- Clears token from localStorage
- Clears user profile from localStorage
- Removes token from API client

---

### Check Authentication Status

Check if a user is currently authenticated.

```typescript
const isAuthenticated = authService.isAuthenticated();

if (isAuthenticated) {
  console.log("User is logged in");
} else {
  console.log("User is not logged in");
}
```

**Returns:** `boolean`

---

### Get Token

Retrieve the current authentication token.

```typescript
const token = authService.getToken();

if (token) {
  console.log("Token:", token);
} else {
  console.log("No token available");
}
```

**Returns:** `string | null`

---

### Get User

Retrieve the cached user profile from localStorage.

```typescript
const user = authService.getUser();

if (user) {
  console.log("Cached user:", user.username);
} else {
  console.log("No cached user data");
}
```

**Returns:** `UserProfile | null`

---

## Usage Examples

### Basic Login Flow

```typescript
import { authService } from "./services/auth";

async function handleLogin(username: string, password: string) {
  try {
    // Login
    await authService.login({ username, password });

    // Get user profile
    const profile = await authService.getProfile();

    console.log("Welcome,", profile.username);

    // Redirect to dashboard
    window.location.href = "/dashboard";
  } catch (error) {
    console.error("Login failed:", error);
    alert("Invalid username or password");
  }
}
```

### Registration Flow

```typescript
async function handleRegister(
  email: string,
  username: string,
  password: string,
) {
  try {
    // Register
    await authService.register({ email, username, password });

    // Get user profile
    const profile = await authService.getProfile();

    console.log("Account created for", profile.username);

    // Redirect to onboarding or dashboard
    window.location.href = "/onboarding";
  } catch (error) {
    console.error("Registration failed:", error);
    alert("Registration failed. Please try again.");
  }
}
```

### Protected Route Pattern

```typescript
import { useEffect } from 'react';
import { authService } from './services/auth';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        // Check authentication on mount
        if (!authService.isAuthenticated()) {
            window.location.href = '/login';
        }
    }, []);

    // Don't render until auth check is complete
    if (!authService.isAuthenticated()) {
        return <div>Loading...</div>;
    }

    return <>{children}</>;
}
```

### Profile Update

```typescript
async function handleProfileUpdate(newUsername: string) {
  try {
    await authService.updateProfile({ username: newUsername });

    // Get updated profile
    const profile = authService.getUser();

    console.log("Profile updated:", profile?.username);
    alert("Profile updated successfully!");
  } catch (error) {
    console.error("Update failed:", error);
    alert("Failed to update profile");
  }
}
```

### Logout

```typescript
function handleLogout() {
  authService.logout();

  console.log("User logged out");

  // Redirect to login page
  window.location.href = "/login";
}
```

## Error Handling

The AuthService integrates with the API error handling system. Common errors include:

### Authentication Errors (2xxxx)

- **TOKEN_EXPIRED (20001)**: Token has expired, user needs to login again
- **TOKEN_INVALID (20002)**: Token is invalid or malformed
- **NO_PERMISSION (20003)**: User doesn't have permission for this action
- **NEED_LOGIN (20004)**: User needs to login first

### User Errors (3xxxx)

- **USER_ALREADY_EXISTS (30001)**: Email or username already registered
- **USER_NOT_EXIST (30002)**: User doesn't exist
- **USER_PASSWORD_INCORRECT (30003)**: Incorrect password

### Example Error Handling

```typescript
try {
  await authService.login({ username, password });
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes("用户名或密码错误")) {
      alert("Invalid credentials");
    } else if (error.message.includes("登录已失效")) {
      alert("Session expired. Please login again.");
    } else {
      alert("An error occurred: " + error.message);
    }
  }
}
```

## Integration with API Client

The AuthService automatically integrates with the `APIClient`:

1. **Token Injection**: After login/register, the token is automatically set in the API client
2. **Automatic Headers**: All subsequent API requests include the `Authorization: Bearer {token}` header
3. **Token Persistence**: Token is stored in localStorage and loaded on app initialization
4. **Auto Logout**: On authentication errors (401/403), the token is cleared and user is redirected to login

## Initialization

The AuthService is automatically initialized when the module is imported:

```typescript
// In services/auth.ts
export const authService = new AuthService();
authService.initialize(); // Loads token from localStorage
```

This ensures that if a user has a valid token in localStorage, they remain authenticated across page refreshes.

## Best Practices

1. **Always check authentication before protected operations**

   ```typescript
   if (!authService.isAuthenticated()) {
     window.location.href = "/login";
     return;
   }
   ```

2. **Handle errors gracefully**

   ```typescript
   try {
     await authService.login(credentials);
   } catch (error) {
     // Show user-friendly error message
   }
   ```

3. **Clear sensitive data on logout**

   ```typescript
   authService.logout(); // Automatically clears token and user data
   ```

4. **Use cached user data when available**

   ```typescript
   const user = authService.getUser(); // Fast, no API call
   if (!user) {
     await authService.getProfile(); // Fetch from API if needed
   }
   ```

5. **Listen for auth events**
   ```typescript
   window.addEventListener("auth:required", () => {
     // Handle authentication required event
     window.location.href = "/login";
   });
   ```

## TypeScript Types

```typescript
interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}

interface LoginRequest {
  username: string;
  password: string;
}

interface AuthResponse {
  access_token: string;
}

interface UserProfile {
  user_id: string;
  username: string;
  email: string;
  is_admin: boolean;
}

interface UpdateProfileRequest {
  username?: string;
  email?: string;
  is_admin?: boolean;
}
```

## Testing

See `services/auth-usage-example.ts` for comprehensive usage examples and test scenarios.

## Related Documentation

- [API Client Documentation](./API_CLIENT_README.md)
- [Error Handling Documentation](./API_ERROR_HANDLING_README.md)
- [API Documentation](../.kiro/steering/apis.md)
