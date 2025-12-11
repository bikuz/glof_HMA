<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { Map, View } from 'ol';
	import TileLayer from 'ol/layer/Tile';
	import VectorLayer from 'ol/layer/Vector';
	import VectorSource from 'ol/source/Vector';
	import XYZ from 'ol/source/XYZ';
	import { fromLonLat } from 'ol/proj';
	import { Feature } from 'ol';
	import { Point } from 'ol/geom';
	import { Style, Circle, Fill, Stroke } from 'ol/style';
	import 'ol/ol.css';

	interface Props {
		events: any[];
		selectedIndex: number | null;
		onFeatureClick?: (index: number) => void;
	}

	let { events = [], selectedIndex = null, onFeatureClick }: Props = $props();

	let mapContainer: HTMLDivElement;
	let map: Map | null = null;
	let vectorSource: VectorSource;
	let features: Feature[] = [];
	let highlightedFeature: Feature | null = null;

	function initializeMap() {
		if (!mapContainer || map) return;

		vectorSource = new VectorSource();
		
		const markerLayer = new VectorLayer({
			source: vectorSource,
			style: (feature) => {
				const isSelected = feature === highlightedFeature;
				return new Style({
					image: new Circle({
						radius: isSelected ? 8 : 6,
						fill: new Fill({ color: isSelected ? '#EF4444' : '#3B82F6' }),
						stroke: new Stroke({ 
							color: isSelected ? '#DC2626' : '#1E40AF', 
							width: isSelected ? 2.5 : 2 
						})
					})
				});
			}
		});

		const basemapLayer = new TileLayer({
			source: new XYZ({
				url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
				attributions: 'Esri, HERE, Garmin, FAO, NOAA, USGS'
			})
		});

		map = new Map({
			target: mapContainer,
			layers: [basemapLayer, markerLayer],
			view: new View({
				center: fromLonLat([85.0, 30.0]),
				zoom: 5
			})
		});

		map.on('singleclick', (event) => {
			const featureArray = map?.getFeaturesAtPixel(event.pixel) || [];
			if (featureArray.length > 0) {
				const feature = featureArray[0] as Feature;
				const index = features.indexOf(feature);
				if (index !== -1 && onFeatureClick) {
					onFeatureClick(index);
				}
			}
		});
	}

	$effect(() => {
		if (mapContainer && !map) {
			tick().then(() => {
				if (mapContainer && !map) {
					initializeMap();
				}
			});
		}
	});

	$effect(() => {
		if (!map || !vectorSource) return;

		// Clear existing features
		vectorSource.clear();
		features = [];
		highlightedFeature = null;

		// Add features for events with valid coordinates
		events.forEach((event, index) => {
			const lat = event.Lat_lake || event.Lat_impact;
			const lon = event.Lon_lake || event.Lon_impact;

			if (lat != null && lon != null && !isNaN(lat) && !isNaN(lon)) {
				const feature = new Feature({
					geometry: new Point(fromLonLat([lon, lat])),
					index
				});
				features.push(feature);
				vectorSource.addFeature(feature);
			}
		});

		// Fit extent if we have features
		if (features.length > 0) {
			const extent = vectorSource.getExtent();
			if (extent && extent[0] !== Infinity) {
				map.getView().fit(extent, {
					padding: [50, 50, 50, 50],
					maxZoom: 12
				});
			}
		}
	});

	$effect(() => {
		if (selectedIndex !== null && map && vectorSource) {
			// Clear previous highlight
			if (highlightedFeature) {
				vectorSource.changed();
			}

			// Set new highlight
			highlightedFeature = features[selectedIndex] || null;
			if (highlightedFeature) {
				vectorSource.changed();
				
				// Pan to selected feature
				const geometry = highlightedFeature.getGeometry() as Point;
				if (geometry) {
					map.getView().animate({
						center: geometry.getCoordinates(),
						zoom: Math.max(map.getView().getZoom() || 8, 10),
						duration: 500
					});
				}
			}
		}
	});

	onDestroy(() => {
		if (map) {
			map.setTarget(undefined);
		}
	});
</script>

<div bind:this={mapContainer} class="w-full h-full rounded-lg overflow-hidden"></div>

<style>
	:global(.ol-viewport) {
		border-radius: 0.5rem;
	}
</style>
