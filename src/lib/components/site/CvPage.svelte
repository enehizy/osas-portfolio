<script lang="ts">
	import { Download, ExternalLink, FileText } from '@lucide/svelte';
	import { reveal } from '#lib/actions.ts';
	import { content } from '#lib/content.svelte.ts';

	const cv = $derived(content.cv);
	const fileName = $derived(cv.file.split('/').pop()?.split('?')[0] ?? 'cv.pdf');
	const updated = $derived(
		cv.updated
			? new Date(`${cv.updated}T00:00:00Z`).toLocaleDateString('en-GB', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
					timeZone: 'UTC'
				})
			: ''
	);
</script>

<section class="py-14 md:py-20">
	<div class="container">
		<div
			class="mb-10 flex flex-col gap-8 md:mb-12 lg:flex-row lg:items-end lg:justify-between"
			use:reveal
		>
			<div class="max-w-2xl">
				<p class="kicker mb-4 flex items-center gap-3">
					<span class="inline-block h-px w-10 bg-signal" aria-hidden="true"></span>
					{cv.navLabel}
				</p>
				<h1 class="text-glow text-4xl leading-tight font-bold sm:text-5xl md:text-6xl">
					{cv.heading}
				</h1>
				{#if cv.intro}
					<p class="mt-5 text-lg leading-relaxed text-muted-foreground">{cv.intro}</p>
				{/if}
				{#if updated}
					<p
						class="mono mt-5 flex items-center gap-2.5 text-xs tracking-[0.18em] text-muted-foreground uppercase"
					>
						<span class="status-dot"></span>
						{cv.updatedLabel}: <time datetime={cv.updated} class="text-foreground">{updated}</time>
					</p>
				{/if}
			</div>
			{#if cv.file}
				<div class="flex flex-wrap gap-3">
					<a href={cv.file} download={fileName} class="btn btn-primary">
						<Download class="h-4 w-4" />
						{cv.downloadLabel}
					</a>
					<a href={cv.file} target="_blank" rel="noopener noreferrer" class="btn btn-ghost">
						<ExternalLink class="h-4 w-4" />
						{cv.openLabel}
					</a>
				</div>
			{/if}
		</div>

		{#if cv.file}
			<div class="hud-panel hud-corners" style="--corner: var(--accent)" use:reveal={120}>
				<div
					class="mono flex items-center justify-between gap-4 border-b border-line px-4 py-3 text-xs text-muted-foreground"
				>
					<span class="flex min-w-0 items-center gap-2.5">
						<FileText class="h-4 w-4 shrink-0 text-signal" />
						<span class="truncate">{fileName}</span>
					</span>
					<span class="hidden tracking-[0.2em] uppercase sm:inline" aria-hidden="true">PDF</span>
				</div>
				<iframe
					src="{cv.file}#view=FitH"
					title={cv.heading}
					class="block h-[80vh] min-h-[32rem] w-full bg-white"
				></iframe>
			</div>
			<p class="mono mt-4 text-center text-xs text-muted-foreground sm:hidden">
				<a href={cv.file} target="_blank" rel="noopener noreferrer" class="underline">
					{cv.openLabel}
				</a>
			</p>
		{/if}
	</div>
</section>
