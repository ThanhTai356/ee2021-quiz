import type { ToleranceSpec } from '../types';

export interface UnitOption {
  label: string;
  factor: number; // multiply user input by factor to get SI base unit
}

/**
 * Fallback SI units for answer keys in source_exercises where numeric_units omitted a key.
 * Strictly based on GLOSSARY.md / SI conventions without altering source JSON files.
 */
const FALLBACK_KEY_UNITS: Record<string, string> = {
  Vo: 'V',
  Uo: 'V',
  V: 'V',
  V_abs: 'V',
  Vstress: 'V',
  U_rms: 'V',
  U1_rms: 'V',
  U1: 'V',
  U_AN1: 'V',
  U_LL1: 'V',
  Uline: 'V',
  vL_on: 'V',
  vL_off: 'V',
  delta_Vo: 'V',
  rippleV: 'V',
  Io: 'A',
  IL: 'A',
  ILm: 'A',
  ID_avg: 'A',
  Is_avg: 'A',
  Iin: 'A',
  I_S_rms: 'A',
  I_D_rms: 'A',
  delta_iL: 'A',
  delta: 'A',
  iL_min: 'A',
  iL_max: 'A',
  Imin: 'A',
  Imax: 'A',
  Iocrit: 'A',
  I1: 'A',
  I3: 'A',
  I5: 'A',
  I48: 'A',
  I50: 'A',
  I52: 'A',
  Rcrit: 'Ω',
  Z1: 'Ω',
  Lcrit: 'H',
  Lm: 'H',
  C_new: 'F',
  fs_new: 'Hz',
  fc: 'Hz',
  f_largest: 'Hz',
  P: 'W',
  P1: 'W',
  Po: 'W',
  phi_deg: '°',
  alpha_deg: '°',
  alpha_rad: 'rad',
  D: '',
  PF: '',
  PF1: '',
  mf: '',
  Nratio: '',
};

const UNIT_GROUPS: Record<string, UnitOption[]> = {
  V: [
    { label: 'V', factor: 1 },
    { label: 'mV', factor: 1e-3 },
    { label: 'kV', factor: 1e3 },
  ],
  A: [
    { label: 'A', factor: 1 },
    { label: 'mA', factor: 1e-3 },
    { label: 'µA', factor: 1e-6 },
  ],
  Ω: [
    { label: 'Ω', factor: 1 },
    { label: 'mΩ', factor: 1e-3 },
    { label: 'kΩ', factor: 1e3 },
  ],
  H: [
    { label: 'H', factor: 1 },
    { label: 'mH', factor: 1e-3 },
    { label: 'µH', factor: 1e-6 },
  ],
  F: [
    { label: 'F', factor: 1 },
    { label: 'mF', factor: 1e-3 },
    { label: 'µF', factor: 1e-6 },
    { label: 'nF', factor: 1e-9 },
  ],
  Hz: [
    { label: 'Hz', factor: 1 },
    { label: 'kHz', factor: 1e3 },
    { label: 'MHz', factor: 1e6 },
  ],
  W: [
    { label: 'W', factor: 1 },
    { label: 'mW', factor: 1e-3 },
    { label: 'kW', factor: 1e3 },
  ],
  '°': [
    { label: '° (độ)', factor: 1 },
    { label: 'rad', factor: 180 / Math.PI },
  ],
  rad: [
    { label: 'rad', factor: 1 },
    { label: '° (độ)', factor: Math.PI / 180 },
  ],
};

export function resolveFieldUnit(key: string, numericUnits?: Record<string, string>): string {
  const raw = numericUnits?.[key] ?? FALLBACK_KEY_UNITS[key] ?? '';
  if (raw === 'dimensionless') return '';
  return raw;
}

export function getUnitOptions(baseUnit: string): UnitOption[] {
  if (!baseUnit || baseUnit === 'dimensionless') return [];
  return UNIT_GROUPS[baseUnit] ?? [{ label: baseUnit, factor: 1 }];
}

/**
 * Parse a numeric input that may optionally include a metric prefix suffix (e.g. "225 uH", "11.34 mA", "2.5 kHz").
 * Does NOT confuse rad and deg unless the user explicitly writes "deg"/"°" or "rad".
 */
