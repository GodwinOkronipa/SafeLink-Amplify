import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AppealRecord, MedicineIndicator } from '../../models/safemeds.model';

@Component({
  selector: 'app-safety-radar',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="radar-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">COMMUNITY PHARMACOVIGILANCE · MODERATED SAFETY RADAR</p>
        <h1 id="radar-page-title" class="sl-page-heading">Medicine Safety Radar</h1>
        <p class="sl-page-lead">
          Live moderated alerts on unregistered herbal mixtures, suspected counterfeit batches, and heat-degraded cardiovascular drugs across Ghana. Unverified reports are clearly labeled and manufacturers/pharmacies have full appeal rights.
        </p>
      </header>

      @if (safemeds.overview()?.metrics; as m) {
        <div class="sm-pulse-grid" style="margin-bottom: 1.25rem;" aria-label="Safety Radar live metrics">
          <div class="sm-pulse-stat">
            <strong>{{ m.verifiedWarnings }}</strong>
            <span>Verified Unsafe / Recalls</span>
          </div>
          <div class="sm-pulse-stat">
            <strong>{{ m.underReview }}</strong>
            <span>Under Active Review</span>
          </div>
          <div class="sm-pulse-stat">
            <strong>{{ m.totalCommunityReports }}</strong>
            <span>Community Reports</span>
          </div>
        </div>
      }

      <section class="sl-governance-strip" aria-label="How medicine safety alerts are reviewed">
        <h2 class="sl-governance-title">How SafeMeds verifies community alerts</h2>
        <div class="sl-four-col">
          <div>
            <span class="sl-step-index">01</span>
            <strong>Household &amp; pharmacist reports</strong>
            <p>Families and clinicians submit product names, batch numbers, and packaging clues without exposing patient identities.</p>
          </div>
          <div>
            <span class="sl-step-index">02</span>
            <strong>FDA &amp; moderator verification</strong>
            <p>Moderators check Ghana FDA recalls, registration format, and duplicate regional clusters before raising alert status.</p>
          </div>
          <div>
            <span class="sl-step-index">03</span>
            <strong>Transparent confidence tiers</strong>
            <p>Every record distinguishes Verified Unsafe/Recall, Under Review, Unverified Signal, and Official FDA Reference.</p>
          </div>
          <div>
            <span class="sl-step-index">04</span>
            <strong>Fair appeals &amp; batch clarity</strong>
            <p>Licensed distributors and pharmacies can file a batch appeal anytime so unaffected authentic stock is never misattributed.</p>
          </div>
        </div>
      </section>

      @if (safemeds.overview()?.trends; as trends) {
        <section aria-label="Regional public health patterns">
          <h2 class="sl-subhead">Emerging medicine safety patterns</h2>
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

      <div class="sl-filter-row">
        <div class="sl-filter-grow">
          <label for="radar-filter-q" class="sr-only">Filter medicine records</label>
          <input
            id="radar-filter-q"
            type="text"
            class="sl-input"
            placeholder="Search medicines, herbal names, FDA #, batches, or regions..."
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />
        </div>

        <label for="radar-filter-type" class="sr-only">Filter by product type</label>
        <select
          id="radar-filter-type"
          class="sl-input sl-select-auto"
          [ngModel]="typeFilter()"
          (ngModelChange)="typeFilter.set($event)"
        >
          <option value="all">All product types</option>
          <option value="herbal">Herbal &amp; street OTC</option>
          <option value="medicine">Prescription / heart meds</option>
          <option value="fda_reg">Ghana FDA references</option>
        </select>

        <label for="radar-filter-status" class="sr-only">Filter by verification status</label>
        <select
          id="radar-filter-status"
          class="sl-input sl-select-auto"
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
        >
          <option value="all">All verification states</option>
          <option value="verified">Verified Unsafe / Recall</option>
          <option value="under_review">Under review</option>
          <option value="unverified">Unverified signal</option>
          <option value="appealed">Under appeal</option>
          <option value="official">Official FDA reference</option>
        </select>
      </div>

      <div class="sl-table-list">
        @for (ind of filteredIndicators(); track ind.id) {
          <article class="sl-indicator-row">
            <div class="sl-indicator-row__main">
              <div class="sl-indicator-row__top">
                <span class="sl-state-text" [attr.data-risk]="ind.riskLevel">
                  {{ ind.statusLabel }}
                </span>
                <span class="sl-dot-sep" aria-hidden="true">·</span>
                <span class="sl-muted-label">{{ typeLabel(ind.type) }}</span>
                @if (ind.fdaRegNumber) {
                  <span class="sl-dot-sep" aria-hidden="true">·</span>
                  <span class="sl-muted-label">FDA: {{ ind.fdaRegNumber }}</span>
                }
              </div>

              <h3 class="sl-indicator-title"><code>{{ ind.displayIdentifier }}</code></h3>
              <p class="sl-indicator-desc">{{ ind.summary }}</p>

              <div class="sl-indicator-specs">
                <span><strong>Issue:</strong> {{ safemeds.categoryLabel(ind.primaryCategory) }}</span>
                <span><strong>Region:</strong> {{ ind.region }}</span>
                <span><strong>Reviewed:</strong> {{ safemeds.formatDate(ind.lastReviewedAt) }}</span>
                @if (ind.batchNumber) {
                  <span><strong>Batch:</strong> {{ ind.batchNumber }}</span>
                }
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
                  Check consequences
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
            No medicine safety records match your filters.
          </div>
        }
      </div>

      <section id="appeal-section" class="sl-surface-card" aria-labelledby="appeal-heading">
        <h2 id="appeal-heading">Request batch review or file a manufacturer/pharmacy appeal</h2>
        <p class="sl-page-lead">
          If an authentic FDA-registered product was misreported or an issue applies only to an unauthorized batch or street vendor, submit a reassessment request with your Ghana FDA registration details.
        </p>

        @if (submittedAppeal(); as apl) {
          <div class="sl-caution-strip" role="status">
            Appeal <strong>{{ apl.referenceCode }}</strong> recorded for <code>{{ apl.identifierDisplay }}</code>. Escalation is paused pending moderator &amp; pharmacist review.
          </div>
        } @else {
          <form class="sl-appeal-form" (ngSubmit)="submitAppeal()" novalidate>
            <div class="sl-two-col">
              <div>
                <label for="appeal-identifier" class="sl-field-label">Product name, batch #, or FDA reg #</label>
                <input
                  id="appeal-identifier"
                  name="appealIdentifier"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. Amlodipine 10mg Batch #AM-409"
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
                  placeholder="e.g. Valid Ghana FDA certificate FDA/SD...; issue limited to unboxed street strips"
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
