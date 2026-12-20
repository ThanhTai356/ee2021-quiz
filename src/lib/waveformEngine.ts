import type { WaveformRecord, WaveformSampleRecord, WaveformSignalSample } from '../types';

export interface ComputedWaveform {
  waveformId: string;
  source: 'sample' | 'algorithm' | 'exam_override';
  axisUnit: string;
  axisValues: number[];
  markers: Array<{ x: number; label: string }>;
  annotations: string[];
  parameters: Record<string, number>;
  signals: Record<string, WaveformSignalSample>;
}

/**
 * Checks whether all numeric parameters of `requested` match `sampleParams` within floating tolerance.
 * If parameters are omitted, compares against `waveform.parameters`.
 */
export function parametersMatch(
  a: Record<string, number> | undefined,
  b: Record<string, number> | undefined,
): boolean {
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!(k in b)) return false;
    const va = a[k];
    const vb = b[k];
    if (!Number.isFinite(va) || !Number.isFinite(vb)) return false;
    if (Math.abs(va - vb) > Math.max(1e-9, 1e-6 * Math.abs(vb))) return false;
  }
  return true;
}

/**
 * Resolves a waveform for display:
 * - Uses precomputed WS sample ONLY when waveform_id and parameters match exactly.
 * - Otherwise executes the exact W algorithm from waveforms.json specifications.
 * - Supports exam-specific conventions (e.g. HK241 Q3 half-bridge polarity O-A inversion, QX241-4b +1 carrier).
 */
export function resolveWaveform(
  waveform: WaveformRecord,
  samplesMap: Map<string, WaveformSampleRecord> | null,
  overrideParams?: Record<string, number>,
  options?: { invertHalfBridgePolarity?: boolean },
): ComputedWaveform {
  const effectiveParams: Record<string, number> = {
    ...waveform.parameters,
    ...(overrideParams ?? {}),
  };

  const ws = samplesMap?.get(waveform.id);
  if (ws && parametersMatch(effectiveParams, ws.parameters)) {
    const signals = cloneAndAnnotateSampleSignals(ws, waveform, options?.invertHalfBridgePolarity);
    return {
      waveformId: waveform.id,
      source: 'sample',
      axisUnit: ws.axis.unit,
      axisValues: ws.axis.values,
      markers: buildAxisMarkers(waveform, effectiveParams, ws.axis.unit),
      annotations: buildAnnotations(waveform, effectiveParams, options?.invertHalfBridgePolarity),
      parameters: effectiveParams,
      signals,
    };
  }

  return generateWaveformByAlgorithm(waveform, effectiveParams, options);
}

function cloneAndAnnotateSampleSignals(
  ws: WaveformSampleRecord,
  waveform: WaveformRecord,
  invertHalfBridgePolarity?: boolean,
): Record<string, WaveformSignalSample> {
  const out: Record<string, WaveformSignalSample> = {};
  for (const [k, sig] of Object.entries(ws.signals)) {
    let values = sig.values;
    if (invertHalfBridgePolarity && waveform.topology === 'inv_half' && (k === 'uo' || k === 'uAO')) {
      values = values.map((v) => -v);
    }
    const render = sig.render ?? inferRenderMode(k, waveform.topology);
    // For AC-AC clipped sinusoids (uo, vT1, vT2), detect sharp jump discontinuities so renderer never draws sloped lines across vertical cuts
    let segments: Array<[number, number]> | undefined;
    if (waveform.topology === 'ac_scr' && (k === 'uo' || k === 'vT1' || k === 'vT2')) {
      segments = computeDiscontinuousSegments(values, 40);
    }
    out[k] = {
      unit: sig.unit,
      values,
      render: segments ? 'segment' : render,
      segments,
    };
  }
  return out;
}

function inferRenderMode(signalName: string, topology: string): 'step' | 'line' {
  if (
    signalName === 'gate' ||
    signalName.startsWith('gate') ||
    signalName === 'sA' ||
    signalName === 'sB' ||
    signalName === 'sC' ||
    signalName === 'sA_lower' ||
    signalName === 'vL' ||
    signalName === 'vS' ||
    signalName === 'vD_AK' ||
    signalName === 'v_primary' ||
    signalName === 'v_rectified' ||
    signalName === 'uAO' ||
    signalName === 'uBO' ||
    signalName === 'uCO' ||
    signalName === 'uAN' ||
    signalName === 'uBN' ||
    signalName === 'uCN' ||
    signalName === 'uAB' ||
    signalName === 'uBC' ||
    signalName === 'uCA' ||
    (signalName === 'uo' && topology !== 'ac_scr' && topology !== 'ac_ssr')
  ) {
    return 'step';
  }
  return 'line';
}

function computeDiscontinuousSegments(values: number[], jumpThreshold: number): Array<[number, number]> {
  const segs: Array<[number, number]> = [];
  if (values.length === 0) return segs;
  let start = 0;
  for (let i = 1; i < values.length; i++) {
    if (Math.abs(values[i] - values[i - 1]) > jumpThreshold) {
      segs.push([start, i - 1]);
      start = i;
    }
  }
  segs.push([start, values.length - 1]);
  return segs;
}

