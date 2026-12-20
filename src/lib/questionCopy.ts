/**
 * Hand-crafted HCMUT EE2021 exam-style Vietnamese presentation copy & relevance metadata for:
 * - Circuit identification questions (22 QI-*) & circuits (24 C-*)
 * - Switching state questions (56 QS-*) & switching states (62 S-*)
 * - Waveform questions (24 QW-*) & waveforms (27 W-*)
 * - Calculation templates (40 QC-*) + dependency-chain filtering
 * - Theory questions (12 QT-AC* prompts/answers + 100 QT-001..100 answer polish incl. QT-090 fix)
 * - Exam drills (9 QX241/QX221) & Source exercises (100 QB-001..100 conditions/explanations)
 * - Human-readable source badges & Supplementary / Exam-Core relevance classification.
 *
 * Strictly a DISPLAY layer: raw JSON records, IDs, grading keys, and solver variables are NEVER mutated.
 */

import type {
  AnyQuestion,
  CalculationTemplate,
  FormulaRecord,
  SourceDoc,
  SourceExerciseQuestion,
  SourceRef,
  SwitchingQuestion,
  SwitchingStateRecord,
  WaveformQuestion,
  WaveformRecord,
} from '../types';
import { EXTRA_FORMULA_QUESTION_MAP, FORMULA_DISPLAY_MAP } from './formulaCopy';
import { formatFieldDisplay, formatProseTerminology } from './notation';

// ============================================================================
// 1. EXAM-RELEVANCE & SUPPLEMENTARY CLASSIFICATION (Requirement #7)
// ============================================================================

export interface RelevanceInfo {
  isSupplementary: boolean;
  /** Short learner-facing badge text */
  badgeLabel: string;
  /** Optional tooltip / explanation why an item is supplementary */
  reason?: string;
}

const SUPPLEMENTARY_TOPOLOGIES = new Set([
  'cuk',
  'flyback',
  'forward',
  'iso_pushpull',
  'iso_half',
  'iso_full',
  'ac_3delta',
]);

export function getFormulaRelevance(f: FormulaRecord): RelevanceInfo {
  const copy = FORMULA_DISPLAY_MAP[f.id];
  if (copy?.supplementary) {
    return {
      isSupplementary: true,
      badgeLabel: 'Kiến thức bổ trợ',
      reason: copy.supplementaryReason ?? 'Công thức suy dẫn hoặc mở rộng ngoài nhóm công thức cốt lõi trên slide.',
    };
  }
  if (f.priority === 'P3') {
    return {
      isSupplementary: true,
      badgeLabel: 'Kiến thức bổ trợ',
      reason: 'Nội dung nâng cao (P3), ít xuất hiện trong đề thi mặc định.',
    };
  }
  if (f.priority === 'P2') {
    return {
      isSupplementary: false,
      badgeLabel: 'Trong giáo trình',
    };
  }
  return {
    isSupplementary: false,
    badgeLabel: 'Trọng tâm thi',
  };
}

export function getQuestionRelevance(q: AnyQuestion): RelevanceInfo {
  // 1. Official past exams & 200-question HCMUT review bank are ALWAYS core exam material!
  if (q.type === 'exam_drill') {
    return { isSupplementary: false, badgeLabel: 'Đề thi HCMUT' };
  }
  if (q.type === 'source_exercise' && typeof q.original_number === 'number') {
    return { isSupplementary: false, badgeLabel: 'Ngân hàng 200 câu' };
  }
  if (q.type === 'theory' && typeof q.original_number === 'number') {
    return { isSupplementary: false, badgeLabel: 'Ngân hàng 200 câu' };
  }

  // 2. Auto-generated numeric calculation templates (QC-*) -> marked as supplementary auto-generated drill
  if (q.type === 'calculation_template') {
    return {
      isSupplementary: true,
      badgeLabel: 'Tự sinh · Bổ trợ',
      reason: 'Bài tập tính nhanh sinh bộ số tự động để rèn thao tác tính toán bổ trợ.',
    };
  }

  // 3. Formula questions inherit formula supplementary flag (or explicit override in EXTRA_FORMULA_QUESTION_MAP)
  if (q.type === 'formula' || q.type === 'mistake') {
    const extra = EXTRA_FORMULA_QUESTION_MAP[q.id];
    if (extra?.supplementary) {
      return {
        isSupplementary: true,
        badgeLabel: 'Kiến thức bổ trợ',
        reason: extra.supplementaryReason,
      };
    }
    if ('formula_id' in q && q.formula_id) {
      const fc = FORMULA_DISPLAY_MAP[q.formula_id];
      if (fc?.supplementary) {
        return {
          isSupplementary: true,
          badgeLabel: 'Kiến thức bổ trợ',
          reason: fc.supplementaryReason,
        };
      }
    }
  }

  // 4. P3 items or supplementary topologies (Ćuk, isolated except HK221 Q1 exam drill already handled above)
  if (q.priority === 'P3' || SUPPLEMENTARY_TOPOLOGIES.has(q.topology)) {
    return {
      isSupplementary: true,
      badgeLabel: 'Kiến thức bổ trợ',
      reason: 'Chuyên đề mở rộng / nguồn cách ly nâng cao (P3).',
    };
  }

  // 5. P2 non-bank generated questions (e.g. DCM waveforms/states, AC-AC extended theory QT-AC08..12, 3ph delta states)
  if (q.priority === 'P2') {
    return {
      isSupplementary: true,
      badgeLabel: 'Kiến thức bổ trợ',
      reason: 'Nội dung bổ trợ mở rộng (DCM, tải tam giác, đóng ngắt chu kỳ nguyên, điều áp 3 pha).',
    };
  }

  return { isSupplementary: false, badgeLabel: 'Trọng tâm thi' };
}

/**
 * Exam-closeness rank used by buildSessionQueue() inside the unseen bucket so default sessions
 * prioritize real exams, the 200-question review bank, and core P1 lecturer items ahead of
 * auto-generated templates and supplementary derivations.
 * Lower rank = earlier in default queue.
 */
export function getExamPriorityRank(q: AnyQuestion): number {
  const rel = getQuestionRelevance(q);
  if (!rel.isSupplementary) {
    // Tier 0: Direct HCMUT past exams, 200-question bank, core P1 questions
    if (q.type === 'exam_drill') return 0;
    if (q.priority === 'P1') return 1;
    return 2; // P2 items from official 200-question bank
  }
  // Tier 1: Auto-generated P1 calculation drills & P2 supplementary items
  if (q.priority === 'P1') return 3;
  if (q.priority === 'P2') return 4;
  return 5; // P3
}

// ============================================================================
// 2. HUMAN-READABLE SOURCE LABELS (No raw internal codes like EX241 / BANK / P07)
// ============================================================================

const SOURCE_FRIENDLY_NAME: Record<string, string> = {
  BANK: 'Ngân hàng 200 câu EE2021',
  CH3: 'Slide Chương 3 (DC–DC)',
  CH4: 'Slide Chương 4 (Nghịch lưu)',
  CH5: 'Slide Chương 5 (AC–AC)',
  EX241: 'Đề thi cuối kỳ HK241',
  EX221: 'Đề thi cuối kỳ HK221',
  INV1: 'Bài giảng Nghịch lưu 1 pha (PWM)',
  INV3: 'Bài giảng Nghịch lưu 3 pha (PWM)',
  ISO: 'Slide Bộ nguồn đóng ngắt cách ly',
  TABLE3: 'Slide 68 – Bảng 4.3 (SinPWM 3 pha)',
  P01: 'Slide PPTX GV (DC–DC Phần 3)',
  P02: 'Slide PPTX GV (DC–DC Phần 2)',
  P03: 'Slide PPTX GV (DC–DC Phần 1)',
  P04: 'Slide PPTX GV (Tổng quan DC–DC)',
  P05: 'Slide PPTX GV (MOSFET & IGBT)',
  P06: 'Slide PPTX GV (Diode & BJT)',
  P07: 'Slide PPTX GV (Đại lượng cơ bản)',
  P08: 'Slide PPTX GV (SCR, GTO, TRIAC)',
  P09: 'Slide PPTX GV (Chỉnh lưu)',
  P10: 'Slide PPTX GV (Điều áp AC–AC)',
  P11: 'Slide PPTX GV (Giới thiệu môn học)',
  P15: 'Slide Chương 2 (Phần 2)',
  P16: 'Slide Chương 2 (Phần 1)',
  P17: 'Slide Chương 1 (Phần 1)',
  P18: 'Slide Chương 1 (Phần 2)',
  INVEX: 'Bài tập Chương 4',
  INVEX2: 'Bài tập Bộ nghịch lưu',
  INVANS: 'Lời giải Bài tập Chương 4',
  REFEX: 'Đề tham khảo mở rộng',
  TRANS: 'Ghi chú ôn tập giảng viên',
  CHAT: 'Tổng hợp lỗi thường gặp khi luyện tập',
};

function polishSourceLocator(locator: string): string {
  return locator
    .replace(/\bp\.(\d)/g, 'tr.$1')
    .replace(/\bprinted slides\b/gi, 'slide')
    .replace(/\bslides\b/gi, 'slide')
    .replace(/\(Boost and following topics\)/gi, '(Boost & Buck–Boost)')
    .replace(/\(topic listed\)/gi, '(giới thiệu chủ đề)')
    .replace(/\bHalf Bridge \/ Carrier based Sin PWM\b/gi, 'Bán cầu / SinPWM sóng mang')
    .replace(/\bCarrier based Sin Bipolar PWM \/ Unipolar PWM\b/gi, 'Cầu H SinPWM lưỡng cực & đơn cực')
    .replace(/\bHalf Bridge\b/gi, 'Nghịch lưu bán cầu')
    .replace(/\bFull Bridge\b/gi, 'Nghịch lưu cầu H')
    .replace(/\bcarrier PWM\b/gi, 'PWM sóng mang')
    .replace(/\bphase shift PWM\b/gi, 'PWM dịch pha')
    .replace(/\bSquare Wave Bipolar PWM\b/gi, 'PWM sóng vuông lưỡng cực')
    .replace(/\bUnipolar PWM\b/gi, 'PWM đơn cực')
    .replace(/\btopology\b/gi, 'cấu trúc mạch')
    .replace(/\bpower\b/gi, 'công suất & hệ số công suất')
    .replace(/\bpractice\b/gi, 'luyện tập trọng tâm')
    .replace(/\brelated concepts\b/gi, 'khái niệm liên quan')
    .replace(/\brow 1\b/gi, 'hàng hài cơ bản')
    .replace(/\bQ(\d+[a-z]?)\b/g, 'Câu $1');
}

export function formatSourceRefDisplay(ref: SourceRef, doc?: SourceDoc): { label: string; title: string } {
  const friendly = SOURCE_FRIENDLY_NAME[ref.source_id] ?? doc?.title ?? ref.source_id;
  const loc = polishSourceLocator(ref.locator);
  const label = loc ? `${friendly} · ${loc}` : friendly;
  const title = doc ? `${doc.title} (${loc})` : label;
  return { label, title };
}

// ============================================================================
// 3. CIRCUITS (24 C-*) & CIRCUIT IDENTIFICATION QUESTIONS (22 QI-*)
// ============================================================================

