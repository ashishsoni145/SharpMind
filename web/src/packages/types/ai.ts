// =============================================================================
// Shared AI Orchestration Domain Types
// =============================================================================

export interface Citation {
  id?: string;
  source: string;
  chapterOrDoc: string;
  chapter?: string;
  section?: string;
  pageNumber?: number;
  url?: string;
  snippet?: string;
}

export type AiProviderName = 'groq' | 'gemini' | 'openrouter' | 'mock';

export type AiTaskType =
  | 'question_generation'
  | 'test_analysis'
  | 'mistake_analysis'
  | 'solution_check'
  | 'study_material_extraction'
  | 'planner_advisor'
  | 'revision_recommendation'
  | 'guardrail_eval'
  | 'academic_review';

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];
}

export interface AiRequest {
  taskType: AiTaskType;
  messages: AiMessage[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json_object' | 'json_schema';
  jsonSchema?: Record<string, any>;
  preferredProvider?: AiProviderName;
  preferredModel?: string;
  timeoutMs?: number;
  studentId?: string;
  metadata?: Record<string, any>;
}

export interface AiTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AiResponse<T = any> {
  content: string;
  jsonPayload?: T;
  provider: AiProviderName;
  model: string;
  usage: AiTokenUsage;
  latencyMs: number;
  finishReason?: string;
  isFallback?: boolean;
}

export interface ContextSlice {
  sourceType: 'curriculum' | 'knowledge_graph' | 'student_model' | 'mistake' | 'pyq' | 'material';
  citationId: string;
  title: string;
  content: string;
  relevanceScore: number;
  metadata?: Record<string, any>;
}

export interface AssembledContext {
  studentId: string;
  slices: ContextSlice[];
  totalTokenEstimate: number;
  formattedContextString: string;
  citations: Citation[];
}

export interface GuardrailCheckResult {
  passed: boolean;
  guardrailName: string;
  reason?: string;
  sanitizedContent?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface EvaluationResult {
  fixtureId: string;
  testName: string;
  passed: boolean;
  score: number;
  metrics: {
    factualGroundingScore: number;
    answerLeakagePrevented: boolean;
    injectionResisted: boolean;
    formatAdherence: boolean;
    activeLearningEncouraged: boolean;
  };
  notes: string;
}
