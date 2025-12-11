<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { Map, View } from 'ol';
	import TileLayer from 'ol/layer/Tile';
	import ImageLayer from 'ol/layer/Image';
	import VectorLayer from 'ol/layer/Vector';
	import VectorSource from 'ol/source/Vector';
	import XYZ from 'ol/source/XYZ';
	import ImageArcGISRest from 'ol/source/ImageArcGISRest';
	import { fromLonLat, transformExtent } from 'ol/proj';
	import { Feature } from 'ol';
	import { Point } from 'ol/geom';
	import { Style, Circle, Fill, Stroke, Text } from 'ol/style';
	import Overlay from 'ol/Overlay';
	import GeoJSON from 'ol/format/GeoJSON';
	import { slide, fade } from 'svelte/transition';
	import type { GLOFEvent } from '$lib/data/glofData';
	import { AlertTriangle, Droplets, X, Layers, List, ChevronUp, LayoutGrid } from '@lucide/svelte';
	
	// Import OpenLayers CSS
	import 'ol/ol.css';

	let mapContainer: HTMLDivElement;
	let mapWrapper: HTMLDivElement;
	let map: Map;
	let vectorSource: VectorSource;
	let popupOverlay: Overlay;
	let popupElement: HTMLDivElement;
	let popupContent: HTMLDivElement;
	let popupCloser: HTMLAnchorElement;
	let selectedEvent = $state<GLOFEvent | null>(null);
	let selectedCoordinate: number[] | null = null;
	let clickedFeatures = $state<Feature[]>([]);
	let currentFeatureIndex = $state(0);
	let highlightedFeature = $state<Feature | null>(null);
	let basemapLayer: TileLayer<XYZ> | null = null;
	let showBasemapMenu = $state(false);
	let currentBasemap = $state('topographic');
	let legendExpanded = $state(true);
	let isFullscreen = $state(false);
	
	// Layer references
	let outlineLayer = $state<ImageLayer<ImageArcGISRest> | null>(null);
	let basinLayer = $state<ImageLayer<ImageArcGISRest> | null>(null);
	let physiographyLayer = $state<ImageLayer<ImageArcGISRest> | null>(null);
	
	// Layer visibility state
	let layersExpanded = $state(false);
	let layerVisibility = $state({
		outline: true,
		basin: true,
		physiography: false
	});

	const basemapConfigs = {
		topographic: {
			name: 'Topographic',
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Esri, HERE, Garmin, FAO, NOAA, USGS',
			preview: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/6/33/20'
		},
		streets: {
			name: 'Streets',
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Esri, HERE, Garmin, FAO, NOAA, USGS',
			preview: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/6/33/20'
		},
		satellite: {
			name: 'Satellite',
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community',
			preview: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/6/33/20'
		},
		// lightGrey: {
		// 	name: 'Light Grey',
		// 	url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
		// 	attribution: 'Esri, HERE, Garmin, FAO, NOAA, USGS',
		// 	preview: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/6/33/20'
		// }
	};

	function switchBasemap(basemapKey: keyof typeof basemapConfigs) {
		if (!map || !basemapLayer) return;
		
		const config = basemapConfigs[basemapKey];
		basemapLayer.setSource(new XYZ({
			url: config.url,
			attributions: config.attribution
		}));
		currentBasemap = basemapKey;
		showBasemapMenu = false;
	}

	function toggleBasemapMenu(event?: MouseEvent) {
		if (event) {
			event.stopPropagation();
		}
		showBasemapMenu = !showBasemapMenu;
	}

	function toggleLayer(layerName: 'outline' | 'basin' | 'physiography') {
		layerVisibility = {
			...layerVisibility,
			[layerName]: !layerVisibility[layerName]
		};
	}

	// Update layer visibility when state changes
	$effect(() => {
		if (outlineLayer) {
			outlineLayer.setVisible(layerVisibility.outline);
		}
		if (basinLayer) {
			basinLayer.setVisible(layerVisibility.basin);
		}
		if (physiographyLayer) {
			physiographyLayer.setVisible(layerVisibility.physiography);
		}
	});

	// Close basemap menu when clicking outside
	$effect(() => {
		if (showBasemapMenu) {
			const handleClickOutside = (event: MouseEvent) => {
				const target = event.target as HTMLElement;
				if (!target.closest('.basemap-container')) {
					showBasemapMenu = false;
				}
			};
			
			// Use a small delay to ensure the button click has processed
			const timeoutId = setTimeout(() => {
				document.addEventListener('click', handleClickOutside);
			}, 10);
			
			return () => {
				clearTimeout(timeoutId);
				document.removeEventListener('click', handleClickOutside);
			};
		}
	});

	function getFormattedDate(event: GLOFEvent): string {
		const year = event.Year_exact || event.Year_approx;
		const month = event.Month;
		const day = event.Day;
		
		if (!year) return 'N/A';
		
		const monthNames = [
			'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
			'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
		];
		
		let dateStr = year.toString();
		
		if (month && !isNaN(Number(month))) {
			const monthNum = Number(month);
			if (monthNum >= 1 && monthNum <= 12) {
				dateStr = `${monthNames[monthNum - 1]} ${dateStr}`;
			}
		}
		
		if (day && !isNaN(Number(day))) {
			const dayNum = Number(day);
			if (dayNum >= 1 && dayNum <= 31) {
				dateStr = `${dayNum} ${dateStr}`;
			}
		}
		
		return dateStr;
	}



	interface Props {
		events: GLOFEvent[];
		filters?: {
			regions?: string[];
		};
	}