export const CIRCUIT_RECOGNITION_VI: Record<string, { recognition: string; notes?: string; displayName?: string }> = {
  'C-buck': {
    recognition: 'Khóa S mắc nối tiếp nguồn DC, diode hồi tiếp D mắc song song phía sau khóa, cuộn cảm L mắc nối tiếp tải và tụ lọc C mắc song song tải.',
    notes: 'Bộ biến đổi lý tưởng; điện áp đầu ra có dấu đo giữa nút O và cực âm 0. Quy ước điện áp tức thời có dấu: u_{D,AK} = Anode − Cathode; u_S = cực 1 − cực 2.',
  },
  'C-boost': {
    recognition: 'Cuộn cảm L mắc trực tiếp nối tiếp nguồn DC, khóa S nối từ nút chuyển mạch X xuống cực âm 0, diode D dẫn từ X sang tụ lọc C và tải R.',
    notes: 'Bộ biến đổi lý tưởng; điện áp đầu ra có dấu đo giữa nút O và cực âm 0. Quy ước điện áp tức thời có dấu: u_{D,AK} = Anode − Cathode; u_S = cực 1 − cực 2.',
  },
  'C-buckboost': {
    recognition: 'Khóa S nối tiếp nguồn, cuộn cảm L nối từ nút chuyển mạch X xuống cực âm 0; diode có Anode ở đầu ra âm O và Cathode ở X; cực dương tụ C nối về 0.',
    notes: 'Bộ biến đổi đảo cực lý tưởng: điện áp ra có dấu U_o = u_O − u_0 < 0, độ lớn |U_o| > 0 và I_o = |U_o|/R. Quy ước u_{D,AK} = Anode − Cathode (< 0 khi diode khóa ngược).',
  },
  'C-chopper_buck': {
    recognition: 'Một khóa bán dẫn S_1 nối tiếp nguồn và một diode hồi tiếp D_1 mắc song song tải R–L–E (không có tụ lọc đầu ra); chỉ làm việc ở góc phần tư I.',
  },
  'C-chopper_boost': {
    recognition: 'Tải động cơ R–L–E nối tiếp cuộn cảm; khóa dưới S_2 nối cực A về 0 để tích năng lượng vào L, diode D_2 dẫn từ A lên thanh cái dương P để trả năng lượng tái sinh về nguồn.',
    notes: 'Dòng tải âm (i_o < 0) khi hãm tái sinh. Với D là tỷ số đóng của khóa dưới S_2: U_o = (1 − D)·U_d; cần E > U_o để duy trì dòng tái sinh về nguồn.',
  },
  'C-chopper_current': {
    recognition: 'Một nhánh gồm 2 khóa bán dẫn có diode đối song (S_1/D_1 và S_2/D_2), tải R–L–E nối giữa điểm giữa nhánh A và cực âm 0; cho phép đảo chiều dòng điện (2 góc phần tư).',
  },
  'C-chopper_voltage': {
    recognition: 'Hai khóa chéo S_1, S_2 đóng ngắt đồng thời kết hợp hai diode hồi tiếp chéo D_3, D_4; điện áp tải đảo được giữa +U_d và −U_d nhưng dòng tải chỉ đi theo một chiều i_o ≥ 0.',
  },
  'C-chopper_h': {
    recognition: 'Cầu H đầy đủ gồm 4 khóa bán dẫn và 4 diode đối song; tải R–L–E mắc giữa hai trung điểm A và B, làm việc được ở cả bốn góc phần tư.',
  },
  'C-inv_half': {
    recognition: 'Một nhánh gồm 2 khóa (S_1, S_4) có diode đối song và hai tụ chia đôi nguồn DC (U_d/2); tải nối giữa cực nhánh A và trung điểm O của hai tụ.',
    notes: 'Quy ước chuẩn trên sơ đồ là u_o = u_A − u_O. Lưu ý đề HK241 Hình 3 chọn chiều ngược lại (O − A), chỉ đổi dấu điện áp tức thời chứ không đổi biên độ và giá trị hiệu dụng.',
  },
  'C-inv_h': {
    recognition: 'Hai nhánh cầu gồm 4 khóa bán dẫn (S_1–S_4) và 4 diode đối song; tải một pha mắc giữa hai cực nhánh A và B.',
  },
  'C-inv_3y': {
    recognition: 'Ba nhánh nghịch lưu (6 khóa S_1–S_6 và 6 diode đối song) cấp cho tải ba pha đấu sao (Y) có điểm trung tính N cô lập.',
  },
  'C-inv_3delta': {
    recognition: 'Ba nhánh nghịch lưu (6 khóa S_1–S_6 và 6 diode đối song) cấp cho tải ba pha đấu tam giác (Δ), mỗi nhánh tải nối trực tiếp giữa hai dây pha.',
  },
  'C-ac_scr': {
    recognition: 'Hai SCR (T_1, T_2) mắc song song ngược nhau và nối tiếp với tải xoay chiều một pha (thuần trở R, thuần cảm L hoặc R–L).',
  },
  'C-ac_triac': {
    recognition: 'Một linh kiện TRIAC dẫn điện hai chiều mắc nối tiếp với tải xoay chiều một pha, điều khiển góc kích tương tự cặp hai SCR song song ngược.',
  },
  'C-ac_ssr': {
    recognition: 'Cùng sơ đồ mạch lực hai SCR mắc song song ngược (hoặc rơ-le bán dẫn) nhưng điều khiển đóng ngắt theo từng chu kỳ nguyên của nguồn xoay chiều.',
  },
  'C-cuk': {
    recognition: 'Có hai cuộn cảm ở cả ngõ vào và ngõ ra, liên kết qua tụ truyền năng lượng trung gian nối giữa hai nút chuyển mạch; đầu ra đảo cực.',
    notes: 'Nội dung bổ trợ (P3): mô hình lý tưởng CCM suy dẫn, slide giảng viên chỉ giới thiệu tổng quan.',
  },
  'C-flyback': {
    recognition: 'Nguồn cách ly một khóa dùng biến áp tích trữ năng lượng (chấm cực tính ngược giữa sơ cấp và thứ cấp): diode thứ cấp khóa khi S đóng và dẫn khi S ngắt.',
  },
  'C-forward': {
    recognition: 'Nguồn cách ly một khóa truyền năng lượng trực tiếp khi S đóng (chấm cực tính cùng chiều), phía thứ cấp có diode chỉnh lưu D_1, diode hồi tiếp D_2 và bộ lọc L–C kiểu Buck.',
    notes: 'Mô hình lý tưởng bỏ qua dòng từ hóa; mạch thực tế cần thêm cuộn khử từ (reset) hoặc mạch kẹp để xả năng lượng từ hóa lõi biến áp mỗi chu kỳ.',
  },
  'C-ac_3y': {
    recognition: 'Mỗi dây pha A, B, C đặt một cặp SCR mắc song song ngược cấp cho tải ba pha đấu sao có trung tính cô lập (không nối dây trung tính nguồn).',
    notes: 'Không áp dụng trực tiếp công thức điều áp 1 pha khi trung tính N nổi; để có dòng điện phải có ít nhất hai nhánh pha dẫn đồng thời.',
  },
  'C-ac_3delta': {
    recognition: 'Mỗi nhánh của tải tam giác có một cặp SCR mắc song song ngược nối tiếp trực tiếp với pha tải tương ứng (điều khiển theo điện áp dây).',
    notes: 'Biến thể tham khảo ngoài phạm vi xác minh chính thức từ slide (chỉ dùng đối chiếu, không đưa vào bài kiểm tra).',
  },
  'C-iso_pushpull': {
    recognition: 'Nguồn cách ly đẩy–kéo (Push-pull) dùng biến áp sơ cấp có điểm giữa nối nguồn dương và hai khóa luân phiên kéo hai đầu cuộn sơ cấp về 0; thứ cấp chỉnh lưu toàn kỳ qua bộ lọc L–C.',
    notes: 'N_p là số vòng mỗi nửa cuộn sơ cấp, N_s là số vòng mỗi nửa cuộn thứ cấp; mô hình lý tưởng bỏ qua dòng từ hóa.',
  },
  'C-iso_half': {
    recognition: 'Nguồn cách ly bán cầu gồm hai tụ chia đôi điện áp nguồn DC và hai khóa luân phiên đặt điện áp ±U_d/2 lên cuộn sơ cấp; thứ cấp chỉnh lưu toàn kỳ qua bộ lọc L–C.',
    notes: 'Biên độ điện áp đặt lên cuộn sơ cấp là U_d/2; mô hình lý tưởng bỏ qua dòng từ hóa.',
  },
  'C-iso_full': {
    recognition: 'Nguồn cách ly cầu H gồm 4 khóa đóng ngắt theo cặp chéo đặt toàn bộ điện áp ±U_d lên cuộn sơ cấp biến áp; thứ cấp chỉnh lưu toàn kỳ qua bộ lọc L–C.',
    notes: 'Biên độ điện áp đặt lên cuộn sơ cấp là U_d (gấp đôi mạch bán cầu); mô hình lý tưởng bỏ qua dòng từ hóa.',
  },
  'C-ac_semiscr': {
    recognition: 'Mạch điều áp xoay chiều một pha bất đối xứng gồm một SCR song song ngược với một diode: bán kỳ dương điều khiển theo góc kích α, bán kỳ âm diode tự dẫn toàn phần.',
  },
};

export const CIRCUIT_QUESTION_PROMPT =
  'Quan sát sơ đồ mạch điện tử công suất dưới đây. Xác định đúng tên gọi (cấu trúc) của bộ biến đổi.';

export const CIRCUIT_QUESTION_CONDITION =
  'Nhận diện dựa trên cách đấu nối khóa bán dẫn, diode, cuộn cảm, tụ lọc và tải trên sơ đồ (một cấu trúc mạch có thể dùng nhiều phương pháp điều chế khác nhau).';

// ============================================================================
// 4. SWITCHING QUESTIONS (56 QS-*) & SWITCHING STATES (62 S-*)
// ============================================================================

const TOPO_NAME_VI: Record<string, string> = {
  buck: 'bộ biến đổi giảm áp (Buck)',
  boost: 'bộ biến đổi tăng áp (Boost)',
  buckboost: 'bộ biến đổi tăng–giảm áp đảo cực (Buck–Boost)',
  chopper_buck: 'bộ băm xung (Chopper) giảm áp một góc phần tư (tải R–L–E)',
  chopper_boost: 'bộ băm xung (Chopper) tăng áp tái sinh (tải R–L–E)',
  chopper_current: 'bộ băm xung (Chopper) đảo dòng hai góc phần tư (tải R–L–E)',
  chopper_voltage: 'bộ băm xung (Chopper) đảo áp hai góc phần tư (tải R–L–E)',
  chopper_h: 'bộ băm xung (Chopper) cầu H bốn góc phần tư (tải R–L–E)',
  inv_half: 'bộ nghịch lưu áp một pha kiểu bán cầu',
  inv_h: 'bộ nghịch lưu áp một pha kiểu cầu H',
  inv_3y: 'bộ nghịch lưu áp ba pha tải đấu sao (Y) có trung tính N nổi',
  inv_3delta: 'bộ nghịch lưu áp ba pha tải đấu tam giác (Δ)',
  ac_scr: 'bộ điều áp xoay chiều một pha dùng hai SCR mắc song song ngược',
  cuk: 'bộ biến đổi Ćuk đảo cực',
  flyback: 'bộ nguồn cách ly Flyback',
  forward: 'bộ nguồn cách ly Forward',
};

export function formatSwitchingStateLabel(state: SwitchingStateRecord): string {
  const suffix = state.id.replace(`S-${state.topology}-`, '');
  const map: Record<string, string> = {
    on: 'Khóa đóng (ON)',
    off: 'Khóa ngắt (OFF)',
    zero: 'Dòng bằng 0 (DCM)',
    high_pos: 'S1 bật, i_o > 0',
    low_pos: 'S2 bật, i_o > 0',
    high_neg: 'S1 bật, i_o < 0',
    low_neg: 'S2 bật, i_o < 0',
    '10-pos': 'Cặp (S1, S2) bật · i_o > 0',
    '10-neg': 'Cặp (S1, S2) bật · i_o < 0',
    '01-pos': 'Cặp (S3, S4) bật · i_o > 0',
    '01-neg': 'Cặp (S3, S4) bật · i_o < 0',
    '00-pos': 'Hai khóa dưới (S4, S2) bật · i_o > 0',
    '00-neg': 'Hai khóa dưới (S4, S2) bật · i_o < 0',
    '11-pos': 'Hai khóa trên (S1, S3) bật · i_o > 0',
    '11-neg': 'Hai khóa trên (S1, S3) bật · i_o < 0',
    '1': 'Khóa trên S1 bật (s_A = 1)',
    '0': 'Khóa dưới S4 bật (s_A = 0)',
    positive: 'Bán kỳ dương (T1 dẫn)',
    negative: 'Bán kỳ âm (T2 dẫn)',
  };
  if (map[suffix]) return map[suffix];
  if (/^[01]{3}$/.test(suffix)) return `Trạng thái ${suffix}`;
  return suffix;
}

