import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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

    /* Compact Select-a-Pharmacy Row Cards (inspired by minimalist mobile booking rows) */
    .pt-select-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.4rem 1rem;
      margin-bottom: -1rem;
    }

    .pt-select-kicker {
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--text-primary);
    }

    .pt-select-hint {
      font-size: 0.88rem;
      font-weight: 500;
      color: var(--text-muted);
    }

    .pt-transparency-note {
      margin: -1.1rem 0 0;
      font-size: 0.88rem;
      line-height: 1.5;
      color: var(--text-secondary);
      padding: 0.75rem 1rem;
      border-radius: 14px;
      background: var(--bg-inset);
      border: 1px solid var(--border-hairline);
    }

    .pt-row-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .pt-row-card {
      width: 100%;
      min-height: 92px;
      padding: 1rem 1.1rem;
      border-radius: 22px;
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      box-shadow: 0 6px 20px -16px rgba(13, 74, 62, 0.18);
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.9rem;
      text-align: left;
      font-family: inherit;
      color: var(--text-primary);
      cursor: pointer;
      transition: transform 140ms ease, border-color 150ms ease, box-shadow 150ms ease;
    }

    .pt-row-card:hover,
    .pt-row-card:focus-visible {
      border-color: var(--border-accent);
      box-shadow: 0 12px 28px -18px rgba(13, 74, 62, 0.28);
      transform: translateY(-1px);
      outline: none;
    }

    .pt-row-card:focus-visible {
      outline: 3px solid var(--accent-fg);
      outline-offset: 2px;
    }

    .pt-row-icon {
      width: 50px;
      height: 50px;
      border-radius: 999px;
      background: var(--state-safe-bg);
      border: 1px solid var(--state-safe-border);
      color: var(--accent-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .pt-row-icon svg {
      width: 22px;
      height: 22px;
    }

    .pt-row-body {
      min-width: 0;
      display: grid;
      gap: 0.26rem;
    }

    .pt-row-title {
      font-size: 1.04rem;
      font-weight: 800;
      line-height: 1.25;
      color: var(--text-primary);
      letter-spacing: -0.01em;
    }

    .pt-row-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      align-items: center;
    }

    .pt-row-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.16rem 0.55rem;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      background: var(--state-safe-bg);
      color: var(--state-safe-fg);
      border: 1px solid var(--state-safe-border);
    }

    .pt-row-pill--featured {
      background: var(--state-warn-bg);
      color: var(--state-warn-fg);
      border-color: var(--state-warn-border);
    }

    .pt-row-sub {
      font-size: 0.87rem;
      line-height: 1.38;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .pt-row-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.28rem;
      min-height: 44px;
      padding: 0 1.05rem;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      font-size: 0.88rem;
      font-weight: 700;
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* Dedicated Partner Detail Page */
    .pt-detail-page {
      display: grid;
      gap: 1.5rem;
      max-width: 900px;
      margin: 0 auto;
      width: 100%;
    }

    .pt-detail-back {
      justify-self: start;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      min-height: 46px;
      padding: 0 1.15rem;
      border-radius: 999px;
      background: var(--bg-surface);
      border: 1.5px solid var(--border-strong);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 700;
      cursor: pointer;
    }

    .pt-detail-back:hover {
      border-color: var(--border-accent);
      color: var(--accent-fg);
    }

    .pt-detail-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 26px;
      padding: 2rem;
      box-shadow: var(--shadow-card);
      display: grid;
      gap: 1.5rem;
    }

    .pt-detail-head {
      display: flex;
      align-items: flex-start;
      gap: 1.1rem;
    }

    .pt-detail-icon {
      width: 64px;
      height: 64px;
      border-radius: 999px;
      background: var(--state-safe-bg);
      border: 1.5px solid var(--state-safe-border);
      color: var(--accent-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .pt-detail-icon svg {
      width: 30px;
      height: 30px;
    }

    .pt-detail-title {
      margin: 0.35rem 0 0.25rem;
      font-family: var(--font-serif);
      font-size: clamp(1.65rem, 3.6vw, 2.3rem);
      font-weight: 600;
      line-height: 1.12;
      color: var(--text-primary);
      letter-spacing: -0.02em;
    }

    .pt-detail-specialty {
      margin: 0;
      font-size: 1.02rem;
      font-weight: 600;
      color: var(--accent-fg);
    }

    .pt-detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.7rem;
    }

    .pt-detail-section h2 {
      margin: 0 0 0.65rem;
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .pt-detail-section p {
      margin: 0;
      font-size: 1rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .pt-safety-box {
      padding: 1.05rem 1.2rem;
      border-radius: 16px;
      background: var(--state-info-bg);
      border: 1.5px solid var(--state-info-border);
      color: var(--text-primary);
      font-size: 0.94rem;
      line-height: 1.55;
    }

    .pt-safety-box a {
      color: var(--accent-fg);
      font-weight: 700;
      text-decoration: underline;
    }

    .pt-map-frame {
      width: 100%;
      height: 300px;
      border-radius: 18px;
      overflow: hidden;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-inset);
    }

    .pt-map-frame iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }

    .pt-map-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: 0.85rem;
    }

    .pt-map-note {
      margin: 0.5rem 0 0;
      font-size: 0.84rem;
      color: var(--text-muted);
    }

    .pt-logo-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 12px;
      background: #ffffff;
      padding: 4px;
      display: block;
    }

    .pt-row-icon.has-logo,
    .pt-detail-icon.has-logo {
      background: #ffffff;
      border-color: var(--border-hairline);
      border-radius: 16px;
      padding: 0;
      overflow: hidden;
    }

    .pt-row-icon.is-safemeds,
    .pt-detail-icon.is-safemeds {
      background: #ecf8f3;
      border-color: #a3dac5;
      border-radius: 16px;
    }

    :host-context([data-theme="dark"]) .pt-row-icon.is-safemeds,
    :host-context([data-theme="dark"]) .pt-detail-icon.is-safemeds {
      background: #173e34;
      border-color: rgba(122, 224, 188, 0.36);
    }

    .pt-storefront-card {
      width: 100%;
      border-radius: 18px;
      overflow: hidden;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-inset);
    }

    .pt-storefront-card img {
      width: 100%;
      max-height: 320px;
      object-fit: cover;
      display: block;
    }

    .pt-storefront-cap {
      margin: 0;
      padding: 0.55rem 0.9rem;
      font-size: 0.82rem;
      color: var(--text-muted);
      border-top: 1px solid var(--border-hairline);
    }

    .pt-locality-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
      margin-top: -1rem;
    }

    .pt-locality-label {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--text-muted);
      margin-right: 0.25rem;
    }

    .pt-nearby {
      display: grid;
      gap: 0.9rem;
    }

    .pt-nearby__title {
      margin: 0;
      font-size: 0.84rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    @media (max-width: 960px) {
      .pt-hero,
      .pt-trust-bar,
      .pt-steps,
      .pt-plans-grid,
      .pt-grid,
      .pt-row-list {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .pt-page {
        padding: 1.1rem 0.95rem 3.5rem;
      }

      .pt-hero,
      .pt-form-card,
      .pt-detail-card {
        padding: 1.35rem;
      }

      .pt-row-card {
        padding: 0.9rem 0.95rem;
        gap: 0.72rem;
        border-radius: 20px;
      }

      .pt-row-icon {
        width: 44px;
        height: 44px;
      }

      .pt-row-cta {
        padding: 0 0.85rem;
        font-size: 0.84rem;
      }

      .pt-detail-head {
        flex-direction: column;
        gap: 0.8rem;
      }

      .pt-detail-actions .pt-btn {
        width: 100%;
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
      @if (selectedPartner(); as prov) {
        <!-- DEDICATED PARTNER DETAIL PAGE -->
        <div class="pt-detail-page">
          <button type="button" class="pt-detail-back" (click)="closePartner()">
            &larr; Back to Partners
          </button>

          <article class="pt-detail-card">
            <div class="pt-detail-head">
              <span
                class="pt-detail-icon"
                [class.has-logo]="!!prov.logoUrl"
                [class.is-safemeds]="!prov.logoUrl"
                aria-hidden="true"
              >
                @if (prov.logoUrl) {
                  <img
                    class="pt-logo-img"
                    [src]="prov.logoUrl"
                    [alt]="prov.businessName + ' logo'"
                  />
                } @else {
                  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 76%; height: 76%;">
                    <defs>
                      <clipPath [attr.id]="'smDetailCap-' + prov.id">
                        <rect x="27" y="8" width="46" height="84" rx="23" />
                      </clipPath>
                    </defs>
                    <g [attr.clip-path]="'url(#smDetailCap-' + prov.id + ')'">
                      <path d="M27 8 H73 V29 C73 36.5 64 38.2 50 40.5 C36 42.8 29 47 27 56.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                      <path d="M73 92 H27 V71 C27 63.5 36 61.8 50 59.5 C64 57.2 71 53 73 43.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                      <path d="M31.5 58.5 C35.5 47 47 44 68.5 41.5 C64.5 53 53 56 31.5 58.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#7AE0BC' : '#22C58B'" />
                    </g>
                  </svg>
                }
              </span>

              <div style="min-width: 0; flex: 1;">
                <div class="pt-badges">
                  @if (prov.licenseNumber === 'Public directory listing') {
                    <span class="pt-row-pill">Free Community Directory</span>
                  } @else {
                    <span class="pt-row-pill">&#10003; Verified Partner</span>
                  }
                  @if (prov.locality) {
                    <span class="pt-type-pill">{{ prov.locality }}</span>
                  }
                  <span class="pt-type-pill">{{ safemeds.providerTypeLabel(prov.providerType) }}</span>
                </div>
                <h1 id="partners-page-title" class="pt-detail-title">{{ prov.businessName }}</h1>
                <p class="pt-detail-specialty">{{ prov.specialty }}</p>
              </div>
            </div>

            <div class="pt-detail-actions">
              <a class="pt-btn pt-btn--primary" [href]="'tel:' + cleanPhone(prov.contactPhone)">
                Call {{ prov.contactPhone }}
              </a>
              <a
                class="pt-btn pt-btn--outline"
                [href]="buildPartnerWhatsAppUrl(prov)"
                target="_blank"
                rel="noopener noreferrer"
              >
                Send on WhatsApp
              </a>
              @if (prov.websiteUrl) {
                <a
                  class="pt-btn pt-btn--outline"
                  [href]="prov.websiteUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit website &nearr;
                </a>
              }
              <button
                type="button"
                class="pt-btn pt-btn--outline"
                (click)="copyPartnerCard(prov)"
              >
                {{ copiedId() === prov.id ? 'Link & details copied ✓' : 'Share page' }}
              </button>
            </div>

            @if (prov.storefrontUrl) {
              <figure class="pt-storefront-card" style="margin: 0;">
                <img
                  [src]="prov.storefrontUrl"
                  [alt]="prov.businessName + ' storefront or pharmacy photo'"
                  loading="lazy"
                />
                <figcaption class="pt-storefront-cap">
                  Publicly shared photo of {{ prov.businessName }} &middot; Confirm current hours &amp; stock directly by phone.
                </figcaption>
              </figure>
            }

            <dl class="pt-specs">
              <div>
                <dt>Location / Address</dt>
                <dd>{{ prov.city }}, {{ prov.region }}</dd>
              </div>
              <div>
                <dt>Direct Phone</dt>
                <dd><a [href]="'tel:' + cleanPhone(prov.contactPhone)" style="color: var(--accent-fg); font-weight: 700; text-decoration: underline;">{{ prov.contactPhone }}</a></dd>
              </div>
              <div>
                <dt>Listing Status</dt>
                <dd>{{ prov.licenseNumber }} &middot; {{ prov.licenseBody }}</dd>
              </div>
              <div>
                <dt>Fees / Refills</dt>
                <dd>{{ prov.consultationFee }}</dd>
              </div>
              @if (prov.websiteUrl) {
                <div>
                  <dt>Official Website</dt>
                  <dd>
                    <a
                      [href]="prov.websiteUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="color: var(--accent-fg); font-weight: 700; text-decoration: underline; word-break: break-all;"
                    >
                      {{ cleanWebsiteHost(prov.websiteUrl) }} &nearr;
                    </a>
                  </dd>
                </div>
              }
            </dl>

            <section class="pt-detail-section">
              <h2>About</h2>
              <p>{{ prov.bio }}</p>
            </section>

            @if (prov.services.length > 0) {
              <section class="pt-detail-section">
                <h2>Services</h2>
                <ul class="pt-services">
                  @for (svc of prov.services; track svc) {
                    <li>{{ svc }}</li>
                  }
                </ul>
              </section>
            }

            @if (prov.featuredProducts.length > 0) {
              <section class="pt-detail-section">
                <h2>Commonly stocked &amp; refills</h2>
                <div class="pt-pill-row">
                  @for (item of prov.featuredProducts; track item) {
                    <span class="pt-product-pill">{{ item }}</span>
                  }
                </div>
              </section>
            }

            <section class="pt-detail-section" aria-label="Google Maps location">
              <h2>Location on Google Maps</h2>
              <div class="pt-map-frame">
                @if (selectedPartnerMapUrl(); as mapUrl) {
                  <iframe
                    [src]="mapUrl"
                    [title]="'Google Maps location for ' + prov.businessName"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                    allowfullscreen
                  ></iframe>
                }
              </div>
              <div class="pt-map-actions">
                <a
                  class="pt-btn pt-btn--primary"
                  [href]="buildGoogleMapsSearchUrl(prov)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps &nearr;
                </a>
                <a
                  class="pt-btn pt-btn--outline"
                  [href]="buildGoogleMapsDirectionsUrl(prov)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get Directions &nearr;
                </a>
              </div>
              <p class="pt-map-note">
                Real map pin &amp; Street View available directly inside Google Maps. Storefront photos appear automatically in Google Maps when opened.
              </p>
            </section>

            <div class="pt-safety-box">
              <strong>Before leaving the counter:</strong> Check that every pack has an intact foil seal, a clear expiry date, and a Ghana FDA registration number (<code>FDA/SD</code> or <code>FDA/HD</code>). For recalls or suspicious batches, call Ghana FDA toll-free on <a href="tel:0800151000">0800 151 000</a>.
            </div>
          </article>

          @if (nearbyPartners().length > 0) {
            <div class="pt-nearby">
              <h2 class="pt-nearby__title">Other pharmacies to explore</h2>
              <div class="pt-row-list">
                @for (other of nearbyPartners(); track other.id) {
                  <button
                    type="button"
                    class="pt-row-card"
                    (click)="openPartner(other)"
                    [attr.aria-label]="'View details for ' + other.businessName"
                  >
                    <span
                      class="pt-row-icon"
                      [class.has-logo]="!!other.logoUrl"
                      [class.is-safemeds]="!other.logoUrl"
                      aria-hidden="true"
                    >
                      @if (other.logoUrl) {
                        <img class="pt-logo-img" [src]="other.logoUrl" [alt]="other.businessName + ' logo'" loading="lazy" />
                      } @else {
                        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 72%; height: 72%;">
                          <defs>
                            <clipPath [attr.id]="'smNearCap-' + other.id">
                              <rect x="27" y="8" width="46" height="84" rx="23" />
                            </clipPath>
                          </defs>
                          <g [attr.clip-path]="'url(#smNearCap-' + other.id + ')'">
                            <path d="M27 8 H73 V29 C73 36.5 64 38.2 50 40.5 C36 42.8 29 47 27 56.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                            <path d="M73 92 H27 V71 C27 63.5 36 61.8 50 59.5 C64 57.2 71 53 73 43.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                            <path d="M31.5 58.5 C35.5 47 47 44 68.5 41.5 C64.5 53 53 56 31.5 58.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#7AE0BC' : '#22C58B'" />
                          </g>
                        </svg>
                      }
                    </span>
                    <span class="pt-row-body">
                      <strong class="pt-row-title">{{ other.businessName }}</strong>
                      <span class="pt-row-sub">{{ other.city }}</span>
                    </span>
                    <span class="pt-row-cta" aria-hidden="true">View &rarr;</span>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      } @else {
      <!-- Editorial Hero -->
      <div class="pt-hero">
        <div class="pt-hero__copy">
          <p class="pt-eyebrow">Free Community Pharmacy Directory &middot; Ghana</p>
          <h1 id="partners-page-title" class="pt-title">
            Discover trusted pharmacies right in your neighborhood.
          </h1>
          <p class="pt-lead">
            SafeMeds Africa is a 100% free social project helping Ghanaians discover licensed pharmacies and drugstores in their localities—with real locations, Google Maps directions, phone numbers, and websites. Listing is completely free.
          </p>
          <div class="pt-hero__actions">
            <button
              type="button"
              class="pt-btn"
              [class.pt-btn--primary]="mode() === 'directory'"
              [class.pt-btn--outline]="mode() !== 'directory'"
              (click)="mode.set('directory')"
            >
              Browse Pharmacies ({{ safemeds.providers().length }})
            </button>
            <button
              type="button"
              class="pt-btn"
              [class.pt-btn--primary]="mode() === 'apply'"
              [class.pt-btn--outline]="mode() !== 'apply'"
              (click)="mode.set('apply')"
            >
              List a Pharmacy Free
            </button>
          </div>
        </div>

        <div class="pt-hero__media">
          <img
            src="/assets/scenes/scene-4-pharmacy.webp"
            alt="A smiling licensed Ghanaian pharmacist holding a sealed medicine box inside a modern pharmacy."
            loading="eager"
            decoding="async"
          />
          <div class="pt-hero__badge">
            <strong>100% Free Community Listing</strong>
            <span>Accra &middot; Expanding nationwide</span>
          </div>
        </div>
      </div>

      <!-- Editorial & Clinical Independence Trust Bar -->
      <div class="pt-trust-bar" role="region" aria-label="Community directory guarantees">
        <div class="pt-trust-item">
          <strong>Always Free (GHS 0)</strong>
          <p>Listing a pharmacy or drugstore on SafeMeds costs nothing—built purely to help Ghanaian families find safe care nearby.</p>
        </div>
        <div class="pt-trust-item">
          <strong>Full Transparency</strong>
          <p>Current Accra stores are public directory entries (not formally partnered yet). Call directly to confirm stock and hours.</p>
        </div>
        <div class="pt-trust-item">
          <strong>Real Store Info &amp; Maps</strong>
          <p>Every pharmacy has its own page with directions, phone number, official website when available, and real storefront photos.</p>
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

        <div class="pt-locality-bar" role="group" aria-label="Filter pharmacies by Accra area">
          <span class="pt-locality-label">Area:</span>
          <button
            type="button"
            class="pt-chip"
            [class.is-selected]="!safemeds.selectedLocation()"
            (click)="safemeds.selectedLocation.set('')"
          >
            All Accra
          </button>
          @for (area of safemeds.accraLocalities; track area) {
            <button
              type="button"
              class="pt-chip"
              [class.is-selected]="safemeds.selectedLocation() === area"
              (click)="safemeds.selectedLocation.set(area)"
            >
              {{ area }}
            </button>
          }
        </div>

        <div class="pt-select-head">
          <span class="pt-select-kicker">Select a pharmacy ({{ filteredProviders().length }})</span>
          <span class="pt-select-hint">Tap any option to view details</span>
        </div>

        <p class="pt-transparency-note">
          <strong>Community directory notice:</strong> These Accra pharmacies are listed free to help Ghanaians discover licensed drugstores nearby. They are public directory entries—not formal paid partnerships yet. Pharmacies can request updates or claim their free listing anytime.
        </p>

        <div class="pt-row-list" aria-live="polite">
          @for (prov of filteredProviders(); track prov.id) {
            <button
              type="button"
              class="pt-row-card"
              (click)="openPartner(prov)"
              [attr.aria-label]="'View full details for ' + prov.businessName"
            >
              <span
                class="pt-row-icon"
                [class.has-logo]="!!prov.logoUrl"
                [class.is-safemeds]="!prov.logoUrl"
                aria-hidden="true"
              >
                @if (prov.logoUrl) {
                  <img
                    class="pt-logo-img"
                    [src]="prov.logoUrl"
                    [alt]="prov.businessName + ' logo'"
                    loading="lazy"
                  />
                } @else {
                  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 72%; height: 72%;">
                    <defs>
                      <clipPath [attr.id]="'smRowCap-' + prov.id">
                        <rect x="27" y="8" width="46" height="84" rx="23" />
                      </clipPath>
                    </defs>
                    <g [attr.clip-path]="'url(#smRowCap-' + prov.id + ')'">
                      <path d="M27 8 H73 V29 C73 36.5 64 38.2 50 40.5 C36 42.8 29 47 27 56.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                      <path d="M73 92 H27 V71 C27 63.5 36 61.8 50 59.5 C64 57.2 71 53 73 43.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#FFFFFF' : '#0D4A3E'" />
                      <path d="M31.5 58.5 C35.5 47 47 44 68.5 41.5 C64.5 53 53 56 31.5 58.5 Z" [attr.fill]="safemeds.theme() === 'dark' ? '#7AE0BC' : '#22C58B'" />
                    </g>
                  </svg>
                }
              </span>

              <span class="pt-row-body">
                <strong class="pt-row-title">{{ prov.businessName }}</strong>
                <span class="pt-row-pills">
                  @if (prov.licenseNumber === 'Public directory listing') {
                    <span class="pt-row-pill">Free Listing</span>
                  } @else {
                    <span class="pt-row-pill">&#10003; Verified</span>
                  }
                  @if (prov.locality) {
                    <span class="pt-row-pill">{{ prov.locality }}</span>
                  }
                  @if (prov.websiteUrl) {
                    <span class="pt-row-pill pt-row-pill--featured">Website</span>
                  }
                </span>
                <span class="pt-row-sub">{{ prov.city }} &middot; {{ prov.specialty }}</span>
              </span>

              <span class="pt-row-cta" aria-hidden="true">View &rarr;</span>
            </button>
          } @empty {
            <div class="pt-empty" style="grid-column: 1 / -1;">
              <p style="margin: 0 0 0.75rem;">No pharmacies match your filter yet.</p>
              <button
                type="button"
                class="pt-btn pt-btn--outline"
                (click)="query.set(''); typeFilter.set('all'); safemeds.selectedLocation.set('')"
              >
                Clear filters
              </button>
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

        <section aria-label="Free listing options">
          <h2 class="pt-section-title">Free community listing options (GHS 0)</h2>
          <div class="pt-plans-grid">
            @for (plan of plans(); track plan.id) {
              <article
                class="pt-plan-card"
                [class.is-highlight]="plan.highlight"
                [class.is-selected]="selectedTier() === plan.id"
              >
                @if (plan.highlight) {
                  <span class="pt-plan-popular">Popular for Care</span>
                }
                <div>
                  <span class="pt-plan-audience">{{ plan.audience }}</span>
                  <h3>{{ plan.name }}</h3>
                </div>
                <div class="pt-plan-price">
                  <strong>Free</strong>
                  <span>&middot; GHS 0 community project</span>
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

              <div class="pt-form-grid">
                <div class="pt-field">
                  <label for="biz-locality" class="pt-label">Locality / suburb (optional)</label>
                  <input
                    id="biz-locality"
                    name="locality"
                    type="text"
                    class="pt-input"
                    placeholder="e.g. Osu, East Legon, Madina"
                    [ngModel]="locality()"
                    (ngModelChange)="locality.set($event)"
                  />
                </div>

                <div class="pt-field">
                  <label for="biz-website" class="pt-label">Official website (optional)</label>
                  <input
                    id="biz-website"
                    name="websiteUrl"
                    type="url"
                    class="pt-input"
                    placeholder="https://yourpharmacy.com.gh"
                    [ngModel]="websiteUrl()"
                    (ngModelChange)="websiteUrl.set($event)"
                  />
                </div>
              </div>

              <div class="pt-billing-note">
                <strong>100% free community listing:</strong> SafeMeds Africa is a social health project helping Ghanaians discover licensed pharmacies nearby. There are no listing fees or charges.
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
      }
    </section>
  `
})
export class ForBusinessesComponent implements OnInit, OnDestroy {
  readonly safemeds = inject(SafeMedsService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly mode = signal<'directory' | 'apply'>('directory');
  readonly selectedPartnerId = signal<string | null>(null);
  readonly query = signal<string>('');
  readonly typeFilter = signal<string>('all');
  readonly copiedId = signal<string | null>(null);
  readonly consultOpenId = signal<string | null>(null);
  readonly copiedConsultId = signal<string | null>(null);

  readonly selectedPartner = computed<BusinessProvider | null>(() => {
    const id = this.selectedPartnerId();
    if (!id) return null;
    return this.safemeds.providers().find((p) => p.id === id) || null;
  });

  readonly nearbyPartners = computed<BusinessProvider[]>(() => {
    const currentId = this.selectedPartnerId();
    return this.safemeds.providers().filter((p) => p.id !== currentId).slice(0, 4);
  });

  private readonly onHashChange = (): void => {
    this.syncPartnerFromHash();
  };

  ngOnInit(): void {
    this.syncPartnerFromHash();
    if (typeof window !== 'undefined') {
      window.addEventListener('hashchange', this.onHashChange);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('hashchange', this.onHashChange);
    }
  }

  private syncPartnerFromHash(): void {
    if (typeof window === 'undefined') return;
    const match = window.location.hash.match(/^#partner=(.+)$/);
    this.selectedPartnerId.set(match ? decodeURIComponent(match[1]) : null);
  }

  openPartner(prov: BusinessProvider): void {
    this.selectedPartnerId.set(prov.id);
    if (typeof window !== 'undefined') {
      window.location.hash = `partner=${encodeURIComponent(prov.id)}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  closePartner(): void {
    this.selectedPartnerId.set(null);
    if (typeof window !== 'undefined') {
      if (window.location.hash.startsWith('#partner=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  readonly selectedPartnerMapUrl = computed<SafeResourceUrl | null>(() => {
    const prov = this.selectedPartner();
    if (!prov) return null;
    const q = `${prov.businessName}, ${prov.city}, ${prov.region}, Ghana`;
    const url = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  buildGoogleMapsSearchUrl(prov: BusinessProvider): string {
    const q = `${prov.businessName}, ${prov.city}, ${prov.region}, Ghana`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  buildGoogleMapsDirectionsUrl(prov: BusinessProvider): string {
    const dest = `${prov.businessName}, ${prov.city}, ${prov.region}, Ghana`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
  }

  buildPartnerWhatsAppUrl(prov: BusinessProvider): string {
    const text = `Hello ${prov.businessName}, I found your listing on SafeMeds Africa. Could you help confirm stock and safety details for a Ghana FDA-registered medicine refill?`;
    return `https://wa.me/${this.cleanPhone(prov.contactPhone).replace(/^\+/, '')}?text=${encodeURIComponent(text)}`;
  }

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
  readonly locality = signal<string>('');
  readonly websiteUrl = signal<string>('');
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
        name: 'Community Pharmacy Listing',
        monthlyFeeGhs: 0,
        audience: 'Licensed retail pharmacies & OTCMS across Ghana',
        highlight: false,
        features: [
          'Free public listing with address, phone, Google Maps pin & website link',
          'Display your pharmacy logo and storefront photo',
          'Appear as a nearby safe option when families check medicines in your area',
          'Direct phone & WhatsApp inquiries'
        ]
      },
      {
        id: 'featured_consult' as const,
        name: 'Tele-Pharmacist & Counseling Profile',
        monthlyFeeGhs: 0,
        audience: 'Registered pharmacists, chronic-care pharmacies & clinics',
        highlight: true,
        features: [
          'Everything in Community Pharmacy Listing — 100% free',
          'Highlight Heart, Hypertension & Diabetes medication counseling',
          'Share counseling languages (English, Twi, Ewe) with caregivers',
          'Direct call & WhatsApp link for family cabinet reviews'
        ]
      },
      {
        id: 'enterprise_shield' as const,
        name: 'Distributor & Batch Safety Liaison',
        monthlyFeeGhs: 0,
        audience: 'Registered importers, manufacturers & hospital networks',
        highlight: false,
        features: [
          'Free official Ghana FDA registration & packaging reference sharing',
          'Direct batch-clarification & appeal channel with SafeMeds moderators',
          'Help families distinguish sealed authentic packs from street fakes',
          'Community safety feedback loop across Ghanaian localities'
        ]
      }
    ];
  });

  readonly filteredProviders = computed(() => {
    const q = this.query().trim().toLowerCase();
    const type = this.typeFilter();
    const loc = this.safemeds.selectedLocation().trim().toLowerCase();
    return this.safemeds.providers().filter((p) => {
      if (type !== 'all' && p.providerType !== type) return false;
      if (loc) {
        const areaHay = `${p.locality || ''} ${p.city || ''} ${p.region || ''}`.toLowerCase();
        if (!areaHay.includes(loc)) return false;
      }
      if (q) {
        const hay = `${p.businessName} ${p.specialty} ${p.city} ${p.locality || ''} ${p.region} ${p.licenseNumber} ${p.services.join(' ')} ${p.featuredProducts.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  cleanWebsiteHost(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  cleanPhone(phone: string): string {
    return phone.replace(/[^\d+]/g, '');
  }

  copyPartnerCard(prov: BusinessProvider): void {
    const pageUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}#partner=${encodeURIComponent(prov.id)}`
        : '';
    const msg = [
      `SafeMeds Africa — ${prov.businessName}`,
      `Status: ${prov.licenseNumber}`,
      `Focus: ${prov.specialty}`,
      `Location: ${prov.city}, ${prov.region}`,
      `Contact: ${prov.contactPhone}`,
      pageUrl ? `View page: ${pageUrl}` : null
    ]
      .filter(Boolean)
      .join('\n');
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
      locality: this.locality(),
      websiteUrl: this.websiteUrl(),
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
    this.locality.set('');
    this.websiteUrl.set('');
    this.specialty.set('');
    this.services.set('');
    this.featuredProducts.set('');
    this.contactPhone.set('');
    this.bio.set('');
  }
}
