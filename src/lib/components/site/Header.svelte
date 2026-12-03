<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { FileText, Mail, Menu, Moon, Sun, X, X as Twitter } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content, homeSections } from '#lib/content.svelte.ts';
	import { theme } from '#lib/theme.svelte.ts';

	const site = $derived(content.site);

	// Section links: they jump within the home page, or back to it from the CV page.
	const sections = $derived(homeSections());
	const onHome = $derived(page.url.pathname === resolve('/'));

	// Highlight the section in the middle band of the screen while scrolling the home page.
	let current = $state('');
	onMount(() => {
		if (!onHome) return;
		const seen: Record<string, boolean> = {};
		const observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) seen[e.target.id] = e.isIntersecting;
				current = sections.find((s) => seen[s.id])?.id ?? '';
			},
			{ rootMargin: '-35% 0px -60% 0px' }
		);
		for (const s of sections) {
			const el = document.getElementById(s.id);
			if (el) observer.observe(el);
		}
		return () => observer.disconnect();
	});

	// The menu on smaller screens.
	let open = $state(false);
	let menuButton = $state<HTMLButtonElement>();
	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			open = false;
			menuButton?.focus();
		}
	}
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
				<span class="sm:hidden">{site.siteName.split(' ')[0]}</span>
				<span class="hidden sm:inline">{site.siteName}</span>
			</span>
		</a>

		{#if sections.length}
			<nav class="hidden items-center xl:flex" aria-label="Sections">
				{#each sections as s (s.id)}
					<a
						href="{resolve('/')}#{s.id}"
						class="mono relative flex h-10 items-center gap-2 px-3 text-xs tracking-[0.16em] uppercase transition-colors {current ===
						s.id
							? 'text-foreground'
							: 'text-muted-foreground hover:text-foreground'}"
						aria-current={current === s.id ? 'location' : undefined}
					>
						{s.label}
						<span
							class="absolute inset-x-3 -bottom-[13px] h-[2px] origin-left bg-accent transition-transform duration-300 {current ===
							s.id
								? 'scale-x-100'
								: 'scale-x-0'}"
							aria-hidden="true"
						></span>
					</a>
				{/each}
			</nav>
		{/if}

		<nav class="flex items-center gap-2" aria-label="Links">
			{#if content.cv.file}
				<a
					href={resolve('/cv')}
					class="mono mr-1 hidden h-10 items-center gap-2 border border-accent/60 px-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase transition-colors hover:bg-accent hover:text-accent-foreground sm:inline-flex"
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
				<a
					href="mailto:{site.email}"
					class="icon-btn hidden sm:inline-grid"
					title="E-mail"
					aria-label="E-mail"
				>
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
			{#if sections.length}
				<button
					bind:this={menuButton}
					onclick={() => (open = !open)}
					class="icon-btn xl:hidden"
					aria-label="Sections"
					aria-expanded={open}
					aria-controls="section-menu"
				>
					{#if open}
						<X class="h-[18px] w-[18px]" />
					{:else}
						<Menu class="h-[18px] w-[18px]" />
					{/if}
				</button>
			{/if}
		</nav>
	</div>

	{#if open}
		<!-- The menu floats over the page instead of pushing it down; tapping outside closes it. -->
		<button
			class="fixed inset-x-0 top-16 bottom-0 cursor-default bg-black/50 backdrop-blur-[2px] xl:hidden"
			onclick={() => (open = false)}
			aria-label="Close menu"
			tabindex="-1"
		></button>
		<nav
			id="section-menu"
			class="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-line bg-panel-solid shadow-[0_24px_48px_-12px_rgb(0_0_0/0.6)] xl:hidden"
			aria-label="Sections"
		>
			<ul class="container grid grid-cols-1 py-2 sm:grid-cols-2">
				{#each sections as s (s.id)}
					<li>
						<a
							href="{resolve('/')}#{s.id}"
							onclick={() => (open = false)}
							class="mono flex min-h-12 items-center gap-3 border-b border-line text-sm tracking-[0.16em] uppercase {current ===
							s.id
								? 'text-accent'
								: 'text-foreground hover:text-signal'}"
							aria-current={current === s.id ? 'location' : undefined}
						>
							{s.label}
						</a>
					</li>
				{/each}
			</ul>
			<!-- On phones the CV and contact links live here instead of the top bar -->
			<div class="container flex flex-wrap gap-2 pt-2 pb-4 sm:hidden">
				{#if content.cv.file}
					<a
						href={resolve('/cv')}
						onclick={() => (open = false)}
						class="mono mr-auto inline-flex h-10 items-center gap-2 border border-accent/60 px-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase"
					>
						<FileText class="h-4 w-4" />
						{content.cv.navLabel}
					</a>
				{/if}
				{#if site.email}
					<a href="mailto:{site.email}" class="icon-btn" aria-label="E-mail">
						<Mail class="h-[18px] w-[18px]" />
					</a>
				{/if}
				{#if site.githubUrl}
					<a
						href={site.githubUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="icon-btn"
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
						class="icon-btn"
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
						class="icon-btn"
						aria-label="LinkedIn"
					>
						<Linkedin class="h-[18px] w-[18px]" />
					</a>
				{/if}
			</div>
		</nav>
	{/if}
</header>

<svelte:window onkeydown={onKey} />