export function formatSwitchingIntervalVi(interval: string): string {
  const exact: Record<string, string> = {
    '0 ≤ x < D': '0 ≤ t/T_s < D (khoảng khóa đóng)',
    'D ≤ x < 1': 'D ≤ t/T_s < 1 (khoảng khóa ngắt)',
    'D+D2 ≤ x < 1': 'D + D_2 ≤ t/T_s < 1 (khoảng dòng cuộn cảm về 0)',
    'α ≤ θ ≤ β': 'α ≤ ωt ≤ β (khoảng dẫn bán kỳ dương)',
    'π+α ≤ θ ≤ π+β': 'π + α ≤ ωt ≤ π + β (khoảng dẫn bán kỳ âm)',
    'remaining intervals': 'Các khoảng còn lại trong chu kỳ (0 ≤ ωt < α, β < ωt < π + α, π + β < ωt < 2π)',
    '10, i>0': 'Cặp (S1, S2) nhận xung kích, dòng tải i_o > 0',
    '10, i<0': 'Cặp (S1, S2) nhận xung kích, dòng tải i_o < 0',
    '01, i>0': 'Cặp (S3, S4) nhận xung kích, dòng tải i_o > 0',
    '01, i<0': 'Cặp (S3, S4) nhận xung kích, dòng tải i_o < 0',
    '00, i>0': 'Hai khóa dưới (S4, S2) nhận xung kích, dòng tải i_o > 0',
    '00, i<0': 'Hai khóa dưới (S4, S2) nhận xung kích, dòng tải i_o < 0',
    '11, i>0': 'Hai khóa trên (S1, S3) nhận xung kích, dòng tải i_o > 0',
    '11, i<0': 'Hai khóa trên (S1, S3) nhận xung kích, dòng tải i_o < 0',
  };
  if (exact[interval]) return exact[interval];
  if (/^state\s+([01]+)$/i.test(interval)) {
    const bits = interval.replace(/^state\s+/i, '');
    return `Trạng thái khóa trên (${bits.split('').join(', ')})`;
  }
  return interval
    .replace(/\bON\b/g, 'đóng (ON)')
    .replace(/\bOFF\b/g, 'ngắt (OFF)')
    .replace(/\bhigh\b/gi, 'khóa trên bật')
    .replace(/\blow\b/gi, 'khóa dưới bật');
}

export function formatSwitchingCurrentPathVi(pathText: string, stateId?: string): string {
  if (stateId === 'S-ac_scr-positive') {
    return 'Nguồn AC → T1 (anode → cathode) → tải → nguồn AC (bán kỳ dương, α ≤ ωt ≤ β).';
  }
  if (stateId === 'S-ac_scr-negative') {
    return 'Nguồn AC → tải → T2 (anode → cathode) → nguồn AC (bán kỳ âm, π + α ≤ ωt ≤ π + β).';
  }
  if (stateId === 'S-ac_scr-off') {
    return 'Mạch hở (cả T1 và T2 đều khóa, không có dòng qua tải: i_o = 0).';
  }
  const t = pathText.trim();
  if (t.startsWith('Each leg: upper bit 1')) {
    return 'Quy tắc xác định van thực sự dẫn ở mỗi nhánh (chiều dòng pha dương đi ra khỏi cực nhánh): khóa trên nhận xung (s = 1) và i > 0 ⇒ khóa trên dẫn; s = 1 và i < 0 ⇒ diode trên dẫn (A → K); khóa dưới nhận xung (s = 0) và i > 0 ⇒ diode dưới dẫn; s = 0 và i < 0 ⇒ khóa dưới dẫn.';
  }
  if (t === 'iL=0; capacitor supplies R') {
    return 'Dòng cuộn cảm i_L = 0 (cả khóa S và diode D đều ngắt); chỉ có tụ lọc C phóng điện cung cấp dòng cho tải R.';
  }
  if (t.startsWith('source→T1→load')) {
    return 'Bán kỳ dương (α ≤ ωt ≤ β): nguồn → T1 → tải; bán kỳ âm (π + α ≤ ωt ≤ π + β): nguồn → tải → T2; ngoài hai khoảng này cả hai SCR đều khóa (mạch hở).';
  }
  if (t.includes('(follow positive i A→B or reverse if negative; same rail freewheel)')) {
    const route = t.replace(/\s*\(follow positive i A→B.*\)/i, '').trim();
    return `Đường dẫn dòng chính: ${route} (dòng dương đi từ A → tải → B, dòng âm đi ngược từ B → tải → A; ở các trạng thái 00/11 dòng tải khép vòng hồi tiếp trên cùng thanh cái).`;
  }
  return t
    .replace(/→source→/g, ' → nguồn DC → ')
    .replace(/RLE \(reverse\)/g, 'tải R–L–E (dòng tái sinh ngược chiều)')
    .replace(/RLE reverse/g, 'tải R–L–E (dòng tái sinh ngược chiều)')
    .replace(/\bRLE\b/g, 'tải R–L–E')
    .replace(/→/g, ' → ');
}

export function formatSwitchingQuestionCopy(
  q: SwitchingQuestion,
  state?: SwitchingStateRecord,
): { prompt: string; conditions: string; explanation: string } {
  const topoVi = TOPO_NAME_VI[q.topology] ?? q.topology;
  const condVi = formatProseTerminology(q.conditions ?? '', { chapter: q.chapter, topology: q.topology });
  let explVi = formatSwitchingCurrentPathVi(q.explanation, q.state_id);

  // Add technical clarification for delta-connected 3-phase inverter states
  if (q.topology === 'inv_3delta') {
    explVi +=
      ' Lưu ý với tải đấu tam giác (Δ): điện áp đặt trực tiếp lên mỗi nhánh tải là điện áp dây (u_{AB}, u_{BC}, u_{CA}); các giá trị u_{AN}, u_{BN}, u_{CN} trong bảng là điện áp pha tương đương nếu quy đổi sang tải sao cân bằng.';
  }

  // 1. Buck, Boost, Buck-Boost (on / off / zero)
  if (q.topology === 'buck' || q.topology === 'boost' || q.topology === 'buckboost') {
    if (q.state_id.endsWith('-on')) {
      return {
        prompt: `Xét ${topoVi} lý tưởng ở chế độ dòng liên tục (CCM). Khi khóa bán dẫn S đang đóng (ON), hãy xác định các linh kiện dẫn dòng, đường đi của dòng điện và biểu thức điện áp tức thời u_L, u_S, u_{D,AK}.`,
        conditions: 'Mạch lý tưởng, chế độ dòng liên tục (CCM), điện áp đầu ra gần phẳng.',
        explanation: explVi,
      };
    }
    if (q.state_id.endsWith('-off')) {
      return {
        prompt: `Xét ${topoVi} lý tưởng ở chế độ dòng liên tục (CCM). Khi khóa bán dẫn S ngắt (OFF) và dòng cuộn cảm i_L > 0, hãy xác định linh kiện dẫn dòng, đường đi của dòng điện và các mức điện áp tức thời u_L, u_S, u_{D,AK}.`,
        conditions: 'Mạch lý tưởng, chế độ dòng liên tục (CCM), điện áp đầu ra gần phẳng.',
        explanation: explVi,
      };
    }
    return {
      prompt: `Xét ${topoVi} lý tưởng làm việc ở chế độ dòng gián đoạn (DCM). Trong khoảng khóa S ngắt và dòng cuộn cảm đã giảm về 0 (i_L = 0), hãy xác định trạng thái dẫn của các linh kiện và các mức điện áp tức thời u_L, u_S, u_{D,AK}.`,
      conditions: 'Chế độ dòng gián đoạn (DCM), điện áp đầu ra gần phẳng, bỏ qua dao động ký sinh.',
      explanation: explVi,
    };
  }

  // 2. Choppers (1Q, 2Q boost/current/voltage)
  if (
    q.topology === 'chopper_buck' ||
    q.topology === 'chopper_boost' ||
    q.topology === 'chopper_current' ||
    q.topology === 'chopper_voltage'
  ) {
    const dir = q.conditions?.includes('i<0')
      ? 'dòng tải âm (i_o < 0, chiều tái sinh)'
      : 'dòng tải dương (i_o > 0)';
    let gatePhrase = 'tất cả các khóa bán dẫn đều ngắt (OFF)';
    if (state && typeof state.gate === 'string' && state.gate !== 'none') {
      gatePhrase = `khóa ${state.gate.replace(',', ' và ')} được cấp xung kích đóng (ON)`;
    }
    return {
      prompt: `Xét ${topoVi} ở trạng thái ${dir}. Khi ${gatePhrase}, hãy xác định linh kiện thực sự dẫn dòng, đường đi của dòng điện và các giá trị tức thời u_o, u_L, i_d.`,
      conditions: `Mạch lý tưởng, ${dir}, bỏ qua thời gian chết (dead-time).`,
      explanation: explVi,
    };
  }

  // 3. H-bridge Chopper & H-bridge Inverter (8 explicit gate/sign states each)
  if (q.topology === 'chopper_h' || q.topology === 'inv_h') {
    const dir = q.conditions?.includes('io<0')
      ? 'dòng tải âm (i_o < 0, đi từ B sang A)'
      : 'dòng tải dương (i_o > 0, đi từ A sang B)';
    let onSwitches = '';
    let offSwitches = '';
    if (state && typeof state.gate === 'object' && state.gate !== null && !('upper_bits' in state.gate)) {
      const entries = Object.entries(state.gate as Record<string, number>);
      onSwitches = entries.filter(([, v]) => v === 1).map(([k]) => k).join(', ');
      offSwitches = entries.filter(([, v]) => v === 0).map(([k]) => k).join(', ');
    }
    return {
      prompt: `Xét ${topoVi} có nguồn một chiều U_d. Giả sử tại thời điểm đang xét, các khóa (${onSwitches}) được cấp xung kích đóng (ON), các khóa (${offSwitches}) ngắt (OFF) và ${dir}. Xác định các linh kiện thực sự dẫn dòng (transistor hay diode đối song), điện áp đầu ra u_o và dòng điện phía nguồn i_d.`,
      conditions: `Mạch cầu H lý tưởng, ${dir} (quy ước dương: u_o = u_A − u_B và i_o đi từ A → tải → B).`,
      explanation: explVi,
    };
  }

  // 4. Parametric 1-phase Half-bridge & 3-phase Inverter states
  if (q.topology === 'inv_half' && state && typeof state.gate === 'object' && 'upper_bits' in state.gate) {
    const bit = (state.gate as { upper_bits: number[] }).upper_bits[0];
    const gateDesc = bit === 1 ? 'khóa trên S_1 nhận xung đóng (s_A = 1), khóa dưới S_4 ngắt' : 'khóa trên S_1 ngắt (s_A = 0), khóa dưới S_4 nhận xung đóng';
    return {
      prompt: `Xét ${topoVi} có nguồn một chiều U_d (trung điểm nguồn O). Khi ${gateDesc}, hãy xác định điện áp cực tức thời u_{AO} và chọn chiều dòng pha i_A bên dưới để xác định van thực sự dẫn dòng.`,
      conditions: 'Hai khóa cùng nhánh kích bổ sung lý tưởng; quy ước chiều dòng pha dương đi ra khỏi cực nhánh A.',
      explanation: explVi,
    };
  }

  if ((q.topology === 'inv_3y' || q.topology === 'inv_3delta') && state && typeof state.gate === 'object' && 'upper_bits' in state.gate) {
    const bits = (state.gate as { upper_bits: number[] }).upper_bits;
    const [a, b, c] = bits;
    const onList = [a === 1 ? 'S_1' : 'S_4', b === 1 ? 'S_3' : 'S_6', c === 1 ? 'S_5' : 'S_2'].join(', ');
    return {
      prompt: `Xét ${topoVi} có nguồn một chiều U_d. Khi trạng thái khóa trên của ba nhánh là (s_A, s_B, s_C) = (${a}, ${b}, ${c}) — tức các khóa (${onList}) được cấp xung kích đóng — hãy xác định các mức điện áp cực u_{AO}, điện áp pha u_{AN}, u_{BN}, u_{CN}, điện áp dây u_{AB}, và chọn chiều dòng pha để xác định van thực sự dẫn.`,
      conditions: 'Ba nhánh kích bổ sung lý tưởng; quy ước chiều dòng pha dương đi ra khỏi các cực A, B, C.',
      explanation: explVi,
    };
  }

  // 5. AC–AC 1-phase 2 SCR (3 DISTINCT intervals — fixes identical raw prompts!)
  if (q.topology === 'ac_scr') {
    if (q.state_id === 'S-ac_scr-positive') {
      return {
        prompt: `Xét ${topoVi} làm việc ở chế độ dòng gián đoạn đối xứng với góc kích α và góc tắt β. Trong khoảng dẫn bán kỳ dương (α ≤ ωt ≤ β) sau khi phát xung kích tại ωt = α, hãy xác định SCR nào đang dẫn và biểu thức tức thời của u_o, i_o, u_{T1}.`,
        conditions: 'Chế độ dòng gián đoạn đối xứng; góc tắt β phụ thuộc tải R, L (với tải R thì β = π).',
        explanation: explVi,
      };
    }
    if (q.state_id === 'S-ac_scr-negative') {
      return {
        prompt: `Xét ${topoVi} làm việc ở chế độ dòng gián đoạn đối xứng với góc kích α và góc tắt β. Trong khoảng dẫn bán kỳ âm (π + α ≤ ωt ≤ π + β) sau khi phát xung kích tại ωt = π + α, hãy xác định SCR nào đang dẫn và biểu thức tức thời của u_o, i_o, u_{T2}.`,
        conditions: 'Chế độ dòng gián đoạn đối xứng; hai bán kỳ đối xứng nhau qua nửa chu kỳ.',
        explanation: explVi,
      };
    }
    return {
      prompt: `Xét ${topoVi} làm việc ở chế độ dòng gián đoạn đối xứng với góc kích α và góc tắt β. Trong các khoảng cả hai SCR đều khóa (0 ≤ ωt < α và β < ωt < π + α), hãy xác định giá trị tức thời của u_o, i_o và điện áp đặt lên hai SCR (u_{T1}, u_{T2}).`,
      conditions: 'Chế độ dòng gián đoạn đối xứng; ngoài hai khoảng dẫn cả hai SCR đều ngắt (mạch hở).',
      explanation: explVi,
    };
  }

  return {
    prompt: formatProseTerminology(q.prompt, { chapter: q.chapter, topology: q.topology }),
    conditions: condVi,
    explanation: explVi,
  };
}

