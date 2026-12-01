<!-- Fixed sci-fi backdrop: faint grid, stars (dark mode) and scanlines. Purely decorative. -->
<div class="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
	<div class="grid-layer absolute inset-0"></div>
	<div class="stars absolute inset-0"></div>
	<div class="scanlines absolute inset-0"></div>
</div>

<style>
	.grid-layer {
		background-image:
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		background-size: 56px 56px;
		mask-image: radial-gradient(ellipse 80% 70% at 50% 20%, #000 30%, transparent 100%);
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
		animation: drift 240s linear infinite;
	}
	.scanlines {
		background: repeating-linear-gradient(to bottom, var(--scanline) 0 1px, transparent 1px 4px);
	}
	@keyframes drift {
		to {
			background-position: 0 -640px;
		}
	}
</style>
