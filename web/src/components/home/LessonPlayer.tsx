'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  STEP_KIND_LABELS,
  type CourseLesson,
  type CourseTrack,
  type LabLiveState,
  type LessonStep,
} from './curriculum-types';
import { evaluateLabTarget, evaluateNumericAnswer } from './evaluate-answer';
import { InteractiveLab } from './InteractiveLab';
import { ProgressActionButton, type MorphPhase } from '@/components/ui/interactions';
import { RichMathText } from '@/components/ui/MathFormula';
import styles from './Home.module.css';

export interface PlayerSession {
  mode: 'lesson' | 'review';
  course: CourseTrack;
  lesson: CourseLesson;
  nextLesson: CourseLesson | null;
}

interface LessonPlayerProps {
  session: PlayerSession;
  onClose: () => void;
  onCompleteLesson: (courseId: string, lessonId: string, xp: number, accuracyPct: number) => void;
  onRecordMiss: (courseId: string, lessonId: string, stepId: string) => void;
  onResolveMiss: (stepId: string, xp?: number) => void;
  onStartLesson: (lesson: CourseLesson) => void;
}

export function LessonPlayer({
  session,
  onClose,
  onCompleteLesson,
  onRecordMiss,
  onResolveMiss,
  onStartLesson,
}: LessonPlayerProps) {
  const { course, lesson, nextLesson, mode } = session;
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [numericVal, setNumericVal] = useState('');
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [labState, setLabState] = useState<LabLiveState>({});
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [missedCurrent, setMissedCurrent] = useState(false);
  const [stepOutcomes, setStepOutcomes] = useState<Record<string, 'clean' | 'retried'>>({});
  const [showWorked, setShowWorked] = useState(true);
  const [finished, setFinished] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [checkPhase, setCheckPhase] = useState<MorphPhase>('idle');

  const step: LessonStep = lesson.steps[stepIdx] || lesson.steps[0];

  useEffect(() => {
    setStepIdx(0);
    setSelectedChoiceId(null);
    setNumericVal('');
    setOrderedIds([]);
    setLabState({});
    setStatus('idle');
    setFeedbackMsg(null);
    setHintsShown(0);
    setMissedCurrent(false);
    setStepOutcomes({});
    setShowWorked(true);
    setFinished(false);
  }, [lesson.id, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (finished) return;
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (!inInput && step.answer.type === 'multiple_choice' && status !== 'correct') {
        const num = Number(e.key);
        if (num >= 1 && num <= step.answer.choices.length) {
          setSelectedChoiceId(step.answer.choices[num - 1].id);
          if (status === 'wrong') {
            setStatus('idle');
            setFeedbackMsg(null);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, finished, step, status]);

  const handleLabChange = useCallback((next: LabLiveState) => {
    setLabState(next);
  }, []);

  const labTargetStatus = useMemo(() => {
    if (step.answer.type !== 'lab_target') return null;
    return evaluateLabTarget(step.answer.checkKey, labState);
  }, [step.answer, labState]);

  const resetForNextStep = (nextIdx: number) => {
    setStepIdx(nextIdx);
    setSelectedChoiceId(null);
    setNumericVal('');
    setOrderedIds([]);
    setLabState({});
    setStatus('idle');
    setFeedbackMsg(null);
    setHintsShown(0);
    setMissedCurrent(false);
  };

  const markWrong = (msg: string) => {
    setCheckPhase('idle');
    setStatus('wrong');
    setFeedbackMsg(msg);
    setShakeTick((t) => t + 1);
    if (!missedCurrent) {
      setMissedCurrent(true);
      onRecordMiss(course.id, lesson.id, step.id);
    }
  };

  const markCorrect = () => {
    setCheckPhase('success');
    setStatus('correct');
    setFeedbackMsg(null);
    setStepOutcomes((prev) => ({
      ...prev,
      [step.id]: missedCurrent || hintsShown >= step.hints.length && step.hints.length > 1 ? 'retried' : 'clean',
    }));
    if (mode === 'review') {
      onResolveMiss(step.id, 12);
    }
    window.setTimeout(() => setCheckPhase('idle'), 520);
  };

  const handleCheck = () => {
    if (checkPhase !== 'idle') return;
    setCheckPhase('loading');
    window.setTimeout(() => {
      if (step.answer.type === 'multiple_choice') {
        if (!selectedChoiceId) {
          setCheckPhase('idle');
          return;
        }
        if (selectedChoiceId === step.answer.correctChoiceId) {
          markCorrect();
        } else {
          const picked = step.answer.choices.find((c) => c.id === selectedChoiceId);
          markWrong(
            picked?.feedback ||
              'Not quite — re-read the concept note, experiment with the lab, or unlock a hint.'
          );
        }
        return;
      }

      if (step.answer.type === 'numeric_input') {
        const res = evaluateNumericAnswer(step.answer, numericVal);
        if (res.ok) markCorrect();
        else markWrong(res.message || 'Not quite — check your calculation.');
        return;
      }

      if (step.answer.type === 'lab_target') {
        const evalRes = evaluateLabTarget(step.answer.checkKey, labState);
        if (evalRes.met) markCorrect();
        else markWrong(evalRes.progressText);
        return;
      }

      if (step.answer.type === 'order_steps') {
        if (orderedIds.length !== step.answer.correctOrder.length) {
          setCheckPhase('idle');
          return;
        }
        const isRight = step.answer.correctOrder.every((id, i) => orderedIds[i] === id);
        if (isRight) {
          markCorrect();
        } else {
          markWrong('Close! Check which step logically needs to happen before the next one.');
        }
      }
    }, 240);
  };

  const canCheck =
    (step.answer.type === 'multiple_choice' && Boolean(selectedChoiceId)) ||
    (step.answer.type === 'numeric_input' && numericVal.trim() !== '') ||
    (step.answer.type === 'lab_target' && Boolean(labTargetStatus)) ||
    (step.answer.type === 'order_steps' && orderedIds.length === step.answer.correctOrder.length);

  const firstTryCount = useMemo(
    () => Object.values(stepOutcomes).filter((v) => v === 'clean').length,
    [stepOutcomes]
  );

  const accuracyPct = Math.round((firstTryCount / Math.max(1, lesson.steps.length)) * 100);
  const stars = accuracyPct >= 85 ? 3 : accuracyPct >= 60 ? 2 : 1;

  const handleContinue = () => {
    if (stepIdx < lesson.steps.length - 1) {
      resetForNextStep(stepIdx + 1);
      return;
    }
    if (mode === 'lesson') {
      const finalClean =
        firstTryCount;
      const finalAcc = Math.round((finalClean / Math.max(1, lesson.steps.length)) * 100);
      onCompleteLesson(course.id, lesson.id, lesson.xp, finalAcc);
    }
    setFinished(true);
  };

  const toggleOrderItem = (id: string) => {
    if (status === 'correct') return;
    if (status === 'wrong') {
      setStatus('idle');
      setFeedbackMsg(null);
    }
    setOrderedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const progressPct = finished
    ? 100
    : Math.round(((stepIdx + (status === 'correct' ? 1 : 0)) / lesson.steps.length) * 100);

  return (
    <div
      className={styles.playerBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-player-title"
      style={
        {
          '--course-accent': course.accent,
          '--course-accent-soft': course.accentSoft,
          '--morph-fg': '#090909',
        } as React.CSSProperties
      }
    >
      <div className={styles.playerShell}>
        {/* Sticky Top Progress Bar */}
        <header className={styles.playerTop}>
          <button type="button" className={styles.playerClose} onClick={onClose} aria-label="Close lesson">
            ×
          </button>
          <div className={styles.playerProgressWrap}>
            <div className={styles.playerProgressTrack} aria-label="Lesson progress">
              <div className={styles.playerProgressFill} style={{ width: `${progressPct}%` }} />
            </div>
            <div className={styles.stepDots} aria-hidden="true">
              {lesson.steps.map((s, idx) => {
                const outcome = stepOutcomes[s.id];
                const cls =
                  idx === stepIdx && !finished
                    ? styles.dotActive
                    : outcome === 'clean'
                    ? styles.dotClean
                    : outcome === 'retried'
                    ? styles.dotRetried
                    : '';
                return <span key={s.id} className={`${styles.stepDot} ${cls}`} />;
              })}
            </div>
          </div>
          <span className={styles.playerXpBadge}>
            {mode === 'review' ? 'Review' : `+${lesson.xp} XP`}
          </span>
        </header>

        {!finished ? (
          <div className={styles.playerContent} key={step.id}>
            <div className={styles.playerMeta}>
              <div className={styles.playerMetaLeft}>
                <span className={styles.stepKindPill} data-kind={step.kind}>
                  {STEP_KIND_LABELS[step.kind]}
                </span>
                <span className={styles.playerCourseTag}>
                  {course.icon} {course.title} · {lesson.level}
                </span>
              </div>
              <span className={styles.playerStepCount}>
                Step {stepIdx + 1} of {lesson.steps.length}
              </span>
            </div>

            <h2 id="lesson-player-title" className={styles.playerTitle}>
              {lesson.title}
            </h2>
            <p className={styles.playerPrompt}>
              <RichMathText text={step.prompt} />
            </p>
            <p className={styles.playerConceptNote}>
              <RichMathText text={step.conceptNote} />
            </p>

            {/* Live Interactive Lab */}
            {step.lab && (
              <InteractiveLab
                key={step.id}
                config={step.lab}
                accent={course.accent}
                onStateChange={handleLabChange}
              />
            )}

            {/* Question Surface */}
            <div className={styles.questionCard} key={`${step.id}-${shakeTick}`}>
              <p className={styles.questionText}>
                <RichMathText text={step.question} />
              </p>

              {/* 1. Multiple Choice with per-choice diagnostics */}
              {step.answer.type === 'multiple_choice' && (() => {
                const { choices, correctChoiceId } = step.answer;
                return (
                <div className={styles.choiceGrid}>
                  {choices.map((choice, idx) => {
                    const isSelected = selectedChoiceId === choice.id;
                    const isRight = status === 'correct' && choice.id === correctChoiceId;
                    const isWrong = status === 'wrong' && isSelected;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={status === 'correct'}
                        onClick={() => {
                          setSelectedChoiceId(choice.id);
                          if (status === 'wrong') {
                            setStatus('idle');
                            setFeedbackMsg(null);
                          }
                        }}
                        className={`${styles.choiceBtn} ${isSelected ? styles.choiceSelected : ''} ${isRight ? styles.choiceCorrect : ''} ${isWrong ? styles.choiceWrong : ''}`}
                      >
                        <span className={styles.choiceTopRow}>
                          <span className={styles.choiceKey}>{idx + 1}</span>
                          <span className={styles.choiceLabel}>
                            <RichMathText text={choice.label} />
                          </span>
                        </span>
                        {choice.detail && (
                          <span className={styles.choiceDetail}>
                            <RichMathText text={choice.detail} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                );
              })()}

              {/* 2. Numeric Input */}
              {step.answer.type === 'numeric_input' && (
                <form
                  className={styles.numericRow}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (status !== 'correct' && canCheck) handleCheck();
                    else if (status === 'correct') handleContinue();
                  }}
                >
                  <input
                    type="text"
                    inputMode="decimal"
                    className={`${styles.numericInput} ${status === 'correct' ? styles.inputCorrect : ''} ${status === 'wrong' ? styles.inputWrong : ''}`}
                    value={numericVal}
                    disabled={status === 'correct'}
                    placeholder={step.answer.placeholder || 'Type your answer'}
                    onChange={(e) => {
                      setNumericVal(e.target.value);
                      if (status === 'wrong') {
                        setStatus('idle');
                        setFeedbackMsg(null);
                      }
                    }}
                    aria-label="Numeric answer"
                  />
                  {step.answer.unit && <span className={styles.numericUnit}>{step.answer.unit}</span>}
                </form>
              )}

              {/* 3. Live Lab Target Goal */}
              {step.answer.type === 'lab_target' && labTargetStatus && (
                <div
                  className={`${styles.labGoalBanner} ${labTargetStatus.met ? styles.labGoalMet : ''}`}
                  role="status"
                >
                  <span className={styles.labGoalDot} aria-hidden="true">
                    {labTargetStatus.met ? '✓' : '◎'}
                  </span>
                  <div>
                    <strong>Goal: <RichMathText text={step.answer.goalLabel} /></strong>
                    <p><RichMathText text={labTargetStatus.progressText} /></p>
                  </div>
                </div>
              )}

              {/* 4. Order Steps Sequencing */}
              {step.answer.type === 'order_steps' && (
                <div className={styles.orderList}>
                  <p className={styles.orderHint}>
                    Tap items in order ({orderedIds.length}/{step.answer.items.length} selected)
                  </p>
                  {step.answer.items.map((item) => {
                    const rank = orderedIds.indexOf(item.id);
                    const picked = rank !== -1;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={status === 'correct'}
                        onClick={() => toggleOrderItem(item.id)}
                        className={`${styles.orderItem} ${picked ? styles.orderPicked : ''}`}
                      >
                        <span className={styles.orderBadge}>{picked ? rank + 1 : '·'}</span>
                        <span><RichMathText text={item.label} /></span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Progressive Tiered Hints */}
              {hintsShown > 0 && (
                <div className={styles.hintsStack}>
                  {step.hints.slice(0, hintsShown).map((hint, i) => (
                    <div key={i} className={styles.hintBox}>
                      <strong>Hint {i + 1}:</strong> <RichMathText text={hint} />
                    </div>
                  ))}
                </div>
              )}

              {/* Wrong-Answer Diagnostic Feedback */}
              {status === 'wrong' && feedbackMsg && (
                <div className={styles.feedbackWrong} role="alert">
                  <strong>Not quite.</strong> <RichMathText text={feedbackMsg} />
                </div>
              )}

              {/* Correct Feedback + Worked Derivation */}
              {status === 'correct' && (
                <div className={styles.feedbackCorrect} role="status">
                  <div className={styles.feedbackCorrectHead}>
                    <strong>Exactly right!</strong>
                    {step.formulaNote && (
                      <code className={styles.formulaChip}>
                        <RichMathText text={step.formulaNote} />
                      </code>
                    )}
                  </div>
                  <p>
                    <RichMathText text={step.explanation} />
                  </p>
                  {step.workedSteps && step.workedSteps.length > 0 && (
                    <div className={styles.workedWrap}>
                      <button
                        type="button"
                        className={styles.workedToggle}
                        onClick={() => setShowWorked((v) => !v)}
                      >
                        {showWorked ? 'Hide worked steps ▲' : 'Show worked steps ▼'}
                      </button>
                      {showWorked && (
                        <ol className={styles.workedList}>
                          {step.workedSteps.map((line, i) => (
                            <li key={i}>
                              <RichMathText text={line} />
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <footer className={styles.playerFooter}>
              <div className={styles.footerLeft}>
                {hintsShown < step.hints.length && status !== 'correct' && (
                  <button
                    type="button"
                    className={styles.hintToggleBtn}
                    onClick={() => setHintsShown((h) => Math.min(step.hints.length, h + 1))}
                  >
                    💡 {hintsShown === 0 ? `Show hint (0/${step.hints.length})` : `Next hint (${hintsShown}/${step.hints.length})`}
                  </button>
                )}
              </div>

              {status === 'correct' && checkPhase === 'idle' ? (
                <button type="button" className={styles.tactilePrimary} onClick={handleContinue}>
                  {stepIdx < lesson.steps.length - 1 ? 'Continue →' : mode === 'review' ? 'Finish review →' : 'See summary →'}
                </button>
              ) : (
                <ProgressActionButton
                  phase={checkPhase}
                  disabled={!canCheck}
                  onClick={handleCheck}
                  loadingLabel="Checking answer"
                  successLabel="Correct!"
                >
                  {step.answer.type === 'lab_target' ? 'Verify lab goal' : 'Check answer'}
                </ProgressActionButton>
              )}
            </footer>
          </div>
        ) : (
          /* ---- Mastery & Key Takeaways Celebration ---- */
          <div className={styles.celebration}>
            <div className={styles.starsRow} aria-label={`${stars} out of 3 mastery stars`}>
              {[1, 2, 3].map((n) => (
                <span key={n} className={`${styles.starGlyph} ${n <= stars ? styles.starEarned : ''}`}>
                  ★
                </span>
              ))}
            </div>
            <h2 id="lesson-player-title" className={styles.celebrationTitle}>
              {mode === 'review' ? 'Mistakes cleared!' : 'Concept mastered!'}
            </h2>
            <p className={styles.celebrationSub}>
              {mode === 'review'
                ? 'You reworked your missed questions cleanly and reinforced your understanding.'
                : `You completed ${lesson.title} and kept your daily streak alive.`}
            </p>

            <div className={styles.celebrationStats}>
              <div className={styles.celebrationStat}>
                <span>{accuracyPct}%</span>
                <small>First-try accuracy</small>
              </div>
              <div className={styles.celebrationStat}>
                <span>{firstTryCount}/{lesson.steps.length}</span>
                <small>Clean solves</small>
              </div>
              {mode === 'lesson' && (
                <div className={styles.celebrationStat}>
                  <span>+{lesson.xp + (accuracyPct >= 90 ? Math.round(lesson.xp * 0.2) : 0)}</span>
                  <small>XP earned</small>
                </div>
              )}
            </div>

            {lesson.coreTakeaways.length > 0 && (
              <div className={styles.takeawayBox}>
                <h3>Key Takeaways to Remember</h3>
                <ul>
                  {lesson.coreTakeaways.map((item, i) => (
                    <li key={i}>
                      <RichMathText text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={styles.celebrationActions}>
              {nextLesson && mode === 'lesson' && (
                <button
                  type="button"
                  className={styles.tactilePrimary}
                  onClick={() => onStartLesson(nextLesson)}
                >
                  Next: {nextLesson.title} →
                </button>
              )}
              <button
                type="button"
                className={styles.tactileSecondary}
                onClick={() => {
                  resetForNextStep(0);
                  setStepOutcomes({});
                  setFinished(false);
                }}
              >
                Practice again
              </button>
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
