<script lang="ts">
	import { Mail, Moon, Sun, X as Twitter } from '@lucide/svelte';
	import ProjectSlideshow from '#lib/components/ProjectSlideshow.svelte';
	import Github from '#lib/components/icons/Github.svelte';
	import Linkedin from '#lib/components/icons/Linkedin.svelte';
	import { mobileProjects, services, skillLogos, webProjects } from '#lib/data.ts';
	import { theme } from '#lib/theme.svelte.ts';

	/**
	 * Home Page - Portfolio
	 * Design Philosophy: Minimalist Bold Typography
	 * - Light cream background (#f5f5f5) with black text / Dark theme option
	 * - Large, bold Georgia serif headlines
	 * - Dashed line separators
	 * - Clean, spacious layout
	 * - High contrast, professional aesthetic
	 */

	const navLink =
		'text-foreground transition-opacity duration-300 hover:opacity-70 dark:text-white';
</script>

<div class="min-h-screen bg-background text-foreground dark:bg-slate-950 dark:text-white">
	<!-- Navigation -->
	<nav class="border-b border-foreground dark:border-slate-700">
		<div class="container flex items-center justify-between py-6">
			<div class="flex items-center gap-2">
				<span class="nav-bullet"></span>
				<span class="text-sm font-bold tracking-widest uppercase">Osamudiame Enehizena</span>
			</div>
			<div class="flex items-center gap-4">
				<a
					href="https://github.com/enehizy"
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="GitHub"
				>
					<Github class="h-5 w-5" />
				</a>
				<a
					href="https://twitter.com/osas_enehizy"
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="Twitter"
				>
					<Twitter class="h-5 w-5" />
				</a>
				<a
					href="https://www.linkedin.com/in/osamudiame-enehizena"
					target="_blank"
					rel="noopener noreferrer"
					class={navLink}
					title="LinkedIn"
				>
					<Linkedin class="h-5 w-5" />
				</a>
				<a href="mailto:osamudiameenehizena@gmail.com" class={navLink} title="Email">
					<Mail class="h-5 w-5" />
				</a>
				<button onclick={theme.toggle} class="ml-2 {navLink}" title="Toggle theme">
					{#if theme.current === 'light'}
						<Moon class="h-5 w-5" />
					{:else}
						<Sun class="h-5 w-5" />
					{/if}
				</button>
			</div>
		</div>
	</nav>

	<!-- Hero Section -->
	<section class="py-20 md:py-32">
		<div class="container">
			<div class="mx-auto max-w-4xl">
				<!-- Hero Image -->
				<div class="mb-12 md:mb-16">
					<img
						src="/osas-hero.jpg"
						alt="Hero"
						class="h-64 w-full rounded-4xl border object-cover md:h-80 dark:border-slate-700"
					/>
				</div>

				<!-- Dashed Divider -->
				<div class="dashed-divider mb-12"></div>

				<!-- Hero Content -->
				<div class="text-center">
					<p class="mb-6 text-lg font-semibold text-muted-foreground md:text-xl">
						Frontend Engineer
					</p>
					<h1 class="mb-6 text-5xl leading-tight font-black md:text-7xl">
						Hi, I am Osamudiame Enehizena
					</h1>
					<p class="text-xl font-semibold text-muted-foreground md:text-2xl">
						React and React Native Developer
					</p>
				</div>

				<!-- About Intro -->
				<div class="mt-16 text-center md:mt-20">
					<p class="mx-auto max-w-3xl text-lg leading-relaxed text-muted-foreground">
						Osamudiame Enehizena is a React & React Native Engineer Building high-performance
						digital experiences for fintech and real-time platforms. 3 years of crafting clean,
						scalable code and user-centered infrastructure from the client to the server.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Services Section -->
	<section class="border-t border-b border-foreground py-20 md:py-32 dark:border-slate-700">
		<div class="container">
			<div class="mx-auto max-w-5xl">
				<!-- Header Row -->
				<div
					class="mb-0 flex items-end justify-between border-b border-foreground pb-6 dark:border-slate-700"
				>
					<h2 class="heading-section">Services</h2>
					<p class="text-sm font-bold tracking-widest text-muted-foreground uppercase">
						{services.length} Offerings
					</p>
				</div>

				<!-- Service Rows -->
				<div class="divide-y divide-foreground dark:divide-slate-700">
					{#each services as service, index (service.id)}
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
								<service.icon
									class="h-6 w-6 transition-colors duration-300 group-hover:text-background dark:group-hover:text-white"
								/>
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<!-- Web Applications Section -->
	<ProjectSlideshow projects={webProjects} title="Web Applications" sectionId="web-projects" />

	<!-- Mobile Applications Section -->
	<ProjectSlideshow
		projects={mobileProjects}
		title="Mobile Applications"
		sectionId="mobile-projects"
		isMobile
	/>

	<!-- Skills Section with Marquee -->
	<section
		id="skills"
		class="border-t border-b border-foreground bg-white py-20 md:py-32 dark:border-slate-700 dark:bg-slate-900"
	>
		<div class="container">
			<h2 class="heading-section mb-16 text-center">Technical Skills</h2>

			<!-- Marquee Skills -->
			<div class="marquee-container">
				<div class="marquee">
					{#each [...skillLogos, ...skillLogos] as skill, index (index)}
						<div class="marquee-item">
							<img src={skill.logo} alt={skill.name} class="skill-logo" />
							<span class="text-sm font-semibold whitespace-nowrap">{skill.name}</span>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<!-- About Section -->
	<section
		class="border-t border-b border-foreground bg-white py-20 md:py-32 dark:border-slate-700 dark:bg-slate-900"
	>
		<div class="container">
			<h2 class="heading-section mb-12 text-center">About Me</h2>

			<div class="mx-auto max-w-4xl space-y-8">
				<p class="text-xl leading-relaxed">
					With 3 years of professional experience, I've developed a deep passion for creating
					beautiful, functional digital experiences. My journey in tech has been driven by a
					commitment to clean code, user-centered design, and continuous learning.
				</p>
				<p class="text-xl leading-relaxed">
					I specialize in React and React Native, leveraging these technologies to build everything
					from real-time communication platforms to fintech applications. My technical toolkit
					includes TypeScript, WebRTC, WebSockets, and various APIs, allowing me to tackle complex
					challenges with elegant solutions.
				</p>
				<p class="text-xl leading-relaxed">
					When I'm not coding, I'm exploring new technologies, contributing to open-source projects,
					or mentoring aspiring developers. I believe in the power of collaboration and love working
					with teams that share a passion for excellence.
				</p>
			</div>
		</div>
	</section>

	<!-- Contact Section -->
	<section class="bg-black py-20 text-white md:py-32 dark:bg-slate-950">
		<div class="container">
			<div class="mx-auto max-w-3xl text-center">
				<h2 class="mb-8 text-5xl font-black md:text-6xl">Let's Work Together</h2>
				<p class="mb-12 text-xl text-gray-300">
					I'm always interested in hearing about new projects and opportunities. Feel free to reach
					out!
				</p>

				<div class="flex flex-col justify-center gap-4 sm:flex-row">
					<a
						href="mailto:osamudiameenehizena@gmail.com"
						class="bg-white px-8 py-4 font-bold tracking-widest text-black uppercase transition-opacity duration-300 hover:opacity-90"
					>
						Send Email
					</a>
					<a
						href="https://github.com/enehizy"
						target="_blank"
						rel="noopener noreferrer"
						class="border-2 border-white px-8 py-4 font-bold tracking-widest text-white uppercase transition-all duration-300 hover:bg-white hover:text-black"
					>
						GitHub
					</a>
				</div>

				<!-- Social Links -->
				<div class="mt-12 flex justify-center gap-6">
					<a
						href="https://github.com/enehizy"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="GitHub"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Github class="h-6 w-6" />
					</a>
					<a
						href="https://twitter.com/osas_enehizy"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Twitter"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Twitter class="h-6 w-6" />
					</a>
					<a
						href="https://www.linkedin.com/in/osamudiame-enehizena"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="LinkedIn"
						class="transition-opacity duration-300 hover:opacity-70"
					>
						<Linkedin class="h-6 w-6" />
					</a>
				</div>
			</div>
		</div>
	</section>

	<!-- Footer -->
	<footer
		class="border-t border-foreground py-8 text-center text-muted-foreground dark:border-slate-700"
	>
		<p class="text-sm">© 2025 Osamudiame Enehizena. All rights reserved.</p>
	</footer>
</div>
