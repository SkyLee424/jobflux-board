// Example: How to integrate error handling system in the application
import { useEffect } from 'react';
import { basicServiceAPIClient, cognitiveServiceAPIClient, RetryManager } from './api';
import { useNotification } from './notification';

/**
 * Example 1: Using error handling in API calls
 */
export function LoginExample() {
    const notification = useNotification();

    const handleLogin = async (username: string, password: string) => {
        try {
            // Use RetryManager for network resilience
            const response = await RetryManager.withRetry(
                async () => {
                    return await basicServiceAPIClient.post('/users/login', {
                        username,
                        password,
                    });
                },
                3, // Max 3 retries
                1000 // Initial delay 1s
            );

            // Success notification
            notification.success('登录成功！');
            
            // Save token
            basicServiceAPIClient.setToken(response.access_token);
            
            return response;
        } catch (error) {
            // Error is already handled by APIErrorHandler
            // Just show the error message to user
            notification.error(error instanceof Error ? error.message : '登录失败');
            throw error;
        }
    };

    return null; // Component implementation
}

/**
 * Example 2: Handling authentication errors globally
 */
export function AuthErrorHandler() {
    const notification = useNotification();

    useEffect(() => {
        // Listen for auth:required event
        const handleAuthRequired = () => {
            notification.warning('登录已过期，请重新登录');
            
            // Redirect to login page after a short delay
            setTimeout(() => {
                window.location.href = '/login';
            }, 1500);
        };

        window.addEventListener('auth:required', handleAuthRequired);

        return () => {
            window.removeEventListener('auth:required', handleAuthRequired);
        };
    }, [notification]);

    return null;
}

/**
 * Example 3: File upload with error handling
 */
export function FileUploadExample() {
    const notification = useNotification();

    const handleFileUpload = async (file: File) => {
        try {
            // Step 1: Get upload URL
            const uploadInfo = await basicServiceAPIClient.post('/files', {
                file_name: file.name,
                content_type: file.type,
            });

            notification.info('正在上传文件...');

            // Step 2: Upload to object storage
            const uploadResponse = await fetch(uploadInfo.upload_url, {
                method: 'PUT',
                body: file,
                headers: {
                    'Content-Type': file.type,
                },
            });

            if (!uploadResponse.ok) {
                throw new Error('文件上传失败');
            }

            // Step 3: Finalize upload
            await basicServiceAPIClient.post('/finalize', {
                file_id: uploadInfo.file_id,
            });

            notification.success('文件上传成功！');
            
            return uploadInfo.file_id;
        } catch (error) {
            notification.error(
                error instanceof Error ? error.message : '文件上传失败，请重试'
            );
            throw error;
        }
    };

    return null; // Component implementation
}

/**
 * Example 4: Interview session with SSE error handling
 */
export function InterviewExample() {
    const notification = useNotification();

    const startInterview = async (interviewId: string, audioFileId: string) => {
        const { sseClient } = await import('./api');
        const token = basicServiceAPIClient.getToken();

        if (!token) {
            notification.error('请先登录');
            return;
        }

        try {
            await sseClient.startInterviewChat(
                interviewId,
                audioFileId,
                token,
                // onMessage
                (data: string) => {
                    console.log('AI response:', data);
                },
                // onComplete
                () => {
                    notification.success('面试对话完成');
                },
                // onError
                (error: Error) => {
                    notification.error(`连接错误: ${error.message}`);
                    
                    // Attempt to reconnect after a delay
                    setTimeout(() => {
                        notification.info('正在尝试重新连接...');
                        startInterview(interviewId, audioFileId);
                    }, 3000);
                }
            );
        } catch (error) {
            notification.error('无法建立连接，请检查网络');
        }
    };

    return null; // Component implementation
}

/**
 * Example 5: Resume parsing with status polling
 */
export function ResumeParsingExample() {
    const notification = useNotification();

    const parseResume = async (fileId: string) => {
        try {
            // Trigger parsing
            const parseResponse = await cognitiveServiceAPIClient.post('/cognitive/resumes/parse', {
                file_id: fileId,
            });

            notification.info('正在解析简历，请稍候...');

            // Poll for parsing status
            const checkStatus = async (): Promise<any> => {
                const resume = await basicServiceAPIClient.get('/resumes');
                
                if (resume.status === 1) {
                    // Still parsing, check again after delay
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    return checkStatus();
                } else if (resume.status === 2) {
                    // Success
                    notification.success('简历解析成功！');
                    return resume;
                } else {
                    // Failed
                    throw new Error('简历解析失败，请检查文件格式');
                }
            };

            return await checkStatus();
        } catch (error) {
            notification.error(
                error instanceof Error ? error.message : '简历解析失败'
            );
            throw error;
        }
    };

    return null; // Component implementation
}

/**
 * Example 6: Network offline detection
 */
export function NetworkStatusMonitor() {
    const notification = useNotification();

    useEffect(() => {
        const handleOnline = () => {
            notification.success('网络已恢复');
        };

        const handleOffline = () => {
            notification.warning('网络连接已断开，请检查网络设置');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [notification]);

    return null;
}

/**
 * Example 7: Confirmation dialog for critical operations
 */
export function InterviewTerminationExample() {
    const notification = useNotification();

    const terminateInterview = async (interviewId: string) => {
        // Show confirmation
        const confirmed = window.confirm(
            '确定要结束当前面试吗？结束后将无法继续对话。'
        );

        if (!confirmed) {
            return;
        }

        try {
            await basicServiceAPIClient.patch(`/interviews/${interviewId}/terminate`);
            notification.success('面试已结束');
        } catch (error) {
            notification.error(
                error instanceof Error ? error.message : '无法结束面试'
            );
        }
    };

    return null; // Component implementation
}
