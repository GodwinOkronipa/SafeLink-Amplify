import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';
import { IncidentReportRecord } from '../../models/safelink.model';

@Component({
  selector: 'app-report-incident',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="report-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">COMMUNITY PHARMACOVIGILANCE · ACT 851 &amp; ACT 843 SAFEGUARDS</p>
        <h1 id="report-page-title" class="sl-page-heading">Report an unsafe or unregistered medicine</h1>
        <p class="sl-page-lead">
          Help protect other families and heart patients by reporting unregistered herbal mixtures, unboxed/heat-degraded pills, suspected counterfeits, or unexpected side effects. All reports enter moderator review before raising alert confidence.
        </p>
      </header>

      <!-- Direct Ghana FDA Escalation Strip -->
      <div class="sl-notice-strip" role="note">
        <div>
          <strong>Experiencing chest pain, severe dizziness, or an urgent adverse reaction right now?</strong>
          <p>
            Seek immediate hospital care first. To submit an official adverse drug reaction or counterfeit report to Ghana’s Food and Drugs Authority: Toll-free <strong>0800 151 000</strong> · WhatsApp <strong>055 111 2224</strong> · SMS <strong>4015</strong>.
          </p>
        </div>
        <button type="button" class="sl-btn sl-btn--outline" (click)="safelink.showCsaModal.set(true)">
          Ghana FDA channels
        </button>
      </div>

      @if (submittedReport(); as done) {
        <article class="sl-surface-card sl-confirmation" role="status">
          <div class="sl-state-indicator" data-state="official">
            <span class="sl-state-icon" aria-hidden="true">✓</span>
            <span>Safety report saved &amp; queued for review</span>
          </div>
          <h2>Thank you for protecting your community</h2>
          <p>
            Your report has been recorded under reference <strong>{{ done.referenceCode }}</strong>. Moderators will review the details before updating the public Safety Radar.
          </p>

          <dl class="sl-assessment-grid">
            <div class="sl-assessment-cell">
              <dt>Product recorded</dt>
              <dd><code>{{ done.displayIdentifier }}</code></dd>
            </div>
            <div class="sl-assessment-cell">
              <dt>Safety category</dt>
              <dd>{{ safelink.categoryLabel(done.category) }}</dd>
            </div>
            <div class="sl-assessment-cell">
              <dt>Privacy mode</dt>
              <dd>{{ done.isAnonymous ? 'Anonymous' : 'Private moderator follow-up' }}</dd>
            </div>
          </dl>

          <div class="sl-result-footer-actions">
            <button type="button" class="sl-btn sl-btn--primary" (click)="resetForm()">
              Report another medicine
            </button>
            <button type="button" class="sl-btn sl-btn--outline" (click)="safelink.navigateTo('intel')">
              View Safety Radar
            </button>
          </div>
        </article>
      } @else {
        <!-- Progressive 4-Step Guided Flow -->
        <div class="sl-wizard-card">
          <div class="sl-wizard-progress" aria-label="Reporting progress">
            <div class="sl-wizard-progress__meta">
              <span>Step {{ step() }} of 4</span>
              <span>{{ stepTitle() }}</span>
            </div>
            <div class="sl-stage-progress-track">
              <div class="sl-stage-progress-fill" [style.width.%]="(step() / 4) * 100"></div>
            </div>
          </div>

          <!-- Step 1: What issue did you observe? -->
          @if (step() === 1) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">What medicine safety issue did you encounter?</h2>
              <p class="sl-wizard-hint">Select the category that best describes the product or incident.</p>

              <div class="sl-choice-grid" role="radiogroup" aria-label="Medicine safety category">
                @for (cat of categories; track cat.value) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="category() === cat.value"
                    class="sl-choice-card"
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

          <!-- Step 2: Where was it sold & product name / FDA # -->
          @if (step() === 2) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Where was it sold, and what is the product name or batch?</h2>

              <div class="sl-field-block">
                <span class="sl-field-label">Where was it purchased or advertised?</span>
                <div class="sl-seg-row" role="group" aria-label="Source channel">
                  @for (ch of channels; track ch) {
                    <button
                      type="button"
                      class="sl-seg-btn"
                      [class.is-selected]="channel() === ch"
                      (click)="channel.set(ch)"
                    >
                      {{ ch }}
                    </button>
                  }
                </div>
              </div>

              <div class="sl-field-block">
                <label for="report-identifier-input" class="sl-field-label">
                  Medicine name, herbal brand, batch #, or Ghana FDA #
                </label>
                <input
                  id="report-identifier-input"
                  name="identifier"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. Omama Herbal Mixture, Amlodipine 10mg Batch #AM-409"
                  [ngModel]="identifier()"
                  (ngModelChange)="identifier.set($event)"
                  autocomplete="off"
                  spellcheck="false"
                />
              </div>
            </div>
          }

          <!-- Step 3: Details & region -->
          @if (step() === 3) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Share what you observed</h2>

              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="report-region-select" class="sl-field-label">Region or community</label>
                  <select
                    id="report-region-select"
                    name="region"
                    class="sl-input"
                    [ngModel]="region()"
                    (ngModelChange)="region.set($event)"
                  >
                    @for (r of regions; track r) {
                      <option [value]="r">{{ r }}</option>
                    }
                  </select>
                </div>

                <div class="sl-field-block">
                  <span class="sl-field-label">Packaging clues observed (optional)</span>
                  <div class="sl-check-row">
                    @for (ev of evidenceOptions; track ev) {
                      <label class="sl-checkbox-chip">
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

              <div class="sl-field-block">
                <label for="report-summary-input" class="sl-field-label">
                  Describe the packaging, seller claims, or health effect noticed
                </label>
                <textarea
                  id="report-summary-input"
                  name="summary"
                  class="sl-textarea"
                  rows="4"
                  placeholder="For example: Bought loose blood-pressure strips without a box; bottle claimed to cure hypertension in 7 days with no FDA number."
                  [ngModel]="summary()"
                  (ngModelChange)="summary.set($event)"
                ></textarea>
                <p class="sl-help-text">
                  Do not include personal patient names, hospital folder numbers, or Ghana Card numbers.
                </p>
              </div>
            </div>
          }

          <!-- Step 4: Privacy, Consent & Submit -->
          @if (step() === 4) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Privacy preference and consent</h2>
              <p class="sl-wizard-hint">
                Reporter identity is never published. Choose whether to remain completely anonymous or share private contact details strictly for moderator/pharmacist follow-up.
              </p>

              <div class="sl-seg-row" role="group" aria-label="Anonymity preference">
                <button
                  type="button"
                  class="sl-seg-btn"
                  [class.is-selected]="isAnonymous()"
                  (click)="isAnonymous.set(true)"
                >
                  Submit anonymously (Recommended)
                </button>
                <button
                  type="button"
                  class="sl-seg-btn"
                  [class.is-selected]="!isAnonymous()"
                  (click)="isAnonymous.set(false)"
                >
                  Allow private pharmacist/moderator follow-up
                </button>
              </div>

              @if (!isAnonymous()) {
                <div class="sl-field-block" style="margin-top: 1rem;">
                  <label for="followup-contact-input" class="sl-field-label">
                    Private follow-up phone or email (withheld from public radar)
                  </label>
                  <input
                    id="followup-contact-input"
                    name="followUpContact"
                    type="text"
                    class="sl-input"
                    placeholder="Phone or email for moderators only"
                    [ngModel]="followUpContact()"
                    (ngModelChange)="followUpContact.set($event)"
                  />
                </div>
              }

              <div class="sl-review-box">
                <div><strong>Category:</strong> {{ safelink.categoryLabel(category()) }}</div>
                <div><strong>Source:</strong> {{ channel() }}</div>
                <div><strong>Product:</strong> <code>{{ identifier() }}</code></div>
                <div><strong>Region:</strong> {{ region() }}</div>
              </div>

              <label class="sl-consent-row">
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
            <p class="sl-inline-error" role="alert">{{ err }}</p>
          }

          <div class="sl-wizard-footer">
            @if (step() > 1) {
              <button type="button" class="sl-btn sl-btn--outline" (click)="prevStep()">
                Back
              </button>
            } @else {
              <span></span>
            }

            @if (step() < 4) {
              <button type="button" class="sl-btn sl-btn--primary" (click)="nextStep()">
                Continue
              </button>
            } @else {
              <button
                type="button"
                class="sl-btn sl-btn--primary"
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
export class ReportIncidentComponent {
  readonly safelink = inject(SafeLinkService);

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
  readonly submittedReport = signal<IncidentReportRecord | null>(null);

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
      const prefill = this.safelink.prefillReportIdentifier();
      if (prefill) {
        this.identifier.set(prefill);
        this.safelink.prefillReportIdentifier.set('');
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
    const res = await this.safelink.submitIncidentReport({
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
