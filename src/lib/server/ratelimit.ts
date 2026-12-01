/**
 * Failed sign-in attempts per IP: 10 failures per 15 minutes, then 429.
 * In-memory, so best-effort on serverless hosts (each instance counts separately).
 */
const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 10;

const failures = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(ip: string): boolean {
	const entry = failures.get(ip);
	if (!entry) return false;
	if (entry.resetAt <= Date.now()) {
		failures.delete(ip);
		return false;
	}
	return entry.count >= MAX_FAILURES;
}

export function recordFailure(ip: string) {
	const now = Date.now();
	const entry = failures.get(ip);
	if (!entry || entry.resetAt <= now) failures.set(ip, { count: 1, resetAt: now + WINDOW_MS });
	else entry.count += 1;
	if (failures.size > 10_000) {
		for (const [key, value] of failures) if (value.resetAt <= now) failures.delete(key);
	}
}
