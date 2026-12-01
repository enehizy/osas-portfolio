<script lang="ts">
	let { children } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="border-b border-line bg-background/70 backdrop-blur-md">
		<div class="container flex h-16 items-center gap-3">
			<svg class="h-6 w-6 text-accent" viewBox="0 0 32 32" fill="none" aria-hidden="true">
				<path d="M16 2 29 9.5v13L16 30 3 22.5v-13L16 2Z" stroke="currentColor" stroke-width="2" />
				<path d="M16 9 23 13v6l-7 4-7-4v-6l7-4Z" fill="currentColor" opacity=".9" />
			</svg>
			<span class="mono text-xs font-semibold tracking-[0.2em] uppercase">Content manager</span>
		</div>
	</header>
	<main class="container flex flex-1 items-start justify-center py-12 md:py-20">
		<div class="w-full max-w-xl">
			{@render children()}
		</div>
	</main>
</div>
