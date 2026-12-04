<script lang="ts">
	import { ArrowRight, Code, Globe, Layers, Plug, Server, Smartphone, Zap } from '@lucide/svelte';
	import { reveal } from '#lib/actions.ts';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import type { Service, ServiceIcon } from '#lib/content.svelte.ts';

	/** Services as a row of cards, each with a pip face counting its place in the row. */
	let {
		services,
		index: sectionIndex,
		title,
		accent = '',
		countLabel = '',
		ctaLabel = '',
		ctaHref = '#contact'
	}: {
		services: Service[];
		index: number;
		title: string;
		accent?: string;
		countLabel?: string;
		ctaLabel?: string;
		ctaHref?: string;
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

	// Pip faces: which cells of a 3×3 grid hold a pip, for 1 to 9.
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
</script>

{#if services.length}
	<section id="services" class="section">
		<div class="container">
			<SectionHeader index={sectionIndex} {title} {accent}>
				{#snippet meta()}
					<p class="mono text-right text-xs tracking-[0.2em] text-muted-foreground uppercase">
						<span class="text-3xl font-bold text-accent tabular-nums">
							{pad(services.length)}
						</span>{#if countLabel}<br />{countLabel}{/if}
					</p>
				{/snippet}
			</SectionHeader>

			<div
				class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
				style="--cols: {Math.min(services.length, 4)}"
				use:reveal
			>
				{#each services as service, i (service.id)}
					{@const Icon = ICONS[service.icon] ?? Globe}
					<article class="tile hud-panel hud-corners relative flex flex-col">
						{#if service.accent}
							<span class="jpl jp" aria-hidden="true">{service.accent}</span>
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
			</div>

			{#if ctaLabel}
				<div class="mt-8 flex justify-end">
					<a href={ctaHref} class="btn btn-primary w-full sm:w-auto">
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
		transition:
			box-shadow 0.25s,
			border-color 0.25s;
	}
	.tile:hover {
		--corner: var(--accent);
		border-color: var(--line-strong);
		box-shadow: 0 0 32px var(--glow);
	}
	@media (min-width: 640px) {
		.tile {
			min-height: 26rem;
		}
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

	/* the line across the middle of a card, with its centre pin */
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

	/* the Japanese label, in the card's top corner */
	.jpl {
		position: absolute;
		top: 0.85rem;
		right: 1rem;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--accent);
		text-shadow: 0 0 14px var(--glow);
		pointer-events: none;
	}
</style>