// ============================================================================
// 5. WAVEFORM QUESTIONS (24 QW-*) & WAVEFORM LABELS (27 W-*)
// ============================================================================

const WAVEFORM_LABEL_VI: Record<string, string> = {
  'W-buck-ccm': 'Buck — Dòng liên tục (CCM)',
  'W-buck-dcm': 'Buck — Dòng gián đoạn (DCM)',
  'W-boost-ccm': 'Boost — Dòng liên tục (CCM)',
  'W-boost-dcm': 'Boost — Dòng gián đoạn (DCM)',
  'W-buckboost-ccm': 'Buck–Boost — Dòng liên tục (CCM)',
  'W-buckboost-dcm': 'Buck–Boost — Dòng gián đoạn (DCM)',
  'W-chopper_buck-rle': 'Chopper giảm áp — Tải R–L–E',
  'W-chopper_boost-rle': 'Chopper tăng áp tái sinh — Tải R–L–E',
  'W-chopper_current-rle': 'Chopper đảo dòng — Tải R–L–E',
  'W-chopper_voltage-rle': 'Chopper đảo áp — Tải R–L–E',
  'W-chopper_h-bipolar': 'Chopper cầu H — Lưỡng cực',
  'W-inv_half-square': 'Nghịch lưu bán cầu — Sóng vuông',
  'W-inv_half-spwm': 'Nghịch lưu bán cầu — SinPWM',
  'W-inv_h-square': 'Nghịch lưu cầu H — Sóng vuông',
  'W-inv_h-bipolar': 'Nghịch lưu cầu H — SinPWM lưỡng cực',
  'W-inv_h-unipolar': 'Nghịch lưu cầu H — SinPWM đơn cực',
  'W-inv_3y-square': 'Nghịch lưu 3 pha (Y) — Sóng vuông 6 bước',
  'W-inv_3y-spwm': 'Nghịch lưu 3 pha (Y) — SinPWM',
  'W-inv_3delta-square': 'Nghịch lưu 3 pha (Δ) — Sóng vuông 6 bước',
  'W-inv_3delta-spwm': 'Nghịch lưu 3 pha (Δ) — SinPWM',
  'W-ac_scr-R': 'Điều áp AC 1 pha — Tải thuần trở R',
  'W-ac_scr-L': 'Điều áp AC 1 pha — Tải thuần cảm L',
  'W-ac_scr-RL': 'Điều áp AC 1 pha — Tải R–L',
  'W-ac_ssr-burst': 'Đóng ngắt chu kỳ nguyên — Tải R',
  'W-iso_pushpull-rectified': 'Nguồn cách ly đẩy–kéo (Push-pull) — Dạng sóng chỉnh lưu thứ cấp',
  'W-iso_half-rectified': 'Nguồn cách ly bán cầu — Dạng sóng chỉnh lưu thứ cấp',
  'W-iso_full-rectified': 'Nguồn cách ly cầu H — Dạng sóng chỉnh lưu thứ cấp',
  'QX241-4b': 'Đề thi HK241 (Câu 4b) — Nghịch lưu 3 pha PWM trong 1 chu kỳ T_s',
};

export function formatWaveformLabel(wf: WaveformRecord | string): string {
  const id = typeof wf === 'string' ? wf : wf.id;
  return WAVEFORM_LABEL_VI[id] ?? id;
}

export function formatWaveformQuestionCopy(q: WaveformQuestion): {
  prompt: string;
  conditions: string;
  explanation: string;
} {
  const wfName = WAVEFORM_LABEL_VI[q.waveform_id] ?? (TOPO_NAME_VI[q.topology] ?? q.topology);

  if (q.id === 'QW-ac_scr-R') {
    return {
      prompt:
        'Quan sát đồ thị điện áp đầu ra của bộ điều áp xoay chiều một pha dùng 2 SCR mắc song song ngược cấp tải thuần trở R (điều khiển đối xứng với góc kích α). Xác định khoảng dẫn của SCR bán kỳ dương T_1 trong một chu kỳ lưới.',
      conditions: 'Tải thuần trở R lý tưởng, dòng và áp đồng pha nên góc tắt dòng β = π.',
      explanation: 'Với tải thuần trở R, dòng điện đồng pha với điện áp nguồn nên SCR bán kỳ dương T_1 dẫn từ thời điểm kích α và tự tắt ngay khi dòng/áp qua 0 tại ωt = π.',
    };
  }

  let condVi = 'Mạch lý tưởng hoạt động ở trạng thái xác lập tuần hoàn.';
  const rawC = q.conditions ?? '';
  if (rawC.includes('DCM, capacitor voltage')) {
    condVi = 'Chế độ dòng gián đoạn (DCM), tụ lọc đủ lớn nên điện áp đầu ra gần phẳng.';
  } else if (rawC.includes('one-way current sign')) {
    condVi = 'Trạng thái xác lập tuần hoàn với chiều dòng phù hợp cấu trúc khóa và diode (mạch một chiều dòng sẽ ngắt tại i = 0 nếu chuyển sang DCM).';
  } else if (rawC.includes('L only')) {
    condVi = 'Tải thuần cảm L lý tưởng, góc kích α ≥ π/2 (vùng điều khiển được), góc tắt dòng β = 2π − α.';
  } else if (rawC.includes('F-ac-rl')) {
    condVi = 'Tải R–L làm việc ở chế độ dòng gián đoạn (α > φ); góc tắt dòng β là nghiệm kế tiếp sau α của phương trình dòng tải i(β) = 0.';
  }

  let explVi = formatProseTerminology(q.explanation, { chapter: q.chapter, topology: q.topology });
  if (q.explanation.includes('iL liên tục và tăng/giảm theo vL/L')) {
    explVi =
      'Dòng điện cảm i_L biến thiên liên tục (không nhảy bậc), có độ dốc di_L/dt = u_L/L (tăng khi khóa đóng và giảm khi khóa ngắt; ở chế độ DCM có thêm đoạn nằm ngang i_L = 0).';
  } else if (q.explanation.includes('Dòng tải RL/RLE là nghiệm liên tục')) {
    explVi = 'Dòng điện tải i_o qua tải R–L–E biến thiên liên tục (dạng hàm mũ/tam giác) theo từng khoảng đóng ngắt của khóa và diode.';
  } else if (q.explanation.includes('Tải bán cầu có hai mức')) {
    explVi = 'Điện áp đầu ra u_o của bộ nghịch lưu bán cầu chuyển đổi giữa hai mức đối xứng +U_d/2 và −U_d/2 (theo quy ước u_o = u_A − u_O).';
  } else if (q.explanation.includes('Hiệu hai pole; bipolar')) {
    explVi = 'Điện áp đầu ra u_{AB} = u_{AO} − u_{BO} là hiệu hai điện áp cực: ở PWM lưỡng cực hoặc sóng vuông có 2 mức (±U_d), còn ở PWM đơn cực có 3 mức (+U_d, 0, −U_d).';
  } else if (q.explanation.includes('Điện áp dây hiệu hai pole')) {
    explVi = 'Điện áp dây u_{AB} = u_{AO} − u_{BO} chỉ nhận 3 mức (+U_d, 0, −U_d); khác với điện áp pha tải sao u_{AN} có 5 mức (0, ±U_d/3, ±2U_d/3).';
  } else if (q.explanation.includes('Dòng tải được cắt theo α,β')) {
    explVi = 'Dòng điện tải i_o liên tục trong khoảng dẫn [α, β] (tăng từ 0 rồi giảm về 0 tại góc tắt β > π do cảm kháng tải) và bằng 0 trong khoảng cả hai SCR cùng khóa.';
  } else if (q.explanation.includes('Áp tải theo toàn chu kỳ ON')) {
    explVi = 'Trong phương pháp đóng ngắt chu kỳ nguyên, điện áp tải u_o trùng dạng sin nguồn trong các chu kỳ đóng (ON) và bằng 0 trong các chu kỳ ngắt (OFF).';
  }

  return {
    prompt: `Quan sát đồ thị dạng sóng xác lập của mạch ${wfName} bên dưới. Dựa vào đơn vị trục tung, các mức giá trị và mốc xung kích tham chiếu, xác định đại lượng đang được ẩn tên trên đồ thị.`,
    conditions: condVi,
    explanation: explVi,
  };
}

// ============================================================================
// 6. CALCULATION TEMPLATES (40 QC-*) — HCMUT Prompts + Dependency Chain Filter
// ============================================================================

const DC_DC_TARGET_DEPS: Record<string, string[]> = {
  V: ['V'],
  IL: ['V', 'Io', 'IL'],
  delta: ['V', 'delta'],
  imin: ['V', 'Io', 'IL', 'delta', 'imin'],
  I_S_rms: ['V', 'Io', 'IL', 'delta', 'I_S_rms'],
  I_D_rms: ['V', 'Io', 'IL', 'delta', 'I_D_rms'],
  Rcrit: ['Rcrit'],
  rippleV: ['V', 'Io', 'delta', 'rippleV'],
};

const INV_TARGET_DEPS: Record<string, string[]> = {
  U1: ['U1'],
  I1: ['U1', 'Z1', 'I1'],
  P1: ['U1', 'Z1', 'I1', 'P1'],
  phi_deg: ['phi_deg'],
  Uline: ['U1', 'Uline'],
};

const AC_R_TARGET_DEPS: Record<string, string[]> = {
  Uo: ['alpha', 'Uo'],
  P: ['alpha', 'Uo', 'P'],
  PF: ['alpha', 'Uo', 'PF'],
};

/**
 * Returns only the ordered intermediate/target step keys physically needed for `q.target`,
 * eliminating irrelevant noise AND preventing the raw-JSON bug where 1-phase inverter templates
 * carried a copy-pasted 3-phase `Uline = sqrt(3)*U1` expression!
 */
export function getRelevantTemplateStepKeys(q: CalculationTemplate): string[] {
  let deps: string[] | undefined;
  if (q.chapter === 'DC-DC') {
    deps = DC_DC_TARGET_DEPS[q.target];
    // For Boost/Buck-Boost rippleV = Io*D/(C*fs), delta is not needed
    if (q.target === 'rippleV' && q.topology !== 'buck') {
      deps = ['V', 'Io', 'rippleV'];
    }
    if (q.target === 'rippleV' && q.topology === 'buck') {
      deps = ['V', 'delta', 'rippleV'];
    }
  } else if (q.chapter === 'DC-AC') {
    deps = INV_TARGET_DEPS[q.target];
  } else if (q.chapter === 'AC-AC') {
    deps = AC_R_TARGET_DEPS[q.target];
  }
  const available = new Set(q.expressions.map(([k]) => k));
  if (!deps) {
    // Fallback: never show 3-phase Uline on 1-phase topologies
    return q.expressions
      .map(([k]) => k)
      .filter((k) => !(k === 'Uline' && (q.topology === 'inv_half' || q.topology === 'inv_h')));
  }
  return deps.filter((k) => available.has(k));
}

