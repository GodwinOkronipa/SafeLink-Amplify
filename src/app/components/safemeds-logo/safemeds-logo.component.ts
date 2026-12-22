import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-safemeds-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sm-logo" [class.is-light]="inverted()">
      <span class="sm-logo__badge" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="36" height="36" rx="11" fill="url(#smLogoGrad)" />
          <path d="M18 10.2V25.8M10.2 18H25.8" stroke="#FAF8F4" stroke-width="3.2" stroke-linecap="round" />
          <defs>
            <linearGradient id="smLogoGrad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
              <stop stop-color="#19876C" />
              <stop offset="1" stop-color="#0D4A3E" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <div class="sm-logo__wordmark">
        <span class="sm-logo__title">SafeMeds<span class="sm-logo__dot">.</span></span>
        @if (!compact()) {
          <span class="sm-logo__sub">Africa</span>
        }
      </div>
    </div>
  `
})
export class SafeMedsLogoComponent {
  readonly compact = input<boolean>(false);
  readonly inverted = input<boolean>(false);
}
