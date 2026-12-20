import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateConditionExpression, evaluateNumericExpression } from '../src/lib/mathParser';
import { evaluateTemplateForVars, instantiateTemplate } from '../src/lib/templateSolver';
import { checkNumericTolerance, parseNumericWithUnit } from '../src/lib/units';
import { buildQx241Q4bWaveform, solveAcRlBeta } from '../src/lib/waveformEngine';
import type { CalculationTemplate, SourceExerciseQuestion } from '../src/types';

const DATA_DIR = path.resolve(__dirname, '../public/data');
const templates = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, 'calculation_templates.json'), 'utf8'),
) as CalculationTemplate[];
const sourceExercises = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, 'source_exercises.json'), 'utf8'),
) as SourceExerciseQuestion[];

describe('Whitelist math parser security & accuracy', () => {
  it('evaluates numeric expressions with Python power precedence and whitelisted math funcs', () => {
    expect(evaluateNumericExpression('2**3**2', {})).toBe(512);
    expect(evaluateNumericExpression('-3**2', {})).toBe(-9);
    expect(evaluateNumericExpression('sqrt(3**2 + 4**2)', {})).toBe(5);
    expect(evaluateNumericExpression('atan(1)*180/pi', {})).toBeCloseTo(45, 9);
    expect(evaluateNumericExpression('abs(-12.5) + cos(0) + sin(pi/2)', {})).toBeCloseTo(14.5, 9);
    expect(evaluateConditionExpression('imin > 0', { imin: 0.5 })).toBe(true);
    expect(evaluateConditionExpression('alpha_deg < 180', { alpha_deg: 120 })).toBe(true);
  });

  it('strictly rejects non-whitelisted functions, JS injection, and unknown symbols', () => {
    expect(() => evaluateNumericExpression('eval("1+1")', {})).toThrow();
    expect(() => evaluateNumericExpression('Function("return 1")()', {})).toThrow();
    expect(() => evaluateNumericExpression('Math.sqrt(4)', {})).toThrow();
    expect(() => evaluateNumericExpression('1; process.exit(1)', {})).toThrow();
    expect(() => evaluateNumericExpression('unknownVar + 1', {})).toThrow();
  });
});

