/**
 * Centralized Power Electronics Notation & Terminology Display Layer (EE2021 – HCMUT).
 *
 * Strictly a DISPLAY & SEARCH-ALIAS layer:
 * - Never mutates raw JSON datasets, question IDs, solver variable names, or calculation formulas.
 * - Harmonizes displayed notation with GS.TS Lê Minh Phương's PPTX slides, Slide Chuong-3/4/5 PDFs,
 *   and HCMUT official final exams (HK241, CK182, CK231).
 * - Context-aware: distinguishes DC source (U_d) vs switch off-state voltage (U_{S,off,max}) vs
 *   AC source RMS (U_s), signed reverse diode voltage (u_{D,AK} < 0) vs maximum reverse blocking
 *   magnitude (|u_{D,AK}|_max > 0), and preserves verbatim original exam/bank prompt conventions.
 */

export interface NotationContext {
  chapter?: string;
  topology?: string;
  /** True when rendering verbatim original bank (QB-*, QT-*) or past-exam (QX*) prompts. */
  preserveOriginalExam?: boolean;
}

export interface NotationGlossaryEntry {
  id: string;
  category:
    | 'source_output'
    | 'value_type'
    | 'blocking_stress'
    | 'modulation_angle'
    | 'terminology'
    | 'convention';
  oldSymbols: string[];
  standardSymbol: string;
  standardLatex?: string;
  nameVi: string;
  englishTerms: string[];
  unit: string;
  physicalContext: string;
  sourceRef: string;
  confusionWarning?: string;
  searchAliases: string[];
}

export interface SignalDisplayInfo {
  symbol: string;
  symbolHtml: string;
  latex: string;
  nameVi: string;
  oldAlias?: string;
}

export interface FieldDisplayInfo {
  plainSymbol: string;
  symbolHtml: string;
  labelVi: string;
  oldAlias?: string;
}

/**
 * Single source of truth for old -> standardized EE2021 symbols & Vietnamese terminology.
 * Used for:
 * 1) Reference tab "Quy ước & Ký hiệu"
 * 2) Bi-directional search aliasing (old symbols, new symbols, English, Vietnamese +/- diacritics)
 * 3) Consistent labeling across Formula, Circuit, Switching, Waveform, and Calculation views.
 */
