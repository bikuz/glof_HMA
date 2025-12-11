import sql from 'mssql';
import { config } from 'dotenv';
import fs from 'fs';
import { parse } from 'csv-parse';

// Load environment variables
config();

const dbConfig = {
  server: process.env.DB_SERVER || '192.168.10.76',
  database: process.env.DB_DATABASE || 'dbGLOF_HMA',
  user: process.env.DB_USER || 'cry',
  password: process.env.DB_PASSWORD || '',
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true'
  }
};

// Helper function to convert string to number or null
function parseNumber(value) {
  if (!value || value === 'NA' || value === '' || value === 'null') {
    return null;
  }
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
}

// Helper function to convert string to integer or null
function parseIntValue(value) {
  if (!value || value === 'NA' || value === '' || value === 'null') {
    return null;
  }
  const num = parseInt(value);
  return isNaN(num) ? null : num;
}

// Helper function to clean string values (no truncation)
function cleanString(value) {
  if (!value || value === 'NA' || value === '' || value === 'null') {
    return null;
  }
  return value.trim();
}

async function importCSVData() {
  let pool;
  try {
    console.log('🔌 Connecting to database...');
    pool = new sql.ConnectionPool(dbConfig);
    await pool.connect();
    console.log('✅ Connected to database successfully!');

    console.log('📁 Reading CSV file...');
    const csvFilePath = 'z_supporting/HMAGLOFDB v4.0.enriched.csv';
    
    if (!fs.existsSync(csvFilePath)) {
      throw new Error(`CSV file not found: ${csvFilePath}`);
    }

    const records = [];
    const parser = fs.createReadStream(csvFilePath)
      .pipe(parse({
        columns: true,
        skip_empty_lines: true,
        trim: true
      }));

    for await (const record of parser) {
      records.push(record);
    }

    console.log(`📊 Found ${records.length} records in CSV file`);

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await pool.request().query('DELETE FROM GLOF_Events');
    console.log('✅ Existing data cleared');

    // Insert new data
    console.log('📥 Inserting data...');
    let successCount = 0;
    let errorCount = 0;

    for (const record of records) {
      try {
        const request = pool.request();
        
        // Map CSV columns to database columns (no truncation)
        request.input('Year_approx', sql.NVarChar, cleanString(record.Year_approx));
        request.input('Year_exact', sql.Int, parseIntValue(record.Year_exact));
        request.input('Month', sql.Int, parseIntValue(record.Month));
        request.input('Day', sql.Int, parseIntValue(record.Day));
        request.input('Lake_name', sql.NVarChar, cleanString(record.Lake_name));
        request.input('Glacier_name', sql.NVarChar, cleanString(record.Glacier_name));
        request.input('G_ID', sql.NVarChar, cleanString(record.G_ID));
        request.input('Lat_lake', sql.Float, parseNumber(record.Lat_lake));
        request.input('Lon_lake', sql.Float, parseNumber(record.Lon_lake));
        request.input('Elev_lake', sql.Float, parseNumber(record.Elev_lake));
        request.input('Lat_impact', sql.Float, parseNumber(record.Lat_impact));
        request.input('Lon_impact', sql.Float, parseNumber(record.Lon_impact));
        request.input('Elev_impact', sql.Float, parseNumber(record.Elev_impact));
        request.input('Impact_type', sql.NVarChar, cleanString(record.Impact_type));
        request.input('Lake_type', sql.NVarChar, cleanString(record.Lake_type));
        request.input('Region_RGI', sql.NVarChar, cleanString(record.Region_RGI));
        request.input('Region_HiMAP', sql.Int, parseIntValue(record.Region_HiMAP));
        request.input('Country', sql.NVarChar, cleanString(record.Country));
        request.input('Province', sql.NVarChar, cleanString(record.Province));
        request.input('River_Basin', sql.NVarChar, cleanString(record.River_Basin));
        request.input('Driver_lake', sql.NVarChar, cleanString(record.Driver_lake));
        request.input('Driver_GLOF', sql.NVarChar, cleanString(record.Driver_GLOF));
        request.input('Mechanism', sql.NVarChar, cleanString(record.Mechanism));
        request.input('Area', sql.Float, parseNumber(record.Area));
        request.input('Volume', sql.Float, parseNumber(record.Volume));
        request.input('Discharge_water', sql.Float, parseNumber(record.Discharge_water));
        request.input('Discharge_solid', sql.Float, parseNumber(record.Discharge_solid));
        request.input('Impact', sql.NVarChar, cleanString(record.Impact));
        request.input('Lives_total', sql.Int, parseIntValue(record.Lives_total));
        request.input('Lives_male', sql.Int, parseIntValue(record.Lives_male));
        request.input('Lives_female', sql.Int, parseIntValue(record.Lives_female));
        request.input('Lives_disabilities', sql.Int, parseIntValue(record.Lives_disabilities));
        request.input('Injured_total', sql.Int, parseIntValue(record.Injured_total));
        request.input('Injured_male', sql.Int, parseIntValue(record.Injured_male));
        request.input('Injured_female', sql.Int, parseIntValue(record.Injured_female));
        request.input('Injured_disabilities', sql.Int, parseIntValue(record.Injured_disabilities));
        request.input('Displaced_total', sql.Int, parseIntValue(record.Displaced_total));
        request.input('Displaced_male', sql.Int, parseIntValue(record.Displaced_male));
        request.input('Displaced_female', sql.Int, parseIntValue(record.Displaced_female));
        request.input('Displaced_disabilities', sql.Int, parseIntValue(record.Displaced_disabilities));
        request.input('Livestock', sql.Int, parseIntValue(record.Livestock));
        request.input('Residential_destroyed', sql.Int, parseIntValue(record.Residential_destroyed));
        request.input('Commerical_destroyed', sql.Int, parseIntValue(record.Commerical_destroyed));
        request.input('Residential_damaged', sql.Int, parseIntValue(record.Residential_damaged));
        request.input('Commerical_damaged', sql.Int, parseIntValue(record.Commerical_damaged));
        request.input('Infra', sql.NVarChar, cleanString(record.Infra));
        request.input('Agricultural', sql.Float, parseNumber(record.Agricultural));
        request.input('Hydropower', sql.Float, parseNumber(record.Hydropower));
        request.input('Econ_damage', sql.Float, parseNumber(record.Econ_damage));
        request.input('Sat_evidence', sql.NVarChar, cleanString(record.Sat_evidence));
        request.input('Ref_scientific', sql.NVarChar, cleanString(record.Ref_scientific));
        request.input('Ref_scientific_full', sql.NVarChar, cleanString(record.Ref_scientific_full));
        request.input('Ref_Author', sql.NVarChar, cleanString(record.Ref_Author));
        request.input('Ref_Title', sql.NVarChar, cleanString(record.Ref_Title));
        request.input('Ref_Journal', sql.NVarChar, cleanString(record.Ref_Journal));
        request.input('Ref_doi', sql.NVarChar, cleanString(record.Ref_doi));
        request.input('Ref_other', sql.NVarChar, cleanString(record.Ref_other));
        request.input('Remarks', sql.NVarChar, cleanString(record.Remarks));

        await request.query(`
          INSERT INTO GLOF_Events (
            Year_approx, Year_exact, Month, Day, Lake_name, Glacier_name, G_ID,
            Lat_lake, Lon_lake, Elev_lake, Lat_impact, Lon_impact, Elev_impact,
            Impact_type, Lake_type, Region_RGI, Region_HiMAP, Country, Province,
            River_Basin, Driver_lake, Driver_GLOF, Mechanism, Area, Volume,
            Discharge_water, Discharge_solid, Impact, Lives_total, Lives_male,
            Lives_female, Lives_disabilities, Injured_total, Injured_male,
            Injured_female, Injured_disabilities, Displaced_total, Displaced_male,
            Displaced_female, Displaced_disabilities, Livestock, Residential_destroyed,
            Commerical_destroyed, Residential_damaged, Commerical_damaged, Infra,
            Agricultural, Hydropower, Econ_damage, Sat_evidence, Ref_scientific,
            Ref_scientific_full, Ref_Author, Ref_Title, Ref_Journal, Ref_doi, Ref_other, Remarks
          ) VALUES (
            @Year_approx, @Year_exact, @Month, @Day, @Lake_name, @Glacier_name, @G_ID,
            @Lat_lake, @Lon_lake, @Elev_lake, @Lat_impact, @Lon_impact, @Elev_impact,
            @Impact_type, @Lake_type, @Region_RGI, @Region_HiMAP, @Country, @Province,
            @River_Basin, @Driver_lake, @Driver_GLOF, @Mechanism, @Area, @Volume,
            @Discharge_water, @Discharge_solid, @Impact, @Lives_total, @Lives_male,
            @Lives_female, @Lives_disabilities, @Injured_total, @Injured_male,
            @Injured_female, @Injured_disabilities, @Displaced_total, @Displaced_male,
            @Displaced_female, @Displaced_disabilities, @Livestock, @Residential_destroyed,
            @Commerical_destroyed, @Residential_damaged, @Commerical_damaged, @Infra,
            @Agricultural, @Hydropower, @Econ_damage, @Sat_evidence, @Ref_scientific,
            @Ref_scientific_full, @Ref_Author, @Ref_Title, @Ref_Journal, @Ref_doi, @Ref_other, @Remarks
          )
        `);

        successCount++;
        if (successCount % 100 === 0) {
          console.log(`📈 Processed ${successCount} records...`);
        }

      } catch (error) {
        errorCount++;
        console.error(`❌ Error inserting record ${successCount + errorCount}:`, error.message);
        // Continue with next record instead of stopping
        if (errorCount > 50) {
          console.error('❌ Too many errors, stopping import');
          break;
        }
      }
    }

    console.log(`\n🎉 Import completed!`);
    console.log(`✅ Successfully imported: ${successCount} records`);
    console.log(`❌ Errors: ${errorCount} records`);

    // Verify the import
    const countResult = await pool.request().query('SELECT COUNT(*) as total FROM GLOF_Events');
    console.log(`📊 Total records in database: ${countResult.recordset[0].total}`);

    // Show some sample data
    const sampleResult = await pool.request().query('SELECT TOP 5 GF_ID, Lake_name, Country, Year_exact FROM GLOF_Events');
    console.log('\n📋 Sample records:');
    sampleResult.recordset.forEach(record => {
      console.log(`  ID: ${record.GF_ID}, Lake: ${record.Lake_name}, Country: ${record.Country}, Year: ${record.Year_exact}`);
    });

  } catch (error) {
    console.error('❌ Import failed:', error.message);
    console.error('Full error:', error);
  } finally {
    if (pool) {
      await pool.close();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the import
importCSVData();