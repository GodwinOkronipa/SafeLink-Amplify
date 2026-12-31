import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AppealRecord, MedicineIndicator } from '../../models/safemeds.model';

type QuickFilter = 'all' | 'high' | 'herbal' | 'heart' | 'under_review' | 'official';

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
      max-width: 960px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 4rem;
      display: grid;
      gap: 1.35rem;
      box-sizing: border-box;
    }

    .sr-header {
      display: grid;
      gap: 0.45rem;
      max-width: 700px;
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
      font-size: clamp(1.85rem, 4.2vw, 2.75rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }

    .sr-summary-line {
      margin: 0.15rem 0 0;
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem 0.65rem;
    }

    .sr-summary-danger {
      color: var(--state-danger-fg);
      font-weight: 800;
    }

    .sr-controls {
      display: grid;
      gap: 0.75rem;
      min-width: 0;
    }

    .sr-input {
      width: 100%;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      min-height: 50px;
      padding: 0.7rem 1rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.98rem;
      line-height: 1.4;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }

    .sr-input:focus {
      outline: none;
      border-color: var(--border-accent);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.16);
    }

    .sr-chips {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      overflow-x: auto;
      padding-bottom: 0.15rem;
      scrollbar-width: none;
    }

    .sr-chips::-webkit-scrollbar {
      display: none;
    }

    .sr-chip {
      min-height: 40px;
      padding: 0.35rem 0.9rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 0.88rem;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }

    .sr-chip.is-selected {
      background: var(--btn-primary-bg);
      border-color: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    .sr-list-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      font-size: 0.84rem;
      color: var(--text-muted);
    }

    .sr-list-kicker {
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    /* Compact Mobile-First Alert Rows (Matching Partners Design Language) */
    .sr-row-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }

    .sr-row-card {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.9rem 1rem;
      border-radius: 18px;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-family: inherit;
      cursor: pointer;
      box-shadow: var(--shadow-subtle);
      transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
    }

    .sr-row-card:hover {
      transform: translateY(-1px);
      border-color: var(--border-accent);
    }

    .sr-row-icon {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 1.15rem;
      flex-shrink: 0;
      border: 1.5px solid var(--border-strong);
      background: var(--state-info-bg);
      color: var(--state-info-fg);
    }

    .sr-row-icon[data-risk="high"] {
      background: var(--state-danger-bg);
      border-color: var(--state-danger-border);
      color: var(--state-danger-fg);
    }

    .sr-row-icon[data-risk="elevated"] {
      background: var(--state-warn-bg);
      border-color: var(--state-warn-border);
      color: var(--state-warn-fg);
    }

    .sr-row-icon[data-risk="official"],
    .sr-row-icon[data-risk="low"] {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-border);
      color: var(--state-safe-fg);
    }

    .sr-row-body {
      flex: 1;
      min-width: 0;
      display: grid;
      gap: 0.25rem;
    }

    .sr-row-title {
      font-size: 0.98rem;
      font-weight: 800;
      line-height: 1.25;
      color: var(--text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sr-row-pill {
      justify-self: start;
      display: inline-flex;
      align-items: center;
      padding: 0.14rem 0.58rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      border: 1px solid var(--state-info-border);
      background: var(--state-info-bg);
      color: var(--state-info-fg);
    }

    .sr-row-pill[data-risk="high"] {
      background: var(--state-danger-bg);
      border-color: var(--state-danger-border);
      color: var(--state-danger-fg);
    }

    .sr-row-pill[data-risk="elevated"] {
      background: var(--state-warn-bg);
      border-color: var(--state-warn-border);
      color: var(--state-warn-fg);
    }

    .sr-row-pill[data-risk="official"],
    .sr-row-pill[data-risk="low"] {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-border);
      color: var(--state-safe-fg);
    }

    .sr-row-sub {
      font-size: 0.82rem;
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sr-row-cta {
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--accent-fg);
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* Dedicated Alert Detail View */
    .sr-detail {
      display: grid;
      gap: 1.15rem;
    }

    .sr-back-btn {
      justify-self: start;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      min-height: 44px;
      padding: 0 0.95rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--accent-fg);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }

    .sr-detail-banner {
      border-radius: 20px;
      padding: 1.45rem 1.5rem;
      display: grid;
      gap: 0.5rem;
      border: 1.5px solid var(--border-hairline);
      background: var(--state-info-bg);
      color: var(--state-info-fg);
    }

    .sr-detail-banner[data-risk="high"] {
      background: var(--state-danger-bg);
      border-color: var(--state-danger-border);
      color: var(--state-danger-fg);
    }

    .sr-detail-banner[data-risk="elevated"] {
      background: var(--state-warn-bg);
      border-color: var(--state-warn-border);
      color: var(--state-warn-fg);
    }

    .sr-detail-banner[data-risk="official"],
    .sr-detail-banner[data-risk="low"] {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-border);
      color: var(--state-safe-fg);
    }

    .sr-detail-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(1.5rem, 3.5vw, 2.15rem);
      font-weight: 600;
      line-height: 1.2;
      color: var(--text-primary);
      overflow-wrap: anywhere;
    }

    .sr-detail-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 20px;
      padding: 1.4rem 1.45rem;
      display: grid;
      gap: 1.1rem;
      box-shadow: var(--shadow-subtle);
    }

    .sr-detail-card h2 {
      margin: 0 0 0.35rem;
      font-size: 0.84rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .sr-detail-narrative {
      margin: 0;
      font-size: 1.03rem;
      line-height: 1.62;
      color: var(--text-primary);
    }

    .sr-spec-grid {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem 1rem;
      padding-top: 0.9rem;
      border-top: 1px solid var(--border-hairline);
    }

    .sr-spec-grid dt {
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }

    .sr-spec-grid dd {
      margin: 0.2rem 0 0;
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--text-primary);
      overflow-wrap: anywhere;
    }

    .sr-detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .sr-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      min-height: 48px;
      padding: 0 1.2rem;
      border-radius: 999px;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      border: 1.5px solid transparent;
      transition: background-color 140ms ease, border-color 140ms ease;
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
      background: var(--bg-surface);
      color: var(--accent-fg);
      border-color: var(--border-accent);
    }

    .sr-btn--ghost {
      background: transparent;
      color: var(--text-secondary);
      border-color: var(--border-strong);
    }

    /* Calm Bottom Accordions */
    .sr-accordions {
      display: grid;
      gap: 0.65rem;
      padding-top: 0.5rem;
      border-top: 1px solid var(--border-hairline);
    }

    .sr-acc-item {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 16px;
      overflow: hidden;
    }

    .sr-acc-trigger {
      width: 100%;
      min-height: 54px;
      padding: 0.85rem 1.15rem;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 700;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      cursor: pointer;
    }

    .sr-acc-icon {
      font-size: 1.25rem;
      color: var(--accent-fg);
      flex-shrink: 0;
    }

    .sr-acc-body {
      padding: 0 1.15rem 1.15rem;
      display: grid;
      gap: 0.9rem;
      color: var(--text-secondary);
      font-size: 0.94rem;
      line-height: 1.55;
    }

    .sr-how-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .sr-how-step {
      padding: 0.85rem;
      border-radius: 12px;
      background: var(--bg-inset);
      border: 1px solid var(--border-hairline);
      display: grid;
      gap: 0.25rem;
    }

    .sr-how-step strong {
      color: var(--text-primary);
      font-size: 0.94rem;
    }

    .sr-how-step p {
      margin: 0;
      font-size: 0.88rem;
    }

    .sr-trend-list {
      display: grid;
      gap: 0.75rem;
    }

    .sr-trend-item {
      padding: 0.85rem 1rem;
      border-radius: 12px;
      background: var(--bg-inset);
      border: 1px solid var(--border-hairline);
      display: grid;
      gap: 0.25rem;
    }

    .sr-trend-item strong {
      color: var(--text-primary);
      font-size: 0.96rem;
    }

    .sr-trend-item p {
      margin: 0;
      font-size: 0.9rem;
    }

    .sr-appeal-form {
      display: grid;
      gap: 0.85rem;
    }

    .sr-field {
      display: grid;
      gap: 0.35rem;
    }

    .sr-label {
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .sr-status-box {
      padding: 0.9rem 1rem;
      border-radius: 12px;
      background: var(--state-safe-bg);
      border: 1px solid var(--state-safe-border);
      color: var(--state-safe-fg);
      font-size: 0.94rem;
      font-weight: 600;
    }

    .sr-error {
      margin: 0;
      padding: 0.8rem 1rem;
      border-radius: 10px;
      background: var(--state-danger-bg);
      border: 1px solid var(--state-danger-border);
      color: var(--state-danger-fg);
      font-size: 0.92rem;
      font-weight: 600;
    }

    .sr-empty {
      grid-column: 1 / -1;
      background: var(--bg-surface);
      border: 1.5px dashed var(--border-strong);
      border-radius: 16px;
      padding: 2rem 1.25rem;
      text-align: center;
      color: var(--text-secondary);
    }

    .mono-code {
      font-family: var(--font-mono, monospace);
      font-size: 0.9em;
    }

    @media (max-width: 720px) {
      .sr-page {
        padding: 1.1rem 0.95rem 3rem;
      }

      .sr-row-list,
      .sr-how-grid,
      .sr-spec-grid {
        grid-template-columns: 1fr;
      }

      .sr-detail-actions .sr-btn {
        width: 100%;
      }
    }
  `],
  template: `
    <section class="sr-page" aria-labelledby="radar-page-title">
      @if (selectedAlert(); as alert) {
        <!-- DEDICATED ALERT DETAIL VIEW -->
        <div class="sr-detail">
          <button type="button" class="sr-back-btn" (click)="closeAlert()">
            &larr; Back to updates
          </button>

          <div class="sr-detail-banner" [attr.data-risk]="alert.riskLevel">
            <span class="sr-row-pill" [attr.data-risk]="alert.riskLevel">
              {{ severityTag(alert) }}
            </span>
            <h1 id="radar-page-title" class="sr-detail-title">{{ alert.displayIdentifier }}</h1>
            <div style="font-size: 0.92rem; font-weight: 600; opacity: 0.92;">
              {{ typeLabel(alert.type) }} &middot; {{ alert.region }}
            </div>
          </div>

          <article class="sr-detail-card">
            <div>
              <h2>Why this was flagged</h2>
              <p class="sr-detail-narrative">{{ alert.summary }}</p>
            </div>

            @if (alert.recommendedAction) {
              <div>
                <h2>What to do next</h2>
                <p class="sr-detail-narrative">{{ alert.recommendedAction }}</p>
              </div>
            }

            <dl class="sr-spec-grid">
              <div>
                <dt>Main issue</dt>
                <dd>{{ safemeds.categoryLabel(alert.primaryCategory) }}</dd>
              </div>
              <div>
                <dt>Region</dt>
                <dd>{{ alert.region }}</dd>
              </div>
              <div>
                <dt>FDA / Batch #</dt>
                <dd class="mono-code">{{ alert.fdaRegNumber || alert.batchNumber || 'None listed on pack' }}</dd>
              </div>
              <div>
                <dt>Last reviewed</dt>
                <dd>{{ safemeds.formatDate(alert.lastReviewedAt) }}</dd>
              </div>
              @if (alert.sourceUrl && alert.sourceLabel) {
                <div style="grid-column: 1 / -1;">
                  <dt>Official source</dt>
                  <dd>
                    <a
                      [href]="alert.sourceUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="color: var(--accent-fg); text-decoration: underline;"
                    >
                      {{ alert.sourceLabel }} &nearr;
                    </a>
                  </dd>
                </div>
              } @else if (alert.isIllustrativeExample) {
                <div style="grid-column: 1 / -1;">
                  <dt>Transparency note</dt>
                  <dd>Illustrative pilot example</dd>
                </div>
              }
            </dl>

            <div class="sr-detail-actions">
              <a
                class="sr-btn sr-btn--primary"
                [href]="buildWhatsAppWarnUrl(alert)"
                target="_blank"
                rel="noopener noreferrer"
              >
                Warn family on WhatsApp &nearr;
              </a>
              <button
                type="button"
                class="sr-btn sr-btn--outline"
                (click)="inspectInChecker(alert)"
              >
                Check for your health profile &rarr;
              </button>
              @if (alert.confidenceStatus !== 'official') {
                <button
                  type="button"
                  class="sr-btn sr-btn--ghost"
                  (click)="openAppealFromDetail(alert.maskedIdentifier)"
                >
                  Report mistake / Appeal
                </button>
              }
            </div>
          </article>
        </div>
      } @else {
        <!-- ALERTS-FIRST COMPACT DIRECTORY VIEW -->
        <header class="sr-header">
          <p class="sr-eyebrow">Ghana medicine safety feed</p>
          <h1 id="radar-page-title" class="sr-title">Medicine Safety Updates</h1>
          <p class="sr-summary-line">
            <span class="sr-summary-danger">{{ verifiedCount() }} Ghana FDA &amp; WHO Alerts</span>
            <span aria-hidden="true">&middot;</span>
            <span>{{ watchlistCount() }} Active Watchlist</span>
          </p>
        </header>

        <div class="sr-controls" role="search" aria-label="Search and filter safety alerts">
          <label for="radar-filter-q" class="sr-only">Search safety alerts</label>
          <input
            id="radar-filter-q"
            type="text"
            class="sr-input"
            placeholder="Search medicine, herbal bottle, FDA #, or region..."
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />

          <div class="sr-chips" role="group" aria-label="Filter updates">
            @for (chip of filterChips; track chip.id) {
              <button
                type="button"
                class="sr-chip"
                [class.is-selected]="quickFilter() === chip.id"
                (click)="quickFilter.set(chip.id)"
              >
                {{ chip.label }}
              </button>
            }
          </div>
        </div>

        <div class="sr-list-head">
          <span class="sr-list-kicker">Safety alerts ({{ filteredIndicators().length }})</span>
          <span>Tap any item for details</span>
        </div>

        <div class="sr-row-list" aria-live="polite">
          @for (ind of filteredIndicators(); track ind.id) {
            <button
              type="button"
              class="sr-row-card"
              (click)="openAlert(ind)"
              [attr.aria-label]="'View safety details for ' + ind.displayIdentifier"
            >
              <span class="sr-row-icon" [attr.data-risk]="ind.riskLevel" aria-hidden="true">
                {{ riskGlyph(ind.riskLevel) }}
              </span>

              <span class="sr-row-body">
                <strong class="sr-row-title">{{ ind.displayIdentifier }}</strong>
                <span class="sr-row-pill" [attr.data-risk]="ind.riskLevel">{{ severityTag(ind) }}</span>
                <span class="sr-row-sub">
                  {{ ind.region }} &middot; {{ ind.sourceLabel || typeLabel(ind.type) }}
                </span>
              </span>

              <span class="sr-row-cta" aria-hidden="true">View &rarr;</span>
            </button>
          } @empty {
            <div class="sr-empty">
              <p style="margin: 0 0 0.75rem;">No safety updates match your filter.</p>
              <button
                type="button"
                class="sr-btn sr-btn--outline"
                (click)="query.set(''); quickFilter.set('all')"
              >
                Clear filters
              </button>
            </div>
          }
        </div>

        <!-- CALM COLLAPSIBLE ACCORDIONS AT THE BOTTOM -->
        <div class="sr-accordions">
          @if (safemeds.overview()?.trends?.length) {
            <article class="sr-acc-item">
              <button
                type="button"
                class="sr-acc-trigger"
                [attr.aria-expanded]="openAccordion() === 'trends'"
                (click)="toggleAccordion('trends')"
              >
                <span>What to watch in Ghana this month</span>
                <span class="sr-acc-icon" aria-hidden="true">{{ openAccordion() === 'trends' ? '−' : '+' }}</span>
              </button>
              @if (openAccordion() === 'trends') {
                <div class="sr-acc-body">
                  <div class="sr-trend-list">
                    @for (trend of safemeds.overview()!.trends; track trend.id) {
                      <div class="sr-trend-item">
                        <span style="font-size: 0.78rem; font-weight: 700; color: var(--accent-fg);">{{ trend.region }} &middot; {{ trend.risk }}</span>
                        <strong>{{ trend.title }}</strong>
                        <p>{{ trend.detail }}</p>
                      </div>
                    }
                  </div>
                </div>
              }
            </article>
          }

          <article class="sr-acc-item">
            <button
              type="button"
              class="sr-acc-trigger"
              [attr.aria-expanded]="openAccordion() === 'how'"
              (click)="toggleAccordion('how')"
            >
              <span>How SafeMeds reviews community alerts</span>
              <span class="sr-acc-icon" aria-hidden="true">{{ openAccordion() === 'how' ? '−' : '+' }}</span>
            </button>
            @if (openAccordion() === 'how') {
              <div class="sr-acc-body">
                <div class="sr-how-grid">
                  <div class="sr-how-step">
                    <strong>1. Family &amp; pharmacist reports</strong>
                    <p>Households submit medicine names, batch numbers, and clues without sharing private medical records.</p>
                  </div>
                  <div class="sr-how-step">
                    <strong>2. Ghana FDA &amp; WHO checks</strong>
                    <p>Moderators verify against official Ghana FDA recalls, WHO alerts, and repeated regional reports.</p>
                  </div>
                  <div class="sr-how-step">
                    <strong>3. Clear confidence labels</strong>
                    <p>Every item clearly distinguishes Official Recalls, Under Review, Unverified, and Official FDA References.</p>
                  </div>
                  <div class="sr-how-step">
                    <strong>4. Fair batch appeals</strong>
                    <p>Licensed pharmacies and distributors can submit registration details so unaffected authentic stock is cleared.</p>
                  </div>
                </div>
              </div>
            }
          </article>

          <article id="appeal-section" class="sr-acc-item">
            <button
              type="button"
              class="sr-acc-trigger"
              [attr.aria-expanded]="openAccordion() === 'appeal'"
              (click)="toggleAccordion('appeal')"
            >
              <span>Request a batch review or file an appeal</span>
              <span class="sr-acc-icon" aria-hidden="true">{{ openAccordion() === 'appeal' ? '−' : '+' }}</span>
            </button>
            @if (openAccordion() === 'appeal') {
              <div class="sr-acc-body">
                <p style="margin: 0;">
                  If an authentic Ghana FDA-registered product was misreported or an alert only applies to a specific unauthorized batch, submit your details for moderator review.
                </p>

                @if (submittedAppeal(); as apl) {
                  <div class="sr-status-box" role="status">
                    Appeal <strong>{{ apl.referenceCode }}</strong> recorded for <code class="mono-code">{{ apl.identifierDisplay }}</code>. Escalation is paused pending moderator review.
                  </div>
                } @else {
                  <form class="sr-appeal-form" (ngSubmit)="submitAppeal()" novalidate>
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
              </div>
            }
          </article>
        </div>
      }
    </section>
  `
})
export class SafetyRadarComponent {
  readonly safemeds = inject(SafeMedsService);

  readonly query = signal<string>('');
  readonly quickFilter = signal<QuickFilter>('all');
  readonly selectedAlertId = signal<string | null>(null);
  readonly openAccordion = signal<'trends' | 'how' | 'appeal' | null>(null);

  readonly appealIdentifier = signal<string>('');
  readonly appealReason = signal<string>('');
  readonly isAppealing = signal<boolean>(false);
  readonly appealError = signal<string | null>(null);
  readonly submittedAppeal = signal<AppealRecord | null>(null);

  readonly filterChips: { id: QuickFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'high', label: 'Recalled / Unsafe' },
    { id: 'herbal', label: 'Herbal & OTC' },
    { id: 'heart', label: 'Heart & BP Meds' },
    { id: 'under_review', label: 'Under Review' },
    { id: 'official', label: 'Official FDA' }
  ];

  readonly verifiedCount = computed(
    () => this.safemeds.indicators().filter((i) => i.confidenceStatus === 'verified').length
  );

  readonly watchlistCount = computed(
    () => this.safemeds.indicators().filter((i) => i.confidenceStatus === 'under_review' || i.confidenceStatus === 'unverified').length
  );

  readonly selectedAlert = computed<MedicineIndicator | null>(() => {
    const id = this.selectedAlertId();
    if (!id) return null;
    return this.safemeds.indicators().find((i) => i.id === id) || null;
  });

  readonly filteredIndicators = computed<MedicineIndicator[]>(() => {
    const q = this.query().trim().toLowerCase();
    const f = this.quickFilter();

    return this.safemeds.indicators().filter((ind) => {
      if (f === 'high' && ind.riskLevel !== 'high' && ind.confidenceStatus !== 'verified') return false;
      if (f === 'herbal' && ind.type !== 'herbal') return false;
      if (f === 'heart' && ind.type !== 'medicine') return false;
      if (f === 'under_review' && ind.confidenceStatus !== 'under_review') return false;
      if (f === 'official' && ind.confidenceStatus !== 'official') return false;

      if (q) {
        const hay = `${ind.displayIdentifier} ${ind.summary} ${ind.region} ${ind.fdaRegNumber || ''} ${ind.batchNumber || ''} ${ind.sourceLabel || ''}`.toLowerCase();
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
        this.selectedAlertId.set(null);
        this.openAccordion.set('appeal');
        this.safemeds.prefillAppealIdentifier.set('');
      }
    });
  }

  openAlert(ind: MedicineIndicator): void {
    this.selectedAlertId.set(ind.id);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  closeAlert(): void {
    this.selectedAlertId.set(null);
  }

  toggleAccordion(key: 'trends' | 'how' | 'appeal'): void {
    this.openAccordion.update((curr) => (curr === key ? null : key));
  }

  riskGlyph(risk: string): string {
    if (risk === 'high') return '!';
    if (risk === 'elevated') return '~';
    return '✓';
  }

  severityTag(ind: MedicineIndicator): string {
    switch (ind.confidenceStatus) {
      case 'verified':
        return 'FDA Recall / Unsafe';
      case 'under_review':
        return 'Under Review';
      case 'unverified':
        return 'Unverified';
      case 'official':
        return 'Official FDA';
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

  buildWhatsAppWarnUrl(ind: MedicineIndicator): string {
    const msg = `SafeMeds Africa Alert (${this.severityTag(ind)}): Please watch out for "${ind.displayIdentifier}" (${ind.region}). ${ind.summary} Check medicines free at https://safemeds.amplify.app or call Ghana FDA 0800 151 000.`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  inspectInChecker(ind: MedicineIndicator): void {
    this.safemeds.navigateTo('check');
    void this.safemeds.checkIdentifier(
      ind.fdaRegNumber && ind.confidenceStatus === 'official' ? ind.fdaRegNumber : ind.maskedIdentifier
    );
  }

  openAppealFromDetail(identifier: string): void {
    this.selectedAlertId.set(null);
    this.appealIdentifier.set(identifier);
    this.openAccordion.set('appeal');
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        document.getElementById('appeal-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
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
