'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/auth-context';
import {
  COURSE_TRACKS,
  DAILY_XP_GOAL,
  DOMAIN_FILTERS,
  findStepWithContext,
  getLevelInfo,
  getTrackStats,
  getWeekDays,
  type CourseDomain,
  type CourseLesson,
  type CourseTrack,
} from './courses';
import {
  GlideTabs,
  HoldToConfirmButton,
  MagneticButton,
} from '@/components/ui/interactions';
import { RichMathText } from '@/components/ui/MathFormula';
import { useLearningProgress } from './use-learning-progress';
import { LessonPlayer, type PlayerSession } from './LessonPlayer';
import styles from './Home.module.css';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeExperience() {
  const { user } = useAuth();
  const {
    progress,
    todayXp,
    selectCourse,
    recordStepMiss,
    resolveMissedStep,
    completeLesson,
    resetProgress,
  } = useLearningProgress(user?.id);
  const greetingText = useMemo(() => getTimeGreeting(), []);
  const [domain, setDomain] = useState<CourseDomain>('all');
  const [showConceptSheet, setShowConceptSheet] = useState(false);
  const [session, setSession] = useState<PlayerSession | null>(null);

  const firstName = useMemo(() => {
    const raw = user?.fullName?.trim();
    return raw ? raw.split(/\s+/)[0] : 'Explorer';
  }, [user?.fullName]);

  const activeCourse = useMemo(
    () => COURSE_TRACKS.find((c) => c.id === progress.lastCourseId) || COURSE_TRACKS[0],
    [progress.lastCourseId]
  );

  const completedSet = useMemo(
    () => new Set(progress.completedLessonIds),
    [progress.completedLessonIds]
  );

  const nextLessonForActiveCourse = useMemo(
    () => activeCourse.lessons.find((l) => !completedSet.has(l.id)) || activeCourse.lessons[0],
    [activeCourse, completedSet]
  );

  const filteredCourses = useMemo(
    () => (domain === 'all' ? COURSE_TRACKS : COURSE_TRACKS.filter((c) => c.domain === domain)),
    [domain]
  );

  const levelInfo = useMemo(() => getLevelInfo(progress.totalXp), [progress.totalXp]);
  const weekDays = useMemo(() => getWeekDays(), []);
  const activeDateSet = useMemo(() => new Set(progress.activeDates), [progress.activeDates]);

  const goalPct = Math.min(100, Math.round((todayXp / DAILY_XP_GOAL) * 100));
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - goalPct / 100);

  const activeCourseDoneCount = activeCourse.lessons.filter((l) => completedSet.has(l.id)).length;
  const activeCoursePct = Math.round((activeCourseDoneCount / activeCourse.lessons.length) * 100);
  const activeCourseStats = useMemo(() => getTrackStats(activeCourse), [activeCourse]);

  const activeStarsEarned = activeCourse.lessons.reduce(
    (sum, l) => sum + (progress.lessonMastery[l.id]?.stars ?? 0),
    0
  );
  const activeStarsMax = activeCourse.lessons.length * 3;

  const missedStepContexts = useMemo(
    () =>
      progress.missedSteps
        .map((m) => findStepWithContext(m.stepId))
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [progress.missedSteps]
  );

  const openLesson = (course: CourseTrack, lesson: CourseLesson) => {
    selectCourse(course.id);
    const idx = course.lessons.findIndex((l) => l.id === lesson.id);
    setSession({
      mode: 'lesson',
      course,
      lesson,
      nextLesson: course.lessons[idx + 1] || null,
    });
  };

  const openMistakeReview = () => {
    if (missedStepContexts.length === 0) return;
    const reviewLesson: CourseLesson = {
      id: `review-${Date.now()}`,
      title: 'Mistake Review Session',
      level: 'Core',
      minutes: Math.max(2, missedStepContexts.length * 2),
      xp: missedStepContexts.length * 12,
      summary: 'Targeted practice on concepts you missed earlier.',
      realWorldHook: 'Re-solving tricky ideas from scratch turns errors into permanent intuition.',
      coreTakeaways: ['Every mistake is diagnostic feedback showing exactly which mental model to sharpen.'],
      steps: missedStepContexts.slice(0, 6).map((ctx) => ctx.step),
    };
    setSession({
      mode: 'review',
      course: missedStepContexts[0].course,
      lesson: reviewLesson,
      nextLesson: null,
    });
  };

  const openQuickChallenge = () => {
    const labCandidates = COURSE_TRACKS.flatMap((course) =>
      course.lessons.map((lesson) => ({ course, lesson }))
    ).filter(({ lesson }) => lesson.steps.some((s) => s.answer.type === 'lab_target'));
    const pick =
      labCandidates.find(({ lesson }) => !completedSet.has(lesson.id)) || labCandidates[0];
    if (pick) openLesson(pick.course, pick.lesson);
  };

  return (
    <div className={styles.page}>
      {/* Ecosystem Identity Banner */}
      <div className={styles.ecosystemHeader}>
        <div className={styles.ecosystemPill}>
          <span className={styles.ecoLiveDot} aria-hidden="true" />
          <span>SharpMind Study Ecosystem</span>
        </div>
        <span className={styles.ecosystemMeta}>
          {progress.completedLessonIds.length} lessons completed · {COURSE_TRACKS.length} interactive tracks
        </span>
      </div>

      {/* Top Greeting + Streak / Continue Hero Grid */}
      <section className={styles.heroGrid} aria-label="Learning momentum">
        {/* Streak, Daily XP Goal & Level Card */}
        <div className={styles.streakCard}>
          <div className={styles.streakTop}>
            <div>
              <p className={styles.greeting}>{greetingText}, {firstName}</p>
              <div className={styles.streakHeadline}>
                <span className={styles.flameOrb} data-active={progress.currentStreak > 0} aria-hidden="true">
                  ▲
                </span>
                <div>
                  <span className={styles.streakCount}>{progress.currentStreak}</span>
                  <span className={styles.streakLabel}>day streak</span>
                </div>
              </div>
            </div>

            <div className={styles.goalRingWrap} aria-label={`Daily goal ${todayXp} of ${DAILY_XP_GOAL} XP`}>
              <svg viewBox="0 0 64 64" className={styles.goalRing}>
                <circle cx="32" cy="32" r={ringRadius} className={styles.ringTrack} />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  className={styles.ringFill}
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className={styles.ringCenter}>
                <strong>{todayXp}</strong>
                <span>/{DAILY_XP_GOAL}</span>
              </div>
            </div>
          </div>

          <div className={styles.weekRow} role="list" aria-label="This week activity">
            {weekDays.map((day) => {
              const done = activeDateSet.has(day.key);
              return (
                <div
                  key={day.key}
                  role="listitem"
                  className={`${styles.dayPill} ${done ? styles.dayDone : ''} ${day.isToday ? styles.dayToday : ''}`}
                >
                  <span className={styles.dayDot} aria-hidden="true" />
                  <span className={styles.dayLetter}>{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.levelBlock}>
            <div className={styles.levelStrip}>
              <span className={styles.levelPill}>Lv {levelInfo.level} · {levelInfo.title}</span>
              <span className={styles.xpTotal}>
                {progress.totalXp} / {levelInfo.nextThreshold} XP · Best {progress.bestStreak}d
              </span>
            </div>
            <div className={styles.miniBarTrack}>
              <div className={styles.miniBarFill} style={{ width: `${levelInfo.pct}%` }} />
            </div>
          </div>
        </div>

        {/* Continue Learning Hero Card */}
        <div
          className={styles.continueCard}
          style={
            {
              '--course-accent': activeCourse.accent,
              '--course-accent-soft': activeCourse.accentSoft,
            } as React.CSSProperties
          }
        >
          <div className={styles.continueTop}>
            <span className={styles.continueIcon} aria-hidden="true">
              {activeCourse.icon}
            </span>
            <div>
              <span className={styles.continueEyebrow}>Jump back in</span>
              <h1 className={styles.continueTitle}>{activeCourse.title}</h1>
            </div>
          </div>

          <p className={styles.continueDesc}>
            <RichMathText text={nextLessonForActiveCourse.realWorldHook} />
          </p>

          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}>
              {nextLessonForActiveCourse.steps.length} interactive steps
            </span>
            <span className={styles.heroBadge}>
              {activeCourseStats.labCount} live labs
            </span>
            <span className={styles.heroBadge}>
              ★ {activeStarsEarned}/{activeStarsMax} stars
            </span>
          </div>

          <div className={styles.continueMeta}>
            <span>
              Next: <strong>{nextLessonForActiveCourse.title}</strong> ({nextLessonForActiveCourse.level})
            </span>
            <span>{activeCoursePct}%</span>
          </div>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${activeCoursePct}%` }} />
          </div>

          <div className={styles.heroActions}>
            <MagneticButton strength={0.22}>
              <button
                type="button"
                className={styles.tactilePrimary}
                onClick={() => openLesson(activeCourse, nextLessonForActiveCourse)}
              >
                {activeCourseDoneCount > 0 ? 'Continue learning →' : 'Start from scratch →'}
              </button>
            </MagneticButton>
            <button
              type="button"
              className={styles.tactileSecondary}
              onClick={() => setShowConceptSheet((v) => !v)}
            >
              {showConceptSheet ? 'Hide concept sheet' : 'Concept sheet'}
            </button>
          </div>
        </div>
      </section>

      {/* Study Ecosystem Jump Zone */}
      <section className={styles.ecoGrid} aria-label="Study ecosystem modules">
        <Link href="/app/classroom" className={styles.ecoTile} style={{ '--eco-accent': '#38bdf8' } as React.CSSProperties}>
          <span className={styles.ecoIcon} aria-hidden="true">◈</span>
          <div className={styles.ecoBody}>
            <strong>Classroom Stream</strong>
            <span>Structured chapters & visual concepts</span>
          </div>
          <span className={styles.ecoArrow} aria-hidden="true">→</span>
        </Link>
        <Link href="/app/library" className={styles.ecoTile} style={{ '--eco-accent': '#a78bfa' } as React.CSSProperties}>
          <span className={styles.ecoIcon} aria-hidden="true">▤</span>
          <div className={styles.ecoBody}>
            <strong>Curriculum Library</strong>
            <span>Notes, PDFs & reference materials</span>
          </div>
          <span className={styles.ecoArrow} aria-hidden="true">→</span>
        </Link>
        <Link href="/app/profile" className={styles.ecoTile} style={{ '--eco-accent': '#10b981' } as React.CSSProperties}>
          <span className={styles.ecoIcon} aria-hidden="true">◉</span>
          <div className={styles.ecoBody}>
            <strong>Student Identity</strong>
            <span>Class, board, security & theme</span>
          </div>
          <span className={styles.ecoArrow} aria-hidden="true">→</span>
        </Link>
      </section>

      {/* Practice & Smart Review Bar */}
      <section className={styles.practiceStrip} aria-label="Smart practice">
        <button
          type="button"
          className={`${styles.practiceCard} ${missedStepContexts.length > 0 ? styles.practiceAlert : ''}`}
          onClick={openMistakeReview}
          disabled={missedStepContexts.length === 0}
        >
          <span className={styles.practiceIcon} aria-hidden="true">↺</span>
          <div className={styles.practiceText}>
            <strong>
              {missedStepContexts.length > 0
                ? `Review ${missedStepContexts.length} missed question${missedStepContexts.length === 1 ? '' : 's'}`
                : 'No missed questions queued'}
            </strong>
            <span>
              {missedStepContexts.length > 0
                ? 'Re-solve concepts where you slipped earlier to earn bonus XP.'
                : 'When you miss a step, it appears here automatically for practice.'}
            </span>
          </div>
          {missedStepContexts.length > 0 && <span className={styles.practiceArrow}>Practice →</span>}
        </button>

        <button type="button" className={styles.practiceCard} onClick={openQuickChallenge}>
          <span className={styles.practiceIcon} aria-hidden="true">◎</span>
          <div className={styles.practiceText}>
            <strong>Quick hands-on lab</strong>
            <span>Jump straight into an interactive simulation challenge.</span>
          </div>
          <span className={styles.practiceArrow}>Launch →</span>
        </button>
      </section>

      {/* Optional Track Concept / Formula Sheet */}
      {showConceptSheet && (
        <section
          className={styles.conceptSheet}
          style={{ '--course-accent': activeCourse.accent } as React.CSSProperties}
          aria-label={`${activeCourse.title} concept sheet`}
        >
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>Key formulas & intuition</span>
              <h2 className={styles.sectionTitle}>{activeCourse.title} concept sheet</h2>
            </div>
            <div className={styles.sheetActions}>
              <HoldToConfirmButton
                className={styles.resetHoldBtn}
                onConfirm={() => {
                  resetProgress();
                  setShowConceptSheet(false);
                }}
                durationMs={1000}
                hint="Hold 1s"
              >
                Reset local progress
              </HoldToConfirmButton>
              <button type="button" className={styles.hintToggleBtn} onClick={() => setShowConceptSheet(false)}>
                Close
              </button>
            </div>
          </div>
          <div className={styles.sheetGrid}>
            {activeCourse.lessons.map((l) => (
              <div key={l.id} className={styles.sheetCard}>
                <strong>{l.title}</strong>
                <ul>
                  {l.coreTakeaways.map((t, i) => (
                    <li key={i}>
                      <RichMathText text={t} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Course Skill Path with Mastery Stars */}
      <section
        className={styles.pathSection}
        style={
          {
            '--course-accent': activeCourse.accent,
            '--course-accent-soft': activeCourse.accentSoft,
          } as React.CSSProperties
        }
        aria-labelledby="active-path-heading"
      >
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionEyebrow}>{activeCourse.levelRange}</span>
            <h2 id="active-path-heading" className={styles.sectionTitle}>
              {activeCourse.title} path
            </h2>
          </div>
          <span className={styles.sectionMeta}>
            {activeCourseDoneCount} / {activeCourse.lessons.length} mastered · {activeCourseStats.stepCount} steps
          </span>
        </div>

        <div className={styles.pathTrack}>
          {activeCourse.lessons.map((lesson, idx) => {
            const mastery = progress.lessonMastery[lesson.id];
            const isDone = completedSet.has(lesson.id);
            const isNext = lesson.id === nextLessonForActiveCourse.id && !isDone;
            const isSoftLocked =
              idx > 0 && !completedSet.has(activeCourse.lessons[idx - 1].id) && !isDone;
            return (
              <React.Fragment key={lesson.id}>
                <button
                  type="button"
                  onClick={() => openLesson(activeCourse, lesson)}
                  className={`${styles.pathNode} ${isDone ? styles.nodeDone : ''} ${isNext ? styles.nodeNext : ''} ${isSoftLocked ? styles.nodeSoftLocked : ''}`}
                >
                  <span className={styles.nodeCircle} aria-hidden="true">
                    {isDone ? '✓' : idx + 1}
                  </span>
                  <span className={styles.nodeText}>
                    <span className={styles.nodeLevel}>{lesson.level}</span>
                    <span className={styles.nodeTitle}>{lesson.title}</span>
                    <span className={styles.nodeMeta}>
                      {lesson.steps.length} steps · {lesson.minutes}m · +{lesson.xp} XP
                    </span>
                    {isDone && (
                      <span className={styles.nodeStars} aria-label={`${mastery?.stars ?? 1} out of 3 stars`}>
                        {[1, 2, 3].map((n) => (
                          <span key={n} className={n <= (mastery?.stars ?? 1) ? styles.starMiniOn : styles.starMiniOff}>
                            ★
                          </span>
                        ))}
                        {mastery ? ` ${mastery.bestAccuracy}%` : ''}
                      </span>
                    )}
                  </span>
                </button>
                {idx < activeCourse.lessons.length - 1 && (
                  <div
                    className={`${styles.pathConnector} ${isDone ? styles.connectorDone : ''}`}
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* Explore All Topics */}
      <section className={styles.coursesSection} aria-labelledby="explore-courses-heading">
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionEyebrow}>Predict · Explore · Practice · Master</span>
            <h2 id="explore-courses-heading" className={styles.sectionTitle}>
              Learn by doing
            </h2>
          </div>

          <GlideTabs<CourseDomain>
            ariaLabel="Filter topics"
            options={DOMAIN_FILTERS}
            value={domain}
            onChange={setDomain}
          />
        </div>

        <div className={styles.coursesGrid}>
          {filteredCourses.map((course, index) => {
            const stats = getTrackStats(course);
            const doneCount = course.lessons.filter((l) => completedSet.has(l.id)).length;
            const pct = Math.round((doneCount / course.lessons.length) * 100);
            const nextLesson =
              course.lessons.find((l) => !completedSet.has(l.id)) || course.lessons[0];
            const starsEarned = course.lessons.reduce(
              (sum, l) => sum + (progress.lessonMastery[l.id]?.stars ?? 0),
              0
            );
            const isSelected = course.id === activeCourse.id;
            return (
              <article
                key={course.id}
                className={`${styles.courseCard} ${isSelected ? styles.courseCardSelected : ''}`}
                style={
                  {
                    '--course-accent': course.accent,
                    '--course-accent-soft': course.accentSoft,
                    animationDelay: `${index * 60}ms`,
                  } as React.CSSProperties
                }
              >
                <div className={styles.courseCardTop}>
                  <span className={styles.courseIconBox} aria-hidden="true">
                    {course.icon}
                  </span>
                  <span className={styles.courseDomainTag}>{course.domain}</span>
                </div>

                <h3 className={styles.courseTitle}>{course.title}</h3>
                <p className={styles.courseSubtitle}>{course.subtitle}</p>

                <div className={styles.courseStatLine}>
                  <span>{stats.lessonCount} lessons · {stats.stepCount} steps</span>
                  <span>{stats.labCount} live labs</span>
                </div>

                <div className={styles.courseProgressRow}>
                  <span>★ {starsEarned}/{stats.lessonCount * 3}</span>
                  <span>{doneCount}/{stats.lessonCount} done</span>
                </div>
                <div className={styles.progressTrack}>
                  <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                </div>

                <div className={styles.courseActions}>
                  <button
                    type="button"
                    className={styles.courseStartBtn}
                    onClick={() => openLesson(course, nextLesson)}
                  >
                    {doneCount > 0 ? 'Continue' : 'Start'} →
                  </button>
                  <button
                    type="button"
                    className={styles.coursePathBtn}
                    onClick={() => {
                      selectCourse(course.id);
                      setShowConceptSheet(false);
                    }}
                  >
                    {isSelected ? 'Viewing path' : 'View path'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {session && (
        <LessonPlayer
          session={session}
          onClose={() => setSession(null)}
          onCompleteLesson={completeLesson}
          onRecordMiss={recordStepMiss}
          onResolveMiss={resolveMissedStep}
          onStartLesson={(lesson) => {
            const idx = session.course.lessons.findIndex((l) => l.id === lesson.id);
            setSession({
              mode: 'lesson',
              course: session.course,
              lesson,
              nextLesson: session.course.lessons[idx + 1] || null,
            });
          }}
        />
      )}
    </div>
  );
}
