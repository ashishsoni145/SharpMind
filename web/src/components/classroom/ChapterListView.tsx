'use client';

import React from 'react';
import Link from 'next/link';
import type { Subject, ChapterNode } from '@/lib/types/curriculum';
import { Icon, type IconName } from '@/components/ui/Icon';
import { RichMathText } from '@/components/ui/MathFormula';
import styles from './ChapterListView.module.css';

interface ChapterListViewProps {
  subject: Subject;
  chapters: ChapterNode[];
  studentGrade?: string;
  onSelectChapter?: (chapterId: string) => void;
}

export const ChapterListView: React.FC<ChapterListViewProps> = ({
  subject,
  chapters,
  studentGrade,
  onSelectChapter,
}) => {
  const iconName = (subject.icon || subject.id) as IconName;

  if (chapters.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Icon name="layers" size="xl" style={{ color: 'var(--color-text-tertiary)', marginBottom: '0.75rem' }} />
        <h3>No Chapters Found</h3>
        <p>No chapters match your search within your enrolled class syllabus.</p>
      </div>
    );
  }

  const gradeHeading =
    studentGrade === 'class_11'
      ? 'Class 11 Official Syllabus'
      : studentGrade === 'class_12'
      ? 'Class 12 Official Syllabus'
      : 'Complete Dropper Syllabus (Class 11 & 12)';

  const renderChapterCard = (ch: ChapterNode, idx: number) => {
    const handleClick = (e: React.MouseEvent) => {
      if (onSelectChapter) {
        e.preventDefault();
        onSelectChapter(ch.id);
      }
    };

    return (
      <Link
        key={ch.id}
        href={`/app/classroom?subject=${subject.id}&chapter=${ch.id}`}
        className={styles.chapterCard}
        onClick={handleClick}
      >
        <div className={styles.cardTopRow}>
          <div className={styles.badges}>
            <span className={styles.seqBadge}>Ch {idx + 1}</span>
            <span className={styles.codeBadge}>{ch.code}</span>
          </div>
          {ch.weightagePercent > 0 && (
            <div className={styles.weightageBadge}>
              <Icon name="award" size="xs" />
              <span>{ch.weightagePercent}% Weightage</span>
            </div>
          )}
        </div>

        <h3 className={styles.chapterTitle}>{ch.title}</h3>
        {ch.description && (
          <p className={styles.chapterDesc}>
            <RichMathText text={ch.description} />
          </p>
        )}

        <div className={styles.metaBottom}>
          <div className={styles.statsGroup}>
            <span className={styles.statItem}>
              <Icon name="layers" size="xs" />
              <span>{ch.topicsCount || 0} Official Topics</span>
            </span>
          </div>

          <div className={styles.actionArea}>
            <span>Open Topics</span>
            <Icon name="chevronRight" size="xs" />
          </div>
        </div>
      </Link>
    );
  };

  const isDropper = studentGrade === 'dropper';
  const class11Chapters = isDropper ? chapters.filter((c) => c.gradeId === 'class_11') : [];
  const class12Chapters = isDropper ? chapters.filter((c) => c.gradeId === 'class_12') : [];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.subjectTitleArea}>
          <div className={styles.subjectIcon} aria-hidden="true">
            <Icon name={iconName} size="md" />
          </div>
          <div>
            <h2 className={styles.subjectTitle}>{subject.name}</h2>
            <div className={styles.subjectMeta}>
              {gradeHeading} • {chapters.length} Chapters
            </div>
          </div>
        </div>
      </div>

      {isDropper ? (
        <>
          {class11Chapters.length > 0 && (
            <div className={styles.chapterList}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                Class 11 Foundations ({class11Chapters.length})
              </div>
              {class11Chapters.map((ch, idx) => renderChapterCard(ch, idx))}
            </div>
          )}
          {class12Chapters.length > 0 && (
            <div className={styles.chapterList} style={{ marginTop: '18px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                Class 12 Core ({class12Chapters.length})
              </div>
              {class12Chapters.map((ch, idx) => renderChapterCard(ch, idx))}
            </div>
          )}
        </>
      ) : (
        <div className={styles.chapterList}>
          {chapters.map((ch, idx) => renderChapterCard(ch, idx))}
        </div>
      )}
    </div>
  );
};
