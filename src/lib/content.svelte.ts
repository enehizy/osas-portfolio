/**
 * Content loader: the ONLY place components get content from.
 *
 * Content lives as JSON in src/content/ and is edited in the CMS at /admin. It is imported at
 * build time, cleaned (trimmed strings, defaults, sorted lists, safe URLs) and exposed as one
 * reactive `content` object. The CMS live preview swaps in unsaved drafts with `applyPreview()`.
 */

type Raw = Record<string, unknown>;

const glob = (files: Record<string, unknown>) =>
	Object.fromEntries(
		Object.entries(files).map(([path, data]) => [
			path
				.split('/')
				.pop()!
				.replace(/\.json$/, ''),
			data as Raw
		])
	);

const raw = {
	site: glob(
		import.meta.glob('/src/content/settings/site.json', { eager: true, import: 'default' })
	).site,
	home: glob(import.meta.glob('/src/content/pages/home.json', { eager: true, import: 'default' }))
		.home,
	notFound: glob(
		import.meta.glob('/src/content/pages/not-found.json', { eager: true, import: 'default' })
	)['not-found'],
	cv: glob(import.meta.glob('/src/content/pages/cv.json', { eager: true, import: 'default' })).cv,
	projects: glob(
		import.meta.glob('/src/content/projects/*.json', { eager: true, import: 'default' })
	),
	services: glob(
		import.meta.glob('/src/content/services/*.json', { eager: true, import: 'default' })
	),
	skills: glob(import.meta.glob('/src/content/skills/*.json', { eager: true, import: 'default' }))
};

// ---------------------------------------------------------------------------------------------
// Cleaning helpers
// ---------------------------------------------------------------------------------------------

/** Objects that are real nested data, not just CMS field groups (none yet — add names here). */
const KEEP_NESTED = new Set<string>([]);

const isPlainObject = (v: unknown): v is Raw =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * The CMS splits long forms into collapsible groups (`widget: object`). Flatten one level of
 * those groups so the site reads every field by its own name, whichever group it sits in.
 */
function flatten(data: unknown): Raw {
	if (!isPlainObject(data)) return {};
	const out: Raw = {};
	for (const [key, value] of Object.entries(data)) {
		if (isPlainObject(value) && !KEEP_NESTED.has(key)) Object.assign(out, value);
		else out[key] = value;
	}
	return out;
}

const str = (v: unknown, fallback = ''): string =>
	typeof v === 'string' && v.trim() ? v.trim() : fallback;

const num = (v: unknown, fallback = 0): number =>
	typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const strList = (v: unknown): string[] =>
	Array.isArray(v) ? v.map((s) => str(s)).filter(Boolean) : [];

/** Keep only links that are safe to put in an href or src. */
function cleanUrl(v: unknown): string {
	const s = str(v);
	if (!s) return '';
	if (s.startsWith('/') && !s.startsWith('//')) return s;
	if (/^blob:/.test(s)) return s; // unsaved uploads in the CMS preview
	try {
		const url = new URL(s);
		return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : '';
	} catch {
		return '';
	}
}

function cleanEmail(v: unknown): string {
	const s = str(v).replace(/^mailto:/i, '');
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
}

