import Papa from 'papaparse';

export interface GLOFEvent {
  GF_ID: number;
  Year_approx: string;
  Year_exact: number;
  Month: number;
  Day: number;
  Lake_name: string;
  Glacier_name: string;
  G_ID: string;
  Lat_lake: number;
  Lon_lake: number;
  Elev_lake: number;
  Lat_impact: number;
  Lon_impact: number;
  Elev_impact: number;
  Impact_type: string;
  Lake_type: string;
  Region_RGI: string;
  Region_HiMAP: number;
  Country: string;
  Province: string;
  River_Basin: string;
  Driver_lake: string;
  Driver_GLOF: string;
  Mechanism: string;
  Area: number;
  Volume: number;
  Discharge_water: number;
  Discharge_solid: number;
  Impact: string;
  Lives_total: number;
  Lives_male: number;
  Lives_female: number;
  Lives_disabilities: number;
  Injured_total: number;
  Injured_male: number;
  Injured_female: number;
  Injured_disabilities: number;
  Displaced_total: number;
  Displaced_male: number;
  Displaced_female: number;
  Displaced_disabilities: number;
  Livestock: number;
  Residential_destroyed: number;
  Commerical_destroyed: number;
  Residential_damaged: number;
  Commerical_damaged: number;
  Infra: string;
  Agricultural: number;
  Hydropower: number;
  Econ_damage: number;
  Sat_evidence: string;
  Ref_scientific: string;
  Ref_Author?: string;
  Ref_Title?: string;
  Ref_Journal?: string;
  Ref_doi?: string;
  Ref_other: string;
  Remarks: string;
}

export interface FilterOptions {
  yearRange: [number, number];
  countries: string[];
  regions: string[];
  lakeTypes: string[];
  severity: string[];
}

export interface GLOFStats {
  totalEvents: number;
  totalLivesLost: number;
  totalInjured: number;
  totalDisplaced: number;
  countriesAffected: number;
  regionsAffected: number;
  averageYear: number;
  mostAffectedCountry: string;
  mostAffectedRegion: string;
}

class GLOFDataManager {
  private events: GLOFEvent[] = [];
  private filteredEvents: GLOFEvent[] = [];
  private filters: FilterOptions = {
    yearRange: [1500, 2024],
    countries: [],
    regions: [],
    lakeTypes: [],
    severity: []
  };
  private isDatabaseConnected = false;

  initializeWithData(events: GLOFEvent[]): void {
    this.events = events;
    this.filteredEvents = [...events];
    this.isDatabaseConnected = true;
    this.initializeFilters();
  }

