import { ChangeDetectionStrategy, Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { SafeMedsService } from './services/safemeds.service';
import { SafeMedsLogoComponent } from './components/safemeds-logo/safemeds-logo.component';
import { CheckMedicineComponent } from './components/check-medicine/check-medicine.component';
import { ReportMedicineComponent } from './components/report-medicine/report-medicine.component';
import { SafetyRadarComponent } from './components/safety-radar/safety-radar.component';
import { ForBusinessesComponent } from './components/for-businesses/for-businesses.component';
import { HealthAcademyComponent } from './components/health-academy/health-academy.component';
import { AdminModerationComponent } from './components/admin-moderation/admin-moderation.component';
import { NavTab } from './models/safemeds.model';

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
export class AppComponent implements OnInit {
  readonly safemeds = inject(SafeMedsService);
  readonly menuOpen = signal<boolean>(false);

  readonly navItems: { id: NavTab; label: string; desc: string }[] = [
    { id: 'check', label: 'Check Medicine', desc: 'Scan a box or search by name & FDA #' },
    { id: 'radar', label: 'Updates', desc: 'Live safety alerts & community reports' },
    { id: 'report', label: 'Report', desc: 'Warn families about an unsafe product' },
    { id: 'businesses', label: 'Partners', desc: 'Verified pharmacies, pharmacists & clinics' },
    { id: 'academy', label: 'Learn', desc: 'Simple safety guides in English, Twi & Ewe' }
  ];

  ngOnInit(): void {
    void this.safemeds.initialize();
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
    if (this.menuOpen()) {
      this.menuOpen.set(false);
    }
  }
}
