<script lang="ts">
	import { Download, Upload, Map as MapIcon, Table, Save, X, CheckCircle, AlertCircle } from '@lucide/svelte';
	import UploadMapPreview from '$lib/components/UploadMapPreview.svelte';
	import UploadDataTable from '$lib/components/UploadDataTable.svelte';
	import { fade } from 'svelte/transition';

	let uploadedEvents = $state<any[]>([]);
	let selectedIndex = $state<number | null>(null);
	let isUploading = $state(false);
	let isSaving = $state(false);
	let showPreview = $state(false);
	let error = $state<string | null>(null);
	let success = $state<string | null>(null);

	async function downloadTemplate() {
		try {
			const response = await fetch('/api/upload-glof/template');
			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'glof_upload_template.csv';
			document.body.appendChild(a);
			a.click();
			window.URL.revokeObjectURL(url);
			document.body.removeChild(a);
		} catch (err) {
			error = 'Failed to download template';
			setTimeout(() => error = null, 5000);
		}
	}

	async function handleFileUpload(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		
		if (!file) return;

		if (!file.name.endsWith('.csv')) {
			error = 'Please upload a CSV file';
			setTimeout(() => error = null, 5000);
			return;
		}

		isUploading = true;
		error = null;
		success = null;

		try {
			const formData = new FormData();
			formData.append('file', file);

			const response = await fetch('/api/upload-glof/parse', {
				method: 'POST',
				body: formData
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result.error || 'Failed to parse CSV');
			}

			if (result.data && result.data.length > 0) {
				uploadedEvents = result.data;
				showPreview = true;
				selectedIndex = null;
				success = `Successfully parsed ${result.count} events`;
				setTimeout(() => success = null, 5000);
			} else {
				error = 'No valid data found in CSV file';
				setTimeout(() => error = null, 5000);
			}
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to upload file';
			setTimeout(() => error = null, 5000);
		} finally {
			isUploading = false;
		}
	}

	function handleUpdate(index: number, field: string, value: any) {
		if (uploadedEvents[index]) {
			uploadedEvents[index][field] = value;
			uploadedEvents = [...uploadedEvents]; // Trigger reactivity
		}
	}

	function handleSelectRow(index: number) {
		selectedIndex = index;
	}

	function handleMapClick(index: number) {
		selectedIndex = index;
		// Scroll to row
		const tableContainer = document.querySelector('.upload-table-container');
		const row = document.querySelector(`tr[data-row-index="${index}"]`);
		if (row && tableContainer) {
			row.scrollIntoView({ behavior: 'smooth', block: 'center' });
		}
	}

	async function saveToDatabase() {
		if (uploadedEvents.length === 0) {
			error = 'No events to save';
			setTimeout(() => error = null, 5000);
			return;
		}

		isSaving = true;
		error = null;
		success = null;

		try {
			const response = await fetch('/api/upload-glof/save', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ events: uploadedEvents })
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result.error || 'Failed to save events');
			}

			success = `Successfully saved ${result.inserted} events to database`;
			setTimeout(() => {
				// Reset after success
				uploadedEvents = [];
				showPreview = false;
				selectedIndex = null;
				success = null;
			}, 3000);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to save events';
			setTimeout(() => error = null, 5000);
		} finally {
			isSaving = false;
		}
	}

	function clearData() {
		uploadedEvents = [];
		showPreview = false;
		selectedIndex = null;
		error = null;
		success = null;
	}
</script>

