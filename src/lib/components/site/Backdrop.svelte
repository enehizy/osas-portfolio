<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * The grid is plain CSS until the page is running; then a canvas draws the same grid and
	 * lets it sink toward the pointer like weight on a sheet of fabric (a "gravity well"),
	 * with the lines nearby glowing in the accent colour. It only redraws while something is
	 * moving, follows mouse and pen only (on touch screens it would flash on every scroll),
	 * and stays flat for visitors who prefer reduced motion.
	 */
	const GAP = 56; // matches the CSS grid
	const STEP = 8; // points along each line
	const RADIUS = 170; // how wide the well is
	const PULL = 0.42; // how deep it sinks
	const GLOW = 300; // radius of the accent glow

	let canvas = $state<HTMLCanvasElement>();
	// the glow gets its own canvas so the backdrop's fade mask doesn't hide it lower on the page
	let glowCanvas = $state<HTMLCanvasElement>();
	let live = $state(false);

	onMount(() => {
		const cv = canvas;
		const gv = glowCanvas;
		const ctx = cv?.getContext('2d');
		const gtx = gv?.getContext('2d');
		if (!cv || !ctx || !gv || !gtx) return;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)');

		let w = 0;
		let h = 0;
		let raf = 0;
		let line = '';
		let accent = [255, 122, 26];
		// pointer: eased position (x, y) toward its target (tx, ty); `on` fades the well in and out
		const p = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };

		function readColours() {
			const css = getComputedStyle(document.documentElement);
			line = css.getPropertyValue('--grid').trim() || 'rgb(126 205 255 / 0.045)';
			const hex = css.getPropertyValue('--accent').trim().replace('#', '');
			if (/^[0-9a-f]{6}$/i.test(hex))
				accent = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
		}

		function resize() {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			w = innerWidth;
			h = innerHeight;
			for (const [c, x] of [
				[cv!, ctx!],
				[gv!, gtx!]
			] as const) {
				c.width = Math.round(w * dpr);
				c.height = Math.round(h * dpr);
				x.setTransform(dpr, 0, 0, dpr, 0, 0);
			}
			kick();
		}

		function bend(x: number, y: number): [number, number] {
			if (p.on < 0.002) return [x, y];
			const ex = x - p.x;
			const ey = y - p.y;
			const f = Math.exp(-(ex * ex + ey * ey) / (2 * RADIUS * RADIUS)) * p.on * PULL;
			return [x - ex * f, y - ey * f];
		}

		function path(c: CanvasRenderingContext2D) {
			c.beginPath();
			for (let x = 0.5; x <= w; x += GAP) {
				for (let y = -STEP; y <= h + STEP; y += STEP) {
					const [px, py] = bend(x, y);
					if (y === -STEP) c.moveTo(px, py);
					else c.lineTo(px, py);
				}
			}
			for (let y = 0.5; y <= h; y += GAP) {
				for (let x = -STEP; x <= w + STEP; x += STEP) {
					const [px, py] = bend(x, y);
					if (x === -STEP) c.moveTo(px, py);
					else c.lineTo(px, py);
				}
			}
		}

		function draw() {
			p.x += (p.tx - p.x) * 0.18;
			p.y += (p.ty - p.y) * 0.18;
			p.on += (p.ton - p.on) * 0.08;
			ctx!.clearRect(0, 0, w, h);
			ctx!.lineWidth = 1;
			path(ctx!);
			ctx!.strokeStyle = line;
			ctx!.stroke();
			gtx!.clearRect(0, 0, w, h);
			if (p.on > 0.01) {
				const [r, g, b] = accent;
				const glow = gtx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, GLOW);
				glow.addColorStop(0, `rgba(${r},${g},${b},${0.6 * p.on})`);
				glow.addColorStop(0.45, `rgba(${r},${g},${b},${0.22 * p.on})`);
				glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
				path(gtx!);
				gtx!.strokeStyle = glow;
				gtx!.lineWidth = 1.2;
				gtx!.stroke();
			}
			const moving =
				Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.5 || Math.abs(p.ton - p.on) > 0.01;
			raf = moving ? requestAnimationFrame(draw) : 0;
		}

		function kick() {
			if (!raf) raf = requestAnimationFrame(draw);
		}

		function onMove(e: PointerEvent) {
			if (reduced.matches || e.pointerType === 'touch') return;
			// sections marked data-calm (Services, where the dominoes are the show) let the well fade out
			if ((e.target as Element | null)?.closest?.('[data-calm]')) return release();
			if (p.ton === 0 && p.on < 0.01) {
				p.x = e.clientX;
				p.y = e.clientY;
			}
			p.tx = e.clientX;
			p.ty = e.clientY;
			p.ton = 1;
			kick();
		}
		function release() {
			p.ton = 0;
			kick();
		}

		// redraw in the new colours when the theme flips
		const themeObserver = new MutationObserver(() => {
			readColours();
			kick();
		});
		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class']
		});

		readColours();
		resize();
		live = true;
		addEventListener('resize', resize);
		addEventListener('pointermove', onMove, { passive: true });
		addEventListener('pointercancel', release);
		document.documentElement.addEventListener('pointerleave', release);
		addEventListener('blur', release);
		return () => {
			cancelAnimationFrame(raf);
			themeObserver.disconnect();
			removeEventListener('resize', resize);
			removeEventListener('pointermove', onMove);
			removeEventListener('pointercancel', release);
			document.documentElement.removeEventListener('pointerleave', release);
			removeEventListener('blur', release);
		};
	});
</script>

<!-- Fixed sci-fi backdrop: faint grid, stars (dark mode) and scanlines. Purely decorative. -->
<div class="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
	<div class="grid-layer absolute inset-0" class:hidden={live}></div>
	<canvas bind:this={canvas} class="grid-layer grid-canvas absolute inset-0 h-full w-full"></canvas>
	<canvas bind:this={glowCanvas} class="absolute inset-0 h-full w-full"></canvas>
	<div class="stars absolute inset-0"></div>
	<div class="scanlines absolute inset-0"></div>
</div>

<style>
	.grid-layer {
		mask-image: radial-gradient(ellipse 80% 70% at 50% 20%, #000 30%, transparent 100%);
	}
	.grid-layer:not(.grid-canvas) {
		background-image:
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		background-size: 56px 56px;
	}
	.stars {
		opacity: calc(var(--stars) * 0.7);
		background-image:
			radial-gradient(1px 1px at 12% 18%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 27% 72%, #cfe9ff 50%, transparent 51%),
			radial-gradient(1.5px 1.5px at 41% 33%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 58% 84%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 66% 12%, #ffd9b8 50%, transparent 51%),
			radial-gradient(1.5px 1.5px at 79% 46%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 88% 78%, #cfe9ff 50%, transparent 51%),
			radial-gradient(1px 1px at 94% 24%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 6% 58%, #fff 50%, transparent 51%),
			radial-gradient(1px 1px at 35% 92%, #fff 50%, transparent 51%);
		background-size: 640px 640px;
	}
	.scanlines {
		background: repeating-linear-gradient(to bottom, var(--scanline) 0 1px, transparent 1px 4px);
	}
</style>
