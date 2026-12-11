import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SafeLinkService } from '../../services/safelink.service';
import { AcademyLesson } from '../../models/safelink.model';

@Component({
  selector: 'app-safety-academy',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sl-section-page" aria-labelledby="academy-page-title">
      <header class="sl-section-header">
        <p class="sl-eyebrow">DIGITAL LITERACY · VOLTA REGION PILOT &amp; PUBLIC LEARNING</p>
        <h1 id="academy-page-title" class="sl-page-heading">Safety Academy</h1>
        <p class="sl-page-lead">
          Clear, practical guides written for secondary school students, older adults, and first-time smartphone users. Available in English with Eʋegbe (Ewe) and Twi summaries.
        </p>
      </header>

      <!-- Language & Progress Bar -->
      <div class="sl-academy-bar">
        <div class="sl-seg-row" role="group" aria-label="Select guide language">
          <button
            type="button"
            class="sl-seg-btn"
            [class.is-selected]="language() === 'en'"
            (click)="language.set('en')"
          >
            English
          </button>
          <button
            type="button"
            class="sl-seg-btn"
            [class.is-selected]="language() === 'ewe'"
            (click)="language.set('ewe')"
          >
            English + Eʋegbe (Ewe)
          </button>
          <button
            type="button"
            class="sl-seg-btn"
            [class.is-selected]="language() === 'twi'"
            (click)="language.set('twi')"
          >
            English + Twi
          </button>
        </div>

        <div class="sl-academy-score">
          <strong>{{ safelink.academyCorrectCount() }} / {{ totalLessons() }}</strong>
          <span>checks completed</span>
        </div>
      </div>

      @if (safelink.academy(); as ac) {
        <div class="sl-lessons-grid">
          @for (lesson of ac.lessons; track lesson.id) {
            <article class="sl-lesson-item" [class.is-done]="isLessonDone(lesson.id)">
              <div class="sl-lesson-item__head">
                <div class="sl-lesson-item__meta">
                  <span class="sl-step-index">0{{ lesson.number }}</span>
                  <span>{{ lesson.audience }}</span>
                  <span class="sl-dot-sep" aria-hidden="true">·</span>
                  <span>{{ lesson.duration }}</span>
                  @if (isLessonDone(lesson.id)) {
                    <span class="sl-dot-sep" aria-hidden="true">·</span>
                    <span class="sl-done-mark">Completed</span>
                  }
                </div>
                <button
                  type="button"
                  class="sl-btn sl-btn--outline"
                  (click)="toggleExpand(lesson.id)"
                  [attr.aria-expanded]="expandedId() === lesson.id"
                >
                  {{ expandedId() === lesson.id ? 'Close' : 'Read guide' }}
                </button>
              </div>

              <h2 class="sl-lesson-heading">{{ lesson.title }}</h2>
              <p class="sl-lesson-desc">{{ lesson.summary }}</p>

              @if (language() !== 'en') {
                <div class="sl-local-guide-box">
                  <span class="sl-meta-kicker">
                    {{ language() === 'ewe' ? 'Eʋegbe summary' : 'Twi summary' }}
                  </span>
                  <p>{{ language() === 'ewe' ? lesson.localGuides.ewe : lesson.localGuides.twi }}</p>
                </div>
              }

              @if (expandedId() === lesson.id) {
                <div class="sl-lesson-expanded">
                  <h3>Key steps to stay safe</h3>
                  <ul class="sl-safety-list">
                    @for (point of lesson.checklist; track point) {
                      <li>{{ point }}</li>
                    }
                  </ul>

                  <div class="sl-practice-box">
                    <span class="sl-meta-kicker">Quick scenario check</span>
                    <p class="sl-practice-q">{{ lesson.quiz.question }}</p>

                    <div class="sl-practice-opts">
                      @for (opt of lesson.quiz.options; track opt; let idx = $index) {
                        <button
                          type="button"
                          class="sl-practice-btn"
                          [class.is-correct]="selectedChoice(lesson.id) === idx && idx === lesson.quiz.correctIndex"
                          [class.is-wrong]="selectedChoice(lesson.id) === idx && idx !== lesson.quiz.correctIndex"
                          (click)="answerQuiz(lesson, idx)"
                        >
                          {{ opt }}
                        </button>
                      }
                    </div>

                    @if (selectedChoice(lesson.id) !== null) {
                      <p class="sl-practice-feedback">
                        <strong>
                          {{ selectedChoice(lesson.id) === lesson.quiz.correctIndex ? 'Correct:' : 'Review note:' }}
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

        <!-- Community Education & Workshop Pilot Context -->
        <section class="sl-governance-strip" aria-label="Community education pilot">
          <h2 class="sl-governance-title">{{ ac.fellowshipAlignment.track }}</h2>
          <p class="sl-page-lead">
            Developed to support school workshops and peer educator training in {{ ac.fellowshipAlignment.pilotArea }}.
          </p>
          <ul class="sl-pilot-targets">
            @for (target of ac.fellowshipAlignment.targets; track target) {
              <li>{{ target }}</li>
            }
          </ul>
        </section>
      }
    </section>
  `
})
export class SafetyAcademyComponent {
  readonly safelink = inject(SafeLinkService);

  readonly language = signal<'en' | 'ewe' | 'twi'>('en');
  readonly expandedId = signal<string>('lesson-phishing');
  readonly quizAnswers = signal<Record<string, number>>({});

  readonly totalLessons = computed(() => this.safelink.academy()?.lessons.length ?? 8);

  toggleExpand(lessonId: string): void {
    this.expandedId.update((curr) => (curr === lessonId ? '' : lessonId));
  }

  isLessonDone(lessonId: string): boolean {
    return this.safelink.completedLessonIds().has(lessonId);
  }

  selectedChoice(lessonId: string): number | null {
    const val = this.quizAnswers()[lessonId];
    return typeof val === 'number' ? val : null;
  }

  answerQuiz(lesson: AcademyLesson, idx: number): void {
    this.quizAnswers.update((curr) => ({ ...curr, [lesson.id]: idx }));
    if (idx === lesson.quiz.correctIndex) {
      this.safelink.markLessonCompleted(lesson.id);
    }
  }
}
