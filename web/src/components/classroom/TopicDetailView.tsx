'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type {
  Subject,
  ChapterNode,
  TopicNode,
  CurriculumQuestion,
  CurriculumMaterial,
  FormulaItem,
} from '@/lib/types/curriculum';
import { Icon } from '@/components/ui/Icon';
import { FormulaCard, MathFormula, RichMathText } from '@/components/ui/MathFormula';
import { GlideTabs } from '@/components/ui/interactions';
import { VisualLearningViewer } from '@/components/visual/VisualLearningViewer';
import { apiClient } from '@/lib/api-client';
import {
  BOARD_PYQ_YEARS,
  SIMULATION_GUIDES,
  getCuratedQuestionsForTopic,
  type CuratedQuestion,
  type ExamTrack,
  type QuestionCategory,
} from '@/lib/curriculum/curated-topic-bank';
import styles from './TopicDetailView.module.css';

export type TopicTab = 'notes' | 'formulas' | 'artifacts' | 'questions';

interface TopicDetailViewProps {
  subject: Subject;
  chapter: ChapterNode;
  topic: TopicNode;
  questions: CurriculumQuestion[];
  materials: CurriculumMaterial[];
  examTrack?: ExamTrack;
  onExamTrackChange?: (track: ExamTrack) => void;
  activeTab?: TopicTab;
  onTabChange?: (tab: TopicTab) => void;
}

