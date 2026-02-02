# File Service Documentation

## Overview

The File Service provides a complete solution for file upload, download, and management using the jobflux-service backend. It implements a three-step upload workflow with presigned URLs for secure and efficient file handling.

## Features

- ✅ Presigned URL-based file upload to object storage
- ✅ Upload progress tracking
- ✅ File download with presigned URLs
- ✅ File metadata retrieval
- ✅ Complete upload workflow automation
- ✅ Error handling and retry support

## Architecture

### Upload Workflow

```
1. Get Presigned URL    →    2. Upload to Storage    →    3. Finalize Upload
   (POST /files)              (PUT to presigned URL)       (POST /finalize)
```

### Download Workflow

```
1. Get Presigned URL    →    2. Download from Storage
   (GET /files/{id}/download)  (GET from presigned URL)
```

## API Reference

### FileService Class

#### `uploadFile(file: File, onProgress?: UploadProgressCallback): Promise<FileUploadResult>`

Complete file upload workflow (recommended method).

**Parameters:**

- `file`: File object to upload
- `onProgress`: Optional callback for progress tracking (0-100)

**Returns:**

- `FileUploadResult` with `file_id`, `file_name`, and `content_type`

**Example:**

```typescript
import { fileService } from "./services/file";

const file = document.querySelector('input[type="file"]').files[0];
const result = await fileService.uploadFile(file, (progress) => {
  console.log(`Upload: ${progress}%`);
});
console.log("File ID:", result.file_id);
```

#### `uploadWithProgress(file: File, onProgress: UploadProgressCallback): Promise<FileUploadResult>`

Upload file with mandatory progress tracking.

**Parameters:**

- `file`: File object to upload
- `onProgress`: Progress callback (0-100)

**Returns:**

- `FileUploadResult` with file information

**Example:**

```typescript
const result = await fileService.uploadWithProgress(file, (progress) => {
  updateProgressBar(progress);
});
```

#### `downloadFile(fileId: string): Promise<Blob>`

Download file from object storage.

**Parameters:**

- `fileId`: File ID returned from upload

**Returns:**

- `Blob` containing file data

**Example:**

```typescript
const blob = await fileService.downloadFile("123");
const url = URL.createObjectURL(blob);
window.open(url, "_blank");
```

#### `getFileMetadata(fileId: string): Promise<FileMetadata>`

Get file metadata information.

**Parameters:**

- `fileId`: File ID

**Returns:**

- `FileMetadata` with file details

**Example:**

```typescript
const metadata = await fileService.getFileMetadata("123");
console.log("File name:", metadata.file_name);
console.log("Size:", metadata.size, "bytes");
console.log("Type:", metadata.content_type);
```

#### `getUploadURL(fileInfo: FileUploadRequest): Promise<UploadURLResponse>`

Get presigned URL for file upload (low-level API).

**Parameters:**

- `fileInfo`: Object with `file_name` and `content_type`

**Returns:**

- `UploadURLResponse` with presigned URL and file_id

**Example:**

```typescript
const response = await fileService.getUploadURL({
  file_name: "resume.pdf",
  content_type: "application/pdf",
});
console.log("Upload URL:", response.upload_url);
console.log("File ID:", response.file_id);
```

#### `uploadToStorage(file: File, uploadUrl: string, onProgress?: UploadProgressCallback): Promise<void>`

Upload file to object storage using presigned URL (low-level API).

**Parameters:**

- `file`: File object to upload
- `uploadUrl`: Presigned upload URL
- `onProgress`: Optional progress callback

**Returns:**

- `void`

**Example:**

```typescript
await fileService.uploadToStorage(file, uploadUrl, (progress) => {
  console.log(`Progress: ${progress}%`);
});
```

#### `finalizeUpload(fileId: string): Promise<void>`

Finalize file upload (notify backend) (low-level API).

**Parameters:**

- `fileId`: File ID from getUploadURL

**Returns:**

- `void`

**Example:**

```typescript
await fileService.finalizeUpload("123");
```

#### `getDownloadURL(fileId: string): Promise<DownloadURLResponse>`

Get presigned URL for file download (low-level API).

**Parameters:**

- `fileId`: File ID

**Returns:**

- `DownloadURLResponse` with presigned URL

**Example:**

```typescript
const response = await fileService.getDownloadURL("123");
console.log("Download URL:", response.download_url);
console.log("Expires in:", response.expire_in, "seconds");
```

## Type Definitions

### FileUploadRequest

```typescript
interface FileUploadRequest {
  file_name: string;
  content_type: string;
}
```

### UploadURLResponse

```typescript
interface UploadURLResponse {
  file_id: string;
  bucket: string;
  object_key: string;
  upload_url: string;
  expire_in: number;
}
```

### FileUploadResult

```typescript
interface FileUploadResult {
  file_id: string;
  file_name: string;
  content_type: string;
}
```

### FileMetadata

```typescript
interface FileMetadata {
  file_id: string;
  file_name: string;
  content_type: string;
  size: number;
  created_at: string;
}
```

### DownloadURLResponse

```typescript
interface DownloadURLResponse {
  download_url: string;
  expire_in: number;
}
```

### UploadProgressCallback

```typescript
type UploadProgressCallback = (progress: number) => void;
```

## Usage Examples

### Basic Upload

```typescript
import { fileService } from "./services/file";

async function handleFileUpload(file: File) {
  try {
    const result = await fileService.uploadFile(file);
    console.log("Upload successful:", result.file_id);
  } catch (error) {
    console.error("Upload failed:", error);
  }
}
```

