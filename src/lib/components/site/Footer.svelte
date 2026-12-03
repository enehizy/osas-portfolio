<script lang="ts">
	import { ArrowUp } from '@lucide/svelte';
	import { content } from '#lib/content.svelte.ts';

	// "#top" is the sticky header, which always counts as already in view, so following the
	// link alone doesn't move the page. Scroll the window itself, then put focus back at the
	// start of the page for keyboard users.
	function toTop(e: MouseEvent) {
		e.preventDefault();
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
		document.getElementById('top')?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
	}
</script>

<footer class="border-t border-line">
	<div
		class="mono container flex flex-col items-center justify-between gap-4 py-8 text-xs tracking-wider text-muted-foreground sm:flex-row"
	>
		<p class="text-center sm:text-left">{content.site.footerText}</p>
		<a href="#top" onclick={toTop} class="icon-btn" aria-label="Back to top" title="Back to top">
			<ArrowUp class="h-4 w-4" />
		</a>
	</div>
</footer>
