<script lang="ts">
	import { ArrowUpRight, Play, X } from '@lucide/svelte';
	import { reveal } from '#lib/actions.ts';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import ShowMore from '#lib/components/hud/ShowMore.svelte';
	import type { Project } from '#lib/content.svelte.ts';

	let {
		projects,
		index: sectionIndex,
		title,
		accent = '',
		sectionId,
		kind,
		typeLabel,
		technologiesLabel,
		limit = 0,
		showAllLabel = 'Show all',
		showLessLabel = 'Show less'
	}: {
		projects: Project[];
		index: number;
		title: string;
		accent?: string;
		sectionId: string;
		kind: 'web' | 'mobile';
		typeLabel: string;
		technologiesLabel: string;
		/** Show only this many until "Show all" is pressed (0 = all). */
		limit?: number;
		showAllLabel?: string;
		showLessLabel?: string;
	} = $props();

	let expanded = $state(false);
	const isHidden = (i: number) => !expanded && limit > 0 && i >= limit;

	let playing = $state<string | null>(null);

	const pad = (n: number) => String(n).padStart(2, '0');
	const host = (url: string) => {
		try {
			return url.startsWith('/') ? url : new URL(url).host.replace(/^www\./, '');
		} catch {
			return url;
		}
	};
</script>

{#snippet tags(project: Project)}
	{#if project.technologies.length}
		<ul class="flex flex-wrap gap-2" aria-label={technologiesLabel}>
			{#each project.technologies as tech, i (i)}
				<li class="chip">{tech}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet playButton(project: Project)}
	<button
		onclick={() => (playing = project.id)}
		class="absolute inset-0 z-10 grid place-items-center bg-black/25 transition-colors duration-300 hover:bg-black/45"
		aria-label="Play {project.name} demo video"
	>
		<span class="relative grid h-16 w-16 place-items-center">
			<span
				class="absolute inset-0 rounded-full border border-[#3ee6ff]/60 motion-safe:animate-ping"
			></span>
			<span
				class="grid h-14 w-14 place-items-center rounded-full border-2 border-[#3ee6ff] bg-black/50 text-[#3ee6ff] shadow-[0_0_30px_rgb(62_230_255/0.45)] backdrop-blur"
			>
				<Play class="ml-0.5 h-6 w-6 fill-current" />
			</span>
		</span>
	</button>
{/snippet}

{#if projects.length}
	<section id={sectionId} class="py-20 md:py-28">
		<div class="container">
			<SectionHeader index={sectionIndex} {title} {accent}>
				{#snippet meta()}
					<p class="mono text-right text-xs tracking-[0.2em] text-muted-foreground uppercase">
						<span class="text-3xl font-bold text-accent tabular-nums">{pad(projects.length)}</span>
					</p>
				{/snippet}
			</SectionHeader>

			{#if kind === 'web'}
				<!-- Web: browser-window cards ----------------------------------------------------->
				<div id="{sectionId}-list" class="grid gap-6 md:grid-cols-2">
					{#each projects as project, i (project.id)}
						<article
							class="hud-panel hud-corners group flex flex-col {isHidden(i)
								? 'hidden'
								: ''} transition-[border-color,box-shadow] duration-300 hover:border-line-strong hover:shadow-[0_0_40px_-12px_var(--glow)]"
							style="--corner: {i === 0 ? 'var(--accent)' : 'var(--signal)'}"
							use:reveal={(i % 2) * 90}
						>
							<!-- browser chrome -->
							<div
								class="flex items-center gap-3 border-b border-line px-4 py-2.5"
								aria-hidden="true"
							>
								<span class="flex gap-1.5">
									<span class="h-2 w-2 rounded-full bg-accent/80"></span>
									<span class="h-2 w-2 rounded-full bg-signal/80"></span>
									<span class="h-2 w-2 rounded-full bg-line-strong"></span>
								</span>
								<span
									class="mono flex-1 truncate border border-line bg-background/60 px-3 py-1 text-[0.7rem] text-muted-foreground"
								>
									{project.visitUrl ? host(project.visitUrl) : project.name}
								</span>
								<span class="mono text-[0.65rem] tracking-[0.2em] text-muted-foreground">
									{pad(i + 1)}
								</span>
							</div>

							<div class="screen relative aspect-[16/10]">
								{#if playing === project.id && project.video}
									<!-- svelte-ignore a11y_media_has_caption -->
									<video
										src={project.video}
										controls
										autoplay
										class="absolute inset-0 z-10 h-full w-full bg-black object-contain"
									></video>
								{:else}
									{#if project.image}
										<FramedImage
											src={project.image}
											alt={project.name}
											framing={project.imageFraming}
											class="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]"
										/>
									{/if}
									{#if project.video}{@render playButton(project)}{/if}
								{/if}
							</div>

							<div class="flex flex-1 flex-col p-6 md:p-8">
								<p class="kicker mb-3">{typeLabel}</p>
								<h3 class="mb-3 text-2xl font-bold md:text-3xl">{project.name}</h3>
								<p class="mb-6 leading-relaxed text-muted-foreground">{project.description}</p>
								<div class="mt-auto flex flex-wrap items-end justify-between gap-5">
									{@render tags(project)}
									{#if project.visitUrl}
										<a
											href={project.visitUrl}
											target="_blank"
											rel="noopener noreferrer"
											class="icon-btn h-11 w-11 shrink-0 border-line-strong text-foreground hover:text-accent"
											aria-label="Open {project.name} (opens in a new tab)"
											title="Open {host(project.visitUrl)}"
										>
											<ArrowUpRight class="h-5 w-5" />
										</a>
									{/if}
								</div>
							</div>
						</article>
					{/each}
				</div>
			{:else}
				<!-- Mobile: phone frames ------------------------------------------------------------>
				<div id="{sectionId}-list" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{#each projects as project, i (project.id)}
						<article
							class="hud-panel hud-corners group flex flex-col {isHidden(i) ? 'hidden' : ''}"
							use:reveal={(i % 3) * 90}
						>
							<div
								class="relative flex h-[30rem] items-center justify-center overflow-hidden border-b border-line bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:28px_28px]"
							>
								<div
									class="pointer-events-none absolute inset-0 bg-[radial-gradient(260px_320px_at_50%_55%,var(--glow),transparent_70%)] opacity-60 transition-opacity duration-500 group-hover:opacity-100"
									aria-hidden="true"
								></div>
								<span
									class="mono absolute top-4 left-4 text-[0.65rem] tracking-[0.2em] text-muted-foreground"
									aria-hidden="true"
								>
									{pad(i + 1)}
								</span>
								<!-- phone -->
								<div
									class="relative aspect-[9/19] h-[26rem] overflow-hidden rounded-[2rem] border-[5px] border-[#1b2436] bg-black shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)] transition-transform duration-500 group-hover:-translate-y-1.5"
								>
									<span
										class="absolute top-1.5 left-1/2 z-20 h-4 w-16 -translate-x-1/2 rounded-full bg-[#1b2436]"
										aria-hidden="true"
									></span>
									{#if playing === project.id && project.video}
										<!-- svelte-ignore a11y_media_has_caption -->
										<video
											src={project.video}
											controls
											autoplay
											playsinline
											class="absolute inset-0 h-full w-full object-cover"
										></video>
										<button
											onclick={() => (playing = null)}
											class="absolute top-7 right-2 z-20 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white"
											aria-label="Close video"
										>
											<X class="h-4 w-4" />
										</button>
									{:else}
										{#if project.image}
											<FramedImage
												src={project.image}
												alt={project.name}
												framing={project.imageFraming}
												class="absolute inset-0"
											/>
										{/if}
										{#if project.video}{@render playButton(project)}{/if}
									{/if}
								</div>
							</div>

							<div class="flex flex-1 flex-col p-6">
								<p class="kicker mb-3">{typeLabel}</p>
								<h3 class="mb-2 text-2xl font-bold">{project.name}</h3>
								<p class="mb-5 leading-relaxed text-muted-foreground">{project.description}</p>
								<div class="mt-auto flex flex-wrap items-end justify-between gap-4">
									{@render tags(project)}
									{#if project.visitUrl}
										<a
											href={project.visitUrl}
											target="_blank"
											rel="noopener noreferrer"
											class="icon-btn h-11 w-11 shrink-0"
											aria-label="Open {project.name} (opens in a new tab)"
										>
											<ArrowUpRight class="h-5 w-5" />
										</a>
									{/if}
								</div>
							</div>
						</article>
					{/each}
				</div>
			{/if}

			<ShowMore
				bind:expanded
				total={projects.length}
				{limit}
				controls="{sectionId}-list"
				{sectionId}
				{showAllLabel}
				{showLessLabel}
			/>
		</div>
	</section>
{/if}
