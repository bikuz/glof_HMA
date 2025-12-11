import { json } from '@sveltejs/kit';
import { databaseService } from '$lib/services/databaseService.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		await databaseService.connect();
		const stats = await databaseService.getGLOFStats();
		await databaseService.disconnect();
		
		return json(stats);
	} catch (error) {
		console.error('Error fetching GLOF stats:', error);
		return json({ error: 'Failed to fetch stats' }, { status: 500 });
	}
};
