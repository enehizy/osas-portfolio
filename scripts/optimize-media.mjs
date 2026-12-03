#!/usr/bin/env node
/**
 * Shrinks media uploaded through the CMS so the live site loads quickly.
 *
 *   npm run optimize-media            convert anything new in static/images/uploads
 *   npm run optimize-media -- --dry   list what would change, touch nothing
 *
 * - JPG / PNG  -> WebP (quality 80, at most 1440px wide); the original is deleted.
 * - Large WebP -> resized in place to 1440px wide.
 * - MP4 / MOV / M4V / WebM -> H.264 MP4 (fits 1920x1200, at most 30fps, starts playing before
 *   it has fully downloaded). Needs ffmpeg; without it, videos are skipped with a note.
 *   Each finished video is tagged, so it is never compressed twice.
 * - Every reference in src/content/**.json is updated to the new file name.
 *
 * It also runs before `npm run build` on Vercel/CI (see "prebuild"), so uploads published
 * straight from the CMS are optimized in production even if nobody ran it locally. There it
 * never fails the build: on any problem it prints a warning and the site builds as-is.
 */
import { spawnSync } from 'node:child_process';
import {
	existsSync,
	readdirSync,
	readFileSync,
	renameSync,
	statSync,
	unlinkSync,
	writeFileSync
} from 'node:fs';
import { extname, join, basename } from 'node:path';

const UPLOADS = 'static/images/uploads';
const PUBLIC = '/images/uploads';
const CONTENT = 'src/content';
const MAX_WIDTH = 1440;
const TAG = 'optimize-media';
const IMAGE = new Set(['.jpg', '.jpeg', '.png']);
const VIDEO = new Set(['.mp4', '.mov', '.m4v', '.webm']);

const args = new Set(process.argv.slice(2));
const dry = args.has('--dry');
const ci = Boolean(process.env.CI || process.env.VERCEL);

if (args.has('--ci-only') && !ci) process.exit(0); // the prebuild hook only acts on CI

const kb = (n) => `${Math.round(n / 1024)} KB`;
const size = (f) => statSync(f).size;
const renames = new Map(); // old public path -> new public path
let changed = 0;

function hasTool(cmd) {
	return spawnSync(cmd, ['-version'], { stdio: 'ignore' }).status === 0;
}

async function images() {
	let sharp;
	try {
		sharp = (await import('sharp')).default;
	} catch {
		console.warn('! sharp is not installed (run npm install): images skipped');
		return;
	}
	for (const name of readdirSync(UPLOADS)) {
		const ext = extname(name).toLowerCase();
		const src = join(UPLOADS, name);
		if (!statSync(src).isFile()) continue;

		if (IMAGE.has(ext)) {
			const outName = basename(name, extname(name)) + '.webp';
			const out = join(UPLOADS, outName);
			if (dry) {
				console.log(`would convert ${name} -> ${outName}`);
				continue;
			}
			const before = size(src);
			const buf = await sharp(src)
				.rotate() // respect the camera's orientation
				.resize({ width: MAX_WIDTH, withoutEnlargement: true })
				.webp({ quality: 80, effort: 6 })
				.toBuffer();
			writeFileSync(out, buf);
			unlinkSync(src);
			renames.set(`${PUBLIC}/${name}`, `${PUBLIC}/${outName}`);
			changed++;
			console.log(`✓ ${name} -> ${outName}  ${kb(before)} -> ${kb(buf.length)}`);
		} else if (ext === '.webp') {
			const { width = 0 } = await sharp(src).metadata();
			if (width <= MAX_WIDTH) continue;
			if (dry) {
				console.log(`would resize ${name} (${width}px wide)`);
				continue;
			}
			const before = size(src);
			const buf = await sharp(src)
				.resize({ width: MAX_WIDTH })
				.webp({ quality: 80, effort: 6 })
				.toBuffer();
			writeFileSync(src, buf);
			changed++;
			console.log(`✓ ${name} resized  ${kb(before)} -> ${kb(buf.length)}`);
		}
	}
}

function isTagged(file) {
	const r = spawnSync(
		'ffprobe',
		['-v', 'error', '-show_entries', 'format_tags=comment', '-of', 'default=nw=1:nk=1', file],
		{ encoding: 'utf8' }
	);
	return r.stdout.trim() === TAG;
}

function videos() {
	const list = readdirSync(UPLOADS).filter((n) => VIDEO.has(extname(n).toLowerCase()));
	if (!list.length) return;
	if (!hasTool('ffmpeg') || !hasTool('ffprobe')) {
		const todo = list.length;
		console.warn(
			`! ffmpeg not found: ${todo} video(s) not checked (install it, e.g. brew install ffmpeg)`
		);
		return;
	}
	for (const name of list) {
		const src = join(UPLOADS, name);
		if (isTagged(src)) continue;
		const outName = basename(name, extname(name)) + '.mp4';
		const out = join(UPLOADS, outName);
		if (dry) {
			console.log(`would re-encode ${name} -> ${outName}`);
			continue;
		}
		const tmp = join(UPLOADS, `.${outName}.tmp.mp4`);
		const before = size(src);
		const r = spawnSync(
			'ffmpeg',
			[
				'-v',
				'error',
				'-y',
				'-i',
				src,
				'-vf',
				"scale='min(1920,iw)':'min(1200,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps='min(30,source_fps)'",
				'-c:v',
				'libx264',
				'-preset',
				'slow',
				'-crf',
				'27',
				'-profile:v',
				'high',
				'-pix_fmt',
				'yuv420p',
				'-c:a',
				'aac',
				'-b:a',
				'96k',
				'-movflags',
				'+faststart',
				'-metadata',
				`comment=${TAG}`,
				tmp
			],
			{ stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' }
		);
		if (r.status !== 0) {
			if (existsSync(tmp)) unlinkSync(tmp);
			console.warn(`! could not re-encode ${name}: ${r.stderr.trim().split('\n').pop()}`);
			continue;
		}
		// keep whichever is smaller, so an already-tiny upload never grows
		if (size(tmp) >= before && extname(name).toLowerCase() === '.mp4') {
			unlinkSync(tmp);
			spawnSync('ffmpeg', [
				'-v',
				'error',
				'-y',
				'-i',
				src,
				'-c',
				'copy',
				'-movflags',
				'+faststart',
				'-metadata',
				`comment=${TAG}`,
				tmp
			]);
			renameSync(tmp, out);
			changed++;
			console.log(`✓ ${name} already small, tagged as done`);
			continue;
		}
		const after = size(tmp);
		renameSync(tmp, out);
		if (out !== src) {
			unlinkSync(src);
			renames.set(`${PUBLIC}/${name}`, `${PUBLIC}/${outName}`);
		}
		changed++;
		console.log(`✓ ${name} -> ${outName}  ${kb(before)} -> ${kb(after)}`);
	}
}

function jsonFiles(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
		const p = join(dir, d.name);
		if (d.isDirectory()) return jsonFiles(p);
		return d.name.endsWith('.json') ? [p] : [];
	});
}

function updateContent() {
	if (!renames.size) return;
	for (const file of jsonFiles(CONTENT)) {
		const text = readFileSync(file, 'utf8');
		let next = text;
		for (const [from, to] of renames) next = next.split(`"${from}"`).join(`"${to}"`);
		if (next !== text) {
			writeFileSync(file, next);
			console.log(`  updated ${file}`);
		}
	}
}

try {
	await images();
	videos();
	updateContent();
	if (!dry && !changed) console.log('Media is already optimized.');
} catch (err) {
	if (!ci) throw err;
	console.warn(`! optimize-media failed, building with the files as they are: ${err.message}`);
}
