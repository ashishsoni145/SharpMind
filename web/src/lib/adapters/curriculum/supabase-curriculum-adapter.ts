import type { CurriculumAdapter } from './curriculum-adapter.interface';
import type {
  Board,
  Grade,
  Subject,
  TargetExam,
  ChapterNode,
  TopicNode,
  CurriculumQuestion,
  CurriculumMaterial,
} from '@/lib/types/curriculum';
import { getSupabaseClient } from '@/lib/supabase/client';
import { StaticCurriculumAdapter } from './static-curriculum-adapter';
import { CANONICAL_TOPICS } from '@/lib/curriculum/fixtures/canonical-curriculum-fixtures';

export class SupabaseCurriculumAdapter implements CurriculumAdapter {
  public readonly name = 'SupabaseCurriculumAdapter';
  private staticFallback = new StaticCurriculumAdapter();

  public async getBoards(): Promise<Board[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getBoards();

    try {
      const { data, error } = await supabase.from('boards').select('id, code, name, description');
      if (error || !data || data.length === 0) return this.staticFallback.getBoards();
      return data as Board[];
    } catch {
      return this.staticFallback.getBoards();
    }
  }

  public async getGrades(): Promise<Grade[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getGrades();

    try {
      const { data, error } = await supabase.from('grades').select('id, code, name').order('ordering');
      if (error || !data || data.length === 0) return this.staticFallback.getGrades();
      return data as Grade[];
    } catch {
      return this.staticFallback.getGrades();
    }
  }

  public async getSubjects(_boardId?: string, _gradeId?: string): Promise<Subject[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getSubjects(_boardId, _gradeId);

    try {
      const { data, error } = await supabase.from('subjects').select('id, code, name, icon, category');
      if (error || !data || data.length === 0) return this.staticFallback.getSubjects(_boardId, _gradeId);
      // Map icons to standard icon names if they contain emojis
      return data.map((sub) => ({
        ...sub,
        icon: sub.id,
      })) as Subject[];
    } catch {
      return this.staticFallback.getSubjects(_boardId, _gradeId);
    }
  }

