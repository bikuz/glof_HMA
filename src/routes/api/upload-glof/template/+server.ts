import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	// Create CSV template with headers matching GLOF_Events table structure
	const headers = [
		'Year_exact',
		'Month',
		'Day',
		'Lake_name',
		'Glacier_name',
		'Lat_lake',
		'Lon_lake',
		'Elev_lake',
		'Lake_type',
		'Country',
		'Province',
		'River_Basin',
		'Driver_GLOF',
		'Mechanism',
		'Lives_total',
		'Injured_total',
		'Displaced_total',
		'Infra',
		'Econ_damage',
		'Ref_author',
		'Ref_title',
		'Ref_journal',
		'Ref_doi',
		'Remarks'
	];

	const csvContent = headers.join(',') + '\n' + 
		headers.map(() => '').join(','); // Empty row for example

	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv',
			'Content-Disposition': 'attachment; filename="glof_upload_template.csv"'
		}
	});
};
