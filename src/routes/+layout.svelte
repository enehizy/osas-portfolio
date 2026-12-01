<script lang="ts">
	import '@fontsource/chakra-petch/400.css';
	import '@fontsource/chakra-petch/500.css';
	import '@fontsource/chakra-petch/600.css';
	import '@fontsource/chakra-petch/700.css';
	import '@fontsource-variable/jetbrains-mono';
	import { onMount } from 'svelte';
	import Backdrop from '#lib/components/site/Backdrop.svelte';
	import { theme } from '#lib/theme.svelte.ts';
	import '../app.css';

	let { children } = $props();

	onMount(theme.sync);
</script>

<Backdrop />
{@render children()}
