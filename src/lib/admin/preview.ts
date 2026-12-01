/** Scroll the live preview to whatever the editor just changed. */

type Path = (string | number)[];

/** First leaf value that differs between two drafts. */
function firstChange(
	prev: unknown,
	next: unknown,
	path: Path = []
): { path: Path; value: unknown } | null {
	if (prev === next) return null;
	if (typeof next !== 'object' || next === null || typeof prev !== 'object' || prev === null) {
		return { path, value: next };
	}
	const keys = new Set([...Object.keys(next), ...Object.keys(prev)]);
	for (const key of keys) {
		const change = firstChange(
			(prev as Record<string, unknown>)[key],
			(next as Record<string, unknown>)[key],
			[...path, key]
		);
		if (change) return change;
	}
	return null;
}

function valueAt(obj: unknown, path: Path): unknown {
	return path.reduce<unknown>(
		(o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined),
		obj
	);
}

function findMedia(src: string): Element | null {
	let href: string;
	try {
		href = new URL(src, location.href).href;
	} catch {
		return null;
	}
	return (
		[...document.querySelectorAll<HTMLImageElement | HTMLVideoElement>('img, video')].find(
			(el) => el.currentSrc === href || el.src === href
		) ?? null
	);
}

const normalise = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

function findText(text: string): Element | null {
	const snippet = normalise(text).slice(0, 40);
	if (snippet.length < 2) return null;
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (normalise(node.textContent ?? '').includes(snippet)) return node.parentElement;
	}
	return null;
}

export function scrollToChange(prev: unknown, next: unknown) {
	if (prev === undefined) return; // first draft: stay at the top
	const change = firstChange(prev, next);
	if (!change || typeof change.value !== 'string') return;

	let target: Element | null = null;
	const key = String(change.path.at(-1) ?? '');
	if (key.endsWith('Framing')) {
		// Framing changed: scroll to the photo it belongs to.
		const image = valueAt(next, [...change.path.slice(0, -1), key.replace(/Framing$/, '')]);
		if (typeof image === 'string') target = findMedia(image);
	} else if (/^(\/|blob:|https?:)/.test(change.value)) {
		target = findMedia(change.value);
	}
	target ??= findText(change.value);
	if (!target) return;

	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	target.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
}