function buildAxisMarkers(
  w: WaveformRecord,
  p: Record<string, number>,
  axisUnit: string,
): Array<{ x: number; label: string }> {
  const markers: Array<{ x: number; label: string }> = [];
  if (axisUnit === 't/Ts') {
    markers.push({ x: 0, label: '0' });
    if (typeof p.D === 'number') {
      markers.push({ x: p.D, label: `D·Ts (${p.D})` });
    }
    if (w.id.endsWith('-dcm') && typeof p.D === 'number') {
      const d2 = computeDcmD2(w.topology, p);
      if (d2 > 0 && p.D + d2 < 1) {
        markers.push({ x: p.D + d2, label: `(D+d₂)Ts` });
      }
    }
    if (w.id.startsWith('W-iso_')) {
      markers.push({ x: 0.5, label: '0.5Ts' });
      if (typeof p.D === 'number') {
        markers.push({ x: 0.5 + p.D, label: `(0.5+D)Ts` });
      }
    }
    markers.push({ x: 1, label: 'Ts' });
  } else if (axisUnit === 't/T1') {
    markers.push({ x: 0, label: '0' });
    if (w.method === 'square' && (w.topology === 'inv_3y' || w.topology === 'inv_3delta')) {
      for (let k = 1; k <= 5; k++) {
        markers.push({ x: k / 6, label: `${k * 60}°` });
      }
    } else {
      markers.push({ x: 0.25, label: 'T₁/4' });
      markers.push({ x: 0.5, label: 'T₁/2' });
      markers.push({ x: 0.75, label: '3T₁/4' });
    }
    markers.push({ x: 1, label: 'T₁' });
  } else if (axisUnit === 'rad') {
    const alpha = ((p.alpha_deg ?? 90) * Math.PI) / 180;
    markers.push({ x: 0, label: '0' });
    markers.push({ x: alpha, label: `α=${Math.round(p.alpha_deg ?? 90)}°` });
    markers.push({ x: Math.PI, label: 'π' });
    if (w.method === 'RL' || w.method === 'L') {
      const beta = computeAcBeta(w.method, p);
      if (Number.isFinite(beta) && beta > alpha && beta < 2 * Math.PI) {
        markers.push({ x: beta, label: `β=${Math.round((beta * 180) / Math.PI)}°` });
      }
    }
    markers.push({ x: Math.PI + alpha, label: 'π+α' });
    markers.push({ x: 2 * Math.PI, label: '2π' });
  } else if (axisUnit === 't/T_burst') {
    const N = p.N ?? 5;
    const Non = p.N_on ?? 2;
    for (let k = 0; k <= N; k++) {
      markers.push({ x: k, label: k === Non ? `${k}T₁ (OFF)` : `${k}T₁` });
    }
  }
  return markers;
}

function buildAnnotations(
  w: WaveformRecord,
  p: Record<string, number>,
  invertHalfBridgePolarity?: boolean,
): string[] {
  const notes: string[] = [];
  if (w.id.includes('-ccm') && (w.topology === 'buck' || w.topology === 'boost' || w.topology === 'buckboost')) {
    const { Vs, D, L, fs, R } = p;
    const Vo = w.topology === 'buck' ? Vs * D : w.topology === 'boost' ? Vs / (1 - D) : -(Vs * D) / (1 - D);
    const V = Math.abs(Vo);
    const vLon = w.topology === 'buck' ? Vs - V : Vs;
    const vLoff = w.topology === 'buck' ? -V : w.topology === 'boost' ? Vs - V : -V;
    const slopeOn = vLon / (L * 1000); // A/ms
    const slopeOff = vLoff / (L * 1000);
    const Io = V / R;
    const IL = w.topology === 'buck' ? Io : Io / (1 - D);
    const delta = (vLon * D) / (L * fs);
    notes.push(`Uo = ${Vo.toFixed(2)} V (nguồn Ud = ${Vs} V), IL = ${IL.toFixed(3)} A, ΔiL = ${delta.toFixed(3)} A`);
    notes.push(`Độ dốc khi khóa ON: diL/dt = ${slopeOn.toFixed(2)} A/ms | Khi khóa OFF: ${slopeOff.toFixed(2)} A/ms`);
  }
  if (invertHalfBridgePolarity && w.topology === 'inv_half') {
    notes.push('Quy ước đề HK241 Hình 3: uo = O − A (đảo cực tính so với quy ước chuẩn A − O)');
  }
  return notes;
}

function computeDcmD2(topology: string, p: Record<string, number>): number {
  const { Vs, D, L, fs, R } = p;
  const K = (2 * L * fs) / R;
  if (topology === 'buck') {
    const M = 2 / (1 + Math.sqrt(1 + (4 * K) / (D * D)));
    const V = M * Vs;
    return ((Vs - V) * D) / V;
  }
  if (topology === 'boost') {
    const M = (1 + Math.sqrt(1 + (4 * D * D) / K)) / 2;
    const V = M * Vs;
    return (Vs * D) / (V - Vs);
  }
  if (topology === 'buckboost') {
    const M = D / Math.sqrt(K);
    const V = M * Vs;
    return (Vs * D) / V;
  }
  return 0;
}

