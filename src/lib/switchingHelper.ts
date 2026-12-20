import type { SwitchingStateRecord } from '../types';

export type PhaseSign = 1 | -1; // +1: current leaves pole (i > 0), -1: current enters pole (i < 0)

export interface ResolvedConduction {
  gatedSwitches: string[];
  conductingDevices: string[];
  notes: string[];
}

/**
 * Resolves gated switches (from gate bits) vs ACTUALLY CONDUCTING devices (transistor vs antiparallel diode
 * based on phase/load current direction).
 * Strictly enforces:
 * - Gate bit selects pole voltage; current sign selects switch vs diode.
 * - Diode current is always positive A -> K (magnitude |i|), never called negative diode current.
 */
export function resolveSwitchingConduction(
  state: SwitchingStateRecord,
  phaseSigns: PhaseSign[] = [1, -1, -1],
): ResolvedConduction {
  const gatedSwitches: string[] = [];
  const conductingDevices: string[] = [];
  const notes: string[] = [];

  // Inverter leg states with complementary upper_bits / lower_bits
  if (
    typeof state.gate === 'object' &&
    state.gate !== null &&
    Array.isArray((state.gate as Record<string, unknown>).upper_bits)
  ) {
    const upperBits = (state.gate as Record<string, number[]>).upper_bits;

    const legSpecs: Array<{
      phase: string;
      upperSw: string;
      upperDi: string;
      lowerSw: string;
      lowerDi: string;
    }> =
      state.topology === 'inv_half'
        ? [{ phase: 'A', upperSw: 'S1', upperDi: 'D1', lowerSw: 'S4', lowerDi: 'D4' }]
        : [
            { phase: 'A', upperSw: 'S1', upperDi: 'D1', lowerSw: 'S4', lowerDi: 'D4' },
            { phase: 'B', upperSw: 'S3', upperDi: 'D3', lowerSw: 'S6', lowerDi: 'D6' },
            { phase: 'C', upperSw: 'S5', upperDi: 'D5', lowerSw: 'S2', lowerDi: 'D2' },
          ];

    for (let i = 0; i < Math.min(upperBits.length, legSpecs.length); i++) {
      const bit = upperBits[i];
      const leg = legSpecs[i];
      const sign = phaseSigns[i] ?? 1;

      if (bit === 1) {
        gatedSwitches.push(leg.upperSw);
        if (sign > 0) {
          conductingDevices.push(leg.upperSw);
          notes.push(`Nhánh ${leg.phase} (s=1, i${leg.phase}>0 đi ra cực): khóa ${leg.upperSw} dẫn (i_${leg.upperSw} = |i${leg.phase}|).`);
        } else {
          conductingDevices.push(leg.upperDi);
          notes.push(`Nhánh ${leg.phase} (s=1, i${leg.phase}<0 đi vào cực): diode ${leg.upperDi} dẫn A→K (i_${leg.upperDi} = |i${leg.phase}| > 0; ${leg.upperSw} có xung gate nhưng không dẫn).`);
        }
      } else {
        gatedSwitches.push(leg.lowerSw);
        if (sign > 0) {
          conductingDevices.push(leg.lowerDi);
          notes.push(`Nhánh ${leg.phase} (s=0, i${leg.phase}>0 đi ra cực): diode ${leg.lowerDi} dẫn A→K (i_${leg.lowerDi} = |i${leg.phase}| > 0; ${leg.lowerSw} có xung gate nhưng không dẫn).`);
        } else {
          conductingDevices.push(leg.lowerSw);
          notes.push(`Nhánh ${leg.phase} (s=0, i${leg.phase}<0 đi vào cực): khóa ${leg.lowerSw} dẫn (i_${leg.lowerSw} = |i${leg.phase}|).`);
        }
      }
    }

    return { gatedSwitches, conductingDevices, notes };
  }

  // Non-parametric states: extract explicit gated switches & conducting devices from state record
  if (typeof state.gate === 'object' && state.gate !== null) {
    for (const [k, v] of Object.entries(state.gate)) {
      if (v === 1) gatedSwitches.push(k);
    }
  } else if (typeof state.gate === 'string') {
    for (const tok of state.gate.split(/[,\s]+/)) {
      if (/^[ST]\d*$/.test(tok)) gatedSwitches.push(tok);
    }
  }

  for (const c of state.conducting) {
    if (c && c !== 'choose from phase current sign') {
      conductingDevices.push(c);
    }
  }

  return { gatedSwitches, conductingDevices, notes };
}

export function formatGateSummary(gate: SwitchingStateRecord['gate']): string {
  if (typeof gate === 'string') return gate;
  if ('upper_bits' in gate && Array.isArray(gate.upper_bits)) {
    const bits = gate.upper_bits.join('');
    return `upper_bits = [${gate.upper_bits.join(', ')}] (trạng thái ${bits})`;
  }
  return Object.entries(gate)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
}
