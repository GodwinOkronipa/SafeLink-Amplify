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
        <p class="sl-eyebrow">MODERATED REPORTING · ACT 843 PRIVACY SAFEGUARDS</p>
        <h1 id="report-page-title" class="sl-page-heading">Report suspicious activity</h1>
        <p class="sl-page-lead">
          Share a suspicious website, link, or phone number so moderators can review it and help warn others. All submissions enter human review before public listing.
        </p>
      </header>

      <!-- Direct Ghana CSA Escalation Strip -->
      <div class="sl-notice-strip" role="note">
        <div>
          <strong>Need urgent help with active theft, threats, or blackmail?</strong>
          <p>
            SafeLink supports community prevention and does not replace law enforcement. Contact Ghana’s Cyber Security Authority directly: Call or SMS <strong>292</strong> · WhatsApp <strong>0501603111</strong> · <strong>report&#64;csa.gov.gh</strong>.
          </p>
        </div>
        <button type="button" class="sl-btn sl-btn--outline" (click)="safelink.showCsaModal.set(true)">
          CSA channels
        </button>
      </div>

      @if (submittedReport(); as done) {
        <article class="sl-surface-card sl-confirmation" role="status">
          <div class="sl-state-indicator" data-state="official">
            <span class="sl-state-icon" aria-hidden="true">✓</span>
            <span>Report queued for moderation</span>
          </div>
          <h2>Thank you for helping protect your community</h2>
          <p>
            Your submission has been recorded under reference <strong>{{ done.referenceCode }}</strong>. Moderators will review the details before updating threat confidence.
          </p>

          <dl class="sl-assessment-grid">
            <div class="sl-assessment-cell">
              <dt>Checked / stored as</dt>
              <dd><code>{{ done.displayIdentifier }}</code></dd>
            </div>
            <div class="sl-assessment-cell">
              <dt>Category</dt>
              <dd>{{ safelink.categoryLabel(done.category) }}</dd>
            </div>
            <div class="sl-assessment-cell">
              <dt>Privacy mode</dt>
              <dd>{{ done.isAnonymous ? 'Anonymous' : 'Private moderator follow-up' }}</dd>
            </div>
          </dl>

          <div class="sl-result-footer-actions">
            <button type="button" class="sl-btn sl-btn--primary" (click)="resetForm()">
              Report another incident
            </button>
            <button type="button" class="sl-btn sl-btn--outline" (click)="safelink.navigateTo('intel')">
              View threat intelligence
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

          <!-- Step 1: What happened? -->
          @if (step() === 1) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">What kind of suspicious activity did you encounter?</h2>
              <p class="sl-wizard-hint">Choose the option that best fits what happened.</p>

              <div class="sl-choice-grid" role="radiogroup" aria-label="Incident category">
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

          <!-- Step 2: Where did it happen & contact/link -->
          @if (step() === 2) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Where did it happen, and what link or number was involved?</h2>

              <div class="sl-field-block">
                <span class="sl-field-label">Platform or channel</span>
                <div class="sl-seg-row" role="group" aria-label="Platform or channel">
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
                  Suspicious website link, domain, or phone number
                </label>
                <input
                  id="report-identifier-input"
                  name="identifier"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. example-prize-claim.com or +233 24 000 4192"
                  [ngModel]="identifier()"
                  (ngModelChange)="identifier.set($event)"
                  autocomplete="off"
                  spellcheck="false"
                />
                @if (defangPreview()) {
                  <p class="sl-help-text">
                    Stored safely in defanged form: <code>{{ defangPreview() }}</code>. SafeLink never opens submitted links.
                  </p>
                }
              </div>
            </div>
          }

          <!-- Step 3: Brief summary & region -->
          @if (step() === 3) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Tell us briefly what happened</h2>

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
                  <span class="sl-field-label">Supporting evidence you have (optional)</span>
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
                  What did the message, website, or caller ask you to do?
                </label>
                <textarea
                  id="report-summary-input"
                  name="summary"
                  class="sl-textarea"
                  rows="4"
                  placeholder="For example: They asked me to click a link and pay GHS 50 via Mobile Money to claim a prize."
                  [ngModel]="summary()"
                  (ngModelChange)="summary.set($event)"
                ></textarea>
                <p class="sl-help-text">
                  Do not include private chats, Ghana Card numbers, or photos of innocent people.
                </p>
              </div>
            </div>
          }

          <!-- Step 4: Privacy, Consent & Submit -->
          @if (step() === 4) {
            <div class="sl-wizard-body">
              <h2 class="sl-wizard-question">Privacy preference and consent</h2>
              <p class="sl-wizard-hint">
                Your identity is never published. Choose whether you want to remain completely anonymous or share a private contact strictly for moderator verification.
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
                  Allow private moderator follow-up
                </button>
              </div>

              @if (!isAnonymous()) {
                <div class="sl-field-block" style="margin-top: 1rem;">
                  <label for="followup-contact-input" class="sl-field-label">
                    Private follow-up phone or email (withheld from all public views)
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
                <div><strong>Channel:</strong> {{ channel() }}</div>
                <div><strong>Identifier:</strong> <code>{{ defangPreview() || identifier() }}</code></div>
                <div><strong>Region:</strong> {{ region() }}</div>
              </div>

              <label class="sl-consent-row">
                <input
                  type="checkbox"
                  [checked]="consentGiven()"
                  (change)="consentGiven.set(!consentGiven())"
                />
                <span>
                  I confirm this report reflects a genuine concern and does not include private third-party personal documents, in line with Ghana’s Data Protection Act, 2012 (Act 843).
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
                {{ isSubmitting() ? 'Submitting...' : 'Submit report for review' }}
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

  readonly step = signal<1 | 2 | 3 | 4>(1);
  readonly stepTitle = computed(() => {
    const titles: Record<number, string> = {
      1: 'What happened',
      2: 'Channel & contact or link',
      3: 'Incident details',
      4: 'Privacy & review'
    };
    return titles[this.step()];
  });

  readonly categories = [
    { value: 'phishing', label: 'Phishing', desc: 'Fake prize, login, or verification messages' },
    { value: 'suspicious_phone', label: 'Suspicious phone number', desc: 'Unusual calls or WhatsApp requests' },
    { value: 'financial_scam', label: 'Financial scam', desc: 'Mobile Money reversals or fake investment fees' },
    { value: 'impersonation', label: 'Impersonation', desc: 'Pretending to be telecom staff, schools, or officials' },
    { value: 'online_harassment', label: 'Online harassment', desc: 'Threats, blackmail, or targeted intimidation' },
    { value: 'suspicious_website', label: 'Suspicious website', desc: 'Deceptive web portals or lookalike domains' },
    { value: 'spam_unsolicited', label: 'Spam & unsolicited contact', desc: 'Repeated deceptive chain messages' },
    { value: 'other_abuse', label: 'Other online abuse', desc: 'Another digital safety concern' }
  ];

  readonly channels = ['WhatsApp', 'SMS / Phone Call', 'Website / Link', 'Facebook / Instagram', 'Email'];
  readonly regions = [
    'Volta Region (Sogakope / Ho / Ketu)',
    'Greater Accra',
    'Ashanti Region',
    'Eastern Region',
    'Central Region',
    'Northern Region',
    'Other Ghana / West Africa'
  ];
  readonly evidenceOptions = ['Message text', 'Call log', 'MoMo reference', 'Defanged URL'];

  readonly category = signal<string>('phishing');
  readonly channel = signal<string>('WhatsApp');
  readonly identifier = signal<string>('');
  readonly region = signal<string>('Volta Region (Sogakope / Ho / Ketu)');
  readonly summary = signal<string>('');
  readonly evidenceTypes = signal<Set<string>>(new Set());
  readonly isAnonymous = signal<boolean>(true);
  readonly followUpContact = signal<string>('');
  readonly consentGiven = signal<boolean>(false);

  readonly isSubmitting = signal<boolean>(false);
  readonly formError = signal<string | null>(null);
  readonly submittedReport = signal<IncidentReportRecord | null>(null);

  readonly defangPreview = computed(() => {
    const raw = this.identifier().trim();
    if (!raw || /^\+?\d[\d\s()-]{6,}$/.test(raw)) return '';
    return raw.replace(/^https:\/\//i, 'hxxps://').replace(/^http:\/\//i, 'hxxp://').replace(/\./g, '[.]');
  });

  constructor() {
    effect(() => {
      const prefill = this.safelink.prefillReportIdentifier();
      if (prefill) {
        this.identifier.set(prefill);
        this.step.set(2);
        this.safelink.prefillReportIdentifier.set('');
      }
    });
  }

  toggleEvidence(item: string): void {
    const next = new Set(this.evidenceTypes());
    if (next.has(item)) next.delete(item);
    else next.add(item);
    this.evidenceTypes.set(next);
  }

  nextStep(): void {
    this.formError.set(null);
    if (this.step() === 2 && !this.identifier().trim()) {
      this.formError.set('Please enter the suspicious website link or phone number involved.');
      return;
    }
    if (this.step() === 3 && this.summary().trim().length < 10) {
      this.formError.set('Please write a short description (at least 10 characters) of what happened.');
      return;
    }
    if (this.step() < 4) {
      this.step.update((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  }

  prevStep(): void {
    this.formError.set(null);
    if (this.step() > 1) {
      this.step.update((s) => (s - 1) as 1 | 2 | 3 | 4);
    }
  }

  async onSubmit(): Promise<void> {
    this.formError.set(null);
    if (!this.consentGiven()) {
      this.formError.set('Please confirm the privacy and accuracy notice before submitting.');
      return;
    }
    this.isSubmitting.set(true);
    try {
      const res = await this.safelink.submitIncidentReport({
        identifier: this.identifier(),
        category: this.category(),
        channel: this.channel(),
        region: this.region(),
        summary: this.summary(),
        evidenceTypes: Array.from(this.evidenceTypes()),
        isAnonymous: this.isAnonymous(),
        followUpContact: this.followUpContact()
      });
      if (!res.ok) {
        this.formError.set(res.error);
      } else {
        this.submittedReport.set(res.report);
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }

  resetForm(): void {
    this.submittedReport.set(null);
    this.step.set(1);
    this.identifier.set('');
    this.summary.set('');
    this.followUpContact.set('');
    this.consentGiven.set(false);
    this.formError.set(null);
  }
}
