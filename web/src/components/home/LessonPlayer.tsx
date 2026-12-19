'use client';

import React, { useEffect, useState } from 'react';
import type { CourseLesson, CourseTrack } from './home-courses';
import { InteractiveLab } from './InteractiveLab';
import styles from './Home.module.css';

interface LessonPlayerProps {
  course: CourseTrack;
  lesson: CourseLesson;
  nextLesson: CourseLesson | null;
  onClose: () => void;
  onComplete: (courseId: string, lessonId: string, xp: number) => void;
  onStartLesson: (lesson: CourseLesson) => void;
}

export function LessonPlayer({
  course,
  lesson,
  nextLesson,
  onClose,
  onComplete,
  onStartLesson,
}: LessonPlayerProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    setSelectedId(null);
    setStatus('idle');
    setShowHint(false);
    setFinished(false);
  }, [lesson.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const step = lesson.steps[stepIdx];
  const progressPct = finished ? 100 : Math.round(((stepIdx + (status === 'correct' ? 1 : 0)) / lesson.steps.length) * 100);

  const handleCheck = () => {
    if (!selectedId) return;
    if (selectedId === step.correctChoiceId) {
      setStatus('correct');
    } else {
      setStatus('wrong');
      setShakeTick((t) => t + 1);
    }
  };

  const handleContinue = () => {
    if (stepIdx < lesson.steps.length - 1) {
      setStepIdx((i) => i + 1);
      setSelectedId(null);
      setStatus('idle');
      setShowHint(false);
      return;
    }
    onComplete(course.id, lesson.id, lesson.xp);
    setFinished(true);
  };

  return (
    <div
      className={styles.playerBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-player-title"
      style={{ '--course-accent': course.accent, '--course-accent-soft': course.accentSoft } as React.CSSProperties}
    >
      <div className={styles.playerShell}>
        {/* Top Bar */}
        <header className={styles.playerTop}>
          <button type="button" className={styles.playerClose} onClick={onClose} aria-label="Close lesson">
            ×
          </button>
          <div className={styles.playerProgressTrack} aria-label="Lesson progress">
            <div className={styles.playerProgressFill} style={{ width: `${progressPct}%` }} />
          </div>
          <span className={styles.playerXpBadge}>+{lesson.xp} XP</span>
        </header>

        {!finished ? (
          <div className={styles.playerContent} key={step.id}>
            <div className={styles.playerMeta}>
              <span className={styles.playerCourseTag}>
                {course.icon} {course.title} · {lesson.level}
              </span>
              <span className={styles.playerStepCount}>
                Step {stepIdx + 1} of {lesson.steps.length}
              </span>
            </div>

            <h2 id="lesson-player-title" className={styles.playerTitle}>
              {lesson.title}
            </h2>
            <p className={styles.playerPrompt}>{step.prompt}</p>
            <p className={styles.playerConceptNote}>{step.conceptNote}</p>

            {step.lab && (
              <InteractiveLab
                type={step.lab.type}
                accent={course.accent}
                instruction={step.lab.instruction}
                equationId={step.lab.equationId}
              />
            )}

            <div className={styles.questionCard} key={`${step.id}-${shakeTick}`}>
              <p className={styles.questionText}>{step.question}</p>
              <div className={styles.choiceGrid}>
                {step.choices.map((choice) => {
                  const isSelected = selectedId === choice.id;
                  const isRight = status === 'correct' && choice.id === step.correctChoiceId;
                  const isWrong = status === 'wrong' && isSelected;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={status === 'correct'}
                      onClick={() => {
                        setSelectedId(choice.id);
                        if (status === 'wrong') setStatus('idle');
                      }}
                      className={`${styles.choiceBtn} ${isSelected ? styles.choiceSelected : ''} ${isRight ? styles.choiceCorrect : ''} ${isWrong ? styles.choiceWrong : ''}`}
                    >
                      <span className={styles.choiceLabel}>{choice.label}</span>
                      {choice.detail && <span className={styles.choiceDetail}>{choice.detail}</span>}
                    </button>
                  );
                })}
              </div>

              {showHint && (
                <div className={styles.hintBox}>
                  <strong>Hint:</strong> {step.hint}
                </div>
              )}

              {status === 'wrong' && (
                <div className={styles.feedbackWrong} role="alert">
                  Not quite — try experimenting with the lab or tap <strong>Show hint</strong>.
                </div>
              )}

              {status === 'correct' && (
                <div className={styles.feedbackCorrect} role="status">
                  <strong>Spot on!</strong> {step.explanation}
                </div>
              )}
            </div>

            <footer className={styles.playerFooter}>
              <button
                type="button"
                className={styles.hintToggleBtn}
                onClick={() => setShowHint((h) => !h)}
              >
                {showHint ? 'Hide hint' : 'Show hint'}
              </button>

              {status === 'correct' ? (
                <button type="button" className={styles.tactilePrimary} onClick={handleContinue}>
                  {stepIdx < lesson.steps.length - 1 ? 'Continue →' : 'Finish lesson →'}
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.tactilePrimary}
                  disabled={!selectedId}
                  onClick={handleCheck}
                >
                  Check answer
                </button>
              )}
            </footer>
          </div>
        ) : (
          <div className={styles.celebration}>
            <div className={styles.celebrationOrb} aria-hidden="true">✓</div>
            <h2 id="lesson-player-title" className={styles.celebrationTitle}>
              Lesson mastered!
            </h2>
            <p className={styles.celebrationSub}>
              You completed <strong>{lesson.title}</strong> and kept your learning streak alive.
            </p>
            <div className={styles.celebrationStats}>
              <div className={styles.celebrationStat}>
                <span>+{lesson.xp} XP</span>
                <small>Earned</small>
              </div>
              <div className={styles.celebrationStat}>
                <span>{course.icon}</span>
                <small>{course.title}</small>
              </div>
            </div>
            <div className={styles.celebrationActions}>
              {nextLesson && (
                <button
                  type="button"
                  className={styles.tactilePrimary}
                  onClick={() => onStartLesson(nextLesson)}
                >
                  Next: {nextLesson.title} →
                </button>
              )}
              <button type="button" className={styles.tactileSecondary} onClick={onClose}>
                Back to Home
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