export function formatCalculationTemplateCopy(q: CalculationTemplate): {
  prompt: string;
  conditions: string;
  explanation: string;
} {
  const f = formatFieldDisplay(q.target, { chapter: q.chapter, topology: q.topology });
  const targetVi = f.labelVi.charAt(0).toLowerCase() + f.labelVi.slice(1);

  if (q.topology === 'buck') {
    return {
      prompt: `Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM) với các thông số dưới đây. Tính ${targetVi} (${f.plainSymbol}).`,
      conditions: 'Mạch Buck lý tưởng, chế độ CCM, tụ lọc đủ lớn (độ nhấp nhô áp nhỏ), các đại lượng tính theo hệ đơn vị SI.',
      explanation: 'Áp dụng các hệ thức chuẩn của bộ giảm áp (Buck) ở chế độ CCM: U_o = D·U_d, I_L = I_o = U_o/R, Δi_L = U_d·D(1 − D)/(L·f_s). Đối chiếu từng bước thế số ở bảng trên.',
    };
  }
  if (q.topology === 'boost') {
    return {
      prompt: `Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM) với các thông số dưới đây. Tính ${targetVi} (${f.plainSymbol}).`,
      conditions: 'Mạch Boost lý tưởng, chế độ CCM, tụ lọc đủ lớn (độ nhấp nhô áp nhỏ), các đại lượng tính theo hệ đơn vị SI.',
      explanation: 'Áp dụng các hệ thức chuẩn của bộ tăng áp (Boost) ở chế độ CCM: U_o = U_d/(1 − D), I_L = I_o/(1 − D), Δi_L = U_d·D/(L·f_s). Đối chiếu từng bước thế số ở bảng trên.',
    };
  }
  if (q.topology === 'buckboost') {
    const extraNote = q.target === 'V' ? ' (nhập giá trị dương theo độ lớn |U_o|)' : '';
    return {
      prompt: `Cho bộ biến đổi tăng–giảm áp đảo cực (Buck–Boost) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM) với các thông số dưới đây. Tính ${targetVi} (${f.plainSymbol})${extraNote}.`,
      conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ CCM, tụ lọc đủ lớn; độ lớn điện áp đầu ra |U_o| = U_d·D/(1 − D), I_o = |U_o|/R.',
      explanation: 'Áp dụng các hệ thức chuẩn của bộ Buck–Boost đảo cực ở chế độ CCM: |U_o| = U_d·D/(1 − D), I_L = I_o/(1 − D), Δi_L = U_d·D/(L·f_s). Đối chiếu từng bước thế số ở bảng trên.',
    };
  }
  if (q.topology === 'inv_half') {
    const qtyText =
      q.target === 'U1'
        ? 'giá trị hiệu dụng thành phần cơ bản của điện áp đầu ra (U_{1,rms})'
        : q.target === 'I1'
          ? 'giá trị hiệu dụng thành phần cơ bản của dòng điện tải (I_{1,rms})'
          : q.target === 'P1'
            ? 'công suất tác dụng thành phần cơ bản tiêu thụ trên tải (P_1)'
            : 'góc lệch pha thành phần cơ bản φ_1 (đơn vị độ)';
    return {
      prompt: `Cho bộ nghịch lưu áp một pha kiểu bán cầu cấp tải R–L nối tiếp, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1) với các thông số dưới đây. Tính ${qtyText}.`,
      conditions: 'Nghịch lưu 1 pha bán cầu lý tưởng, điều chế SinPWM tuyến tính (m_a ≤ 1), tải R–L nối tiếp.',
      explanation: 'Với nghịch lưu 1 pha bán cầu SinPWM tuyến tính: U_{1,rms} = m_a·U_d/(2√2), |Z_1| = √(R² + (2πf_1L)²), I_{1,rms} = U_{1,rms}/|Z_1|, P_1 = R·I_{1,rms}².',
    };
  }
  if (q.topology === 'inv_h') {
    const qtyText =
      q.target === 'U1'
        ? 'giá trị hiệu dụng thành phần cơ bản của điện áp đầu ra (U_{1,rms})'
        : q.target === 'I1'
          ? 'giá trị hiệu dụng thành phần cơ bản của dòng điện tải (I_{1,rms})'
          : q.target === 'P1'
            ? 'công suất tác dụng thành phần cơ bản tiêu thụ trên tải (P_1)'
            : 'góc lệch pha thành phần cơ bản φ_1 (đơn vị độ)';
    return {
      prompt: `Cho bộ nghịch lưu áp một pha kiểu cầu H cấp tải R–L nối tiếp, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1) với các thông số dưới đây. Tính ${qtyText}.`,
      conditions: 'Nghịch lưu 1 pha cầu H lý tưởng, điều chế SinPWM tuyến tính (m_a ≤ 1), tải R–L nối tiếp.',
      explanation: 'Với nghịch lưu 1 pha cầu H SinPWM tuyến tính: U_{1,rms} = m_a·U_d/√2 (gấp đôi bán cầu), |Z_1| = √(R² + (2πf_1L)²), I_{1,rms} = U_{1,rms}/|Z_1|, P_1 = R·I_{1,rms}².',
    };
  }
  if (q.topology === 'inv_3y') {
    const qtyText =
      q.target === 'U1'
        ? 'giá trị hiệu dụng thành phần cơ bản của điện áp pha tải (U_{AN,1,rms})'
        : q.target === 'Uline'
          ? 'giá trị hiệu dụng thành phần cơ bản của điện áp dây (U_{LL,1,rms})'
          : q.target === 'I1'
            ? 'giá trị hiệu dụng thành phần cơ bản của dòng điện pha tải (I_{1,rms})'
            : q.target === 'P1'
              ? 'tổng công suất tác dụng thành phần cơ bản của cả ba pha tải (P_1)'
              : 'góc lệch pha thành phần cơ bản φ_1 (đơn vị độ)';
    return {
      prompt: `Cho bộ nghịch lưu áp ba pha cấp tải R–L đấu sao cân bằng (mỗi pha gồm R và L mắc nối tiếp), điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1) với các thông số dưới đây. Tính ${qtyText}.`,
      conditions: 'Nghịch lưu 3 pha lý tưởng, tải sao cân bằng trung tính nổi, SinPWM tuyến tính (m_a ≤ 1).',
      explanation: 'Với nghịch lưu 3 pha SinPWM tuyến tính: U_{AN,1,rms} = m_a·U_d/(2√2), U_{LL,1,rms} = √3·U_{AN,1,rms}, dòng pha I_{1,rms} = U_{AN,1,rms}/|Z_1| và công suất 3 pha P_1 = 3·R·I_{1,rms}².',
    };
  }
  if (q.topology === 'ac_scr') {
    const qtyText =
      q.target === 'Uo'
        ? 'giá trị hiệu dụng điện áp trên tải (U_o)'
        : q.target === 'P'
          ? 'công suất tác dụng tiêu thụ trên tải (P)'
          : 'hệ số công suất nguồn (PF)';
    return {
      prompt: `Cho bộ điều áp xoay chiều một pha dùng hai SCR mắc song song ngược cấp tải thuần trở R, điều khiển đối xứng với góc kích α cho dưới đây. Tính ${qtyText}.`,
      conditions: 'Mạch điều áp AC 1 pha 2 SCR lý tưởng, tải thuần trở R, góc kích đối xứng α ∈ [0°, 180°).',
      explanation: 'Đổi góc kích α sang radian (α_rad = α°·π/180), áp dụng U_o = U_s·√[1 − α/π + sin(2α)/(2π)], P = U_o²/R và PF = U_o/U_s.',
    };
  }

  return {
    prompt: formatProseTerminology(q.prompt, { chapter: q.chapter, topology: q.topology }),
    conditions: 'Mạch lý tưởng, các đại lượng cho theo hệ đơn vị SI.',
    explanation: 'Tính tuần tự theo các công thức chuẩn và đối chiếu bảng thế số ở trên.',
  };
}

// ============================================================================
// 7. EXTRA AC–AC THEORY (12 QT-AC*) + BANK THEORY ANSWER POLISH (QT-001..100)
// ============================================================================

