<script lang="ts">
	import { content } from '#lib/content.svelte.ts';
</script>

{#if content.site.footerText}
	<footer
		class="border-t border-foreground py-8 text-center text-muted-foreground dark:border-slate-700"
	>
		<p class="text-sm">{content.site.footerText}</p>
	</footer>
{/if}
