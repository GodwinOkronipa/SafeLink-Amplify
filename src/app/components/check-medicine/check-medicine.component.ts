import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AssessmentState, HealthConditionId, MedicineCheckResult } from '../../models/safemeds.model';

interface StoryCard {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  statValue: string;
  statLabel: string;
  image: string;
  imageAlt: string;
  objectPosition: string;
  hasCta?: boolean;
}

@Component({
  selector: 'app-check-medicine',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- WARM EDITORIAL HOME (Idle Mode) -->
    @if (safemeds.checkPhase() === 'idle') {
      <div class="cm-page">
        <!-- 1. Editorial Hero -->
        <section class="cm-hero" aria-labelledby="check-hero-title">
          <div class="cm-hero__inner">
            <div class="cm-hero__copy">
              <p class="cm-eyebrow">
                <span class="cm-eyebrow__dot" aria-hidden="true"></span>
                Ghana medicine safety &middot; Free for families
              </p>

              <h1 id="check-hero-title" class="cm-headline">
                Check any medicine
                <span class="cm-headline__accent">before they take it.</span>
              </h1>

              <p class="cm-lead">
                Look up a tablet box, herbal bottle, or Ghana FDA number to see community warnings
                and clear advice tailored to your family&rsquo;s health.
              </p>

              <!-- Single Crystal-Clear Scanner Card -->
              <div class="cm-scanner-card">
                <div class="cm-condition-group" role="group" aria-label="Who is taking this medicine?">
                  <span class="cm-label">Who is taking this medicine?</span>
                  <div class="cm-condition-pills">
                    @for (cond of conditions; track cond.id) {
                      <button
                        type="button"
                        class="cm-pill"
                        [class.is-selected]="safemeds.selectedCondition() === cond.id"
                        [attr.aria-pressed]="safemeds.selectedCondition() === cond.id"
                        (click)="safemeds.selectedCondition.set(cond.id)"
                      >
                        {{ cond.label }}
                      </button>
                    }
                  </div>
                </div>

                <form class="cm-form" (ngSubmit)="onSubmit()" novalidate>
                  <!-- PRIMARY CAMERA-FIRST SCANNER HERO (MULTI-PHOTO + GUIDED TUTORIAL) -->
                  @if (pendingPhotos().length > 0) {
                    <div class="cm-camera-hero cm-camera-hero--gallery">
                      <div class="cm-gallery-head">
                        <span class="cm-camera-hero__ready">
                          {{ pendingPhotos().length }} {{ pendingPhotos().length === 1 ? 'photo' : 'photos' }} ready &#10003;
                        </span>
                        <span class="cm-gallery-hint">
                          {{ pendingPhotos().length < 3 ? 'Add back label or expiry for a fuller check' : 'Max 3 photos attached' }}
                        </span>
                      </div>

                      <div class="cm-gallery-grid">
                        @for (photo of pendingPhotos(); track photo.id; let idx = $index) {
                          <div class="cm-gallery-tile">
                            <img [src]="photo.preview" [alt]="'Medicine photo ' + (idx + 1)" />
                            <span class="cm-gallery-tag">{{ photoSlotLabel(idx) }}</span>
                            <button
                              type="button"
                              class="cm-gallery-remove"
                              (click)="removePhoto(photo.id)"
                              [attr.aria-label]="'Remove photo ' + (idx + 1)"
                            >
                              &times;
                            </button>
                          </div>
                        }

                        @if (pendingPhotos().length < 3) {
                          <label class="cm-gallery-add" title="Add another angle (back label, ingredients, or expiry date)">
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              class="sr-only"
                              (change)="onPhotoSelected($event)"
                            />
                            <span class="cm-gallery-add__plus" aria-hidden="true">+</span>
                            <span>Add {{ photoSlotLabel(pendingPhotos().length) }}</span>
                          </label>
                        }
                      </div>
                    </div>
                  } @else {
                    <label class="cm-camera-hero" title="Take or upload a photo of the medicine box or bottle">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        class="sr-only"
                        (change)="onPhotoSelected($event)"
                      />
                      <span class="cm-viewfinder cm-viewfinder--tl" aria-hidden="true"></span>
                      <span class="cm-viewfinder cm-viewfinder--tr" aria-hidden="true"></span>
                      <span class="cm-viewfinder cm-viewfinder--bl" aria-hidden="true"></span>
                      <span class="cm-viewfinder cm-viewfinder--br" aria-hidden="true"></span>

                      <span class="cm-camera-lens" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                          <path
                            d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.2-1.8a1.5 1.5 0 0 1 1.25-.7h2.1a1.5 1.5 0 0 1 1.25.7L15.5 6h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
                            stroke-linejoin="round"
                          />
                          <circle cx="12" cy="13" r="3.6" />
                          <circle cx="17.2" cy="9.2" r="0.8" fill="currentColor" stroke="none" />
                        </svg>
                      </span>
                      <span class="cm-camera-hero__title">Snap a photo of the medicine</span>
                      <span class="cm-camera-hero__sub">Step 1: Front label &middot; You can add back &amp; expiry photos too</span>
                    </label>
                  }

                  <div class="cm-photo-tips" aria-label="Quick photo guide">
                    <span><strong>1.</strong> Good light</span>
                    <span><strong>2.</strong> Front &amp; back</span>
                    <span><strong>3.</strong> Hold steady</span>
                  </div>

                  <div class="cm-or-divider" aria-hidden="true">
                    <span>or type the name or FDA #</span>
                  </div>

                  <label for="medicine-lookup-input" class="sr-only">
                    Enter a medicine name, herbal bottle, or Ghana FDA number
                  </label>

                  <input
                    id="medicine-lookup-input"
                    name="identifier"
                    type="text"
                    class="cm-search-input"
                    placeholder="e.g. Omama Herbal, Amlodipine, or FDA #"
                    [ngModel]="safemeds.checkInput()"
                    (ngModelChange)="safemeds.checkInput.set($event)"
                    autocomplete="off"
                    spellcheck="false"
                  />

                  <button
                    type="submit"
                    class="cm-btn cm-btn--primary cm-submit-btn"
                    [disabled]="safemeds.isChecking()"
                  >
                    <span>Check medicine</span>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M3.5 8h9M8.5 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>

                  @if (safemeds.checkError(); as err) {
                    <p class="cm-error" role="alert">{{ err }}</p>
                  }
                </form>
              </div>
            </div>

            <!-- Right Editorial Frame (Father & Son) -->
            <figure class="cm-hero__media">
              <div class="cm-photo-frame">
                <img
                  src="/assets/scenes/scene-1-family.webp"
                  alt="A Ghanaian father and son carefully reading a medicine bottle label together at home."
                  loading="eager"
                  fetchpriority="high"
                  decoding="async"
                />
              </div>
              <figcaption class="cm-photo-caption">
                Built to help families catch hidden risks before the first dose.
              </figcaption>
            </figure>
          </div>
        </section>

        <!-- 2. Calm 3-Card Community Pulse Strip -->
        <section class="cm-pulse-section" aria-label="Community safety overview">
          <div class="cm-container">
            <div class="cm-pulse-grid">
              <div class="cm-pulse-card">
                <strong class="cm-pulse-card__num">{{ safemeds.overview()?.metrics?.verifiedWarnings ?? 2 }}</strong>
                <span class="cm-pulse-card__label">Verified Alerts</span>
              </div>
              <div class="cm-pulse-card">
                <strong class="cm-pulse-card__num">{{ safemeds.overview()?.metrics?.totalCommunityReports ?? 58 }}</strong>
                <span class="cm-pulse-card__label">Family Reports</span>
              </div>
              <div class="cm-pulse-card">
                <strong class="cm-pulse-card__num">{{ safemeds.overview()?.metrics?.verifiedProviders ?? 15 }}</strong>
                <span class="cm-pulse-card__label">Accra Pharmacies (Free)</span>
              </div>
            </div>

            @if (safemeds.recentChecks().length > 0) {
              <div class="cm-recent-card">
                <div class="cm-recent-card__head">
                  <h2>Recent checks in this session</h2>
                  <button type="button" class="sl-link-btn" (click)="safemeds.clearRecentChecks()">
                    Clear history
                  </button>
                </div>
                <ul class="cm-recent-list">
                  @for (item of safemeds.recentChecks(); track item.displayValue) {
                    <li>
                      <button type="button" class="cm-recent-row" (click)="runExample(item.rawInput)">
                        <code>{{ item.displayValue }}</code>
                        <span class="cm-recent-status">{{ item.statusLabel }}</span>
                      </button>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </section>

        <!-- 3. Scrollable Editorial Story Gallery -->
        <section class="cm-stories" aria-labelledby="stories-heading">
          <div class="cm-container">
            <div class="cm-stories__head">
              <p class="cm-stories__eyebrow">Why families check here first</p>
              <h2 id="stories-heading" class="cm-stories__title">
                Quiet protection grounded in real Ghanaian homes.
              </h2>
            </div>

            <div class="cm-story-grid">
              @for (story of storyCards; track story.id) {
                <article class="cm-story-card">
                  <div class="cm-story-card__media">
                    <img
                      [src]="story.image"
                      [alt]="story.imageAlt"
                      [style.object-position]="story.objectPosition"
                      loading="lazy"
                    />
                  </div>
                  <div class="cm-story-card__body">
                    <p class="cm-story-card__eyebrow">{{ story.eyebrow }}</p>
                    <h3 class="cm-story-card__title">{{ story.title }}</h3>
                    <p class="cm-story-card__text">{{ story.body }}</p>
                    <div class="cm-story-card__stat">
                      <strong>{{ story.statValue }}</strong>
                      <span>{{ story.statLabel }}</span>
                    </div>
                    @if (story.hasCta) {
                      <button
                        type="button"
                        class="cm-btn cm-btn--primary cm-story-card__cta"
                        (click)="safemeds.navigateTo('businesses')"
                      >
                        <span>Meet verified Partners</span>
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M3.5 8h9M8.5 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      </button>
                    }
                  </div>
                </article>
              }
            </div>
          </div>
        </section>

        <!-- 4. ELDER-ACCESSIBLE FAQ ACCORDIONS -->
        <section class="cm-faq-section" aria-labelledby="home-faq-heading">
          <div class="cm-container">
            <div class="cm-faq__head">
              <p class="cm-stories__eyebrow">Common Questions</p>
              <h2 id="home-faq-heading" class="cm-stories__title">
                Clear answers for families &amp; caregivers.
              </h2>
            </div>

            <div class="cm-faq-list">
              @for (item of faqs; track item.id) {
                <article class="cm-faq-item" [class.is-open]="openFaqId() === item.id">
                  <h3 class="cm-faq-q">
                    <button
                      type="button"
                      class="cm-faq-trigger"
                      [attr.aria-expanded]="openFaqId() === item.id"
                      [attr.aria-controls]="'faq-panel-' + item.id"
                      (click)="toggleFaq(item.id)"
                    >
                      <span>{{ item.question }}</span>
                      <span class="cm-faq-icon" aria-hidden="true">
                        {{ openFaqId() === item.id ? '−' : '+' }}
                      </span>
                    </button>
                  </h3>

                  @if (openFaqId() === item.id) {
                    <div [id]="'faq-panel-' + item.id" class="cm-faq-panel" role="region">
                      <p>{{ item.answer }}</p>
                    </div>
                  }
                </article>
              }
            </div>
          </div>
        </section>
      </div>
    }

    <!-- 4. ACTIVE CHECKING / RESULT WORKSPACE -->
    @if (safemeds.checkPhase() !== 'idle') {
      <section class="cm-active-section">
        <div class="sm-workspace cm-workspace">
          <div class="sm-workspace-head">
            <div>
              <span class="sl-meta-kicker">Safety check &middot; {{ activeConditionLabel() }}</span>
              <h1 id="check-hero-title" class="sm-workspace-title">
                {{ safemeds.activeCheckedQuery() }}
              </h1>
            </div>
            <button type="button" class="sl-btn sl-btn--outline cm-back-btn" (click)="onCheckAnother()">
              &larr; Back to home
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
                    <span
                      class="sl-stage-marker cm-stage-anim-badge"
                      [class.is-active]="stage.status === 'active'"
                      [class.is-done]="stage.status === 'done'"
                      aria-hidden="true"
                    >
                      @if (stage.status === 'done') {
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" class="cm-anim-svg">
                          <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      } @else if (stage.key === 'validate') {
                        <!-- Step 1: Medicine Label Scanner with animated laser beam -->
                        <svg viewBox="0 0 36 36" fill="none" class="cm-anim-svg" [class.is-running]="stage.status === 'active'">
                          <path d="M7 12V8.5A1.5 1.5 0 0 1 8.5 7H12M24 7h3.5A1.5 1.5 0 0 1 29 8.5V12M29 24v3.5a1.5 1.5 0 0 1-1.5 1.5H24M12 29H8.5A1.5 1.5 0 0 1 7 27.5V24" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                          <rect x="11.5" y="11.5" width="13" height="13" rx="3" stroke="currentColor" stroke-width="1.5" opacity="0.45" />
                          <path d="M14.5 16h7M14.5 20h4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.65" />
                          <line x1="8" y1="18" x2="28" y2="18" stroke="var(--mint-accent, #22C58B)" stroke-width="2.2" stroke-linecap="round" class="cm-anim-scanline" />
                        </svg>
                      } @else if (stage.key === 'reports') {
                        <!-- Step 2: Community Safety Shield with expanding radar rings -->
                        <svg viewBox="0 0 36 36" fill="none" class="cm-anim-svg" [class.is-running]="stage.status === 'active'">
                          <circle cx="18" cy="18" r="13" stroke="var(--mint-accent, #22C58B)" stroke-width="1.6" class="cm-anim-radar" />
                          <path d="M18 7.5L26.5 11v6.5c0 5.1-3.5 9.4-8.5 11-5-1.6-8.5-5.9-8.5-11V11L18 7.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" />
                          <circle cx="18" cy="16" r="2.2" fill="currentColor" />
                          <path d="M14 22.5c.8-2 2.2-3 4-3s3.2 1 4 3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
                        </svg>
                      } @else if (stage.key === 'web_search') {
                        <!-- Step 3: Spinning Wireframe Globe + Tapping Mouse Cursor in corner -->
                        <svg viewBox="0 0 36 36" fill="none" class="cm-anim-svg" [class.is-running]="stage.status === 'active'">
                          <g class="cm-anim-globe-group">
                            <circle cx="16.5" cy="16.5" r="10.5" stroke="currentColor" stroke-width="1.8" />
                            <ellipse cx="16.5" cy="16.5" rx="4.8" ry="10.5" stroke="currentColor" stroke-width="1.4" class="cm-anim-meridian" />
                            <path d="M6.5 16.5h20M8.5 11.5h16M8.5 21.5h16" stroke="currentColor" stroke-width="1.3" opacity="0.7" />
                          </g>
                          <circle cx="25.5" cy="24.5" r="4" stroke="var(--mint-accent, #22C58B)" stroke-width="1.6" class="cm-anim-click-ripple" />
                          <path d="M23.5 21.5L31 24.8l-3.2 1.1-1.1 3.2-3.2-7.6Z" fill="var(--mint-accent, #22C58B)" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" class="cm-anim-cursor" />
                        </svg>
                      } @else if (stage.key === 'intelligence') {
                        <!-- Step 4: Heart / Clinical ECG Pulse Waveform -->
                        <svg viewBox="0 0 36 36" fill="none" class="cm-anim-svg" [class.is-running]="stage.status === 'active'">
                          <path d="M18 28.5s-9.5-5.7-9.5-12.5a5.5 5.5 0 0 1 9.5-3.7A5.5 5.5 0 0 1 27.5 16c0 6.8-9.5 12.5-9.5 12.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" class="cm-anim-heart" />
                          <path d="M9.5 18.5h4.2l2.1-4.5 2.7 7.5 2-3h5.5" stroke="var(--mint-accent, #22C58B)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="cm-anim-ecg" />
                        </svg>
                      } @else {
                        <!-- Step 5: Bouncing Pharmacy Map Pin + Verdict Star -->
                        <svg viewBox="0 0 36 36" fill="none" class="cm-anim-svg" [class.is-running]="stage.status === 'active'">
                          <ellipse cx="18" cy="29" rx="7" ry="2.2" fill="currentColor" opacity="0.22" class="cm-anim-pin-shadow" />
                          <g class="cm-anim-pin">
                            <path d="M18 6.5a8.5 8.5 0 0 0-8.5 8.5c0 5.8 8.5 13 8.5 13s8.5-7.2 8.5-13A8.5 8.5 0 0 0 18 6.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" />
                            <path d="M18 11.8v6.4M14.8 15h6.4" stroke="var(--mint-accent, #22C58B)" stroke-width="2.2" stroke-linecap="round" />
                          </g>
                        </svg>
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
                <div class="sm-verdict-banner__left">
                  <span class="sm-verdict-icon" aria-hidden="true">
                    {{ safemeds.checkPhotoIssue() === 'no_medicine' ? '?' : '!' }}
                  </span>
                  <div>
                    <span class="sm-verdict-kicker">
                      {{
                        safemeds.checkPhotoIssue() === 'blurry'
                          ? 'Photo needs a clearer view'
                          : safemeds.checkPhotoIssue() === 'no_medicine'
                            ? 'No medicine seen in photo'
                            : 'Check paused'
                      }}
                    </span>
                    <h2>
                      {{
                        safemeds.checkPhotoIssue() === 'blurry'
                          ? 'We could not read the label clearly'
                          : safemeds.checkPhotoIssue() === 'no_medicine'
                            ? 'We could not spot a medicine in this photo'
                            : 'Unable to complete the check'
                      }}
                    </h2>
                    <p style="margin: 0.35rem 0 0;">{{ safemeds.checkError() }}</p>
                  </div>
                </div>
              </div>

              @if (safemeds.checkPhotoIssue()) {
                <div class="cm-error-guide">
                  <strong>Quick 3-step photo guide:</strong>
                  <ul>
                    <li>Place the box, bottle, or blister pack on a flat, well-lit surface.</li>
                    <li>Hold your phone steady about 15&ndash;20 cm above the printed text.</li>
                    <li>Snap the <strong>front label</strong> first, then add the <strong>back label</strong> (expiry &amp; Ghana FDA #).</li>
                  </ul>
                </div>
              }

              <div class="cm-error-actions">
                <button type="button" class="sl-btn sl-btn--primary" (click)="onCheckAnother()">
                  {{ safemeds.checkPhotoIssue() ? 'Retake photo or type name' : 'Try again' }}
                </button>
              </div>
            </div>
          }

          @if (safemeds.checkPhase() === 'result' && safemeds.checkResult(); as result) {
            <div class="sm-result-shell" aria-live="polite">
              <!-- High-Contrast Traffic-Light Verdict Banner -->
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
                  <div class="sm-risk-meter" [attr.aria-label]="'Risk score ' + result.riskScore + ' out of 100'">
                    <span>Risk score: <strong>{{ result.riskScore }}/100</strong></span>
                    <div class="sm-risk-bar">
                      <div class="sm-risk-bar__fill" [style.width.%]="result.riskScore"></div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Condition Consequence Card -->
              @if (result.conditionGuidance; as cg) {
                <div class="sm-consequence-card" [attr.data-severity]="cg.severity">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">WHAT THIS MEANS FOR &middot; {{ cg.conditionLabel }}</span>
                      <h3>{{ cg.headline }}</h3>
                    </div>
                    <div class="sm-consequence-controls">
                      <div class="sl-seg-row" role="group" aria-label="Explanation language">
                        <button
                          type="button"
                          class="sl-seg-btn"
                          [class.is-selected]="resultLang() === 'en'"
                          (click)="setLang('en')"
                        >
                          EN
                        </button>
                        <button
                          type="button"
                          class="sl-seg-btn"
                          [class.is-selected]="resultLang() === 'twi'"
                          (click)="setLang('twi')"
                        >
                          Twi
                        </button>
                        <button
                          type="button"
                          class="sl-seg-btn"
                          [class.is-selected]="resultLang() === 'ewe'"
                          (click)="setLang('ewe')"
                        >
                          Ewe
                        </button>
                      </div>
                      @if (resultLang() === 'en') {
                        <button type="button" class="sm-listen-btn" (click)="toggleSpeak(cg)">
                          {{ isSpeaking() ? 'Stop audio' : 'Listen' }}
                        </button>
                      }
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
                  @if (resultLang() !== 'en') {
                    <p class="cm-audio-note">Audio readout is currently available in English; switch back to English to listen or share this card on WhatsApp.</p>
                  }
                </div>
              }

              <dl class="sl-assessment-grid">
                <div class="sl-assessment-cell">
                  <dt>Family reports</dt>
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
                @if (result.sourceLabel || result.isIllustrativeExample) {
                  <div class="sl-assessment-cell sl-assessment-cell--wide">
                    <dt>Source</dt>
                    <dd>
                      @if (result.sourceUrl) {
                        <a
                          [href]="result.sourceUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          style="color: var(--accent-fg); font-weight: 700; text-decoration: underline;"
                        >
                          {{ result.sourceLabel || 'Official regulatory source' }} &nearr;
                        </a>
                      } @else {
                        <span>{{ result.sourceLabel || 'Illustrative pilot example' }}</span>
                      }
                    </dd>
                  </div>
                }
                <div class="sl-assessment-cell sl-assessment-cell--wide">
                  <dt>Recommended next step</dt>
                  <dd class="sl-next-action-text">{{ result.recommendedAction }}</dd>
                </div>
              </dl>

              @if (result.photoQuality === 'needs_back_label' && result.photoIssueMessage) {
                <div class="sm-consequence-card" data-severity="caution">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">TIP FOR A FULLER CHECK</span>
                      <h3>Add a photo of the back label</h3>
                    </div>
                    <button type="button" class="sl-btn sl-btn--outline" (click)="onAddMorePhotosFromVerdict()">
                      + Add back photo
                    </button>
                  </div>
                  <p class="sm-consequence-text">{{ result.photoIssueMessage }}</p>
                </div>
              }

              @if (result.summary) {
                <p class="sl-result-narrative cm-result-narrative">{{ result.summary }}</p>
              }

              @if (result.visualContext || result.drugClassAdvice) {
                <div class="sm-consequence-card" data-severity="caution">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">SAFETY AGENT CONTEXT &amp; ADVICE</span>
                      <h3>What the Safety Agent observed</h3>
                    </div>
                  </div>
                  @if (result.visualContext) {
                    <p class="sm-consequence-text"><strong>Packaging &amp; visual context:</strong> {{ result.visualContext }}</p>
                  }
                  @if (result.drugClassAdvice) {
                    <p class="sm-consequence-text"><strong>Clinical advice:</strong> {{ result.drugClassAdvice }}</p>
                  }
                </div>
              }

              @if (result.communityReports?.length) {
                <div class="sm-consequence-card" data-severity="danger">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">WHAT OTHER PEOPLE REPORTED ({{ result.communityReports!.length }})</span>
                      <h3>Community safety reports on file</h3>
                    </div>
                  </div>
                  <div style="display: grid; gap: 0.6rem; margin-top: 0.35rem;">
                    @for (rep of result.communityReports!; track rep.referenceCode) {
                      <div style="padding: 0.7rem 0.85rem; border-radius: 12px; background: var(--bg-inset); border: 1px solid var(--border-hairline);">
                        <div style="font-size: 0.82rem; font-weight: 700; color: var(--text-muted); margin-bottom: 0.2rem;">
                          {{ rep.region }} &middot; {{ rep.channel }} &middot; {{ rep.referenceCode }}
                        </div>
                        <p style="margin: 0; font-size: 0.94rem; line-height: 1.48; color: var(--text-primary);">{{ rep.summary }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @if (result.drugReference; as ref) {
                <div class="sm-consequence-card" data-severity="caution">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">PUBLIC DRUG REFERENCE</span>
                      <h3>About {{ ref.title }}</h3>
                    </div>
                  </div>
                  <p class="sm-consequence-text">{{ ref.summary }}</p>
                  @if (ref.url) {
                    <a
                      [href]="ref.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="font-size: 0.88rem; font-weight: 700; color: var(--accent-fg); text-decoration: underline;"
                    >
                      Read public reference &nearr;
                    </a>
                  }
                </div>
              }

              @if (result.webSearchResults?.length) {
                <div class="sm-consequence-card" data-severity="caution">
                  <div class="sm-consequence-card__head">
                    <div>
                      <span class="sl-meta-kicker">LIVE WEB &amp; GHANA NEWS SOURCES ({{ result.webSearchResults!.length }})</span>
                      <h3>External news &amp; safety mentions</h3>
                    </div>
                  </div>
                  <div style="display: grid; gap: 0.55rem; margin-top: 0.35rem;">
                    @for (item of result.webSearchResults!; track item.url) {
                      <a
                        [href]="item.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        style="display: block; padding: 0.7rem 0.85rem; border-radius: 12px; background: var(--bg-inset); border: 1px solid var(--border-hairline); text-decoration: none; color: inherit;"
                      >
                        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; font-size: 0.8rem; font-weight: 700; color: var(--text-muted); margin-bottom: 0.2rem;">
                          <span>{{ item.source }}</span>
                          @if (item.publishedAt) {
                            <span>&middot; {{ item.publishedAt }}</span>
                          }
                          @if (item.isWarningSignal) {
                            <span style="padding: 0.1rem 0.45rem; border-radius: 999px; background: var(--state-danger-bg); color: var(--state-danger-fg); border: 1px solid var(--state-danger-border); font-size: 0.72rem;">Warning mention</span>
                          }
                        </div>
                        <div style="font-size: 0.94rem; font-weight: 700; line-height: 1.4; color: var(--text-primary);">
                          {{ item.title }} &nearr;
                        </div>
                      </a>
                    }
                  </div>
                </div>
              }

              @if (result.safetyPolicyNote) {
                <p style="margin: 0; padding: 0.8rem 1rem; border-radius: 12px; background: var(--bg-inset); border: 1px solid var(--border-hairline); font-size: 0.88rem; line-height: 1.5; color: var(--text-secondary);">
                  {{ result.safetyPolicyNote }}
                </p>
              }

              <!-- WhatsApp Family Check Card -->
              <div class="sm-family-card">
                <div class="sm-family-card__head">
                  <div>
                    <span class="sl-meta-kicker">SHARE WITH FAMILY</span>
                    <strong>WhatsApp Family Check Card</strong>
                  </div>
                  <div class="sm-family-card__actions">
                    <a
                      class="sl-btn sl-btn--primary"
                      [href]="buildWhatsAppShareUrl(result)"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Send on WhatsApp
                    </a>
                    <button type="button" class="sl-btn sl-btn--outline" (click)="copyFamilyCard(result)">
                      {{ familyCardCopied() ? 'Copied ✓' : 'Copy card' }}
                    </button>
                  </div>
                </div>
                <pre class="sm-family-card__preview">{{ buildFamilyCardText(result) }}</pre>
              </div>

              <!-- Safe Nearby Pharmacies (Select Location on Verdict Page) -->
              <div class="sm-verified-bridge">
                <div class="sm-verified-bridge__head">
                  <div>
                    <span class="sl-meta-kicker">
                      {{ safemeds.selectedLocation() ? 'PARTNER PHARMACIES NEAR ' + safemeds.selectedLocation().toUpperCase() : 'FIND PARTNER PHARMACIES NEAR YOU' }}
                    </span>
                    <strong>
                      {{ safemeds.selectedLocation()
                        ? 'Verified community directory — check sealed refills or ask a pharmacist'
                        : 'Select your area or use GPS to see verified partner pharmacies nearby' }}
                    </strong>
                  </div>
                  <button type="button" class="sl-link-btn" (click)="safemeds.navigateTo('businesses')">
                    View all &rarr;
                  </button>
                </div>

                <div class="cm-location-block cm-verdict-location-block">
                  <div class="cm-location-row">
                    <label for="verdict-area-select" class="cm-label cm-location-label">Choose your area in Accra</label>
                    <div class="cm-location-controls">
                      <select
                        id="verdict-area-select"
                        class="cm-location-select"
                        [ngModel]="safemeds.selectedLocation()"
                        (ngModelChange)="onLocationSelect($event)"
                      >
                        <option value="">Select an area to see partner pharmacies...</option>
                        <option value="__gps__">Use current location</option>
                        @for (area of safemeds.accraLocalities; track area) {
                          <option [value]="area">{{ area }}</option>
                        }
                      </select>
                      <button
                        type="button"
                        class="cm-gps-btn"
                        [disabled]="safemeds.isLocating()"
                        (click)="safemeds.detectCurrentLocation()"
                        title="Detect my current location with OpenStreetMap"
                      >
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                          <path d="M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2" stroke-linecap="round" />
                          <circle cx="10" cy="10" r="4.2" />
                          <circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none" />
                        </svg>
                        <span>{{ safemeds.isLocating() ? 'Locating...' : 'Use GPS' }}</span>
                      </button>
                    </div>
                  </div>
                  @if (safemeds.detectedAreaLabel(); as detected) {
                    <p class="cm-location-note" role="status">{{ detected }}</p>
                  }
                  @if (safemeds.locationError(); as locErr) {
                    <p class="cm-location-err" role="alert">{{ locErr }}</p>
                  }
                </div>

                @if (verdictPartners().length) {
                  <div class="cm-rec-grid">
                    @for (prov of verdictPartners(); track prov.id) {
                      <div class="sm-mini-provider cm-provider-card">
                        <div class="cm-rec-head">
                          <span
                            class="cm-rec-logo"
                            [class.has-logo]="!!prov.logoUrl"
                            aria-hidden="true"
                          >
                            @if (prov.logoUrl) {
                              <img [src]="prov.logoUrl" [alt]="prov.businessName + ' logo'" loading="lazy" />
                            } @else {
                              <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                  <clipPath [attr.id]="'smRecCap-' + prov.id">
                                    <rect x="27" y="8" width="46" height="84" rx="23" />
                                  </clipPath>
                                </defs>
                                <g [attr.clip-path]="'url(#smRecCap-' + prov.id + ')'">
                                  <path d="M27 8 H73 V29 C73 36.5 64 38.2 50 40.5 C36 42.8 29 47 27 56.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                                  <path d="M73 92 H27 V71 C27 63.5 36 61.8 50 59.5 C64 57.2 71 53 73 43.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                                  <path d="M31.5 58.5 C35.5 47 47 44 68.5 41.5 C64.5 53 53 56 31.5 58.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#7AE0BC' : '#22C58B'" />
                                </g>
                              </svg>
                            }
                          </span>
                          <div class="cm-rec-meta">
                            <strong>{{ prov.businessName }}</strong>
                            <span>{{ prov.locality || prov.region }} &middot; {{ prov.licenseNumber === 'Public directory listing' ? 'Free Directory' : prov.licenseNumber }}</span>
                          </div>
                        </div>
                        <p>{{ prov.city }}</p>
                        <div class="cm-provider-card__foot">
                          <button
                            type="button"
                            class="sl-btn sl-btn--outline cm-rec-view-btn"
                            (click)="safemeds.openPartnerDetail(prov.id)"
                          >
                            View pharmacy &rarr;
                          </button>
                          <a
                            class="cm-call-link"
                            [href]="'tel:' + prov.contactPhone"
                          >
                            Call
                          </a>
                        </div>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="cm-verdict-loc-empty">
                    Pick your neighbourhood above or tap <strong>Use GPS</strong> to view verified partner pharmacies near you.
                  </p>
                }
              </div>

              <!-- Collapsible Safety Details Reviewed -->
              <div class="sl-details-disclosure">
                <button
                  type="button"
                  class="sl-disclosure-trigger"
                  (click)="showSignals.set(!showSignals())"
                  [attr.aria-expanded]="showSignals()"
                >
                  <span>Safety details reviewed ({{ result.signals.length }})</span>
                  <span>{{ showSignals() ? 'Hide' : 'View details' }}</span>
                </button>
                @if (showSignals()) {
                  @if (result.agentTrace?.length) {
                    <div class="cm-agent-trace">
                      <div class="cm-agent-trace__head">
                        <span class="sl-meta-kicker">Investigation steps</span>
                        @if (result.agentMode === 'amazon-bedrock') {
                          <span class="cm-agent-badge">Amazon Bedrock Safety Agent</span>
                        }
                      </div>
                      <ol class="cm-agent-trace__list">
                        @for (step of result.agentTrace; track $index) {
                          <li>
                            <strong>{{ agentToolLabel(step.tool) }}</strong>
                            <span>{{ step.summary }}</span>
                          </li>
                        }
                      </ol>
                    </div>
                  }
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
  `,
  styles: [`
    :host {
      display: block;
    }

    .cm-page {
      background: var(--bg-page);
      color: var(--text-primary);
      padding-bottom: 4rem;
      overflow-x: clip;
      max-width: 100%;
    }

    .cm-container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 1.25rem;
    }

    /* 1. Warm Editorial Hero */
    .cm-hero {
      padding: 1.25rem 0 2.75rem;
      background: linear-gradient(180deg, rgba(13, 74, 62, 0.04) 0%, transparent 100%);
    }

    .cm-active-section {
      padding: 0.75rem 0 2.5rem;
      overflow-x: clip;
      max-width: 100%;
    }

    .cm-audio-note {
      margin: 0.65rem 0 0;
      font-size: 0.86rem;
      color: var(--text-muted);
      font-style: italic;
    }

    .cm-btn:has(:focus-visible) {
      outline: 3px solid var(--accent-fg);
      outline-offset: 2px;
    }

    :host-context([data-theme="dark"]) .cm-hero {
      background: linear-gradient(180deg, rgba(122, 224, 188, 0.05) 0%, transparent 100%);
    }

    .cm-hero__inner {
      max-width: 1120px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      align-items: center;
      gap: 2.75rem;
    }

    .cm-hero__copy {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-eyebrow {
      margin: 0;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      width: fit-content;
      padding: 0.38rem 0.85rem;
      border-radius: 999px;
      background: var(--state-info-bg);
      border: 1px solid var(--state-info-border);
      color: var(--state-info-fg);
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    .cm-eyebrow__dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--emerald-mid);
      flex-shrink: 0;
    }

    :host-context([data-theme="dark"]) .cm-eyebrow__dot {
      background: var(--mint-accent);
    }

    .cm-headline {
      margin: 0;
      font-family: var(--font-sans);
      font-size: clamp(2.2rem, 4.4vw, 3.45rem);
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.03em;
      color: var(--text-primary);
    }

    .cm-headline__accent {
      display: block;
      font-family: var(--font-serif);
      font-style: italic;
      font-weight: 500;
      color: var(--emerald-deep);
    }

    :host-context([data-theme="dark"]) .cm-headline__accent {
      color: var(--mint-accent);
    }

    .cm-lead {
      margin: 0;
      font-size: 1.1rem;
      line-height: 1.62;
      color: var(--text-secondary);
      max-width: 50ch;
    }

    /* Scanner Card */
    .cm-scanner-card {
      margin-top: 0.35rem;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      overflow: hidden;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 22px;
      padding: 1.25rem;
      box-shadow: var(--shadow-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.95rem;
    }

    .cm-condition-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-label {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .cm-condition-pills {
      display: flex;
      flex-wrap: nowrap;
      gap: 0.35rem;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }

    .cm-condition-pills::-webkit-scrollbar {
      display: none;
    }

    .cm-pill {
      min-height: 34px;
      padding: 0.28rem 0.72rem;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-inset);
      color: var(--text-secondary);
      font-family: var(--font-sans);
      font-size: 0.82rem;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
      transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
    }

    .cm-pill:hover {
      border-color: var(--emerald-mid);
      color: var(--text-primary);
    }

    .cm-pill.is-selected {
      background: var(--emerald-deep);
      border-color: var(--emerald-deep);
      color: #ffffff;
    }

    :host-context([data-theme="dark"]) .cm-pill.is-selected {
      background: var(--mint-accent);
      border-color: var(--mint-accent);
      color: #06211a;
    }

    .cm-form {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-location-block {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-location-controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.45rem;
      width: 100%;
      min-width: 0;
    }

    .cm-gps-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-height: 40px;
      padding: 0 0.8rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-accent);
      background: var(--state-safe-bg);
      color: var(--accent-fg);
      font-family: var(--font-sans);
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, transform 140ms ease;
    }

    .cm-gps-btn:hover:not(:disabled) {
      transform: translateY(-1px);
    }

    .cm-gps-btn:disabled {
      opacity: 0.65;
      cursor: wait;
    }

    .cm-gps-btn svg {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }

    .cm-location-note {
      margin: 0;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--accent-fg);
    }

    .cm-location-err {
      margin: 0;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--state-danger-fg);
    }

    /* Camera-First Viewfinder Hero */
    .cm-camera-hero {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      min-height: calc(140px + 1cm);
      padding: 1.5rem 0.95rem;
      border-radius: 18px;
      border: 1.5px dashed var(--border-accent);
      background: linear-gradient(155deg, rgba(13, 74, 62, 0.06) 0%, rgba(34, 197, 139, 0.09) 100%);
      text-align: center;
      cursor: pointer;
      transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
    }

    .cm-camera-hero:hover {
      transform: translateY(-1px);
      border-style: solid;
      border-color: var(--emerald-deep);
      box-shadow: 0 10px 24px rgba(13, 74, 62, 0.12);
    }

    :host-context([data-theme="dark"]) .cm-camera-hero {
      background: linear-gradient(155deg, rgba(122, 224, 188, 0.08) 0%, rgba(13, 74, 62, 0.28) 100%);
      border-color: rgba(122, 224, 188, 0.45);
    }

    :host-context([data-theme="dark"]) .cm-camera-hero:hover {
      border-color: var(--mint-accent);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
    }

    .cm-viewfinder {
      position: absolute;
      width: 16px;
      height: 16px;
      border-color: var(--emerald-deep);
      border-style: solid;
      opacity: 0.55;
      pointer-events: none;
    }

    :host-context([data-theme="dark"]) .cm-viewfinder {
      border-color: var(--mint-accent);
      opacity: 0.65;
    }

    .cm-viewfinder--tl { top: 10px; left: 10px; border-width: 2.5px 0 0 2.5px; border-radius: 5px 0 0 0; }
    .cm-viewfinder--tr { top: 10px; right: 10px; border-width: 2.5px 2.5px 0 0; border-radius: 0 5px 0 0; }
    .cm-viewfinder--bl { bottom: 10px; left: 10px; border-width: 0 0 2.5px 2.5px; border-radius: 0 0 0 5px; }
    .cm-viewfinder--br { bottom: 10px; right: 10px; border-width: 0 2.5px 2.5px 0; border-radius: 0 0 5px 0; }

    .cm-camera-lens {
      width: 52px;
      height: 52px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--emerald-deep);
      color: #ffffff;
      box-shadow: 0 0 0 6px rgba(13, 74, 62, 0.14), 0 6px 14px rgba(13, 74, 62, 0.22);
      margin-bottom: 0.18rem;
      transition: transform 160ms ease;
    }

    .cm-camera-hero:hover .cm-camera-lens {
      transform: scale(1.05);
    }

    :host-context([data-theme="dark"]) .cm-camera-lens {
      background: var(--mint-accent);
      color: #06211a;
      box-shadow: 0 0 0 6px rgba(122, 224, 188, 0.18), 0 6px 14px rgba(0, 0, 0, 0.35);
    }

    .cm-camera-lens svg {
      width: 25px;
      height: 25px;
    }

    .cm-camera-hero__title {
      font-size: 1rem;
      font-weight: 800;
      color: var(--text-primary);
      letter-spacing: -0.01em;
    }

    .cm-camera-hero__sub {
      font-size: 0.83rem;
      color: var(--text-secondary);
      line-height: 1.35;
    }

    .cm-camera-hero--gallery {
      align-items: stretch;
      text-align: left;
      min-height: 120px;
      border-style: solid;
      cursor: default;
      gap: 0.65rem;
      padding: 0.9rem;
    }

    .cm-gallery-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.35rem;
    }

    .cm-gallery-hint {
      font-size: 0.78rem;
      color: var(--text-secondary);
      font-weight: 600;
    }

    .cm-gallery-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.55rem;
    }

    .cm-gallery-tile {
      position: relative;
      aspect-ratio: 1 / 1;
      border-radius: 12px;
      overflow: hidden;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-page);
    }

    .cm-gallery-tile img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cm-gallery-tag {
      position: absolute;
      left: 5px;
      bottom: 5px;
      padding: 0.12rem 0.42rem;
      border-radius: 999px;
      background: rgba(6, 33, 26, 0.82);
      color: #ffffff;
      font-size: 0.68rem;
      font-weight: 700;
    }

    .cm-gallery-remove {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: none;
      background: rgba(159, 36, 36, 0.92);
      color: #ffffff;
      font-size: 1rem;
      line-height: 1;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .cm-gallery-add {
      aspect-ratio: 1 / 1;
      border-radius: 12px;
      border: 1.5px dashed var(--border-accent);
      background: var(--bg-surface);
      color: var(--accent-fg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.15rem;
      font-size: 0.75rem;
      font-weight: 700;
      text-align: center;
      padding: 0.35rem;
      cursor: pointer;
    }

    .cm-gallery-add__plus {
      font-size: 1.35rem;
      line-height: 1;
    }

    .cm-photo-tips {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.35rem 0.9rem;
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    .cm-error-guide {
      padding: 0.95rem 1.05rem;
      border-radius: 14px;
      background: var(--bg-inset);
      border: 1px solid var(--border-hairline);
      font-size: 0.92rem;
      color: var(--text-secondary);
    }

    .cm-error-guide ul {
      margin: 0.45rem 0 0;
      padding-left: 1.2rem;
      display: grid;
      gap: 0.3rem;
    }

    .cm-error-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .cm-camera-hero--attached {
      flex-direction: row;
      text-align: left;
      min-height: calc(112px + 1cm);
      border-style: solid;
      cursor: default;
      gap: 0.95rem;
      padding: 1.15rem 1rem;
    }

    .cm-camera-hero__thumb {
      width: 78px;
      height: 78px;
      border-radius: 14px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid var(--border-strong);
    }

    .cm-camera-hero__preview-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .cm-camera-hero__ready {
      font-size: 0.78rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent-fg);
    }

    .cm-camera-hero__preview-body strong {
      font-size: 0.95rem;
      color: var(--text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cm-camera-hero__preview-actions {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.2rem;
    }

    .cm-camera-mini-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 36px;
      padding: 0 0.8rem;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }

    .cm-camera-mini-btn--danger {
      color: var(--state-danger-fg);
      border-color: var(--state-danger-border);
      background: var(--state-danger-bg);
    }

    .cm-or-divider {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: var(--text-muted);
      font-size: 0.82rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .cm-or-divider::before,
    .cm-or-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border-hairline);
    }

    .cm-submit-btn {
      width: 100%;
      min-height: 54px;
    }

    /* Custom Animated Stage Icons (replacing plain dots) */
    .cm-stage-anim-badge {
      width: 44px !important;
      height: 44px !important;
      border-radius: 14px !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      background: var(--bg-inset);
      border: 1.5px solid var(--border-strong);
      color: var(--text-muted);
      transition: background-color 220ms ease, border-color 220ms ease, color 220ms ease, box-shadow 220ms ease;
    }

    .cm-stage-anim-badge.is-active {
      background: var(--state-safe-bg);
      border-color: var(--emerald-deep);
      color: var(--emerald-deep);
      box-shadow: 0 0 0 4px rgba(13, 74, 62, 0.12);
    }

    :host-context([data-theme="dark"]) .cm-stage-anim-badge.is-active {
      border-color: var(--mint-accent);
      color: var(--mint-accent);
      box-shadow: 0 0 0 4px rgba(122, 224, 188, 0.16);
    }

    .cm-stage-anim-badge.is-done {
      background: var(--emerald-deep);
      border-color: var(--emerald-deep);
      color: #ffffff;
    }

    :host-context([data-theme="dark"]) .cm-stage-anim-badge.is-done {
      background: var(--mint-accent);
      border-color: var(--mint-accent);
      color: #06211a;
    }

    .cm-anim-svg {
      width: 30px;
      height: 30px;
      overflow: visible;
    }

    /* Step 1: Laser scan beam */
    .cm-anim-svg.is-running .cm-anim-scanline {
      animation: smScanBeam 2.4s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }
    @keyframes smScanBeam {
      0%, 100% { transform: translateY(-7px); opacity: 0.55; }
      50% { transform: translateY(7px); opacity: 1; }
    }

    /* Step 2: Community shield radar pulse */
    .cm-anim-svg.is-running .cm-anim-radar {
      transform-origin: 18px 18px;
      animation: smRadarWave 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
    }
    @keyframes smRadarWave {
      0% { transform: scale(0.75); opacity: 0.9; }
      100% { transform: scale(1.22); opacity: 0; }
    }

    /* Step 3: Spinning globe + tapping cursor */
    .cm-anim-svg.is-running .cm-anim-meridian {
      transform-origin: 16.5px 16.5px;
      animation: smGlobeSpin 3.0s ease-in-out infinite;
    }
    @keyframes smGlobeSpin {
      0% { transform: scaleX(1); }
      50% { transform: scaleX(0.18); }
      100% { transform: scaleX(1); }
    }
    .cm-anim-svg.is-running .cm-anim-cursor {
      transform-origin: 24px 22px;
      animation: smCursorTap 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    @keyframes smCursorTap {
      0%, 100% { transform: translate(0, 0) scale(1); }
      45% { transform: translate(-2px, -2px) scale(0.88); }
      65% { transform: translate(0, 0) scale(1); }
    }
    .cm-anim-svg.is-running .cm-anim-click-ripple {
      transform-origin: 25.5px 24.5px;
      animation: smClickRipple 2.1s ease-out infinite;
    }
    @keyframes smClickRipple {
      0%, 35% { transform: scale(0.4); opacity: 0; }
      50% { transform: scale(0.85); opacity: 0.95; }
      100% { transform: scale(1.65); opacity: 0; }
    }

    /* Step 4: Heart + ECG draw */
    .cm-anim-svg.is-running .cm-anim-heart {
      transform-origin: 18px 18px;
      animation: smHeartBeat 2.0s ease-in-out infinite;
    }
    @keyframes smHeartBeat {
      0%, 100% { transform: scale(1); }
      25% { transform: scale(1.08); }
      45% { transform: scale(0.98); }
      65% { transform: scale(1.06); }
    }
    .cm-anim-svg.is-running .cm-anim-ecg {
      stroke-dasharray: 28;
      animation: smEcgDraw 2.2s linear infinite;
    }
    @keyframes smEcgDraw {
      0% { stroke-dashoffset: 28; }
      100% { stroke-dashoffset: -28; }
    }

    /* Step 5: Bouncing pharmacy map pin */
    .cm-anim-svg.is-running .cm-anim-pin {
      animation: smPinDrop 2.0s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }
    @keyframes smPinDrop {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-3.5px); }
    }
    .cm-anim-svg.is-running .cm-anim-pin-shadow {
      transform-origin: 18px 29px;
      animation: smPinShadow 2.0s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }
    @keyframes smPinShadow {
      0%, 100% { transform: scaleX(1); opacity: 0.25; }
      50% { transform: scaleX(0.72); opacity: 0.12; }
    }

    @media (prefers-reduced-motion: reduce) {
      .cm-anim-svg * {
        animation: none !important;
      }
    }

    .cm-search-input {
      width: 100%;
      min-height: 56px;
      padding: 0.85rem 1.05rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 1.05rem;
      line-height: 1.4;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }

    .cm-search-input::placeholder {
      color: var(--text-muted);
    }

    .cm-search-input:focus {
      outline: none;
      border-color: var(--emerald-deep);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.14);
    }

    :host-context([data-theme="dark"]) .cm-search-input:focus {
      border-color: var(--mint-accent);
      box-shadow: 0 0 0 3px rgba(122, 224, 188, 0.22);
    }

    .cm-action-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.7rem;
    }

    .cm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 52px;
      padding: 0.75rem 1.15rem;
      border-radius: 999px;
      font-family: var(--font-sans);
      font-size: 0.98rem;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
      border: 1.5px solid transparent;
      transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease;
    }

    .cm-btn svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    .cm-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .cm-btn--primary {
      background: var(--emerald-deep);
      color: #ffffff;
    }

    .cm-btn--primary:hover:not(:disabled) {
      background: var(--emerald-mid);
      transform: translateY(-1px);
    }

    :host-context([data-theme="dark"]) .cm-btn--primary {
      background: var(--mint-accent);
      color: #06211a;
    }

    .cm-btn--secondary {
      background: var(--bg-surface);
      border-color: var(--border-strong);
      color: var(--text-primary);
    }

    .cm-btn--secondary:hover {
      background: var(--bg-muted);
      border-color: var(--emerald-mid);
    }

    .cm-photo-preview {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.7rem 0.85rem;
      border-radius: 14px;
      background: var(--state-info-bg);
      border: 1px solid var(--state-info-border);
    }

    .cm-photo-preview img {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .cm-photo-preview__meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      font-size: 0.9rem;
    }

    .cm-photo-preview__meta strong {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--text-primary);
    }

    .cm-photo-preview__meta span {
      color: var(--text-secondary);
      font-size: 0.84rem;
    }

    .cm-photo-clear {
      border: none;
      background: transparent;
      color: var(--state-danger-fg);
      font-family: var(--font-sans);
      font-size: 0.88rem;
      font-weight: 700;
      min-height: 44px;
      padding: 0 0.65rem;
      cursor: pointer;
    }

    .cm-error {
      margin: 0;
      padding: 0.75rem 0.95rem;
      border-radius: 12px;
      background: var(--state-danger-bg);
      border: 1px solid var(--state-danger-border);
      color: var(--state-danger-fg);
      font-size: 0.94rem;
      font-weight: 600;
    }

    .cm-examples {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
      padding-top: 0.85rem;
      border-top: 1px solid var(--border-hairline);
    }

    .cm-examples__label {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-muted);
      margin-right: 0.15rem;
    }

    .cm-example-chip {
      min-height: 36px;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .cm-example-chip[data-tone="danger"] {
      background: var(--state-danger-bg);
      border-color: var(--state-danger-border);
      color: var(--state-danger-fg);
    }

    .cm-example-chip[data-tone="warn"] {
      background: var(--state-warn-bg);
      border-color: var(--state-warn-border);
      color: var(--state-warn-fg);
    }

    .cm-example-chip[data-tone="safe"] {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-border);
      color: var(--state-safe-fg);
    }

    .cm-example-chip:hover {
      filter: brightness(0.97);
    }

    /* Right Hero Photograph */
    .cm-hero__media {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-photo-frame {
      overflow: hidden;
      border-radius: 26px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-muted);
      box-shadow: var(--shadow-subtle);
      aspect-ratio: 4 / 3;
    }

    .cm-photo-frame img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      object-position: 62% 20%;
    }

    .cm-photo-caption {
      margin: 0;
      font-size: 0.94rem;
      color: var(--text-secondary);
      line-height: 1.5;
      padding: 0 0.25rem;
    }

    /* 2. Calm 3-Card Community Pulse Strip */
    .cm-pulse-section {
      padding: 1.25rem 0 2.5rem;
    }

    .cm-pulse-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }

    .cm-pulse-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 18px;
      padding: 1.35rem 1.25rem;
      box-shadow: var(--shadow-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .cm-pulse-card__num {
      font-family: var(--font-serif);
      font-size: clamp(2rem, 3.2vw, 2.65rem);
      line-height: 1.05;
      font-weight: 600;
      color: var(--emerald-deep);
    }

    :host-context([data-theme="dark"]) .cm-pulse-card__num {
      color: var(--mint-accent);
    }

    .cm-pulse-card__label {
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .cm-recent-card {
      margin-top: 1.25rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 18px;
      padding: 1.25rem;
    }

    .cm-recent-card__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 0.85rem;
    }

    .cm-recent-card__head h2 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
    }

    .cm-recent-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .cm-recent-row {
      width: 100%;
      min-height: 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.65rem 0.9rem;
      border-radius: 12px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-page);
      color: var(--text-primary);
      cursor: pointer;
      text-align: left;
    }

    .cm-recent-row:hover {
      border-color: var(--emerald-mid);
    }

    .cm-recent-status {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    /* 3. Scrollable Editorial Story Gallery */
    .cm-stories {
      padding: 2.25rem 0 1.5rem;
    }

    .cm-stories__head {
      margin-bottom: 1.75rem;
      max-width: 640px;
    }

    .cm-stories__eyebrow {
      margin: 0 0 0.4rem;
      font-size: 0.82rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--emerald-mid);
    }

    :host-context([data-theme="dark"]) .cm-stories__eyebrow {
      color: var(--mint-accent);
    }

    .cm-stories__title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: clamp(1.75rem, 3vw, 2.35rem);
      font-weight: 500;
      line-height: 1.18;
      color: var(--text-primary);
    }

    .cm-story-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.35rem;
    }

    .cm-story-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 22px;
      overflow: hidden;
      box-shadow: var(--shadow-subtle);
      display: flex;
      flex-direction: column;
    }

    .cm-story-card__media {
      aspect-ratio: 16 / 10;
      overflow: hidden;
      background: var(--bg-muted);
    }

    .cm-story-card__media img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .cm-story-card__body {
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      flex: 1;
    }

    .cm-story-card__eyebrow {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--emerald-mid);
    }

    :host-context([data-theme="dark"]) .cm-story-card__eyebrow {
      color: var(--mint-accent);
    }

    .cm-story-card__title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.4rem;
      font-weight: 600;
      line-height: 1.2;
      color: var(--text-primary);
    }

    .cm-story-card__text {
      margin: 0;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text-secondary);
      flex: 1;
    }

    .cm-story-card__stat {
      margin-top: 0.35rem;
      padding-top: 0.85rem;
      border-top: 1px solid var(--border-hairline);
      display: flex;
      align-items: baseline;
      gap: 0.55rem;
      flex-wrap: wrap;
    }

    .cm-story-card__stat strong {
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--emerald-deep);
    }

    :host-context([data-theme="dark"]) .cm-story-card__stat strong {
      color: var(--mint-accent);
    }

    .cm-story-card__stat span {
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    .cm-story-card__cta {
      margin-top: 0.5rem;
      width: 100%;
    }

    /* 4. Result Workspace Refinements */
    .cm-workspace {
      max-width: 960px;
      margin: 0 auto;
    }

    .cm-back-btn {
      min-height: 48px;
      font-size: 0.96rem;
    }

    .cm-result-narrative {
      font-size: 1.05rem;
      line-height: 1.65;
    }

    .cm-provider-card {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .cm-provider-card__foot {
      margin-top: auto;
      padding-top: 0.65rem;
      border-top: 1px solid var(--border-hairline);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .cm-provider-fee {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .cm-call-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 46px;
      padding: 0.45rem 0.95rem;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      font-size: 0.9rem;
      font-weight: 700;
      text-decoration: none;
    }

    .cm-location-row {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0.45rem;
      margin-top: 0.1rem;
      min-width: 0;
      max-width: 100%;
    }

    .cm-location-label {
      margin: 0;
      white-space: nowrap;
    }

    .cm-location-select {
      width: 100%;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      min-height: 44px;
      padding: 0.45rem 0.75rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.92rem;
      font-weight: 600;
      text-overflow: ellipsis;
      cursor: pointer;
    }

    .cm-location-select--compact {
      min-height: 40px;
      padding: 0.35rem 0.7rem;
      font-size: 0.85rem;
    }

    .cm-verdict-loc-wrap {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .cm-verdict-location-block {
      margin-bottom: 0.85rem;
    }

    .cm-verdict-loc-empty {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 14px;
      background: var(--bg-inset);
      border: 1px dashed var(--border-strong);
      color: var(--text-secondary);
      font-size: 0.92rem;
      line-height: 1.45;
    }

    .cm-rec-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
      gap: 0.85rem;
    }

    .cm-rec-head {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      margin-bottom: 0.45rem;
    }

    .cm-rec-logo {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #ecf8f3;
      border: 1px solid #a3dac5;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
      padding: 4px;
    }

    .cm-rec-logo.has-logo {
      background: #ffffff;
      border-color: var(--border-hairline);
      padding: 3px;
    }

    :host-context([data-theme="dark"]) .cm-rec-logo:not(.has-logo) {
      background: #173e34;
      border-color: rgba(122, 224, 188, 0.36);
    }

    .cm-rec-logo img,
    .cm-rec-logo svg {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }

    .cm-rec-meta {
      min-width: 0;
      display: grid;
      gap: 0.12rem;
    }

    .cm-rec-meta strong {
      font-size: 0.96rem;
      line-height: 1.25;
      color: var(--text-primary);
    }

    .cm-rec-meta span {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .cm-rec-view-btn {
      min-height: 44px;
      padding: 0 0.9rem;
      font-size: 0.86rem;
    }

    .cm-call-link:hover {
      background: var(--emerald-mid);
    }

    :host-context([data-theme="dark"]) .cm-call-link {
      background: var(--mint-accent);
      color: #06211a;
    }

    /* Responsive Mobile Polish */
    @media (max-width: 920px) {
      .cm-hero {
        padding: 0.75rem 0 2rem;
      }

      .cm-hero__inner {
        grid-template-columns: minmax(0, 1fr);
        gap: 1.75rem;
      }

      .cm-story-grid {
        grid-template-columns: 1fr;
        gap: 1.25rem;
      }

      .cm-pulse-grid {
        grid-template-columns: 1fr;
        gap: 0.75rem;
      }

      .cm-pulse-card {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 1.2rem;
      }

      .cm-page {
        padding-bottom: 3rem;
      }
    }

    /* FAQ Accordions */
    .cm-faq-section {
      padding: 1rem 0 1.5rem;
    }

    .cm-faq__head {
      max-width: 680px;
      margin-bottom: 1.35rem;
    }

    .cm-faq-list {
      display: grid;
      gap: 0.85rem;
      max-width: 860px;
    }

    .cm-faq-item {
      background: var(--bg-surface, #ffffff);
      border: 1.5px solid var(--border-hairline, #dde5e0);
      border-radius: 18px;
      overflow: hidden;
      transition: border-color 160ms ease, box-shadow 160ms ease;
    }

    .cm-faq-item.is-open {
      border-color: var(--border-accent);
      box-shadow: 0 12px 28px -18px rgba(13, 74, 62, 0.2);
    }

    .cm-faq-q {
      margin: 0;
    }

    .cm-faq-trigger {
      width: 100%;
      min-height: 62px;
      padding: 1rem 1.3rem;
      border: none;
      background: transparent;
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 1.06rem;
      font-weight: 700;
      line-height: 1.4;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      cursor: pointer;
    }

    .cm-faq-trigger:hover {
      background: var(--bg-inset, #f6f8f6);
    }

    .cm-faq-icon {
      width: 36px;
      height: 36px;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--accent-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      font-weight: 600;
      flex-shrink: 0;
    }

    .cm-faq-panel {
      padding: 0 1.3rem 1.25rem;
    }

    .cm-faq-panel p {
      margin: 0;
      font-size: 1.02rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    /* Subtle Agent Investigation Trace (inside collapsed accordion) */
    .cm-agent-trace {
      padding: 0.9rem 1.05rem;
      margin-bottom: 0.9rem;
      border-radius: 14px;
      background: var(--bg-inset, #f4f7f5);
      border: 1px solid var(--border-hairline, #dce5e0);
    }

    .cm-agent-trace__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.55rem;
    }

    .cm-agent-badge {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a3dac5);
      color: var(--state-safe-fg, #0b5a44);
    }

    .cm-agent-trace__list {
      margin: 0;
      padding-left: 1.25rem;
      display: grid;
      gap: 0.4rem;
      font-size: 0.88rem;
      line-height: 1.45;
      color: var(--text-secondary, #374b45);
    }

    .cm-agent-trace__list li strong {
      display: block;
      color: var(--text-primary, #13231f);
      font-size: 0.88rem;
    }

    @media (max-width: 520px) {
      .cm-scanner-card {
        padding: 1rem;
        border-radius: 18px;
      }

      .cm-pill {
        min-height: 32px;
        padding: 0.24rem 0.62rem;
        font-size: 0.78rem;
      }

      .cm-action-row {
        grid-template-columns: 1fr;
      }

      .cm-btn {
        width: 100%;
      }

      .cm-photo-frame {
        border-radius: 20px;
      }

      .cm-recent-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
      }
    }
  `]
})
export class CheckMedicineComponent implements OnDestroy {
  readonly safemeds = inject(SafeMedsService);

  readonly showSignals = signal<boolean>(false);
  readonly openFaqId = signal<string | null>('faq-different');
  readonly resultLang = signal<'en' | 'twi' | 'ewe'>('en');

  readonly faqs = [
    {
      id: 'faq-different',
      question: 'How is SafeMeds different from asking an AI chat or searching online?',
      answer:
        'Generic chat apps cannot see what Ghanaian families or pharmacists reported yesterday about a loose strip, street herbal bottle, or bad batch. SafeMeds combines Ghana FDA registration format checks, moderated community safety Updates, heart and chronic-care warnings in English, Twi, and Ewe, and verified local Partners you can call right away.'
    },
    {
      id: 'faq-heart',
      question: 'Why are unregistered herbal bottles and street painkillers risky for heart patients?',
      answer:
        'Ghana FDA enforcement tests have repeatedly caught unlicensed herbal mixtures and bus-peddled pain tablets containing hidden prescription steroids and NSAIDs. For someone with high blood pressure or heart disease, hidden NSAIDs and steroids can silently raise blood pressure, cause fluid retention, and weaken prescribed heart medicines like amlodipine.'
    },
    {
      id: 'faq-fda',
      question: 'How do I check if a medicine box has a Ghana FDA registration number?',
      answer:
        'Look on the outer box or bottle label for a printed registration code starting with FDA/SD (orthodox drugs) or FDA/HD (herbal medicines), plus an intact foil seal and clear expiry date. Avoid cut loose strips sold without boxes in open sunlight, and contact Ghana FDA toll-free on 0800 151 000 or WhatsApp 055 111 2224 if anything looks suspicious.'
    },
    {
      id: 'faq-free',
      question: 'Is SafeMeds free for families, and how are Partners verified?',
      answer:
        'Yes—every medicine check, safety update, and family WhatsApp card is 100% free for patients and caregivers. SafeMeds is supported by verified Partners (licensed pharmacies, tele-pharmacists, clinics, and distributors) who pass Pharmacy Council Ghana, HeFRA, or Ghana FDA license checks. Paying never buys approval or hides safety alerts.'
    }
  ];

  toggleFaq(id: string): void {
    this.openFaqId.update((curr) => (curr === id ? null : id));
  }
  readonly familyCardCopied = signal<boolean>(false);
  readonly isSpeaking = signal<boolean>(false);

  readonly pendingPhotos = signal<
    { id: string; base64: string; mimeType: string; name: string; preview: string }[]
  >([]);

  readonly conditions: { id: HealthConditionId; label: string }[] = [
    { id: 'heart', label: 'Heart & BP' },
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'kidney', label: 'Kidney' },
    { id: 'pregnancy', label: 'Pregnancy' },
    { id: 'general', label: 'General' }
  ];

  readonly storyCards: StoryCard[] = [
    {
      id: 'heart-risk',
      eyebrow: 'Heart & Blood Pressure',
      title: 'The silent heart risk',
      body: '1 in 3 Ghanaian adults live with high blood pressure. Unregistered herbal bottles and street painkillers have repeatedly been found with hidden steroids and NSAIDs that spike blood pressure and clash with daily prescriptions.',
      statValue: '1 in 3',
      statLabel: 'adults living with high BP',
      image: '/assets/scenes/scene-2-heart.webp',
      imageAlt: 'An elderly Ghanaian woman resting peacefully while checking her heart health medicine at home.',
      objectPosition: 'center 25%'
    },
    {
      id: 'community-memory',
      eyebrow: 'Shared Family Memory',
      title: 'One warning shields thousands',
      body: 'Generic chat apps cannot remember what your neighbors reported yesterday. SafeMeds keeps a shared community memory of bad batches and side effects with plain guidance in English, Twi, and Ewe.',
      statValue: '3 languages',
      statLabel: 'English, Twi & Ewe guides',
      image: '/assets/scenes/scene-3-community.webp',
      imageAlt: 'Ghanaian neighbors sharing medicine safety alerts together in their community.',
      objectPosition: 'center 25%'
    },
    {
      id: 'verified-pharmacist',
      eyebrow: 'Trusted Next Step',
      title: 'Find a trusted pharmacy near you',
      body: 'SafeMeds stays 100% free for families. Every check connects you directly to real established pharmacies in your Accra area with directions, phone numbers, and websites.',
      statValue: '100% Free',
      statLabel: 'Accra community directory',
      image: '/assets/scenes/scene-4-pharmacy.webp',
      imageAlt: 'A smiling licensed Ghanaian pharmacist counseling a patient across the pharmacy counter.',
      objectPosition: 'center 20%',
      hasCta: true
    }
  ];

  readonly verdictPartners = computed(() => {
    const loc = this.safemeds.selectedLocation();
    if (!loc) return [];
    return this.safemeds.getRecommendedForLocation(loc, 3);
  });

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

  ngOnDestroy(): void {
    this.stopSpeak();
  }

  onLocationSelect(value: string): void {
    if (value === '__gps__') {
      void this.safemeds.detectCurrentLocation();
      return;
    }
    this.safemeds.setManualLocation(value);
  }

  setLang(lang: 'en' | 'twi' | 'ewe'): void {
    this.stopSpeak();
    this.resultLang.set(lang);
  }

  toggleSpeak(cg: { headline: string; detail: string; localGuides: { twi: string; ewe: string } }): void {
    if (this.resultLang() !== 'en') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (this.isSpeaking()) {
      this.stopSpeak();
      return;
    }
    const text = `${cg.headline}. ${cg.detail}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.92;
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

  photoSlotLabel(index: number): string {
    return ['Front', 'Back', 'Expiry'][index] || `Photo ${index + 1}`;
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 3 - this.pendingPhotos().length);
    const toProcess = files.slice(0, remainingSlots);
    for (const file of toProcess) {
      if (file.size > 4 * 1024 * 1024) {
        this.safemeds.checkError.set('Please choose photos smaller than 4 MB each.');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx > -1) {
          this.pendingPhotos.update((list) => {
            if (list.length >= 3) return list;
            return [
              ...list,
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                preview: dataUrl,
                base64: dataUrl.slice(commaIdx + 1),
                mimeType: file.type || 'image/jpeg',
                name: file.name
              }
            ];
          });
          this.safemeds.checkError.set(null);
        }
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  }

  removePhoto(id: string): void {
    this.pendingPhotos.update((list) => list.filter((p) => p.id !== id));
  }

  clearPhoto(): void {
    this.pendingPhotos.set([]);
  }

  onAddMorePhotosFromVerdict(): void {
    this.stopSpeak();
    this.showSignals.set(false);
    this.safemeds.checkPhase.set('idle');
  }

  onSubmit(): void {
    this.stopSpeak();
    this.showSignals.set(false);
    this.resultLang.set('en');
    const photos = this.pendingPhotos();
    const imagePayload =
      photos.length > 0
        ? {
            images: photos.map((p) => ({
              imageBase64: p.base64,
              imageMimeType: p.mimeType,
              imageName: p.name || 'label.jpg'
            }))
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
      result.reportCount > 0 ? `Family reports: ${result.reportCount}` : null,
      cond ? `Why it matters: ${cond.detail}` : null,
      `Next step: ${result.recommendedAction}`,
      `Ghana FDA Helpline: 0800 151 000 | WhatsApp 055 111 2224`
    ]
      .filter(Boolean)
      .join('\n');
  }

  buildWhatsAppShareUrl(result: MedicineCheckResult): string {
    return `https://wa.me/?text=${encodeURIComponent(this.buildFamilyCardText(result))}`;
  }

  copyFamilyCard(result: MedicineCheckResult): void {
    const text = this.buildFamilyCardText(result);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      this.familyCardCopied.set(true);
      setTimeout(() => this.familyCardCopied.set(false), 3000);
    }
  }

  agentToolLabel(tool: string): string {
    const map: Record<string, string> = {
      lookup_community_alerts: 'Checked community & FDA alert database',
      inspect_label_heuristics: 'Reviewed label & ingredient cues',
      check_condition_interactions: 'Assessed health condition impact',
      find_verified_partners: 'Matched verified pharmacy Partners'
    };
    return map[tool] || tool;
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
