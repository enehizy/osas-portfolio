<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';

	/** "Show all (N)" / "Show less" toggle for a list that shows only its first `limit` items. */
	let {
		expanded = $bindable(false),
		total,
		limit,
		controls,
		sectionId,
		showAllLabel,
		showLessLabel
	}: {
		expanded?: boolean;
		total: number;
		limit: number;
		controls: string;
		sectionId: string;
		showAllLabel: string;
		showLessLabel: string;
	} = $props();

	function toggle() {
		expanded = !expanded;
		// When collapsing, jump back to the section so the reader doesn't lose their place.
		if (!expanded) document.getElementById(sectionId)?.scrollIntoView({ block: 'start' });
	}
</script>

{#if limit > 0 && total > limit}
	<div class="relative mt-8 flex items-center justify-center gap-4">
		<span class="h-px flex-1 bg-gradient-to-r from-transparent to-line-strong" aria-hidden="true"
		></span>
		<button
			onclick={toggle}
			class="btn btn-ghost"
			aria-expanded={expanded}
			aria-controls={controls}
		>
			{expanded ? showLessLabel : `${showAllLabel} (${total})`}
			<ChevronDown
				class="h-4 w-4 transition-transform duration-300 {expanded ? 'rotate-180' : ''}"
			/>
		</button>
		<span class="h-px flex-1 bg-gradient-to-l from-transparent to-line-strong" aria-hidden="true"
		></span>
	</div>
{/if}
