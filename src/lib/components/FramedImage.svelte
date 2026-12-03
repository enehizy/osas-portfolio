<script lang="ts">
	import type { Framing } from '#lib/content.svelte.ts';

	/** An image cropped by the CMS "photo framing" field (focal point + zoom). */
	let {
		src,
		alt,
		framing,
		class: className = '',
		priority = false
	}: {
		src: string;
		alt: string;
		framing: Framing;
		class?: string;
		/** The first thing on screen (the hero photo): fetch it straight away instead of lazily. */
		priority?: boolean;
	} = $props();
</script>

<div class="overflow-hidden {className}">
	<img
		{src}
		{alt}
		loading={priority ? 'eager' : 'lazy'}
		fetchpriority={priority ? 'high' : 'auto'}
		decoding="async"
		class="h-full w-full object-cover"
		style:object-position="{framing.x}% {framing.y}%"
		style:transform={framing.zoom === 100 ? undefined : `scale(${framing.zoom / 100})`}
		style:transform-origin="{framing.x}% {framing.y}%"
	/>
</div>
