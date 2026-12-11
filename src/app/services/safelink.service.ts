import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AdminAuthStatus,
  AdminQueueData,
  AppealRecord,
  CheckStageItem,
  GhanaCsaChannels,
  IncidentReportRecord,
  NavTab,
  OverviewData,
  RecentCheckItem,
  RiskCheckResult,
  SafetyAcademyData,
  ThreatIndicator
} from '../models/safelink.model';

function createInitialStages(): CheckStageItem[] {
  return [
    { key: 'validate', label: 'Validating the submitted identifier', status: 'pending' },
    { key: 'reports', label: 'Checking community reports', status: 'pending' },
    { key: 'intelligence', label: 'Reviewing available threat intelligence', status: 'pending' },
    { key: 'assessment', label: 'Preparing the safety assessment', status: 'pending' }
  ];
}

@Injectable({
  providedIn: 'root'
})
export class SafeLinkService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  readonly activeTab = signal<NavTab>('check');
  readonly theme = signal<'light' | 'dark'>('light');
  readonly showCsaModal = signal<boolean>(false);

  // Overview & Public Data
  readonly overview = signal<OverviewData | null>(null);
  readonly indicators = signal<ThreatIndicator[]>([]);
  readonly academy = signal<SafetyAcademyData | null>(null);

  // Signature Check Safety Workspace State
  readonly checkInput = signal<string>('');
  readonly activeCheckedQuery = signal<string>('');
  readonly checkPhase = signal<'idle' | 'checking' | 'result' | 'error'>('idle');
  readonly checkStages = signal<CheckStageItem[]>(createInitialStages());
  readonly isChecking = computed(() => this.checkPhase() === 'checking');
  readonly checkError = signal<string | null>(null);
  readonly checkResult = signal<RiskCheckResult | null>(null);

  // Session-only in-memory recent checks (never persisted to browser storage for privacy)
  readonly recentChecks = signal<RecentCheckItem[]>([]);

  // Pre-fill target when jumping from Check/Intel into Report or Appeal
  readonly prefillReportIdentifier = signal<string>('');
  readonly prefillAppealIdentifier = signal<string>('');

  // Safety Academy in-session quiz progress
  readonly completedLessonIds = signal<Set<string>>(new Set());
  readonly academyCorrectCount = computed(() => this.completedLessonIds().size);

  // Admin Auth (Bearer token kept strictly in JS memory, never in web storage)
  private readonly adminToken = signal<string | null>(null);
  readonly isAdminAuthenticated = computed(() => Boolean(this.adminToken()));
  readonly adminAuthStatus = signal<AdminAuthStatus | null>(null);
  readonly adminQueue = signal<AdminQueueData | null>(null);

  readonly csaChannels = computed<GhanaCsaChannels>(() => {
    return (
      this.overview()?.csaChannels ?? {
        organization: 'Cyber Security Authority (Ghana)',
        phoneAndSms: '292',
        whatsapp: '0501603111',
        email: 'report@csa.gov.gh',
        website: 'https://www.csa.gov.gh/report',
        dataProtectionAct: 'Data Protection Act, 2012 (Act 843)'
      }
    );
  });

  constructor() {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('safelink-theme');
      if (saved === 'dark' || saved === 'light') {
        this.theme.set(saved);
      }
    }

    effect(() => {
      const mode = this.theme();
      this.document?.documentElement?.setAttribute('data-theme', mode);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('safelink-theme', mode);
      }
    });
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  navigateTo(tab: NavTab): void {
    this.activeTab.set(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (tab === 'intel' && this.indicators().length === 0) {
      void this.loadIndicators();
    } else if (tab === 'academy' && !this.academy()) {
      void this.loadAcademy();
    } else if (tab === 'admin') {
      void this.loadAdminAuthStatus();
      if (this.adminToken()) {
        void this.loadAdminQueue();
      }
    }
  }

  async initialize(): Promise<void> {
    await Promise.allSettled([this.loadOverview(), this.loadIndicators(), this.loadAcademy()]);
  }

  async loadOverview(): Promise<void> {
    try {
      const data = await firstValueFrom(this.http.get<OverviewData>('/api/safelink/overview'));
      this.overview.set(data);
    } catch {
      // Ignore transient load error
    }
  }

  resetCheckWorkspace(): void {
    this.checkPhase.set('idle');
    this.checkError.set(null);
    this.checkResult.set(null);
    this.activeCheckedQuery.set('');
    this.checkStages.set(createInitialStages());
  }

  clearRecentChecks(): void {
    this.recentChecks.set([]);
  }

  private prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private pauseForTransition(ms: number): Promise<void> {
    if (this.prefersReducedMotion() || ms <= 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private updateStage(
    key: CheckStageItem['key'],
    status: CheckStageItem['status'],
    detail?: string
  ): void {
    this.checkStages.update((list) =>
      list.map((item) => (item.key === key ? { ...item, status, detail: detail ?? item.detail } : item))
    );
  }

  async checkIdentifier(rawValue?: string): Promise<void> {
    const query = (rawValue ?? this.checkInput()).trim();
    if (!query) {
      this.checkError.set('Paste a website link, domain, or phone number to begin.');
      return;
    }

    this.checkInput.set(query);
    this.activeCheckedQuery.set(query);
    this.checkError.set(null);
    this.checkResult.set(null);
    this.checkPhase.set('checking');
    this.checkStages.set([
      { key: 'validate', label: 'Validating the submitted identifier', status: 'active' },
      { key: 'reports', label: 'Checking community reports', status: 'pending' },
      { key: 'intelligence', label: 'Reviewing available threat intelligence', status: 'pending' },
      { key: 'assessment', label: 'Preparing the safety assessment', status: 'pending' }
    ]);

    try {
      const response = await fetch('/api/safelink/check-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: query })
      });

      if (!response.ok || !response.body) {
        throw new Error('Unable to reach the SafeLink verification service.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResult: RiskCheckResult | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          const event = JSON.parse(line) as {
            stage: CheckStageItem['key'];
            status: 'done' | 'error';
            detail?: string;
            error?: string;
            result?: RiskCheckResult;
          };

          if (event.status === 'error') {
            this.updateStage(event.stage, 'error', event.error);
            this.checkError.set(event.error || 'Unable to complete the check.');
            this.checkPhase.set('error');
            return;
          }

          this.updateStage(event.stage, 'done', event.detail);

          if (event.stage === 'validate') {
            this.updateStage('reports', 'active');
            await this.pauseForTransition(190);
          } else if (event.stage === 'reports') {
            this.updateStage('intelligence', 'active');
            await this.pauseForTransition(210);
          } else if (event.stage === 'intelligence') {
            this.updateStage('assessment', 'active');
            await this.pauseForTransition(210);
          } else if (event.stage === 'assessment' && event.result) {
            finalResult = event.result;
          }
        }
      }

      if (finalResult) {
        await this.pauseForTransition(140);
        this.checkResult.set(finalResult);
        this.checkPhase.set('result');
        this.recordRecentCheck(query, finalResult);
      } else {
        throw new Error('Incomplete safety assessment received.');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to complete the check right now. Please try again.';
      this.checkError.set(msg);
      this.checkPhase.set('error');
    }
  }

  private recordRecentCheck(rawInput: string, result: RiskCheckResult): void {
    const item: RecentCheckItem = {
      displayValue: result.query.displayValue,
      rawInput,
      type: result.query.type,
      statusLabel: result.statusLabel,
      assessmentState: result.assessmentState ?? 'insufficient_info',
      checkedAt: new Date().toISOString()
    };
    this.recentChecks.update((prev) => {
      const filtered = prev.filter((x) => x.displayValue !== item.displayValue);
      return [item, ...filtered].slice(0, 5);
    });
  }

  async loadIndicators(filters?: {
    type?: string;
    status?: string;
    category?: string;
    q?: string;
  }): Promise<void> {
    const params = new URLSearchParams();
    if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters?.category && filters.category !== 'all') params.set('category', filters.category);
    if (filters?.q) params.set('q', filters.q);

    const qs = params.toString();
    const url = qs ? `/api/safelink/indicators?${qs}` : '/api/safelink/indicators';
    try {
      const res = await firstValueFrom(this.http.get<{ indicators: ThreatIndicator[] }>(url));
      this.indicators.set(res.indicators ?? []);
    } catch {
      // Keep current list on transient error
    }
  }

  async submitIncidentReport(payload: {
    identifier: string;
    category: string;
    channel: string;
    region: string;
    summary: string;
    evidenceTypes: string[];
    isAnonymous: boolean;
    followUpContact?: string;
  }): Promise<{ ok: true; report: IncidentReportRecord; indicator: ThreatIndicator } | { ok: false; error: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{
          ok: boolean;
          report: IncidentReportRecord;
          indicator: ThreatIndicator;
        }>('/api/safelink/reports', payload)
      );
      await Promise.allSettled([this.loadOverview(), this.loadIndicators()]);
      return { ok: true, report: res.report, indicator: res.indicator };
    } catch (err: unknown) {
      return {
        ok: false,
        error: this.extractErrorMessage(err, 'Could not submit report. Please review your details.')
      };
    }
  }

  async submitAppeal(payload: {
    identifier: string;
    reason: string;
  }): Promise<{ ok: true; appeal: AppealRecord } | { ok: false; error: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ ok: boolean; appeal: AppealRecord }>('/api/safelink/appeals', payload)
      );
      await Promise.allSettled([this.loadOverview(), this.loadIndicators()]);
      return { ok: true, appeal: res.appeal };
    } catch (err: unknown) {
      return {
        ok: false,
        error: this.extractErrorMessage(err, 'Could not submit appeal right now.')
      };
    }
  }

  async loadAcademy(): Promise<void> {
    try {
      const data = await firstValueFrom(this.http.get<SafetyAcademyData>('/api/safelink/academy'));
      this.academy.set(data);
    } catch {
      // Ignore transient error
    }
  }

  markLessonCompleted(lessonId: string): void {
    const next = new Set(this.completedLessonIds());
    next.add(lessonId);
    this.completedLessonIds.set(next);
  }

  jumpToReport(identifier: string): void {
    this.prefillReportIdentifier.set(identifier);
    this.navigateTo('report');
  }

  jumpToAppeal(identifier: string): void {
    this.prefillAppealIdentifier.set(identifier);
    this.navigateTo('intel');
  }

  // -------------------------------------------------------------------------
  // Admin Moderation Methods
  // -------------------------------------------------------------------------
  private adminHeaders(): { headers: HttpHeaders } {
    const token = this.adminToken();
    return {
      headers: new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {})
    };
  }

  async loadAdminAuthStatus(): Promise<void> {
    try {
      const status = await firstValueFrom(
        this.http.get<AdminAuthStatus>('/api/admin/auth-status')
      );
      this.adminAuthStatus.set(status);
    } catch {
      // Ignore
    }
  }

  async bootstrapAdmin(passcode: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ token: string }>('/api/admin/bootstrap', { passcode })
      );
      this.adminToken.set(res.token);
      await Promise.all([this.loadAdminAuthStatus(), this.loadAdminQueue()]);
      return { ok: true };
    } catch (err: unknown) {
      return {
        ok: false,
        error: this.extractErrorMessage(err, 'Could not initialize moderator passcode.')
      };
    }
  }

  async loginAdmin(passcode: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ token: string }>('/api/admin/login', { passcode })
      );
      this.adminToken.set(res.token);
      await this.loadAdminQueue();
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: this.extractErrorMessage(err, 'Invalid moderator passcode.') };
    }
  }

  logoutAdmin(): void {
    this.adminToken.set(null);
    this.adminQueue.set(null);
  }

  async loadAdminQueue(): Promise<void> {
    if (!this.adminToken()) return;
    try {
      const queue = await firstValueFrom(
        this.http.get<AdminQueueData>('/api/admin/queue', this.adminHeaders())
      );
      this.adminQueue.set(queue);
    } catch {
      this.adminToken.set(null);
    }
  }

  async moderateReport(
    reportId: string,
    decision: 'verify' | 'under_review' | 'dismiss',
    note: string
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `/api/admin/reports/${reportId}/moderate`,
        { decision, note },
        this.adminHeaders()
      )
    );
    await Promise.all([this.loadAdminQueue(), this.loadIndicators(), this.loadOverview()]);
  }

  async updateIndicatorStatus(
    indicatorId: string,
    status: 'verified' | 'under_review' | 'unverified' | 'cleared' | 'official',
    note: string
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `/api/admin/indicators/${indicatorId}/status`,
        { status, note },
        this.adminHeaders()
      )
    );
    await Promise.all([this.loadAdminQueue(), this.loadIndicators(), this.loadOverview()]);
  }

  async resolveAppeal(
    appealId: string,
    outcome: 'upheld_clear' | 'declined',
    note: string
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `/api/admin/appeals/${appealId}/resolve`,
        { outcome, note },
        this.adminHeaders()
      )
    );
    await Promise.all([this.loadAdminQueue(), this.loadIndicators(), this.loadOverview()]);
  }

  formatDate(iso: string | null | undefined): string {
    if (!iso) return 'Not yet reviewed';
    try {
      return new Intl.DateTimeFormat('en-GH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  categoryLabel(key: string): string {
    const map: Record<string, string> = {
      phishing: 'Phishing',
      suspicious_phone: 'Suspicious phone number',
      financial_scam: 'Financial / MoMo scam',
      impersonation: 'Impersonation',
      online_harassment: 'Online harassment',
      suspicious_website: 'Suspicious website',
      spam_unsolicited: 'Spam & unsolicited contact',
      other_abuse: 'Other online abuse',
      harassment_blackmail: 'Online harassment / Blackmail',
      misinformation_spam: 'Spam & misinformation',
      official: 'Official institution'
    };
    return map[key] || key;
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === 'object' && 'error' in err) {
      const inner = (err as { error?: { error?: string; message?: string } }).error;
      if (inner?.error) return inner.error;
      if (inner?.message) return inner.message;
    }
    return fallback;
  }
}
