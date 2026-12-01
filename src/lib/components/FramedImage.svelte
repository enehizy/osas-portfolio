<script lang="ts">
	import type { Framing } from '#lib/content.svelte.ts';

	/** An image cropped by the CMS "photo framing" field (focal point + zoom). */
	let {
		src,
		alt,
		framing,
		class: className = ''
	}: { src: string; alt: string; framing: Framing; class?: string } = $props();
</script>

<div class="overflow-hidden {className}">
	<img
		{src}
		{alt}
		class="h-full w-full object-cover"
		style:object-position="{framing.x}% {framing.y}%"
		style:transform={framing.zoom === 100 ? undefined : `scale(${framing.zoom / 100})`}
		style:transform-origin="{framing.x}% {framing.y}%"
	/>
</div>