export const NOTATION_GLOSSARY: NotationGlossaryEntry[] = [
  // --- 1. Nguồn & Đầu ra ---
  {
    id: 'N-ud',
    category: 'source_output',
    oldSymbols: ['V_s', 'Vs', 'V_{in}', 'Vin', 'V_d', 'Vdc', 'U_{DC}'],
    standardSymbol: 'Ud',
    standardLatex: 'U_d',
    nameVi: 'Điện áp nguồn một chiều (DC bus)',
    englishTerms: ['DC input voltage', 'DC bus voltage', 'DC supply voltage'],
    unit: 'V',
    physicalContext: 'Mạch DC–DC (Buck, Boost, Buck–Boost, Chopper, nguồn cách ly) và bus DC của nghịch lưu DC–AC.',
    sourceRef: 'Slide Chuong-3.pdf (tr.23–33), HK241 (Câu 1–4), CK182 (Câu 1,2,4,6); PPTX 8–11 dùng lẫn U_DC/V_s/V_d/V_in.',
    confusionWarning: 'Không thay U_d cho điện áp nguồn xoay chiều U_s ở Chương 5 (AC–AC) và không nhầm với điện áp khóa U_S.',
    searchAliases: ['vs', 'v_s', 'vin', 'v_in', 'vd', 'vdc', 'ud', 'u_d', 'u_dc', 'nguon dc', 'dc bus', 'dien ap nguon'],
  },
  {
    id: 'N-uo',
    category: 'source_output',
    oldSymbols: ['V_o', 'Vo', 'U_t'],
    standardSymbol: 'Uo',
    standardLatex: 'U_o',
    nameVi: 'Điện áp đầu ra (trung bình ở DC–DC; hiệu dụng ở AC–AC)',
    englishTerms: ['output voltage', 'average output voltage', 'load RMS voltage'],
    unit: 'V',
    physicalContext: 'DC–DC: trị trung bình có dấu U_o (Buck–Boost đảo cực có U_o < 0, độ lớn |U_o|). AC–AC: trị hiệu dụng trên tải U_o (hoặc U_t).',
    sourceRef: 'Slide Chuong-3.pdf (s45–66), HK241 (Câu 1–2), CK182 (Câu 2).',
    confusionWarning: 'Ở Buck–Boost: phân biệt điện áp có dấu U_o = −U_d·D/(1−D) < 0 với độ lớn |U_o| = U_d·D/(1−D) > 0.',
    searchAliases: ['vo', 'v_o', 'uo', 'u_o', 'ut', 'v_abs', 'dien ap dau ra', 'ap ra', 'ap tai', 'output voltage'],
  },
  {
    id: 'N-us',
    category: 'source_output',
    oldSymbols: ['U', 'V_s (AC)'],
    standardSymbol: 'Us, Um',
    standardLatex: 'U_s,\\; U_m=\\sqrt{2}U_s',
    nameVi: 'Điện áp nguồn xoay chiều (hiệu dụng U_s, biên độ U_m)',
    englishTerms: ['AC source RMS voltage', 'AC peak voltage'],
    unit: 'V',
    physicalContext: 'Chương 5 (Điều áp AC–AC): u_s(t) = U_m·sin(ωt) = √2·U_s·sin(ωt).',
    sourceRef: 'PPTX 7 (AC–AC, s20/26 dùng U_s), Slide Chuong-5.pdf (U, U_m), CK182 (Câu 3).',
    confusionWarning: 'U_s là trị hiệu dụng nguồn AC (220 V); biên độ đỉnh là U_m = √2·U_s ≈ 311 V.',
    searchAliases: ['us', 'u_s', 'um', 'u_m', 'nguon ac', 'dien ap luoi', 'bien do nguon'],
  },
  {
    id: 'N-inst',
    category: 'value_type',
    oldSymbols: ['v_L', 'vL', 'v_S', 'vS', 'v_o', 'v_C', 'v_{T1}', 'v_{T2}'],
    standardSymbol: 'u, i',
    standardLatex: 'u_L,\\; u_S,\\; u_o,\\; u_C,\\; u_{T1},\\; i_L,\\; i_S,\\; i_D,\\; i_C',
    nameVi: 'Điện áp và dòng điện tức thời (chữ thường)',
    englishTerms: ['instantaneous voltage', 'instantaneous current'],
    unit: 'V, A',
    physicalContext: 'Biến thiên theo thời gian t hoặc góc pha θ = ωt trong một chu kỳ đóng ngắt / chu kỳ cơ bản.',
    sourceRef: 'PPTX 2 (s13–17), Slide Chuong-3.pdf (s45–61), Slide Chuong-4_P1.pdf, CK182 (Hình 2).',
    confusionWarning: 'Chữ thường (u, i) là giá trị tức thời có dấu; chữ HOA (U, I) là trị trung bình, hiệu dụng hoặc biên độ/cực đại.',
    searchAliases: ['vl', 'v_l', 'ul', 'u_l', 'vs_sw', 'us_sw', 'u_s', 'uc', 'vc', 'ut1', 'vt1', 'tuc thoi', 'instantaneous'],
  },
  // --- 2. Phân biệt Trung bình / Hiệu dụng / Biên độ / Cực đại ---
  {
    id: 'N-avg',
    category: 'value_type',
    oldSymbols: ['I_{T,av}', 'U_{o,av}', 'I_{S,avg}', 'I_{D,avg}', 'I_{VAV}'],
    standardSymbol: 'x̄, Uo, IL, I_tb',
    standardLatex: '\\bar{x},\\; U_o,\\; I_L,\\; I_{S,\\mathrm{tb}},\\; I_{D,\\mathrm{tb}},\\; I_{T,\\mathrm{tb}}',
    nameVi: 'Giá trị trung bình (Average / thành phần DC)',
    englishTerms: ['average value', 'mean value', 'DC component'],
    unit: 'V, A',
    physicalContext: 'Tích phân có dấu trên đúng 1 chu kỳ T chia cho T. Dòng trung bình qua tụ C bằng 0, áp trung bình trên cuộn cảm L bằng 0 ở xác lập.',
    sourceRef: 'PPTX 2 (s13–16), Slide Chuong-3.pdf (s47), Slide Chuong-5.pdf (s4).',
    confusionWarning: 'Không dùng công thức trung bình (D·I_L) để tính trị hiệu dụng qua khóa (phải là √D·I_{L,rms}).',
    searchAliases: ['avg', 'av', 'tb', 'trung binh', 'average', 'mean', 'is_avg', 'id_avg', 'it_av', 'uo_av'],
  },
  {
    id: 'N-rms',
    category: 'value_type',
    oldSymbols: ['U_{rms}', 'U_{1,rms}', 'U_{n,rms}', 'I_{S,rms}', 'I_{VRMS}'],
    standardSymbol: 'U_rms vs U_1,rms',
    standardLatex: 'U_{\\mathrm{rms}},\\; U_{1,\\mathrm{rms}},\\; U_{h,\\mathrm{rms}},\\; I_{S,\\mathrm{rms}}',
    nameVi: 'Giá trị hiệu dụng toàn phần (RMS) và hiệu dụng hài cơ bản',
    englishTerms: ['root mean square', 'total RMS', 'fundamental RMS', 'effective value'],
    unit: 'V, A',
    physicalContext: 'RMS toàn phần tính trên mọi thành phần hài (Parseval: X² = X₀² + ΣX_n²). RMS cơ bản chỉ lấy hài bậc 1 (n=1).',
    sourceRef: 'PPTX 2 (s14–19), Slide Chuong-4_P1.pdf, Chuong 5_P2.pdf (s40, 54, 67).',
    confusionWarning: 'Lỗi hay gặp (M-rms): Cầu H bipolar ±U_d có RMS toàn phần = U_d (không phụ thuộc m_a), còn RMS hài cơ bản = m_a·U_d/√2!',
    searchAliases: ['rms', 'hieu dung', 'toan phan', 'co ban', 'fundamental', 'u1', 'u1_rms', 'u_rms', 'is_rms', 'id_rms'],
  },
  {
    id: 'N-amp',
    category: 'value_type',
    oldSymbols: ['U_{m(n)}', 'U_{1m}', '\\hat{X}_n', 'peak'],
    standardSymbol: 'X̂n, Um',
    standardLatex: '\\hat{X}_n,\\; \\hat{U}_{Ao,h},\\; U_m',
    nameVi: 'Biên độ sóng hình sin / biên độ hài bậc n (Peak amplitude)',
    englishTerms: ['amplitude', 'peak amplitude', 'harmonic peak'],
    unit: 'V, A',
    physicalContext: 'Ký hiệu dấu mũ (ˆ) hoặc chỉ số m là BIÊN ĐỘ của một thành phần hình sin thuần túy: X_n (RMS) = X̂_n / √2.',
    sourceRef: 'Chuong 5_P2.pdf (s32, 36, 50: (Û_Ao)_h), HK241 (Câu 3 Bảng 1), CK182 (Câu 3: I_{1m}).',
    confusionWarning: 'Phân biệt bắt buộc 3 bảng hài SinPWM: Bảng 4.1 (1 pha bán cầu) chuẩn hóa biên độ/(U_d/2) → RMS = k_h·U_d/(2√2); Bảng 4.2 (1 pha cầu H) chuẩn hóa biên độ/U_d → RMS = k_h·U_d/√2; Bảng 4.3 (3 pha) đã là RMS áp dây/U_d → KHÔNG chia √2!',
    searchAliases: ['bien do', 'amplitude', 'peak', 'hat', 'dinh', 'bang hai', 'harmonic'],
  },
  {
    id: 'N-minmax',
    category: 'value_type',
    oldSymbols: ['i_{L,peak}', 'I_{max}', 'I_{min}', 'imax', 'imin', 'iL_min', 'iL_max'],
    standardSymbol: 'iL,max, iL,min',
    standardLatex: 'i_{L,\\max}=I_L+\\frac{\\Delta i_L}{2},\\quad i_{L,\\min}=I_L-\\frac{\\Delta i_L}{2}',
    nameVi: 'Giá trị cực đại và cực tiểu tức thời của dòng cuộn cảm',
    englishTerms: ['peak inductor current', 'maximum current', 'minimum current'],
    unit: 'A',
    physicalContext: 'Trong DC–DC chế độ dòng liên tục (CCM), dòng cuộn cảm dạng tam giác đối xứng quanh I_L với độ nhấp nhô đỉnh–đỉnh Δi_L.',
    sourceRef: 'PPTX 10 (s11), PPTX 11 (s12), Slide Chuong-3.pdf (s49, 57, 64), HK241 (Câu 1).',
    confusionWarning: 'Phải cộng/trừ Δi_L / 2 (một nửa độ nhấp nhô đỉnh–đỉnh), KHÔNG cộng/trừ cả Δi_L!',
    searchAliases: ['imax', 'imin', 'il_max', 'il_min', 'cuc dai', 'cuc tieu', 'peak', 'bien dong'],
  },
  // --- 3. Điện áp ngược CÓ DẤU vs Độ lớn khóa ngược CỰC ĐẠI ---
  {
    id: 'N-rev-signed',
    category: 'blocking_stress',
    oldSymbols: ['vD_AK', 'v_{D,AK}', 'u_{AK}'],
    standardSymbol: 'uD,AK (có dấu)',
    standardLatex: 'u_{D,AK} < 0',
    nameVi: 'Điện áp tức thời có dấu trên diode (Anode − Cathode)',
    englishTerms: ['signed diode voltage', 'anode-cathode voltage', 'reverse bias voltage'],
    unit: 'V',
    physicalContext: 'Tính theo chiều chuẩn A → K. Khi diode dẫn lý tưởng: u_{D,AK} = 0. Khi diode khóa ngược: u_{D,AK} < 0 (Buck: −U_d; Boost: −U_o; Buck–Boost: −(U_d+|U_o|)).',
    sourceRef: 'PPTX 3 (Diode: U_{AK} < 0 phân cực ngược), CK182 (Hình 2: +u_D− theo A→K).',
    confusionWarning: 'Phân biệt bắt buộc: u_{D,AK} mang dấu ÂM khi diode khóa ngược, khác với độ lớn định mức áp ngược luôn DƯƠNG.',
    searchAliases: ['vd_ak', 'ud_ak', 'uak', 'u_ak', 'co dau', 'phan cuc nguoc', 'signed', 'reverse bias', 'diode'],
  },
  {
    id: 'N-rev-mag',
    category: 'blocking_stress',
    oldSymbols: ['V_{D,reverse}', 'V_{S,off}', 'Vstress', 'V_{RRM}', 'U_{RWM}'],
    standardSymbol: 'US,off,max ; |uD,AK|max',
    standardLatex: 'U_{S,\\mathrm{off},\\max},\\quad |u_{D,AK}|_{\\max}',
    nameVi: 'Độ lớn điện áp khóa cực đại trên khóa S và điện áp khóa ngược cực đại trên diode D',
    englishTerms: ['reverse blocking voltage', 'switch stress', 'off-state blocking voltage', 'peak inverse voltage', 'PIV'],
    unit: 'V',
    physicalContext: 'Giá trị ĐỘ LỚN DƯƠNG lớn nhất mà khóa bán dẫn / diode phải chịu ở trạng thái ngắt, dùng chọn điện áp định mức linh kiện (Buck: U_d; Boost: U_o; Buck–Boost: U_d+|U_o|).',
    sourceRef: 'PPTX 3 (Khả năng chịu áp ngược V_{RM}/V_{RRM}), PPTX 11 (s24: v_A = V_{in}+V_o), Slide Chuong-5.pdf (s18: U_{DRM}=U_{RRM}).',
    confusionWarning: 'Đây là ĐỘ LỚN DƯƠNG (> 0). Không nhầm với điện áp tức thời có dấu u_{D,AK} < 0.',
    searchAliases: [
      'reverse blocking voltage',
      'switch stress',
      'vstress',
      'v_s_off',
      'vs_off',
      'v_d_reverse',
      'vd_reverse',
      'dien ap khoa nguoc',
      'khoa nguoc cuc dai',
      'ap khoa',
      'dien ap nguoc',
      'blocking',
      'stress',
      'urrm',
      'vrrm',
      'piv',
    ],
  },
  // --- 4. Độ nhấp nhô, Ranh giới, Điều chế & Góc pha ---
  {
    id: 'N-ripple',
    category: 'terminology',
    oldSymbols: ['delta', 'delta_iL', 'rippleV', 'delta_Vo', '\\Delta V_o'],
    standardSymbol: 'ΔiL, ΔUo',
    standardLatex: '\\Delta i_L,\\quad \\Delta U_o',
    nameVi: 'Độ nhấp nhô đỉnh–đỉnh (dòng điện cảm / điện áp đầu ra)',
    englishTerms: ['ripple', 'peak-to-peak ripple', 'current ripple', 'voltage ripple'],
    unit: 'A, V',
    physicalContext: 'Hiệu số đỉnh–đỉnh trong 1 chu kỳ T_s: Δi_L = i_{L,max} − i_{L,min}; ΔU_o = u_{o,max} − u_{o,min}.',
    sourceRef: 'PPTX 10–11 ("Độ nhấp nhô"), Slide Chuong-3.pdf ("Độ biến thiên / Dợn sóng"), HK241 (Câu 1).',
    confusionWarning: 'Δ luôn là đỉnh–đỉnh (peak-to-peak), KHÔNG phải biên độ một phía (Δ/2).',
    searchAliases: ['ripple', 'ripplev', 'delta', 'delta_il', 'delta_vo', 'delta_uo', 'nhap nho', 'don song', 'gon song', 'gon', 'dinh dinh', 'peak-to-peak'],
  },
  {
    id: 'N-duty',
    category: 'modulation_angle',
    oldSymbols: ['D', '\\gamma', 'k'],
    standardSymbol: 'D = ton / Ts',
    standardLatex: 'D=\\frac{t_{\\mathrm{on}}}{T_s}\\;(\\equiv \\gamma,\\; k)',
    nameVi: 'Tỷ số thời gian đóng (Duty cycle / tỉ số điều chế DC–DC)',
    englishTerms: ['duty cycle', 'duty ratio'],
    unit: 'không thứ nguyên (0 < D < 1)',
    physicalContext: 'Tỷ số giữa thời gian khóa dẫn t_on và chu kỳ đóng ngắt T_s = 1/f_s.',
    sourceRef: 'PPTX 8 (s20), PPTX 10–11 (D), CK182 & CK231 (D); Slide Chuong-3.pdf & HK241 dùng γ; PPTX 8–9 chopper dùng k.',
    confusionWarning: 'Các nguồn môn học dùng D, γ hoặc k cho cùng ý nghĩa vật lý t_on/T_s. Không nhầm với tỉ số điều chế biên độ m_a của PWM.',
    searchAliases: ['duty', 'duty cycle', 'duty ratio', 'ty so dong', 'ti so dong', 'ti so dieu che', 'gamma', 'ton/ts', 'd'],
  },
  {
    id: 'N-crit',
    category: 'terminology',
    oldSymbols: ['Rcrit', 'Lcrit', 'L_{min}', 'I_{LB}', 'Iocrit'],
    standardSymbol: 'Rcrit, Lcrit (Lmin)',
    standardLatex: 'R_{\\mathrm{crit}},\\; L_{\\mathrm{crit}}\\;(L_{\\min})',
    nameVi: 'Giá trị tới hạn tại ranh giới CCM–DCM (biên dòng liên tục)',
    englishTerms: ['critical resistance', 'critical inductance', 'boundary CCM/DCM'],
    unit: 'Ω, H, A',
    physicalContext: 'Ranh giới khi i_{L,min} = 0 ⇔ I_L = Δi_L / 2. Để đảm bảo CCM: L ≥ L_crit (tải đủ nặng: R ≤ R_crit, I_o ≥ I_{o,crit}).',
    sourceRef: 'Slide Chuong-3.pdf (L_min: s49, 57, 64), CK182 (Câu 2: L_min), PPTX 10–11 (I_LB, L_min), BANK (R_crit, L_crit).',
    confusionWarning: 'R tăng (tải nhẹ) → dễ rơi vào DCM! Lưu ý lỗi in trong PPTX 9 s20–21 ghi "L lớn nhất" — đúng vật lý là L NHỎ NHẤT để giữ CCM.',
    searchAliases: ['rcrit', 'lcrit', 'lmin', 'l_min', 'iocrit', 'ilb', 'toi han', 'ranh gioi', 'boundary', 'critical', 'ccm', 'dcm'],
  },
  {
    id: 'N-ma-mf',
    category: 'modulation_angle',
    oldSymbols: ['m_a', 'm_f', 'f_c', 'f_s'],
    standardSymbol: 'ma, mf',
    standardLatex: 'm_a=\\frac{\\hat{U}_{\\mathrm{ref}}}{\\hat{U}_{\\mathrm{tri}}},\\quad m_f=\\frac{f_c}{f_1}',
    nameVi: 'Tỉ số điều chế biên độ m_a và tỉ số điều chế tần số m_f (SPWM)',
    englishTerms: ['amplitude modulation ratio', 'frequency modulation ratio', 'carrier frequency', 'overmodulation'],
    unit: 'không thứ nguyên',
    physicalContext: 'Vùng tuyến tính: 0 ≤ m_a ≤ 1; Quá điều chế (overmodulation): m_a > 1. Tần số sóng mang f_c (slide viết f_s) = m_f·f_1.',
    sourceRef: 'Chuong 5_P2.pdf (s32, 42, 67–69), HK241 (Câu 3, 4), dap an ee2021.pdf (Câu 3).',
    confusionWarning: 'Không nhầm m_a (tỉ số biên độ → quyết định độ lớn áp hài cơ bản) với m_f (tỉ số tần số → quyết định vị trí bậc hài quanh j·m_f ± k).',
    searchAliases: ['ma', 'mf', 'm_a', 'm_f', 'ti so dieu che', 'bien do', 'tan so', 'song mang', 'carrier', 'overmodulation', 'qua dieu che', 'spwm', 'pwm'],
  },
  {
    id: 'N-line-phase',
    category: 'convention',
    oldSymbols: ['u_{AO}', 'u_{AN}', 'u_{AB}', 'U_{LL}', 'U_{ph}', 'U_{ta}'],
    standardSymbol: 'uAO / uAN / uAB',
    standardLatex: 'u_{AO}=\\left(s_A-\\tfrac12\\right)U_d,\\; u_{AN}=\\frac{2s_A-s_B-s_C}{3}U_d,\\; u_{AB}=(s_A-s_B)U_d',
    nameVi: 'Phân biệt điện áp cực (u_AO), điện áp pha (u_AN) và điện áp dây (u_AB)',
    englishTerms: ['pole voltage', 'phase voltage', 'line-to-line voltage', 'floating neutral', 'common-mode voltage'],
    unit: 'V',
    physicalContext: 'Nghịch lưu 3 pha tải Y có trung tính N nổi: u_AO đo tới trung điểm O của bus DC; u_AN = u_AO − u_NO là áp pha tải; u_AB = u_AO − u_BO là áp dây.',
    sourceRef: 'Slide Chuong-4_P1.pdf, Chuong 5_P2.pdf (s66–68), CK182 (Câu 6), HK241 (Câu 4).',
    confusionWarning: 'Tính dòng pha RL phải chia điện áp PHA U_AN cho |Z_n|, KHÔNG lấy điện áp DÂY U_AB! Với hài không phải bội 3 (nontriplen): U_LL = √3·U_pha.',
    searchAliases: ['uan', 'uab', 'uao', 'ull', 'uph', 'ap pha', 'ap day', 'ap cuc', 'pole', 'phase', 'line-to-line', 'trung tinh noi', 'common mode', 'uno'],
  },
  {
    id: 'N-sw-state',
    category: 'terminology',
    oldSymbols: ['switching state', 'gate', 'conducting'],
    standardSymbol: 'Trạng thái đóng ngắt',
    standardLatex: 's_A, s_B, s_C \\in \\{0, 1\\}',
    nameVi: 'Trạng thái đóng ngắt — phân biệt xung kích (gate) và van thực sự dẫn',
    englishTerms: ['switching state', 'gate signal', 'conducting device', 'freewheeling diode', 'dead-time', 'shoot-through'],
    unit: 'bit (0/1)',
    physicalContext: 'Xung gate xác định điện áp cực; CHIỀU DÒNG ĐIỆN thực tế quyết định transistor S hay diode hồi tiếp (đối song) D dẫn. Dòng qua diode luôn dương theo chiều A → K.',
    sourceRef: 'Slide Chuong-3.pdf (s18, 26), Slide Chuong-4_P1.pdf, CK182 (Câu 4).',
    confusionWarning: 'Hai khóa cùng một nhánh (vd S1 & S4) không bao giờ bật đồng thời để tránh ngắn mạch nhánh (shoot-through); thực tế cần thời gian chết (dead-time).',
    searchAliases: ['switching state', 'trang thai dong ngat', 'trang thai khoa', 'gate', 'xung kich', 'van dan', 'freewheeling', 'hoi tiep', 'dead-time', 'thoi gian chet', 'shoot-through', 'ngan mach nhanh'],
  },
  {
    id: 'N-ac-angles',
    category: 'modulation_angle',
    oldSymbols: ['\\alpha', '\\beta', '\\varphi', 'PF'],
    standardSymbol: 'α, β, φ',
    standardLatex: '\\alpha,\\; \\beta,\\; \\varphi=\\tan^{-1}(\\omega L/R)',
    nameVi: 'Góc điều khiển (góc kích α), góc tắt dòng β và góc pha tải φ',
    englishTerms: ['firing angle', 'trigger angle', 'extinction angle', 'load phase angle', 'power factor'],
    unit: 'rad hoặc độ (°)',
    physicalContext: 'Điều áp AC–AC tải RL: α > φ → dòng gián đoạn, điều khiển được điện áp tải (dẫn từ α đến β); α ≤ φ (gate kéo dài) → dòng liên tục, u_o = u_s.',
    sourceRef: 'PPTX 7 (AC–AC, s20–27), Slide Chuong-5.pdf (s12–14), CK182 (Câu 3), dap an ee2021.pdf (Câu 5).',
    confusionWarning: 'Tải thuần L chỉ điều khiển được khi α > π/2 (β = 2π − α). Tải R có β = π và hệ số công suất tổng PF = U_o/U_s ≠ cos α!',
    searchAliases: ['alpha', 'beta', 'phi', 'goc kich', 'goc dieu khien', 'goc tat', 'firing angle', 'extinction angle', 'he so cong suat', 'pf'],
  },
  {
    id: 'N-numbering',
    category: 'convention',
    oldSymbols: ['S1..S6', 'T1..T6', 'Q1..Q4', '0 / N / n'],
    standardSymbol: 'S1..S6, D1..D6',
    standardLatex: 'A:(S_1,S_4),\\; B:(S_3,S_6),\\; C:(S_5,S_2)',
    nameVi: 'Quy ước đánh số khóa bán dẫn, nút nguồn và trục góc phần tư',
    englishTerms: ['switch numbering', 'quadrant convention', 'antiparallel diode'],
    unit: 'quy ước sơ đồ',
    physicalContext: 'Nghịch lưu 3 pha & cầu H chuẩn dùng S1/S4 (nhánh A), S3/S6 (nhánh B), S5/S2 (nhánh C) — khớp Slide Chuong-4_P1, Chuong 5_P2, CK182. Lưu ý: CK231 viết T1..T6; mạch Chopper đảo dòng trong gói dùng S1/S2 còn slide dùng S1/S4.',
    sourceRef: 'Slide Chuong-4_P1.pdf, Chuong 5_P2.pdf (s63), CK182 (Hình 4, 6), PPTX 8 (s44), GLOSSARY.md.',
    confusionWarning: 'Góc phần tư: gói dữ liệu & GLOSSARY đặt trục U thẳng đứng, I nằm ngang (Q-II: U+, I−); Slide Chuong-3.pdf vẽ ngược trục (I_t đứng, U_t ngang) nhưng ý nghĩa công suất P = U·I vẫn hoàn toàn giống nhau!',
    searchAliases: ['danh so khoa', 's1', 's4', 't1', 'goc phan tu', 'quadrant', 'truc', 'quy uoc', 'switch numbering'],
  },
];

