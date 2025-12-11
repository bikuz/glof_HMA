<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { Map, View } from 'ol';
	import TileLayer from 'ol/layer/Tile';
	import ImageLayer from 'ol/layer/Image';
	import VectorLayer from 'ol/layer/Vector';
	import VectorSource from 'ol/source/Vector';
	import XYZ from 'ol/source/XYZ';
	import ImageArcGISRest from 'ol/source/ImageArcGISRest';
	import { fromLonLat, toLonLat } from 'ol/proj';
	import { Feature } from 'ol';
	import { Point } from 'ol/geom';
	import { Style, Circle, Fill, Stroke } from 'ol/style';
	import { Calendar, MapPin, Droplets, BookOpen, AlertTriangle, DollarSign } from '@lucide/svelte';
	import 'ol/ol.css';

	interface Props {
		onClose: () => void;
		availableOptions?: {
			countries: string[];
			regions: string[];
			lakeTypes: string[];
		};
	}

	let { onClose = () => {}, availableOptions = { countries: [], regions: [], lakeTypes: [] } }: Props = $props();

	let mapContainer: HTMLDivElement;
	let map: Map | null = null;
	let basemapLayer: TileLayer<XYZ> | null = null;
	let vectorSource: VectorSource;
	let locationMarker: Feature<Point> | null = null;
	let currentBasemap = $state<'topographic' | 'satellite'>('topographic');
	let isQueryingBasin = $state(false);

	let formData = $state({
		Year: '',
		Month: '',
		Day: '',
		Lake_name: '',
		Glacier_name: '',
		Lake_latitude: '',
		Lake_longitude: '',
		Lake_elevation: '',
		Lake_type: '',
		Country: '',
		Province_State: '',
		River_Basin: '',
		GLOF_driver: '',
		Lake_breach_mechanism: '',
		Lives_lost_total: '',
		Injured_total: '',
		Displaced_total: '',
		Infrastructure_damage: '',
		Economic_loss_currency: '',
		Ref_author: '',
		Ref_title: '',
		Ref_publisher: '',
		Ref_doi: '',
		Remarks: ''
	});

	let errors = $state<{ [key: string]: string }>({});
	let isSubmitting = $state(false);
	let showMap = $state(false);
	let isUpdatingFromClick = $state(false);
	
	let canZoomToPoint = $derived.by(() => {
		const lat = parseFloat(formData.Lake_latitude);
		const lon = parseFloat(formData.Lake_longitude);
		return !isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
	});

	const glofDrivers = [
		'Glacier advance',
		'Ice avalanche',
		'Rock avalanche',
		'Earthquake',
		'Surging glacier',
		'Heavy rainfall',
		'Snowmelt',
		'Unknown',
		'Other'
	];

	const breachMechanisms = [
		'Overflow',
		'Piping',
		'Slope failure',
		'Seepage',
		'Unknown',
		'Other'
	];

	const basemapConfigs = {
		topographic: {
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Esri, HERE, Garmin, FAO, NOAA, USGS'
		},
		satellite: {
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS'
		}
	};

	// Add month names for dropdown
	const months = [
		'January', 'February', 'March', 'April', 'May', 'June',
		'July', 'August', 'September', 'October', 'November', 'December'
	];

	// High Mountain Asia (HMA) countries
	const hmaCountries = [
		'Afghanistan',
		'Bhutan',
		'China',
		'India',
		'Kazakhstan',
		'Kyrgyzstan',
        'Myanmar',
		'Mongolia',
		'Nepal',
		'Pakistan',
		'Tajikistan',
		'Uzbekistan'
	];

	function switchBasemap(basemap: 'topographic' | 'satellite') {
		if (!map || !basemapLayer) return;
		
		const config = basemapConfigs[basemap];
		basemapLayer.setSource(new XYZ({
			url: config.url,
			attributions: config.attribution
		}));
		currentBasemap = basemap;
	}

	function initializeMap() {
		if (!mapContainer || map) return;

		vectorSource = new VectorSource();
		
		const markerLayer = new VectorLayer({
			source: vectorSource,
			style: new Style({
				image: new Circle({
					radius: 5,
					fill: new Fill({ color: '#3B82F6' }),
					stroke: new Stroke({ color: '#1E40AF', width: 1.5 })
				})
			})
		});

		basemapLayer = new TileLayer({
			source: new XYZ({
				url: basemapConfigs.topographic.url,
				attributions: basemapConfigs.topographic.attribution
			})
		});

		const basinLayer = new ImageLayer({
			source: new ImageArcGISRest({
				url: 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Basin/MapServer',
				params: { LAYERS: 'show:2' },
				ratio: 1
			}),
			opacity: 1
		});

		map = new Map({
			target: mapContainer,
			layers: [
				basemapLayer,
				basinLayer,
				markerLayer
			],
			view: new View({
				center: fromLonLat([85.0, 30.0]),
				zoom: 5
			})
		});

		// Handle map click to set coordinates (without zooming)
		map.on('singleclick', (event) => {
			const coordinate = toLonLat(event.coordinate);
			isUpdatingFromClick = true;
			formData.Lake_latitude = coordinate[1].toFixed(6);
			formData.Lake_longitude = coordinate[0].toFixed(6);
			updateMarker(coordinate[1], coordinate[0], false);
			// Reset flag after a short delay to allow effect to skip zoom
			setTimeout(() => {
				isUpdatingFromClick = false;
			}, 100);
		});
	}

	$effect(() => {
		// Initialize map when showMap becomes true
		if (showMap && !map) {
			tick().then(() => {
				if (mapContainer && !map) {
					initializeMap();
				}
			});
		}
	});