  public async getTargetExams(_gradeId?: string): Promise<TargetExam[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getTargetExams(_gradeId);

    try {
      const { data, error } = await supabase
        .from('target_exams')
        .select('id, code, name, score_type, score_placeholder, typical_months');
      if (error || !data || data.length === 0) return this.staticFallback.getTargetExams(_gradeId);
      return data.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        scoreType: row.score_type,
        scorePlaceholder: row.score_placeholder,
        typicalMonths: row.typical_months || [],
      })) as TargetExam[];
    } catch {
      return this.staticFallback.getTargetExams(_gradeId);
    }
  }

  public async getAcademicYears(): Promise<string[]> {
    return this.staticFallback.getAcademicYears();
  }

  // Hierarchy Methods
  public async getChapters(subjectId: string, gradeId?: string, boardId?: string): Promise<ChapterNode[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getChapters(subjectId, gradeId, boardId);

    try {
      let query = supabase
        .from('curriculum_nodes')
        .select('*')
        .eq('subject_id', subjectId)
        .eq('node_type', 'chapter')
        .order('sequence_order');

      if (gradeId) {
        query = query.eq('grade_id', gradeId);
      }
      if (boardId) {
        query = query.eq('board_id', boardId);
      }

      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        return this.staticFallback.getChapters(subjectId, gradeId, boardId);
      }

      return data.map((row) => ({
        id: row.id,
        subjectId: row.subject_id,
        gradeId: row.grade_id,
        boardId: row.board_id,
        parentId: row.parent_id,
        nodeType: 'chapter' as const,
        code: row.code || '',
        title: row.title,
        description: row.description || '',
        sequenceOrder: row.sequence_order || 0,
        weightagePercent: Number(row.weightage_percent) || 0,
        topicsCount: (CANONICAL_TOPICS[row.id] || []).length || 3,
        masteryStatus: 'uncalibrated',
        masteryProbability: 0.1,
        retentionPercent: 100,
        readinessScore: 0,
      }));
    } catch {
      return this.staticFallback.getChapters(subjectId, gradeId, boardId);
    }
  }

  public async getChapter(chapterId: string): Promise<ChapterNode | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getChapter(chapterId);

    try {
      const { data, error } = await supabase
        .from('curriculum_nodes')
        .select('*')
        .eq('id', chapterId)
        .eq('node_type', 'chapter')
        .single();

      if (error || !data) return this.staticFallback.getChapter(chapterId);

      return {
        id: data.id,
        subjectId: data.subject_id,
        gradeId: data.grade_id,
        boardId: data.board_id,
        parentId: data.parent_id,
        nodeType: 'chapter' as const,
        code: data.code || '',
        title: data.title,
        description: data.description || '',
        sequenceOrder: data.sequence_order || 0,
        weightagePercent: Number(data.weightage_percent) || 0,
        topicsCount: (CANONICAL_TOPICS[data.id] || []).length || 3,
        masteryStatus: 'uncalibrated',
        masteryProbability: 0.1,
        retentionPercent: 100,
        readinessScore: 0,
      };
    } catch {
      return this.staticFallback.getChapter(chapterId);
    }
  }

  public async getTopics(chapterId: string): Promise<TopicNode[]> {
    // Currently topics are maintained in canonical development fixtures
    return this.staticFallback.getTopics(chapterId);
  }

  public async getTopic(topicId: string): Promise<TopicNode | null> {
    return this.staticFallback.getTopic(topicId);
  }

  public async getQuestionsForNode(nodeId: string): Promise<CurriculumQuestion[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getQuestionsForNode(nodeId);

    try {
      let { data, error } = await supabase
        .from('student_questions')
        .select('*')
        .eq('curriculum_node_id', nodeId);

      // If no direct questions on this node, check if concepts are mapped to this curriculum node
      if ((!data || data.length === 0) && !error) {
        const { data: mappings } = await supabase
          .from('concept_curriculum_mappings')
          .select('concept_id')
          .eq('curriculum_node_id', nodeId);

        if (mappings && mappings.length > 0) {
          const conceptIds = mappings.map((m) => m.concept_id);
          const { data: cData } = await supabase
            .from('student_questions')
            .select('*')
            .in('concept_id', conceptIds);
          data = cData;
        }
      }

      if (error || !data || data.length === 0) {
        return this.staticFallback.getQuestionsForNode(nodeId);
      }

      return data.map((q) => ({
        id: q.id,
        curriculumNodeId: q.curriculum_node_id || nodeId,
        subjectId: q.subject_id,
        conceptId: q.concept_id,
        targetExamId: q.target_exam_id,
        questionText: q.question_text,
        questionType: q.question_type,
        difficultyLevel: q.difficulty_level,
        marks: q.marks ? Number(q.marks) : 4,
        explanation: '', // Zero leakage: explanations delivered strictly post-submission
        hint: '',        // Zero leakage: hints not exposed in initial payload
        sourceExam: q.source_exam,
        sourceYear: q.source_year,
        sourceSession: q.source_session,
        sourcePaperCode: q.source_paper_code,
        isPyq: Boolean(q.is_pyq),
        isImportant: Boolean(q.is_important),
        appearanceFrequency: q.appearance_frequency || 1,
        patternTags: q.pattern_tags || [],
        isVerified: Boolean(q.is_verified),
        options: (q.question_options || []).map((opt: any) => ({
          id: opt.id,
          optionKey: opt.optionKey || opt.option_key,
          optionText: opt.optionText || opt.option_text,
        })),
      }));
    } catch {
      return this.staticFallback.getQuestionsForNode(nodeId);
    }
  }

  public async getPyqs(filters?: {
    subjectId?: string;
    targetExamId?: string;
    isImportant?: boolean;
  }): Promise<CurriculumQuestion[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return this.staticFallback.getPyqs(filters);

    try {
      let query = supabase
        .from('student_questions')
        .select('*')
        .eq('is_pyq', true);

      if (filters?.subjectId) {
        query = query.eq('subject_id', filters.subjectId);
      }
      if (filters?.targetExamId) {
        query = query.eq('target_exam_id', filters.targetExamId);
      }
      if (filters?.isImportant !== undefined) {
        query = query.eq('is_important', filters.isImportant);
      }

      query = query.order('appearance_frequency', { ascending: false }).order('source_year', { ascending: false });

      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        return this.staticFallback.getPyqs(filters);
      }

      return data.map((q) => ({
        id: q.id,
        curriculumNodeId: q.curriculum_node_id || '',
        subjectId: q.subject_id,
        conceptId: q.concept_id,
        targetExamId: q.target_exam_id,
        questionText: q.question_text,
        questionType: q.question_type,
        difficultyLevel: q.difficulty_level,
        marks: q.marks ? Number(q.marks) : 4,
        explanation: '', // Zero leakage: explanations delivered strictly post-submission
        hint: '',        // Zero leakage: hints not exposed in initial payload
        sourceExam: q.source_exam,
        sourceYear: q.source_year,
        sourceSession: q.source_session,
        sourcePaperCode: q.source_paper_code,
        isPyq: Boolean(q.is_pyq),
        isImportant: Boolean(q.is_important),
        appearanceFrequency: q.appearance_frequency || 1,
        patternTags: q.pattern_tags || [],
        isVerified: Boolean(q.is_verified),
        options: (q.question_options || []).map((opt: any) => ({
          id: opt.id,
          optionKey: opt.optionKey || opt.option_key,
          optionText: opt.optionText || opt.option_text,
        })),
      }));
    } catch {
      return this.staticFallback.getPyqs(filters);
    }
  }

  public async getConceptsForNode(nodeId: string): Promise<any[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];

    try {
      const { data, error } = await supabase
        .from('concept_curriculum_mappings')
        .select('concepts(*)')
        .eq('curriculum_node_id', nodeId);

      if (error || !data) return [];
      return data.map((d: any) => d.concepts).filter(Boolean);
    } catch {
      return [];
    }
  }

  public async getMaterialsForNode(nodeId: string): Promise<CurriculumMaterial[]> {
    return this.staticFallback.getMaterialsForNode(nodeId);
  }

  public async getAllMaterials(filters?: {
    subjectId?: string;
    fileType?: string;
    searchQuery?: string;
  }): Promise<CurriculumMaterial[]> {
    const supabase = getSupabaseClient();
    const fallback = await this.staticFallback.getAllMaterials(filters);
    if (!supabase) return fallback;

    try {
      let query = supabase
        .from('materials')
        .select('id, title, source_type, subject_id, grade_id, board_id, curriculum_node_id, file_url, processing_status, summary, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (filters?.subjectId && filters.subjectId !== 'all') {
        query = query.eq('subject_id', filters.subjectId);
      }

      const { data, error } = await query;
      if (error || !data || data.length === 0) return fallback;

      const dbMaterials: CurriculumMaterial[] = data.map((row: any) => ({
        id: row.id,
        curriculumNodeId: row.curriculum_node_id || '',
        subjectId: row.subject_id || 'general',
        title: row.title || 'Untitled Material',
        fileType: row.file_url && /\.(png|jpe?g|webp|gif)$/i.test(row.file_url) ? 'image' : 'pdf',
        fileUrl: row.file_url || undefined,
        downloadUrl: row.file_url || undefined,
        authoritativeSource: row.source_type === 'ncert' ? 'NCERT Official' : 'Student Upload',
        description:
          typeof row.summary?.overview === 'string' && row.summary.overview.trim()
            ? row.summary.overview
            : `${String(row.source_type || 'study_material').replace(/_/g, ' ')} synced from SharpMind library`,
        tags: row.processing_status === 'completed' ? ['Synced', 'Processed'] : ['Synced'],
      }));

      let merged = [...dbMaterials, ...fallback];
      if (filters?.fileType && filters.fileType !== 'all') {
        merged = merged.filter((m) => m.fileType === filters.fileType);
      }
      if (filters?.searchQuery?.trim()) {
        const q = filters.searchQuery.trim().toLowerCase();
        merged = merged.filter(
          (m) => m.title.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)
        );
      }
      return merged;
    } catch {
      return fallback;
    }
  }

  public async getMaterial(materialId: string): Promise<CurriculumMaterial | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('materials')
          .select('id, title, source_type, subject_id, curriculum_node_id, file_url, processing_status, summary')
          .eq('id', materialId)
          .maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            curriculumNodeId: data.curriculum_node_id || '',
            subjectId: data.subject_id || 'general',
            title: data.title || 'Untitled Material',
            fileType: data.file_url && /\.(png|jpe?g|webp|gif)$/i.test(data.file_url) ? 'image' : 'pdf',
            fileUrl: data.file_url || undefined,
            downloadUrl: data.file_url || undefined,
            authoritativeSource: data.source_type === 'ncert' ? 'NCERT Official' : 'Student Upload',
            description:
              typeof data.summary?.overview === 'string' ? data.summary.overview : 'Synced study material',
            tags: data.processing_status === 'completed' ? ['Synced', 'Processed'] : ['Synced'],
          };
        }
      } catch {
        // Fall through to static fixture lookup
      }
    }
    return this.staticFallback.getMaterial(materialId);
  }
}

