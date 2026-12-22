import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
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

  readonly isFullBleedHero = computed(
    () => this.safemeds.activeTab() === 'check' && this.safemeds.checkPhase() === 'idle'
  );

  readonly desktopNavItems: { id: NavTab; label: string }[] = [
    { id: 'check', label: 'Check Medicine' },
    { id: 'radar', label: 'Safety Radar' },
    { id: 'report', label: 'Report' },
    { id: 'businesses', label: 'For Businesses' },
    { id: 'academy', label: 'Learn' }
  ];

  readonly mobileNavItems: { id: NavTab; label: string }[] = [
    { id: 'check', label: 'Check' },
    { id: 'radar', label: 'Radar' },
    { id: 'report', label: 'Report' },
    { id: 'businesses', label: 'Providers' },
    { id: 'academy', label: 'Learn' }
  ];

  ngOnInit(): void {
    void this.safemeds.initialize();
  }
}
