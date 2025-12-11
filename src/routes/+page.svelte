<script lang="ts">
	import { glofDataManager, type GLOFEvent, type FilterOptions } from '$lib/data/glofData';
	import MapComponent from '$lib/components/MapComponent.svelte';
	import ChartsComponent from '$lib/components/ChartsComponent.svelte';
	import InfographicsPanel from '$lib/components/InfographicsPanel.svelte';
	import EventSummary from '$lib/components/EventSummary.svelte';
	import FilterPanel from '$lib/components/FilterPanel.svelte';
 
// Removed tab icons and header action icon imports
	import type { PageData } from './$types';
 

	// Get data from server-side load function
	let { data }: { data: PageData } = $props();

	// Initialize glofDataManager with server data
	$effect(() => {
		if (data.events && data.events.length > 0) {
			glofDataManager.initializeWithData(data.events);
		}
	});

	let events: GLOFEvent[] = $state(data.events || []);
	let stats = $state({
		totalEvents: data.stats?.totalEvents || 0,
		totalLivesLost: data.stats?.totalLivesLost || 0,
		totalInjured: data.stats?.totalInjured || 0,
		totalDisplaced: data.stats?.totalDisplaced || 0,
		countriesAffected: data.stats?.countriesAffected || 0,
		regionsAffected: data.stats?.regionsAffected || 0,
		averageYear: 0,
		mostAffectedCountry: 'N/A',
		mostAffectedRegion: 'N/A'
	});
	let filters: FilterOptions = $state({
		yearRange: [data.minYear || 1500, data.maxYear || 2024],
		countries: [],
		regions: [],
		lakeTypes: [],
		severity: []
	});
 
	
	// Use year range interval for charts
	let yearRangeInterval = $derived(() => {
		const fromYear = filters.yearRange[0];
		const toYear = filters.yearRange[1];
		
		// Validate year range to prevent infinite loops
		if (fromYear > toYear) {
			return 50; // Use default interval if invalid range
		}
		
		const currentRange = (toYear - fromYear) + 1;
		const fullRange = (data.maxYear - data.minYear) + 1;
		
		// If user has selected the full range, use default 50-year interval
		if (currentRange === fullRange) {
			return 50;
		}
		
		// Otherwise, use the user's selected interval
		return currentRange;
	});


	async function handleFilterChange(newFilters: Partial<FilterOptions>) {
		filters = { ...filters, ...newFilters };
		await glofDataManager.applyFilters(filters);
		events = glofDataManager.getEvents();
		stats = await glofDataManager.getStats();
	}

	async function handleTimeRangeChange(yearRange: [number, number]) {
		await handleFilterChange({ yearRange });
	}

// Tabs removed – map and references are placed directly on the page
</script>

<svelte:head>
  <title>GLOF - High Mountain Asia</title>
  <meta name="description" content="Glacial Lake Outburst Flood monitoring in High Mountain Asia" />
</svelte:head>

<div class="min-h-screen bg-gray-50">
    


	<!-- Main Content -->
	<div class="w-full px-4 sm:px-6 lg:px-8 py-6">
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
			<!-- Left Column - Filter Panel -->
			<div class="lg:col-span-3 sticky top-6 self-start">
				<div class="bg-white rounded-lg shadow p-6">
					<!-- <h3 class="text-lg font-semibold text-gray-900 mb-4">Filters</h3> -->
					<FilterPanel 
						filters={filters}
						onChange={handleFilterChange}
						availableOptions={data.filterOptions}
						dataYearRange={[data.minYear, data.maxYear]}
					/>
				</div>
			</div>

			<!-- Middle Column - Map and Analytics -->
			<div class="lg:col-span-6">
				<div class="bg-white rounded-lg shadow">
					<div class="px-0 pt-0 pb-8">
						<MapComponent events={events} filters={filters} />
					</div>
					<!-- Analytics below map -->
					<div class="px-6 pb-6 pt-0">
						<ChartsComponent events={events} allEvents={data.events} yearRangeInterval={yearRangeInterval()} />
					</div>
				</div>
			</div>

            <!-- Right Column - Summary -->
			<div class="lg:col-span-3 sticky top-6 self-start">
				<div class="bg-white rounded-lg shadow p-6 mb-6">
					<!-- <h3 class="text-lg font-semibold text-gray-900 mb-4">Time Range</h3> -->
					<EventSummary events={events} yearRange={filters.yearRange} />
				</div>
			</div>
		</div>
	</div>

</div>