export function parseNumericWithUnit(
  rawInput: string,
  baseUnit: string,
  selectedFactor = 1,
): { value: number; ok: boolean; error?: string } {
  const cleaned = rawInput
    .trim()
    .replace(/,/g, '.')
    .replace(/−/g, '-');

  if (!cleaned) {
    return { value: NaN, ok: false, error: 'Chưa nhập giá trị' };
  }

  // Match number + optional unit suffix
  const match = cleaned.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-ZµμΩ°]*)$/);
  if (!match) {
    return { value: NaN, ok: false, error: 'Định dạng số không hợp lệ' };
  }

  const num = Number(match[1]);
  if (!Number.isFinite(num)) {
    return { value: NaN, ok: false, error: 'Số không hữu hạn' };
  }

  const suffix = match[2];
  if (!suffix) {
    return { value: num * selectedFactor, ok: true };
  }

  // Normalize suffix
  const norm = suffix.replace(/μ/g, 'µ');
  if (baseUnit === '°') {
    if (norm === '°' || norm.toLowerCase() === 'deg') return { value: num, ok: true };
    if (norm.toLowerCase() === 'rad') return { value: (num * 180) / Math.PI, ok: true };
    return { value: NaN, ok: false, error: `Đơn vị "${suffix}" không khớp đơn vị góc (°/rad)` };
  }
  if (baseUnit === 'rad') {
    if (norm.toLowerCase() === 'rad') return { value: num, ok: true };
    if (norm === '°' || norm.toLowerCase() === 'deg') return { value: (num * Math.PI) / 180, ok: true };
    return { value: NaN, ok: false, error: `Đơn vị "${suffix}" không khớp đơn vị góc (rad/°)` };
  }

  const opts = getUnitOptions(baseUnit);
  const found = opts.find((o) => {
    const oNorm = o.label.split(' ')[0].replace(/μ/g, 'µ');
    if (oNorm === norm) return true;
    // Allow uH/uF/uA ASCII alias for µH/µF/µA, and ohm/kohm for Ω/kΩ
    if (oNorm.replace('µ', 'u').toLowerCase() === norm.toLowerCase()) return true;
    if (baseUnit === 'Ω' && oNorm === 'Ω' && norm.toLowerCase() === 'ohm') return true;
    if (baseUnit === 'Ω' && oNorm === 'kΩ' && norm.toLowerCase() === 'kohm') return true;
    if (baseUnit === 'Ω' && oNorm === 'mΩ' && norm.toLowerCase() === 'mohm') return true;
    return false;
  });

  if (found) {
    return { value: num * found.factor, ok: true };
  }

  return { value: NaN, ok: false, error: `Đơn vị "${suffix}" không tương thích với ${baseUnit || 'không thứ nguyên'}` };
}

export function checkNumericTolerance(
  userVal: number,
  expected: number,
  tolerance: ToleranceSpec,
): boolean {
  if (!Number.isFinite(userVal) || !Number.isFinite(expected)) return false;
  const allowed = Math.max(tolerance.absolute, tolerance.relative * Math.abs(expected));
  return Math.abs(userVal - expected) <= allowed;
}

export function formatEngineering(value: number, unit: string): string {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);

  // Friendly prefix display for very small H, F, or large Hz alongside SI
  if (unit === 'H' && abs > 0 && abs < 1e-3) {
    return `${trimFloat(value * 1e6)} µH (${trimFloat(value)} H)`;
  }
  if (unit === 'H' && abs >= 1e-3 && abs < 1) {
    return `${trimFloat(value * 1e3)} mH (${trimFloat(value)} H)`;
  }
  if (unit === 'F' && abs > 0 && abs < 1e-3) {
    return `${trimFloat(value * 1e6)} µF (${trimFloat(value)} F)`;
  }
  if (unit === 'Hz' && abs >= 1000) {
    return `${trimFloat(value / 1000)} kHz (${trimFloat(value)} Hz)`;
  }
  if (unit === 'A' && abs > 0 && abs < 0.1) {
    return `${trimFloat(value * 1e3)} mA (${trimFloat(value)} A)`;
  }
  if (unit === 'V' && abs > 0 && abs < 0.1) {
    return `${trimFloat(value * 1e3)} mV (${trimFloat(value)} V)`;
  }

  return unit ? `${trimFloat(value)} ${unit}` : trimFloat(value);
}

export function trimFloat(v: number, digits = 4): string {
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) > 0 && Math.abs(v) < 1e-4)) {
    return v.toExponential(3);
  }
  return Number(v.toPrecision(Math.max(digits, 4))).toString();
}
