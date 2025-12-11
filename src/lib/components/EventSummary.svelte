<script lang="ts">
	import { AlertTriangle, TrendingUp, Award, Brain, BarChart3 } from '@lucide/svelte';

	interface Props {
		events: any[];
		yearRange?: [number, number];
	}

	let { events = [], yearRange = [1500, 2024] }: Props = $props();
	
	// Statistics data
	let eventFrequency = $state(0);
	let eventsPerYear = $state(0);
	let mostAffectedCountry = $state('');
	let mostAffectedCountryCount = $state(0);
	let mostAffectedBasin = $state('');
	let mostAffectedBasinCount = $state(0);
	let avgImpact = $state(0);
	
	// Distribution data
	let breachMechanisms = $state<{mechanism: string; count: number}[]>([]);
	let lakeTypes = $state<{type: string; count: number}[]>([]);
	
	// Update statistics when events change
	$effect(() => {
		updateStatistics(events);
		updateDistributions(events);
	});
	
	function updateStatistics(events: any[]) {
		// Event frequency (total events in range)
		eventFrequency = events.length;
		
		// Calculate events per year
		if (events.length > 0) {
			const years = events.map(event => event.Year_exact || parseInt(event.Year_approx || '0')).filter(y => !isNaN(y) && y > 0);
			if (years.length > 0) {
				const yearRange = Math.max(...years) - Math.min(...years) + 1;
				eventsPerYear = yearRange > 0 ? events.length / yearRange : 0;
			} else {
				eventsPerYear = 0;
			}
		} else {
			eventsPerYear = 0;
		}
		
		// Most affected country
		const countryCounts: { [key: string]: number } = {};
		events.forEach(event => {
			if (event.Country) {
				countryCounts[event.Country] = (countryCounts[event.Country] || 0) + 1;
			}
		});
		const sortedCountries = Object.entries(countryCounts).sort(([,a], [,b]) => b - a);
		mostAffectedCountry = sortedCountries[0]?.[0] || 'N/A';
		mostAffectedCountryCount = sortedCountries[0]?.[1] || 0;
		
		// Most affected basin
		const basinCounts: { [key: string]: number } = {};
		events.forEach(event => {
			if (event.River_Basin) {
				basinCounts[event.River_Basin] = (basinCounts[event.River_Basin] || 0) + 1;
			}
		});
		const sortedBasins = Object.entries(basinCounts).sort(([,a], [,b]) => b - a);
		mostAffectedBasin = sortedBasins[0]?.[0] || 'N/A';
		mostAffectedBasinCount = sortedBasins[0]?.[1] || 0;
		
		// Average impact (average lives lost per event)
		const totalLivesLost = events.reduce((sum, event) => sum + (event.Lives_total || 0), 0);
		avgImpact = events.length > 0 ? totalLivesLost / events.length : 0;
	}
	
	function updateDistributions(events: any[]) {
		// Breach Mechanisms distribution - Top 5
		const mechanismCounts: { [key: string]: number } = {};
		events.forEach(event => {
			if (event.Mechanism) {
				mechanismCounts[event.Mechanism] = (mechanismCounts[event.Mechanism] || 0) + 1;
			}
		});
		breachMechanisms = Object.entries(mechanismCounts)
			.map(([mechanism, count]) => ({ mechanism, count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, 5);
		
		// Lake Types distribution - Top 5
		const lakeTypeCounts: { [key: string]: number } = {};
		events.forEach(event => {
			if (event.Lake_type) {
				lakeTypeCounts[event.Lake_type] = (lakeTypeCounts[event.Lake_type] || 0) + 1;
			}
		});
		lakeTypes = Object.entries(lakeTypeCounts)
			.map(([type, count]) => ({ type, count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, 5);
	}

</script>

<div class="bg-white">
	<!-- Title -->
	<div class="flex items-center justify-between mb-4">
		<div class="flex items-center">
			<BarChart3 class="w-5 h-5 text-blue-600 mr-2" />
			<h3 class="text-lg font-semibold text-gray-900">Key Insights</h3>
		</div>
	</div>
	
	<!-- Statistics Dashboard -->
	<div class="grid grid-cols-2 gap-4 mb-6">
		<!-- Event Frequency Card -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center">
					<AlertTriangle class="w-5 h-5 text-red-500 mr-2" />
					<div>
						<div class="text-xs font-medium text-gray-500 uppercase tracking-wide">Event Frequency</div>
						<div class="text-2xl font-bold text-gray-900">{eventsPerYear.toFixed(1)}</div>
						<div class="text-xs text-gray-500">events per year</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Most Affected Country Card -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center">
					<TrendingUp class="w-5 h-5 text-blue-500 mr-2" />
					<div>
						<div class="text-xs font-medium text-gray-500 uppercase tracking-wide">Most Affected Country</div>
						<div class="text-lg font-bold text-gray-900">{mostAffectedCountry}</div>
						<div class="text-xs text-gray-500">{mostAffectedCountryCount} events</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Most Affected Basin Card -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center">
					<Award class="w-5 h-5 text-purple-500 mr-2" />
					<div>
						<div class="text-xs font-medium text-gray-500 uppercase tracking-wide">Most Affected Basin</div>
						<div class="text-lg font-bold text-gray-900">{mostAffectedBasin}</div>
						<div class="text-xs text-gray-500">{mostAffectedBasinCount} events</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Average Impact Card -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center">
					<Brain class="w-5 h-5 text-green-500 mr-2" />
					<div>
						<div class="text-xs font-medium text-gray-500 uppercase tracking-wide">Avg. Impact</div>
						<div class="text-2xl font-bold text-gray-900">{avgImpact.toFixed(1)}</div>
						<div class="text-xs text-gray-500">casualties/event</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Total Events Display -->
	<div class="mt-6">
		<div class="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3">
			<div class="flex items-center justify-center">
				<div class="text-center">
					<div class="text-sm font-medium text-blue-600 uppercase tracking-wide mb-2">Total GLOF Events</div>
					<div class="text-2xl font-bold text-blue-900">{eventFrequency}</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Distribution Statistics -->
	<div class="mt-6 space-y-6">
		<!-- Breach Mechanisms -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<h4 class="text-lg font-semibold text-gray-900 mb-4">Breach Mechanisms</h4>
			<div class="space-y-2">
				{#each breachMechanisms as {mechanism, count}, index}
					<div class="flex items-center">
						<div class="w-32 text-sm font-medium text-gray-700 mr-3">{mechanism}</div>
						<div class="flex-1 bg-gray-200 rounded-full h-3 mr-3">
							<div 
								class="h-3 rounded-full transition-all duration-300 {index === 0 ? 'bg-blue-500' : index === 1 ? 'bg-purple-500' : index === 2 ? 'bg-pink-500' : index === 3 ? 'bg-orange-500' : 'bg-green-500'}"
								style="width: {breachMechanisms.length > 0 ? (count / Math.max(...breachMechanisms.map(m => m.count))) * 100 : 0}%"
							></div>
						</div>
						<div class="text-sm font-semibold text-gray-900 w-12 text-right">{count}</div>
					</div>
				{/each}
			</div>
		</div>

		<!-- Lake Types Distribution -->
		<div class="bg-white border border-gray-200 rounded-lg p-4">
			<h4 class="text-lg font-semibold text-gray-900 mb-4">Lake Types</h4>
			<div class="space-y-2">
				{#each lakeTypes as {type, count}, index}
					<div class="flex items-center">
						<div class="w-32 text-sm font-medium text-gray-700 mr-3">{type}</div>
						<div class="flex-1 bg-gray-200 rounded-full h-3 mr-3">
							<div 
								class="h-3 rounded-full transition-all duration-300 {index === 0 ? 'bg-blue-500' : index === 1 ? 'bg-purple-500' : index === 2 ? 'bg-pink-500' : index === 3 ? 'bg-orange-500' : 'bg-green-500'}"
								style="width: {lakeTypes.length > 0 ? (count / Math.max(...lakeTypes.map(t => t.count))) * 100 : 0}%"
							></div>
						</div>
						<div class="text-sm font-semibold text-gray-900 w-12 text-right">{count}</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>

