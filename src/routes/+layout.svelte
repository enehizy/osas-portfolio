<script lang="ts">
	import { onMount } from 'svelte';
	import { theme } from '#lib/theme.svelte.ts';
	import '../app.css';

	let { children } = $props();

	onMount(theme.sync);
</script>

<svelte:head>
	<title>Osamudiame Enehizena</title>
</svelte:head>

{@render children()}
