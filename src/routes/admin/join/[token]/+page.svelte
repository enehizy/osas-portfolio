<script lang="ts">
	import { page } from '$app/state';
	import { KeyRound } from '@lucide/svelte';
	import { createPasskey } from '#lib/admin/passkey.ts';
	import * as ui from '#lib/admin/styles.ts';

	let { data } = $props();
	let busy = $state(false);
	let error = $state('');

	async function join() {
		busy = true;
		error = '';
		try {
			await createPasskey({ mode: 'join', token: page.params.token ?? '' });
			location.assign('/admin');
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Join · Content manager</title></svelte:head>

<div class={ui.card}>
	{#if !data.invite}
		<h1 class={ui.heading}>Invite not valid</h1>
		<p class={ui.muted}>
			This invite link has already been used or has expired (links last 24 hours). Ask the site
			owner for a new one.
		</p>
	{:else}
		<h1 class={ui.heading}>Welcome, {data.invite.name}</h1>
		<p class="mb-8 {ui.muted}">
			You've been invited to edit this website. Create a passkey on this device to join: you'll use
			Face ID, your fingerprint or your device PIN to sign in. No password needed.
		</p>
		<button class={ui.button} onclick={join} disabled={busy}>
			<KeyRound class="h-5 w-5" />
			{busy ? 'Waiting for your passkey…' : 'Create passkey and join'}
		</button>
		{#if error}<p class={ui.errorBox} role="alert">{error}</p>{/if}
	{/if}
</div>
