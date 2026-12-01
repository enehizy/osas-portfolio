<script lang="ts">
	import {
		ArrowDownRight,
		Code,
		FileText,
		Globe,
		Layers,
		Mail,
		Plug,
		Server,
		Smartphone,
		X as Twitter,
		Zap
	} from '@lucide/svelte';
	import type { Component } from 'svelte';
	import { resolve } from '$app/paths';
	import { decode, reveal } from '#lib/actions.ts';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import ProjectGrid from '#lib/components/ProjectGrid.svelte';
	import SectionHeader from '#lib/components/hud/SectionHeader.svelte';
	import ShowMore from '#lib/components/hud/ShowMore.svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content, type ServiceIcon } from '#lib/content.svelte.ts';

	/** The CMS preview shows every item, so edits are always visible. */
	let { expandAll = false }: { expandAll?: boolean } = $props();
	let servicesExpanded = $state(false);
	const servicesOpen = $derived(expandAll || servicesExpanded);

	const icons: Record<ServiceIcon, Component> = {
		globe: Globe,
		smartphone: Smartphone,
		zap: Zap,
		plug: Plug,
		code: Code,
		layers: Layers,
		server: Server
	};

	const home = $derived(content.home);
	const site = $derived(content.site);

	// Section numbers follow the sections that are actually shown.
	const sections = $derived(
		[
			content.services.length && 'services',
			content.projects.web.length && 'web',
			content.projects.mobile.length && 'mobile',
			content.skills.length && 'skills',
			home.aboutParagraphs.length && 'about',
			'contact'
		].filter(Boolean) as string[]
	);
	const num = (name: string) => sections.indexOf(name) + 1;
	const firstProjects = $derived(
		content.projects.web.length ? '#web-projects' : '#mobile-projects'
	);
</script>

<!-- Hero -------------------------------------------------------------------------------------->
<section class="relative overflow-hidden pt-14 pb-20 md:pt-24 md:pb-32">
	<div class="container grid items-center gap-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
		<div use:reveal>
			{#if home.heroEyebrow}
				<p class="kicker mb-6 flex items-center gap-3">
					<span class="inline-block h-px w-10 bg-signal" aria-hidden="true"></span>
					{home.heroEyebrow}
				</p>
			{/if}
			<h1
				class="text-glow text-[2.6rem] leading-[1.02] font-bold sm:text-6xl lg:text-7xl"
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
			<div class="mt-10 flex flex-wrap gap-4">
				{#if home.heroProjectsButtonLabel && (content.projects.web.length || content.projects.mobile.length)}
					<a href={firstProjects} class="btn btn-primary">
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
					<div class="screen">
						<FramedImage
							src={home.heroImage}
							alt={home.heroImageAlt}
							framing={home.heroImageFraming}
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
{#if content.services.length}
	<section id="services" class="py-20 md:py-28">
		<div class="container">
			<SectionHeader
				index={num('services')}
				title={home.servicesHeading}
				accent={home.servicesAccent}
			>
				{#snippet meta()}
					<p class="mono text-right text-xs tracking-[0.2em] text-muted-foreground uppercase">
						<span class="text-3xl font-bold text-accent tabular-nums">
							{String(content.services.length).padStart(2, '0')}
						</span><br />{home.servicesCountLabel}
					</p>
				{/snippet}
			</SectionHeader>

			<div id="services-list" class="grid gap-5 md:grid-cols-2">
				{#each content.services as service, index (service.id)}
					{@const Icon = icons[service.icon]}
					<article
						class="hud-panel scan group relative overflow-hidden p-7 {!servicesOpen &&
						home.servicesVisible &&
						index >= home.servicesVisible
							? 'hidden'
							: ''} transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_0_50px_-18px_var(--glow)] md:p-9"
						use:reveal={(index % 2) * 90}
					>
						<!-- top light bar -->
						<span
							class="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-[0.15] bg-gradient-to-r from-accent to-signal transition-transform duration-500 group-hover:scale-x-100"
							aria-hidden="true"
						></span>
						<!-- watermark number -->
						<span
							class="mono pointer-events-none absolute -right-3 -bottom-10 text-[9rem] leading-none font-bold text-transparent opacity-50 transition-opacity duration-500 select-none [-webkit-text-stroke:1px_var(--line-strong)] group-hover:opacity-100"
							aria-hidden="true"
						>
							{String(index + 1).padStart(2, '0')}
						</span>

						<div class="relative">
							<div class="mb-8 flex items-center justify-between">
								<!-- hex icon -->
								<span
									class="relative grid h-16 w-16 place-items-center text-signal transition-colors duration-300 group-hover:text-accent"
								>
									<svg
										class="absolute inset-0 h-full w-full"
										viewBox="0 0 64 64"
										fill="none"
										aria-hidden="true"
									>
										<path
											d="M32 3 57 17.5v29L32 61 7 46.5v-29L32 3Z"
											stroke="currentColor"
											stroke-width="1.5"
											class="opacity-70"
										/>
										<path
											d="M32 10 51 21v22L32 54 13 43V21L32 10Z"
											fill="currentColor"
											class="opacity-[0.08]"
										/>
									</svg>
									<Icon class="relative h-6 w-6" />
								</span>
								<span
									class="mono text-[0.65rem] tracking-[0.25em] text-muted-foreground uppercase"
									aria-hidden="true"
								>
									mod.{String(index + 1).padStart(2, '0')}
								</span>
							</div>
							<h3 class="mb-3 text-2xl font-bold md:text-[1.75rem]">{service.title}</h3>
							<p class="max-w-md leading-relaxed text-muted-foreground">{service.description}</p>
						</div>
					</article>
				{/each}
			</div>
			<ShowMore
				bind:expanded={servicesExpanded}
				total={content.services.length}
				limit={expandAll ? 0 : home.servicesVisible}
				controls="services-list"
				sectionId="services"
				showAllLabel={home.showAllLabel}
				showLessLabel={home.showLessLabel}
			/>
		</div>
	</section>
{/if}

<!-- Projects ---------------------------------------------------------------------------------->
<ProjectGrid
	projects={content.projects.web}
	kind="web"
	index={num('web')}
	title={home.webProjectsHeading}
	accent={home.webAccent}
	sectionId="web-projects"
	limit={expandAll ? 0 : home.webVisible}
	showAllLabel={home.showAllLabel}
	showLessLabel={home.showLessLabel}
	typeLabel={home.webProjectLabel}
	technologiesLabel={home.technologiesLabel}
/>

<ProjectGrid
	projects={content.projects.mobile}
	kind="mobile"
	index={num('mobile')}
	title={home.mobileProjectsHeading}
	accent={home.mobileAccent}
	sectionId="mobile-projects"
	limit={expandAll ? 0 : home.mobileVisible}
	showAllLabel={home.showAllLabel}
	showLessLabel={home.showLessLabel}
	typeLabel={home.mobileProjectLabel}
	technologiesLabel={home.technologiesLabel}
/>

<!-- Skills ------------------------------------------------------------------------------------>
{#if content.skills.length}
	<section id="skills" class="py-20 md:py-28">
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
							{#if skill.logo}
								<img
									src={skill.logo}
									alt=""
									class="h-8 w-8 object-contain opacity-80 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0"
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
	<section id="about" class="py-20 md:py-28">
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
					<span class="tracking-[0.2em] uppercase">~/profile.log</span>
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
<section id="contact" class="py-20 md:py-28">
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
