'use client';

import React from 'react';
import Link from 'next/link';
import type { Subject, ChapterNode, TopicNode } from '@/lib/types/curriculum';
import { Icon } from '@/components/ui/Icon';
import { RichMathText } from '@/components/ui/MathFormula';
import styles from './TopicListView.module.css';

interface TopicListViewProps {
  subject: Subject;
  chapter: ChapterNode;
  topics: TopicNode[];
  onSelectTopic?: (topicId: string) => void;
}

export const TopicListView: React.FC<TopicListViewProps> = ({
  subject,
  chapter,
  topics,
  onSelectTopic,
}) => {
  return (
    <div className={styles.container}>
      {/* Chapter Context Card */}
      <div className={styles.chapterHero}>
        <div className={styles.heroTop}>
          <div className={styles.badges}>
            <span className={styles.codeBadge}>{chapter.code}</span>
            <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              {subject.name}
            </span>
          </div>
          {chapter.weightagePercent > 0 && (
            <div className={styles.weightageBadge}>
              <Icon name="award" size="xs" />
              <span>{chapter.weightagePercent}% Exam Weightage</span>
            </div>
          )}
        </div>

        <h2 className={styles.chapterTitle}>{chapter.title}</h2>
        {chapter.description && (
          <p className={styles.chapterDesc}>
            <RichMathText text={chapter.description} />
          </p>
        )}
      </div>

      {/* Official Topics Hierarchy */}
      <div className={styles.topicListSection}>
        <h3 className={styles.sectionTitle}>
          <Icon name="layers" size="sm" />
          <span>Official Chapter Topics ({topics.length})</span>
        </h3>

        {topics.length === 0 ? (
          <div className={styles.emptyState}>
            <Icon name="fileText" size="xl" style={{ color: 'var(--color-text-tertiary)', marginBottom: '0.75rem' }} />
            <h4>No Topics Found</h4>
            <p>Topics for this chapter will appear here once published.</p>
          </div>
        ) : (
          <div className={styles.topicList}>
            {topics.map((t, idx) => {
              const hasSim = Boolean(
                t.artifacts?.some((a) => a.simulationId) || t.concepts?.some((c) => c.simulationId)
              );
              const formulaCount =
                t.formulas?.length ||
                t.concepts?.reduce((sum, c) => sum + (c.coreFormulas?.length || 0), 0) ||
                0;

              const handleClick = (e: React.MouseEvent) => {
                if (onSelectTopic) {
                  e.preventDefault();
                  onSelectTopic(t.id);
                }
              };

              return (
                <Link
                  key={t.id}
                  href={`/app/classroom?subject=${subject.id}&chapter=${chapter.id}&topic=${t.id}`}
                  className={styles.topicCard}
                  onClick={handleClick}
                >
                  <div className={styles.topicTopRow}>
                    <span className={styles.seqBadge}>Topic {idx + 1}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--color-text-tertiary)' }}>
                      {t.code}
                    </span>
                  </div>

                  <h4 className={styles.topicTitle}>{t.title}</h4>
                  {t.description && (
                    <p className={styles.topicDesc}>
                      <RichMathText text={t.description} />
                    </p>
                  )}

                  <div className={styles.topicBottomRow}>
                    <div className={styles.metaTags}>
                      <span className={styles.metaTag}>
                        <Icon name="clock" size="xs" />
                        <span>{t.estimatedMinutes || 35} min</span>
                      </span>

                      {formulaCount > 0 && (
                        <span className={styles.metaTag}>
                          <Icon name="sparkles" size="xs" />
                          <span>{formulaCount} Formula{formulaCount === 1 ? '' : 's'}</span>
                        </span>
                      )}

                      {hasSim && (
                        <span
                          className={styles.metaTag}
                          style={{
                            borderColor: 'rgba(56, 189, 248, 0.4)',
                            color: '#38bdf8',
                            background: 'rgba(56, 189, 248, 0.1)',
                          }}
                        >
                          <Icon name="cube" size="xs" />
                          <span>3D Visual</span>
                        </span>
                      )}
                    </div>

                    <div className={styles.actionArea}>
                      <span>Study Topic</span>
                      <Icon name="chevronRight" size="xs" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