### Upload with Progress Bar

```typescript
async function uploadWithProgress(file: File) {
  const progressBar = document.getElementById("progress-bar");

  try {
    const result = await fileService.uploadFile(file, (progress) => {
      progressBar.style.width = `${progress}%`;
      progressBar.textContent = `${Math.round(progress)}%`;
    });

    console.log("Upload complete:", result.file_id);
  } catch (error) {
    console.error("Upload failed:", error);
  }
}
```

### Download File

```typescript
async function downloadFile(fileId: string) {
  try {
    const blob = await fileService.downloadFile(fileId);

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "downloaded-file";
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Download failed:", error);
  }
}
```

### Get File Information

```typescript
async function showFileInfo(fileId: string) {
  try {
    const metadata = await fileService.getFileMetadata(fileId);

    console.log("File Information:");
    console.log("- Name:", metadata.file_name);
    console.log("- Type:", metadata.content_type);
    console.log("- Size:", (metadata.size / 1024).toFixed(2), "KB");
    console.log("- Created:", metadata.created_at);
  } catch (error) {
    console.error("Failed to get file info:", error);
  }
}
```

### Manual Upload Workflow

```typescript
async function manualUpload(file: File) {
  try {
    // Step 1: Get presigned URL
    const uploadResponse = await fileService.getUploadURL({
      file_name: file.name,
      content_type: file.type,
    });

    // Step 2: Upload to storage
    await fileService.uploadToStorage(
      file,
      uploadResponse.upload_url,
      (progress) => console.log(`${progress}%`),
    );

    // Step 3: Finalize
    await fileService.finalizeUpload(uploadResponse.file_id);

    return uploadResponse.file_id;
  } catch (error) {
    console.error("Manual upload failed:", error);
    throw error;
  }
}
```

### Upload with Validation

```typescript
async function uploadWithValidation(file: File) {
  // Validate file size (max 10MB)
  const MAX_SIZE = 10 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    throw new Error("文件大小不能超过 10MB");
  }

  // Validate file type
  const ALLOWED_TYPES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("只支持 PDF 和 DOCX 格式");
  }

  // Upload
  return await fileService.uploadFile(file);
}
```

### Upload Multiple Files

```typescript
async function uploadMultipleFiles(files: File[]) {
  const results = await Promise.allSettled(
    files.map((file) => fileService.uploadFile(file)),
  );

  const successful = results.filter((r) => r.status === "fulfilled");
  const failed = results.filter((r) => r.status === "rejected");

  console.log(`Uploaded ${successful.length} of ${files.length} files`);

  return successful.map((r) => (r as PromiseFulfilledResult<any>).value);
}
```

## Error Handling

The File Service integrates with the API error handling system and provides user-friendly error messages:

### Common Errors

- **FILE_NOT_EXIST (70001)**: File not found
- **UNKNOWN_FILE_TYPE (70002)**: Unsupported file format
- **INTERNAL_ERROR (10001)**: System error (retryable)
- **TOKEN_EXPIRED (20001)**: Authentication expired (redirects to login)

### Error Handling Example

```typescript
async function uploadWithErrorHandling(file: File) {
  try {
    return await fileService.uploadFile(file);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("不支持的文件格式")) {
        alert("不支持的文件格式，请上传 PDF 或 DOCX 文件");
      } else if (error.message.includes("文件不存在")) {
        alert("文件不存在或已被删除");
      } else if (error.message.includes("系统繁忙")) {
        alert("系统繁忙，请稍后再试");
      } else {
        alert("上传失败，请重试");
      }
    }
    return null;
  }
}
```

## Integration with Components

### React Component Example

```typescript
import React, { useState } from 'react';
import { fileService } from './services/file';

function FileUploadComponent() {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [fileId, setFileId] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setProgress(0);

        try {
            const result = await fileService.uploadFile(file, (p) => {
                setProgress(p);
            });

            setFileId(result.file_id);
            alert('上传成功！');
        } catch (error) {
            console.error('Upload failed:', error);
            alert('上传失败，请重试');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div>
            <input
                type="file"
                onChange={handleFileChange}
                disabled={uploading}
            />
            {uploading && (
                <div>
                    <progress value={progress} max={100} />
                    <span>{Math.round(progress)}%</span>
                </div>
            )}
            {fileId && <p>File ID: {fileId}</p>}
        </div>
    );
}
```

## Best Practices

1. **Always use `uploadFile()` for complete workflow**: This method handles all three steps automatically
2. **Implement progress tracking for large files**: Provide user feedback during upload
3. **Validate files before upload**: Check file size and type on client side
4. **Handle errors gracefully**: Provide clear error messages to users
5. **Clean up object URLs**: Always call `URL.revokeObjectURL()` after use
6. **Use file_id for references**: Store file_id instead of full file data
7. **Implement retry logic**: Use RetryManager for network errors

## Testing

See `services/file-usage-example.ts` for comprehensive usage examples and test scenarios.

## Related Services

- **API Client** (`services/api.ts`): Base HTTP client with authentication
- **Auth Service** (`services/auth.ts`): User authentication management
- **Resume Service** (`services/resume.ts`): Resume parsing integration

## Support

For issues or questions, refer to:

- API Documentation: `apis.md`
- Design Document: `.kiro/specs/gemini-to-jobflux-migration/design.md`
- Requirements: `.kiro/specs/gemini-to-jobflux-migration/requirements.md`