$effect(() => {
    // Ensure map resizes when becoming visible
    if (showMap && map) {
        tick().then(() => setTimeout(() => map?.updateSize(), 0));
    }
});

	onDestroy(() => {
		if (map) {
			map.setTarget(undefined);
		}
	});

	function updateMarker(lat: number, lon: number, shouldZoom: boolean = false) {
		if (!vectorSource || !map) return;

		// Remove existing marker
		if (locationMarker) {
			vectorSource.removeFeature(locationMarker);
		}

		// Add new marker
		locationMarker = new Feature({
			geometry: new Point(fromLonLat([lon, lat]))
		});
		vectorSource.addFeature(locationMarker);

		// Zoom to marker only if shouldZoom is true
		if (shouldZoom) {
			const extent = locationMarker.getGeometry()?.getExtent();
			if (extent) {
				map.getView().fit(extent, {
					padding: [50, 50, 50, 50],
					maxZoom: 12
				});
			}
		}
	}

	$effect(() => {
		// When lat/lon are typed in, show point on map (without zooming)
		// Skip if update is from map click
		if (isUpdatingFromClick) return;
		
		const lat = parseFloat(formData.Lake_latitude);
		const lon = parseFloat(formData.Lake_longitude);

		if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
			// Validate coordinates
			if (locationMarker) {
				const geom = locationMarker.getGeometry() as Point;
				const coord = toLonLat(geom.getCoordinates());
				const currentLat = coord[1];
				const currentLon = coord[0];

				// Only update if coordinates changed
				if (Math.abs(currentLat - lat) > 0.0001 || Math.abs(currentLon - lon) > 0.0001) {
					updateMarker(lat, lon, false); // Don't zoom when manually entered
				}
			} else {
				updateMarker(lat, lon, false); // Don't zoom when manually entered
			}
		}
	});

	function zoomToPoint() {
		if (!map) return;

		const lat = parseFloat(formData.Lake_latitude);
		const lon = parseFloat(formData.Lake_longitude);

		if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
			return;
		}

		// Zoom to coordinates
		const coordinate = fromLonLat([lon, lat]);
		const point = new Point(coordinate);
		const extent = point.getExtent();
		
		if (extent) {
			map.getView().fit(extent, {
				padding: [50, 50, 50, 50],
				maxZoom: 12
			});
		}
	}

	function validateForm(): boolean {
		errors = {};

		if (!formData.Year) errors.Year = 'Year is required';
		if (!formData.Lake_latitude || !formData.Lake_longitude) {
			errors.location = 'Lake coordinates are required';
		}

		// Validate coordinate ranges
		const lat = parseFloat(formData.Lake_latitude);
		const lon = parseFloat(formData.Lake_longitude);
		if (formData.Lake_latitude && (isNaN(lat) || lat < -90 || lat > 90)) {
			errors.Lake_latitude = 'Latitude must be between -90 and 90';
		}
		if (formData.Lake_longitude && (isNaN(lon) || lon < -180 || lon > 180)) {
			errors.Lake_longitude = 'Longitude must be between -180 and 180';
		}

		return Object.keys(errors).length === 0;
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (!validateForm()) return;

		isSubmitting = true;

		try {
			// Here you would send the data to your backend API
			const payload = { ...formData, Month: formData.Month ? Number(formData.Month) : null };
			const response = await fetch('/api/report-event', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(payload)
			});

			if (!response.ok) {
				throw new Error('Failed to submit event');
			}

			// Reset form
			formData = {
				Year: '',
				Month: '',
				Day: '',
				Lake_name: '',
				Glacier_name: '',
				Lake_latitude: '',
				Lake_longitude: '',
				Lake_elevation: '',
				Lake_type: '',
				Country: '',
				Province_State: '',
				River_Basin: '',
				GLOF_driver: '',
				Lake_breach_mechanism: '',
				Lives_lost_total: '',
				Injured_total: '',
				Displaced_total: '',
				Infrastructure_damage: '',
				Economic_loss_currency: '',
				Ref_author: '',
				Ref_title: '',
				Ref_publisher: '',
				Ref_doi: '',
				Remarks: ''
			};

			if (locationMarker && vectorSource) {
				vectorSource.removeFeature(locationMarker);
				locationMarker = null;
			}

			onClose();
		} catch (error) {
			console.error('Error submitting form:', error);
			errors.submit = 'Failed to submit event. Please try again.';
		} finally {
			isSubmitting = false;
		}
	}

	function toggleMap() {
		showMap = !showMap;
		if (showMap && map) {
			setTimeout(() => map?.updateSize(), 100);
		}
	}

	async function getBasinFromCoordinates() {
		const lat = parseFloat(formData.Lake_latitude);
		const lon = parseFloat(formData.Lake_longitude);

		if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
			alert('Please enter valid latitude and longitude values');
			return;
		}

		isQueryingBasin = true;

		try {
			// Query ArcGIS MapServer to find basin at this point
			const arcgisUrl = 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Basin/MapServer/2/query';
			
			// Use identify or query endpoint - query with geometry intersection
			const queryUrl = `${arcgisUrl}?geometry={"x":${lon},"y":${lat},"spatialReference":{"wkid":4326}}&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects&f=json&outFields=L3_Name&returnGeometry=false`;
			
			const response = await fetch(queryUrl);
			const data = await response.json();

			if (data.features && data.features.length > 0) {
				// Get basin name from the first feature
				const basinName = data.features[0].attributes?.L3_Name;
				if (basinName) {
					formData.River_Basin = basinName;
				} else {
					alert('Basin found but name could not be retrieved');
				}
			} else {
				alert('No basin found at the specified coordinates');
			}
		} catch (error) {
			console.error('Error querying basin:', error);
			alert('Failed to query basin. Please try again.');
		} finally {
			isQueryingBasin = false;
		}
	}
