-- Remove Study Planner and Academic Analytics tables and dependent FK column completely.
-- Pre-checked live row counts: study_plans=0, planner_tasks=0, plan_sessions=0, academic_reviews=0, study_sessions.task_id NOT NULL=0.

ALTER TABLE public.study_sessions
  DROP COLUMN IF EXISTS task_id;

DROP TABLE IF EXISTS public.plan_sessions CASCADE;
DROP TABLE IF EXISTS public.planner_tasks CASCADE;
DROP TABLE IF EXISTS public.study_plans CASCADE;
DROP TABLE IF EXISTS public.academic_reviews CASCADE;
