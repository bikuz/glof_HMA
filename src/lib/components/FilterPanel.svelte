<script lang="ts">
	import { Filter, X, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import type { FilterOptions } from '$lib/data/glofData';

	interface Props {
		filters: FilterOptions;
		onChange: (filters: Partial<FilterOptions>) => void;
		availableOptions?: {
			countries: string[];
			regions: string[];
			lakeTypes: string[];
		};
		dataYearRange?: [number, number]; // Min and max years from actual data
	}

	let { filters, onChange = () => {}, availableOptions = { countries: [], regions: [], lakeTypes: [] }, dataYearRange = [1500, 2024] }: Props = $props();
	
	// Sort lake types alphabetically but keep "Unknown" at the end
	let sortedLakeTypes = $derived(availableOptions.lakeTypes.sort((a, b) => {
		if (a === 'Unknown') return 1;
		if (b === 'Unknown') return -1;
		return a.localeCompare(b);
	}));

	// Sort regions (basins) in ascending order for the filter UI
	let sortedRegions = $derived([...availableOptions.regions].sort((a, b) => a.localeCompare(b)));
	

	let showCountries = $state(false);
	let showRegions = $state(false);
	let showLakeTypes = $state(false);
	let showSeverity = $state(false);
	
	// Year range inputs - initialize with actual data range
	let yearFrom = $state(dataYearRange[0]);
	let yearTo = $state(dataYearRange[1]);
	
	// Get min and max years from the actual data range
	let minYear = $derived(dataYearRange[0]);
	let maxYear = $derived(dataYearRange[1]);
	
	// Update year inputs when filters change externally (but not on initial load)
	let isInitialized = $state(false);
	
	$effect(() => {
		if (!isInitialized) {
			// On initial load, use the dataYearRange
			yearFrom = dataYearRange[0];
			yearTo = dataYearRange[1];
			isInitialized = true;
		} else {
			// After initialization, use the filter values if they're within the data range
			const filterFrom = filters.yearRange[0];
			const filterTo = filters.yearRange[1];
			
			yearFrom = (filterFrom >= minYear && filterFrom <= maxYear) ? filterFrom : minYear;
			yearTo = (filterTo >= minYear && filterTo <= maxYear) ? filterTo : maxYear;
		}
	});
	
	// Track which slider is being dragged
	let draggingFrom = $state(false);
	let draggingTo = $state(false);
	
	// Track mouse position to determine which slider to activate
	let sliderContainer: HTMLDivElement;
	let decadesDropdown = $state<HTMLDivElement>();
	
	// Generate decades from available data
	let availableDecades = $derived.by(() => {
		const decades = new Set<number>();
		// Get all years from the data range
		for (let year = minYear; year <= maxYear; year++) {
			const decade = Math.floor(year / 10) * 10;
			decades.add(decade);
		}
		return Array.from(decades).sort((a, b) => a - b);
	});
	
	// Track selected decades
	let selectedDecade = $state<number | null>(null);
	let showDecades = $state(false);
	
	function toggleCountriesDropdown() {
		// Close all other dropdowns
		showRegions = false;
		showLakeTypes = false;
		showSeverity = false;
		showDecades = false;
		// Toggle current dropdown
		showCountries = !showCountries;
	}
	
	function toggleRegionsDropdown() {
		// Close all other dropdowns
		showCountries = false;
		showLakeTypes = false;
		showSeverity = false;
		showDecades = false;
		// Toggle current dropdown
		showRegions = !showRegions;
	}
	
	function toggleLakeTypesDropdown() {
		// Close all other dropdowns
		showCountries = false;
		showRegions = false;
		showSeverity = false;
		showDecades = false;
		// Toggle current dropdown
		showLakeTypes = !showLakeTypes;
	}
	
	function toggleSeverityDropdown() {
		// Close all other dropdowns
		showCountries = false;
		showRegions = false;
		showLakeTypes = false;
		showDecades = false;
		// Toggle current dropdown
		showSeverity = !showSeverity;
	}
	
	function toggleDecadesDropdown() {
		// Close all other dropdowns
		showCountries = false;
		showRegions = false;
		showLakeTypes = false;
		showSeverity = false;
		// Toggle current dropdown
		showDecades = !showDecades;
	}

	// Position dropdown when it becomes visible
	$effect(() => {
		if (showDecades && decadesDropdown) {
			const element = decadesDropdown;
			
			// First position it below
			element.style.top = '100%';
			element.style.bottom = 'auto';
			element.style.marginTop = '0.25rem';
			element.style.marginBottom = '0';
			
			// Then check if it goes off-screen
			setTimeout(() => {
				const rect = element.getBoundingClientRect();
				const viewportHeight = window.innerHeight;
				
				console.log('Dropdown bottom:', rect.bottom, 'Viewport height:', viewportHeight);
				
				// If dropdown goes below viewport, move it above
				if (rect.bottom > viewportHeight - 20) { // 20px buffer
					element.style.top = 'auto';
					element.style.bottom = '100%';
					element.style.marginTop = '0';
					element.style.marginBottom = '0.25rem';
					console.log('Moved above - was off screen');
				} else {
					console.log('Staying below - fits on screen');
				}
			}, 1);
		}
	});


	function toggleCountry(country: string) {
		const newCountries = filters.countries.includes(country)
			? filters.countries.filter(c => c !== country)
			: [...filters.countries, country];
		onChange({ countries: newCountries });
	}

	function selectAllCountries() {
		onChange({ countries: availableOptions.countries });
	}

	function clearAllCountries() {
		onChange({ countries: [] });
	}

	function toggleRegion(region: string) {
		const newRegions = filters.regions.includes(region)
			? filters.regions.filter(r => r !== region)
			: [...filters.regions, region];
		onChange({ regions: newRegions });
	}

	function selectAllRegions() {
		onChange({ regions: sortedRegions });
	}

	function clearAllRegions() {
		onChange({ regions: [] });
	}

	function toggleLakeType(lakeType: string) {
		const newLakeTypes = filters.lakeTypes.includes(lakeType)
			? filters.lakeTypes.filter(l => l !== lakeType)
			: [...filters.lakeTypes, lakeType];
		onChange({ lakeTypes: newLakeTypes });
	}

	function selectAllLakeTypes() {
		onChange({ lakeTypes: availableOptions.lakeTypes });
	}

	function clearAllLakeTypes() {
		onChange({ lakeTypes: [] });
	}

	function toggleSeverity(severity: string) {
		const newSeverity = filters.severity.includes(severity)
			? filters.severity.filter(s => s !== severity)
			: [...filters.severity, severity];
		onChange({ severity: newSeverity });
	}

	function selectAllSeverity() {
		onChange({ severity: severityLevels.map(level => level.value) });
	}

	function clearAllSeverity() {
		onChange({ severity: [] });
	}

	function handleFromYearChange() {
		// Just pass the current values without any modifications
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function handleToYearChange() {
		// Just pass the current values without any modifications
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function handleYearChange() {
		// Validate year range to prevent issues
		if (yearFrom > yearTo) {
			// Swap values if from > to
			const temp = yearFrom;
			yearFrom = yearTo;
			yearTo = temp;
		}
		
		// Ensure values are within bounds
		yearFrom = Math.max(minYear, Math.min(maxYear, yearFrom));
		yearTo = Math.max(minYear, Math.min(maxYear, yearTo));
		
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function goToPreviousYear() {
		const currentRange = (yearTo - yearFrom) + 1;
		const newFrom = Math.max(minYear, yearFrom - currentRange);
		const newTo = Math.min(maxYear, newFrom + currentRange - 1);
		yearFrom = newFrom;
		yearTo = newTo;
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function goToNextYear() {
		const currentRange = (yearTo - yearFrom) + 1;
		const newTo = Math.min(maxYear, yearTo + currentRange);
		const newFrom = Math.max(minYear, newTo - currentRange + 1);
		yearFrom = newFrom;
		yearTo = newTo;
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function goToFirstYear() {
		const currentRange = (yearTo - yearFrom) + 1;
		yearFrom = minYear;
		yearTo = Math.min(maxYear, minYear + currentRange - 1);
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function goToLastYear() {
		const currentRange = (yearTo - yearFrom) + 1;
		yearTo = maxYear;
		yearFrom = Math.max(minYear, maxYear - currentRange + 1);
		onChange({ yearRange: [yearFrom, yearTo] });
	}
	
	function handleFromSliderStart() {
		draggingFrom = true;
		draggingTo = false;
	}
	
	function handleToSliderStart() {
		draggingTo = true;
		draggingFrom = false;
	}
	
	function handleSliderEnd() {
		draggingFrom = false;
		draggingTo = false;
	}
	
	function selectDecade(decade: number) {
		selectedDecade = decade;
		showDecades = false; // Close dropdown after selection
		applyDecadeFilter();
	}

	function clearDecade() {
		selectedDecade = null;
		applyDecadeFilter();
	}

	function applyDecadeFilter() {
		if (selectedDecade === null) {
			// No decade filter applied, use current year range
			onChange({ yearRange: [yearFrom, yearTo] });
		} else {
			// Apply decade filter
			const decadeStart = selectedDecade;
			const decadeEnd = selectedDecade + 9;
			onChange({ yearRange: [decadeStart, decadeEnd] });
		}
	}
	
	function handleSliderMouseMove(event: MouseEvent) {
		if (!sliderContainer) return;
		
		const rect = sliderContainer.getBoundingClientRect();
		const mouseX = event.clientX - rect.left;
		const sliderWidth = rect.width;
		const relativePosition = mouseX / sliderWidth;
		
		// Determine which slider is closer to the mouse position
		const fromPosition = (yearFrom - minYear) / (maxYear - minYear);
		const toPosition = (yearTo - minYear) / (maxYear - minYear);
		
		const distanceToFrom = Math.abs(relativePosition - fromPosition);
		const distanceToTo = Math.abs(relativePosition - toPosition);
		
		if (distanceToTo < distanceToFrom) {
			// Mouse is closer to "to" slider
			draggingTo = true;
			draggingFrom = false;
		} else {
			// Mouse is closer to "from" slider
			draggingFrom = true;
			draggingTo = false;
		}
	}

	function clearAllFilters() {
		onChange({
			countries: [],
			regions: [],
			lakeTypes: [],
			severity: []
		});
	}

	function getActiveFilterCount(): number {
		return filters.countries.length + filters.regions.length + filters.lakeTypes.length + filters.severity.length;
	}

	const severityLevels = [
		{ value: 'Low', color: 'bg-blue-100 text-blue-800', description: '0-9 lives lost' },
		{ value: 'Medium', color: 'bg-lime-100 text-lime-800', description: '10-49 lives lost' },
		{ value: 'High', color: 'bg-yellow-100 text-yellow-800', description: '50-99 lives lost' },
		{ value: 'Critical', color: 'bg-red-100 text-red-800', description: '100+ lives lost' }
	];

	// Basin groups data
	const basinGroups = [
		// Currently active major basins
		{
			name: 'Brahmaputra',
			basins: ['Amo Chu', 'Brahmaputra', 'Dihang', 'Kameng', 'Manas', 'Pelkhu1', 'Punatsang Chu', 'Subansiri', 'Tista', 'Yarlung Zangbo']
		},
		{
			name: 'Ganga',
			basins: ['Delta', 'Gandaki', 'Ghaghara', 'Karnali', 'Koshi', 'Pelkhu', 'Trunk Ganga', 'Upper Ganga', 'Yamuna']
		},
		{
			name: 'Indus',
			basins: ['Kabul', 'Panjnad', 'Trunk Indus', 'Upper Indus']
		},
		{
			name: 'Mekong',
			basins: ['Angqu', 'Mekong Main Trunk', 'Mekong_5', 'Mekong_6', 'Middle Reaches', 'Ziqu']
		},
		{
			name: 'Qinghai-Tibetan',
			basins: ['Qinghai-Tibetan']
		},
		{
			name: 'Salween',
			basins: ['Middle and Lower Reaches', 'Middle-Reaches', 'Naqu River', 'Yuqu jiang River']
		},
		{
			name: 'Yangtze',
			basins: ['Jialing', 'Jinsha', 'Minjang', 'Yalong', 'Yangtze Main Trunk', 'Yangtze_4', 'Yangtze_5', 'Yangtze_6', 'Yangtze_7', 'Yangtze_8', 'Yangtze_9', 'Yangtze_10']
		}
		
		// Commented out for future use
		// {
		// 	name: 'Amudarya',
		// 	basins: ['Amudarya Main Trunk', 'Amudarya_1', 'Amudarya_2', 'Amudarya_3', 'Amudarya_4', 'Amudarya_5', 'Amudarya_6', 'Amudarya_7', 'Amudarya_8', 'Amudarya_9']
		// },
		// {
		// 	name: 'Eastern Asian',
		// 	basins: ['Eastern Asian']
		// },
		// {
		// 	name: 'Irrawaddy',
		// 	basins: ['Irrawaddy Main Trunk', 'Irrawaddy_1', 'Irrawaddy_2', 'Irrawaddy_3', 'Irrawaddy_4']
		// },
		// {
		// 	name: 'Tarim',
		// 	basins: ['Tarim Main Trunk', 'Tarim_1', 'Tarim_2', 'Tarim_3', 'Tarim_4', 'Tarim_5', 'Tarim_6', 'Tarim_7', 'Tarim_8', 'Tarim_9', 'Tarim_10', 'Tarim_11']
		// },
		// {
		// 	name: 'Yellow River',
		// 	basins: ['Datong', 'Upper Reaches', 'Yellow Main Trunk', 'Yellow_3', 'Yellow_4', 'Yellow_5', 'Yellow_6', 'Yellow_7']
		// }
	];
</script>

<div class="bg-white ">
	<div class="flex items-center justify-between mb-4">
		<div class="flex items-center">
			<Filter class="w-5 h-5 text-blue-600 mr-2" />
			<h3 class="text-lg font-semibold text-gray-900">Filters</h3>
			{#if getActiveFilterCount() > 0}
				<span class="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
					{getActiveFilterCount()} active
				</span>
			{/if}
		</div>
		{#if getActiveFilterCount() > 0}
			<button
				onclick={clearAllFilters}
				class="text-sm text-gray-500 hover:text-gray-700 flex items-center"
			>
				<X class="w-4 h-4 mr-1" />
				Clear All
			</button>
		{/if}
	</div>

	<div class="space-y-4">
		<!-- Country Filter -->
		<div class="relative">
			<button
				onclick={toggleCountriesDropdown}
				class="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
			>
				<div>
					<div class="font-medium text-gray-900">Countries</div>
					<div class="text-sm text-gray-500">
						{filters.countries.length === 0 ? 'All countries' : `${filters.countries.length} selected`}
					</div>
				</div>
				<svg class="w-5 h-5 text-gray-400 transition-transform {showCountries ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
				</svg>
			</button>
			
			{#if showCountries}
				<div class="absolute z-50 w-full mt-1 max-h-64 sm:max-h-72 md:max-h-80 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-lg">
					<!-- Select All / Clear All buttons -->
					<div class="flex border-b border-gray-200">
						<button
							onclick={selectAllCountries}
							class="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 border-r border-gray-200"
						>
							Select All
						</button>
						<button
							onclick={clearAllCountries}
							class="flex-1 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
						>
							Clear All
						</button>
					</div>
					{#each availableOptions.countries as country}
						<label class="flex items-center p-3 hover:bg-gray-50 cursor-pointer">
							<input
								type="checkbox"
								checked={filters.countries.includes(country)}
								onchange={() => toggleCountry(country)}
								class="sr-only"
							/>
							<div class="flex items-center flex-1">
								<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {filters.countries.includes(country) ? 'bg-blue-600 border-blue-600' : ''}">
									{#if filters.countries.includes(country)}
										<Check class="w-3 h-3 text-white" />
									{/if}
								</div>
								<span class="text-sm text-gray-900">{country}</span>
							</div>
						</label>
					{/each}
				</div>
			{/if}
			
			<!-- Active Countries -->
			{#if filters.countries.length > 0}
				<div class="mt-2">
					<div class="flex flex-wrap gap-1">
						{#each filters.countries as country}
							<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
								{country}
								<button onclick={() => toggleCountry(country)} class="ml-1 text-blue-600 hover:text-blue-800">
									<X class="w-3 h-3" />
								</button>
							</span>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Basin Filter -->
		<div class="relative">
			<button
				onclick={toggleRegionsDropdown}
				class="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
			>
				<div>
					<div class="font-medium text-gray-900">Basins</div>
					<div class="text-sm text-gray-500">
						{filters.regions.length === 0 ? 'All basins' : `${filters.regions.length} selected`}
					</div>
				</div>
				<svg class="w-5 h-5 text-gray-400 transition-transform {showRegions ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
				</svg>
			</button>
			
			{#if showRegions}
				<div class="absolute z-50 w-full mt-1 max-h-64 sm:max-h-72 md:max-h-80 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-lg">
					<!-- Select All / Clear All buttons -->
					<div class="flex border-b border-gray-200">
						<button
							onclick={selectAllRegions}
							class="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 border-r border-gray-200"
						>
							Select All
						</button>
						<button
							onclick={clearAllRegions}
							class="flex-1 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
						>
							Clear All
						</button>
					</div>
					{#each sortedRegions as region}
						<label class="flex items-center p-3 hover:bg-gray-50 cursor-pointer">
							<input
								type="checkbox"
								checked={filters.regions.includes(region)}
								onchange={() => toggleRegion(region)}
								class="sr-only"
							/>
							<div class="flex items-center flex-1">
								<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {filters.regions.includes(region) ? 'bg-blue-600 border-blue-600' : ''}">
									{#if filters.regions.includes(region)}
										<Check class="w-3 h-3 text-white" />
									{/if}
								</div>
								<span class="text-sm text-gray-900">{region}</span>
							</div>
						</label>
					{/each}
				</div>
			{/if}
			
			<!-- Active Basins -->
			{#if filters.regions.length > 0}
				<div class="mt-2">
					<div class="flex flex-wrap gap-1">
						{#each filters.regions as region}
							<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
								{region}
								<button onclick={() => toggleRegion(region)} class="ml-1 text-green-600 hover:text-green-800">
									<X class="w-3 h-3" />
								</button>
							</span>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Lake Type Filter -->
		<div class="relative">
			<button
				onclick={toggleLakeTypesDropdown}
				class="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
			>
				<div>
					<div class="font-medium text-gray-900">Lake Types</div>
					<div class="text-sm text-gray-500">
						{filters.lakeTypes.length === 0 ? 'All types' : `${filters.lakeTypes.length} selected`}
					</div>
				</div>
				<svg class="w-5 h-5 text-gray-400 transition-transform {showLakeTypes ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
				</svg>
			</button>
			
			{#if showLakeTypes}
				<div class="absolute z-50 w-full mt-1 max-h-64 sm:max-h-72 md:max-h-80 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-lg">
					<!-- Select All / Clear All buttons -->
					<div class="flex border-b border-gray-200">
						<button
							onclick={selectAllLakeTypes}
							class="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 border-r border-gray-200"
						>
							Select All
						</button>
						<button
							onclick={clearAllLakeTypes}
							class="flex-1 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
						>
							Clear All
						</button>
					</div>
					{#each sortedLakeTypes as lakeType}
						<label class="flex items-center p-3 hover:bg-gray-50 cursor-pointer">
							<input
								type="checkbox"
								checked={filters.lakeTypes.includes(lakeType)}
								onchange={() => toggleLakeType(lakeType)}
								class="sr-only"
							/>
							<div class="flex items-center flex-1">
								<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {filters.lakeTypes.includes(lakeType) ? 'bg-blue-600 border-blue-600' : ''}">
									{#if filters.lakeTypes.includes(lakeType)}
										<Check class="w-3 h-3 text-white" />
									{/if}
								</div>
								<span class="text-sm text-gray-900">{lakeType}</span>
							</div>
						</label>
					{/each}
				</div>
			{/if}
			
			<!-- Active Lake Types -->
			{#if filters.lakeTypes.length > 0}
				<div class="mt-2">
					<div class="flex flex-wrap gap-1">
						{#each filters.lakeTypes as lakeType}
							<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
								{lakeType}
								<button onclick={() => toggleLakeType(lakeType)} class="ml-1 text-purple-600 hover:text-purple-800">
									<X class="w-3 h-3" />
								</button>
							</span>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Severity Filter -->
		<div class="relative">
			<button
				onclick={toggleSeverityDropdown}
				class="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
			>
				<div>
					<div class="font-medium text-gray-900">Severity Levels</div>
					<div class="text-sm text-gray-500">
						{filters.severity.length === 0 ? 'All levels' : `${filters.severity.length} selected`}
					</div>
				</div>
				<svg class="w-5 h-5 text-gray-400 transition-transform {showSeverity ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
				</svg>
			</button>
			
			{#if showSeverity}
				<div class="absolute z-50 w-full mt-1 max-h-64 sm:max-h-72 md:max-h-80 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-lg">
					<!-- Select All / Clear All buttons -->
					<div class="flex border-b border-gray-200">
						<button
							onclick={selectAllSeverity}
							class="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 border-r border-gray-200"
						>
							Select All
						</button>
						<button
							onclick={clearAllSeverity}
							class="flex-1 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
						>
							Clear All
						</button>
					</div>
					{#each severityLevels as level}
						<label class="flex items-center p-3 hover:bg-gray-50 cursor-pointer">
							<input
								type="checkbox"
								checked={filters.severity.includes(level.value)}
								onchange={() => toggleSeverity(level.value)}
								class="sr-only"
							/>
							<div class="flex items-center flex-1">
								<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {filters.severity.includes(level.value) ? 'bg-blue-600 border-blue-600' : ''}">
									{#if filters.severity.includes(level.value)}
										<Check class="w-3 h-3 text-white" />
									{/if}
								</div>
								<div class="flex-1">
									<div class="flex items-center">
										<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium {level.color} mr-2">
											{level.value}
										</span>
									</div>
									<div class="text-xs text-gray-500">{level.description}</div>
								</div>
							</div>
						</label>
					{/each}
				</div>
			{/if}
			
			<!-- Active Severity Levels -->
			{#if filters.severity.length > 0}
				<div class="mt-2">
					<div class="flex flex-wrap gap-1">
						{#each filters.severity as severity}
							<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
								{severity}
								<button onclick={() => toggleSeverity(severity)} class="ml-1 text-orange-600 hover:text-orange-800">
									<X class="w-3 h-3" />
								</button>
							</span>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Decade Filter -->
		<div class="relative">
			<button
				onclick={toggleDecadesDropdown}
				class="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
			>
				<div>
					<div class="font-medium text-gray-900">Decades</div>
					<div class="text-sm text-gray-500">
						{selectedDecade === null ? 'All decades' : `${selectedDecade}s`}
					</div>
				</div>
				<svg class="w-5 h-5 text-gray-400 transition-transform {showDecades ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
				</svg>
			</button>
			
			{#if showDecades}
				<div class="absolute z-50 w-full mt-1 max-h-64 sm:max-h-72 md:max-h-80 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-lg" 
					 bind:this={decadesDropdown}>
					<!-- Clear selection button -->
					{#if selectedDecade !== null}
						<div class="border-b border-gray-200">
							<button
								onclick={clearDecade}
								class="w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
							>
								Clear Selection
							</button>
						</div>
					{/if}
					{#each availableDecades as decade}
						<button
							onclick={() => selectDecade(decade)}
							class="w-full flex items-center p-3 hover:bg-gray-50 cursor-pointer text-left {selectedDecade === decade ? 'bg-blue-50' : ''}"
						>
							<div class="flex items-center flex-1">
								<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {selectedDecade === decade ? 'bg-blue-600 border-blue-600' : ''}">
									{#if selectedDecade === decade}
										<Check class="w-3 h-3 text-white" />
									{/if}
								</div>
								<span class="text-sm text-gray-900">{decade}s</span>
							</div>
						</button>
					{/each}
				</div>
			{/if}
			
			<!-- Active Decade -->
			{#if selectedDecade !== null}
				<!-- <div class="mt-2">
					<div class="flex flex-wrap gap-1">
						<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
							{selectedDecade}s
							<button onclick={clearDecade} class="ml-1 text-green-600 hover:text-green-800">
								<X class="w-3 h-3" />
							</button>
						</span>
					</div>
				</div> -->
			{/if}
		</div>

		<!-- Year Range Filter -->
		<div class="relative">
			<div class="p-3 bg-gray-50 rounded-lg">
				<div class="font-medium text-gray-900 mb-3">Year Range</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-xs font-medium text-gray-700 mb-1">From Year</label>
						<input
							type="number"
							bind:value={yearFrom}
							onchange={handleYearChange}
							min={minYear}
							max={maxYear}
							class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							placeholder={minYear.toString()}
						/>
					</div>
					<div>
						<label class="block text-xs font-medium text-gray-700 mb-1">To Year</label>
						<input
							type="number"
							bind:value={yearTo}
							onchange={handleYearChange}
							min={minYear}
							max={maxYear}
							class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							placeholder={maxYear.toString()}
						/>
					</div>
				</div>
				
				<!-- Year Range Slider -->
				<div class="mt-4">
					<div 
						bind:this={sliderContainer}
						class="relative h-8"
						onmousemove={handleSliderMouseMove}
					>
						<!-- Background track -->
						<div class="absolute top-1/2 left-0 right-0 h-2 bg-gray-200 rounded-lg transform -translate-y-1/2"></div>
						
						<!-- Active range -->
						<div 
							class="absolute top-1/2 h-2 bg-blue-500 rounded-lg transform -translate-y-1/2"
							style="left: {((yearFrom - minYear) / (maxYear - minYear)) * 100}%; width: {((yearTo - yearFrom) / (maxYear - minYear)) * 100}%"
						></div>
						
						<!-- From slider - only active when dragging from -->
						<input
							type="range"
							min={minYear}
							max={maxYear}
							bind:value={yearFrom}
							onchange={handleFromYearChange}
							onmousedown={handleFromSliderStart}
							onmouseup={handleSliderEnd}
							ontouchend={handleSliderEnd}
							class="absolute top-1/2 left-0 w-full h-2 bg-transparent appearance-none cursor-pointer transform -translate-y-1/2 slider-thumb"
							style="z-index: {draggingFrom ? 3 : 1}; pointer-events: {draggingFrom ? 'auto' : 'none'}"
						/>
						
						<!-- To slider - only active when dragging to -->
						<input
							type="range"
							min={minYear}
							max={maxYear}
							bind:value={yearTo}
							onchange={handleToYearChange}
							onmousedown={handleToSliderStart}
							onmouseup={handleSliderEnd}
							ontouchend={handleSliderEnd}
							class="absolute top-1/2 left-0 w-full h-2 bg-transparent appearance-none cursor-pointer transform -translate-y-1/2 slider-thumb"
							style="z-index: {draggingTo ? 3 : 2}; pointer-events: {draggingTo ? 'auto' : 'none'}"
						/>
					</div>
					<div class="flex items-center justify-between text-xs text-gray-500 mt-2">
						<div class="flex items-center gap-1">
							<span class="text-gray-400">{minYear}</span>
							<button
								onclick={goToFirstYear}
								disabled={yearFrom <= minYear}
							class="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								title="Move to first year"
							>
							<ChevronsLeft class="w-4 h-4" />
							</button>
						</div>
						
						<div class="flex items-center gap-2">
							<button
								onclick={goToPreviousYear}
								disabled={yearFrom <= minYear}
							class="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								title="Previous year range"
							>
							<ChevronLeft class="w-4 h-4" />
							</button>
							
							<span class="font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md border border-blue-200">
								{yearFrom || minYear} - {yearTo || maxYear}
							</span>
							
							<button
								onclick={goToNextYear}
								disabled={yearTo >= maxYear}
							class="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								title="Next year range"
							>
							<ChevronRight class="w-4 h-4" />
							</button>
						</div>
						
						<div class="flex items-center gap-1">
							<button
								onclick={goToLastYear}
								disabled={yearTo >= maxYear}
							class="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								title="Move to last year"
							>
							<ChevronsRight class="w-4 h-4" />
							</button>
							<span class="text-gray-400">{maxYear}</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

<style>
	.slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		height: 20px;
		outline: none;
		background: transparent;
	}
	
	.slider-thumb::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #3B82F6;
		cursor: pointer;
		border: 3px solid #ffffff;
		box-shadow: 0 2px 6px rgba(59, 130, 246, 0.3);
		transition: all 0.2s ease;
	}
	
	.slider-thumb::-webkit-slider-thumb:hover {
		transform: scale(1.1);
		box-shadow: 0 4px 8px rgba(59, 130, 246, 0.4);
	}
	
	.slider-thumb::-moz-range-thumb {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #3B82F6;
		cursor: pointer;
		border: 3px solid #ffffff;
		box-shadow: 0 2px 6px rgba(59, 130, 246, 0.3);
		transition: all 0.2s ease;
	}
	
	.slider-thumb::-moz-range-thumb:hover {
		transform: scale(1.1);
		box-shadow: 0 4px 8px rgba(59, 130, 246, 0.4);
	}
	
	.slider-thumb::-webkit-slider-track {
		background: transparent;
		height: 20px;
	}
	
	.slider-thumb::-moz-range-track {
		background: transparent;
		height: 20px;
	}
</style>

</div>
