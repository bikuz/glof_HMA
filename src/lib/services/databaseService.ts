import sql from 'mssql';
import { databaseConfig } from '../config/database.js';
import type { GLOFEvent } from '../data/glofData.js';

export class DatabaseService {
  private pool: sql.ConnectionPool | null = null;
  private readonly minYear = 1800;
  private readonly selectColumns = [
    'GF_ID',
    'Year_approx', 'Year_exact', 'Month', 'Day',
    'Lake_name', 'Glacier_name', 'G_ID',
    'Lat_lake', 'Lon_lake', 'Elev_lake',
    'Lat_impact', 'Lon_impact', 'Elev_impact',
    'Impact_type', 'Lake_type',
    'Region_RGI', 'Region_HiMAP',
    'Country', 'Province', 'River_Basin',
    'Driver_lake', 'Driver_GLOF', 'Mechanism',
    'Area', 'Volume', 'Discharge_water', 'Discharge_solid',
    'Impact',
    'Lives_total', 'Lives_male', 'Lives_female', 'Lives_disabilities',
    'Injured_total', 'Injured_male', 'Injured_female', 'Injured_disabilities',
    'Displaced_total', 'Displaced_male', 'Displaced_female', 'Displaced_disabilities',
    'Livestock', 'Residential_destroyed', 'Commerical_destroyed', 'Residential_damaged', 'Commerical_damaged',
    'Infra', 'Agricultural', 'Hydropower', 'Econ_damage',
    'Sat_evidence',
    'Ref_scientific',
    // removed Ref_scientific_full
    'Ref_Author', 'Ref_Title', 'Ref_Journal', 'Ref_doi',
    'Ref_other', 'Remarks'
  ].join(', ');

  async connect(): Promise<void> {
    try {
      this.pool = new sql.ConnectionPool(databaseConfig);
      await this.pool.connect();
    } catch (error) {
      console.error('Database connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
    }
  }

  getPool(): sql.ConnectionPool {
    if (!this.pool) {
      throw new Error('Database not connected');
    }
    return this.pool;
  }

  async getAllGLOFEvents(): Promise<GLOFEvent[]> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT ${this.selectColumns} FROM GLOF_Events
        WHERE (Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear)
        ORDER BY Year_exact, Year_approx
      `);
      
      return result.recordset as GLOFEvent[];
    } catch (error) {
      console.error('Error fetching GLOF events:', error);
      throw error;
    }
  }

  async getGLOFEventsByFilter(filters: {
    yearRange?: [number, number];
    countries?: string[];
    regions?: string[];
    lakeTypes?: string[];
    severity?: string[];
  }): Promise<GLOFEvent[]> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      let query = `SELECT ${this.selectColumns} FROM GLOF_Events WHERE 1=1`;
      const request = this.pool.request();

      // Year range filter (always ensure year > minYear)
      if (filters.yearRange) {
        const startYear = Math.max(filters.yearRange[0], this.minYear + 1);
        query += ' AND ((Year_exact BETWEEN @startYear AND @endYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) BETWEEN @startYear AND @endYear))';
        request.input('startYear', sql.Int, startYear);
        request.input('endYear', sql.Int, filters.yearRange[1]);
      } else {
        // Always filter by year > minYear even if no year range is specified
        query += ' AND ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))';
        request.input('minYear', sql.Int, this.minYear);
      }

      // Country filter
      if (filters.countries && filters.countries.length > 0) {
        query += ' AND Country IN (' + filters.countries.map((_, index) => `@country${index}`).join(',') + ')';
        filters.countries.forEach((country, index) => {
          request.input(`country${index}`, sql.NVarChar, country);
        });
      }

      // River Basin filter
      if (filters.regions && filters.regions.length > 0) {
        query += ' AND River_Basin IN (' + filters.regions.map((_, index) => `@region${index}`).join(',') + ')';
        filters.regions.forEach((region, index) => {
          request.input(`region${index}`, sql.NVarChar, region);
        });
      }

      // Lake type filter
      if (filters.lakeTypes && filters.lakeTypes.length > 0) {
        query += ' AND Lake_type IN (' + filters.lakeTypes.map((_, index) => `@lakeType${index}`).join(',') + ')';
        filters.lakeTypes.forEach((lakeType, index) => {
          request.input(`lakeType${index}`, sql.NVarChar, lakeType);
        });
      }

      // Severity filter
      if (filters.severity && filters.severity.length > 0) {
        query += ' AND CASE ' +
          'WHEN Lives_total >= 100 THEN \'Critical\' ' +
          'WHEN Lives_total >= 50 THEN \'High\' ' +
          'WHEN Lives_total >= 10 THEN \'Medium\' ' +
          'ELSE \'Low\' ' +
          'END IN (' + filters.severity.map((_, index) => `@severity${index}`).join(',') + ')';
        filters.severity.forEach((severity, index) => {
          request.input(`severity${index}`, sql.NVarChar, severity);
        });
      }

      query += ' ORDER BY Year_exact, Year_approx';

      const result = await request.query(query);
      return result.recordset as GLOFEvent[];
    } catch (error) {
      console.error('Error fetching filtered GLOF events:', error);
      throw error;
    }
  }

  async getGLOFStats(): Promise<{
    totalEvents: number;
    totalLivesLost: number;
    totalInjured: number;
    totalDisplaced: number;
    countriesAffected: number;
    regionsAffected: number;
  }> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT 
          COUNT(*) as totalEvents,
          SUM(CAST(Lives_total AS INT)) as totalLivesLost,
          SUM(CAST(Injured_total AS INT)) as totalInjured,
          SUM(CAST(Displaced_total AS INT)) as totalDisplaced,
          COUNT(DISTINCT Country) as countriesAffected,
          COUNT(DISTINCT Region_HiMAP) as regionsAffected
        FROM GLOF_Events
        WHERE ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))
          AND Lives_total IS NOT NULL 
          AND Injured_total IS NOT NULL 
          AND Displaced_total IS NOT NULL
      `);

