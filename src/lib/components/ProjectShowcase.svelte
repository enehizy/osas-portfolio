<script lang="ts">
	import { ArrowUpRight, Globe, Play, Smartphone, X } from '@lucide/svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	import { reveal } from '#lib/actions.ts';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import type { Project } from '#lib/content.svelte.ts';

	/**
	 * "Morphing device" showcase: one screen that reshapes from a browser window into a phone
	 * (and back) as it steps through the projects. Web and mobile projects take turns, each in
	 * its own CMS order, so the device morphs as often as possible.
	 */
	let {
		web,
		mobile,
		index: sectionIndex,
		title,
		accent = '',
		sectionId,
		webLabel,
		mobileLabel,
		technologiesLabel,
		autoplay = true
	}: {
		web: Project[];
		mobile: Project[];
		index: number;
		title: string;
		accent?: string;
		sectionId: string;
		webLabel: string;
		mobileLabel: string;
		technologiesLabel: string;
		/** Step through the projects on a timer until the visitor picks one. */
		autoplay?: boolean;
	} = $props();

	const STEP_MS = 6000;

	const projects = $derived.by(() => {
		const out: Project[] = [];
		for (let i = 0; i < Math.max(web.length, mobile.length); i++) {
			if (web[i]) out.push(web[i]);
			if (mobile[i]) out.push(mobile[i]);
		}
		return out;
	});

	let current = $state(0);
	const active = $derived(projects[Math.min(current, projects.length - 1)]);

	let section = $state<HTMLElement>();
	let tabList = $state<HTMLElement>();
	let inView = $state(false);
	let hovering = $state(false);
	let picked = $state(false); // the visitor chose a project: stop the timer for good
	let playing = $state<string | null>(null);
	const reducedMotion = $derived(prefersReducedMotion.current);

	const running = $derived(
		autoplay && !picked && inView && !hovering && !playing && !reducedMotion && projects.length > 1
	);

	$effect(() => {
		if (!section) return;
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), {
			threshold: 0.35
		});
		observer.observe(section);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (!running) return;
		const step = current;
		const timer = setTimeout(() => (current = (step + 1) % projects.length), STEP_MS);
		return () => clearTimeout(timer);
	});

	function select(i: number, focus = false) {
		picked = true;
		playing = null;
		current = (i + projects.length) % projects.length;
		if (focus) tabList?.querySelectorAll<HTMLElement>('[role="tab"]')[current]?.focus();
		// Keep the chosen tab in view in the scrolling row on small screens.
		tabList
			?.querySelectorAll<HTMLElement>('[role="tab"]')
			[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function onKeydown(e: KeyboardEvent) {
		const keys: Record<string, number> = {
			ArrowDown: 1,
			ArrowRight: 1,
			ArrowUp: -1,
			ArrowLeft: -1
		};
		if (e.key in keys) select(current + keys[e.key], true);
		else if (e.key === 'Home') select(0, true);
		else if (e.key === 'End') select(projects.length - 1, true);
		else return;
		e.preventDefault();
	}

	const pad = (n: number) => String(n).padStart(2, '0');
	const host = (url: string) => {
		try {
			return url.startsWith('/') ? url : new URL(url).host.replace(/^www\./, '');
		} catch {
			return url;
		}
	};
	const tabId = (p: Project) => `${sectionId}-tab-${p.id}`;
</script>

{#if projects.length && active}
	{@const isPhone = active.kind === 'mobile'}
	<section id={sectionId} class="section" bind:this={section}>
		<div class="container">
			<SectionHeader index={sectionIndex} {title} {accent}>
				{#snippet meta()}
					<p class="mono text-right text-xs tracking-[0.2em] text-muted-foreground uppercase">
						<span class="text-3xl font-bold text-accent tabular-nums">{pad(projects.length)}</span>
						<br /><span class="text-signal">{pad(web.length)}</span> web ·
						<span class="text-accent">{pad(mobile.length)}</span> mobile
					</p>
				{/snippet}
			</SectionHeader>

			<div
				class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-8"
				role="presentation"
				onpointerenter={() => (hovering = true)}
				onpointerleave={() => (hovering = false)}
				onfocusin={() => (hovering = true)}
				onfocusout={() => (hovering = false)}
				use:reveal
			>
				<!-- Project list ------------------------------------------------------------------->
				<div
					bind:this={tabList}
					role="tablist"
					tabindex="-1"
					aria-label={title}
					aria-orientation="vertical"
					onkeydown={onKeydown}
					class="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0 lg:pb-0"
				>
					{#each projects as project, i (project.id)}
						{@const selected = i === current}
						<button
							role="tab"
							id={tabId(project)}
							aria-selected={selected}
							aria-controls="{sectionId}-panel"
							tabindex={selected ? 0 : -1}
							onclick={() => select(i)}
							class="group relative flex shrink-0 items-center gap-3 overflow-hidden border px-4 py-3 text-left transition-colors duration-300 lg:border-0 lg:border-l-2 {selected
								? 'border-accent bg-accent/10 text-foreground'
								: 'border-line text-muted-foreground hover:border-line-strong hover:text-foreground'}"
						>
							<span class="mono hidden text-xs tabular-nums lg:inline" aria-hidden="true">
								{pad(i + 1)}
							</span>
							<span class="font-semibold whitespace-nowrap lg:flex-1 lg:whitespace-normal">
								{project.name}
							</span>
							{#if project.kind === 'mobile'}
								<Smartphone
									class="h-4 w-4 shrink-0 {selected ? 'text-accent' : ''}"
									aria-label="Mobile"
								/>
							{:else}
								<Globe class="h-4 w-4 shrink-0 {selected ? 'text-signal' : ''}" aria-label="Web" />
							{/if}
							{#if selected && running}
								{#key current}
									<span
										class="progress absolute bottom-0 left-0 h-[2px] bg-accent"
										style:animation-duration="{STEP_MS}ms"
										aria-hidden="true"
									></span>
								{/key}
							{/if}
						</button>
					{/each}
				</div>

				<!-- Stage + details ----------------------------------------------------------------->
				<div
					id="{sectionId}-panel"
					role="tabpanel"
					aria-labelledby={tabId(active)}
					class="hud-panel hud-corners flex flex-col"
					style="--corner: {isPhone ? 'var(--accent)' : 'var(--signal)'}"
				>
					<div
						class="stage relative grid place-items-center overflow-hidden border-b border-line bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:28px_28px] px-4 sm:px-8"
					>
						<div
							class="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_320px_at_50%_55%,var(--glow),transparent_70%)]"
							aria-hidden="true"
						></div>

						<div class="device relative overflow-hidden bg-black" class:phone={isPhone}>
							<!-- browser chrome -->
							<div class="chrome flex items-center gap-3 bg-[#1b2436] px-3" aria-hidden="true">
								<span class="flex gap-1.5">
									<span class="h-2 w-2 rounded-full bg-accent/80"></span>
									<span class="h-2 w-2 rounded-full bg-signal/80"></span>
									<span class="h-2 w-2 rounded-full bg-white/20"></span>
								</span>
								<span
									class="mono flex-1 truncate bg-black/40 px-3 py-0.5 text-[0.7rem] text-white/60"
								>
									{active.visitUrl ? host(active.visitUrl) : active.name}
								</span>
							</div>
							<!-- phone notch -->
							<span
								class="notch absolute top-1.5 left-1/2 z-20 h-4 w-16 -translate-x-1/2 rounded-full bg-[#1b2436]"
								aria-hidden="true"
							></span>

							<div class="screen screen-area absolute inset-x-0 bottom-0">
								{#key active.id}
									<div
										class="absolute inset-0"
										transition:fade={{ duration: reducedMotion ? 0 : 350 }}
									>
										{#if playing === active.id && active.video}
											<!-- svelte-ignore a11y_media_has_caption -->
											<video
												src={active.video}
												controls
												autoplay
												playsinline
												class="absolute inset-0 z-10 h-full w-full bg-black {isPhone
													? 'object-cover'
													: 'object-contain'}"
											></video>
											<button
												onclick={() => (playing = null)}
												class="absolute top-3 right-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"
												aria-label="Close video"
											>
												<X class="h-4 w-4" />
											</button>
										{:else}
											{#if active.image}
												<FramedImage
													src={active.image}
													alt="{active.name} screenshot"
													framing={active.imageFraming}
													class="absolute inset-0"
												/>
											{:else}
												<div
													class="grid h-full place-items-center p-6 text-center text-2xl font-bold text-white/80"
												>
													{active.name}
												</div>
											{/if}
											{#if active.video}
												<button
													onclick={() => (playing = active.id)}
													class="absolute inset-0 z-10 grid place-items-center bg-black/25 transition-colors duration-300 hover:bg-black/45"
													aria-label="Play {active.name} demo video"
												>
													<span
														class="grid h-14 w-14 place-items-center rounded-full border-2 border-[#3ee6ff] bg-black/50 text-[#3ee6ff] shadow-[0_0_30px_rgb(62_230_255/0.45)] backdrop-blur"
													>
														<Play class="ml-0.5 h-6 w-6 fill-current" />
													</span>
												</button>
											{/if}
										{/if}
									</div>
								{/key}
							</div>
						</div>
					</div>

					<div class="flex flex-1 flex-col gap-5 p-6 md:flex-row md:items-end md:p-8">
						<div class="min-w-0 flex-1" aria-live="polite">
							<p class="kicker mb-3 flex items-center gap-3">
								<span class={isPhone ? 'text-accent' : ''}>{isPhone ? mobileLabel : webLabel}</span>
								<span class="text-muted-foreground" aria-hidden="true">
									{pad(current + 1)} / {pad(projects.length)}
								</span>
							</p>
							<h3 class="mb-3 text-2xl font-bold md:text-3xl">{active.name}</h3>
							{#if active.description}
								<p class="mb-5 max-w-2xl leading-relaxed text-muted-foreground">
									{active.description}
								</p>
							{/if}
							{#if active.technologies.length}
								<ul class="flex flex-wrap gap-2" aria-label={technologiesLabel}>
									{#each active.technologies as tech, i (i)}
										<li class="chip">{tech}</li>
									{/each}
								</ul>
							{/if}
						</div>
						{#if active.visitUrl}
							<a
								href={active.visitUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="btn btn-ghost w-full max-w-full justify-between self-start sm:w-auto md:shrink-0 md:self-end"
								aria-label="Open {active.name} (opens in a new tab)"
							>
								<!-- long hosts wrap instead of pushing the card off a narrow screen -->
								<span class="min-w-0 [overflow-wrap:anywhere]">{host(active.visitUrl)}</span>
								<ArrowUpRight class="h-4 w-4 shrink-0" />
							</a>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</section>
{/if}

<style>
	/* The stage is tall enough for either shape, so the page never jumps while it morphs. */
	.stage {
		height: 22rem;
	}
	.device {
		--ease: cubic-bezier(0.65, 0, 0.25, 1);
		width: 100%;
		max-width: 46rem;
		height: 14rem;
		border: 5px solid #1b2436;
		border-radius: 0.6rem;
		box-shadow: 0 30px 70px -25px rgb(0 0 0 / 0.85);
		transition:
			width 0.75s var(--ease),
			max-width 0.75s var(--ease),
			height 0.75s var(--ease),
			border-radius 0.75s var(--ease);
	}
	.device.phone {
		width: 9.75rem;
		max-width: 9.75rem;
		height: 20rem;
		border-radius: 2rem;
	}
	.chrome {
		height: 1.9rem;
		transition:
			height 0.5s var(--ease),
			opacity 0.35s;
	}
	.phone .chrome {
		height: 0;
		opacity: 0;
	}
	.notch {
		opacity: 0;
		transition: opacity 0.35s 0.3s;
	}
	.phone .notch {
		opacity: 1;
	}
	.screen-area {
		top: 1.9rem;
		transition: top 0.5s var(--ease);
	}
	.phone .screen-area {
		top: 0;
	}
	@media (min-width: 640px) {
		.stage {
			height: 27rem;
		}
		.device {
			height: 20rem;
		}
		.device.phone {
			width: 11.5rem;
			max-width: 11.5rem;
			height: 24rem;
		}
	}
	@media (min-width: 1024px) {
		.stage {
			height: 32rem;
		}
		.device {
			height: 26rem;
		}
		.device.phone {
			width: 13.5rem;
			max-width: 13.5rem;
			height: 28.5rem;
		}
	}
	.progress {
		width: 0;
		animation-name: progress;
		animation-timing-function: linear;
		animation-fill-mode: forwards;
	}
	@keyframes progress {
		to {
			width: 100%;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.device,
		.chrome,
		.notch,
		.screen-area {
			transition: none;
		}
	}
</style>
