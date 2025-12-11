<script lang="ts">
	import { MapPin, Calendar, Droplets, AlertTriangle, Users, Home, Zap } from '@lucide/svelte';

	interface Props {
		onClose: () => void;
	}

	let { onClose = () => {} }: Props = $props();

	let formData = $state({
		// Basic Information
		year: '',
		month: '',
		day: '',
		lakeName: '',
		glacierName: '',
		country: '',
		province: '',
		region: '',
		riverBasin: '',
		
		// Location
		latLake: '',
		lonLake: '',
		elevLake: '',
		latImpact: '',
		lonImpact: '',
		elevImpact: '',
		
		// Event Details
		lakeType: '',
		impactType: '',
		driverLake: '',
		driverGLOF: '',
		mechanism: '',
		transboundary: false,
		repeat: false,
		
		// Impact Data
		livesTotal: '',
		livesMale: '',
		livesFemale: '',
		livesDisabilities: '',
		injuredTotal: '',
		injuredMale: '',
		injuredFemale: '',
		injuredDisabilities: '',
		displacedTotal: '',
		displacedMale: '',
		displacedFemale: '',
		displacedDisabilities: '',
		
		// Infrastructure
		residentialDestroyed: '',
		commercialDestroyed: '',
		residentialDamaged: '',
		commercialDamaged: '',
		infra: '',
		agricultural: '',
		hydropower: '',
		livestock: '',
		econDamage: '',
		
		// Additional
		remarks: '',
		refScientific: '',
		refOther: ''
	});

	let errors = $state<{ [key: string]: string }>({});
	let isSubmitting = $state(false);

	const countries = [
		'Afghanistan', 'Bangladesh', 'Bhutan', 'China', 'India', 
		'Nepal', 'Pakistan', 'Myanmar', 'Tajikistan', 'Kyrgyzstan'
	];

	const lakeTypes = [
		'Ice dammed', 'Moraine dammed', 'Supraglacial', 'Ephemeral', 
		'No lake', 'Unknown', 'Other'
	];

	const impactTypes = [
		'Observation', 'Reported', 'Estimated', 'Unknown'
	];

	const drivers = [
		'Glacier advance', 'Ice avalanche', 'Rock avalanche', 'Earthquake',
		'Surging glacier', 'Heavy rainfall', 'Snowmelt', 'Unknown'
	];

	function validateForm(): boolean {
		errors = {};
		
		if (!formData.year) errors.year = 'Year is required';
		if (!formData.country) errors.country = 'Country is required';
		if (!formData.latLake || !formData.lonLake) {
			errors.location = 'Lake coordinates are required';
		}
		
		return Object.keys(errors).length === 0;
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (!validateForm()) return;
		
		isSubmitting = true;
		
		try {
			// Here you would typically send the data to your backend
			console.log('Submitting GLOF event:', formData);
			
			// Simulate API call
			await new Promise(resolve => setTimeout(resolve, 1000));
			
			// Reset form and close modal
			formData = {
				year: '', month: '', day: '', lakeName: '', glacierName: '',
				country: '', province: '', region: '', riverBasin: '',
				latLake: '', lonLake: '', elevLake: '', latImpact: '', lonImpact: '', elevImpact: '',
				lakeType: '', impactType: '', driverLake: '', driverGLOF: '', mechanism: '',
				transboundary: false, repeat: false,
				livesTotal: '', livesMale: '', livesFemale: '', livesDisabilities: '',
				injuredTotal: '', injuredMale: '', injuredFemale: '', injuredDisabilities: '',
				displacedTotal: '', displacedMale: '', displacedFemale: '', displacedDisabilities: '',
				residentialDestroyed: '', commercialDestroyed: '', residentialDamaged: '', commercialDamaged: '',
				infra: '', agricultural: '', hydropower: '', livestock: '', econDamage: '',
				remarks: '', refScientific: '', refOther: ''
			};
			
			onClose();
		} catch (error) {
			console.error('Error submitting form:', error);
		} finally {
			isSubmitting = false;
		}
	}
</script>