/**
 * Exact bisection root finder for AC-AC RL extinction angle β in F-ac-rl:
 * i(θ) = (Um/Z) * [sin(θ - φ) - sin(α - φ) * exp(-(θ - α) * R / (ωL))] = 0, β ∈ (π, α + π).
 */
export function solveAcRlBeta(alphaRad: number, R: number, L: number, f1: number): number {
  const omega = 2 * Math.PI * f1;
  const wL = omega * L;
  if (wL <= 1e-12) return Math.PI; // pure R
  if (R <= 1e-12) return 2 * Math.PI - alphaRad; // pure L (α >= π/2)

  const phi = Math.atan(wL / R);
  if (alphaRad <= phi) {
    // Continuous conduction with sustained gate
    return alphaRad + Math.PI;
  }

  const ratio = R / wL;
  const f = (theta: number) =>
    Math.sin(theta - phi) - Math.sin(alphaRad - phi) * Math.exp(-(theta - alphaRad) * ratio);

  let lo = Math.max(alphaRad + 1e-6, Math.PI);
  let hi = alphaRad + Math.PI;
  let fLo = f(lo);
  // If already negative before π (shouldn't happen for α > φ), scan forward from α
  if (fLo <= 0) {
    lo = alphaRad + 1e-4;
    fLo = f(lo);
  }
  for (let iter = 0; iter < 80; iter++) {
    const mid = 0.5 * (lo + hi);
    const fMid = f(mid);
    if (Math.abs(fMid) < 1e-12 || hi - lo < 1e-12) return mid;
    if ((fLo > 0 && fMid > 0) || (fLo < 0 && fMid < 0)) {
      lo = mid;
      fLo = fMid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

function computeAcBeta(method: string, p: Record<string, number>): number {
  const alpha = ((p.alpha_deg ?? 120) * Math.PI) / 180;
  if (method === 'R') return Math.PI;
  if (method === 'L') return 2 * Math.PI - alpha;
  return solveAcRlBeta(alpha, p.R ?? 10, p.L ?? 0.03, p.f1 ?? 50);
}

/**
 * Generates exact waveform data directly from the W-* algorithm specification.
 */
export function generateWaveformByAlgorithm(
  w: WaveformRecord,
  p: Record<string, number>,
  options?: { invertHalfBridgePolarity?: boolean },
): ComputedWaveform {
  if (w.id === 'W-buck-ccm' || w.id === 'W-boost-ccm' || w.id === 'W-buckboost-ccm') {
    return generateDcDcCcm(w, p);
  }
  if (w.id === 'W-buck-dcm' || w.id === 'W-boost-dcm' || w.id === 'W-buckboost-dcm') {
    return generateDcDcDcm(w, p);
  }
  if (w.id.startsWith('W-chopper_')) {
    return generateChopperRle(w, p);
  }
  if (w.id.startsWith('W-inv_')) {
    return generateInverterWaveform(w, p, options?.invertHalfBridgePolarity);
  }
  if (w.id.startsWith('W-ac_scr-')) {
    return generateAcScrWaveform(w, p);
  }
  if (w.id === 'W-ac_ssr-burst') {
    return generateAcSsrBurst(w, p);
  }
  if (w.id.startsWith('W-iso_')) {
    return generateIsolatedDcDc(w, p);
  }

  throw new Error(`Unsupported waveform algorithm: ${w.id}`);
}

function generateDcDcCcm(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const { Vs, D, L, C = 0.00022, fs, R } = p;
  const N = 400;
  const xs: number[] = [];
  // Include exact boundary points around D so step transitions are razor sharp
  const rawSet = new Set<number>();
  for (let i = 0; i <= N; i++) rawSet.add(i / N);
  rawSet.add(Math.max(0, D - 1e-6));
  rawSet.add(D);
  const sortedX = Array.from(rawSet).sort((a, b) => a - b);
  xs.push(...sortedX);

  const Vo = w.topology === 'buck' ? Vs * D : w.topology === 'boost' ? Vs / (1 - D) : -(Vs * D) / (1 - D);
  const V = Math.abs(Vo);
  const Io = V / R;
  const IL = w.topology === 'buck' ? Io : Io / (1 - D);
  const vLon = w.topology === 'buck' ? Vs - V : Vs;
  const vLoff = w.topology === 'buck' ? -V : w.topology === 'boost' ? Vs - V : -V;
  const delta = (vLon * D) / (L * fs);
  const Imin = IL - delta / 2;
  const Imax = IL + delta / 2;

  const gate: number[] = [];
  const vL: number[] = [];
  const iL: number[] = [];
  const vS: number[] = [];
  const vDAK: number[] = [];
  const iS: number[] = [];
  const iD: number[] = [];
  const iC: number[] = [];
  const iin: number[] = [];
  const uo: number[] = [];

  // Integrate iC/C for capacitor voltage ripple
  const Ts = 1 / fs;
  const vCInt: number[] = [0];

  for (let idx = 0; idx < xs.length; idx++) {
    const x = xs[idx];
    const on = x < D;
    const ilVal = on ? Imin + (delta * x) / D : Imax - (delta * (x - D)) / (1 - D);
    gate.push(on ? 1 : 0);
    iL.push(ilVal);
    vL.push(on ? vLon : vLoff);

    if (w.topology === 'buck') {
      vS.push(on ? 0 : Vs);
      vDAK.push(on ? -Vs : 0);
      iS.push(on ? ilVal : 0);
      iD.push(on ? 0 : ilVal);
      iC.push(ilVal - Io);
      iin.push(on ? ilVal : 0);
    } else if (w.topology === 'boost') {
      vS.push(on ? 0 : V);
      vDAK.push(on ? -V : 0);
      iS.push(on ? ilVal : 0);
      iD.push(on ? 0 : ilVal);
      iC.push(on ? -Io : ilVal - Io);
      iin.push(ilVal);
    } else {
      vS.push(on ? 0 : Vs + V);
      vDAK.push(on ? -(Vs + V) : 0);
      iS.push(on ? ilVal : 0);
      iD.push(on ? 0 : ilVal);
      iC.push(on ? -Io : ilVal - Io);
      iin.push(on ? ilVal : 0);
    }

    if (idx > 0) {
      const dt = (xs[idx] - xs[idx - 1]) * Ts;
      const icAvg = 0.5 * (iC[idx] + iC[idx - 1]);
      vCInt.push(vCInt[idx - 1] + (icAvg * dt) / C);
    }
  }

  const meanVC = vCInt.reduce((a, b) => a + b, 0) / vCInt.length;
  for (let i = 0; i < xs.length; i++) {
    const ripple = vCInt[i] - meanVC;
    uo.push(w.topology === 'buckboost' ? -(V + ripple) : V + ripple);
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/Ts',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/Ts'),
    annotations: buildAnnotations(w, p),
    parameters: p,
    signals: {
      gate: { unit: 'bit', values: gate, render: 'step' },
      vL: { unit: 'V', values: vL, render: 'step' },
      iL: { unit: 'A', values: iL, render: 'line' },
      vS: { unit: 'V', values: vS, render: 'step' },
      vD_AK: { unit: 'V', values: vDAK, render: 'step' },
      iS: { unit: 'A', values: iS, render: 'line' },
      iD: { unit: 'A', values: iD, render: 'line' },
      iC: { unit: 'A', values: iC, render: 'line' },
      iin: { unit: 'A', values: iin, render: 'line' },
      u_o: { unit: 'V', values: uo, render: 'line' },
    },
  };
}

function generateDcDcDcm(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const { Vs, D, L, fs, R } = p;
  const K = (2 * L * fs) / R;
  const M =
    w.topology === 'buck'
      ? 2 / (1 + Math.sqrt(1 + (4 * K) / (D * D)))
      : w.topology === 'boost'
        ? (1 + Math.sqrt(1 + (4 * D * D) / K)) / 2
        : D / Math.sqrt(K);
  const V = M * Vs;
  const Io = V / R;
  const vLon = w.topology === 'buck' ? Vs - V : Vs;
  const vLoff = w.topology === 'buck' ? -V : w.topology === 'boost' ? Vs - V : -V;
  const Ipk = (vLon * D) / (L * fs);
  const d2 = computeDcmD2(w.topology, p);

  const rawSet = new Set<number>();
  for (let i = 0; i <= 400; i++) rawSet.add(i / 400);
  rawSet.add(D);
  if (D + d2 < 1) rawSet.add(D + d2);
  const xs = Array.from(rawSet).sort((a, b) => a - b);

  const gate: number[] = [];
  const vL: number[] = [];
  const iL: number[] = [];
  const iS: number[] = [];
  const iD: number[] = [];
  const iC: number[] = [];
  const iin: number[] = [];

  for (const x of xs) {
    if (x < D) {
      const ilVal = (Ipk * x) / D;
      gate.push(1);
      vL.push(vLon);
      iL.push(ilVal);
      iS.push(ilVal);
      iD.push(0);
      iC.push(w.topology === 'buck' ? ilVal - Io : -Io);
      iin.push(ilVal);
    } else if (x < D + d2) {
      const ilVal = Math.max(0, Ipk * (1 - (x - D) / d2));
      gate.push(0);
      vL.push(vLoff);
      iL.push(ilVal);
      iS.push(0);
      iD.push(ilVal);
      iC.push(ilVal - Io);
      iin.push(w.topology === 'boost' ? ilVal : 0);
    } else {
      gate.push(0);
      vL.push(0);
      iL.push(0);
      iS.push(0);
      iD.push(0);
      iC.push(-Io);
      iin.push(0);
    }
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/Ts',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/Ts'),
    annotations: [`DCM: V = ${V.toFixed(2)} V, Ipk = ${Ipk.toFixed(2)} A, d₂ = ${d2.toFixed(3)}`],
    parameters: p,
    signals: {
      gate: { unit: 'bit', values: gate, render: 'step' },
      vL: { unit: 'V', values: vL, render: 'step' },
      iL: { unit: 'A', values: iL, render: 'line' },
      iS: { unit: 'A', values: iS, render: 'line' },
      iD: { unit: 'A', values: iD, render: 'line' },
      iC: { unit: 'A', values: iC, render: 'line' },
      iin: { unit: 'A', values: iin, render: 'line' },
    },
  };
}

function generateChopperRle(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const { Ud, D, R, L, E, fs } = p;
  const Ts = 1 / fs;
  let Uon = Ud;
  let Uoff = 0;
  if (w.topology === 'chopper_boost') {
    Uon = 0;
    Uoff = Ud;
  } else if (w.topology === 'chopper_voltage' || w.topology === 'chopper_h') {
    Uon = Ud;
    Uoff = -Ud;
  }

  const q1 = Math.exp((-R * D * Ts) / L);
  const q2 = Math.exp((-R * (1 - D) * Ts) / L);
  const a = (Uon - E) / R;
  const b = (Uoff - E) / R;
  const i0 = (b * (1 - q2) + a * (1 - q1) * q2) / (1 - q1 * q2);
  const iD = a + (i0 - a) * q1;

  const rawSet = new Set<number>();
  for (let i = 0; i <= 400; i++) rawSet.add(i / 400);
  rawSet.add(D);
  const xs = Array.from(rawSet).sort((x, y) => x - y);

  const gate: number[] = [];
  const uo: number[] = [];
  const io: number[] = [];
  const vL: number[] = [];
  const iSource: number[] = [];

  for (const x of xs) {
    const on = x < D;
    gate.push(on ? 1 : 0);
    const u = on ? Uon : Uoff;
    const iVal = on
      ? a + (i0 - a) * Math.exp((-R * x * Ts) / L)
      : b + (iD - b) * Math.exp((-R * (x - D) * Ts) / L);
    uo.push(u);
    io.push(iVal);
    vL.push(u - E - R * iVal);
    if (w.topology === 'chopper_boost') {
      iSource.push(on ? 0 : iVal);
    } else if (w.topology === 'chopper_voltage' || w.topology === 'chopper_h') {
      iSource.push(on ? iVal : -iVal);
    } else {
      iSource.push(on ? iVal : 0);
    }
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/Ts',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/Ts'),
    annotations: [`i(0) = ${i0.toFixed(2)} A, i(D·Ts) = ${iD.toFixed(2)} A`],
    parameters: p,
    signals: {
      gate: { unit: 'bit', values: gate, render: 'step' },
      uo: { unit: 'V', values: uo, render: 'step' },
      io: { unit: 'A', values: io, render: 'line' },
      vL: { unit: 'V', values: vL, render: 'line' },
      i_source: { unit: 'A', values: iSource, render: 'line' },
    },
  };
}

