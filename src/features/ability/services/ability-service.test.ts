import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AbilityService } from './ability-service';
import { basicServiceAPIClient } from '@shared/services/api';

// Mock the API client
vi.mock('@shared/services/api', () => ({
    basicServiceAPIClient: {
        get: vi.fn(),
    },
}));

describe('AbilityService', () => {
    let abilityService: AbilityService;

    beforeEach(() => {
        abilityService = new AbilityService();
        vi.clearAllMocks();
    });

    describe('getDimensions', () => {
        it('should fetch dimensions list', async () => {
            const mockResponse = {
                dimensions: [
                    { id: 1, name: 'Technical Depth', cn_name: '专业技术深度' },
                    { id: 2, name: 'Cognitive & Logical Ability', cn_name: '逻辑思维能力' },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getDimensions();

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/abilities/dimensions');
            expect(result).toEqual(mockResponse);
            expect(result.dimensions).toHaveLength(2);
        });
    });

    describe('getTags', () => {
        it('should fetch tags list', async () => {
            const mockResponse = {
                tags: [
                    { id: 1, dimension_id: 1, name: '', cn_name: '基础理论功底' },
                    { id: 2, dimension_id: 1, name: '', cn_name: '技术栈熟练度' },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getTags();

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/abilities/tags');
            expect(result).toEqual(mockResponse);
            expect(result.tags).toHaveLength(2);
        });
    });

    describe('getAbilities', () => {
        it('should fetch abilities for a specific dimension', async () => {
            const mockResponse = {
                weighted_score: 78.1,
                abilities: [
                    { tag_id: 1, current_score: 78.1 },
                    { tag_id: 2, current_score: 75.5 },
                ],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAbilities(1);

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith('/abilities?dimension_type=1');
            expect(result).toEqual(mockResponse);
            expect(result.weighted_score).toBe(78.1);
            expect(result.abilities).toHaveLength(2);
        });

        it('should throw error for invalid dimension type (too low)', async () => {
            await expect(abilityService.getAbilities(0)).rejects.toThrow(
                'Invalid dimension type. Must be between 1 and 5.'
            );
        });

        it('should throw error for invalid dimension type (too high)', async () => {
            await expect(abilityService.getAbilities(6)).rejects.toThrow(
                'Invalid dimension type. Must be between 1 and 5.'
            );
        });
    });

    describe('getAbilityTrends', () => {
        it('should fetch ability trends for 7 days', async () => {
            const mockResponse = {
                labels: ['2026-01-12', '2026-01-16', '2026-01-19'],
                scores: [45, 48.5, 52],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAbilityTrends(1, '7d');

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith(
                '/abilities/trends?dimension_type=1&range=7d'
            );
            expect(result).toEqual(mockResponse);
            expect(result.labels).toHaveLength(3);
            expect(result.scores).toHaveLength(3);
        });

        it('should fetch ability trends for 30 days', async () => {
            const mockResponse = {
                labels: ['2026-01-01', '2026-01-15', '2026-01-30'],
                scores: [40, 55, 70],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAbilityTrends(2, '30d');

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith(
                '/abilities/trends?dimension_type=2&range=30d'
            );
            expect(result).toEqual(mockResponse);
        });

        it('should default to 7d range if not specified', async () => {
            const mockResponse = {
                labels: ['2026-01-12'],
                scores: [50],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            await abilityService.getAbilityTrends(1);

            expect(basicServiceAPIClient.get).toHaveBeenCalledWith(
                '/abilities/trends?dimension_type=1&range=7d'
            );
        });

        it('should throw error for invalid dimension type', async () => {
            await expect(abilityService.getAbilityTrends(0, '7d')).rejects.toThrow(
                'Invalid dimension type. Must be between 1 and 5.'
            );
        });

        it('should throw error for invalid range', async () => {
            await expect(
                abilityService.getAbilityTrends(1, '90d' as any)
            ).rejects.toThrow('Invalid range. Must be "7d" or "30d".');
        });
    });

    describe('getAllAbilities', () => {
        it('should fetch abilities for all dimensions', async () => {
            const mockResponse = {
                weighted_score: 75.0,
                abilities: [{ tag_id: 1, current_score: 75.0 }],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAllAbilities();

            expect(basicServiceAPIClient.get).toHaveBeenCalledTimes(5);
            expect(Object.keys(result)).toHaveLength(5);
            expect(result[1]).toEqual(mockResponse);
            expect(result[5]).toEqual(mockResponse);
        });

        it('should continue fetching even if one dimension fails', async () => {
            vi.mocked(basicServiceAPIClient.get)
                .mockResolvedValueOnce({ weighted_score: 70, abilities: [] })
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce({ weighted_score: 80, abilities: [] })
                .mockResolvedValueOnce({ weighted_score: 75, abilities: [] })
                .mockResolvedValueOnce({ weighted_score: 85, abilities: [] });

            const result = await abilityService.getAllAbilities();

            expect(basicServiceAPIClient.get).toHaveBeenCalledTimes(5);
            expect(Object.keys(result)).toHaveLength(4);
            expect(result[1]).toBeDefined();
            expect(result[2]).toBeUndefined();
            expect(result[3]).toBeDefined();
        });
    });

    describe('getAllTrends', () => {
        it('should fetch trends for all dimensions with default range', async () => {
            const mockResponse = {
                labels: ['2026-01-12'],
                scores: [50],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAllTrends();

            expect(basicServiceAPIClient.get).toHaveBeenCalledTimes(5);
            expect(Object.keys(result)).toHaveLength(5);
            expect(result[1]).toEqual(mockResponse);
        });

        it('should fetch trends for all dimensions with 30d range', async () => {
            const mockResponse = {
                labels: ['2026-01-01', '2026-01-30'],
                scores: [40, 70],
            };

            vi.mocked(basicServiceAPIClient.get).mockResolvedValue(mockResponse);

            const result = await abilityService.getAllTrends('30d');

            expect(basicServiceAPIClient.get).toHaveBeenCalledTimes(5);
            expect(basicServiceAPIClient.get).toHaveBeenCalledWith(
                '/abilities/trends?dimension_type=1&range=30d'
            );
        });

        it('should continue fetching even if one dimension fails', async () => {
            vi.mocked(basicServiceAPIClient.get)
                .mockResolvedValueOnce({ labels: [], scores: [] })
                .mockResolvedValueOnce({ labels: [], scores: [] })
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce({ labels: [], scores: [] })
                .mockResolvedValueOnce({ labels: [], scores: [] });

            const result = await abilityService.getAllTrends('7d');

            expect(basicServiceAPIClient.get).toHaveBeenCalledTimes(5);
            expect(Object.keys(result)).toHaveLength(4);
            expect(result[3]).toBeUndefined();
        });
    });
});
