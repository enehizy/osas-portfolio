<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { ArrowLeft, Copy, KeyRound, Smartphone, UserMinus, UserPlus } from '@lucide/svelte';
	import { createPasskey } from '#lib/admin/passkey.ts';
	import * as ui from '#lib/admin/styles.ts';

	let { data, form } = $props();
	const isOwner = $derived(data.me.role === 'owner');

	let deviceBusy = $state(false);
	let deviceMessage = $state('');
	let deviceError = $state('');
	let copied = $state(false);

	const date = (iso: string) =>
		new Date(iso).toLocaleDateString(undefined, {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	const dateTime = (iso: string) =>
		new Date(iso).toLocaleString(undefined, {
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});

	async function addDevice() {
		deviceBusy = true;
		deviceMessage = deviceError = '';
		try {
			await createPasskey({ mode: 'device' });
			deviceMessage = 'This device is added. You can now sign in with it too.';
			await invalidateAll();
		} catch (e) {
			deviceError = (e as Error).message;
		} finally {
			deviceBusy = false;
		}
	}

	async function copy(text: string) {
		await navigator.clipboard.writeText(text);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head><title>Team · Content manager</title></svelte:head>

<a
	href="/admin"
	data-sveltekit-reload
	class="mb-6 inline-flex items-center gap-2 text-sm font-bold tracking-widest uppercase hover:opacity-70"
>
	<ArrowLeft class="h-4 w-4" /> Back to editing
</a>

<div class="space-y-8">
	<section class={ui.card}>
		<h1 class={ui.heading}>Team</h1>
		<p class="mb-6 {ui.muted}">People who can edit this website.</p>
		<ul
			class="divide-y divide-foreground border-y border-foreground dark:divide-slate-700 dark:border-slate-700"
		>
			{#each data.members as member (member.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 py-4">
					<div>
						<p class="font-bold">
							{member.name}
							{#if member.id === data.me.id}<span class={ui.muted}>(you)</span>{/if}
						</p>
						<p class="text-sm {ui.muted}">
							{member.role === 'owner' ? 'Owner' : 'Editor'} · {member.devices}
							{member.devices === 1 ? 'device' : 'devices'} · last used {date(member.lastUsedAt)}
						</p>
					</div>
					{#if isOwner && member.role !== 'owner'}
						<form
							method="POST"
							action="?/remove"
							use:enhance={({ cancel }) => {
								if (!confirm(`Remove ${member.name}? They'll be signed out straight away.`))
									cancel();
							}}
						>
							<input type="hidden" name="id" value={member.id} />
							<button class={ui.buttonOutline}><UserMinus class="h-4 w-4" /> Remove</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>

		<div class="mt-6">
			<button class={ui.buttonOutline} onclick={addDevice} disabled={deviceBusy}>
				<Smartphone class="h-4 w-4" />
				{deviceBusy ? 'Waiting for your passkey…' : 'Add this device'}
			</button>
			<p class="mt-2 text-sm {ui.muted}">
				Create a passkey on this phone or computer so you can sign in here too.
			</p>
			{#if deviceMessage}<p class={ui.successBox}>{deviceMessage}</p>{/if}
			{#if deviceError}<p class={ui.errorBox} role="alert">{deviceError}</p>{/if}
		</div>
	</section>

	{#if isOwner}
		<section class={ui.card}>
			<h2 class="mb-3 text-2xl font-black">Invite someone</h2>
			<p class="mb-6 {ui.muted}">
				You'll get a link to send them. It works once and expires after 24 hours.
			</p>
			<form method="POST" action="?/invite" use:enhance class="flex flex-col gap-3 sm:flex-row">
				<label class="sr-only" for="invite-name">Their name</label>
				<input
					class={ui.input}
					id="invite-name"
					name="name"
					placeholder="Their name"
					required
					maxlength="60"
				/>
				<button class="{ui.buttonOutline} shrink-0 py-3">
					<UserPlus class="h-4 w-4" /> Create link
				</button>
			</form>

			{#if form && 'inviteLink' in form && form.inviteLink}
				<div class={ui.successBox}>
					<p class="mb-2 font-bold">Send this link to {form.invitedName}:</p>
					<div class="flex items-center gap-2">
						<input
							class="{ui.input} py-2 text-sm"
							readonly
							value={form.inviteLink}
							onfocus={(e) => e.currentTarget.select()}
						/>
						<button class={ui.buttonOutline} onclick={() => copy(form.inviteLink)} type="button">
							<Copy class="h-4 w-4" />
							{copied ? 'Copied' : 'Copy'}
						</button>
					</div>
					<p class="mt-2">
						Copy it now: for security, the link isn't stored and can't be shown again.
					</p>
				</div>
			{/if}

			{#if data.invites.length}
				<h3 class="mt-8 mb-2 text-xs font-bold tracking-widest uppercase">Open invites</h3>
				<ul
					class="divide-y divide-foreground border-y border-foreground dark:divide-slate-700 dark:border-slate-700"
				>
					{#each data.invites as invite (invite.id)}
						<li class="flex flex-wrap items-center justify-between gap-3 py-3">
							<p class="text-sm">
								<span class="font-bold">{invite.name}</span>
								<span class={ui.muted}>· expires {dateTime(invite.expiresAt)}</span>
							</p>
							<form method="POST" action="?/cancel" use:enhance>
								<input type="hidden" name="id" value={invite.id} />
								<button class={ui.buttonOutline}>Cancel</button>
							</form>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}

	{#if form && 'error' in form && form.error}<p class={ui.errorBox} role="alert">
			{form.error}
		</p>{/if}
	{#if form && 'message' in form && form.message}<p class={ui.successBox}>{form.message}</p>{/if}

	<p class="text-center text-sm">
		<a href="/admin/logout" data-sveltekit-reload class="inline-flex items-center gap-2 underline">
			<KeyRound class="h-4 w-4" /> Sign out
		</a>
	</p>
</div>
