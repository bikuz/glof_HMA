import { json } from '@sveltejs/kit';
import { databaseService } from '$lib/services/databaseService.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const filters = await request.json();
		
		await databaseService.connect();
		const events = await databaseService.getGLOFEventsByFilter(filters);
		await databaseService.disconnect();
		
		return json(events);
	} catch (error) {
		console.error('Error fetching filtered GLOF events:', error);
		return json({ error: 'Failed to fetch filtered events' }, { status: 500 });
	}
};