export const TopicDetailView: React.FC<TopicDetailViewProps> = ({
  subject,
  chapter,
  topic,
  questions,
  examTrack = 'boards',
  onExamTrackChange,
  activeTab = 'notes',
  onTabChange,
}) => {
  // Check whether a real registered interactive 3D simulation exists for this topic
  const primarySimulationId =
    topic.artifacts?.find((a) => a.simulationId)?.simulationId ||
    topic.concepts?.find((c) => c.simulationId)?.simulationId ||
    '';
  const hasVisualArtifact = Boolean(primarySimulationId);

  const safeInitialTab: TopicTab =
    activeTab === 'artifacts' && !hasVisualArtifact ? 'notes' : activeTab;

  const [currentTab, setCurrentTab] = useState<TopicTab>(safeInitialTab);
  const [questionTab, setQuestionTab] = useState<QuestionCategory>('pyq');
  const [openYears, setOpenYears] = useState<Record<number, boolean>>({ 2025: true, 2024: true, 2023: true });
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [dbEvaluations, setDbEvaluations] = useState<
    Record<string, { isCorrect: boolean; explanation?: string; correctOptions?: string[] }>
  >({});

  // Bounce away if deep-linked to artifacts on a topic with no real visual
  useEffect(() => {
    if (activeTab === 'artifacts' && !hasVisualArtifact) {
      setCurrentTab('notes');
      onTabChange?.('notes');
    } else {
      setCurrentTab(activeTab);
    }
  }, [activeTab, hasVisualArtifact, onTabChange]);

  // If user switches to JEE while on NCERT subtab, move smoothly to PYQ
  useEffect(() => {
    if (examTrack === 'jee' && questionTab === 'ncert') {
      setQuestionTab('pyq');
    }
  }, [examTrack, questionTab]);

  const handleTabClick = (tab: TopicTab) => {
    setCurrentTab(tab);
    onTabChange?.(tab);
  };

  const toggleSolution = (id: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleHint = (id: string) => {
    setRevealedHints((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleYear = (year: number) => {
    setOpenYears((prev) => ({ ...prev, [year]: !prev[year] }));
  };

  // Formulas for this topic
  const topicFormulas: FormulaItem[] = useMemo(() => {
    if (topic.formulas && topic.formulas.length > 0) return topic.formulas;
    if (topic.concepts && topic.concepts.length > 0) {
      return topic.concepts.flatMap((c) => c.coreFormulas || []);
    }
    return [];
  }, [topic]);

  // Clean curated + live DB questions (strictly excluding unit-test artifacts)
  const curatedQuestions = useMemo(
    () => getCuratedQuestionsForTopic(topic.id, chapter.id),
    [topic.id, chapter.id]
  );

  const cleanDbQuestions = useMemo(
    () =>
      questions.filter(
        (q) =>
          q.questionText &&
          !q.questionText.startsWith('Unique Test PYQ:') &&
          !q.questionText.includes('V=1789')
      ),
    [questions]
  );

  // Convert clean DB questions into unified CuratedQuestion cards
  const normalizedDbQuestions: CuratedQuestion[] = useMemo(() => {
    return cleanDbQuestions.map((q) => {
      const isBoard = (q.sourceExam || '').toLowerCase().includes('cbse') || (q.sourceExam || '').toLowerCase().includes('board');
      const isJee = (q.sourceExam || '').toLowerCase().includes('jee');
      const track: ExamTrack | 'both' = isBoard ? 'boards' : isJee ? 'jee' : 'both';
      return {
        id: `db-${q.id}`,
        topicId: topic.id,
        category: q.isPyq ? 'pyq' : 'practice',
        track,
        year: q.sourceYear,
        setLabel: q.sourceSession || q.sourceExam || undefined,
        marks: q.marks,
        difficulty:
          q.difficultyLevel === 'hard'
            ? 'advanced'
            : q.difficultyLevel === 'easy'
            ? 'easy'
            : 'moderate',
        questionText: q.questionText,
        options: q.options?.map((o) => ({ key: o.optionKey, text: o.optionText })),
        correctOptionKey: q.options?.find((o) => o.isCorrect)?.optionKey,
        hint: q.hint,
        solutionSteps: q.explanation ? [q.explanation] : [],
        finalAnswer: q.options?.find((o) => o.isCorrect)?.optionKey
          ? `Option (${q.options.find((o) => o.isCorrect)!.optionKey})`
          : 'Refer to verified derivation steps.',
        sourceNote: `${q.sourceExam || 'Verified Bank'}${q.sourceYear ? ` ${q.sourceYear}` : ''}`,
      };
    });
  }, [cleanDbQuestions, topic.id]);

  // Deduplicated pool by normalized prefix
  const allQuestions: CuratedQuestion[] = useMemo(() => {
    const seen = new Set<string>();
    const out: CuratedQuestion[] = [];
    for (const q of [...curatedQuestions, ...normalizedDbQuestions]) {
      const key = `${q.category}-${q.year || 0}-${q.questionText.slice(0, 60).toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
    }
    return out;
  }, [curatedQuestions, normalizedDbQuestions]);

  // Filter by track (Boards vs JEE)
  const pyqPool = useMemo(
    () =>
      allQuestions.filter(
        (q) => q.category === 'pyq' && (q.track === examTrack || q.track === 'both')
      ),
    [allQuestions, examTrack]
  );
  const ncertPool = useMemo(
    () => allQuestions.filter((q) => q.category === 'ncert'),
    [allQuestions]
  );
  const practicePool = useMemo(() => {
    const order = { easy: 0, moderate: 1, advanced: 2 };
    return allQuestions
      .filter((q) => q.category === 'practice')
      .sort((a, b) => order[a.difficulty] - order[b.difficulty]);
  }, [allQuestions]);

  // Group PYQs by year
  const pyqYears = useMemo(() => {
    if (examTrack === 'boards') return [...BOARD_PYQ_YEARS];
    const set = new Set<number>();
    pyqPool.forEach((q) => {
      if (q.year) set.add(q.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [examTrack, pyqPool]);

  const handleOptionSelect = async (q: CuratedQuestion, optionKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [q.id]: optionKey }));
    if (q.id.startsWith('db-')) {
      const realId = q.id.slice(3);
      try {
        const result = await apiClient.questions.validate(realId, {
          selectedOptions: [optionKey],
        });
        setDbEvaluations((prev) => ({
          ...prev,
          [q.id]: {
            isCorrect: result.isCorrect,
            explanation: result.explanation,
            correctOptions: result.correctOptions || [],
          },
        }));
      } catch {
        // Silent fallback if backend unreachable
      }
    }
  };

  const simGuide = primarySimulationId ? SIMULATION_GUIDES[primarySimulationId] : null;

  const notesData = {
    overview:
      topic.notes?.overview ||
      topic.description ||
      `Detailed NCERT study guide for ${topic.title}.`,
    sections:
      topic.notes?.sections && topic.notes.sections.length > 0
        ? topic.notes.sections
        : [
            {
              heading: 'Core Concept Summary',
              paragraphs: [topic.description || `Core principles of ${topic.title}.`],
              keyTakeaways: [],
              examTips: [],
            },
          ],
    commonMisconceptions: topic.notes?.commonMisconceptions,
  };

  const subTabOptions: { id: QuestionCategory; label: string }[] =
    examTrack === 'boards'
      ? [
          { id: 'pyq', label: `PYQ (${pyqPool.length})` },
          { id: 'ncert', label: `NCERT (${ncertPool.length})` },
          { id: 'practice', label: `Practice (${practicePool.length})` },
        ]
      : [
          { id: 'pyq', label: `PYQ (${pyqPool.length})` },
          { id: 'practice', label: `Practice (${practicePool.length})` },
        ];

  const renderQuestionCard = (q: CuratedQuestion, indexLabel: string) => {
    const picked = selectedAnswers[q.id];
    const evalDb = dbEvaluations[q.id];
    const hintOpen = Boolean(revealedHints[q.id]);
    const solOpen = Boolean(revealedSolutions[q.id]);
    const effectiveSteps =
      q.solutionSteps.length > 0
        ? q.solutionSteps
        : evalDb?.explanation
        ? [evalDb.explanation]
        : [];

    return (
      <div key={q.id} className={styles.questionCard}>
        <div className={styles.questionMetaRow}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span className={styles.qNum}>{indexLabel}</span>
            {q.setLabel && <span className={styles.examTag}>{q.setLabel}</span>}
            {q.year && q.category === 'pyq' && (
              <span className={styles.marksBadge}>{q.year}</span>
            )}
            <span
              className={`${styles.diffTag} ${
                q.difficulty === 'easy'
                  ? styles.diffEasy
                  : q.difficulty === 'advanced'
                  ? styles.diffHard
                  : styles.diffModerate
              }`}
            >
              {q.difficulty.toUpperCase()}
            </span>
            {q.marks && <span className={styles.marksBadge}>{q.marks} Marks</span>}
          </div>
          <span style={{ fontSize: '0.72rem', color: 'var(--color-text-tertiary)' }}>
            {q.sourceNote}
          </span>
        </div>

        <div className={styles.questionText}>
          <RichMathText text={q.questionText} />
        </div>

        {q.formulaExpression && (
          <div style={{ margin: '10px 0' }}>
            <MathFormula formula={q.formulaExpression} block />
          </div>
        )}

        {q.options && q.options.length > 0 && (
          <div className={styles.optionsList}>
            {q.options.map((opt) => {
              const isSelected = picked === opt.key;
              const knownCorrect = q.correctOptionKey || evalDb?.correctOptions?.[0];
              const isCorrect =
                (isSelected && Boolean(evalDb?.isCorrect)) ||
                (Boolean(picked) && knownCorrect === opt.key);
              const isWrong =
                isSelected &&
                ((evalDb && !evalDb.isCorrect) ||
                  (!evalDb && Boolean(q.correctOptionKey) && opt.key !== q.correctOptionKey));

              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleOptionSelect(q, opt.key)}
                  className={`${styles.optionItem} ${isCorrect ? styles.optionCorrect : ''} ${
                    isWrong ? styles.optionIncorrect : ''
                  }`}
                >
                  <span className={styles.optionLetter}>{opt.key}</span>
                  <span className={styles.optionText}>
                    <RichMathText text={opt.text} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className={styles.actionRow}>
          {q.hint && (
            <button type="button" className={styles.hintBtn} onClick={() => toggleHint(q.id)}>
              <Icon name="lightbulb" size="xs" />
              <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
            </button>
          )}
          <button type="button" className={styles.solBtn} onClick={() => toggleSolution(q.id)}>
            <Icon name="check" size="xs" />
            <span>{solOpen ? 'Hide step-by-step solution' : 'Show step-by-step solution'}</span>
          </button>
        </div>

        {hintOpen && q.hint && (
          <div className={styles.hintBox}>
            <strong>Hint: </strong>
            <RichMathText text={q.hint} />
          </div>
        )}

        {solOpen && (
          <div className={styles.solutionBox}>
            <div className={styles.solutionHeader}>
              <Icon name="check" size="xs" />
              <span>Step-by-Step Solution</span>
            </div>
            {effectiveSteps.length > 0 ? (
              <ol style={{ margin: '8px 0', paddingLeft: '20px', lineHeight: 1.65 }}>
                {effectiveSteps.map((step, i) => (
                  <li key={i} className={styles.solutionText}>
                    <RichMathText text={step} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.solutionText}>
                Verified derivation steps are being synced from the question bank.
              </p>
            )}
            <div
              style={{
                marginTop: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--color-border)',
                fontWeight: 700,
                fontSize: '0.84rem',
              }}
            >
              Answer: <RichMathText text={q.finalAnswer} />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {/* Topic Hero */}
      <div className={styles.topicHero}>
        <div className={styles.heroTopRow}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className={styles.topicCode}>{topic.code}</span>
            <span className={styles.parentContext}>
              {subject.name} • {chapter.title}
            </span>
          </div>
          <span
            style={{
              fontSize: '0.8125rem',
              color: 'var(--color-text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Icon name="clock" size="xs" />
            <span>Est. {topic.estimatedMinutes || 35} mins</span>
          </span>
        </div>

        <h2 className={styles.topicTitle}>{topic.title}</h2>
        {topic.description && (
          <p className={styles.topicDescription}>
            <RichMathText text={topic.description} />
          </p>
        )}
      </div>

      {/* Tabs: Visual Artifact ONLY shown when a real simulation exists */}
      <nav className={styles.tabsNav} role="tablist" aria-label="Topic Learning Resources">
        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'notes'}
          className={`${styles.tabBtn} ${currentTab === 'notes' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabClick('notes')}
        >
          <Icon name="fileText" size="sm" />
          <span>Detailed Notes</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'formulas'}
          className={`${styles.tabBtn} ${currentTab === 'formulas' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabClick('formulas')}
        >
          <Icon name="sparkles" size="sm" />
          <span>Formula Sheet</span>
          <span className={styles.tabCount}>{topicFormulas.length}</span>
        </button>

        {hasVisualArtifact && (
          <button
            type="button"
            role="tab"
            aria-selected={currentTab === 'artifacts'}
            className={`${styles.tabBtn} ${currentTab === 'artifacts' ? styles.tabBtnActive : ''}`}
            onClick={() => handleTabClick('artifacts')}
          >
            <Icon name="cube" size="sm" />
            <span>Visual Artifact</span>
            <span className={styles.tabCount}>3D</span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'questions'}
          className={`${styles.tabBtn} ${currentTab === 'questions' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabClick('questions')}
        >
          <Icon name="award" size="sm" />
          <span>Exam PYQs & Practice</span>
          <span className={styles.tabCount}>{allQuestions.length}</span>
        </button>
      </nav>

      {/* 1. DETAILED NOTES */}
      {currentTab === 'notes' && (
        <div className={styles.notesContainer} role="tabpanel">
          <div className={styles.notesOverviewCard}>
            <div className={styles.overviewHeader}>
              <Icon name="bookOpen" size="sm" />
              <h3 className={styles.overviewTitle}>Complete Topic Overview</h3>
            </div>
            <p className={styles.overviewText}>
              <RichMathText text={notesData.overview} />
            </p>
          </div>

          {notesData.sections.map((sec, idx) => (
            <div key={idx} className={styles.noteSectionCard}>
              <h4 className={styles.sectionHeading}>
                <span>{idx + 1}.</span>
                <span>{sec.heading}</span>
              </h4>
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className={styles.noteParagraph}>
                  <RichMathText text={p} />
                </p>
              ))}

              {sec.keyTakeaways && sec.keyTakeaways.length > 0 && (
                <div className={styles.takeawaysBox}>
                  <div className={styles.takeawaysTitle}>Key Takeaways</div>
                  <ul className={styles.takeawaysList}>
                    {sec.keyTakeaways.map((item, tIdx) => (
                      <li key={tIdx}>
                        <RichMathText text={item} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sec.examTips && sec.examTips.length > 0 && (
                <div className={styles.examTipsBox}>
                  <div className={styles.examTipsTitle}>Exam Scoring Pointers</div>
                  <ul className={styles.takeawaysList}>
                    {sec.examTips.map((tip, eIdx) => (
                      <li key={eIdx}>
                        <RichMathText text={tip} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}

          {notesData.commonMisconceptions && notesData.commonMisconceptions.length > 0 && (
            <div className={styles.misconceptionsBox}>
              <div className={styles.misconceptionsTitle}>Common Mistakes to Avoid</div>
              <ul className={styles.takeawaysList}>
                {notesData.commonMisconceptions.map((misc, mIdx) => (
                  <li key={mIdx}>
                    <RichMathText text={misc} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 2. FORMULA SHEET */}
      {currentTab === 'formulas' && (
        <div className={styles.formulaSheetContainer} role="tabpanel">
          <div className={styles.formulaSheetHeader}>
            <h3 className={styles.formulaSheetTitle}>
              Formula Sheet ({topicFormulas.length})
            </h3>
            <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              Properly formatted mathematical equations with variable definitions & SI units
            </span>
          </div>

          {topicFormulas.length === 0 ? (
            <div className={styles.noteSectionCard}>
              <h4 className={styles.sectionHeading}>Qualitative / Conceptual Topic</h4>
              <p className={styles.noteParagraph}>
                No standalone numerical equations are registered for this topic yet. Check Detailed Notes for complete definitions and mechanisms.
              </p>
            </div>
          ) : (
            <div className={styles.formulaGrid}>
              {topicFormulas.map((f, idx) => (
                <FormulaCard
                  key={idx}
                  label={f.label}
                  formula={f.formula}
                  description={f.description}
                  variables={f.variables}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. VISUAL ARTIFACT (Rendered ONLY when a real 3D simulation exists) */}
      {currentTab === 'artifacts' && hasVisualArtifact && (
        <div className={styles.artifactsContainer} role="tabpanel">
          <div className={styles.artifactCard}>
            <div className={styles.artifactHeader}>
              <div className={styles.artifactMeta}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 className={styles.artifactTitle}>
                    {simGuide?.title || `Interactive Simulation: ${topic.title}`}
                  </h3>
                  <span className={styles.artifactBadge3D}>Interactive 3D Lab</span>
                </div>
                <p className={styles.artifactDesc}>
                  Rotate, inspect vector directions, and tune parameters live to build intuition for {topic.title}.
                </p>
              </div>
            </div>

            <div className={styles.artifactStageBox}>
              <VisualLearningViewer
                simulationId={primarySimulationId}
                title={topic.title}
                topicTitle={`${chapter.title} • ${topic.title}`}
              />
            </div>

            {simGuide && (
              <div className={styles.noteSectionCard} style={{ marginTop: '16px' }}>
                <h4 className={styles.sectionHeading}>What to Observe in This Simulation</h4>
                <div style={{ marginBottom: '12px' }}>
                  <MathFormula formula={simGuide.keyRelation} block />
                </div>
                <ul className={styles.takeawaysList}>
                  {simGuide.whatToObserve.map((point, i) => (
                    <li key={i}>
                      <RichMathText text={point} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. EXAM PYQs, NCERT & PRACTICE */}
      {currentTab === 'questions' && (
        <div className={styles.tabPanel} role="tabpanel">
          {/* Header Row: Sub-tabs + Boards/JEE selector */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <GlideTabs<QuestionCategory>
              ariaLabel="Question category"
              value={questionTab}
              onChange={setQuestionTab}
              options={subTabOptions}
            />

            {onExamTrackChange && (
              <GlideTabs<ExamTrack>
                ariaLabel="Exam track"
                compact
                value={examTrack}
                onChange={onExamTrackChange}
                options={[
                  { id: 'boards', label: 'Boards' },
                  { id: 'jee', label: 'JEE' },
                ]}
              />
            )}
          </div>

          {/* PYQ View: Collapsible Year Accordions */}
          {questionTab === 'pyq' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pyqYears.length === 0 ? (
                <div className={styles.noteSectionCard}>
                  <p className={styles.noteParagraph} style={{ margin: 0 }}>
                    No verified {examTrack.toUpperCase()} PYQs are indexed for this specific topic yet. We only publish verified authentic questions — check Practice below or explore Electric Charges &amp; Fields for our seeded flagship set.
                  </p>
                </div>
              ) : (
                pyqYears.map((year) => {
                  const yearQs = pyqPool.filter((q) => q.year === year);
                  const isOpen = Boolean(openYears[year]);
                  return (
                    <div
                      key={year}
                      style={{
                        border: '1px solid var(--color-border-hover)',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        background: 'var(--color-bg-tertiary)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleYear(year)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '14px 18px',
                          background: 'transparent',
                          border: 0,
                          color: 'var(--color-text-primary)',
                          font: 'inherit',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span>
                          {examTrack === 'boards' ? `CBSE Board ${year}` : `JEE ${year}`}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                          <span>{yearQs.length} question{yearQs.length === 1 ? '' : 's'}</span>
                          <span>{isOpen ? '▲' : '▼'}</span>
                        </span>
                      </button>

                      {isOpen && (
                        <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {yearQs.length === 0 ? (
                            <p style={{ margin: '4px 2px', fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                              No verified {year} question indexed for this topic yet.
                            </p>
                          ) : (
                            yearQs.map((q, idx) => renderQuestionCard(q, `${year} · Q${idx + 1}`))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* NCERT View (Boards Only) */}
          {questionTab === 'ncert' && examTrack === 'boards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {ncertPool.length === 0 ? (
                <div className={styles.noteSectionCard}>
                  <p className={styles.noteParagraph} style={{ margin: 0 }}>
                    No NCERT exercise solutions are indexed for this specific topic yet. Check the Detailed Notes and Practice tabs while this chapter’s exercise bank is expanded.
                  </p>
                </div>
              ) : (
                ncertPool.map((q, idx) => renderQuestionCard(q, `NCERT ${idx + 1}`))
              )}
            </div>
          )}

          {/* Practice View (Easy → Moderate → Advanced) */}
          {questionTab === 'practice' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {practicePool.length === 0 ? (
                <div className={styles.noteSectionCard}>
                  <p className={styles.noteParagraph} style={{ margin: 0 }}>
                    No topic-specific practice problems indexed for this unit yet.
                  </p>
                </div>
              ) : (
                practicePool.map((q, idx) => renderQuestionCard(q, `Practice ${idx + 1}`))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
