import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { SafeLinkService } from './services/safelink.service';
import { SafeLinkLogoComponent } from './components/safelink-logo/safelink-logo.component';
import { CheckThreatComponent } from './components/check-threat/check-threat.component';
import { ReportIncidentComponent } from './components/report-incident/report-incident.component';
import { ThreatIntelComponent } from './components/threat-intel/threat-intel.component';
import { ForBusinessesComponent } from './components/for-businesses/for-businesses.component';
import { SafetyAcademyComponent } from './components/safety-academy/safety-academy.component';
import { AdminModerationComponent } from './components/admin-moderation/admin-moderation.component';
import { NavTab } from './models/safelink.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    SafeLinkLogoComponent,
    CheckThreatComponent,
    ReportIncidentComponent,
    ThreatIntelComponent,
    ForBusinessesComponent,
    SafetyAcademyComponent,
    AdminModerationComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit {
  readonly safelink = inject(SafeLinkService);

  readonly desktopNavItems: { id: NavTab; label: string; isPrimary?: boolean }[] = [
    { id: 'check', label: 'Check Medicine', isPrimary: true },
    { id: 'report', label: 'Report' },
    { id: 'intel', label: 'Safety Radar' },
    { id: 'businesses', label: 'For Businesses' },
    { id: 'academy', label: 'Learn' }
  ];

  readonly mobileNavItems: { id: NavTab; label: string }[] = [
    { id: 'check', label: 'Check' },
    { id: 'report', label: 'Report' },
    { id: 'intel', label: 'Radar' },
    { id: 'businesses', label: 'Providers' },
    { id: 'academy', label: 'Learn' }
  ];

  ngOnInit(): void {
    void this.safelink.initialize();
  }
}
