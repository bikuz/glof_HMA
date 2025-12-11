<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
import icimodLogo from '$lib/assets/logo-icimod.png';
import ReferencesSection from '$lib/components/ReferencesSection.svelte';
import ReportEvent from '$lib/components/ReportEvent.svelte';
import { fade, scale } from 'svelte/transition';
import { BookOpen } from '@lucide/svelte';
import casLogo from '$lib/assets/CAS.jpg';
import parcLogo from '$lib/assets/PARC.jpg';
import agaLogo from '$lib/assets/Aga.png';

let { data, children } = $props();

let showReferencesModal = $state(false);
let showAboutModal = $state(false);
let showReportEventModal = $state(false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="min-h-screen bg-gray-50">
	<!-- Global Header -->
	<header class="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 shadow-sm border-b border-gray-200">
		<div class="w-full px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between items-center gap-3 py-2">
				<!-- Left: Title -->
				<h1 class="text-2xl sm:text-3xl font-bold text-white">GLOF - High Mountain Asia</h1>
				<!-- Right: Logo above, nav below -->
				<div class="flex flex-col items-end">
					<img src={icimodLogo} alt="ICIMOD Logo" class="h-8 w-auto mt-2 mb-0" />
					<div class="inline-flex items-center gap-3 mt-1">
						<button type="button" onclick={() => showReportEventModal = true} class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 cursor-pointer" aria-haspopup="dialog" aria-controls="report-event-modal">
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
							<span class="ml-1">Report Event</span>
						</button>
						<a href="https://rds.icimod.org/Home/DataDetail?metadataId=1973283&searchlist=True" target="_blank" rel="noopener noreferrer" class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-2 py-1 rounded-md hover:bg-white/10" aria-label="Download">
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
							<span class="ml-1">Download</span>
						</a>
                        <button type="button" onclick={() => showReferencesModal = true} class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 cursor-pointer" aria-haspopup="dialog" aria-controls="references-modal">
                            <BookOpen class="w-4 h-4" />
							<span class="ml-1">References</span>
						</button>
						<a href="/upload-glof" class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-2 py-1 rounded-md hover:bg-white/10" aria-label="Upload GlOF">
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
							<span class="ml-1">Upload GlOF</span>
						</a>
						<button type="button" onclick={() => showAboutModal = true} class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 cursor-pointer" aria-haspopup="dialog" aria-controls="about-modal">
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12v6"/><path d="M12 8h.01"/><circle cx="12" cy="12" r="10"/></svg>
							<span class="ml-1">About</span>
						</button>
					</div>
				</div>
			</div>
		</div>
	</header>
	{@render children?.()}

	<!-- References Modal -->
	{#if showReferencesModal}
		<div id="references-modal" class="fixed inset-0 bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center" role="dialog" aria-modal="true">
			<div class="relative mx-auto p-5 border border-gray-200 w-11/12 md:w-3/4 lg:w-1/2 max-h-[90vh] overflow-auto shadow-lg rounded-md bg-white">
				<div class="mt-3">
					<div class="flex justify-between items-center mb-4">
						<h3 class="text-lg font-medium text-gray-900 flex items-center">
							<BookOpen class="w-5 h-5 text-blue-600 mr-2" />
							References
						</h3>
						<button onclick={() => showReferencesModal = false} class="text-gray-400 hover:text-gray-600" aria-label="Close references">
							<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
							</svg>
						</button>
					</div>
					<div class="max-h-[70vh] overflow-y-auto pr-2">
						<ReferencesSection events={data?.events || []} />
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- About Modal -->
	{#if showAboutModal}
		<div id="about-modal" class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/10 backdrop-blur-sm" role="dialog" aria-modal="true" in:fade={{ duration: 150 }} out:fade={{ duration: 150 }}>
			<div class="relative mx-auto p-5 border border-gray-200 w-11/12 md:w-3/4 lg:w-1/2 max-h-[90vh] overflow-auto shadow-lg rounded-md bg-white" in:scale={{ duration: 150, start: 0.96 }} out:scale={{ duration: 120, start: 0.98 }}>
				<div class="mt-3">
					<div class="flex justify-between items-center mb-4">
						<h3 class="text-lg font-medium text-gray-900">GLOF - High Mountain Asia</h3>
						<button onclick={() => showAboutModal = false} class="text-gray-400 hover:text-gray-600" aria-label="Close about">
							<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
							</svg>
						</button>
					</div>
					<div class="text-sm text-gray-700 space-y-2">
					<p>
						<strong class="font-semibold">Glacial Lake Outburst Flood (GLOF)</strong> is a catastrophic release of water from a glacier-fed lake that forms <em>beside, in front of, within, beneath, or on</em> a glacier. For more info, 
						<a href="https://www.icimod.org/mountain/glacial-lake-outburst-flood/" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">click here</a>.
					</p>
					<p>
						This dashboard provides information about <strong class="font-semibold">GLOF hazards and associated risks in High Mountain Asia</strong>. 
						<a href="https://www.icimod.org/" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">ICIMOD</a> compiled the data in collaboration with 
						<a href="https://www.parc.gov.pk/" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">PARC</a> (Pakistan), 
						<a href="https://the.akdn/en/how-we-work/our-agencies/aga-khan-agency-habitat" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">AKAH</a> (Pakistan, Afghanistan, Tajikistan), and 
						<a href="http://english.itpcas.cas.cn/" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">CAS</a> (China). 
						Data information is available at 
						<a href="https://rds.icimod.org/Home/DataDetail?metadataId=1973283" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">ICIMOD Regional Database System</a>, and a detailed description of the dataset is available 
						<a href="https://essd.copernicus.org/articles/15/3941/2023/" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">here</a>.
						<span class="block mt-1">The events are reported from <strong class="font-semibold">1833</strong> (with <strong class="font-semibold">4 historical events</strong> before that date) to <strong class="font-semibold">2023</strong>. 
						<span class="block mt-1"> <strong class="font-semibold">181 events</strong> have uncertain occurrence years and are <strong class="font-semibold">excluded</strong> from the map and chart visualizations.</span></span>
						<span class="block mt-1 text-gray-600">ICIMOD or its partners cannot be held liable with respect to the dataset.</span>
					</p>
					</div>
					<div class="mt-10 flex items-center justify-center gap-6 flex-wrap">
						<img src={casLogo} alt="CAS" class="h-16 md:h-20 w-auto" />
						<img src={parcLogo} alt="PARC" class="h-16 md:h-20 w-auto" />
						<img src={agaLogo} alt="AKAH" class="h-16 md:h-20 w-auto" />
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- Report Event Modal -->
	{#if showReportEventModal}
		<div id="report-event-modal" class="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/10 backdrop-blur-sm" role="dialog" aria-modal="true" in:fade={{ duration: 150 }} out:fade={{ duration: 150 }}>
			<div class="relative mx-auto border border-gray-200 w-11/12 md:w-3/4 lg:w-2/3 xl:w-1/2 max-h-[90vh] flex flex-col shadow-lg rounded-md bg-white" in:scale={{ duration: 150, start: 0.96 }} out:scale={{ duration: 120, start: 0.98 }}>
				<div class="flex justify-between items-center p-5 border-b border-gray-200 flex-shrink-0">
					<h3 class="text-lg font-medium text-gray-900">Report New GLOF Event</h3>
					<button onclick={() => showReportEventModal = false} class="text-gray-400 hover:text-gray-600" aria-label="Close report event">
						<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
						</svg>
					</button>
				</div>
				<div class="overflow-auto flex-1 p-5">
					<ReportEvent onClose={() => showReportEventModal = false} availableOptions={data?.filterOptions || { countries: [], regions: [], lakeTypes: [] }} />
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
</style>
