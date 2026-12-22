import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-safelink-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sl-brand" [class.sl-brand--light]="inverted()">
      <svg
        class="sl-brand__mark"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M20 4L7.5 9.3V19.2C7.5 27.6 12.8 35.1 20 37.5C27.2 35.1 32.5 27.6 32.5 19.2V9.3L20 4Z"
          fill="#145D4E"
          stroke="#7AE0BC"
          stroke-width="1.8"
        />
        <path
          d="M20 13.5V26.5M13.5 20H26.5"
          stroke="#FAF8F4"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
      <div class="sl-brand__text">
        <span class="sl-brand__name">SafeMeds <span class="sl-brand__region">Africa</span></span>
        @if (!compact()) {
          <span class="sl-brand__tag">Know Before You Take</span>
        }
      </div>
    </div>
  `
})
export class SafeLinkLogoComponent {
  readonly compact = input<boolean>(false);
  readonly inverted = input<boolean>(false);
}
