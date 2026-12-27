import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { SafeMedsService } from './services/safemeds.service';
import { SafeMedsLogoComponent } from './components/safemeds-logo/safemeds-logo.component';
import { CheckMedicineComponent } from './components/check-medicine/check-medicine.component';
import { ReportMedicineComponent } from './components/report-medicine/report-medicine.component';
import { SafetyRadarComponent } from './components/safety-radar/safety-radar.component';
import { ForBusinessesComponent } from './components/for-businesses/for-businesses.component';
import { HealthAcademyComponent } from './components/health-academy/health-academy.component';
import { AdminModerationComponent } from './components/admin-moderation/admin-moderation.component';
import { NavTab } from './models/safemeds.model';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PWA_DISMISS_KEY = 'safemeds_pwa_dismissed_at';
const PWA_DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    SafeMedsLogoComponent,
    CheckMedicineComponent,
    ReportMedicineComponent,
    SafetyRadarComponent,
    ForBusinessesComponent,
    HealthAcademyComponent,
    AdminModerationComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit, OnDestroy {
  readonly safemeds = inject(SafeMedsService);
  readonly menuOpen = signal<boolean>(false);

  // PWA Install Prompt state
  private deferredInstallEvent: BeforeInstallPromptEvent | null = null;
  private iosPromptTimer: ReturnType<typeof setTimeout> | null = null;
  private installShowTimer: ReturnType<typeof setTimeout> | null = null;
  readonly pwaPromptVisible = signal<boolean>(false);
  readonly pwaCanPromptNative = signal<boolean>(false);
  readonly pwaIsIos = signal<boolean>(false);
  readonly pwaInstalled = signal<boolean>(false);

  readonly navItems: { id: NavTab; label: string; desc: string }[] = [
    { id: 'check', label: 'Check Medicine', desc: 'Scan a box or search by name & FDA #' },
    { id: 'radar', label: 'Updates', desc: 'Live safety alerts & community reports' },
    { id: 'report', label: 'Report', desc: 'Warn families about an unsafe product' },
    { id: 'businesses', label: 'Partners', desc: 'Verified pharmacies, pharmacists & clinics' },
    { id: 'academy', label: 'Learn', desc: 'Simple safety guides in English, Twi & Ewe' }
  ];

  private readonly onBeforeInstallPrompt = (event: Event): void => {
    event.preventDefault();
    this.deferredInstallEvent = event as BeforeInstallPromptEvent;
    this.pwaCanPromptNative.set(true);
    if (!this.isRecentlyDismissed() && !this.pwaInstalled()) {
      if (this.installShowTimer) clearTimeout(this.installShowTimer);
      this.installShowTimer = setTimeout(() => {
        this.pwaPromptVisible.set(true);
      }, 12000);
    }
  };

  private readonly onAppInstalled = (): void => {
    this.deferredInstallEvent = null;
    this.pwaCanPromptNative.set(false);
    this.pwaPromptVisible.set(false);
    this.pwaInstalled.set(true);
  };

  ngOnInit(): void {
    void this.safemeds.initialize();
    this.setupPwaInstallPrompt();
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', this.onAppInstalled);
    }
    if (this.iosPromptTimer) clearTimeout(this.iosPromptTimer);
    if (this.installShowTimer) clearTimeout(this.installShowTimer);
  }

  private setupPwaInstallPrompt(): void {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      this.pwaInstalled.set(true);
      return;
    }

    window.addEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
    window.addEventListener('appinstalled', this.onAppInstalled);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (isIosDevice && isSafari) {
      this.pwaIsIos.set(true);
      if (!this.isRecentlyDismissed()) {
        this.iosPromptTimer = setTimeout(() => {
          this.pwaPromptVisible.set(true);
        }, 12000);
      }
    }
  }

  private isRecentlyDismissed(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      const raw = window.localStorage.getItem(PWA_DISMISS_KEY);
      if (!raw) return false;
      const ts = Number(raw);
      return Number.isFinite(ts) && Date.now() - ts < PWA_DISMISS_COOLDOWN_MS;
    } catch {
      return false;
    }
  }

  openPwaPrompt(): void {
    this.menuOpen.set(false);
    this.pwaPromptVisible.set(true);
  }

  dismissPwaPrompt(): void {
    this.pwaPromptVisible.set(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PWA_DISMISS_KEY, String(Date.now()));
      } catch {
        // ignore storage restrictions
      }
    }
  }

  async installPwa(): Promise<void> {
    if (this.deferredInstallEvent) {
      await this.deferredInstallEvent.prompt();
      const choice = await this.deferredInstallEvent.userChoice;
      this.deferredInstallEvent = null;
      this.pwaCanPromptNative.set(false);
      if (choice.outcome === 'accepted') {
        this.pwaInstalled.set(true);
        this.pwaPromptVisible.set(false);
      } else {
        this.dismissPwaPrompt();
      }
      return;
    }
    if (this.pwaIsIos()) {
      // Keep the card open until user dismisses so they can follow the Share steps.
      return;
    }
    this.dismissPwaPrompt();
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  navigateAndClose(tab: NavTab): void {
    this.menuOpen.set(false);
    this.safemeds.navigateTo(tab);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.safemeds.showFdaModal()) {
      this.safemeds.showFdaModal.set(false);
      return;
    }
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      return;
    }
    if (this.pwaPromptVisible()) {
      this.dismissPwaPrompt();
    }
  }
}
