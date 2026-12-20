import { SEARCH_SYNONYM_GROUPS } from './notation';

/**
 * Vietnamese diacritic-insensitive + symbol + bilingual alias search normalizer.
 * Supports queries in Vietnamese (with/without diacritics), English terms,
 * legacy symbols (Vs, Vo, vL, vD_AK, Vstress, Rcrit) AND standardized symbols (Ud, Uo, uL, uD,AK, ΔUo).
 */
export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/–|—|−/g, '-')
    .replace(/Δ|δ/g, 'delta ')
    .replace(/α/g, 'alpha ')
    .replace(/β/g, 'beta ')
    .replace(/φ|ϕ/g, 'phi ')
    .replace(/γ/g, 'gamma ')
    .replace(/ω/g, 'omega ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[{}\\^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toCompact(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/Δ|δ/g, 'delta')
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/φ|ϕ/g, 'phi')
    .replace(/γ/g, 'gamma')
    .replace(/ω/g, 'omega')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[{}\\^_\s,-]/g, '');
}

// Precompute normalized synonym groups once for O(1) lookup
const NORM_SYNONYM_GROUPS: Array<{ norm: string[]; compact: string[] }> = SEARCH_SYNONYM_GROUPS.map((grp) => ({
  norm: grp.map((s) => normalizeVietnamese(s)).filter(Boolean),
  compact: grp.map((s) => toCompact(s)).filter(Boolean),
}));

// Multi-word synonym phrases sorted longest-first so compound bilingual queries
// like "buck reverse blocking voltage" or "boost do don song" match seamlessly.
const MULTI_WORD_PHRASES: Array<{ phrase: string; groupIdx: number }> = NORM_SYNONYM_GROUPS.flatMap(
  (grp, groupIdx) => grp.norm.filter((p) => p.includes(' ')).map((phrase) => ({ phrase, groupIdx })),
).sort((a, b) => b.phrase.length - a.phrase.length);

function groupMatchesHaystack(groupIdx: number, haystack: string, compactHaystack: string): boolean {
  const grp = NORM_SYNONYM_GROUPS[groupIdx];
  for (let i = 0; i < grp.norm.length; i++) {
    if (haystack.includes(grp.norm[i]) || (grp.compact[i].length > 0 && compactHaystack.includes(grp.compact[i]))) {
      return true;
    }
  }
  return false;
}

function matchTokenOrSynonyms(
  tokNorm: string,
  tokCompact: string,
  haystack: string,
  compactHaystack: string,
): boolean {
  if (haystack.includes(tokNorm)) return true;
  if (tokCompact.length > 0 && compactHaystack.includes(tokCompact)) return true;

  for (let gIdx = 0; gIdx < NORM_SYNONYM_GROUPS.length; gIdx++) {
    const grp = NORM_SYNONYM_GROUPS[gIdx];
    const inGrp =
      grp.norm.includes(tokNorm) || (tokCompact.length >= 2 && grp.compact.includes(tokCompact));
    if (inGrp && groupMatchesHaystack(gIdx, haystack, compactHaystack)) {
      return true;
    }
  }
  return false;
}

export function matchesSearchQuery(query: string, ...fields: Array<string | undefined | null>): boolean {
  const normQ = normalizeVietnamese(query);
  if (!normQ) return true;
  const compactQ = toCompact(query);

  const rawJoined = fields.filter(Boolean).join(' ');
  const haystack = normalizeVietnamese(rawJoined);
  const compactHaystack = toCompact(rawJoined);

  // Direct full-query match or exact single-group synonym match
  if (matchTokenOrSynonyms(normQ, compactQ, haystack, compactHaystack)) {
    return true;
  }

  // Greedily consume known multi-word synonym phrases (e.g. "reverse blocking voltage", "do don song")
  let remaining = ` ${normQ} `;
  const requiredGroups = new Set<number>();
  for (const { phrase, groupIdx } of MULTI_WORD_PHRASES) {
    const needle = ` ${phrase} `;
    if (remaining.includes(needle)) {
      requiredGroups.add(groupIdx);
      remaining = remaining.split(needle).join(' ');
    }
  }

  for (const gIdx of requiredGroups) {
    if (!groupMatchesHaystack(gIdx, haystack, compactHaystack)) {
      return false;
    }
  }

  // Match all remaining individual tokens (directly or via synonym groups)
  const tokens = remaining.trim().split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    const compactTok = tok.replace(/[-_]/g, '');
    return matchTokenOrSynonyms(tok, compactTok, haystack, compactHaystack);
  });
}

