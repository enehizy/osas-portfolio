<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * The grid is plain CSS until the page is running; then canvases draw the grid and the stars
	 * and bend them:
	 *
	 * - a gravitational lens in the hero (`data-fx="lens"`): space is pushed out around the
	 *   pointer into a bright Einstein ring, as if an unseen mass sat there;
	 * - solar wind everywhere else: the pointer's trail pushes grid and stars aside and they
	 *   wobble back like jelly; a click on empty space sends out a flare;
	 * - on scroll, the lens again, under the pointer (or the middle of the screen on touch),
	 *   stronger the faster the page moves, pulling space in a little and swirling it (one way
	 *   scrolling down, the other way up);
	 * - stars drift with the page as it scrolls, nearer ones faster, and smear into streaks that
	 *   bend through the lens, longer the faster it moves.
	 *
	 * A section marked `data-calm` (none today) keeps the backdrop still. It only redraws while
	 * something is moving. Hover follows mouse and pen only, as on touch screens it would fire on
	 * every scroll. Visitors who prefer reduced motion get a still backdrop.
	 */
	const GAP = 56; // matches the CSS grid
	const STEP = 8; // points along each line
	const GLOW = 300; // radius of the glow
	const LENS = 90; // Einstein-ring radius of the lens
	const SCROLL_FULL = 2400; // scroll speed (px/s) that gives the full lens
	const WIND = 130; // reach of each push in the solar wind
	const FLARE = 260; // reach of a click flare
	const STAR_DENSITY = 2600; // px² of screen per star
	const PARALLAX = 0.15; // how far the nearest stars drift per px scrolled
	const STREAK = 160; // longest star streak (px)
	const STREAK_PER = 0.06; // streak length per px/s of scroll speed

	type Mode = 'lens' | 'wind';
	type Push = { x: number; y: number; s: number; r: number; t: number; flare: boolean };
	type Star = { x: number; y: number; r: number; a: number; depth: number; c: string };

	let canvas = $state<HTMLCanvasElement>();
	// glow and stars get their own canvas so the backdrop's fade mask doesn't hide them lower down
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
		let last = 0;
		let line = '';
		let accent = [255, 122, 26];
		let signal = [62, 230, 255];
		const white = [255, 244, 230];
		let starAlpha = 1;
		let stars: Star[] = [];
		let pushes: Push[] = [];
		let mouse = false; // a mouse or pen is over the page
		// pointer: eased position (x, y) toward its target (tx, ty); last trail point (lx, ly)
		const p = { x: 0, y: 0, tx: 0, ty: 0, lx: 0, ly: 0 };
		// hover effects, eased toward their targets
		const on: Record<Mode, number> = { lens: 0, wind: 0 };
		const ton: Record<Mode, number> = { lens: 0, wind: 0 };
		// the lens: its centre, eased, and its strength from scrolling (target decays each frame)
		const lens = { x: 0, y: 0, scroll: 0, tscroll: 0 };
		let lastScroll = scrollY;
		let lastScrollAt = performance.now();
		// scroll speed in px/s, signed (down is positive), eased toward a target that decays
		const vel = { v: 0, tv: 0, dir: 1 };

		function rgb(value: string, fallback: number[]) {
			const hex = value.trim().replace('#', '');
			return /^[0-9a-f]{6}$/i.test(hex)
				? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
				: fallback;
		}
		const rgba = ([r, g, b]: number[], a: number) => `rgba(${r},${g},${b},${a})`;

		function readColours() {
			const css = getComputedStyle(document.documentElement);
			line = css.getPropertyValue('--grid').trim() || 'rgb(126 205 255 / 0.045)';
			accent = rgb(css.getPropertyValue('--accent'), accent);
			signal = rgb(css.getPropertyValue('--signal'), signal);
			starAlpha = parseFloat(css.getPropertyValue('--stars')) * 0.7 || 0;
		}

		function makeStars() {
			let seed = 42;
			const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
			const tints = ['#ffffff', '#ffffff', '#cfe9ff', '#ffd9b8'];
			stars = Array.from({ length: Math.round((w * h) / STAR_DENSITY) }, () => ({
				x: rnd() * w,
				y: rnd() * h,
				r: rnd() < 0.2 ? 1.5 : 1,
				a: 0.45 + rnd() * 0.55,
				depth: 0.4 + rnd() * 0.6,
				c: tints[Math.floor(rnd() * tints.length)]
			}));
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
			makeStars();
			kick();
		}

		/** How strong the lens is: from hovering the hero, or from scrolling, whichever is more. */
		const lensOn = () => Math.max(on.lens, lens.scroll);

		/** Where the point (x, y) of flat space is drawn, after every active effect bends it. */
		function bend(x: number, y: number): [number, number] {
			let bx = x;
			let by = y;
			const strength = lensOn();
			if (strength > 0.002) {
				const ex = x - lens.x;
				const ey = y - lens.y;
				const d = Math.hypot(ex, ey) + 0.001;
				const e = LENS * strength;
				let r = d + Math.min(e * 2.2, (e * e) / d) * Math.exp(-d / (e * 5));
				let th = Math.atan2(ey, ex);
				// scrolling also pulls space in a little and swirls it with the scroll direction
				const c = 0.3 * lens.scroll;
				if (c > 0.002) {
					r *= 1 - 0.5 * c * Math.exp(-d / (LENS * 3.2));
					th += vel.dir * 1.1 * c * Math.exp(-d / (LENS * 2.6));
				}
				bx = lens.x + Math.cos(th) * r;
				by = lens.y + Math.sin(th) * r;
			}
			let dx = 0;
			let dy = 0;
			for (const q of pushes) {
				const ex = x - q.x;
				const ey = y - q.y;
				const d2 = ex * ex + ey * ey;
				if (d2 > 9 * q.r * q.r) continue;
				const d = Math.sqrt(d2) + 0.001;
				// a push, then a damped wobble back: the jelly
				const amp = q.s * Math.exp(-q.t * 3) * Math.cos(q.t * 10);
				const g = Math.exp(-d2 / (2 * q.r * q.r)) * amp;
				dx += (ex / d) * g;
				dy += (ey / d) * g;
			}
			return [bx + dx, by + dy];
		}

		function gridPath() {
			const path = new Path2D();
			for (let x = 0.5; x <= w; x += GAP) {
				for (let y = -STEP; y <= h + STEP; y += STEP) {
					const [px, py] = bend(x, y);
					if (y === -STEP) path.moveTo(px, py);
					else path.lineTo(px, py);
				}
			}
			for (let y = 0.5; y <= h; y += GAP) {
				for (let x = -STEP; x <= w + STEP; x += STEP) {
					const [px, py] = bend(x, y);
					if (x === -STEP) path.moveTo(px, py);
					else path.lineTo(px, py);
				}
			}
			return path;
		}

		function glowStroke(path: Path2D, colour: number[], strength: number, x: number, y: number) {
			const g = gtx!.createRadialGradient(x, y, 0, x, y, GLOW);
			g.addColorStop(0, rgba(colour, 0.6 * strength));
			g.addColorStop(0.45, rgba(colour, 0.22 * strength));
			g.addColorStop(1, rgba(colour, 0));
			gtx!.strokeStyle = g;
			gtx!.lineWidth = 1.2;
			gtx!.stroke(path);
		}

		function draw(now: number) {
			const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
			last = now;
			p.x += (p.tx - p.x) * 0.18;
			p.y += (p.ty - p.y) * 0.18;
			for (const m of ['lens', 'wind'] as Mode[]) on[m] += (ton[m] - on[m]) * 0.08;
			// the scroll lens and the scroll speed fade out on their own once the page stops moving
			const decay = Math.pow(0.9, dt * 60);
			lens.tscroll *= decay;
			lens.scroll += (lens.tscroll - lens.scroll) * 0.12;
			vel.tv *= decay;
			vel.v += (vel.tv - vel.v) * 0.2;
			lens.x += ((mouse ? p.tx : w / 2) - lens.x) * 0.25;
			lens.y += ((mouse ? p.ty : h * 0.45) - lens.y) * 0.25;
			for (const q of pushes) q.t += dt;
			pushes = pushes.filter((q) => q.t < 1.4);

			const path = gridPath();
			ctx!.clearRect(0, 0, w, h);
			ctx!.lineWidth = 1;
			ctx!.strokeStyle = line;
			ctx!.stroke(path);

			gtx!.clearRect(0, 0, w, h);
			const strength = lensOn();
			if (strength > 0.01) glowStroke(path, accent, strength, lens.x, lens.y);
			if (on.wind > 0.01) glowStroke(path, signal, on.wind * 0.8, p.x, p.y);

			const e = LENS * strength;
			if (strength > 0.01) {
				const ring = gtx!.createRadialGradient(lens.x, lens.y, e * 0.7, lens.x, lens.y, e * 1.35);
				ring.addColorStop(0, rgba(accent, 0));
				ring.addColorStop(0.5, rgba(accent, 0.2 * strength));
				ring.addColorStop(1, rgba(accent, 0));
				gtx!.fillStyle = ring;
				gtx!.beginPath();
				gtx!.arc(lens.x, lens.y, e * 1.35, 0, Math.PI * 2);
				gtx!.fill();
				gtx!.strokeStyle = rgba(accent, 0.45 * strength);
				gtx!.lineWidth = 1;
				gtx!.beginPath();
				gtx!.arc(lens.x, lens.y, e, 0, Math.PI * 2);
				gtx!.stroke();
			}

			for (const q of pushes) {
				if (!q.flare) continue;
				const f = 1 - q.t / 0.7;
				if (f <= 0) continue;
				gtx!.strokeStyle = rgba(signal, 0.8 * f);
				gtx!.lineWidth = 2 * f + 0.5;
				gtx!.beginPath();
				gtx!.arc(q.x, q.y, (1 - f) * FLARE, 0, Math.PI * 2);
				gtx!.stroke();
			}

			if (starAlpha > 0) {
				// stars drift with the page, the nearer ones faster
				const off = reduced.matches ? 0 : scrollY * PARALLAX;
				const sign = vel.v > 0 ? 1 : -1;
				gtx!.lineCap = 'round';
				for (const s of stars) {
					const sy = (((s.y - off * s.depth) % h) + h) % h;
					const [x, y] = bend(s.x, sy);
					// stars caught in the Einstein ring flare up
					const caught = e > 1 && Math.abs(Math.hypot(x - lens.x, y - lens.y) - e) < 8;
					gtx!.lineWidth = s.r;
					// while scrolling, a fading tail behind it, bent through the lens
					const len = Math.min(STREAK, Math.abs(vel.v) * STREAK_PER * s.depth);
					if (len > 2) {
						const near = Math.exp(-Math.hypot(x - lens.x, y - lens.y) / (LENS * 2.5));
						gtx!.strokeStyle = near * strength > 0.25 ? rgba(white, 1) : s.c;
						let ax = x;
						let ay = y;
						for (let k = 1; k <= 6; k++) {
							const [bx, by] = bend(s.x, sy + sign * len * (k / 6));
							gtx!.globalAlpha = starAlpha * (0.75 * s.a + 0.25) * (1 - (k - 1) / 6);
							gtx!.beginPath();
							gtx!.moveTo(ax, ay);
							gtx!.lineTo(bx, by);
							gtx!.stroke();
							ax = bx;
							ay = by;
						}
					}
					gtx!.globalAlpha = caught ? 1 : starAlpha * s.a;
					gtx!.fillStyle = caught ? rgba(accent, 1) : s.c;
					const r = caught ? s.r + 0.8 : s.r;
					gtx!.fillRect(x - r / 2, y - r / 2, r, r);
				}
				gtx!.globalAlpha = 1;
			}

			const settling =
				(['lens', 'wind'] as Mode[]).some((m) => Math.abs(ton[m] - on[m]) > 0.01) ||
				lens.scroll > 0.005 ||
				Math.abs(vel.v) > 2;
			const moving =
				Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.5 ||
				(strength > 0.01 && Math.abs(lens.x - p.tx) + Math.abs(lens.y - p.ty) > 0.5 && mouse);
			raf = moving || settling || pushes.length ? requestAnimationFrame(draw) : 0;
			if (!raf) last = 0;
		}

		function kick() {
			if (!raf) raf = requestAnimationFrame(draw);
		}

		function focus(mode: Mode | null) {
			for (const m of ['lens', 'wind'] as Mode[]) ton[m] = m === mode ? 1 : 0;
		}

		function sectionMode(target: EventTarget | null): Mode | null {
			const el = target as Element | null;
			// a section marked data-calm keeps the backdrop still
			if (el?.closest?.('[data-calm]')) return null;
			return el?.closest?.('[data-fx="lens"]') ? 'lens' : 'wind';
		}

		function onMove(e: PointerEvent) {
			if (reduced.matches || e.pointerType === 'touch') return;
			if (!mouse) {
				p.x = p.lx = lens.x = e.clientX;
				p.y = p.ly = lens.y = e.clientY;
			}
			mouse = true;
			p.tx = e.clientX;
			p.ty = e.clientY;
			const mode = sectionMode(e.target);
			focus(mode);
			if (mode === 'wind') {
				// lay a push every so often along the pointer's path, stronger the faster it moves
				const step = Math.hypot(e.clientX - p.lx, e.clientY - p.ly);
				if (step > 14) {
					pushes.push({
						x: p.lx,
						y: p.ly,
						s: Math.min(9, step * 0.22),
						r: WIND,
						t: 0,
						flare: false
					});
					if (pushes.length > 60) pushes.shift();
					p.lx = e.clientX;
					p.ly = e.clientY;
				}
			} else {
				p.lx = e.clientX;
				p.ly = e.clientY;
			}
			kick();
		}

		function onDown(e: PointerEvent) {
			if (reduced.matches || e.pointerType === 'touch' || e.button !== 0) return;
			if (sectionMode(e.target) !== 'wind') return;
			// only a click on empty space, never one meant for a link, tab or control
			const el = e.target as Element | null;
			if (el?.closest?.('a, button, input, textarea, select, label, [role]')) return;
			pushes.push({ x: e.clientX, y: e.clientY, s: 34, r: FLARE / 2, t: 0, flare: true });
			kick();
		}

		function onScroll() {
			const now = performance.now();
			const dy = scrollY - lastScroll;
			// after a pause, time the first step as if from the previous frame, not from the pause
			const dt = Math.min(100, Math.max(16, now - lastScrollAt));
			lastScroll = scrollY;
			lastScrollAt = now;
			if (reduced.matches) return;
			const speed = (dy / dt) * 1000;
			lens.tscroll = Math.min(1, Math.max(lens.tscroll, Math.abs(speed) / SCROLL_FULL));
			if (dy) {
				vel.dir = Math.sign(dy);
				// keep the fastest recent speed, unless the page turned round
				if (Math.abs(speed) > Math.abs(vel.tv) || Math.sign(speed) !== Math.sign(vel.tv))
					vel.tv = speed;
			}
			// the page moved under a still pointer: pick up the section it is over now
			if (mouse) focus(sectionMode(document.elementFromPoint(p.tx, p.ty)));
			kick();
		}

		function release() {
			mouse = false;
			focus(null);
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
		addEventListener('pointerdown', onDown, { passive: true });
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('pointercancel', release);
		document.documentElement.addEventListener('pointerleave', release);
		addEventListener('blur', release);
		return () => {
			cancelAnimationFrame(raf);
			themeObserver.disconnect();
			removeEventListener('resize', resize);
			removeEventListener('pointermove', onMove);
			removeEventListener('pointerdown', onDown);
			removeEventListener('scroll', onScroll);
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
	<!-- once the canvas runs it draws the stars itself, so they can bend with the grid -->
	<div class="stars absolute inset-0" class:hidden={live}></div>
	<canvas bind:this={glowCanvas} class="absolute inset-0 h-full w-full"></canvas>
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
