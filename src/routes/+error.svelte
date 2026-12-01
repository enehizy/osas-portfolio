<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { CircleAlert, House } from '@lucide/svelte';
</script>

<svelte:head>
	<title>{page.status} · Osamudiame Enehizena</title>
</svelte:head>

<div
	class="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100"
>
	<div class="mx-4 w-full max-w-lg bg-white/80 py-8 text-center shadow-lg backdrop-blur-sm">
		<div class="mb-6 flex justify-center">
			<div class="relative">
				<div class="absolute inset-0 animate-pulse rounded-full bg-red-100"></div>
				<CircleAlert class="relative h-16 w-16 text-red-500" />
			</div>
		</div>

		<h1 class="mb-2 text-4xl font-bold text-slate-900">{page.status}</h1>

		<h2 class="mb-4 text-xl font-semibold text-slate-700">
			{page.status === 404 ? 'Page Not Found' : 'Something went wrong'}
		</h2>

		<p class="mb-8 leading-relaxed text-slate-600">
			{#if page.status === 404}
				Sorry, the page you are looking for doesn't exist.
				<br />
				It may have been moved or deleted.
			{:else}
				{page.error?.message}
			{/if}
		</p>

		<a
			href={resolve('/')}
			class="inline-flex items-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white shadow-md transition-all duration-200 hover:bg-blue-700 hover:shadow-lg"
		>
			<House class="mr-2 h-4 w-4" />
			Go Home
		</a>
	</div>
</div>
