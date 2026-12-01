<script lang="ts">
	import Footer from '#lib/components/site/Footer.svelte';
	import Header from '#lib/components/site/Header.svelte';
	import HomePage from '#lib/components/site/HomePage.svelte';
	import { content } from '#lib/content.svelte.ts';
</script>

<svelte:head>
	<title>{content.site.pageTitle}</title>
	{#if content.home.heroIntro}<meta name="description" content={content.home.heroIntro} />{/if}
</svelte:head>

<Header />
<main>
	<HomePage />
</main>
<Footer />
