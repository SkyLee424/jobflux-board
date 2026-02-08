// Resume Service Tests
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ResumeService, ResumeStatus } from './resume-service';
import { basicServiceAPIClient, cognitiveServiceAPIClient } from '@shared/services/api';

describe('ResumeService', () => {
    let resumeService: ResumeService;

    beforeEach(() => {
        resumeService = new ResumeService();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('parseResume', () => {
        it('should call cognitive service API to parse resume', async () => {
            const mockResponse = {
                resume_id: '123',
                status: ResumeStatus.PARSING,
            };

            const postSpy = vi.spyOn(cognitiveServiceAPIClient, 'post').mockResolvedValue(mockResponse);

            const result = await resumeService.parseResume(456);

            expect(postSpy).toHaveBeenCalledWith('/cognitive/resumes/parse', { file_id: 456 });
            expect(result).toEqual(mockResponse);
        });
    });

    describe('getResume', () => {
        it('should fetch resume details from basic service API', async () => {
            const mockResumeData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '{"skills":["Go","React"]}',
                target_job: 'Backend Developer',
                status: ResumeStatus.SUCCESS,
                updated_at: '2026-02-02 10:00:00',
            };

            const getSpy = vi.spyOn(basicServiceAPIClient, 'get').mockResolvedValue(mockResumeData);

            const result = await resumeService.getResume();

            expect(getSpy).toHaveBeenCalledWith('/resumes');
            expect(result).toEqual(mockResumeData);
        });
    });

    describe('parseResumeJson', () => {
        it('should parse valid JSON string to object', () => {
            const jsonString = '{"skills":["Go","React"],"projects":["Project A"]}';
            const result = resumeService.parseResumeJson(jsonString);

            expect(result).toEqual({
                skills: ['Go', 'React'],
                projects: ['Project A'],
            });
        });

        it('should return empty object for invalid JSON', () => {
            const invalidJson = 'not a valid json';
            const result = resumeService.parseResumeJson(invalidJson);

            expect(result).toEqual({});
        });
    });

    describe('pollResumeStatus', () => {
        it('should return resume data when parsing succeeds', async () => {
            const mockResumeData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '{"skills":["Go"]}',
                target_job: 'Backend Developer',
                status: ResumeStatus.SUCCESS,
                updated_at: '2026-02-02 10:00:00',
            };

            vi.spyOn(basicServiceAPIClient, 'get').mockResolvedValue(mockResumeData);

            const result = await resumeService.pollResumeStatus({
                maxAttempts: 5,
                interval: 100,
            });

            expect(result).toEqual(mockResumeData);
        });

        it('should throw error when parsing fails', async () => {
            const mockResumeData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '',
                target_job: 'Backend Developer',
                status: ResumeStatus.FAILED,
                updated_at: '2026-02-02 10:00:00',
            };

            vi.spyOn(basicServiceAPIClient, 'get').mockResolvedValue(mockResumeData);

            await expect(
                resumeService.pollResumeStatus({
                    maxAttempts: 5,
                    interval: 100,
                })
            ).rejects.toThrow('Resume parsing failed');
        });

        it('should poll multiple times until success', async () => {
            const parsingData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '',
                target_job: 'Backend Developer',
                status: ResumeStatus.PARSING,
                updated_at: '2026-02-02 10:00:00',
            };

            const successData = {
                ...parsingData,
                resume_json: '{"skills":["Go"]}',
                status: ResumeStatus.SUCCESS,
            };

            const getSpy = vi
                .spyOn(basicServiceAPIClient, 'get')
                .mockResolvedValueOnce(parsingData)
                .mockResolvedValueOnce(parsingData)
                .mockResolvedValueOnce(successData);

            const result = await resumeService.pollResumeStatus({
                maxAttempts: 5,
                interval: 50,
            });

            expect(getSpy).toHaveBeenCalledTimes(3);
            expect(result).toEqual(successData);
        });

        it('should call onProgress callback during polling', async () => {
            const parsingData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '',
                target_job: 'Backend Developer',
                status: ResumeStatus.PARSING,
                updated_at: '2026-02-02 10:00:00',
            };

            const successData = {
                ...parsingData,
                resume_json: '{"skills":["Go"]}',
                status: ResumeStatus.SUCCESS,
            };

            vi.spyOn(basicServiceAPIClient, 'get')
                .mockResolvedValueOnce(parsingData)
                .mockResolvedValueOnce(successData);

            const onProgress = vi.fn();

            await resumeService.pollResumeStatus({
                maxAttempts: 5,
                interval: 50,
                onProgress,
            });

            expect(onProgress).toHaveBeenCalledTimes(2);
            expect(onProgress).toHaveBeenNthCalledWith(1, 1, ResumeStatus.PARSING);
            expect(onProgress).toHaveBeenNthCalledWith(2, 2, ResumeStatus.SUCCESS);
        });

        it('should throw error when max attempts exceeded', async () => {
            const parsingData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '',
                target_job: 'Backend Developer',
                status: ResumeStatus.PARSING,
                updated_at: '2026-02-02 10:00:00',
            };

            vi.spyOn(basicServiceAPIClient, 'get').mockResolvedValue(parsingData);

            await expect(
                resumeService.pollResumeStatus({
                    maxAttempts: 3,
                    interval: 50,
                })
            ).rejects.toThrow('Resume parsing timeout: max polling attempts exceeded');
        });
    });

    describe('uploadAndParseResume', () => {
        it('should trigger parsing and poll for completion', async () => {
            const parseResponse = {
                resume_id: '123',
                status: ResumeStatus.PARSING,
            };

            const finalData = {
                resume_id: '123',
                resume_file_id: '456',
                resume_json: '{"skills":["Go"]}',
                target_job: 'Backend Developer',
                status: ResumeStatus.SUCCESS,
                updated_at: '2026-02-02 10:00:00',
            };

            vi.spyOn(cognitiveServiceAPIClient, 'post').mockResolvedValue(parseResponse);
            vi.spyOn(basicServiceAPIClient, 'get').mockResolvedValue(finalData);

            const result = await resumeService.uploadAndParseResume(456, {
                maxAttempts: 5,
                interval: 50,
            });

            expect(result).toEqual(finalData);
        });
    });

    describe('status check helpers', () => {
        it('should correctly identify parsing complete status', () => {
            expect(resumeService.isParsingComplete(ResumeStatus.SUCCESS)).toBe(true);
            expect(resumeService.isParsingComplete(ResumeStatus.FAILED)).toBe(true);
            expect(resumeService.isParsingComplete(ResumeStatus.PARSING)).toBe(false);
        });

        it('should correctly identify parsing success status', () => {
            expect(resumeService.isParsingSuccess(ResumeStatus.SUCCESS)).toBe(true);
            expect(resumeService.isParsingSuccess(ResumeStatus.FAILED)).toBe(false);
            expect(resumeService.isParsingSuccess(ResumeStatus.PARSING)).toBe(false);
        });

        it('should correctly identify parsing failed status', () => {
            expect(resumeService.isParsingFailed(ResumeStatus.FAILED)).toBe(true);
            expect(resumeService.isParsingFailed(ResumeStatus.SUCCESS)).toBe(false);
            expect(resumeService.isParsingFailed(ResumeStatus.PARSING)).toBe(false);
        });
    });
});
