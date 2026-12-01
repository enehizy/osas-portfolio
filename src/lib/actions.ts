import type { Action } from 'svelte/action';

const reducedMotion = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fade/slide an element in the first time it scrolls into view. */
export const reveal: Action<HTMLElement, number | undefined> = (node, delay = 0) => {
	if (reducedMotion() || typeof IntersectionObserver === 'undefined') return;
	node.classList.add('reveal-init');
	node.style.transitionDelay = `${delay}ms`;
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				node.classList.add('reveal-in');
				observer.disconnect();
			}
		},
		{ rootMargin: '0px 0px -8% 0px' }
	);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
};

const GLYPHS = 'アイウエオカキクケコサシスセソ01<>/#$%*+=ABCDEFXYZ';

/**
 * "Decode" text: letters resolve from random glyphs, left to right. Runs whenever the text
 * changes (e.g. live CMS preview). The final text is always set, so it's accessible.
 */
export const decode: Action<HTMLElement, string> = (node, text) => {
	let frame = 0;

	function run(target: string) {
		cancelAnimationFrame(frame);
		if (reducedMotion() || !target) {
			node.textContent = target;
			return;
		}
		const start = performance.now();
		const duration = Math.min(1400, 300 + target.length * 35);
		const tick = (now: number) => {
			const progress = Math.min(1, (now - start) / duration);
			const settled = Math.floor(progress * target.length);
			let out = target.slice(0, settled);
			for (let i = settled; i < target.length; i++) {
				out += target[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
			}
			node.textContent = out;
			if (progress < 1) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
	}

	run(text);
	return {
		update: run,
		destroy: () => cancelAnimationFrame(frame)
	};
};
