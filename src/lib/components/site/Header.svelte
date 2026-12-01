<script lang="ts">
	import { Mail, Moon, Sun, X as Twitter } from '@lucide/svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content } from '#lib/content.svelte.ts';
	import { theme } from '#lib/theme.svelte.ts';

	const site = $derived(content.site);
	const navLink =
		'text-foreground transition-opacity duration-300 hover:opacity-70 dark:text-white';
</script>

<nav class="border-b border-foreground dark:border-slate-700">
	<div class="container flex items-center justify-between py-6">
		<div class="flex items-center gap-2">
			<span class="nav-bullet"></span>
			<span class="text-sm font-bold tracking-widest uppercase">{site.siteName}</span>
		</div>
		<div class="flex items-center gap-4">
			{#if site.githubUrl}
				<a
					href={site.githubUrl}
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="GitHub"
				>
					<Github class="h-5 w-5" />
				</a>
			{/if}
			{#if site.twitterUrl}
				<a
					href={site.twitterUrl}
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="Twitter"
				>
					<Twitter class="h-5 w-5" />
				</a>
			{/if}
			{#if site.linkedinUrl}
				<a
					href={site.linkedinUrl}
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="LinkedIn"
				>
					<Linkedin class="h-5 w-5" />
				</a>
			{/if}
			{#if site.email}
				<a href="mailto:{site.email}" class={navLink} title="Email">
					<Mail class="h-5 w-5" />
				</a>
			{/if}
			<button onclick={theme.toggle} class="ml-2 {navLink}" title="Toggle theme">
				{#if theme.current === 'light'}
					<Moon class="h-5 w-5" />
				{:else}
					<Sun class="h-5 w-5" />
				{/if}
			</button>
		</div>
	</div>
</nav>
