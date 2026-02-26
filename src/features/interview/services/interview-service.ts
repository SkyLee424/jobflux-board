// Interview Service for jobflux-service integration
import { basicServiceAPIClient } from '../../../shared/services/api';
import { BaseService } from '../../../shared/services/base-service';
import { ErrorManager } from '../../../shared/services/error-handling';

// Interview request/response types
export interface InterviewCreateRequest {
    job_description: string;
    interview_type: number; // 1: Tech, 2: HR
    interview_preference: number; // 1: 中性, 2: 偏八股, 3: 偏项目
    is_stress_test: number; // 0: 否, 1: 是
}

export interface InterviewResponse {
    interview_id: string;
    status: number; // 1: 进行中, 2: 已完成, 3: 已中断
}

export interface DimensionScore {
    dimension_id: number;
    score: number;
}

export interface InterviewResult {
    status: number;
    interview_type: number;
    interview_preference: number; // 1: 中性, 2: 偏八股, 3: 偏项目
    is_stress_test: boolean;
    interview_jd: string; // Job description field name from API
    overall_feedback: string;
    strengths: string[];
    weaknesses: string[];
    improvement_suggestions: string[];
    radar_data_snapshot: DimensionScore[];
}

export interface InterviewHistoryItem {
    interview_id: string;
    interview_type: number;
    interview_preference: number;
    is_stress_test: boolean;
    status: number;
    created_at: string;
    overall_feedback: string;
    radar_data_snapshot: DimensionScore[] | null;
}

export interface InterviewHistoryResponse {
    total: number;
    list: InterviewHistoryItem[];
}

export interface PaginationParams {
    page: number;
    size: number;
    interview_type?: number; // 1: Tech, 2: HR
    interview_preference?: number; // 1: 中性, 2: 偏八股, 3: 偏项目
    is_stress_test?: boolean;
}

export interface ChatHistoryMessage {
    role: number; // 1: 面试官 (AI), 2: 候选人 (User)
    content: string;
    created_at: string;
}

export interface ChatHistoryResponse {
    total: number;
    list: ChatHistoryMessage[];
}

/**
 * InterviewService handles interview session management
 */
export class InterviewService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }

    /**
     * Create a new interview session
     * @param config - Interview configuration
     * @returns Interview response with interview_id and status
     */
    async createInterview(config: InterviewCreateRequest): Promise<InterviewResponse> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.post<InterviewResponse>('/interviews', config),
            'interview-create'
        );
    }

    /**
     * Terminate an ongoing interview session
     * @param interviewId - Interview ID to terminate
     * @returns void
     */
    async terminateInterview(interviewId: string): Promise<void> {
        await this.handleAPICall(
            () => basicServiceAPIClient.patch<void>(`/interviews/${interviewId}/terminate`),
            'interview-terminate'
        );
    }

    /**
     * Get interview results
     * @param interviewId - Interview ID
     * @returns Interview result with evaluation metrics
     */
    async getInterviewResults(interviewId: string): Promise<InterviewResult> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<InterviewResult>(`/interviews/${interviewId}/results`),
            'interview-results'
        );
    }

    /**
     * Get interview history with pagination and filters
     * @param pagination - Pagination and filter parameters
     * @returns Interview history response with total count and list
     */
    async getInterviewHistory(pagination: PaginationParams): Promise<InterviewHistoryResponse> {
        const { page, size, interview_type, interview_preference, is_stress_test } = pagination;

        const params = new URLSearchParams({
            page: page.toString(),
            size: size.toString(),
        });

        if (interview_type !== undefined) {
            params.append('interview_type', interview_type.toString());
        }
        if (interview_preference !== undefined) {
            params.append('interview_preference', interview_preference.toString());
        }
        if (is_stress_test !== undefined) {
            params.append('is_stress_test', is_stress_test.toString());
        }

        return await this.handleAPICall(
            () => basicServiceAPIClient.get<InterviewHistoryResponse>(
                `/interviews/history?${params.toString()}`
            ),
            'interview-history'
        );
    }

    /**
     * Get chat history for a specific interview
     * @param interviewId - Interview ID
     * @param pagination - Pagination parameters (page, size)
     * @returns Chat history response with total count and message list
     */
    async getChatHistory(
        interviewId: string,
        pagination: PaginationParams
    ): Promise<ChatHistoryResponse> {
        const { page, size } = pagination;
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<ChatHistoryResponse>(
                `/interviews/${interviewId}/chat_history?page=${page}&size=${size}`
            ),
            'interview-chat-history'
        );
    }
}

// Create singleton instance
export const interviewService = new InterviewService();