      const stats = result.recordset[0];
      return {
        totalEvents: stats.totalEvents || 0,
        totalLivesLost: stats.totalLivesLost || 0,
        totalInjured: stats.totalInjured || 0,
        totalDisplaced: stats.totalDisplaced || 0,
        countriesAffected: stats.countriesAffected || 0,
        regionsAffected: stats.regionsAffected || 0
      };
    } catch (error) {
      console.error('Error fetching GLOF stats:', error);
      throw error;
    }
  }

  async getEventsByYear(): Promise<{ year: number; count: number }[]> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT 
          COALESCE(Year_exact, Year_approx) as year,
          COUNT(*) as count
        FROM GLOF_Events
        WHERE ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))
          AND (Year_exact IS NOT NULL OR Year_approx IS NOT NULL)
        GROUP BY COALESCE(Year_exact, Year_approx)
        ORDER BY year
      `);

      return result.recordset.map(row => ({
        year: parseInt(row.year),
        count: row.count
      }));
    } catch (error) {
      console.error('Error fetching events by year:', error);
      throw error;
    }
  }

  async getEventsByCountry(): Promise<{ country: string; count: number }[]> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT 
          Country as country,
          COUNT(*) as count
        FROM GLOF_Events
        WHERE ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))
          AND Country IS NOT NULL
        GROUP BY Country
        ORDER BY count DESC
      `);

      return result.recordset.map(row => ({
        country: row.country,
        count: row.count
      }));
    } catch (error) {
      console.error('Error fetching events by country:', error);
      throw error;
    }
  }

  async getEventsByLakeType(): Promise<{ lakeType: string; count: number }[]> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT 
          Lake_type as lakeType,
          COUNT(*) as count
        FROM GLOF_Events
        WHERE ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))
          AND Lake_type IS NOT NULL
        GROUP BY Lake_type
        ORDER BY count DESC
      `);

      return result.recordset.map(row => ({
        lakeType: row.lakeType,
        count: row.count
      }));
    } catch (error) {
      console.error('Error fetching events by lake type:', error);
      throw error;
    }
  }

  async getFilterOptions(): Promise<{
    countries: string[];
    regions: string[];
    lakeTypes: string[];
  }> {
    if (!this.pool) {
      throw new Error('Database not connected');
    }

    try {
      const request = this.pool.request();
      request.input('minYear', sql.Int, this.minYear);
      
      const result = await request.query(`
        SELECT DISTINCT 
          Country,
          River_Basin,
          Lake_type
        FROM GLOF_Events
        WHERE ((Year_exact > @minYear) OR (ISNUMERIC(Year_approx) = 1 AND CAST(Year_approx AS INT) > @minYear))
          AND Country IS NOT NULL 
          AND River_Basin IS NOT NULL 
          AND Lake_type IS NOT NULL
      `);

      const countries = [...new Set(result.recordset.map(row => row.Country).filter(Boolean))];
      const regions = [...new Set(result.recordset.map(row => row.River_Basin).filter(Boolean))];
      const lakeTypes = [...new Set(result.recordset.map(row => row.Lake_type).filter(Boolean))];

      return { countries, regions, lakeTypes };
    } catch (error) {
      console.error('Error fetching filter options:', error);
      throw error;
    }
  }

}

export const databaseService = new DatabaseService();
