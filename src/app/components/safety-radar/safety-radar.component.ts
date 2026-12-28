import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AppealRecord, MedicineIndicator } from '../../models/safemeds.model';

@Component({
  selector: 'app-safety-radar',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

    .sr-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
      display: grid;
      gap: 2rem;
    }

    .sr-header {
      max-width: 720px;
      display: grid;
      gap: 0.75rem;
    }

    .sr-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .sr-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2rem, 4.5vw, 3rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .sr-lead {
      margin: 0;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    .sr-pulse-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }

    .sr-pulse-stat {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1.35rem 1.25rem;
      display: grid;
      gap: 0.25rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.14));
    }

    .sr-pulse-stat strong {
      font-size: clamp(1.85rem, 3.5vw, 2.35rem);
      font-weight: 700;
      line-height: 1.1;
      color: var(--accent-fg);
      font-variant-numeric: tabular-nums;
    }

    .sr-pulse-stat span {
      font-size: 0.95rem;
      font-weight: 500;
      color: var(--text-secondary, #435751);
    }

    .sr-section-title {
      margin: 0 0 1rem;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.55rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .sr-how-card {
      background: var(--bg-muted, #f1f5f2);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 1.5rem;
    }

    .sr-how-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .sr-how-step {
      display: grid;
      gap: 0.4rem;
      align-content: start;
    }

    .sr-step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-strong, #c2d0c8);
      font-family: var(--font-mono, monospace);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--accent-fg);
    }

    .sr-how-step strong {
      font-size: 1rem;
      line-height: 1.35;
      color: var(--text-primary, #13231f);
    }

    .sr-how-step p {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.55;
      color: var(--text-secondary, #435751);
    }

    .sr-trends-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }

    .sr-trend-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1.35rem;
      display: grid;
      gap: 0.5rem;
      align-content: start;
    }

    .sr-trend-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.85rem;
      color: var(--text-muted, #5c716b);
    }

    .sr-trend-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      background: var(--state-warn-bg, #fef8ec);
      color: var(--state-warn-fg, #8a4e04);
      border: 1px solid var(--state-warn-border, #efd19a);
    }

    .sr-trend-card h3 {
      margin: 0;
      font-size: 1.08rem;
      line-height: 1.35;
      color: var(--text-primary, #13231f);
    }

    .sr-trend-card p {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.55;
      color: var(--text-secondary, #435751);
    }

    .sr-filter-bar {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1rem;
      display: grid;
      grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr) minmax(0, 1fr);
      gap: 0.85rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.14));
    }

    .sr-input {
      width: 100%;
      min-width: 0;
      min-height: 52px;
      padding: 0.75rem 1rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.4;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }

    .sr-input:focus {
      outline: none;
      border-color: var(--accent-fg);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.15);
    }

    .sr-list {
      display: grid;
      gap: 1rem;
    }

    .sr-alert-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-left: 5px solid var(--border-strong, #c2d0c8);
      border-radius: 16px;
      padding: 1.5rem;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 1.25rem;
      align-items: start;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.12));
    }

    .sr-alert-card[data-risk="high"] {
      border-left-color: var(--state-danger-fg, #a61e22);
    }

    .sr-alert-card[data-risk="elevated"] {
      border-left-color: var(--state-warn-fg, #8a4e04);
    }

    .sr-alert-card[data-risk="official"],
    .sr-alert-card[data-risk="low"] {
      border-left-color: var(--state-safe-fg, #0b5a44);
    }

    .sr-alert-main {
      min-width: 0;
      display: grid;
      gap: 0.65rem;
    }

    .sr-alert-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.55rem;
    }

    .sr-severity-tag {
      display: inline-flex;
      align-items: center;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      background: var(--state-info-bg, #eef6f3);
      color: var(--state-info-fg, #0d4a3e);
      border: 1px solid var(--state-info-border, #bddbd1);
    }

    .sr-severity-tag[data-risk="high"] {
      background: var(--state-danger-bg, #fdf2f2);
      color: var(--state-danger-fg, #a61e22);
      border-color: var(--state-danger-border, #f0b8ba);
    }

    .sr-severity-tag[data-risk="elevated"] {
      background: var(--state-warn-bg, #fef8ec);
      color: var(--state-warn-fg, #8a4e04);
      border-color: var(--state-warn-border, #efd19a);
    }

    .sr-severity-tag[data-risk="official"],
    .sr-severity-tag[data-risk="low"] {
      background: var(--state-safe-bg, #ecf8f3);
      color: var(--state-safe-fg, #0b5a44);
      border-color: var(--state-safe-border, #a7dec8);
    }

    .sr-meta-pill {
      font-size: 0.88rem;
      color: var(--text-muted, #5c716b);
      font-weight: 500;
    }

    .sr-alert-name {
      margin: 0;
      font-size: 1.3rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .sr-alert-name code {
      font-family: var(--font-sans, inherit);
      font-weight: 700;
    }

    .sr-alert-desc {
      margin: 0;
      font-size: 1.02rem;
      line-height: 1.6;
      color: var(--text-secondary, #435751);
    }

    .sr-specs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem 1.25rem;
      font-size: 0.94rem;
      color: var(--text-secondary, #435751);
      padding-top: 0.2rem;
    }

    .sr-specs strong {
      color: var(--text-primary, #13231f);
      font-weight: 600;
    }

    .sr-alert-side {
      display: grid;
      gap: 1rem;
      justify-items: end;
      min-width: 190px;
    }

    .sr-report-count {
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 12px;
      padding: 0.65rem 1rem;
      text-align: center;
      min-width: 112px;
    }

    .sr-report-count strong {
      display: block;
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.1;
      color: var(--text-primary, #13231f);
      font-variant-numeric: tabular-nums;
    }

    .sr-report-count span {
      font-size: 0.85rem;
      color: var(--text-muted, #5c716b);
    }

    .sr-actions {
      display: grid;
      gap: 0.55rem;
      width: 100%;
    }

    .sr-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 50px;
      padding: 0.65rem 1.25rem;
      border-radius: 12px;
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1.5px solid transparent;
      transition: background-color 150ms ease, border-color 150ms ease, transform 120ms ease;
    }

    .sr-btn:active {
      transform: translateY(1px);
    }

    .sr-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .sr-btn--primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    .sr-btn--primary:hover:not(:disabled) {
      background: var(--btn-primary-bg-hover);
    }

    .sr-btn--outline {
      background: var(--bg-surface, #ffffff);
      color: var(--accent-fg);
      border-color: var(--accent-fg);
    }

    .sr-btn--outline:hover:not(:disabled) {
      background: var(--bg-muted, #f1f5f2);
    }

    .sr-btn--ghost {
      background: var(--bg-muted, #f1f5f2);
      color: var(--text-primary, #13231f);
      border-color: var(--border-hairline, #dde5e0);
    }

    .sr-btn--ghost:hover:not(:disabled) {
      border-color: var(--border-strong, #c2d0c8);
    }

    .sr-empty {
      background: var(--bg-surface, #ffffff);
      border: 1.5px dashed var(--border-strong, #c2d0c8);
      border-radius: 16px;
      padding: 2.5rem 1.5rem;
      text-align: center;
      font-size: 1.05rem;
      color: var(--text-secondary, #435751);
    }

    .sr-appeal-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 1.75rem;
      display: grid;
      gap: 1.15rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.14));
    }

    .sr-appeal-card h2 {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.55rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .sr-appeal-form {
      display: grid;
      gap: 1rem;
    }

    .sr-two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .sr-field {
      display: grid;
      gap: 0.45rem;
    }

    .sr-label {
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .sr-status-box {
      padding: 1rem 1.2rem;
      border-radius: 12px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 1rem;
      line-height: 1.55;
    }

    .sr-error {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      background: var(--state-danger-bg, #fdf2f2);
      border: 1px solid var(--state-danger-border, #f0b8ba);
      color: var(--state-danger-fg, #a61e22);
      font-size: 0.96rem;
      font-weight: 500;
    }

    .mono-code {
      font-family: var(--font-mono, monospace);
      font-size: 0.9em;
    }

    @media (max-width: 920px) {
      .sr-how-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .sr-trends-grid {
        grid-template-columns: 1fr;
      }

      .sr-filter-bar {
        grid-template-columns: 1fr;
      }

      .sr-alert-card {
        grid-template-columns: 1fr;
      }

      .sr-alert-side {
        justify-items: stretch;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
      }

      .sr-actions {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .sr-page {
        padding: 1.25rem 1rem 3rem;
        gap: 1.5rem;
      }

      .sr-pulse-grid {
        grid-template-columns: 1fr;
      }

      .sr-how-grid {
        grid-template-columns: 1fr;
      }

      .sr-two-col {
        grid-template-columns: 1fr;
      }

      .sr-alert-side {
        grid-template-columns: 1fr;
      }

      .sr-report-count {
        display: flex;
        align-items: baseline;
        justify-content: center;
        gap: 0.5rem;
      }

      .sr-actions {
        grid-template-columns: 1fr;
      }

      .sr-appeal-card {
        padding: 1.25rem;
      }
    }
  `],
  template: `
    <section class="sr-page" aria-labelledby="radar-page-title">
      <header class="sr-header">
        <p class="sr-eyebrow">Community safety updates · Ghana</p>
        <h1 id="radar-page-title" class="sr-title">Medicine Safety Updates</h1>
        <p class="sr-lead">
          Moderated alerts on unregistered herbal mixtures, suspected counterfeit batches, and heat-damaged heart medicines across Ghana. Unverified reports are clearly labeled, and licensed pharmacies or manufacturers can appeal anytime.
        </p>
      </header>

      @if (safemeds.overview()?.metrics; as m) {
        <div class="sr-pulse-grid" aria-label="Safety updates live metrics">
          <div class="sr-pulse-stat">
            <strong>{{ m.verifiedWarnings }}</strong>
            <span>Verified Unsafe / Recalls</span>
          </div>
          <div class="sr-pulse-stat">
            <strong>{{ m.underReview }}</strong>
            <span>Under Active Review</span>
          </div>
          <div class="sr-pulse-stat">
            <strong>{{ m.totalCommunityReports }}</strong>
            <span>Community Reports</span>
          </div>
        </div>
      }

      <section class="sr-how-card" aria-label="How medicine safety alerts are reviewed">
        <h2 class="sr-section-title">How SafeMeds verifies community alerts</h2>
        <div class="sr-how-grid">
          <div class="sr-how-step">
            <span class="sr-step-num">01</span>
            <strong>Family &amp; pharmacist reports</strong>
            <p>Households and clinicians submit product names, batch numbers, and packaging clues without sharing patient names.</p>
          </div>
          <div class="sr-how-step">
            <span class="sr-step-num">02</span>
            <strong>FDA &amp; moderator checks</strong>
            <p>Moderators review Ghana FDA recalls, registration format, and repeat regional clusters before raising an alert.</p>
          </div>
          <div class="sr-how-step">
            <span class="sr-step-num">03</span>
            <strong>Clear confidence labels</strong>
            <p>Every record distinguishes Verified Unsafe, Under Review, Unverified, and Official FDA Reference.</p>
          </div>
          <div class="sr-how-step">
            <span class="sr-step-num">04</span>
            <strong>Fair batch appeals</strong>
            <p>Licensed distributors and pharmacies can file a batch appeal so unaffected authentic stock is never misattributed.</p>
          </div>
        </div>
      </section>

      @if (safemeds.overview()?.trends; as trends) {
        <section aria-label="Regional public health patterns">
          <h2 class="sr-section-title">Emerging medicine safety patterns</h2>
          <div class="sr-trends-grid">
            @for (trend of trends; track trend.id) {
              <article class="sr-trend-card">
                <div class="sr-trend-meta">
                  <span class="sr-trend-badge">{{ trend.risk }}</span>
                  <span>{{ trend.region }}</span>
                </div>
                <h3>{{ trend.title }}</h3>
                <p>{{ trend.detail }}</p>
              </article>
            }
          </div>
        </section>
      }

      <div class="sr-filter-bar" role="search" aria-label="Filter safety alerts">
        <div>
          <label for="radar-filter-q" class="sr-only">Filter medicine records</label>
          <input
            id="radar-filter-q"
            type="text"
            class="sr-input"
            placeholder="Search medicines, herbal names, FDA #, batches, or regions..."
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />
        </div>

        <div>
          <label for="radar-filter-type" class="sr-only">Filter by product type</label>
          <select
            id="radar-filter-type"
            class="sr-input"
            [ngModel]="typeFilter()"
            (ngModelChange)="typeFilter.set($event)"
          >
            <option value="all">All product types</option>
            <option value="herbal">Herbal &amp; street OTC</option>
            <option value="medicine">Prescription / heart meds</option>
            <option value="fda_reg">Ghana FDA references</option>
          </select>
        </div>

        <div>
          <label for="radar-filter-status" class="sr-only">Filter by verification status</label>
          <select
            id="radar-filter-status"
            class="sr-input"
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
          >
            <option value="all">All verification states</option>
            <option value="verified">Verified Unsafe</option>
            <option value="under_review">Under Review</option>
            <option value="unverified">Unverified</option>
            <option value="appealed">Under Appeal</option>
            <option value="official">FDA Reference</option>
          </select>
        </div>
      </div>

      <div class="sr-list" aria-live="polite">
        @for (ind of filteredIndicators(); track ind.id) {
          <article class="sr-alert-card" [attr.data-risk]="ind.riskLevel">
            <div class="sr-alert-main">
              <div class="sr-alert-top">
                <span class="sr-severity-tag" [attr.data-risk]="ind.riskLevel">
                  {{ severityTag(ind) }}
                </span>
                <span class="sr-meta-pill">{{ typeLabel(ind.type) }}</span>
                @if (ind.fdaRegNumber) {
                  <span class="sr-meta-pill">FDA: <span class="mono-code">{{ ind.fdaRegNumber }}</span></span>
                }
              </div>

              <h3 class="sr-alert-name"><code>{{ ind.displayIdentifier }}</code></h3>
              <p class="sr-alert-desc">{{ ind.summary }}</p>

              <div class="sr-specs">
                <span><strong>Issue:</strong> {{ safemeds.categoryLabel(ind.primaryCategory) }}</span>
                <span><strong>Region:</strong> {{ ind.region }}</span>
                <span><strong>Reviewed:</strong> {{ safemeds.formatDate(ind.lastReviewedAt) }}</span>
                @if (ind.batchNumber) {
                  <span><strong>Batch:</strong> <span class="mono-code">{{ ind.batchNumber }}</span></span>
                }
                @if (ind.sourceUrl && ind.sourceLabel) {
                  <span>
                    <strong>Source:</strong>
                    <a
                      [href]="ind.sourceUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="color: var(--accent-fg); font-weight: 700; text-decoration: underline;"
                    >
                      {{ ind.sourceLabel }} &nearr;
                    </a>
                  </span>
                } @else if (ind.isIllustrativeExample) {
                  <span><strong>Note:</strong> Illustrative pilot example</span>
                }
              </div>
            </div>

            <div class="sr-alert-side">
              <div class="sr-report-count">
                <strong>{{ ind.reportCount }}</strong>
                <span>{{ ind.reportCount === 1 ? 'report' : 'reports' }}</span>
              </div>

              <div class="sr-actions">
                <button
                  type="button"
                  class="sr-btn sr-btn--outline"
                  (click)="inspectInChecker(ind)"
                >
                  Check risks
                </button>
                @if (ind.confidenceStatus !== 'official') {
                  <button
                    type="button"
                    class="sr-btn sr-btn--ghost"
                    (click)="openAppealFor(ind.maskedIdentifier)"
                  >
                    Appeal
                  </button>
                }
              </div>
            </div>
          </article>
        } @empty {
          <div class="sr-empty">
            <p style="margin: 0 0 0.75rem;">No medicine safety records match your current filters.</p>
            <button
              type="button"
              class="sr-btn sr-btn--outline"
              (click)="query.set(''); typeFilter.set('all'); statusFilter.set('all')"
            >
              Clear filters
            </button>
          </div>
        }
      </div>

      <section id="appeal-section" class="sr-appeal-card" aria-labelledby="appeal-heading">
        <div>
          <p class="sr-eyebrow">Fair review &amp; batch clarity</p>
          <h2 id="appeal-heading">Request batch review or file an appeal</h2>
        </div>
        <p class="sr-lead">
          If an authentic Ghana FDA-registered product was misreported or an issue applies only to an unauthorized batch or street vendor, submit a reassessment request with your registration details.
        </p>

        @if (submittedAppeal(); as apl) {
          <div class="sr-status-box" role="status">
            Appeal <strong>{{ apl.referenceCode }}</strong> recorded for <code class="mono-code">{{ apl.identifierDisplay }}</code>. Escalation is paused pending moderator and pharmacist review.
          </div>
        } @else {
          <form class="sr-appeal-form" (ngSubmit)="submitAppeal()" novalidate>
            <div class="sr-two-col">
              <div class="sr-field">
                <label for="appeal-identifier" class="sr-label">Product name, batch #, or FDA reg #</label>
                <input
                  id="appeal-identifier"
                  name="appealIdentifier"
                  type="text"
                  class="sr-input"
                  placeholder="e.g. Amlodipine 10mg Batch #AM-409"
                  [ngModel]="appealIdentifier()"
                  (ngModelChange)="appealIdentifier.set($event)"
                  required
                />
              </div>
              <div class="sr-field">
                <label for="appeal-reason" class="sr-label">Reason for reassessment</label>
                <input
                  id="appeal-reason"
                  name="appealReason"
                  type="text"
                  class="sr-input"
                  placeholder="e.g. Valid Ghana FDA certificate; issue limited to unboxed street strips"
                  [ngModel]="appealReason()"
                  (ngModelChange)="appealReason.set($event)"
                  required
                />
              </div>
            </div>

            @if (appealError(); as err) {
              <p class="sr-error" role="alert">{{ err }}</p>
            }

            <div>
              <button type="submit" class="sr-btn sr-btn--primary" [disabled]="isAppealing()">
                {{ isAppealing() ? 'Submitting...' : 'Submit appeal for review' }}
              </button>
            </div>
          </form>
        }
      </section>
    </section>
  `
})
export class SafetyRadarComponent {
  readonly safemeds = inject(SafeMedsService);

  readonly query = signal<string>('');
  readonly typeFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');

  readonly appealIdentifier = signal<string>('');
  readonly appealReason = signal<string>('');
  readonly isAppealing = signal<boolean>(false);
  readonly appealError = signal<string | null>(null);
  readonly submittedAppeal = signal<AppealRecord | null>(null);

  readonly filteredIndicators = computed<MedicineIndicator[]>(() => {
    const q = this.query().trim().toLowerCase();
    const t = this.typeFilter();
    const s = this.statusFilter();

    return this.safemeds.indicators().filter((ind) => {
      if (t !== 'all' && ind.type !== t) return false;
      if (s !== 'all' && ind.confidenceStatus !== s) return false;
      if (q) {
        const hay = `${ind.displayIdentifier} ${ind.summary} ${ind.region} ${ind.fdaRegNumber || ''} ${ind.batchNumber || ''} ${ind.channels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  constructor() {
    effect(() => {
      const prefill = this.safemeds.prefillAppealIdentifier();
      if (prefill) {
        this.appealIdentifier.set(prefill);
        this.safemeds.prefillAppealIdentifier.set('');
      }
    });
  }

  severityTag(ind: MedicineIndicator): string {
    switch (ind.confidenceStatus) {
      case 'verified':
        return 'Verified Unsafe';
      case 'under_review':
        return 'Under Review';
      case 'unverified':
        return 'Unverified';
      case 'official':
        return 'FDA Reference';
      case 'appealed':
        return 'Under Appeal';
      case 'cleared':
        return 'Cleared';
      default:
        return ind.statusLabel || 'Unverified';
    }
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = {
      herbal: 'Herbal / OTC',
      medicine: 'Prescription / Heart Med',
      fda_reg: 'Ghana FDA Reference',
      url: 'Online Seller',
      phone: 'Seller Phone'
    };
    return map[type] || type;
  }

  inspectInChecker(ind: MedicineIndicator): void {
    this.safemeds.navigateTo('check');
    void this.safemeds.checkIdentifier(
      ind.fdaRegNumber && ind.confidenceStatus === 'official' ? ind.fdaRegNumber : ind.maskedIdentifier
    );
  }

  openAppealFor(identifier: string): void {
    this.appealIdentifier.set(identifier);
    if (typeof document !== 'undefined') {
      document.getElementById('appeal-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async submitAppeal(): Promise<void> {
    this.appealError.set(null);
    this.isAppealing.set(true);
    const res = await this.safemeds.submitAppeal({
      identifier: this.appealIdentifier().trim(),
      reason: this.appealReason().trim()
    });
    this.isAppealing.set(false);
    if (!res.ok) {
      this.appealError.set(res.error);
      return;
    }
    this.submittedAppeal.set(res.appeal);
  }
}
