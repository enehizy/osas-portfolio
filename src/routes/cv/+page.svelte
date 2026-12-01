<script lang="ts">
	import CvPage from '#lib/components/site/CvPage.svelte';
	import Footer from '#lib/components/site/Footer.svelte';
	import Header from '#lib/components/site/Header.svelte';
	import { content } from '#lib/content.svelte.ts';
</script>

<svelte:head>
	<title>{content.cv.heading} · {content.site.pageTitle}</title>
	{#if content.cv.intro}<meta name="description" content={content.cv.intro} />{/if}
</svelte:head>

<Header />
<main>
	<CvPage />
</main>
<Footer />
