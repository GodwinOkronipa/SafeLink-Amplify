import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AdminAuthStatus,
  AdminQueueData,
  AppealRecord,
  BusinessPlan,
  BusinessProvider,
  CheckStageItem,
  GhanaFdaChannels,
  HealthAcademyData,
  HealthConditionId,
  MedicineCheckResult,
  MedicineIndicator,
  MedicineReportRecord,
  NavTab,
  OverviewData,
  RecentCheckItem
} from '../models/safemeds.model';

function createInitialStages(): CheckStageItem[] {
  return [
    { key: 'validate', label: 'Looking at your medicine', status: 'pending' },
    { key: 'reports', label: 'Checking community warnings', status: 'pending' },
    { key: 'web_search', label: 'Checking Ghana news & FDA alerts', status: 'pending' },
    { key: 'intelligence', label: 'Checking what it means for your health', status: 'pending' },
    { key: 'assessment', label: 'Preparing your safety verdict', status: 'pending' }
  ];
}

@Injectable({
  providedIn: 'root'
})
export class SafeMedsService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  readonly activeTab = signal<NavTab>('check');
  readonly theme = signal<'light' | 'dark'>('light');
  readonly showFdaModal = signal<boolean>(false);

  // Health Condition Consequence Lens (defaults to Heart & Blood Pressure)
  readonly selectedCondition = signal<HealthConditionId>('heart');
  readonly selectedLocation = signal<string>('');
  readonly isLocating = signal<boolean>(false);
  readonly detectedAreaLabel = signal<string | null>(null);
  readonly locationError = signal<string | null>(null);
  readonly accraLocalities = [
    'Osu',
    'East Legon',
    'Cantonments',
    'West Airport',
    'Labone',
    'Madina',
    'Spintex'
  ];

  // Overview & Public Data
  readonly overview = signal<OverviewData | null>(null);
  readonly indicators = signal<MedicineIndicator[]>([]);
  readonly academy = signal<HealthAcademyData | null>(null);
  readonly providers = signal<BusinessProvider[]>([]);
  readonly businessPlans = signal<BusinessPlan[]>([]);

  // Check Medicine Workspace State
  readonly checkInput = signal<string>('');
  readonly activeCheckedQuery = signal<string>('');
  readonly checkPhase = signal<'idle' | 'checking' | 'result' | 'error'>('idle');
  readonly checkStages = signal<CheckStageItem[]>(createInitialStages());
  readonly isChecking = computed(() => this.checkPhase() === 'checking');
  readonly checkError = signal<string | null>(null);
  readonly checkPhotoIssue = signal<'blurry' | 'no_medicine' | null>(null);
  readonly checkResult = signal<MedicineCheckResult | null>(null);

  // Session-only in-memory recent checks
  readonly recentChecks = signal<RecentCheckItem[]>([]);

  // Pre-fill target when jumping from Check/Radar into Report or Appeal
  readonly prefillReportIdentifier = signal<string>('');
  readonly prefillAppealIdentifier = signal<string>('');

  // Health Academy in-session quiz progress
  readonly completedLessonIds = signal<Set<string>>(new Set());
  readonly academyCorrectCount = computed(() => this.completedLessonIds().size);

  // Admin Auth (Bearer token kept strictly in JS memory)
  private readonly adminToken = signal<string | null>(null);
  readonly adminEmail = signal<string | null>(null);
  readonly isAdminAuthenticated = computed(() => Boolean(this.adminToken()));
  readonly adminAuthStatus = signal<AdminAuthStatus | null>(null);
  readonly adminQueue = signal<AdminQueueData | null>(null);

  readonly fdaChannels = computed<GhanaFdaChannels>(() => {
    const ov = this.overview();
    return (
      ov?.fdaChannels ??
      ov?.csaChannels ?? {
        organization: 'Food and Drugs Authority (Ghana FDA)',
        phoneAndSms: '0800 151 000 (Toll-Free) · SMS 4015',
        whatsapp: '055 111 2224',
        email: 'fda@fda.gov.gh',
        website: 'https://fdaghana.gov.gh',
        dataProtectionAct: 'Public Health Act, 2012 (Act 851) & Data Protection Act (Act 843)'
      }
    );
  });

  constructor() {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('safemeds-theme');
      if (saved === 'dark' || saved === 'light') {
        this.theme.set(saved);
      }
    }

    effect(() => {
      const mode = this.theme();
      this.document?.documentElement?.setAttribute('data-theme', mode);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('safemeds-theme', mode);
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
    if (tab === 'radar' && this.indicators().length === 0) {
      void this.loadIndicators();
    } else if (tab === 'businesses' && this.providers().length === 0) {
      void this.loadProviders();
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
    await Promise.allSettled([
      this.loadOverview(),
      this.loadIndicators(),
      this.loadProviders(),
      this.loadAcademy()
    ]);
  }

  async loadOverview(): Promise<void> {
    try {
      const data = await firstValueFrom(this.http.get<OverviewData>('/api/safemeds/overview'));
      this.overview.set(data);
    } catch {
      // Ignore transient load error
    }
  }

  async loadProviders(filters?: { type?: string; region?: string; q?: string }): Promise<void> {
    const params = new URLSearchParams();
    if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters?.region && filters.region !== 'all') params.set('region', filters.region);
    if (filters?.q) params.set('q', filters.q);
    const qs = params.toString();
    const url = qs ? `/api/safemeds/providers?${qs}` : '/api/safemeds/providers';
    try {
      const res = await firstValueFrom(
        this.http.get<{ providers: BusinessProvider[]; plans: BusinessPlan[] }>(url)
      );
      this.providers.set(res.providers ?? []);
      if (res.plans?.length) {
        this.businessPlans.set(res.plans);
      }
    } catch {
      // Keep current list on transient error
    }
  }

  openPartnerDetail(partnerId: string): void {
    if (typeof window !== 'undefined') {
      window.location.hash = `partner=${encodeURIComponent(partnerId)}`;
    }
    this.navigateTo('businesses');
  }

  getRecommendedForLocation(location: string, limit = 3): BusinessProvider[] {
    const loc = (location || '').trim().toLowerCase();
    return this.providers()
      .filter((p) => p.verificationStatus === 'verified')
      .map((p) => {
        let score = 0;
        if (loc) {
          const hay = `${p.locality || ''} ${p.city || ''} ${p.region || ''} ${p.businessName || ''}`.toLowerCase();
          if ((p.locality || '').toLowerCase() === loc) score += 12;
          else if (hay.includes(loc)) score += 10;
        }
        if (p.logoUrl) score += 1.2;
        if (p.storefrontUrl) score += 0.8;
        if (p.websiteUrl) score += 0.5;
        return { p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.p);
  }

  async submitProviderApplication(payload: {
    businessName: string;
    providerType: 'pharmacy' | 'pharmacist' | 'distributor' | 'clinic';
    licenseNumber: string;
    licenseBody: string;
    tier: 'verified_pharmacy' | 'featured_consult' | 'enterprise_shield';
    region: string;
    city: string;
    locality?: string;
    specialty: string;
    services: string;
    featuredProducts: string;
    consultationFee: string;
    contactPhone: string;
    contactEmail?: string;
    websiteUrl?: string;
    logoUrl?: string;
    storefrontUrl?: string;
    bio: string;
  }): Promise<{ ok: true; provider: BusinessProvider } | { ok: false; error: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ ok: boolean; provider: BusinessProvider }>('/api/safemeds/providers', payload)
      );
      await Promise.allSettled([this.loadOverview(), this.loadProviders()]);
      return { ok: true, provider: res.provider };
    } catch (err: unknown) {
      return {
        ok: false,
        error: this.extractErrorMessage(err, 'Could not submit Partner application. Please check all required fields.')
      };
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

  setManualLocation(area: string): void {
    this.locationError.set(null);
    this.detectedAreaLabel.set(null);
    this.selectedLocation.set(area);
  }

  async detectCurrentLocation(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.locationError.set('Location detection is not supported on this browser. Please pick an area manually.');
      return;
    }

    this.isLocating.set(true);
    this.locationError.set(null);

    try {
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
        );
      });

      const res = await firstValueFrom(
        this.http.get<{
          ok: boolean;
          detectedArea: string;
          matchedLocality: string;
          distanceKm: number;
          source: string;
        }>(`/api/safemeds/reverse-geocode?lat=${coords.latitude}&lon=${coords.longitude}`)
      );

      if (res?.ok && res.matchedLocality) {
        this.selectedLocation.set(res.matchedLocality);
        const same =
          res.detectedArea &&
          res.detectedArea.trim().toLowerCase() === res.matchedLocality.trim().toLowerCase();
        this.detectedAreaLabel.set(
          same || !res.detectedArea
            ? `${res.matchedLocality} (via OpenStreetMap)`
            : `${res.detectedArea} → showing nearest: ${res.matchedLocality}`
        );
      } else {
        this.locationError.set('Could not match your location. Please select an Accra area from the list.');
      }
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 1) {
        this.locationError.set('Location access was denied. You can still pick your area manually.');
      } else if (code === 3) {
        this.locationError.set('Location lookup timed out. Please try again or pick an area manually.');
      } else {
        this.locationError.set('Unable to detect your location right now. Please select an area from the list.');
      }
    } finally {
      this.isLocating.set(false);
    }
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

  async checkIdentifier(
    rawValue?: string,
    imagePayload?: {
      imageBase64?: string;
      imageMimeType?: string;
      imageName?: string;
      images?: { imageBase64: string; imageMimeType: string; imageName: string }[];
    }
  ): Promise<void> {
    const query = (rawValue ?? this.checkInput()).trim();
    const attachedPhotos =
      imagePayload?.images && imagePayload.images.length > 0
        ? imagePayload.images.slice(0, 3)
        : imagePayload?.imageBase64
          ? [
              {
                imageBase64: imagePayload.imageBase64,
                imageMimeType: imagePayload.imageMimeType || 'image/jpeg',
                imageName: imagePayload.imageName || 'medicine-photo.jpg'
              }
            ]
          : [];

    if (!query && attachedPhotos.length === 0) {
      this.checkError.set('Snap a photo of the medicine, or type a medicine name or Ghana FDA number.');
      return;
    }

    const displayQuery =
      query ||
      (attachedPhotos.length > 1
        ? `${attachedPhotos.length} Medicine Photos`
        : `Photo: ${attachedPhotos[0]?.imageName || 'Medicine label'}`);
    this.checkInput.set(query);
    this.activeCheckedQuery.set(displayQuery);
    this.checkError.set(null);
    this.checkPhotoIssue.set(null);
    this.checkResult.set(null);
    this.checkPhase.set('checking');
    this.checkStages.set([
      { key: 'validate', label: 'Looking at your medicine', status: 'active' },
      { key: 'reports', label: 'Checking community warnings', status: 'pending' },
      { key: 'web_search', label: 'Checking Ghana news & FDA alerts', status: 'pending' },
      { key: 'intelligence', label: 'Checking what it means for your health', status: 'pending' },
      { key: 'assessment', label: 'Preparing your safety verdict', status: 'pending' }
    ]);

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    try {
      const response = await fetch('/api/safemeds/check-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: query,
          condition: this.selectedCondition(),
          location: this.selectedLocation(),
          ...(attachedPhotos.length > 0
            ? {
                images: attachedPhotos,
                imageBase64: attachedPhotos[0].imageBase64,
                imageMimeType: attachedPhotos[0].imageMimeType,
                imageName: attachedPhotos[0].imageName
              }
            : {})
        })
      });

      if (!response.ok || !response.body) {
        throw new Error('Unable to reach the SafeMeds verification service.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResult: MedicineCheckResult | null = null;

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
            photoIssue?: 'blurry' | 'no_medicine';
            result?: MedicineCheckResult;
          };

          if (event.status === 'error') {
            this.updateStage(event.stage, 'error', event.error);
            this.checkPhotoIssue.set(event.photoIssue || null);
            this.checkError.set(event.error || 'Unable to complete the safety check.');
            this.checkPhase.set('error');
            return;
          }

          this.updateStage(event.stage, 'done', event.detail);

          if (event.stage === 'validate') {
            this.updateStage('reports', 'active');
            await this.pauseForTransition(950);
          } else if (event.stage === 'reports') {
            this.updateStage('web_search', 'active');
            await this.pauseForTransition(1050);
          } else if (event.stage === 'web_search') {
            this.updateStage('intelligence', 'active');
            await this.pauseForTransition(1050);
          } else if (event.stage === 'intelligence') {
            this.updateStage('assessment', 'active');
            await this.pauseForTransition(950);
          } else if (event.stage === 'assessment' && event.result) {
            finalResult = event.result;
          }
        }
      }

      if (finalResult) {
        await this.pauseForTransition(140);
        this.checkResult.set(finalResult);
        this.checkPhase.set('result');
        this.recordRecentCheck(finalResult.query.displayValue, finalResult);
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

  private recordRecentCheck(rawInput: string, result: MedicineCheckResult): void {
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
    const url = qs ? `/api/safemeds/indicators?${qs}` : '/api/safemeds/indicators';
    try {
      const res = await firstValueFrom(this.http.get<{ indicators: MedicineIndicator[] }>(url));
      this.indicators.set(res.indicators ?? []);
    } catch {
      // Keep current list on transient error
    }
  }

  async submitMedicineReport(payload: {
    identifier: string;
    category: string;
    channel: string;
    region: string;
    summary: string;
    evidenceTypes: string[];
    isAnonymous: boolean;
    followUpContact?: string;
  }): Promise<{ ok: true; report: MedicineReportRecord; indicator: MedicineIndicator } | { ok: false; error: string }> {
    try {
      const res = await firstValueFrom(
        this.http.post<{
          ok: boolean;
          report: MedicineReportRecord;
          indicator: MedicineIndicator;
        }>('/api/safemeds/reports', payload)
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
        this.http.post<{ ok: boolean; appeal: AppealRecord }>('/api/safemeds/appeals', payload)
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
      const data = await firstValueFrom(this.http.get<HealthAcademyData>('/api/safemeds/academy'));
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
    this.navigateTo('radar');
  }

  // Admin Moderation Methods
  private adminHeaders(): { headers: HttpHeaders } {
    const token = this.adminToken();
    return {
      headers: new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {})
    };
  }

  async loadAdminAuthStatus(): Promise<void> {
    try {
      const status = await firstValueFrom(this.http.get<AdminAuthStatus>('/api/admin/auth-status'));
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

  async loginAdmin(emailOrPasscode: string, password?: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const payload =
        password !== undefined
          ? { email: emailOrPasscode, password }
          : { passcode: emailOrPasscode };
      const res = await firstValueFrom(
        this.http.post<{ token: string; user?: { email?: string; name?: string } }>('/api/admin/login', payload)
      );
      this.adminToken.set(res.token);
      if (password !== undefined) {
        this.adminEmail.set(res.user?.email || emailOrPasscode);
      }
      await this.loadAdminQueue();
      return { ok: true };
    } catch (err: unknown) {
      return {
        ok: false,
        error: this.extractErrorMessage(
          err,
          password !== undefined ? 'Invalid email or password.' : 'Invalid moderator passcode.'
        )
      };
    }
  }

  logoutAdmin(): void {
    this.adminToken.set(null);
    this.adminEmail.set(null);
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

  async moderateProvider(
    providerId: string,
    decision: 'verify' | 'suspend',
    note: string
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `/api/admin/providers/${providerId}/moderate`,
        { decision, note },
        this.adminHeaders()
      )
    );
    await Promise.all([this.loadAdminQueue(), this.loadProviders(), this.loadOverview()]);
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

  async adminSaveProvider(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
    try {
      const id = String(payload['id'] || '').trim();
      if (id) {
        await firstValueFrom(
          this.http.put(`/api/admin/providers/${encodeURIComponent(id)}`, payload, this.adminHeaders())
        );
      } else {
        await firstValueFrom(
          this.http.post('/api/admin/providers', payload, this.adminHeaders())
        );
      }
      await Promise.all([this.loadAdminQueue(), this.loadProviders(), this.loadOverview()]);
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: this.extractErrorMessage(err, 'Could not save pharmacy record.') };
    }
  }

  async adminCreateIndicator(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
    try {
      await firstValueFrom(
        this.http.post('/api/admin/indicators', payload, this.adminHeaders())
      );
      await Promise.all([this.loadAdminQueue(), this.loadIndicators(), this.loadOverview()]);
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: this.extractErrorMessage(err, 'Could not create safety alert.') };
    }
  }

  async adminSaveLesson(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
    try {
      await firstValueFrom(
        this.http.post('/api/admin/academy/lessons', payload, this.adminHeaders())
      );
      await Promise.all([this.loadAdminQueue(), this.loadAcademy()]);
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: this.extractErrorMessage(err, 'Could not save lesson.') };
    }
  }

  async adminDeleteLesson(lessonId: string): Promise<{ ok: boolean; error?: string }> {
    try {
      await firstValueFrom(
        this.http.delete(`/api/admin/academy/lessons/${encodeURIComponent(lessonId)}`, this.adminHeaders())
      );
      await Promise.all([this.loadAdminQueue(), this.loadAcademy()]);
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: this.extractErrorMessage(err, 'Could not delete lesson.') };
    }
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
      unregistered_herbal: 'Unregistered herbal / OTC',
      adulterated_otc: 'Suspected adulterated / hidden drugs',
      counterfeit_suspected: 'Suspected counterfeit batch',
      degraded_storage: 'Heat-degraded / unboxed strips',
      adverse_reaction: 'Unexpected side effect / harm',
      expired_repackaged: 'Expired or tampered seal',
      official: 'Official FDA Reference'
    };
    return map[key] || key;
  }

  providerTypeLabel(type: string): string {
    const map: Record<string, string> = {
      pharmacy: 'Licensed Pharmacy',
      pharmacist: 'Tele-Pharmacist',
      clinic: 'Chronic-Care Clinic',
      distributor: 'Registered Distributor'
    };
    return map[type] || type;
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
