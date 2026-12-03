<script lang="ts">
	import { ArrowDownRight, FileText, Mail, X as Twitter } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { decode, reveal } from '#lib/actions.ts';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import ProjectShowcase from '#lib/components/ProjectShowcase.svelte';
	import ServicesDomino from '#lib/components/ServicesDomino.svelte';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content, homeSections } from '#lib/content.svelte.ts';

	/** The CMS preview shows every item, so edits are always visible. */
	let { expandAll = false }: { expandAll?: boolean } = $props();
	const home = $derived(content.home);
	const site = $derived(content.site);

	// Section numbers follow the sections that are actually shown.
	const sections = $derived(homeSections().map((s) => s.id));
	const num = (name: string) => sections.indexOf(name) + 1;
</script>

<!-- Hero -------------------------------------------------------------------------------------->
<section class="section relative overflow-hidden pt-14 md:pt-24">
	<div
		class="container grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16"
	>
		<div use:reveal>
			{#if home.heroEyebrow}
				<p class="kicker mb-6 flex items-center gap-3">
					<span class="inline-block h-px w-10 bg-signal" aria-hidden="true"></span>
					{home.heroEyebrow}
				</p>
			{/if}
			<h1
				class="text-glow text-[clamp(2rem,11vw,2.6rem)] leading-[1.02] font-bold sm:text-6xl lg:text-7xl"
				aria-label={home.heroHeading}
			>
				<span use:decode={home.heroHeading} aria-hidden="true">{home.heroHeading}</span>
			</h1>
			{#if home.heroSubheading}
				<p class="mono mt-6 text-base text-signal md:text-lg">
					<span class="text-accent" aria-hidden="true">&gt;</span>
					<span class="cursor">{home.heroSubheading}</span>
				</p>
			{/if}
			{#if home.heroIntro}
				<p class="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground">
					{home.heroIntro}
				</p>
			{/if}
			<div class="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
				{#if home.heroProjectsButtonLabel && (content.projects.web.length || content.projects.mobile.length)}
					<a href="#projects" class="btn btn-primary">
						{home.heroProjectsButtonLabel}
						<ArrowDownRight class="h-4 w-4" />
					</a>
				{/if}
				{#if home.heroContactButtonLabel && site.email}
					<a href="mailto:{site.email}" class="btn btn-ghost">
						<Mail class="h-4 w-4" />
						{home.heroContactButtonLabel}
					</a>
				{/if}
				{#if content.cv.file}
					<a href={resolve('/cv')} class="btn btn-ghost">
						<FileText class="h-4 w-4" />
						{content.cv.buttonLabel}
					</a>
				{/if}
			</div>
		</div>

		{#if home.heroImage}
			<div class="relative mx-auto w-full max-w-md lg:max-w-none" use:reveal={150}>
				<!-- orbit rings -->
				<div
					class="pointer-events-none absolute -inset-8 rounded-full border border-dashed border-line-strong opacity-50 motion-safe:animate-[spin_80s_linear_infinite]"
					aria-hidden="true"
				></div>
				<div class="hud-panel hud-corners p-3" style="--corner: var(--accent)">
					<div class="relative overflow-hidden bg-[#02040a]">
						<FramedImage
							src={home.heroImage}
							alt={home.heroImageAlt}
							framing={home.heroImageFraming}
							priority
							class="aspect-[4/5] w-full saturate-[.85]"
						/>
						<div
							class="mono absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-3 text-[0.65rem] tracking-[0.2em] text-white/80 uppercase"
							aria-hidden="true"
						>
							<span class="flex items-center gap-2">
								<span class="h-2 w-2 animate-pulse rounded-full bg-red-500"></span>CAM-01
							</span>
							<span>REC ●</span>
						</div>
						{#if home.heroEyebrow || home.heroSubheading}
							<div
								class="mono absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 to-transparent p-4 pt-10 text-xs text-white/90"
							>
								<p class="tracking-[0.2em] text-[#3ee6ff] uppercase">{home.heroEyebrow}</p>
								<p class="mt-1 text-white/70">{home.heroSubheading}</p>
							</div>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>

<!-- Services ---------------------------------------------------------------------------------->
<ServicesDomino
	services={content.services}
	index={num('services')}
	title={home.servicesHeading}
	accent={home.servicesAccent}
	countLabel={home.servicesCountLabel}
	ctaLabel={home.servicesCtaLabel}
	tapLabel={home.servicesTapLabel}
	interactive={!expandAll}
/>

<!-- Projects ---------------------------------------------------------------------------------->
<ProjectShowcase
	web={content.projects.web}
	mobile={content.projects.mobile}
	index={num('projects')}
	title={home.projectsHeading}
	accent={home.projectsAccent}
	sectionId="projects"
	webLabel={home.webProjectLabel}
	mobileLabel={home.mobileProjectLabel}
	technologiesLabel={home.technologiesLabel}
	autoplay={!expandAll}
/>

<!-- Skills ------------------------------------------------------------------------------------>
{#if content.skills.length}
	<section id="skills" class="section">
		<div class="container">
			<SectionHeader index={num('skills')} title={home.skillsHeading} accent={home.skillsAccent} />
		</div>
		<div class="border-y border-line bg-panel py-6 backdrop-blur-sm" use:reveal>
			<div class="ticker">
				<ul class="ticker-track" aria-label={home.skillsHeading}>
					{#each [...content.skills, ...content.skills] as skill, i (i)}
						<li
							class="group flex items-center gap-3 px-8"
							aria-hidden={i >= content.skills.length ? 'true' : undefined}
						>
							{#if skill.logo && skill.monoLogo}
								<span
									class="mono-logo h-8 w-8 shrink-0 bg-muted-foreground transition-colors duration-300 group-hover:bg-accent [@media(hover:none)]:bg-foreground"
									style="--logo: url({JSON.stringify(skill.logo)})"
								></span>
							{:else if skill.logo}
								<img
									src={skill.logo}
									alt=""
									class="h-8 w-8 object-contain opacity-80 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0 [@media(hover:none)]:opacity-100 [@media(hover:none)]:grayscale-0"
									loading="lazy"
								/>
							{/if}
							<span class="mono text-sm font-medium tracking-wider whitespace-nowrap">
								{skill.name}
							</span>
							<span class="ml-8 text-xs text-accent" aria-hidden="true">◆</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</section>
{/if}

<!-- About ------------------------------------------------------------------------------------->
{#if home.aboutParagraphs.length}
	<section id="about" class="section">
		<div class="container">
			<SectionHeader index={num('about')} title={home.aboutHeading} accent={home.aboutAccent} />
			<div class="hud-panel hud-corners mx-auto max-w-4xl" use:reveal>
				<div
					class="mono flex items-center justify-between border-b border-line px-5 py-3 text-xs text-muted-foreground"
					aria-hidden="true"
				>
					<span class="flex gap-1.5">
						<span class="h-2.5 w-2.5 bg-accent"></span>
						<span class="h-2.5 w-2.5 bg-signal"></span>
						<span class="h-2.5 w-2.5 bg-line-strong"></span>
					</span>
					<span class="ml-4 min-w-0 truncate tracking-[0.2em] uppercase">~/profile.log</span>
				</div>
				<div class="space-y-6 p-6 text-lg leading-relaxed md:p-10 md:text-xl">
					{#each home.aboutParagraphs as paragraph, i (i)}
						<p class={i === home.aboutParagraphs.length - 1 ? 'cursor' : ''}>
							<span class="mono mr-3 text-sm text-signal select-none" aria-hidden="true">
								{String(i + 1).padStart(2, '0')}
							</span>{paragraph}
						</p>
					{/each}
				</div>
			</div>
		</div>
	</section>
{/if}

<!-- Contact ----------------------------------------------------------------------------------->
<section id="contact" class="section">
	<div class="container">
		<div
			class="hud-panel hud-corners relative overflow-hidden px-6 py-16 text-center md:px-16 md:py-24"
			style="--corner: var(--accent)"
			use:reveal
		>
			<div
				class="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_50%_0%,var(--glow),transparent_70%)]"
				aria-hidden="true"
			></div>
			<div class="relative">
				<p class="kicker mb-6 flex items-center justify-center gap-3">
					<span aria-hidden="true">//</span>
					<span>{String(num('contact')).padStart(2, '0')}</span>
					{#if home.contactAccent}<span class="jp text-accent normal-case">
							{home.contactAccent}
						</span>{/if}
				</p>
				<h2
					class="text-glow mx-auto max-w-3xl text-4xl leading-tight font-bold sm:text-5xl md:text-6xl"
				>
					{home.contactHeading}
				</h2>
				{#if home.contactText}
					<p class="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">{home.contactText}</p>
				{/if}

				<div class="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
					{#if site.email}
						<a href="mailto:{site.email}" class="btn btn-primary">
							<Mail class="h-4 w-4" />
							{home.contactEmailButtonLabel}
						</a>
					{/if}
					{#if site.githubUrl}
						<a
							href={site.githubUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="btn btn-ghost"
						>
							<Github class="h-4 w-4" />
							{home.contactGithubButtonLabel}
						</a>
					{/if}
					{#if content.cv.file}
						<a href={resolve('/cv')} class="btn btn-ghost">
							<FileText class="h-4 w-4" />
							{content.cv.buttonLabel}
						</a>
					{/if}
				</div>

				<div class="mt-10 flex justify-center gap-3">
					{#if site.githubUrl}
						<a
							href={site.githubUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="icon-btn"
							aria-label="GitHub"
						>
							<Github class="h-[18px] w-[18px]" />
						</a>
					{/if}
					{#if site.twitterUrl}
						<a
							href={site.twitterUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="icon-btn"
							aria-label="X / Twitter"
						>
							<Twitter class="h-[18px] w-[18px]" />
						</a>
					{/if}
					{#if site.linkedinUrl}
						<a
							href={site.linkedinUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="icon-btn"
							aria-label="LinkedIn"
						>
							<Linkedin class="h-[18px] w-[18px]" />
						</a>
					{/if}
				</div>
			</div>
		</div>
	</div>
</section>
