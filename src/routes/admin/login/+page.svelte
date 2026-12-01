<script lang="ts">
	import { resolve } from '$app/paths';
	import { KeyRound } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { browserSupportsWebAuthn, signInWithPasskey } from '#lib/admin/passkey.ts';
	import * as ui from '#lib/admin/styles.ts';

	let { data } = $props();
	let busy = $state(false);
	let error = $state('');
	let supported = $state(true);

	onMount(() => (supported = browserSupportsWebAuthn()));

	async function signIn() {
		busy = true;
		error = '';
		try {
			await signInWithPasskey();
			// Full page load: /admin is a server-rendered page, not a SvelteKit route
			location.assign('/admin');
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Sign in · Content manager</title></svelte:head>

<div class={ui.card}>
	<h1 class={ui.heading}>Sign in</h1>
	{#if !data.enabled}
		<p class={ui.muted}>
			Sign-in isn't switched on yet. The site owner needs to finish the setup described in the
			README.
		</p>
	{:else}
		<p class="mb-8 {ui.muted}">Use the passkey on this device (Face ID, fingerprint or PIN).</p>
		<button class={ui.button} onclick={signIn} disabled={busy || !supported}>
			<KeyRound class="h-5 w-5" />
			{busy ? 'Waiting for your passkey…' : 'Sign in with passkey'}
		</button>
		{#if !supported}
			<p class={ui.errorBox}>
				This browser doesn't support passkeys. Please use an up-to-date Safari, Chrome, Edge or
				Firefox.
			</p>
		{/if}
		{#if error}<p class={ui.errorBox} role="alert">{error}</p>{/if}
		{#if data.needsSetup}
			<p class="mt-8 text-sm {ui.muted}">
				First time here? <a class="underline" href={resolve('/admin/setup')}>
					Set up the owner account
				</a>.
			</p>
		{/if}
	{/if}
</div>
