<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft } from '@lucide/svelte';
	import { decode } from '#lib/actions.ts';
	import { content } from '#lib/content.svelte.ts';

	let { status = 404, errorMessage = '' }: { status?: number; errorMessage?: string } = $props();

	const page = $derived(content.notFound);
</script>

<main class="grid min-h-screen place-items-center px-4 py-16">
	<div
		class="hud-panel hud-corners w-full max-w-xl p-8 text-center md:p-12"
		style="--corner: var(--danger)"
	>
		<p class="kicker mb-4 !text-danger" aria-hidden="true">ERR // {status}</p>
		<p
			class="mono text-glow text-8xl leading-none font-bold text-accent md:text-9xl"
			aria-hidden="true"
			use:decode={String(status)}
		>
			{status}
		</p>
		<h1 class="mt-8 text-3xl font-bold md:text-4xl">
			{status === 404 ? page.heading : 'Something went wrong'}
		</h1>
		<p class="mt-4 leading-relaxed whitespace-pre-line text-muted-foreground">
			{status === 404 ? page.message : errorMessage}
		</p>
		<a href={resolve('/')} class="btn btn-primary mt-10">
			<ArrowLeft class="h-4 w-4" />
			{page.buttonLabel}
		</a>
	</div>
</main>