function generateInverterWaveform(
  w: WaveformRecord,
  p: Record<string, number>,
  invertHalfBridgePolarity?: boolean,
): ComputedWaveform {
  const Ud = p.Ud ?? 400;
  const ma = p.ma ?? 0.8;
  const f1 = p.f1 ?? 50;
  const fc = p.fc ?? (p.mf ? p.mf * f1 : 1050);
  const mf = fc / f1;
  const isSquare = w.method === 'square';
  const N = isSquare ? 720 : Math.min(3600, Math.max(1200, Math.round(mf * 80)));

  const xs: number[] = [];
  for (let i = 0; i <= N; i++) xs.push(i / N);

  const carrier: number[] = [];
  const refA: number[] = [];
  const refB: number[] = [];
  const refC: number[] = [];
  const sA: number[] = [];
  const sALower: number[] = [];
  const sB: number[] = [];
  const sC: number[] = [];
  const uAO: number[] = [];
  const uBO: number[] = [];
  const uCO: number[] = [];
  const uAN: number[] = [];
  const uBN: number[] = [];
  const uCN: number[] = [];
  const uAB: number[] = [];
  const uBC: number[] = [];
  const uCA: number[] = [];
  const uo: number[] = [];

  for (const x of xs) {
    const theta = 2 * Math.PI * x;
    const cx = (mf * x) % 1;
    const tri = cx < 0.5 ? -1 + 4 * cx : 3 - 4 * cx;
    const rA = ma * Math.sin(theta);
    const is3ph = w.topology === 'inv_3y' || w.topology === 'inv_3delta';
    const rB = is3ph ? ma * Math.sin(theta - (2 * Math.PI) / 3) : -rA;
    const rC = is3ph ? ma * Math.sin(theta + (2 * Math.PI) / 3) : 0;

    let bitA = 0;
    let bitB = 0;
    let bitC = 0;

    if (isSquare) {
      bitA = Math.sin(theta) >= 0 ? 1 : 0;
      bitB = is3ph ? (Math.sin(theta - (2 * Math.PI) / 3) >= 0 ? 1 : 0) : 1 - bitA;
      bitC = is3ph ? (Math.sin(theta + (2 * Math.PI) / 3) >= 0 ? 1 : 0) : 0;
    } else {
      bitA = rA > tri ? 1 : 0;
      if (w.topology === 'inv_h' && w.method === 'bipolar') {
        bitB = 1 - bitA;
      } else {
        bitB = rB > tri ? 1 : 0;
      }
      bitC = is3ph ? (rC > tri ? 1 : 0) : 0;
    }

    const vAO = (bitA - 0.5) * Ud;
    const vBO = (bitB - 0.5) * Ud;
    const vCO = (bitC - 0.5) * Ud;
    const signHalf = invertHalfBridgePolarity && w.topology === 'inv_half' ? -1 : 1;

    carrier.push(tri);
    refA.push(rA);
    refB.push(rB);
    refC.push(rC);
    sA.push(bitA);
    sALower.push(1 - bitA);
    sB.push(bitB);
    sC.push(bitC);
    uAO.push(vAO * signHalf);
    uBO.push(vBO);
    uCO.push(vCO);
    uAN.push(((2 * bitA - bitB - bitC) * Ud) / 3);
    uBN.push(((2 * bitB - bitA - bitC) * Ud) / 3);
    uCN.push(((2 * bitC - bitA - bitB) * Ud) / 3);
    uAB.push((bitA - bitB) * Ud);
    uBC.push((bitB - bitC) * Ud);
    uCA.push((bitC - bitA) * Ud);
    uo.push(vAO * signHalf);
  }

  const signals: Record<string, WaveformSignalSample> = {
    carrier: { unit: 'norm', values: carrier, render: 'line' },
    refA: { unit: 'norm', values: refA, render: 'line' },
    sA: { unit: 'bit', values: sA, render: 'step' },
    sA_lower: { unit: 'bit', values: sALower, render: 'step' },
    uAO: { unit: 'V', values: uAO, render: 'step' },
  };

  if (w.topology === 'inv_half') {
    signals.uo = { unit: 'V', values: uo, render: 'step' };
  } else if (w.topology === 'inv_h') {
    signals.refB = { unit: 'norm', values: refB, render: 'line' };
    signals.sB = { unit: 'bit', values: sB, render: 'step' };
    signals.uAB = { unit: 'V', values: uAB, render: 'step' };
  } else {
    signals.refB = { unit: 'norm', values: refB, render: 'line' };
    signals.refC = { unit: 'norm', values: refC, render: 'line' };
    signals.sB = { unit: 'bit', values: sB, render: 'step' };
    signals.sC = { unit: 'bit', values: sC, render: 'step' };
    signals.uBO = { unit: 'V', values: uBO, render: 'step' };
    signals.uCO = { unit: 'V', values: uCO, render: 'step' };
    signals.uAN = { unit: 'V', values: uAN, render: 'step' };
    signals.uBN = { unit: 'V', values: uBN, render: 'step' };
    signals.uCN = { unit: 'V', values: uCN, render: 'step' };
    signals.uAB = { unit: 'V', values: uAB, render: 'step' };
    signals.uBC = { unit: 'V', values: uBC, render: 'step' };
    signals.uCA = { unit: 'V', values: uCA, render: 'step' };
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/T1',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/T1'),
    annotations: buildAnnotations(w, p, invertHalfBridgePolarity),
    parameters: p,
    signals,
  };
}

