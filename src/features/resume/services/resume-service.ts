// Resume Service for jobflux-service integration
import { basicServiceAPIClient, cognitiveServiceAPIClient } from '@shared/services/api';
import { BaseService } from '@shared/services/base-service';
import { ErrorManager } from '@shared/services/error-handling';

// Resume service request/response types

/**
 * Resume parse request
 */
export interface ResumeParseRequest {
    file_id: number;
}

/**
 * Resume parse response
 */
export interface ResumeParseResponse {
    resume_id: string;
    status: number; // 1: parsing, 2: success, 3: failed
}

/**
 * Resume data structure
 */
export interface ResumeData {
    resume_id: string;
    resume_file_id: string;
    resume_json: string; // JSON string containing parsed resume data
    target_job: string;
    status: number; // 1: parsing, 2: success, 3: failed
    updated_at: string;
}

/**
 * Parsed resume content structure
 */
export interface ParsedResumeContent {
    skills?: string[];
    projects?: string[];
    educations?: string[];
    work_experience?: string[];
}

/**
 * Resume status enum
 */
export enum ResumeStatus {
    PARSING = 1,
    SUCCESS = 2,
    FAILED = 3,
}

/**
 * Polling options
 */
export interface PollingOptions {
    maxAttempts?: number; // Maximum polling attempts (default: 30)
    interval?: number; // Polling interval in milliseconds (default: 2000)
    onProgress?: (attempt: number, status: number) => void; // Progress callback
}

/**
 * ResumeService handles resume parsing and management
 */
export class ResumeService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }

    /**
     * Parse resume file
     * @param fileId - File ID of the uploaded resume
     * @returns Resume parse response with resume_id and initial status
     */
    async parseResume(fileId: number): Promise<ResumeParseResponse> {
        return await this.handleAPICall(
            () => cognitiveServiceAPIClient.post<ResumeParseResponse>(
                '/cognitive/resumes/parse',
                { file_id: fileId }
            ),
            'resume-parse'
        );
    }

    /**
     * Get resume details
     * @returns Resume data with parsed content
     */
    async getResume(): Promise<ResumeData> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<ResumeData>('/resumes'),
            'resume-get'
        );
    }

    /**
     * Parse resume JSON string to structured object
     * @param resumeJson - JSON string from resume_json field
     * @returns Parsed resume content
     */
    parseResumeJson(resumeJson: string): ParsedResumeContent {
        try {
            return JSON.parse(resumeJson);
        } catch (error) {
            console.error('Failed to parse resume JSON:', error);
            return {};
        }
    }

    /**
     * Poll resume parsing status until completion or failure
     * @param options - Polling configuration options
     * @returns Final resume data when parsing completes
     * @throws Error if parsing fails or max attempts exceeded
     */
    async pollResumeStatus(options: PollingOptions = {}): Promise<ResumeData> {
        const {
            maxAttempts = 30,
            interval = 2000,
            onProgress,
        } = options;

        let attempt = 0;

        while (attempt < maxAttempts) {
            attempt++;

            try {
                const resumeData = await this.getResume();

                // Notify progress
                if (onProgress) {
                    onProgress(attempt, resumeData.status);
                }

                // Check status
                if (resumeData.status === ResumeStatus.SUCCESS) {
                    return resumeData;
                }

                if (resumeData.status === ResumeStatus.FAILED) {
                    throw new Error('Resume parsing failed');
                }

                // Status is PARSING, continue polling
                if (attempt < maxAttempts) {
                    await this.sleep(interval);
                }
            } catch (error) {
                // If it's a parsing failure, throw immediately
                if (error instanceof Error && error.message === 'Resume parsing failed') {
                    throw error;
                }

                // For other errors (network, etc.), retry
                console.warn(`Polling attempt ${attempt} failed:`, error);

                if (attempt < maxAttempts) {
                    await this.sleep(interval);
                } else {
                    throw new Error('Failed to poll resume status: max attempts exceeded');
                }
            }
        }

        throw new Error('Resume parsing timeout: max polling attempts exceeded');
    }

    /**
     * Complete resume upload and parse workflow
     * Combines parseResume and pollResumeStatus
     * @param fileId - File ID of the uploaded resume
     * @param options - Polling configuration options
     * @returns Final resume data when parsing completes
     */
    async uploadAndParseResume(
        fileId: number,
        options: PollingOptions = {}
    ): Promise<ResumeData> {
        // Step 1: Trigger resume parsing
        await this.parseResume(fileId);

        // Step 2: Poll for parsing completion
        return await this.pollResumeStatus(options);
    }

    /**
     * Check if resume parsing is complete
     * @param status - Resume status code
     * @returns true if parsing is complete (success or failed)
     */
    isParsingComplete(status: number): boolean {
        return status === ResumeStatus.SUCCESS || status === ResumeStatus.FAILED;
    }

    /**
     * Check if resume parsing was successful
     * @param status - Resume status code
     * @returns true if parsing succeeded
     */
    isParsingSuccess(status: number): boolean {
        return status === ResumeStatus.SUCCESS;
    }

    /**
     * Check if resume parsing failed
     * @param status - Resume status code
     * @returns true if parsing failed
     */
    isParsingFailed(status: number): boolean {
        return status === ResumeStatus.FAILED;
    }

    /**
     * Sleep for a specified duration
     * @param ms - Duration in milliseconds
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Create singleton instance
export const resumeService = new ResumeService();
