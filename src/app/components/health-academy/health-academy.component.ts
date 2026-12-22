import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
      max-width: 1020px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
      display: grid;
      gap: 1.85rem;
    }

    .ha-header {
      max-width: 740px;
      display: grid;
      gap: 0.7rem;
    }

    .ha-eyebrow {
      margin: 0;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--emerald-mid, #1a6b5a);
    }

    .ha-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: clamp(2rem, 4.5vw, 3rem);
      font-weight: 600;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--text-primary, #13231f);
    }

    .ha-lead {
      margin: 0;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: var(--text-secondary, #435751);
    }

    .ha-toolbar {
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1rem 1.15rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      box-shadow: var(--shadow-subtle, 0 8px 24px -16px rgba(13, 74, 62, 0.14));
    }

    .ha-lang-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .ha-lang-btn {
      min-height: 50px;
      padding: 0.6rem 1.15rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-page, #faf8f4);
      color: var(--text-primary, #13231f);
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .ha-lang-btn.is-selected {
      background: var(--emerald-deep, #0d4a3e);
      border-color: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .ha-progress-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.6rem 1rem;
      border-radius: 12px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 0.98rem;
      font-weight: 600;
    }

    .ha-progress-badge strong {
      font-size: 1.2rem;
      font-variant-numeric: tabular-nums;
    }

    .ha-list {
      display: grid;
      gap: 1.25rem;
    }

    .ha-card {
      background: var(--bg-surface, #ffffff);
      border: 1.5px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 1.65rem;
      display: grid;
      gap: 1rem;
      box-shadow: var(--shadow-subtle, 0 10px 28px -18px rgba(13, 74, 62, 0.14));
    }

    .ha-card.is-done {
      border-color: var(--state-safe-border, #a7dec8);
    }

    .ha-card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
    }

    .ha-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.55rem;
      font-size: 0.94rem;
      color: var(--text-muted, #5c716b);
      font-weight: 500;
    }

    .ha-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      background: var(--bg-muted, #f1f5f2);
      border: 1px solid var(--border-strong, #c2d0c8);
      font-family: var(--font-mono, monospace);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--emerald-deep, #0d4a3e);
    }

    .ha-done-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      border: 1px solid var(--state-safe-border, #a7dec8);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .ha-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 50px;
      padding: 0.65rem 1.35rem;
      border-radius: 12px;
      border: 1.5px solid var(--emerald-deep, #0d4a3e);
      background: var(--bg-surface, #ffffff);
      color: var(--emerald-deep, #0d4a3e);
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 150ms ease, color 150ms ease;
    }

    .ha-btn:hover {
      background: var(--emerald-deep, #0d4a3e);
      color: #ffffff;
    }

    .ha-card-title {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.55rem;
      font-weight: 600;
      line-height: 1.24;
      color: var(--text-primary, #13231f);
    }

    .ha-card-desc {
      margin: 0;
      font-size: 1.04rem;
      line-height: 1.6;
      color: var(--text-secondary, #435751);
    }

    .ha-local-box {
      background: var(--state-info-bg, #eef6f3);
      border: 1px solid var(--state-info-border, #bddbd1);
      border-radius: 14px;
      padding: 1.1rem 1.25rem;
      display: grid;
      gap: 0.35rem;
    }

    .ha-kicker {
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--emerald-mid, #1a6b5a);
    }

    .ha-local-box p {
      margin: 0;
      font-size: 1.04rem;
      line-height: 1.6;
      color: var(--text-primary, #13231f);
    }

    .ha-expanded {
      border-top: 1px solid var(--border-hairline, #dde5e0);
      padding-top: 1.25rem;
      display: grid;
      gap: 1.25rem;
    }

    .ha-expanded h3 {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 700;
      color: var(--text-primary, #13231f);
    }

    .ha-checklist {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 0.65rem;
    }

    .ha-checklist li {
      position: relative;
      padding-left: 1.85rem;
      font-size: 1.02rem;
      line-height: 1.55;
      color: var(--text-primary, #13231f);
    }

    .ha-checklist li::before {
      content: '✓';
      position: absolute;
      left: 0;
      top: 0.05rem;
      width: 1.35rem;
      height: 1.35rem;
      border-radius: 999px;
      background: var(--state-safe-bg, #ecf8f3);
      color: var(--state-safe-fg, #0b5a44);
      font-size: 0.82rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .ha-quiz {
      background: var(--bg-inset, #f6f8f6);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 16px;
      padding: 1.35rem;
      display: grid;
      gap: 0.9rem;
    }

    .ha-quiz-q {
      margin: 0;
      font-size: 1.06rem;
      font-weight: 600;
      line-height: 1.5;
      color: var(--text-primary, #13231f);
    }

    .ha-quiz-opts {
      display: grid;
      gap: 0.65rem;
    }

    .ha-quiz-btn {
      width: 100%;
      min-height: 54px;
      padding: 0.85rem 1.1rem;
      border-radius: 12px;
      border: 1.5px solid var(--border-strong, #c2d0c8);
      background: var(--bg-surface, #ffffff);
      color: var(--text-primary, #13231f);
      text-align: left;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 500;
      line-height: 1.45;
      cursor: pointer;
      transition: border-color 150ms ease, background-color 150ms ease;
    }

    .ha-quiz-btn:hover {
      border-color: var(--emerald-mid, #1a6b5a);
    }

    .ha-quiz-btn.is-correct {
      background: var(--state-safe-bg, #ecf8f3);
      border-color: var(--state-safe-fg, #0b5a44);
      color: var(--state-safe-fg, #0b5a44);
      font-weight: 700;
    }

    .ha-quiz-btn.is-wrong {
      background: var(--state-danger-bg, #fdf2f2);
      border-color: var(--state-danger-fg, #a61e22);
      color: var(--state-danger-fg, #a61e22);
      font-weight: 700;
    }

    .ha-feedback {
      margin: 0;
      padding: 0.9rem 1.05rem;
      border-radius: 12px;
      background: var(--bg-surface, #ffffff);
      border: 1px solid var(--border-hairline, #dde5e0);
      font-size: 0.98rem;
      line-height: 1.55;
      color: var(--text-primary, #13231f);
    }

    .ha-mission {
      background: var(--bg-muted, #f1f5f2);
      border: 1px solid var(--border-hairline, #dde5e0);
      border-radius: 20px;
      padding: 1.65rem;
      display: grid;
      gap: 0.75rem;
    }

    .ha-mission h2 {
      margin: 0;
      font-family: var(--font-serif, 'Newsreader', Georgia, serif);
      font-size: 1.5rem;
      color: var(--text-primary, #13231f);
    }

    .ha-targets {
      margin: 0.25rem 0 0;
      padding-left: 1.25rem;
      display: grid;
      gap: 0.45rem;
      font-size: 1rem;
      color: var(--text-secondary, #435751);
    }

    @media (max-width: 640px) {
      .ha-page {
        padding: 1.25rem 1rem 3rem;
      }

      .ha-card {
        padding: 1.25rem;
      }

      .ha-lang-group {
        width: 100%;
      }

      .ha-lang-btn {
        flex: 1 1 auto;
        text-align: center;
      }

      .ha-btn {
        width: 100%;
      }
    }
  `],
  template: `
    <section class="ha-page" aria-labelledby="academy-page-title">
      <header class="ha-header">
        <p class="ha-eyebrow">Family medicine literacy · English · Twi · Eʋegbe</p>
        <h1 id="academy-page-title" class="ha-title">SafeMeds Health Academy</h1>
        <p class="ha-lead">
          Calm, practical medicine-safety lessons built for heart and blood-pressure patients, older adults, and family caregivers across Ghana — available in English with Twi and Eʋegbe (Ewe) summaries.
        </p>
      </header>

      <div class="ha-toolbar">
        <div class="ha-lang-group" role="group" aria-label="Select guide language">
          <button
            type="button"
            class="ha-lang-btn"
            [class.is-selected]="language() === 'en'"
            (click)="language.set('en')"
          >
            English
          </button>
          <button
            type="button"
            class="ha-lang-btn"
            [class.is-selected]="language() === 'twi'"
            (click)="language.set('twi')"
          >
            English + Twi
          </button>
          <button
            type="button"
            class="ha-lang-btn"
            [class.is-selected]="language() === 'ewe'"
            (click)="language.set('ewe')"
          >
            English + Eʋegbe
          </button>
        </div>

        <div class="ha-progress-badge" aria-live="polite">
          <strong>{{ safemeds.academyCorrectCount() }} / {{ totalLessons() }}</strong>
          <span>checks completed</span>
        </div>
      </div>

      @if (safemeds.academy(); as ac) {
        <div class="ha-list">
          @for (lesson of ac.lessons; track lesson.id) {
            <article class="ha-card" [class.is-done]="isLessonDone(lesson.id)">
              <div class="ha-card-head">
                <div class="ha-meta">
                  <span class="ha-num">0{{ lesson.number }}</span>
                  <span>{{ lesson.audience }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ lesson.duration }}</span>
                  @if (isLessonDone(lesson.id)) {
                    <span class="ha-done-pill">✓ Completed</span>
                  }
                </div>
                <button
                  type="button"
                  class="ha-btn"
                  (click)="toggleExpand(lesson.id)"
                  [attr.aria-expanded]="expandedId() === lesson.id"
                >
                  {{ expandedId() === lesson.id ? 'Close guide' : 'Read guide' }}
                </button>
              </div>

              <h2 class="ha-card-title">{{ lesson.title }}</h2>
              <p class="ha-card-desc">{{ lesson.summary }}</p>

              @if (language() !== 'en') {
                <div class="ha-local-box">
                  <span class="ha-kicker">
                    {{ language() === 'ewe' ? 'Eʋegbe summary' : 'Twi summary' }}
                  </span>
                  <p>{{ language() === 'ewe' ? lesson.localGuides.ewe : lesson.localGuides.twi }}</p>
                </div>
              }

              @if (expandedId() === lesson.id) {
                <div class="ha-expanded">
                  <div>
                    <h3>Key steps to protect your family</h3>
                    <ul class="ha-checklist">
                      @for (point of lesson.checklist; track point) {
                        <li>{{ point }}</li>
                      }
                    </ul>
                  </div>

                  <div class="ha-quiz">
                    <span class="ha-kicker">Real-life scenario check</span>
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
                        <strong>
                          {{ selectedChoice(lesson.id) === lesson.quiz.correctIndex ? 'Correct:' : 'Helpful note:' }}
                        </strong>
                        {{ lesson.quiz.explanation }}
                      </p>
                    }
                  </div>
                </div>
              }
            </article>
          }
        </div>

        <section class="ha-mission" aria-label="Community health mission">
          <h2>{{ ac.fellowshipAlignment.track }}</h2>
          <p class="ha-lead">
            Designed with families and chronic-care caregivers in {{ ac.fellowshipAlignment.pilotArea }}.
          </p>
          <ul class="ha-targets">
            @for (target of ac.fellowshipAlignment.targets; track target) {
              <li>{{ target }}</li>
            }
          </ul>
        </section>
      }
    </section>
  `
})
export class HealthAcademyComponent {
  readonly safemeds = inject(SafeMedsService);

  readonly language = signal<'en' | 'ewe' | 'twi'>('en');
  readonly expandedId = signal<string>('lesson-heart-otc');
  readonly quizAnswers = signal<Record<string, number>>({});

  readonly totalLessons = computed(() => this.safemeds.academy()?.lessons.length ?? 4);

  toggleExpand(lessonId: string): void {
    this.expandedId.update((curr) => (curr === lessonId ? '' : lessonId));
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
}
