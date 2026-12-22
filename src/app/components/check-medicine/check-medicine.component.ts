import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AssessmentState, HealthConditionId, MedicineCheckResult } from '../../models/safemeds.model';

interface StoryScene {
  index: number;
  num: string;
  shortTitle: string;
  eyebrow: string;
  headlinePre: string;
  headlineAccent: string;
  headlinePost: string;
  lead: string;
  image: string;
  statValue: string;
  statLabel: string;
}

@Component({
  selector: 'app-check-medicine',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- FULL-SCREEN SCROLLYTELLING STAGE (Idle Mode) -->
    @if (safemeds.checkPhase() === 'idle') {
      <div #storyTrack class="sm-story-track" [style.--scene-count]="scenes.length">
        <div class="sm-story-sticky">
          <!-- Full-Bleed Crossfading & Subtle Ken-Burns Image Layers -->
          <div class="sm-story-backdrop" aria-hidden="true">
            @for (scene of scenes; track scene.index) {
              <div
                class="sm-story-slide"
                [class.is-active]="activeScene() === scene.index"
                [class.is-past]="activeScene() > scene.index"
              >
                <img [src]="scene.image" alt="" [loading]="scene.index === 0 ? 'eager' : 'lazy'" />
              </div>
            }
            <div class="sm-story-scrim"></div>
          </div>

          <!-- Foreground Interactive Content -->
          <div class="sm-story-inner">
            <div class="sm-story-main">
              <!-- Animated Chapter Copy -->
              @for (scene of scenes; track scene.index) {
                @if (activeScene() === scene.index) {
                  <div class="sm-chapter-copy" aria-live="polite">
                    <div class="sm-chapter-meta">
                      <span class="sm-chapter-pill">
                        <span class="sm-live-dot" aria-hidden="true"></span>
                        {{ scene.num }} · {{ scene.eyebrow }}
                      </span>
                      <span class="sm-chapter-stat">
                        <strong>{{ scene.statValue }}</strong> {{ scene.statLabel }}
                      </span>
                    </div>

                    <h1 id="check-hero-title" class="sm-cinema-title">
                      {{ scene.headlinePre }}
                      <span class="sm-cinema-accent">{{ scene.headlineAccent }}</span>
                      {{ scene.headlinePost }}
                    </h1>

                    <p class="sm-cinema-lead">{{ scene.lead }}</p>
                  </div>
                }
              }

              <!-- Floating Frosted-Glass Medicine & Label Scanner Dock -->
              <div class="sm-glass-dock">
                <div class="sm-dock-lens" role="group" aria-label="Who are you checking for?">
                  <span class="sm-dock-lens__label">Checking for:</span>
                  <div class="sm-dock-lens__pills">
                    @for (cond of conditions; track cond.id) {
                      <button
                        type="button"
                        class="sm-glass-chip"
                        [class.is-selected]="safemeds.selectedCondition() === cond.id"
                        (click)="safemeds.selectedCondition.set(cond.id)"
                      >
                        {{ cond.label }}
                      </button>
                    }
                  </div>
                </div>

                <form class="sm-dock-form" (ngSubmit)="onSubmit()" novalidate>
                  <label for="medicine-lookup-input" class="sr-only">
                    Enter a medicine name, herbal remedy, or Ghana FDA registration number
                  </label>

                  <div class="sm-dock-bar">
                    <span class="sm-dock-search-icon" aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8">
                        <circle cx="9" cy="9" r="5.5" />
                        <path d="M13.4 13.4L17.2 17.2" stroke-linecap="round" />
                      </svg>
                    </span>

                    <input
                      id="medicine-lookup-input"
                      name="identifier"
                      type="text"
                      class="sm-dock-input"
                      placeholder="Medicine name, herbal bottle, or Ghana FDA #"
                      [ngModel]="safemeds.checkInput()"
                      (ngModelChange)="safemeds.checkInput.set($event)"
                      autocomplete="off"
                      spellcheck="false"
                    />

                    <label class="sm-dock-cam" title="Snap or upload a photo of the medicine box or bottle">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        class="sr-only"
                        (change)="onPhotoSelected($event)"
                      />
                      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                        <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H6.8l1-1.5h4.4l1 1.5h2.3A1.5 1.5 0 0 1 17 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-8Z" stroke-linejoin="round" />
                        <circle cx="10" cy="10.5" r="2.6" />
                      </svg>
                      <span>{{ pendingImageName() ? 'Photo ✓' : 'Photo' }}</span>
                    </label>

                    <button
                      type="submit"
                      class="sm-dock-submit"
                      [disabled]="safemeds.isChecking()"
                    >
                      <span>Check medicine</span>
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M3.5 8h9M8.5 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </button>
                  </div>

                  @if (pendingImagePreview(); as preview) {
                    <div class="sm-dock-photo-strip">
                      <img [src]="preview" alt="Uploaded medicine label preview" />
                      <div>
                        <strong>{{ pendingImageName() }}</strong>
                        <span>Ready to inspect against Ghana FDA format &amp; community warnings</span>
                      </div>
                      <button type="button" class="sm-dock-clear" (click)="clearPhoto()">Remove</button>
                    </div>
                  }

                  @if (safemeds.checkError(); as err) {
                    <p class="sm-dock-error" role="alert">{{ err }}</p>
                  }
                </form>

                <div class="sm-dock-demos">
                  <span class="sm-dock-demos__label">Instant check:</span>
                  @for (ex of exampleChecks; track ex.value) {
                    <button
                      type="button"
                      class="sm-sample-pill"
                      [attr.data-tone]="ex.tone"
                      (click)="runExample(ex.value)"
                    >
                      {{ ex.label }}
                    </button>
                  }
                </div>
              </div>

              <!-- Subtle Swipe / Scroll Cue -->
              <div class="sm-scroll-cue" [class.is-last]="activeScene() === scenes.length - 1">
                @if (activeScene() < scenes.length - 1) {
                  <button type="button" class="sm-scroll-cue__btn" (click)="jumpToScene(activeScene() + 1)">
                    <span class="sm-scroll-mouse" aria-hidden="true"><span></span></span>
                    <span>Swipe or scroll for chapter 0{{ activeScene() + 2 }} — {{ scenes[activeScene() + 1].shortTitle }}</span>
                  </button>
                } @else {
                  <button type="button" class="sm-scroll-cue__btn" (click)="safemeds.navigateTo('businesses')">
                    <span>Explore verified pharmacies &amp; tele-pharmacists →</span>
                  </button>
                }
              </div>
            </div>

            <!-- Right-Edge Interactive Chapter Rail -->
            <nav class="sm-chapter-rail" aria-label="Story chapters">
              @for (scene of scenes; track scene.index) {
                <button
                  type="button"
                  class="sm-rail-node"
                  [class.is-active]="activeScene() === scene.index"
                  [attr.aria-current]="activeScene() === scene.index ? 'step' : null"
                  (click)="jumpToScene(scene.index)"
                >
                  <span class="sm-rail-node__num">{{ scene.num }}</span>
                  <span class="sm-rail-node__label">{{ scene.shortTitle }}</span>
                </button>
              }
            </nav>
          </div>
        </div>
      </div>

      <!-- Post-Story Live Community Pulse Band -->
      <section class="sm-below-fold" aria-label="Community impact overview">
        <div class="sm-below-fold__inner">
          <div class="sm-pulse-grid">
            <div class="sm-pulse-stat">
              <strong>{{ safemeds.overview()?.metrics?.verifiedWarnings ?? 2 }}</strong>
              <span>Verified Unsafe / Recalls</span>
            </div>
            <div class="sm-pulse-stat">
              <strong>{{ safemeds.overview()?.metrics?.totalCommunityReports ?? 58 }}</strong>
              <span>Community Reports</span>
            </div>
            <div class="sm-pulse-stat">
              <strong>{{ safemeds.overview()?.metrics?.verifiedProviders ?? 4 }}</strong>
              <span>Verified Pharmacies</span>
            </div>
          </div>

          @if (safemeds.recentChecks().length > 0) {
            <div class="sl-recent-section" style="margin-top: 1.5rem;">
              <div class="sl-recent-head">
                <h2>Recent checks in this session</h2>
                <button type="button" class="sl-link-btn" (click)="safemeds.clearRecentChecks()">
                  Clear history
                </button>
              </div>
              <ul class="sl-recent-list">
                @for (item of safemeds.recentChecks(); track item.displayValue) {
                  <li>
                    <button type="button" class="sl-recent-row" (click)="runExample(item.rawInput)">
                      <code>{{ item.displayValue }}</code>
                      <span class="sl-recent-status">{{ item.statusLabel }}</span>
                    </button>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </section>
    }

    <!-- ACTIVE CHECKING / RESULT WORKSPACE -->
    @if (safemeds.checkPhase() !== 'idle') {
      <section class="sl-stage">
        <div class="sm-workspace">
          <div class="sm-workspace-head">
            <div>
              <span class="sl-meta-kicker">Safety check · {{ activeConditionLabel() }}</span>
              <h1 id="check-hero-title" class="sm-workspace-title">
                {{ safemeds.activeCheckedQuery() }}
              </h1>
            </div>
            <button type="button" class="sl-btn sl-btn--outline" (click)="onCheckAnother()">
              ← Back to scanner
            </button>
          </div>

          @if (safemeds.checkPhase() === 'checking') {
            <div class="sm-result-shell" aria-live="polite" aria-label="Medicine safety check in progress">
              <div class="sl-stage-progress-track" aria-hidden="true">
                <div class="sl-stage-progress-fill" [style.width.%]="progressPercent()"></div>
              </div>
              <ol class="sl-stage-list">
                @for (stage of safemeds.checkStages(); track stage.key) {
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

          @if (safemeds.checkPhase() === 'error') {
            <div class="sm-result-shell" role="alert">
              <div class="sm-verdict-banner" data-state="unable_to_check">
                <strong>Unable to complete the check</strong>
                <p>{{ safemeds.checkError() }}</p>
              </div>
              <button type="button" class="sl-btn sl-btn--primary" (click)="onCheckAnother()">
                Try again
              </button>
            </div>
          }

          @if (safemeds.checkPhase() === 'result' && safemeds.checkResult(); as result) {
            <div class="sm-result-shell" aria-live="polite">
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
                  <dd>{{ safemeds.formatDate(result.lastReviewedAt) }}</dd>
                </div>
                <div class="sl-assessment-cell sl-assessment-cell--wide">
                  <dt>Recommended next step</dt>
                  <dd class="sl-next-action-text">{{ result.recommendedAction }}</dd>
                </div>
              </dl>

              @if (result.summary) {
                <p class="sl-result-narrative">{{ result.summary }}</p>
              }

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

              @if (result.recommendedProviders?.length) {
                <div class="sm-verified-bridge">
                  <div class="sm-verified-bridge__head">
                    <div>
                      <span class="sl-meta-kicker">SAFE VERIFIED ALTERNATIVES</span>
                      <strong>Consult a verified pharmacist or get sealed FDA-registered refills</strong>
                    </div>
                    <button type="button" class="sl-link-btn" (click)="safemeds.navigateTo('businesses')">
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
                  (click)="safemeds.jumpToReport(result.query.displayValue)"
                >
                  Report bad batch / side effect
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--ghost"
                  (click)="safemeds.showFdaModal.set(true)"
                >
                  Ghana FDA (0800 151 000)
                </button>
              </div>
            </div>
          }
        </div>
      </section>
    }
  `
})
export class CheckMedicineComponent implements OnInit, OnDestroy {
  readonly safemeds = inject(SafeMedsService);

  @ViewChild('storyTrack') storyTrack?: ElementRef<HTMLElement>;

  readonly activeScene = signal<number>(0);
  readonly showSignals = signal<boolean>(false);
  readonly resultLang = signal<'en' | 'twi' | 'ewe'>('en');
  readonly familyCardCopied = signal<boolean>(false);
  readonly isSpeaking = signal<boolean>(false);

  readonly pendingImageBase64 = signal<string | null>(null);
  readonly pendingImageMime = signal<string>('image/jpeg');
  readonly pendingImageName = signal<string | null>(null);
  readonly pendingImagePreview = signal<string | null>(null);

  private rafId: number | null = null;
  private readonly boundScroll = () => this.onWindowScroll();

  readonly scenes: StoryScene[] = [
    {
      index: 0,
      num: '01',
      shortTitle: 'Family Care',
      eyebrow: 'THE COUNTER AT HOME',
      headlinePre: 'Before they take it, know what’s',
      headlineAccent: 'really',
      headlinePost: 'inside.',
      lead: 'Check any medicine box, herbal bottle, or Ghana FDA number against live community warnings and real risks for aging parents.',
      image: '/assets/scenes/scene-1-family.jpg',
      statValue: '500K',
      statLabel: 'annual deaths from fake & substandard meds across Africa'
    },
    {
      index: 1,
      num: '02',
      shortTitle: 'Heart Risk',
      eyebrow: 'THE SILENT CARDIAC BLIND SPOT',
      headlinePre: 'Fast pain relief shouldn’t put a',
      headlineAccent: 'heart',
      headlinePost: 'in danger.',
      lead: 'Unregistered herbal tonics and street painkillers have repeatedly tested positive for hidden steroids and NSAIDs that spike blood pressure and clash with heart prescriptions.',
      image: '/assets/scenes/scene-2-heart.jpg',
      statValue: '1 in 3',
      statLabel: 'Ghanaian adults live with high blood pressure'
    },
    {
      index: 2,
      num: '03',
      shortTitle: 'Community',
      eyebrow: 'COLLECTIVE NEIGHBORHOOD MEMORY',
      headlinePre: 'One family’s warning shields',
      headlineAccent: 'thousands',
      headlinePost: 'tomorrow.',
      lead: 'Generic AI chats don’t know what your neighbors reported yesterday. SafeMeds connects real household reports with plain guidance in English, Twi, and Ewe.',
      image: '/assets/scenes/scene-3-community.jpg',
      statValue: '34.6%',
      statLabel: 'failure rate among unregistered medicines'
    },
    {
      index: 3,
      num: '04',
      shortTitle: 'Pharmacies',
      eyebrow: 'FREE FOR FAMILIES · VERIFIED PROVIDERS',
      headlinePre: 'Go straight from a warning to a',
      headlineAccent: 'trusted',
      headlinePost: 'pharmacist.',
      lead: 'Every check stays free for families—funded by licensed pharmacies and tele-pharmacists verified against Pharmacy Council Ghana credentials.',
      image: '/assets/scenes/scene-4-pharmacy.jpg',
      statValue: '100%',
      statLabel: 'license-verified pharmacy & tele-pharmacist partners'
    }
  ];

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
    const id = this.safemeds.selectedCondition();
    return this.conditions.find((c) => c.id === id)?.label || 'Heart & BP';
  });

  readonly progressPercent = computed(() => {
    const stages = this.safemeds.checkStages();
    const doneCount = stages.filter((s) => s.status === 'done').length;
    const activeBonus = stages.some((s) => s.status === 'active') ? 10 : 0;
    return Math.min(100, Math.round((doneCount / stages.length) * 100) + activeBonus);
  });

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.boundScroll, { passive: true });
    }
  }

  ngOnDestroy(): void {
    this.stopSpeak();
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.boundScroll);
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
      }
    }
  }

  private onWindowScroll(): void {
    if (typeof window === 'undefined' || this.rafId !== null) return;
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null;
      const trackEl = this.storyTrack?.nativeElement;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const scrollable = Math.max(1, trackEl.offsetHeight - window.innerHeight);
      const scrolled = Math.min(scrollable, Math.max(0, -rect.top));
      const ratio = scrolled / scrollable;
      const idx = Math.min(this.scenes.length - 1, Math.floor(ratio * this.scenes.length));
      if (this.activeScene() !== idx) {
        this.activeScene.set(idx);
      }
    });
  }

  jumpToScene(index: number): void {
    if (typeof window === 'undefined') return;
    const clamped = Math.max(0, Math.min(this.scenes.length - 1, index));
    this.activeScene.set(clamped);
    const trackEl = this.storyTrack?.nativeElement;
    if (!trackEl) return;
    const trackTop = trackEl.offsetTop;
    const scrollable = Math.max(0, trackEl.offsetHeight - window.innerHeight);
    const targetY = trackTop + (clamped / Math.max(1, this.scenes.length - 0.15)) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }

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
      this.safemeds.checkError.set('Please select an image smaller than 4 MB.');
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
        this.safemeds.checkError.set(null);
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
    void this.safemeds.checkIdentifier(undefined, imagePayload);
  }

  runExample(value: string): void {
    this.stopSpeak();
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    void this.safemeds.checkIdentifier(value);
  }

  onCheckAnother(): void {
    this.stopSpeak();
    this.clearPhoto();
    this.showSignals.set(false);
    this.resultLang.set('en');
    this.familyCardCopied.set(false);
    this.safemeds.resetCheckWorkspace();
  }

  buildFamilyCardText(result: MedicineCheckResult): string {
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

  copyFamilyCard(result: MedicineCheckResult): void {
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
