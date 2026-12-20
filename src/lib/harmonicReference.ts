/**
 * Authoritative SinPWM Harmonic Table Conversion Rules & Reference Metadata (EE2021 – HCMUT).
 *
 * Directly verified against Slide Chuong 5_P2.pdf (Bảng 4.1 s36–37, Bảng 4.2 s50–51, Bảng 4.3 s68)
 * and HK241 Final Exam (Bảng 1 tr.2).
 *
 * CRITICAL RULE:
 * Never apply one shared RMS conversion formula across the three tables:
 * - Bảng 4.1 (1-phase Half-Bridge):   peak / (U_d / 2)   -> U_rms = k_h * U_d / (2*sqrt(2))
 * - Bảng 4.2 (1-phase Full-Bridge H): peak / U_d         -> U_rms = k_h * U_d / sqrt(2)
 * - Bảng 4.3 (3-phase Line-to-Line):  line RMS / U_d     -> U_LL,rms = k_h * U_d  (NO /sqrt(2)!),
 *                                                           U_pha,rms = k_h * U_d / sqrt(3)
 */

import type { HarmonicTableRecord } from '../types';

export type HarmonicTableKind =
  | 'table_4_1_half_peak'
  | 'table_4_2_full_peak'
  | 'table_4_3_three_line_rms';

export interface HarmonicConversionResult {
  kind: HarmonicTableKind;
  k: number;
  ud: number;
  /** Peak amplitude of the tabulated voltage quantity (V) */
  peakV: number;
  /** RMS of the tabulated voltage quantity (V) */
  rmsV: number;
  /** For 3-phase Y balanced loads (nontriplen): phase RMS = line RMS / sqrt(3) */
  phaseRmsV?: number;
}

export interface HarmonicTableDisplayMeta {
  kind: HarmonicTableKind;
  titleVi: string;
  normalizationVi: string;
  formulaLatex: string;
  conditionsVi: string;
  sourceLabelVi: string;
  cautionVi: string;
}

/**
 * Distinct per-table conversion — guarantees Table 4.1, Table 4.2, and Table 4.3
 * NEVER share a single blanket RMS formula.
 */
export function convertHarmonicCoeff(
  kind: HarmonicTableKind,
  k: number,
  ud: number,
): HarmonicConversionResult {
  switch (kind) {
    case 'table_4_1_half_peak': {
      // Bảng 4.1 (Slide 36–37 & Bảng 1 HK241): k_h = Û_{Ao,h} / (U_d / 2)
      const peakV = k * (ud / 2);
      const rmsV = peakV / Math.SQRT2;
      return { kind, k, ud, peakV, rmsV };
    }
    case 'table_4_2_full_peak': {
      // Bảng 4.2 (Slide 50–51): k_h = Û_{o,h} / U_d
      const peakV = k * ud;
      const rmsV = peakV / Math.SQRT2;
      return { kind, k, ud, peakV, rmsV };
    }
    case 'table_4_3_three_line_rms': {
      // Bảng 4.3 (Slide 68): k_h = U_{LL,h,rms} / U_d  (ALREADY RMS! DO NOT divide by sqrt(2)!)
      const rmsV = k * ud;
      const peakV = rmsV * Math.SQRT2;
      const phaseRmsV = rmsV / Math.sqrt(3);
      return { kind, k, ud, peakV, rmsV, phaseRmsV };
    }
  }
}

export function resolveHarmonicTableKind(ht: Pick<HarmonicTableRecord, 'id' | 'topology' | 'normalization'>): HarmonicTableKind {
  if (ht.id === 'HT-three68' || ht.normalization.toLowerCase().includes('rms')) {
    return 'table_4_3_three_line_rms';
  }
  if (ht.id === 'REF-table42' || ht.topology === 'inv_h') {
    return 'table_4_2_full_peak';
  }
  return 'table_4_1_half_peak';
}

