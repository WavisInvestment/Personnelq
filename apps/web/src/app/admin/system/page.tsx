'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/admin/toolbar';
import { apiClient } from '@/lib/api';
import { getErrorMessage } from '@/lib/auth';
import { formatDateTime, type FeatureStatus, type SystemStatus } from '@/lib/admin';
import { cn } from '@/lib/cn';

const LABEL: Record<FeatureStatus, string> = {
  operational: 'Working',
  idle: 'Ready, not used yet',
  degraded: 'Needs attention',
  down: 'Not working',
  not_configured: 'Switched off',
};

const DOT: Record<FeatureStatus, string> = {
  operational: 'bg-brand-500',
  idle: 'bg-brand-300',
  degraded: 'bg-amber-500',
  down: 'bg-red-600',
  not_configured: 'bg-ink-muted/50',
};

const TEXT: Record<FeatureStatus, string> = {
  operational: 'text-brand-700',
  idle: 'text-ink-soft',
  degraded: 'text-amber-800',
  down: 'text-red-700',
  not_configured: 'text-ink-soft',
};

function Dot({ status }: { status: FeatureStatus }) {
  return <span className={cn('inline-block h-2.5 w-2.5 shrink-0 rounded-full', DOT[status])} aria-hidden="true" />;
}

function uptime(seconds: number) {
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min`;
  if (seconds < 86400) return `${Math.round(seconds / 360) / 10} h`;
  return `${Math.round(seconds / 8640) / 10} days`;
}

const FEATURE_LABEL: Record<string, string> = {
  email: 'Email',
  insights: 'AI insights',
  payments: 'Payments',
  pdf: 'PDF reports',
  jobs: 'Background jobs',
};

export default function SystemStatusPage() {
  const [data, setData] = useState<SystemStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    return apiClient
      .get('/admin/system-status')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Could not load the system status.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  const headline =
    data?.overall === 'down'
      ? 'Something is not working'
      : data?.overall === 'degraded'
        ? 'Working, with something to look at'
        : 'Everything is working';

  return (
    <>
      <PageHeader
        title="System status"
        description="Whether each part of the platform is set up and working right now."
        action={
          <Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
            {!loading && <ArrowsClockwise className="h-4 w-4" aria-hidden="true" />}
            Refresh
          </Button>
        }
      />

      {error && <Alert tone="error" className="mb-6">{error}</Alert>}

      {!data && !error && <div className="h-64 animate-pulse border-t border-line" aria-hidden="true" />}

      {data && (
        <div className="space-y-12">
          <section aria-live="polite" className="border-t-2 border-ink pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <p className={cn('flex items-center gap-3 font-display text-2xl font-medium', TEXT[data.overall])}>
                <Dot status={data.overall} />
                {headline}
              </p>
              <p className="text-sm text-ink-muted">Checked {formatDateTime(data.checked_at)} · refreshes every minute</p>
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-soft">
              {(['operational', 'idle', 'degraded', 'down', 'not_configured'] as const)
                .filter((s) => data.counts[s] > 0)
                .map((s) => (
                  <li key={s} className="flex items-center gap-2">
                    <Dot status={s} />
                    <span className="tabular-nums">{data.counts[s]}</span> {LABEL[s].toLowerCase()}
                  </li>
                ))}
            </ul>
          </section>

          <section aria-label="Features">
            <ul className="divide-y divide-line border-y border-line">
              {data.features.map((f) => (
                <li key={f.key} className="grid gap-x-10 gap-y-4 py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  <div>
                    <h2 className="font-display text-xl font-medium">{f.name}</h2>
                    <p className={cn('mt-1.5 flex items-center gap-2 text-sm font-medium', TEXT[f.status])}>
                      <Dot status={f.status} />
                      {LABEL[f.status]}
                    </p>
                    <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-ink-soft">{f.summary}</p>
                  </div>
                  <dl className="grid content-start gap-x-6 sm:grid-cols-[minmax(0,1fr)_auto]">
                    {f.details.map((d) => (
                      <div key={d.label} className="contents">
                        <dt className="border-b border-line/70 py-2 text-sm text-ink-muted sm:border-b sm:py-2">{d.label}</dt>
                        <dd className="border-b border-line/70 pb-2 text-sm font-medium tabular-nums sm:py-2 sm:text-right">{d.value}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Recent errors">
            <h2 className="font-display text-xl font-medium">Recent errors</h2>
            {data.recent_errors.length === 0 ? (
              <p className="mt-3 text-[15px] text-ink-muted">No failures recorded since the server last restarted.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {data.recent_errors.map((e, i) => (
                  <li key={i} className="grid gap-x-6 gap-y-1 py-3 text-sm sm:grid-cols-[9rem_8rem_minmax(0,1fr)]">
                    <span className="tabular-nums text-ink-muted">{formatDateTime(e.at)}</span>
                    <span className="font-medium">{FEATURE_LABEL[e.feature] ?? e.feature}</span>
                    <span className="break-words text-ink-soft">{e.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="max-w-[70ch] text-sm leading-relaxed text-ink-muted">
            API running {uptime(data.server.uptime_seconds)} (started {formatDateTime(data.server.started_at)}) · {data.server.environment} · Node{' '}
            {data.server.node}. {data.server.note}
          </p>
        </div>
      )}
    </>
  );
}
