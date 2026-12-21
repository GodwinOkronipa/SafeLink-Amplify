import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';
import { BusinessProvider } from '../../models/safelink.model';

@Component({
  selector: 'app-for-businesses',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="businesses-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">VERIFIED PROVIDERS &amp; SUSTAINABLE REVENUE MODEL</p>
        <h1 id="businesses-page-title" class="sl-page-heading">For Businesses &amp; Verified Providers</h1>
        <p class="sl-page-lead">
          SafeMeds stays 100% free for families and patients. Licensed pharmacies, registered tele-pharmacists, clinics, and distributors pay a modest listing fee to showcase verified FDA-registered products and consultations after credential checks.
        </p>
      </header>

      <!-- Editorial Independence Pledge -->
      <div class="sl-notice-strip" role="note">
        <div>
          <strong>Editorial &amp; Clinical Independence Guarantee</strong>
          <p>
            Listing fees fund free public medicine safety checks. Paying never buys Ghana FDA approval, never removes a verified safety alert, and every provider must pass Pharmacy Council Ghana, HeFRA, or Ghana FDA license verification.
          </p>
        </div>
        <div class="sl-seg-row" role="tablist" aria-label="Business views">
          <button
            type="button"
            class="sl-seg-btn"
            [class.is-selected]="mode() === 'directory'"
            (click)="mode.set('directory')"
          >
            Verified Directory ({{ safelink.providers().length }})
          </button>
          <button
            type="button"
            class="sl-seg-btn"
            [class.is-selected]="mode() === 'apply'"
            (click)="mode.set('apply')"
          >
            List Your Business
          </button>
        </div>
      </div>

      <!-- VIEW 1: Verified Providers Directory -->
      @if (mode() === 'directory') {
        <div class="sl-filter-row">
          <div class="sl-filter-grow">
            <label for="prov-filter-q" class="sr-only">Search verified providers</label>
            <input
              id="prov-filter-q"
              type="text"
              class="sl-input"
              placeholder="Search pharmacies, pharmacists, specialties, cities, or medicines..."
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
            />
          </div>

          <label for="prov-filter-type" class="sr-only">Filter by provider type</label>
          <select
            id="prov-filter-type"
            class="sl-input sl-select-auto"
            [ngModel]="typeFilter()"
            (ngModelChange)="typeFilter.set($event)"
          >
            <option value="all">All verified providers</option>
            <option value="pharmacy">Licensed Pharmacies</option>
            <option value="pharmacist">Tele-Pharmacists / Consultationists</option>
            <option value="clinic">Chronic-Care Clinics</option>
            <option value="distributor">Registered Distributors</option>
          </select>
        </div>

        <div class="sl-providers-grid">
          @for (prov of filteredProviders(); track prov.id) {
            <article class="sl-provider-card" [class.is-featured]="prov.tier === 'featured_consult'">
              <div class="sl-provider-card__head">
                <div class="sl-provider-badges">
                  <span class="sl-verified-badge">✓ Verified License</span>
                  @if (prov.tier === 'featured_consult') {
                    <span class="sl-tier-badge">Featured Partner</span>
                  }
                </div>
                <span class="sl-muted-label">{{ safelink.providerTypeLabel(prov.providerType) }}</span>
              </div>

              <h2 class="sl-provider-card__name">{{ prov.businessName }}</h2>
              <p class="sl-provider-card__specialty">{{ prov.specialty }}</p>
              <p class="sl-provider-card__bio">{{ prov.bio }}</p>

              <dl class="sl-provider-meta">
                <div>
                  <dt>License</dt>
                  <dd><code>{{ prov.licenseNumber }}</code> ({{ prov.licenseBody }})</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{{ prov.city }} · {{ prov.region }}</dd>
                </div>
                <div>
                  <dt>Consultation / Refill</dt>
                  <dd>{{ prov.consultationFee }}</dd>
                </div>
                <div>
                  <dt>Direct Contact</dt>
                  <dd>{{ prov.contactPhone }}</dd>
                </div>
              </dl>

              @if (prov.featuredProducts.length > 0) {
                <div class="sl-provider-tags">
                  <span class="sl-meta-kicker">Verified products &amp; services</span>
                  <div class="sl-pattern-list">
                    @for (item of prov.featuredProducts; track item) {
                      <span class="sl-pattern-item">{{ item }}</span>
                    }
                  </div>
                </div>
              }

              @if (prov.services.length > 0) {
                <ul class="sl-provider-services">
                  @for (svc of prov.services; track svc) {
                    <li>{{ svc }}</li>
                  }
                </ul>
              }

              <div class="sl-provider-card__actions">
                <a class="sl-btn sl-btn--primary" [href]="'tel:' + cleanPhone(prov.contactPhone)">
                  Call / Consult
                </a>
                <button
                  type="button"
                  class="sl-btn sl-btn--outline"
                  (click)="copyProviderCard(prov)"
                >
                  {{ copiedId() === prov.id ? 'Contact copied ✓' : 'Share with family' }}
                </button>
              </div>
            </article>
          } @empty {
            <div class="sl-empty-panel">
              No verified providers match your filter yet.
            </div>
          }
        </div>
      }

      <!-- VIEW 2: Business Pricing Tiers & Live Onboarding Form -->
      @if (mode() === 'apply') {
        <section aria-label="Provider listing plans">
          <h2 class="sl-subhead">Transparent provider listing plans (GHS)</h2>
          <div class="sl-three-col sl-plans-grid">
            @for (plan of plans(); track plan.id) {
              <article
                class="sl-plan-card"
                [class.is-highlight]="plan.highlight"
                [class.is-selected]="selectedTier() === plan.id"
              >
                <div class="sl-plan-card__top">
                  <span class="sl-eyebrow">{{ plan.audience }}</span>
                  <h3>{{ plan.name }}</h3>
                  <div class="sl-plan-price">
                    <strong>GHS {{ plan.monthlyFeeGhs }}</strong>
                    <span>/ month</span>
                  </div>
                </div>
                <ul class="sl-plan-features">
                  @for (feat of plan.features; track feat) {
                    <li>{{ feat }}</li>
                  }
                </ul>
                <button
                  type="button"
                  class="sl-btn"
                  [class.sl-btn--primary]="selectedTier() === plan.id"
                  [class.sl-btn--outline]="selectedTier() !== plan.id"
                  (click)="selectedTier.set(plan.id)"
                >
                  {{ selectedTier() === plan.id ? 'Selected plan ✓' : 'Choose this plan' }}
                </button>
              </article>
            }
          </div>
        </section>

        @if (submittedProvider(); as created) {
          <article class="sl-surface-card sl-confirmation" role="status">
            <div class="sl-state-indicator" data-state="official">
              <span class="sl-state-icon" aria-hidden="true">✓</span>
              <span>Provider application saved to PostgreSQL &amp; queued for verification</span>
            </div>
            <h2>Thank you, {{ created.businessName }}</h2>
            <p>
              Your application under license <code>{{ created.licenseNumber }}</code> ({{ created.licenseBody }}) is now in the SafeMeds Moderator Queue. Once credentials are confirmed, your verified listing goes live in the directory and appears on relevant medicine safety checks.
            </p>
            <div class="sl-result-footer-actions">
              <button type="button" class="sl-btn sl-btn--primary" (click)="resetApplication()">
                Submit another provider
              </button>
              <button type="button" class="sl-btn sl-btn--outline" (click)="mode.set('directory')">
                Back to verified directory
              </button>
            </div>
          </article>
        } @else {
          <section class="sl-surface-card" aria-labelledby="provider-apply-heading">
            <p class="sl-eyebrow">LICENSED PROVIDER ONBOARDING</p>
            <h2 id="provider-apply-heading">Apply for verified listing</h2>
            <p class="sl-page-lead">
              All listings are reviewed by SafeMeds moderators against Pharmacy Council Ghana, HeFRA, or Ghana FDA records before activation.
            </p>

            <form class="sl-appeal-form" (ngSubmit)="onSubmitApplication()" novalidate>
              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="biz-name" class="sl-field-label">Pharmacy, clinic, or practitioner name *</label>
                  <input
                    id="biz-name"
                    name="businessName"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. Tema Harbour Licensed Pharmacy"
                    [ngModel]="businessName()"
                    (ngModelChange)="businessName.set($event)"
                    required
                  />
                </div>

                <div class="sl-field-block">
                  <label for="biz-type" class="sl-field-label">Provider type *</label>
                  <select
                    id="biz-type"
                    name="providerType"
                    class="sl-input"
                    [ngModel]="providerType()"
                    (ngModelChange)="providerType.set($event)"
                  >
                    <option value="pharmacy">Licensed Pharmacy / OTCMS</option>
                    <option value="pharmacist">Registered Tele-Pharmacist / Consultationist</option>
                    <option value="clinic">Cardiology / Chronic-Care Clinic</option>
                    <option value="distributor">Registered Pharmaceutical Distributor</option>
                  </select>
                </div>
              </div>

              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="biz-license" class="sl-field-label">Regulatory license number *</label>
                  <input
                    id="biz-license"
                    name="licenseNumber"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. PCG-ACC-8841 or HEFRA-2026-102"
                    [ngModel]="licenseNumber()"
                    (ngModelChange)="licenseNumber.set($event)"
                    required
                  />
                </div>

                <div class="sl-field-block">
                  <label for="biz-body" class="sl-field-label">Licensing authority</label>
                  <select
                    id="biz-body"
                    name="licenseBody"
                    class="sl-input"
                    [ngModel]="licenseBody()"
                    (ngModelChange)="licenseBody.set($event)"
                  >
                    <option value="Pharmacy Council Ghana">Pharmacy Council Ghana</option>
                    <option value="Food and Drugs Authority (Ghana FDA)">Food and Drugs Authority (Ghana FDA)</option>
                    <option value="HeFRA & Ghana Medical & Dental Council">HeFRA &amp; Ghana Medical &amp; Dental Council</option>
                  </select>
                </div>
              </div>

              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="biz-region" class="sl-field-label">Region</label>
                  <select
                    id="biz-region"
                    name="region"
                    class="sl-input"
                    [ngModel]="region()"
                    (ngModelChange)="region.set($event)"
                  >
                    <option value="Greater Accra">Greater Accra</option>
                    <option value="Volta Region">Volta Region</option>
                    <option value="Ashanti Region">Ashanti Region</option>
                    <option value="Central Region">Central Region</option>
                    <option value="Eastern Region">Eastern Region</option>
                    <option value="Western Region">Western Region</option>
                    <option value="Northern Region">Northern Region</option>
                    <option value="National (Remote)">National (Remote)</option>
                  </select>
                </div>

                <div class="sl-field-block">
                  <label for="biz-city" class="sl-field-label">City / Area</label>
                  <input
                    id="biz-city"
                    name="city"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. East Legon, Accra"
                    [ngModel]="city()"
                    (ngModelChange)="city.set($event)"
                  />
                </div>
              </div>

              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="biz-phone" class="sl-field-label">Public phone / WhatsApp *</label>
                  <input
                    id="biz-phone"
                    name="contactPhone"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. +233 24 000 1234"
                    [ngModel]="contactPhone()"
                    (ngModelChange)="contactPhone.set($event)"
                    required
                  />
                </div>

                <div class="sl-field-block">
                  <label for="biz-fee" class="sl-field-label">Consultation / service fee</label>
                  <input
                    id="biz-fee"
                    name="consultationFee"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. GHS 40 / consult · Free with refill"
                    [ngModel]="consultationFee()"
                    (ngModelChange)="consultationFee.set($event)"
                  />
                </div>
              </div>

              <div class="sl-field-block">
                <label for="biz-specialty" class="sl-field-label">Clinical specialty</label>
                <input
                  id="biz-specialty"
                  name="specialty"
                  type="text"
                  class="sl-input"
                  placeholder="e.g. Cardiovascular Refills & Hypertension Counseling"
                  [ngModel]="specialty()"
                  (ngModelChange)="specialty.set($event)"
                />
              </div>

              <div class="sl-two-col">
                <div class="sl-field-block">
                  <label for="biz-products" class="sl-field-label">FDA-registered products stocked (comma-separated)</label>
                  <input
                    id="biz-products"
                    name="featuredProducts"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. Amlodipine 5mg, Lisinopril 10mg, Metformin 500mg"
                    [ngModel]="featuredProducts()"
                    (ngModelChange)="featuredProducts.set($event)"
                  />
                </div>

                <div class="sl-field-block">
                  <label for="biz-services" class="sl-field-label">Services offered (comma-separated)</label>
                  <input
                    id="biz-services"
                    name="services"
                    type="text"
                    class="sl-input"
                    placeholder="e.g. BP checks, Drug interaction review, Caregiver delivery"
                    [ngModel]="services()"
                    (ngModelChange)="services.set($event)"
                  />
                </div>
              </div>

              <div class="sl-field-block">
                <label for="biz-bio" class="sl-field-label">Short description</label>
                <textarea
                  id="biz-bio"
                  name="bio"
                  class="sl-textarea"
                  rows="3"
                  placeholder="Describe your pharmacy’s storage standards, counseling languages (English/Twi/Ewe), and verified supply chain."
                  [ngModel]="bio()"
                  (ngModelChange)="bio.set($event)"
                ></textarea>
              </div>

              @if (applyError(); as err) {
                <p class="sl-inline-error" role="alert">{{ err }}</p>
              }

              <div>
                <button type="submit" class="sl-btn sl-btn--primary" [disabled]="isSubmitting()">
                  {{ isSubmitting() ? 'Submitting application...' : 'Submit for license verification' }}
                </button>
              </div>
            </form>
          </section>
        }
      }
    </section>
  `
})
export class ForBusinessesComponent {
  readonly safelink = inject(SafeLinkService);

  readonly mode = signal<'directory' | 'apply'>('directory');
  readonly query = signal<string>('');
  readonly typeFilter = signal<string>('all');
  readonly copiedId = signal<string | null>(null);

  // Application form signals
  readonly selectedTier = signal<'verified_pharmacy' | 'featured_consult' | 'enterprise_shield'>('featured_consult');
  readonly businessName = signal<string>('');
  readonly providerType = signal<'pharmacy' | 'pharmacist' | 'distributor' | 'clinic'>('pharmacy');
  readonly licenseNumber = signal<string>('');
  readonly licenseBody = signal<string>('Pharmacy Council Ghana');
  readonly region = signal<string>('Greater Accra');
  readonly city = signal<string>('');
  readonly specialty = signal<string>('');
  readonly services = signal<string>('');
  readonly featuredProducts = signal<string>('');
  readonly consultationFee = signal<string>('GHS 40 / consult · Free with refill');
  readonly contactPhone = signal<string>('');
  readonly bio = signal<string>('');

  readonly isSubmitting = signal<boolean>(false);
  readonly applyError = signal<string | null>(null);
  readonly submittedProvider = signal<BusinessProvider | null>(null);

  readonly plans = computed(() => {
    const loaded = this.safelink.businessPlans();
    if (loaded.length > 0) return loaded;
    return [
      {
        id: 'verified_pharmacy' as const,
        name: 'Verified Pharmacy Listing',
        monthlyFeeGhs: 250,
        audience: 'Licensed retail pharmacies & OTCMS',
        highlight: false,
        features: [
          'Pharmacy Council / Ghana FDA license verification badge',
          'List up to 25 FDA-registered medicines & refills',
          'Appear as a safe verified alternative on unregistered scans',
          'Direct phone & WhatsApp refill inquiries'
        ]
      },
      {
        id: 'featured_consult' as const,
        name: 'Featured Pharmacist / Consultationist',
        monthlyFeeGhs: 600,
        audience: 'Tele-pharmacists, chronic-care pharmacies & clinics',
        highlight: true,
        features: [
          'Everything in Verified Pharmacy Listing',
          'Priority placement on Heart, Hypertension & Diabetes checks',
          'Offer paid 1-on-1 medication interaction & caregiver audits',
          'Monthly anonymized regional safety demand insights'
        ]
      },
      {
        id: 'enterprise_shield' as const,
        name: 'Distributor & Brand Shield',
        monthlyFeeGhs: 2500,
        audience: 'Registered importers, manufacturers & hospital networks',
        highlight: false,
        features: [
          'Unlimited FDA-registered batch listings & packaging references',
          'Real-time alerts on community counterfeit reports',
          'Dedicated batch-clarification channel with moderators',
          'Regional pharmacovigilance heatmaps'
        ]
      }
    ];
  });

  readonly filteredProviders = computed(() => {
    const q = this.query().trim().toLowerCase();
    const type = this.typeFilter();
    return this.safelink.providers().filter((p) => {
      if (type !== 'all' && p.providerType !== type) return false;
      if (q) {
        const hay = `${p.businessName} ${p.specialty} ${p.city} ${p.region} ${p.licenseNumber} ${p.services.join(' ')} ${p.featuredProducts.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  cleanPhone(phone: string): string {
    return phone.replace(/[^\d+]/g, '');
  }

  copyProviderCard(prov: BusinessProvider): void {
    const msg = `SafeMeds Verified Provider:\n${prov.businessName} (${prov.licenseNumber})\nSpecialty: ${prov.specialty}\nLocation: ${prov.city}, ${prov.region}\nContact: ${prov.contactPhone}\nConsult: ${prov.consultationFee}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(msg);
      this.copiedId.set(prov.id);
      setTimeout(() => {
        if (this.copiedId() === prov.id) this.copiedId.set(null);
      }, 2500);
    }
  }

  async onSubmitApplication(): Promise<void> {
    this.applyError.set(null);
    this.isSubmitting.set(true);
    const res = await this.safelink.submitProviderApplication({
      businessName: this.businessName(),
      providerType: this.providerType(),
      licenseNumber: this.licenseNumber(),
      licenseBody: this.licenseBody(),
      tier: this.selectedTier(),
      region: this.region(),
      city: this.city(),
      specialty: this.specialty(),
      services: this.services(),
      featuredProducts: this.featuredProducts(),
      consultationFee: this.consultationFee(),
      contactPhone: this.contactPhone(),
      bio: this.bio()
    });
    this.isSubmitting.set(false);
    if (!res.ok) {
      this.applyError.set(res.error);
      return;
    }
    this.submittedProvider.set(res.provider);
  }

  resetApplication(): void {
    this.submittedProvider.set(null);
    this.businessName.set('');
    this.licenseNumber.set('');
    this.city.set('');
    this.specialty.set('');
    this.services.set('');
    this.featuredProducts.set('');
    this.contactPhone.set('');
    this.bio.set('');
  }
}
