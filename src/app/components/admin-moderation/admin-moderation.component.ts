import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeMedsService } from '../../services/safemeds.service';
import { AcademyLesson, BusinessProvider } from '../../models/safemeds.model';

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
      padding: 1.5rem 1.25rem 4rem;
      display: grid;
      gap: 1.5rem;
    }

    .am-header {
      max-width: 760px;
    }

    .am-eyebrow {
      margin: 0 0 0.4rem;
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .am-title {
      margin: 0 0 0.5rem;
      font-family: var(--font-serif);
      font-size: clamp(1.9rem, 3.6vw, 2.6rem);
      font-weight: 600;
      line-height: 1.15;
      color: var(--text-primary);
    }

    .am-lead {
      margin: 0;
      font-size: 1rem;
      line-height: 1.55;
      color: var(--text-secondary);
    }

    .am-auth-card,
    .am-item,
    .am-form-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 18px;
      padding: 1.45rem 1.55rem;
      box-shadow: var(--shadow-subtle);
      display: grid;
      gap: 1rem;
    }

    .am-auth-card {
      max-width: 520px;
    }

    .am-auth-card h2,
    .am-form-card h2 {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.45rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .am-form {
      display: grid;
      gap: 0.9rem;
    }

    .am-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .am-field {
      display: grid;
      gap: 0.32rem;
    }

    .am-label {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .am-input,
    .am-textarea {
      width: 100%;
      min-height: 46px;
      padding: 0.6rem 0.85rem;
      border-radius: 10px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-inset);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.96rem;
    }

    .am-textarea {
      min-height: 82px;
      resize: vertical;
      line-height: 1.45;
    }

    .am-input:focus,
    .am-textarea:focus {
      outline: none;
      border-color: var(--border-accent);
      box-shadow: 0 0 0 3px rgba(22, 101, 84, 0.2);
    }

    .am-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
    }

    .am-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .am-tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      min-height: 44px;
      padding: 0.45rem 0.95rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }

    .am-tab-btn.is-selected {
      background: var(--btn-primary-bg);
      border-color: var(--border-accent);
      color: var(--btn-primary-fg);
    }

    .am-count {
      padding: 0.08rem 0.45rem;
      border-radius: 999px;
      font-size: 0.78rem;
      background: rgba(13, 74, 62, 0.12);
      color: inherit;
    }

    .am-tab-btn.is-selected .am-count {
      background: rgba(255, 255, 255, 0.22);
    }

    :host-context([data-theme="dark"]) .am-tab-btn.is-selected .am-count {
      background: rgba(6, 33, 26, 0.22);
    }

    .am-status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
      gap: 0.85rem;
    }

    .am-stat-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 16px;
      padding: 1rem 1.15rem;
      display: grid;
      gap: 0.2rem;
    }

    .am-stat-card strong {
      font-size: 1.35rem;
      color: var(--accent-fg);
    }

    .am-stat-card span {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text-muted);
    }

    .am-list {
      display: grid;
      gap: 0.9rem;
    }

    .am-item-split {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
    }

    .am-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem 0.65rem;
      font-size: 0.86rem;
      color: var(--text-muted);
    }

    .am-status-pill {
      padding: 0.18rem 0.6rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      background: var(--state-info-bg);
      border: 1px solid var(--state-info-border);
      color: var(--state-info-fg);
    }

    .am-dup-flag {
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: var(--state-warn-bg);
      color: var(--state-warn-fg);
      border: 1px solid var(--state-warn-border);
    }

    .am-item-title {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .am-item-desc {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.5;
      color: var(--text-secondary);
    }

    .am-specs {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 0.35rem 1rem;
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .am-action-bar {
      display: grid;
      gap: 0.7rem;
    }

    .am-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
      align-items: center;
    }

    .am-btn {
      min-height: 44px;
      padding: 0 1rem;
      border-radius: 999px;
      border: 1.5px solid transparent;
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }

    .am-btn--primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    .am-btn--primary:hover:not(:disabled) {
      background: var(--btn-primary-bg-hover);
    }

    .am-btn--outline {
      background: var(--bg-surface);
      color: var(--accent-fg);
      border-color: var(--border-accent);
    }

    .am-btn--ghost {
      background: transparent;
      color: var(--text-secondary);
      border-color: var(--border-strong);
    }

    .am-btn--danger {
      background: var(--state-danger-bg);
      color: var(--state-danger-fg);
      border-color: var(--state-danger-border);
    }

    .am-banner {
      margin: 0;
      padding: 0.8rem 1rem;
      border-radius: 12px;
      font-size: 0.94rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .am-banner--ok {
      background: var(--state-safe-bg);
      border: 1px solid var(--state-safe-border);
      color: var(--state-safe-fg);
    }

    .am-banner--err {
      background: var(--state-danger-bg);
      border: 1px solid var(--state-danger-border);
      color: var(--state-danger-fg);
    }

    .am-thumb {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      border: 1px solid var(--border-hairline);
      background: #ffffff;
      object-fit: contain;
      padding: 3px;
      flex-shrink: 0;
    }

    .am-prov-head {
      display: flex;
      align-items: center;
      gap: 0.8rem;
    }

    .am-empty {
      padding: 1.8rem;
      border-radius: 14px;
      border: 1px dashed var(--border-strong);
      text-align: center;
      color: var(--text-muted);
    }

    .am-error {
      margin: 0;
      padding: 0.8rem 1rem;
      border-radius: 10px;
      background: var(--state-danger-bg);
      border: 1px solid var(--state-danger-border);
      color: var(--state-danger-fg);
      font-size: 0.94rem;
      font-weight: 600;
    }

    .am-note {
      margin: 0;
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    @media (max-width: 720px) {
      .am-page {
        padding: 1.1rem 0.95rem 3rem;
      }

      .am-form-grid,
      .am-item-split {
        grid-template-columns: 1fr;
      }

      .am-lock-btn {
        width: 100%;
      }
    }
  `],
  template: `
    <section class="am-page" aria-labelledby="admin-page-title">
      <header class="am-header">
        <p class="am-eyebrow">Protected admin panel</p>
        <h1 id="admin-page-title" class="am-title">SafeMeds Admin Console</h1>
        <p class="am-lead">
          Manage system logs, community reports, pharmacy listings (logos, storefronts &amp; websites), safety alerts, learning content, and appeals.
        </p>
      </header>

      @if (!safemeds.isAdminAuthenticated()) {
        <div class="am-auth-card">
          @if (safemeds.adminAuthStatus()?.requiresSetup && safemeds.adminAuthStatus()?.authMode === 'passcode') {
            <p class="am-eyebrow">First-time setup</p>
            <h2>Create admin passcode</h2>
            <p class="am-lead">
              No admin passcode has been set yet. Create a passcode (minimum 8 characters) to unlock the console.
            </p>
            <form class="am-form" (ngSubmit)="onBootstrap()" novalidate>
              <div class="am-field">
                <label for="admin-setup-pass" class="am-label">New admin passcode</label>
                <input
                  id="admin-setup-pass"
                  name="setupPasscode"
                  type="password"
                  autocomplete="new-password"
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
              <button type="submit" class="am-btn am-btn--primary" [disabled]="isAuthBusy()">
                {{ isAuthBusy() ? 'Setting up...' : 'Set passcode & sign in' }}
              </button>
            </form>
          } @else {
            <p class="am-eyebrow">AWS Amplify Auth</p>
            <h2>Admin sign-in</h2>
            <p class="am-lead">
              Sign in with your authorized SafeMeds admin email and password.
            </p>
            <form class="am-form" (ngSubmit)="onLogin()" novalidate>
              <div class="am-field">
                <label for="admin-login-email" class="am-label">Admin email</label>
                <input
                  id="admin-login-email"
                  name="adminEmail"
                  type="email"
                  autocomplete="email"
                  class="am-input"
                  placeholder="you@example.com"
                  [ngModel]="emailInput()"
                  (ngModelChange)="emailInput.set($event)"
                  required
                />
              </div>
              <div class="am-field">
                <label for="admin-login-pass" class="am-label">Password</label>
                <input
                  id="admin-login-pass"
                  name="adminPassword"
                  type="password"
                  autocomplete="current-password"
                  class="am-input"
                  placeholder="Enter password"
                  [ngModel]="passcodeInput()"
                  (ngModelChange)="passcodeInput.set($event)"
                  required
                />
              </div>
              @if (authError(); as err) {
                <p class="am-error" role="alert">{{ err }}</p>
              }
              <button type="submit" class="am-btn am-btn--primary" [disabled]="isAuthBusy()">
                {{ isAuthBusy() ? 'Signing in...' : 'Sign in' }}
              </button>
            </form>
          }
        </div>
      } @else {
        @if (safemeds.adminQueue(); as queue) {
          @if (feedback(); as fb) {
            <div class="am-banner" [class.am-banner--ok]="fb.kind === 'ok'" [class.am-banner--err]="fb.kind === 'err'" role="status">
              <span>{{ fb.message }}</span>
              <button type="button" class="am-btn am-btn--ghost" (click)="feedback.set(null)">Dismiss</button>
            </div>
          }

          <div class="am-toolbar">
            <div class="am-tabs" role="tablist" aria-label="Admin sections">
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'log'" (click)="subTab.set('log')">
                Overview &amp; Logs <span class="am-count">{{ queue.auditLog.length }}</span>
              </button>
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'reports'" (click)="subTab.set('reports')">
                Reports <span class="am-count">{{ pendingReportsCount() }}</span>
              </button>
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'providers'" (click)="subTab.set('providers')">
                Pharmacies <span class="am-count">{{ (queue.providers || []).length }}</span>
              </button>
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'indicators'" (click)="subTab.set('indicators')">
                Alerts <span class="am-count">{{ queue.indicators.length }}</span>
              </button>
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'learn'" (click)="subTab.set('learn')">
                Learn <span class="am-count">{{ (queue.academyLessons || []).length }}</span>
              </button>
              <button type="button" role="tab" class="am-tab-btn" [class.is-selected]="subTab() === 'appeals'" (click)="subTab.set('appeals')">
                Appeals <span class="am-count">{{ pendingAppealsCount() }}</span>
              </button>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
              @if (safemeds.adminEmail(); as email) {
                <span class="am-note" style="font-weight: 600;">{{ email }}</span>
              }
              <button type="button" class="am-btn am-btn--outline am-lock-btn" (click)="safemeds.logoutAdmin()">
                Sign out
              </button>
            </div>
          </div>

          <!-- 1. OVERVIEW & LOGS -->
          @if (subTab() === 'log') {
            <div class="am-status-grid">
              <div class="am-stat-card">
                <strong>{{ queue.systemStatus?.storage?.mode || 'postgres' }}</strong>
                <span>Database storage</span>
              </div>
              <div class="am-stat-card">
                <strong>{{ queue.systemStatus?.agent?.configured ? 'Configured' : 'Fallback' }}</strong>
                <span>Bedrock agent ({{ queue.systemStatus?.agent?.region || 'none' }})</span>
              </div>
              <div class="am-stat-card">
                <strong>{{ (queue.providers || []).length }}</strong>
                <span>Pharmacies listed (free)</span>
              </div>
              <div class="am-stat-card">
                <strong>{{ queue.indicators.length }}</strong>
                <span>Safety alerts &amp; records</span>
              </div>
              <div class="am-stat-card">
                <strong>{{ (queue.academyLessons || []).length }}</strong>
                <span>Health Academy lessons</span>
              </div>
              <div class="am-stat-card">
                <strong>{{ pendingReportsCount() + pendingAppealsCount() }}</strong>
                <span>Pending review items</span>
              </div>
            </div>

            <div class="am-toolbar">
              <input
                type="text"
                class="am-input"
                style="max-width: 380px;"
                placeholder="Search logs by action, pharmacy, or medicine..."
                [ngModel]="logQuery()"
                (ngModelChange)="logQuery.set($event)"
              />
              <button type="button" class="am-btn am-btn--outline" (click)="refreshQueue()">
                Refresh data
              </button>
            </div>

            <div class="am-list">
              @for (entry of filteredLogs(); track entry.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <span class="am-status-pill">{{ entry.action }}</span>
                    <span>{{ safemeds.formatDate(entry.timestamp) }}</span>
                  </div>
                  <h3 class="am-item-title">{{ entry.target }}</h3>
                  <p class="am-item-desc">{{ entry.note }}</p>
                </article>
              } @empty {
                <div class="am-empty">No matching audit log entries yet.</div>
              }
            </div>
          }

          <!-- 2. REPORTS -->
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
                  <h3 class="am-item-title">{{ rep.displayIdentifier }}</h3>
                  <p class="am-item-desc">{{ rep.summary }}</p>
                  <div class="am-specs">
                    <span><strong>Source:</strong> {{ rep.channel }}</span>
                    <span><strong>Region:</strong> {{ rep.region }}</span>
                    <span><strong>Submitted:</strong> {{ safemeds.formatDate(rep.createdAt) }}</span>
                  </div>
                  <div class="am-action-bar">
                    <input
                      type="text"
                      class="am-input"
                      placeholder="Add moderation note..."
                      [ngModel]="notes()[rep.id] || ''"
                      (ngModelChange)="setNote(rep.id, $event)"
                    />
                    <div class="am-btns">
                      <button type="button" class="am-btn am-btn--primary" (click)="moderateReport(rep.id, 'verify')">Verify alert</button>
                      <button type="button" class="am-btn am-btn--outline" (click)="moderateReport(rep.id, 'under_review')">Under review</button>
                      <button type="button" class="am-btn am-btn--ghost" (click)="moderateReport(rep.id, 'dismiss')">Dismiss</button>
                    </div>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No community reports in queue.</div>
              }
            </div>
          }

          <!-- 3. PHARMACIES / PARTNERS (Full CRUD + Logos/Storefronts/Websites) -->
          @if (subTab() === 'providers') {
            <div class="am-toolbar">
              <input
                type="text"
                class="am-input"
                style="max-width: 340px;"
                placeholder="Filter pharmacies by name or area..."
                [ngModel]="provQuery()"
                (ngModelChange)="provQuery.set($event)"
              />
              <button type="button" class="am-btn am-btn--primary" (click)="startNewProvider()">
                + Add pharmacy
              </button>
            </div>

            @if (provFormOpen()) {
              <section class="am-form-card">
                <h2>{{ provForm().id ? 'Edit pharmacy' : 'Add new pharmacy' }}</h2>
                <form class="am-form" (ngSubmit)="saveProvider()" novalidate>
                  <div class="am-form-grid">
                    <div class="am-field">
                      <label class="am-label">Pharmacy name *</label>
                      <input class="am-input" [ngModel]="provForm().businessName" (ngModelChange)="patchProv('businessName', $event)" name="pName" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Locality (e.g. Osu, East Legon)</label>
                      <input class="am-input" [ngModel]="provForm().locality" (ngModelChange)="patchProv('locality', $event)" name="pLoc" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Address / City</label>
                      <input class="am-input" [ngModel]="provForm().city" (ngModelChange)="patchProv('city', $event)" name="pCity" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Phone *</label>
                      <input class="am-input" [ngModel]="provForm().contactPhone" (ngModelChange)="patchProv('contactPhone', $event)" name="pPhone" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Website URL (https://...)</label>
                      <input class="am-input" [ngModel]="provForm().websiteUrl" (ngModelChange)="patchProv('websiteUrl', $event)" name="pWeb" placeholder="https://example.com" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Logo URL (/assets/partners/... or https://)</label>
                      <input class="am-input" [ngModel]="provForm().logoUrl" (ngModelChange)="patchProv('logoUrl', $event)" name="pLogo" placeholder="/assets/partners/..." />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Storefront photo URL</label>
                      <input class="am-input" [ngModel]="provForm().storefrontUrl" (ngModelChange)="patchProv('storefrontUrl', $event)" name="pStore" placeholder="/assets/partners/..." />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Status</label>
                      <select class="am-input" [ngModel]="provForm().verificationStatus" (ngModelChange)="patchProv('verificationStatus', $event)" name="pStatus">
                        <option value="verified">Active in directory</option>
                        <option value="pending">Pending review</option>
                        <option value="suspended">Hidden / suspended</option>
                      </select>
                    </div>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Specialty</label>
                    <input class="am-input" [ngModel]="provForm().specialty" (ngModelChange)="patchProv('specialty', $event)" name="pSpec" />
                  </div>
                  <div class="am-field">
                    <label class="am-label">About / transparency note</label>
                    <textarea class="am-textarea" [ngModel]="provForm().bio" (ngModelChange)="patchProv('bio', $event)" name="pBio"></textarea>
                  </div>
                  <div class="am-btns">
                    <button type="submit" class="am-btn am-btn--primary" [disabled]="isSaving()">
                      {{ isSaving() ? 'Saving...' : 'Save pharmacy' }}
                    </button>
                    <button type="button" class="am-btn am-btn--ghost" (click)="provFormOpen.set(false)">Cancel</button>
                  </div>
                </form>
              </section>
            }

            <div class="am-list">
              @for (prov of filteredAdminProviders(); track prov.id) {
                <article class="am-item">
                  <div class="am-prov-head">
                    @if (prov.logoUrl) {
                      <img class="am-thumb" [src]="prov.logoUrl" [alt]="prov.businessName + ' logo'" />
                    }
                    <div style="flex: 1; min-width: 0;">
                      <div class="am-meta">
                        <strong>{{ prov.businessName }}</strong>
                        <span class="am-status-pill">{{ prov.verificationStatus }}</span>
                        @if (prov.locality) {
                          <span>{{ prov.locality }}</span>
                        }
                        <span>Free (GHS 0)</span>
                      </div>
                      <p class="am-item-desc" style="margin-top: 0.25rem;">
                        {{ prov.city }} &middot; {{ prov.contactPhone }}
                        @if (prov.websiteUrl) {
                          &middot; <a [href]="prov.websiteUrl" target="_blank" rel="noopener noreferrer" style="color: var(--accent-fg); font-weight: 600;">Website &nearr;</a>
                        }
                      </p>
                    </div>
                  </div>
                  <div class="am-btns">
                    <button type="button" class="am-btn am-btn--outline" (click)="editProvider(prov)">Edit details &amp; media</button>
                    <button type="button" class="am-btn am-btn--primary" (click)="moderateProvider(prov.id, 'verify')">Approve</button>
                    <button type="button" class="am-btn am-btn--ghost" (click)="moderateProvider(prov.id, 'suspend')">Suspend</button>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No pharmacies match your filter.</div>
              }
            </div>
          }

          <!-- 4. ALERTS / MEDICINES -->
          @if (subTab() === 'indicators') {
            <div class="am-toolbar">
              <span class="am-note">Add real Ghana FDA / WHO recalls or moderate existing entries.</span>
              <button type="button" class="am-btn am-btn--primary" (click)="alertFormOpen.set(!alertFormOpen())">
                {{ alertFormOpen() ? 'Close form' : '+ Add safety alert' }}
              </button>
            </div>

            @if (alertFormOpen()) {
              <section class="am-form-card">
                <h2>Add medicine safety alert</h2>
                <form class="am-form" (ngSubmit)="saveAlert()" novalidate>
                  <div class="am-form-grid">
                    <div class="am-field">
                      <label class="am-label">Product name *</label>
                      <input class="am-input" [ngModel]="alertForm().displayValue" (ngModelChange)="patchAlert('displayValue', $event)" name="aName" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Type</label>
                      <select class="am-input" [ngModel]="alertForm().type" (ngModelChange)="patchAlert('type', $event)" name="aType">
                        <option value="medicine">Medicine</option>
                        <option value="herbal">Herbal / Bitters</option>
                        <option value="fda_reg">FDA Registration Ref</option>
                      </select>
                    </div>
                    <div class="am-field">
                      <label class="am-label">Status</label>
                      <select class="am-input" [ngModel]="alertForm().confidenceStatus" (ngModelChange)="patchAlert('confidenceStatus', $event)" name="aStatus">
                        <option value="verified">Verified Unsafe / Recall</option>
                        <option value="under_review">Under Review</option>
                        <option value="official">Official Reference</option>
                        <option value="cleared">Cleared</option>
                      </select>
                    </div>
                    <div class="am-field">
                      <label class="am-label">Batch # / FDA Reg #</label>
                      <input class="am-input" [ngModel]="alertForm().fdaRegNumber" (ngModelChange)="patchAlert('fdaRegNumber', $event)" name="aReg" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Source label</label>
                      <input class="am-input" [ngModel]="alertForm().sourceLabel" (ngModelChange)="patchAlert('sourceLabel', $event)" name="aSrcLabel" placeholder="e.g. Ghana FDA Public Recall" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Source URL</label>
                      <input class="am-input" [ngModel]="alertForm().sourceUrl" (ngModelChange)="patchAlert('sourceUrl', $event)" name="aSrcUrl" placeholder="https://fdaghana.gov.gh/" />
                    </div>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Active ingredients / adulterants</label>
                    <input class="am-input" [ngModel]="alertForm().activeIngredients" (ngModelChange)="patchAlert('activeIngredients', $event)" name="aIng" />
                  </div>
                  <div class="am-field">
                    <label class="am-label">Safety summary *</label>
                    <textarea class="am-textarea" [ngModel]="alertForm().summary" (ngModelChange)="patchAlert('summary', $event)" name="aSum"></textarea>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Heart &amp; BP risk note</label>
                    <textarea class="am-textarea" [ngModel]="alertForm().heartRisk" (ngModelChange)="patchAlert('heartRisk', $event)" name="aHeart"></textarea>
                  </div>
                  <div class="am-btns">
                    <button type="submit" class="am-btn am-btn--primary" [disabled]="isSaving()">
                      {{ isSaving() ? 'Saving...' : 'Publish alert' }}
                    </button>
                    <button type="button" class="am-btn am-btn--ghost" (click)="alertFormOpen.set(false)">Cancel</button>
                  </div>
                </form>
              </section>
            }

            <div class="am-list">
              @for (ind of queue.indicators; track ind.id) {
                <article class="am-item am-item-split">
                  <div style="display: grid; gap: 0.3rem;">
                    <div class="am-meta">
                      <span class="am-status-pill">{{ ind.statusLabel }}</span>
                      <span>{{ ind.reportCount }} reports</span>
                      @if (ind.sourceLabel) {
                        <span>{{ ind.sourceLabel }}</span>
                      }
                    </div>
                    <h3 class="am-item-title">{{ ind.displayIdentifier }}</h3>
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

          <!-- 5. LEARN CONTENT (Health Academy CRUD) -->
          @if (subTab() === 'learn') {
            <div class="am-toolbar">
              <span class="am-note">Add, edit, or remove lessons displayed on the Learn page (English, Twi &amp; Ewe).</span>
              <button type="button" class="am-btn am-btn--primary" (click)="startNewLesson()">
                + Add lesson
              </button>
            </div>

            @if (lessonFormOpen()) {
              <section class="am-form-card">
                <h2>{{ lessonForm().id ? 'Edit lesson' : 'Create new lesson' }}</h2>
                <form class="am-form" (ngSubmit)="saveLesson()" novalidate>
                  <div class="am-form-grid">
                    <div class="am-field">
                      <label class="am-label">Lesson title *</label>
                      <input class="am-input" [ngModel]="lessonForm().title" (ngModelChange)="patchLesson('title', $event)" name="lTitle" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Duration</label>
                      <input class="am-input" [ngModel]="lessonForm().duration" (ngModelChange)="patchLesson('duration', $event)" name="lDur" placeholder="4 min" />
                    </div>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Audience</label>
                    <input class="am-input" [ngModel]="lessonForm().audience" (ngModelChange)="patchLesson('audience', $event)" name="lAud" />
                  </div>
                  <div class="am-field">
                    <label class="am-label">Summary *</label>
                    <textarea class="am-textarea" [ngModel]="lessonForm().summary" (ngModelChange)="patchLesson('summary', $event)" name="lSum"></textarea>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Checklist points (one per line)</label>
                    <textarea class="am-textarea" [ngModel]="lessonForm().checklistText" (ngModelChange)="patchLesson('checklistText', $event)" name="lChk"></textarea>
                  </div>
                  <div class="am-form-grid">
                    <div class="am-field">
                      <label class="am-label">Twi guidance</label>
                      <textarea class="am-textarea" [ngModel]="lessonForm().twi" (ngModelChange)="patchLesson('twi', $event)" name="lTwi"></textarea>
                    </div>
                    <div class="am-field">
                      <label class="am-label">Ewe guidance</label>
                      <textarea class="am-textarea" [ngModel]="lessonForm().ewe" (ngModelChange)="patchLesson('ewe', $event)" name="lEwe"></textarea>
                    </div>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Quiz question</label>
                    <input class="am-input" [ngModel]="lessonForm().quizQuestion" (ngModelChange)="patchLesson('quizQuestion', $event)" name="lQq" />
                  </div>
                  <div class="am-form-grid">
                    <div class="am-field">
                      <label class="am-label">Quiz option 1</label>
                      <input class="am-input" [ngModel]="lessonForm().opt0" (ngModelChange)="patchLesson('opt0', $event)" name="lO0" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Quiz option 2</label>
                      <input class="am-input" [ngModel]="lessonForm().opt1" (ngModelChange)="patchLesson('opt1', $event)" name="lO1" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Quiz option 3</label>
                      <input class="am-input" [ngModel]="lessonForm().opt2" (ngModelChange)="patchLesson('opt2', $event)" name="lO2" />
                    </div>
                    <div class="am-field">
                      <label class="am-label">Correct option</label>
                      <select class="am-input" [ngModel]="lessonForm().correctIndex" (ngModelChange)="patchLesson('correctIndex', +$event)" name="lCi">
                        <option [value]="0">Option 1</option>
                        <option [value]="1">Option 2</option>
                        <option [value]="2">Option 3</option>
                      </select>
                    </div>
                  </div>
                  <div class="am-field">
                    <label class="am-label">Quiz explanation</label>
                    <textarea class="am-textarea" [ngModel]="lessonForm().quizExplanation" (ngModelChange)="patchLesson('quizExplanation', $event)" name="lQexp"></textarea>
                  </div>
                  <div class="am-btns">
                    <button type="submit" class="am-btn am-btn--primary" [disabled]="isSaving()">
                      {{ isSaving() ? 'Saving...' : 'Save lesson' }}
                    </button>
                    <button type="button" class="am-btn am-btn--ghost" (click)="lessonFormOpen.set(false)">Cancel</button>
                  </div>
                </form>
              </section>
            }

            <div class="am-list">
              @for (lesson of queue.academyLessons || []; track lesson.id) {
                <article class="am-item am-item-split">
                  <div style="display: grid; gap: 0.3rem;">
                    <div class="am-meta">
                      <span class="am-status-pill">Lesson {{ lesson.number }}</span>
                      <span>{{ lesson.duration }}</span>
                      <span>{{ lesson.audience }}</span>
                    </div>
                    <h3 class="am-item-title">{{ lesson.title }}</h3>
                    <p class="am-item-desc">{{ lesson.summary }}</p>
                  </div>
                  <div class="am-btns">
                    <button type="button" class="am-btn am-btn--outline" (click)="editLesson(lesson)">Edit</button>
                    <button type="button" class="am-btn am-btn--danger" (click)="deleteLesson(lesson.id)">Delete</button>
                  </div>
                </article>
              } @empty {
                <div class="am-empty">No lessons configured yet.</div>
              }
            </div>
          }

          <!-- 6. APPEALS -->
          @if (subTab() === 'appeals') {
            <div class="am-list">
              @for (apl of queue.appeals; track apl.id) {
                <article class="am-item">
                  <div class="am-meta">
                    <strong>{{ apl.referenceCode }}</strong>
                    <span class="am-status-pill">{{ apl.status }}</span>
                    <span>{{ safemeds.formatDate(apl.createdAt) }}</span>
                  </div>
                  <h3 class="am-item-title">{{ apl.identifierDisplay }}</h3>
                  <p class="am-item-desc"><strong>Appeal reason:</strong> {{ apl.reason }}</p>
                  @if (apl.resolutionNote) {
                    <p class="am-note">Resolution: {{ apl.resolutionNote }}</p>
                  }
                  @if (apl.status === 'pending') {
                    <div class="am-action-bar">
                      <input
                        type="text"
                        class="am-input"
                        placeholder="Resolution rationale..."
                        [ngModel]="notes()[apl.id] || ''"
                        (ngModelChange)="setNote(apl.id, $event)"
                      />
                      <div class="am-btns">
                        <button type="button" class="am-btn am-btn--primary" (click)="resolveAppeal(apl.id, 'upheld_clear')">Uphold &amp; clear</button>
                        <button type="button" class="am-btn am-btn--outline" (click)="resolveAppeal(apl.id, 'declined')">Decline</button>
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <div class="am-empty">No appeals currently in queue.</div>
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

  readonly emailInput = signal<string>('');
  readonly passcodeInput = signal<string>('');
  readonly authError = signal<string | null>(null);
  readonly isAuthBusy = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly feedback = signal<{ kind: 'ok' | 'err'; message: string } | null>(null);

  readonly subTab = signal<'log' | 'reports' | 'providers' | 'indicators' | 'learn' | 'appeals'>('log');
  readonly notes = signal<Record<string, string>>({});
  readonly logQuery = signal<string>('');
  readonly provQuery = signal<string>('');

  // Provider CRUD form
  readonly provFormOpen = signal<boolean>(false);
  readonly provForm = signal({
    id: '',
    businessName: '',
    locality: '',
    city: '',
    contactPhone: '',
    websiteUrl: '',
    logoUrl: '',
    storefrontUrl: '',
    specialty: 'Community Pharmacy & Counseling',
    bio: '',
    verificationStatus: 'verified'
  });

  // Alert CRUD form
  readonly alertFormOpen = signal<boolean>(false);
  readonly alertForm = signal({
    displayValue: '',
    type: 'medicine',
    confidenceStatus: 'verified',
    fdaRegNumber: '',
    sourceLabel: 'Ghana FDA Public Alert',
    sourceUrl: 'https://fdaghana.gov.gh/',
    activeIngredients: '',
    summary: '',
    heartRisk: ''
  });

  // Academy Lesson CRUD form
  readonly lessonFormOpen = signal<boolean>(false);
  readonly lessonForm = signal({
    id: '',
    title: '',
    duration: '4 min',
    audience: 'Everyone & Caregivers',
    summary: '',
    checklistText: '',
    twi: '',
    ewe: '',
    quizQuestion: '',
    opt0: '',
    opt1: '',
    opt2: '',
    correctIndex: 0,
    quizExplanation: ''
  });

  readonly pendingReportsCount = computed(
    () => (this.safemeds.adminQueue()?.reports ?? []).filter((r) => r.moderationStatus === 'pending').length
  );
  readonly pendingAppealsCount = computed(
    () => (this.safemeds.adminQueue()?.appeals ?? []).filter((a) => a.status === 'pending').length
  );

  readonly filteredLogs = computed(() => {
    const q = this.logQuery().trim().toLowerCase();
    const logs = this.safemeds.adminQueue()?.auditLog ?? [];
    if (!q) return logs;
    return logs.filter((l) => `${l.action} ${l.target} ${l.note}`.toLowerCase().includes(q));
  });

  readonly filteredAdminProviders = computed(() => {
    const q = this.provQuery().trim().toLowerCase();
    const list = this.safemeds.adminQueue()?.providers ?? [];
    if (!q) return list;
    return list.filter((p) => `${p.businessName} ${p.locality || ''} ${p.city} ${p.contactPhone}`.toLowerCase().includes(q));
  });

  setNote(id: string, value: string): void {
    this.notes.update((curr) => ({ ...curr, [id]: value }));
  }

  patchProv(key: string, value: string): void {
    this.provForm.update((curr) => ({ ...curr, [key]: value }));
  }

  patchAlert(key: string, value: string): void {
    this.alertForm.update((curr) => ({ ...curr, [key]: value }));
  }

  patchLesson(key: string, value: string | number): void {
    this.lessonForm.update((curr) => ({ ...curr, [key]: value }));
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
    const res = await this.safemeds.loginAdmin(this.emailInput().trim(), this.passcodeInput());
    this.isAuthBusy.set(false);
    if (!res.ok) {
      this.authError.set(res.error || 'Sign-in failed.');
      return;
    }
    this.passcodeInput.set('');
  }

  async refreshQueue(): Promise<void> {
    await this.safemeds.loadAdminQueue();
    this.feedback.set({ kind: 'ok', message: 'Admin data refreshed.' });
  }

  startNewProvider(): void {
    this.provForm.set({
      id: '',
      businessName: '',
      locality: '',
      city: '',
      contactPhone: '',
      websiteUrl: '',
      logoUrl: '',
      storefrontUrl: '',
      specialty: 'Community Pharmacy & Counseling',
      bio: 'Listed free as part of SafeMeds Africa community pharmacy directory.',
      verificationStatus: 'verified'
    });
    this.provFormOpen.set(true);
  }

  editProvider(prov: BusinessProvider): void {
    this.provForm.set({
      id: prov.id,
      businessName: prov.businessName,
      locality: prov.locality || '',
      city: prov.city,
      contactPhone: prov.contactPhone,
      websiteUrl: prov.websiteUrl || '',
      logoUrl: prov.logoUrl || '',
      storefrontUrl: prov.storefrontUrl || '',
      specialty: prov.specialty,
      bio: prov.bio,
      verificationStatus: prov.verificationStatus
    });
    this.provFormOpen.set(true);
  }

  async saveProvider(): Promise<void> {
    this.isSaving.set(true);
    const res = await this.safemeds.adminSaveProvider(this.provForm());
    this.isSaving.set(false);
    if (!res.ok) {
      this.feedback.set({ kind: 'err', message: res.error || 'Could not save pharmacy.' });
      return;
    }
    this.provFormOpen.set(false);
    this.feedback.set({ kind: 'ok', message: 'Pharmacy saved and published.' });
  }

  async saveAlert(): Promise<void> {
    this.isSaving.set(true);
    const res = await this.safemeds.adminCreateIndicator(this.alertForm());
    this.isSaving.set(false);
    if (!res.ok) {
      this.feedback.set({ kind: 'err', message: res.error || 'Could not publish alert.' });
      return;
    }
    this.alertFormOpen.set(false);
    this.alertForm.set({
      displayValue: '',
      type: 'medicine',
      confidenceStatus: 'verified',
      fdaRegNumber: '',
      sourceLabel: 'Ghana FDA Public Alert',
      sourceUrl: 'https://fdaghana.gov.gh/',
      activeIngredients: '',
      summary: '',
      heartRisk: ''
    });
    this.feedback.set({ kind: 'ok', message: 'Safety alert published.' });
  }

  startNewLesson(): void {
    this.lessonForm.set({
      id: '',
      title: '',
      duration: '4 min',
      audience: 'Everyone & Caregivers',
      summary: '',
      checklistText: '',
      twi: '',
      ewe: '',
      quizQuestion: '',
      opt0: '',
      opt1: '',
      opt2: '',
      correctIndex: 0,
      quizExplanation: ''
    });
    this.lessonFormOpen.set(true);
  }

  editLesson(lesson: AcademyLesson): void {
    this.lessonForm.set({
      id: lesson.id,
      title: lesson.title,
      duration: lesson.duration,
      audience: lesson.audience,
      summary: lesson.summary,
      checklistText: (lesson.checklist || []).join('\n'),
      twi: lesson.localGuides?.twi || '',
      ewe: lesson.localGuides?.ewe || '',
      quizQuestion: lesson.quiz?.question || '',
      opt0: lesson.quiz?.options?.[0] || '',
      opt1: lesson.quiz?.options?.[1] || '',
      opt2: lesson.quiz?.options?.[2] || '',
      correctIndex: lesson.quiz?.correctIndex ?? 0,
      quizExplanation: lesson.quiz?.explanation || ''
    });
    this.lessonFormOpen.set(true);
  }

  async saveLesson(): Promise<void> {
    const f = this.lessonForm();
    this.isSaving.set(true);
    const res = await this.safemeds.adminSaveLesson({
      id: f.id || undefined,
      title: f.title,
      duration: f.duration,
      audience: f.audience,
      summary: f.summary,
      checklist: f.checklistText,
      localGuides: { twi: f.twi, ewe: f.ewe },
      quiz: {
        question: f.quizQuestion,
        options: [f.opt0, f.opt1, f.opt2].filter(Boolean),
        correctIndex: f.correctIndex,
        explanation: f.quizExplanation
      }
    });
    this.isSaving.set(false);
    if (!res.ok) {
      this.feedback.set({ kind: 'err', message: res.error || 'Could not save lesson.' });
      return;
    }
    this.lessonFormOpen.set(false);
    this.feedback.set({ kind: 'ok', message: 'Health Academy lesson saved.' });
  }

  async deleteLesson(id: string): Promise<void> {
    const res = await this.safemeds.adminDeleteLesson(id);
    if (!res.ok) {
      this.feedback.set({ kind: 'err', message: res.error || 'Could not delete lesson.' });
      return;
    }
    this.feedback.set({ kind: 'ok', message: 'Lesson removed.' });
  }

  async moderateReport(reportId: string, decision: 'verify' | 'under_review' | 'dismiss'): Promise<void> {
    try {
      await this.safemeds.moderateReport(reportId, decision, this.notes()[reportId] || '');
      this.feedback.set({ kind: 'ok', message: `Report marked as ${decision}.` });
    } catch {
      this.feedback.set({ kind: 'err', message: 'Could not update report status.' });
    }
  }

  async moderateProvider(providerId: string, decision: 'verify' | 'suspend'): Promise<void> {
    try {
      await this.safemeds.moderateProvider(providerId, decision, this.notes()[providerId] || '');
      this.feedback.set({ kind: 'ok', message: `Pharmacy status updated (${decision}).` });
    } catch {
      this.feedback.set({ kind: 'err', message: 'Could not update pharmacy status.' });
    }
  }

  async updateStatus(
    indicatorId: string,
    status: 'verified' | 'under_review' | 'unverified' | 'cleared' | 'official'
  ): Promise<void> {
    try {
      await this.safemeds.updateIndicatorStatus(indicatorId, status, this.notes()[indicatorId] || '');
      this.feedback.set({ kind: 'ok', message: `Alert updated to ${status}.` });
    } catch {
      this.feedback.set({ kind: 'err', message: 'Could not update alert status.' });
    }
  }

  async resolveAppeal(appealId: string, outcome: 'upheld_clear' | 'declined'): Promise<void> {
    try {
      await this.safemeds.resolveAppeal(appealId, outcome, this.notes()[appealId] || '');
      this.feedback.set({ kind: 'ok', message: `Appeal resolved (${outcome}).` });
    } catch {
      this.feedback.set({ kind: 'err', message: 'Could not resolve appeal.' });
    }
  }
}
