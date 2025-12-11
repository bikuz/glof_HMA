import { json } from '@sveltejs/kit';
import { databaseService } from '$lib/services/databaseService.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		await databaseService.connect();
		const options = await databaseService.getFilterOptions();
		await databaseService.disconnect();
		
		return json(options);
	} catch (error) {
		console.error('Error fetching filter options:', error);
		return json({ error: 'Failed to fetch filter options' }, { status: 500 });
	}
};