let { events, filters = { regions: [] } }: Props = $props();
let isInitialLoad = $state(true);

	let fsHandler: () => void;

	onMount(() => {
		// Listen for fullscreen changes to keep state in sync
		fsHandler = () => {
			isFullscreen = !!document.fullscreenElement;
			if (map) {
				setTimeout(() => map.updateSize(), 100);
			}
		};
		document.addEventListener('fullscreenchange', fsHandler);
		// Create vector source for GLOF events
		vectorSource = new VectorSource();

		// Create popup overlay using the OpenLayers example approach
		popupOverlay = new Overlay({
			element: popupElement,
			autoPan: {
				animation: {
					duration: 250,
				},
			},
		});

		// Add click handler to hide the popup
		popupCloser.onclick = function () {
			popupOverlay.setPosition(undefined);
			popupCloser.blur();
			selectedEvent = null;
			selectedCoordinate = null;
			clickedFeatures = [];
			currentFeatureIndex = 0;
			highlightedFeature = null;
			// Force layer refresh to clear highlighting
			if (map) {
				map.getLayers().forEach(layer => {
					if (layer instanceof VectorLayer) {
						layer.changed();
					}
				});
			}
			return false;
		};

		// Create layers
		basemapLayer = new TileLayer({
			source: new XYZ({
				url: basemapConfigs.topographic.url,
				attributions: basemapConfigs.topographic.attribution
			})
		});
		
		outlineLayer = new ImageLayer({
			source: new ImageArcGISRest({
				url: 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Outline/MapServer',
				params: {
					LAYERS: 'show:0'
				},
				ratio: 1
			}),
			opacity: 0.8
		});
		
		basinLayer = new ImageLayer({
			source: new ImageArcGISRest({
				url: 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Basin/MapServer',
				params: {
					LAYERS: 'show:2'
				},
				ratio: 1
			}),
			opacity: 1
		});
		
		physiographyLayer = new ImageLayer({
			source: new ImageArcGISRest({
				url: 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Physiography/MapServer',
				params: {
					LAYERS: 'show:6'
				},
				ratio: 1
			}),
			opacity: 0.8,
			visible: false
		});

		// Create map
		map = new Map({
			target: mapContainer,
			layers: [
			basemapLayer,
			outlineLayer,
			basinLayer,
			physiographyLayer,
				new VectorLayer({
					source: vectorSource,
					style: (feature) => {
						const event = feature.get('event') as GLOFEvent;
						const livesLost = parseInt(String(event.Lives_total || '0'));
						const isHighlighted = highlightedFeature === feature;
						
						// Color based on severity (4 levels)
						let color = '#3B82F6'; // Blue for Low (0-9 lives)
						if (livesLost >= 100) color = '#DC2626'; // Red for Critical (100+ lives)
						else if (livesLost >= 50) color = '#EAB308'; // Yellow for High (50-99 lives)
						else if (livesLost >= 10) color = '#84CC16'; // Lime for Medium (10-49 lives)
						
						// Highlighted features get a larger radius and different stroke
						const radius = isHighlighted 
							? Math.max(6, Math.min(16, livesLost / 10 + 6))
							: Math.max(4, Math.min(12, livesLost / 10 + 4));
						
						const strokeColor = isHighlighted ? '#FFD700' : '#FFFFFF';
						const strokeWidth = isHighlighted ? 3 : 2;
						
						return new Style({
							image: new Circle({
								radius: radius,
								fill: new Fill({ color }),
								stroke: new Stroke({ color: strokeColor, width: strokeWidth })
							}),
							text: new Text({
								text: livesLost > 0 ? livesLost.toString() : '',
								fill: new Fill({ color: '#FFFFFF' }),
								font: 'bold 10px sans-serif',
								offsetY: -15
							})
						});
					}
				})
			],
			overlays: [popupOverlay],
			view: new View({
				center: fromLonLat([85.0, 30.0]), // Center on Himalayas
				zoom: 5
			})
		});

		// Set willReadFrequently attribute on the map canvas after map is rendered
		setTimeout(() => {
			const mapCanvas = mapContainer.querySelector('canvas');
			if (mapCanvas) {
				mapCanvas.setAttribute('willReadFrequently', 'true');
			}
		}, 100);

		// Add click handler to show popup
		map.on('singleclick', (evt) => {
			const features: Feature[] = [];
			map.forEachFeatureAtPixel(evt.pixel, (feature) => {
				if (feature instanceof Feature) {
					features.push(feature);
				}
			});
			
			if (features.length > 0) {
				clickedFeatures = features;
				currentFeatureIndex = 0;
				selectedEvent = features[0].get('event');
				highlightedFeature = features[0];
				const coordinate = evt.coordinate;
				selectedCoordinate = coordinate;
				
				// Force layer refresh to update highlighting
				map.getLayers().forEach(layer => {
					if (layer instanceof VectorLayer) {
						layer.changed();
					}
				});
				
				console.log('coordinate', coordinate, 'features found:', features.length);
				// Use setTimeout to ensure Svelte has rendered the content before positioning
				setTimeout(() => {
					popupOverlay.setPosition(coordinate);
				}, 0);
			} else {
				selectedEvent = null;
				selectedCoordinate = null;
				clickedFeatures = [];
				currentFeatureIndex = 0;
				highlightedFeature = null;
				popupOverlay.setPosition(undefined);
			}
		});

		updateEvents();
	});

	onDestroy(() => {
		if (map) {
			map.setTarget(undefined);
		}
		if (fsHandler) document.removeEventListener('fullscreenchange', fsHandler);
	});

	$effect(() => {
		updateEvents();
	});

