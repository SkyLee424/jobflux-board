// File Service for jobflux-service integration
import { basicServiceAPIClient } from './api';
import { BaseService } from './base-service';
import { ErrorManager } from './error-handling';

// File service request/response types

/**
 * Request to get upload presigned URL
 */
export interface FileUploadRequest {
    file_type: number
    file_name: string;
    content_type: string;
}

/**
 * Response containing upload presigned URL
 */
export interface UploadURLResponse {
    file_id: string;
    bucket: string;
    object_key: string;
    upload_url: string;
    expire_in: number;
}

/**
 * Request to finalize file upload
 */
export interface FinalizeUploadRequest {
    file_id: string;
}

/**
 * Response containing download presigned URL
 */
export interface DownloadURLResponse {
    download_url: string;
    expire_in: number;
}

/**
 * File metadata information
 */
export interface FileMetadata {
    file_id: string;
    file_name: string;
    content_type: string;
    size: number;
    created_at: string;
}

/**
 * File upload result
 */
export interface FileUploadResult {
    file_id: string;
    file_name: string;
    content_type: string;
}

/**
 * Upload progress callback
 */
export type UploadProgressCallback = (progress: number) => void;

/**
 * FileService handles file upload, download, and management
 */
export class FileService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }

    /**
     * Get presigned URL for file upload
     * @param fileInfo - File information (name and content type)
     * @returns Upload URL response with file_id and presigned URL
     */
    async getUploadURL(fileInfo: FileUploadRequest): Promise<UploadURLResponse> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.post<UploadURLResponse>('/files', fileInfo),
            'file-upload-url'
        );
    }

    /**
     * Upload file to object storage using presigned URL
     * @param file - File to upload
     * @param uploadUrl - Presigned upload URL
     * @param onProgress - Optional progress callback
     * @returns void
     */
    async uploadToStorage(
        file: File,
        uploadUrl: string,
        onProgress?: UploadProgressCallback
    ): Promise<void> {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            // Track upload progress
            if (onProgress) {
                xhr.upload.addEventListener('progress', (event) => {
                    if (event.lengthComputable) {
                        const progress = (event.loaded / event.total) * 100;
                        onProgress(progress);
                    }
                });
            }

            // Handle completion
            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    resolve();
                } else {
                    reject(new Error(`Upload failed with status ${xhr.status}`));
                }
            });

            // Handle errors
            xhr.addEventListener('error', () => {
                reject(new Error('Upload failed due to network error'));
            });

            xhr.addEventListener('abort', () => {
                reject(new Error('Upload was aborted'));
            });

            // Send PUT request to presigned URL
            xhr.open('PUT', uploadUrl);
            xhr.setRequestHeader('Content-Type', file.type);
            xhr.send(file);
        });
    }

    /**
     * Finalize file upload (callback to backend)
     * @param fileId - File ID returned from getUploadURL
     * @returns void
     */
    async finalizeUpload(fileId: string): Promise<void> {
        await this.handleAPICall(
            () => basicServiceAPIClient.post<void>('/files/finalize', { file_id: Number(fileId) }),
            'file-finalize'
        );
    }

    /**
     * Get presigned URL for file download
     * @param fileId - File ID
     * @returns Download URL response with presigned URL
     */
    async getDownloadURL(fileId: string): Promise<DownloadURLResponse> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<DownloadURLResponse>(`/files/${fileId}/download`),
            'file-download-url'
        );
    }

    /**
     * Get file metadata
     * @param fileId - File ID
     * @returns File metadata information
     */
    async getFileMetadata(fileId: string): Promise<FileMetadata> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<FileMetadata>(`/files/${fileId}`),
            'file-metadata'
        );
    }

    /**
     * Complete file upload workflow
     * Combines getUploadURL, uploadToStorage, and finalizeUpload
     * @param file - File to upload
     * @param onProgress - Optional progress callback
     * @returns File upload result with file_id
     */
    async uploadFile(
        fileType: number,
        file: File,
        onProgress?: UploadProgressCallback
    ): Promise<FileUploadResult> {
        // Step 1: Get presigned upload URL
        const uploadResponse = await this.getUploadURL({
            file_type: fileType,
            file_name: file.name,
            content_type: file.type,
        });

        try {
            // Step 2: Upload file to object storage
            await this.uploadToStorage(file, uploadResponse.upload_url, onProgress);

            // Step 3: Finalize upload (notify backend)
            await this.finalizeUpload(uploadResponse.file_id);

            return {
                file_id: uploadResponse.file_id,
                file_name: file.name,
                content_type: file.type,
            };
        } catch (error) {
            // If upload or finalize fails, the file may be in an inconsistent state
            console.error('File upload failed:', error);
            throw error;
        }
    }

    /**
     * Download file from object storage
     * @param fileId - File ID
     * @returns File blob
     */
    async downloadFile(fileId: string): Promise<Blob> {
        // Get presigned download URL
        const downloadResponse = await this.getDownloadURL(fileId);

        // Fetch file from presigned URL
        const response = await fetch(downloadResponse.download_url);

        if (!response.ok) {
            throw new Error(`Download failed with status ${response.status}`);
        }

        return await response.blob();
    }

    /**
     * Upload file with progress tracking
     * @param file - File to upload
     * @param onProgress - Progress callback (0-100)
     * @returns File upload result
     */
    async uploadWithProgress(
        fileType: number,
        file: File,
        onProgress: UploadProgressCallback
    ): Promise<FileUploadResult> {
        return await this.uploadFile(fileType, file, onProgress);
    }
}

// Create singleton instance
export const fileService = new FileService();