function generateAcScrWaveform(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const Us = p.Us ?? 220;
  const Um = Math.SQRT2 * Us;
  const f1 = p.f1 ?? 50;
  const omega = 2 * Math.PI * f1;
  const R = p.R ?? 10;
  const L = p.L ?? 0.03;
  const alphaDeg = p.alpha_deg ?? 120;
  const alpha = (alphaDeg * Math.PI) / 180;
  const wL = omega * L;
  const Z = Math.hypot(R, wL);
  const phi = Math.atan2(wL, R);
  const beta = computeAcBeta(w.method, p);

  const N = 720;
  const rawSet = new Set<number>();
  for (let i = 0; i <= N; i++) rawSet.add((i / N) * 2 * Math.PI);
  // Insert explicit boundary points slightly before & after jump angles
  for (const ang of [alpha, beta, Math.PI + alpha, (Math.PI + beta) % (2 * Math.PI)]) {
    const wrapped = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    rawSet.add(Math.max(0, wrapped - 1e-5));
    rawSet.add(wrapped);
    rawSet.add(Math.min(2 * Math.PI, wrapped + 1e-5));
  }
  const thetas = Array.from(rawSet).sort((a, b) => a - b);

  const us: number[] = [];
  const uo: number[] = [];
  const io: number[] = [];
  const iT1: number[] = [];
  const iT2: number[] = [];
  const vT1: number[] = [];
  const vT2: number[] = [];
  const gateT1: number[] = [];
  const gateT2: number[] = [];

  const evalPosI = (th: number): number => {
    if (w.method === 'R') return (Um * Math.sin(th)) / R;
    if (w.method === 'L') return (Um / wL) * (Math.cos(alpha) - Math.cos(th));
    // RL exact F-ac-rl
    return (Um / Z) * (Math.sin(th - phi) - Math.sin(alpha - phi) * Math.exp((-(th - alpha) * R) / wL));
  };

  for (const th of thetas) {
    const sVal = Um * Math.sin(th);
    us.push(sVal);
    gateT1.push(Math.abs(th - alpha) < 0.08 ? 1 : 0);
    gateT2.push(Math.abs(th - (Math.PI + alpha)) < 0.08 ? 1 : 0);

    // Check positive half conduction: alpha <= th < beta
    // Check negative half conduction: pi+alpha <= th < pi+beta (may wrap past 2pi)
    const inPos = th >= alpha && th < beta;
    const inNegDirect = th >= Math.PI + alpha && th < Math.PI + beta;
    const inNegWrapped = Math.PI + beta > 2 * Math.PI && th < Math.PI + beta - 2 * Math.PI;

    let iVal = 0;
    let uoVal = 0;
    let conducting = false;

    if (inPos) {
      iVal = Math.max(0, evalPosI(th));
      uoVal = sVal;
      conducting = true;
    } else if (inNegDirect) {
      iVal = -Math.max(0, evalPosI(th - Math.PI));
      uoVal = sVal;
      conducting = true;
    } else if (inNegWrapped) {
      iVal = -Math.max(0, evalPosI(th + Math.PI));
      uoVal = sVal;
      conducting = true;
    }

    uo.push(uoVal);
    io.push(iVal);
    iT1.push(Math.max(iVal, 0));
    iT2.push(Math.max(-iVal, 0));
    vT1.push(conducting ? 0 : sVal);
    vT2.push(conducting ? 0 : -sVal);
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 'rad',
    axisValues: thetas,
    markers: buildAxisMarkers(w, p, 'rad'),
    annotations: [
      `α = ${alphaDeg.toFixed(1)}°, β = ${((beta * 180) / Math.PI).toFixed(1)}°${w.method === 'RL' ? `, φ = ${((phi * 180) / Math.PI).toFixed(1)}°` : ''}`,
    ],
    parameters: p,
    signals: {
      us: { unit: 'V', values: us, render: 'line' },
      gateT1: { unit: 'bit', values: gateT1, render: 'step' },
      gateT2: { unit: 'bit', values: gateT2, render: 'step' },
      uo: { unit: 'V', values: uo, render: 'segment', segments: computeDiscontinuousSegments(uo, 40) },
      io: { unit: 'A', values: io, render: 'line' },
      iT1: { unit: 'A', values: iT1, render: 'line' },
      iT2: { unit: 'A', values: iT2, render: 'line' },
      vT1: { unit: 'V', values: vT1, render: 'segment', segments: computeDiscontinuousSegments(vT1, 40) },
      vT2: { unit: 'V', values: vT2, render: 'segment', segments: computeDiscontinuousSegments(vT2, 40) },
    },
  };
}

