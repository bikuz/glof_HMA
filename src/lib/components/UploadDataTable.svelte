<script lang="ts">
	import { Pencil, Check, X } from '@lucide/svelte';

	interface Props {
		events: any[];
		selectedIndex: number | null;
		onUpdate: (index: number, field: string, value: any) => void;
		onSelectRow: (index: number) => void;
	}

	let { events = [], selectedIndex = null, onUpdate, onSelectRow }: Props = $props();

	let editingCell = $state<{ rowIndex: number; field: string } | null>(null);
	let editValue = $state<string>('');

	const displayFields = [
		{ key: 'Year_exact', label: 'Year', type: 'number' },
		{ key: 'Month', label: 'Month', type: 'number' },
		{ key: 'Day', label: 'Day', type: 'number' },
		{ key: 'Lake_name', label: 'Lake Name', type: 'text' },
		{ key: 'Lat_lake', label: 'Latitude', type: 'number' },
		{ key: 'Lon_lake', label: 'Longitude', type: 'number' },
		{ key: 'Country', label: 'Country', type: 'text' },
		{ key: 'River_Basin', label: 'River Basin', type: 'text' },
		{ key: 'Lives_total', label: 'Lives Lost', type: 'number' },
		{ key: 'Injured_total', label: 'Injured', type: 'number' }
	];

	function startEdit(rowIndex: number, field: string, currentValue: any) {
		editingCell = { rowIndex, field };
		editValue = currentValue != null ? String(currentValue) : '';
	}

	function saveEdit() {
		if (editingCell) {
			const { rowIndex, field } = editingCell;
			const value = displayFields.find(f => f.key === field)?.type === 'number' 
				? (editValue ? parseFloat(editValue) : null)
				: editValue;
			onUpdate(rowIndex, field, value);
			editingCell = null;
			editValue = '';
		}
	}

	function cancelEdit() {
		editingCell = null;
		editValue = '';
	}

	function formatValue(value: any): string {
		if (value === null || value === undefined || value === '') return '-';
		return String(value);
	}
</script>

<div class="overflow-auto max-h-[600px] border border-gray-200 rounded-lg">
	<table class="min-w-full divide-y divide-gray-200 bg-white">
		<thead class="bg-gray-50 sticky top-0 z-10">
			<tr>
				<th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					#
				</th>
				{#each displayFields as field}
					<th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
						{field.label}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody class="bg-white divide-y divide-gray-200">
			{#each events as event, index}
			<tr
				data-row-index={index}
				class="cursor-pointer hover:bg-gray-50 transition-colors {selectedIndex === index ? 'bg-blue-50 border-l-4 border-blue-500' : ''}"
				onclick={() => onSelectRow(index)}
			>
					<td class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
						{index + 1}
					</td>
					{#each displayFields as field}
						<td
							class="px-4 py-3 whitespace-nowrap text-sm text-gray-700"
							onclick={(e) => {
								e.stopPropagation();
								startEdit(index, field.key, event[field.key]);
							}}
						>
							{#if editingCell?.rowIndex === index && editingCell?.field === field.key}
								<div class="flex items-center gap-2">
									<input
										type={field.type}
										bind:value={editValue}
										onkeydown={(e) => {
											if (e.key === 'Enter') saveEdit();
											if (e.key === 'Escape') cancelEdit();
										}}
										class="px-2 py-1 border border-blue-500 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
										autofocus={true}
									/>
									<button
										onclick={(e) => {
											e.stopPropagation();
											saveEdit();
										}}
										class="p-1 text-green-600 hover:text-green-800"
										title="Save"
									>
										<Check class="w-4 h-4" />
									</button>
									<button
										onclick={(e) => {
											e.stopPropagation();
											cancelEdit();
										}}
										class="p-1 text-red-600 hover:text-red-800"
										title="Cancel"
									>
										<X class="w-4 h-4" />
									</button>
								</div>
							{:else}
								<div class="flex items-center gap-2 group">
									<span>{formatValue(event[field.key])}</span>
									<Pencil class="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
								</div>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
