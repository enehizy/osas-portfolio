<script lang="ts">
	import Footer from '#lib/components/site/Footer.svelte';
	import Header from '#lib/components/site/Header.svelte';
	import HomePage from '#lib/components/site/HomePage.svelte';
	import { content } from '#lib/content.svelte.ts';
</script>

<svelte:head>
	<title>{content.site.pageTitle}</title>
</svelte:head>

<div class="min-h-screen bg-background text-foreground dark:bg-slate-950 dark:text-white">
	<Header />
	<HomePage />
	<Footer />
</div>
