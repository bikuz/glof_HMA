<script lang="ts">
	import { Users, AlertTriangle, TrendingUp, MapPin, Calendar, Activity, Heart, Home, Zap } from '@lucide/svelte';
	import type { GLOFStats } from '$lib/data/glofData';

	interface Props {
		stats: GLOFStats;
	}

	let { stats }: Props = $props();

	function formatNumber(num: number): string {
		if (num >= 1000000) {
			return (num / 1000000).toFixed(1) + 'M';
		} else if (num >= 1000) {
			return (num / 1000).toFixed(1) + 'K';
		}
		return num.toString();
	}

	function getSeverityLevel(totalEvents: number, livesLost: number): { level: string; color: string; description: string } {
		const avgLivesPerEvent = livesLost / totalEvents;
		
		if (avgLivesPerEvent > 50) {
			return {
				level: 'Critical',
				color: 'text-red-600 bg-red-100',
				description: 'Extremely high impact events'
			};
		} else if (avgLivesPerEvent > 10) {
			return {
				level: 'High',
				color: 'text-orange-600 bg-orange-100',
				description: 'High impact events'
			};
		} else if (avgLivesPerEvent > 1) {
			return {
				level: 'Medium',
				color: 'text-yellow-600 bg-yellow-100',
				description: 'Moderate impact events'
			};
		} else {
			return {
				level: 'Low',
				color: 'text-green-600 bg-green-100',
				description: 'Low impact events'
			};
		}
	}

	const severity = getSeverityLevel(stats.totalEvents, stats.totalLivesLost);
</script>

