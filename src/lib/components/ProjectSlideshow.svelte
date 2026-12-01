<script lang="ts">
	import { ChevronLeft, ChevronRight, Globe, Play } from '@lucide/svelte';
	import FramedImage from '#lib/components/FramedImage.svelte';
	import type { Project } from '#lib/content.svelte.ts';

	let {
		projects,
		title,
		sectionId,
		typeLabel,
		technologiesLabel,
		focusId = undefined
	}: {
		projects: Project[];
		title: string;
		sectionId: string;
		typeLabel: string;
		technologiesLabel: string;
		/** Show this project (used by the CMS preview to follow the entry being edited). */
		focusId?: string;
	} = $props();

	let currentIndex = $state(0);
	let playingVideo = $state<string | null>(null);

	const index = $derived(Math.min(currentIndex, Math.max(projects.length - 1, 0)));
	const currentProject = $derived(projects[index]);

	$effect(() => {
		const i = focusId ? projects.findIndex((p) => p.id === focusId) : -1;
		if (i >= 0) currentIndex = i;
	});

	function goToPrevious() {
		currentIndex = index === 0 ? projects.length - 1 : index - 1;
	}

	function goToNext() {
		currentIndex = index === projects.length - 1 ? 0 : index + 1;
	}
</script>

{#if currentProject}
	<section id={sectionId} class="py-20 md:py-32">
		<div class="container">
			<h2 class="heading-section mb-16 text-center">{title}</h2>

			<div class="mx-auto max-w-6xl">
				<!-- Slideshow Container -->
				<div class="border border-foreground bg-white dark:bg-slate-900">
					<div class="grid grid-cols-1 gap-0 lg:grid-cols-2">
						<!-- Project Image/Video — fixed size, content never shifts layout -->
						<div
							class="group relative flex h-80 w-full flex-shrink-0 items-center justify-center overflow-hidden bg-black lg:h-125"
						>
							{#if playingVideo === currentProject.id && currentProject.video}
								<!-- svelte-ignore a11y_media_has_caption -->
								<video
									src={currentProject.video}
									controls
									autoplay
									class="object-fit absolute inset-0 h-full w-full"
								></video>
							{:else}
								{#if currentProject.image}
									<FramedImage
										src={currentProject.image}
										alt={currentProject.name}
										framing={currentProject.imageFraming}
										class="absolute inset-0"
									/>
								{/if}
								{#if currentProject.video}
									<button
										onclick={() => (playingVideo = currentProject.id)}
										class="absolute inset-0 flex items-center justify-center bg-black/40 transition-all duration-300 group-hover:bg-black/60 hover:bg-black/60"
										aria-label="Play {currentProject.name} demo"
									>
										<div
											class="flex h-16 w-16 items-center justify-center rounded-full bg-white transition-transform duration-300 hover:scale-110"
										>
											<Play class="ml-1 h-8 w-8 fill-black text-black" />
										</div>
									</button>
								{/if}
							{/if}
						</div>

						<!-- Project Details -->
						<div
							class="flex flex-col justify-center border-l border-foreground p-8 md:p-12 dark:border-slate-700"
						>
							<p class="mb-4 text-xs font-bold tracking-widest text-muted-foreground uppercase">
								{typeLabel}
							</p>

							<h3 class="mb-6 text-4xl leading-tight font-black md:text-5xl">
								{currentProject.name}
							</h3>
							<p class="mb-8 text-lg leading-relaxed text-muted-foreground">
								{currentProject.description}
							</p>

							{#if currentProject.technologies.length}
								<div class="mb-8">
									<p class="mb-4 text-xs font-bold tracking-widest uppercase">
										{technologiesLabel}
									</p>
									<div class="flex flex-wrap gap-3">
										{#each currentProject.technologies as tech, i (i)}
											<span
												class="border border-foreground px-3 py-1 text-sm font-semibold dark:border-slate-600"
											>
												{tech}
											</span>
										{/each}
									</div>
								</div>
							{/if}

							<div class="flex flex-wrap items-center justify-between gap-4">
								<p class="text-sm font-semibold text-muted-foreground">
									Project {index + 1} of {projects.length}
								</p>

								{#if currentProject.visitUrl}
									<a
										href={currentProject.visitUrl}
										target="_blank"
										rel="noopener noreferrer"
										aria-label="Visit {currentProject.name}"
										class="rounded-full border border-foreground p-2 transition-all duration-300 hover:bg-foreground hover:text-background dark:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
									>
										<Globe />
									</a>
								{/if}
							</div>
						</div>
					</div>
				</div>

				<!-- Navigation Controls -->
				<div class="mt-12 flex items-center justify-between">
					<button
						onclick={goToPrevious}
						class="border border-foreground p-3 transition-all duration-300 hover:bg-foreground hover:text-background dark:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
						aria-label="Previous project"
					>
						<ChevronLeft class="h-6 w-6" />
					</button>

					<!-- Dot Indicators -->
					<div class="flex gap-3">
						{#each projects as project, i (project.id)}
							<button
								onclick={() => (currentIndex = i)}
								class="h-3 w-3 border border-foreground transition-all duration-300 dark:border-slate-600 {i ===
								index
									? 'bg-foreground dark:bg-slate-400'
									: 'bg-background dark:bg-slate-800'}"
								aria-label="Go to project {i + 1}"
							></button>
						{/each}
					</div>

					<button
						onclick={goToNext}
						class="border border-foreground p-3 transition-all duration-300 hover:bg-foreground hover:text-background dark:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
						aria-label="Next project"
					>
						<ChevronRight class="h-6 w-6" />
					</button>
				</div>
			</div>
		</div>
	</section>
{/if}
