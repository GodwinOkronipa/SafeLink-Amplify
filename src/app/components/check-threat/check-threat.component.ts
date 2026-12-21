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
    <section class="sl-check-page" aria-labelledby="check-hero-title">
      <!-- Centered Hero Banner with Image & Dark Fader -->
      <div
        class="sl-hero-wrap"
        [class.is-workspace-active]="safelink.checkPhase() !== 'idle'"
        [class.sl-hero-banner]="safelink.checkPhase() === 'idle'"
      >
        @if (safelink.checkPhase() === 'idle') {
          <img
            class="sl-hero-banner__img"
            src="/assets/aistudio/image_bf10ac55.png"
            alt=""
            aria-hidden="true"
          />
          <div class="sl-hero-banner__scrim" aria-hidden="true"></div>
        }

        <div class="sl-hero-banner__inner">
          @if (safelink.checkPhase() === 'idle') {
            <p class="sl-eyebrow">COMMUNITY PHARMACOVIGILANCE · GHANA FDA VERIFICATION</p>
            <h1 id="check-hero-title" class="sl-hero-headline">
              Know <span class="sl-serif-accent">before</span> you take.
            </h1>
            <p class="sl-hero-copy">
              Scan a medicine box or search any herbal remedy, OTC drug, or Ghana FDA number. See real community warnings and hidden risks for heart &amp; chronic-care patients.
            </p>
          } @else {
            <div class="sl-workspace-bar">
              <div>
                <span class="sl-workspace-label">Medicine safety check · {{ activeConditionLabel() }}</span>
                <h1 id="check-hero-title" class="sl-workspace-query">
                  <code>{{ safelink.activeCheckedQuery() }}</code>
                </h1>
              </div>
              <button
                type="button"
                class="sl-btn sl-btn--outline"
                (click)="onCheckAnother()"
              >
                Check another
              </button>
            </div>
          }

          <!-- Universal Search + Photo Scanner Container -->
          <div
            class="sl-search-container"
            [class.is-expanded]="safelink.checkPhase() !== 'idle'"
          >
            @if (safelink.checkPhase() === 'idle') {
              <!-- Health Condition Consequence Lens -->
              <div class="sm-condition-bar" role="group" aria-label="Who are you checking for?">
                <span class="sm-condition-bar__label">Checking for:</span>
                @for (cond of conditions; track cond.id) {
                  <button
                    type="button"
                    class="sm-cond-pill"
                    [class.is-selected]="safelink.selectedCondition() === cond.id"
                    (click)="safelink.selectedCondition.set(cond.id)"
                  >
                    {{ cond.label }}
                  </button>
                }
              </div>

              <form class="sl-search-form" (ngSubmit)="onSubmit()" novalidate>
                <label for="threat-lookup-input" class="sr-only">
                  Enter a medicine name, herbal remedy, or Ghana FDA registration number
                </label>
                <div class="sl-search-bar">
                  <input
                    id="threat-lookup-input"
                    name="identifier"
                    type="text"
                    class="sl-search-field"
                    placeholder="Type medicine name, herbal product, or Ghana FDA # (e.g. Omama Herbal)"
                    [ngModel]="safelink.checkInput()"
                    (ngModelChange)="safelink.checkInput.set($event)"
                    autocomplete="off"
                    spellcheck="false"
                  />
                  <label class="sm-photo-btn" title="Upload or snap a photo of the medicine box or bottle">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      class="sr-only"
                      (change)="onPhotoSelected($event)"
                    />
                    <span>{{ pendingImageName() ? 'Photo ready ✓' : 'Scan photo' }}</span>
                  </label>
                  <button
                    type="submit"
                    class="sl-btn sl-btn--primary sl-search-submit"
                    [disabled]="safelink.isChecking()"
                  >
                    Check medicine
                  </button>
                </div>

                @if (pendingImagePreview(); as preview) {
                  <div class="sm-photo-preview">
                    <img [src]="preview" alt="Uploaded medicine label preview" />
                    <div>
                      <strong>{{ pendingImageName() }}</strong>
                      <span>Ready to scan against Ghana FDA format &amp; community database</span>
                    </div>
                    <button type="button" class="sl-link-btn" (click)="clearPhoto()">Remove</button>
                  </div>
                }

                @if (safelink.checkError(); as err) {
                  <p class="sl-inline-error" role="alert">{{ err }}</p>
                }
              </form>

              <p class="sl-privacy-note">
                Free for families. Unlike generic AI chat, SafeMeds checks live community pharmacovigilance alerts &amp; verified Ghanaian pharmacies.
              </p>

              <div class="sl-supported-row">
                <span>OTC drugs · Herbal mixtures · Ghana FDA # · Label photos</span>
                <span class="sl-dot-sep" aria-hidden="true">·</span>
                <span class="sl-examples-inline">
                  Try:
                  @for (ex of exampleChecks; track ex.value; let last = $last) {
                    <button
                      type="button"
                      class="sl-link-btn"
                      (click)="runExample(ex.value)"
                    >{{ ex.label }}</button>{{ last ? '' : ', ' }}
                  }
                </span>
              </div>
            }

            <!-- Signature Vertical Checking Sequence -->
            @if (safelink.checkPhase() === 'checking') {
              <div class="sl-stage-workspace" aria-live="polite" aria-label="Medicine safety check in progress">
                <div class="sl-stage-progress-track" aria-hidden="true">
                  <div
                    class="sl-stage-progress-fill"
                    [style.width.%]="progressPercent()"
                  ></div>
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

            <!-- Unable to Complete Check State -->
            @if (safelink.checkPhase() === 'error') {
              <div class="sl-result-panel" data-state="unable_to_check" role="alert">
                <div class="sl-result-header">
                  <div class="sl-state-indicator" data-state="unable_to_check">
                    <span class="sl-state-icon" aria-hidden="true">!</span>
                    <span>Unable to complete the check</span>
                  </div>
                </div>
                <p class="sl-result-lead">{{ safelink.checkError() }}</p>
                <div class="sl-result-footer-actions">
                  <button type="button" class="sl-btn sl-btn--primary" (click)="onCheckAnother()">
                    Edit and try again
                  </button>
                </div>
              </div>
            }

            <!-- Completed Assessment Result View -->
            @if (safelink.checkPhase() === 'result' && safelink.checkResult(); as result) {
              <div
                class="sl-result-panel"
                [attr.data-state]="effectiveState(result)"
                aria-live="polite"
              >
                <div class="sl-result-header">
                  <div class="sl-result-header__left">
                    <div class="sl-state-indicator" [attr.data-state]="effectiveState(result)">
                      <span class="sl-state-icon" aria-hidden="true">{{ stateSymbol(effectiveState(result)) }}</span>
                      <span>{{ result.statusLabel }}</span>
                    </div>
                    @if (result.isIllustrativeExample) {
                      <span class="sl-muted-tag">Pilot reference record</span>
                    }
                  </div>
                  <span class="sl-checked-type">
                    {{ productTypeLabel(result.query.type) }}
                  </span>
                </div>

                <div class="sl-checked-value-box">
                  <span class="sl-meta-kicker">Product checked</span>
                  <code class="sl-checked-code">{{ result.query.displayValue }}</code>
                  @if (result.fdaRegNumber) {
                    <span class="sl-defang-caption">
                      Ghana FDA Reg #: <strong>{{ result.fdaRegNumber }}</strong>
                      @if (result.activeIngredients) {
                        · Active ingredients: {{ result.activeIngredients }}
                      }
                    </span>
                  }
                </div>

                <!-- Condition-Specific Consequence Callout (The Dad Feature) -->
                @if (result.conditionGuidance; as cg) {
                  <div class="sm-consequence-card" [attr.data-severity]="cg.severity">
                    <div class="sm-consequence-card__head">
                      <div>
                        <span class="sl-meta-kicker">CONSEQUENCE LENS · {{ cg.conditionLabel }}</span>
                        <h3>{{ cg.headline }}</h3>
                      </div>
                      <div class="sl-seg-row" role="group" aria-label="Explanation language">
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'en'" (click)="resultLang.set('en')">EN</button>
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'twi'" (click)="resultLang.set('twi')">Twi</button>
                        <button type="button" class="sl-seg-btn" [class.is-selected]="resultLang() === 'ewe'" (click)="resultLang.set('ewe')">Ewe</button>
                      </div>
                    </div>
                    <p>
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

                <!-- Structured 4-Column Assessment Summary -->
                <dl class="sl-assessment-grid">
                  <div class="sl-assessment-cell">
                    <dt>Community reports</dt>
                    <dd>
                      @if (result.reportCount > 0) {
                        {{ result.reportCount }} moderated {{ result.reportCount === 1 ? 'report' : 'reports' }}
                      } @else if (result.signals.length > 0 && result.riskScore > 0) {
                        Label / registration warning (no prior reports)
                      } @else {
                        No community alerts on record yet
                      }
                    </dd>
                  </div>
                  <div class="sl-assessment-cell">
                    <dt>Source &amp; confidence</dt>
                    <dd>{{ result.sourceLabel || formatConfidence(result.confidenceStatus) }}</dd>
                  </div>
                  <div class="sl-assessment-cell">
                    <dt>Last reviewed</dt>
                    <dd>{{ safelink.formatDate(result.lastReviewedAt) }}</dd>
                  </div>
                  <div class="sl-assessment-cell sl-assessment-cell--wide">
                    <dt>What you should do next</dt>
                    <dd class="sl-next-action-text">{{ result.recommendedAction }}</dd>
                  </div>
                </dl>

                @if (result.summary) {
                  <p class="sl-result-narrative">{{ result.summary }}</p>
                }

                @if (categoryEntries().length > 0) {
                  <div class="sl-pattern-summary">
                    <span class="sl-meta-kicker">Reported safety issues</span>
                    <div class="sl-pattern-list">
                      @for (entry of categoryEntries(); track entry.key) {
                        <span class="sl-pattern-item">
                          {{ entry.count }} {{ safelink.categoryLabel(entry.key) }}
                        </span>
                      }
                    </div>
                  </div>
                }

                <!-- Verified Licensed Providers Bridge -->
                @if (result.recommendedProviders?.length) {
                  <div class="sm-verified-bridge">
                    <div class="sm-verified-bridge__head">
                      <div>
                        <span class="sl-meta-kicker">SAFE VERIFIED ALTERNATIVES</span>
                        <strong>Speak to a verified pharmacist or get sealed FDA-registered refills</strong>
                      </div>
                      <button type="button" class="sl-link-btn" (click)="safelink.navigateTo('businesses')">
                        View all providers →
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

                <!-- Transparent Rules Explanation -->
                <div class="sl-details-disclosure">
                  <button
                    type="button"
                    class="sl-disclosure-trigger"
                    (click)="showSignals.set(!showSignals())"
                    [attr.aria-expanded]="showSignals()"
                  >
                    <span>Safety signals reviewed ({{ result.signals.length }})</span>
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
                  <button type="button" class="sl-btn sl-btn--primary" (click)="copyFamilyCard(result)">
                    {{ familyCardCopied() ? 'Copied Family Check Card ✓' : 'Share Family Check Card (WhatsApp)' }}
                  </button>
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
        </div>
      </div>

      <!-- Restrained Editorial Overview Below Hero (Shown when idle) -->
      @if (safelink.checkPhase() === 'idle') {
        @if (safelink.recentChecks().length > 0) {
          <section class="sl-recent-section" aria-label="Recent checks in this session">
            <div class="sl-recent-head">
              <h2>Recent session checks</h2>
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

        <section class="sl-editorial-pillars" aria-label="Why SafeMeds beats generic AI chat">
          <div class="sl-editorial-lead">
            <h2 class="sl-editorial-heading">
              Built for the <span class="sl-serif-accent">invisible risks</span> families face at every medicine counter.
            </h2>
            <p class="sl-editorial-sub">
              Nearly 1 in 3 unregistered medicines across Africa fail quality standards, and 1 in 3 Ghanaian adults live with hypertension. ChatGPT doesn't know what your neighbors reported yesterday—SafeMeds does.
            </p>
          </div>

          <div class="sl-three-col">
            <div class="sl-pillar-col">
              <h3>1. Community Pharmacovigilance</h3>
              <p>Families and pharmacists report unregistered herbal mixtures, loose heat-degraded BP strips, and adverse reactions—creating live regional safety memory.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>2. Heart &amp; Chronic-Care Lens</h3>
              <p>Translates hidden consequences (like undeclared NSAIDs spiking blood pressure) into plain English, Twi, and Ewe—plus 1-tap WhatsApp cards for parents.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>3. Verified Licensed Pharmacies</h3>
              <p>Free for patients, funded by Pharmacy Council-verified providers who offer sealed FDA-registered refills and 1-on-1 pharmacist interaction reviews.</p>
            </div>
          </div>
        </section>
      }
    </section>
  `
})
export class CheckThreatComponent {
  readonly safelink = inject(SafeLinkService);
  readonly showSignals = signal<boolean>(false);
  readonly resultLang = signal<'en' | 'twi' | 'ewe'>('en');
  readonly familyCardCopied = signal<boolean>(false);

  // Uploaded photo state
  readonly pendingImageBase64 = signal<string | null>(null);
  readonly pendingImageMime = signal<string>('image/jpeg');
  readonly pendingImageName = signal<string | null>(null);
  readonly pendingImagePreview = signal<string | null>(null);

  readonly conditions: { id: HealthConditionId; label: string }[] = [
    { id: 'heart', label: 'Heart & Blood Pressure' },
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'kidney', label: 'Kidney & Liver' },
    { id: 'pregnancy', label: 'Pregnancy' },
    { id: 'general', label: 'General' }
  ];

  readonly exampleChecks = [
    { label: 'Omama Herbal Mixture', value: 'Omama Herbal Mixture' },
    { label: 'Nkoyo / Nnompe Nnompe', value: 'Nkoyo / Nnompe Nnompe' },
    { label: 'Amlodipine 10mg Batch AM-409', value: 'Amlodipine 10mg Batch AM-409' },
    { label: 'FDA/SD.233-04192', value: 'FDA/SD.233-04192' }
  ];

  readonly activeConditionLabel = computed(() => {
    const id = this.safelink.selectedCondition();
    return this.conditions.find((c) => c.id === id)?.label || 'Heart & Blood Pressure';
  });

  readonly progressPercent = computed(() => {
    const stages = this.safelink.checkStages();
    const doneCount = stages.filter((s) => s.status === 'done').length;
    const activeBonus = stages.some((s) => s.status === 'active') ? 10 : 0;
    return Math.min(100, Math.round((doneCount / stages.length) * 100) + activeBonus);
  });

  readonly categoryEntries = computed(() => {
    const res = this.safelink.checkResult();
    if (!res?.categoryBreakdown) return [];
    return Object.entries(res.categoryBreakdown)
      .filter(([, count]) => count > 0)
      .map(([key, count]) => ({ key, count }));
  });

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
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    void this.safelink.checkIdentifier(value);
  }

  onCheckAnother(): void {
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    this.familyCardCopied.set(false);
    this.safelink.resetCheckWorkspace();
  }

  copyFamilyCard(result: RiskCheckResult): void {
    const cond = result.conditionGuidance;
    const text = [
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

  formatConfidence(status: string): string {
    const map: Record<string, string> = {
      verified: 'Verified Ghana FDA / Safety Alert',
      under_review: 'Under pharmacist & moderator review',
      unverified: 'Unverified community signal',
      cleared: 'Cleared after review',
      official: 'Official FDA reference',
      appealed: 'Under batch appeal review'
    };
    return map[status] || status;
  }
}
