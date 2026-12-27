import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let nextLogoClipSeq = 0;

@Component({
  selector: 'app-safemeds-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sm-logo" [class.is-light]="inverted()">
      <span class="sm-logo__badge" aria-hidden="true">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect
            width="100"
            height="100"
            rx="24"
            [attr.fill]="inverted() ? '#173E34' : '#0D4A3E'"
          />
          <g transform="translate(50 50) scale(0.80) translate(-50 -50)">
            <defs>
              <clipPath [attr.id]="clipId">
                <rect x="27" y="8" width="46" height="84" rx="23" />
              </clipPath>
            </defs>
            <g [attr.clip-path]="'url(#' + clipId + ')'">
              <path
                d="M27 8 H73 V29 C73 36.5 64 38.2 50 40.5 C36 42.8 29 47 27 56.5 Z"
                fill="#FFFFFF"
              />
              <path
                d="M73 92 H27 V71 C27 63.5 36 61.8 50 59.5 C64 57.2 71 53 73 43.5 Z"
                fill="#FFFFFF"
              />
              <path
                d="M31.5 58.5 C35.5 47 47 44 68.5 41.5 C64.5 53 53 56 31.5 58.5 Z"
                fill="#7AE0BC"
              />
            </g>
          </g>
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
  readonly clipId = `smCapTile-${++nextLogoClipSeq}`;
}