/**
 * Bi-directional alias groups for search expansion.
 * Any token matching one member of a group will also match records containing any other member.
 */
export const SEARCH_SYNONYM_GROUPS: string[][] = [
  ['ud', 'u_d', 'vs', 'v_s', 'vin', 'v_in', 'vdc', 'u_dc', 'nguon dc'],
  ['uo', 'u_o', 'vo', 'v_o', 'ut', 'dien ap ra', 'ap dau ra'],
  ['ul', 'u_l', 'vl', 'v_l', 'vl_on', 'vl_off'],
  ['us', 'u_s', 'nguon ac'],
  ['ud_ak', 'vd_ak', 'uak', 'u_ak', 'phan cuc nguoc', 'ap nguoc co dau'],
  [
    'reverse blocking',
    'reverse blocking voltage',
    'switch stress',
    'vstress',
    'v_s_off',
    'v_d_reverse',
    'u_s_off_max',
    'khoa nguoc',
    'ap khoa',
    'dien ap khoa',
    'dien ap nguoc',
    'stress',
    'blocking',
  ],
  ['ripple', 'ripplev', 'delta', 'delta_il', 'delta_vo', 'delta_uo', 'nhap nho', 'do nhap nho', 'don song', 'do don song', 'gon song', 'do gon song', 'gon', 'peak-to-peak'],
  ['switching state', 'trang thai dong ngat', 'trang thai khoa', 'gate'],
  ['duty', 'duty cycle', 'duty ratio', 'ty so dong', 'ti so dong', 'gamma'],
  ['freewheel', 'freewheeling', 'hoi tiep', 'xa dong'],
  ['fundamental', 'hai co ban', 'co ban', 'bac 1'],
  ['overmodulation', 'qua dieu che'],
  ['common mode', 'common-mode', 'che do chung', 'uno'],
  ['dead-time', 'dead time', 'thoi gian chet'],
  ['shoot-through', 'ngan mach nhanh'],
  ['rcrit', 'lcrit', 'lmin', 'toi han', 'ranh gioi', 'boundary', 'critical'],
  ['bipolar', 'luong cuc'],
  ['unipolar', 'don cuc'],
  ['carrier', 'song mang', 'utri'],
  ['triplen', 'boi 3', 'hai boi 3'],
  ['sideband', 'bien tan'],
  ['six-step', 'sau buoc', '6 buoc'],
  ['buck', 'giam ap'],
  ['boost', 'tang ap'],
  ['buckboost', 'buck-boost', 'tang giam ap', 'dao cuc'],
  ['chopper', 'bam xung'],
  ['inverter', 'nghich luu'],
  ['avg', 'av', 'tb', 'trung binh', 'average'],
  ['rms', 'hieu dung'],
  ['peak', 'bien do', 'amplitude'],
];

/**
 * Context-aware LaTeX display normalizer.
 * Converts raw JSON LaTeX into standardized HCMUT EE2021 display notation while guaranteeing:
 * - Zero KaTeX errors or strict font metric warnings
 * - Zero unintended symbol collisions (e.g. V_s vs V_{S,off}, U_s AC vs U_d DC)
 */
export function formatLatexForDisplay(latex: string, ctx: NotationContext = {}): string {
  if (!latex) return latex;
  let out = latex;

  // 1. Specific blocking-stress & average/RMS subscripts FIRST (prevents partial V_s / V_o match!)
  out = out.replace(/V_\{S,off\}/g, 'U_{S,\\mathrm{off},\\max}');
  out = out.replace(/V_\{D,reverse\}/g, '|u_{D,AK}|_{\\max}');

  // Clean \rm -> \mathrm and upright text subscripts for KaTeX strict-mode cleanliness
  out = out.replace(/\\rm\s+rms/g, '\\mathrm{rms}');
  out = out.replace(/I_\{T,av\}/g, 'I_{T,\\mathrm{tb}}');
  out = out.replace(/U_\{o,av\}/g, 'U_{o,\\mathrm{tb}}');
  out = out.replace(/I_\{L,rms\}/g, 'I_{L,\\mathrm{rms}}');
  out = out.replace(/I_\{S,rms\}/g, 'I_{S,\\mathrm{rms}}');
  out = out.replace(/I_\{D,rms\}/g, 'I_{D,\\mathrm{rms}}');
  out = out.replace(/I_\{T,rms\}/g, 'I_{T,\\mathrm{rms}}');
  out = out.replace(/U_\{rms,T_s\}/g, 'U_{\\mathrm{rms},T_s}');
  out = out.replace(/U_\{rms,T_1\}/g, 'U_{\\mathrm{rms},T_1}');
  out = out.replace(/U_\{rms\}/g, 'U_{\\mathrm{rms}}');
  out = out.replace(/U_\{1,rms\}/g, 'U_{1,\\mathrm{rms}}');
  out = out.replace(/U_\{n,rms\}/g, 'U_{n,\\mathrm{rms}}');
  out = out.replace(/U_\{h,rms\}/g, 'U_{h,\\mathrm{rms}}');
  out = out.replace(/U_\{AN,rms\}/g, 'U_{AN,\\mathrm{rms}}');
  out = out.replace(/U_\{AB,rms\}/g, 'U_{AB,\\mathrm{rms}}');
  out = out.replace(/U_\{LL,h,rms\}/g, 'U_{LL,h,\\mathrm{rms}}');
  out = out.replace(/U_\{ph,h,rms\}/g, 'U_{\\mathrm{pha},h,\\mathrm{rms}}');
  out = out.replace(/U_\{LL,1,rms\}/g, 'U_{LL,1,\\mathrm{rms}}');
  out = out.replace(/X_\{rms\}/g, 'X_{\\mathrm{rms}}');
  out = out.replace(/R_\{crit\}/g, 'R_{\\mathrm{crit}}');
  out = out.replace(/L_\{crit\}/g, 'L_{\\mathrm{crit}}');
  out = out.replace(/R_\{ESR\}/g, 'R_{\\mathrm{ESR}}');
  out = out.replace(/\\Delta v_\{ESR\}/g, '\\Delta u_{\\mathrm{ESR}}');
  out = out.replace(/I_\{in\}/g, 'I_{\\mathrm{in}}');
  out = out.replace(/U_\{ref\}/g, 'U_{\\mathrm{ref}}');
  out = out.replace(/U_\{tri\}/g, 'U_{\\mathrm{tri}}');

  // 2. DC source & output voltage mapping (NEVER in AC-AC chapter where U_s is AC RMS!)
  if (ctx.chapter !== 'AC-AC') {
    // Special exact pattern for F-pdc: P_o=V I_o=V_s I_{in} -> P_o=|U_o|I_o=U_d I_{\mathrm{in}}
    out = out.replace(/P_o=V\s*I_o=V_s\s*I_\{\\mathrm\{in\}\}/g, 'P_o=|U_o|I_o=U_d I_{\\mathrm{in}}');
    // Clean up redundant leading factor "1(" in F-iso_half-gain: V_o/V_s=1(N_s/N_p)D -> U_o/U_d=(N_s/N_p)D
    out = out.replace(/V_o\/V_s=1\(N_s\/N_p\)D/g, 'U_o/U_d=(N_s/N_p)D');
    out = out.replace(/\\Delta V_o(?![a-z])/g, '\\Delta U_o');
    out = out.replace(/\|V_o\|/g, '|U_o|');
    out = out.replace(/(?<!\\)V_o(?![a-z])/g, 'U_o');
    // Match V_s even when preceded by D (e.g. DV_s) or followed by D/N_s (e.g. V_sD, V_sN_s) — case sensitive!
    out = out.replace(/(?<!\\)V_s(?![a-z])/g, 'U_d');
    out = out.replace(/(?<!\\)V_\{in\}/g, 'U_d');
  }

  // 3. Instantaneous voltages: lowercase v -> u
  out = out.replace(/\bv_\{L,k\}/g, 'u_{L,k}');
  out = out.replace(/\bv_\{D,AK\}/g, 'u_{D,AK}');
  out = out.replace(/\bv_L\b/g, 'u_L');
  out = out.replace(/\bv_C\b/g, 'u_C');
  out = out.replace(/\bv_o\b/g, 'u_o');
  out = out.replace(/\bv_S\b/g, 'u_S');
  out = out.replace(/\bv_0\b/g, 'u_0');
  out = out.replace(/\bv_([abcx])\^\*/g, 'u_$1^*');

  return out;
}

/**
 * Display label for circuit components in SVG schematics.
 * Keeps underlying data-comp-id intact while rendering textbook HCMUT symbols.
 */
export function formatCircuitCompDisplay(compId: string): { main: string; sub?: string } {
  switch (compId) {
    case 'Vdc':
      return { main: 'U', sub: 'd' };
    case 'AC':
      return { main: 'u', sub: 's' };
    case 'ACA':
      return { main: 'u', sub: 'A' };
    case 'ACB':
      return { main: 'u', sub: 'B' };
    case 'ACC':
      return { main: 'u', sub: 'C' };
    default:
      return { main: compId };
  }
}