export const CHAPTER_LABELS: Record<string, string> = {
  General: 'Đại lượng nền',
  'DC-DC': 'Ch.3: DC–DC',
  'DC-AC': 'Ch.4: Nghịch lưu (DC–AC)',
  'AC-AC': 'Ch.5: Điều áp AC–AC',
};

export const TOPOLOGY_LABELS: Record<string, string> = {
  general: 'Tổng quát',
  buck: 'Bộ giảm áp (Buck)',
  boost: 'Bộ tăng áp (Boost)',
  buckboost: 'Bộ tăng–giảm áp đảo cực (Buck–Boost)',
  chopper_buck: 'Chopper giảm áp (1 góc phần tư)',
  chopper_boost: 'Chopper tăng áp tái sinh',
  chopper_current: 'Chopper đảo dòng (2 góc phần tư)',
  chopper_voltage: 'Chopper đảo áp (2 góc phần tư)',
  chopper_h: 'Chopper cầu H (4 góc phần tư)',
  cuk: 'Bộ biến đổi Ćuk (Bổ trợ)',
  flyback: 'Nguồn cách ly Flyback',
  forward: 'Nguồn cách ly Forward',
  iso_pushpull: 'Nguồn cách ly đẩy–kéo (Push-pull)',
  iso_half: 'Nguồn cách ly bán cầu',
  iso_full: 'Nguồn cách ly cầu H',
  inv_half: 'Nghịch lưu bán cầu 1 pha',
  inv_h: 'Nghịch lưu cầu H 1 pha',
  inv_3y: 'Nghịch lưu 3 pha (tải Y)',
  inv_3delta: 'Nghịch lưu 3 pha (tải Δ)',
  ac_scr: 'Điều áp AC 1 pha (2 SCR)',
  ac_triac: 'Điều áp AC dùng TRIAC',
  ac_ssr: 'Đóng ngắt chu kỳ nguyên',
  ac_semiscr: 'Điều áp bất đối xứng (SCR + Diode)',
  ac_3y: 'Điều áp AC 3 pha (tải Y)',
  ac_3delta: 'Điều áp AC 3 pha (tải Δ — tham khảo)',
};

export const MODE_LABELS: Record<string, string> = {
  mixed: 'Ôn tổng hợp',
  formula_recall: 'Ghi nhớ công thức',
  formula_mcq: 'Trắc nghiệm công thức',
  circuit_identification: 'Nhận diện sơ đồ mạch',
  switching_state: 'Trạng thái đóng ngắt',
  waveform: 'Nhận diện dạng sóng',
  theory: 'Lý thuyết (100+ câu)',
  quick_calculation: 'Tính nhanh & Đề thi cũ',
  source_exercise: 'Bài tập tự luận (100 bài)',
  mistake: 'Lỗi hay sai (18 dạng)',
};

export const METHOD_LABELS: Record<string, string> = {
  all: 'Tất cả phương pháp',
  general: 'Chung / Cơ bản',
  square: 'Sóng vuông / 6 bước',
  spwm: 'Điều chế SinPWM',
  bipolar: 'PWM lưỡng cực',
  unipolar: 'PWM đơn cực',
  R: 'AC–AC tải thuần trở R',
  L: 'AC–AC tải thuần cảm L',
  RL: 'AC–AC tải R–L',
};

export const METHOD_BADGE_LABELS: Record<string, string> = {
  square: 'Sóng vuông / 6 bước',
  spwm: 'SinPWM',
  SPWM: 'SinPWM',
  bipolar: 'PWM lưỡng cực',
  unipolar: 'PWM đơn cực',
  R: 'Tải thuần trở R',
  L: 'Tải thuần cảm L',
  RL: 'Tải R–L',
};
