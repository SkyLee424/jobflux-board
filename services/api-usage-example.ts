// API Client Usage Examples
// This file demonstrates how to use the APIClient and SSEClient

import { basicServiceAPIClient, sseClient } from './api';

// ============================================
// Example 1: User Authentication
// ============================================

async function loginExample() {
    try {
        // Login request
        const response = await basicServiceAPIClient.post<{ access_token: string }>(
            '/users/login',
            {
                username: 'jobflux_user',
                password: 'secure_password',
            }
        );

        // Save token
        basicServiceAPIClient.setToken(response.access_token);
        console.log('Login successful!');
    } catch (error) {
        console.error('Login failed:', error);
    }
}

// ============================================
// Example 2: Get User Profile (with auth)
// ============================================

async function getUserProfileExample() {
    try {
        // This request will automatically include the JWT token
        const profile = await basicServiceAPIClient.get<{
            user_id: string;
            username: string;
            email: string;
            is_admin: boolean;
        }>('/users/profile');

        console.log('User profile:', profile);
    } catch (error) {
        console.error('Failed to get profile:', error);
    }
}

// ============================================
// Example 3: File Upload
// ============================================

async function uploadFileExample(file: File) {
    try {
        // Step 1: Get presigned upload URL
        const uploadInfo = await basicServiceAPIClient.post<{
            file_id: string;
            upload_url: string;
            expire_in: number;
        }>('/files', {
            file_name: file.name,
            content_type: file.type,
        });

        // Step 2: Upload file to object storage
        await fetch(uploadInfo.upload_url, {
            method: 'PUT',
            body: file,
            headers: {
                'Content-Type': file.type,
            },
        });

        // Step 3: Finalize upload
        await basicServiceAPIClient.post('/finalize', {
            file_id: uploadInfo.file_id,
        });

        console.log('File uploaded successfully:', uploadInfo.file_id);
        return uploadInfo.file_id;
    } catch (error) {
        console.error('File upload failed:', error);
        throw error;
    }
}

// ============================================
// Example 4: Create Interview
// ============================================

async function createInterviewExample() {
    try {
        const interview = await basicServiceAPIClient.post<{
            interview_id: string;
            status: number;
        }>('/interviews', {
            job_description: '资深后端开发工程师...',
            interview_type: 1, // 1: Tech, 2: HR
            interview_preference: 2, // 1: 基础, 2: 实战, 3: 综合
            is_stress_test: 0, // 0: 否, 1: 是
        });

        console.log('Interview created:', interview.interview_id);
        return interview.interview_id;
    } catch (error) {
        console.error('Failed to create interview:', error);
        throw error;
    }
}

// ============================================
// Example 5: SSE Interview Chat
// ============================================

async function interviewChatExample(interviewId: string, audioFileId: string) {
    const token = basicServiceAPIClient.getToken();
    if (!token) {
        console.error('No authentication token available');
        return;
    }

    let fullResponse = '';

    await sseClient.startInterviewChat(
        interviewId,
        audioFileId,
        token,
        // onMessage callback
        (data: string) => {
            fullResponse += data;
            console.log('Received chunk:', data);
            // Update UI with streaming text
        },
        // onComplete callback
        () => {
            console.log('Interview chat completed');
            console.log('Full response:', fullResponse);
            // Handle completion (e.g., enable next question)
        },
        // onError callback
        (error: Error) => {
            console.error('SSE error:', error);
            // Handle error (e.g., show error message to user)
        }
    );
}

// ============================================
// Example 6: Get Interview Results
// ============================================

async function getInterviewResultsExample(interviewId: string) {
    try {
        const results = await basicServiceAPIClient.get<{
            status: number;
            interview_type: number;
            is_stress_test: boolean;
            overall_feedback: string;
            strengths: string[];
            weaknesses: string[];
            improvement_suggestions: string[];
            radar_data_snapshot: Array<{
                dimension_id: number;
                score: number;
            }>;
        }>(`/interviews/${interviewId}/results`);

        console.log('Interview results:', results);
        return results;
    } catch (error) {
        console.error('Failed to get results:', error);
        throw error;
    }
}

// ============================================
// Example 7: Request with AbortController
// ============================================

async function requestWithCancellationExample() {
    const controller = new AbortController();

    // Set timeout to cancel request after 5 seconds
    setTimeout(() => controller.abort(), 5000);

    try {
        const data = await basicServiceAPIClient.get('/some-endpoint', controller.signal);
        console.log('Data received:', data);
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            console.log('Request was cancelled');
        } else {
            console.error('Request failed:', error);
        }
    }
}

// ============================================
// Example 8: Logout
// ============================================

function logoutExample() {
    // Clear token
    basicServiceAPIClient.setToken(null);

    // Disconnect any active SSE connections
    sseClient.disconnect();

    console.log('Logged out successfully');
}

// Export examples for reference
export {
    loginExample,
    getUserProfileExample,
    uploadFileExample,
    createInterviewExample,
    interviewChatExample,
    getInterviewResultsExample,
    requestWithCancellationExample,
    logoutExample,
};