/**
 * Standardized display metadata for all waveform & switching signal keys.
 */
const SIGNAL_DISPLAY_MAP: Record<string, SignalDisplayInfo> = {
  vL: { symbol: 'uL', symbolHtml: 'u<sub>L</sub>', latex: 'u_L', nameVi: 'Điện áp tức thời trên cuộn cảm L', oldAlias: 'vL' },
  vS: { symbol: 'uS', symbolHtml: 'u<sub>S</sub>', latex: 'u_S', nameVi: 'Điện áp tức thời trên khóa S', oldAlias: 'vS' },
  vS1: { symbol: 'uS1', symbolHtml: 'u<sub>S1</sub>', latex: 'u_{S1}', nameVi: 'Điện áp tức thời trên khóa S1', oldAlias: 'vS1' },
  vS2: { symbol: 'uS2', symbolHtml: 'u<sub>S2</sub>', latex: 'u_{S2}', nameVi: 'Điện áp tức thời trên khóa S2', oldAlias: 'vS2' },
  vS3: { symbol: 'uS3', symbolHtml: 'u<sub>S3</sub>', latex: 'u_{S3}', nameVi: 'Điện áp tức thời trên khóa S3', oldAlias: 'vS3' },
  vS4: { symbol: 'uS4', symbolHtml: 'u<sub>S4</sub>', latex: 'u_{S4}', nameVi: 'Điện áp tức thời trên khóa S4', oldAlias: 'vS4' },
  vD_AK: {
    symbol: 'uD,AK',
    symbolHtml: 'u<sub>D,AK</sub>',
    latex: 'u_{D,AK}',
    nameVi: 'Điện áp tức thời có dấu trên diode (A→K; âm khi khóa ngược)',
    oldAlias: 'vD_AK',
  },
  vT1: { symbol: 'uT1', symbolHtml: 'u<sub>T1</sub>', latex: 'u_{T1}', nameVi: 'Điện áp tức thời trên SCR T1', oldAlias: 'vT1' },
  vT2: { symbol: 'uT2', symbolHtml: 'u<sub>T2</sub>', latex: 'u_{T2}', nameVi: 'Điện áp tức thời trên SCR T2', oldAlias: 'vT2' },
  v_primary: { symbol: 'up', symbolHtml: 'u<sub>p</sub>', latex: 'u_p', nameVi: 'Điện áp cuộn sơ cấp biến áp', oldAlias: 'v_primary' },
  v_rectified: { symbol: 'ucl', symbolHtml: 'u<sub>cl</sub>', latex: 'u_{\\mathrm{cl}}', nameVi: 'Điện áp sau chỉnh lưu thứ cấp', oldAlias: 'v_rectified' },
  uo: { symbol: 'uo', symbolHtml: 'u<sub>o</sub>', latex: 'u_o', nameVi: 'Điện áp đầu ra tức thời' },
  u_o: { symbol: 'uo', symbolHtml: 'u<sub>o</sub>', latex: 'u_o', nameVi: 'Điện áp đầu ra tức thời' },
  us: { symbol: 'us', symbolHtml: 'u<sub>s</sub>', latex: 'u_s', nameVi: 'Điện áp nguồn AC tức thời' },
  uAO: { symbol: 'uAO', symbolHtml: 'u<sub>AO</sub>', latex: 'u_{AO}', nameVi: 'Điện áp cực nhánh A (so với trung điểm O)' },
  uBO: { symbol: 'uBO', symbolHtml: 'u<sub>BO</sub>', latex: 'u_{BO}', nameVi: 'Điện áp cực nhánh B (so với trung điểm O)' },
  uCO: { symbol: 'uCO', symbolHtml: 'u<sub>CO</sub>', latex: 'u_{CO}', nameVi: 'Điện áp cực nhánh C (so với trung điểm O)' },
  uAN: { symbol: 'uAN', symbolHtml: 'u<sub>AN</sub>', latex: 'u_{AN}', nameVi: 'Điện áp pha tải A (so với trung tính N nổi)' },
  uBN: { symbol: 'uBN', symbolHtml: 'u<sub>BN</sub>', latex: 'u_{BN}', nameVi: 'Điện áp pha tải B (so với trung tính N nổi)' },
  uCN: { symbol: 'uCN', symbolHtml: 'u<sub>CN</sub>', latex: 'u_{CN}', nameVi: 'Điện áp pha tải C (so với trung tính N nổi)' },
  uAB: { symbol: 'uAB', symbolHtml: 'u<sub>AB</sub>', latex: 'u_{AB}', nameVi: 'Điện áp dây giữa cực A và B' },
  uBC: { symbol: 'uBC', symbolHtml: 'u<sub>BC</sub>', latex: 'u_{BC}', nameVi: 'Điện áp dây giữa cực B và C' },
  uCA: { symbol: 'uCA', symbolHtml: 'u<sub>CA</sub>', latex: 'u_{CA}', nameVi: 'Điện áp dây giữa cực C và A' },
  'uAN/Ud': { symbol: 'uAN/Ud', symbolHtml: 'u<sub>AN</sub>/U<sub>d</sub>', latex: 'u_{AN}/U_d', nameVi: 'Điện áp pha tải chuẩn hóa theo U_d' },
  iL: { symbol: 'iL', symbolHtml: 'i<sub>L</sub>', latex: 'i_L', nameVi: 'Dòng điện tức thời qua cuộn cảm L' },
  iS: { symbol: 'iS', symbolHtml: 'i<sub>S</sub>', latex: 'i_S', nameVi: 'Dòng điện tức thời qua khóa S' },
  iS1: { symbol: 'iS1', symbolHtml: 'i<sub>S1</sub>', latex: 'i_{S1}', nameVi: 'Dòng điện tức thời qua khóa S1' },
  iS2: { symbol: 'iS2', symbolHtml: 'i<sub>S2</sub>', latex: 'i_{S2}', nameVi: 'Dòng điện tức thời qua khóa S2' },
  iS3: { symbol: 'iS3', symbolHtml: 'i<sub>S3</sub>', latex: 'i_{S3}', nameVi: 'Dòng điện tức thời qua khóa S3' },
  iS4: { symbol: 'iS4', symbolHtml: 'i<sub>S4</sub>', latex: 'i_{S4}', nameVi: 'Dòng điện tức thời qua khóa S4' },
  iD: { symbol: 'iD', symbolHtml: 'i<sub>D</sub>', latex: 'i_D', nameVi: 'Dòng điện tức thời qua diode D (A→K)' },
  iD1: { symbol: 'iD1', symbolHtml: 'i<sub>D1</sub>', latex: 'i_{D1}', nameVi: 'Dòng điện tức thời qua diode D1 (A→K)' },
  iD2: { symbol: 'iD2', symbolHtml: 'i<sub>D2</sub>', latex: 'i_{D2}', nameVi: 'Dòng điện tức thời qua diode D2 (A→K)' },
  iD3: { symbol: 'iD3', symbolHtml: 'i<sub>D3</sub>', latex: 'i_{D3}', nameVi: 'Dòng điện tức thời qua diode D3 (A→K)' },
  iD4: { symbol: 'iD4', symbolHtml: 'i<sub>D4</sub>', latex: 'i_{D4}', nameVi: 'Dòng điện tức thời qua diode D4 (A→K)' },
  iC: { symbol: 'iC', symbolHtml: 'i<sub>C</sub>', latex: 'i_C', nameVi: 'Dòng điện tức thời qua tụ lọc C' },
  io: { symbol: 'io', symbolHtml: 'i<sub>o</sub>', latex: 'i_o', nameVi: 'Dòng điện tải tức thời' },
  iin: { symbol: 'id', symbolHtml: 'i<sub>d</sub>', latex: 'i_d', nameVi: 'Dòng điện nguồn DC tức thời', oldAlias: 'iin' },
  i_source: { symbol: 'id', symbolHtml: 'i<sub>d</sub>', latex: 'i_d', nameVi: 'Dòng điện nguồn tức thời', oldAlias: 'i_source' },
  iT1: { symbol: 'iT1', symbolHtml: 'i<sub>T1</sub>', latex: 'i_{T1}', nameVi: 'Dòng điện tức thời qua SCR T1' },
  iT2: { symbol: 'iT2', symbolHtml: 'i<sub>T2</sub>', latex: 'i_{T2}', nameVi: 'Dòng điện tức thời qua SCR T2' },
  i_devices: { symbol: 'i_van', symbolHtml: 'i<sub>van</sub>', latex: 'i_{\\mathrm{van}}', nameVi: 'Dòng điện qua các van đang dẫn', oldAlias: 'i_devices' },
  gate: { symbol: 'Xung kích S', symbolHtml: 'Xung kích S', latex: '\\mathrm{gate}', nameVi: 'Tín hiệu xung kích khóa S', oldAlias: 'gate' },
  gateT1: { symbol: 'Xung kích T1', symbolHtml: 'Xung kích T1', latex: 'i_{G1}', nameVi: 'Xung kích SCR T1', oldAlias: 'gateT1' },
  gateT2: { symbol: 'Xung kích T2', symbolHtml: 'Xung kích T2', latex: 'i_{G2}', nameVi: 'Xung kích SCR T2', oldAlias: 'gateT2' },
  gate_pair1: { symbol: 'Xung (S1,S2)', symbolHtml: 'Xung (S1,S2)', latex: 'g_{1,2}', nameVi: 'Xung kích cặp chéo (S1, S2)', oldAlias: 'gate_pair1' },
  gate_pair2: { symbol: 'Xung (S3,S4)', symbolHtml: 'Xung (S3,S4)', latex: 'g_{3,4}', nameVi: 'Xung kích cặp chéo (S3, S4)', oldAlias: 'gate_pair2' },
  carrier: { symbol: 'Sóng mang u_tri', symbolHtml: 'Sóng mang u<sub>tri</sub>', latex: 'u_{\\mathrm{tri}}', nameVi: 'Sóng mang tam giác chuẩn hóa', oldAlias: 'carrier' },
  refA: { symbol: 'Sóng điều khiển rA', symbolHtml: 'Sóng đk r<sub>A</sub>', latex: 'r_A', nameVi: 'Sóng điều khiển (tham chiếu) nhánh A', oldAlias: 'refA' },
  refB: { symbol: 'Sóng điều khiển rB', symbolHtml: 'Sóng đk r<sub>B</sub>', latex: 'r_B', nameVi: 'Sóng điều khiển (tham chiếu) nhánh B', oldAlias: 'refB' },
  refC: { symbol: 'Sóng điều khiển rC', symbolHtml: 'Sóng đk r<sub>C</sub>', latex: 'r_C', nameVi: 'Sóng điều khiển (tham chiếu) nhánh C', oldAlias: 'refC' },
  sA: { symbol: 'sA', symbolHtml: 's<sub>A</sub>', latex: 's_A', nameVi: 'Trạng thái kích nhánh A (1: khóa trên ON)' },
  sB: { symbol: 'sB', symbolHtml: 's<sub>B</sub>', latex: 's_B', nameVi: 'Trạng thái kích nhánh B (1: khóa trên ON)' },
  sC: { symbol: 'sC', symbolHtml: 's<sub>C</sub>', latex: 's_C', nameVi: 'Trạng thái kích nhánh C (1: khóa trên ON)' },
  sA_lower: { symbol: 's̄A', symbolHtml: 's̄<sub>A</sub> (S4)', latex: '\\bar{s}_A', nameVi: 'Trạng thái kích khóa dưới nhánh A (S4)', oldAlias: 'sA_lower' },
  S1: { symbol: 'Xung S1', symbolHtml: 'Xung S1', latex: 'S_1', nameVi: 'Xung kích khóa S1' },
  S2: { symbol: 'Xung S2', symbolHtml: 'Xung S2', latex: 'S_2', nameVi: 'Xung kích khóa S2' },
  S3: { symbol: 'Xung S3', symbolHtml: 'Xung S3', latex: 'S_3', nameVi: 'Xung kích khóa S3' },
  S4: { symbol: 'Xung S4', symbolHtml: 'Xung S4', latex: 'S_4', nameVi: 'Xung kích khóa S4' },
};

export function formatSignalDisplay(signalKey: string): SignalDisplayInfo {
  const hit = SIGNAL_DISPLAY_MAP[signalKey];
  if (hit) return hit;
  return {
    symbol: signalKey,
    symbolHtml: signalKey,
    latex: signalKey,
    nameVi: signalKey,
  };
}

