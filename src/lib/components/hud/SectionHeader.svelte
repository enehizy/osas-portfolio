<script lang="ts">
	import type { Snippet } from 'svelte';
	import { reveal } from '#lib/actions.ts';

	let {
		index,
		title,
		accent = '',
		progress,
		meta
	}: {
		index: number;
		title: string;
		accent?: string;
		/** 0 to 1: grows the orange bar on the ruler across the full width. */
		progress?: number;
		meta?: Snippet;
	} = $props();
</script>

<div class="mb-10 md:mb-14" use:reveal>
	<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		<div class="min-w-0">
			<p class="kicker flex items-center gap-3">
				<span aria-hidden="true">//</span>
				<span>{String(index).padStart(2, '0')}</span>
				{#if accent}<span class="jp text-accent normal-case">{accent}</span>{/if}
			</p>
			<h2 class="mt-3 text-4xl leading-none font-bold uppercase sm:text-5xl md:text-6xl">
				{title}
			</h2>
		</div>
		{#if meta}<div class="min-w-0 pb-1">{@render meta()}</div>{/if}
	</div>
	<!-- ruler -->
	<div class="relative mt-6 h-2 border-b border-line" aria-hidden="true">
		<span
			class="absolute bottom-[-1px] left-0 h-[2px] w-24 bg-accent"
			class:grow={progress !== undefined}
			style:width={progress !== undefined
				? `calc(6rem + (100% - 6rem) * ${Math.min(1, Math.max(0, progress))})`
				: undefined}
		></span>
		<span
			class="absolute inset-x-0 bottom-0 h-2 bg-[repeating-linear-gradient(90deg,var(--line-strong)_0_1px,transparent_1px_24px)] opacity-60"
		></span>
	</div>
</div>

<style>
	.grow {
		box-shadow: 0 0 12px var(--glow);
		transition: width 0.35s ease-out;
	}
</style>
