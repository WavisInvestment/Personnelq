import { health } from '../../common/health/health';
import { SystemStatusService } from './system-status.service';

const count = jest.fn().mockResolvedValue(0);
const prisma: any = {
  $queryRaw: jest.fn().mockResolvedValue([{ n: BigInt(16) }]),
  user: { count },
  assessment: { findMany: jest.fn().mockResolvedValue([{ slug: 'ocean-snapshot', total_questions: 10 }, { slug: 'ocean-full', total_questions: 50 }]) },
  assessmentSubmission: { count },
  assessmentResult: { count, findFirst: jest.fn().mockResolvedValue(null) },
  payment: { groupBy: jest.fn().mockResolvedValue([]), findFirst: jest.fn().mockResolvedValue(null), count },
  webhookEvent: { count, findFirst: jest.fn().mockResolvedValue(null) },
  shareableBadge: { count: jest.fn().mockResolvedValue(0) },
  organization: { count },
  subscription: { count },
  employeeInvitation: { count },
};

const build = (env: Record<string, string>, opts: { paystack?: boolean; payments?: boolean; mail?: boolean } = {}) =>
  new SystemStatusService(
    prisma,
    { get: (k: string) => env[k] } as any,
    { paymentsEnabled: () => opts.payments ?? true, paystackConfigured: () => opts.paystack ?? false } as any,
    { isConfigured: () => opts.mail ?? false } as any,
  );

const find = (r: Awaited<ReturnType<SystemStatusService['report']>>, key: string) => r.features.find((f) => f.key === key)!;

describe('SystemStatusService', () => {
  it('reports features that are not set up as not_configured, and does not call that an outage', async () => {
    const r = await build({}).report();
    expect(find(r, 'payments').status).toBe('not_configured');
    expect(find(r, 'insights').status).toBe('not_configured');
    expect(find(r, 'email').status).toBe('not_configured');
    expect(find(r, 'database').status).toBe('operational');
    expect(r.overall).toBe('operational');
  });

  it('marks assessments down when an official assessment is missing', async () => {
    prisma.assessment.findMany.mockResolvedValueOnce([{ slug: 'ocean-snapshot', total_questions: 10 }]);
    const r = await build({}).report();
    expect(find(r, 'assessments').status).toBe('down');
    expect(r.overall).toBe('down');
  });

  it('turns insights down after a failed Claude request, and back to operational after a success', async () => {
    const svc = build({ CLAUDE_API_KEY: 'sk-ant-api03-realisticlookingkey1234567890' });
    health.failure('insights', new Error('401 invalid x-api-key'));
    let r = await svc.report();
    expect(find(r, 'insights').status).toBe('down');
    expect(find(r, 'insights').summary).toContain('invalid x-api-key');
    expect(r.recent_errors[0]).toMatchObject({ feature: 'insights' });

    health.success('insights');
    r = await svc.report();
    expect(find(r, 'insights').status).toBe('operational');
  });

  it('isolates a failing check: only that feature shows as down', async () => {
    prisma.shareableBadge.count.mockRejectedValueOnce(new Error('boom'));
    const r = await build({}).report();
    expect(find(r, 'badges').status).toBe('down');
    expect(find(r, 'database').status).toBe('operational');
  });
});
