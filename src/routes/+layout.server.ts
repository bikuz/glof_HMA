import { databaseService } from '$lib/services/databaseService.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async () => {
    try {
        await databaseService.connect();

        const [events, stats, filterOptions] = await Promise.all([
            databaseService.getAllGLOFEvents(),
            databaseService.getGLOFStats(),
            databaseService.getFilterOptions()
        ]);

        const years = events
            .map((e) => e.Year_exact || parseInt((e as any).Year_approx || '0'))
            .filter((y) => !isNaN(y) && y > 0);

        const minYear = years.length > 0 ? Math.min(...years) : 1500;
        const maxYear = years.length > 0 ? Math.max(...years) : 2024;

        await databaseService.disconnect();

        return {
            events,
            stats,
            filterOptions,
            minYear,
            maxYear
        };
    } catch (error) {
        console.error('Error loading initial data (layout):', error);
        return {
            events: [],
            stats: {
                totalEvents: 0,
                totalLivesLost: 0,
                totalInjured: 0,
                totalDisplaced: 0,
                countriesAffected: 0,
                regionsAffected: 0
            },
            filterOptions: {
                countries: [],
                regions: [],
                lakeTypes: []
            },
            minYear: 1500,
            maxYear: 2024
        };
    }
};


