-- Remove AI Tutor tables and AI Next Action column completely.
-- Preserves public.ai_audit_logs because it is shared by model-router.ts for non-tutor AI tasks.

DROP TABLE IF EXISTS public.tutor_messages CASCADE;
DROP TABLE IF EXISTS public.tutor_sessions CASCADE;

ALTER TABLE public.student_profiles
  DROP COLUMN IF EXISTS next_action;

-- Tighten CHECK constraints to remove deprecated tutor enum values.
-- Pre-checked: 0 rows currently use 'socratic_tutor' or 'tutor_interaction'.
ALTER TABLE public.student_profiles
  DROP CONSTRAINT IF EXISTS student_profiles_learning_style_preference_check;
ALTER TABLE public.student_profiles
  ADD CONSTRAINT student_profiles_learning_style_preference_check
  CHECK (learning_style_preference = ANY (ARRAY['problem_solving_first'::text, 'theory_first'::text, 'visual_diagrams'::text]));

ALTER TABLE public.evidence_logs
  DROP CONSTRAINT IF EXISTS evidence_logs_evidence_type_check;
ALTER TABLE public.evidence_logs
  ADD CONSTRAINT evidence_logs_evidence_type_check
  CHECK (evidence_type = ANY (ARRAY[
    'diagnostic_test'::text,
    'practice_question'::text,
    'assessment_submission'::text,
    'self_assessment'::text,
    'revision_drill'::text,
    'revision_recall'::text,
    'revision_practice'::text,
    'mistake_retry'::text,
    'flashcard_review'::text,
    'formula_review'::text
  ]));