  async loadData(): Promise<void> {
    try {
      // Try to fetch from API first
      const response = await fetch('/api/glof-events');
      if (response.ok) {
        this.events = await response.json();
        this.filteredEvents = [...this.events];
        this.isDatabaseConnected = true;
        await this.initializeFilters();
        return;
      } else {
        throw new Error(`API request failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error loading data from API, falling back to CSV:', error);
      
      // Fallback to CSV if database fails
      try {
        const response = await fetch('/HMAGLOF.csv');
        const csvText = await response.text();
        
        Papa.parse(csvText, {
          header: true,
          complete: (results:any) => {
            this.events = results.data as GLOFEvent[];
            this.filteredEvents = [...this.events];
            this.initializeFilters();
          },
          error: (error:any) => {
            console.error('Error parsing CSV:', error);
          }
        });
      } catch (csvError) {
        console.error('Error loading CSV data:', csvError);
      }
    }
  }

  private async initializeFilters(): Promise<void> {
    try {
      // Calculate year range from available data
      const years = this.events.map(e => e.Year_exact || parseInt(e.Year_approx || '0')).filter(y => !isNaN(y) && y > 0);
      const minYear = years.length > 0 ? Math.min(...years) : 1500;
      const maxYear = years.length > 0 ? Math.max(...years) : 2024;
      
      if (this.isDatabaseConnected) {
        // Get filter options from API
        const response = await fetch('/api/glof-filter-options');
        if (response.ok) {
          const dbOptions = await response.json();
          this.filters = {
            yearRange: [minYear, maxYear],
            countries: dbOptions.countries,
            regions: dbOptions.regions,
            lakeTypes: dbOptions.lakeTypes,
            severity: []
          };
        } else {
          throw new Error('Failed to fetch filter options from API');
        }
      } else {
        // Initialize filter options based on available data
        const countries = [...new Set(this.events.map(e => e.Country).filter(Boolean))];
        const regions = [...new Set(this.events.map(e => e.River_Basin).filter(Boolean))];
        const lakeTypes = [...new Set(this.events.map(e => e.Lake_type).filter(Boolean))];
        
        this.filters = {
          yearRange: [minYear, maxYear],
          countries,
          regions,
          lakeTypes,
          severity: []
        };
      }
    } catch (error) {
      console.error('Error initializing filters:', error);
      // Fallback to local data
      const years = this.events.map(e => e.Year_exact || parseInt(e.Year_approx || '0')).filter(y => !isNaN(y) && y > 0);
      const minYear = years.length > 0 ? Math.min(...years) : 1500;
      const maxYear = years.length > 0 ? Math.max(...years) : 2024;
      
      const countries = [...new Set(this.events.map(e => e.Country).filter(Boolean))];
      const regions = [...new Set(this.events.map(e => e.River_Basin).filter(Boolean))];
      const lakeTypes = [...new Set(this.events.map(e => e.Lake_type).filter(Boolean))];
      
      this.filters = {
        yearRange: [minYear, maxYear],
        countries,
        regions,
        lakeTypes,
        severity: []
      };
    }
  }

  getEvents(): GLOFEvent[] {
    return this.filteredEvents;
  }

  getAllEvents(): GLOFEvent[] {
    return this.events;
  }

  getFilterOptions(): FilterOptions {
    return this.filters;
  }

  async applyFilters(filters: Partial<FilterOptions>): Promise<void> {
    this.filters = { ...this.filters, ...filters };
    
    try {
      // Always use local filtering since we have all events loaded
      
      this.filteredEvents = this.events.filter(event => {
        const year = event.Year_exact || parseInt(event.Year_approx || '0');
        
        // Year range filter
        if (year < this.filters.yearRange[0] || year > this.filters.yearRange[1]) {
          return false;
        }
        
        // Country filter
        if (this.filters.countries.length > 0 && !this.filters.countries.includes(event.Country)) {
          return false;
        }
        
        // River Basin filter
        if (this.filters.regions.length > 0 && !this.filters.regions.includes(event.River_Basin)) {
          return false;
        }
        
        // Lake type filter
        if (this.filters.lakeTypes.length > 0 && !this.filters.lakeTypes.includes(event.Lake_type)) {
          return false;
        }
        
        // Severity filter
        if (this.filters.severity.length > 0) {
          const livesLost = event.Lives_total || 0;
          let eventSeverity = 'Low';
          
          if (livesLost >= 100) {
            eventSeverity = 'Critical';
          } else if (livesLost >= 50) {
            eventSeverity = 'High';
          } else if (livesLost >= 10) {
            eventSeverity = 'Medium';
          } else {
            eventSeverity = 'Low';
          }
          
          if (!this.filters.severity.includes(eventSeverity)) {
            return false;
          }
        }
        
        return true;
      });
    } catch (error) {
      console.error('Error applying filters:', error);
    }
  }

  async getStats(): Promise<GLOFStats> {
    try {
      if (this.isDatabaseConnected) {
        // Use API for stats calculation
        const response = await fetch('/api/glof-stats');
        if (response.ok) {
          const dbStats = await response.json();
          const countries = [...new Set(this.filteredEvents.map(e => e.Country).filter(Boolean))];
          const regions = [...new Set(this.filteredEvents.map(e => e.Region_HiMAP).filter(Boolean))];
          
          const countryStats = countries.map(country => ({
            country,
            count: this.filteredEvents.filter(e => e.Country === country).length
          }));
          
          const regionStats = regions.map(region => ({
            region,
            count: this.filteredEvents.filter(e => e.Region_HiMAP === Number(region)).length
          }));
          
          const years = this.filteredEvents.map(e => e.Year_exact || parseInt(e.Year_approx || '0')).filter(y => !isNaN(y));
          const averageYear = years.length > 0 ? years.reduce((sum, year) => sum + year, 0) / years.length : 0;
          
          return {
            totalEvents: this.filteredEvents.length,
            totalLivesLost: dbStats.totalLivesLost,
            totalInjured: dbStats.totalInjured,
            totalDisplaced: dbStats.totalDisplaced,
            countriesAffected: countries.length,
            regionsAffected: regions.length,
            averageYear: Math.round(averageYear),
            mostAffectedCountry: countryStats.sort((a, b) => b.count - a.count)[0]?.country || 'N/A',
            mostAffectedRegion: regionStats.sort((a, b) => b.count - a.count)[0]?.region?.toString() || 'N/A'
          };
        } else {
          throw new Error('Failed to fetch stats from API');
        }
      } else {
        // Fallback to local calculation
        const events = this.filteredEvents;
        const totalLivesLost = events.reduce((sum, event) => {
          return sum + (event.Lives_total || 0);
        }, 0);
        
        const totalInjured = events.reduce((sum, event) => {
          return sum + (event.Injured_total || 0);
        }, 0);
        
        const totalDisplaced = events.reduce((sum, event) => {
          return sum + (event.Displaced_total || 0);
        }, 0);
        
        const countries = [...new Set(events.map(e => e.Country).filter(Boolean))];
        const regions = [...new Set(events.map(e => e.Region_HiMAP).filter(Boolean))];
        
        const countryStats = countries.map(country => ({
          country,
          count: events.filter(e => e.Country === country).length
        }));
        
        const regionStats = regions.map(region => ({
          region,
          count: events.filter(e => e.Region_HiMAP === Number(region)).length
        }));
        
        const years = events.map(e => e.Year_exact || parseInt(e.Year_approx || '0')).filter(y => !isNaN(y));
        const averageYear = years.length > 0 ? years.reduce((sum, year) => sum + year, 0) / years.length : 0;
        
        return {
          totalEvents: events.length,
          totalLivesLost,
          totalInjured,
          totalDisplaced,
          countriesAffected: countries.length,
          regionsAffected: regions.length,
          averageYear: Math.round(averageYear),
          mostAffectedCountry: countryStats.sort((a, b) => b.count - a.count)[0]?.country || 'N/A',
          mostAffectedRegion: regionStats.sort((a, b) => b.count - a.count)[0]?.region.toString() || 'N/A'
        };
      }
    } catch (error) {
      console.error('Error getting stats:', error);
      // Return empty stats on error
      return {
        totalEvents: 0,
        totalLivesLost: 0,
        totalInjured: 0,
        totalDisplaced: 0,
        countriesAffected: 0,
        regionsAffected: 0,
        averageYear: 0,
        mostAffectedCountry: 'N/A',
        mostAffectedRegion: 'N/A'
      };
    }
  }

  async getEventsByYear(): Promise<{ year: number; count: number }[]> {
    try {
      if (this.isDatabaseConnected) {
        // Use API for database operations
        const response = await fetch('/api/glof-events');
        if (response.ok) {
          const events = await response.json();
          const yearCounts: { [year: number]: number } = {};
          
          events.forEach((event: GLOFEvent) => {
            const year = event.Year_exact || parseInt(event.Year_approx || '0');
            if (!isNaN(year)) {
              yearCounts[year] = (yearCounts[year] || 0) + 1;
            }
          });
          
          return Object.entries(yearCounts)
            .map(([year, count]) => ({ year: parseInt(year), count }))
            .sort((a, b) => a.year - b.year);
        } else {
          throw new Error('Failed to fetch events from API');
        }
      } else {
        // Fallback to local calculation
        const yearCounts: { [year: number]: number } = {};
        
        this.filteredEvents.forEach(event => {
          const year = event.Year_exact || parseInt(event.Year_approx || '0');
          if (!isNaN(year)) {
            yearCounts[year] = (yearCounts[year] || 0) + 1;
          }
        });
        
        return Object.entries(yearCounts)
          .map(([year, count]) => ({ year: parseInt(year), count }))
          .sort((a, b) => a.year - b.year);
      }
    } catch (error) {
      console.error('Error getting events by year:', error);
      return [];
    }
  }

  async getEventsByCountry(): Promise<{ country: string; count: number }[]> {
    try {
      if (this.isDatabaseConnected) {
        // Use API for database operations
        const response = await fetch('/api/glof-events');
        if (response.ok) {
          const events = await response.json();
          const countryCounts: { [country: string]: number } = {};
          
          events.forEach((event: GLOFEvent) => {
            if (event.Country) {
              countryCounts[event.Country] = (countryCounts[event.Country] || 0) + 1;
            }
          });
          
          return Object.entries(countryCounts)
            .map(([country, count]) => ({ country, count }))
            .sort((a, b) => b.count - a.count);
        } else {
          throw new Error('Failed to fetch events from API');
        }
      } else {
        // Fallback to local calculation
        const countryCounts: { [country: string]: number } = {};
        
        this.filteredEvents.forEach(event => {
          if (event.Country) {
            countryCounts[event.Country] = (countryCounts[event.Country] || 0) + 1;
          }
        });
        
        return Object.entries(countryCounts)
          .map(([country, count]) => ({ country, count }))
          .sort((a, b) => b.count - a.count);
      }
    } catch (error) {
      console.error('Error getting events by country:', error);
      return [];
    }
  }

  async getEventsByLakeType(): Promise<{ lakeType: string; count: number }[]> {
    try {
      if (this.isDatabaseConnected) {
        // Use API for database operations
        const response = await fetch('/api/glof-events');
        if (response.ok) {
          const events = await response.json();
          const lakeTypeCounts: { [lakeType: string]: number } = {};
          
          events.forEach((event: GLOFEvent) => {
            if (event.Lake_type) {
              lakeTypeCounts[event.Lake_type] = (lakeTypeCounts[event.Lake_type] || 0) + 1;
            }
          });
          
          return Object.entries(lakeTypeCounts)
            .map(([lakeType, count]) => ({ lakeType, count }))
            .sort((a, b) => b.count - a.count);
        } else {
          throw new Error('Failed to fetch events from API');
        }
      } else {
        // Fallback to local calculation
        const lakeTypeCounts: { [lakeType: string]: number } = {};
        
        this.filteredEvents.forEach(event => {
          if (event.Lake_type) {
            lakeTypeCounts[event.Lake_type] = (lakeTypeCounts[event.Lake_type] || 0) + 1;
          }
        });
        
        return Object.entries(lakeTypeCounts)
          .map(([lakeType, count]) => ({ lakeType, count }))
          .sort((a, b) => b.count - a.count);
      }
    } catch (error) {
      console.error('Error getting events by lake type:', error);
      return [];
    }
  }

  async cleanup(): Promise<void> {
    // No need to disconnect from database as we're using API calls
    this.isDatabaseConnected = false;
  }
}

export const glofDataManager = new GLOFDataManager();