/**
 * Formats switching-state value expressions (e.g. "Vs-V", "-(Vs+V)", "(1-0.5)*Ud") into clean,
 * context-accurate textbook notation with explicit signed-reverse-voltage annotation for vD_AK.
 */
export function formatSwitchingValueExpr(
  signalKey: string,
  rawExpr: string,
  topology?: string,
): string {
  const expr = rawExpr.trim();
  const isBB = topology === 'buckboost';
  const uOut = isBB ? '|Uo|' : 'Uo';

  if (expr === 'abs(io) only in conducting list') {
    return '|i_o| (chỉ chạy qua các van đang dẫn)';
  }

  // Exact common switching expressions
  const exactMap: Record<string, string> = {
    'Vs-V': `Ud − ${uOut}`,
    '-V': `−${uOut}`,
    '-(V)': `−${uOut}`,
    '-(Vs)': '−Ud',
    '-(Vs+V)': `−(Ud + ${uOut})`,
    'Vs+V': `Ud + ${uOut}`,
    Vs: 'Ud',
    V: uOut,
    '(1-0.5)*Ud': '+Ud/2',
    '(0-0.5)*Ud': '−Ud/2',
    '(0)*Ud/3': '0',
    '(1)*Ud/3': '+Ud/3',
    '(2)*Ud/3': '+2Ud/3',
    '(-1)*Ud/3': '−Ud/3',
    '(-2)*Ud/3': '−2Ud/3',
    '1*Ud': '+Ud',
    '-1*Ud': '−Ud',
    '0*Ud': '0',
    '1*io': '+i_o',
    '-1*io': '−i_o',
    '0*io': '0',
    'Ud-E-R*i': 'Ud − E − R·i',
    '0-E-R*i': '−E − R·i',
    '-Ud-E-R*i': '−Ud − E − R·i',
    'Um*sin(theta)': 'Um·sin(θ)',
    '-Um*sin(theta)': '−Um·sin(θ)',
    'i(theta)≥0': 'i(θ) ≥ 0',
    '-i(theta-π)': '−i(θ − π)',
    'iL-Io': 'i_L − I_o',
    '-Io': '−I_o',
    iL: 'i_L',
  };

  let out = exactMap[expr] ?? expr;

  // Explicitly mark negative signed diode voltage vs magnitude!
  if (signalKey === 'vD_AK' && (out.startsWith('−') || out.startsWith('-') || expr === 'Vs-V')) {
    if (expr === 'Vs-V') {
      out = `Ud − ${uOut} < 0 (phân cực ngược, có dấu A→K)`;
    } else {
      out = `${out} < 0 (điện áp ngược có dấu A→K)`;
    }
  }
  return out;
}

/**
 * Formats solver / exercise / calculation template parameter and answer keys for display
 * without ever altering the underlying internal key used by solver/grading.
 */
export function formatFieldDisplay(key: string, ctx: NotationContext = {}): FieldDisplayInfo {
  const isBB = ctx.topology === 'buckboost';
  const isAcAc = ctx.chapter === 'AC-AC';

  switch (key) {
    case 'Vs':
      return { plainSymbol: 'Ud', symbolHtml: 'U<sub>d</sub>', labelVi: 'Điện áp nguồn DC', oldAlias: 'Vs' };
    case 'Ud':
      return { plainSymbol: 'Ud', symbolHtml: 'U<sub>d</sub>', labelVi: 'Điện áp nguồn DC' };
    case 'Us':
      return { plainSymbol: 'Us', symbolHtml: 'U<sub>s</sub>', labelVi: 'Điện áp hiệu dụng nguồn AC' };
    case 'V':
      return isBB
        ? { plainSymbol: '|Uo|', symbolHtml: '|U<sub>o</sub>|', labelVi: 'Độ lớn điện áp đầu ra', oldAlias: 'V' }
        : { plainSymbol: 'Uo', symbolHtml: 'U<sub>o</sub>', labelVi: 'Điện áp đầu ra trung bình', oldAlias: 'V' };
    case 'Vo':
      return {
        plainSymbol: 'Uo',
        symbolHtml: 'U<sub>o</sub>',
        labelVi: isBB ? 'Điện áp đầu ra trung bình có dấu (âm)' : 'Điện áp đầu ra trung bình',
        oldAlias: 'Vo',
      };
    case 'V_abs':
      return { plainSymbol: '|Uo|', symbolHtml: '|U<sub>o</sub>|', labelVi: 'Độ lớn điện áp đầu ra', oldAlias: 'V_abs' };
    case 'Uo':
      return {
        plainSymbol: 'Uo',
        symbolHtml: 'U<sub>o</sub>',
        labelVi: isAcAc ? 'Điện áp hiệu dụng trên tải' : 'Điện áp đầu ra trung bình',
      };
    case 'Vstress':
      return {
        plainSymbol: 'U_khóa,max',
        symbolHtml: 'U<sub>khóa,max</sub>',
        labelVi: 'Độ lớn điện áp khóa cực đại trên van',
        oldAlias: 'Vstress',
      };
    case 'delta':
    case 'delta_iL':
      return {
        plainSymbol: 'ΔiL',
        symbolHtml: 'Δi<sub>L</sub>',
        labelVi: 'Độ nhấp nhô dòng cuộn cảm (đỉnh–đỉnh)',
        oldAlias: key,
      };
    case 'rippleV':
    case 'delta_Vo':
      return {
        plainSymbol: 'ΔUo',
        symbolHtml: 'ΔU<sub>o</sub>',
        labelVi: 'Độ nhấp nhô điện áp đầu ra (đỉnh–đỉnh)',
        oldAlias: key,
      };
    case 'imin':
    case 'iL_min':
    case 'Imin':
      return { plainSymbol: 'iL,min', symbolHtml: 'i<sub>L,min</sub>', labelVi: 'Dòng điện cực tiểu', oldAlias: key };
    case 'imax':
    case 'iL_max':
    case 'Imax':
      return { plainSymbol: 'iL,max', symbolHtml: 'i<sub>L,max</sub>', labelVi: 'Dòng điện cực đại', oldAlias: key };
    case 'IL':
      return { plainSymbol: 'IL', symbolHtml: 'I<sub>L</sub>', labelVi: 'Dòng trung bình qua cuộn cảm L' };
    case 'Io':
      return {
        plainSymbol: 'Io',
        symbolHtml: 'I<sub>o</sub>',
        labelVi: isAcAc ? 'Dòng hiệu dụng qua tải' : isBB ? 'Độ lớn dòng tải trung bình' : 'Dòng tải trung bình',
      };
    case 'Iin':
      return { plainSymbol: 'Id', symbolHtml: 'I<sub>d</sub>', labelVi: 'Dòng nguồn DC trung bình', oldAlias: 'Iin' };
    case 'Is_avg':
      return { plainSymbol: 'IS,tb', symbolHtml: 'I<sub>S,tb</sub>', labelVi: 'Dòng trung bình qua khóa S', oldAlias: 'Is_avg' };
    case 'ID_avg':
      return { plainSymbol: 'ID,tb', symbolHtml: 'I<sub>D,tb</sub>', labelVi: 'Dòng trung bình qua diode D', oldAlias: 'ID_avg' };
    case 'I_S_rms':
      return { plainSymbol: 'IS,rms', symbolHtml: 'I<sub>S,rms</sub>', labelVi: 'Dòng hiệu dụng qua khóa S', oldAlias: 'I_S_rms' };
    case 'I_D_rms':
      return { plainSymbol: 'ID,rms', symbolHtml: 'I<sub>D,rms</sub>', labelVi: 'Dòng hiệu dụng qua diode D', oldAlias: 'I_D_rms' };
    case 'Rcrit':
      return { plainSymbol: 'Rcrit', symbolHtml: 'R<sub>crit</sub>', labelVi: 'Điện trở tới hạn (ranh giới CCM–DCM)' };
    case 'Lcrit':
      return { plainSymbol: 'Lcrit', symbolHtml: 'L<sub>crit</sub>', labelVi: 'Điện cảm tới hạn (L_min cho CCM)' };
    case 'Iocrit':
      return { plainSymbol: 'Io,crit', symbolHtml: 'I<sub>o,crit</sub>', labelVi: 'Dòng tải tới hạn (ranh giới CCM–DCM)', oldAlias: 'Iocrit' };
    case 'vL_on':
      return { plainSymbol: 'uL,ON', symbolHtml: 'u<sub>L,ON</sub>', labelVi: 'Điện áp tức thời trên L khi khóa ON', oldAlias: 'vL_on' };
    case 'vL_off':
      return { plainSymbol: 'uL,OFF', symbolHtml: 'u<sub>L,OFF</sub>', labelVi: 'Điện áp tức thời trên L khi khóa OFF', oldAlias: 'vL_off' };
    case 'U1':
    case 'U1_rms':
      return { plainSymbol: 'U1,rms', symbolHtml: 'U<sub>1,rms</sub>', labelVi: 'Điện áp hiệu dụng hài cơ bản', oldAlias: key };
    case 'Uline':
    case 'U_LL1':
      return { plainSymbol: 'ULL,1,rms', symbolHtml: 'U<sub>LL,1,rms</sub>', labelVi: 'Điện áp dây hiệu dụng hài cơ bản', oldAlias: key };
    case 'U_AN1':
      return { plainSymbol: 'UAN,1,rms', symbolHtml: 'U<sub>AN,1,rms</sub>', labelVi: 'Điện áp pha hiệu dụng hài cơ bản', oldAlias: 'U_AN1' };
    case 'U_rms':
      return { plainSymbol: 'Urms', symbolHtml: 'U<sub>rms</sub>', labelVi: 'Điện áp hiệu dụng toàn phần', oldAlias: 'U_rms' };
    case 'I1':
      return { plainSymbol: 'I1,rms', symbolHtml: 'I<sub>1,rms</sub>', labelVi: 'Dòng hiệu dụng hài cơ bản' };
    case 'I3':
    case 'I5':
    case 'I48':
    case 'I50':
    case 'I52': {
      const h = key.slice(1);
      return { plainSymbol: `I${h},rms`, symbolHtml: `I<sub>${h},rms</sub>`, labelVi: `Dòng hiệu dụng hài bậc ${h}` };
    }
    case 'Z1':
      return { plainSymbol: '|Z1|', symbolHtml: '|Z<sub>1</sub>|', labelVi: 'Độ lớn trở kháng hài cơ bản' };
    case 'P':
      return { plainSymbol: 'P', symbolHtml: 'P', labelVi: 'Công suất tác dụng toàn phần' };
    case 'Po':
      return { plainSymbol: 'Po', symbolHtml: 'P<sub>o</sub>', labelVi: 'Công suất đầu ra' };
    case 'P1':
      return { plainSymbol: 'P1', symbolHtml: 'P<sub>1</sub>', labelVi: 'Công suất tác dụng hài cơ bản' };
    case 'PF':
      return { plainSymbol: 'PF', symbolHtml: 'PF', labelVi: 'Hệ số công suất tổng' };
    case 'PF1':
      return { plainSymbol: 'PF1', symbolHtml: 'PF<sub>1</sub>', labelVi: 'Hệ số công suất hài cơ bản' };
    case 'phi_deg':
      return { plainSymbol: 'φ1', symbolHtml: 'φ<sub>1</sub>', labelVi: 'Góc lệch pha dòng hài cơ bản', oldAlias: 'phi_deg' };
    case 'alpha_deg':
    case 'alpha_rad':
    case 'alpha':
      return { plainSymbol: 'α', symbolHtml: 'α', labelVi: 'Góc điều khiển (góc kích SCR)', oldAlias: key };
    case 'D':
      return { plainSymbol: 'D', symbolHtml: 'D', labelVi: 'Tỷ số thời gian đóng (t_on/T_s)' };
    case 'ma':
      return { plainSymbol: 'ma', symbolHtml: 'm<sub>a</sub>', labelVi: 'Tỉ số điều chế biên độ' };
    case 'mf':
      return { plainSymbol: 'mf', symbolHtml: 'm<sub>f</sub>', labelVi: 'Tỉ số điều chế tần số' };
    case 'fc':
      return { plainSymbol: 'fc', symbolHtml: 'f<sub>c</sub>', labelVi: 'Tần số sóng mang' };
    case 'f1':
      return { plainSymbol: 'f1', symbolHtml: 'f<sub>1</sub>', labelVi: 'Tần số hài cơ bản' };
    case 'fs':
      return { plainSymbol: 'fs', symbolHtml: 'f<sub>s</sub>', labelVi: 'Tần số đóng ngắt' };
    case 'fs_new':
      return { plainSymbol: 'fs,mới', symbolHtml: 'f<sub>s,mới</sub>', labelVi: 'Tần số đóng ngắt mới', oldAlias: 'fs_new' };
    case 'C_new':
      return { plainSymbol: 'C_mới', symbolHtml: 'C<sub>mới</sub>', labelVi: 'Điện dung tụ lọc mới', oldAlias: 'C_new' };
    case 'f_largest':
      return { plainSymbol: 'f_hài,max', symbolHtml: 'f<sub>hài,max</sub>', labelVi: 'Tần số sóng hài lớn nhất', oldAlias: 'f_largest' };
    case 'ILm':
      return { plainSymbol: 'ILm', symbolHtml: 'I<sub>Lm</sub>', labelVi: 'Dòng từ hóa trung bình' };
    case 'Lm':
      return { plainSymbol: 'Lm', symbolHtml: 'L<sub>m</sub>', labelVi: 'Điện cảm từ hóa quy đổi về sơ cấp' };
    case 'Nratio':
      return { plainSymbol: 'Ns/Np', symbolHtml: 'N<sub>s</sub>/N<sub>p</sub>', labelVi: 'Tỉ số vòng dây thứ cấp/sơ cấp', oldAlias: 'Nratio' };
    case 'CCM_check':
      return { plainSymbol: 'Chế độ dòng', symbolHtml: 'Chế độ dòng', labelVi: 'Kiểm tra CCM / DCM', oldAlias: 'CCM_check' };
    case 'direction':
      return { plainSymbol: 'Chiều P', symbolHtml: 'Chiều công suất', labelVi: 'Chiều truyền năng lượng', oldAlias: 'direction' };
    case 'breakpoints':
      return { plainSymbol: 'Mốc x = t/Ts', symbolHtml: 'Mốc x = t/T<sub>s</sub>', labelVi: 'Các thời điểm chuyển mạch chuẩn hóa', oldAlias: 'breakpoints' };
    case 'bits':
      return { plainSymbol: 'Trạng thái (sA,sB,sC)', symbolHtml: 'Trạng thái (s<sub>A</sub>,s<sub>B</sub>,s<sub>C</sub>)', labelVi: 'Chuỗi bit khóa trên', oldAlias: 'bits' };
    case 'uAN_over_Ud':
      return { plainSymbol: 'uAN / Ud', symbolHtml: 'u<sub>AN</sub> / U<sub>d</sub>', labelVi: 'Mức điện áp pha chuẩn hóa theo U_d', oldAlias: 'uAN_over_Ud' };
    case 'pole_levels':
      return { plainSymbol: 'Mức áp cực', symbolHtml: 'Mức áp cực', labelVi: 'Các mức điện áp cực u_AO', oldAlias: 'pole_levels' };
    case 'phase_levels':
      return { plainSymbol: 'Mức áp pha', symbolHtml: 'Mức áp pha', labelVi: 'Các mức điện áp pha u_AN', oldAlias: 'phase_levels' };
    case 'levels':
      return { plainSymbol: 'Các mức điện áp', symbolHtml: 'Các mức điện áp', labelVi: 'Các mức điện áp đầu ra', oldAlias: 'levels' };
    case 'states':
      return { plainSymbol: 'Trạng thái khóa', symbolHtml: 'Trạng thái khóa', labelVi: 'Chuỗi trạng thái đóng ngắt', oldAlias: 'states' };
    case 'positive_state_positive_i':
      return { plainSymbol: 'Dẫn khi u>0, i>0', symbolHtml: 'Van dẫn (u&gt;0, i&gt;0)', labelVi: 'Linh kiện dẫn khi áp dương, dòng dương', oldAlias: 'positive_state_positive_i' };
    case 'positive_state_negative_i':
      return { plainSymbol: 'Dẫn khi u>0, i<0', symbolHtml: 'Van dẫn (u&gt;0, i&lt;0)', labelVi: 'Linh kiện dẫn khi áp dương, dòng âm', oldAlias: 'positive_state_negative_i' };
    default:
      return { plainSymbol: key, symbolHtml: key, labelVi: key };
  }
}

