<script lang="ts">
	let { children } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div
	class="flex min-h-screen flex-col bg-background text-foreground dark:bg-slate-950 dark:text-white"
>
	<header class="border-b border-foreground dark:border-slate-700">
		<div class="container flex items-center gap-2 py-5">
			<span class="nav-bullet dark:bg-white"></span>
			<span class="text-sm font-bold tracking-widest uppercase">Content manager</span>
		</div>
	</header>
	<main class="container flex flex-1 items-start justify-center py-12 md:py-20">
		<div class="w-full max-w-xl">
			{@render children()}
		</div>
	</main>
</div>
