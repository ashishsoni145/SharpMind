'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { WorkspaceLoadingSkeleton } from '@/components/workspace/WorkspaceLoadingSkeleton';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/auth/auth-context';
import { settingsAdapter } from '@/lib/adapters/settings';
import { ClassroomBreadcrumbs } from '@/components/classroom/ClassroomBreadcrumbs';
import { ClassroomFilterBar } from '@/components/classroom/ClassroomFilterBar';
import { SubjectCardGrid } from '@/components/classroom/SubjectCardGrid';
import { ChapterListView } from '@/components/classroom/ChapterListView';
import { TopicListView } from '@/components/classroom/TopicListView';
import { TopicDetailView, type TopicTab } from '@/components/classroom/TopicDetailView';
import { curriculumAdapter } from '@/lib/adapters/curriculum';
import type { ExamTrack } from '@/lib/curriculum/curated-topic-bank';
import type {
  Subject,
  ChapterNode,
  TopicNode,
  CurriculumQuestion,
  CurriculumMaterial,
} from '@/lib/types/curriculum';
import styles from './classroom.module.css';

function ClassroomHierarchyContent() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  // Query parameter state for deep linking
  const subjectId = searchParams.get('subject') || '';
  const chapterId = searchParams.get('chapter') || '';
  const topicId = searchParams.get('topic') || '';
  const rawTab = searchParams.get('tab');
  const tabParam: TopicTab =
    rawTab === 'notes' || rawTab === 'formulas' || rawTab === 'artifacts' || rawTab === 'questions'
      ? rawTab
      : 'notes';
  const searchParam = searchParams.get('search') || '';

  // Profile-driven strict class scoping & exam track
  const [studentGrade, setStudentGrade] = useState<string>('class_12');
  const [examTrack, setExamTrack] = useState<ExamTrack>('boards');

  // Local state
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [allChapters, setAllChapters] = useState<ChapterNode[]>([]);
  const [topics, setTopics] = useState<TopicNode[]>([]);
  const [questions, setQuestions] = useState<CurriculumQuestion[]>([]);
  const [materials, setMaterials] = useState<CurriculumMaterial[]>([]);
  const [chapterCounts, setChapterCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(searchParam);

  useEffect(() => {
    setSearchQuery(searchParam);
  }, [searchParam]);

  // Hydrate student's chosen class & exam track strictly from profile
  const userId = user?.id || '';
  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    settingsAdapter
      .getSettings(userId)
      .then((s) => {
        if (!mounted) return;
        const g = s.academicProfile?.grade;
        if (g === 'class_11' || g === 'class_12' || g === 'dropper') {
          setStudentGrade(g);
        }
        const goals = (s.academicProfile as { targetExams?: string[] })?.targetExams || [];
        const hasJee = goals.some((x) => x.toLowerCase().includes('jee'));
        const savedTrack = typeof window !== 'undefined' ? localStorage.getItem('sharpmind_exam_track') : null;
        if (savedTrack === 'jee' || savedTrack === 'boards') {
          setExamTrack(savedTrack);
        } else {
          setExamTrack(hasJee ? 'jee' : 'boards');
        }
      })
      .catch(() => {
        // Keep safe defaults
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  const handleExamTrackChange = (track: ExamTrack) => {
    setExamTrack(track);
    try {
      localStorage.setItem('sharpmind_exam_track', track);
    } catch {
      // Ignore storage error
    }
  };

  // Load subjects and chapter counts strictly scoped to student's class
  useEffect(() => {
    let isMounted = true;
    async function loadInitialData() {
      setIsLoading(true);
      setError(null);
      try {
        const subs = await curriculumAdapter.getSubjects();
        if (!isMounted) return;
        setSubjects(subs);

        const counts: Record<string, number> = {};
        for (const sub of subs) {
          const chs = await curriculumAdapter.getChapters(sub.id);
          counts[sub.id] =
            studentGrade === 'dropper'
              ? chs.length
              : chs.filter((c) => c.gradeId === studentGrade).length;
        }
        if (!isMounted) return;
        setChapterCounts(counts);
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load classroom subjects:', err);
        setError('Failed to load curriculum taxonomy. Please try again.');
        showToast('Failed to load curriculum taxonomy. Please try again.', 'error', {
          label: 'Retry',
          onClick: () => window.location.reload(),
        });
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, [studentGrade, showToast]);

  // Load chapters for selected subject
  useEffect(() => {
    if (!subjectId) {
      setAllChapters([]);
      return;
    }
    let isMounted = true;
    curriculumAdapter
      .getChapters(subjectId)
      .then((chs) => {
        if (isMounted) setAllChapters(chs);
      })
      .catch((err) => {
        console.error('Failed to load chapters for subject:', subjectId, err);
      });
    return () => {
      isMounted = false;
    };
  }, [subjectId]);

  // Load topics, questions, and materials for selected chapter/topic
  useEffect(() => {
    if (!chapterId) {
      setTopics([]);
      setQuestions([]);
      setMaterials([]);
      return;
    }
    let isMounted = true;
    async function loadChapterDetails() {
      try {
        const [topList, qList, matList] = await Promise.all([
          curriculumAdapter.getTopics(chapterId),
          topicId
            ? curriculumAdapter.getQuestionsForNode(topicId).then(async (tQs) => {
                if (tQs.length > 0) return tQs;
                return curriculumAdapter.getQuestionsForNode(chapterId);
              })
            : curriculumAdapter.getQuestionsForNode(chapterId),
          curriculumAdapter.getMaterialsForNode(chapterId),
        ]);
        if (isMounted) {
          setTopics(topList);
          setQuestions(qList);
          setMaterials(matList);
        }
      } catch (err) {
        console.error('Failed to load chapter details:', chapterId, err);
      }
    }
    loadChapterDetails();
    return () => {
      isMounted = false;
    };
  }, [chapterId, topicId]);

  const currentSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) || null,
    [subjects, subjectId]
  );

  const currentChapter = useMemo(
    () => allChapters.find((c) => c.id === chapterId) || null,
    [allChapters, chapterId]
  );

  const currentTopic = useMemo(
    () => topics.find((t) => t.id === topicId) || null,
    [topics, topicId]
  );

  const navigateToSubject = (newSubjectId: string) => {
    router.push(`/app/classroom?subject=${newSubjectId}`);
  };

  const navigateToChapter = (newChapterId: string) => {
    router.push(`/app/classroom?subject=${subjectId}&chapter=${newChapterId}`);
  };

  const navigateToTopic = (newTopicId: string) => {
    router.push(`/app/classroom?subject=${subjectId}&chapter=${chapterId}&topic=${newTopicId}&tab=notes`);
  };

  const handleTabChange = (newTab: TopicTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', newTab);
    router.push(`/app/classroom?${params.toString()}`);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) {
      params.set('search', query.trim());
    } else {
      params.delete('search');
    }
    router.replace(`/app/classroom?${params.toString()}`);
  };

  // Filtered lists — strictly scoped to studentGrade (no All/11/12 toggles!)
  const filteredSubjects = useMemo(() => {
    if (!searchQuery) return subjects;
    const q = searchQuery.toLowerCase();
    return subjects.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [subjects, searchQuery]);

  const filteredChapters = useMemo(() => {
    return allChapters.filter((ch) => {
      if (studentGrade !== 'dropper' && ch.gradeId !== studentGrade) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          ch.title.toLowerCase().includes(q) ||
          ch.code.toLowerCase().includes(q) ||
          ch.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allChapters, studentGrade, searchQuery]);

  const filteredTopics = useMemo(() => {
    if (!searchQuery) return topics;
    const q = searchQuery.toLowerCase();
    return topics.filter(
      (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    );
  }, [topics, searchQuery]);

  const breadcrumbItems = useMemo(() => {
    const items = [];
    if (currentSubject) {
      items.push({
        label: currentSubject.name,
        href: `/app/classroom?subject=${currentSubject.id}`,
        active: !currentChapter,
      });
    }
    if (currentChapter && currentSubject) {
      items.push({
        label: currentChapter.title,
        href: `/app/classroom?subject=${currentSubject.id}&chapter=${currentChapter.id}`,
        active: !currentTopic,
      });
    }
    if (currentTopic) {
      items.push({
        label: currentTopic.title,
        active: true,
      });
    }
    return items;
  }, [currentSubject, currentChapter, currentTopic]);

  const gradeBadgeText =
    studentGrade === 'class_11'
      ? 'Class 11 Syllabus'
      : studentGrade === 'class_12'
      ? 'Class 12 Syllabus'
      : 'Dropper Full Syllabus';

  return (
    <div className={styles.pageContainer}>
      <header className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.pageTitle}>
            <Icon name="classroom" size="lg" />
            <span>Classroom</span>
          </h1>
          <span className={styles.levelIndicator}>{gradeBadgeText}</span>
        </div>
        <p className={styles.pageSubtitle}>
          Official syllabus chapters and topics tailored to your profile class — clean notes, formatted formulas, visuals where needed, and exam practice.
        </p>

        <ClassroomBreadcrumbs items={breadcrumbItems} />
      </header>

      {/* Search bar only — NO All / Class 11 / Class 12 grade selector toggles */}
      {!currentTopic && (
        <ClassroomFilterBar
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          showGradeFilter={false}
          placeholder={
            currentChapter
              ? 'Search official topics in this chapter...'
              : currentSubject
              ? `Search ${currentSubject.name} chapters...`
              : 'Search subjects...'
          }
        />
      )}

      {isLoading && (
        <WorkspaceLoadingSkeleton label="Loading your class syllabus..." contentOnly />
      )}

      {!isLoading && !error && currentSubject && currentChapter && currentTopic && (
        <TopicDetailView
          subject={currentSubject}
          chapter={currentChapter}
          topic={currentTopic}
          questions={questions}
          materials={materials}
          examTrack={examTrack}
          onExamTrackChange={handleExamTrackChange}
          activeTab={tabParam}
          onTabChange={handleTabChange}
        />
      )}

      {!isLoading && !error && currentSubject && currentChapter && !currentTopic && (
        <TopicListView
          subject={currentSubject}
          chapter={currentChapter}
          topics={filteredTopics}
          onSelectTopic={navigateToTopic}
        />
      )}

      {!isLoading && !error && currentSubject && !currentChapter && (
        <ChapterListView
          subject={currentSubject}
          chapters={filteredChapters}
          studentGrade={studentGrade}
          onSelectChapter={navigateToChapter}
        />
      )}

      {!isLoading && !error && !currentSubject && (
        <SubjectCardGrid
          subjects={filteredSubjects}
          chapterCounts={chapterCounts}
          onSelectSubject={navigateToSubject}
        />
      )}
    </div>
  );
}

export default function ClassroomPage() {
  return (
    <Suspense fallback={<WorkspaceLoadingSkeleton label="Opening classroom..." contentOnly />}>
      <ClassroomHierarchyContent />
    </Suspense>
  );
}
