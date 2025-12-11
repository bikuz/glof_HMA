<script lang="ts">
    import { BookOpen, ExternalLink, FileText, Globe, Database } from '@lucide/svelte';
    import type { GLOFEvent } from '$lib/data/glofData';

    type Citation = {
        authors: string;
        title: string;
        journal: string;
        doi?: string;
        url?: string;
    };

    let citations: Citation[] = $state([]);
    let { events = [] as GLOFEvent[] } = $props();

    function normalizeDoi(doi: string | undefined): { doi?: string; url?: string } {
        if (!doi) return {};
        const trimmed = doi.trim();
        if (!trimmed) return {};
        if (/^https?:\/\//i.test(trimmed)) return { doi: trimmed.replace(/^https?:\/\//i, ''), url: trimmed };
        return { doi: trimmed, url: `https://doi.org/${trimmed}` };
    }

    function buildCitations(events: GLOFEvent[]): Citation[] {
        const seen = new Set<string>();
        const list: Citation[] = [];
        const norm = (s: string) => (s || '')
            .replace(/^"|"$/g, '')
            .replace(/[\s\u00A0]+/g, ' ')
            .replace(/[.;,:\s]+$/g, '')
            .trim()
            .toLowerCase();
        for (const e of events) {
            const authors = (e.Ref_scientific || '').trim();
            const title = (e as any).Ref_Title?.trim?.() || '';
            const journal = (e as any).Ref_Journal?.trim?.() || '';
            const doiRaw = (e as any).Ref_doi?.trim?.() || '';
            if (!authors && !title && !journal && !doiRaw) continue;
            // Deduplicate by Authors + Title only
            const key = `${norm(authors)}|${norm(title)}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const { doi, url } = normalizeDoi(doiRaw);
            list.push({ authors, title, journal, doi, url });
        }
        // Sort by authors then title
        list.sort((a, b) => (a.authors || '').localeCompare(b.authors || '') || (a.title || '').localeCompare(b.title || ''));
        return list;
    }

    $effect(() => {
        citations = buildCitations(events || []);
    });

    function getTypeIcon(type: string) {
		switch (type) {
			case 'Scientific Publication':
				return FileText;
			case 'Report':
				return BookOpen;
			case 'Historical Document':
				return Globe;
			case 'Database':
			case 'Dataset':
				return Database;
			default:
				return FileText;
		}
	}

    function getTypeColor(type: string): string {
		switch (type) {
			case 'Scientific Publication':
				return 'bg-blue-100 text-blue-800';
			case 'Report':
				return 'bg-green-100 text-green-800';
			case 'Historical Document':
				return 'bg-purple-100 text-purple-800';
			case 'Database':
				return 'bg-orange-100 text-orange-800';
			case 'Dataset':
				return 'bg-indigo-100 text-indigo-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	}
</script>

<div class="space-y-8">
    <!-- Scientific References (from database fields) -->
	<div class="bg-white rounded-xl border border-gray-200 shadow-sm">
		<div class="p-6">
			<div class="space-y-6">
				{#each citations as ref, i}
					<div class="flex items-center gap-2">
						<!-- <span class="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold text-white bg-blue-600 rounded-full">{i + 1}</span> -->
						<div class="border-l-4 border-blue-500 pl-4 py-2 flex-1">
							<div class="flex items-start justify-between">
								<div class="flex-1">
									<h4 class="text-base text-gray-900 mb-1">
										{#if ref.authors}<span class="font-semibold">{ref.authors}</span>. {/if}
										{#if ref.title}<span class="italic">{ref.title}</span>. {/if}
										{#if ref.journal}<span>{ref.journal}</span>. {/if}
										{#if ref.doi}
											<span class="text-gray-500">DOI: </span>
											{#if ref.url}
												<a href={ref.url} target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-700 underline">{ref.doi}</a>
											{:else}
												<span>{ref.doi}</span>
											{/if}
										{/if}
									</h4>
								</div>
								{#if ref.url}
									<a
										href={ref.url}
										target="_blank"
										rel="noopener noreferrer"
										class="ml-4 inline-flex items-center px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
									>
										<ExternalLink class="w-4 h-4 mr-1" />
										Open DOI
									</a>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>

    
</div>