<div class="space-y-6">
	<!-- Main Statistics Grid -->
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
		<!-- Total Events -->
		<div class="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg">
			<div class="flex items-center justify-between">
				<div>
					<div class="text-3xl font-bold">{formatNumber(stats.totalEvents)}</div>
					<div class="text-blue-100 text-sm">Total GLOF Events</div>
				</div>
				<Activity class="w-8 h-8 text-blue-200" />
			</div>
		</div>

		<!-- Lives Lost -->
		<div class="bg-gradient-to-br from-red-500 to-red-600 p-6 rounded-xl text-white shadow-lg">
			<div class="flex items-center justify-between">
				<div>
					<div class="text-3xl font-bold">{formatNumber(stats.totalLivesLost)}</div>
					<div class="text-red-100 text-sm">Lives Lost</div>
				</div>
				<Heart class="w-8 h-8 text-red-200" />
			</div>
		</div>

		<!-- Injured -->
		<div class="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-xl text-white shadow-lg">
			<div class="flex items-center justify-between">
				<div>
					<div class="text-3xl font-bold">{formatNumber(stats.totalInjured)}</div>
					<div class="text-orange-100 text-sm">People Injured</div>
				</div>
				<Users class="w-8 h-8 text-orange-200" />
			</div>
		</div>

		<!-- Displaced -->
		<div class="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl text-white shadow-lg">
			<div class="flex items-center justify-between">
				<div>
					<div class="text-3xl font-bold">{formatNumber(stats.totalDisplaced)}</div>
					<div class="text-purple-100 text-sm">People Displaced</div>
				</div>
				<Home class="w-8 h-8 text-purple-200" />
			</div>
		</div>
	</div>

	<!-- Geographic Impact -->
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
			<div class="flex items-center mb-4">
				<MapPin class="w-6 h-6 text-green-600 mr-3" />
				<h3 class="text-xl font-semibold text-gray-900">Geographic Impact</h3>
			</div>
			<div class="space-y-4">
				<div class="flex justify-between items-center p-4 bg-green-50 rounded-lg">
					<div>
						<div class="text-2xl font-bold text-green-600">{stats.countriesAffected}</div>
						<div class="text-sm text-green-700">Countries Affected</div>
					</div>
					<div class="text-right">
						<div class="text-2xl font-bold text-green-600">{stats.regionsAffected}</div>
						<div class="text-sm text-green-700">Regions Affected</div>
					</div>
				</div>
				<div class="p-4 bg-blue-50 rounded-lg">
					<div class="text-sm text-blue-700 mb-1">Most Affected Country</div>
					<div class="text-lg font-semibold text-blue-900">{stats.mostAffectedCountry}</div>
				</div>
				<div class="p-4 bg-indigo-50 rounded-lg">
					<div class="text-sm text-indigo-700 mb-1">Most Affected Region</div>
					<div class="text-lg font-semibold text-indigo-900">{stats.mostAffectedRegion}</div>
				</div>
			</div>
		</div>

		<div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
			<div class="flex items-center mb-4">
				<Calendar class="w-6 h-6 text-blue-600 mr-3" />
				<h3 class="text-xl font-semibold text-gray-900">Temporal Analysis</h3>
			</div>
			<div class="space-y-4">
				<div class="p-4 bg-blue-50 rounded-lg">
					<div class="text-sm text-blue-700 mb-1">Average Year of Events</div>
					<div class="text-2xl font-bold text-blue-900">{stats.averageYear}</div>
				</div>
				<div class="p-4 bg-purple-50 rounded-lg">
					<div class="text-sm text-purple-700 mb-1">Time Span</div>
					<div class="text-lg font-semibold text-purple-900">
						{2024 - stats.averageYear} years from average
					</div>
				</div>
				<div class="p-4 bg-gray-50 rounded-lg">
					<div class="text-sm text-gray-700 mb-1">Event Frequency</div>
					<div class="text-lg font-semibold text-gray-900">
						{(stats.totalEvents / Math.max(1, 2024 - 1500)).toFixed(2)} events/year
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Severity Assessment -->
	<div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
		<div class="flex items-center mb-6">
			<AlertTriangle class="w-6 h-6 text-red-600 mr-3" />
			<h3 class="text-xl font-semibold text-gray-900">Risk Assessment</h3>
		</div>
		
		<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
			<div class="text-center">
				<div class="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium {severity.color} mb-3">
					{severity.level} Risk Level
				</div>
				<p class="text-sm text-gray-600">{severity.description}</p>
			</div>
			
			<div class="text-center">
				<div class="text-2xl font-bold text-gray-900 mb-1">
					{stats.totalEvents > 0 ? (stats.totalLivesLost / stats.totalEvents).toFixed(1) : '0'}
				</div>
				<div class="text-sm text-gray-600">Average Lives Lost per Event</div>
			</div>
			
			<div class="text-center">
				<div class="text-2xl font-bold text-gray-900 mb-1">
					{stats.totalEvents > 0 ? ((stats.totalInjured + stats.totalDisplaced) / stats.totalEvents).toFixed(1) : '0'}
				</div>
				<div class="text-sm text-gray-600">Average Affected per Event</div>
			</div>
		</div>
	</div>

	<!-- Impact Distribution -->
	<div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
		<div class="flex items-center mb-6">
			<TrendingUp class="w-6 h-6 text-indigo-600 mr-3" />
			<h3 class="text-xl font-semibold text-gray-900">Impact Distribution</h3>
		</div>
		
		<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
			<div class="text-center p-4 bg-red-50 rounded-lg">
				<div class="text-3xl font-bold text-red-600 mb-2">
					{stats.totalEvents > 0 ? ((stats.totalLivesLost / (stats.totalLivesLost + stats.totalInjured + stats.totalDisplaced)) * 100).toFixed(1) : '0'}%
				</div>
				<div class="text-sm text-red-700">Fatalities</div>
			</div>
			
			<div class="text-center p-4 bg-orange-50 rounded-lg">
				<div class="text-3xl font-bold text-orange-600 mb-2">
					{stats.totalEvents > 0 ? ((stats.totalInjured / (stats.totalLivesLost + stats.totalInjured + stats.totalDisplaced)) * 100).toFixed(1) : '0'}%
				</div>
				<div class="text-sm text-orange-700">Injuries</div>
			</div>
			
			<div class="text-center p-4 bg-purple-50 rounded-lg">
				<div class="text-3xl font-bold text-purple-600 mb-2">
					{stats.totalEvents > 0 ? ((stats.totalDisplaced / (stats.totalLivesLost + stats.totalInjured + stats.totalDisplaced)) * 100).toFixed(1) : '0'}%
				</div>
				<div class="text-sm text-purple-700">Displacement</div>
			</div>
		</div>
	</div>

	<!-- Key Insights -->
	<div class="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 rounded-xl text-white">
		<div class="flex items-center mb-4">
			<Zap class="w-6 h-6 text-indigo-200 mr-3" />
			<h3 class="text-xl font-semibold">Key Insights</h3>
		</div>
		<div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-indigo-100">
			<div>
				<p class="mb-2">
					<strong>Geographic Spread:</strong> GLOF events have affected {stats.countriesAffected} countries 
					across {stats.regionsAffected} regions in the Hindu Kush Himalaya.
				</p>
				<p>
					<strong>Impact Scale:</strong> The total human impact includes {formatNumber(stats.totalLivesLost)} lives lost, 
					{formatNumber(stats.totalInjured)} injured, and {formatNumber(stats.totalDisplaced)} displaced.
				</p>
			</div>
			<div>
				<p class="mb-2">
					<strong>Risk Level:</strong> Current data indicates a {severity.level.toLowerCase()} risk level 
					with an average of {(stats.totalLivesLost / Math.max(1, stats.totalEvents)).toFixed(1)} lives lost per event.
				</p>
				<p>
					<strong>Temporal Pattern:</strong> Events span from historical records to recent occurrences, 
					with an average year of {stats.averageYear}.
				</p>
			</div>
		</div>
	</div>
</div>
