<script lang="ts">
	import { resolve } from '$app/paths';
	import { FileText, Mail, Moon, Sun, X as Twitter } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content } from '#lib/content.svelte.ts';
	import { theme } from '#lib/theme.svelte.ts';

	const site = $derived(content.site);
	const home = $derived(content.home);

	// Live UTC clock, client-only (avoids a server/client mismatch).
	let clock = $state('');
	onMount(() => {
		const update = () => (clock = new Date().toISOString().slice(11, 19));
		update();
		const id = setInterval(update, 1000);
		return () => clearInterval(id);
	});
</script>

<header
	id="top"
	class="sticky top-0 z-40 border-b border-line bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/55"
>
	<div class="container flex h-16 items-center justify-between gap-4">
		<a href={resolve('/')} class="group flex min-w-0 items-center gap-3">
			<svg
				class="h-7 w-7 shrink-0 text-accent transition-transform duration-500 group-hover:rotate-90"
				viewBox="0 0 32 32"
				fill="none"
				aria-hidden="true"
			>
				<path d="M16 2 29 9.5v13L16 30 3 22.5v-13L16 2Z" stroke="currentColor" stroke-width="2" />
				<path d="M16 9 23 13v6l-7 4-7-4v-6l7-4Z" fill="currentColor" opacity=".9" />
			</svg>
			<span class="mono truncate text-xs font-semibold tracking-[0.2em] uppercase sm:text-sm">
				{site.siteName}
			</span>
		</a>

		<div class="mono hidden items-center gap-6 text-xs text-muted-foreground lg:flex">
			{#if home.statusLabel}
				<span class="flex items-center gap-2.5 tracking-[0.18em] uppercase">
					<span class="status-dot"></span>{home.statusLabel}
				</span>
			{/if}
			<span class="tabular-nums" aria-hidden="true">UTC {clock || '--:--:--'}</span>
		</div>

		<nav class="flex items-center gap-2" aria-label="Links">
			{#if content.cv.file}
				<a
					href={resolve('/cv')}
					class="mono mr-1 inline-flex h-10 items-center gap-2 border border-accent/60 px-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase transition-colors hover:bg-accent hover:text-accent-foreground"
				>
					<FileText class="h-4 w-4" />
					{content.cv.navLabel}
				</a>
			{/if}
			{#if site.githubUrl}
				<a
					href={site.githubUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="icon-btn hidden sm:inline-grid"
					title="GitHub"
					aria-label="GitHub"
				>
					<Github class="h-[18px] w-[18px]" />
				</a>
			{/if}
			{#if site.twitterUrl}
				<a
					href={site.twitterUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="icon-btn hidden sm:inline-grid"
					title="X / Twitter"
					aria-label="X / Twitter"
				>
					<Twitter class="h-[18px] w-[18px]" />
				</a>
			{/if}
			{#if site.linkedinUrl}
				<a
					href={site.linkedinUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="icon-btn hidden sm:inline-grid"
					title="LinkedIn"
					aria-label="LinkedIn"
				>
					<Linkedin class="h-[18px] w-[18px]" />
				</a>
			{/if}
			{#if site.email}
				<a href="mailto:{site.email}" class="icon-btn" title="E-mail" aria-label="E-mail">
					<Mail class="h-[18px] w-[18px]" />
				</a>
			{/if}
			<button
				onclick={theme.toggle}
				class="icon-btn"
				title="Switch light/dark"
				aria-label="Switch to {theme.current === 'light' ? 'dark' : 'light'} mode"
			>
				{#if theme.current === 'light'}
					<Moon class="h-[18px] w-[18px]" />
				{:else}
					<Sun class="h-[18px] w-[18px]" />
				{/if}
			</button>
		</nav>
	</div>
</header>
