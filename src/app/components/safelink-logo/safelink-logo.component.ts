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
          fill="#102B50"
          stroke="#D6AD62"
          stroke-width="1.8"
        />
        <path
          d="M15.2 20.4L18.6 23.8L25.4 16.6"
          stroke="#F2E5C9"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <div class="sl-brand__text">
        <span class="sl-brand__name">SafeLink <span class="sl-brand__region">Africa</span></span>
        @if (!compact()) {
          <span class="sl-brand__tag">Know Before You Trust</span>
        }
      </div>
    </div>
  `
})
export class SafeLinkLogoComponent {
  readonly compact = input<boolean>(false);
  readonly inverted = input<boolean>(false);
}