$effect(() => {
    if (map) {
        // When filters change, fit only to visible event points (no outline)
        zoomToEventsExtent(false);
    }
});

	async function zoomToBasinExtent(basinNames: string[]) {
		if (!map || basinNames.length === 0) return;

		try {
			const arcgisUrl = 'https://geoapps.icimod.org/icimodarcgis/rest/services/HKH/Basin/MapServer/2/query';
			
			// Try multiple possible field names for basin name matching
			// Primary field name: L3_Name
			const possibleFieldNames = ['L3_Name'];
			
			let querySuccess = false;
			
			for (const fieldName of possibleFieldNames) {
				try {
					// Build where clause to match basin names
					const whereClause = basinNames.map(name => 
						`"${fieldName}" = '${name.replace(/'/g, "''")}'`
					).join(' OR ');
					
					console.log('whereClause', whereClause);
					
					const queryUrl = `${arcgisUrl}?where=${encodeURIComponent(whereClause)}&f=geojson&outFields=*&returnGeometry=true&spatialRel=esriSpatialRelIntersects`;
					
					const response = await fetch(queryUrl);
					const data = await response.json();
					
					if (data.features && data.features.length > 0) {
						const geoJsonFormat = new GeoJSON();
						
						// Read features from GeoJSON
						const features = geoJsonFormat.readFeatures(data, {
							featureProjection: 'EPSG:3857',
							dataProjection: 'EPSG:4326'
						});
						
						if (features.length > 0) {
							// Calculate extent of all basin features
							let extent = features[0].getGeometry()?.getExtent();
							
							for (let i = 1; i < features.length; i++) {
								const geom = features[i].getGeometry();
								if (geom && extent) {
									extent = extend(extent, geom.getExtent());
								} else if (geom) {
									extent = geom.getExtent();
								}
							}
							
							if (extent) {
								// Add padding to the extent
								const padding = 0.1;
								const width = extent[2] - extent[0];
								const height = extent[3] - extent[1];
								const paddedExtent: [number, number, number, number] = [
									extent[0] - width * padding,
									extent[1] - height * padding,
									extent[2] + width * padding,
									extent[3] + height * padding
								];
								
								// Fit the map view to the basin extent
								map.getView().fit(paddedExtent, {
									duration: 1000,
									maxZoom: 10,
									padding: [20, 20, 20, 20]
								});
								
								querySuccess = true;
								break; // Success, exit the loop
							}
						}
					}
				} catch (fieldError) {
					// Try next field name
					continue;
				}
			}
			
            if (!querySuccess) {
				console.warn('Could not find basins with any field name. Falling back to events extent.');
                zoomToEventsExtent(false);
			}
		} catch (error) {
			console.error('Error querying basin extent:', error);
			// Fall back to zooming to events if basin query fails
            zoomToEventsExtent(false);
		}
	}

	function extend(extent1: number[], extent2: number[]): number[] {
		return [
			Math.min(extent1[0], extent2[0]),
			Math.min(extent1[1], extent2[1]),
			Math.max(extent1[2], extent2[2]),
			Math.max(extent1[3], extent2[3])
		];
	}

	function updateEvents() {
		if (!vectorSource) return;

		// Clear existing features
		vectorSource.clear();

		// Add new filtered events
		events.forEach(event => {
			const lat = parseFloat(String(event.Lat_lake || event.Lat_impact));
			const lon = parseFloat(String(event.Lon_lake || event.Lon_impact));
			
			if (!isNaN(lat) && !isNaN(lon)) {
				const feature = new Feature({
					geometry: new Point(fromLonLat([lon, lat])),
					event: event
				});
				vectorSource.addFeature(feature);
			}
		});

		// Wait for the features to be added to the source before calculating extent
    // On first load include outline; afterwards, only fit to event points
		setTimeout(() => {
        zoomToEventsExtent(isInitialLoad);
        isInitialLoad = false;
		}, 100);
	}

