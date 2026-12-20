import type { CalculationTemplate, TemplateInstance } from '../types';
import { evaluateConditionExpression, evaluateNumericExpression } from './mathParser';

/**
 * Evaluates a fixed parameter assignment against a calculation template:
 * 1. Runs all expressions strictly in order using whitelist math parser.
 * 2. Checks every computed value is finite (no NaN/Infinity).
 * 3. Evaluates all preconditions AFTER intermediate variables are computed.
 */
export function evaluateTemplateForVars(
  template: CalculationTemplate,
  vars: Record<string, number>,
): TemplateInstance | null {
  const env: Record<string, number> = { ...vars };

  for (const [name, expr] of template.expressions) {
    let val: number;
    try {
      val = evaluateNumericExpression(expr, env);
    } catch {
      return null;
    }
    if (!Number.isFinite(val)) {
      return null;
    }
    env[name] = val;
  }

  for (const cond of template.preconditions) {
    let ok = false;
    try {
      ok = evaluateConditionExpression(cond, env);
    } catch {
      return null;
    }
    if (!ok) {
      return null;
    }
  }

  let expected: number;
  try {
    expected = evaluateNumericExpression(template.answer.expression, env);
  } catch {
    return null;
  }
  if (!Number.isFinite(expected)) {
    return null;
  }

  const computed: Record<string, number> = {};
  for (const [name] of template.expressions) {
    computed[name] = env[name];
  }

  return {
    vars: { ...vars },
    computed,
    expected,
    unit: template.answer.unit ?? '',
  };
}

/**
 * Generates a valid randomized parameter instance for a calculation template.
 * Retries up to `maxRandomTrials` random samples; if all fail preconditions,
 * deterministically searches the Cartesian grid so an invalid problem is NEVER generated.
 */
export function instantiateTemplate(
  template: CalculationTemplate,
  rng: () => number = Math.random,
  maxRandomTrials = 150,
): TemplateInstance {
  const varNames = Object.keys(template.variables);

  for (let trial = 0; trial < maxRandomTrials; trial++) {
    const vars: Record<string, number> = {};
    for (const key of varNames) {
      const choices = template.variables[key];
      const idx = Math.floor(rng() * choices.length);
      vars[key] = choices[Math.min(idx, choices.length - 1)];
    }
    const inst = evaluateTemplateForVars(template, vars);
    if (inst) return inst;
  }

  // Deterministic fallback: find first valid combination in Cartesian product
  const fallback = findFirstValidCombination(template, varNames, 0, {});
  if (fallback) {
    return fallback;
  }

  throw new Error(`No valid parameter combination exists for template ${template.id}`);
}

function findFirstValidCombination(
  template: CalculationTemplate,
  varNames: string[],
  depth: number,
  current: Record<string, number>,
): TemplateInstance | null {
  if (depth === varNames.length) {
    return evaluateTemplateForVars(template, current);
  }
  const key = varNames[depth];
  const choices = template.variables[key];
  for (const val of choices) {
    current[key] = val;
    const found = findFirstValidCombination(template, varNames, depth + 1, current);
    if (found) return found;
  }
  return null;
}

/**
 * Fisher-Yates unbiased shuffle (returns a new array, never mutating source data).
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
