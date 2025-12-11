import { json } from '@sveltejs/kit';
import Papa from 'papaparse';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const formData = await request.formData();
		const file = formData.get('file') as File;

		if (!file) {
			return json({ error: 'No file uploaded' }, { status: 400 });
		}

		const text = await file.text();
		
		// Parse CSV
		const parseResult = Papa.parse(text, {
			header: true,
			skipEmptyLines: true,
			transformHeader: (header) => header.trim(),
			transform: (value) => value.trim()
		});

		if (parseResult.errors.length > 0) {
			return json({ 
				error: 'CSV parsing errors', 
				details: parseResult.errors 
			}, { status: 400 });
		}

		// Validate required fields and convert types
		const records = parseResult.data.map((row: any, index: number) => {
			// Convert numeric fields
			const record: any = { ...row, _rowIndex: index };
			
			// Convert numeric fields
			if (row.Year_exact) record.Year_exact = parseInt(row.Year_exact) || null;
			if (row.Month) record.Month = parseInt(row.Month) || null;
			if (row.Day) record.Day = parseInt(row.Day) || null;
			if (row.Lat_lake) record.Lat_lake = parseFloat(row.Lat_lake) || null;
			if (row.Lon_lake) record.Lon_lake = parseFloat(row.Lon_lake) || null;
			if (row.Elev_lake) record.Elev_lake = parseFloat(row.Elev_lake) || null;
			if (row.Lives_total) record.Lives_total = parseInt(row.Lives_total) || null;
			if (row.Injured_total) record.Injured_total = parseInt(row.Injured_total) || null;
			if (row.Displaced_total) record.Displaced_total = parseInt(row.Displaced_total) || null;
			if (row.Econ_damage) record.Econ_damage = parseFloat(row.Econ_damage) || null;

			return record;
		});

		return json({ 
			success: true, 
			data: records,
			count: records.length 
		});
	} catch (error) {
		console.error('Error parsing CSV:', error);
		return json({ 
			error: 'Failed to parse CSV file',
			details: error instanceof Error ? error.message : 'Unknown error'
		}, { status: 500 });
	}
};
