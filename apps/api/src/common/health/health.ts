/**
 * Remembers whether each outside service (email, AI, payments, PDF, background jobs) worked the last time it was used.
 * The status page reads this next to the database counts, so "configured" and "actually working" are told apart.
 *
 * ponytail: lives in this process's memory and starts empty after a restart. If the API is ever scaled to several
 * containers, store these rows in the database instead; nothing that calls record() changes.
 */
export type Feature = 'email' | 'insights' | 'payments' | 'pdf' | 'jobs';

interface Entry {
  ok: number;
  failed: number;
  last_ok_at: Date | null;
  last_failed_at: Date | null;
  last_error: string | null;
}

export interface RecentError {
  feature: Feature;
  at: Date;
  message: string;
}

const MAX_ERRORS = 20;

class HealthMonitor {
  private features = new Map<Feature, Entry>();
  private errors: RecentError[] = [];
  readonly started_at = new Date();

  private entry(feature: Feature): Entry {
    let e = this.features.get(feature);
    if (!e) {
      e = { ok: 0, failed: 0, last_ok_at: null, last_failed_at: null, last_error: null };
      this.features.set(feature, e);
    }
    return e;
  }

  success(feature: Feature) {
    const e = this.entry(feature);
    e.ok++;
    e.last_ok_at = new Date();
  }

  failure(feature: Feature, error: unknown) {
    const e = this.entry(feature);
    const message = String((error as Error)?.message ?? error ?? 'Unknown error').replace(/\s+/g, ' ').replace(/\b(sk|pk|re|rk)[-_][A-Za-z0-9_-]{8,}/g, '[key hidden]').slice(0, 240);
    e.failed++;
    e.last_failed_at = new Date();
    e.last_error = message;
    this.errors.unshift({ feature, at: e.last_failed_at, message });
    this.errors.length = Math.min(this.errors.length, MAX_ERRORS);
  }

  get(feature: Feature): Entry {
    return { ...this.entry(feature) };
  }

  recentErrors(): RecentError[] {
    return [...this.errors];
  }
}

export const health = new HealthMonitor();

/** Runs a call and records whether it worked. The result or error passes through untouched. */
export async function tracked<T>(feature: Feature, run: () => Promise<T>): Promise<T> {
  try {
    const out = await run();
    health.success(feature);
    return out;
  } catch (err) {
    health.failure(feature, err);
    throw err;
  }
}
