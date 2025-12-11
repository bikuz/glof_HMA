import { json } from '@sveltejs/kit';
import { databaseService } from '$lib/services/databaseService.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		await databaseService.connect();
		const events = await databaseService.getAllGLOFEvents();
		await databaseService.disconnect();
		
		return json(events);
	} catch (error) {
		console.error('Error fetching GLOF events:', error);
		return json({ error: 'Failed to fetch events' }, { status: 500 });
	}
};
