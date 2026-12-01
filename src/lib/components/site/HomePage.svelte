<script lang="ts">
	import { Code, Globe, Layers, Plug, Server, Smartphone, X as Twitter, Zap } from '@lucide/svelte';
	import type { Component } from 'svelte';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import ProjectSlideshow from '#lib/components/ProjectSlideshow.svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { content, type ServiceIcon } from '#lib/content.svelte.ts';

	/**
	 * Home Page - Portfolio
	 * Design Philosophy: Minimalist Bold Typography
	 * - Light cream background (#f5f5f5) with black text / Dark theme option
	 * - Large, bold Georgia serif headlines
	 * - Dashed line separators
	 * - Clean, spacious layout
	 * - High contrast, professional aesthetic
	 */

	let { focusProjectId = undefined }: { focusProjectId?: string } = $props();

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
</script>

<!-- Hero Section -->
<section class="py-20 md:py-32">
	<div class="container">
		<div class="mx-auto max-w-4xl">
			{#if home.heroImage}
				<!-- Hero Image -->
				<div class="mb-12 md:mb-16">
					<FramedImage
						src={home.heroImage}
						alt={home.heroImageAlt}
						framing={home.heroImageFraming}
						class="h-64 w-full rounded-4xl border md:h-80 dark:border-slate-700"
					/>
				</div>
			{/if}

			<!-- Dashed Divider -->
			<div class="dashed-divider mb-12"></div>

			<!-- Hero Content -->
			<div class="text-center">
				{#if home.heroEyebrow}
					<p class="mb-6 text-lg font-semibold text-muted-foreground md:text-xl">
						{home.heroEyebrow}
					</p>
				{/if}
				<h1 class="mb-6 text-5xl leading-tight font-black md:text-7xl">{home.heroHeading}</h1>
				{#if home.heroSubheading}
					<p class="text-xl font-semibold text-muted-foreground md:text-2xl">
						{home.heroSubheading}
					</p>
				{/if}
			</div>

			{#if home.heroIntro}
				<!-- About Intro -->
				<div class="mt-16 text-center md:mt-20">
					<p class="mx-auto max-w-3xl text-lg leading-relaxed text-muted-foreground">
						{home.heroIntro}
					</p>
				</div>
			{/if}
		</div>
	</div>
</section>

{#if content.services.length}
	<!-- Services Section -->
	<section class="border-t border-b border-foreground py-20 md:py-32 dark:border-slate-700">
		<div class="container">
			<div class="mx-auto max-w-5xl">
				<!-- Header Row -->
				<div
					class="mb-0 flex items-end justify-between border-b border-foreground pb-6 dark:border-slate-700"
				>
					<h2 class="heading-section">{home.servicesHeading}</h2>
					<p class="text-sm font-bold tracking-widest text-muted-foreground uppercase">
						{content.services.length}
						{home.servicesCountLabel}
					</p>
				</div>

				<!-- Service Rows -->
				<div class="divide-y divide-foreground dark:divide-slate-700">
					{#each content.services as service, index (service.id)}
						{@const Icon = icons[service.icon]}
						<div
							class="group -mx-4 grid grid-cols-[64px_1fr_auto] items-start gap-6 px-4 py-10 transition-colors duration-300 hover:bg-foreground hover:text-background md:grid-cols-[80px_1fr_auto] md:gap-10 md:py-12 dark:hover:bg-slate-800 dark:hover:text-white"
						>
							<!-- Big Index Number -->
							<span
								class="text-5xl leading-none font-black text-muted-foreground tabular-nums transition-colors duration-300 select-none group-hover:text-background/40 md:text-7xl dark:group-hover:text-white/30"
							>
								{String(index + 1).padStart(2, '0')}
							</span>

							<!-- Title + Description -->
							<div>
								<h3
									class="mb-3 text-2xl font-black transition-colors duration-300 group-hover:text-background md:text-3xl dark:group-hover:text-white"
								>
									{service.title}
								</h3>
								<p
									class="text-base leading-relaxed text-muted-foreground transition-colors duration-300 group-hover:text-background/70 md:text-lg dark:group-hover:text-white/70"
								>
									{service.description}
								</p>
							</div>

							<!-- Icon -->
							<div
								class="mt-1 border border-foreground p-3 transition-all duration-300 group-hover:border-background group-hover:bg-background/10 dark:border-slate-600 dark:group-hover:border-white"
							>
								<Icon
									class="h-6 w-6 transition-colors duration-300 group-hover:text-background dark:group-hover:text-white"
								/>
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>
{/if}

<!-- Web Applications Section -->
<ProjectSlideshow
	projects={content.projects.web}
	title={home.webProjectsHeading}
	sectionId="web-projects"
	typeLabel={home.webProjectLabel}
	technologiesLabel={home.technologiesLabel}
	focusId={focusProjectId}
/>

<!-- Mobile Applications Section -->
<ProjectSlideshow
	projects={content.projects.mobile}
	title={home.mobileProjectsHeading}
	sectionId="mobile-projects"
	typeLabel={home.mobileProjectLabel}
	technologiesLabel={home.technologiesLabel}
	focusId={focusProjectId}
/>

{#if content.skills.length}
	<!-- Skills Section with Marquee -->
	<section
		id="skills"
		class="border-t border-b border-foreground bg-white py-20 md:py-32 dark:border-slate-700 dark:bg-slate-900"
	>
		<div class="container">
			<h2 class="heading-section mb-16 text-center">{home.skillsHeading}</h2>

			<!-- Marquee Skills -->
			<div class="marquee-container">
				<div class="marquee">
					{#each [...content.skills, ...content.skills] as skill, index (index)}
						<div class="marquee-item">
							{#if skill.logo}
								<img src={skill.logo} alt={skill.name} class="skill-logo" />
							{/if}
							<span class="text-sm font-semibold whitespace-nowrap">{skill.name}</span>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>
{/if}

{#if home.aboutParagraphs.length}
	<!-- About Section -->
	<section
		class="border-t border-b border-foreground bg-white py-20 md:py-32 dark:border-slate-700 dark:bg-slate-900"
	>
		<div class="container">
			<h2 class="heading-section mb-12 text-center">{home.aboutHeading}</h2>

			<div class="mx-auto max-w-4xl space-y-8">
				{#each home.aboutParagraphs as paragraph, i (i)}
					<p class="text-xl leading-relaxed">{paragraph}</p>
				{/each}
			</div>
		</div>
	</section>
{/if}

<!-- Contact Section -->
<section class="bg-black py-20 text-white md:py-32 dark:bg-slate-950">
	<div class="container">
		<div class="mx-auto max-w-3xl text-center">
			<h2 class="mb-8 text-5xl font-black md:text-6xl">{home.contactHeading}</h2>
			{#if home.contactText}
				<p class="mb-12 text-xl text-gray-300">{home.contactText}</p>
			{/if}

			<div class="flex flex-col justify-center gap-4 sm:flex-row">
				{#if site.email}
					<a
						href="mailto:{site.email}"
						class="bg-white px-8 py-4 font-bold tracking-widest text-black uppercase transition-opacity duration-300 hover:opacity-90"
					>
						{home.contactEmailButtonLabel}
					</a>
				{/if}
				{#if site.githubUrl}
					<a
						href={site.githubUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="border-2 border-white px-8 py-4 font-bold tracking-widest text-white uppercase transition-all duration-300 hover:bg-white hover:text-black"
					>
						{home.contactGithubButtonLabel}
					</a>
				{/if}
			</div>

			<!-- Social Links -->
			<div class="mt-12 flex justify-center gap-6">
				{#if site.githubUrl}
					<a
						href={site.githubUrl}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="GitHub"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Github class="h-6 w-6" />
					</a>
				{/if}
				{#if site.twitterUrl}
					<a
						href={site.twitterUrl}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Twitter"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Twitter class="h-6 w-6" />
					</a>
				{/if}
				{#if site.linkedinUrl}
					<a
						href={site.linkedinUrl}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="LinkedIn"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Linkedin class="h-6 w-6" />
					</a>
				{/if}
			</div>
		</div>
	</div>
</section>
