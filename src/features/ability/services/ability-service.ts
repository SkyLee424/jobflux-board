// Ability Assessment Service for jobflux-service integration
import { basicServiceAPIClient } from '@shared/services/api';
import { BaseService } from '@shared/services/base-service';
import { ErrorManager } from '@shared/services/error-handling';

// Dimension data structure
export interface Dimension {
    id: number;
    name: string;
    cn_name: string;
}

// Tag data structure
export interface Tag {
    id: number;
    dimension_id: number;
    name: string;
    cn_name: string;
}

// Ability score for a specific tag
export interface AbilityScore {
    tag_id: number;
    current_score: number;
}

// Abilities response with weighted score
export interface AbilitiesResponse {
    weighted_score: number;
    abilities: AbilityScore[];
}

// Trends response with time series data
export interface TrendsResponse {
    labels: string[];
    scores: number[];
}

// Dimensions list response
export interface DimensionsResponse {
    dimensions: Dimension[];
}

// Tags list response
export interface TagsResponse {
    tags: Tag[];
}

/**
 * AbilityService class for ability assessment operations
 */
export class AbilityService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }

    /**
     * Get list of all ability dimensions
     * @returns Promise with dimensions list
     */
    async getDimensions(): Promise<DimensionsResponse> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<DimensionsResponse>('/abilities/dimensions'),
            'ability-dimensions'
        );
    }

    /**
     * Get list of all ability tags
     * @returns Promise with tags list
     */
    async getTags(): Promise<TagsResponse> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<TagsResponse>('/abilities/tags'),
            'ability-tags'
        );
    }

    /**
     * Get ability scores for a specific dimension
     * @param dimensionType - Dimension type (1-5)
     * @returns Promise with abilities response
     */
    async getAbilities(dimensionType: number): Promise<AbilitiesResponse> {
        if (dimensionType < 1 || dimensionType > 5) {
            throw new Error('Invalid dimension type. Must be between 1 and 5.');
        }

        return await this.handleAPICall(
            () => basicServiceAPIClient.get<AbilitiesResponse>(
                `/abilities?dimension_type=${dimensionType}`
            ),
            'ability-scores'
        );
    }

    /**
     * Get ability trend data for a specific dimension over time
     * @param dimensionType - Dimension type (1-5)
     * @param range - Time range ('7d' or '30d')
     * @returns Promise with trends response
     */
    async getAbilityTrends(
        dimensionType: number,
        range: '7d' | '30d' = '7d'
    ): Promise<TrendsResponse> {
        if (dimensionType < 1 || dimensionType > 5) {
            throw new Error('Invalid dimension type. Must be between 1 and 5.');
        }

        if (range !== '7d' && range !== '30d') {
            throw new Error('Invalid range. Must be "7d" or "30d".');
        }

        return await this.handleAPICall(
            () => basicServiceAPIClient.get<TrendsResponse>(
                `/abilities/trends?dimension_type=${dimensionType}&range=${range}`
            ),
            'ability-trends'
        );
    }

    /**
     * Get all abilities for all dimensions
     * @returns Promise with array of abilities for each dimension
     */
    async getAllAbilities(): Promise<Record<number, AbilitiesResponse>> {
        const results: Record<number, AbilitiesResponse> = {};

        // Fetch abilities for all 5 dimensions
        for (let dimensionType = 1; dimensionType <= 5; dimensionType++) {
            try {
                results[dimensionType] = await this.getAbilities(dimensionType);
            } catch (error) {
                console.error(`Failed to fetch abilities for dimension ${dimensionType}:`, error);
                // Continue with other dimensions even if one fails
            }
        }

        return results;
    }

    /**
     * Get trends for all dimensions
     * @param range - Time range ('7d' or '30d')
     * @returns Promise with array of trends for each dimension
     */
    async getAllTrends(range: '7d' | '30d' = '7d'): Promise<Record<number, TrendsResponse>> {
        const results: Record<number, TrendsResponse> = {};

        // Fetch trends for all 5 dimensions
        for (let dimensionType = 1; dimensionType <= 5; dimensionType++) {
            try {
                results[dimensionType] = await this.getAbilityTrends(dimensionType, range);
            } catch (error) {
                console.error(`Failed to fetch trends for dimension ${dimensionType}:`, error);
                // Continue with other dimensions even if one fails
            }
        }

        return results;
    }
}

// Create singleton instance
export const abilityService = new AbilityService();

// Export factory function for custom instances
export const createAbilityService = () => new AbilityService();
