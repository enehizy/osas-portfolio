<script lang="ts">
	import { resolve } from '$app/paths';
	import { KeyRound } from '@lucide/svelte';
	import { createPasskey } from '#lib/admin/passkey.ts';
	import * as ui from '#lib/admin/styles.ts';

	let { data } = $props();
	let name = $state('');
	let code = $state('');
	let busy = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = '';
		try {
			await createPasskey({ mode: 'setup', name, code });
			location.assign('/admin');
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Set up · Content manager</title></svelte:head>

<div class={ui.card}>
	<h1 class={ui.heading}>Set up the content manager</h1>
	{#if !data.enabled}
		<p class={ui.muted}>
			Add the environment variables from the README (ADMIN_SETUP_CODE, GITHUB_APP_ID and
			GITHUB_APP_PRIVATE_KEY), redeploy, then come back here.
		</p>
	{:else if data.setupDone}
		<p class="mb-8 {ui.muted}">Setup is already done. Sign in, or ask the owner for an invite.</p>
		<a class={ui.button} href={resolve('/admin/login')}>Go to sign in</a>
	{:else}
		<p class="mb-8 {ui.muted}">
			You'll be the owner: you can invite and remove editors. You'll create a passkey on this
			device, so there's no password to remember.
		</p>
		<form onsubmit={submit} class="space-y-6">
			<div>
				<label class={ui.label} for="name">Your name</label>
				<input
					class={ui.input}
					id="name"
					bind:value={name}
					required
					maxlength="60"
					autocomplete="name"
				/>
			</div>
			<div>
				<label class={ui.label} for="code">Setup code</label>
				<input
					class={ui.input}
					id="code"
					type="password"
					bind:value={code}
					required
					autocomplete="off"
				/>
				<p class="mt-2 text-sm {ui.muted}">The ADMIN_SETUP_CODE value from your host's settings.</p>
			</div>
			<button class={ui.button} disabled={busy}>
				<KeyRound class="h-5 w-5" />
				{busy ? 'Waiting for your passkey…' : 'Create passkey and finish'}
			</button>
		</form>
		{#if error}<p class={ui.errorBox} role="alert">{error}</p>{/if}
	{/if}
</div>
