import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';
import { AppealRecord, ThreatIndicator } from '../../models/safelink.model';

@Component({
  selector: 'app-threat-intel',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="intel-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">MODERATED COLLECTIVE INTELLIGENCE</p>
        <h1 id="intel-page-title" class="sl-page-heading">Community threat intelligence</h1>
        <p class="sl-page-lead">
          Aggregated threat patterns and moderated indicators reviewed for accuracy and privacy. Complainant identities are never published, phone numbers are partially masked, and unverified reports are never presented as proven fact.
        </p>
      </header>

      <!-- How Community Reports Are Reviewed -->
      <section class="sl-governance-strip" aria-label="How community reports are reviewed">
        <h2 class="sl-governance-title">How community reports are reviewed</h2>
        <div class="sl-four-col">
          <div>
            <span class="sl-step-index">01</span>
            <strong>Submission &amp; defanging</strong>
            <p>Links are defanged automatically and private reporter details are stripped from public views.</p>
          </div>
          <div>
            <span class="sl-step-index">02</span>
            <strong>Human moderation</strong>
            <p>Reviewers check duplicates, context, and supporting details before raising confidence status.</p>
          </div>
          <div>
            <span class="sl-step-index">03</span>
            <strong>Confidence states</strong>
            <p>Indicators clearly distinguish Unverified, Under review, Verified, and Official channels.</p>
          </div>
          <div>
            <span class="sl-step-index">04</span>
            <strong>Reassessment &amp; appeals</strong>
            <p>Old reports expire for review and affected owners can challenge inaccurate attributions anytime.</p>
          </div>
        </div>
      </section>

      <!-- Aggregated Geographic Trends -->
      @if (safelink.overview()?.trends; as trends) {
        <section aria-label="Regional threat patterns">
          <h2 class="sl-subhead">Emerging regional patterns</h2>
          <div class="sl-three-col sl-trends-row">
            @for (trend of trends; track trend.id) {
              <article class="sl-trend-item">
                <div class="sl-trend-meta">
                  <span class="sl-trend-risk">{{ trend.risk }}</span>
                  <span>{{ trend.region }}</span>
                </div>
                <h3>{{ trend.title }}</h3>
                <p>{{ trend.detail }}</p>
              </article>
            }
          </div>
        </section>
      }

      <!-- Filters -->
      <div class="sl-filter-row">
        <div class="sl-filter-grow">
          <label for="intel-filter-q" class="sr-only">Filter indicators</label>
          <input
            id="intel-filter-q"
            type="text"
            class="sl-input"
            placeholder="Search domains, regions, or categories..."
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />
        </div>

        <label for="intel-filter-type" class="sr-only">Filter by type</label>
        <select
          id="intel-filter-type"
          class="sl-input sl-select-auto"
          [ngModel]="typeFilter()"
          (ngModelChange)="typeFilter.set($event)"
        >
          <option value="all">All types</option>
          <option value="url">Websites &amp; domains</option>
          <option value="phone">Phone numbers</option>
        </select>

        <label for="intel-filter-status" class="sr-only">Filter by verification status</label>
        <select
          id="intel-filter-status"
          class="sl-input sl-select-auto"
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
        >
          <option value="all">All verification states</option>
          <option value="verified">Verified threat</option>
          <option value="under_review">Under review</option>
          <option value="unverified">Unverified</option>
          <option value="appealed">Under appeal</option>
          <option value="official">Official channel</option>
        </select>
      </div>

      <!-- Moderated Indicator Rows -->
      <div class="sl-table-list">
        @for (ind of filteredIndicators(); track ind.id) {
          <article class="sl-indicator-row">
            <div class="sl-indicator-row__main">
              <div class="sl-indicator-row__top">
                <span class="sl-state-text" [attr.data-risk]="ind.riskLevel">
                  {{ ind.statusLabel }}
                </span>
                <span class="sl-dot-sep" aria-hidden="true">·</span>
                <span class="sl-muted-label">{{ ind.type === 'url' ? 'Website / Domain' : 'Phone / WhatsApp' }}</span>
                @if (ind.isIllustrativeExample) {
                  <span class="sl-dot-sep" aria-hidden="true">·</span>
                  <span class="sl-muted-label">Illustrative example</span>
                }
              </div>

              <h3 class="sl-indicator-title"><code>{{ ind.displayIdentifier }}</code></h3>
              <p class="sl-indicator-desc">{{ ind.summary }}</p>

              <div class="sl-indicator-specs">
                <span><strong>Category:</strong> {{ safelink.categoryLabel(ind.primaryCategory) }}</span>
                <span><strong>Region:</strong> {{ ind.region }}</span>
                <span><strong>Last reviewed:</strong> {{ safelink.formatDate(ind.lastReviewedAt) }}</span>
                <span><strong>Reassess:</strong> {{ safelink.formatDate(ind.reassessAfter) }}</span>
              </div>
            </div>

            <div class="sl-indicator-row__side">
              <div class="sl-report-figure">
                <strong>{{ ind.reportCount }}</strong>
                <span>{{ ind.reportCount === 1 ? 'report' : 'reports' }}</span>
              </div>

              <div class="sl-indicator-row__actions">
                <button
                  type="button"
                  class="sl-btn sl-btn--outline"
                  (click)="inspectInChecker(ind)"
                >
                  Check details
                </button>
                @if (ind.confidenceStatus !== 'official') {
                  <button
                    type="button"
                    class="sl-btn sl-btn--ghost"
                    (click)="openAppealFor(ind.maskedIdentifier)"
                  >
                    Appeal
                  </button>
                }
              </div>
            </div>
          </article>
        } @empty {
          <div class="sl-empty-panel">
            No moderated threat indicators match your filters.
          </div>
        }
      </div>

      <!-- Appeal / Reassessment Section -->
      <section id="appeal-section" class="sl-surface-card" aria-labelledby="appeal-heading">
        <h2 id="appeal-heading">Request review or appeal an indicator</h2>
        <p class="sl-page-lead">
          Phone numbers and domains can change ownership. If an indicator is inaccurate or out of date, submit a reassessment request under Ghana’s Data Protection Act (Act 843).
        </p>

        @if (submittedAppeal(); as apl) {
          <div class="sl-caution-strip" role="status">
            Appeal <strong>{{ apl.referenceCode }}</strong> recorded for <code>{{ apl.identifierDisplay }}</code>. Escalation has been paused pending moderator review.
          </div>
        } @else {
          <form class="sl-appeal-form" (ngSubmit)="submitAppeal()" novalidate>
            <div class="sl-two-col">
              <div>
                <label for="appeal-identifier" class="sl-field-label">Website link or phone number</label>
                <input
                  id="appeal-identifier"
                  name="appealIdentifier"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. +233 50 000 8314 or domain.com"
                  [ngModel]="appealIdentifier()"
                  (ngModelChange)="appealIdentifier.set($event)"
                  required
                />
              </div>
              <div>
                <label for="appeal-reason" class="sl-field-label">Reason for reassessment</label>
                <input
                  id="appeal-reason"
                  name="appealReason"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. SIM recently reissued, or verified business"
                  [ngModel]="appealReason()"
                  (ngModelChange)="appealReason.set($event)"
                  required
                />
              </div>
            </div>

            @if (appealError(); as err) {
              <p class="sl-inline-error" role="alert">{{ err }}</p>
            }

            <div>
              <button type="submit" class="sl-btn sl-btn--primary" [disabled]="isAppealing()">
                {{ isAppealing() ? 'Submitting...' : 'Submit appeal for review' }}
              </button>
            </div>
          </form>
        }
      </section>
    </section>
  `
})
export class ThreatIntelComponent {
  readonly safelink = inject(SafeLinkService);

  readonly query = signal<string>('');
  readonly typeFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');

  readonly appealIdentifier = signal<string>('');
  readonly appealReason = signal<string>('');
  readonly isAppealing = signal<boolean>(false);
  readonly appealError = signal<string | null>(null);
  readonly submittedAppeal = signal<AppealRecord | null>(null);

  readonly filteredIndicators = computed<ThreatIndicator[]>(() => {
    const q = this.query().trim().toLowerCase();
    const t = this.typeFilter();
    const s = this.statusFilter();

    return this.safelink.indicators().filter((ind) => {
      if (t !== 'all' && ind.type !== t) return false;
      if (s !== 'all' && ind.confidenceStatus !== s) return false;
      if (q) {
        const hay = `${ind.displayIdentifier} ${ind.summary} ${ind.region} ${ind.channels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  constructor() {
    effect(() => {
      const prefill = this.safelink.prefillAppealIdentifier();
      if (prefill) {
        this.appealIdentifier.set(prefill);
        this.submittedAppeal.set(null);
        this.safelink.prefillAppealIdentifier.set('');
      }
    });
  }

  inspectInChecker(ind: ThreatIndicator): void {
    const target = ind.displayIdentifier.replace(/\[\.\]/g, '.');
    this.safelink.navigateTo('check');
    void this.safelink.checkIdentifier(target);
  }

  openAppealFor(identifier: string): void {
    this.appealIdentifier.set(identifier.replace(/\[\.\]/g, '.'));
    this.submittedAppeal.set(null);
    if (typeof document !== 'undefined') {
      document.getElementById('appeal-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async submitAppeal(): Promise<void> {
    this.appealError.set(null);
    this.isAppealing.set(true);
    try {
      const res = await this.safelink.submitAppeal({
        identifier: this.appealIdentifier(),
        reason: this.appealReason()
      });
      if (!res.ok) {
        this.appealError.set(res.error);
      } else {
        this.submittedAppeal.set(res.appeal);
        this.appealReason.set('');
      }
    } finally {
      this.isAppealing.set(false);
    }
  }
}