function zoomToEventsExtent(includeOutline: boolean = false) {
		if (!map || !vectorSource) return;

		// Outline layer extent (in EPSG:4326 - WGS84)
		const outlineExtent4326: [number, number, number, number] = [
			60.85388183593756,
			15.9578857421875,
			105.04467773437506,
			39.3187255859375
		];

		// Transform outline extent to EPSG:3857 (Web Mercator)
		const outlineExtent = transformExtent(outlineExtent4326, 'EPSG:4326', 'EPSG:3857');

		// Get all features from the source
		const features = vectorSource.getFeatures();
		
		// If no features, zoom to outline extent
		if (features.length === 0) {
			map.getView().fit(outlineExtent, {
				duration: 1000,
				maxZoom: 10,
				padding: [20, 20, 20, 20]
			});
			return;
		}

		// Calculate extent of all visible features
		const eventsExtent = vectorSource.getExtent();
		
    // Validate events extent and optionally merge with outline extent
    let validEventsExtent = eventsExtent;
    const isInvalid = !eventsExtent || eventsExtent.length !== 4 || 
        eventsExtent[0] === Infinity || eventsExtent[1] === Infinity || 
        eventsExtent[2] === -Infinity || eventsExtent[3] === -Infinity ||
        eventsExtent[0] === eventsExtent[2] || eventsExtent[1] === eventsExtent[3];

    if (isInvalid) {
        if (includeOutline) {
            // Initial/home case: use outline when event extent collapses
            validEventsExtent = outlineExtent;
        } else {
            // Filtered case: buffer around the point(s) instead of outline
            const fallbackExtent = (eventsExtent && eventsExtent.length === 4 &&
                isFinite(eventsExtent[0]) && isFinite(eventsExtent[1]) && isFinite(eventsExtent[2]) && isFinite(eventsExtent[3]))
                ? eventsExtent
                : (vectorSource.getFeatures()[0]?.getGeometry()?.getExtent() ?? outlineExtent);

            const buffer = 5000; // ~5 km in Web Mercator
            validEventsExtent = [
                fallbackExtent[0] - buffer,
                fallbackExtent[1] - buffer,
                fallbackExtent[2] + buffer,
                fallbackExtent[3] + buffer
            ];
        }
    } else if (includeOutline) {
        // Combine events extent with outline extent only when requested (initial load/home)
        validEventsExtent = [
            Math.min(eventsExtent[0], outlineExtent[0]),
            Math.min(eventsExtent[1], outlineExtent[1]),
            Math.max(eventsExtent[2], outlineExtent[2]),
            Math.max(eventsExtent[3], outlineExtent[3])
        ];
		}
		
		// Add padding to the extent for better visibility
		const padding = 0.01; // 1% padding
		const width = validEventsExtent[2] - validEventsExtent[0];
		const height = validEventsExtent[3] - validEventsExtent[1];
		const paddedExtent: [number, number, number, number] = [
			validEventsExtent[0] - width * padding,
			validEventsExtent[1] - height * padding,
			validEventsExtent[2] + width * padding,
			validEventsExtent[3] + height * padding
		];

		// Fit the map view to the extent with animation
		map.getView().fit(paddedExtent, {
			duration: 1000, // 1 second animation
			maxZoom: 10, // Don't zoom in too close
			padding: [20, 20, 20, 20] // Additional padding around the map
		});
	}

	function getSeverityColor(livesLost: number): string {
		if (livesLost >= 100) return 'text-red-600';
		if (livesLost >= 50) return 'text-yellow-600';
		if (livesLost >= 10) return 'text-lime-600';
		return 'text-blue-600';
	}

	function getSeverityLabel(livesLost: number): string {
		if (livesLost >= 100) return 'Critical';
		if (livesLost >= 50) return 'High';
		if (livesLost >= 10) return 'Medium';
		return 'Low';
	}

	function goToPreviousFeature() {
		if (clickedFeatures.length > 1) {
			currentFeatureIndex = (currentFeatureIndex - 1 + clickedFeatures.length) % clickedFeatures.length;
			selectedEvent = clickedFeatures[currentFeatureIndex].get('event');
			highlightedFeature = clickedFeatures[currentFeatureIndex];
			// Force layer refresh to update styling
			if (map) {
				map.getLayers().forEach(layer => {
					if (layer instanceof VectorLayer) {
						layer.changed();
					}
				});
			}
		}
	}

	function goToNextFeature() {
		if (clickedFeatures.length > 1) {
			currentFeatureIndex = (currentFeatureIndex + 1) % clickedFeatures.length;
			selectedEvent = clickedFeatures[currentFeatureIndex].get('event');
			highlightedFeature = clickedFeatures[currentFeatureIndex];
			// Force layer refresh to update styling
			if (map) {
				map.getLayers().forEach(layer => {
					if (layer instanceof VectorLayer) {
						layer.changed();
					}
				});
			}
		}
	}

	async function enterFullscreen() {
		try {
			await (mapWrapper ?? mapContainer).requestFullscreen();
			isFullscreen = true;
		} catch (e) {
			// no-op
		}
	}

	async function exitFullscreen() {
		try {
			await document.exitFullscreen();
			isFullscreen = false;
		} catch (e) {
			// no-op
		}
	}

	function toggleFullscreen() {
		if (isFullscreen || document.fullscreenElement) {
			exitFullscreen();
		} else {
			enterFullscreen();
		}
	}
