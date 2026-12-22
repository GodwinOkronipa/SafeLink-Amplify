import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';
import { AssessmentState, HealthConditionId, RiskCheckResult } from '../../models/safelink.model';

@Component({
  selector: 'app-check-threat',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sm-home" aria-labelledby="check-hero-title">
      <!-- SPLIT HERO (Idle) -->
      @if (safelink.checkPhase() === 'idle') {
        <div class="sm-split-hero">
          <!-- LEFT COLUMN: Headline, Condition Lens & Unified Scanner -->
          <div class="sm-hero-left">
            <span class="sm-kicker-pill">
              <span class="sm-live-dot" aria-hidden="true"></span>
              Ghana-first community medicine safety
            </span>

            <h1 id="check-hero-title" class="sm-hero-title">
              Before they take it, know what’s <span class="sl-serif-accent">really</span> inside.
            </h1>

            <p class="sm-hero-lead">
              Check any medicine box, herbal bottle, or Ghana FDA number against community warnings and real risks for heart and chronic-care patients.
            </p>

            <!-- Health Condition Consequence Lens -->
            <div class="sm-lens-wrap" role="group" aria-label="Who are you checking for?">
              <span class="sm-lens-label">Checking for:</span>
              <div class="sm-lens-pills">
                @for (cond of conditions; track cond.id) {
                  <button
                    type="button"
                    class="sm-lens-pill"
                    [class.is-selected]="safelink.selectedCondition() === cond.id"
                    (click)="safelink.selectedCondition.set(cond.id)"
                  >
                    {{ cond.label }}
                  </button>
                }
              </div>
            </div>

            <!-- Unified Scanner Card -->
            <form class="sm-scanner-card" (ngSubmit)="onSubmit()" novalidate>
              <label for="threat-lookup-input" class="sr-only">
                Enter a medicine name, herbal remedy, or Ghana FDA registration number
              </label>

              <div class="sm-scanner-row">
                <input
                  id="threat-lookup-input"
                  name="identifier"
                  type="text"
                  class="sm-scanner-input"
                  placeholder="Medicine name, herbal brand, or Ghana FDA #"
                  [ngModel]="safelink.checkInput()"
                  (ngModelChange)="safelink.checkInput.set($event)"
                  autocomplete="off"
                  spellcheck="false"
                />
                <button
                  type="submit"
                  class="sl-btn sl-btn--primary sm-scanner-submit"
                  [disabled]="safelink.isChecking()"
                >
                  Check medicine
                </button>
              </div>

              <div class="sm-scanner-tools">
                <label class="sm-upload-trigger">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    class="sr-only"
                    (change)="onPhotoSelected($event)"
                  />
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H6.8l1-1.5h4.4l1 1.5h2.3A1.5 1.5 0 0 1 17 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-8Z" stroke-linejoin="round" />
                    <circle cx="10" cy="10.5" r="2.8" />
                  </svg>
                  <span>{{ pendingImageName() ? 'Photo attached ✓' : 'Snap or upload label photo' }}</span>
                </label>

                <span class="sm-scanner-hint">Free · No sign-in required</span>
              </div>

              @if (pendingImagePreview(); as preview) {
                <div class="sm-photo-preview">
                  <img [src]="preview" alt="Uploaded medicine label preview" />
                  <div>
                    <strong>{{ pendingImageName() }}</strong>
                    <span>Ready to check against Ghana FDA format &amp; community alerts</span>
                  </div>
                  <button type="button" class="sl-link-btn" (click)="clearPhoto()">Remove</button>
                </div>
              }

              @if (safelink.checkError(); as err) {
                <p class="sl-inline-error" role="alert">{{ err }}</p>
              }
            </form>

            <!-- 1-Click Demo Pills -->
            <div class="sm-quick-demos">
              <span class="sm-quick-label">Try live:</span>
              @for (ex of exampleChecks; track ex.value) {
                <button
                  type="button"
                  class="sm-demo-chip"
                  [attr.data-tone]="ex.tone"
                  (click)="runExample(ex.value)"
                >
                  {{ ex.label }}
                </button>
              }
            </div>
          </div>

          <!-- RIGHT COLUMN: Live Community Pulse & 3-Layer Protection Card -->
          <aside class="sm-hero-right" aria-label="How SafeMeds protects families">
            <div class="sm-pulse-grid">
              <div class="sm-pulse-stat">
                <strong>{{ safelink.overview()?.metrics?.verifiedWarnings ?? 2 }}</strong>
                <span>Verified Alerts</span>
              </div>
              <div class="sm-pulse-stat">
                <strong>{{ safelink.overview()?.metrics?.totalCommunityReports ?? 58 }}</strong>
                <span>Family Reports</span>
              </div>
              <div class="sm-pulse-stat">
                <strong>{{ safelink.overview()?.metrics?.verifiedProviders ?? 4 }}</strong>
                <span>Verified Pharmacies</span>
              </div>
            </div>

            <div class="sm-layers-card">
              <span class="sl-meta-kicker">WHY SAFEMEDS IS DIFFERENT</span>
              <h2>Three checks one photo app can’t do alone</h2>

              <ol class="sm-layers-list">
                <li>
                  <span class="sm-layer-num">01</span>
                  <div>
                    <strong>Ghana FDA Recall &amp; Format Check</strong>
                    <p>Flags missing <code>FDA/SD</code> or <code>FDA/HD</code> registration numbers and recalls like <em>Omama Herbal</em>.</p>
                  </div>
                </li>
                <li>
                  <span class="sm-layer-num">02</span>
                  <div>
                    <strong>Live Community Memory</strong>
                    <p>Sees what families and pharmacists reported about loose strips, heat damage, or sudden side effects.</p>
                  </div>
                </li>
                <li>
                  <span class="sm-layer-num">03</span>
                  <div>
                    <strong>Heart &amp; Family Action Card</strong>
                    <p>Explains hidden risks in English, Twi, or Ewe with audio playback and verified licensed pharmacies nearby.</p>
                  </div>
                </li>
              </ol>

              <button
                type="button"
                class="sm-layers-cta"
                (click)="runExample('Omama Herbal Mixture')"
              >
                See a live heart-risk check →
              </button>
            </div>
          </aside>
        </div>

        <!-- Recent Session Checks -->
        @if (safelink.recentChecks().length > 0) {
          <section class="sl-recent-section" aria-label="Recent checks in this session">
            <div class="sl-recent-head">
              <h2>Recent checks</h2>
              <button type="button" class="sl-link-btn" (click)="safelink.clearRecentChecks()">
                Clear history
              </button>
            </div>
            <ul class="sl-recent-list">
              @for (item of safelink.recentChecks(); track item.displayValue) {
                <li>
                  <button type="button" class="sl-recent-row" (click)="runExample(item.rawInput)">
                    <code>{{ item.displayValue }}</code>
                    <span class="sl-recent-status">{{ item.statusLabel }}</span>
                  </button>
                </li>
              }
            </ul>
          </section>
        }

        <!-- Calm Editorial Mission Band -->
        <section class="sl-editorial-pillars" aria-label="Why this matters">
          <div class="sl-editorial-lead">
            <h2 class="sl-editorial-heading">
              Built for the <span class="sl-serif-accent">quiet risks</span> at every medicine counter.
            </h2>
            <p class="sl-editorial-sub">
              Around 1 in 3 Ghanaian adults live with high blood pressure. Unregistered herbal bottles and street painkillers often hide undeclared steroids or anti-inflammatories that spike blood pressure and weaken heart medications without immediate warning.
            </p>
          </div>

          <div class="sl-three-col">
            <div class="sl-pillar-col">
              <h3>Protect aging parents</h3>
              <p>Spot hidden interactions before taking, hear plain guidance in Twi or Ewe, and share a clear check card straight to your family WhatsApp group.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>Community vigilance</h3>
              <p>Turn one household’s bad batch or side effect into a verified warning that shields thousands of neighbors across Ghana.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>Free for families</h3>
              <p>Supported by licensed pharmacies and tele-pharmacists who pass credential verification—paying never buys safety approval.</p>
            </div>
          </div>
        </section>
      }

      <!-- ACTIVE CHECKING / RESULT WORKSPACE -->
      @if (safelink.checkPhase() !== 'idle') {
        <div class="sm-workspace">
          <div class="sm-workspace-head">
            <div>
              <span class="sl-meta-kicker">Safety check · {{ activeConditionLabel() }}</span>
              <h1 id="check-hero-title" class="sm-workspace-title">
                {{ safelink.activeCheckedQuery() }}
              </h1>
            </div>
            <button type="button" class="sl-btn sl-btn--outline" (click)="onCheckAnother()">
              Check another
            </button>
          </div>

          <!-- Streaming Progress Steps -->
          @if (safelink.checkPhase() === 'checking') {
            <div class="sm-result-shell" aria-live="polite" aria-label="Medicine safety check in progress">
              <div class="sl-stage-progress-track" aria-hidden="true">
                <div class="sl-stage-progress-fill" [style.width.%]="progressPercent()"></div>
              </div>
              <ol class="sl-stage-list">
                @for (stage of safelink.checkStages(); track stage.key) {
                  <li
                    class="sl-stage-item"
                    [class.is-active]="stage.status === 'active'"
                    [class.is-done]="stage.status === 'done'"
                    [class.is-error]="stage.status === 'error'"
                  >
                    <span class="sl-stage-marker" aria-hidden="true">
                      @if (stage.status === 'done') {
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M3.5 8.2L6.5 11.2L12.5 5" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      } @else if (stage.status === 'active') {
                        <span class="sl-pulse-dot"></span>
                      } @else {
                        <span class="sl-pending-dot"></span>
                      }
                    </span>
                    <div class="sl-stage-content">
                      <span class="sl-stage-title">{{ stage.label }}</span>
                      @if (stage.detail) {
                        <span class="sl-stage-detail">{{ stage.detail }}</span>
                      }
                    </div>
                  </li>
                }
              </ol>
            </div>
          }

          <!-- Error State -->
          @if (safelink.checkPhase() === 'error') {
            <div class="sm-result-shell" role="alert">
              <div class="sm-verdict-banner" data-state="unable_to_check">
                <strong>Unable to complete the check</strong>
                <p>{{ safelink.checkError() }}</p>
              </div>
              <button type="button" class="sl-btn sl-btn--primary" (click)="onCheckAnother()">
                Try again
              </button>
            </div>
          }

          <!-- Completed Result View -->
          @if (safelink.checkPhase() === 'result' && safelink.checkResult(); as result) {
            <div class="sm-result-shell" aria-live="polite">
              <!-- Traffic-Light Verdict Banner -->
              <div class="sm-verdict-banner" [attr.data-state]="effectiveState(result)">
                <div class="sm-verdict-banner__left">
                  <span class="sm-verdict-icon" aria-hidden="true">{{ stateSymbol(effectiveState(result)) }}</span>
                  <div>
                    <span class="sm-verdict-kicker">{{ productTypeLabel(result.query.type) }}</span>
                    <h2>{{ result.statusLabel }}</h2>
                  </div>
                </div>
                <div class="sm-verdict-banner__right">
                  @if (result.fdaRegNumber) {
                    <span class="sm-fda-pill">FDA: <code>{{ result.fdaRegNumber }}</code></span>
                  }
                  <div class="sm-risk-meter" [attr.aria-label]="'Risk index ' + result.riskScore + ' out of 100'">
                    <span>Risk score: <strong>{{ result.riskScore }}/100</strong></span>
                    <div class="sm-risk-bar">
                      <div class="sm-risk-bar__fill" [style.width.%]="result.riskScore"></div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Condition-Specific Consequence Card with EN/Twi/Ewe + Read Aloud -->
              @if (result.conditionGuidance; as cg) {
                <div class="sm-consequence-card" [attr.data-severity]="cg.severity">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">CONSEQUENCE LENS · {{ cg.conditionLabel }}</span>
                      <h3>{{ cg.headline }}</h3>
                    </div>
                    <div class="sm-consequence-controls">
                      <div class="sl-seg-row" role="group" aria-label="Explanation language">
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'en'" (click)="setLang('en')">EN</button>
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'twi'" (click)="setLang('twi')">Twi</button>
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'ewe'" (click)="setLang('ewe')">Ewe</button>
                      </div>
                      <button type="button" class="sm-listen-btn" (click)="toggleSpeak(cg)">
                        {{ isSpeaking() ? 'Stop audio' : 'Listen' }}
                      </button>
                    </div>
                  </div>
                  <p class="sm-consequence-text">
                    @if (resultLang() === 'twi') {
                      {{ cg.localGuides.twi }}
                    } @else if (resultLang() === 'ewe') {
                      {{ cg.localGuides.ewe }}
                    } @else {
                      {{ cg.detail }}
                    }
                  </p>
                </div>
              }

              <!-- Structured Clinical Summary Grid -->
              <dl class="sl-assessment-grid">
                <div class="sl-assessment-cell">
                  <dt>Community reports</dt>
                  <dd>
                    @if (result.reportCount > 0) {
                      {{ result.reportCount }} moderated {{ result.reportCount === 1 ? 'report' : 'reports' }}
                    } @else {
                      No community alerts yet
                    }
                  </dd>
                </div>
                <div class="sl-assessment-cell">
                  <dt>Active ingredients</dt>
                  <dd>{{ result.activeIngredients || 'Check physical packaging' }}</dd>
                </div>
                <div class="sl-assessment-cell">
                  <dt>Last reviewed</dt>
                  <dd>{{ safelink.formatDate(result.lastReviewedAt) }}</dd>
                </div>
                <div class="sl-assessment-cell sl-assessment-cell--wide">
                  <dt>Recommended next step</dt>
                  <dd class="sl-next-action-text">{{ result.recommendedAction }}</dd>
                </div>
              </dl>

              @if (result.summary) {
                <p class="sl-result-narrative">{{ result.summary }}</p>
              }

              <!-- Visual WhatsApp Family Check Card -->
              <div class="sm-family-card">
                <div class="sm-family-card__head">
                  <div>
                    <span class="sl-meta-kicker">SHARE WITH FAMILY</span>
                    <strong>WhatsApp Family Check Card</strong>
                  </div>
                  <div class="sm-family-card__actions">
                    <button type="button" class="sl-btn sl-btn--primary" (click)="copyFamilyCard(result)">
                      {{ familyCardCopied() ? 'Copied ✓' : 'Copy for WhatsApp' }}
                    </button>
                  </div>
                </div>
                <pre class="sm-family-card__preview">{{ buildFamilyCardText(result) }}</pre>
              </div>

              <!-- Verified Licensed Providers Bridge -->
              @if (result.recommendedProviders?.length) {
                <div class="sm-verified-bridge">
                  <div class="sm-verified-bridge__head">
                    <div>
                      <span class="sl-meta-kicker">SAFE VERIFIED ALTERNATIVES</span>
                      <strong>Consult a verified pharmacist or get sealed FDA-registered refills</strong>
                    </div>
                    <button type="button" class="sl-link-btn" (click)="safelink.navigateTo('businesses')">
                      Explore all providers →
                    </button>
                  </div>
                  <div class="sl-two-col">
                    @for (prov of result.recommendedProviders; track prov.id) {
                      <div class="sm-mini-provider">
                        <div class="sm-mini-provider__top">
                          <strong>{{ prov.businessName }}</strong>
                          <span class="sl-verified-badge">✓ {{ prov.licenseNumber }}</span>
                        </div>
                        <p>{{ prov.specialty }} · {{ prov.city }}</p>
                        <div class="sm-mini-provider__foot">
                          <span>{{ prov.consultationFee }}</span>
                          <span>{{ prov.contactPhone }}</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Transparent Signals Accordion -->
              <div class="sl-details-disclosure">
                <button
                  type="button"
                  class="sl-disclosure-trigger"
                  (click)="showSignals.set(!showSignals())"
                  [attr.aria-expanded]="showSignals()"
                >
                  <span>Signals reviewed ({{ result.signals.length }})</span>
                  <span>{{ showSignals() ? 'Hide' : 'View details' }}</span>
                </button>
                @if (showSignals()) {
                  <ul class="sl-signal-rows">
                    @for (sig of result.signals; track sig.rule) {
                      <li>
                        <div class="sl-signal-rows__top">
                          <strong>{{ sig.rule }}</strong>
                          <span class="sl-signal-pts">{{ sig.points >= 0 ? '+' + sig.points : sig.points }} pts</span>
                        </div>
                        <p>{{ sig.detail }}</p>
                      </li>
                    }
                  </ul>
                }
              </div>

              <p class="sl-safeguard-footnote">{{ result.disclaimer }}</p>

              <div class="sl-result-footer-actions">
                <button type="button" class="sl-btn sl-btn--outline" (click)="onCheckAnother()">
                  Check another medicine
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--outline"
                  (click)="safelink.jumpToReport(result.query.displayValue)"
                >
                  Report bad batch / side effect
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--ghost"
                  (click)="safelink.showCsaModal.set(true)"
                >
                  Ghana FDA (0800 151 000)
                </button>
              </div>
            </div>
          }
        </div>
      }
    </section>
  `
})
export class CheckThreatComponent {
  readonly safelink = inject(SafeLinkService);
  readonly showSignals = signal<boolean>(false);
  readonly resultLang = signal<'en' | 'twi' | 'ewe'>('en');
  readonly familyCardCopied = signal<boolean>(false);
  readonly isSpeaking = signal<boolean>(false);

  // Uploaded photo state
  readonly pendingImageBase64 = signal<string | null>(null);
  readonly pendingImageMime = signal<string>('image/jpeg');
  readonly pendingImageName = signal<string | null>(null);
  readonly pendingImagePreview = signal<string | null>(null);

  readonly conditions: { id: HealthConditionId; label: string }[] = [
    { id: 'heart', label: 'Heart & BP' },
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'kidney', label: 'Kidney & Liver' },
    { id: 'pregnancy', label: 'Pregnancy' },
    { id: 'general', label: 'General' }
  ];

  readonly exampleChecks = [
    { label: 'Omama Herbal', value: 'Omama Herbal Mixture', tone: 'danger' },
    { label: 'Nkoyo Tablets', value: 'Nkoyo / Nnompe Nnompe', tone: 'danger' },
    { label: 'Amlodipine #AM-409', value: 'Amlodipine 10mg Batch AM-409', tone: 'warn' },
    { label: 'FDA/SD.233-04192', value: 'FDA/SD.233-04192', tone: 'safe' }
  ];

  readonly activeConditionLabel = computed(() => {
    const id = this.safelink.selectedCondition();
    return this.conditions.find((c) => c.id === id)?.label || 'Heart & BP';
  });

  readonly progressPercent = computed(() => {
    const stages = this.safelink.checkStages();
    const doneCount = stages.filter((s) => s.status === 'done').length;
    const activeBonus = stages.some((s) => s.status === 'active') ? 10 : 0;
    return Math.min(100, Math.round((doneCount / stages.length) * 100) + activeBonus);
  });

  setLang(lang: 'en' | 'twi' | 'ewe'): void {
    this.stopSpeak();
    this.resultLang.set(lang);
  }

  toggleSpeak(cg: { headline: string; detail: string; localGuides: { twi: string; ewe: string } }): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (this.isSpeaking()) {
      this.stopSpeak();
      return;
    }
    const text =
      this.resultLang() === 'twi'
        ? cg.localGuides.twi
        : this.resultLang() === 'ewe'
          ? cg.localGuides.ewe
          : `${cg.headline}. ${cg.detail}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.94;
    utter.onend = () => this.isSpeaking.set(false);
    utter.onerror = () => this.isSpeaking.set(false);
    this.isSpeaking.set(true);
    window.speechSynthesis.speak(utter);
  }

  stopSpeak(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking.set(false);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      this.safelink.checkError.set('Please select an image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx > -1) {
        this.pendingImagePreview.set(dataUrl);
        this.pendingImageBase64.set(dataUrl.slice(commaIdx + 1));
        this.pendingImageMime.set(file.type || 'image/jpeg');
        this.pendingImageName.set(file.name);
        this.safelink.checkError.set(null);
      }
    };
    reader.readAsDataURL(file);
  }

  clearPhoto(): void {
    this.pendingImageBase64.set(null);
    this.pendingImagePreview.set(null);
    this.pendingImageName.set(null);
  }

  onSubmit(): void {
    this.stopSpeak();
    this.showSignals.set(false);
    this.resultLang.set('en');
    const b64 = this.pendingImageBase64();
    const imagePayload = b64
      ? {
          imageBase64: b64,
          imageMimeType: this.pendingImageMime(),
          imageName: this.pendingImageName() || 'label.jpg'
        }
      : undefined;
    void this.safelink.checkIdentifier(undefined, imagePayload);
  }

  runExample(value: string): void {
    this.stopSpeak();
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    void this.safelink.checkIdentifier(value);
  }

  onCheckAnother(): void {
    this.stopSpeak();
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    this.familyCardCopied.set(false);
    this.safelink.resetCheckWorkspace();
  }

  buildFamilyCardText(result: RiskCheckResult): string {
    const cond = result.conditionGuidance;
    return [
      `SafeMeds Family Check (${cond?.conditionLabel || 'Safety Check'})`,
      `Product: ${result.query.displayValue}`,
      `Status: ${result.statusLabel}`,
      result.fdaRegNumber ? `Ghana FDA Reg #: ${result.fdaRegNumber}` : null,
      result.reportCount > 0 ? `Community reports: ${result.reportCount}` : null,
      cond ? `Why it matters: ${cond.detail}` : null,
      `Next step: ${result.recommendedAction}`,
      `Ghana FDA Helpline: 0800 151 000 | WhatsApp 055 111 2224`
    ]
      .filter(Boolean)
      .join('\n');
  }

  copyFamilyCard(result: RiskCheckResult): void {
    const text = this.buildFamilyCardText(result);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      this.familyCardCopied.set(true);
      setTimeout(() => this.familyCardCopied.set(false), 3000);
    }
  }

  productTypeLabel(type: string): string {
    const map: Record<string, string> = {
      medicine: 'Medicine / Drug',
      herbal: 'Herbal / OTC Product',
      fda_reg: 'Ghana FDA Registration',
      url: 'Online Seller Link',
      phone: 'Seller Phone'
    };
    return map[type] || 'Medicine Check';
  }

  effectiveState(result: { assessmentState?: AssessmentState; riskLevel: string; confidenceStatus: string }): AssessmentState {
    if (result.assessmentState) return result.assessmentState;
    if (result.confidenceStatus === 'official' || result.riskLevel === 'official') return 'official';
    if (result.confidenceStatus === 'verified') return 'verified_threat';
    if (result.riskLevel === 'high' || result.riskLevel === 'elevated') return 'suspicious';
    if (result.riskLevel === 'unknown') return 'no_reports';
    return 'insufficient_info';
  }

  stateSymbol(state: AssessmentState): string {
    switch (state) {
      case 'verified_threat':
        return '!';
      case 'suspicious':
        return '▲';
      case 'official':
        return '✓';
      case 'no_reports':
        return '○';
      case 'unable_to_check':
        return '×';
      default:
        return '?';
    }
  }
}