/**
 * Formats expression strings inside the step-by-step solver table for calculation templates
 * (display-only; the solver always evaluates raw expressions from JSON).
 */
export function formatTemplateExprDisplay(expr: string, topology?: string): string {
  const isBB = topology === 'buckboost';
  const uOut = isBB ? '|Uo|' : 'Uo';
  let out = expr;
  out = out.replace(/\bVs\b/g, 'Ud');
  out = out.replace(/\bV\b/g, uOut);
  out = out.replace(/\bdelta\b/g, 'ΔiL');
  out = out.replace(/\brippleV\b/g, 'ΔUo');
  out = out.replace(/\bimin\b/g, 'iL,min');
  out = out.replace(/\bimax\b/g, 'iL,max');
  out = out.replace(/\bI_S_rms\b/g, 'IS,rms');
  out = out.replace(/\bI_D_rms\b/g, 'ID,rms');
  out = out.replace(/\bUline\b/g, 'ULL,1');
  out = out.replace(/\bphi_deg\b/g, 'φ1(°)');
  out = out.replace(/\balpha_deg\b/g, 'α(°)');
  out = out.replace(/\*\*/g, '^');
  out = out.replace(/\*/g, '·');
  return out;
}

/**
 * Formats calculation template prompts cleanly into standardized Vietnamese EE2021 wording.
 */
export function formatCalcTemplatePrompt(prompt: string, targetKey: string, topology: string, chapter: string): string {
  const f = formatFieldDisplay(targetKey, { chapter, topology });
  const topoName: Record<string, string> = {
    buck: 'mạch Buck (giảm áp, CCM)',
    boost: 'mạch Boost (tăng áp, CCM)',
    buckboost: 'mạch Buck–Boost (tăng/giảm áp đảo cực, CCM)',
    inv_half: 'nghịch lưu áp 1 pha bán cầu (SinPWM tuyến tính, m_a ≤ 1)',
    inv_h: 'nghịch lưu áp 1 pha cầu H (SinPWM tuyến tính, m_a ≤ 1)',
    inv_3y: 'nghịch lưu áp 3 pha tải Y cân bằng (SinPWM tuyến tính, m_a ≤ 1)',
    ac_scr: 'bộ điều áp xoay chiều 1 pha 2 SCR (tải thuần trở R)',
  };
  const tn = topoName[topology];
  if (tn) {
    const lcFirst = f.labelVi.charAt(0).toLowerCase() + f.labelVi.slice(1);
    return `Tính ${lcFirst} (${f.plainSymbol}) của ${tn}.`;
  }
  return formatProseTerminology(prompt, { chapter, topology });
}

const PROSE_REPLACEMENTS: Array<[RegExp, string]> = [
  // Internal author / package instructions -> student-friendly Vietnamese
  [/Render the netlist;\s*do not show recognition or name until reveal\.\s*/gi, ''],
  [
    /Evaluate expressions in listed order using SI and check preconditions;\s*show substituted values and formula after answer\./gi,
    'Tính tuần tự theo hệ đơn vị SI và kiểm tra toàn bộ điều kiện (CCM, miền hợp lệ); đối chiếu từng bước thế số ở bảng trên.',
  ],
  [
    /SI;\s*ideal unless stated;\s*random samples rejected if constraints false\./gi,
    'Hệ đơn vị SI; mạch lý tưởng trừ khi đề nêu khác; bộ số đã kiểm tra thỏa mãn điều kiện.',
  ],
  [
    /Read normalization stated;\s*1ph peak divide √2,\s*three-phase line RMS divide √3 for nontriplen\./gi,
    'Đọc đúng chuẩn hóa từng bảng: Bảng 4.1 (1 pha bán cầu, biên độ/(U_d/2)) nhân U_d/(2√2); Bảng 4.2 (1 pha cầu H, biên độ/U_d) nhân U_d/√2; Bảng 4.3 (3 pha, đã là RMS áp dây/U_d) nhân U_d (không chia √2), sang áp pha thì chia √3.',
  ],
  [
    /Theo topology trong circuits\.json;\s*dùng SI,\s*góc rad,\s*nếu V=\|Vo\| thì ghi rõ\.?/gi,
    'Theo cực tính sơ đồ chuẩn EE2021; hệ đơn vị SI, góc tính bằng rad; với mạch Buck–Boost đảo cực phân biệt U_o có dấu âm và độ lớn |U_o|.',
  ],
  [/საშუალ\s*bình/g, 'trung bình'],
  [/Only the given table and assumptions\./gi, 'Chỉ sử dụng đúng bảng tra và giả thiết nêu trong đề.'],
  [/ideal complementary gating,\s*current reference leaves pole/gi, 'kích bổ sung lý tưởng (khóa trên/dưới ngược pha), chiều dòng dương đi ra khỏi cực nhánh'],
  [/DCM;\s*V=\|Vo\|\s*nearly constant;\s*no parasitic ringing/gi, 'chế độ dòng gián đoạn (DCM); |Uo| gần phẳng; bỏ qua dao động ký sinh'],
  [/ideal,\s*CCM/gi, 'mạch lý tưởng, chế độ dòng liên tục (CCM)'],
  [/no dead-time/gi, 'bỏ qua thời gian chết (dead-time)'],
  [/discontinuous symmetrical conduction;\s*beta depends on R,L/gi, 'dòng gián đoạn đối xứng; góc tắt β phụ thuộc R, L'],
  [/pulse at α and π\+α;\s*SCR latches until current zero/gi, 'phát xung kích tại α và π+α; SCR tự duy trì dẫn đến khi dòng về 0'],
  [/ideal coupled windings;\s*neglect leakage spike/gi, 'cuộn dây ghép từ lý tưởng; bỏ qua xung quá áp do điện cảm tản'],

  // Standardized power-electronics terminology (EN -> VI)
  [/\breverse blocking voltage\b/gi, 'điện áp khóa ngược cực đại'],
  [/\bswitch stress\b/gi, 'điện áp khóa cực đại trên khóa'],
  [/\bswitching state\b/gi, 'trạng thái đóng ngắt'],
  [/\bfreewheel(?:ing)? diode\b/gi, 'diode hồi tiếp'],
  [/\bpeak-to-peak\b/gi, 'đỉnh–đỉnh'],
  [/\bcommon[- ]mode\b/gi, 'chế độ chung (common-mode)'],
  [/\bovermodulation\b/gi, 'quá điều chế (overmodulation)'],
  [/\bdead-time\b/gi, 'thời gian chết (dead-time)'],
  [/\bshoot-through\b/gi, 'ngắn mạch nhánh (shoot-through)'],
  [/\bripple\b/gi, 'độ nhấp nhô'],
  [/\bboundary\b/gi, 'ranh giới CCM–DCM'],
  [/\bfundamental\b/gi, 'hài cơ bản'],
  [/\bnontriplen\b/gi, 'không phải hài bội 3'],
  [/\btriplen\b/gi, 'hài bội 3 (triplen)'],
  [/\bsideband\b/gi, 'biên tần (sideband)'],
  [/\bcarrier\b/gi, 'sóng mang'],
  [/\bsubharmonics\b/gi, 'sóng hài tần số thấp (subharmonics)'],
  [/\bFlyback stress lý tưởng\b/g, 'Điện áp khóa cực đại trên khóa S và độ lớn điện áp khóa ngược cực đại trên diode D — Flyback'],
  [/Điện áp khóa cực đại, diode ngược cực đại/g, 'Điện áp khóa cực đại trên khóa S và độ lớn áp khóa ngược cực đại trên diode D —'],
  [/\bGợn dòng\b/g, 'Độ nhấp nhô dòng'],
  [/\bGợn áp\b/g, 'Độ nhấp nhô điện áp'],
  [/\bgợn áp nhỏ\b/g, 'độ nhấp nhô điện áp nhỏ'],
  [/\bgợn dòng\b/g, 'độ nhấp nhô dòng'],
  [/\bV=\|Vo\|,\s*Io=V\/R\b/g, '|Uo| là độ lớn điện áp ra, Io = |Uo|/R'],
  [/\bnếu V=\|Vo\| thì ghi rõ\b/g, 'với Buck–Boost đảo cực cần phân biệt Uo có dấu và độ lớn |Uo|'],
  [/\bV,Io dùng độ lớn thụ động\b/g, '|Uo|, Io dùng độ lớn theo quy ước thụ động'],
  [/\bVo signed\?/g, 'điện áp đầu ra có dấu Uo?'],
  [/\bS OFF chịu áp bao nhiêu\?/g, 'điện áp khóa cực đại trên khóa S (khi S ngắt) bằng bao nhiêu?'],
  [/\bvL hằng mỗi trạng thái\b/g, 'uL hằng trong mỗi trạng thái'],
  [/\bkhông dead-time\b/g, 'bỏ qua thời gian chết (dead-time)'],
  [/\b180° conduction\b/g, 'chế độ dẫn 180°'],
  [/\boutput signed O−0\b/gi, 'điện áp ra có dấu theo cực tính O−0'],
  [/\bDiode voltage vAK=anode−cathode;\s*switch vS=terminal1−terminal2\.?/gi, 'Điện áp tức thời có dấu: uD,AK = Anode − Cathode; uS = cực 1 − cực 2.'],
  [/\bMức áp\b/g, 'Mức điện áp'],
];

