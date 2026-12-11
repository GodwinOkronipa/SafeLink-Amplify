import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';
import { AssessmentState } from '../../models/safelink.model';

@Component({
  selector: 'app-check-threat',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-check-page" aria-labelledby="check-hero-title">
      <!-- Centered Hero Banner with Image & Dark Fader (Collapses cleanly into focused workspace on check) -->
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
            <p class="sl-eyebrow">COMMUNITY-POWERED PROTECTION</p>
            <h1 id="check-hero-title" class="sl-hero-headline">
              Know <span class="sl-serif-accent">before</span> you trust.
            </h1>
            <p class="sl-hero-copy">
              Check suspicious links, websites and phone numbers before you click, reply or send money.
            </p>
          } @else {
            <div class="sl-workspace-bar">
              <div>
                <span class="sl-workspace-label">Safety check</span>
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

          <!-- Universal Search Container (Smoothly expands into checking/result workspace) -->
          <div
            class="sl-search-container"
            [class.is-expanded]="safelink.checkPhase() !== 'idle'"
          >
            @if (safelink.checkPhase() === 'idle') {
              <form class="sl-search-form" (ngSubmit)="onSubmit()" novalidate>
                <label for="threat-lookup-input" class="sr-only">
                  Paste a link or enter a phone number
                </label>
                <div class="sl-search-bar">
                  <input
                    id="threat-lookup-input"
                    name="identifier"
                    type="text"
                    class="sl-search-field"
                    placeholder="Paste a link or enter a phone number"
                    [ngModel]="safelink.checkInput()"
                    (ngModelChange)="safelink.checkInput.set($event)"
                    autocomplete="off"
                    spellcheck="false"
                  />
                  <button
                    type="submit"
                    class="sl-btn sl-btn--primary sl-search-submit"
                    [disabled]="safelink.isChecking()"
                  >
                    Check safety
                  </button>
                </div>

                @if (safelink.checkError(); as err) {
                  <p class="sl-inline-error" role="alert">{{ err }}</p>
                }
              </form>

              <p class="sl-privacy-note">
                Your searches are private. We never expose who submitted a report.
              </p>

              <div class="sl-supported-row">
                <span>Website links · Domains · Phone numbers</span>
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
            <div class="sl-stage-workspace" aria-live="polite" aria-label="Safety check in progress">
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
                    <span class="sl-muted-tag">Illustrative example record</span>
                  }
                </div>
                <span class="sl-checked-type">
                  {{ result.query.type === 'url' ? 'Website / Domain' : 'Phone number' }}
                </span>
              </div>

              <div class="sl-checked-value-box">
                <span class="sl-meta-kicker">What was checked</span>
                <code class="sl-checked-code">{{ result.query.displayValue }}</code>
                @if (result.query.defanged) {
                  <span class="sl-defang-caption">
                    Displayed in defanged form. SafeLink never fetches or opens submitted links from its servers.
                  </span>
                }
              </div>

              <!-- Structured 4-Column Assessment Summary -->
              <dl class="sl-assessment-grid">
                <div class="sl-assessment-cell">
                  <dt>What was found</dt>
                  <dd>
                    @if (result.reportCount > 0) {
                      {{ result.reportCount }} community {{ result.reportCount === 1 ? 'report' : 'reports' }}
                    } @else if (result.signals.length > 0 && result.riskScore > 0) {
                      Structural pattern warning (no prior reports)
                    } @else {
                      No community reports on record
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
                  <span class="sl-meta-kicker">Reported categories</span>
                  <div class="sl-pattern-list">
                    @for (entry of categoryEntries(); track entry.key) {
                      <span class="sl-pattern-item">
                        {{ entry.count }} {{ safelink.categoryLabel(entry.key) }}
                      </span>
                    }
                  </div>
                </div>
              }

              @if (effectiveState(result) === 'no_reports') {
                <div class="sl-caution-strip" role="note">
                  No known reports found does <strong>not</strong> guarantee a link or phone number is safe. Always verify unfamiliar requests through an official source.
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
                  <span>Assessment signals reviewed ({{ result.signals.length }})</span>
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
                <button type="button" class="sl-btn sl-btn--primary" (click)="onCheckAnother()">
                  Check another link or number
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--outline"
                  (click)="safelink.jumpToReport(safelink.activeCheckedQuery())"
                >
                  Report suspicious activity
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--ghost"
                  (click)="safelink.jumpToAppeal(safelink.activeCheckedQuery())"
                >
                  Request review / appeal
                </button>
                <button
                  type="button"
                  class="sl-btn sl-btn--ghost"
                  (click)="safelink.showCsaModal.set(true)"
                >
                  Ghana CSA (292)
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

        <section class="sl-editorial-pillars" aria-label="How SafeLink Africa works">
          <div class="sl-editorial-lead">
            <h2 class="sl-editorial-heading">
              Turning individual experiences of online harm into <span class="sl-serif-accent">collective</span> digital protection.
            </h2>
            <p class="sl-editorial-sub">
              Built for students, rural communities in the Volta Region pilot, and everyday internet users across Ghana and Africa.
            </p>
          </div>

          <div class="sl-three-col">
            <div class="sl-pillar-col">
              <h3>Report once</h3>
              <p>Anyone can submit a suspicious link, Mobile Money number, or impersonator anonymously without exposing private conversations.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>Moderated before display</h3>
              <p>Reports pass through human review and transparent rules—distinguishing unverified signals from verified threat indicators, with full appeal rights.</p>
            </div>
            <div class="sl-pillar-col">
              <h3>Preventive action</h3>
              <p>Check before clicking or sending money, learn practical scam-recognition skills, and escalate urgent harm directly to Ghana’s CSA on 292.</p>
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

  readonly exampleChecks = [
    { label: 'example-prize-claim.com', value: 'example-prize-claim.com' },
    { label: '+233 24 000 4192', value: '+233 24 000 4192' },
    { label: 'csa.gov.gh', value: 'csa.gov.gh' }
  ];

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

  onSubmit(): void {
    this.showSignals.set(false);
    void this.safelink.checkIdentifier();
  }

  runExample(value: string): void {
    this.showSignals.set(false);
    void this.safelink.checkIdentifier(value);
  }

  onCheckAnother(): void {
    this.showSignals.set(false);
    this.safelink.resetCheckWorkspace();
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
      verified: 'Verified threat indicator',
      under_review: 'Under human moderation review',
      unverified: 'Unverified community signal',
      cleared: 'Cleared after review',
      official: 'Official verified channel',
      appealed: 'Under appeal reassessment'
    };
    return map[status] || status;
  }
}
