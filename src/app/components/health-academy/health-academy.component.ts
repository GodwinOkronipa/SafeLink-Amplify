import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { SafeMedsService } from '../../services/safemeds.service';
import { AcademyLesson } from '../../models/safemeds.model';

@Component({
  selector: 'app-health-academy',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

    .ha-page {
      max-width: 920px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 4rem;
      display: grid;
      gap: 1.35rem;
      box-sizing: border-box;
    }

    .ha-header {
      display: grid;
      gap: 0.45rem;
      max-width: 680px;
    }

    .ha-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .ha-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(1.85rem, 4.2vw, 2.75rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }

    .ha-lead {
      margin: 0;
      font-size: 1rem;
      line-height: 1.58;
      color: var(--text-secondary);
    }

    /* Language + Slim Progress Card */
    .ha-control-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 18px;
      padding: 1rem 1.15rem;
      display: grid;
      gap: 0.85rem;
      box-shadow: var(--shadow-subtle);
    }

    .ha-control-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
    }

    .ha-control-label {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .ha-lang-pills {
      display: inline-flex;
      gap: 0.35rem;
      flex-wrap: wrap;
    }

    .ha-lang-btn {
      min-height: 40px;
      padding: 0.3rem 0.9rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-inset);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }

    .ha-lang-btn.is-selected {
      background: var(--btn-primary-bg);
      border-color: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    .ha-prog-wrap {
      display: grid;
      gap: 0.35rem;
    }

    .ha-prog-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .ha-prog-row strong {
      color: var(--accent-fg);
      font-variant-numeric: tabular-nums;
    }

    .ha-prog-track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: var(--bg-inset);
      border: 1px solid var(--border-hairline);
      overflow: hidden;
    }

    .ha-prog-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      transition: width 300ms ease;
    }

    /* 10-Second Visual Shop Cheat Sheet */
    .ha-cheatsheet {
      background: var(--state-safe-bg);
      border: 1.5px solid var(--state-safe-border);
      border-radius: 18px;
      padding: 1rem 1.15rem;
      display: grid;
      gap: 0.7rem;
    }

    .ha-cheatsheet-kicker {
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--state-safe-fg);
    }

    .ha-cheat-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.65rem;
    }

    .ha-cheat-tile {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 13px;
      padding: 0.7rem 0.6rem;
      text-align: center;
      display: grid;
      gap: 0.15rem;
    }

    .ha-cheat-tile strong {
      font-family: var(--font-mono, monospace);
      font-size: 0.96rem;
      color: var(--accent-fg);
    }

    .ha-cheat-tile span {
      font-size: 0.78rem;
      color: var(--text-secondary);
      line-height: 1.25;
    }

    /* Illustrated Guide Row Cards */
    .ha-guide-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.8rem;
    }

    .ha-guide-row {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.95rem 1rem;
      border-radius: 18px;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-family: inherit;
      cursor: pointer;
      box-shadow: var(--shadow-subtle);
      transition: transform 140ms ease, border-color 140ms ease;
    }

    .ha-guide-row:hover {
      transform: translateY(-1px);
      border-color: var(--border-accent);
    }

    .ha-guide-row.is-done {
      border-color: var(--state-safe-border);
    }

    .ha-guide-icon {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      background: var(--state-safe-bg);
      border: 1.5px solid var(--state-safe-border);
      color: var(--accent-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ha-guide-icon svg {
      width: 24px;
      height: 24px;
    }

    .ha-guide-body {
      flex: 1;
      min-width: 0;
      display: grid;
      gap: 0.3rem;
    }

    .ha-guide-title {
      font-size: 0.98rem;
      font-weight: 800;
      line-height: 1.3;
      color: var(--text-primary);
    }

    .ha-guide-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.78rem;
      color: var(--text-muted);
      font-weight: 600;
    }

    .ha-audience-pill {
      padding: 0.12rem 0.55rem;
      border-radius: 999px;
      background: var(--state-info-bg);
      border: 1px solid var(--state-info-border);
      color: var(--state-info-fg);
      font-weight: 700;
    }

    .ha-done-mark {
      color: var(--state-safe-fg);
      font-weight: 800;
    }

    .ha-guide-cta {
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--accent-fg);
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* Warm Camera Scanner Bridge */
    .ha-scan-bridge {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 18px;
      padding: 1.15rem 1.25rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.9rem;
    }

    .ha-scan-bridge strong {
      display: block;
      font-size: 1rem;
      color: var(--text-primary);
    }

    .ha-scan-bridge span {
      font-size: 0.9rem;
      color: var(--text-secondary);
    }

    /* Focused Distraction-Free Reader View */
    .ha-reader {
      display: grid;
      gap: 1.15rem;
    }

    .ha-reader-nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .ha-back-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      min-height: 44px;
      padding: 0 0.95rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--accent-fg);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }

    .ha-reader-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-hairline);
      border-radius: 20px;
      padding: 1.45rem 1.5rem;
      display: grid;
      gap: 0.95rem;
      box-shadow: var(--shadow-subtle);
    }

    .ha-reader-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
    }

    .ha-listen-btn {
      min-height: 40px;
      padding: 0 0.95rem;
      border-radius: 999px;
      border: 1.5px solid var(--border-accent);
      background: var(--state-safe-bg);
      color: var(--accent-fg);
      font-family: inherit;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
    }

    .ha-reader-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(1.45rem, 3.4vw, 2rem);
      font-weight: 600;
      line-height: 1.22;
      color: var(--text-primary);
    }

    .ha-local-box {
      background: var(--state-info-bg);
      border: 1px solid var(--state-info-border);
      border-radius: 14px;
      padding: 1rem 1.15rem;
      display: grid;
      gap: 0.3rem;
    }

    .ha-kicker {
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent-fg);
    }

    .ha-local-box p {
      margin: 0;
      font-size: 1rem;
      line-height: 1.58;
      color: var(--text-primary);
    }

    /* Interactive Tap-to-Check Habits */
    .ha-habit-list {
      display: grid;
      gap: 0.55rem;
    }

    .ha-habit-btn {
      width: 100%;
      text-align: left;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.8rem 0.95rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-hairline);
      background: var(--bg-inset);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.96rem;
      line-height: 1.48;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .ha-habit-btn.is-checked {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-border);
      color: var(--state-safe-fg);
      font-weight: 600;
    }

    .ha-habit-dot {
      width: 22px;
      height: 22px;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      font-weight: 800;
      flex-shrink: 0;
      margin-top: 0.1rem;
    }

    .ha-habit-btn.is-checked .ha-habit-dot {
      background: var(--btn-primary-bg);
      border-color: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    /* Scenario Quiz Card */
    .ha-quiz-card {
      background: var(--state-info-bg);
      border: 1.5px solid var(--state-info-border);
      border-radius: 20px;
      padding: 1.35rem 1.45rem;
      display: grid;
      gap: 0.85rem;
    }

    .ha-quiz-q {
      margin: 0;
      font-size: 1.03rem;
      font-weight: 700;
      line-height: 1.48;
      color: var(--text-primary);
    }

    .ha-quiz-opts {
      display: grid;
      gap: 0.55rem;
    }

    .ha-quiz-btn {
      width: 100%;
      min-height: 50px;
      padding: 0.8rem 1rem;
      border-radius: 14px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-primary);
      text-align: left;
      font-family: inherit;
      font-size: 0.96rem;
      font-weight: 600;
      line-height: 1.42;
      cursor: pointer;
    }

    .ha-quiz-btn:hover {
      border-color: var(--border-accent);
    }

    .ha-quiz-btn.is-correct {
      background: var(--state-safe-bg);
      border-color: var(--state-safe-fg);
      color: var(--state-safe-fg);
      font-weight: 700;
    }

    .ha-quiz-btn.is-wrong {
      background: var(--state-danger-bg);
      border-color: var(--state-danger-fg);
      color: var(--state-danger-fg);
      font-weight: 700;
    }

    .ha-feedback {
      margin: 0;
      padding: 0.9rem 1rem;
      border-radius: 12px;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      font-size: 0.95rem;
      line-height: 1.52;
      color: var(--text-primary);
    }

    .ha-reader-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      justify-content: space-between;
    }

    .ha-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 0 1.25rem;
      border-radius: 999px;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      border: 1.5px solid transparent;
    }

    .ha-btn--primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
    }

    .ha-btn--outline {
      background: var(--bg-surface);
      color: var(--accent-fg);
      border-color: var(--border-accent);
    }

    @media (max-width: 720px) {
      .ha-page {
        padding: 1.1rem 0.95rem 3rem;
      }

      .ha-guide-list {
        grid-template-columns: 1fr;
      }

      .ha-reader-actions .ha-btn,
      .ha-scan-bridge .ha-btn {
        width: 100%;
      }
    }
  `],
  template: `
    <section class="ha-page" aria-labelledby="academy-page-title">
      @if (activeLesson(); as lesson) {
        <!-- FOCUSED DISTRACTION-FREE READER VIEW -->
        <div class="ha-reader">
          <div class="ha-reader-nav">
            <button type="button" class="ha-back-btn" (click)="closeLesson()">
              &larr; All guides
            </button>
            <div class="ha-lang-pills" role="group" aria-label="Guide language">
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'en'" (click)="setLanguage('en')">EN</button>
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'twi'" (click)="setLanguage('twi')">Twi</button>
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'ewe'" (click)="setLanguage('ewe')">Ewe</button>
            </div>
          </div>

          <article class="ha-reader-card">
            <div class="ha-reader-top">
              <span class="ha-kicker">Guide 0{{ lesson.number }} &middot; {{ lesson.duration }} &middot; {{ lesson.audience }}</span>
              @if (language() === 'en') {
                <button type="button" class="ha-listen-btn" (click)="toggleSpeak(lesson)">
                  {{ isSpeaking() ? 'Stop audio' : 'Listen' }}
                </button>
              }
            </div>

            <h1 id="academy-page-title" class="ha-reader-title">{{ lesson.title }}</h1>
            <p class="ha-lead">{{ lesson.summary }}</p>

            @if (language() !== 'en') {
              <div class="ha-local-box">
                <span class="ha-kicker">{{ language() === 'ewe' ? 'Eʋegbe summary' : 'Twi summary' }}</span>
                <p>{{ language() === 'ewe' ? lesson.localGuides.ewe : lesson.localGuides.twi }}</p>
              </div>
            }
          </article>

          <!-- Interactive Tap-to-Check Habits -->
          <section class="ha-reader-card" aria-label="Family safety habits">
            <span class="ha-kicker">Tap to check off your family habits</span>
            <div class="ha-habit-list">
              @for (point of lesson.checklist; track point; let hIdx = $index) {
                <button
                  type="button"
                  class="ha-habit-btn"
                  [class.is-checked]="isHabitChecked(lesson.id, hIdx)"
                  (click)="toggleHabit(lesson.id, hIdx)"
                >
                  <span class="ha-habit-dot" aria-hidden="true">{{ isHabitChecked(lesson.id, hIdx) ? '✓' : '' }}</span>
                  <span>{{ point }}</span>
                </button>
              }
            </div>
          </section>

          <!-- 1-Question Scenario Check -->
          <section class="ha-quiz-card" aria-label="Scenario check">
            <span class="ha-kicker">What would you do?</span>
            <p class="ha-quiz-q">{{ lesson.quiz.question }}</p>
            <div class="ha-quiz-opts">
              @for (opt of lesson.quiz.options; track opt; let idx = $index) {
                <button
                  type="button"
                  class="ha-quiz-btn"
                  [class.is-correct]="selectedChoice(lesson.id) === idx && idx === lesson.quiz.correctIndex"
                  [class.is-wrong]="selectedChoice(lesson.id) === idx && idx !== lesson.quiz.correctIndex"
                  (click)="answerQuiz(lesson, idx)"
                >
                  {{ opt }}
                </button>
              }
            </div>
            @if (selectedChoice(lesson.id) !== null) {
              <p class="ha-feedback" role="status">
                <strong>{{ selectedChoice(lesson.id) === lesson.quiz.correctIndex ? '✓ Great instinct:' : 'Helpful tip:' }}</strong>
                {{ lesson.quiz.explanation }}
              </p>
            }
          </section>

          <div class="ha-reader-actions">
            <a
              class="ha-btn ha-btn--outline"
              [href]="buildWhatsAppLessonUrl(lesson)"
              target="_blank"
              rel="noopener noreferrer"
            >
              Share guide on WhatsApp &nearr;
            </a>
            <button type="button" class="ha-btn ha-btn--primary" (click)="openNextLesson(lesson.id)">
              Next guide &rarr;
            </button>
          </div>
        </div>
      } @else {
        <!-- ILLUSTRATED GUIDE DIRECTORY VIEW -->
        <header class="ha-header">
          <p class="ha-eyebrow">Family medicine literacy &middot; English &middot; Twi &middot; Eʋegbe</p>
          <h1 id="academy-page-title" class="ha-title">SafeMeds Health Academy</h1>
          <p class="ha-lead">
            Short, calm medicine-safety guides for heart patients, older adults, and family caregivers across Ghana.
          </p>
        </header>

        <div class="ha-control-card">
          <div class="ha-control-top">
            <span class="ha-control-label">Guide language</span>
            <div class="ha-lang-pills" role="group" aria-label="Select guide language">
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'en'" (click)="setLanguage('en')">English</button>
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'twi'" (click)="setLanguage('twi')">+ Twi</button>
              <button type="button" class="ha-lang-btn" [class.is-selected]="language() === 'ewe'" (click)="setLanguage('ewe')">+ Eʋegbe</button>
            </div>
          </div>

          <div class="ha-prog-wrap" aria-live="polite">
            <div class="ha-prog-row">
              <span>Your family safety progress</span>
              <strong>{{ safemeds.academyCorrectCount() }} / {{ totalLessons() }} done</strong>
            </div>
            <div class="ha-prog-track" aria-hidden="true">
              <div class="ha-prog-fill" [style.width.%]="progressPercent()"></div>
            </div>
          </div>
        </div>

        <!-- 10-Second Visual Shop Cheat Sheet -->
        <section class="ha-cheatsheet" aria-label="10-second pharmacy shop cheat sheet">
          <span class="ha-cheatsheet-kicker">10-Second Shop Cheat Sheet</span>
          <div class="ha-cheat-grid">
            <div class="ha-cheat-tile">
              <strong>FDA/SD</strong>
              <span>Orthodox drugs</span>
            </div>
            <div class="ha-cheat-tile">
              <strong>FDA/HD</strong>
              <span>Herbal drugs</span>
            </div>
            <div class="ha-cheat-tile">
              <strong>Seal + EXP</strong>
              <span>Intact &amp; valid</span>
            </div>
          </div>
        </section>

        @if (safemeds.academy(); as ac) {
          <div class="ha-guide-list">
            @for (lesson of ac.lessons; track lesson.id; let idx = $index) {
              <button
                type="button"
                class="ha-guide-row"
                [class.is-done]="isLessonDone(lesson.id)"
                (click)="openLesson(lesson.id)"
              >
                <span class="ha-guide-icon" aria-hidden="true">
                  @if (idx % 4 === 0) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 20s-7-4.3-7-9.5A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7 2.9C19 15.7 12 20 12 20Z" />
                      <path d="M7.5 12.5h2.5l1.2-2.5 1.8 4.5 1.2-2h2.3" stroke="var(--mint-accent, #22C58B)" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  } @else if (idx % 4 === 1) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="M16 16l4 4" stroke-linecap="round" />
                      <path d="M8.5 11l1.8 1.8L13.8 9" stroke="var(--mint-accent, #22C58B)" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  } @else if (idx % 4 === 2) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" stroke="var(--mint-accent, #22C58B)" stroke-linecap="round" />
                    </svg>
                  } @else {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M4 11a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7c0 3.8-3.1 6.8-7 6.8H9.5L5 20.5V15a6.8 6.8 0 0 1-1-4Z" />
                      <path d="M9 11h6M9 14h3.5" stroke="var(--mint-accent, #22C58B)" stroke-linecap="round" />
                    </svg>
                  }
                </span>

                <span class="ha-guide-body">
                  <strong class="ha-guide-title">{{ lesson.title }}</strong>
                  <span class="ha-guide-meta">
                    <span class="ha-audience-pill">{{ lesson.audience }}</span>
                    <span>{{ lesson.duration }}</span>
                    @if (isLessonDone(lesson.id)) {
                      <span class="ha-done-mark">&#10003; Done</span>
                    }
                  </span>
                </span>

                <span class="ha-guide-cta" aria-hidden="true">Read &rarr;</span>
              </button>
            }
          </div>
        }

        <div class="ha-scan-bridge">
          <div>
            <strong>Have a medicine bottle or box in front of you?</strong>
            <span>Snap a photo right now to check Ghana FDA alerts and health risks.</span>
          </div>
          <button type="button" class="ha-btn ha-btn--primary" (click)="safemeds.navigateTo('check')">
            Open camera scanner &rarr;
          </button>
        </div>
      }
    </section>
  `
})
export class HealthAcademyComponent implements OnDestroy {
  readonly safemeds = inject(SafeMedsService);

  readonly language = signal<'en' | 'ewe' | 'twi'>('en');
  readonly activeLessonId = signal<string | null>(null);
  readonly quizAnswers = signal<Record<string, number>>({});
  readonly checkedHabits = signal<Set<string>>(new Set());
  readonly isSpeaking = signal<boolean>(false);

  readonly totalLessons = computed(() => this.safemeds.academy()?.lessons.length ?? 4);

  readonly progressPercent = computed(() => {
    const total = this.totalLessons();
    if (!total) return 0;
    return Math.round((this.safemeds.academyCorrectCount() / total) * 100);
  });

  readonly activeLesson = computed<AcademyLesson | null>(() => {
    const id = this.activeLessonId();
    if (!id) return null;
    return (this.safemeds.academy()?.lessons ?? []).find((l) => l.id === id) || null;
  });

  ngOnDestroy(): void {
    this.stopSpeak();
  }

  setLanguage(lang: 'en' | 'twi' | 'ewe'): void {
    this.stopSpeak();
    this.language.set(lang);
  }

  openLesson(lessonId: string): void {
    this.stopSpeak();
    this.activeLessonId.set(lessonId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  closeLesson(): void {
    this.stopSpeak();
    this.activeLessonId.set(null);
  }

  openNextLesson(currentId: string): void {
    const lessons = this.safemeds.academy()?.lessons ?? [];
    if (lessons.length === 0) return;
    const idx = lessons.findIndex((l) => l.id === currentId);
    const next = lessons[(idx + 1) % lessons.length];
    if (next) this.openLesson(next.id);
  }

  toggleSpeak(lesson: AcademyLesson): void {
    if (this.language() !== 'en') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (this.isSpeaking()) {
      this.stopSpeak();
      return;
    }
    const text = `${lesson.title}. ${lesson.summary}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.92;
    utter.onend = () => this.isSpeaking.set(false);
    utter.onerror = () => this.isSpeaking.set(false);
    this.isSpeaking.set(true);
    window.speechSynthesis.speak(utter);
  }

  stopSpeak(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking.set(false);
  }

  isHabitChecked(lessonId: string, idx: number): boolean {
    return this.checkedHabits().has(`${lessonId}-${idx}`);
  }

  toggleHabit(lessonId: string, idx: number): void {
    const key = `${lessonId}-${idx}`;
    const next = new Set(this.checkedHabits());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.checkedHabits.set(next);
  }

  isLessonDone(lessonId: string): boolean {
    return this.safemeds.completedLessonIds().has(lessonId);
  }

  selectedChoice(lessonId: string): number | null {
    const val = this.quizAnswers()[lessonId];
    return typeof val === 'number' ? val : null;
  }

  answerQuiz(lesson: AcademyLesson, idx: number): void {
    this.quizAnswers.update((curr) => ({ ...curr, [lesson.id]: idx }));
    if (idx === lesson.quiz.correctIndex) {
      this.safemeds.markLessonCompleted(lesson.id);
    }
  }

  buildWhatsAppLessonUrl(lesson: AcademyLesson): string {
    const localNote =
      this.language() === 'twi'
        ? `\n\nTwi: ${lesson.localGuides.twi}`
        : this.language() === 'ewe'
          ? `\n\nEʋegbe: ${lesson.localGuides.ewe}`
          : '';
    const msg = `SafeMeds Africa Health Guide — ${lesson.title}\n\n${lesson.summary}${localNote}\n\nCheck any medicine free at https://safemeds.amplify.app`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }
}
