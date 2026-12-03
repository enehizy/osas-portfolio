<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, Code, Globe, Layers, Plug, Server, Smartphone, Zap } from '@lucide/svelte';
	import { reveal } from '#lib/actions.ts';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import type { Service, ServiceIcon } from '#lib/content.svelte.ts';

	/**
	 * Services as a row of dominoes. The first one wobbles until the visitor taps it; then a
	 * knock runs through the row (each card tips into the next, with sparks where they meet),
	 * the heading's ruler and count fill as it goes, and the last domino knocks the call to
	 * action. Tapping any domino afterwards sends the wave on from there. Cards stay upright,
	 * so the text is always readable; with reduced motion everything simply shows.
	 */
	let {
		services,
		index: sectionIndex,
		title,
		accent = '',
		countLabel = '',
		ctaLabel = '',
		ctaHref = '#contact',
		tapLabel = '',
		interactive = true
	}: {
		services: Service[];
		index: number;
		title: string;
		accent?: string;
		countLabel?: string;
		ctaLabel?: string;
		ctaHref?: string;
		tapLabel?: string;
		/** False in the CMS preview: show everything at rest. */
		interactive?: boolean;
	} = $props();

	const ICONS = {
		globe: Globe,
		smartphone: Smartphone,
		zap: Zap,
		plug: Plug,
		code: Code,
		layers: Layers,
		server: Server
	} satisfies Record<ServiceIcon, unknown>;

	// Domino faces: which cells of a 3×3 grid hold a pip, for 1 to 9.
	const FACES: Record<number, number[]> = {
		1: [4],
		2: [0, 8],
		3: [0, 4, 8],
		4: [0, 2, 6, 8],
		5: [0, 2, 4, 6, 8],
		6: [0, 2, 3, 5, 6, 8],
		7: [0, 2, 3, 4, 5, 6, 8],
		8: [0, 1, 2, 3, 5, 6, 7, 8],
		9: [0, 1, 2, 3, 4, 5, 6, 7, 8]
	};
	const face = (n: number) => FACES[Math.min(9, Math.max(1, n))];
	const pad = (n: number) => String(n).padStart(2, '0');

	const STEP = 170; // ms between one domino and the next
	const DUR = 620; // one domino's tip and rock back
	const HIT = 0.35; // fraction of DUR at which it touches the next

	let section = $state<HTMLElement>();
	let grid = $state<HTMLElement>();
	let cta = $state<HTMLAnchorElement>();
	const tiles: HTMLElement[] = $state([]);
	const labels: HTMLElement[] = $state([]);

	// null = all fallen: how the server renders it, so the page reads fully without JavaScript.
	let knocked = $state<number | null>(null);
	const fallen = $derived(knocked ?? services.length);
	let waiting = $state(false);
	let ctaLit = $state(true);
	let busy = false;
	let wobble: Animation | null = null;
	let timers: ReturnType<typeof setTimeout>[] = [];
	const hits = $state<boolean[]>([]);

	const progress = $derived(services.length ? Math.min(1, fallen / services.length) : 1);

	onMount(() => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!interactive || reduced || !section) return;
		reset();
		// Wobble only while the section is on screen; once it has scrolled fully away, set the
		// row back up so the next visit starts with "Tap to knock" again.
		const observer = new IntersectionObserver(([e]) => {
			if (!e.isIntersecting) {
				reset();
			} else if (waiting && !wobble && tiles[0]) {
				const lean = isStacked()
					? ['perspective(900px) rotateX(-7deg)', 'perspective(900px) rotateX(-2.5deg)']
					: ['rotate(2.5deg)', 'rotate(1deg)'];
				wobble = tiles[0].animate(
					[
						{ transform: 'none', transformOrigin: origin() },
						{ transform: lean[0], transformOrigin: origin() },
						{ transform: 'none', transformOrigin: origin() },
						{ transform: lean[1], transformOrigin: origin() },
						{ transform: 'none', transformOrigin: origin() }
					],
					{ duration: 1400, iterations: Infinity, easing: 'ease-in-out' }
				);
			}
		});
		observer.observe(section);
		return () => {
			observer.disconnect();
			wobble?.cancel();
			timers.forEach(clearTimeout);
		};
	});

	/** Stand every domino back up: nothing knocked, the hint showing, the button dimmed. */
	function reset() {
		timers.forEach(clearTimeout);
		timers = [];
		busy = false;
		wobble?.cancel();
		wobble = null;
		[...tiles, ...labels].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
		cta?.getAnimations().forEach((a) => a.cancel());
		hits.fill(false);
		sparks = [];
		knocked = 0;
		waiting = true;
		ctaLit = false;
	}

	function later(ms: number, fn: () => void) {
		timers.push(setTimeout(fn, ms));
	}

	function flash(i: number) {
		hits[i] = true;
		later(420, () => (hits[i] = false));
	}

	// Sparks live in state and remove themselves when their CSS animation ends.
	let sparkId = 0;
	let sparks = $state<{ id: number; x: number; y: number; dx: number; dy: number; ms: number }[]>(
		[]
	);
	function spark(x: number, y: number) {
		const burst = Array.from({ length: 12 }, () => {
			const a = Math.random() * Math.PI * 2;
			const r = 14 + Math.random() * 26;
			return {
				id: ++sparkId,
				x,
				y,
				dx: Math.cos(a) * r,
				dy: Math.sin(a) * r - 8,
				ms: 420 + Math.random() * 200
			};
		});
		sparks.push(...burst);
		const ids = new Set(burst.map((b) => b.id));
		later(700, () => (sparks = sparks.filter((b) => !ids.has(b.id))));
	}

	/** Where a domino meets the next: between them on one row, or between two rows. */
	function impact(el: HTMLElement, next: HTMLElement) {
		const a = { l: el.offsetLeft, t: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
		const b = { l: next.offsetLeft, t: next.offsetTop };
		return b.t === a.t
			? { x: (a.l + a.w + b.l) / 2, y: a.t + 40 }
			: { x: a.l + a.w / 2, y: (a.t + a.h + b.t) / 2 };
	}

	/** One column of cards (phones): the knock runs top to bottom instead of left to right. */
	const isStacked = () =>
		!!grid && getComputedStyle(grid).gridTemplateColumns.split(' ').length === 1;
	const origin = () => (isStacked() ? '50% 100%' : '100% 100%');

	function wave(from: number, first: boolean) {
		if (busy || !grid) return;
		busy = true;
		// In a row the cards tip sideways into the next one; stacked on a phone, each one
		// falls forward and down onto the card below.
		const stacked = isStacked();
		const tip = stacked ? 'perspective(900px) rotateX(-16deg) translateY(10px)' : 'rotate(8deg)';
		const back = stacked ? 'perspective(900px) rotateX(4deg)' : 'rotate(-2.5deg)';
		const o = origin();
		const run = tiles.slice(from, services.length);

		run.forEach((el, k) => {
			const i = from + k;
			const delay = k * STEP;
			el.animate(
				[
					{ transform: 'none', transformOrigin: o },
					{ transform: tip, transformOrigin: o, offset: HIT },
					{ transform: back, transformOrigin: o, offset: 0.7 },
					{ transform: 'none', transformOrigin: o }
				],
				{ duration: DUR, delay, easing: 'cubic-bezier(.45,0,.3,1)' }
			);
			later(delay, () => {
				flash(i);
				if (first) knocked = i + 1;
				// the service's Japanese label flashes up as the knock reaches it
				labels[i]?.animate(
					[
						{ opacity: 0, transform: 'translateY(6px)' },
						{ opacity: 1, transform: 'none', offset: 0.2 },
						{ opacity: 1, offset: 0.75 },
						{ opacity: 0, transform: 'translateY(-8px)' }
					],
					{ duration: 1300, easing: 'ease-out' }
				);
			});
			const next = tiles[i + 1];
			if (next && i + 1 < services.length) {
				later(delay + DUR * HIT, () => {
					const p = impact(el, next);
					spark(p.x, p.y);
				});
			} else if (cta) {
				// The last domino knocks the call to action.
				const button = cta;
				later(delay + DUR * HIT, () => {
					ctaLit = true;
					const r = button.getBoundingClientRect();
					const g = grid!.getBoundingClientRect();
					spark(r.left - g.left + 6, r.top - g.top + r.height / 2);
					button.animate(
						[
							{ transform: 'none' },
							{
								transform: stacked ? 'translateY(10px)' : 'translateX(14px) rotate(3deg)',
								offset: 0.3
							},
							{
								transform: stacked ? 'translateY(-3px)' : 'translateX(-3px) rotate(-1deg)',
								offset: 0.65
							},
							{ transform: 'none' }
						],
						{ duration: 650, easing: 'ease-out' }
					);
				});
			}
		});
		later((run.length - 1) * STEP + DUR + 200, () => (busy = false));
	}

	function knock(i: number) {
		if (!interactive) return;
		if (waiting) {
			waiting = false;
			wobble?.cancel();
			wobble = null;
			wave(0, true);
		} else {
			wave(i, false);
		}
	}
</script>

{#if services.length}
	<section id="services" class="section" data-calm bind:this={section}>
		<div class="container">
			<SectionHeader index={sectionIndex} {title} {accent} {progress}>
				{#snippet meta()}
					<p class="mono text-right text-xs tracking-[0.2em] text-muted-foreground uppercase">
						<span class="text-3xl font-bold text-accent tabular-nums">
							{pad(fallen)}
						</span>{#if countLabel}<br />{countLabel}{/if}
					</p>
				{/snippet}
			</SectionHeader>

			<div
				bind:this={grid}
				class="relative grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
				style="--cols: {Math.min(services.length, 4)}"
				use:reveal
			>
				{#each services as service, i (service.id)}
					{@const Icon = ICONS[service.icon] ?? Globe}
					<!-- Knocking is decorative: everything here is readable without it. -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
					<article
						bind:this={tiles[i]}
						class="tile hud-panel hud-corners flex flex-col"
						class:hit={hits[i]}
						class:cursor-pointer={interactive}
						onclick={() => knock(i)}
					>
						{#if waiting && i === 0 && tapLabel}
							<span class="tap mono" aria-hidden="true">{tapLabel} ↓</span>
						{/if}
						{#if service.accent}
							<span class="jpl jp" bind:this={labels[i]} aria-hidden="true">
								{service.accent}
							</span>
						{/if}
						<div class="grid place-items-center p-4 sm:flex-1 sm:p-5" aria-hidden="true">
							<span class="pips">
								{#each { length: 9 } as _, cell (cell)}
									<i class:on={face(i + 1).includes(cell)}></i>
								{/each}
							</span>
						</div>
						<span class="split" aria-hidden="true"></span>
						<div class="flex min-w-0 flex-[1.3] flex-col gap-2.5 px-4 py-4 sm:px-5 sm:pt-5 sm:pb-6">
							<span class="mono text-xs tracking-[0.18em] text-muted-foreground">{pad(i + 1)}</span>
							<Icon class="h-8 w-8 text-signal" strokeWidth={1.6} aria-hidden="true" />
							<h3 class="text-xl leading-tight font-bold sm:text-2xl">{service.title}</h3>
							{#if service.description}
								<p class="text-[0.95rem] leading-relaxed text-muted-foreground">
									{service.description}
								</p>
							{/if}
						</div>
					</article>
				{/each}

				{#each sparks as b (b.id)}
					<span
						class="spark"
						style="left: {b.x}px; top: {b.y}px; --dx: {b.dx}px; --dy: {b.dy}px; animation-duration: {b.ms}ms"
						aria-hidden="true"
					></span>
				{/each}
			</div>

			{#if ctaLabel}
				<div class="mt-8 flex justify-end">
					<a
						bind:this={cta}
						href={ctaHref}
						class="btn btn-primary w-full origin-bottom-left transition-opacity duration-300 sm:w-auto"
						class:opacity-40={!ctaLit}
					>
						{ctaLabel}
						<ArrowRight class="h-4 w-4" aria-hidden="true" />
					</a>
				</div>
			{/if}
		</div>
	</section>
{/if}

<style>
	.tile {
		transform-origin: 100% 100%;
		transition:
			box-shadow 0.25s,
			border-color 0.25s;
	}
	@media (min-width: 640px) {
		.tile {
			min-height: 26rem;
		}
	}
	.tile.hit {
		--corner: var(--accent);
		border-color: var(--line-strong);
		box-shadow: 0 0 32px var(--glow);
	}

	.pips {
		--p: 0.65rem;
		display: grid;
		grid-template-columns: repeat(3, var(--p));
		grid-template-rows: repeat(3, var(--p));
		gap: calc(var(--p) * 0.7);
	}
	@media (min-width: 640px) {
		.pips {
			--p: 0.875rem;
		}
	}
	.pips i {
		width: var(--p);
		height: var(--p);
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 12px var(--glow);
		opacity: 0;
	}
	.pips i.on {
		opacity: 1;
	}

	/* the line across the middle of a domino, with its centre pin */
	.split {
		position: relative;
		height: 1px;
		margin: 0 1rem;
		background: var(--line-strong);
	}
	.split::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 7px;
		height: 7px;
		border: 1px solid var(--line-strong);
		background: var(--panel-solid);
		transform: translate(-50%, -50%) rotate(45deg);
	}

	/* The Japanese label: hidden until the knock reaches this domino. */
	.jpl {
		position: absolute;
		top: 0.85rem;
		right: 1rem;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--accent);
		text-shadow: 0 0 14px var(--glow);
		pointer-events: none;
		opacity: 0;
	}

	.tap {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(100% + 0.5rem);
		line-height: 1.3;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent);
		pointer-events: none;
	}

	.spark {
		position: absolute;
		z-index: 3;
		width: 4px;
		height: 4px;
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
		pointer-events: none;
		animation: spark cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
	}
	@keyframes spark {
		from {
			transform: translate(-50%, -50%) scale(1);
			opacity: 1;
		}
		to {
			transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.3);
			opacity: 0;
		}
	}
</style>
