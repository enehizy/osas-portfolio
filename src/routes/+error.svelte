<script lang="ts">
	import { page } from '$app/state';
	import NotFoundPage from '#lib/components/site/NotFoundPage.svelte';
	import { content } from '#lib/content.svelte.ts';
</script>

<svelte:head>
	<title>{page.status} · {content.site.pageTitle}</title>
</svelte:head>

<NotFoundPage status={page.status} errorMessage={page.error?.message} />