/**
 * W-ac_ssr-burst: no WS sample in JSON; generated directly from algorithm spec:
 * cycle index k = floor(t * f1); ON for first N_on cycles of N; uo = us when ON else 0; io = uo / R.
 */
function generateAcSsrBurst(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const Us = p.Us ?? 220;
  const Um = Math.SQRT2 * Us;
  const R = p.R ?? 10;
  const Non = p.N_on ?? 2;
  const N = p.N ?? 5;

  const stepsPerCycle = 120;
  const total = N * stepsPerCycle;
  const xs: number[] = [];
  const us: number[] = [];
  const gate: number[] = [];
  const uo: number[] = [];
  const io: number[] = [];

  for (let i = 0; i <= total; i++) {
    const cyc = i / stepsPerCycle;
    const k = Math.floor(cyc);
    const on = k < Non && cyc < Non;
    const sVal = Um * Math.sin(2 * Math.PI * cyc);
    xs.push(cyc);
    us.push(sVal);
    gate.push(on ? 1 : 0);
    uo.push(on ? sVal : 0);
    io.push(on ? sVal / R : 0);
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/T_burst',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/T_burst'),
    annotations: [`Burst control: ${Non}/${N} chu kỳ ON, Uo,rms = Us·√(${Non}/${N}) = ${(Us * Math.sqrt(Non / N)).toFixed(1)} V`],
    parameters: p,
    signals: {
      us: { unit: 'V', values: us, render: 'line' },
      gate: { unit: 'bit', values: gate, render: 'step' },
      uo: { unit: 'V', values: uo, render: 'line' },
      io: { unit: 'A', values: io, render: 'line' },
    },
  };
}