export const EXTRA_THEORY_COPY: Record<string, { prompt: string; conditions: string; answer: string }> = {
  'QT-AC01': {
    prompt: 'Trình bày các điều kiện cần và đủ để một Thyristor (SCR) chuyển từ trạng thái khóa sang trạng thái dẫn dòng và duy trì dẫn.',
    conditions: 'Xét đặc tính đóng ngắt của linh kiện bán dẫn SCR.',
    answer: 'Để bắt đầu dẫn, SCR phải được phân cực thuận (u_{AK} > 0) và có xung dòng kích cực cổng (gate) đủ lớn sao cho dòng anode vượt quá dòng chốt (latching current). Sau khi đã mở, SCR tự duy trì dẫn mà không cần xung kích chừng nào dòng anode còn lớn hơn dòng duy trì (holding current).',
  },
  'QT-AC02': {
    prompt: 'Trình bày điều kiện để một Thyristor (SCR) tự chuyển từ trạng thái dẫn sang trạng thái khóa trong bộ điều áp xoay chiều.',
    conditions: 'Xét quá trình chuyển mạch tự nhiên của SCR.',
    answer: 'SCR chỉ tự khóa khi dòng điện anode giảm xuống dưới dòng duy trì (holding current) và điện áp ngược được duy trì đủ lâu (vượt quá thời gian hồi phục tắt t_q). Xung kích âm ở cực cổng thông thường không thể tắt được SCR đang dẫn.',
  },
  'QT-AC03': {
    prompt: 'Trong bộ điều áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải R–L, giải thích vì sao khi góc kích α ≤ φ (với xung kích đủ rộng) mạch không thể điều chỉnh được điện áp đầu ra.',
    conditions: 'Bộ điều áp AC 1 pha 2 SCR lý tưởng cấp tải R–L có góc pha tải φ = arctan(ωL/R).',
    answer: 'Khi α ≤ φ, SCR đang dẫn ở bán kỳ trước vẫn còn duy trì dòng đến tận sau mốc kích của SCR kia. Nếu xung kích đủ rộng (kéo dài), ngay khi dòng bán kỳ trước về 0 thì SCR kế tiếp đã có sẵn xung kích và lập tức dẫn tiếp — dòng tải trở nên liên tục hình sin và điện áp tải trùng với điện áp nguồn (U_o = U_s).',
  },
  'QT-AC04': {
    prompt: 'Cho bộ điều áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải thuần cảm L, điều khiển đối xứng với góc kích α > 90°. Xác định góc tắt dòng β, biểu thức dòng tức thời và thời điểm dòng đạt cực đại.',
    conditions: 'Tải thuần cảm L lý tưởng, góc kích α ∈ [π/2, π].',
    answer: 'Trong bán kỳ dương, dòng điện tức thời là i(θ) = (U_m/ωL)·(cosα − cosθ), đạt cực đại tại θ = π và giảm về 0 tại góc tắt dòng đối xứng β = 2π − α.',
  },
  'QT-AC05': {
    prompt: 'Trong bộ điều áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải thuần trở R (điều khiển đối xứng với góc kích α), xác định góc dẫn và khoảng dẫn của mỗi SCR trong một chu kỳ lưới.',
    conditions: 'Tải thuần trở R lý tưởng, điều khiển đối xứng góc α ∈ [0, π].',
    answer: 'Do tải thuần trở nên dòng điện đồng pha điện áp nguồn và tắt tại ωt = π (và 2π). Mỗi SCR có góc dẫn bằng (π − α): T_1 dẫn trong khoảng [α, π] và T_2 dẫn trong khoảng [π + α, 2π].',
  },
  'QT-AC06': {
    prompt: 'Trình bày cách xác định góc tắt dòng β của bộ điều áp xoay chiều một pha dùng 2 SCR cấp tải R–L ở chế độ dòng gián đoạn (α > φ).',
    conditions: 'Tải R–L lý tưởng, góc kích α > φ = arctan(ωL/R).',
    answer: 'Viết phương trình dòng tức thời i(θ) = (U_m/Z)·[sin(θ − φ) − sin(α − φ)·e^{−(θ − α)R/(ωL)}] và giải phương trình siêu việt i(β) = 0 để lấy nghiệm β đầu tiên lớn hơn π (α < π < β < α + π). Không được lấy β = π như tải thuần trở.',
  },
  'QT-AC07': {
    prompt: 'Giải thích vì sao hệ số công suất nguồn (PF) của bộ điều áp xoay chiều một pha cấp tải thuần trở R vẫn nhỏ hơn 1 khi góc kích α > 0.',
    conditions: 'Nguồn xoay chiều hình sin lý tưởng, tải thuần trở R, góc kích α > 0.',
    answer: 'Mặc dù tải thuần trở không gây lệch pha thuần túy như cuộn cảm, việc cắt pha bằng SCR làm dòng điện nguồn bị méo (chứa nhiều sóng hài bậc cao và lệch pha hài cơ bản so với nguồn). Do đó PF = P/(U_s·I_o) = U_o/U_s < 1 khi α > 0.',
  },
  'QT-AC08': {
    prompt: 'So sánh nguyên lý điều khiển đóng ngắt chu kỳ nguyên (On–Off) với phương pháp điều khiển cắt pha (theo góc kích α) trong bộ biến đổi điện áp xoay chiều.',
    conditions: 'Mạch điều áp AC–AC tải thuần trở (như tải gia nhiệt có quán tính nhiệt lớn).',
    answer: 'Điều khiển chu kỳ nguyên đóng hoặc ngắt trọn vẹn từng chu kỳ hình sin tại điểm điện áp qua 0 (giảm mạnh hài tần số cao và nhiễu chuyển mạch, phù hợp tải nhiệt có hằng số thời gian lớn), còn điều khiển cắt pha thay đổi góc kích α trong từng bán kỳ (đáp ứng nhanh nhưng sinh nhiều sóng hài và giảm PF).',
  },
  'QT-AC09': {
    prompt: 'Trong bộ điều áp xoay chiều ba pha cấp tải đấu sao không nối dây trung tính nguồn, điều gì xảy ra nếu tại một thời điểm chỉ có duy nhất một SCR trên một pha được cấp xung kích?',
    conditions: 'Tải ba pha đấu sao có trung tính N cô lập (3 pha 3 dây).',
    answer: 'Không thể hình thành mạch dòng kín qua tải nên không có dòng điện chảy qua pha đó. Để mạch bắt đầu dẫn và duy trì dòng điện, phải có ít nhất hai nhánh pha dẫn đồng thời (vì vậy thường dùng xung kích kép cách nhau 60° hoặc xung kích kéo dài).',
  },
  'QT-AC10': {
    prompt: 'Trong mạch cuộn kháng điều khiển bằng Thyristor (TCR — tải thuần cảm L), khi tăng góc kích α từ π/2 lên π thì giá trị hiệu dụng thành phần cơ bản của dòng điện thay đổi như thế nào?',
    conditions: 'Mạch TCR lý tưởng, α biến thiên từ π/2 đến π.',
    answer: 'Khi α tăng từ π/2 lên π, khoảng dẫn của SCR thu hẹp dần về 0 nên dòng điện hiệu dụng hài cơ bản I_{L,1} giảm đơn điệu từ giá trị cực đại U_s/(ωL) về 0, cho phép điều chỉnh liên tục công suất phản kháng cảm ứng để bù lưới.',
  },
  'QT-AC11': {
    prompt: 'So sánh cấu tạo và khả năng ứng dụng của một linh kiện TRIAC với cặp hai SCR mắc song song ngược trong bộ điều áp xoay chiều một pha.',
    conditions: 'So sánh linh kiện công suất trong mạch điều áp AC–AC 1 pha.',
    answer: 'TRIAC tích hợp khả năng dẫn dòng hai chiều trong một linh kiện với một cực cổng điều khiển chung (mạch kích gọn, phù hợp công suất nhỏ và trung bình, tần số lưới). Cặp hai SCR mắc song song ngược điều khiển độc lập từng bán kỳ, chịu được điện áp, dòng điện, tốc độ tăng áp (du/dt) và công suất cao hơn hẳn.',
  },
  'QT-AC12': {
    prompt: 'Cho bộ điều áp xoay chiều một pha dùng 2 SCR mắc song song ngược cấp tải thuần trở R. Khi góc kích α = 0, hãy mô tả dạng sóng điện áp tải, giá trị hiệu dụng U_o và hệ số công suất nguồn PF.',
    conditions: 'Mạch điều áp AC 1 pha 2 SCR lý tưởng, tải thuần trở R, góc kích α = 0.',
    answer: 'Hai SCR dẫn trọn vẹn cả hai bán kỳ nên điện áp tải trùng hoàn toàn với điện áp nguồn hình sin: U_o = U_s và hệ số công suất nguồn đạt cực đại PF = 1.',
  },
};

/**
 * Polishes QT-001..QT-100 answers/explanations cleanly in Vietnamese, including fixing the
 * Georgian encoding corruption (`საშუალ`) discovered in QT-090 without altering raw JSON.
 */
export function polishTheoryAnswerDisplay(qId: string, rawText: string, ctx: { chapter: string; topology: string }): string {
  if (EXTRA_THEORY_COPY[qId]) {
    return EXTRA_THEORY_COPY[qId].answer;
  }
  let out = rawText;
  // Fix raw JSON Georgian typo in QT-090!
  out = out.replace(/საშუალ\s*bình/g, 'trung bình');

  // Clean up cryptic English/shorthand fragments inside QT-001..100 answers while keeping technical meaning exact
  const theoryReplacements: Array<[RegExp, string]> = [
    [/\bDC input\b/g, 'ngõ vào DC'],
    [/\bDC-link\b/g, 'bus DC'],
    [/\bDC link\b/g, 'bus DC'],
    [/\bmidpoint tụ và pole\b/g, 'trung điểm O của hai tụ và cực nhánh A'],
    [/\bpole−midpoint\b/g, 'cực nhánh − trung điểm O'],
    [/\bPole so midpoint O\b/g, 'Điện áp cực nhánh (u_{AO}) đo so với trung điểm O'],
    [/\bmidpoint O\b/g, 'trung điểm O'],
    [/\bso bus âm\b/g, 'đo so với thanh cái âm 0'],
    [/\bdù pole không zero\b/g, 'dù điện áp cực u_{AO} khác 0'],
    [/\bkhác pole\b/g, 'khác với phổ điện áp cực mỗi nhánh'],
    [/\bzero sequence\b/g, 'thứ tự không (đồng pha ở cả 3 pha)'],
    [/\bcutoff\b/g, 'tần số cắt'],
    [/\bdamping\b/g, 'hệ số giảm chấn (damping)'],
    [/\bbandwidth\b/g, 'băng thông điều khiển'],
    [/\bcontroller\b/g, 'bộ điều khiển'],
    [/\breference\b/g, 'tín hiệu đặt (tham chiếu)'],
    [/\bhalf-wave symmetry\b/gi, 'đối xứng nửa chu kỳ'],
    [/\bshielding\b/g, 'che chắn nhiễu (shielding)'],
    [/\bparasitic\b/g, 'thông số ký sinh'],
    [/\bv-i overlap\b/g, 'vùng chồng lấn điện áp – dòng điện'],
    [/\bshort DC bus\b/g, 'ngắn mạch thanh cái DC'],
    [/\bslip\b/g, 'độ trượt (slip)'],
    [/\blab\b/g, 'phòng thí nghiệm'],
    [/\bVSI nguồn áp DC cứng\/tụ bus, CSI nguồn dòng DC\/cuộn cảm lớn\b/g, 'Nghịch lưu nguồn áp (VSI) dùng nguồn áp DC / tụ bus DC giữ áp; nghịch lưu nguồn dòng (CSI) dùng nguồn dòng / cuộn cảm DC lớn giữ dòng'],
    [/\bH-bridge=maUd\b/g, 'Cầu H: Û_1 = m_a·U_d'],
    [/\bHalf: U1,peak=maUd\/2\b/g, 'Bán cầu 1 pha: Û_1 = m_a·U_d/2'],
    [/\bY 3ph pha=maUd\/2, dây √3 lần\b/g, 'Ba pha tải sao: biên độ áp pha Û_{AN,1} = m_a·U_d/2, biên độ áp dây gấp √3 lần'],
    [/\bON diode reverse, iD=0, vS=0; OFF iD=iL, vS=Vo, vD≈0\. Đo vAK, không gọi áp reverse dương là vAK\./g,
      'Khi khóa S đóng (ON): diode D khóa ngược (i_D = 0, u_{D,AK} = −U_o < 0) và u_S = 0. Khi khóa S ngắt (OFF): diode dẫn dòng (i_D = i_L, u_{D,AK} = 0) và khóa S chịu điện áp khóa u_S = U_o. Cần phân biệt điện áp tức thời có dấu u_{D,AK} < 0 với độ lớn áp khóa ngược cực đại |u_{D,AK}|_max = U_o > 0.'],
    [/\bON vL=Vs−Vo; slope \(Vs−Vo\)\/L; OFF vL=−Vo; slope −Vo\/L\b/g,
      'Khi S đóng (ON): u_L = U_d − U_o, độ dốc dòng di_L/dt = (U_d − U_o)/L > 0; khi S ngắt (OFF): u_L = −U_o, độ dốc dòng di_L/dt = −U_o/L < 0'],
    [/\bPout\/Pin, Pin=Pout\+Ploss\b/g, 'P_{ra} / P_{vào} (với P_{vào} = P_{ra} + P_{tổn hao})'],
    [/\bP_AC\/P_DC\b/g, 'P_AC / P_DC'],
    [/\bBB\b/g, 'Buck–Boost'],
    [/\bgain\b/g, 'hệ số truyền đạt'],
    [/\bmode\b/g, 'chế độ dòng (CCM/DCM)'],
    [/\bduty\b/g, 'tỷ số đóng D'],
    [/\bdiode tự do\b/g, 'diode hồi tiếp'],
    [/\btrung tính tải không nối nguồn\b/g, 'trung tính tải cô lập'],
    [/\bpeak\b/g, 'cực đại (đỉnh)'],
    [/\bmean\b/g, 'trung bình'],
    [/\bswitching\b/g, 'đóng ngắt'],
    [/\bM=Vo\/Vs\b/g, 'M = U_o / U_d'],
    [/\bvout=vC\+ESR·iC\b/g, 'u_o = u_C + R_ESR·i_C'],
  ];
  for (const [re, repl] of theoryReplacements) {
    out = out.replace(re, repl);
  }
  return formatProseTerminology(out, { chapter: ctx.chapter, topology: ctx.topology });
}

// ============================================================================
// 8. EXAM DRILLS (9 QX*) & SOURCE EXERCISES (100 QB-*)
// ============================================================================

export const EXAM_DRILL_COPY: Record<
  string,
  { prompt: string; conditions: string; explanation: string; officialKeySummary?: string }
