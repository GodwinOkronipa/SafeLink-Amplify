import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { BusinessProvider } from '../../models/safemeds.model';

@Component({
  selector: 'app-for-businesses',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

    .fb-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
      display: grid;
      gap: 2rem;
    }

    .fb-header {
      max-width: 760px;
      display: grid;
      gap: 0.7rem;
    }

    .fb-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--emerald-mid, #1a6b5a);
    }

    .fb-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2rem, 4.5vw, 3rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .fb-lead {
      margin: 0;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    .fb-pledge {
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      border-radius: 18px;
      padding: 1.35rem 1.5rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem;
    }

    .fb-pledge-copy {
      flex: 1 1 340px;
      display: grid;
      gap: 0.35rem;
    }

    .fb-pledge-copy strong {
      font-size: 1.04rem;
      color: var(--emerald-deep, #0d4a3e);
    }

    .fb-pledge-copy p {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.55;
      color: var(--text-secondary, #435751);
    }

    .fb-switch {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      padding: 0.35rem;
      border-radius: 14px;
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
    }

    .fb-switch-btn {
      min-height: 48px;
      padding: 0.6rem 1.15rem;
      border-radius: 10px;
      border: none;
      background: transparent;
      color: var(--text-secondary, #435751);
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 150ms ease, color 150ms ease;
    }

    .fb-switch-btn.is-selected {
      background: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .fb-filter-bar {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1rem;
      display: grid;
      grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
      gap: 0.85rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.14));
    }

    .fb-input,
    .fb-textarea {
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
      line-height: 1.45;
    }

    .fb-textarea {
      min-height: 108px;
      resize: vertical;
    }

    .fb-input:focus,
    .fb-textarea:focus {
      outline: none;
      border-color: var(--emerald-deep, #0d4a3e);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.15);
    }

    .fb-providers-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .fb-provider-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 18px;
      padding: 1.6rem;
      display: grid;
      gap: 1rem;
      align-content: start;
      box-shadow: var(--shadow-subtle, 0 10px 28px -18px rgba(13, 74, 62, 0.14));
    }

    .fb-provider-card.is-featured {
      border-color: var(--emerald-mid, #1a6b5a);
      box-shadow: 0 14px 32px -18px rgba(13, 74, 62, 0.22);
    }

    .fb-provider-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .fb-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .fb-badge-verified {
      display: inline-flex;
      align-items: center;
      padding: 0.28rem 0.72rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .fb-badge-tier {
      display: inline-flex;
      align-items: center;
      padding: 0.28rem 0.72rem;
      border-radius: 999px;
      background: var(--state-warn-bg, #fef8ec);
      border: 1px solid var(--state-warn-border, #efd19a);
      color: var(--state-warn-fg, #8a4e04);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .fb-provider-type {
      font-size: 0.88rem;
      color: var(--text-muted, #5c716b);
      font-weight: 600;
    }

    .fb-provider-name {
      margin: 0;
      font-size: 1.32rem;
      font-weight: 700;
      line-height: 1.25;
      color: var(--text-primary, #13231f);
    }

    .fb-provider-specialty {
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--emerald-mid, #1a6b5a);
    }

    .fb-provider-bio {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.58;
      color: var(--text-secondary, #435751);
    }

    .fb-meta-grid {
      margin: 0;
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 12px;
      padding: 1rem;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.8rem 1rem;
    }

    .fb-meta-grid dt {
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted, #5c716b);
    }

    .fb-meta-grid dd {
      margin: 0.15rem 0 0;
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .fb-tags-label {
      display: block;
      margin-bottom: 0.45rem;
      font-size: 0.82rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted, #5c716b);
    }

    .fb-pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .fb-pill {
      padding: 0.3rem 0.7rem;
      border-radius: 8px;
      background: var(--bg-muted, #f1f5f2);
      border: 1px solid var(--border-hairline, #dde5e0);
      font-size: 0.88rem;
      font-weight: 500;
      color: var(--text-primary, #13231f);
    }

    .fb-services {
      margin: 0;
      padding-left: 1.2rem;
      display: grid;
      gap: 0.3rem;
      font-size: 0.95rem;
      color: var(--text-secondary, #435751);
    }

    .fb-provider-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: auto;
      padding-top: 0.25rem;
    }

    .fb-btn {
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
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .fb-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .fb-btn--primary {
      background: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .fb-btn--primary:hover:not(:disabled) {
      background: var(--emerald-mid, #1a6b5a);
    }

    .fb-btn--outline {
      background: var(--bg-surface, #ffffff);
      color: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
    }

    .fb-btn--outline:hover:not(:disabled) {
      background: var(--bg-muted, #f1f5f2);
    }

    .fb-section-title {
      margin: 0 0 1rem;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.65rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .fb-plans-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.15rem;
    }

    .fb-plan-card {
      background: var(--bg-surface, #ffffff);
      border: 1.5px solid var(--border-hairline, #dde5e0);
      border-radius: 18px;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.12));
    }

    .fb-plan-card.is-highlight {
      border-color: var(--emerald-mid, #1a6b5a);
    }

    .fb-plan-card.is-selected {
      border-color: var(--emerald-deep, #0d4a3e);
      background: var(--state-safe-bg, #ecf8f3);
      box-shadow: 0 0 0 2px rgba(13, 74, 62, 0.18);
    }

    .fb-plan-card h3 {
      margin: 0.35rem 0 0.5rem;
      font-size: 1.25rem;
      line-height: 1.28;
      color: var(--text-primary, #13231f);
    }

    .fb-plan-price {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      color: var(--emerald-deep, #0d4a3e);
    }

    .fb-plan-price strong {
      font-size: 1.9rem;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }

    .fb-plan-price span {
      font-size: 0.96rem;
      color: var(--text-secondary, #435751);
    }

    .fb-plan-features {
      margin: 0;
      padding-left: 1.15rem;
      display: grid;
      gap: 0.55rem;
      font-size: 0.96rem;
      line-height: 1.5;
      color: var(--text-secondary, #435751);
      flex: 1;
    }

    .fb-form-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 2rem;
      display: grid;
      gap: 1.25rem;
      box-shadow: var(--shadow-subtle, 0 10px 28px -18px rgba(13, 74, 62, 0.14));
    }

    .fb-form-card h2 {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.7rem;
      color: var(--text-primary, #13231f);
    }

    .fb-form {
      display: grid;
      gap: 1.1rem;
    }

    .fb-two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .fb-field {
      display: grid;
      gap: 0.45rem;
    }

    .fb-label {
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .fb-error {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      background: var(--state-danger-bg, #fdf2f2);
      border: 1px solid var(--state-danger-border, #f0b8ba);
      color: var(--state-danger-fg, #a61e22);
      font-size: 0.96rem;
      font-weight: 500;
    }

    .fb-empty {
      grid-column: 1 / -1;
      background: var(--bg-surface, #ffffff);
      border: 1.5px dashed var(--border-strong, #c2d0c8);
      border-radius: 16px;
      padding: 2.5rem 1.5rem;
      text-align: center;
      font-size: 1.05rem;
      color: var(--text-secondary, #435751);
    }

    .fb-confirm-badge {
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

    .mono-code {
      font-family: var(--font-mono, monospace);
      font-size: 0.9em;
    }

    @media (max-width: 960px) {
      .fb-plans-grid {
        grid-template-columns: 1fr;
      }

      .fb-providers-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 680px) {
      .fb-page {
        padding: 1.25rem 1rem 3rem;
      }

      .fb-filter-bar,
      .fb-two-col,
      .fb-meta-grid {
        grid-template-columns: 1fr;
      }

      .fb-switch {
        width: 100%;
      }

      .fb-switch-btn {
        flex: 1 1 auto;
        text-align: center;
      }

      .fb-provider-actions .fb-btn {
        flex: 1 1 140px;
      }

      .fb-form-card {
        padding: 1.35rem;
      }
    }
  `],
  template: `
    <section class="fb-page" aria-labelledby="businesses-page-title">
      <header class="fb-header">
        <p class="fb-eyebrow">Verified providers &amp; sustainable model</p>
        <h1 id="businesses-page-title" class="fb-title">For Businesses &amp; Verified Providers</h1>
        <p class="fb-lead">
          Free for families. Funded by verified pharmacies, pharmacists, and clinics. Licensed providers pay a modest monthly listing fee to showcase verified FDA-registered products and consultations after credential checks.
        </p>
      </header>

      <div class="fb-pledge" role="note">
        <div class="fb-pledge-copy">
          <strong>Editorial Independence Guarantee</strong>
          <p>
            Listing fees keep SafeMeds free for every family. Paying never buys Ghana FDA approval, never removes a verified safety alert, and every provider passes Pharmacy Council Ghana, HeFRA, or Ghana FDA license checks.
          </p>
        </div>

        <div class="fb-switch" role="tablist" aria-label="Business views">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="mode() === 'directory'"
            class="fb-switch-btn"
            [class.is-selected]="mode() === 'directory'"
            (click)="mode.set('directory')"
          >
            Directory ({{ safemeds.providers().length }})
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="mode() === 'apply'"
            class="fb-switch-btn"
            [class.is-selected]="mode() === 'apply'"
            (click)="mode.set('apply')"
          >
            Apply / Pricing
          </button>
        </div>
      </div>

      @if (mode() === 'directory') {
        <div class="fb-filter-bar" role="search" aria-label="Search verified providers">
          <div>
            <label for="prov-filter-q" class="sr-only">Search verified providers</label>
            <input
              id="prov-filter-q"
              type="text"
              class="fb-input"
              placeholder="Search pharmacies, pharmacists, specialties, cities, or medicines..."
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
            />
          </div>

          <div>
            <label for="prov-filter-type" class="sr-only">Filter by provider type</label>
            <select
              id="prov-filter-type"
              class="fb-input"
              [ngModel]="typeFilter()"
              (ngModelChange)="typeFilter.set($event)"
            >
              <option value="all">All verified providers</option>
              <option value="pharmacy">Licensed Pharmacies</option>
              <option value="pharmacist">Tele-Pharmacists</option>
              <option value="clinic">Chronic-Care Clinics</option>
              <option value="distributor">Registered Distributors</option>
            </select>
          </div>
        </div>

        <div class="fb-providers-grid">
          @for (prov of filteredProviders(); track prov.id) {
            <article class="fb-provider-card" [class.is-featured]="prov.tier === 'featured_consult'">
              <div class="fb-provider-head">
                <div class="fb-badges">
                  <span class="fb-badge-verified">✓ Verified License</span>
                  @if (prov.tier === 'featured_consult') {
                    <span class="fb-badge-tier">Featured Partner</span>
                  }
                </div>
                <span class="fb-provider-type">{{ safemeds.providerTypeLabel(prov.providerType) }}</span>
              </div>

              <div>
                <h2 class="fb-provider-name">{{ prov.businessName }}</h2>
                <p class="fb-provider-specialty">{{ prov.specialty }}</p>
              </div>

              <p class="fb-provider-bio">{{ prov.bio }}</p>

              <dl class="fb-meta-grid">
                <div>
                  <dt>License</dt>
                  <dd><span class="mono-code">{{ prov.licenseNumber }}</span> ({{ prov.licenseBody }})</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{{ prov.city }} · {{ prov.region }}</dd>
                </div>
                <div>
                  <dt>Fee</dt>
                  <dd>{{ prov.consultationFee }}</dd>
                </div>
                <div>
                  <dt>Contact</dt>
                  <dd>{{ prov.contactPhone }}</dd>
                </div>
              </dl>

              @if (prov.featuredProducts.length > 0) {
                <div>
                  <span class="fb-tags-label">Verified products &amp; refills</span>
                  <div class="fb-pill-row">
                    @for (item of prov.featuredProducts; track item) {
                      <span class="fb-pill">{{ item }}</span>
                    }
                  </div>
                </div>
              }

              @if (prov.services.length > 0) {
                <ul class="fb-services">
                  @for (svc of prov.services; track svc) {
                    <li>{{ svc }}</li>
                  }
                </ul>
              }

              <div class="fb-provider-actions">
                <a class="fb-btn fb-btn--primary" [href]="'tel:' + cleanPhone(prov.contactPhone)">
                  Call / Consult
                </a>
                <button
                  type="button"
                  class="fb-btn fb-btn--outline"
                  (click)="copyProviderCard(prov)"
                >
                  {{ copiedId() === prov.id ? 'Copied ✓' : 'Share' }}
                </button>
              </div>
            </article>
          } @empty {
            <div class="fb-empty">
              No verified providers match your filter yet.
            </div>
          }
        </div>
      }

      @if (mode() === 'apply') {
        <section aria-label="Provider listing plans">
          <h2 class="fb-section-title">Transparent monthly plans (GHS)</h2>
          <div class="fb-plans-grid">
            @for (plan of plans(); track plan.id) {
              <article
                class="fb-plan-card"
                [class.is-highlight]="plan.highlight"
                [class.is-selected]="selectedTier() === plan.id"
              >
                <div>
                  <span class="fb-eyebrow">{{ plan.audience }}</span>
                  <h3>{{ plan.name }}</h3>
                  <div class="fb-plan-price">
                    <strong>GHS {{ plan.monthlyFeeGhs }}</strong>
                    <span>/ month</span>
                  </div>
                </div>
                <ul class="fb-plan-features">
                  @for (feat of plan.features; track feat) {
                    <li>{{ feat }}</li>
                  }
                </ul>
                <button
                  type="button"
                  class="fb-btn"
                  [class.fb-btn--primary]="selectedTier() === plan.id"
                  [class.fb-btn--outline]="selectedTier() !== plan.id"
                  (click)="selectedTier.set(plan.id)"
                >
                  {{ selectedTier() === plan.id ? 'Selected plan ✓' : 'Choose this plan' }}
                </button>
              </article>
            }
          </div>
        </section>

        @if (submittedProvider(); as created) {
          <article class="fb-form-card" role="status">
            <div class="fb-confirm-badge">
              <span aria-hidden="true">✓</span>
              <span>Application queued for license verification</span>
            </div>
            <h2>Thank you, {{ created.businessName }}</h2>
            <p class="fb-lead">
              Your application under license <code class="mono-code">{{ created.licenseNumber }}</code> ({{ created.licenseBody }}) is now with our moderation team. Once credentials are confirmed, your verified listing goes live in the directory.
            </p>
            <div class="fb-provider-actions">
              <button type="button" class="fb-btn fb-btn--primary" (click)="resetApplication()">
                Submit another provider
              </button>
              <button type="button" class="fb-btn fb-btn--outline" (click)="mode.set('directory')">
                Back to directory
              </button>
            </div>
          </article>
        } @else {
          <section class="fb-form-card" aria-labelledby="provider-apply-heading">
            <div>
              <p class="fb-eyebrow">Licensed provider onboarding</p>
              <h2 id="provider-apply-heading">Apply for a verified listing</h2>
            </div>
            <p class="fb-lead">
              Every listing is checked against Pharmacy Council Ghana, HeFRA, or Ghana FDA records before going live.
            </p>

            <form class="fb-form" (ngSubmit)="onSubmitApplication()" novalidate>
              <div class="fb-two-col">
                <div class="fb-field">
                  <label for="biz-name" class="fb-label">Pharmacy, clinic, or practitioner name *</label>
                  <input
                    id="biz-name"
                    name="businessName"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. Tema Harbour Licensed Pharmacy"
                    [ngModel]="businessName()"
                    (ngModelChange)="businessName.set($event)"
                    required
                  />
                </div>

                <div class="fb-field">
                  <label for="biz-type" class="fb-label">Provider type *</label>
                  <select
                    id="biz-type"
                    name="providerType"
                    class="fb-input"
                    [ngModel]="providerType()"
                    (ngModelChange)="providerType.set($event)"
                  >
                    <option value="pharmacy">Licensed Pharmacy / OTCMS</option>
                    <option value="pharmacist">Registered Tele-Pharmacist</option>
                    <option value="clinic">Cardiology / Chronic-Care Clinic</option>
                    <option value="distributor">Registered Pharmaceutical Distributor</option>
                  </select>
                </div>
              </div>

              <div class="fb-two-col">
                <div class="fb-field">
                  <label for="biz-license" class="fb-label">Regulatory license number *</label>
                  <input
                    id="biz-license"
                    name="licenseNumber"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. PCG-ACC-8841 or HEFRA-2026-102"
                    [ngModel]="licenseNumber()"
                    (ngModelChange)="licenseNumber.set($event)"
                    required
                  />
                </div>

                <div class="fb-field">
                  <label for="biz-body" class="fb-label">Licensing authority</label>
                  <select
                    id="biz-body"
                    name="licenseBody"
                    class="fb-input"
                    [ngModel]="licenseBody()"
                    (ngModelChange)="licenseBody.set($event)"
                  >
                    <option value="Pharmacy Council Ghana">Pharmacy Council Ghana</option>
                    <option value="Food and Drugs Authority (Ghana FDA)">Food and Drugs Authority (Ghana FDA)</option>
                    <option value="HeFRA & Ghana Medical & Dental Council">HeFRA &amp; Ghana Medical &amp; Dental Council</option>
                  </select>
                </div>
              </div>

              <div class="fb-two-col">
                <div class="fb-field">
                  <label for="biz-region" class="fb-label">Region</label>
                  <select
                    id="biz-region"
                    name="region"
                    class="fb-input"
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

                <div class="fb-field">
                  <label for="biz-city" class="fb-label">City / Area</label>
                  <input
                    id="biz-city"
                    name="city"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. East Legon, Accra"
                    [ngModel]="city()"
                    (ngModelChange)="city.set($event)"
                  />
                </div>
              </div>

              <div class="fb-two-col">
                <div class="fb-field">
                  <label for="biz-phone" class="fb-label">Public phone / WhatsApp *</label>
                  <input
                    id="biz-phone"
                    name="contactPhone"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. +233 24 000 1234"
                    [ngModel]="contactPhone()"
                    (ngModelChange)="contactPhone.set($event)"
                    required
                  />
                </div>

                <div class="fb-field">
                  <label for="biz-fee" class="fb-label">Consultation / service fee</label>
                  <input
                    id="biz-fee"
                    name="consultationFee"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. GHS 40 / consult · Free with refill"
                    [ngModel]="consultationFee()"
                    (ngModelChange)="consultationFee.set($event)"
                  />
                </div>
              </div>

              <div class="fb-field">
                <label for="biz-specialty" class="fb-label">Clinical specialty</label>
                <input
                  id="biz-specialty"
                  name="specialty"
                  type="text"
                  class="fb-input"
                  placeholder="e.g. Cardiovascular Refills & Hypertension Counseling"
                  [ngModel]="specialty()"
                  (ngModelChange)="specialty.set($event)"
                />
              </div>

              <div class="fb-two-col">
                <div class="fb-field">
                  <label for="biz-products" class="fb-label">FDA-registered products stocked (comma-separated)</label>
                  <input
                    id="biz-products"
                    name="featuredProducts"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. Amlodipine 5mg, Lisinopril 10mg, Metformin 500mg"
                    [ngModel]="featuredProducts()"
                    (ngModelChange)="featuredProducts.set($event)"
                  />
                </div>

                <div class="fb-field">
                  <label for="biz-services" class="fb-label">Services offered (comma-separated)</label>
                  <input
                    id="biz-services"
                    name="services"
                    type="text"
                    class="fb-input"
                    placeholder="e.g. BP checks, Drug interaction review, Caregiver delivery"
                    [ngModel]="services()"
                    (ngModelChange)="services.set($event)"
                  />
                </div>
              </div>

              <div class="fb-field">
                <label for="biz-bio" class="fb-label">Short description</label>
                <textarea
                  id="biz-bio"
                  name="bio"
                  class="fb-textarea"
                  rows="3"
                  placeholder="Describe your pharmacy’s storage standards, counseling languages (English/Twi/Ewe), and verified supply chain."
                  [ngModel]="bio()"
                  (ngModelChange)="bio.set($event)"
                ></textarea>
              </div>

              @if (applyError(); as err) {
                <p class="fb-error" role="alert">{{ err }}</p>
              }

              <div>
                <button type="submit" class="fb-btn fb-btn--primary" [disabled]="isSubmitting()">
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
  readonly safemeds = inject(SafeMedsService);

  readonly mode = signal<'directory' | 'apply'>('directory');
  readonly query = signal<string>('');
  readonly typeFilter = signal<string>('all');
  readonly copiedId = signal<string | null>(null);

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
    const loaded = this.safemeds.businessPlans();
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
    return this.safemeds.providers().filter((p) => {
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
    const res = await this.safemeds.submitProviderApplication({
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