/**
 * Standardizes prose terminology and symbols in explanations, conditions, titles, and non-verbatim prompts.
 * When `ctx.preserveOriginalExam` is true, returns verbatim prompt unchanged.
 */
export function formatProseTerminology(text: string, ctx: NotationContext = {}): string {
  if (!text) return text;
  if (ctx.preserveOriginalExam) return text;

  let out = text;
  for (const [re, repl] of PROSE_REPLACEMENTS) {
    out = out.replace(re, repl);
  }

  // Context-aware prose symbol normalization (DC-DC / General only; NEVER alter AC-AC U_s!)
  if (ctx.chapter !== 'AC-AC') {
    out = out.replace(/\bVs(?=\s*[=,;.)(]|$)/g, 'Ud');
    out = out.replace(/\bV_s\b/g, 'Ud');
    out = out.replace(/\bVo(?=\s*[=,;.)(]|$)/g, 'Uo');
    out = out.replace(/\bV_o\b/g, 'Uo');
    out = out.replace(/ΔVo\b/g, 'ΔUo');
    out = out.replace(/\bvL\b/g, 'uL');
    out = out.replace(/\bvS\b/g, 'uS');
    out = out.replace(/\bvD_AK\b/g, 'uD,AK');
    out = out.replace(/\bvAK\b/g, 'uD,AK');
  } else {
    out = out.replace(/\bvT1\b/g, 'uT1');
    out = out.replace(/\bvT2\b/g, 'uT2');
  }

  return out.trim();
}

/**
 * Detects whether a verbatim original exam/bank prompt uses legacy symbols (Vs, Vo, vL, ΔVo, γ)
 * and returns a short, non-intrusive equivalence note so the student sees the exact mapping.
 */
export function buildOriginalExamNotationHint(prompt: string, chapter?: string): string | null {
  if (chapter === 'AC-AC') return null;
  const cues: string[] = [];
  if (/\bVs\b|\bV_s\b|\bVin\b|\bVdc\b/.test(prompt)) cues.push('Vs ≡ Ud (áp nguồn DC)');
  if (/\bVo\b|\bV_o\b/.test(prompt)) cues.push('Vo ≡ Uo (áp đầu ra)');
  if (/ΔVo\b/.test(prompt)) cues.push('ΔVo ≡ ΔUo');
  if (/\bvL\b/.test(prompt)) cues.push('vL ≡ uL (áp tức thời trên L)');
  if (/\bγ\b/.test(prompt)) cues.push('γ ≡ D (tỷ số đóng)');
  if (cues.length === 0) return null;
  return `Quy ước đề gốc giữ nguyên: ${cues.join(' · ')}`;
}

/**
 * Formats an MCQ option string strictly for display (never mutating the raw option used for grading).
 */
