import { json } from '@sveltejs/kit';
import { databaseService } from '$lib/services/databaseService.js';
import sql from 'mssql';
import type { RequestHandler } from './$types';

function cleanString(value: any): string | null {
	if (value === null || value === undefined || value === '') return null;
	return String(value).trim() || null;
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { events } = await request.json();

		if (!events || !Array.isArray(events) || events.length === 0) {
			return json({ error: 'No events provided' }, { status: 400 });
		}

		await databaseService.connect();
		const pool = databaseService.getPool();

		const insertedIds = [];
		for (const event of events) {
			// Remove _rowIndex and other temporary fields
			const { _rowIndex, ...cleanEvent } = event;
			
			const request_query = pool.request();
			
			// Set input parameters
			request_query.input('Year_exact', sql.Int, cleanEvent.Year_exact || null);
			request_query.input('Month', sql.Int, cleanEvent.Month || null);
			request_query.input('Day', sql.Int, cleanEvent.Day || null);
			request_query.input('Lake_name', sql.NVarChar, cleanString(cleanEvent.Lake_name));
			request_query.input('Glacier_name', sql.NVarChar, cleanString(cleanEvent.Glacier_name));
			request_query.input('Lat_lake', sql.Float, cleanEvent.Lat_lake || null);
			request_query.input('Lon_lake', sql.Float, cleanEvent.Lon_lake || null);
			request_query.input('Elev_lake', sql.Float, cleanEvent.Elev_lake || null);
			request_query.input('Lake_type', sql.NVarChar, cleanString(cleanEvent.Lake_type));
			request_query.input('Country', sql.NVarChar, cleanString(cleanEvent.Country));
			request_query.input('Province', sql.NVarChar, cleanString(cleanEvent.Province));
			request_query.input('River_Basin', sql.NVarChar, cleanString(cleanEvent.River_Basin));
			request_query.input('Driver_GLOF', sql.NVarChar, cleanString(cleanEvent.Driver_GLOF));
			request_query.input('Mechanism', sql.NVarChar, cleanString(cleanEvent.Mechanism));
			request_query.input('Lives_total', sql.Int, cleanEvent.Lives_total || null);
			request_query.input('Injured_total', sql.Int, cleanEvent.Injured_total || null);
			request_query.input('Displaced_total', sql.Int, cleanEvent.Displaced_total || null);
			request_query.input('Infra', sql.NVarChar, cleanString(cleanEvent.Infra));
			request_query.input('Econ_damage', sql.Float, cleanEvent.Econ_damage || null);
			request_query.input('Ref_author', sql.NVarChar, cleanString(cleanEvent.Ref_author));
			request_query.input('Ref_title', sql.NVarChar, cleanString(cleanEvent.Ref_title));
			request_query.input('Ref_journal', sql.NVarChar, cleanString(cleanEvent.Ref_journal));
			request_query.input('Ref_doi', sql.NVarChar(512), cleanString(cleanEvent.Ref_doi));
			request_query.input('Remarks', sql.NVarChar, cleanString(cleanEvent.Remarks));

			const result = await request_query.query(`
				INSERT INTO GLOF_Events (
					Year_exact, Month, Day, Lake_name, Glacier_name,
					Lat_lake, Lon_lake, Elev_lake,
					Lake_type, Country, Province, River_Basin,
					Driver_GLOF, Mechanism,
					Lives_total, Injured_total, Displaced_total,
					Infra, Econ_damage,
					Ref_author, Ref_title, Ref_journal, Ref_doi, Remarks
				) VALUES (
					@Year_exact, @Month, @Day, @Lake_name, @Glacier_name,
					@Lat_lake, @Lon_lake, @Elev_lake,
					@Lake_type, @Country, @Province, @River_Basin,
					@Driver_GLOF, @Mechanism,
					@Lives_total, @Injured_total, @Displaced_total,
					@Infra, @Econ_damage,
					@Ref_author, @Ref_title, @Ref_journal, @Ref_doi, @Remarks
				);
				SELECT SCOPE_IDENTITY() as insertId;
			`);

			if (result.recordset[0]?.insertId) {
				insertedIds.push(parseInt(result.recordset[0].insertId));
			}
		}

		await databaseService.disconnect();

		return json({ 
			success: true, 
			inserted: insertedIds.length,
			ids: insertedIds 
		});
	} catch (error) {
		console.error('Error saving events:', error);
		await databaseService.disconnect();
		return json({ 
			error: 'Failed to save events',
			details: error instanceof Error ? error.message : 'Unknown error'
		}, { status: 500 });
	}
};