export const HARMONIC_TABLE_COMPARISON = [
  {
    name: 'Bảng 4.1 (và Bảng 1 đề HK241)',
    topologyVi: 'Nghịch lưu 1 pha kiểu bán cầu',
    quantityVi: 'Biên độ sóng hài áp ra (Û_{Ao,h}) chuẩn hóa theo U_d/2',
    normLatex: 'k_h = \\frac{(\\hat{U}_{Ao})_h}{U_d / 2}',
    rmsLatex: 'U_{Ao,h,\\mathrm{rms}} = \\frac{k_h U_d}{2\\sqrt{2}}',
    noteVi: 'Nhân U_d/2 ra biên độ, sau đó chia √2 để ra giá trị hiệu dụng (m_f ≥ 9).',
  },
  {
    name: 'Bảng 4.2 (Slide 50–51)',
    topologyVi: 'Nghịch lưu 1 pha kiểu cầu H (lưỡng cực & đơn cực)',
    quantityVi: 'Biên độ sóng hài áp ra (Û_{o,h}) chuẩn hóa theo U_d',
    normLatex: 'k_h = \\frac{(\\hat{U}_o)_h}{U_d}',
    rmsLatex: 'U_{o,h,\\mathrm{rms}} = \\frac{k_h U_d}{\\sqrt{2}}',
    noteVi: 'Nhân trực tiếp U_d (KHÔNG chia 2) rồi chia √2. Với PWM đơn cực và m_f chẵn: triệt nhóm m_f, 3m_f, ... chỉ còn 2m_f, 4m_f, ...',
  },
  {
    name: 'Bảng 4.3 (Slide 68)',
    topologyVi: 'Nghịch lưu 3 pha (điện áp dây U_{LL})',
    quantityVi: 'Giá trị hiệu dụng (RMS) sóng hài điện áp dây chuẩn hóa theo U_d',
    normLatex: 'k_h = \\frac{(U_{LL})_{h,\\mathrm{rms}}}{U_d}',
    rmsLatex: 'U_{LL,h,\\mathrm{rms}} = k_h U_d,\\quad U_{\\mathrm{pha},h,\\mathrm{rms}} = \\frac{k_h U_d}{\\sqrt{3}}',
    noteVi: 'Đã là giá trị hiệu dụng (RMS) — TUYỆT ĐỐI KHÔNG chia √2! Muốn tìm áp pha tải sao cân bằng (hài không chia hết cho 3) thì chia √3.',
  },
] as const;

