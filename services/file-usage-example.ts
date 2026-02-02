// File Service Usage Examples
import { fileService, FileService } from './file';

/**
 * Example 1: Upload a file with progress tracking
 */
export async function uploadFileExample(file: File): Promise<void> {
    try {
        console.log('Starting file upload...');

        const result = await fileService.uploadWithProgress(file, (progress) => {
            console.log(`Upload progress: ${progress.toFixed(2)}%`);
        });

        console.log('File uploaded successfully:', result);
        console.log('File ID:', result.file_id);
    } catch (error) {
        console.error('File upload failed:', error);
        throw error;
    }
}

/**
 * Example 2: Upload a file without progress tracking
 */
export async function simpleUploadExample(file: File): Promise<string> {
    try {
        const result = await fileService.uploadFile(file);
        console.log('File uploaded:', result.file_id);
        return result.file_id;
    } catch (error) {
        console.error('Upload failed:', error);
        throw error;
    }
}

/**
 * Example 3: Download a file
 */
export async function downloadFileExample(fileId: string): Promise<void> {
    try {
        console.log('Downloading file:', fileId);

        const blob = await fileService.downloadFile(fileId);

        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'downloaded-file';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log('File downloaded successfully');
    } catch (error) {
        console.error('Download failed:', error);
        throw error;
    }
}

/**
 * Example 4: Get file metadata
 */
export async function getFileInfoExample(fileId: string): Promise<void> {
    try {
        const metadata = await fileService.getFileMetadata(fileId);

        console.log('File metadata:');
        console.log('- Name:', metadata.file_name);
        console.log('- Type:', metadata.content_type);
        console.log('- Size:', metadata.size, 'bytes');
        console.log('- Created:', metadata.created_at);
    } catch (error) {
        console.error('Failed to get file metadata:', error);
        throw error;
    }
}

/**
 * Example 5: Complete workflow - Upload and verify
 */
export async function uploadAndVerifyExample(file: File): Promise<void> {
    try {
        // Step 1: Upload file
        console.log('Step 1: Uploading file...');
        const uploadResult = await fileService.uploadFile(file);
        console.log('Upload complete. File ID:', uploadResult.file_id);

        // Step 2: Verify upload by getting metadata
        console.log('Step 2: Verifying upload...');
        const metadata = await fileService.getFileMetadata(uploadResult.file_id);
        console.log('File verified:', metadata.file_name);

        // Step 3: Get download URL (optional)
        console.log('Step 3: Getting download URL...');
        const downloadResponse = await fileService.getDownloadURL(uploadResult.file_id);
        console.log('Download URL expires in:', downloadResponse.expire_in, 'seconds');

        console.log('Complete workflow finished successfully!');
    } catch (error) {
        console.error('Workflow failed:', error);
        throw error;
    }
}

/**
 * Example 6: Manual upload workflow (step by step)
 */
export async function manualUploadWorkflowExample(file: File): Promise<string> {
    try {
        // Step 1: Get presigned upload URL
        console.log('Step 1: Getting presigned URL...');
        const uploadResponse = await fileService.getUploadURL({
            file_name: file.name,
            content_type: file.type,
        });
        console.log('Got presigned URL for file ID:', uploadResponse.file_id);

        // Step 2: Upload to object storage
        console.log('Step 2: Uploading to storage...');
        await fileService.uploadToStorage(file, uploadResponse.upload_url, (progress) => {
            console.log(`Progress: ${progress.toFixed(1)}%`);
        });
        console.log('Upload to storage complete');

        // Step 3: Finalize upload
        console.log('Step 3: Finalizing upload...');
        await fileService.finalizeUpload(uploadResponse.file_id);
        console.log('Upload finalized');

        return uploadResponse.file_id;
    } catch (error) {
        console.error('Manual upload workflow failed:', error);
        throw error;
    }
}

/**
 * Example 7: Handle upload errors gracefully
 */
export async function uploadWithErrorHandlingExample(file: File): Promise<string | null> {
    try {
        const result = await fileService.uploadFile(file);
        return result.file_id;
    } catch (error) {
        if (error instanceof Error) {
            if (error.message.includes('不支持的文件格式')) {
                console.error('File type not supported');
                alert('不支持的文件格式，请上传 PDF 或 DOCX 文件');
            } else if (error.message.includes('文件不存在')) {
                console.error('File not found');
                alert('文件不存在或已被删除');
            } else if (error.message.includes('系统繁忙')) {
                console.error('System busy, retrying...');
                // Could implement retry logic here
                alert('系统繁忙，请稍后再试');
            } else {
                console.error('Unknown error:', error.message);
                alert('上传失败，请重试');
            }
        }
        return null;
    }
}

/**
 * Example 8: Upload multiple files
 */
export async function uploadMultipleFilesExample(files: File[]): Promise<string[]> {
    const fileIds: string[] = [];

    for (const file of files) {
        try {
            console.log(`Uploading ${file.name}...`);
            const result = await fileService.uploadFile(file);
            fileIds.push(result.file_id);
            console.log(`✓ ${file.name} uploaded (ID: ${result.file_id})`);
        } catch (error) {
            console.error(`✗ Failed to upload ${file.name}:`, error);
            // Continue with other files
        }
    }

    console.log(`Uploaded ${fileIds.length} of ${files.length} files`);
    return fileIds;
}

/**
 * Example 9: Download and display file
 */
export async function downloadAndDisplayExample(fileId: string): Promise<void> {
    try {
        // Download file
        const blob = await fileService.downloadFile(fileId);

        // Get file metadata for display
        const metadata = await fileService.getFileMetadata(fileId);

        // Display based on file type
        if (metadata.content_type.startsWith('image/')) {
            // Display image
            const url = URL.createObjectURL(blob);
            const img = document.createElement('img');
            img.src = url;
            document.body.appendChild(img);
        } else if (metadata.content_type === 'application/pdf') {
            // Open PDF in new tab
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');
        } else {
            // Download other file types
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = metadata.file_name;
            link.click();
            URL.revokeObjectURL(url);
        }
    } catch (error) {
        console.error('Failed to download and display file:', error);
        throw error;
    }
}

/**
 * Example 10: Validate file before upload
 */
export async function uploadWithValidationExample(file: File): Promise<string | null> {
    // Validate file size (max 10MB)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
        alert('文件大小不能超过 10MB');
        return null;
    }

    // Validate file type
    const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!ALLOWED_TYPES.includes(file.type)) {
        alert('只支持 PDF 和 DOCX 格式');
        return null;
    }

    // Upload file
    try {
        const result = await fileService.uploadFile(file);
        return result.file_id;
    } catch (error) {
        console.error('Upload failed:', error);
        return null;
    }
}
