import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';

@Component({
  selector: 'app-admin-moderation',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

    .am-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
      display: grid;
      gap: 1.75rem;
    }

    .am-header {
      max-width: 740px;
      display: grid;
      gap: 0.7rem;
    }

    .am-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--emerald-mid, #1a6b5a);
    }

    .am-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2rem, 4.5vw, 2.85rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .am-lead {
      margin: 0;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    .am-auth-card {
      max-width: 560px;
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 2rem;
      display: grid;
      gap: 1rem;
      box-shadow: var(--shadow-subtle, 0 12px 32px -16px rgba(13, 74, 62, 0.14));
    }

    .am-auth-card h2 {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.65rem;
      color: var(--text-primary, #13231f);
    }

    .am-form {
      display: grid;
      gap: 1rem;
    }

    .am-field {
      display: grid;
      gap: 0.45rem;
    }

    .am-label {
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-primary, #13231f);
    }

    .am-input {
      width: 100%;
      min-width: 0;
      min-height: 50px;
      padding: 0.65rem 0.95rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 0.98rem;
    }

    .am-input:focus {
      outline: none;
      border-color: var(--emerald-deep, #0d4a3e);
      box-shadow: 0 0 0 3px rgba(13, 74, 62, 0.15);
    }

    .am-toolbar {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 0.9rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.12));
    }

    .am-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      min-width: 0;
      flex: 1 1 300px;
    }

    .am-tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      min-height: 48px;
      padding: 0.55rem 0.95rem;
      border-radius: 11px;
      border: 1.5px solid var(--border-hairline, #dde5e0);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .am-tab-btn.is-selected {
      background: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .am-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 24px;
      padding: 0 0.4rem;
      border-radius: 999px;
      background: var(--bg-muted, #f1f5f2);
      color: var(--text-primary, #13231f);
      font-size: 0.8rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .am-tab-btn.is-selected .am-count {
      background: rgba(255, 255, 255, 0.22);
      color: #ffffff;
    }

    .am-list {
      display: grid;
      gap: 1rem;
    }

    .am-item {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1.4rem;
      display: grid;
      gap: 0.85rem;
      min-width: 0;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.12));
    }

    .am-item-split {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
    }

    .am-item-main {
      flex: 1 1 320px;
      min-width: 0;
      display: grid;
      gap: 0.5rem;
    }

    .am-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem 0.7rem;
      font-size: 0.92rem;
      color: var(--text-muted, #5c716b);
    }

    .am-meta strong {
      color: var(--text-primary, #13231f);
    }

    .am-status-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.24rem 0.65rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: capitalize;
      background: var(--state-info-bg, #eef6f3);
      color: var(--state-info-fg, #0d4a3e);
      border: 1px solid var(--state-info-border, #bddbd1);
    }

    .am-dup-flag {
      padding: 0.22rem 0.6rem;
      border-radius: 999px;
      background: var(--state-warn-bg, #fef8ec);
      border: 1px solid var(--state-warn-border, #efd19a);
      color: var(--state-warn-fg, #8a4e04);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .am-item-title {
      margin: 0;
      font-size: 1.22rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-primary, #13231f);
      overflow-wrap: anywhere;
    }

    .am-item-desc {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.55;
      color: var(--text-secondary, #435751);
      overflow-wrap: anywhere;
    }

    .am-specs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem 1.2rem;
      font-size: 0.92rem;
      color: var(--text-secondary, #435751);
    }

    .am-specs strong {
      color: var(--text-primary, #13231f);
    }

    .am-action-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.7rem;
      padding-top: 0.35rem;
      border-top: 1px solid var(--border-hairline, #dde5e0);
    }

    .am-action-bar .am-input {
      flex: 1 1 240px;
    }

    .am-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .am-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 0.55rem 1.1rem;
      border-radius: 11px;
      font-family: inherit;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;
      border: 1.5px solid transparent;
      white-space: nowrap;
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .am-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .am-btn--primary {
      background: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .am-btn--primary:hover:not(:disabled) {
      background: var(--emerald-mid, #1a6b5a);
    }

    .am-btn--outline {
      background: var(--bg-surface, #ffffff);
      color: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
    }

    .am-btn--outline:hover:not(:disabled) {
      background: var(--bg-muted, #f1f5f2);
    }

    .am-btn--ghost {
      background: var(--bg-muted, #f1f5f2);
      color: var(--text-primary, #13231f);
      border-color: var(--border-hairline, #dde5e0);
    }

    .am-btn--ghost:hover:not(:disabled) {
      border-color: var(--border-strong, #c2d0c8);
    }

    .am-empty {
      background: var(--bg-surface, #ffffff);
      border: 1.5px dashed var(--border-strong, #c2d0c8);
      border-radius: 16px;
      padding: 2rem 1.25rem;
      text-align: center;
      font-size: 1rem;
      color: var(--text-secondary, #435751);
    }

    .am-error {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      background: var(--state-danger-bg, #fdf2f2);
      border: 1px solid var(--state-danger-border, #f0b8ba);
      color: var(--state-danger-fg, #a61e22);
      font-size: 0.96rem;
      font-weight: 500;
    }

    .am-note {
      margin: 0;
      font-size: 0.94rem;
      color: var(--text-muted, #5c716b);
    }

    @media (max-width: 640px) {
      .am-page {
        padding: 1.25rem 1rem 3rem;
      }

      .am-auth-card,
      .am-item {
        padding: 1.2rem;
      }

      .am-tabs {
        width: 100%;
      }

      .am-tab-btn {
        flex: 1 1 auto;
        justify-content: center;
        font-size: 0.88rem;
        padding: 0.5rem 0.7rem;
      }

      .am-lock-btn {
        width: 100%;
      }

      .am-btns {
        width: 100%;
      }

      .am-btns .am-btn {
        flex: 1 1 120px;
      }
    }
  `],
  template: `
    <section class="am-page" aria-labelledby="admin-page-title">
      <header class="am-header">
        <p class="am-eyebrow">Authorized moderation console</p>
        <h1 id="admin-page-title" class="am-title">SafeMeds Moderation Dashboard</h1>
        <p class="am-lead">
          Verify community medicine reports, review batch appeals, and approve Pharmacy Council or Ghana FDA licenses for business listings.
        </p>
      </header>

      @if (!safemeds.isAdminAuthenticated()) {
        <div class="am-auth-card">
          @if (safemeds.adminAuthStatus()?.requiresSetup) {
            <p class="am-eyebrow">First-time moderator setup</p>
            <h2>Create moderator passcode</h2>
            <p class="am-lead">
              No moderator passcode has been set yet. Create an initial passcode (at least 8 characters) to unlock the moderation console.
            </p>
            <form class="am-form" (ngSubmit)="onBootstrap()" novalidate>
              <div class="am-field">
                <label for="admin-setup-pass" class="am-label">New moderator passcode</label>
                <input
                  id="admin-setup-pass"
                  name="setupPasscode"
                  type="password"
                  class="am-input"
                  placeholder="Minimum 8 characters"
                  [ngModel]="passcodeInput()"
                  (ngModelChange)="passcodeInput.set($event)"
                  required
                />
              </div>
              @if (authError(); as err) {
                <p class="am-error" role="alert">{{ err }}</p>
              }
              <div>
                <button type="submit" class="am-btn am-btn--primary" [disabled]="isAuthBusy()">
                  {{ isAuthBusy() ? 'Setting up...' : 'Set passcode & continue' }}
                </button>
              </div>
            </form>
          } @else {
            <p class="am-eyebrow">Sign in required</p>
            <h2>Moderator sign-in</h2>
            <p class="am-lead">
              Enter your moderator passcode to review reports, appeals, and provider licenses.
            </p>
            <form class="am-form" (ngSubmit)="onLogin()" novalidate>
              <div class="am-field">
                <label for="admin-login-pass" class="am-label">Moderator passcode</label>
                <input
                  id="admin-login-pass"
                  name="loginPasscode"
                  type="password"
                  class="am-input"
                  placeholder="Enter moderator passcode"
                  [ngModel]="passcodeInput()"
                  (ngModelChange)="passcodeInput.set($event)"
                  required
                />
              </div>
              @if (authError(); as err) {
                <p class="am-error" role="alert">{{ err }}</p>
              }
              <div>
                <button type="submit" class="am-btn am-btn--primary" [disabled]="isAuthBusy()">
                  {{ isAuthBusy() ? 'Signing in...' : 'Sign in' }}
                </button>
              </div>
            </form>
          }
        </div>
      } @else {
        @if (safemeds.adminQueue(); as queue) {
          <div class="am-toolbar">
            <div class="am-tabs" role="tablist" aria-label="Moderation queues">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="subTab() === 'reports'"
                class="am-tab-btn"
                [class.is-selected]="subTab() === 'reports'"
                (click)="subTab.set('reports')"
              >
                Reports <span class="am-count">{{ pendingReportsCount() }}</span>
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="subTab() === 'providers'"
                class="am-tab-btn"
                [class.is-selected]="subTab() === 'providers'"
                (click)="subTab.set('providers')"
              >
                Businesses <span class="am-count">{{ pendingProvidersCount() }}</span>
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="subTab() === 'appeals'"
                class="am-tab-btn"
                [class.is-selected]="subTab() === 'appeals'"
                (click)="subTab.set('appeals')"
              >
                Appeals <span class="am-count">{{ pendingAppealsCount() }}</span>
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="subTab() === 'indicators'"
                class="am-tab-btn"
                [class.is-selected]="subTab() === 'indicators'"
                (click)="subTab.set('indicators')"
              >
                Medicines <span class="am-count">{{ queue.indicators.length }}</span>
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="subTab() === 'log'"
                class="am-tab-btn"
                [class.is-selected]="subTab() === 'log'"
                (click)="subTab.set('log')"
              >
                Audit log <span class="am-count">{{ queue.auditLog.length }}</span>
              </button>
            </div>

            <button type="button" class="am-btn am-btn--outline am-lock-btn" (click)="safemeds.logoutAdmin()">
              Lock console
            </button>
          </div>

          @if (subTab() === 'reports') {
            <div class="am-list">
              @for (rep of queue.reports; track rep.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <strong>{{ rep.referenceCode }}</strong>
                    <span class="am-status-pill">{{ rep.moderationStatus }}</span>
                    <span>{{ safemeds.categoryLabel(rep.category) }}</span>
                    @if ((rep.duplicateReportCount || 0) > 0) {
                      <span class="am-dup-flag">{{ rep.duplicateReportCount }} related</span>
                    }
                  </div>

                  <h3 class="am-item-title"><code>{{ rep.displayIdentifier }}</code></h3>
                  <p class="am-item-desc">{{ rep.summary }}</p>

                  <div class="am-specs">
                    <span><strong>Source:</strong> {{ rep.channel }}</span>
                    <span><strong>Region:</strong> {{ rep.region }}</span>
                    <span><strong>Clues:</strong> {{ rep.evidenceTypes.join(', ') || 'None noted' }}</span>
                    <span><strong>Submitted:</strong> {{ safemeds.formatDate(rep.createdAt) }}</span>
                  </div>

                  <div class="am-action-bar">
                    <label [for]="'note-' + rep.id" class="sr-only">Moderation note</label>
                    <input
                      [id]="'note-' + rep.id"
                      type="text"
                      class="am-input"
                      placeholder="Add moderation note..."
                      [ngModel]="notes()[rep.id] || ''"
                      (ngModelChange)="setNote(rep.id, $event)"
                    />
                    <div class="am-btns">
                      <button type="button" class="am-btn am-btn--primary" (click)="moderateReport(rep.id, 'verify')">
                        Verify alert
                      </button>
                      <button type="button" class="am-btn am-btn--outline" (click)="moderateReport(rep.id, 'under_review')">
                        Under review
                      </button>
                      <button type="button" class="am-btn am-btn--ghost" (click)="moderateReport(rep.id, 'dismiss')">
                        Dismiss
                      </button>
                    </div>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No community reports in queue.</div>
              }
            </div>
          }

          @if (subTab() === 'providers') {
            <div class="am-list">
              @for (prov of queue.providers || []; track prov.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <strong>{{ prov.businessName }}</strong>
                    <span class="am-status-pill">{{ prov.verificationStatus }}</span>
                    <span>GHS {{ prov.monthlyFeeGhs }}/mo</span>
                  </div>
                  <p class="am-item-desc">
                    <strong>License:</strong> <code>{{ prov.licenseNumber }}</code> ({{ prov.licenseBody }}) · {{ prov.city }}, {{ prov.region }} — {{ prov.bio }}
                  </p>
                  <div class="am-action-bar">
                    <label [for]="'prov-note-' + prov.id" class="sr-only">License verification note</label>
                    <input
                      [id]="'prov-note-' + prov.id"
                      type="text"
                      class="am-input"
                      placeholder="License verification note..."
                      [ngModel]="notes()[prov.id] || ''"
                      (ngModelChange)="setNote(prov.id, $event)"
                    />
                    <div class="am-btns">
                      <button type="button" class="am-btn am-btn--primary" (click)="moderateProvider(prov.id, 'verify')">
                        Approve
                      </button>
                      <button type="button" class="am-btn am-btn--ghost" (click)="moderateProvider(prov.id, 'suspend')">
                        Suspend
                      </button>
                    </div>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No business applications in queue.</div>
              }
            </div>
          }

          @if (subTab() === 'appeals') {
            <div class="am-list">
              @for (apl of queue.appeals; track apl.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <strong>{{ apl.referenceCode }}</strong>
                    <span class="am-status-pill">{{ apl.status }}</span>
                    <span>{{ safemeds.formatDate(apl.createdAt) }}</span>
                  </div>
                  <h3 class="am-item-title"><code>{{ apl.identifierDisplay }}</code></h3>
                  <p class="am-item-desc"><strong>Appeal reason:</strong> {{ apl.reason }}</p>
                  @if (apl.resolutionNote) {
                    <p class="am-note">Resolution: {{ apl.resolutionNote }}</p>
                  }
                  @if (apl.status === 'pending') {
                    <div class="am-action-bar">
                      <label [for]="'apl-note-' + apl.id" class="sr-only">Resolution note</label>
                      <input
                        [id]="'apl-note-' + apl.id"
                        type="text"
                        class="am-input"
                        placeholder="Resolution rationale..."
                        [ngModel]="notes()[apl.id] || ''"
                        (ngModelChange)="setNote(apl.id, $event)"
                      />
                      <div class="am-btns">
                        <button type="button" class="am-btn am-btn--primary" (click)="resolveAppeal(apl.id, 'upheld_clear')">
                          Uphold &amp; clear
                        </button>
                        <button type="button" class="am-btn am-btn--outline" (click)="resolveAppeal(apl.id, 'declined')">
                          Decline
                        </button>
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <div class="am-empty">No appeals currently in queue.</div>
              }
            </div>
          }

          @if (subTab() === 'indicators') {
            <div class="am-list">
              @for (ind of queue.indicators; track ind.id) {
                <article class="am-item am-item-split">
                  <div class="am-item-main">
                    <div class="am-meta">
                      <span class="am-status-pill">{{ ind.statusLabel }}</span>
                      <span>{{ ind.reportCount }} reports</span>
                    </div>
                    <h3 class="am-item-title"><code>{{ ind.displayIdentifier }}</code></h3>
                    <p class="am-item-desc">{{ ind.summary }}</p>
                  </div>
                  <div class="am-btns">
                    <button type="button" class="am-btn am-btn--outline" (click)="updateStatus(ind.id, 'verified')">Verify</button>
                    <button type="button" class="am-btn am-btn--outline" (click)="updateStatus(ind.id, 'under_review')">Review</button>
                    <button type="button" class="am-btn am-btn--ghost" (click)="updateStatus(ind.id, 'cleared')">Clear</button>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No medicine records available.</div>
              }
            </div>
          }

          @if (subTab() === 'log') {
            <div class="am-list">
              @for (entry of queue.auditLog; track entry.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <strong>{{ entry.action }}</strong>
                    <span>{{ safemeds.formatDate(entry.timestamp) }}</span>
                  </div>
                  <h3 class="am-item-title"><code>{{ entry.target }}</code></h3>
                  <p class="am-item-desc">{{ entry.note }}</p>
                </article>
              } @empty {
                <div class="am-empty">No moderation activity recorded yet.</div>
              }
            </div>
          }
        }
      }
    </section>
  `
})
export class AdminModerationComponent {
  readonly safemeds = inject(SafeMedsService);

  readonly passcodeInput = signal<string>('');
  readonly authError = signal<string | null>(null);
  readonly isAuthBusy = signal<boolean>(false);

  readonly subTab = signal<'reports' | 'providers' | 'appeals' | 'indicators' | 'log'>('reports');
  readonly notes = signal<Record<string, string>>({});

  readonly pendingReportsCount = computed(
    () => (this.safemeds.adminQueue()?.reports ?? []).filter((r) => r.moderationStatus === 'pending').length
  );
  readonly pendingAppealsCount = computed(
    () => (this.safemeds.adminQueue()?.appeals ?? []).filter((a) => a.status === 'pending').length
  );
  readonly pendingProvidersCount = computed(
    () => (this.safemeds.adminQueue()?.providers ?? []).filter((p) => p.verificationStatus === 'pending').length
  );

  setNote(id: string, value: string): void {
    this.notes.update((curr) => ({ ...curr, [id]: value }));
  }

  async onBootstrap(): Promise<void> {
    this.authError.set(null);
    this.isAuthBusy.set(true);
    const res = await this.safemeds.bootstrapAdmin(this.passcodeInput());
    this.isAuthBusy.set(false);
    if (!res.ok) {
      this.authError.set(res.error || 'Setup failed.');
      return;
    }
    this.passcodeInput.set('');
  }

  async onLogin(): Promise<void> {
    this.authError.set(null);
    this.isAuthBusy.set(true);
    const res = await this.safemeds.loginAdmin(this.passcodeInput());
    this.isAuthBusy.set(false);
    if (!res.ok) {
      this.authError.set(res.error || 'Sign-in failed.');
      return;
    }
    this.passcodeInput.set('');
  }

  async moderateReport(reportId: string, decision: 'verify' | 'under_review' | 'dismiss'): Promise<void> {
    await this.safemeds.moderateReport(reportId, decision, this.notes()[reportId] || '');
  }

  async moderateProvider(providerId: string, decision: 'verify' | 'suspend'): Promise<void> {
    await this.safemeds.moderateProvider(providerId, decision, this.notes()[providerId] || '');
  }

  async updateStatus(
    indicatorId: string,
    status: 'verified' | 'under_review' | 'unverified' | 'cleared' | 'official'
  ): Promise<void> {
    await this.safemeds.updateIndicatorStatus(indicatorId, status, this.notes()[indicatorId] || '');
  }

  async resolveAppeal(appealId: string, outcome: 'upheld_clear' | 'declined'): Promise<void> {
    await this.safemeds.resolveAppeal(appealId, outcome, this.notes()[appealId] || '');
  }
}
