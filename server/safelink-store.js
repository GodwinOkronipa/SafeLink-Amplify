import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  defangText,
  evaluateThreatRisk,
  formatPhoneReadable,
  maskPhoneForPublic,
  normalizeIdentifier
} from './safelink-engine.js';
import { getPgPool, getLastDbError, isPostgresConfigured } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'safelink-store.json');

const SESSION_SECRET = process.env.SAFELINK_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export const GHANA_CSA_CHANNELS = {
  organization: 'Cyber Security Authority (Ghana)',
  phoneAndSms: '292',
  whatsapp: '0501603111',
  email: 'report@csa.gov.gh',
  website: 'https://www.csa.gov.gh/report',
  dataProtectionAct: 'Data Protection Act, 2012 (Act 843)'
};

function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function daysFromNowIso(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function createInitialSeedData() {
  const indicators = [
    {
      id: 'ind-prize-claim',
      type: 'url',
      canonical: 'example-prize-claim.com',
      domain: 'example-prize-claim.com',
      displayValue: 'example-prize-claim[.]com',
      maskedValue: 'example-prize-claim[.]com',
      confidenceStatus: 'under_review',
      reportCount: 12,
      independentReporterCount: 11,
      categoryBreakdown: {
        phishing: 8,
        financial_scam: 4
      },
      primaryCategory: 'phishing',
      channels: ['WhatsApp', 'SMS'],
      region: 'Volta Region Pilot (Sogakope & Ho)',
      isIllustrativeExample: true,
      summary:
        'Illustrative WhatsApp prize lure claiming recipients won GHS 5,000 and requesting Mobile Money verification fees.',
      lastReportedAt: daysAgoIso(1),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(45),
      resolutionNote: null
    },
    {
      id: 'ind-momo-reversal',
      type: 'url',
      canonical: 'mtn-momo-reversal-gh.com',
      domain: 'mtn-momo-reversal-gh.com',
      displayValue: 'mtn-momo-reversal-gh[.]com',
      maskedValue: 'mtn-momo-reversal-gh[.]com',
      confidenceStatus: 'verified',
      reportCount: 19,
      independentReporterCount: 16,
      categoryBreakdown: {
        impersonation: 11,
        financial_scam: 8
      },
      primaryCategory: 'impersonation',
      channels: ['SMS', 'WhatsApp'],
      region: 'Volta Region & Greater Accra',
      isIllustrativeExample: true,
      summary:
        'Verified lookalike domain impersonating Mobile Money reversal support to harvest PINs and one-time approval codes.',
      lastReportedAt: daysAgoIso(2),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(60),
      resolutionNote: 'Confirmed impersonation pattern; referred to Ghana CSA.'
    },
    {
      id: 'ind-volta-scholarship',
      type: 'url',
      canonical: 'volta-scholarship-portal.xyz',
      domain: 'volta-scholarship-portal.xyz',
      displayValue: 'volta-scholarship-portal[.]xyz',
      maskedValue: 'volta-scholarship-portal[.]xyz',
      confidenceStatus: 'under_review',
      reportCount: 7,
      independentReporterCount: 6,
      categoryBreakdown: {
        phishing: 4,
        financial_scam: 3
      },
      primaryCategory: 'financial_scam',
      channels: ['WhatsApp', 'Facebook'],
      region: 'Volta Region Pilot',
      isIllustrativeExample: true,
      summary:
        'Targets senior high school and tertiary students with fake district bursary applications requiring an upfront processing transfer.',
      lastReportedAt: daysAgoIso(3),
      lastReviewedAt: daysAgoIso(2),
      reassessAfter: daysFromNowIso(45),
      resolutionNote: null
    },
    {
      id: 'ind-phone-impersonator',
      type: 'phone',
      canonical: '+233240004192',
      domain: null,
      displayValue: '+233 24 000 4192',
      maskedValue: '+233 24 *** 4192',
      confidenceStatus: 'verified',
      reportCount: 8,
      independentReporterCount: 7,
      categoryBreakdown: {
        impersonation: 5,
        financial_scam: 3
      },
      primaryCategory: 'impersonation',
      channels: ['Phone Call', 'WhatsApp'],
      region: 'Volta Region Pilot',
      isIllustrativeExample: true,
      summary:
        '5 reports relate to suspected impersonation of telecom agents; 3 relate to suspected Mobile Money reversal scams.',
      lastReportedAt: daysAgoIso(2),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(30),
      resolutionNote: 'Scheduled for 30-day reassessment due to phone number reassignment safeguards.'
    },
    {
      id: 'ind-phone-romance',
      type: 'phone',
      canonical: '+233500008314',
      domain: null,
      displayValue: '+233 50 000 8314',
      maskedValue: '+233 50 *** 8314',
      confidenceStatus: 'unverified',
      reportCount: 3,
      independentReporterCount: 3,
      categoryBreakdown: {
        financial_scam: 2,
        harassment_blackmail: 1
      },
      primaryCategory: 'financial_scam',
      channels: ['WhatsApp', 'Instagram'],
      region: 'National (Ghana)',
      isIllustrativeExample: true,
      summary:
        'Unverified community reports alleging fake investment pitches and pressure to move chats off-platform.',
      lastReportedAt: daysAgoIso(6),
      lastReviewedAt: null,
      reassessAfter: daysFromNowIso(30),
      resolutionNote: null
    },
    {
      id: 'ind-csa-official',
      type: 'url',
      canonical: 'csa.gov.gh',
      domain: 'csa.gov.gh',
      displayValue: 'csa[.]gov[.]gh',
      maskedValue: 'csa[.]gov[.]gh',
      confidenceStatus: 'official',
      reportCount: 0,
      independentReporterCount: 0,
      categoryBreakdown: {},
      primaryCategory: 'official',
      channels: ['Official Portal'],
      region: 'National (Ghana)',
      isIllustrativeExample: false,
      summary:
        'Official Cyber Security Authority (Ghana) incident reporting portal. Call/SMS 292 or WhatsApp 0501603111.',
      lastReportedAt: null,
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(365),
      resolutionNote: 'Verified official national cybersecurity authority.'
    }
  ];

  const reports = [
    {
      id: 'rep-1001',
      referenceCode: 'SL-2026-1001',
      indicatorId: 'ind-volta-scholarship',
      identifierType: 'url',
      canonicalIdentifier: 'volta-scholarship-portal.xyz',
      displayIdentifier: 'volta-scholarship-portal[.]xyz',
      category: 'financial_scam',
      channel: 'WhatsApp',
      region: 'Sogakope, Volta Region',
      summary:
        'Link shared in a student WhatsApp group asking applicants to pay GHS 45 Mobile Money registration fee.',
      evidenceTypes: ['Message text pattern', 'Defanged link'],
      isAnonymous: true,
      hasPrivateFollowUp: false,
      moderationStatus: 'pending',
      createdAt: daysAgoIso(1),
      reviewedAt: null,
      moderatorNote: null
    },
    {
      id: 'rep-1002',
      referenceCode: 'SL-2026-1002',
      indicatorId: 'ind-phone-romance',
      identifierType: 'phone',
      canonicalIdentifier: '+233500008314',
      displayIdentifier: '+233 50 *** 8314',
      category: 'harassment_blackmail',
      channel: 'WhatsApp',
      region: 'Ho, Volta Region',
      summary:
        'Caller threatened to publish edited images unless a transfer was sent. Reporter advised to contact CSA on 292.',
      evidenceTypes: ['Call log metadata'],
      isAnonymous: false,
      hasPrivateFollowUp: true,
      moderationStatus: 'pending',
      createdAt: daysAgoIso(2),
      reviewedAt: null,
      moderatorNote: null
    }
  ];

  const appeals = [
    {
      id: 'app-201',
      referenceCode: 'APL-2026-201',
      indicatorId: 'ind-phone-romance',
      identifierDisplay: '+233 50 *** 8314',
      reason: 'Number owner states SIM was recently reissued by telecom provider and requests reassessment.',
      status: 'pending',
      createdAt: daysAgoIso(1),
      resolvedAt: null,
      resolutionNote: null
    }
  ];

  const auditLog = [
    {
      id: 'log-1',
      timestamp: daysAgoIso(1),
      action: 'verified_indicator',
      target: 'mtn-momo-reversal-gh[.]com',
      note: 'Verified lookalike domain pattern and prepared CSA referral summary.'
    },
    {
      id: 'log-2',
      timestamp: daysAgoIso(1),
      action: 'scheduled_reassessment',
      target: '+233 24 *** 4192',
      note: 'Set 30-day expiry reassessment window per Act 843 data minimization policy.'
    }
  ];

  return {
    adminCredentialHash: null,
    indicators,
    reports,
    appeals,
    auditLog
  };
}

class SafeLinkStore {
  constructor() {
    this.state = this.loadState();
    this.storageMode = isPostgresConfigured() ? 'postgres-pending' : 'json';
    this.pendingWrites = [];
    this.lastSyncAt = 0;
  }

  getStorageMode() {
    return {
      mode: this.storageMode,
      postgresConfigured: isPostgresConfigured(),
      lastError: getLastDbError()
    };
  }

  async syncFromDb(force = false) {
    if (!isPostgresConfigured()) {
      this.storageMode = 'json';
      return false;
    }
    const now = Date.now();
    if (!force && this.storageMode === 'postgres' && now - this.lastSyncAt < 3000) {
      return true;
    }
    const pool = await getPgPool();
    if (!pool) {
      this.storageMode = 'json-fallback';
      return false;
    }
    try {
      const [settingsRes, indRes, repRes, appRes, logRes] = await Promise.all([
        pool.query("select value from public.app_settings where key = 'admin_credential_hash'"),
        pool.query('select * from public.indicators order by created_at desc, id asc'),
        pool.query('select * from public.reports order by created_at desc'),
        pool.query('select * from public.appeals order by created_at desc'),
        pool.query('select * from public.audit_log order by timestamp desc limit 200')
      ]);

      this.state = {
        adminCredentialHash: settingsRes.rows[0]?.value || null,
        indicators: indRes.rows.map((row) => ({
          id: row.id,
          type: row.type,
          canonical: row.canonical,
          domain: row.domain || null,
          displayValue: row.display_value,
          maskedValue: row.masked_value,
          confidenceStatus: row.confidence_status,
          reportCount: Number(row.report_count || 0),
          independentReporterCount: Number(row.independent_reporter_count || 0),
          categoryBreakdown: row.category_breakdown || {},
          primaryCategory: row.primary_category || 'financial_scam',
          channels: Array.isArray(row.channels) ? row.channels : [],
          region: row.region || 'Volta Region, Ghana',
          isIllustrativeExample: Boolean(row.is_illustrative_example),
          summary: row.summary || '',
          lastReportedAt: row.last_reported_at ? new Date(row.last_reported_at).toISOString() : null,
          lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at).toISOString() : null,
          reassessAfter: row.reassess_after ? new Date(row.reassess_after).toISOString() : null,
          resolutionNote: row.resolution_note || null
        })),
        reports: repRes.rows.map((row) => ({
          id: row.id,
          referenceCode: row.reference_code,
          indicatorId: row.indicator_id,
          identifierType: row.identifier_type,
          canonicalIdentifier: row.canonical_identifier,
          displayIdentifier: row.display_identifier,
          category: row.category,
          channel: row.channel,
          region: row.region,
          summary: row.summary,
          evidenceTypes: Array.isArray(row.evidence_types) ? row.evidence_types : [],
          isAnonymous: Boolean(row.is_anonymous),
          hasPrivateFollowUp: Boolean(row.has_private_follow_up),
          moderationStatus: row.moderation_status,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
          moderatorNote: row.moderator_note || null
        })),
        appeals: appRes.rows.map((row) => ({
          id: row.id,
          referenceCode: row.reference_code,
          indicatorId: row.indicator_id || null,
          identifierDisplay: row.identifier_display,
          reason: row.reason,
          status: row.status,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          resolvedAt: row.resolved_at ? new Date(row.resolved_at).toISOString() : null,
          resolutionNote: row.resolution_note || null
        })),
        auditLog: logRes.rows.map((row) => ({
          id: row.id,
          timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
          action: row.action,
          target: row.target,
          note: row.note
        }))
      };

      this.storageMode = 'postgres';
      this.lastSyncAt = now;
      return true;
    } catch (err) {
      console.error('[SafeLink DB] Failed to sync from Postgres:', err?.message || err);
      this.storageMode = 'json-fallback';
      return false;
    }
  }

  enqueueDbWrite(fn) {
    if (!isPostgresConfigured()) return;
    const p = (async () => {
      const pool = await getPgPool();
      if (!pool) return;
      await fn(pool);
    })();
    this.pendingWrites.push(p);
  }

  async flush() {
    if (this.pendingWrites.length === 0) return;
    const batch = this.pendingWrites.splice(0, this.pendingWrites.length);
    const results = await Promise.allSettled(batch);
    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length > 0) {
      for (const f of failures) {
        console.error('[SafeLink DB] Write error:', f.reason?.message || f.reason);
      }
      throw failures[0].reason;
    }
    this.lastSyncAt = Date.now();
  }

  upsertIndicatorInDb(indicator) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.indicators (
          id, type, canonical, domain, display_value, masked_value, confidence_status,
          report_count, independent_reporter_count, category_breakdown, primary_category,
          channels, region, is_illustrative_example, summary,
          last_reported_at, last_reviewed_at, reassess_after, resolution_note
        ) values (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10::jsonb, $11,
          $12::jsonb, $13, $14, $15,
          $16, $17, $18, $19
        ) on conflict (id) do update set
          confidence_status = excluded.confidence_status,
          report_count = excluded.report_count,
          independent_reporter_count = excluded.independent_reporter_count,
          category_breakdown = excluded.category_breakdown,
          channels = excluded.channels,
          last_reported_at = excluded.last_reported_at,
          last_reviewed_at = excluded.last_reviewed_at,
          reassess_after = excluded.reassess_after,
          resolution_note = excluded.resolution_note`,
        [
          indicator.id,
          indicator.type,
          indicator.canonical,
          indicator.domain || null,
          indicator.displayValue,
          indicator.maskedValue,
          indicator.confidenceStatus,
          indicator.reportCount,
          indicator.independentReporterCount,
          JSON.stringify(indicator.categoryBreakdown || {}),
          indicator.primaryCategory || 'financial_scam',
          JSON.stringify(indicator.channels || []),
          indicator.region || 'Volta Region, Ghana',
          Boolean(indicator.isIllustrativeExample),
          indicator.summary || '',
          indicator.lastReportedAt || null,
          indicator.lastReviewedAt || null,
          indicator.reassessAfter || null,
          indicator.resolutionNote || null
        ]
      )
    );
  }

  upsertReportInDb(report) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.reports (
          id, reference_code, indicator_id, identifier_type, canonical_identifier,
          display_identifier, category, channel, region, summary, evidence_types,
          is_anonymous, has_private_follow_up, moderation_status, created_at,
          reviewed_at, moderator_note
        ) values (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10, $11::jsonb,
          $12, $13, $14, $15,
          $16, $17
        ) on conflict (id) do update set
          moderation_status = excluded.moderation_status,
          reviewed_at = excluded.reviewed_at,
          moderator_note = excluded.moderator_note`,
        [
          report.id,
          report.referenceCode,
          report.indicatorId,
          report.identifierType,
          report.canonicalIdentifier,
          report.displayIdentifier,
          report.category,
          report.channel,
          report.region,
          report.summary,
          JSON.stringify(report.evidenceTypes || []),
          Boolean(report.isAnonymous),
          Boolean(report.hasPrivateFollowUp),
          report.moderationStatus,
          report.createdAt,
          report.reviewedAt || null,
          report.moderatorNote || null
        ]
      )
    );
  }

  upsertAppealInDb(appeal) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.appeals (
          id, reference_code, indicator_id, identifier_display, reason, status,
          created_at, resolved_at, resolution_note
        ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        on conflict (id) do update set
          status = excluded.status,
          resolved_at = excluded.resolved_at,
          resolution_note = excluded.resolution_note`,
        [
          appeal.id,
          appeal.referenceCode,
          appeal.indicatorId || null,
          appeal.identifierDisplay,
          appeal.reason,
          appeal.status,
          appeal.createdAt,
          appeal.resolvedAt || null,
          appeal.resolutionNote || null
        ]
      )
    );
  }

  insertAuditLogInDb(entry) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.audit_log (id, timestamp, action, target, note)
         values ($1, $2, $3, $4, $5) on conflict (id) do nothing`,
        [entry.id, entry.timestamp, entry.action, entry.target, entry.note]
      )
    );
  }

  loadState() {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.indicators)) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed data
    }
    const seed = createInitialSeedData();
    this.persist(seed);
    return seed;
  }

  persist(nextState = this.state) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), 'utf-8');
      fs.renameSync(tmpPath, STORE_FILE);
    } catch {
      // Safe fallback in read-only or ephemeral environments: keep in memory
    }
  }

  // -------------------------------------------------------------------------
  // Admin Auth (scrypt + HMAC-SHA256 Bearer token)
  // -------------------------------------------------------------------------
  getAuthStatus() {
    const envPass = (process.env.SAFELINK_ADMIN_PASSCODE || '').trim();
    return {
      envConfigured: envPass.length > 0,
      bootstrapClaimed: Boolean(this.state.adminCredentialHash),
      requiresSetup: envPass.length === 0 && !this.state.adminCredentialHash
    };
  }

  hashPasscode(passcode) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  verifyScryptHash(passcode, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const actualBuf = crypto.scryptSync(passcode, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  }

  bootstrapAdminPasscode(passcode) {
    const status = this.getAuthStatus();
    if (status.envConfigured) {
      return { ok: false, status: 409, error: 'Moderator passcode is already managed by server configuration.' };
    }
    if (status.bootstrapClaimed) {
      return { ok: false, status: 409, error: 'First-run moderator passcode has already been claimed.' };
    }
    const trimmed = String(passcode || '').trim();
    if (trimmed.length < 8 || trimmed.length > 128) {
      return { ok: false, status: 400, error: 'Passcode must be between 8 and 128 characters.' };
    }
    this.state.adminCredentialHash = this.hashPasscode(trimmed);
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.app_settings (key, value, updated_at)
         values ('admin_credential_hash', $1, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [this.state.adminCredentialHash]
      )
    );
    this.persist();
    return { ok: true, token: this.issueAdminToken() };
  }

  loginAdmin(passcode) {
    const trimmed = String(passcode || '').trim();
    if (!trimmed) {
      return { ok: false, status: 400, error: 'Please enter the moderator passcode.' };
    }
    const envPass = (process.env.SAFELINK_ADMIN_PASSCODE || '').trim();
    if (envPass) {
      const a = Buffer.from(trimmed);
      const b = Buffer.from(envPass);
      const match = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!match) {
        return { ok: false, status: 401, error: 'Invalid moderator passcode.' };
      }
      return { ok: true, token: this.issueAdminToken() };
    }
    if (!this.state.adminCredentialHash) {
      return { ok: false, status: 409, error: 'Moderator passcode has not been initialized yet.' };
    }
    if (!this.verifyScryptHash(trimmed, this.state.adminCredentialHash)) {
      return { ok: false, status: 401, error: 'Invalid moderator passcode.' };
    }
    return { ok: true, token: this.issueAdminToken() };
  }

  issueAdminToken() {
    const payload = {
      role: 'moderator',
      iat: Date.now(),
      exp: Date.now() + 8 * 60 * 60 * 1000
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyAdminToken(authHeader) {
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return false;
    }
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
      return parsed && parsed.role === 'moderator' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
    } catch {
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // Public Threat Lookup, Moderated Feed, Reports & Appeals
  // -------------------------------------------------------------------------
  findMatchingIndicator(normalized) {
    return this.state.indicators.find((ind) => {
      if (normalized.type === 'phone') {
        return ind.type === 'phone' && ind.canonical === normalized.canonical;
      }
      return (
        ind.type === 'url' &&
        (ind.canonical === normalized.canonical || (normalized.domain && ind.domain === normalized.domain))
      );
    });
  }

  toPublicIndicator(ind, includeFullValue = false) {
    const normalizedProxy = {
      type: ind.type,
      canonical: ind.canonical,
      domain: ind.domain,
      hasNonHttpsScheme: false
    };
    const evaluation = evaluateThreatRisk(normalizedProxy, ind);
    return {
      id: ind.id,
      type: ind.type,
      displayIdentifier:
        ind.type === 'phone' && !includeFullValue ? ind.maskedValue : ind.displayValue,
      maskedIdentifier: ind.maskedValue,
      confidenceStatus: ind.confidenceStatus,
      riskLevel: evaluation.riskLevel,
      riskScore: evaluation.riskScore,
      statusLabel: evaluation.statusLabel,
      recommendedAction: evaluation.recommendedAction,
      reportCount: ind.reportCount,
      categoryBreakdown: ind.categoryBreakdown,
      primaryCategory: ind.primaryCategory,
      channels: ind.channels,
      region: ind.region,
      summary: ind.summary,
      isIllustrativeExample: Boolean(ind.isIllustrativeExample),
      lastReportedAt: ind.lastReportedAt,
      lastReviewedAt: ind.lastReviewedAt,
      reassessAfter: ind.reassessAfter,
      signals: evaluation.signals
    };
  }

  checkIdentifier(rawInput) {
    const normalized = normalizeIdentifier(rawInput);
    if (!normalized.valid) {
      return { ok: false, error: normalized.error };
    }

    const existing = this.findMatchingIndicator(normalized);
    const evaluation = evaluateThreatRisk(normalized, existing);

    return {
      ok: true,
      query: {
        type: normalized.type,
        displayValue: normalized.displayValue,
        maskedValue: normalized.maskedValue,
        defanged: normalized.type === 'url'
      },
      foundInDatabase: Boolean(existing),
      indicatorId: existing?.id || null,
      isIllustrativeExample: Boolean(existing?.isIllustrativeExample),
      reportCount: existing?.reportCount || 0,
      categoryBreakdown: existing?.categoryBreakdown || {},
      channels: existing?.channels || [],
      region: existing?.region || 'Ghana & West Africa',
      lastReportedAt: existing?.lastReportedAt || null,
      lastReviewedAt: existing?.lastReviewedAt || null,
      reassessAfter: existing?.reassessAfter || null,
      summary: existing?.summary || null,
      disclaimer:
        'A community report is a warning signal, not proof of criminal activity. SafeLink Africa complements official reporting channels such as Ghana’s Cyber Security Authority (292).',
      csaReferral: GHANA_CSA_CHANNELS,
      ...evaluation
    };
  }

  listPublicIndicators(filters = {}) {
    const type = (filters.type || 'all').toLowerCase();
    const status = (filters.status || 'all').toLowerCase();
    const category = (filters.category || 'all').toLowerCase();
    const query = (filters.q || '').trim().toLowerCase();

    const items = this.state.indicators
      .filter((ind) => {
        if (type !== 'all' && ind.type !== type) return false;
        if (status !== 'all' && ind.confidenceStatus !== status) return false;
        if (category !== 'all' && ind.primaryCategory !== category && !(ind.categoryBreakdown?.[category] > 0)) {
          return false;
        }
        if (query) {
          const hay = `${ind.displayValue} ${ind.summary} ${ind.region} ${ind.channels.join(' ')}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .map((ind) => this.toPublicIndicator(ind, false))
      .sort((a, b) => b.riskScore - a.riskScore || b.reportCount - a.reportCount);

    return items;
  }

  getOverview() {
    const indicators = this.state.indicators;
    const verifiedCount = indicators.filter((i) => i.confidenceStatus === 'verified').length;
    const underReviewCount = indicators.filter((i) => i.confidenceStatus === 'under_review').length;
    const totalReports = indicators.reduce((acc, i) => acc + (i.reportCount || 0), 0);

    return {
      productName: 'SafeLink Africa',
      tagline: 'Know before you trust.',
      mission: 'Turning individual experiences of online harm into collective digital protection.',
      pilotContext: 'Ghana-first rollout · Volta Region Community Pilot (Sogakope & surrounding schools)',
      csaChannels: GHANA_CSA_CHANNELS,
      metrics: {
        moderatedIndicators: indicators.length,
        verifiedWarnings: verifiedCount,
        underReview: underReviewCount,
        totalCommunityReports: totalReports,
        pendingAppeals: this.state.appeals.filter((a) => a.status === 'pending').length
      },
      trends: [
        {
          id: 'trend-momo',
          title: 'Mobile Money Reversal & Agent Impersonation',
          region: 'Volta Region & Greater Accra',
          risk: 'High',
          detail: 'Fake reversal links and phone calls asking victims to approve MoMo prompts or share OTPs.'
        },
        {
          id: 'trend-prize',
          title: 'WhatsApp Prize & Scholarship Fee Links',
          region: 'Schools & Youth Communities',
          risk: 'Elevated',
          detail: 'Lookalike domains promising GHS cash grants or district bursaries in exchange for processing fees.'
        },
        {
          id: 'trend-blackmail',
          title: 'Off-Platform Sextortion & Account Takeover',
          region: 'National',
          risk: 'High',
          detail: 'Accounts pressuring young people to share private media, followed by demands for money.'
        }
      ]
    };
  }

  submitReport(payload) {
    const normalized = normalizeIdentifier(payload?.identifier);
    if (!normalized.valid) {
      return { ok: false, status: 400, error: normalized.error };
    }

    const allowedCategories = new Set([
      'phishing',
      'suspicious_phone',
      'financial_scam',
      'impersonation',
      'online_harassment',
      'suspicious_website',
      'spam_unsolicited',
      'other_abuse',
      'harassment_blackmail',
      'misinformation_spam'
    ]);
    const category = allowedCategories.has(payload?.category) ? payload.category : 'financial_scam';
    const channel = String(payload?.channel || 'WhatsApp').trim().slice(0, 60) || 'WhatsApp';
    const region = String(payload?.region || 'Volta Region, Ghana').trim().slice(0, 80) || 'Volta Region, Ghana';
    const summary = String(payload?.summary || '').trim().slice(0, 600);

    if (summary.length < 10) {
      return {
        ok: false,
        status: 400,
        error: 'Please provide a brief description of what happened (at least 10 characters).'
      };
    }

    const evidenceTypes = Array.isArray(payload?.evidenceTypes)
      ? payload.evidenceTypes.map((e) => String(e).slice(0, 60)).slice(0, 5)
      : [];

    const isAnonymous = payload?.isAnonymous !== false;
    const hasPrivateFollowUp = !isAnonymous && Boolean(String(payload?.followUpContact || '').trim());

    let indicator = this.findMatchingIndicator(normalized);
    const nowIso = new Date().toISOString();

    if (!indicator) {
      indicator = {
        id: `ind-${crypto.randomBytes(4).toString('hex')}`,
        type: normalized.type,
        canonical: normalized.canonical,
        domain: normalized.domain || null,
        displayValue: normalized.displayValue,
        maskedValue: normalized.maskedValue,
        confidenceStatus: 'under_review',
        reportCount: 1,
        independentReporterCount: 1,
        categoryBreakdown: { [category]: 1 },
        primaryCategory: category,
        channels: [channel],
        region,
        isIllustrativeExample: false,
        summary,
        lastReportedAt: nowIso,
        lastReviewedAt: null,
        reassessAfter: daysFromNowIso(30),
        resolutionNote: null
      };
      this.state.indicators.unshift(indicator);
    } else if (indicator.confidenceStatus !== 'official') {
      indicator.reportCount += 1;
      indicator.independentReporterCount += 1;
      indicator.categoryBreakdown = indicator.categoryBreakdown || {};
      indicator.categoryBreakdown[category] = (indicator.categoryBreakdown[category] || 0) + 1;
      if (!indicator.channels.includes(channel)) {
        indicator.channels.push(channel);
      }
      indicator.lastReportedAt = nowIso;
      if (indicator.confidenceStatus === 'unverified') {
        indicator.confidenceStatus = 'under_review';
      }
    }

    const refNum = 1000 + this.state.reports.length + 1;
    const reportRecord = {
      id: `rep-${crypto.randomBytes(4).toString('hex')}`,
      referenceCode: `SL-2026-${refNum}`,
      indicatorId: indicator.id,
      identifierType: normalized.type,
      canonicalIdentifier: normalized.canonical,
      displayIdentifier:
        normalized.type === 'phone' ? normalized.maskedValue : normalized.displayValue,
      category,
      channel,
      region,
      summary,
      evidenceTypes,
      isAnonymous,
      hasPrivateFollowUp,
      moderationStatus: 'pending',
      createdAt: nowIso,
      reviewedAt: null,
      moderatorNote: null
    };

    this.state.reports.unshift(reportRecord);
    this.upsertIndicatorInDb(indicator);
    this.upsertReportInDb(reportRecord);
    this.persist();

    return {
      ok: true,
      report: reportRecord,
      indicator: this.toPublicIndicator(indicator, false),
      csaReferral: GHANA_CSA_CHANNELS
    };
  }

  submitAppeal(payload) {
    const normalized = normalizeIdentifier(payload?.identifier);
    if (!normalized.valid) {
      return { ok: false, status: 400, error: normalized.error };
    }
    const reason = String(payload?.reason || '').trim().slice(0, 600);
    if (reason.length < 10) {
      return { ok: false, status: 400, error: 'Please explain why this indicator should be reviewed or cleared.' };
    }

    const indicator = this.findMatchingIndicator(normalized);
    const refNum = 200 + this.state.appeals.length + 1;
    const appeal = {
      id: `app-${crypto.randomBytes(4).toString('hex')}`,
      referenceCode: `APL-2026-${refNum}`,
      indicatorId: indicator?.id || null,
      identifierDisplay:
        normalized.type === 'phone' ? normalized.maskedValue : defangText(normalized.canonical),
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
      resolutionNote: null
    };

    if (indicator && indicator.confidenceStatus !== 'official') {
      indicator.confidenceStatus = 'appealed';
      this.upsertIndicatorInDb(indicator);
    }

    this.state.appeals.unshift(appeal);
    this.upsertAppealInDb(appeal);
    this.persist();
    return { ok: true, appeal };
  }

  // -------------------------------------------------------------------------
  // Moderator Queue & Actions (Admin Only)
  // -------------------------------------------------------------------------
  getAdminQueue() {
    const countsByIndicator = new Map();
    for (const r of this.state.reports) {
      countsByIndicator.set(r.indicatorId, (countsByIndicator.get(r.indicatorId) || 0) + 1);
    }
    const reportsWithDuplicates = this.state.reports.map((r) => ({
      ...r,
      duplicateReportCount: Math.max(0, (countsByIndicator.get(r.indicatorId) || 1) - 1)
    }));
    return {
      reports: reportsWithDuplicates,
      indicators: this.state.indicators.map((ind) => this.toPublicIndicator(ind, true)),
      appeals: this.state.appeals,
      auditLog: this.state.auditLog.slice(0, 40)
    };
  }

  moderateReport(reportId, decision, note = '') {
    const report = this.state.reports.find((r) => r.id === reportId);
    if (!report) return { ok: false, status: 404, error: 'Report not found.' };

    const nowIso = new Date().toISOString();
    const indicator = this.state.indicators.find((i) => i.id === report.indicatorId);
    const cleanNote = String(note || '').trim().slice(0, 300);

    if (decision === 'verify') {
      report.moderationStatus = 'verified';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Verified by human moderator.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'verified';
        indicator.lastReviewedAt = nowIso;
        indicator.reassessAfter = daysFromNowIso(45);
        indicator.resolutionNote = report.moderatorNote;
      }
    } else if (decision === 'under_review') {
      report.moderationStatus = 'under_review';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Flagged for further evidence review.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'under_review';
        indicator.lastReviewedAt = nowIso;
      }
    } else if (decision === 'dismiss') {
      report.moderationStatus = 'dismissed';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Dismissed as duplicate, insufficient evidence, or false report.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.reportCount = Math.max(0, indicator.reportCount - 1);
        indicator.independentReporterCount = Math.max(0, indicator.independentReporterCount - 1);
        indicator.lastReviewedAt = nowIso;
        if (indicator.reportCount === 0) {
          indicator.confidenceStatus = 'cleared';
          indicator.resolutionNote = 'All pending reports dismissed upon review.';
        }
      }
    } else {
      return { ok: false, status: 400, error: 'Unsupported moderation decision.' };
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `report_${decision}`,
      target: report.displayIdentifier,
      note: report.moderatorNote
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertReportInDb(report);
    if (indicator) this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, report };
  }

  updateIndicatorStatus(indicatorId, nextStatus, note = '') {
    const allowed = new Set(['verified', 'under_review', 'unverified', 'cleared', 'official']);
    if (!allowed.has(nextStatus)) {
      return { ok: false, status: 400, error: 'Invalid confidence status.' };
    }
    const indicator = this.state.indicators.find((i) => i.id === indicatorId);
    if (!indicator) return { ok: false, status: 404, error: 'Indicator not found.' };

    const nowIso = new Date().toISOString();
    indicator.confidenceStatus = nextStatus;
    indicator.lastReviewedAt = nowIso;
    indicator.reassessAfter = daysFromNowIso(nextStatus === 'cleared' ? 90 : 30);
    if (note) {
      indicator.resolutionNote = String(note).trim().slice(0, 300);
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `indicator_${nextStatus}`,
      target: indicator.displayValue,
      note: indicator.resolutionNote || `Updated status to ${nextStatus}.`
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, indicator: this.toPublicIndicator(indicator, true) };
  }

  resolveAppeal(appealId, outcome, note = '') {
    const appeal = this.state.appeals.find((a) => a.id === appealId);
    if (!appeal) return { ok: false, status: 404, error: 'Appeal not found.' };

    const nowIso = new Date().toISOString();
    const cleanNote = String(note || '').trim().slice(0, 300);
    const indicator = appeal.indicatorId
      ? this.state.indicators.find((i) => i.id === appeal.indicatorId)
      : null;

    if (outcome === 'upheld_clear') {
      appeal.status = 'upheld_cleared';
      appeal.resolvedAt = nowIso;
      appeal.resolutionNote = cleanNote || 'Appeal upheld; indicator cleared to protect against false attribution.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'cleared';
        indicator.lastReviewedAt = nowIso;
        indicator.resolutionNote = appeal.resolutionNote;
      }
    } else if (outcome === 'declined') {
      appeal.status = 'declined';
      appeal.resolvedAt = nowIso;
      appeal.resolutionNote = cleanNote || 'Appeal reviewed; verified threat indicators remain active.';
      if (indicator && indicator.confidenceStatus === 'appealed') {
        indicator.confidenceStatus = 'under_review';
        indicator.lastReviewedAt = nowIso;
      }
    } else {
      return { ok: false, status: 400, error: 'Invalid appeal resolution outcome.' };
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `appeal_${outcome}`,
      target: appeal.identifierDisplay,
      note: appeal.resolutionNote
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertAppealInDb(appeal);
    if (indicator) this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, appeal };
  }
}

export const safeLinkStore = new SafeLinkStore();

export function getSafetyAcademyCurriculum() {
  return {
    title: 'SafeLink Safety Academy',
    subtitle:
      'Accessible online trust and safety lessons for rural schools, youth peer educators, and everyday internet users in Ghana.',
    fellowshipAlignment: {
      track: 'Internet Safety & Security — Online Trust & Safety',
      pilotArea: 'Volta Region (Sogakope & surrounding communities)',
      targets: [
        '200–300 students and young people reached',
        '20–30 peer educators trained',
        '5–10 participating schools or community groups',
        '70%+ participants demonstrating improved online safety knowledge'
      ]
    },
    lessons: [
      {
        id: 'lesson-phishing',
        number: 1,
        title: 'How to identify phishing messages and fake prize links',
        duration: '5 min',
        audience: 'Students & General Public',
        summary:
          'Recognize urgent WhatsApp or SMS messages claiming GHS cash prizes, scholarships, or bank suspension warnings.',
        checklist: [
          'Check if the domain uses strange endings (.xyz, .top) or extra hyphens like mtn-momo-reversal-gh.com.',
          'Never pay a "processing fee" or "clearance fee" to claim a prize or grant.',
          'Paste suspicious links into SafeLink’s Check tool before opening.'
        ],
        localGuides: {
          ewe: 'Kpɔ nyuie le WhatsApp alo SMS nyatakaka siwo gblɔna be nèɖu ga alo nunana la ŋu. Mègaxɔ link si wòmeɖo kpe edzi o hafi nàʋui o.',
          twi: 'Hwɛ yiye wɔ WhatsApp anaa SMS nkratoɔ a ɛka sɛ woanya sika anaa akyɛdeɛ ho. Mfa nkyerɛkyerɛmu anaa link biara nni dwuma kosi sɛ wobɛhwɛ mu wɔ SafeLink.'
        },
        quiz: {
          question:
            'You receive a WhatsApp message: "Congratulations! You won GHS 5,000. Click example-prize-claim.com and enter your MoMo PIN to receive it." What should you do?',
          options: [
            'Open the link quickly before it expires',
            'Do not click; check the domain in SafeLink and delete or report the message',
            'Reply with your full name so they verify you'
          ],
          correctIndex: 1,
          explanation:
            'Legitimate awards never ask for your Mobile Money PIN or urgent link clicks. Check the link safely first without opening it.'
        }
      },
      {
        id: 'lesson-momo-romance',
        number: 2,
        title: 'How online romance, Mobile Money, and investment scams work',
        duration: '6 min',
        audience: 'Youth & Community Members',
        summary:
          'Understand social engineering tactics used in fake investment groups, "wrong transfer" MoMo reversals, and romance manipulation.',
        checklist: [
          'If someone claims they accidentally sent MoMo to your wallet, verify your actual balance via *170#—never trust a screenshot or SMS text alone.',
          'Promises to double money in 24 hours via crypto or trading groups are classic financial scams.',
          'Never approve a Mobile Money prompt you did not initiate.'
        ],
        localGuides: {
          ewe: 'Ne ame aɖe gblɔ be yeɖo ga ɖe wò Mobile Money me vodada me la, kpɔ wò balance gbã hafi nàɖo ga ɖe ame aɖeke.',
          twi: 'Sɛ obi ka sɛ wadi mfomsoɔ de sika ahyɛ wo Mobile Money mu a, hwɛ wo sika dodoɔ ankasa mu ansa na woayɛ biribiara.'
        },
        quiz: {
          question:
            'A caller says they are a telecom agent reversing an accidental MoMo transfer and asks you to read out the 6-digit code sent to your phone. What is happening?',
          options: [
            'A normal telecom customer care procedure',
            'An account takeover / unauthorized approval attempt — never share OTPs or PINs',
            'A routine network upgrade'
          ],
          correctIndex: 1,
          explanation:
            'One-time verification codes (OTPs) and MoMo PINs are private keys. No legitimate agent ever asks you to read them out.'
        }
      },
      {
        id: 'lesson-blackmail',
        number: 3,
        title: 'What to do when someone threatens or blackmails you online',
        duration: '6 min',
        audience: 'Students & Young People',
        summary:
          'Clear, supportive steps if someone threatens to share private photos or harasses you online—including how to reach Ghana’s Cyber Security Authority.',
        checklist: [
          'Stop sending money or additional media—paying a blackmailer rarely stops demands.',
          'Save evidence safely (URLs, account handles, dates) without forwarding private images publicly.',
          'Reach out to a trusted teacher/parent and report directly to Ghana CSA: Call/SMS 292 or WhatsApp 0501603111.'
        ],
        localGuides: {
          ewe: 'Ne ame aɖe le vɔvɔ̃ dom na wò le internet dzi la, mègana ga eya o. Kpɔ nufiala alo dzilawo gbɔ eye nàyɔ Ghana CSA le 292.',
          twi: 'Sɛ obi de ahunahuna ba wo so wɔ intanɛt so a, mma no sika. Kyerɛ ɔkyerɛkyerɛni anaa ɔwofoɔ na frɛ Ghana CSA wɔ 292.'
        },
        quiz: {
          question:
            'If someone threatens to leak private photos unless you send GHS 300, what is the safest immediate action?',
          options: [
            'Send the money right away so they delete the files',
            'Do not pay; preserve chat evidence privately, block escalation, tell a trusted adult, and contact CSA on 292',
            'Post their phone number publicly on every group chat'
          ],
          correctIndex: 1,
          explanation:
            'Paying rarely ends extortion, and public shaming can escalate harm. Get trusted support and escalate to CSA (292 / 0501603111).'
        }
      },
      {
        id: 'lesson-whatsapp',
        number: 4,
        title: 'How to protect your WhatsApp account',
        duration: '4 min',
        audience: 'All Users',
        summary:
          'Lock down WhatsApp with Two-Step Verification and inspect Linked Devices so scammers cannot impersonate you to friends and family.',
        checklist: [
          'Open WhatsApp Settings → Account → Two-step verification and enable a 6-digit PIN.',
          'Check Settings → Linked Devices weekly and log out any unfamiliar browser or phone.',
          'Never share your 6-digit WhatsApp SMS registration code with anyone—even a friend whose account may already be hacked.'
        ],
        localGuides: {
          ewe: 'De Two-Step Verification PIN le wò WhatsApp me, eye mègagblɔ nɔmba ade (6-digit code) na ame aɖeke o.',
          twi: 'Sɔ Two-Step Verification PIN wɔ wo WhatsApp mu, na mfa nɔma nsia (6-digit code) biara mma obiara.'
        },
        quiz: {
          question:
            'A friend’s WhatsApp messages you: "I sent my verification code to your number by mistake, send it to me." What should you do?',
          options: [
            'Send the code immediately to help your friend',
            'Refuse and call your friend directly—their account is likely compromised and targeting yours',
            'Forward the code to a group chat'
          ],
          correctIndex: 1,
          explanation:
            'This is one of the fastest-spreading WhatsApp hijacking tricks. Always verify by voice call and never share registration codes.'
        }
      },
      {
        id: 'lesson-fake-accounts',
        number: 5,
        title: 'How to identify fake social media and impersonation accounts',
        duration: '5 min',
        audience: 'All Users',
        summary:
          'Spot cloned profiles pretending to be headteachers, government officials, scholarship boards, or customer care desks.',
        checklist: [
          'Check account creation history, spelling variations (extra dots or underscores), and inconsistent follower counts.',
          'Official institutions in Ghana use .gov.gh domains or verified official channels—not personal Gmail/WhatsApp numbers for fees.',
          'Search the contact or link in SafeLink to see if community reports already exist.'
        ],
        localGuides: {
          ewe: 'Kpɔ ŋkɔ si woŋlɔ kple account la ƒe xexlẽme nyuie. Dɔwɔƒe vavãwo zãa .gov.gh alo mɔnu vavãwo.',
          twi: 'Hwɛ din no nkyerɛwdeɛ ne akawnt no abakɔsɛm yiye. Aban nnwuma ankasa de .gov.gh na ɛyɛ adwuma.'
        },
        quiz: {
          question:
            'Which web address pattern is a strong sign of an official Ghanaian cybersecurity channel rather than an impersonator?',
          options: [
            'csa-ghana-refunds.xyz',
            'csa.gov.gh',
            'ghana-csa-prize.com'
          ],
          correctIndex: 1,
          explanation:
            'Genuine government portals in Ghana end in .gov.gh, such as csa.gov.gh and dpc.gov.gh.'
        }
      },
      {
        id: 'lesson-investment',
        number: 6,
        title: 'Fake investment schemes and rapid-return traps',
        duration: '5 min',
        audience: 'Students, Workers & Community Members',
        summary:
          'Recognize fraudulent investment groups promising guaranteed weekly profits, fake crypto mining, or VIP betting tips.',
        checklist: [
          'Be skeptical of any WhatsApp or Telegram group promising fixed high returns (such as doubling GHS in 48 hours).',
          'Check whether any financial operator is licensed by the Bank of Ghana or Securities and Exchange Commission.',
          'Never pay "withdrawal activation" or "tax clearance" fees to unlock supposed investment profits.'
        ],
        localGuides: {
          ewe: 'Mègaxɔ nya siwo gblɔna be yewoana wò ga nadzi ɖe edzi kpata le ŋkeke eve me dzi se o.',
          twi: 'Nnye obiara a ɔhyɛ bɔ sɛ ɔbɛma wo sika ayɛ mmɔho wɔ nna kakraa bi mu no nni.'
        },
        quiz: {
          question:
            'An online group shows screenshots of large cash payouts and says you must deposit GHS 200 to unlock a GHS 2,000 return tomorrow. What should you recognize?',
          options: [
            'A verified community savings program',
            'A classic advance-fee investment scam — stop and do not send money',
            'A safe student bursary'
          ],
          correctIndex: 1,
          explanation:
            'Scammers use fabricated payout screenshots to build false trust before taking initial deposits.'
        }
      },
      {
        id: 'lesson-passwords',
        number: 7,
        title: 'Password and account security essentials',
        duration: '4 min',
        audience: 'All Users',
        summary:
          'Protect email, social media, and banking accounts with strong passphrases, unique logins, and two-factor authentication.',
        checklist: [
          'Use a unique passphrase of at least 12 characters for your primary email—never reuse your Mobile Money PIN or birth year.',
          'Turn on app-based or SMS two-factor authentication on email and social accounts.',
          'Log out of shared school or cybercafe browsers after every session.'
        ],
        localGuides: {
          ewe: 'Zã password sesẽ siwo to vovo na email kple account siaa, eye nàdo le computer siwo miezãa le suku alo cybercafe me la dzi.',
          twi: 'Fa password a ɛyɛ den na ɛsono emu biara di dwuma wɔ wo email ne akawnt ahodoɔ so.'
        },
        quiz: {
          question:
            'Which habit best protects your email and social media accounts if one website suffers a data breach?',
          options: [
            'Using the same short password everywhere so you do not forget it',
            'Using a unique passphrase for each key account and enabling two-factor authentication',
            'Writing your password on your public profile'
          ],
          correctIndex: 1,
          explanation:
            'Unique passphrases stop attackers from using one leaked password to unlock all your other accounts.'
        }
      },
      {
        id: 'lesson-privacy',
        number: 8,
        title: 'Protecting personal information (Act 843 & safe reporting)',
        duration: '5 min',
        audience: 'Students & Peer Educators',
        summary:
          'Keep Ghana Card details, student IDs, and private conversations safe—and understand how to report harm responsibly under Act 843.',
        checklist: [
          'Never post photos of your Ghana Card, passport, or SIM registration slips publicly.',
          'When reporting an incident, submit only the suspicious link, phone number, and clear summary—never private third-party chats.',
          'Escalate urgent crimes or active financial theft directly to Ghana CSA (292).'
        ],
        localGuides: {
          ewe: 'Mègada wò Ghana Card alo ameŋunyatakakawo ɖe internet dzi o, eye ne èle nya gblɔm na SafeLink la, tsɔ link alo nɔmba vɔ̃ la ɖeɖe ko.',
          twi: 'Mfa wo Ghana Card anaa wo ho nsɛm nnto badwam, na sɛ worebɔ amanneɛ a fa link anaa nɔma bɔne no nko ara.'
        },
        quiz: {
          question:
            'Why does SafeLink hide reporter identities and mask unverified phone numbers in public threat listings?',
          options: [
            'To make the website shorter',
            'To comply with data protection principles (Act 843) and prevent harassment or false accusations',
            'Because phone numbers cannot be stored in databases'
          ],
          correctIndex: 1,
          explanation:
            'Minimising personal data and moderating indicators prevents defamation, protects reporter safety, and aligns with Ghana’s Data Protection Act (Act 843).'
        }
      }
    ]
  };
}