/**
 * Isolated DC-DC (Push-pull, Half-bridge, Full-bridge): no WS sample; generated strictly from algorithm spec.
 */
function generateIsolatedDcDc(w: WaveformRecord, p: Record<string, number>): ComputedWaveform {
  const Vs = p.Vs ?? 100;
  const D = p.D ?? 0.3;
  const Ns = p.Ns ?? 1;
  const Np = p.Np ?? 2;
  const fs = p.fs ?? 20000;
  const L = p.L ?? 0.001;
  const R = p.R ?? 5;

  const Vpri = w.topology === 'iso_half' ? Vs / 2 : Vs;
  const Vsec = (Vpri * Ns) / Np;
  const Vo = 2 * D * Vsec;
  const ILavg = Vo / R;
  const delta = ((Vsec - Vo) * D) / (L * fs);
  const Imin = ILavg - delta / 2;
  const Imax = ILavg + delta / 2;

  const rawSet = new Set<number>();
  for (let i = 0; i <= 400; i++) rawSet.add(i / 400);
  rawSet.add(D);
  rawSet.add(0.5);
  rawSet.add(0.5 + D);
  const xs = Array.from(rawSet).sort((a, b) => a - b);

  const gate1: number[] = [];
  const gate2: number[] = [];
  const vPri: number[] = [];
  const vRect: number[] = [];
  const vL: number[] = [];
  const iL: number[] = [];
  const iD1: number[] = [];
  const iD2: number[] = [];

  for (const x of xs) {
    const in1 = x < D;
    const inFree1 = x >= D && x < 0.5;
    const in2 = x >= 0.5 && x < 0.5 + D;

    gate1.push(in1 ? 1 : 0);
    gate2.push(in2 ? 1 : 0);
    const vp = in1 ? Vpri : in2 ? -Vpri : 0;
    const vr = in1 || in2 ? Vsec : 0;
    vPri.push(vp);
    vRect.push(vr);
    vL.push(vr - Vo);

    let ilVal = 0;
    if (in1) {
      ilVal = Imin + (delta * x) / D;
    } else if (inFree1) {
      ilVal = Imax - (delta * (x - D)) / (0.5 - D);
    } else if (in2) {
      ilVal = Imin + (delta * (x - 0.5)) / D;
    } else {
      ilVal = Imax - (delta * (x - 0.5 - D)) / (0.5 - D);
    }
    iL.push(ilVal);
    iD1.push(in1 ? ilVal : in2 ? 0 : ilVal / 2);
    iD2.push(in2 ? ilVal : in1 ? 0 : ilVal / 2);
  }

  return {
    waveformId: w.id,
    source: 'algorithm',
    axisUnit: 't/Ts',
    axisValues: xs,
    markers: buildAxisMarkers(w, p, 't/Ts'),
    annotations: [`Vpri = ${Vpri} V, Vo = ${Vo.toFixed(1)} V, IL = ${ILavg.toFixed(2)} A, ΔiL = ${delta.toFixed(3)} A`],
    parameters: p,
    signals: {
      gate_pair1: { unit: 'bit', values: gate1, render: 'step' },
      gate_pair2: { unit: 'bit', values: gate2, render: 'step' },
      v_primary: { unit: 'V', values: vPri, render: 'step' },
      v_rectified: { unit: 'V', values: vRect, render: 'step' },
      vL: { unit: 'V', values: vL, render: 'step' },
      iL: { unit: 'A', values: iL, render: 'line' },
      iD1: { unit: 'A', values: iD1, render: 'line' },
      iD2: { unit: 'A', values: iD2, render: 'line' },
    },
  };
}

