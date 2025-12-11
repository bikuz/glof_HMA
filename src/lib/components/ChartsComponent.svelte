<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { Chart, registerables } from 'chart.js';
	import type { GLOFEvent } from '$lib/data/glofData';
	import { BarChart3, TrendingUp, PieChart, Activity, Maximize2, Minimize2, Download } from '@lucide/svelte';

	interface Props {
		events: GLOFEvent[];
		allEvents: GLOFEvent[];
		yearRangeInterval?: number;
	}

	let { events, allEvents, yearRangeInterval = 50 }: Props = $props();

	// Fullscreen state
	let fullscreenChart = $state<string | null>(null);

	let yearChartCanvas: HTMLCanvasElement;
	let countryChartCanvas: HTMLCanvasElement;
	let lakeTypeChartCanvas: HTMLCanvasElement;
	let trendChartCanvas: HTMLCanvasElement;
	let basinChartCanvas: HTMLCanvasElement;
	
	// Fullscreen canvas elements
	let fullscreenYearChartCanvas: HTMLCanvasElement;
	let fullscreenCountryChartCanvas: HTMLCanvasElement;
	let fullscreenLakeTypeChartCanvas: HTMLCanvasElement;
	let fullscreenTrendChartCanvas: HTMLCanvasElement;
	let fullscreenBasinChartCanvas: HTMLCanvasElement;
	
	let yearChart: Chart;
	let countryChart: Chart;
	let lakeTypeChart: Chart;
	let trendChart: Chart;
	let basinChart: Chart;
	
	// Fullscreen chart instances
	let fullscreenYearChart: Chart;
	let fullscreenCountryChart: Chart;
	let fullscreenLakeTypeChart: Chart;
	let fullscreenTrendChart: Chart;
	let fullscreenBasinChart: Chart;

	onMount(() => {
		Chart.register(...registerables);
		createCharts();
	});

	onDestroy(() => {
		[yearChart, countryChart, lakeTypeChart, trendChart, basinChart].forEach(chart => {
			if (chart) chart.destroy();
		});
		[fullscreenYearChart, fullscreenCountryChart, fullscreenLakeTypeChart, fullscreenTrendChart, fullscreenBasinChart].forEach(chart => {
			if (chart) chart.destroy();
		});
	});

	$effect(() => {
		updateCharts();
	});

	function toggleFullscreen(chartId: string) {
		if (fullscreenChart === chartId) {
			fullscreenChart = null;
		} else {
			fullscreenChart = chartId;
			// Create fullscreen chart after a small delay to ensure DOM is ready
			setTimeout(() => {
				createFullscreenChart(chartId);
			}, 100);
		}
	}

	function exitFullscreen() {
		fullscreenChart = null;
	}

	function downloadChart() {
		if (!fullscreenChart) return;
		
		let canvas: HTMLCanvasElement;
		let filename: string;
		
		switch (fullscreenChart) {
			case 'trend':
				canvas = fullscreenTrendChartCanvas;
				filename = 'historical-trends-chart.png';
				break;
			case 'decade':
				canvas = fullscreenYearChartCanvas;
				filename = 'events-by-decade-chart.png';
				break;
			case 'basin':
				canvas = fullscreenBasinChartCanvas;
				filename = 'events-by-basin-chart.png';
				break;
			case 'country':
				canvas = fullscreenCountryChartCanvas;
				filename = 'events-by-country-chart.png';
				break;
			case 'lakeType':
				canvas = fullscreenLakeTypeChartCanvas;
				filename = 'events-by-lake-type-chart.png';
				break;
			default:
				return;
		}
		
		if (canvas) {
			// Create download link
			const link = document.createElement('a');
			link.download = filename;
			link.href = canvas.toDataURL('image/png');
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
		}
	}

	function createFullscreenChart(chartId: string) {
		switch (chartId) {
			case 'trend':
				if (fullscreenTrendChart) fullscreenTrendChart.destroy();
				fullscreenTrendChart = createTrendChartFullscreen();
				break;
			case 'decade':
				if (fullscreenYearChart) fullscreenYearChart.destroy();
				fullscreenYearChart = createYearChartFullscreen();
				break;
			case 'basin':
				if (fullscreenBasinChart) fullscreenBasinChart.destroy();
				fullscreenBasinChart = createBasinChartFullscreen();
				break;
			case 'country':
				if (fullscreenCountryChart) fullscreenCountryChart.destroy();
				fullscreenCountryChart = createCountryChartFullscreen();
				break;
			case 'lakeType':
				if (fullscreenLakeTypeChart) fullscreenLakeTypeChart.destroy();
				fullscreenLakeTypeChart = createLakeTypeChartFullscreen();
				break;
		}
	}

	function createCharts() {
		createYearChart();
		createCountryChart();
		createLakeTypeChart();
		createTrendChart();
		createBasinChart();
	}

	function createYearChart() {
		const yearData = getEventsByDecade();
		
		yearChart = new Chart(yearChartCanvas, {
			type: 'bar',
			data: {
				labels: yearData.map(d => d.decade),
				datasets: [{
					label: 'GLOF Events',
					data: yearData.map(d => d.count),
					backgroundColor: 'rgba(59, 130, 246, 0.8)',
					borderColor: 'rgba(59, 130, 246, 1)',
					borderWidth: 1
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: false
					}
				},
				scales: {
					y: {
						beginAtZero: true,
						ticks: {
							stepSize: 1
						}
					}
				}
			}
		});
	}

	function createCountryChart() {
		const countryData = getEventsByCountry();
		
		countryChart = new Chart(countryChartCanvas, {
			type: 'doughnut',
			data: {
				labels: countryData.map(d => d.country),
				datasets: [{
					data: countryData.map(d => d.count),
					backgroundColor: [
						'rgba(239, 68, 68, 0.8)',
						'rgba(245, 158, 11, 0.8)',
						'rgba(34, 197, 94, 0.8)',
						'rgba(59, 130, 246, 0.8)',
						'rgba(147, 51, 234, 0.8)',
						'rgba(236, 72, 153, 0.8)',
						'rgba(6, 182, 212, 0.8)',
						'rgba(16, 185, 129, 0.8)'
					],
					borderWidth: 2,
					borderColor: '#ffffff'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						position: 'bottom'
					}
				}
			}
		});
	}

	function createLakeTypeChart() {
		const lakeTypeData = getEventsByLakeType();
		
		lakeTypeChart = new Chart(lakeTypeChartCanvas, {
			type: 'pie',
			data: {
				labels: lakeTypeData.map(d => d.lakeType),
				datasets: [{
					data: lakeTypeData.map(d => d.count),
					backgroundColor: [
						'rgba(59, 130, 246, 0.8)',
						'rgba(16, 185, 129, 0.8)',
						'rgba(245, 158, 11, 0.8)',
						'rgba(239, 68, 68, 0.8)',
						'rgba(147, 51, 234, 0.8)',
						'rgba(236, 72, 153, 0.8)'
					],
					borderWidth: 2,
					borderColor: '#ffffff'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						position: 'bottom'
					}
				}
			}
		});
	}

	function createTrendChart() {
		const trendData = getTrendData();
		
		trendChart = new Chart(trendChartCanvas, {
			type: 'line',
			data: {
				labels: trendData.map(d => d.year),
				datasets: [{
					label: 'Events',
					data: trendData.map(d => d.count),
					borderColor: 'rgba(239, 68, 68, 1)',
					backgroundColor: 'rgba(239, 68, 68, 0.1)',
					tension: 0.4,
					fill: true
				}, {
					label: 'Lives Lost',
					data: trendData.map(d => d.livesLost),
					borderColor: 'rgba(245, 158, 11, 1)',
					backgroundColor: 'rgba(245, 158, 11, 0.1)',
					tension: 0.4,
					fill: true,
					yAxisID: 'y1'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
				},
				scales: {
					y: {
						type: 'linear',
						display: true,
						position: 'left',
						title: {
							display: true,
							text: 'Number of Events'
						}
					},
					y1: {
						type: 'linear',
						display: true,
						position: 'right',
						title: {
							display: true,
							text: 'Lives Lost'
						},
						grid: {
							drawOnChartArea: false,
						},
					}
				}
			}
		});
	}

	function createBasinChart() {
		const basinData = getEventsByBasin();
		
		basinChart = new Chart(basinChartCanvas, {
			type: 'bar',
			data: {
				labels: basinData.map(d => d.basin),
				datasets: [{
					label: 'GLOF Events',
					data: basinData.map(d => d.count),
					backgroundColor: 'rgba(59, 130, 246, 0.8)',
					borderColor: 'rgba(59, 130, 246, 1)',
					borderWidth: 1
				}]
			},
			options: {
				indexAxis: 'y',
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: false
					}
				},
				scales: {
					x: {
						beginAtZero: true,
						ticks: {
							stepSize: 1
						}
					}
				}
			}
		});
	}

	// Fullscreen chart creation functions
	function createTrendChartFullscreen() {
		const trendData = getTrendData();
		
		return new Chart(fullscreenTrendChartCanvas, {
			type: 'line',
			data: {
				labels: trendData.map(d => d.year),
				datasets: [{
					label: 'Events',
					data: trendData.map(d => d.count),
					borderColor: 'rgba(239, 68, 68, 1)',
					backgroundColor: 'rgba(239, 68, 68, 0.1)',
					tension: 0.4,
					fill: true
				}, {
					label: 'Lives Lost',
					data: trendData.map(d => d.livesLost),
					borderColor: 'rgba(245, 158, 11, 1)',
					backgroundColor: 'rgba(245, 158, 11, 0.1)',
					tension: 0.4,
					fill: true,
					yAxisID: 'y1'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: `GLOF Events and Impact Trends (${yearRangeInterval}-year intervals)`,
						font: {
							size: 24,
							weight: 'bold'
						},
						padding: {
							bottom: 20
						}
					},
					subtitle: {
						display: true,
						text: 'Source: ICIMOD 2025',
						font: {
							size: 18,
							style: 'italic'
						},
						color: '#666666',
						padding: {
							bottom: 30
						}
					},
					legend: {
						display: true,
						position: 'top',
						labels: {
							font: {
								size: 16
							},
							padding: 20
						}
					}
				},
				scales: {
					y: {
						type: 'linear',
						display: true,
						position: 'left',
						title: {
							display: true,
							text: 'Number of Events'
						}
					},
					y1: {
						type: 'linear',
						display: true,
						position: 'right',
						title: {
							display: true,
							text: 'Lives Lost'
						},
						grid: {
							drawOnChartArea: false,
						},
					}
				}
			}
		});
	}

	function createYearChartFullscreen() {
		const yearData = getEventsByDecade();
		
		return new Chart(fullscreenYearChartCanvas, {
			type: 'bar',
			data: {
				labels: yearData.map(d => d.decade),
				datasets: [{
					label: 'GLOF Events',
					data: yearData.map(d => d.count),
					backgroundColor: 'rgba(59, 130, 246, 0.8)',
					borderColor: 'rgba(59, 130, 246, 1)',
					borderWidth: 1
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: 'GLOF Events by Decade',
						font: {
							size: 24,
							weight: 'bold'
						},
						padding: {
							bottom: 20
						}
					},
					subtitle: {
						display: true,
						text: 'Source: ICIMOD 2025',
						font: {
							size: 18,
							style: 'italic'
						},
						color: '#666666',
						padding: {
							bottom: 30
						}
					},
					legend: {
						display: false
					}
				},
				scales: {
					y: {
						beginAtZero: true,
						ticks: {
							stepSize: 1
						}
					}
				}
			}
		});
	}

	function createBasinChartFullscreen() {
		const basinData = getEventsByBasin();
		
		return new Chart(fullscreenBasinChartCanvas, {
			type: 'bar',
			data: {
				labels: basinData.map(d => d.basin),
				datasets: [{
					label: 'GLOF Events',
					data: basinData.map(d => d.count),
					backgroundColor: 'rgba(59, 130, 246, 0.8)',
					borderColor: 'rgba(59, 130, 246, 1)',
					borderWidth: 1
				}]
			},
			options: {
				indexAxis: 'y',
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: 'Events by Basin',
						font: {
							size: 24,
							weight: 'bold'
						},
						padding: {
							bottom: 20
						}
					},
					subtitle: {
						display: true,
						text: 'Source: ICIMOD 2025',
						font: {
							size: 18,
							style: 'italic'
						},
						color: '#666666',
						padding: {
							bottom: 30
						}
					},
					legend: {
						display: false
					}
				},
				scales: {
					x: {
						beginAtZero: true,
						ticks: {
							stepSize: 1
						}
					}
				}
			}
		});
	}

	function createCountryChartFullscreen() {
		const countryData = getEventsByCountry();
		
		return new Chart(fullscreenCountryChartCanvas, {
			type: 'doughnut',
			data: {
				labels: countryData.map(d => d.country),
				datasets: [{
					data: countryData.map(d => d.count),
					backgroundColor: [
						'rgba(239, 68, 68, 0.8)',
						'rgba(245, 158, 11, 0.8)',
						'rgba(34, 197, 94, 0.8)',
						'rgba(59, 130, 246, 0.8)',
						'rgba(147, 51, 234, 0.8)',
						'rgba(236, 72, 153, 0.8)',
						'rgba(6, 182, 212, 0.8)',
						'rgba(16, 185, 129, 0.8)'
					],
					borderWidth: 2,
					borderColor: '#ffffff'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: 'Events by Country',
						font: {
							size: 24,
							weight: 'bold'
						},
						padding: {
							bottom: 20
						}
					},
					subtitle: {
						display: true,
						text: 'Source: ICIMOD 2025',
						font: {
							size: 18,
							style: 'italic'
						},
						color: '#666666',
						padding: {
							bottom: 30
						}
					},
					legend: {
						position: 'bottom',
						labels: {
							font: {
								size: 18
							},
							padding: 25
						}
					}
				}
			}
		});
	}

	function createLakeTypeChartFullscreen() {
		const lakeTypeData = getEventsByLakeType();
		
		return new Chart(fullscreenLakeTypeChartCanvas, {
			type: 'pie',
			data: {
				labels: lakeTypeData.map(d => d.lakeType),
				datasets: [{
					data: lakeTypeData.map(d => d.count),
					backgroundColor: [
						'rgba(59, 130, 246, 0.8)',
						'rgba(16, 185, 129, 0.8)',
						'rgba(245, 158, 11, 0.8)',
						'rgba(239, 68, 68, 0.8)',
						'rgba(147, 51, 234, 0.8)',
						'rgba(236, 72, 153, 0.8)'
					],
					borderWidth: 2,
					borderColor: '#ffffff'
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: 'Events by Lake Type',
						font: {
							size: 24,
							weight: 'bold'
						},
						padding: {
							bottom: 20
						}
					},
					subtitle: {
						display: true,
						text: 'Source: ICIMOD 2025',
						font: {
							size: 18,
							style: 'italic'
						},
						color: '#666666',
						padding: {
							bottom: 30
						}
					},
					legend: {
						position: 'bottom',
						labels: {
							font: {
								size: 18
							},
							padding: 25
						}
					}
				}
			}
		});
	}

	function updateCharts() {
		if (!yearChart || !countryChart || !lakeTypeChart || !trendChart || !basinChart) return;

		// Update year chart
		const yearData = getEventsByDecade();
		yearChart.data.labels = yearData.map(d => d.decade);
		yearChart.data.datasets[0].data = yearData.map(d => d.count);
		yearChart.update();

		// Update country chart
		const countryData = getEventsByCountry();
		countryChart.data.labels = countryData.map(d => d.country);
		countryChart.data.datasets[0].data = countryData.map(d => d.count);
		countryChart.update();

		// Update lake type chart
		const lakeTypeData = getEventsByLakeType();
		lakeTypeChart.data.labels = lakeTypeData.map(d => d.lakeType);
		lakeTypeChart.data.datasets[0].data = lakeTypeData.map(d => d.count);
		lakeTypeChart.update();

		// Update trend chart
		const trendData = getTrendData();
		trendChart.data.labels = trendData.map(d => d.year);
		trendChart.data.datasets[0].data = trendData.map(d => d.count);
		trendChart.data.datasets[1].data = trendData.map(d => d.livesLost);
		trendChart.update();

		// Update basin chart
		const basinData = getEventsByBasin();
		basinChart.data.labels = basinData.map(d => d.basin);
		basinChart.data.datasets[0].data = basinData.map(d => d.count);
		basinChart.update();
	}

	function getEventsByDecade() {
		const decadeCounts: { [decade: string]: number } = {};
		
		events.forEach(event => {
			const year = parseInt(String(event.Year_exact || event.Year_approx));
			if (!isNaN(year)) {
				const decade = Math.floor(year / 10) * 10;
				const decadeLabel = `${decade}s`;
				decadeCounts[decadeLabel] = (decadeCounts[decadeLabel] || 0) + 1;
			}
		});
		
		return Object.entries(decadeCounts)
			.map(([decade, count]) => ({ decade, count }))
			.sort((a, b) => parseInt(a.decade) - parseInt(b.decade));
	}

	function getEventsByCountry() {
		const countryCounts: { [country: string]: number } = {};
		
		events.forEach(event => {
			if (event.Country) {
				countryCounts[event.Country] = (countryCounts[event.Country] || 0) + 1;
			}
		});
		
		return Object.entries(countryCounts)
			.map(([country, count]) => ({ country, count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, 8); // Top 8 countries
	}

	function getEventsByLakeType() {
		const lakeTypeCounts: { [lakeType: string]: number } = {};
		
		events.forEach(event => {
			if (event.Lake_type) {
				lakeTypeCounts[event.Lake_type] = (lakeTypeCounts[event.Lake_type] || 0) + 1;
			}
		});
		
		return Object.entries(lakeTypeCounts)
			.map(([lakeType, count]) => ({ lakeType, count }))
			.sort((a, b) => b.count - a.count);
	}

	function getEventsByBasin() {
		const basinCounts: { [basin: string]: number } = {};
		
		events.forEach(event => {
			if (event.River_Basin) {
				basinCounts[event.River_Basin] = (basinCounts[event.River_Basin] || 0) + 1;
			}
		});
		
		return Object.entries(basinCounts)
			.map(([basin, count]) => ({ basin, count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, 10); // Top 10 basins
	}

	function getTrendData() {
		const intervalCounts: { [interval: number]: { count: number; livesLost: number } } = {};
		
		// Get min and max years from all events (not filtered)
		const allYears = allEvents.map(event => parseInt(String(event.Year_exact || event.Year_approx))).filter(year => !isNaN(year));
		const minYear = Math.min(...allYears);
		const maxYear = Math.max(...allYears);
		
		// Create intervals from minYear to maxYear using the user's interval
		for (let startYear = minYear; startYear <= maxYear; startYear += yearRangeInterval) {
			const endYear = Math.min(startYear + yearRangeInterval - 1, maxYear);
			intervalCounts[startYear] = { count: 0, livesLost: 0 };
		}
		
		// Count events in each interval using ALL events
		allEvents.forEach(event => {
			const year = parseInt(String(event.Year_exact || event.Year_approx));
			const livesLost = parseInt(String(event.Lives_total || '0'));
			
			if (!isNaN(year)) {
				// Find which interval this year belongs to
				const interval = Math.floor((year - minYear) / yearRangeInterval) * yearRangeInterval + minYear;
				if (intervalCounts[interval]) {
					intervalCounts[interval].count++;
					intervalCounts[interval].livesLost += isNaN(livesLost) ? 0 : livesLost;
				}
			}
		});
		
		return Object.entries(intervalCounts)
			.map(([year, data]) => ({ year: parseInt(year), ...data }))
			.sort((a, b) => a.year - b.year);
	}
</script>

<div class="space-y-6">
	<!-- Chart Grid -->
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<!-- Historical Trends -->
		<div class="bg-white p-6 rounded-lg border border-gray-200">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<TrendingUp class="w-5 h-5 text-orange-600 mr-2" />
					<h3 class="text-lg font-semibold text-gray-900">Historical Trends</h3>
				</div>
				<button
					onclick={() => toggleFullscreen('trend')}
					class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
					title="Toggle fullscreen"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
			<div class="h-64">
				<canvas bind:this={trendChartCanvas}></canvas>
			</div>
		</div>

		<!-- Events by Decade -->
		<div class="bg-white p-6 rounded-lg border border-gray-200">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<BarChart3 class="w-5 h-5 text-blue-600 mr-2" />
					<h3 class="text-lg font-semibold text-gray-900">Events by Decade</h3>
				</div>
				<button
					onclick={() => toggleFullscreen('decade')}
					class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
					title="Toggle fullscreen"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
			<div class="h-64">
				<canvas bind:this={yearChartCanvas}></canvas>
			</div>
		</div>

		<!-- Events by Basin -->
		<div class="bg-white p-6 rounded-lg border border-gray-200">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<BarChart3 class="w-5 h-5 text-indigo-600 mr-2" />
					<h3 class="text-lg font-semibold text-gray-900">Events by Basin</h3>
				</div>
				<button
					onclick={() => toggleFullscreen('basin')}
					class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
					title="Toggle fullscreen"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
			<div class="h-64">
				<canvas bind:this={basinChartCanvas}></canvas>
			</div>
		</div>

		<!-- Events by Country -->
		<div class="bg-white p-6 rounded-lg border border-gray-200">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<PieChart class="w-5 h-5 text-green-600 mr-2" />
					<h3 class="text-lg font-semibold text-gray-900">Events by Country</h3>
				</div>
				<button
					onclick={() => toggleFullscreen('country')}
					class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
					title="Toggle fullscreen"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
			<div class="h-64">
				<canvas bind:this={countryChartCanvas}></canvas>
			</div>
		</div>

		<!-- Events by Lake Type -->
		<div class="bg-white p-6 rounded-lg border border-gray-200">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<Activity class="w-5 h-5 text-purple-600 mr-2" />
					<h3 class="text-lg font-semibold text-gray-900">Events by Lake Type</h3>
				</div>
				<button
					onclick={() => toggleFullscreen('lakeType')}
					class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
					title="Toggle fullscreen"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
			<div class="h-64">
				<canvas bind:this={lakeTypeChartCanvas}></canvas>
			</div>
		</div>
	</div>

	<!-- Summary Statistics -->
	<!-- <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
		<div class="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
			<div class="text-3xl font-bold">{events.length}</div>
			<div class="text-blue-100">Total Events</div>
		</div>
		<div class="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-lg text-white">
			<div class="text-3xl font-bold">
				{events.reduce((sum, e) => sum + parseInt(e.Lives_total || '0'), 0)}
			</div>
			<div class="text-red-100">Lives Lost</div>
		</div>
		<div class="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-lg text-white">
			<div class="text-3xl font-bold">
				{events.reduce((sum, e) => sum + parseInt(e.Injured_total || '0'), 0)}
			</div>
			<div class="text-orange-100">Injured</div>
		</div>
		<div class="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
			<div class="text-3xl font-bold">
				{[...new Set(events.map(e => e.Country).filter(Boolean))].length}
			</div>
			<div class="text-green-100">Countries Affected</div>
		</div>
	</div> -->

	<!-- Data Insights -->
	<!-- <div class="bg-gray-50 p-6 rounded-lg border border-gray-200">
		<h3 class="text-lg font-semibold text-gray-900 mb-4">Key Insights</h3>
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<div>
				<h4 class="font-medium text-gray-900 mb-2">Most Affected Countries</h4>
				<ul class="space-y-1 text-sm text-gray-600">
					{#each getEventsByCountry().slice(0, 5) as country}
						<li class="flex justify-between">
							<span>{country.country}</span>
							<span class="font-medium">{country.count} events</span>
						</li>
					{/each}
				</ul>
			</div>
			<div>
				<h4 class="font-medium text-gray-900 mb-2">Most Common Lake Types</h4>
				<ul class="space-y-1 text-sm text-gray-600">
					{#each getEventsByLakeType().slice(0, 5) as lakeType}
						<li class="flex justify-between">
							<span>{lakeType.lakeType}</span>
							<span class="font-medium">{lakeType.count} events</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</div> -->
</div>

<!-- Fullscreen Modal -->
{#if fullscreenChart}
	<div class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
		<div class="bg-white rounded-lg shadow-xl w-full max-w-7xl h-[90vh] flex flex-col">
			<!-- Fullscreen Header -->
			<div class="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
				<div class="flex items-center">
					{#if fullscreenChart === 'trend'}
						<TrendingUp class="w-6 h-6 text-orange-600 mr-3" />
						<h3 class="text-xl font-semibold text-gray-900">Historical Trends</h3>
					{:else if fullscreenChart === 'decade'}
						<BarChart3 class="w-6 h-6 text-blue-600 mr-3" />
						<h3 class="text-xl font-semibold text-gray-900">Events by Decade</h3>
					{:else if fullscreenChart === 'basin'}
						<BarChart3 class="w-6 h-6 text-indigo-600 mr-3" />
						<h3 class="text-xl font-semibold text-gray-900">Events by Basin</h3>
					{:else if fullscreenChart === 'country'}
						<PieChart class="w-6 h-6 text-green-600 mr-3" />
						<h3 class="text-xl font-semibold text-gray-900">Events by Country</h3>
					{:else if fullscreenChart === 'lakeType'}
						<Activity class="w-6 h-6 text-purple-600 mr-3" />
						<h3 class="text-xl font-semibold text-gray-900">Events by Lake Type</h3>
					{/if}
				</div>
				<div class="flex items-center space-x-2">
					<button
						onclick={downloadChart}
						class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
						title="Download chart as PNG"
					>
						<Download class="w-5 h-5" />
					</button>
					<button
						onclick={exitFullscreen}
						class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
						title="Exit fullscreen"
					>
						<Minimize2 class="w-5 h-5" />
					</button>
				</div>
			</div>
			
			<!-- Fullscreen Chart Content -->
			<div class="flex-1 p-6 overflow-hidden">
				<div class="w-full h-full relative">
					{#if fullscreenChart === 'trend'}
						<canvas bind:this={fullscreenTrendChartCanvas} class="w-full h-full"></canvas>
					{:else if fullscreenChart === 'decade'}
						<canvas bind:this={fullscreenYearChartCanvas} class="w-full h-full"></canvas>
					{:else if fullscreenChart === 'basin'}
						<canvas bind:this={fullscreenBasinChartCanvas} class="w-full h-full"></canvas>
					{:else if fullscreenChart === 'country'}
						<canvas bind:this={fullscreenCountryChartCanvas} class="w-full h-full"></canvas>
					{:else if fullscreenChart === 'lakeType'}
						<canvas bind:this={fullscreenLakeTypeChartCanvas} class="w-full h-full"></canvas>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}
