'use client';

import React, { useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import {
  COURSE_TRACKS,
  DAILY_XP_GOAL,
  DOMAIN_FILTERS,
  getLevelInfo,
  getWeekDays,
  type CourseDomain,
  type CourseLesson,
  type CourseTrack,
} from './home-courses';
import { useLearningProgress } from './use-learning-progress';
import { LessonPlayer } from './LessonPlayer';
import styles from './Home.module.css';

export function HomeExperience() {
  const { user } = useAuth();
  const { progress, todayXp, selectCourse, completeLesson } = useLearningProgress(user?.id);
  const [domain, setDomain] = useState<CourseDomain>('all');
  const [activeLessonState, setActiveLessonState] = useState<{
    course: CourseTrack;
    lesson: CourseLesson;
  } | null>(null);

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

  const openLesson = (course: CourseTrack, lesson: CourseLesson) => {
    selectCourse(course.id);
    setActiveLessonState({ course, lesson });
  };

  const nextInPlayer = useMemo(() => {
    if (!activeLessonState) return null;
    const idx = activeLessonState.course.lessons.findIndex((l) => l.id === activeLessonState.lesson.id);
    return activeLessonState.course.lessons[idx + 1] || null;
  }, [activeLessonState]);

  return (
    <div className={styles.page}>
      {/* Top Greeting + Streak / Continue Hero Grid */}
      <section className={styles.heroGrid} aria-label="Learning momentum">
        {/* Streak & Daily Goal Card */}
        <div className={styles.streakCard}>
          <div className={styles.streakTop}>
            <div>
              <p className={styles.greeting}>Welcome back, {firstName}</p>
              <div className={styles.streakHeadline}>
                <span className={styles.flameOrb} data-active={progress.currentStreak > 0} aria-hidden="true">
                  ▲
                </span>
                <div>
                  <span className={styles.streakCount}>{progress.currentStreak}</span>
                  <span className={styles.streakLabel}>
                    {progress.currentStreak === 1 ? 'day streak' : 'day streak'}
                  </span>
                </div>
              </div>
            </div>

            {/* Animated Daily XP Ring */}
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

          {/* 7-Day Streak Pills */}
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

          <div className={styles.levelStrip}>
            <span className={styles.levelPill}>Lv {levelInfo.level} · {levelInfo.title}</span>
            <span className={styles.xpTotal}>{progress.totalXp} XP total · Best {progress.bestStreak}d</span>
          </div>
        </div>

        {/* Continue Learning Featured Card */}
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

          <p className={styles.continueDesc}>{nextLessonForActiveCourse.summary}</p>

          <div className={styles.continueMeta}>
            <span>
              Next: <strong>{nextLessonForActiveCourse.title}</strong> ({nextLessonForActiveCourse.level})
            </span>
            <span>{activeCoursePct}%</span>
          </div>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${activeCoursePct}%` }} />
          </div>

          <button
            type="button"
            className={styles.tactilePrimary}
            onClick={() => openLesson(activeCourse, nextLessonForActiveCourse)}
          >
            {activeCourseDoneCount > 0 ? 'Continue learning →' : 'Start from scratch →'}
          </button>
        </div>
      </section>

      {/* Active Course Winding Skill Path (Scratch → Mastery) */}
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
            {activeCourseDoneCount} / {activeCourse.lessons.length} mastered
          </span>
        </div>

        <div className={styles.pathTrack}>
          {activeCourse.lessons.map((lesson, idx) => {
            const isDone = completedSet.has(lesson.id);
            const isNext = lesson.id === nextLessonForActiveCourse.id && !isDone;
            const isLocked = idx > 0 && !completedSet.has(activeCourse.lessons[idx - 1].id) && !isDone;
            return (
              <React.Fragment key={lesson.id}>
                <button
                  type="button"
                  onClick={() => openLesson(activeCourse, lesson)}
                  className={`${styles.pathNode} ${isDone ? styles.nodeDone : ''} ${isNext ? styles.nodeNext : ''} ${isLocked ? styles.nodeSoftLocked : ''}`}
                >
                  <span className={styles.nodeCircle} aria-hidden="true">
                    {isDone ? '✓' : idx + 1}
                  </span>
                  <span className={styles.nodeText}>
                    <span className={styles.nodeLevel}>{lesson.level}</span>
                    <span className={styles.nodeTitle}>{lesson.title}</span>
                    <span className={styles.nodeMeta}>
                      {lesson.minutes} min · +{lesson.xp} XP
                    </span>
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
            <span className={styles.sectionEyebrow}>Interactive guided tracks</span>
            <h2 id="explore-courses-heading" className={styles.sectionTitle}>
              Learn by doing
            </h2>
          </div>

          <div className={styles.filterPills} role="tablist" aria-label="Filter topics">
            {DOMAIN_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={domain === f.id}
                className={`${styles.filterPill} ${domain === f.id ? styles.filterActive : ''}`}
                onClick={() => setDomain(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.coursesGrid}>
          {filteredCourses.map((course, index) => {
            const doneCount = course.lessons.filter((l) => completedSet.has(l.id)).length;
            const pct = Math.round((doneCount / course.lessons.length) * 100);
            const nextLesson = course.lessons.find((l) => !completedSet.has(l.id)) || course.lessons[0];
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

                <div className={styles.courseProgressRow}>
                  <span>{course.levelRange}</span>
                  <span>
                    {doneCount}/{course.lessons.length} lessons
                  </span>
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
                    onClick={() => selectCourse(course.id)}
                  >
                    {isSelected ? 'Viewing path' : 'View path'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {activeLessonState && (
        <LessonPlayer
          course={activeLessonState.course}
          lesson={activeLessonState.lesson}
          nextLesson={nextInPlayer}
          onClose={() => setActiveLessonState(null)}
          onComplete={completeLesson}
          onStartLesson={(lesson) =>
            setActiveLessonState({ course: activeLessonState.course, lesson })
          }
        />
      )}
    </div>
  );
}