<div class="w-full px-4 sm:px-6 lg:px-8 py-6 min-h-screen bg-gray-50">
	<div class="max-w-7xl mx-auto space-y-6">
		<!-- Header -->
		<div class="bg-white rounded-lg shadow-sm p-6">
			<div class="flex items-center justify-between">
				<div>
					<h1 class="text-2xl font-bold text-gray-900">Upload GLOF Data</h1>
					<p class="text-sm text-gray-600 mt-1">Upload CSV files containing GLOF event data for review and import</p>
				</div>
				<a href="/" class="text-sm text-blue-600 hover:text-blue-700 font-medium">Back to Dashboard</a>
			</div>
		</div>

		<!-- Alerts -->
		{#if error}
			<div class="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3" transition:fade>
				<AlertCircle class="w-5 h-5 text-red-600 flex-shrink-0" />
				<p class="text-sm text-red-800">{error}</p>
			</div>
		{/if}

		{#if success}
			<div class="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3" transition:fade>
				<CheckCircle class="w-5 h-5 text-green-600 flex-shrink-0" />
				<p class="text-sm text-green-800">{success}</p>
			</div>
		{/if}

		<!-- Upload Section -->
		<div class="bg-white rounded-lg shadow-sm p-6">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-lg font-semibold text-gray-900">Upload CSV File</h2>
				<button
					onclick={downloadTemplate}
					class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
				>
					<Download class="w-4 h-4" />
					Download Template
				</button>
			</div>

			<div class="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
				<Upload class="w-12 h-12 text-gray-400 mx-auto mb-4" />
				<label for="file-upload" class="cursor-pointer">
					<span class="text-sm font-medium text-blue-600 hover:text-blue-700">
						Click to upload
					</span>
					<span class="text-sm text-gray-600"> or drag and drop</span>
				</label>
				<input
					id="file-upload"
					type="file"
					accept=".csv"
					onchange={handleFileUpload}
					disabled={isUploading}
					class="hidden"
				/>
				<p class="text-xs text-gray-500 mt-2">CSV files only</p>
			</div>

			{#if isUploading}
				<div class="mt-4 text-center">
					<div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
					<p class="text-sm text-gray-600 mt-2">Parsing CSV file...</p>
				</div>
			{/if}
		</div>

		<!-- Preview Section -->
		{#if showPreview && uploadedEvents.length > 0}
			<div class="space-y-6">
				<!-- Actions -->
				<div class="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between">
					<div class="flex items-center gap-4">
						<span class="text-sm font-medium text-gray-700">
							{uploadedEvents.length} event{uploadedEvents.length !== 1 ? 's' : ''} loaded
						</span>
						{#if selectedIndex !== null}
							<span class="text-sm text-gray-500">
								Selected: Row {selectedIndex + 1}
							</span>
						{/if}
					</div>
					<div class="flex items-center gap-3">
						<button
							onclick={clearData}
							class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
						>
							<X class="w-4 h-4" />
							Clear
						</button>
						<button
							onclick={saveToDatabase}
							disabled={isSaving}
							class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{#if isSaving}
								<div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
							{:else}
								<Save class="w-4 h-4" />
							{/if}
							{isSaving ? 'Saving...' : 'Save to Database'}
						</button>
					</div>
				</div>

				<!-- Map and Table Layout -->
				<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
					<!-- Map Preview -->
					<div class="bg-white rounded-lg shadow-sm p-4">
						<div class="flex items-center gap-2 mb-4">
							<MapIcon class="w-5 h-5 text-blue-600" />
							<h3 class="text-lg font-semibold text-gray-900">Map Preview</h3>
						</div>
						<div class="h-[500px] border border-gray-200 rounded-lg">
							<UploadMapPreview
								events={uploadedEvents}
								selectedIndex={selectedIndex}
								onFeatureClick={handleMapClick}
							/>
						</div>
						<p class="text-xs text-gray-500 mt-2">Click on markers to highlight rows in the table</p>
					</div>

					<!-- Data Table -->
					<div class="bg-white rounded-lg shadow-sm p-4 upload-table-container">
						<div class="flex items-center gap-2 mb-4">
							<Table class="w-5 h-5 text-blue-600" />
							<h3 class="text-lg font-semibold text-gray-900">Data Table</h3>
						</div>
						<UploadDataTable
							events={uploadedEvents}
							selectedIndex={selectedIndex}
							onUpdate={handleUpdate}
							onSelectRow={handleSelectRow}
						/>
						<p class="text-xs text-gray-500 mt-2">Click cells to edit, click rows to highlight on map</p>
					</div>
				</div>
			</div>
		{:else if !showPreview}
			<div class="bg-white rounded-lg shadow-sm p-12 text-center">
				<Upload class="w-16 h-16 text-gray-300 mx-auto mb-4" />
				<p class="text-gray-600">Upload a CSV file to preview and edit data</p>
			</div>
		{/if}
	</div>
</div>