export interface Framing {
	zoom: number;
	x: number;
	y: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Parse the photo framing string `"zoom x y"` (e.g. `"150 40 20"`). */
export function parseFraming(v: unknown): Framing {
	const [zoom, x, y] = str(v).split(/\s+/).map(Number);
	return {
		zoom: Number.isFinite(zoom) ? clamp(zoom, 100, 300) : 100,
		x: Number.isFinite(x) ? clamp(x, 0, 100) : 50,
		y: Number.isFinite(y) ? clamp(y, 0, 100) : 50
	};
}

const byOrder = <T extends { order: number; sortName: string }>(a: T, b: T) =>
	a.order - b.order || a.sortName.localeCompare(b.sortName);

// ---------------------------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------------------------

function buildSite(data: unknown) {
	const d = flatten(data);
	const siteName = str(d.siteName, 'Osamudiame Enehizena');
	return {
		siteName,
		pageTitle: str(d.pageTitle, siteName),
		email: cleanEmail(d.email),
		githubUrl: cleanUrl(d.githubUrl),
		twitterUrl: cleanUrl(d.twitterUrl),
		linkedinUrl: cleanUrl(d.linkedinUrl),
		footerText: str(d.footerText)
	};
}

function buildHome(data: unknown) {
	const d = flatten(data);
	return {
		heroImage: cleanUrl(d.heroImage),
		heroImageFraming: parseFraming(d.heroImageFraming),
		heroImageAlt: str(d.heroImageAlt),
		heroEyebrow: str(d.heroEyebrow),
		heroHeading: str(d.heroHeading),
		heroSubheading: str(d.heroSubheading),
		heroIntro: str(d.heroIntro),
		heroProjectsButtonLabel: str(d.heroProjectsButtonLabel),
		heroContactButtonLabel: str(d.heroContactButtonLabel),
		servicesAccent: str(d.servicesAccent),
		projectsAccent: str(d.projectsAccent),
		skillsAccent: str(d.skillsAccent),
		aboutAccent: str(d.aboutAccent),
		contactAccent: str(d.contactAccent),
		servicesHeading: str(d.servicesHeading, 'Services'),
		servicesCountLabel: str(d.servicesCountLabel),
		servicesCtaLabel: str(d.servicesCtaLabel),
		servicesTapLabel: str(d.servicesTapLabel),
		projectsHeading: str(d.projectsHeading, 'Projects'),
		webProjectLabel: str(d.webProjectLabel, 'Web Application'),
		mobileProjectLabel: str(d.mobileProjectLabel, 'Mobile Application'),
		technologiesLabel: str(d.technologiesLabel, 'Technologies'),
		skillsHeading: str(d.skillsHeading, 'Technical Skills'),
		aboutHeading: str(d.aboutHeading, 'About Me'),
		aboutParagraphs: strList(d.aboutParagraphs),
		contactHeading: str(d.contactHeading),
		contactNavLabel: str(d.contactNavLabel, 'Contact'),
		contactText: str(d.contactText),
		contactEmailButtonLabel: str(d.contactEmailButtonLabel, 'Send Email'),
		contactGithubButtonLabel: str(d.contactGithubButtonLabel, 'GitHub')
	};
}

function buildNotFound(data: unknown) {
	const d = flatten(data);
	return {
		heading: str(d.notFoundHeading, 'Page Not Found'),
		message: str(d.notFoundMessage),
		buttonLabel: str(d.notFoundButtonLabel, 'Go Home')
	};
}

function buildCv(data: unknown) {
	const d = flatten(data);
	const updated = str(d.cvUpdated);
	const date = /^\d{4}-\d{2}-\d{2}/.test(updated)
		? new Date(`${updated.slice(0, 10)}T00:00:00Z`)
		: null;
	return {
		file: cleanUrl(d.cvFile),
		updated: date && !Number.isNaN(date.getTime()) ? updated.slice(0, 10) : '',
		heading: str(d.cvHeading, 'Curriculum Vitae'),
		intro: str(d.cvIntro),
		navLabel: str(d.cvNavLabel, 'CV'),
		buttonLabel: str(d.cvButtonLabel, 'View CV'),
		downloadLabel: str(d.cvDownloadLabel, 'Download PDF'),
		openLabel: str(d.cvOpenLabel, 'Open in new tab'),
		updatedLabel: str(d.cvUpdatedLabel, 'Last updated')
	};
}

export interface Project {
	id: string;
	name: string;
	kind: 'web' | 'mobile';
	description: string;
	technologies: string[];
	image: string;
	imageFraming: Framing;
	video: string;
	visitUrl: string;
}

function buildProjects(entries: Record<string, Raw>) {
	const all = Object.entries(entries)
		.map(([id, data]) => {
			const d = flatten(data);
			return {
				id,
				name: str(d.name, 'Untitled project'),
				kind: d.kind === 'mobile' ? ('mobile' as const) : ('web' as const),
				order: num(d.order, 999),
				sortName: str(d.name),
				description: str(d.description),
				technologies: strList(d.technologies),
				image: cleanUrl(d.image),
				imageFraming: parseFraming(d.imageFraming),
				video: cleanUrl(d.video),
				visitUrl: cleanUrl(d.visitUrl)
			};
		})
		.sort(byOrder)
		.map(({ order: _order, sortName: _sortName, ...project }): Project => project);
	return {
		web: all.filter((p) => p.kind === 'web'),
		mobile: all.filter((p) => p.kind === 'mobile')
	};
}

export const SERVICE_ICONS = [
	'globe',
	'smartphone',
	'zap',
	'plug',
	'code',
	'layers',
	'server'
] as const;
export type ServiceIcon = (typeof SERVICE_ICONS)[number];

export interface Service {
	id: string;
	title: string;
	description: string;
	icon: ServiceIcon;
	/** Short Japanese label that flashes on the domino when the knock hits it. */
	accent: string;
}

function buildServices(entries: Record<string, Raw>): Service[] {
	return Object.entries(entries)
		.map(([id, data]) => {
			const d = flatten(data);
			const icon = SERVICE_ICONS.find((i) => i === d.icon) ?? 'globe';
			return {
				id,
				title: str(d.title, 'Untitled service'),
				description: str(d.description),
				icon,
				accent: str(d.accent),
				order: num(d.order, 999),
				sortName: str(d.title)
			};
		})
		.sort(byOrder)
		.map(({ order: _order, sortName: _sortName, ...service }) => service);
}

export interface Skill {
	id: string;
	name: string;
	logo: string;
	/** A one-colour logo (Expo, WebRTC…): drawn in the text colour so it shows in both themes. */
	monoLogo: boolean;
}

function buildSkills(entries: Record<string, Raw>): Skill[] {
	return Object.entries(entries)
		.map(([id, data]) => {
			const d = flatten(data);
			return {
				id,
				name: str(d.name),
				logo: cleanUrl(d.logo),
				monoLogo: d.monoLogo === true,
				order: num(d.order, 999),
				sortName: str(d.name)
			};
		})
		.filter((s) => s.name)
		.sort(byOrder)
		.map(({ order: _order, sortName: _sortName, ...skill }) => skill);
}

// ---------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------

export const content = $state({
	site: buildSite(raw.site),
	home: buildHome(raw.home),
	notFound: buildNotFound(raw.notFound),
	cv: buildCv(raw.cv),
	projects: buildProjects(raw.projects),
	services: buildServices(raw.services),
	skills: buildSkills(raw.skills)
});

/**
 * The home page's sections that have something to show, in order, with the short label the
 * header's navigation uses. Section numbers (01, 02…) follow this list.
 */
export function homeSections(): { id: string; label: string }[] {
	const { home, services, projects, skills } = content;
	return [
		services.length && { id: 'services', label: home.servicesHeading },
		(projects.web.length || projects.mobile.length) && {
			id: 'projects',
			label: home.projectsHeading
		},
		skills.length && { id: 'skills', label: home.skillsHeading },
		home.aboutParagraphs.length && { id: 'about', label: home.aboutHeading },
		{ id: 'contact', label: home.contactNavLabel }
	].filter((s): s is { id: string; label: string } => !!s);
}

/** Every CMS collection / file that has a live preview. Keep in sync with static/admin/cms.js. */
export const PREVIEW_KEYS = [
	'site',
	'home',
	'cv',
	'not-found',
	'projects',
	'services',
	'skills'
] as const;
export type PreviewKey = (typeof PREVIEW_KEYS)[number];

export const isPreviewKey = (key: string): key is PreviewKey =>
	(PREVIEW_KEYS as readonly string[]).includes(key);

/** Replace one file or collection entry with an unsaved CMS draft (live preview only). */
export function applyPreview(key: PreviewKey, slug: string, draft: unknown) {
	const entry = isPlainObject(draft) ? draft : {};
	const id = slug || '__draft__';
	switch (key) {
		case 'site':
			content.site = buildSite(entry);
			break;
		case 'home':
			content.home = buildHome(entry);
			break;
		case 'not-found':
			content.notFound = buildNotFound(entry);
			break;
		case 'cv':
			content.cv = buildCv(entry);
			break;
		case 'projects':
			content.projects = buildProjects({ ...raw.projects, [id]: entry });
			break;
		case 'services':
			content.services = buildServices({ ...raw.services, [id]: entry });
			break;
		case 'skills':
			content.skills = buildSkills({ ...raw.skills, [id]: entry });
			break;
	}
}
