import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeLinkService } from '../../services/safelink.service';

@Component({
  selector: 'app-admin-moderation',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="admin-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">AUTHORIZED MODERATOR CONSOLE</p>
        <h1 id="admin-page-title" class="sl-page-heading">Moderation dashboard</h1>
        <p class="sl-page-lead">
          Human-in-the-loop review protects individuals from false accusations and keeps threat indicators accurate, proportionate, and Act 843 compliant.
        </p>
      </header>

      @if (!safelink.isAdminAuthenticated()) {
        <div class="sl-surface-card sl-auth-panel">
          @if (safelink.adminAuthStatus()?.requiresSetup) {
            <p class="sl-eyebrow">FIRST-RUN MODERATOR SETUP</p>
            <h2>Set initial moderator passcode</h2>
            <p class="sl-page-lead">
              No server passcode is configured yet. Create an initial passcode (at least 8 characters) to claim moderator access, or set <code>SAFELINK_ADMIN_PASSCODE</code> on the server.
            </p>
            <form class="sl-appeal-form" (ngSubmit)="onBootstrap()" novalidate>
              <div>
                <label for="admin-setup-pass" class="sl-field-label">New moderator passcode</label>
                <input
                  id="admin-setup-pass"
                  name="setupPasscode"
                  type="password"
                  class="sl-input"
                  placeholder="Minimum 8 characters"
                  [ngModel]="passcodeInput()"
                  (ngModelChange)="passcodeInput.set($event)"
                  required
                />
              </div>
              @if (authError(); as err) {
                <p class="sl-inline-error" role="alert">{{ err }}</p>
              }
              <div>
                <button type="submit" class="sl-btn sl-btn--primary" [disabled]="isAuthBusy()">
                  {{ isAuthBusy() ? 'Setting up...' : 'Claim moderator access' }}
                </button>
              </div>
            </form>
          } @else {
            <p class="sl-eyebrow">SIGN IN REQUIRED</p>
            <h2>Authorized moderator access</h2>
            <p class="sl-page-lead">
              Enter your moderator passcode. Session tokens remain strictly in memory and are cleared on lock or refresh.
            </p>
            <form class="sl-appeal-form" (ngSubmit)="onLogin()" novalidate>
              <div>
                <label for="admin-login-pass" class="sl-field-label">Moderator passcode</label>
                <input
                  id="admin-login-pass"
                  name="loginPasscode"
                  type="password"
                  class="sl-input"
                  placeholder="Enter moderator passcode"
                  [ngModel]="passcodeInput()"
                  (ngModelChange)="passcodeInput.set($event)"
                  required
                />
              </div>
              @if (authError(); as err) {
                <p class="sl-inline-error" role="alert">{{ err }}</p>
              }
              <div>
                <button type="submit" class="sl-btn sl-btn--primary" [disabled]="isAuthBusy()">
                  {{ isAuthBusy() ? 'Signing in...' : 'Sign in' }}
                </button>
              </div>
            </form>
          }
        </div>
      } @else {
        @if (safelink.adminQueue(); as queue) {
          <div class="sl-admin-toolbar">
            <div class="sl-seg-row" role="tablist" aria-label="Moderation queues">
              <button
                type="button"
                class="sl-seg-btn"
                [class.is-selected]="subTab() === 'reports'"
                (click)="subTab.set('reports')"
              >
                Reports ({{ pendingReportsCount() }} pending)
              </button>
              <button
                type="button"
                class="sl-seg-btn"
                [class.is-selected]="subTab() === 'appeals'"
                (click)="subTab.set('appeals')"
              >
                Appeals ({{ pendingAppealsCount() }} pending)
              </button>
              <button
                type="button"
                class="sl-seg-btn"
                [class.is-selected]="subTab() === 'indicators'"
                (click)="subTab.set('indicators')"
              >
                Indicators ({{ queue.indicators.length }})
              </button>
              <button
                type="button"
                class="sl-seg-btn"
                [class.is-selected]="subTab() === 'log'"
                (click)="subTab.set('log')"
              >
                Audit log ({{ queue.auditLog.length }})
              </button>
            </div>

            <button type="button" class="sl-btn sl-btn--outline" (click)="safelink.logoutAdmin()">
              Lock console
            </button>
          </div>

          <!-- 1. Reports Queue -->
          @if (subTab() === 'reports') {
            <div class="sl-table-list">
              @for (rep of queue.reports; track rep.id) {
                <article class="sl-indicator-row sl-indicator-row--stacked">
                  <div class="sl-indicator-row__top">
                    <strong>{{ rep.referenceCode }}</strong>
                    <span class="sl-dot-sep" aria-hidden="true">·</span>
                    <span>Status: {{ rep.moderationStatus }}</span>
                    <span class="sl-dot-sep" aria-hidden="true">·</span>
                    <span>{{ safelink.categoryLabel(rep.category) }}</span>
                    @if ((rep.duplicateReportCount || 0) > 0) {
                      <span class="sl-dot-sep" aria-hidden="true">·</span>
                      <span class="sl-dup-flag">{{ rep.duplicateReportCount }} related report(s) on same identifier</span>
                    }
                  </div>

                  <h3 class="sl-indicator-title"><code>{{ rep.displayIdentifier }}</code></h3>
                  <p class="sl-indicator-desc">{{ rep.summary }}</p>

                  <div class="sl-indicator-specs">
                    <span><strong>Channel:</strong> {{ rep.channel }}</span>
                    <span><strong>Region:</strong> {{ rep.region }}</span>
                    <span><strong>Evidence:</strong> {{ rep.evidenceTypes.join(', ') || 'None noted' }}</span>
                    <span><strong>Reporter:</strong> {{ rep.isAnonymous ? 'Anonymous' : 'Private follow-up stored' }}</span>
                    <span><strong>Submitted:</strong> {{ safelink.formatDate(rep.createdAt) }}</span>
                  </div>

                  <div class="sl-mod-actions-bar">
                    <label [for]="'note-' + rep.id" class="sr-only">Moderation note</label>
                    <input
                      [id]="'note-' + rep.id"
                      type="text"
                      class="sl-input"
                      placeholder="Moderation note (e.g. verified pattern or duplicate report)"
                      [ngModel]="notes()[rep.id] || ''"
                      (ngModelChange)="setNote(rep.id, $event)"
                    />
                    <div class="sl-indicator-row__actions">
                      <button
                        type="button"
                        class="sl-btn sl-btn--primary"
                        (click)="moderateReport(rep.id, 'verify')"
                      >
                        Verify threat
                      </button>
                      <button
                        type="button"
                        class="sl-btn sl-btn--outline"
                        (click)="moderateReport(rep.id, 'under_review')"
                      >
                        Keep under review
                      </button>
                      <button
                        type="button"
                        class="sl-btn sl-btn--ghost"
                        (click)="moderateReport(rep.id, 'dismiss')"
                      >
                        Remove / Dismiss
                      </button>
                    </div>
                  </div>
                </article>
              }
            </div>
          }

          <!-- 2. Appeals Queue -->
          @if (subTab() === 'appeals') {
            <div class="sl-table-list">
              @for (apl of queue.appeals; track apl.id) {
                <article class="sl-indicator-row sl-indicator-row--stacked">
                  <div class="sl-indicator-row__top">
                    <strong>{{ apl.referenceCode }}</strong>
                    <span class="sl-dot-sep" aria-hidden="true">·</span>
                    <span>Status: {{ apl.status }}</span>
                    <span class="sl-dot-sep" aria-hidden="true">·</span>
                    <span>{{ safelink.formatDate(apl.createdAt) }}</span>
                  </div>
                  <h3 class="sl-indicator-title"><code>{{ apl.identifierDisplay }}</code></h3>
                  <p class="sl-indicator-desc"><strong>Appeal reason:</strong> {{ apl.reason }}</p>
                  @if (apl.resolutionNote) {
                    <p class="sl-help-text">Resolution: {{ apl.resolutionNote }}</p>
                  }
                  @if (apl.status === 'pending') {
                    <div class="sl-mod-actions-bar">
                      <input
                        type="text"
                        class="sl-input"
                        placeholder="Resolution rationale..."
                        [ngModel]="notes()[apl.id] || ''"
                        (ngModelChange)="setNote(apl.id, $event)"
                      />
                      <div class="sl-indicator-row__actions">
                        <button
                          type="button"
                          class="sl-btn sl-btn--primary"
                          (click)="resolveAppeal(apl.id, 'upheld_clear')"
                        >
                          Uphold &amp; clear
                        </button>
                        <button
                          type="button"
                          class="sl-btn sl-btn--outline"
                          (click)="resolveAppeal(apl.id, 'declined')"
                        >
                          Decline appeal
                        </button>
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <div class="sl-empty-panel">No appeals currently in queue.</div>
              }
            </div>
          }

          <!-- 3. Indicators Management -->
          @if (subTab() === 'indicators') {
            <div class="sl-table-list">
              @for (ind of queue.indicators; track ind.id) {
                <article class="sl-indicator-row">
                  <div class="sl-indicator-row__main">
                    <div class="sl-indicator-row__top">
                      <span class="sl-state-text" [attr.data-risk]="ind.riskLevel">{{ ind.statusLabel }}</span>
                      <span class="sl-dot-sep" aria-hidden="true">·</span>
                      <span>{{ ind.reportCount }} reports</span>
                    </div>
                    <h3 class="sl-indicator-title"><code>{{ ind.displayIdentifier }}</code></h3>
                    <p class="sl-indicator-desc">{{ ind.summary }}</p>
                  </div>
                  <div class="sl-indicator-row__actions">
                    <button type="button" class="sl-btn sl-btn--outline" (click)="setIndicatorStatus(ind.id, 'verified')">
                      Verify
                    </button>
                    <button type="button" class="sl-btn sl-btn--ghost" (click)="setIndicatorStatus(ind.id, 'under_review')">
                      Under review
                    </button>
                    <button type="button" class="sl-btn sl-btn--ghost" (click)="setIndicatorStatus(ind.id, 'cleared')">
                      Clear
                    </button>
                  </div>
                </article>
              }
            </div>
          }

          <!-- 4. Audit Log -->
          @if (subTab() === 'log') {
            <div class="sl-table-list">
              @for (entry of queue.auditLog; track entry.id) {
                <div class="sl-audit-line">
                  <span class="sl-muted-label">{{ safelink.formatDate(entry.timestamp) }}</span>
                  <strong>{{ entry.action }}</strong>
                  <code>{{ entry.target }}</code>
                  <span>{{ entry.note }}</span>
                </div>
              }
            </div>
          }
        }
      }
    </section>
  `
})
export class AdminModerationComponent {
  readonly safelink = inject(SafeLinkService);

  readonly passcodeInput = signal<string>('');
  readonly authError = signal<string | null>(null);
  readonly isAuthBusy = signal<boolean>(false);
  readonly subTab = signal<'reports' | 'appeals' | 'indicators' | 'log'>('reports');
  readonly notes = signal<Record<string, string>>({});

  readonly pendingReportsCount = computed(
    () => (this.safelink.adminQueue()?.reports ?? []).filter((r) => r.moderationStatus === 'pending').length
  );
  readonly pendingAppealsCount = computed(
    () => (this.safelink.adminQueue()?.appeals ?? []).filter((a) => a.status === 'pending').length
  );

  setNote(id: string, val: string): void {
    this.notes.update((n) => ({ ...n, [id]: val }));
  }

  async onBootstrap(): Promise<void> {
    this.authError.set(null);
    this.isAuthBusy.set(true);
    try {
      const res = await this.safelink.bootstrapAdmin(this.passcodeInput());
      if (!res.ok) this.authError.set(res.error || 'Setup failed.');
      else this.passcodeInput.set('');
    } finally {
      this.isAuthBusy.set(false);
    }
  }

  async onLogin(): Promise<void> {
    this.authError.set(null);
    this.isAuthBusy.set(true);
    try {
      const res = await this.safelink.loginAdmin(this.passcodeInput());
      if (!res.ok) this.authError.set(res.error || 'Sign in failed.');
      else this.passcodeInput.set('');
    } finally {
      this.isAuthBusy.set(false);
    }
  }

  moderateReport(id: string, decision: 'verify' | 'under_review' | 'dismiss'): void {
    void this.safelink.moderateReport(id, decision, this.notes()[id] || '');
  }

  setIndicatorStatus(
    id: string,
    status: 'verified' | 'under_review' | 'unverified' | 'cleared' | 'official'
  ): void {
    void this.safelink.updateIndicatorStatus(id, status, 'Updated via moderator dashboard.');
  }

  resolveAppeal(id: string, outcome: 'upheld_clear' | 'declined'): void {
    void this.safelink.resolveAppeal(id, outcome, this.notes()[id] || '');
  }
}