/**
 * Special exam-exact waveform for QX241-4b (HK241 Q4b):
 * Triangle carrier starts at +1 (at x=0) and drops to -1 at x=0.5 (1 - 4x then 4x - 3),
 * unlike generic sample starting at -1. Uses exact breakpoints directly from JSON answer.
 */
export function buildQx241Q4bWaveform(
  breakpoints: number[],
  bits: string[],
  uANOverUd: number[],
  rA = 0.75,
  rB = -0.25,
  rC = -0.5,
): ComputedWaveform {
  const xs: number[] = [];
  const carrier: number[] = [];
  const sigRefA: number[] = [];
  const sigRefB: number[] = [];
  const sigRefC: number[] = [];
  const sA: number[] = [];
  const sB: number[] = [];
  const sC: number[] = [];
  const uAN: number[] = [];

  // Build dense grid + exact breakpoints
  const set = new Set<number>(breakpoints);
  for (let i = 0; i <= 200; i++) set.add(i / 200);
  const sorted = Array.from(set).sort((a, b) => a - b);

  for (const x of sorted) {
    xs.push(x);
    const tri = x <= 0.5 ? 1 - 4 * x : 4 * x - 3;
    carrier.push(tri);
    sigRefA.push(rA);
    sigRefB.push(rB);
    sigRefC.push(rC);

    // Find segment index i where breakpoints[i] <= x < breakpoints[i+1]
    let segIdx = bits.length - 1;
    for (let i = 0; i < bits.length; i++) {
      if (x >= breakpoints[i] - 1e-12 && x < breakpoints[i + 1] - 1e-12) {
        segIdx = i;
        break;
      }
    }
    const bStr = bits[segIdx];
    sA.push(Number(bStr[0]));
    sB.push(Number(bStr[1]));
    sC.push(Number(bStr[2]));
    uAN.push(uANOverUd[segIdx]);
  }

  return {
    waveformId: 'QX241-4b-local',
    source: 'exam_override',
    axisUnit: 't/Ts',
    axisValues: xs,
    markers: breakpoints.map((x) => ({ x, label: String(x) })),
    annotations: [
      'HK241 Q4b: sóng mang tam giác bắt đầu tại +1 (x=0) → −1 (x=0.5) → +1 (x=1); dùng đúng breakpoints đề.',
      `rA=${rA}, rB=${rB}, rC=${rC}; chuỗi trạng thái: ${bits.join(' → ')}`,
    ],
    parameters: { rA, rB, rC },
    signals: {
      carrier: { unit: 'norm', values: carrier, render: 'line' },
      refA: { unit: 'norm', values: sigRefA, render: 'line' },
      refB: { unit: 'norm', values: sigRefB, render: 'line' },
      refC: { unit: 'norm', values: sigRefC, render: 'line' },
      sA: { unit: 'bit', values: sA, render: 'step' },
      sB: { unit: 'bit', values: sB, render: 'step' },
      sC: { unit: 'bit', values: sC, render: 'step' },
      'uAN/Ud': { unit: 'pu', values: uAN, render: 'step' },
    },
  };
}