<div class="max-h-96 overflow-y-auto">
	<form onsubmit={handleSubmit} class="space-y-6">
		<!-- Basic Information -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Calendar class="w-5 h-5 text-blue-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Basic Information</h4>
			</div>
			
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="year" class="block text-sm font-medium text-gray-700 mb-1">Year *</label>
					<input
						id="year"
						type="number"
						bind:value={formData.year}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent {errors.year ? 'border-red-500' : ''}"
						placeholder="e.g., 2024"
					/>
					{#if errors.year}
						<p class="text-red-500 text-xs mt-1">{errors.year}</p>
					{/if}
				</div>
				<div>
					<label for="month" class="block text-sm font-medium text-gray-700 mb-1">Month</label>
					<input
						id="month"
						type="number"
						min="1"
						max="12"
						bind:value={formData.month}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="1-12"
					/>
				</div>
				<div>
					<label for="day" class="block text-sm font-medium text-gray-700 mb-1">Day</label>
					<input
						id="day"
						type="number"
						min="1"
						max="31"
						bind:value={formData.day}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="1-31"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="lakeName" class="block text-sm font-medium text-gray-700 mb-1">Lake Name</label>
					<input
						id="lakeName"
						type="text"
						bind:value={formData.lakeName}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Name of the glacial lake"
					/>
				</div>
				<div>
					<label for="glacierName" class="block text-sm font-medium text-gray-700 mb-1">Glacier Name</label>
					<input
						id="glacierName"
						type="text"
						bind:value={formData.glacierName}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Name of the associated glacier"
					/>
				</div>
			</div>
		</div>

		<!-- Location Information -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<MapPin class="w-5 h-5 text-green-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Location Information</h4>
			</div>
			
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="country" class="block text-sm font-medium text-gray-700 mb-1">Country *</label>
					<select
						id="country"
						bind:value={formData.country}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent {errors.country ? 'border-red-500' : ''}"
					>
						<option value="">Select Country</option>
						{#each countries as country}
							<option value={country}>{country}</option>
						{/each}
					</select>
					{#if errors.country}
						<p class="text-red-500 text-xs mt-1">{errors.country}</p>
					{/if}
				</div>
				<div>
					<label for="province" class="block text-sm font-medium text-gray-700 mb-1">Province/State</label>
					<input
						id="province"
						type="text"
						bind:value={formData.province}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Province or state"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="latLake" class="block text-sm font-medium text-gray-700 mb-1">Lake Latitude *</label>
					<input
						id="latLake"
						type="number"
						step="0.000001"
						bind:value={formData.latLake}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent {errors.location ? 'border-red-500' : ''}"
						placeholder="e.g., 28.123456"
					/>
				</div>
				<div>
					<label for="lonLake" class="block text-sm font-medium text-gray-700 mb-1">Lake Longitude *</label>
					<input
						id="lonLake"
						type="number"
						step="0.000001"
						bind:value={formData.lonLake}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent {errors.location ? 'border-red-500' : ''}"
						placeholder="e.g., 85.123456"
					/>
				</div>
				<div>
					<label for="elevLake" class="block text-sm font-medium text-gray-700 mb-1">Lake Elevation (m)</label>
					<input
						id="elevLake"
						type="number"
						bind:value={formData.elevLake}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="e.g., 4500"
					/>
				</div>
			</div>
			{#if errors.location}
				<p class="text-red-500 text-xs">{errors.location}</p>
			{/if}
		</div>

		<!-- Event Details -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Droplets class="w-5 h-5 text-blue-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Event Details</h4>
			</div>
			
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="lakeType" class="block text-sm font-medium text-gray-700 mb-1">Lake Type</label>
					<select
						id="lakeType"
						bind:value={formData.lakeType}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
					>
						<option value="">Select Lake Type</option>
						{#each lakeTypes as type}
							<option value={type}>{type}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="impactType" class="block text-sm font-medium text-gray-700 mb-1">Impact Type</label>
					<select
						id="impactType"
						bind:value={formData.impactType}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
					>
						<option value="">Select Impact Type</option>
						{#each impactTypes as type}
							<option value={type}>{type}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="flex items-center space-x-6">
				<label class="flex items-center">
					<input
						type="checkbox"
						bind:checked={formData.transboundary}
						class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
					/>
					<span class="ml-2 text-sm text-gray-700">Transboundary Event</span>
				</label>
				<label class="flex items-center">
					<input
						type="checkbox"
						bind:checked={formData.repeat}
						class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
					/>
					<span class="ml-2 text-sm text-gray-700">Repeat Event</span>
				</label>
			</div>
		</div>

		<!-- Impact Data -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Users class="w-5 h-5 text-red-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Human Impact</h4>
			</div>
			
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div>
					<label for="livesTotal" class="block text-sm font-medium text-gray-700 mb-1">Total Lives Lost</label>
					<input
						id="livesTotal"
						type="number"
						min="0"
						bind:value={formData.livesTotal}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="0"
					/>
				</div>
				<div>
					<label for="injuredTotal" class="block text-sm font-medium text-gray-700 mb-1">Total Injured</label>
					<input
						id="injuredTotal"
						type="number"
						min="0"
						bind:value={formData.injuredTotal}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="0"
					/>
				</div>
				<div>
					<label for="displacedTotal" class="block text-sm font-medium text-gray-700 mb-1">Total Displaced</label>
					<input
						id="displacedTotal"
						type="number"
						min="0"
						bind:value={formData.displacedTotal}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="0"
					/>
				</div>
			</div>
		</div>

		<!-- Infrastructure Impact -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Home class="w-5 h-5 text-orange-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Infrastructure Impact</h4>
			</div>
			
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="residentialDestroyed" class="block text-sm font-medium text-gray-700 mb-1">Residential Destroyed</label>
					<input
						id="residentialDestroyed"
						type="number"
						min="0"
						bind:value={formData.residentialDestroyed}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="0"
					/>
				</div>
				<div>
					<label for="commercialDestroyed" class="block text-sm font-medium text-gray-700 mb-1">Commercial Destroyed</label>
					<input
						id="commercialDestroyed"
						type="number"
						min="0"
						bind:value={formData.commercialDestroyed}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="0"
					/>
				</div>
			</div>
		</div>

		<!-- Additional Information -->
		<div class="space-y-4">
			<div class="flex items-center mb-4">
				<Zap class="w-5 h-5 text-purple-600 mr-2" />
				<h4 class="text-lg font-semibold text-gray-900">Additional Information</h4>
			</div>
			
			<div>
				<label for="remarks" class="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
				<textarea
					id="remarks"
					rows="3"
					bind:value={formData.remarks}
					class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
					placeholder="Additional details about the event..."
				></textarea>
			</div>
		</div>

		<!-- Form Actions -->
		<div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
			<button
				type="button"
				onclick={onClose}
				class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
			>
				Cancel
			</button>
			<button
				type="submit"
				disabled={isSubmitting}
				class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
			>
				{isSubmitting ? 'Submitting...' : 'Submit Event'}
			</button>
		</div>
	</form>
</div>
