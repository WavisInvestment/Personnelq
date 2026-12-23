import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BillingConfigService } from '../../common/billing/billing-config.service';
import { health } from '../../common/health/health';
import { MailService } from '../../common/mail/mail.service';
import { PrismaService } from '../../database/prisma.service';
import { claudeApiKey, DEFAULT_CLAUDE_MODEL } from '../insights/claude-config';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * operational  working, as far as anything shows
 * degraded     working, but something needs attention (failures, stuck work)
 * down         broken
 * idle         set up, but not used since the server last restarted, so there is no proof yet either way
 * not_configured  switched off or missing its key on purpose or by accident
 */
export type FeatureStatus = 'operational' | 'degraded' | 'down' | 'idle' | 'not_configured';

export interface FeatureReport {
  key: string;
  name: string;
  status: FeatureStatus;
  summary: string;
  details: { label: string; value: string }[];
}

const RANK: Record<FeatureStatus, number> = { operational: 0, idle: 0, not_configured: 1, degraded: 2, down: 3 };

const n = (v: number) => v.toLocaleString('en-US');
const ago = (d: Date | null) => {
  if (!d) return 'never';
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 90) return `${s}s ago`;
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 2 * DAY / 1000) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
};

@Injectable()
export class SystemStatusService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private billing: BillingConfigService,
    private mail: MailService,
  ) {}

  /** One pass over every feature. Each check is independent: if one throws, only that feature shows as down. */
  async report() {
    const checks: [string, string, () => Promise<Omit<FeatureReport, 'key' | 'name'>>][] = [
      ['database', 'Database and API', () => this.database()],
      ['assessments', 'Assessments', () => this.assessments()],
      ['payments', 'Payments', () => this.payments()],
      ['insights', 'AI insights', () => this.insights()],
      ['email', 'Email', () => this.email()],
      ['pdf', 'PDF reports', () => this.pdf()],
      ['badges', 'Badges and sharing', () => this.badges()],
      ['organizations', 'Companies and invitations', () => this.organizations()],
      ['jobs', 'Background jobs', () => this.jobs()],
    ];

    const features: FeatureReport[] = await Promise.all(
      checks.map(async ([key, name, run]) => {
        try {
          return { key, name, ...(await run()) };
        } catch (err) {
          return { key, name, status: 'down' as const, summary: 'The check itself failed.', details: [{ label: 'Error', value: String((err as Error).message).slice(0, 200) }] };
        }
      }),
    );

    const worst = features.reduce<FeatureStatus>((w, f) => (RANK[f.status] > RANK[w] ? f.status : w), 'operational');
    const counts = features.reduce<Record<FeatureStatus, number>>(
      (acc, f) => ({ ...acc, [f.status]: acc[f.status] + 1 }),
      { operational: 0, degraded: 0, down: 0, idle: 0, not_configured: 0 },
    );

    return {
      checked_at: new Date(),
      overall: worst === 'not_configured' ? 'operational' : worst, // an optional feature left off is not an outage
      counts,
      features,
      recent_errors: health.recentErrors(),
      server: {
        started_at: health.started_at,
        uptime_seconds: Math.round(process.uptime()),
        node: process.version,
        environment: this.config.get<string>('NODE_ENV') || 'development',
        note: 'Live checks (“since restart”) start empty each time the API restarts; counts from the database do not.',
      },
    };
  }

  // ------------------------------------------------------------------ features

  private async database() {
    const t0 = Date.now();
    await this.prisma.$queryRaw`SELECT 1`;
    const ms = Date.now() - t0;
    const [users, migrations] = await Promise.all([
      this.prisma.user.count({ where: { deleted_at: null } }),
      this.prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*) AS n FROM _prisma_migrations WHERE finished_at IS NOT NULL`,
    ]);
    return {
      status: (ms > 1500 ? 'degraded' : 'operational') as FeatureStatus,
      summary: ms > 1500 ? `The database answered, but slowly (${ms} ms).` : `The database answered in ${ms} ms.`,
      details: [
        { label: 'Response time', value: `${ms} ms` },
        { label: 'Migrations applied', value: n(Number(migrations[0]?.n ?? 0)) },
        { label: 'Accounts', value: n(users) },
        { label: 'API uptime', value: `${Math.round(process.uptime() / 3600 * 10) / 10} h` },
      ],
    };
  }

  private async assessments() {
    const d1 = new Date(Date.now() - DAY);
    const d7 = new Date(Date.now() - 7 * DAY);
    const [official, started1, done1, started7, done7, stale] = await Promise.all([
      this.prisma.assessment.findMany({ where: { organization_id: null, slug: { in: ['ocean-snapshot', 'ocean-full'] }, deleted_at: null }, select: { slug: true, total_questions: true } }),
      this.prisma.assessmentSubmission.count({ where: { started_at: { gte: d1 } } }),
      this.prisma.assessmentSubmission.count({ where: { completed_at: { gte: d1 } } }),
      this.prisma.assessmentSubmission.count({ where: { started_at: { gte: d7 } } }),
      this.prisma.assessmentSubmission.count({ where: { completed_at: { gte: d7 } } }),
      this.prisma.assessmentSubmission.count({ where: { status: 'in_progress', last_activity_at: { lt: new Date(Date.now() - 14 * DAY) } } }),
    ]);
    const snapshot = official.find((a) => a.slug === 'ocean-snapshot');
    const full = official.find((a) => a.slug === 'ocean-full');
    const missing = [!snapshot && 'free snapshot', !full && 'full assessment'].filter(Boolean) as string[];
    const rate = started7 > 0 ? Math.round((done7 / started7) * 100) : null;
    const status: FeatureStatus = missing.length ? 'down' : rate !== null && started7 >= 10 && rate < 25 ? 'degraded' : 'operational';
    return {
      status,
      summary: missing.length ? `Missing: ${missing.join(' and ')}. Run the database seed.` : rate !== null && status === 'degraded' ? `Only ${rate}% of assessments started this week were finished.` : 'Both official assessments are available.',
      details: [
        { label: 'Free snapshot', value: snapshot ? `${snapshot.total_questions} questions` : 'missing' },
        { label: 'Full assessment', value: full ? `${full.total_questions} questions` : 'missing' },
        { label: 'Started, last 24 h', value: n(started1) },
        { label: 'Finished, last 24 h', value: n(done1) },
        { label: 'Started, last 7 days', value: n(started7) },
        { label: 'Finished, last 7 days', value: `${n(done7)}${rate !== null ? ` (${rate}%)` : ''}` },
        { label: 'Abandoned over 14 days', value: n(stale) },
      ],
    };
  }

  private async payments() {
    const enabled = this.billing.paymentsEnabled();
    const configured = this.billing.paystackConfigured();
    const d7 = new Date(Date.now() - 7 * DAY);
    const [byStatus, lastSuccess, stuck, hookFailed, hookTotal, lastHook] = await Promise.all([
      this.prisma.payment.groupBy({ by: ['status'], where: { created_at: { gte: d7 } }, _count: { _all: true } }),
      this.prisma.payment.findFirst({ where: { status: 'success' }, orderBy: { processed_at: 'desc' }, select: { processed_at: true } }),
      this.prisma.payment.count({ where: { status: 'pending', created_at: { lt: new Date(Date.now() - HOUR), gt: new Date(Date.now() - 3 * DAY) } } }),
      this.prisma.webhookEvent.count({ where: { status: 'failed', received_at: { gte: d7 } } }),
      this.prisma.webhookEvent.count({ where: { received_at: { gte: d7 } } }),
      this.prisma.webhookEvent.findFirst({ orderBy: { received_at: 'desc' }, select: { received_at: true } }),
    ]);
    const c = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
    const ok = c('success');
    const failed = c('failed');
    const total = byStatus.reduce((sum, r) => sum + r._count._all, 0);
    const live = health.get('payments');

    let status: FeatureStatus = 'operational';
    let summary = 'Checkout and webhooks look healthy.';
    if (!enabled) {
      status = 'not_configured';
      summary = 'Payments are switched off (PAYMENTS_ENABLED=false). The product is free.';
    } else if (!configured) {
      status = 'not_configured';
      summary = 'No valid Paystack secret key is set, so purchases are unavailable.';
    } else if (live.last_failed_at && (!live.last_ok_at || live.last_failed_at > live.last_ok_at)) {
      status = 'degraded';
      summary = `The last call to Paystack failed: ${live.last_error}`;
    } else if (hookFailed > 0) {
      status = 'degraded';
      summary = `${hookFailed} webhook${hookFailed === 1 ? '' : 's'} from Paystack failed to process this week.`;
    } else if (stuck > 0) {
      status = 'degraded';
      summary = `${stuck} payment${stuck === 1 ? ' has' : 's have'} been pending for over an hour.`;
    } else if (total >= 5 && failed / total > 0.4) {
      status = 'degraded';
      summary = `${Math.round((failed / total) * 100)}% of payments failed this week.`;
    } else if (total === 0 && !live.last_ok_at) {
      status = 'idle';
      summary = 'Set up, but no payment has been attempted this week.';
    }

    return {
      status,
      summary,
      details: [
        { label: 'Switch', value: enabled ? 'On' : 'Off' },
        { label: 'Paystack key', value: configured ? 'Valid format' : 'Missing or invalid' },
        { label: 'Payments, last 7 days', value: `${n(total)} (${n(ok)} paid, ${n(failed)} failed, ${n(c('pending'))} pending)` },
        { label: 'Last successful payment', value: ago(lastSuccess?.processed_at ?? null) },
        { label: 'Pending over 1 hour', value: n(stuck) },
        { label: 'Webhooks, last 7 days', value: `${n(hookTotal)} received, ${n(hookFailed)} failed` },
        { label: 'Last webhook', value: ago(lastHook?.received_at ?? null) },
        { label: 'Paystack calls since restart', value: `${n(live.ok)} ok, ${n(live.failed)} failed` },
      ],
    };
  }

  private async insights() {
    const configured = claudeApiKey(this.config) !== null;
    const model = this.config.get<string>('CLAUDE_MODEL') || DEFAULT_CLAUDE_MODEL;
    const d1 = new Date(Date.now() - DAY);
    const d7 = new Date(Date.now() - 7 * DAY);
    const [h24, d7n, total, last] = await Promise.all([
      this.prisma.assessmentResult.count({ where: { ai_generated_at: { gte: d1 } } }),
      this.prisma.assessmentResult.count({ where: { ai_generated_at: { gte: d7 } } }),
      this.prisma.assessmentResult.count({ where: { ai_generated_at: { not: null } } }),
      this.prisma.assessmentResult.findFirst({ where: { ai_generated_at: { not: null } }, orderBy: { ai_generated_at: 'desc' }, select: { ai_generated_at: true } }),
    ]);
    const live = health.get('insights');

    let status: FeatureStatus = 'operational';
    let summary = 'Claude is answering and insights are being written.';
    if (!configured) {
      status = 'not_configured';
      summary = 'No Claude API key is set (CLAUDE_API_KEY), so insights are unavailable.';
    } else if (live.last_failed_at && (!live.last_ok_at || live.last_failed_at > live.last_ok_at)) {
      status = 'down';
      summary = `The last request to Claude failed: ${live.last_error}`;
    } else if (!live.last_ok_at) {
      status = 'idle';
      summary = 'Key is set, but no insight has been requested since the server restarted.';
    }

    return {
      status,
      summary,
      details: [
        { label: 'API key', value: configured ? 'Set' : 'Missing' },
        { label: 'Model', value: model },
        { label: 'Written, last 24 h', value: n(h24) },
        { label: 'Written, last 7 days', value: n(d7n) },
        { label: 'Written, all time', value: n(total) },
        { label: 'Last insight written', value: ago(last?.ai_generated_at ?? null) },
        { label: 'Requests since restart', value: `${n(live.ok)} ok, ${n(live.failed)} failed` },
      ],
    };
  }

  private async email() {
    const configured = this.mail.isConfigured();
    const from = this.config.get<string>('FROM_EMAIL') || '';
    const badFrom = !from || /\.local$/i.test(from.replace(/>$/, '').trim());
    const live = health.get('email');
    const unverified = await this.prisma.user.count({ where: { deleted_at: null, email_verified: false, created_at: { gte: new Date(Date.now() - 7 * DAY) } } });
    const joined = await this.prisma.user.count({ where: { deleted_at: null, created_at: { gte: new Date(Date.now() - 7 * DAY) } } });

    let status: FeatureStatus = 'operational';
    let summary = 'Emails are being accepted by Resend.';
    if (!configured) {
      status = 'not_configured';
      summary = 'No Resend API key is set (RESEND_API_KEY). Sign-up confirmations and invitations are not sent.';
    } else if (badFrom) {
      status = 'degraded';
      summary = 'FROM_EMAIL is empty or a .local address. Use an address on a domain verified in Resend.';
    } else if (live.last_failed_at && (!live.last_ok_at || live.last_failed_at > live.last_ok_at)) {
      status = 'down';
      summary = `The last email failed: ${live.last_error}`;
    } else if (!live.last_ok_at) {
      status = 'idle';
      summary = 'Set up, but no email has been sent since the server restarted.';
    }

    return {
      status,
      summary,
      details: [
        { label: 'API key', value: configured ? 'Set' : 'Missing' },
        { label: 'Sender address', value: from || 'Not set' },
        { label: 'Sent since restart', value: `${n(live.ok)} ok, ${n(live.failed)} failed` },
        { label: 'Last success', value: ago(live.last_ok_at) },
        { label: 'Last failure', value: ago(live.last_failed_at) },
        { label: 'New accounts not yet confirmed (7 days)', value: `${n(unverified)} of ${n(joined)}` },
      ],
    };
  }

  private async pdf() {
    const live = health.get('pdf');
    const browser = this.config.get<string>('PUPPETEER_EXECUTABLE_PATH');
    let status: FeatureStatus = 'operational';
    let summary = 'Reports are rendering.';
    if (live.last_failed_at && (!live.last_ok_at || live.last_failed_at > live.last_ok_at)) {
      status = 'down';
      summary = `The last report failed: ${live.last_error}`;
    } else if (!live.last_ok_at) {
      status = 'idle';
      summary = 'No report has been rendered since the server restarted.';
    }
    return {
      status,
      summary,
      details: [
        { label: 'Browser path', value: browser || 'Auto-detected' },
        { label: 'Rendered since restart', value: `${n(live.ok)} ok, ${n(live.failed)} failed` },
        { label: 'Last success', value: ago(live.last_ok_at) },
        { label: 'Last failure', value: ago(live.last_failed_at) },
      ],
    };
  }

  private async badges() {
    const d7 = new Date(Date.now() - 7 * DAY);
    const [pub, all, viewed] = await Promise.all([
      this.prisma.shareableBadge.count({ where: { is_public: true } }),
      this.prisma.shareableBadge.count(),
      this.prisma.shareableBadge.count({ where: { last_viewed_at: { gte: d7 } } }),
    ]);
    return {
      status: 'operational' as FeatureStatus,
      summary: pub > 0 ? 'Public badge links are live.' : 'No one has published a badge yet.',
      details: [
        { label: 'Badges created', value: n(all) },
        { label: 'Public right now', value: n(pub) },
        { label: 'Opened in the last 7 days', value: n(viewed) },
      ],
    };
  }

  private async organizations() {
    const soon = new Date(Date.now() + 7 * DAY);
    const [active, ending, lapsed, pending, expired] = await Promise.all([
      this.prisma.organization.count({ where: { deleted_at: null, status: 'active' } }),
      this.prisma.subscription.count({ where: { status: 'active', end_date: { gt: new Date(), lte: soon } } }),
      this.prisma.subscription.count({ where: { status: 'active', end_date: { lt: new Date(Date.now() - DAY) } } }),
      this.prisma.employeeInvitation.count({ where: { status: 'pending', expires_at: { gt: new Date() } } }),
      this.prisma.employeeInvitation.count({ where: { status: 'pending', expires_at: { lt: new Date(Date.now() - DAY) } } }),
    ]);
    const status: FeatureStatus = lapsed > 0 || expired > 0 ? 'degraded' : 'operational';
    return {
      status,
      summary:
        lapsed > 0
          ? `${lapsed} plan${lapsed === 1 ? ' is' : 's are'} past its end date but still marked active. The background jobs should have closed them.`
          : expired > 0
            ? `${expired} invitation${expired === 1 ? ' is' : 's are'} past expiry but still pending. The background jobs should have closed them.`
            : 'Companies, plans and invitations are in order.',
      details: [
        { label: 'Active companies', value: n(active) },
        { label: 'Plans ending in 7 days', value: n(ending) },
        { label: 'Plans overdue but still active', value: n(lapsed) },
        { label: 'Invitations waiting', value: n(pending) },
        { label: 'Invitations overdue to close', value: n(expired) },
      ],
    };
  }

  private async jobs() {
    const flag = this.config.get<string>('JOBS_ENABLED');
    const on = flag ? flag === 'true' : this.config.get<string>('NODE_ENV') === 'production';
    const live = health.get('jobs');
    let status: FeatureStatus = 'operational';
    let summary = 'The hourly housekeeping ran without errors.';
    if (!on) {
      status = 'not_configured';
      summary = 'Scheduled jobs are off (JOBS_ENABLED). Plan notices and expiries do not run.';
    } else if (live.last_failed_at && (!live.last_ok_at || live.last_failed_at > live.last_ok_at)) {
      status = 'degraded';
      summary = `The last run had a failure: ${live.last_error}`;
    } else if (!live.last_ok_at) {
      status = 'idle';
      summary = 'Enabled. The first run happens about 30 seconds after the server starts, then hourly.';
    }
    return {
      status,
      summary,
      details: [
        { label: 'Enabled', value: on ? 'Yes' : 'No' },
        { label: 'Last clean run', value: ago(live.last_ok_at) },
        { label: 'Last failed run', value: ago(live.last_failed_at) },
        { label: 'Runs since restart', value: `${n(live.ok)} ok, ${n(live.failed)} failed` },
      ],
    };
  }
}
