export type Theme = 'light' | 'dark';

/**
 * The initial theme is applied to <html> by an inline script in app.html (before first paint).
 * Call `sync()` on mount so this state matches it; it starts as 'dark' to match prerendered HTML.
 */
class ThemeState {
	current = $state<Theme>('dark');

	sync = () => {
		this.current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
	};

	toggle = () => {
		this.current = this.current === 'light' ? 'dark' : 'light';
		document.documentElement.classList.toggle('dark', this.current === 'dark');
		try {
			localStorage.setItem('theme', this.current);
		} catch {
			// storage unavailable (e.g. private mode) — theme still applies for this visit
		}
	};
}

export const theme = new ThemeState();