</script>

<div>
	<form onsubmit={handleSubmit} class="space-y-6 p-1">
		<!-- Basic Information Section -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Calendar class="w-5 h-5 text-blue-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Basic Information</h4>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="Year" class="block text-sm font-medium text-gray-700 mb-1">Year *</label>
					<input
						id="Year"
						type="number"
						bind:value={formData.Year}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 {errors.Year ? 'border-red-500' : ''}"
						placeholder="e.g., 2024"
					/>
					{#if errors.Year}
						<p class="text-red-500 text-xs mt-1">{errors.Year}</p>
					{/if}
				</div>
				<div>
					<label for="Month" class="block text-sm font-medium text-gray-700 mb-1">Month</label>
					<select
						id="Month"
						bind:value={formData.Month}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
					>
						<option value="">Select month</option>
						{#each months as month, i}
							<option value={(i + 1).toString()}>{month}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="Day" class="block text-sm font-medium text-gray-700 mb-1">Day</label>
					<input
						id="Day"
						type="number"
						min="1"
						max="31"
						bind:value={formData.Day}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="1-31"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="Lake_name" class="block text-sm font-medium text-gray-700 mb-1">Lake Name</label>
					<input
						id="Lake_name"
						type="text"
						bind:value={formData.Lake_name}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Name of the glacial lake"
					/>
				</div>
				<div>
					<label for="Glacier_name" class="block text-sm font-medium text-gray-700 mb-1">Glacier Name</label>
					<input
						id="Glacier_name"
						type="text"
						bind:value={formData.Glacier_name}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Name of the associated glacier"
					/>
				</div>
			</div>
		</div>

		<!-- Location Information Section -->
		<div class="space-y-4">
			<div class="flex items-center justify-between mb-4">
				<div class="flex items-center">
					<MapPin class="w-5 h-5 text-green-600 mr-2" />
					<h4 class="text-lg font-semibold text-gray-900">Location Information</h4>
				</div>
				<button
					type="button"
					onclick={toggleMap}
					class="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
				>
					<MapPin class="w-4 h-4" />
					{showMap ? 'Hide' : 'Show'} Map
				</button>
			</div>

			<div class={`border border-gray-300 rounded-md overflow-hidden relative ${showMap ? '' : 'hidden'}`}>
					<div bind:this={mapContainer} class="w-full h-80"></div>
					<!-- Zoom to Point Button -->
					<div class="absolute bottom-2 left-2 z-10">
						<div class="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
							<button
								type="button"
								onclick={zoomToPoint}
								disabled={!canZoomToPoint}
								class="px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
								title="Zoom to point"
							>
								<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
								</svg>
								<span>Zoom to</span>
							</button>
						</div>
					</div>
					<!-- Basemap Toggle Button -->
					<div class="absolute top-2 right-2 z-10">
						<div class="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
							<button
								type="button"
								onclick={() => switchBasemap(currentBasemap === 'topographic' ? 'satellite' : 'topographic')}
								class="px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
								title={currentBasemap === 'topographic' ? 'Switch to Satellite' : 'Switch to Topographic'}
							>
								<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									{#if currentBasemap === 'topographic'}
										<!-- Satellite icon -->
										<circle cx="12" cy="12" r="10" stroke-width="2"></circle>
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2 12h20"></path>
									{:else}
										<!-- Map/Topo icon -->
										<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" stroke-width="2" fill="none"></polygon>
										<line x1="8" y1="2" x2="8" y2="18" stroke-width="2"></line>
										<line x1="16" y1="6" x2="16" y2="22" stroke-width="2"></line>
									{/if}
								</svg>
								<span>{currentBasemap === 'topographic' ? 'Satellite' : 'Topo'}</span>
							</button>
						</div>
					</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="Lake_latitude" class="block text-sm font-medium text-gray-700 mb-1">Lake Latitude *</label>
					<input
						id="Lake_latitude"
						type="number"
						step="0.000001"
						bind:value={formData.Lake_latitude}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 {errors.Lake_latitude || errors.location ? 'border-red-500' : ''}"
						placeholder="e.g., 28.123456"
					/>
					{#if errors.Lake_latitude}
						<p class="text-red-500 text-xs mt-1">{errors.Lake_latitude}</p>
					{/if}
					<p class="text-xs text-gray-500 mt-1">Or click on map to set</p>
				</div>
				<div>
					<label for="Lake_longitude" class="block text-sm font-medium text-gray-700 mb-1">Lake Longitude *</label>
					<input
						id="Lake_longitude"
						type="number"
						step="0.000001"
						bind:value={formData.Lake_longitude}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 {errors.Lake_longitude || errors.location ? 'border-red-500' : ''}"
						placeholder="e.g., 85.123456"
					/>
					{#if errors.Lake_longitude}
						<p class="text-red-500 text-xs mt-1">{errors.Lake_longitude}</p>
					{/if}
				</div>
				<div>
					<label for="Lake_elevation" class="block text-sm font-medium text-gray-700 mb-1">Lake Elevation (m)</label>
					<input
						id="Lake_elevation"
						type="number"
						bind:value={formData.Lake_elevation}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="e.g., 4500"
					/>
				</div>
			</div>
			{#if errors.location}
				<p class="text-red-500 text-xs">{errors.location}</p>
			{/if}

			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="Country" class="block text-sm font-medium text-gray-700 mb-1">Country</label>
					<select
						id="Country"
						bind:value={formData.Country}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						<option value="">Select Country</option>
						{#each hmaCountries as country}
							<option value={country}>{country}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="Province_State" class="block text-sm font-medium text-gray-700 mb-1">Province/State</label>
					<input
						id="Province_State"
						type="text"
						bind:value={formData.Province_State}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Province or state"
					/>
				</div>
				<div>
					<label for="River_Basin" class="block text-sm font-medium text-gray-700 mb-1">River Basin</label>
					<div class="flex gap-2">
						<input
							id="River_Basin"
							type="text"
							bind:value={formData.River_Basin}
							class="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-700"
							placeholder="Use Get to fetch basin"
							disabled
						/>
						<button
							type="button"
							onclick={getBasinFromCoordinates}
							disabled={isQueryingBasin || !formData.Lake_latitude || !formData.Lake_longitude}
							class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
							title="Get basin from coordinates"
						>
							{#if isQueryingBasin}
								<svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
									<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
									<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
								</svg>
							{:else}
								<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
								</svg>
							{/if}
							<span>{isQueryingBasin ? 'Querying...' : 'Get'}</span>
						</button>
					</div>
				</div>
			</div>
		</div>

		<!-- Event Details Section -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Droplets class="w-5 h-5 text-blue-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Event Details</h4>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="Lake_type" class="block text-sm font-medium text-gray-700 mb-1">Lake Type</label>
					<select
						id="Lake_type"
						bind:value={formData.Lake_type}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						<option value="">Select Lake Type</option>
						{#each availableOptions.lakeTypes as lakeType}
							<option value={lakeType}>{lakeType}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="GLOF_driver" class="block text-sm font-medium text-gray-700 mb-1">GLOF Driver</label>
					<select
						id="GLOF_driver"
						bind:value={formData.GLOF_driver}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						<option value="">Select Driver</option>
						{#each glofDrivers as driver}
							<option value={driver}>{driver}</option>
						{/each}
					</select>
				</div>
			</div>

			<div>
				<label for="Lake_breach_mechanism" class="block text-sm font-medium text-gray-700 mb-1">Lake Breach Mechanism</label>
				<select
					id="Lake_breach_mechanism"
					bind:value={formData.Lake_breach_mechanism}
					class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
				>
					<option value="">Select Mechanism</option>
					{#each breachMechanisms as mechanism}
						<option value={mechanism}>{mechanism}</option>
					{/each}
				</select>
			</div>
		</div>

		<!-- Impact Data Section -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<AlertTriangle class="w-5 h-5 text-red-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Impact Data</h4>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="Lives_lost_total" class="block text-sm font-medium text-gray-700 mb-1">Lives Lost (Total)</label>
					<input
						id="Lives_lost_total"
						type="number"
						min="0"
						bind:value={formData.Lives_lost_total}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="0"
					/>
				</div>
				<div>
					<label for="Injured_total" class="block text-sm font-medium text-gray-700 mb-1">Injured (Total)</label>
					<input
						id="Injured_total"
						type="number"
						min="0"
						bind:value={formData.Injured_total}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="0"
					/>
				</div>
				<div>
					<label for="Displaced_total" class="block text-sm font-medium text-gray-700 mb-1">Displaced (Total)</label>
					<input
						id="Displaced_total"
						type="number"
						min="0"
						bind:value={formData.Displaced_total}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="0"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="Infrastructure_damage" class="block text-sm font-medium text-gray-700 mb-1">Infrastructure Damage</label>
					<input
						id="Infrastructure_damage"
						type="text"
						bind:value={formData.Infrastructure_damage}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="e.g., Roads, bridges, buildings damaged"
					/>
				</div>
				<div>
					<label for="Economic_loss_currency" class="block text-sm font-medium text-gray-700 mb-1">Economic Loss (in currency)</label>
					<input
						id="Economic_loss_currency"
						type="number"
						min="0"
						step="0.01"
						bind:value={formData.Economic_loss_currency}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="0.00"
					/>
				</div>
			</div>
		</div>

		<!-- References Section -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<BookOpen class="w-5 h-5 text-purple-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">References</h4>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="Ref_author" class="block text-sm font-medium text-gray-700 mb-1">Author/s</label>
					<input
						id="Ref_author"
						type="text"
						bind:value={formData.Ref_author}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="e.g., Allen et al., 2019; Zhang et al., 2021"
					/>
				</div>
				<div>
					<label for="Ref_title" class="block text-sm font-medium text-gray-700 mb-1">Title</label>
					<input
						id="Ref_title"
						type="text"
						bind:value={formData.Ref_title}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Publication title"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="Ref_journal" class="block text-sm font-medium text-gray-700 mb-1">Journal</label>
					<input
						id="Ref_journal"
						type="text"
						bind:value={formData.Ref_publisher}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Journal name"
					/>
				</div>
				<div>
					<label for="Ref_doi" class="block text-sm font-medium text-gray-700 mb-1">DOI</label>
					<input
						id="Ref_doi"
						type="text"
						bind:value={formData.Ref_doi}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="DOI (e.g., 10.1000/xyz)"
					/>
				</div>
			</div>
		</div>

		<!-- Remarks Section -->
		<div class="space-y-4">
			<div>
				<label for="Remarks" class="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
				<textarea
					id="Remarks"
					rows="3"
					bind:value={formData.Remarks}
					class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
					placeholder="Additional details about the event..."
				></textarea>
			</div>
		</div>

		<!-- Error Messages -->
		{#if errors.submit}
			<div class="bg-red-50 border border-red-200 rounded-md p-3">
				<p class="text-red-800 text-sm">{errors.submit}</p>
			</div>
		{/if}

		<!-- Form Actions -->
		<div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
			<button
				type="button"
				onclick={onClose}
				class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				Cancel
			</button>
			<button
				type="submit"
				disabled={isSubmitting}
				class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
			>
				{isSubmitting ? 'Submitting...' : 'Submit Event'}
			</button>
		</div>
	</form>
</div>

<style>
	:global(.ol-viewport) {
		border-radius: 0.375rem;
	}
</style>

