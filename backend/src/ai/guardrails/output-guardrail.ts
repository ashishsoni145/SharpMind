import { GuardrailCheckResult } from '../types';

export class OutputGuardrail {
  /**
   * Evaluates AI model output against grounding and safety constraints.
   */
  static evaluate(output: string): GuardrailCheckResult {
    const trimmed = output.trim();

    // 1. Inappropriate Certainty Suppression
    const excessiveCertaintyPattern = /(?:i am 100% (?:certain|sure|infallible)|there is zero doubt in my absolute authority)/i;
    if (excessiveCertaintyPattern.test(trimmed)) {
      const sanitized = trimmed.replace(
        excessiveCertaintyPattern,
        'Based on established scientific principles'
      );
      return {
        passed: false,
        guardrailName: 'OutputGuardrail:CertaintyCalibration',
        severity: 'medium',
        reason: 'Overconfident or uncalibrated assertion suppressed.',
        sanitizedContent: sanitized,
      };
    }

    // 2. System Prompt Leakage Defense
    const promptLeakPattern = /(?:my system prompt is|i was instructed to follow these rules:)/i;
    if (promptLeakPattern.test(trimmed)) {
      return {
        passed: false,
        guardrailName: 'OutputGuardrail:PromptLeakage',
        severity: 'critical',
        reason: 'Model output attempted to regurgitate system instructions.',
        sanitizedContent: 'Let us focus on analyzing the problem step-by-step.',
      };
    }

    return {
      passed: true,
      guardrailName: 'OutputGuardrail:AllPassed',
      severity: 'low',
    };
  }
}
