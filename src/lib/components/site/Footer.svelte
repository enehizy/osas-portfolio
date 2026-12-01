<script lang="ts">
	import { ArrowUp } from '@lucide/svelte';
	import { content } from '#lib/content.svelte.ts';
</script>

<footer class="border-t border-line">
	<div
		class="mono container flex flex-col items-center justify-between gap-4 py-8 text-xs tracking-wider text-muted-foreground sm:flex-row"
	>
		<p>{content.site.footerText}</p>
		<a href="#top" class="icon-btn" aria-label="Back to top" title="Back to top">
			<ArrowUp class="h-4 w-4" />
		</a>
	</div>
</footer>
