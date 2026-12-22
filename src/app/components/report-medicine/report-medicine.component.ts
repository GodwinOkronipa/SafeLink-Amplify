import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { MedicineReportRecord } from '../../models/safemeds.model';

@Component({
  selector: 'app-report-medicine',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

    .rm-page {
      max-width: 920px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
      display: grid;
      gap: 1.75rem;
    }

    .rm-header {
      display: grid;
      gap: 0.7rem;
    }

    .rm-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--emerald-mid, #1a6b5a);
    }

    .rm-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2rem, 4.5vw, 2.85rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .rm-lead {
      margin: 0;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    .rm-helpline {
      background: var(--state-danger-bg, #fdf2f2);
      border: 1.5px solid var(--state-danger-border, #f0b8ba);
      border-radius: 16px;
      padding: 1.25rem 1.4rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .rm-helpline-copy {
      flex: 1 1 320px;
      display: grid;
      gap: 0.35rem;
    }

    .rm-helpline-copy strong {
      font-size: 1.05rem;
      color: var(--state-danger-fg, #a61e22);
    }

    .rm-helpline-copy p {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.55;
      color: var(--text-primary, #13231f);
    }

    .rm-helpline-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .rm-wizard {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 22px;
      padding: 2rem;
      display: grid;
      gap: 1.75rem;
      box-shadow: var(--shadow-subtle, 0 12px 32px -16px rgba(13, 74, 62, 0.14));
    }

    .rm-progress {
      display: grid;
      gap: 0.65rem;
    }

    .rm-progress-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--emerald-deep, #0d4a3e);
    }

    .rm-progress-track {
      width: 100%;
      height: 10px;
      border-radius: 999px;
      background: var(--bg-muted, #f1f5f2);
      overflow: hidden;
    }

    .rm-progress-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--emerald-deep, #0d4a3e);
      transition: width 240ms ease;
    }

    .rm-body {
      display: grid;
      gap: 1.25rem;
    }

    .rm-question {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(1.45rem, 3vw, 1.9rem);
      font-weight: 600;
      line-height: 1.22;
      color: var(--text-primary, #13231f);
    }

    .rm-hint {
      margin: 0;
      font-size: 1.02rem;
      line-height: 1.55;
      color: var(--text-secondary, #435751);
    }

    .rm-choice-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.9rem;
    }

    .rm-choice-card {
      width: 100%;
      min-height: 82px;
      padding: 1.1rem 1.2rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      text-align: left;
      font-family: inherit;
      cursor: pointer;
      display: grid;
      gap: 0.3rem;
      align-content: center;
      transition: border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
    }

    .rm-choice-card strong {
      font-size: 1.04rem;
      line-height: 1.3;
      color: var(--text-primary, #13231f);
    }

    .rm-choice-card span {
      font-size: 0.94rem;
      line-height: 1.45;
      color: var(--text-secondary, #435751);
    }

    .rm-choice-card:hover {
      border-color: var(--emerald-mid, #1a6b5a);
      background: var(--bg-surface, #ffffff);
    }

    .rm-choice-card.is-selected {
      border-color: var(--emerald-deep, #0d4a3e);
      background: var(--state-safe-bg, #ecf8f3);
      box-shadow: 0 0 0 2px rgba(13, 74, 62, 0.16);
    }

    .rm-choice-card.is-selected strong {
      color: var(--emerald-deep, #0d4a3e);
    }

    .rm-field {
      display: grid;
      gap: 0.5rem;
    }

    .rm-label {
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .rm-input,
    .rm-textarea {
      width: 100%;
      min-width: 0;
      min-height: 54px;
      padding: 0.8rem 1rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 1.02rem;
      line-height: 1.45;
    }

    .rm-textarea {
      min-height: 120px;
      resize: vertical;
    }

    .rm-input:focus,
    .rm-textarea:focus {
      outline: none;
      border-color: var(--emerald-deep, #0d4a3e);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.15);
    }

    .rm-seg-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .rm-seg-btn {
      min-height: 50px;
      padding: 0.65rem 1.05rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 0.96rem;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 150ms ease, background-color 150ms ease;
    }

    .rm-seg-btn.is-selected {
      background: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .rm-two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.15rem;
      align-items: start;
    }

    .rm-check-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .rm-check-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 46px;
      padding: 0.45rem 0.9rem;
      border-radius: 10px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      font-size: 0.95rem;
      font-weight: 500;
      color: var(--text-primary, #13231f);
      cursor: pointer;
    }

    .rm-check-chip input {
      width: 19px;
      height: 19px;
      accent-color: var(--emerald-deep, #0d4a3e);
    }

    .rm-help {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.5;
      color: var(--text-muted, #5c716b);
    }

    .rm-review-box {
      background: var(--bg-muted, #f1f5f2);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 14px;
      padding: 1.15rem 1.25rem;
      display: grid;
      gap: 0.45rem;
      font-size: 1rem;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .rm-consent {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 1rem;
      border-radius: 12px;
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
      font-size: 0.98rem;
      line-height: 1.55;
      color: var(--text-primary, #13231f);
      cursor: pointer;
    }

    .rm-consent input {
      margin-top: 0.25rem;
      width: 22px;
      height: 22px;
      flex-shrink: 0;
      accent-color: var(--emerald-deep, #0d4a3e);
    }

    .rm-error {
      margin: 0;
      padding: 0.9rem 1rem;
      border-radius: 12px;
      background: var(--state-danger-bg, #fdf2f2);
      border: 1px solid var(--state-danger-border, #f0b8ba);
      color: var(--state-danger-fg, #a61e22);
      font-size: 0.98rem;
      font-weight: 500;
    }

    .rm-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
      padding-top: 0.5rem;
      border-top: 1px solid var(--border-hairline, #dde5e0);
    }

    .rm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 52px;
      padding: 0.7rem 1.45rem;
      border-radius: 12px;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1.5px solid transparent;
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .rm-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .rm-btn--primary {
      background: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .rm-btn--primary:hover:not(:disabled) {
      background: var(--emerald-mid, #1a6b5a);
    }

    .rm-btn--outline {
      background: var(--bg-surface, #ffffff);
      color: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
    }

    .rm-btn--outline:hover:not(:disabled) {
      background: var(--bg-muted, #f1f5f2);
    }

    .rm-confirm {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--state-safe-border, #a7dec8);
      border-radius: 22px;
      padding: 2rem;
      display: grid;
      gap: 1.25rem;
      box-shadow: var(--shadow-subtle, 0 12px 32px -16px rgba(13, 74, 62, 0.14));
    }

    .rm-confirm-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      width: fit-content;
      padding: 0.45rem 0.9rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-weight: 700;
      font-size: 0.95rem;
    }

    .rm-confirm h2 {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.85rem;
      color: var(--text-primary, #13231f);
    }

    .rm-summary-grid {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .rm-summary-cell {
      background: var(--bg-muted, #f1f5f2);
      border-radius: 12px;
      padding: 1rem;
      display: grid;
      gap: 0.25rem;
    }

    .rm-summary-cell dt {
      font-size: 0.85rem;
      color: var(--text-muted, #5c716b);
      font-weight: 600;
    }

    .rm-summary-cell dd {
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .rm-confirm-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    @media (max-width: 720px) {
      .rm-page {
        padding: 1.25rem 1rem 3rem;
      }

      .rm-wizard,
      .rm-confirm {
        padding: 1.35rem;
      }

      .rm-choice-grid,
      .rm-two-col,
      .rm-summary-grid {
        grid-template-columns: 1fr;
      }

      .rm-helpline-actions {
        width: 100%;
      }

      .rm-helpline-actions .rm-btn {
        flex: 1 1 auto;
      }

      .rm-footer .rm-btn {
        flex: 1 1 140px;
      }
    }
  `],
  template: `
    <section class="rm-page" aria-labelledby="report-page-title">
      <header class="rm-header">
        <p class="rm-eyebrow">Community reporting · Privacy protected</p>
        <h1 id="report-page-title" class="rm-title">Report an unsafe or unregistered medicine</h1>
        <p class="rm-lead">
          Help protect other families and heart patients by reporting unregistered herbal mixtures, loose or heat-damaged pills, suspected counterfeits, or unexpected side effects. Every report is reviewed by moderators first.
        </p>
      </header>

      <div class="rm-helpline" role="note">
        <div class="rm-helpline-copy">
          <strong>Urgent reaction? Get hospital care first.</strong>
          <p>
            Official Ghana FDA medicine safety helpline: Toll-free <strong>0800 151 000</strong> · WhatsApp <strong>055 111 2224</strong> · SMS <strong>4015</strong>.
          </p>
        </div>
        <div class="rm-helpline-actions">
          <a class="rm-btn rm-btn--primary" href="tel:0800151000">Call 0800 151 000</a>
          <button type="button" class="rm-btn rm-btn--outline" (click)="safemeds.showFdaModal.set(true)">
            All FDA channels
          </button>
        </div>
      </div>

      @if (submittedReport(); as done) {
        <article class="rm-confirm" role="status">
          <div class="rm-confirm-badge">
            <span aria-hidden="true">✓</span>
            <span>Safety report saved for review</span>
          </div>
          <h2>Thank you for protecting your community</h2>
          <p class="rm-lead">
            Your report is saved under reference <strong>{{ done.referenceCode }}</strong>. Moderators will review the details before updating the public Safety Radar.
          </p>

          <dl class="rm-summary-grid">
            <div class="rm-summary-cell">
              <dt>Product recorded</dt>
              <dd><code>{{ done.displayIdentifier }}</code></dd>
            </div>
            <div class="rm-summary-cell">
              <dt>Safety category</dt>
              <dd>{{ safemeds.categoryLabel(done.category) }}</dd>
            </div>
            <div class="rm-summary-cell">
              <dt>Privacy mode</dt>
              <dd>{{ done.isAnonymous ? 'Anonymous' : 'Private follow-up' }}</dd>
            </div>
          </dl>

          <div class="rm-confirm-actions">
            <button type="button" class="rm-btn rm-btn--primary" (click)="resetForm()">
              Report another medicine
            </button>
            <button type="button" class="rm-btn rm-btn--outline" (click)="safemeds.navigateTo('radar')">
              View Safety Radar
            </button>
          </div>
        </article>
      } @else {
        <div class="rm-wizard">
          <div class="rm-progress" aria-label="Reporting progress">
            <div class="rm-progress-meta">
              <span>Step {{ step() }} of 4</span>
              <span>{{ stepTitle() }}</span>
            </div>
            <div class="rm-progress-track">
              <div class="rm-progress-fill" [style.width.%]="(step() / 4) * 100"></div>
            </div>
          </div>

          @if (step() === 1) {
            <div class="rm-body">
              <h2 class="rm-question">What medicine safety issue did you encounter?</h2>
              <p class="rm-hint">Tap the card that best describes the medicine or reaction.</p>

              <div class="rm-choice-grid" role="radiogroup" aria-label="Medicine safety category">
                @for (cat of categories; track cat.value) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="category() === cat.value"
                    class="rm-choice-card"
                    [class.is-selected]="category() === cat.value"
                    (click)="category.set(cat.value)"
                  >
                    <strong>{{ cat.label }}</strong>
                    <span>{{ cat.desc }}</span>
                  </button>
                }
              </div>
            </div>
          }

          @if (step() === 2) {
            <div class="rm-body">
              <h2 class="rm-question">Where was it sold, and what is the product name?</h2>

              <div class="rm-field">
                <span class="rm-label">Where was it purchased or advertised?</span>
                <div class="rm-seg-row" role="group" aria-label="Source channel">
                  @for (ch of channels; track ch) {
                    <button
                      type="button"
                      class="rm-seg-btn"
                      [class.is-selected]="channel() === ch"
                      (click)="channel.set(ch)"
                    >
                      {{ ch }}
                    </button>
                  }
                </div>
              </div>

              <div class="rm-field">
                <label for="report-identifier-input" class="rm-label">
                  Medicine name, herbal brand, batch #, or Ghana FDA #
                </label>
                <input
                  id="report-identifier-input"
                  name="identifier"
                  type="text"
                  class="rm-input"
                  placeholder="e.g. Omama Herbal Mixture, Amlodipine 10mg Batch #AM-409"
                  [ngModel]="identifier()"
                  (ngModelChange)="identifier.set($event)"
                  autocomplete="off"
                  spellcheck="false"
                />
              </div>
            </div>
          }

          @if (step() === 3) {
            <div class="rm-body">
              <h2 class="rm-question">Share what you observed</h2>

              <div class="rm-two-col">
                <div class="rm-field">
                  <label for="report-region-select" class="rm-label">Region or community</label>
                  <select
                    id="report-region-select"
                    name="region"
                    class="rm-input"
                    [ngModel]="region()"
                    (ngModelChange)="region.set($event)"
                  >
                    @for (r of regions; track r) {
                      <option [value]="r">{{ r }}</option>
                    }
                  </select>
                </div>

                <div class="rm-field">
                  <span class="rm-label">Packaging clues observed (optional)</span>
                  <div class="rm-check-row">
                    @for (ev of evidenceOptions; track ev) {
                      <label class="rm-check-chip">
                        <input
                          type="checkbox"
                          [checked]="evidenceTypes().has(ev)"
                          (change)="toggleEvidence(ev)"
                        />
                        <span>{{ ev }}</span>
                      </label>
                    }
                  </div>
                </div>
              </div>

              <div class="rm-field">
                <label for="report-summary-input" class="rm-label">
                  Describe the packaging, seller claims, or health effect noticed
                </label>
                <textarea
                  id="report-summary-input"
                  name="summary"
                  class="rm-textarea"
                  rows="4"
                  placeholder="For example: Bought loose blood-pressure strips without a box; bottle claimed to cure hypertension in 7 days with no FDA number."
                  [ngModel]="summary()"
                  (ngModelChange)="summary.set($event)"
                ></textarea>
                <p class="rm-help">
                  Do not include personal patient names, hospital folder numbers, or Ghana Card numbers.
                </p>
              </div>
            </div>
          }

          @if (step() === 4) {
            <div class="rm-body">
              <h2 class="rm-question">Privacy preference and consent</h2>
              <p class="rm-hint">
                Your identity is never shown publicly. Stay completely anonymous, or leave private contact details for moderator follow-up only.
              </p>

              <div class="rm-seg-row" role="group" aria-label="Anonymity preference">
                <button
                  type="button"
                  class="rm-seg-btn"
                  [class.is-selected]="isAnonymous()"
                  (click)="isAnonymous.set(true)"
                >
                  Submit anonymously (Recommended)
                </button>
                <button
                  type="button"
                  class="rm-seg-btn"
                  [class.is-selected]="!isAnonymous()"
                  (click)="isAnonymous.set(false)"
                >
                  Allow private follow-up
                </button>
              </div>

              @if (!isAnonymous()) {
                <div class="rm-field">
                  <label for="followup-contact-input" class="rm-label">
                    Private phone or email (kept off the public radar)
                  </label>
                  <input
                    id="followup-contact-input"
                    name="followUpContact"
                    type="text"
                    class="rm-input"
                    placeholder="Phone or email for moderators only"
                    [ngModel]="followUpContact()"
                    (ngModelChange)="followUpContact.set($event)"
                  />
                </div>
              }

              <div class="rm-review-box">
                <div><strong>Category:</strong> {{ safemeds.categoryLabel(category()) }}</div>
                <div><strong>Source:</strong> {{ channel() }}</div>
                <div><strong>Product:</strong> <code>{{ identifier() }}</code></div>
                <div><strong>Region:</strong> {{ region() }}</div>
              </div>

              <label class="rm-consent">
                <input
                  type="checkbox"
                  [checked]="consentGiven()"
                  (change)="consentGiven.set(!consentGiven())"
                />
                <span>
                  I confirm this report reflects a genuine medicine safety concern and omits private personal health records, in line with Ghana’s Data Protection Act (Act 843).
                </span>
              </label>
            </div>
          }

          @if (formError(); as err) {
            <p class="rm-error" role="alert">{{ err }}</p>
          }

          <div class="rm-footer">
            @if (step() > 1) {
              <button type="button" class="rm-btn rm-btn--outline" (click)="prevStep()">
                Back
              </button>
            } @else {
              <span></span>
            }

            @if (step() < 4) {
              <button type="button" class="rm-btn rm-btn--primary" (click)="nextStep()">
                Continue
              </button>
            } @else {
              <button
                type="button"
                class="rm-btn rm-btn--primary"
                [disabled]="isSubmitting()"
                (click)="onSubmit()"
              >
                {{ isSubmitting() ? 'Submitting...' : 'Submit safety report' }}
              </button>
            }
          </div>
        </div>
      }
    </section>
  `
})
export class ReportMedicineComponent {
  readonly safemeds = inject(SafeMedsService);

  readonly step = signal<number>(1);
  readonly category = signal<string>('unregistered_herbal');
  readonly channel = signal<string>('Open Market');
  readonly identifier = signal<string>('');
  readonly region = signal<string>('Greater Accra');
  readonly summary = signal<string>('');
  readonly evidenceTypes = signal<Set<string>>(new Set());
  readonly isAnonymous = signal<boolean>(true);
  readonly followUpContact = signal<string>('');
  readonly consentGiven = signal<boolean>(false);

  readonly isSubmitting = signal<boolean>(false);
  readonly formError = signal<string | null>(null);
  readonly submittedReport = signal<MedicineReportRecord | null>(null);

  readonly categories = [
    {
      value: 'unregistered_herbal',
      label: 'Unregistered herbal / OTC',
      desc: 'No Ghana FDA number on bottle or miracle-cure claims'
    },
    {
      value: 'adulterated_otc',
      label: 'Suspected hidden drugs',
      desc: 'Herbal mix or street tablets suspected of hiding painkillers/steroids'
    },
    {
      value: 'counterfeit_suspected',
      label: 'Suspected counterfeit batch',
      desc: 'Fake packaging, spelling errors, or ineffective heart/BP medication'
    },
    {
      value: 'degraded_storage',
      label: 'Loose / heat-degraded strips',
      desc: 'Cut blister strips sold in open sun without box or expiry date'
    },
    {
      value: 'adverse_reaction',
      label: 'Unexpected side effect',
      desc: 'Blood-pressure spike, dizziness, rash, or adverse reaction after taking'
    },
    {
      value: 'expired_repackaged',
      label: 'Expired or tampered seal',
      desc: 'Altered expiry date, broken seal, or repackaged tablets'
    }
  ];

  readonly channels = [
    'Open Market',
    'Street Peddler',
    'Commercial Bus',
    'WhatsApp / Social Media',
    'Unlicensed Chemical Shop',
    'Licensed Pharmacy / OTCMS'
  ];

  readonly regions = [
    'Greater Accra',
    'Volta Region (Ho & Sogakope)',
    'Ashanti Region (Kumasi)',
    'Central Region',
    'Eastern Region',
    'Western Region',
    'Northern Region',
    'National / Online Delivery'
  ];

  readonly evidenceOptions = [
    'No FDA reg number',
    'Missing outer box',
    'Broken seal',
    'Label photo',
    'WhatsApp claim',
    'Unexpected BP spike'
  ];

  readonly stepTitle = computed(() => {
    switch (this.step()) {
      case 1:
        return 'Safety issue';
      case 2:
        return 'Source & product';
      case 3:
        return 'Observations';
      default:
        return 'Privacy & submit';
    }
  });

  constructor() {
    effect(() => {
      const prefill = this.safemeds.prefillReportIdentifier();
      if (prefill) {
        this.identifier.set(prefill);
        this.safemeds.prefillReportIdentifier.set('');
      }
    });
  }

  toggleEvidence(label: string): void {
    const next = new Set(this.evidenceTypes());
    if (next.has(label)) {
      next.delete(label);
    } else {
      next.add(label);
    }
    this.evidenceTypes.set(next);
  }

  prevStep(): void {
    this.formError.set(null);
    this.step.update((s) => Math.max(1, s - 1));
  }

  nextStep(): void {
    this.formError.set(null);
    if (this.step() === 2 && this.identifier().trim().length < 2) {
      this.formError.set('Please enter the medicine name, herbal product, batch #, or Ghana FDA #.');
      return;
    }
    if (this.step() === 3 && this.summary().trim().length < 10) {
      this.formError.set('Please briefly describe what you noticed (at least 10 characters).');
      return;
    }
    this.step.update((s) => Math.min(4, s + 1));
  }

  async onSubmit(): Promise<void> {
    this.formError.set(null);
    if (!this.consentGiven()) {
      this.formError.set('Please confirm the accuracy and privacy checkbox before submitting.');
      return;
    }
    this.isSubmitting.set(true);
    const res = await this.safemeds.submitMedicineReport({
      identifier: this.identifier().trim(),
      category: this.category(),
      channel: this.channel(),
      region: this.region(),
      summary: this.summary().trim(),
      evidenceTypes: Array.from(this.evidenceTypes()),
      isAnonymous: this.isAnonymous(),
      followUpContact: this.isAnonymous() ? '' : this.followUpContact().trim()
    });
    this.isSubmitting.set(false);
    if (!res.ok) {
      this.formError.set(res.error);
      return;
    }
    this.submittedReport.set(res.report);
  }

  resetForm(): void {
    this.submittedReport.set(null);
    this.step.set(1);
    this.identifier.set('');
    this.summary.set('');
    this.evidenceTypes.set(new Set());
    this.consentGiven.set(false);
    this.formError.set(null);
  }
}