> = {
  'QX241-1': {
    prompt:
      'Đề thi HK241 – Câu 1: Cho bộ biến đổi DC–DC tăng áp (Boost) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM). Biết điện áp nguồn một chiều U_d = 24 V, điện áp ngõ ra trung bình U_o = 48 V, công suất ngõ ra P_o = 120 W, cuộn cảm L = 300 µH, tần số đóng cắt f_s = 20 kHz và tụ lọc C đủ lớn để điện áp ra phẳng. Hãy tính: tỷ số đóng D (γ), điện áp tức thời trên cuộn cảm khi khóa đóng (u_{L,ON}) và khi khóa ngắt (u_{L,OFF}), dòng cuộn cảm trung bình I_L, độ nhấp nhô đỉnh–đỉnh Δi_L, dòng cực tiểu i_{L,min} và dòng cực đại i_{L,max}.',
    conditions: 'Bộ biến đổi Boost lý tưởng ở trạng thái xác lập (CCM), tụ lọc C đủ lớn để áp ra phẳng.',
    explanation:
      'Từ cân bằng volt–giây: D·U_d + (1 − D)·(U_d − U_o) = 0 ⇒ U_o = U_d/(1 − D) ⇒ D = 0,5. Khi S đóng u_{L,ON} = U_d = +24 V; khi S ngắt u_{L,OFF} = U_d − U_o = −24 V. Dòng cuộn cảm trung bình I_L = P_o/U_d = 120/24 = 5 A; độ nhấp nhô Δi_L = U_d·D/(L·f_s) = 2 A ⇒ i_{L,min} = 5 − 1 = 4 A, i_{L,max} = 5 + 1 = 6 A.',
    officialKeySummary: 'D (γ) = 0,5; u_{L,ON} = +24 V, u_{L,OFF} = −24 V; I_L = 5 A; Δi_L = 2 A; i_{L,min} = 4 A; i_{L,max} = 6 A (lưu ý bản in đáp án gốc bị thiếu dấu trừ ở bước viết cân bằng từ thông nhưng kết quả đúng).',
  },
  'QX241-2': {
    prompt:
      'Đề thi HK241 – Câu 2: Cho bộ băm xung một chiều cầu H (tổng quát) lý tưởng cấp tải R–L–E với nguồn U_d = 200 V, R = 2 Ω, E = 116 V. Mạch được điều khiển tạo điện áp tải hai mức +200 V (trong khoảng D·T_s với D = 0,6) và 0 V (trong khoảng (1 − D)·T_s, không phải lưỡng cực ±U_d). Biết độ nhấp nhô dòng tải (gần dạng tam giác) là Δi_o = 6 A. Hãy tính: điện áp tải trung bình U_o, dòng tải trung bình I_o, giá trị cực tiểu i_{o,min}, cực đại i_{o,max}, xác định chiều công suất và cho biết khi điện áp tải ở mức +200 V thì cặp van nào dẫn lúc i_o > 0 và lúc i_o < 0.',
    conditions: 'Trạng thái xác lập, các linh kiện lý tưởng, dòng tải gần dạng tam giác quanh I_o.',
    explanation:
      'Điện áp tải trung bình U_o = D·U_d = 0,6 × 200 = 120 V ⇒ I_o = (U_o − E)/R = (120 − 116)/2 = 2 A. Hai biên dòng: i_{o,min} = 2 − 6/2 = −1 A và i_{o,max} = 2 + 6/2 = 5 A. Vì U_o > 0, I_o > 0 nên công suất truyền từ nguồn → tải (P = R·I_{rms}² + E·I_o > 0). Khi u_o = +200 V (S_1, S_2 có xung kích): lúc i_o > 0 cặp transistor S_1, S_2 dẫn; lúc i_o < 0 cặp diode đối song D_1, D_2 dẫn.',
    officialKeySummary: 'U_o = 120 V; I_o = 2 A; i_{o,min} = −1 A; i_{o,max} = +5 A; chiều công suất: nguồn → tải; ở mức +200 V: i_o > 0 qua S_1, S_2 và i_o < 0 qua D_1, D_2.',
  },
  'QX241-3': {
    prompt:
      'Đề thi HK241 – Câu 3b: Cho bộ nghịch lưu áp một pha kiểu bán cầu điều chế SinPWM với điện áp nguồn U_d = 400 V, tải nối tiếp R = 10 Ω, L = 100 mH, tần số cơ bản f_1 = 50 Hz, chỉ số điều chế tần số m_f = 50 và chỉ số điều chế biên độ m_a = 0,6. Từ Bảng 4.1 (chuẩn hóa biên độ hài theo U_d/2) có k_{50} = 1,006 và k_{48} = k_{52} = 0,131. Tính giá trị hiệu dụng dòng hài cơ bản I_1, giá trị hiệu dụng các dòng hài bậc 50, 48, 52 (I_{50}, I_{48}, I_{52}) và tần số của sóng hài bậc cao đáng kể nhất.',
    conditions: 'Nghịch lưu 1 pha bán cầu lý tưởng; dùng đúng chuẩn hóa Bảng 4.1: U_{h,rms} = k_h·(U_d/2)/√2 = k_h·U_d/(2√2).',
    explanation:
      'Mỗi hệ số k_h trong Bảng 4.1 là biên độ chuẩn hóa theo U_d/2 nên U_{h,rms} = k_h·400/(2√2) = 141,421·k_h (V). Hài cơ bản (50 Hz): U_1 = 84,853 V, |Z_1| = 32,969 Ω ⇒ I_1 = 2,574 A. Nhóm hài chính quanh m_f = 50: I_{50} (2500 Hz) = 142,27 / 1570,83 = 90,57 mA (lớn nhất), I_{48} (2400 Hz) = 12,29 mA, I_{52} (2600 Hz) = 11,34 mA.',
    officialKeySummary: 'I_1 ≈ 2,57 A; hài bậc cao lớn nhất ở bậc 50 (f = 2500 Hz, I_{50} ≈ 90,6 mA); I_{48} ≈ 12,28 mA; I_{52} ≈ 11,34 mA.',
  },
  'QX241-4a': {
    prompt:
      'Đề thi HK241 – Câu 4a: Cho bộ nghịch lưu áp ba pha cấp tải R–L đấu sao (Y) cân bằng (mỗi pha R = 10 Ω, L = 50 mH), nguồn một chiều U_d = 300 V. Bộ nghịch lưu được điều khiển theo kiểu sóng vuông 6 bước (six-step, chế độ dẫn 180°) với tần số cơ bản f_1 = 50 Hz. Tính giá trị hiệu dụng hài cơ bản của điện áp pha (U_{AN,1,rms}) và dòng điện pha tải (I_{1,rms}).',
    conditions: 'Nghịch lưu 3 pha 6 bước lý tưởng (dẫn 180°), tải sao cân bằng có điểm trung tính N cô lập.',
    explanation:
      'Với nghịch lưu 3 pha 6 bước: U_{AN,1,rms} = (√2/π)·U_d = (√2/π)·300 ≈ 135,047 V. Trở kháng một pha tải ở f_1 = 50 Hz là |Z_1| = √(10² + (2π·50·0,05)²) = 18,621 Ω ⇒ I_{1,rms} = 135,047 / 18,621 ≈ 7,252 A.',
    officialKeySummary: 'U_{AN,1,rms} ≈ 135,05 V; I_{1,rms} ≈ 7,25 A.',
  },
  'QX241-4b': {
    prompt:
      'Đề thi HK241 – Câu 4b: Cho bộ nghịch lưu áp ba pha điều chế PWM sóng mang tam giác chu kỳ T_s (sóng mang bắt đầu tại +1 lúc x = t/T_s = 0, giảm tuyến tính xuống −1 tại x = 0,5 và tăng lại lên +1 tại x = 1). Trong một chu kỳ sóng mang, ba tín hiệu điều khiển chuẩn hóa giữ hằng r_A = +0,75; r_B = −0,25; r_C = −0,5. Hãy xác định các mốc chuyển mạch chuẩn hóa x = t/T_s, chuỗi trạng thái khóa trên (s_A, s_B, s_C) và các mức điện áp pha chuẩn hóa u_{AN}/U_d tương ứng.',
    conditions: 'Quy ước so sánh chuẩn: khóa trên đóng (s = 1) khi r > u_tri; tải ba pha đấu sao cân bằng trung tính N nổi.',
    explanation:
      'Nửa đầu chu kỳ (0 ≤ x ≤ 0,5), sóng mang có phương trình u_tri(x) = 1 − 4x nên cắt r_A = 0,75 tại x = 0,0625; r_B = −0,25 tại x = 0,3125; r_C = −0,5 tại x = 0,375. Nửa sau đối xứng qua x = 0,5 (u_tri(x) = 4x − 3) cho các mốc 0,625; 0,6875; 0,9375. Chuỗi trạng thái là 000 → 100 → 110 → 111 → 110 → 100 → 000, ứng với u_{AN}/U_d = 0, 2/3, 1/3, 0, 1/3, 2/3, 0.',
    officialKeySummary: 'Các mốc x = 0; 0,0625; 0,3125; 0,375; 0,625; 0,6875; 0,9375; 1; các mức u_{AN}/U_d: 0 → 2/3 → 1/3 → 0 → 1/3 → 2/3 → 0.',
  },
  'QX241-5': {
    prompt:
      'Đề thi HK241 – Câu 5: Cho bộ điều áp xoay chiều một pha dùng hai SCR mắc song song ngược cấp tải thuần trở R = 10 Ω từ nguồn xoay chiều hình sin có giá trị hiệu dụng U_s = 220 V (f = 50 Hz). Biết công suất tác dụng trên tải là P = 2250 W. Hãy tính giá trị hiệu dụng điện áp tải U_o, dòng tải hiệu dụng I_o, góc kích α (theo rad và độ) và hệ số công suất nguồn PF.',
    conditions: 'Mạch điều áp AC 1 pha 2 SCR lý tưởng, điều khiển đối xứng hai bán kỳ, tải thuần trở R.',
    explanation:
      'Từ P = U_o²/R suy ra U_o = √(2250 × 10) = 150 V và I_o = U_o/R = 15 A. Giải phương trình U_o/U_s = √[1 − α/π + sin(2α)/(2π)] = 150/220 ≈ 0,6818 thu được α ≈ 1,626 rad (93,16°). Hệ số công suất nguồn PF = U_o/U_s = 150/220 ≈ 0,682.',
    officialKeySummary: 'U_o = 150 V; I_o = 15 A; α ≈ 1,626 rad (93,16°); PF ≈ 0,682.',
  },
  'QX221-1': {
    prompt:
      'Đề thi HK221 – Câu 1 (tái dựng từ đáp án): Cho bộ nguồn cách ly Flyback lý tưởng làm việc xác lập ở chế độ dòng từ hóa liên tục (CCM) với nguồn một chiều U_d = 4 V, điện áp đầu ra U_o = 24 V, tỷ số đóng D = 0,4, dòng tải trung bình I_o = 0,2 A và tần số đóng ngắt f_s = 100 kHz. Biết độ nhấp nhô dòng từ hóa đỉnh–đỉnh bằng 40% dòng từ hóa trung bình (Δi_{Lm} = 0,4·I_{Lm}). Tính tỷ số vòng dây N_s/N_p, dòng từ hóa trung bình I_{Lm}, độ nhấp nhô Δi_{Lm}, điện cảm từ hóa L_m và hai biên dòng i_{Lm,min}, i_{Lm,max}.',
    conditions: 'Bộ nguồn Flyback lý tưởng làm việc ở CCM, điện cảm từ hóa L_m quy đổi về phía sơ cấp.',
    explanation:
      'Từ tỷ số áp Flyback U_o/U_d = (N_s/N_p)·D/(1 − D) ⇒ N_s/N_p = (24/4)·(0,6/0,4) = 9. Dòng từ hóa trung bình I_{Lm} = (N_s/N_p)·I_o/(1 − D) = 9 × 0,2 / 0,6 = 3 A ⇒ Δi_{Lm} = 0,4 × 3 = 1,2 A ⇒ i_{Lm,min} = 2,4 A và i_{Lm,max} = 3,6 A. Điện cảm từ hóa L_m = U_d·D/(f_s·Δi_{Lm}) = 4 × 0,4 / (10^5 × 1,2) = 13,33 µH.',
    officialKeySummary: 'N_s/N_p = 9; I_{Lm} = 3 A; Δi_{Lm} = 1,2 A; L_m = 13,33 µH; i_{Lm,min} = 2,4 A; i_{Lm,max} = 3,6 A.',
  },
  'QX221-2': {
    prompt:
      'Đề thi HK221 – Câu 2 (tái dựng từ đáp án): Cho bộ băm xung một chiều cầu H (Chopper 4 góc phần tư) lý tưởng cấp tải R–L–E với nguồn U_d = 200 V, R = 10 Ω, E = 50 V, điều khiển lưỡng cực (±U_d) với tỷ số đóng D = 0,4. Biết độ nhấp nhô dòng tải đỉnh–đỉnh (gần dạng tam giác) là Δi_o = 6 A. Tính điện áp tải trung bình U_o, dòng tải trung bình I_o và hai biên dòng i_{o,min}, i_{o,max}.',
    conditions: 'Chopper cầu H lý tưởng điều khiển lưỡng cực (±U_d), tải R–L–E ở trạng thái xác lập.',
    explanation:
      'Với điều khiển lưỡng cực: U_o = (2D − 1)·U_d = (0,8 − 1) × 200 = −40 V ⇒ I_o = (U_o − E)/R = (−40 − 50)/10 = −9 A. Hai biên dòng quanh I_o: i_{o,min} = −9 − 6/2 = −12 A và i_{o,max} = −9 + 6/2 = −6 A.',
    officialKeySummary: 'U_o = −40 V; I_o = −9 A; i_{o,min} = −12 A; i_{o,max} = −6 A.',
  },
  'QX221-5': {
    prompt:
      'Đề thi HK221 – Câu 5 (tái dựng từ đáp án): Cho bộ điều áp xoay chiều một pha dùng hai SCR mắc song song ngược cấp tải thuần trở R = 20 Ω từ nguồn xoay chiều hình sin có giá trị hiệu dụng U_s = 220 V, điều khiển đối xứng với góc kích α = 2π/5 (72°). Tính giá trị hiệu dụng điện áp tải U_o, công suất tác dụng P trên tải và hệ số công suất nguồn PF.',
    conditions: 'Mạch điều áp AC 1 pha 2 SCR lý tưởng, tải thuần trở R, điều khiển đối xứng góc α = 2π/5 rad.',
    explanation:
      'Áp dụng công thức điều áp 1 pha tải thuần trở R: U_o = 220·√[1 − 0,4 + sin(4π/5)/(2π)] ≈ 183,215 V; công suất tác dụng P = U_o²/R ≈ 1678,39 W; hệ số công suất nguồn PF = U_o/U_s ≈ 0,833.',
    officialKeySummary: 'U_o ≈ 183,22 V; P ≈ 1678,39 W; PF ≈ 0,833.',
  },
};

