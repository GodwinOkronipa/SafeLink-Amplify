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

    .pt-page {
      max-width: 1140px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 4.5rem;
      display: grid;
      gap: 2.25rem;
    }

    /* Editorial Partner Hero */
    .pt-hero {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      gap: 2rem;
      align-items: center;
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 26px;
      padding: 2rem;
      box-shadow: var(--shadow-card, 0 18px 42px -24px rgba(13, 74, 62, 0.16));
    }

    .pt-hero__copy {
      display: grid;
      gap: 1rem;
      align-content: start;
    }

    .pt-eyebrow {
      margin: 0;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .pt-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2.1rem, 4.2vw, 3.1rem);
      font-weight: 500;
      line-height: 1.08;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .pt-lead {
      margin: 0;
      font-size: 1.06rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
      max-width: 56ch;
    }

    .pt-hero__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding-top: 0.25rem;
    }

    .pt-hero__media {
      position: relative;
      border-radius: 20px;
      overflow: hidden;
      aspect-ratio: 4 / 3;
      border: 1px solid var(--border-hairline, #dde5e0);
      background: var(--bg-muted, #eff4f1);
    }

    .pt-hero__media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 18%;
      display: block;
    }

    .pt-hero__badge {
      position: absolute;
      left: 0.85rem;
      right: 0.85rem;
      bottom: 0.85rem;
      padding: 0.7rem 0.95rem;
      border-radius: 14px;
      background: rgba(13, 74, 62, 0.9);
      backdrop-filter: blur(10px);
      color: #ffffff;
      font-size: 0.88rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .pt-hero__badge span {
      color: #a7f3d6;
      font-size: 0.8rem;
      font-weight: 700;
      white-space: nowrap;
    }

    /* 3-Pillar Trust Bar */
    .pt-trust-bar {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }

    .pt-trust-item {
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      border-radius: 18px;
      padding: 1.2rem 1.3rem;
      display: grid;
      gap: 0.3rem;
    }

    .pt-trust-item strong {
      font-size: 1.02rem;
      color: var(--accent-fg);
    }

    .pt-trust-item p {
      margin: 0;
      font-size: 0.93rem;
      line-height: 1.5;
      color: var(--text-secondary, #435751);
    }

    /* Mode Switch & Directory Controls */
    .pt-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .pt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .pt-chip {
      min-height: 46px;
      padding: 0.5rem 1.05rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-surface, #ffffff);
      color: var(--text-secondary, #435751);
      font-family: inherit;
      font-size: 0.92rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 150ms ease;
    }

    .pt-chip:hover {
      border-color: var(--accent-fg);
      color: var(--text-primary, #13231f);
    }

    .pt-chip.is-selected {
      background: var(--btn-primary-bg);
      border-color: var(--accent-fg);
      color: #ffffff;
    }

    .pt-search-box {
      flex: 1 1 280px;
      max-width: 380px;
    }

    .pt-input,
    .pt-textarea {
      width: 100%;
      min-width: 0;
      min-height: 52px;
      padding: 0.75rem 1rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-surface, #ffffff);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.45;
    }

    .pt-textarea {
      min-height: 110px;
      resize: vertical;
    }

    .pt-input:focus,
    .pt-textarea:focus {
      outline: none;
      border-color: var(--accent-fg);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.14);
    }

    /* Partner Cards Grid */
    .pt-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.35rem;
    }

    .pt-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 22px;
      padding: 1.65rem;
      display: flex;
      flex-direction: column;
      gap: 1.05rem;
      box-shadow: var(--shadow-subtle, 0 10px 28px -18px rgba(13, 74, 62, 0.14));
      transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
    }

    .pt-card:hover {
      transform: translateY(-2px);
      border-color: var(--border-strong, #c2d0c8);
    }

    .pt-card.is-featured {
      border: 1.5px solid var(--border-accent);
      box-shadow: 0 16px 36px -20px rgba(13, 74, 62, 0.24);
    }

    .pt-card__top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .pt-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .pt-badge-verified {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.3rem 0.78rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 0.8rem;
      font-weight: 700;
    }

    .pt-badge-featured {
      display: inline-flex;
      align-items: center;
      padding: 0.3rem 0.78rem;
      border-radius: 999px;
      background: var(--state-warn-bg, #fef7e8);
      border: 1px solid var(--state-warn-border, #eacc8f);
      color: var(--state-warn-fg, #8a4e04);
      font-size: 0.8rem;
      font-weight: 700;
    }

    .pt-type-pill {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--text-muted, #5c716b);
    }

    .pt-card__heading {
      display: grid;
      gap: 0.25rem;
    }

    .pt-card__name {
      margin: 0;
      font-size: 1.38rem;
      font-weight: 700;
      line-height: 1.22;
      color: var(--text-primary, #13231f);
    }

    .pt-card__specialty {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 600;
      color: var(--accent-fg);
    }

    .pt-card__bio {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.6;
      color: var(--text-secondary, #435751);
    }

    .pt-specs {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem 1rem;
      padding: 1rem 1.1rem;
      border-radius: 14px;
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
    }

    .pt-specs dt {
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted, #5c716b);
    }

    .pt-specs dd {
      margin: 0.15rem 0 0;
      font-size: 0.94rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .pt-specs code {
      font-family: var(--font-mono, monospace);
      font-size: 0.88rem;
    }

    .pt-tags-label {
      display: block;
      margin-bottom: 0.45rem;
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted, #5c716b);
    }

    .pt-pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .pt-product-pill {
      padding: 0.32rem 0.75rem;
      border-radius: 999px;
      background: var(--bg-muted, #eff4f1);
      border: 1px solid var(--border-hairline, #dde5e0);
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .pt-services {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 0.35rem;
    }

    .pt-services li {
      position: relative;
      padding-left: 1.35rem;
      font-size: 0.94rem;
      color: var(--text-secondary, #435751);
    }

    .pt-services li::before {
      content: '✓';
      position: absolute;
      left: 0;
      font-weight: 800;
      color: var(--accent-fg);
    }

    .pt-card__actions {
      margin-top: auto;
      padding-top: 0.4rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .pt-consult-box {
      padding: 1rem 1.1rem;
      border-radius: 14px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      display: grid;
      gap: 0.6rem;
    }

    .pt-consult-box p {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.5;
      color: var(--text-primary, #13231f);
    }

    /* Buttons */
    .pt-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.45rem;
      min-height: 50px;
      padding: 0.65rem 1.3rem;
      border-radius: 999px;
      font-family: inherit;
      font-size: 0.96rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: transform 150ms ease, background-color 150ms ease, border-color 150ms ease;
    }

    .pt-btn--primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      border: 1.5px solid var(--border-accent);
    }

    .pt-btn--primary:hover:not(:disabled) {
      transform: translateY(-1px);
      background: var(--btn-primary-bg-hover);
      border-color: var(--accent-fg);
    }

    .pt-btn--outline {
      background: var(--bg-surface, #ffffff);
      color: var(--text-primary, #13231f);
      border: 1.5px solid var(--border-strong, #c2d0c8);
    }

    .pt-btn--outline:hover:not(:disabled) {
      border-color: var(--accent-fg);
      background: var(--bg-muted, #eff4f1);
    }

    /* Onboarding Journey + Pricing Tiers */
    .pt-steps {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
      background: var(--bg-muted, #eff4f1);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 1.4rem;
    }

    .pt-step {
      display: grid;
      gap: 0.35rem;
      align-content: start;
    }

    .pt-step__num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      font-family: var(--font-mono, monospace);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .pt-step strong {
      font-size: 1rem;
      color: var(--text-primary, #13231f);
    }

    .pt-step p {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.5;
      color: var(--text-secondary, #435751);
    }

    .pt-section-title {
      margin: 0 0 1rem;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.75rem;
      font-weight: 500;
      color: var(--text-primary, #13231f);
    }

    .pt-plans-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .pt-plan-card {
      background: var(--bg-surface, #ffffff);
      border: 1.5px solid var(--border-hairline, #dde5e0);
      border-radius: 22px;
      padding: 1.65rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      position: relative;
    }

    .pt-plan-card.is-highlight {
      border-color: var(--accent-fg);
      box-shadow: 0 18px 36px -20px rgba(13, 74, 62, 0.24);
    }

    .pt-plan-card.is-selected {
      border-color: var(--accent-fg);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.16);
    }

    .pt-plan-popular {
      align-self: flex-start;
      padding: 0.25rem 0.7rem;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .pt-plan-card h3 {
      margin: 0.2rem 0 0.35rem;
      font-size: 1.22rem;
      color: var(--text-primary, #13231f);
    }

    .pt-plan-audience {
      font-size: 0.88rem;
      color: var(--text-muted, #5c716b);
      font-weight: 600;
    }

    .pt-plan-price {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--border-hairline, #dde5e0);
    }

    .pt-plan-price strong {
      font-size: 1.85rem;
      font-weight: 800;
      color: var(--text-primary, #13231f);
    }

    .pt-plan-price span {
      font-size: 0.92rem;
      color: var(--text-muted, #5c716b);
    }

    .pt-plan-features {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 0.5rem;
      flex: 1;
    }

    .pt-plan-features li {
      position: relative;
      padding-left: 1.35rem;
      font-size: 0.94rem;
      line-height: 1.48;
      color: var(--text-secondary, #435751);
    }

    .pt-plan-features li::before {
      content: '✓';
      position: absolute;
      left: 0;
      font-weight: 800;
      color: var(--accent-fg);
    }

    /* Application Form Surface */
    .pt-form-card {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 24px;
      padding: 2rem;
      display: grid;
      gap: 1.25rem;
      box-shadow: var(--shadow-subtle, 0 12px 30px -18px rgba(13, 74, 62, 0.14));
    }

    .pt-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.1rem;
    }

    .pt-field {
      display: grid;
      gap: 0.4rem;
    }

    .pt-label {
      font-size: 0.94rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .pt-billing-note {
      padding: 0.95rem 1.15rem;
      border-radius: 14px;
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
      font-size: 0.94rem;
      color: var(--text-secondary, #435751);
      line-height: 1.55;
    }

    .pt-error {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 12px;
      background: var(--state-danger-bg, #fdf2f2);
      border: 1px solid var(--state-danger-border, #f0b8ba);
      color: var(--state-danger-fg, #a61e22);
      font-size: 0.95rem;
      font-weight: 600;
    }

    .pt-empty {
      padding: 2.25rem 1.5rem;
      border-radius: 18px;
      border: 1px dashed var(--border-strong, #c2d0c8);
      text-align: center;
      color: var(--text-secondary, #435751);
      font-size: 1rem;
    }

    @media (max-width: 960px) {
      .pt-hero,
      .pt-trust-bar,
      .pt-steps,
      .pt-plans-grid,
      .pt-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .pt-page {
        padding: 1.1rem 0.95rem 3.5rem;
      }

      .pt-hero,
      .pt-form-card {
        padding: 1.35rem;
      }

      .pt-specs,
      .pt-form-grid {
        grid-template-columns: 1fr;
      }

      .pt-hero__actions .pt-btn,
      .pt-card__actions .pt-btn {
        width: 100%;
      }
    }
  `],
  template: `
    <section class="pt-page" aria-labelledby="partners-page-title">
      <!-- Editorial Hero -->
      <div class="pt-hero">
        <div class="pt-hero__copy">
          <p class="pt-eyebrow">Verified SafeMeds Partners &middot; Ghana</p>
          <h1 id="partners-page-title" class="pt-title">
            Trusted pharmacies &amp; pharmacists keeping families safe.
          </h1>
          <p class="pt-lead">
            SafeMeds stays 100% free for patients and older adults. Licensed pharmacies, tele-pharmacists, clinics, and distributors partner with us to offer sealed, Ghana FDA-registered refills and clear medication counseling.
          </p>
          <div class="pt-hero__actions">
            <button
              type="button"
              class="pt-btn"
              [class.pt-btn--primary]="mode() === 'directory'"
              [class.pt-btn--outline]="mode() !== 'directory'"
              (click)="mode.set('directory')"
            >
              Browse Verified Partners ({{ safemeds.providers().length }})
            </button>
            <button
              type="button"
              class="pt-btn"
              [class.pt-btn--primary]="mode() === 'apply'"
              [class.pt-btn--outline]="mode() !== 'apply'"
              (click)="mode.set('apply')"
            >
              Become a Partner
            </button>
          </div>
        </div>

        <div class="pt-hero__media">
          <img
            src="/assets/scenes/scene-4-pharmacy.jpg"
            alt="A smiling licensed Ghanaian pharmacist holding a sealed medicine box inside a modern pharmacy."
            loading="eager"
          />
          <div class="pt-hero__badge">
            <strong>Every Partner is license-checked</strong>
            <span>PCG &middot; HeFRA &middot; FDA</span>
          </div>
        </div>
      </div>

      <!-- Editorial & Clinical Independence Trust Bar -->
      <div class="pt-trust-bar" role="region" aria-label="Partner independence guarantees">
        <div class="pt-trust-item">
          <strong>100% License Verified</strong>
          <p>Every pharmacy, clinic, and pharmacist passes Pharmacy Council Ghana, HeFRA, or FDA review before appearing here.</p>
        </div>
        <div class="pt-trust-item">
          <strong>Never Pay-to-Pass</strong>
          <p>Partner listing fees fund free public checks—they never buy FDA approval or suppress safety alerts.</p>
        </div>
        <div class="pt-trust-item">
          <strong>Direct Family Care</strong>
          <p>Speak directly with clinicians who verify heart refills, spot drug-herb clashes, and speak English, Twi, or Ewe.</p>
        </div>
      </div>

      <!-- VIEW 1: VERIFIED PARTNERS DIRECTORY -->
      @if (mode() === 'directory') {
        <div class="pt-toolbar">
          <div class="pt-chips" role="group" aria-label="Filter partners by specialty type">
            @for (tab of typeChips; track tab.value) {
              <button
                type="button"
                class="pt-chip"
                [class.is-selected]="typeFilter() === tab.value"
                (click)="typeFilter.set(tab.value)"
              >
                {{ tab.label }}
              </button>
            }
          </div>

          <div class="pt-search-box">
            <label for="partner-filter-q" class="sr-only">Search verified partners</label>
            <input
              id="partner-filter-q"
              type="text"
              class="pt-input"
              placeholder="Search city, pharmacy, or medicine..."
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
            />
          </div>
        </div>

        <p style="margin: 0 0 1rem; font-size: 0.92rem; color: var(--text-secondary);">
          <strong>Directory transparency:</strong> Established Accra pharmacies below are listed from public branch directories with their published phone numbers and addresses. Call directly to confirm stock, hours, and current licensing. Official <em>Verified Partner</em> status applies only to onboarded pharmacies whose licenses have been confirmed by SafeMeds.
        </p>

        <div class="pt-grid">
          @for (prov of filteredProviders(); track prov.id) {
            <article class="pt-card" [class.is-featured]="prov.monthlyFeeGhs > 0 && prov.tier === 'featured_consult'">
              <div class="pt-card__top">
                <div class="pt-badges">
                  @if (prov.licenseNumber === 'Public directory listing') {
                    <span class="pt-badge-verified">Public Directory · Accra</span>
                  } @else {
                    <span class="pt-badge-verified">&#10003; Verified Partner</span>
                  }
                  @if (prov.monthlyFeeGhs > 0 && prov.tier === 'featured_consult') {
                    <span class="pt-badge-featured">Featured Care Partner</span>
                  }
                </div>
                <span class="pt-type-pill">{{ safemeds.providerTypeLabel(prov.providerType) }}</span>
              </div>

              <div class="pt-card__heading">
                <h2 class="pt-card__name">{{ prov.businessName }}</h2>
                <p class="pt-card__specialty">{{ prov.specialty }}</p>
              </div>

              <p class="pt-card__bio">{{ prov.bio }}</p>

              <dl class="pt-specs">
                <div>
                  <dt>License</dt>
                  <dd><code>{{ prov.licenseNumber }}</code> &middot; {{ prov.licenseBody }}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{{ prov.city }}, {{ prov.region }}</dd>
                </div>
                <div>
                  <dt>Consultation / Refill</dt>
                  <dd>{{ prov.consultationFee }}</dd>
                </div>
                <div>
                  <dt>Direct Phone</dt>
                  <dd>{{ prov.contactPhone }}</dd>
                </div>
              </dl>

              @if (prov.featuredProducts.length > 0) {
                <div>
                  <span class="pt-tags-label">Verified products &amp; refills</span>
                  <div class="pt-pill-row">
                    @for (item of prov.featuredProducts; track item) {
                      <span class="pt-product-pill">{{ item }}</span>
                    }
                  </div>
                </div>
              }

              @if (prov.services.length > 0) {
                <ul class="pt-services">
                  @for (svc of prov.services; track svc) {
                    <li>{{ svc }}</li>
                  }
                </ul>
              }

              @if (consultOpenId() === prov.id) {
                <div class="pt-consult-box" role="region" aria-label="Quick family consultation message">
                  <p>
                    <strong>Ready to call or message {{ prov.businessName }}?</strong><br />
                    Copy a ready-made care inquiry to paste into WhatsApp or read over the phone:
                  </p>
                  <div class="pt-card__actions">
                    <button type="button" class="pt-btn pt-btn--primary" (click)="copyConsultMessage(prov)">
                      {{ copiedConsultId() === prov.id ? 'Inquiry copied ✓' : 'Copy WhatsApp inquiry' }}
                    </button>
                    <button type="button" class="pt-btn pt-btn--outline" (click)="consultOpenId.set(null)">
                      Close
                    </button>
                  </div>
                </div>
              }

              <div class="pt-card__actions">
                <a class="pt-btn pt-btn--primary" [href]="'tel:' + cleanPhone(prov.contactPhone)">
                  Call Partner
                </a>
                <button
                  type="button"
                  class="pt-btn pt-btn--outline"
                  (click)="consultOpenId.set(consultOpenId() === prov.id ? null : prov.id)"
                >
                  Request Consult
                </button>
                <button
                  type="button"
                  class="pt-btn pt-btn--outline"
                  (click)="copyPartnerCard(prov)"
                >
                  {{ copiedId() === prov.id ? 'Shared ✓' : 'Share' }}
                </button>
              </div>
            </article>
          } @empty {
            <div class="pt-empty">
              No verified Partners match your filter yet. Try clearing the search box.
            </div>
          }
        </div>
      }

      <!-- VIEW 2: BECOME A PARTNER (PLANS & ONBOARDING) -->
      @if (mode() === 'apply') {
        <div class="pt-steps" aria-label="How partner verification works">
          <div class="pt-step">
            <span class="pt-step__num">01</span>
            <strong>Submit your license details</strong>
            <p>Share your Pharmacy Council Ghana, HeFRA, or Ghana FDA license number, services, and stocked refills.</p>
          </div>
          <div class="pt-step">
            <span class="pt-step__num">02</span>
            <strong>Human credential review</strong>
            <p>SafeMeds moderators confirm your active regulatory standing before any listing goes public.</p>
          </div>
          <div class="pt-step">
            <span class="pt-step__num">03</span>
            <strong>Appear as a trusted safe option</strong>
            <p>Patients scanning unregistered products see your verified practice right away and can call or book.</p>
          </div>
        </div>

        <section aria-label="Partner plans">
          <h2 class="pt-section-title">Transparent Partner plans (GHS)</h2>
          <div class="pt-plans-grid">
            @for (plan of plans(); track plan.id) {
              <article
                class="pt-plan-card"
                [class.is-highlight]="plan.highlight"
                [class.is-selected]="selectedTier() === plan.id"
              >
                @if (plan.highlight) {
                  <span class="pt-plan-popular">Most Popular</span>
                }
                <div>
                  <span class="pt-plan-audience">{{ plan.audience }}</span>
                  <h3>{{ plan.name }}</h3>
                </div>
                <div class="pt-plan-price">
                  <strong>GHS {{ plan.monthlyFeeGhs }}</strong>
                  <span>/ month</span>
                </div>
                <ul class="pt-plan-features">
                  @for (feat of plan.features; track feat) {
                    <li>{{ feat }}</li>
                  }
                </ul>
                <button
                  type="button"
                  class="pt-btn"
                  [class.pt-btn--primary]="selectedTier() === plan.id"
                  [class.pt-btn--outline]="selectedTier() !== plan.id"
                  (click)="selectedTier.set(plan.id)"
                >
                  {{ selectedTier() === plan.id ? 'Selected plan ✓' : 'Select this plan' }}
                </button>
              </article>
            }
          </div>
        </section>

        @if (submittedProvider(); as created) {
          <article class="pt-form-card" role="status">
            <span class="pt-badge-verified" style="justify-self: start;">&#10003; Partner application received</span>
            <h2 class="pt-section-title" style="margin: 0;">Thank you, {{ created.businessName }}</h2>
            <p class="pt-lead">
              Your Partner application under license <code>{{ created.licenseNumber }}</code> ({{ created.licenseBody }}) is now queued for verification. Once approved by our moderators, your verified profile will appear in the SafeMeds Partners directory.
            </p>
            <div class="pt-hero__actions">
              <button type="button" class="pt-btn pt-btn--primary" (click)="mode.set('directory')">
                View Verified Partners
              </button>
              <button type="button" class="pt-btn pt-btn--outline" (click)="resetApplication()">
                Register another Partner
              </button>
            </div>
          </article>
        } @else {
          <section class="pt-form-card" aria-labelledby="partner-apply-heading">
            <div>
              <p class="pt-eyebrow">Licensed Partner Application</p>
              <h2 id="partner-apply-heading" class="pt-section-title" style="margin: 0.3rem 0 0.35rem;">
                Apply to join SafeMeds Partners
              </h2>
              <p class="pt-lead">
                Only active, licensed pharmacies, registered pharmacists, clinics, and distributors are approved.
              </p>
            </div>

            <form (ngSubmit)="onSubmitApplication()" novalidate style="display: grid; gap: 1.15rem;">
              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-name" class="pt-label">Pharmacy, clinic, or practitioner name *</label>
                  <input
                    id="biz-name"
                    name="businessName"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. Tema Harbour Licensed Pharmacy"
                    [ngModel]="businessName()"
                    (ngModelChange)="businessName.set($event)"
                    required
                  />
                </div>

                <div class="pt-field">
                  <label for="biz-type" class="pt-label">Partner category *</label>
                  <select
                    id="biz-type"
                    name="providerType"
                    class="pt-input"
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

              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-license" class="pt-label">Regulatory license number *</label>
                  <input
                    id="biz-license"
                    name="licenseNumber"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. PCG-ACC-8841 or HEFRA-2026-102"
                    [ngModel]="licenseNumber()"
                    (ngModelChange)="licenseNumber.set($event)"
                    required
                  />
                </div>

                <div class="pt-field">
                  <label for="biz-body" class="pt-label">Licensing authority</label>
                  <select
                    id="biz-body"
                    name="licenseBody"
                    class="pt-input"
                    [ngModel]="licenseBody()"
                    (ngModelChange)="licenseBody.set($event)"
                  >
                    <option value="Pharmacy Council Ghana">Pharmacy Council Ghana</option>
                    <option value="Food and Drugs Authority (Ghana FDA)">Food and Drugs Authority (Ghana FDA)</option>
                    <option value="HeFRA & Ghana Medical & Dental Council">HeFRA &amp; Ghana Medical &amp; Dental Council</option>
                  </select>
                </div>
              </div>

              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-region" class="pt-label">Region</label>
                  <select
                    id="biz-region"
                    name="region"
                    class="pt-input"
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

                <div class="pt-field">
                  <label for="biz-city" class="pt-label">City or neighborhood</label>
                  <input
                    id="biz-city"
                    name="city"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. East Legon, Accra"
                    [ngModel]="city()"
                    (ngModelChange)="city.set($event)"
                  />
                </div>
              </div>

              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-phone" class="pt-label">Public phone or WhatsApp *</label>
                  <input
                    id="biz-phone"
                    name="contactPhone"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. +233 24 000 1234"
                    [ngModel]="contactPhone()"
                    (ngModelChange)="contactPhone.set($event)"
                    required
                  />
                </div>

                <div class="pt-field">
                  <label for="biz-fee" class="pt-label">Consultation / refill fee</label>
                  <input
                    id="biz-fee"
                    name="consultationFee"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. GHS 40 / consult · Free with refill"
                    [ngModel]="consultationFee()"
                    (ngModelChange)="consultationFee.set($event)"
                  />
                </div>
              </div>

              <div class="pt-field">
                <label for="biz-specialty" class="pt-label">Clinical focus or specialty</label>
                <input
                  id="biz-specialty"
                  name="specialty"
                  type="text"
                  class="pt-input"
                  placeholder="e.g. Cardiovascular Refills & Hypertension Counseling"
                  [ngModel]="specialty()"
                  (ngModelChange)="specialty.set($event)"
                />
              </div>

              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-products" class="pt-label">FDA-registered products stocked (comma-separated)</label>
                  <input
                    id="biz-products"
                    name="featuredProducts"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. Amlodipine 5mg, Lisinopril 10mg, Metformin 500mg"
                    [ngModel]="featuredProducts()"
                    (ngModelChange)="featuredProducts.set($event)"
                  />
                </div>

                <div class="pt-field">
                  <label for="biz-services" class="pt-label">Services offered (comma-separated)</label>
                  <input
                    id="biz-services"
                    name="services"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. BP checks, Drug interaction review, Caregiver delivery"
                    [ngModel]="services()"
                    (ngModelChange)="services.set($event)"
                  />
                </div>
              </div>

              <div class="pt-field">
                <label for="biz-bio" class="pt-label">About your practice</label>
                <textarea
                  id="biz-bio"
                  name="bio"
                  class="pt-textarea"
                  rows="3"
                  placeholder="Share your storage standards, counseling languages (English, Twi, Ewe), and verified supply chain."
                  [ngModel]="bio()"
                  (ngModelChange)="bio.set($event)"
                ></textarea>
              </div>

              <div class="pt-billing-note">
                <strong>No upfront charge today:</strong> Partner billing via <strong>Mobile Money (MTN MoMo / Telecel Cash)</strong> or bank transfer begins only after your regulatory license passes verification.
              </div>

              @if (applyError(); as err) {
                <p class="pt-error" role="alert">{{ err }}</p>
              }

              <div>
                <button type="submit" class="pt-btn pt-btn--primary" [disabled]="isSubmitting()">
                  {{ isSubmitting() ? 'Submitting application...' : 'Submit Partner application' }}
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
  readonly consultOpenId = signal<string | null>(null);
  readonly copiedConsultId = signal<string | null>(null);

  readonly typeChips = [
    { value: 'all', label: 'All Partners' },
    { value: 'pharmacy', label: 'Pharmacies' },
    { value: 'pharmacist', label: 'Tele-Pharmacists' },
    { value: 'clinic', label: 'Clinics' },
    { value: 'distributor', label: 'Distributors' }
  ];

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
    const loaded = this.safemeds.businessPlans();
    if (loaded.length > 0) return loaded;
    return [
      {
        id: 'verified_pharmacy' as const,
        name: 'Verified Pharmacy Partner',
        monthlyFeeGhs: 250,
        audience: 'Licensed retail pharmacies & OTCMS',
        highlight: false,
        features: [
          'Pharmacy Council / Ghana FDA license verification seal',
          'List up to 25 FDA-registered medicines & refills',
          'Appear as a safe alternative when users scan unregistered drugs',
          'Direct phone & WhatsApp refill inquiries'
        ]
      },
      {
        id: 'featured_consult' as const,
        name: 'Featured Care Partner',
        monthlyFeeGhs: 600,
        audience: 'Tele-pharmacists, chronic-care pharmacies & clinics',
        highlight: true,
        features: [
          'Everything in Verified Pharmacy Partner',
          'Priority placement on Heart, Hypertension & Diabetes checks',
          'Offer 1-on-1 medication interaction & family cabinet reviews',
          'Monthly anonymized regional medicine safety trends'
        ]
      },
      {
        id: 'enterprise_shield' as const,
        name: 'Distributor & Brand Shield',
        monthlyFeeGhs: 2500,
        audience: 'Registered importers, manufacturers & hospital networks',
        highlight: false,
        features: [
          'Unlimited FDA-registered batch & packaging references',
          'Early alerts when communities report suspected fakes of your batch',
          'Dedicated batch-clarification channel with moderators',
          'Regional pharmacovigilance & storage insights'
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

  copyPartnerCard(prov: BusinessProvider): void {
    const msg = `SafeMeds Verified Partner:\n${prov.businessName} (${prov.licenseNumber})\nFocus: ${prov.specialty}\nLocation: ${prov.city}, ${prov.region}\nContact: ${prov.contactPhone}\nFee: ${prov.consultationFee}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(msg);
      this.copiedId.set(prov.id);
      setTimeout(() => {
        if (this.copiedId() === prov.id) this.copiedId.set(null);
      }, 2500);
    }
  }

  copyConsultMessage(prov: BusinessProvider): void {
    const msg = `Hello ${prov.businessName}, I found your verified SafeMeds Partner profile (${prov.licenseNumber}). I would like to ask about a safe Ghana FDA-registered refill / medication check for my family.`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(msg);
      this.copiedConsultId.set(prov.id);
      setTimeout(() => {
        if (this.copiedConsultId() === prov.id) this.copiedConsultId.set(null);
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