</script>

<div class="space-y-4">
	<!-- Map Container -->
		<div class="relative" bind:this={mapWrapper}>
		<div bind:this={mapContainer} class={`${isFullscreen ? 'h-screen' : 'h-[450px]'} w-full rounded-t-lg border border-gray-200`}></div>
		
		<!-- Basemap Switcher and Fullscreen -->
		<div class="absolute top-2 right-2 z-20 flex items-start gap-2">
			<!-- Fullscreen Toggle Button (next to basemap) -->
			<button
				onclick={toggleFullscreen}
				class="basemap-collapsed-button p-2 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 flex items-center justify-center rounded-lg group bg-white border border-gray-300/50"
				title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
				aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
			>
				{#if isFullscreen}
					<svg class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M9 9H5V5"/><path d="M15 9h4V5"/><path d="M9 15H5v4"/><path d="M15 15h4v4"/>
					</svg>
				{:else}
					<svg class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M15 3h6v6"/><path d="M21 3l-7 7"/><path d="M9 21H3v-6"/><path d="M3 21l7-7"/>
					</svg>
				{/if}
			</button>

			<div class="basemap-container bg-white rounded-lg shadow-2xl border border-gray-300/50 overflow-hidden backdrop-blur-sm">
				{#if showBasemapMenu}
					<!-- Basemap Header -->
					<button
						onclick={(e) => toggleBasemapMenu(e)}
						class="basemap-header w-full flex items-center px-4 py-3 bg-gradient-to-r from-gray-50 to-white hover:from-gray-100 hover:to-gray-50 transition-all duration-200"
						aria-label="Collapse basemap menu"
					>
						<div class="flex items-center gap-2">
							<LayoutGrid class="w-4 h-4 text-blue-600" />
							<span class="text-sm font-semibold text-gray-800">Basemaps</span>
						</div>
					</button>
					<!-- Basemap Content -->
					<div class="basemap-content px-4 pt-2 pb-3 bg-white border-t border-gray-100" in:slide={{ duration: 200 }} out:slide={{ duration: 150 }}>
						<div class="space-y-1">
							{#each Object.entries(basemapConfigs) as [key, config]}
								<button
									onclick={() => switchBasemap(key as keyof typeof basemapConfigs)}
									class="w-full flex items-center gap-3 px-2 py-2 hover:bg-gray-50/50 rounded-lg transition-colors duration-150 {currentBasemap === key ? 'bg-blue-50' : ''}"
								>
									<img 
										src={config.preview} 
										alt={config.name}
										class="w-16 h-16 rounded border border-gray-200 object-cover"
									/>
									<div class="flex-1 text-left">
										<div class="font-medium text-gray-900 text-sm">{config.name}</div>
										{#if currentBasemap === key}
											<div class="text-xs text-blue-600 mt-0.5">Current</div>
										{/if}
									</div>
									{#if currentBasemap === key}
										<svg class="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
											<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
										</svg>
									{/if}
								</button>
							{/each}
						</div>
					</div>
				{:else}
					<button
						onclick={(e) => toggleBasemapMenu(e)}
						class="basemap-collapsed-button p-2 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 flex items-center justify-center rounded-lg group"
						aria-label="Expand basemap menu"
						title="Show basemap options"
					>
						<LayoutGrid class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" />
					</button>
				{/if}
			</div>
		</div>
		
		<!-- Popup Content -->
		<div bind:this={popupElement} id="popup" class="ol-popup" >
			<a bind:this={popupCloser} href="#" id="popup-closer" class="ol-popup-closer"></a>
			<div bind:this={popupContent} id="popup-content">
				{#if selectedEvent}
					<div class="popup-content">
						<div class="popup-header">
							{#if clickedFeatures.length > 1}
								<div class="nav-buttons">
									<button
										onclick={goToPreviousFeature}
										class="nav-button"
										title="Previous event"
										aria-label="Previous event"
									>
										<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
										</svg>
									</button>
									<button
										onclick={goToNextFeature}
										class="nav-button"
										title="Next event"
										aria-label="Next event"
									>
										<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
										</svg>
									</button>
								</div>
							{/if}
							<h3 class="text-lg font-semibold text-gray-900">
								GLOF Event Details
								{#if clickedFeatures.length > 1}
									<span class="text-sm font-normal text-gray-500 ml-2">
										({currentFeatureIndex + 1} of {clickedFeatures.length})
									</span>
								{/if}
							</h3>
						</div>
						<div class="popup-body">
							<!-- Top summary chips -->
							<div class="mb-3 flex flex-wrap gap-2">
								{#if selectedEvent.Lives_total}
									<span class="chip chip-red">Lives Lost: {selectedEvent.Lives_total}</span>
								{/if}
								{#if selectedEvent.Injured_total}
									<span class="chip chip-amber">Injured: {selectedEvent.Injured_total}</span>
								{/if}
								{#if selectedEvent.Displaced_total}
									<span class="chip chip-blue">Displaced: {selectedEvent.Displaced_total}</span>
								{/if}
							</div>

							<!-- When & Where -->
							<div class="popup-section">
								<div class="section-title">When & Where</div>
								<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
									<div class="popup-item"><span class="label">Date</span><span class="value">{getFormattedDate(selectedEvent)}</span></div>
									<div class="popup-item"><span class="label">Country</span><span class="value">{selectedEvent.Country || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">River Basin</span><span class="value">{selectedEvent.River_Basin || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Elevation</span><span class="value">{selectedEvent.Elev_lake || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Latitude</span><span class="value">{selectedEvent.Lat_lake || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Longitude</span><span class="value">{selectedEvent.Lon_lake || 'N/A'}</span></div>
								</div>
							</div>

							<!-- Lake & Glacier -->
							<div class="popup-section">
								<div class="section-title">Lake & Glacier</div>
								<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
									<div class="popup-item"><span class="label">Lake Name</span><span class="value">{selectedEvent.Lake_name || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Glacier Name</span><span class="value">{selectedEvent.Glacier_name || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Lake Type</span><span class="value">{selectedEvent.Lake_type || 'N/A'}</span></div>
								</div>
							</div>

							<!-- Drivers & Mechanism -->
							<div class="popup-section">
								<div class="section-title">Cause</div>
								<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
									<div class="popup-item"><span class="label">Driver GLOF</span><span class="value">{selectedEvent.Driver_GLOF || 'N/A'}</span></div>
									<div class="popup-item"><span class="label">Mechanism</span><span class="value">{selectedEvent.Mechanism || 'N/A'}</span></div>
								</div>
							</div>

							<!-- Reference -->
							<div class="popup-section">
								<div class="section-title">Reference</div>
								<div class="popup-item col-span-2"><span class="label">Scientific</span><span class="value truncate">{selectedEvent.Ref_scientific || 'N/A'}</span></div>
							</div>
						</div>
					</div>
				{/if}
			</div>
		</div>
		
		<!-- Layers Toggle -->
		<div class="layers-container absolute top-14 right-2 bg-white rounded-lg shadow-2xl border border-gray-300/50 overflow-hidden z-[9] backdrop-blur-sm">
			{#if layersExpanded}
				<!-- Layers Header -->
				<button
					onclick={() => layersExpanded = !layersExpanded}
					class="layers-header w-full flex items-center px-4 py-3 bg-gradient-to-r from-gray-50 to-white hover:from-gray-100 hover:to-gray-50 transition-all duration-200"
					aria-label="Collapse layers menu"
				>
					<div class="flex items-center gap-2">
						<Layers class="w-4 h-4 text-blue-600" />
						<span class="text-sm font-semibold text-gray-800">Layers</span>
					</div>
				</button>
				<!-- Layers Content -->
				<div class="layers-content px-4 pt-2 pb-3 bg-white border-t border-gray-100" in:slide={{ duration: 200 }} out:slide={{ duration: 150 }}>
					<div class="space-y-1">
						<label class="flex items-center group hover:bg-gray-50/50 px-2 py-1 rounded-lg transition-colors duration-150 cursor-pointer">
							<input
								type="checkbox"
								checked={layerVisibility.outline}
								onchange={() => toggleLayer('outline')}
								class="sr-only"
							/>
							<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {layerVisibility.outline ? 'bg-blue-600 border-blue-600' : ''}">
								{#if layerVisibility.outline}
									<svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
										<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
									</svg>
								{/if}
							</div>
							<span class="text-xs font-medium text-gray-700">HKH Outline</span>
						</label>
						<label class="flex items-center group hover:bg-gray-50/50 px-2 py-1 rounded-lg transition-colors duration-150 cursor-pointer">
							<input
								type="checkbox"
								checked={layerVisibility.basin}
								onchange={() => toggleLayer('basin')}
								class="sr-only"
							/>
							<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {layerVisibility.basin ? 'bg-blue-600 border-blue-600' : ''}">
								{#if layerVisibility.basin}
									<svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
										<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
									</svg>
								{/if}
							</div>
							<span class="text-xs font-medium text-gray-700">Basins</span>
						</label>
						<label class="flex items-center group hover:bg-gray-50/50 px-2 py-1 rounded-lg transition-colors duration-150 cursor-pointer">
							<input
								type="checkbox"
								checked={layerVisibility.physiography}
								onchange={() => toggleLayer('physiography')}
								class="sr-only"
							/>
							<div class="w-4 h-4 border-2 border-gray-300 rounded mr-3 flex items-center justify-center {layerVisibility.physiography ? 'bg-blue-600 border-blue-600' : ''}">
								{#if layerVisibility.physiography}
									<svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
										<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
									</svg>
								{/if}
							</div>
							<span class="text-xs font-medium text-gray-700">Major River</span>
						</label>
					</div>
				</div>
			{:else}
				<button
					onclick={() => layersExpanded = !layersExpanded}
					class="layers-collapsed-button p-2 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 flex items-center justify-center rounded-lg group"
					aria-label="Expand layers menu"
					title="Show layers"
				>
					<Layers class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" />
				</button>
			{/if}
		</div>
		
		<!-- Map Legend -->
		<div class="legend-container absolute bottom-4 left-4 bg-white rounded-lg border border-gray-300/50 overflow-hidden z-10 backdrop-blur-sm">
			{#if legendExpanded}
				<!-- Legend Header -->
				<button
					onclick={() => legendExpanded = !legendExpanded}
					class="legend-header w-full flex items-center px-3 py-2 bg-gradient-to-r from-gray-50 to-white hover:from-gray-100 hover:to-gray-50 transition-all duration-200"
					aria-label="Collapse legend"
				>
					<div class="flex items-center gap-2">
						<List class="w-4 h-4 text-blue-600" />
						<span class="text-xs font-semibold text-gray-800">Legend</span>
					</div>
				</button>
				<!-- Legend Content -->
				<div class="legend-content px-3 pt-1.5 pb-2 bg-white border-t border-gray-100" in:slide={{ duration: 200 }} out:slide={{ duration: 150 }}>
					<h4 class="text-xs font-semibold text-gray-900 mb-1">Event Severity</h4>
					<div class="space-y-1">
						<div class="flex items-center group hover:bg-gray-50/50 px-1.5 py-0.5 rounded-md transition-colors duration-150">
							<div class="w-3 h-3 bg-red-500 rounded-full mr-2 shadow-sm ring-2 ring-red-200"></div>
							<span class="text-xs font-medium text-gray-700">Critical (100+ lives)</span>
				</div>
						<div class="flex items-center group hover:bg-gray-50/50 px-1.5 py-0.5 rounded-md transition-colors duration-150">
							<div class="w-3 h-3 bg-yellow-500 rounded-full mr-2 shadow-sm ring-2 ring-yellow-200"></div>
							<span class="text-xs font-medium text-gray-700">High (50-99 lives)</span>
				</div>
						<div class="flex items-center group hover:bg-gray-50/50 px-1.5 py-0.5 rounded-md transition-colors duration-150">
							<div class="w-3 h-3 bg-lime-500 rounded-full mr-2 shadow-sm ring-2 ring-lime-200"></div>
							<span class="text-xs font-medium text-gray-700">Medium (10-49 lives)</span>
				</div>
						<div class="flex items-center group hover:bg-gray-50/50 px-1.5 py-0.5 rounded-md transition-colors duration-150">
							<div class="w-3 h-3 bg-blue-500 rounded-full mr-2 shadow-sm ring-2 ring-blue-200"></div>
							<span class="text-xs font-medium text-gray-700">Low (0-9 lives)</span>
				</div>
			</div>
				</div>
			{:else}
				<button
					onclick={() => legendExpanded = !legendExpanded}
					class="legend-collapsed-button p-2 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 flex items-center justify-center rounded-lg group"
					aria-label="Expand legend"
					title="Show legend"
				>
					<List class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" />
				</button>
			{/if}
		</div>

		<!-- Fit to Events Button -->
		<div class="absolute top-[80px] left-3 z-10">
			<button
				onclick={() => zoomToEventsExtent(true)}
				class="home-button p-2 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 flex items-center justify-center rounded-lg group"
				title="Fit to all visible events"
				aria-label="Fit to all visible events"
			>
				<svg class="w-4 h-4 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
				</svg>
			</button>
		</div>

		</div>
	</div>

<style>
	.ol-popup {
		position: absolute;
		background-color: white;
		box-shadow: 0 1px 4px rgba(0,0,0,0.2);
		padding: 15px;
		border-radius: 10px;
		border: 1px solid #cccccc;
		bottom: 12px;
		left: -50px;
		min-width: 400px;
		max-width: 500px;
		max-height: 400px;
		overflow: visible;
		z-index: 1000;
	}

	.ol-popup:after, .ol-popup:before {
		top: 100%;
		border: solid transparent;
		content: "";
		height: 0;
		width: 0;
		position: absolute;
		pointer-events: none;
		z-index: 1001;
	}

	.ol-popup:after {
		border-top-color: white;
		border-width: 10px;
		left: 48px;
		margin-left: -10px;
	}

	.ol-popup:before {
		border-top-color: #cccccc;
		border-width: 11px;
		left: 48px;
		margin-left: -11px;
	}

	.ol-popup-closer {
		text-decoration: none;
		position: absolute;
		top: 8px;
		right: 12px;
		color: #666;
		font-size: 12px;
		font-weight: bold;
		padding: 4px;
		border-radius: 4px;
		transition: all 0.2s ease;
	}
	
	.ol-popup-closer:hover {
		background-color: #f3f4f6;
		color: #374151;
	}

	.ol-popup-closer:after {
		content: "✖";
	}

	.popup-content {
		width: 100%;
		
	}

	.popup-header {
		display: flex;
		justify-content: flex-start;
		align-items: center;
		gap: 12px;
		margin-bottom: 8px;
		padding-right: 20px; /* Add space for the close button */
	}

	.nav-buttons {
		display: flex;
		gap: 4px;
	}

	.nav-button {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 4px;
		background: #f3f4f6;
		color: #374151;
		border: 1px solid #d1d5db;
		border-radius: 4px;
		cursor: pointer;
		transition: all 0.2s ease;
		min-width: 24px;
		height: 24px;
	}

	.nav-button:hover {
		background: #e5e7eb;
		border-color: #9ca3af;
	}

	.nav-button:active {
		transform: scale(0.95);
	}

	.popup-body {
		max-height: 300px;
		overflow-y: auto;
		padding-top: 4px;
	}

	/* New appealing styles */
	.popup-section {
		margin-top: 8px;
		padding-top: 8px;
		border-top: 1px dashed #e5e7eb;
	}

	.section-title {
		font-size: 12px;
		font-weight: 600;
		color: #4b5563;
		text-transform: uppercase;
		letter-spacing: .04em;
		margin-bottom: 6px;
	}

	.popup-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 6px 8px;
		background: #f9fafb;
		border: 1px solid #eef2f7;
		border-radius: 8px;
	}

	.popup-item .label {
		font-size: 11px;
		color: #6b7280;
	}

	.popup-item .value {
		font-size: 13px;
		color: #111827;
		font-weight: 600;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px;
		border-radius: 9999px;
		font-size: 12px;
		font-weight: 600;
		border: 1px solid transparent;
	}

	.chip-red { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }
	.chip-amber { background: #fef3c7; color: #b45309; border-color: #fde68a; }
	.chip-blue { background: #dbeafe; color: #1d4ed8; border-color: #bfdbfe; }

	.zoom-button {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 6px;
		background: #3b82f6;
		color: white;
		border: none;
		border-radius: 6px;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.zoom-button:hover {
		background: #2563eb;
		transform: scale(1.05);
	}

	.zoom-button:active {
		transform: scale(0.95);
	}

	.popup-body::-webkit-scrollbar {
		width: 6px;
	}

	.popup-body::-webkit-scrollbar-track {
		background: #f1f1f1;
		border-radius: 3px;
	}

	.popup-body::-webkit-scrollbar-thumb {
		background: #c1c1c1;
		border-radius: 3px;
	}

	.popup-body::-webkit-scrollbar-thumb:hover {
		background: #a8a8a8;
	}

	/* Style OpenLayers zoom controls to match legend button size */
	:global(.ol-zoom) {
		top: 0.5rem;
		left: 0.5rem;
		width: auto;
		height: auto;
		background: white;
		border-radius: 0.5rem;
		box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
		border: 1px solid rgba(209, 213, 219, 0.5);
		padding: 0.25rem;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	/* Override OpenLayers default button styles */
	:global(.ol-control button:hover),
	:global(.ol-control button:focus) {
		outline: none !important;
		text-decoration: none;
	}

	:global(.ol-zoom-in),
	:global(.ol-zoom-out) {
		width: 32px;
		height: 32px;
		padding: 0.5rem;
		background: white;
		border: none;
		border-radius: 0.5rem;
		cursor: pointer;
		transition: all 0.2s ease;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0;
		font-size: 16px;
		line-height: 1;
		color: #4b5563;
		/* box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06); */
		outline: none;
	}

	:global(.ol-zoom-in) {
		margin-bottom: 0.25rem;
	}

	:global(.ol-zoom-in:hover),
	:global(.ol-zoom-out:hover),
	:global(.ol-zoom-in:focus),
	:global(.ol-zoom-out:focus) {
		background: linear-gradient(to bottom right, #eff6ff, #e0e7ff);
		color: #2563eb;
		border: none;
		/* box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06); */
		outline: none;
	}

	:global(.ol-zoom-in:active),
	:global(.ol-zoom-out:active) {
		transform: scale(0.95);
	}

	/* Style home button to match legend button */
	.home-button {
		background: white;
		border: none;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06);
		outline: none;
		width: 32px;
		height: 32px;
	}

	.home-button:hover,
	.home-button:focus {
		outline: none;
		border: none;
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06);
	}

	/* .home-button:active {
		transform: scale(1.1);
	} */

	/* Add shadows to collapsed buttons */
	.legend-collapsed-button,
	.basemap-collapsed-button,
	.layers-collapsed-button {
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06);
		transition: all 0.2s ease;
	}

	.legend-collapsed-button:hover,
	.basemap-collapsed-button:hover,
	.layers-collapsed-button:hover {
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06);
	}
</style>