export function getHarmonicTableDisplayMeta(ht: HarmonicTableRecord): HarmonicTableDisplayMeta {
  if (ht.id === 'HT-half241') {
    return {
      kind: 'table_4_1_half_peak',
      titleVi: 'Bảng 1 (Đề thi HK241 — chuẩn Bảng 4.1): Nghịch lưu 1 pha bán cầu',
      normalizationVi: 'Biên độ sóng hài chuẩn hóa theo U_d/2',
      formulaLatex: '\\hat{U}_{Ao,h}=k_h\\frac{U_d}{2},\\quad U_{Ao,h,\\mathrm{rms}}=\\frac{k_h U_d}{2\\sqrt2}',
      conditionsVi: 'Trích nguyên bản Bảng 1 trong đề thi HK241 (m_f ≥ 9); chỉ dùng các hệ số đã liệt kê (ô — là chưa liệt kê, không tự gán bằng 0); không nội suy m_a mặc định.',
      sourceLabelVi: 'Đề thi cuối kỳ HK241 · tr.2 (Bảng 1)',
      cautionVi: 'Phải chia √2 khi đổi từ biên độ sang giá trị hiệu dụng (RMS).',
    };
  }
  if (ht.id === 'HT-half-slide') {
    return {
      kind: 'table_4_1_half_peak',
      titleVi: 'Bảng 4.1 (Bài giảng SinPWM): Nghịch lưu 1 pha bán cầu',
      normalizationVi: 'Biên độ sóng hài chuẩn hóa theo U_d/2',
      formulaLatex: '\\hat{U}_{Ao,h}=k_h\\frac{U_d}{2},\\quad U_{Ao,h,\\mathrm{rms}}=\\frac{k_h U_d}{2\\sqrt2}',
      conditionsVi: 'Giả thiết m_f ≥ 9; giữ đúng các hàng đã kiểm chứng trong dữ liệu gốc (không tự nội suy m_a).',
      sourceLabelVi: 'Bài giảng Nghịch lưu 1 pha · Bảng 4.1 (Slide 36)',
      cautionVi: 'Hệ số tra bảng là biên độ chia cho (U_d/2), cần chia thêm √2 để ra giá trị hiệu dụng.',
    };
  }
  if (ht.id === 'REF-table42') {
    return {
      kind: 'table_4_2_full_peak',
      titleVi: 'Bảng 4.2 (Đối chiếu Slide 50–51): Nghịch lưu 1 pha cầu H',
      normalizationVi: 'Biên độ sóng hài chuẩn hóa theo U_d',
      formulaLatex: '\\hat{U}_{o,h}=k_h U_d,\\quad U_{o,h,\\mathrm{rms}}=\\frac{k_h U_d}{\\sqrt2}',
      conditionsVi: 'Giả thiết m_f ≥ 9 (Slide 50–51). Với PWM lưỡng cực dùng đầy đủ các hàng; với PWM đơn cực và m_f chẵn thì các nhóm m_f, 3m_f bị triệt tiêu, chỉ còn các nhóm quanh 2m_f, 4m_f, ...',
      sourceLabelVi: 'Slide Chương 5 Phần 2 · Bảng 4.2 (Slide 50–51)',
      cautionVi: 'Chuẩn hóa theo U_d (không phải U_d/2 như Bảng 4.1) và vẫn là biên độ nên phải chia √2 để ra RMS.',
    };
  }
  return {
    kind: 'table_4_3_three_line_rms',
    titleVi: 'Bảng 4.3 (Slide 68): Nghịch lưu áp 3 pha — Điện áp dây',
    normalizationVi: 'Giá trị hiệu dụng (RMS) điện áp dây chuẩn hóa theo U_d',
    formulaLatex: 'U_{LL,h,\\mathrm{rms}}=k_h U_d,\\quad U_{\\mathrm{pha},h,\\mathrm{rms}}=\\frac{U_{LL,h,\\mathrm{rms}}}{\\sqrt3}',
    conditionsVi: 'Giả thiết m_f lớn và là bội của 3 (hài bội 3 triệt tiêu trong điện áp dây); mỗi biên tần ± có hệ số riêng. Ô 4m_f±1 tại m_a = 0,6 giữ đúng 0,005 như bản in Slide 68.',
    sourceLabelVi: 'Slide Chương 5 Phần 2 · Bảng 4.3 (Slide 68)',
    cautionVi: 'Hệ số đã là giá trị hiệu dụng (RMS) điện áp dây — KHÔNG chia thêm √2!',
  };
}

/**
 * Verified slide reference for Bảng 4.2 (Slide 50–51 of Chuong 5_P2.pdf) displayed cleanly
 * in ReferenceView alongside the 3 datasets from harmonic_tables.json without mutating raw JSON.
 */
export const TABLE_4_2_SLIDE_REFERENCE: HarmonicTableRecord = {
  id: 'REF-table42',
  source_id: 'INV1',
  locator: 'Slide 50–51 Bảng 4.2',
  topology: 'inv_h',
  normalization: 'peak / Ud',
  ma: [0.2, 0.4, 0.6, 0.8, 1.0],
  rows: {
    '1': [0.2, 0.4, 0.6, 0.8, 1],
    mf: [1.242, 1.15, 1.006, 0.818, 0.601],
    'mf±2': [0.016, 0.061, 0.131, 0.22, 0.318],
    'mf±4': [null, null, null, null, 0.018],
    '2mf±1': [0.19, 0.326, 0.37, 0.314, 0.181],
    '2mf±3': [null, 0.024, 0.071, 0.139, 0.212],
    '2mf±5': [null, null, null, 0.013, 0.033],
  },
  status: 'VERIFIED',
  conditions: 'Bảng 4.2 (Slide 50–51): Nghịch lưu 1 pha cầu H, m_f ≥ 9; với đơn cực m_f chẵn bỏ nhóm m_f, 3m_f.',
};