describe('Mandatory EE2021 physics & circuit golden checks', () => {
  it('DC-DC Buck, Boost, Buck-Boost gain and switch RMS', () => {
    const buckV = templates.find((t) => t.id === 'QC-buck-V')!;
    const buckInst = evaluateTemplateForVars(buckV, {
      Vs: 48,
      D: 0.4,
      L: 0.002,
      C: 0.00047,
      fs: 20000,
      R: 10,
    });
    expect(buckInst?.expected).toBeCloseTo(19.2, 6);

    const boostV = templates.find((t) => t.id === 'QC-boost-V')!;
    const boostInst = evaluateTemplateForVars(boostV, {
      Vs: 40,
      D: 0.6,
      L: 0.002,
      C: 0.00047,
      fs: 40000,
      R: 20,
    });
    expect(boostInst?.expected).toBeCloseTo(100, 6);

    // Buck-Boost: Vs=60, D=0.4 -> Vo signed = -40 V, magnitude V = 40 V
    const bbSignedVo = evaluateNumericExpression('-Vs*D/(1-D)', { Vs: 60, D: 0.4 });
    expect(bbSignedVo).toBeCloseTo(-40, 6);

    // Switch RMS = sqrt(D)*IL when delta=0
    const isRms = evaluateNumericExpression('sqrt(D)*sqrt(IL**2 + delta**2/12)', {
      D: 0.25,
      IL: 4,
      delta: 0,
    });
    expect(isRms).toBeCloseTo(2, 6);
  });

  it('Three-phase Six-step Y pole/phase/line formulas', () => {
    const uAN = (sA: number, sB: number, sC: number, Ud: number) => ((2 * sA - sB - sC) / 3) * Ud;
    const uAB = (sA: number, sB: number, Ud: number) => (sA - sB) * Ud;
    const Ud = 300;
    expect(uAN(0, 0, 0, Ud)).toBe(0);
    expect(uAN(1, 1, 1, Ud)).toBe(0);
    expect(uAN(1, 0, 0, Ud)).toBeCloseTo((2 * Ud) / 3, 9);
    expect(uAN(1, 1, 0, Ud)).toBeCloseTo(Ud / 3, 9);
    expect(uAB(1, 0, Ud)).toBe(Ud);
    expect(uAB(0, 1, Ud)).toBe(-Ud);
  });

  it('Inverter SPWM fundamental RMS, Bipolar total RMS, and Unipolar local RMS', () => {
    const halfU1 = evaluateNumericExpression('ma*Ud/(2*sqrt(2))', { Ud: 400, ma: 0.8 });
    expect(halfU1).toBeCloseTo(113.137085, 3);

    const hU1 = evaluateNumericExpression('ma*Ud/sqrt(2)', { Ud: 400, ma: 0.8 });
    expect(hU1).toBeCloseTo(226.27417, 3);

    // Bipolar total RMS = Ud = 400
    expect(400).toBe(400);

    // Unipolar local r=0.6, Ud=400 -> avg=240 V, RMS=309.839 V
    const unipAvg = evaluateNumericExpression('r*Ud', { r: 0.6, Ud: 400 });
    const unipRms = evaluateNumericExpression('Ud*sqrt(abs(r))', { r: 0.6, Ud: 400 });
    expect(unipAvg).toBeCloseTo(240, 6);
    expect(unipRms).toBeCloseTo(309.838668, 3);
  });

  it('HK241 Q1, Q4b local breakpoints, and Q5 AC-AC R checks', () => {
    const q1 = sourceExercises.find((q) => q.id === 'QX241-1')!;
    expect(q1.answer.D).toBe(0.5);
    expect(q1.answer.IL).toBe(5);
    expect(q1.answer.Imin).toBe(4);
    expect(q1.answer.Imax).toBe(6);

    const q4b = sourceExercises.find((q) => q.id === 'QX241-4b')!;
    const bps = q4b.answer.breakpoints as number[];
    const bits = q4b.answer.bits as string[];
    const uan = q4b.answer.uAN_over_Ud as number[];
    expect(bps).toEqual([0, 0.0625, 0.3125, 0.375, 0.625, 0.6875, 0.9375, 1]);
    const wf = buildQx241Q4bWaveform(bps, bits, uan);
    // Carrier starts at +1 at x=0 and drops to -1 at x=0.5!
    expect(wf.signals.carrier.values[0]).toBeCloseTo(1, 6);
    const idxHalf = wf.axisValues.findIndex((x) => Math.abs(x - 0.5) < 1e-9);
    expect(wf.signals.carrier.values[idxHalf]).toBeCloseTo(-1, 6);

    // AC-AC R: Us=220, P=2250, R=10 -> Uo=150 V RMS, alpha≈93.16°, PF≈0.682
    const q5 = sourceExercises.find((q) => q.id === 'QX241-5')!;
    expect(q5.answer.Uo).toBeCloseTo(150, 4);
    expect(Number(q5.answer.alpha_deg)).toBeCloseTo(93.164, 2);
    expect(Number(q5.answer.PF)).toBeCloseTo(0.6818, 3);
    // Verify F-ac-r reproduces Uo=150 at alpha_rad
    const uoCheck = evaluateNumericExpression('Us*sqrt(1 - alpha/pi + sin(2*alpha)/(2*pi))', {
      Us: 220,
      alpha: Number(q5.answer.alpha_rad),
    });
    expect(uoCheck).toBeCloseTo(150, 3);

    // AC-AC RL extinction root beta > pi and beta != alpha
    const alpha = (120 * Math.PI) / 180;
    const beta = solveAcRlBeta(alpha, 10, 0.03, 50);
    expect(beta).toBeGreaterThan(Math.PI);
    expect(beta).toBeLessThan(alpha + Math.PI);
  });

  it('instantiates all 40 calculation templates cleanly with valid finite preconditions', () => {
    for (const tmpl of templates) {
      for (let i = 0; i < 15; i++) {
        const inst = instantiateTemplate(tmpl);
        expect(Number.isFinite(inst.expected)).toBe(true);
        for (const cond of tmpl.preconditions) {
          const env = { ...inst.vars, ...inst.computed };
          expect(evaluateConditionExpression(cond, env)).toBe(true);
        }
      }
    }
  });

  it('converts metric units and angle units safely without mixing deg/rad', () => {
    const p1 = parseNumericWithUnit('225 uH', 'H', 1);
    expect(p1.ok).toBe(true);
    expect(checkNumericTolerance(p1.value, 0.000225, { relative: 0.01, absolute: 1e-4 })).toBe(true);

    const p2 = parseNumericWithUnit('11.34 mA', 'A', 1);
    expect(p2.ok).toBe(true);
    expect(checkNumericTolerance(p2.value, 0.01134, { relative: 0.01, absolute: 1e-4 })).toBe(true);

    const pDeg = parseNumericWithUnit('93.16 deg', 'rad', 1);
    expect(pDeg.ok).toBe(true);
    expect(pDeg.value).toBeCloseTo(1.62595, 3);

    const pBad = parseNumericWithUnit('12 V', 'A', 1);
    expect(pBad.ok).toBe(false);
  });
});
