<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Footer from '#lib/components/site/Footer.svelte';
	import Header from '#lib/components/site/Header.svelte';
	import HomePage from '#lib/components/site/HomePage.svelte';
	import NotFoundPage from '#lib/components/site/NotFoundPage.svelte';
	import { applyPreview } from '#lib/content.svelte.ts';
	import { scrollToChange } from '#lib/admin/preview.ts';

	let { data } = $props();
	let focusProjectId = $state<string>();

	onMount(() => {
		let previous: unknown;

		const onMessage = async (event: MessageEvent) => {
			if (event.origin !== location.origin) return;
			const message = event.data as {
				type?: string;
				slug?: string;
				data?: unknown;
				theme?: string;
			};
			if (message?.type !== 'smw-preview-draft') return;

			applyPreview(data.key, message.slug ?? '', message.data);
			document.documentElement.classList.toggle('dark', message.theme === 'dark');
			if (data.key === 'projects') focusProjectId = message.slug || '__draft__';

			await tick();
			requestAnimationFrame(() => scrollToChange(previous, message.data));
			previous = message.data;
		};

		// The preview is for looking only: no navigating away, no submitting forms.
		const stopClick = (e: Event) => {
			if ((e.target as Element | null)?.closest?.('a')) e.preventDefault();
		};
		const stopSubmit = (e: Event) => e.preventDefault();

		window.addEventListener('message', onMessage);
		document.addEventListener('click', stopClick, true);
		document.addEventListener('submit', stopSubmit, true);
		window.parent?.postMessage({ type: 'smw-preview-ready' }, location.origin);

		return () => {
			window.removeEventListener('message', onMessage);
			document.removeEventListener('click', stopClick, true);
			document.removeEventListener('submit', stopSubmit, true);
		};
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if data.key === 'not-found'}
	<NotFoundPage />
{:else}
	<div class="min-h-screen bg-background text-foreground dark:bg-slate-950 dark:text-white">
		<Header />
		<HomePage {focusProjectId} />
		<Footer />
	</div>
{/if}