export function formatMcqOptionForDisplay(
  rawOption: string,
  questionType: string,
  ctx: NotationContext = {},
): string {
  // Waveform identification MCQ options are signal keys (e.g. 'vL', 'iL', 'uAB', 'carrier', 'vT1')
  if (questionType === 'waveform') {
    if (rawOption in SIGNAL_DISPLAY_MAP) {
      const info = SIGNAL_DISPLAY_MAP[rawOption];
      // Show pure symbol + compact Vietnamese description so students connect symbol & meaning
      return `${info.symbol} — ${info.nameVi}`;
    }
    return formatProseTerminology(rawOption, ctx);
  }

  // Circuit identification MCQ options: display full Vietnamese name for Push-pull
  if (questionType === 'circuit_identification') {
    if (rawOption === 'Push-pull') return 'Nguồn cách ly đẩy–kéo (Push-pull)';
    return formatProseTerminology(rawOption, ctx);
  }

  // Mistake MCQ options: polish stray raw English/code tokens without breaking uniqueness
  if (questionType === 'mistake') {
    const mistakeOptMap: Record<string, string> = {
      boundary: 'Ranh giới CCM–DCM',
      'Us sqrt(0.5)': 'U_s\\sqrt{0.5}',
      'Us cos30°': 'U_s\\cos 30^\\circ',
      Us: 'U_s (bằng điện áp nguồn)',
      '1 A chính xác': '1 A (tính sai không cộng bình phương)',
      'chưa biết vì iA': 'Chưa xác định được vì chưa biết chiều dòng i_A',
      'đợi dòng qua 0': 'Phải đợi dòng pha qua 0 mới đổi trạng thái',
      '−100 W; II, tải→nguồn': '−100 W; góc phần tư II (tải → nguồn)',
      '100 W; I': '+100 W; góc phần tư I',
      '−100 W; IV': '−100 W; góc phần tư IV',
      '100 W; II': '+100 W; góc phần tư II',
    };
    if (rawOption in mistakeOptMap) return mistakeOptMap[rawOption];
  }

  // Formula & Mistake MCQ options: apply LaTeX formatter if math, else prose formatter
  const looksMath =
    /\\[a-zA-Z]+/.test(rawOption) ||
    /[_^]{/.test(rawOption) ||
    /[A-Za-z]_[A-Za-z0-9]/.test(rawOption) ||
    (/[=<>]\s*[-+\\A-Za-z0-9]/.test(rawOption) &&
      !/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(rawOption));

  if (looksMath) {
    return formatLatexForDisplay(rawOption, ctx);
  }
  return formatProseTerminology(rawOption, ctx);
}

const CLEAN_VAR_DESC: Record<string, { displayKey: string; displayDesc: string }> = {
  T: { displayKey: 'T', displayDesc: 'Chu kỳ tuần hoàn của tín hiệu (s)' },
  'x(t)': { displayKey: 'x(t)', displayDesc: 'Giá trị tức thời của điện áp hoặc dòng điện (V hoặc A)' },
  X: { displayKey: 'X', displayDesc: 'Giá trị hiệu dụng toàn phần (cùng đơn vị với x)' },
  X_0: { displayKey: 'X_0', displayDesc: 'Thành phần một chiều / trung bình (DC)' },
  X_n: { displayKey: 'X_n', displayDesc: 'Giá trị hiệu dụng của sóng hài bậc n' },
  n: { displayKey: 'n', displayDesc: 'Bậc sóng hài nguyên dương' },
  'a_n,b_n': { displayKey: 'a_n, b_n', displayDesc: 'Hệ số khai triển Fourier (thành phần cos và sin)' },
  ω: { displayKey: 'ω', displayDesc: 'Tần số góc cơ bản ω = 2πf_1 (rad/s)' },
  f1: { displayKey: 'f_1', displayDesc: 'Tần số hài cơ bản (Hz)' },
  d_k: { displayKey: 'd_k', displayDesc: 'Tỉ lệ thời gian chiếm dụng của khoảng trạng thái k (T_k / T)' },
  X_k: { displayKey: 'X_k', displayDesc: 'Giá trị hằng của tín hiệu trong khoảng k' },
  R: { displayKey: 'R', displayDesc: 'Điện trở tải (Ω)' },
  L: { displayKey: 'L', displayDesc: 'Điện cảm (H)' },
  Z_n: { displayKey: '|Z_n|', displayDesc: 'Độ lớn trở kháng tải ở sóng hài bậc n (Ω)' },
  φ_n: { displayKey: 'φ_n', displayDesc: 'Góc lệch pha tải ở sóng hài bậc n (rad)' },
  'U_n,I_n': { displayKey: 'U_n, I_n', displayDesc: 'Giá trị hiệu dụng điện áp và dòng điện sóng hài bậc n (V, A)' },
  'U,I': { displayKey: 'U, I', displayDesc: 'Giá trị hiệu dụng toàn phần của điện áp và dòng điện (V, A)' },
  'P,Q,S': { displayKey: 'P, Q, S', displayDesc: 'Công suất tác dụng (W), phản kháng (var), biểu kiến (VA)' },
  k: { displayKey: 'k', displayDesc: 'Số pha (1 hoặc 3) hoặc tỉ lệ chu kỳ đóng (đóng ngắt chu kỳ nguyên)' },
  'Vs,Ud': { displayKey: 'U_d', displayDesc: 'Điện áp nguồn một chiều ngõ vào / DC bus (V)' },
  'Vo,Uo': { displayKey: 'U_o', displayDesc: 'Điện áp đầu ra trung bình có dấu (V)' },
  V: { displayKey: '|U_o|', displayDesc: 'Độ lớn điện áp đầu ra trung bình (V)' },
  D: { displayKey: 'D', displayDesc: 'Tỷ số thời gian đóng t_on / T_s (0 < D < 1)' },
  'Ts,fs': { displayKey: 'T_s, f_s', displayDesc: 'Chu kỳ đóng ngắt (s) và tần số đóng ngắt f_s = 1/T_s (Hz)' },
  'R,L,C': { displayKey: 'R, L, C', displayDesc: 'Điện trở tải (Ω), điện cảm (H), điện dung tụ lọc (F)' },
  E: { displayKey: 'E', displayDesc: 'Sức điện động của tải R–L–E theo chiều quy ước u_o (V)' },
  Io: { displayKey: 'I_o', displayDesc: 'Dòng điện tải trung bình (A; độ lớn với Buck–Boost)' },
  IL: { displayKey: 'I_L', displayDesc: 'Dòng điện trung bình qua cuộn cảm (A)' },
  'iL,io,iC': { displayKey: 'i_L, i_o, i_C', displayDesc: 'Dòng điện tức thời qua cuộn cảm, tải và tụ lọc (A)' },
  'Iin,IS,ID': { displayKey: 'I_d, I_{S,tb}, I_{D,tb}', displayDesc: 'Dòng trung bình nguồn, khóa S và diode D trên cả chu kỳ T_s (A)' },
  ΔiL: { displayKey: 'Δi_L', displayDesc: 'Độ nhấp nhô đỉnh–đỉnh của dòng cuộn cảm (A)' },
  ΔVo: { displayKey: 'ΔU_o', displayDesc: 'Độ nhấp nhô đỉnh–đỉnh của điện áp đầu ra (V)' },
  'Imax,Imin': { displayKey: 'i_{L,max}, i_{L,min}', displayDesc: 'Giá trị cực đại và cực tiểu tức thời của dòng cuộn cảm (A)' },
  'Rcrit,Lcrit': { displayKey: 'R_crit, L_crit', displayDesc: 'Điện trở và điện cảm tới hạn tại ranh giới CCM–DCM (Ω, H)' },
  K: { displayKey: 'K', displayDesc: 'Tham số không thứ nguyên K = 2Lf_s / R (dùng trong DCM)' },
  M: { displayKey: 'M', displayDesc: 'Hệ số truyền đạt điện áp U_o / U_d' },
  'V_S,off': { displayKey: 'U_{S,off,max}', displayDesc: 'Độ lớn điện áp khóa cực đại trên khóa S khi ngắt (V)' },
  'V_D,reverse': { displayKey: '|u_{D,AK}|_max', displayDesc: 'Độ lớn điện áp khóa ngược cực đại trên diode D (V)' },
  'U+,U−': { displayKey: 'U_+, U_-', displayDesc: 'Hai mức điện áp đầu ra của bộ băm xung hai mức (V)' },
  R_ESR: { displayKey: 'R_ESR', displayDesc: 'Điện trở nối tiếp tương đương của tụ lọc (Ω)' },
  'Np,Ns,Nr': { displayKey: 'N_p, N_s, N_r', displayDesc: 'Số vòng dây cuộn sơ cấp, thứ cấp và cuộn khử từ biến áp' },
  Lm: { displayKey: 'L_m', displayDesc: 'Điện cảm từ hóa biến áp quy đổi về phía sơ cấp (H)' },
  ILm: { displayKey: 'I_{Lm}', displayDesc: 'Dòng từ hóa trung bình quy đổi về sơ cấp (A)' },
  Vpri: { displayKey: 'U_sơ cấp', displayDesc: 'Biên độ điện áp đặt lên cuộn sơ cấp biến áp (V)' },
  Ud: { displayKey: 'U_d', displayDesc: 'Điện áp nguồn một chiều toàn bus DC (V)' },
  'U_h,rms': { displayKey: 'U_{h,rms}', displayDesc: 'Giá trị hiệu dụng của sóng hài điện áp bậc h (V)' },
  'U_1,rms': { displayKey: 'U_{1,rms}', displayDesc: 'Giá trị hiệu dụng thành phần cơ bản (hài bậc 1) của điện áp (V)' },
  'U_AN, U_AB': { displayKey: 'U_{AN}, U_{AB}', displayDesc: 'Điện áp pha tải sao (U_{AN}) và điện áp dây (U_{AB}) (V)' },
  'uAO,uBO,uCO': { displayKey: 'u_{AO}, u_{BO}, u_{CO}', displayDesc: 'Điện áp cực tức thời các nhánh so với trung điểm O của bus DC (V)' },
  'sA,sB,sC': { displayKey: 's_A, s_B, s_C', displayDesc: 'Trạng thái khóa trên mỗi nhánh (1: đóng, 0: ngắt)' },
  ma: { displayKey: 'm_a', displayDesc: 'Chỉ số điều chế biên độ (tỉ số biên độ sóng điều khiển trên sóng mang)' },
  mf: { displayKey: 'm_f', displayDesc: 'Chỉ số điều chế tần số m_f = f_c / f_1' },
  'fc,fs': { displayKey: 'f_c (f_s)', displayDesc: 'Tần số sóng mang tam giác / tần số đóng ngắt (Hz)' },
  'r,rx': { displayKey: 'r, r_x', displayDesc: 'Tín hiệu điều khiển chuẩn hóa nằm trong [−1, 1]' },
  d: { displayKey: 'd', displayDesc: 'Hệ số đóng cục bộ của khóa trên trong một chu kỳ sóng mang T_s' },
  'Ts,T1': { displayKey: 'T_s, T_1', displayDesc: 'Chu kỳ sóng mang (T_s) và chu kỳ hài cơ bản (T_1) (s)' },
  k_h: { displayKey: 'k_h', displayDesc: 'Hệ số sóng hài bậc h tra từ bảng theo đúng chuẩn hóa của bảng' },
  δ: { displayKey: 'δ', displayDesc: 'Góc dịch pha giữa hai nhánh cầu H (rad)' },
  'v*_x': { displayKey: 'u_x*', displayDesc: 'Điện áp pha đặt (tham chiếu) (V)' },
  v0: { displayKey: 'u_0', displayDesc: 'Điện áp thứ tự không (offset chung) cộng thêm vào ba pha (V)' },
  'n,h': { displayKey: 'n, h', displayDesc: 'Bậc sóng hài nguyên dương' },
  Us: { displayKey: 'U_s', displayDesc: 'Giá trị hiệu dụng điện áp nguồn xoay chiều hình sin (V)' },
  Um: { displayKey: 'U_m', displayDesc: 'Biên độ điện áp nguồn xoay chiều U_m = √2·U_s (V)' },
  Uo: { displayKey: 'U_o', displayDesc: 'Giá trị hiệu dụng điện áp trên tải (U_{o,tb} là thành phần DC) (V)' },
  θ: { displayKey: 'θ', displayDesc: 'Góc pha tức thời θ = ωt (rad)' },
  'α,α1,α2': { displayKey: 'α, α_1, α_2', displayDesc: 'Góc kích (góc điều khiển) của SCR (rad)' },
  β: { displayKey: 'β', displayDesc: 'Góc tắt dòng của SCR (rad)' },
  φ: { displayKey: 'φ', displayDesc: 'Góc lệch pha tải R–L: φ = arctan(ωL/R) (rad)' },
  'R,L': { displayKey: 'R, L', displayDesc: 'Điện trở tải (Ω) và điện cảm tải (H)' },
  Z: { displayKey: '|Z|', displayDesc: 'Độ lớn trở kháng tải R–L ở tần số lưới √(R² + (ωL)²) (Ω)' },
  'i,Io': { displayKey: 'i(θ), I_o', displayDesc: 'Dòng điện tải tức thời và giá trị hiệu dụng dòng tải (A)' },
  'I_T,av,I_T,rms': { displayKey: 'I_{T,tb}, I_{T,rms}', displayDesc: 'Dòng điện trung bình và hiệu dụng qua mỗi SCR tính trên cả chu kỳ lưới (A)' },
  'P,PF': { displayKey: 'P, PF', displayDesc: 'Công suất tác dụng trên tải (W) và hệ số công suất tổng (không thứ nguyên)' },
};

/**
 * Formats formula variable dictionary keys & descriptions for ReferenceView formula cards.
 */
export function formatFormulaVarEntry(
  rawKey: string,
  rawDesc: string,
  ctx: NotationContext = {},
): { displayKey: string; displayDesc: string } {
  const clean = CLEAN_VAR_DESC[rawKey];
  if (clean) {
    // Context tweak for AC-AC k vs General k
    if (rawKey === 'k' && ctx.chapter === 'AC-AC') {
      return { displayKey: 'k', displayDesc: 'Tỉ lệ số chu kỳ đóng trên tổng chu kỳ điều khiển (n / (n + m))' };
    }
    return clean;
  }
  let displayKey = rawKey;
  if (ctx.chapter !== 'AC-AC') {
    if (rawKey === 'V_s' || rawKey === 'Vs') displayKey = 'U_d';
    else if (rawKey === 'V_o' || rawKey === 'Vo') displayKey = 'U_o';
    else if (rawKey === 'V') displayKey = '|U_o|';
    else if (rawKey === 'v_L') displayKey = 'u_L';
    else if (rawKey === 'V_{S,off}') displayKey = 'U_{S,off,max}';
    else if (rawKey === 'V_{D,reverse}') displayKey = '|u_{D,AK}|_max';
  }
  return {
    displayKey,
    displayDesc: formatProseTerminology(rawDesc, ctx),
  };
}

/**
 * Selects only the variable-dictionary entries that actually appear in a formula's LaTeX
 * (instead of dumping all ~25 generic chapter-wide variables on every card).
 */
export function filterRelevantFormulaVars(
  latex: string,
  variables: Record<string, string>,
): Array<[string, string]> {
  const matchTokens: Record<string, RegExp> = {
    T: /\\int_0\^T|\\frac1T|\bT\b/,
    'x(t)': /x\(t\)/,
    X: /\bX\b|X\^2|\\hat X/,
    X_0: /X_0/,
    X_n: /X_n/,
    n: /\bn\b|_n/,
    'a_n,b_n': /a_n|b_n/,
    ω: /\\omega/,
    f1: /f_1|\\omega/,
    d_k: /d_k/,
    X_k: /X_k/,
    R: /\bR\b/,
    L: /\bL\b/,
    Z_n: /Z_n/,
    φ_n: /\\varphi_n/,
    'U_n,I_n': /U_n|I_n|U_1|I_1/,
    'U,I': /U_\{\\rm|I_\{\\rm|U_1|I_1/,
    'P,Q,S': /\bP\b|P_1|Q_1|S_1|\bS\b/,
    k: /\bk\b/,
    'Vs,Ud': /V_s|U_d/,
    'Vo,Uo': /V_o|U_o/,
    V: /\bV\b/,
    D: /\bD\b/,
    'Ts,fs': /T_s|f_s/,
    'R,L,C': /\bR\b|\bL\b|\bC\b/,
    E: /\bE\b/,
    Io: /I_o/,
    IL: /I_L/,
    'iL,io,iC': /i_L|i_o|i_C|i\(t\)/,
    'Iin,IS,ID': /I_\{in\}|I_S|I_D|I_\{S,|I_\{D,/,
    ΔiL: /\\Delta i/,
    ΔVo: /\\Delta V_o|\\Delta U_o|\\Delta v/,
    'Imax,Imin': /i_\{\\max|i_\{\\min/,
    'Rcrit,Lcrit': /R_\{crit\}|L_\{crit\}/,
    K: /\bK\b/,
    M: /\bM\b/,
    'V_S,off': /V_\{S,off\}/,
    'V_D,reverse': /V_\{D,reverse\}/,
    'U+,U−': /U_\+|U_-/,
    R_ESR: /R_\{ESR\}/,
    'Np,Ns,Nr': /N_p|N_s|N_r/,
    Lm: /L_m/,
    ILm: /I_\{Lm\}/,
    Vpri: /V_\{pri\}/,
    Ud: /U_d/,
    'U_h,rms': /U_\{h,rms\}|U_\{n,rms\}|U_\{LL,h|U_\{ph,h/,
    'U_1,rms': /U_\{1,rms\}|U_\{LL,1/,
    'U_AN, U_AB': /U_\{AN|U_\{AB|u_\{AN|u_\{AB|U_\{LL/,
    'uAO,uBO,uCO': /u_\{AO\}|u_\{BO\}|u_\{CO\}/,
    'sA,sB,sC': /s_A|s_B|s_C|s_\{A,k\}/,
    ma: /m_a/,
    mf: /m_f/,
    'fc,fs': /f_c|f_s/,
    'r,rx': /\br\b|r_A|r_B|r_x/,
    d: /\bd\b|d_k/,
    'Ts,T1': /T_s|T_1/,
    k_h: /k_h/,
    δ: /\\delta/,
    'v*_x': /v_[abcx]\^\*/,
    v0: /v_0/,
    'n,h': /\bn\b|\bh\b|_h|_n/,
    Us: /U_s/,
    Um: /U_m/,
    Uo: /U_o|U_\{o,av\}/,
    θ: /\\theta/,
    'α,α1,α2': /\\alpha/,
    β: /\\beta/,
    φ: /\\varphi/,
    'R,L': /\bR\b|\bL\b/,
    Z: /\bZ\b/,
    'i,Io': /\bi\b|i\(|I_o|I_\{L,1\}/,
    'I_T,av,I_T,rms': /I_\{T,/,
    'P,PF': /\bP\b|PF/,
  };

  const entries = Object.entries(variables);
  const picked = entries.filter(([k]) => {
    const re = matchTokens[k];
    return re ? re.test(latex) : true;
  });
  return picked.length > 0 ? picked : entries.slice(0, 6);
}

/**
 * Formats waveform axis unit labels cleanly in Vietnamese.
 */
export function formatAxisUnitLabel(axisUnit: string): string {
  switch (axisUnit) {
    case 't/Ts':
      return 't / T_s (chu kỳ đóng ngắt chuẩn hóa)';
    case 't/T1':
      return 't / T_1 (chu kỳ cơ bản chuẩn hóa)';
    case 'rad':
      return 'ωt (rad)';
    case 't/T_burst':
      return 't / T_1 (số chu kỳ lưới trong chu kỳ đóng ngắt)';
    default:
      return axisUnit;
  }
}

/**
 * Formats a compact list of old -> new alias cues for a formula card when its LaTeX changed
 * under standardized display, so students recognize both notations immediately.
 */
export function getFormulaAliasNote(rawLatex: string, formattedLatex: string): string | null {
  if (rawLatex === formattedLatex) return null;
  const pairs: string[] = [];
  if (/(?<!\\)V_s(?![a-z])/.test(rawLatex)) pairs.push('U_d ≡ V_s');
  if (/(?<!\\)V_o(?![a-z])/.test(rawLatex)) pairs.push('U_o ≡ V_o');
  if (/\\Delta V_o\b/.test(rawLatex)) pairs.push('ΔU_o ≡ ΔV_o');
  if (/V_\{S,off\}/.test(rawLatex)) pairs.push('U_{S,off,max} ≡ V_{S,off}');
  if (/V_\{D,reverse\}/.test(rawLatex)) pairs.push('|u_{D,AK}|_max ≡ V_{D,reverse} (độ lớn dương)');
  if (/\bv_L\b|\bv_\{L,k\}/.test(rawLatex)) pairs.push('u_L ≡ v_L');
  if (/\bv_C\b/.test(rawLatex)) pairs.push('u_C ≡ v_C');
  if (/\bv_o\b/.test(rawLatex)) pairs.push('u_o ≡ v_o');
  if (/I_\{T,av\}/.test(rawLatex)) pairs.push('I_{T,tb} ≡ I_{T,av}');
  if (/U_\{o,av\}/.test(rawLatex)) pairs.push('U_{o,tb} ≡ U_{o,av}');
  if (pairs.length === 0) return null;
  return `Ánh xạ ký hiệu: ${pairs.join(' · ')}`;
}
