// Interview Service Tests
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InterviewService } from './interview-service';
import { basicServiceAPIClient } from '../../../shared/services/api';

// Mock the API client
vi.mock('../../../shared/services/api', () => ({
    basicServiceAPIClient: {
        post: vi.fn(),
        patch: vi.fn(),
        get: vi.fn(),
    },
}));

describe('InterviewService', () => {
    let interviewService: InterviewService;

    beforeEach(() => {
        interviewService = new InterviewService();
        vi.clearAllMocks();
    });

    describe('createInterview', () => {
        it('should create a new interview session', async () => {
            const mockRequest = {
                job_description: '后端开发工程师',
                interview_type: 1,
                interview_preference: 2,
                is_stress_test: 0,
            };

            const mockResponse = {
                interview_id: '123',
                status: 1,
            };

            vi.mocked(basicServiceAPIClient.post).mockResolvedValue(mockResponse);

            const result = await interviewService.createInterview(mockRequest);

            expect(basicServiceAPIClient.post).toHaveBeenCalledWith('/interviews', mockRequest);
            expect(result).toEqual(mockResponse);
            expect(result.interview_id).toBe('123');
            expect(result.status).toBe(1);
        });
    });

    describe('terminateInterview', () => {
        it('should terminate an interview session', async () => {
            const interviewId = '123';

            vi.mocked(basicServiceAPIClient.patch).mockResolvedValue(undefined);

            await interviewService.terminateInterview(interviewId);

            expect(basicServiceAPIClient.patch).toHaveBeenCalledWith('/interviews/123/terminate');
        });
    });

    describe('getInterviewResults', () => {
        it('should get interview results', async () => {
            const interviewId = '123';
            const mockResult = {
                status: 2,
                interview_type: 1,
                is_stress_test: false,
                overall_feedback: '表现优秀',
                strengths: ['技术扎实', '沟通清晰'],
                weaknesses: ['经验不足'],
                improvement_suggestions: ['多做项目'],
                radar_data_snapshot: [
                    { dimension_id: 1, score: 85 },
                    { dimension_id: 2, score: 78 },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResult);

            const result = await interviewService.getInterviewResults(interviewId);

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/interviews/123/results');
            expect(result).toEqual(mockResult);
            expect(result.overall_feedback).toBe('表现优秀');
            expect(result.radar_data_snapshot).toHaveLength(2);
        });
    });

    describe('getInterviewHistory', () => {
        it('should get interview history with pagination', async () => {
            const pagination = { page: 1, size: 10 };
            const mockHistory = {
                total: 2,
                list: [
                    {
                        interview_id: '123',
                        interview_type: 1,
                        is_stress_test: false,
                        status: 2,
                        created_at: '2026-02-02 10:00:00',
                        overall_feedback: '表现优秀',
                        radar_data_snapshot: [
                            { dimension_id: 1, score: 85 },
                        ],
                    },
                    {
                        interview_id: '124',
                        interview_type: 2,
                        is_stress_test: true,
                        status: 3,
                        created_at: '2026-02-01 10:00:00',
                        overall_feedback: '',
                        radar_data_snapshot: null,
                    },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockHistory);

            const result = await interviewService.getInterviewHistory(pagination);

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/interviews/history?page=1&size=10');
            expect(result.total).toBe(2);
            expect(result.list).toHaveLength(2);
            expect(result.list[0].interview_id).toBe('123');
        });
    });

    describe('getChatHistory', () => {
        it('should get chat history for an interview', async () => {
            const interviewId = '123';
            const pagination = { page: 1, size: 10 };
            const mockChatHistory = {
                total: 3,
                list: [
                    {
                        role: 1,
                        content: '你好，请介绍一下你自己',
                        created_at: '2026-02-02 10:00:00',
                    },
                    {
                        role: 2,
                        content: 'http://example.com/audio.mp3',
                        created_at: '2026-02-02 10:01:00',
                    },
                    {
                        role: 1,
                        content: '很好，接下来聊聊你的项目经验',
                        created_at: '2026-02-02 10:02:00',
                    },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockChatHistory);

            const result = await interviewService.getChatHistory(interviewId, pagination);

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith(
                '/interviews/123/chat_history?page=1&size=10'
            );
            expect(result.total).toBe(3);
            expect(result.list).toHaveLength(3);
            expect(result.list[0].role).toBe(1);
            expect(result.list[1].role).toBe(2);
        });
    });
});
