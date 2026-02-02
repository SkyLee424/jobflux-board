// File Service Tests
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FileService } from './file';
import { basicServiceAPIClient } from './api';

// Mock the API client
vi.mock('./api', () => ({
    basicServiceAPIClient: {
        post: vi.fn(),
        get: vi.fn(),
    },
}));

describe('FileService', () => {
    let fileService: FileService;

    beforeEach(() => {
        fileService = new FileService();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('getUploadURL', () => {
        it('should get presigned upload URL', async () => {
            const mockResponse = {
                file_id: '123',
                bucket: 'jobflux',
                object_key: 'resume/uid_1/test.pdf',
                upload_url: 'https://example.com/upload',
                expire_in: 3600,
            };

            vi.mocked(basicServiceAPIClient.post).mockResolvedValue(mockResponse);

            const result = await fileService.getUploadURL({
                file_name: 'test.pdf',
                content_type: 'application/pdf',
            });

            expect(result).toEqual(mockResponse);
            expect(basicServiceAPIClient.post).toHaveBeenCalledWith('/files', {
                file_name: 'test.pdf',
                content_type: 'application/pdf',
            });
        });
    });

    describe('finalizeUpload', () => {
        it('should finalize file upload', async () => {
            vi.mocked(basicServiceAPIClient.post).mockResolvedValue(undefined);

            await fileService.finalizeUpload('123');

            expect(basicServiceAPIClient.post).toHaveBeenCalledWith('/files/finalize', {
                file_id: 123,
            });
        });
    });

    describe('getDownloadURL', () => {
        it('should get presigned download URL', async () => {
            const mockResponse = {
                download_url: 'https://example.com/download',
                expire_in: 3600,
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await fileService.getDownloadURL('123');

            expect(result).toEqual(mockResponse);
            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/files/123/download');
        });
    });

    describe('getFileMetadata', () => {
        it('should get file metadata', async () => {
            const mockMetadata = {
                file_id: '123',
                file_name: 'test.pdf',
                content_type: 'application/pdf',
                size: 1024,
                created_at: '2026-01-01 00:00:00',
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockMetadata);

            const result = await fileService.getFileMetadata('123');

            expect(result).toEqual(mockMetadata);
            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/files/123');
        });
    });

    describe('uploadToStorage', () => {
        it('should upload file to presigned URL', async () => {
            const mockFile = new File(['test content'], 'test.pdf', {
                type: 'application/pdf',
            });

            // Mock XMLHttpRequest
            const mockXHR = {
                open: vi.fn(),
                setRequestHeader: vi.fn(),
                send: vi.fn(),
                upload: {
                    addEventListener: vi.fn(),
                },
                addEventListener: vi.fn((event, handler) => {
                    if (event === 'load') {
                        // Simulate successful upload
                        setTimeout(() => {
                            (mockXHR as any).status = 200;
                            handler();
                        }, 0);
                    }
                }),
                status: 200,
            };

            global.XMLHttpRequest = vi.fn(() => mockXHR) as any;

            await fileService.uploadToStorage(mockFile, 'https://example.com/upload');

            expect(mockXHR.open).toHaveBeenCalledWith('PUT', 'https://example.com/upload');
            expect(mockXHR.setRequestHeader).toHaveBeenCalledWith(
                'Content-Type',
                'application/pdf'
            );
            expect(mockXHR.send).toHaveBeenCalledWith(mockFile);
        });

        it('should track upload progress', async () => {
            const mockFile = new File(['test content'], 'test.pdf', {
                type: 'application/pdf',
            });

            const progressCallback = vi.fn();

            const mockXHR = {
                open: vi.fn(),
                setRequestHeader: vi.fn(),
                send: vi.fn(),
                upload: {
                    addEventListener: vi.fn((event, handler) => {
                        if (event === 'progress') {
                            // Simulate progress event
                            handler({
                                lengthComputable: true,
                                loaded: 512,
                                total: 1024,
                            });
                        }
                    }),
                },
                addEventListener: vi.fn((event, handler) => {
                    if (event === 'load') {
                        setTimeout(() => {
                            (mockXHR as any).status = 200;
                            handler();
                        }, 0);
                    }
                }),
                status: 200,
            };

            global.XMLHttpRequest = vi.fn(() => mockXHR) as any;

            await fileService.uploadToStorage(
                mockFile,
                'https://example.com/upload',
                progressCallback
            );

            expect(progressCallback).toHaveBeenCalledWith(50);
        });
    });

    describe('uploadFile', () => {
        it('should complete full upload workflow', async () => {
            const mockFile = new File(['test content'], 'test.pdf', {
                type: 'application/pdf',
            });

            const mockUploadResponse = {
                file_id: '123',
                bucket: 'jobflux',
                object_key: 'resume/uid_1/test.pdf',
                upload_url: 'https://example.com/upload',
                expire_in: 3600,
            };

            vi.mocked(basicServiceAPIClient.post).mockResolvedValue(mockUploadResponse);

            // Mock uploadToStorage
            const mockXHR = {
                open: vi.fn(),
                setRequestHeader: vi.fn(),
                send: vi.fn(),
                upload: { addEventListener: vi.fn() },
                addEventListener: vi.fn((event, handler) => {
                    if (event === 'load') {
                        setTimeout(() => {
                            (mockXHR as any).status = 200;
                            handler();
                        }, 0);
                    }
                }),
                status: 200,
            };

            global.XMLHttpRequest = vi.fn(() => mockXHR) as any;

            const result = await fileService.uploadFile(1, mockFile);

            expect(result).toEqual({
                file_id: '123',
                file_name: 'test.pdf',
                content_type: 'application/pdf',
            });

            // Verify all steps were called
            expect(basicServiceAPIClient.post).toHaveBeenCalledWith('/files', {
                file_type: 1,
                file_name: 'test.pdf',
                content_type: 'application/pdf',
            });

            expect(basicServiceAPIClient.post).toHaveBeenCalledWith('/files/finalize', {
                file_id: 123,
            });
        });
    });

    describe('downloadFile', () => {
        it('should download file from presigned URL', async () => {
            const mockDownloadResponse = {
                download_url: 'https://example.com/download',
                expire_in: 3600,
            };

            const mockBlob = new Blob(['test content'], { type: 'application/pdf' });

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockDownloadResponse);

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                blob: () => Promise.resolve(mockBlob),
            });

            const result = await fileService.downloadFile('123');

            expect(result).toEqual(mockBlob);
            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/files/123/download');
            expect(global.fetch).toHaveBeenCalledWith('https://example.com/download');
        });

        it('should throw error on download failure', async () => {
            const mockDownloadResponse = {
                download_url: 'https://example.com/download',
                expire_in: 3600,
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockDownloadResponse);

            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                status: 404,
            });

            await expect(fileService.downloadFile('123')).rejects.toThrow(
                'Download failed with status 404'
            );
        });
    });
});