export function formatSourceExerciseConditions(q: SourceExerciseQuestion): string {
  if (EXAM_DRILL_COPY[q.id]) {
    return EXAM_DRILL_COPY[q.id].conditions;
  }
  if (q.chapter === 'DC-DC') {
    if (q.topology === 'buckboost') {
      return 'Mạch Buck–Boost đảo cực lý tưởng (CCM), hệ đơn vị SI; điện áp U_o có dấu âm, độ lớn |U_o| dương và I_o = |U_o|/R.';
    }
    return 'Mạch DC–DC lý tưởng (CCM), các đại lượng tính theo hệ đơn vị SI; độ nhấp nhô điện áp tính gần đúng bỏ qua ESR.';
  }
  if (q.chapter === 'DC-AC') {
    return 'Mạch nghịch lưu lý tưởng, các đại lượng tính theo hệ đơn vị SI (góc lệch pha φ_1 tính bằng độ).';
  }
  return 'Mạch lý tưởng, các đại lượng tính theo hệ đơn vị SI.';
}

export function formatSourceExerciseExplanation(q: SourceExerciseQuestion): string {
  if (EXAM_DRILL_COPY[q.id]) {
    return EXAM_DRILL_COPY[q.id].explanation;
  }
  const raw = q.explanation ?? '';
  if (raw.includes('F-buck-gain')) {
    const hasStateEq = raw.includes('LdiL/dt');
    return (
      'Áp dụng cân bằng volt–giây trên cuộn cảm D·(U_d − U_o) + (1 − D)·(−U_o) = 0 ⇒ U_o = D·U_d và cân bằng điện lượng tụ (i_C = i_L − I_o ⇒ I_L = I_o). Độ nhấp nhô dòng Δi_L = U_d·D(1 − D)/(L·f_s), độ nhấp nhô áp ΔU_o ≈ Δi_L/(8C·f_s) và điện cảm tới hạn L_crit = R(1 − D)/(2f_s).' +
      (hasStateEq ? ' Phương trình trạng thái: khi S đóng L·di_L/dt = U_d − u_o; khi S ngắt L·di_L/dt = −u_o; cả hai trạng thái C·du_o/dt = i_L − u_o/R.' : '')
    );
  }
  if (raw.includes('F-boost-gain')) {
    return 'Áp dụng cân bằng volt–giây trên cuộn cảm D·U_d + (1 − D)·(U_d − U_o) = 0 ⇒ U_o = U_d/(1 − D) và cân bằng điện lượng tụ (i_C = −I_o khi S đóng, i_C = i_L − I_o khi S ngắt ⇒ I_L = I_o/(1 − D), I_{D,tb} = I_o). Độ nhấp nhô dòng Δi_L = U_d·D/(L·f_s), độ nhấp nhô áp ΔU_o ≈ I_o·D/(C·f_s), điện áp khóa cực đại U_{S,off,max} = |u_{D,AK}|_max = U_o, ranh giới CCM–DCM: R_crit = 2Lf_s/[D(1 − D)²].';
  }
  if (raw.includes('F-buckboost-gain')) {
    const has30Pct = raw.includes('tăng 42.86%');
    return (
      'Áp dụng cân bằng volt–giây D·U_d − (1 − D)·|U_o| = 0 ⇒ U_o = −U_d·D/(1 − D) (đảo cực) và cân bằng điện lượng tụ (i_C = −I_o khi S đóng, i_C = i_L − I_o khi S ngắt ⇒ I_L = I_o/(1 − D)). Độ nhấp nhô dòng Δi_L = U_d·D/(L·f_s), độ nhấp nhô áp ΔU_o ≈ I_o·D/(C·f_s).' +
      (has30Pct
        ? ' Để giảm độ nhấp nhô áp 30% (tức ΔU_{o,mới} = 0,7·ΔU_o) khi giữ cố định các thông số khác, cần tăng điện dung C hoặc tần số đóng ngắt f_s lên 1/0,7 ≈ 1,4286 lần (tăng 42,86%, không phải tăng 30%).'
        : '')
    );
  }
  if (raw.includes('H bridge ±Ud; odd U_n')) {
    return 'Nghịch lưu cầu H sóng vuông lưỡng cực có hai mức điện áp ±U_d nên giá trị hiệu dụng toàn phần U_rms = U_d. Các hài bậc lẻ (n = 1, 3, 5, ...) có giá trị hiệu dụng U_{n,rms} = 2√2·U_d/(nπ); dòng điện mỗi bậc hài tính bằng I_n = U_{n,rms}/√(R² + (nωL)²).';
  }
  if (raw.includes('Cầu H bipolar ma Ud/√2')) {
    return 'Với nghịch lưu cầu H một pha điều chế SinPWM tuyến tính: U_{1,rms} = m_a·U_d/√2; dòng hài cơ bản I_{1,rms} = U_{1,rms}/√(R² + (2πf_1L)²); góc lệch pha φ_1 = arctan(2πf_1L/R) và chỉ số điều chế tần số m_f = f_c/f_1.';
  }
  if (raw.includes('Z1=sqrt(R²+(ωL)²)')) {
    return 'Tính độ lớn trở kháng hài cơ bản |Z_1| = √(R² + (2πf_1L)²), góc lệch pha φ_1 = arctan(2πf_1L/R), dòng hài cơ bản I_{1,rms} = U_{1,rms}/|Z_1|, công suất tác dụng cơ bản P_1 = R·I_{1,rms}² và hệ số công suất thành phần cơ bản PF_1 = cosφ_1 = R/|Z_1|.';
  }
  if (raw.includes('Y N cô lập, uAN=(2sA−sB−sC)')) {
    return 'Tải ba pha đấu sao cân bằng có trung tính N cô lập: u_{AN} = (2s_A − s_B − s_C)·U_d/3 (các mức ±U_d/3, ±2U_d/3). Ở chế độ 6 bước (180°): điện áp pha hài cơ bản U_{AN,1,rms} = √2·U_d/π, điện áp dây hài cơ bản U_{LL,1,rms} = √3·U_{AN,1,rms} = √6·U_d/π, dòng pha hài cơ bản I_{1,rms} = U_{AN,1,rms}/|Z_1|.';
  }
  if (raw.includes('Y: maUd/(2√2); √3 sang dây')) {
    return 'Nghịch lưu ba pha tải sao cân bằng điều chế SinPWM tuyến tính: điện áp pha hài cơ bản U_{AN,1,rms} = m_a·U_d/(2√2), điện áp dây hài cơ bản U_{LL,1,rms} = √3·U_{AN,1,rms}, dòng pha I_{1,rms} = U_{AN,1,rms}/|Z_1|, tần số sóng mang f_c = m_f·f_1. (Lưu ý: chỉ áp dụng Bảng 4.3 khi m_f lớn và là bội của 3.)';
  }
  return formatProseTerminology(raw, { chapter: q.chapter, topology: q.topology });
}

// ============================================================================
// 9. UNIFIED QUESTION DISPLAY RESOLVER (Single entry point for QuizView!)
// ============================================================================

export interface PolishedQuestionText {
  prompt: string;
  conditions: string | null;
  explanation: string;
  officialKeySummary?: string;
  preserveOriginalExam: boolean;
  relevance: RelevanceInfo;
}

export function getPolishedQuestionText(
  q: AnyQuestion,
  state?: SwitchingStateRecord,
): PolishedQuestionText {
  const relevance = getQuestionRelevance(q);

  if (q.type === 'formula' || q.type === 'mistake') {
    if (EXTRA_FORMULA_QUESTION_MAP[q.id]) {
      const c = EXTRA_FORMULA_QUESTION_MAP[q.id];
      return {
        prompt: c.prompt,
        conditions: c.conditions,
        explanation: c.explanation,
        preserveOriginalExam: false,
        relevance,
      };
    }
    if ('formula_id' in q && q.formula_id && FORMULA_DISPLAY_MAP[q.formula_id]) {
      const fc = FORMULA_DISPLAY_MAP[q.formula_id];
      return {
        prompt: fc.prompt,
        conditions: fc.conditions,
        explanation: fc.explanation,
        preserveOriginalExam: false,
        relevance,
      };
    }
  }

  if (q.type === 'circuit_identification') {
    const cInfo = CIRCUIT_RECOGNITION_VI[q.circuit_id];
    return {
      prompt: CIRCUIT_QUESTION_PROMPT,
      conditions: CIRCUIT_QUESTION_CONDITION,
      explanation: cInfo?.recognition ?? formatProseTerminology(q.explanation, { chapter: q.chapter, topology: q.topology }),
      preserveOriginalExam: false,
      relevance,
    };
  }

  if (q.type === 'switching_state') {
    const sw = formatSwitchingQuestionCopy(q, state);
    return {
      prompt: sw.prompt,
      conditions: sw.conditions,
      explanation: sw.explanation,
      preserveOriginalExam: false,
      relevance,
    };
  }

  if (q.type === 'waveform') {
    const wf = formatWaveformQuestionCopy(q);
    return {
      prompt: wf.prompt,
      conditions: wf.conditions,
      explanation: wf.explanation,
      preserveOriginalExam: false,
      relevance,
    };
  }

  if (q.type === 'calculation_template') {
    const ct = formatCalculationTemplateCopy(q);
    return {
      prompt: ct.prompt,
      conditions: ct.conditions,
      explanation: ct.explanation,
      preserveOriginalExam: false,
      relevance,
    };
  }

  if (q.type === 'theory') {
    if (EXTRA_THEORY_COPY[q.id]) {
      const et = EXTRA_THEORY_COPY[q.id];
      return {
        prompt: et.prompt,
        conditions: et.conditions,
        explanation: et.answer,
        preserveOriginalExam: false,
        relevance,
      };
    }
    // Original 100-question HCMUT bank (QT-001..QT-100): keep original prompt verbatim, polish answer/explanation!
    return {
      prompt: q.prompt,
      conditions: q.conditions ?? null,
      explanation: polishTheoryAnswerDisplay(q.id, q.explanation, { chapter: q.chapter, topology: q.topology }),
      preserveOriginalExam: typeof q.original_number === 'number',
      relevance,
    };
  }

  if (q.type === 'exam_drill') {
    const ex = EXAM_DRILL_COPY[q.id];
    if (ex) {
      return {
        prompt: ex.prompt,
        conditions: ex.conditions,
        explanation: ex.explanation,
        officialKeySummary: ex.officialKeySummary,
        preserveOriginalExam: false,
        relevance,
      };
    }
  }

  if (q.type === 'source_exercise') {
    return {
      prompt: q.prompt,
      conditions: formatSourceExerciseConditions(q),
      explanation: formatSourceExerciseExplanation(q),
      officialKeySummary: q.official_key_summary,
      preserveOriginalExam: true,
      relevance,
    };
  }

  return {
    prompt: formatProseTerminology(q.prompt, { chapter: q.chapter, topology: q.topology }),
    conditions: q.conditions ? formatProseTerminology(q.conditions, { chapter: q.chapter, topology: q.topology }) : null,
    explanation: formatProseTerminology(q.explanation, { chapter: q.chapter, topology: q.topology }),
    preserveOriginalExam: false,
    relevance,
  };
}
