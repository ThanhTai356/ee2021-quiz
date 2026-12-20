/**
 * Hand-crafted HCMUT EE2021 exam-style Vietnamese copy for:
 * - All 102 formulas (F-*) in formulas.json
 * - All 104 formula questions (QF-*) and 18 mistake-drill questions (QM-*) in formula_questions.json
 * - All 18 personal mistakes (M-*) in personal_mistakes.json
 *
 * Strictly a display layer: never modifies raw JSON records, IDs, or grading answers.
 */

export interface FormulaDisplayCopy {
  title: string;
  prompt: string;
  conditions: string;
  explanation: string;
  signConvention?: string;
  timeBasis?: string;
  /** True when the formula is derived/supplementary and not directly boxed in core exam slides. */
  supplementary?: boolean;
  supplementaryReason?: string;
}

export interface ExtraQuestionCopy {
  prompt: string;
  conditions: string;
  explanation: string;
  supplementary?: boolean;
  supplementaryReason?: string;
}

export interface MistakeDisplayCopy {
  title: string;
  evidence: string;
  remediation: string;
  categoryVi: string;
}

export const FORMULA_DISPLAY_MAP: Record<string, FormulaDisplayCopy> = {
  // === ĐẠI LƯỢNG NỀN (1–12) ===
  'F-avg': {
    title: 'Giá trị trung bình của tín hiệu tuần hoàn',
    prompt: 'Cho tín hiệu điện áp hoặc dòng điện tức thời x(t) biến thiên tuần hoàn với chu kỳ T. Viết công thức tính giá trị trung bình x̄ trong một chu kỳ.',
    conditions: 'Tín hiệu x(t) tuần hoàn theo chu kỳ T đang xét.',
    explanation: 'Giá trị trung bình bằng diện tích đại số (có dấu) của đồ thị x(t) trong một chu kỳ chia cho chu kỳ T.',
    timeBasis: 'Tích phân lấy trên đúng một chu kỳ T của tín hiệu.',
  },
  'F-rms': {
    title: 'Giá trị hiệu dụng toàn phần (RMS)',
    prompt: 'Cho tín hiệu điện áp hoặc dòng điện tức thời x(t) tuần hoàn với chu kỳ T. Viết công thức định nghĩa giá trị hiệu dụng toàn phần X.',
    conditions: 'Tín hiệu x(t) tuần hoàn theo chu kỳ T.',
    explanation: 'Bình phương tín hiệu tức thời trước khi lấy tích phân trung bình trên một chu kỳ rồi khai căn bậc hai; phần bán kỳ âm sau khi bình phương vẫn đóng góp dương.',
    timeBasis: 'Tích phân lấy trên đúng một chu kỳ T.',
  },
  'F-piece': {
    title: 'Giá trị hiệu dụng của tín hiệu gồm nhiều mức hằng',
    prompt: 'Cho tín hiệu tuần hoàn x(t) nhận các giá trị hằng X_k trong các khoảng thời gian chiếm tỉ lệ d_k = T_k / T (với tổng các d_k bằng 1). Viết công thức tính giá trị hiệu dụng toàn phần X.',
    conditions: 'Trong mỗi khoảng k tín hiệu giữ mức hằng X_k với tỉ lệ thời gian d_k = T_k / T và ∑d_k = 1.',
    explanation: 'Tính giá trị hiệu dụng từ trung bình có trọng số của các bình phương X_k² theo tỉ lệ thời gian d_k; không lấy căn sai bằng cách nhân tuyến tính với d_k.',
    timeBasis: 'Tổng tỉ lệ thời gian các đoạn trong một chu kỳ T phải bằng 1.',
  },
  'F-sine': {
    title: 'Liên hệ giữa biên độ và giá trị hiệu dụng của một sóng hài hình sin',
    prompt: 'Xét một thành phần sóng hài bậc n dạng hình sin thuần túy có biên độ X̂_n. Viết công thức tính giá trị hiệu dụng X_n của thành phần sóng hài đó.',
    conditions: 'Áp dụng riêng cho từng thành phần sóng hài dạng hình sin thuần túy.',
    explanation: 'Giá trị hiệu dụng của một sóng sin bằng biên độ chia √2. Không áp dụng trực tiếp công thức này cho tổng tín hiệu sóng vuông hoặc xung PWM.',
    timeBasis: 'Tính trên chu kỳ cơ bản T_1 của thành phần hình sin.',
  },
  'F-parseval': {
    title: 'Quan hệ Parseval giữa RMS toàn phần và các sóng hài',
    prompt: 'Cho tín hiệu tuần hoàn được khai triển Fourier gồm thành phần một chiều X_0 và các sóng hài bậc n có giá trị hiệu dụng X_n (n ≥ 1). Viết công thức tính giá trị hiệu dụng toàn phần X theo X_0 và các X_n.',
    conditions: 'Các X_n là giá trị hiệu dụng (không phải biên độ) của từng thành phần sóng hài bậc n.',
    explanation: 'Do các thành phần sóng hài trực giao nhau, bình phương giá trị hiệu dụng toàn phần bằng tổng bình phương thành phần DC và các sóng hài; không cộng đại số trực tiếp các giá trị hiệu dụng.',
    timeBasis: 'Chu kỳ cơ bản T_1 của chuỗi Fourier.',
  },
  'F-fourier': {
    title: 'Hệ số khai triển Fourier và biên độ sóng hài bậc n',
    prompt: 'Cho tín hiệu tuần hoàn x(t) có chu kỳ T và tần số góc cơ bản ω = 2π/T. Viết công thức xác định biên độ sóng hài bậc n (X̂_n) thông qua hai hệ số Fourier a_n và b_n (n ≥ 1).',
    conditions: 'Tín hiệu tuần hoàn chu kỳ T, bậc hài nguyên dương n ≥ 1.',
    explanation: 'Biên độ sóng hài bậc n là X̂_n = √(a_n² + b_n²). Để suy ra giá trị hiệu dụng X_n của sóng hài bậc n, lấy X̂_n chia cho √2.',
    timeBasis: 'Tích phân trên một chu kỳ cơ bản T.',
  },
  'F-thd': {
    title: 'Độ méo hài tổng (THD) khi không có thành phần một chiều',
    prompt: 'Cho tín hiệu xoay chiều tuần hoàn không có thành phần một chiều (X_0 = 0) với giá trị hiệu dụng hài cơ bản X_1 > 0 và các hài bậc cao X_n (n ≥ 2). Viết công thức tính độ méo hài tổng THD_x.',
    conditions: 'Không có thành phần DC (X_0 = 0), giá trị hiệu dụng hài cơ bản X_1 > 0.',
    explanation: 'THD là tỉ số giữa giá trị hiệu dụng tổng hợp của tất cả các sóng hài bậc cao (n ≥ 2) với giá trị hiệu dụng hài cơ bản X_1; khi X_0 = 0 có thể tính nhanh bằng √(X² − X_1²) / X_1.',
    timeBasis: 'Chu kỳ cơ bản T_1.',
  },
  'F-rlz': {
    title: 'Độ lớn trở kháng và góc lệch pha của tải R–L ở sóng hài bậc n',
    prompt: 'Cho tải R–L mắc nối tiếp với tần số góc cơ bản ω = 2πf_1. Viết công thức xác định độ lớn trở kháng |Z_n| và góc lệch pha φ_n của tải đối với sóng hài bậc n.',
    conditions: 'Tải R–L tuyến tính (R > 0), tần số góc hài cơ bản ω = 2πf_1.',
    explanation: 'Cảm kháng tỉ lệ bậc hài (X_{L,n} = nωL) nên mỗi bậc hài n có trở kháng |Z_n| và góc trễ pha φ_n khác nhau.',
    timeBasis: 'Đáp ứng xác lập hình sin ở tần số hài bậc n (f_n = n·f_1).',
  },
  'F-rli': {
    title: 'Giá trị hiệu dụng dòng điện sóng hài bậc n qua tải R–L',
    prompt: 'Cho điện áp sóng hài bậc n đặt trực tiếp lên một nhánh tải R–L có giá trị hiệu dụng U_n. Viết công thức tính giá trị hiệu dụng dòng điện sóng hài bậc n (I_n) qua nhánh tải.',
    conditions: 'U_n là giá trị hiệu dụng điện áp hài bậc n đặt đúng trên nhánh tải R–L đang xét (với tải 3 pha nối sao phải dùng điện áp pha U_{AN,n}).',
    explanation: 'Áp dụng định luật Ohm riêng cho từng bậc hài: I_n = U_n / |Z_n|. Với tải ba pha đấu sao, cần chia điện áp pha (không lấy điện áp dây) cho trở kháng một pha.',
    timeBasis: 'Xác lập hình sin ở tần số hài bậc n.',
  },
  'F-prl': {
    title: 'Công suất tác dụng toàn phần trên tải R–L (1 pha và 3 pha cân bằng)',
    prompt: 'Cho tải R–L (không chứa sức điện động E) được cấp bởi nguồn có chứa sóng hài, với k = 1 cho tải 1 pha và k = 3 cho tải 3 pha cân bằng. Viết công thức tính công suất tác dụng toàn phần P theo giá trị hiệu dụng dòng điện qua một pha tải.',
    conditions: 'Tải R–L không có nguồn sức điện động E; k = 1 (1 pha) hoặc k = 3 (3 pha cân bằng); I_rms là dòng hiệu dụng toàn phần của mỗi pha tải.',
    explanation: 'Cuộn cảm lý tưởng không tiêu thụ công suất tác dụng trung bình nên toàn bộ công suất tác dụng tiêu tán trên điện trở R: P = k·R·I_rms² = k·R·(I_0² + ∑I_n²).',
    timeBasis: 'Trung bình trên một chu kỳ cơ bản T_1.',
  },
  'F-pqs1': {
    title: 'Công suất tác dụng, phản kháng và biểu kiến thành phần cơ bản (P_1, Q_1, S_1)',
    prompt: 'Cho tải R–L (1 pha với k = 1, hoặc 3 pha cân bằng với k = 3) có điện áp pha hiệu dụng hài cơ bản U_1, dòng pha hiệu dụng hài cơ bản I_1 và góc lệch pha φ_1. Viết công thức tính P_1, Q_1 và S_1.',
    conditions: 'U_1, I_1 là giá trị hiệu dụng thành phần cơ bản trên mỗi pha tải; k = 1 (1 pha) hoặc k = 3 (3 pha cân bằng).',
    explanation: 'Các công thức P_1, Q_1, S_1 chỉ áp dụng cho riêng thành phần cơ bản (hài bậc 1). Khi dòng hoặc áp bị méo hài, không được lấy √(S² − P²) để gán cho Q_1.',
    timeBasis: 'Thành phần hình sin cơ bản tần số f_1.',
  },
  'F-pf': {
    title: 'Hệ số công suất tổng (PF) và công suất biểu kiến toàn phần',
    prompt: 'Cho tải (1 pha với k = 1 hoặc 3 pha cân bằng với k = 3) có công suất tác dụng toàn phần P, điện áp pha hiệu dụng toàn phần U_rms và dòng điện pha hiệu dụng toàn phần I_rms. Viết công thức tính hệ số công suất tổng PF và công suất biểu kiến S.',
    conditions: 'k = 1 (1 pha) hoặc k = 3 (3 pha cân bằng); U_rms và I_rms là giá trị hiệu dụng toàn phần tương ứng của mỗi pha.',
    explanation: 'Khi điện áp hoặc dòng điện không hình sin, hệ số công suất tổng PF = P / S nói chung nhỏ hơn cosφ_1 do có thêm méo hài.',
    timeBasis: 'Tính trên một chu kỳ cơ bản T_1.',
  },

  // === DC–DC TỔNG QUÁT (13–19) ===
  'F-voltsec': {
    title: 'Nguyên lý cân bằng volt–giây (từ thông) trên cuộn cảm',
    prompt: 'Xét bộ biến đổi DC–DC ở trạng thái xác lập tuần hoàn, trong đó điện áp tức thời trên cuộn cảm giữ mức hằng u_{L,k} trong mỗi khoảng chiếm tỉ lệ thời gian d_k. Viết phương trình cân bằng volt–giây (cân bằng từ thông) trên cuộn cảm.',
    conditions: 'Chế độ xác lập tuần hoàn; điện áp trên cuộn cảm L gần như không đổi trên từng khoảng trạng thái k.',
    explanation: 'Ở trạng thái xác lập, dòng điện cảm đầu và cuối chu kỳ bằng nhau nên độ biến thiên từ thông (tích phân điện áp u_L trong cả chu kỳ T_s) bằng 0.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở trạng thái xác lập.',
  },
  'F-charge': {
    title: 'Nguyên lý cân bằng điện lượng (điện tích) trên tụ điện',
    prompt: 'Xét tụ lọc trong bộ biến đổi DC–DC làm việc ở trạng thái xác lập tuần hoàn với chu kỳ đóng ngắt T_s. Viết phương trình cân bằng điện lượng trên tụ theo dòng điện tức thời i_C(t).',
    conditions: 'Chế độ xác lập tuần hoàn theo chu kỳ đóng ngắt T_s.',
    explanation: 'Điện áp trên tụ ở đầu và cuối chu kỳ bằng nhau nên điện lượng tích lũy sau một chu kỳ T_s bằng 0, nghĩa là dòng điện trung bình qua tụ bằng 0.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở trạng thái xác lập.',
  },
  'F-ripple': {
    title: 'Quan hệ giữa độ nhấp nhô đỉnh–đỉnh và giá trị cực đại, cực tiểu của dòng cuộn cảm',
    prompt: 'Cho bộ biến đổi DC–DC làm việc xác lập ở chế độ dòng liên tục (CCM), dòng cuộn cảm có dạng tam giác với giá trị trung bình I_L và độ nhấp nhô đỉnh–đỉnh Δi_L. Viết công thức liên hệ giữa Δi_L với hai biên cực đại i_{L,max} và cực tiểu i_{L,min}.',
    conditions: 'Chế độ dòng liên tục (CCM), dòng cuộn cảm dạng tam giác đối xứng quanh giá trị trung bình I_L.',
    explanation: 'Độ nhấp nhô Δi_L là hiệu đỉnh–đỉnh (i_{L,max} − i_{L,min}), do đó hai biên dòng chỉ cộng hoặc trừ một nửa độ nhấp nhô (Δi_L / 2) quanh I_L.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
  },
  'F-tri': {
    title: 'Giá trị hiệu dụng dòng cuộn cảm dạng tam giác có thành phần một chiều',
    prompt: 'Cho dòng cuộn cảm trong bộ biến đổi DC–DC chế độ CCM có dạng sóng tam giác tuyến tính với giá trị trung bình I_L và độ nhấp nhô đỉnh–đỉnh Δi_L. Viết công thức tính giá trị hiệu dụng I_{L,rms} trong một chu kỳ T_s.',
    conditions: 'Dòng cuộn cảm dạng tam giác gồm hai đoạn tuyến tính trong một chu kỳ T_s (chế độ CCM).',
    explanation: 'Thành phần xoay chiều dạng tam giác đỉnh–đỉnh Δi_L có giá trị hiệu dụng bằng Δi_L / √12; theo định lý Parseval ta có I_{L,rms} = √(I_L² + Δi_L² / 12).',
    timeBasis: 'Lấy trên toàn bộ một chu kỳ đóng ngắt T_s.',
  },
  'F-sw-rms': {
    title: 'Giá trị hiệu dụng dòng điện qua khóa bán dẫn S (chế độ CCM)',
    prompt: 'Trong bộ biến đổi DC–DC chế độ CCM, khóa bán dẫn S dẫn dòng cuộn cảm i_L (trung bình I_L, độ nhấp nhô đỉnh–đỉnh Δi_L) trong khoảng thời gian D·T_s và ngắt trong khoảng còn lại. Viết công thức tính giá trị hiệu dụng dòng qua khóa I_{S,rms}.',
    conditions: 'Chế độ dòng liên tục (CCM); khóa S mang toàn bộ dòng i_L trong khoảng đóng D·T_s và bằng 0 trong khoảng (1 − D)·T_s.',
    explanation: 'Giá trị hiệu dụng tính trên cả chu kỳ T_s tỉ lệ với √D (không phải D): I_{S,rms} = √D · I_{L,rms}. Trong khi đó, dòng trung bình qua khóa mới là I_{S,tb} = D · I_L.',
    timeBasis: 'Tính trên toàn bộ một chu kỳ đóng ngắt T_s (không chỉ riêng khoảng khóa dẫn).',
  },
  'F-di-rms': {
    title: 'Giá trị hiệu dụng dòng điện qua diode D (chế độ CCM)',
    prompt: 'Trong bộ biến đổi DC–DC chế độ CCM, diode D dẫn dòng cuộn cảm i_L (trung bình I_L, độ nhấp nhô đỉnh–đỉnh Δi_L) trong khoảng khóa ngắt (1 − D)·T_s và khóa trong khoảng D·T_s. Viết công thức tính giá trị hiệu dụng dòng qua diode I_{D,rms}.',
    conditions: 'Chế độ dòng liên tục (CCM); diode dẫn dòng i_L trong khoảng (1 − D)·T_s.',
    explanation: 'Tính trên toàn chu kỳ T_s, dòng hiệu dụng qua diode nhân với hệ số √(1 − D): I_{D,rms} = √(1 − D) · I_{L,rms}, khác với dòng trung bình I_{D,tb} = (1 − D)·I_L.',
    timeBasis: 'Tính trên toàn bộ một chu kỳ đóng ngắt T_s.',
  },
  'F-pdc': {
    title: 'Cân bằng công suất một chiều của bộ biến đổi DC–DC lý tưởng',
    prompt: 'Xét bộ biến đổi DC–DC lý tưởng (không tổn hao) có nguồn vào U_d, dòng nguồn trung bình I_in và đầu ra phẳng với độ lớn điện áp |U_o|, dòng tải trung bình I_o. Viết phương trình cân bằng công suất đầu ra và đầu vào.',
    conditions: 'Bộ biến đổi lý tưởng (hiệu suất 100%), điện áp đầu ra gần phẳng, các đại lượng lấy độ lớn theo quy ước thụ động.',
    explanation: 'Do không có tổn hao, công suất đầu ra bằng công suất cấp từ nguồn DC: P_o = |U_o|·I_o = U_d·I_in. Lưu ý không nhầm dòng nguồn trung bình I_in với dòng cuộn cảm I_L (ví dụ ở mạch Buck thì I_in = D·I_L).',
    timeBasis: 'Công suất trung bình trên một chu kỳ T_s.',
  },

  // === BUCK (20–29) ===
  'F-buck-gain': {
    title: 'Điện áp đầu ra trung bình của bộ biến đổi giảm áp (Buck — CCM)',
    prompt: 'Cho bộ biến đổi DC–DC giảm áp (Buck) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM), nguồn một chiều U_d và tỷ số đóng D = t_on / T_s. Viết công thức tính điện áp đầu ra trung bình U_o.',
    conditions: 'Mạch Buck lý tưởng, chế độ dòng liên tục (CCM), tải thuần trở R, tụ lọc đủ lớn (độ nhấp nhô áp nhỏ).',
    explanation: 'Áp dụng cân bằng volt–giây trên cuộn cảm: D·(U_d − U_o) + (1 − D)·(−U_o) = 0 ⇒ U_o = D·U_d.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở chế độ xác lập.',
  },
  'F-buck-il': {
    title: 'Dòng điện cảm trung bình của bộ biến đổi giảm áp (Buck — CCM)',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc xác lập ở chế độ CCM với dòng tải trung bình I_o. Viết công thức liên hệ giữa dòng điện trung bình qua cuộn cảm I_L và dòng tải I_o.',
    conditions: 'Mạch Buck lý tưởng, trạng thái xác lập (dòng trung bình qua tụ lọc bằng 0).',
    explanation: 'Tại nút ngõ ra, theo KCL có i_L = i_C + i_o. Vì dòng trung bình qua tụ bằng 0 ở xác lập nên I_L = I_o.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-buck-in': {
    title: 'Dòng nguồn trung bình và dòng trung bình qua khóa S, diode D của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ CCM với dòng cuộn cảm trung bình I_L và tỷ số đóng D. Viết công thức tính dòng nguồn trung bình I_in, dòng trung bình qua khóa S (I_S) và qua diode D (I_D).',
    conditions: 'Mạch Buck lý tưởng, chế độ CCM, tính trung bình trên cả chu kỳ T_s.',
    explanation: 'Khi S đóng (khoảng D·T_s), nguồn cấp dòng qua S và L nên I_in = I_S = D·I_L. Khi S ngắt (khoảng (1 − D)·T_s), diode hồi tiếp D dẫn dòng L nên I_D = (1 − D)·I_L.',
    timeBasis: 'Trung bình trên toàn bộ một chu kỳ T_s.',
  },
  'F-buck-rip': {
    title: 'Độ nhấp nhô dòng điện cảm (đỉnh–đỉnh) của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d, tỷ số đóng D, điện cảm L và tần số đóng ngắt f_s. Viết công thức tính độ nhấp nhô đỉnh–đỉnh của dòng cuộn cảm Δi_L.',
    conditions: 'Mạch Buck lý tưởng, chế độ CCM, điện áp đầu ra U_o gần phẳng.',
    explanation: 'Trong khoảng S đóng, u_L = U_d − U_o = U_d(1 − D), do đó Δi_L = u_L·(D·T_s)/L = U_d·D(1 − D) / (L·f_s).',
    timeBasis: 'Độ biến thiên đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-buck-vr': {
    title: 'Độ nhấp nhô điện áp đầu ra (đỉnh–đỉnh) của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ CCM, bỏ qua điện trở nội tụ (ESR). Viết công thức tính độ nhấp nhô điện áp đầu ra đỉnh–đỉnh ΔU_o theo Δi_L, điện dung C và tần số đóng ngắt f_s.',
    conditions: 'Mạch Buck lý tưởng, chế độ CCM, bỏ qua điện trở nối tiếp tương đương ESR của tụ lọc.',
    explanation: 'Dòng qua tụ i_C = i_L − I_o có dạng tam giác đối xứng quanh 0; diện tích phần dương là ΔQ = (1/2)·(T_s/2)·(Δi_L/2) = Δi_L/(8f_s), suy ra ΔU_o = ΔQ/C = Δi_L/(8Cf_s).',
    timeBasis: 'Độ nhấp nhô đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-buck-crit': {
    title: 'Điện trở tải tới hạn (ranh giới CCM–DCM) của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng cấp tải thuần trở R với điện cảm L, tần số đóng ngắt f_s và tỷ số đóng D. Viết công thức tính điện trở tới hạn R_crit tại ranh giới giữa chế độ dòng liên tục (CCM) và gián đoạn (DCM).',
    conditions: 'Mạch Buck lý tưởng, tải thuần trở R, ranh giới CCM–DCM khi i_{L,min} = 0 (tức I_L = Δi_L / 2).',
    explanation: 'Đặt I_L = U_o/R = Δi_L/2 suy ra R_crit = 2Lf_s / (1 − D). Giữ cố định D, L, f_s: mạch làm việc ở CCM khi R ≤ R_crit và chuyển sang DCM khi R > R_crit (tải nhẹ).',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-buck-lcrit': {
    title: 'Điện cảm tới hạn L_crit (L_min) của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng cấp tải thuần trở R với tỷ số đóng D và tần số đóng ngắt f_s. Viết công thức tính điện cảm tối thiểu (điện cảm tới hạn) L_crit để mạch duy trì chế độ dòng liên tục (CCM).',
    conditions: 'Mạch Buck lý tưởng, tải thuần trở R, ranh giới CCM–DCM.',
    explanation: 'Giải điều kiện I_L ≥ Δi_L/2 theo L thu được L_crit = R(1 − D) / (2f_s). Để mạch làm việc ở CCM cần chọn L ≥ L_crit.',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-buck-stress': {
    title: 'Độ lớn điện áp khóa cực đại trên khóa S và diode D của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ CCM với nguồn một chiều U_d. Xác định độ lớn điện áp khóa cực đại trên khóa S (U_{S,off,max}) và độ lớn điện áp khóa ngược cực đại trên diode D (|u_{D,AK}|_max).',
    conditions: 'Mạch Buck lý tưởng, chế độ dòng liên tục (CCM).',
    explanation: 'Khi S ngắt (D dẫn), khóa S chịu điện áp U_{S,off,max} = U_d. Khi S đóng (D khóa ngược), điện áp tức thời có dấu trên diode là u_{D,AK} = −U_d < 0, tương ứng độ lớn áp khóa ngược cực đại |u_{D,AK}|_max = U_d.',
    signConvention: 'U_{S,off,max} và |u_{D,AK}|_max là độ lớn dương (> 0); điện áp tức thời có dấu trên diode khi khóa ngược mang dấu âm (u_{D,AK} = −U_d).',
    timeBasis: 'Giá trị cực đại trong một chu kỳ T_s.',
  },
  'F-buck-ic': {
    title: 'Dòng điện tức thời qua tụ lọc đầu ra của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng có dòng cuộn cảm tức thời i_L và dòng tải gần phẳng I_o. Viết biểu thức dòng điện tức thời i_C đi vào cực dương tụ lọc C.',
    conditions: 'Mạch Buck lý tưởng, chế độ CCM, tụ lọc song song tải R, quy ước dòng i_C đi vào cực dương tụ.',
    explanation: 'Áp dụng định luật KCL tại nút đầu ra trong cả hai trạng thái đóng và ngắt của khóa: i_C = i_L − I_o.',
    timeBasis: 'Giá trị tức thời trong cả chu kỳ T_s.',
  },
  'F-buck-dcm': {
    title: 'Hệ số truyền đạt điện áp ở chế độ dòng gián đoạn (DCM) của mạch Buck',
    prompt: 'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ dòng gián đoạn (DCM) với tải thuần trở R, tỷ số đóng D và tham số không thứ nguyên K = 2Lf_s / R. Viết công thức tính hệ số truyền đạt điện áp M = U_o / U_d.',
    conditions: 'Mạch Buck lý tưởng, chế độ dòng gián đoạn (DCM, có khoảng i_L = 0), tải R, K = 2Lf_s / R.',
    explanation: 'Suy ra từ tích phân xung dòng tam giác qua cuộn cảm kết hợp cân bằng điện lượng tụ lọc. Hệ số truyền đạt trong DCM phụ thuộc cả tải R, L và f_s.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở chế độ DCM.',
    supplementary: true,
    supplementaryReason: 'Công thức giải tích DCM suy dẫn mở rộng (P2), ít gặp hơn chế độ CCM trong đề thi.',
  },

  // === BOOST (30–39) ===
  'F-boost-gain': {
    title: 'Điện áp đầu ra trung bình của bộ biến đổi tăng áp (Boost — CCM)',
    prompt: 'Cho bộ biến đổi DC–DC tăng áp (Boost) lý tưởng làm việc xác lập ở chế độ dòng liên tục (CCM), nguồn một chiều U_d và tỷ số đóng D = t_on / T_s. Viết công thức tính điện áp đầu ra trung bình U_o.',
    conditions: 'Mạch Boost lý tưởng, chế độ dòng liên tục (CCM), tải thuần trở R, tụ lọc đủ lớn.',
    explanation: 'Cân bằng volt–giây trên cuộn cảm: D·U_d + (1 − D)·(U_d − U_o) = 0 ⇒ U_o = U_d / (1 − D).',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở trạng thái xác lập.',
  },
  'F-boost-il': {
    title: 'Dòng điện cảm trung bình của bộ biến đổi tăng áp (Boost — CCM)',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc xác lập ở chế độ CCM với dòng tải trung bình I_o và tỷ số đóng D. Viết công thức tính dòng điện trung bình qua cuộn cảm I_L.',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM, cân bằng điện lượng tụ lọc.',
    explanation: 'Ở mạch Boost, dòng cuộn cảm chỉ cấp ra nút tải–tụ qua diode trong khoảng (1 − D)·T_s nên I_o = I_D = (1 − D)·I_L ⇒ I_L = I_o / (1 − D).',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-boost-in': {
    title: 'Dòng nguồn trung bình và dòng trung bình qua khóa S, diode D của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM với dòng cuộn cảm trung bình I_L và tỷ số đóng D. Viết công thức tính dòng nguồn trung bình I_in, dòng trung bình qua khóa S (I_S) và qua diode D (I_D).',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM.',
    explanation: 'Cuộn cảm L mắc trực tiếp nối tiếp với nguồn DC nên I_in = I_L (dòng nguồn liên tục). Khóa S dẫn trong khoảng D·T_s (I_S = D·I_L) và diode D dẫn trong khoảng (1 − D)·T_s (I_D = (1 − D)·I_L = I_o).',
    timeBasis: 'Giá trị trung bình trên toàn chu kỳ T_s.',
  },
  'F-boost-rip': {
    title: 'Độ nhấp nhô dòng điện cảm (đỉnh–đỉnh) của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d, tỷ số đóng D, điện cảm L và tần số đóng ngắt f_s. Viết công thức tính độ nhấp nhô đỉnh–đỉnh của dòng cuộn cảm Δi_L.',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM, điện áp đầu ra U_o gần phẳng.',
    explanation: 'Khi khóa S đóng (khoảng D·T_s), điện áp đặt trên cuộn cảm là u_L = U_d nên Δi_L = U_d·D / (L·f_s).',
    timeBasis: 'Độ biến thiên đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-boost-vr': {
    title: 'Độ nhấp nhô điện áp đầu ra (đỉnh–đỉnh) của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM, bỏ qua ESR của tụ lọc. Viết công thức tính gần đúng độ nhấp nhô điện áp đầu ra đỉnh–đỉnh ΔU_o theo I_o, D, C và f_s.',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM, bỏ qua ESR; trong khoảng khóa S đóng chỉ có tụ C cấp dòng I_o cho tải.',
    explanation: 'Trong khoảng S đóng (D·T_s), diode khóa nên tụ phóng một lượng điện tích ΔQ ≈ I_o·D·T_s để nuôi tải ⇒ ΔU_o ≈ I_o·D / (C·f_s).',
    timeBasis: 'Độ nhấp nhô đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-boost-crit': {
    title: 'Điện trở tải tới hạn (ranh giới CCM–DCM) của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng cấp tải thuần trở R với điện cảm L, tần số đóng ngắt f_s và tỷ số đóng D. Viết công thức tính điện trở tải tới hạn R_crit tại ranh giới CCM–DCM.',
    conditions: 'Mạch Boost lý tưởng, tải thuần trở R, ranh giới i_{L,min} = 0 (tức I_L = Δi_L / 2).',
    explanation: 'Từ I_L = U_o / [R(1 − D)] = U_d / [R(1 − D)²] = Δi_L / 2 suy ra R_crit = 2Lf_s / [D(1 − D)²]. Khi R ≤ R_crit mạch ở CCM; R > R_crit mạch chuyển sang DCM.',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-boost-lcrit': {
    title: 'Điện cảm tới hạn L_crit (L_min) của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng cấp tải thuần trở R với tỷ số đóng D và tần số đóng ngắt f_s. Viết công thức tính điện cảm tối thiểu (điện cảm tới hạn) L_crit để mạch hoạt động ở chế độ CCM.',
    conditions: 'Mạch Boost lý tưởng, tải thuần trở R, ranh giới CCM–DCM.',
    explanation: 'Từ điều kiện I_L ≥ Δi_L/2 suy ra L_crit = R·D(1 − D)² / (2f_s). Cần chọn L ≥ L_crit để đảm bảo dòng cuộn cảm luôn liên tục.',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-boost-stress': {
    title: 'Độ lớn điện áp khóa cực đại trên khóa S và diode D của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM với điện áp đầu ra U_o. Xác định độ lớn điện áp khóa cực đại trên khóa S (U_{S,off,max}) và độ lớn điện áp khóa ngược cực đại trên diode D (|u_{D,AK}|_max).',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM.',
    explanation: 'Khi S ngắt (D dẫn), khóa S chịu điện áp U_{S,off,max} = U_o (không phải U_d). Khi S đóng (D khóa ngược), điện áp tức thời có dấu trên diode là u_{D,AK} = −U_o < 0 nên độ lớn áp khóa ngược cực đại là |u_{D,AK}|_max = U_o.',
    signConvention: 'U_{S,off,max} và |u_{D,AK}|_max là độ lớn dương (> 0); điện áp tức thời có dấu trên diode khi khóa ngược là u_{D,AK} = −U_o < 0.',
    timeBasis: 'Giá trị cực đại trong một chu kỳ T_s.',
  },
  'F-boost-ic': {
    title: 'Dòng điện tức thời qua tụ lọc đầu ra của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM với dòng cuộn cảm tức thời i_L và dòng tải gần phẳng I_o. Viết biểu thức dòng điện tức thời i_C đi vào cực dương tụ lọc trong hai trạng thái khóa S đóng (ON) và ngắt (OFF).',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM, quy ước dòng i_C đi vào cực dương tụ.',
    explanation: 'Khi S đóng (ON), diode D bị phân cực ngược nên chỉ có tụ phóng dòng nuôi tải: i_C = −I_o. Khi S ngắt (OFF), diode dẫn dòng i_L tới nút tải–tụ nên i_C = i_L − I_o.',
    timeBasis: 'Giá trị tức thời theo từng trạng thái trong chu kỳ T_s.',
  },
  'F-boost-dcm': {
    title: 'Hệ số truyền đạt điện áp ở chế độ dòng gián đoạn (DCM) của mạch Boost',
    prompt: 'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ dòng gián đoạn (DCM) với tải thuần trở R, tỷ số đóng D và tham số K = 2Lf_s / R. Viết công thức tính hệ số truyền đạt điện áp M = U_o / U_d.',
    conditions: 'Mạch Boost lý tưởng, chế độ DCM (có khoảng i_L = 0), tải R, K = 2Lf_s / R.',
    explanation: 'Giải cân bằng điện lượng tụ lọc với xung dòng diode dạng tam giác thu được M = [1 + √(1 + 4D²/K)] / 2.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở chế độ DCM.',
    supplementary: true,
    supplementaryReason: 'Công thức giải tích DCM suy dẫn mở rộng (P2).',
  },

  // === BUCK–BOOST (40–49) ===
  'F-buckboost-gain': {
    title: 'Điện áp đầu ra trung bình (có dấu) của bộ biến đổi Buck–Boost đảo cực',
    prompt: 'Cho bộ biến đổi DC–DC tăng–giảm áp đảo cực (Buck–Boost) lý tưởng làm việc xác lập ở chế độ CCM với nguồn một chiều U_d và tỷ số đóng D. Viết công thức tính điện áp đầu ra trung bình có dấu U_o (đo tại cực O so với cực âm nguồn 0).',
    conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ CCM, tải thuần trở R, tụ lọc đủ lớn.',
    explanation: 'Khi S đóng u_L = U_d; khi S ngắt u_L = U_o = −|U_o|. Cân bằng volt–giây cho D·U_d + (1 − D)·U_o = 0 ⇒ U_o = −U_d·D / (1 − D) < 0 (độ lớn |U_o| = U_d·D / (1 − D)).',
    signConvention: 'U_o mang dấu âm khi đo cực O so với mass 0; cần phân biệt U_o < 0 với độ lớn |U_o| > 0.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở trạng thái xác lập.',
  },
  'F-buckboost-il': {
    title: 'Dòng điện cảm trung bình của bộ biến đổi Buck–Boost (CCM)',
    prompt: 'Cho bộ biến đổi tăng–giảm áp đảo cực (Buck–Boost) lý tưởng làm việc ở chế độ CCM với độ lớn dòng tải trung bình I_o = |U_o|/R và tỷ số đóng D. Viết công thức tính dòng điện trung bình qua cuộn cảm I_L.',
    conditions: 'Mạch Buck–Boost lý tưởng, chế độ CCM, I_o là độ lớn dòng tải trung bình.',
    explanation: 'Cuộn cảm chỉ cấp dòng qua diode ra tải–tụ trong khoảng (1 − D)·T_s nên I_o = I_D = (1 − D)·I_L ⇒ I_L = I_o / (1 − D) = I_in + I_o.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-buckboost-in': {
    title: 'Dòng nguồn trung bình và dòng trung bình qua khóa S, diode D của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ CCM với dòng cuộn cảm trung bình I_L và tỷ số đóng D. Viết công thức tính dòng nguồn trung bình I_in, dòng trung bình qua khóa S (I_S) và qua diode D (I_D).',
    conditions: 'Mạch Buck–Boost lý tưởng, chế độ CCM.',
    explanation: 'Khi S đóng (khoảng D·T_s), nguồn cấp dòng cho cuộn cảm qua khóa S nên I_in = I_S = D·I_L. Khi S ngắt (khoảng (1 − D)·T_s), năng lượng từ L xả qua diode ra tải nên I_D = (1 − D)·I_L = I_o.',
    timeBasis: 'Giá trị trung bình trên toàn chu kỳ T_s.',
  },
  'F-buckboost-rip': {
    title: 'Độ nhấp nhô dòng điện cảm (đỉnh–đỉnh) của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d, tỷ số đóng D, điện cảm L và tần số đóng ngắt f_s. Viết công thức tính độ nhấp nhô đỉnh–đỉnh của dòng cuộn cảm Δi_L.',
    conditions: 'Mạch Buck–Boost lý tưởng, chế độ CCM, điện áp đầu ra gần phẳng.',
    explanation: 'Khi khóa S đóng (khoảng D·T_s), điện áp đặt trên cuộn cảm là u_L = U_d, do đó Δi_L = U_d·D / (L·f_s).',
    timeBasis: 'Độ biến thiên đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-buckboost-vr': {
    title: 'Độ nhấp nhô điện áp đầu ra (đỉnh–đỉnh) của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ CCM, bỏ qua ESR của tụ lọc. Viết công thức tính gần đúng độ nhấp nhô điện áp đầu ra đỉnh–đỉnh ΔU_o theo độ lớn dòng tải I_o, D, C và f_s.',
    conditions: 'Mạch Buck–Boost lý tưởng, chế độ CCM, bỏ qua ESR; trong khoảng khóa S đóng chỉ có tụ C nuôi tải.',
    explanation: 'Trong khoảng khóa S đóng (D·T_s), diode khóa nên tụ phóng điện tích ΔQ ≈ I_o·D·T_s để nuôi tải ⇒ ΔU_o ≈ I_o·D / (C·f_s).',
    timeBasis: 'Độ nhấp nhô đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-buckboost-crit': {
    title: 'Điện trở tải tới hạn (ranh giới CCM–DCM) của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng cấp tải thuần trở R với điện cảm L, tần số đóng ngắt f_s và tỷ số đóng D. Viết công thức tính điện trở tải tới hạn R_crit tại ranh giới CCM–DCM.',
    conditions: 'Mạch Buck–Boost lý tưởng, tải thuần trở R, ranh giới i_{L,min} = 0 (I_L = Δi_L / 2).',
    explanation: 'Đặt I_L = |U_o| / [R(1 − D)] = Δi_L / 2 thu được R_crit = 2Lf_s / (1 − D)². Khi R ≤ R_crit mạch làm việc ở CCM; R > R_crit mạch rơi vào DCM.',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-buckboost-lcrit': {
    title: 'Điện cảm tới hạn L_crit (L_min) của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng cấp tải thuần trở R với tỷ số đóng D và tần số đóng ngắt f_s. Viết công thức tính điện cảm tối thiểu (điện cảm tới hạn) L_crit để mạch hoạt động ở chế độ CCM.',
    conditions: 'Mạch Buck–Boost lý tưởng, tải thuần trở R, ranh giới CCM–DCM.',
    explanation: 'Từ điều kiện I_L ≥ Δi_L/2 suy ra L_crit = R(1 − D)² / (2f_s). Cần chọn L ≥ L_crit để giữ chế độ dòng liên tục.',
    timeBasis: 'Xác lập tuần hoàn tại biên CCM–DCM.',
  },
  'F-buckboost-stress': {
    title: 'Độ lớn điện áp khóa cực đại trên khóa S và diode D của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d và độ lớn điện áp đầu ra |U_o|. Xác định độ lớn điện áp khóa cực đại trên khóa S (U_{S,off,max}) và độ lớn điện áp khóa ngược cực đại trên diode D (|u_{D,AK}|_max).',
    conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ CCM.',
    explanation: 'Khi S ngắt (D dẫn), khóa S chịu U_{S,off,max} = U_d + |U_o|. Khi S đóng (D khóa ngược), điện áp tức thời có dấu trên diode là u_{D,AK} = −(U_d + |U_o|) < 0 nên độ lớn áp khóa ngược cực đại bằng U_d + |U_o|.',
    signConvention: 'U_{S,off,max} và |u_{D,AK}|_max là độ lớn dương (> 0); điện áp tức thời có dấu trên diode khi khóa ngược là u_{D,AK} = −(U_d + |U_o|) < 0.',
    timeBasis: 'Giá trị cực đại trong một chu kỳ T_s.',
  },
  'F-buckboost-ic': {
    title: 'Dòng điện tức thời qua tụ lọc đầu ra của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ CCM (cực dương tụ lọc nối về cực 0 của nguồn để phù hợp điện áp ra âm), dòng cuộn cảm i_L và độ lớn dòng tải I_o. Viết biểu thức dòng điện tức thời i_C trong hai trạng thái khóa đóng (ON) và ngắt (OFF).',
    conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ CCM, cực dương tụ đặt phía mass (nút 0).',
    explanation: 'Khi S đóng (ON), diode khóa nên tụ phóng điện nuôi tải (i_C = −I_o). Khi S ngắt (OFF), dòng cuộn cảm qua diode nạp lại cho tụ và cấp tải (i_C = i_L − I_o).',
    timeBasis: 'Giá trị tức thời theo từng trạng thái trong chu kỳ T_s.',
  },
  'F-buckboost-dcm': {
    title: 'Độ lớn hệ số truyền đạt điện áp ở chế độ DCM của mạch Buck–Boost',
    prompt: 'Cho bộ biến đổi Buck–Boost đảo cực lý tưởng làm việc ở chế độ dòng gián đoạn (DCM) với tải thuần trở R, tỷ số đóng D và tham số K = 2Lf_s / R. Viết công thức tính độ lớn hệ số truyền đạt điện áp |M| = |U_o| / U_d.',
    conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ DCM, tải R, K = 2Lf_s / R.',
    explanation: 'Từ cân bằng năng lượng xung dòng tam giác trong DCM thu được |M| = D / √K (điện áp đầu ra U_o vẫn mang dấu âm do đảo cực).',
    timeBasis: 'Một chu kỳ đóng ngắt T_s ở chế độ DCM.',
    supplementary: true,
    supplementaryReason: 'Công thức giải tích DCM suy dẫn mở rộng (P2).',
  },

  // === ESR & CHOPPER (50–56, 84–85) ===
  'F-esr': {
    title: 'Ảnh hưởng của điện trở nối tiếp tương đương (ESR) đến độ nhấp nhô điện áp đầu ra',
    prompt: 'Xét tụ lọc đầu ra thực tế có điện trở nối tiếp tương đương R_ESR mắc nối tiếp với điện dung C, dòng điện tức thời i_C đi vào cực dương tụ. Viết biểu thức điện áp tức thời đầu ra u_o và thành phần độ nhấp nhô điện áp do ESR (Δu_ESR).',
    conditions: 'Tụ lọc có điện trở nội R_ESR, quy ước dòng i_C đi vào cực dương tụ.',
    explanation: 'Điện áp đầu ra bằng tổng điện áp trên điện dung thuần và sụt áp trên ESR: u_o = u_C + R_ESR·i_C. Lưu ý hai thành phần nhấp nhô lệch pha nhau nên độ nhấp nhô tổng nói chung không bằng tổng đại số đơn thuần.',
    timeBasis: 'Giá trị tức thời và biến thiên đỉnh–đỉnh trong một chu kỳ T_s.',
    supplementary: true,
    supplementaryReason: 'Mô hình tụ thực tế có ESR mở rộng (P2).',
  },
  'F-chopavg': {
    title: 'Điện áp và dòng điện tải trung bình của bộ băm xung (Chopper) giảm áp 1 góc phần tư',
    prompt: 'Cho bộ băm xung (Chopper) giảm áp một góc phần tư cấp tải R–L–E với nguồn một chiều U_d và tỷ số đóng D, làm việc xác lập ở chế độ dòng liên tục dương (i_o > 0). Viết công thức tính điện áp tải trung bình U_o và dòng tải trung bình I_o.',
    conditions: 'Tải R–L–E ở chế độ dòng liên tục dương (i_o > 0), có diode hồi tiếp; sức điện động E cùng cực tính quy ước với u_o.',
    explanation: 'Do điện áp trung bình trên cuộn cảm L bằng 0 ở xác lập, U_o = D·U_d và I_o = (U_o − E)/R = (D·U_d − E)/R. Mạch 1 góc phần tư không cho phép dòng âm.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ đóng ngắt T_s.',
  },
  'F-choprev': {
    title: 'Điện áp và dòng điện tải trung bình của bộ băm xung đảo dòng (2 góc phần tư)',
    prompt: 'Cho bộ băm xung (Chopper) đảo dòng hai góc phần tư (một nhánh hai khóa điều khiển bổ sung, có diode đối song) cấp tải R–L–E từ nguồn U_d với tỷ số đóng khóa trên là D. Viết công thức tính điện áp tải trung bình U_o và dòng tải trung bình I_o.',
    conditions: 'Hai khóa cùng nhánh kích bổ sung lý tưởng; dòng tải i_o có thể đổi dấu (dương hoặc âm).',
    explanation: 'Điện áp tải luân phiên giữa U_d (khoảng D·T_s) và 0 nên U_o = D·U_d, I_o = (D·U_d − E)/R. Khi I_o > 0 mạch làm việc ở góc phần tư I (nguồn → tải); khi I_o < 0 mạch hãm tái sinh ở góc phần tư II (tải → nguồn).',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-hchop': {
    title: 'Điện áp và dòng điện tải trung bình của bộ băm xung cầu H (điều khiển lưỡng cực)',
    prompt: 'Cho bộ băm xung (Chopper) cầu H bốn góc phần tư cấp tải R–L–E từ nguồn một chiều U_d, điều khiển lưỡng cực bằng hai cặp khóa chéo luân phiên với tỷ số đóng D (cặp dương dẫn trong D·T_s, cặp âm dẫn trong (1 − D)·T_s). Viết công thức tính U_o và I_o.',
    conditions: 'Hai cặp khóa chéo kích luân phiên lưỡng cực (±U_d), tải R–L–E ở trạng thái xác lập.',
    explanation: 'Điện áp tải bằng +U_d trong khoảng D·T_s và −U_d trong khoảng (1 − D)·T_s nên U_o = (2D − 1)·U_d và I_o = [(2D − 1)·U_d − E] / R.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-chopL': {
    title: 'Độ nhấp nhô dòng điện xấp xỉ của bộ băm xung hai mức điện áp',
    prompt: 'Cho bộ băm xung cấp tải R–L–E có điện áp tải u_o chuyển đổi giữa hai mức U_+ (trong khoảng D·T_s) và U_- (trong khoảng (1 − D)·T_s) với tần số đóng ngắt f_s đủ lớn (dòng gần dạng tam giác). Viết công thức xấp xỉ độ nhấp nhô dòng đỉnh–đỉnh Δi.',
    conditions: 'Tải R–L–E có hằng số thời gian L/R ≫ T_s (sụt áp R·Δi nhỏ), điện áp tải luân phiên hai mức U_+ và U_-.',
    explanation: 'Với Chopper giảm áp (U_+ = U_d, U_- = 0) ta có Δi ≈ U_d·D(1 − D)/(Lf_s); với cầu H lưỡng cực (U_+ = +U_d, U_- = −U_d) ta có U_+ − U_- = 2U_d nên độ nhấp nhô gấp đôi.',
    timeBasis: 'Độ biến thiên đỉnh–đỉnh trong một chu kỳ T_s.',
  },
  'F-exp': {
    title: 'Biểu thức dòng điện tức thời chính xác của tải R–L–E trong một khoảng trạng thái',
    prompt: 'Xét tải R–L–E (R > 0) chịu điện áp đặt không đổi u và sức điện động E trong một khoảng trạng thái bắt đầu tại t_0 với giá trị đầu i(t_0). Viết biểu thức nghiệm chính xác của dòng điện tức thời i(t).',
    conditions: 'Điện áp u và sức điện động E giữ hằng trong khoảng xét, R > 0.',
    explanation: 'Là nghiệm phương trình vi phân L·di/dt + R·i = u − E. Nếu mạch có diode chặn không cho dòng đảo chiều thì khi i(t) chạm 0 dòng bị giữ bằng 0.',
    timeBasis: 'Diễn biến tức thời trong một khoảng trạng thái t ≥ t_0.',
    supplementary: true,
    supplementaryReason: 'Nghiệm hàm mũ chính xác (P2); đề thi thường xét dòng tam giác tuyến tính xấp xỉ.',
  },
  'F-quadrant': {
    title: 'Công suất một chiều, chiều truyền năng lượng và bốn góc phần tư làm việc',
    prompt: 'Xét tải một chiều với quy ước thụ động tại tải (u_o, i_o). Viết biểu thức công suất trung bình P_o và nêu ý nghĩa dấu của u_o, i_o trong xác định chiều truyền năng lượng (bốn góc phần tư).',
    conditions: 'Quy ước thụ động tại tải (P_o > 0: nguồn cấp tải; P_o < 0: tải trả năng lượng về nguồn).',
    explanation: 'Theo quy ước trục điện áp U thẳng đứng, trục dòng điện I nằm ngang: Q-I (U+, I+) và Q-III (U−, I−) có P_o > 0 (chế độ động cơ/cấp tải); Q-II (U+, I−) và Q-IV (U−, I+) có P_o < 0 (chế độ hãm tái sinh). Với tải R–L–E có gợn dòng đáng kể, công suất chính xác là P_o = R·I_rms² + E·I_o.',
    signConvention: 'Quy ước trục U đứng, I ngang (lưu ý một số slide vẽ ngược trục I đứng, U ngang nhưng dấu công suất P = U·I hoàn toàn không đổi).',
    timeBasis: 'Trung bình trên một chu kỳ T_s.',
  },
  'F-chopboost': {
    title: 'Điện áp và dòng điện tải trung bình của bộ băm xung tăng áp tái sinh',
    prompt: 'Cho bộ băm xung (Chopper) tăng áp tái sinh nối giữa tải động cơ R–L–E (dòng tái sinh i_o < 0) và nguồn DC bus U_d, trong đó D là tỷ số đóng của khóa dưới S_2. Viết công thức tính điện áp trung bình U_o và dòng trung bình I_o.',
    conditions: 'D là tỷ số đóng của khóa dưới S_2; dòng cuộn cảm liên tục theo chiều tái sinh (i_o < 0, E > U_o).',
    explanation: 'Khi S_2 đóng u_o = 0 (tích năng lượng từ E vào L); khi S_2 ngắt diode D_2 dẫn đưa năng lượng về bus U_d nên u_o = U_d. Do đó U_o = (1 − D)·U_d và I_o = (U_o − E)/R < 0.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },
  'F-chopvolt': {
    title: 'Điện áp và dòng điện tải trung bình của bộ băm xung đảo áp (2 góc phần tư)',
    prompt: 'Cho bộ băm xung (Chopper) đảo áp hai góc phần tư (hai khóa chéo S_1, S_2 đóng/ngắt đồng thời với tỷ số đóng D và hai diode hồi tiếp D_3, D_4) cấp tải R–L–E ở chế độ dòng liên tục dương (i_o ≥ 0). Viết công thức tính U_o và I_o.',
    conditions: 'Dòng tải liên tục không âm (i_o > 0); khi S_1, S_2 đóng u_o = +U_d, khi ngắt D_3, D_4 dẫn tạo u_o = −U_d.',
    explanation: 'Điện áp tải trung bình U_o = (2D − 1)·U_d có thể dương (khi D > 0,5) hoặc âm (khi D < 0,5) trong khi dòng chỉ đi theo một chiều i_o > 0.',
    timeBasis: 'Giá trị trung bình trên một chu kỳ T_s.',
  },

  // === NGHỊCH LƯU DC–AC (57–74, 89, 98–102) ===
  'F-half-square': {
    title: 'Nghịch lưu áp 1 pha bán cầu điều khiển sóng vuông: RMS hài bậc n và RMS toàn phần',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu bán cầu (nguồn DC tổng U_d chia đôi bởi hai tụ lọc, điện áp ngõ ra dạng sóng vuông đối xứng ±U_d/2). Viết công thức tính giá trị hiệu dụng sóng hài bậc n (U_{n,rms}, với n lẻ) và giá trị hiệu dụng toàn phần U_rms của điện áp đầu ra.',
    conditions: 'Sóng vuông đối xứng hai mức ±U_d/2; chỉ tồn tại các bậc hài lẻ (n = 1, 3, 5, ...), hài bậc chẵn bằng 0.',
    explanation: 'Khai triển Fourier sóng vuông biên độ U_d/2 cho biên độ hài bậc n là 2U_d/(nπ) ⇒ U_{n,rms} = √2·U_d/(nπ). Vì |u_o(t)| = U_d/2 tại mọi thời điểm nên RMS toàn phần U_rms = U_d/2.',
    timeBasis: 'Chu kỳ cơ bản T_1.',
  },
  'F-h-square': {
    title: 'Nghịch lưu áp 1 pha cầu H điều khiển sóng vuông lưỡng cực: RMS hài bậc n và RMS toàn phần',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu cầu H điều khiển sóng vuông lưỡng cực (±U_d) từ nguồn một chiều U_d. Viết công thức tính giá trị hiệu dụng sóng hài bậc n (U_{n,rms}, với n lẻ) và giá trị hiệu dụng toàn phần U_rms của điện áp đầu ra.',
    conditions: 'Sóng vuông đối xứng hai mức ±U_d; chỉ tồn tại các hài bậc lẻ (n = 1, 3, 5, ...), hài chẵn bằng 0.',
    explanation: 'Biên độ sóng vuông gấp đôi mạch bán cầu nên giá trị hiệu dụng từng hài bậc lẻ là U_{n,rms} = 2√2·U_d/(nπ) và giá trị hiệu dụng toàn phần U_rms = U_d.',
    timeBasis: 'Chu kỳ cơ bản T_1.',
  },
  'F-six-phase': {
    title: 'Nghịch lưu áp 3 pha 6 bước (180°): RMS điện áp pha hài bậc n và RMS toàn phần',
    prompt: 'Cho bộ nghịch lưu áp ba pha điều khiển 6 bước (chế độ dẫn 180°) cấp tải ba pha cân bằng nối sao có trung tính N cô lập, nguồn một chiều U_d. Viết công thức tính giá trị hiệu dụng điện áp pha hài bậc n (U_{AN,n}, với n = 6k ± 1) và giá trị hiệu dụng toàn phần điện áp pha U_{AN,rms}.',
    conditions: 'Chế độ dẫn 180° (6 bước), tải sao cân bằng trung tính N nổi; chỉ tồn tại hài bậc n = 6k ± 1 (1, 5, 7, 11, ...), hài chẵn và hài bội 3 bằng 0.',
    explanation: 'Điện áp pha dạng 6 bậc (±U_d/3, ±2U_d/3) cho U_{AN,n} = √2·U_d/(nπ) và RMS toàn phần U_{AN,rms} = (√2/3)·U_d ≈ 0,471·U_d.',
    timeBasis: 'Chu kỳ cơ bản T_1 (tích phân trên 6 khoảng 60°).',
  },
  'F-six-line': {
    title: 'Nghịch lưu áp 3 pha 6 bước (180°): RMS điện áp dây hài bậc n và RMS toàn phần',
    prompt: 'Cho bộ nghịch lưu áp ba pha điều khiển 6 bước (chế độ dẫn 180°) cấp tải ba pha cân bằng, nguồn một chiều U_d. Viết công thức tính giá trị hiệu dụng điện áp dây hài bậc n (U_{AB,n}, với n = 6k ± 1) và giá trị hiệu dụng toàn phần điện áp dây U_{AB,rms}.',
    conditions: 'Chế độ dẫn 180° (6 bước), tải ba pha cân bằng; chỉ tồn tại hài bậc n = 6k ± 1 (hài chẵn và hài bội 3 bị triệt tiêu).',
    explanation: 'Điện áp dây có dạng bậc chữ nhật ±U_d trong 120° và 0 trong 60° mỗi nửa chu kỳ, cho U_{AB,n} = √6·U_d/(nπ) = √3·U_{AN,n} và RMS toàn phần U_{AB,rms} = √(2/3)·U_d ≈ 0,816·U_d.',
    timeBasis: 'Chu kỳ cơ bản T_1.',
  },
  'F-pole': {
    title: 'Quan hệ điện áp cực, điện áp pha và điện áp dây theo trạng thái khóa nhánh (s_A, s_B, s_C)',
    prompt: 'Cho bộ nghịch lưu áp ba pha nguồn U_d (điểm O là trung điểm nguồn DC) cấp tải sao cân bằng có điểm trung tính N nổi, với s_A, s_B, s_C ∈ {0, 1} là trạng thái khóa trên của ba nhánh. Viết công thức tính điện áp cực tức thời u_{AO}, điện áp pha tải u_{AN} và điện áp dây u_{AB}.',
    conditions: 'Tải ba pha đấu sao cân bằng có trung tính N cô lập (nổi), O là trung điểm nguồn DC; s_k = 1 khi khóa trên đóng, s_k = 0 khi khóa dưới đóng.',
    explanation: 'Do trung tính N nổi, điện áp chế độ chung u_{NO} = (u_{AO} + u_{BO} + u_{CO})/3 nên u_{AN} = u_{AO} − u_{NO} = (2s_A − s_B − s_C)·U_d/3. Hai trạng thái không (000 và 111) đều cho u_{AN} = 0 và u_{AB} = 0.',
    timeBasis: 'Giá trị tức thời tại mọi thời điểm.',
  },
  'F-inv_half-pwm': {
    title: 'Nghịch lưu áp 1 pha bán cầu SinPWM tuyến tính: RMS hài cơ bản điện áp đầu ra',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu bán cầu, nguồn một chiều U_d, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1). Xác định giá trị hiệu dụng thành phần cơ bản của điện áp đầu ra U_{1,rms} theo m_a và U_d.',
    conditions: 'Điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1), mạch lý tưởng.',
    explanation: 'Biên độ hài cơ bản điện áp ngõ ra bán cầu là Û_{Ao,1} = m_a·(U_d/2), chia cho √2 thu được giá trị hiệu dụng hài cơ bản U_{1,rms} = m_a·U_d / (2√2). Lưu ý đây là RMS hài cơ bản, khác với RMS toàn phần U_rms = U_d/2.',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
  },
  'F-inv_h-pwm': {
    title: 'Nghịch lưu áp 1 pha cầu H SinPWM tuyến tính: RMS hài cơ bản điện áp đầu ra',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu cầu H, nguồn một chiều U_d, điều chế SinPWM (lưỡng cực hoặc đơn cực) trong vùng tuyến tính (0 ≤ m_a ≤ 1). Xác định giá trị hiệu dụng thành phần cơ bản của điện áp đầu ra U_{1,rms} theo m_a và U_d.',
    conditions: 'Điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1), mạch lý tưởng; đúng cho cả PWM lưỡng cực và đơn cực.',
    explanation: 'Biên độ hài cơ bản điện áp ngõ ra cầu H là Û_{o,1} = m_a·U_d (gấp đôi bán cầu), chia cho √2 cho U_{1,rms} = m_a·U_d / √2. Không nhầm với RMS toàn phần (ở PWM lưỡng cực U_rms = U_d).',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
  },
  'F-inv_3y-pwm': {
    title: 'Nghịch lưu áp 3 pha tải sao SinPWM tuyến tính: RMS hài cơ bản điện áp pha',
    prompt: 'Cho bộ nghịch lưu áp ba pha tải nối sao cân bằng, nguồn một chiều U_d, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1). Xác định giá trị hiệu dụng thành phần cơ bản của điện áp pha theo m_a và U_d.',
    conditions: 'Tải ba pha đấu sao cân bằng, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1), mạch lý tưởng.',
    explanation: 'Mỗi nhánh nghịch lưu 3 pha tạo hài cơ bản có biên độ Û_{Ao,1} = m_a·U_d/2 nên điện áp pha tải có giá trị hiệu dụng hài cơ bản U_{AN,1,rms} = m_a·U_d / (2√2). Phân biệt rõ với điện áp dây U_{LL,1,rms} = √3·U_{AN,1,rms}.',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
  },
  'F-pwm-line': {
    title: 'Nghịch lưu áp 3 pha SinPWM tuyến tính: RMS hài cơ bản điện áp dây',
    prompt: 'Cho bộ nghịch lưu áp ba pha tải cân bằng, nguồn một chiều U_d, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1). Xác định giá trị hiệu dụng thành phần cơ bản của điện áp dây U_{LL,1} theo m_a và U_d.',
    conditions: 'Điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1), hệ ba pha cân bằng.',
    explanation: 'Điện áp dây hài cơ bản bằng √3 lần điện áp pha hài cơ bản: U_{LL,1,rms} = (√3 / (2√2))·m_a·U_d ≈ 0,612·m_a·U_d (khớp hàng 1 của Bảng 4.3).',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
  },
  'F-mf': {
    title: 'Chỉ số điều chế tần số m_f và tần số sóng hài bậc h',
    prompt: 'Trong điều chế PWM sóng mang với tần số sóng mang tam giác f_c (hay f_s) và tần số sóng điều khiển cơ bản f_1, viết công thức định nghĩa chỉ số điều chế tần số m_f và tần số f_h của sóng hài bậc h.',
    conditions: 'Điều chế PWM đồng bộ với tần số cơ bản f_1 và tần số sóng mang f_c (đơn vị Hz).',
    explanation: 'm_f = f_c / f_1 là tỉ số tần số (quyết định vị trí các nhóm hài bậc cao quanh j·m_f ± k), không nhầm với chỉ số điều chế biên độ m_a.',
    timeBasis: 'Miền tần số xác lập tuần hoàn.',
  },
  'F-dlocal': {
    title: 'Hệ số đóng khóa trên và điện áp cực trung bình trong một chu kỳ sóng mang',
    prompt: 'Trong một nhánh nghịch lưu điều chế PWM, giả sử tín hiệu điều khiển chuẩn hóa có giá trị r không đổi (r ∈ [−1, 1]) trong một chu kỳ sóng mang tam giác có biên độ ±1. Xác định hệ số đóng của khóa trên (d) và điện áp cực trung bình (ū_{AO}) trong một chu kỳ sóng mang.',
    conditions: 'Tín hiệu điều khiển chuẩn hóa r ∈ [−1, 1] giữ không đổi trong một chu kỳ sóng mang tam giác ±1; khóa trên đóng khi r > u_tri.',
    explanation: 'Từ hình học tam giác biên độ ±1, thời gian r nằm trên sóng mang chiếm tỉ lệ d = (1 + r)/2, suy ra điện áp cực trung bình trong chu kỳ sóng mang là ū_{AO} = d·(U_d/2) + (1 − d)·(−U_d/2) = r·U_d/2.',
    timeBasis: 'Trung bình cục bộ trên một chu kỳ sóng mang T_s.',
  },
  'F-bip-rms': {
    title: 'Giá trị hiệu dụng toàn phần của điện áp ngõ ra cầu H điều chế PWM lưỡng cực',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu cầu H điều khiển PWM lưỡng cực lý tưởng (điện áp đầu ra chỉ nhận hai mức +U_d và −U_d, bỏ qua thời gian chết). Xác định giá trị hiệu dụng toàn phần U_rms của điện áp đầu ra.',
    conditions: 'PWM lưỡng cực lý tưởng (±U_d), bỏ qua thời gian chết (dead-time).',
    explanation: 'Tại mọi thời điểm u_o²(t) = U_d² nên giá trị hiệu dụng toàn phần luôn bằng U_rms = U_d (không phụ thuộc m_a hay m_f). Không nhầm với RMS hài cơ bản U_{1,rms} = m_a·U_d/√2.',
    timeBasis: 'Tính trên toàn bộ chu kỳ cơ bản T_1 (hoặc bất kỳ chu kỳ T_s nào).',
  },
  'F-half-rms': {
    title: 'Giá trị hiệu dụng toàn phần của điện áp ngõ ra bán cầu điều chế PWM',
    prompt: 'Cho bộ nghịch lưu áp một pha kiểu bán cầu điều khiển PWM lý tưởng (điện áp đầu ra chỉ chuyển đổi giữa hai mức +U_d/2 và −U_d/2, bỏ qua thời gian chết). Xác định giá trị hiệu dụng toàn phần U_rms của điện áp đầu ra.',
    conditions: 'Mạch bán cầu lý tưởng hai mức ±U_d/2, bỏ qua thời gian chết.',
    explanation: 'Vì u_o²(t) = (U_d/2)² tại mọi thời điểm nên giá trị hiệu dụng toàn phần luôn bằng U_rms = U_d/2, khác với RMS hài cơ bản m_a·U_d/(2√2).',
    timeBasis: 'Tính trên toàn bộ chu kỳ cơ bản T_1.',
  },
  'F-unip-local': {
    title: 'Giá trị trung bình và hiệu dụng cục bộ (1 chu kỳ T_s) của cầu H PWM đơn cực',
    prompt: 'Cho bộ nghịch lưu cầu H một pha điều chế PWM đơn cực (hai tín hiệu điều khiển chuẩn hóa r và −r so sánh với cùng sóng mang tam giác ±1). Giả sử r giữ hằng trong một chu kỳ sóng mang T_s, viết công thức tính điện áp trung bình ū và giá trị hiệu dụng cục bộ U_{rms,Ts}.',
    conditions: 'Tín hiệu điều khiển chuẩn hóa r ∈ [−1, 1] không đổi trong một chu kỳ sóng mang T_s.',
    explanation: 'Trong một chu kỳ T_s, điện áp ra khác 0 (bằng +U_d hoặc −U_d) trong khoảng thời gian chiếm tỉ lệ |r| và bằng 0 trong khoảng (1 − |r|) ⇒ ū = r·U_d và U_{rms,Ts} = U_d·√|r|.',
    timeBasis: 'Tính cục bộ trên một chu kỳ sóng mang T_s (không phải cả chu kỳ cơ bản T_1).',
    supplementary: true,
    supplementaryReason: 'Công thức phân tích cục bộ trong 1 chu kỳ T_s (kiến thức bổ trợ P2).',
  },
  'F-unip-global': {
    title: 'Giá trị hiệu dụng toàn phần xấp xỉ trên cả chu kỳ T_1 của cầu H PWM đơn cực',
    prompt: 'Cho bộ nghịch lưu cầu H một pha điều chế SinPWM đơn cực lý tưởng trong vùng tuyến tính (0 ≤ m_a ≤ 1) với chỉ số điều chế tần số m_f rất lớn. Viết công thức xấp xỉ giá trị hiệu dụng toàn phần U_{rms,T1} của điện áp đầu ra trên cả chu kỳ cơ bản T_1.',
    conditions: 'SinPWM đơn cực lý tưởng, vùng tuyến tính (m_a ≤ 1), m_f đủ lớn để lấy trung bình từ RMS cục bộ.',
    explanation: 'Lấy trung bình bình phương của U_{rms,Ts}² = U_d²|m_a·sinθ| trên cả chu kỳ T_1 thu được U_{rms,T1} ≈ U_d·√(2m_a/π). Đây là công thức suy dẫn bổ trợ, không đưa vào đề thi mặc định.',
    timeBasis: 'Tích phân trên cả chu kỳ cơ bản T_1 (xấp xỉ m_f lớn).',
    supplementary: true,
    supplementaryReason: 'Công thức suy dẫn giải tích (P3), không xuất hiện trực tiếp trong slide giảng viên.',
  },
  'F-three-local': {
    title: 'Giá trị hiệu dụng cục bộ điện áp pha và điện áp dây nghịch lưu 3 pha trong 1 chu kỳ T_s',
    prompt: 'Cho bộ nghịch lưu áp ba pha tải sao cân bằng trung tính nổi, điều chế PWM sóng mang chung với các tín hiệu điều khiển chuẩn hóa r_A, r_B, r_C giữ không đổi trong một chu kỳ sóng mang T_s. Viết công thức tính giá trị hiệu dụng cục bộ của điện áp pha U_{AN,Ts} và điện áp dây U_{AB,Ts}.',
    conditions: 'Sóng mang tam giác chung ±1; r_A, r_B, r_C giữ không đổi trong một chu kỳ T_s; tải sao cân bằng trung tính nổi.',
    explanation: 'Chia chu kỳ T_s theo các mốc giao điểm giữa r_A, r_B, r_C với sóng mang để tính tỉ lệ thời gian d_k của từng trạng thái khóa (s_A, s_B, s_C); điện áp dây u_{AB} chỉ khác 0 (bằng ±U_d) trong khoảng thời gian tỉ lệ |r_A − r_B|/2.',
    timeBasis: 'Tính cục bộ trên một chu kỳ sóng mang T_s.',
    supplementary: true,
    supplementaryReason: 'Công thức suy dẫn bổ trợ cho bài vẽ dạng sóng 1 chu kỳ T_s (như HK241 Câu 4b).',
  },
  'F-table3': {
    title: 'Quy đổi điện áp hài từ Bảng 4.3 (Nghịch lưu 3 pha — chuẩn hóa RMS áp dây / U_d)',
    prompt: 'Khi tra hệ số sóng hài k_h từ Bảng 4.3 (bộ nghịch lưu áp ba pha điều chế SinPWM, chuẩn hóa theo giá trị hiệu dụng điện áp dây trên U_d), viết công thức tính giá trị hiệu dụng điện áp dây hài bậc h (U_{LL,h,rms}) và điện áp pha hài bậc h (U_{pha,h,rms}) cho tải đấu sao cân bằng.',
    conditions: 'Áp dụng cho Bảng 4.3 (m_f lớn và là bội của 3), hài không chia hết cho 3, tải ba pha đấu sao cân bằng.',
    explanation: 'Bảng 4.3 đã cho trực tiếp giá trị hiệu dụng (RMS) điện áp dây chuẩn hóa theo U_d nên U_{LL,h,rms} = k_h·U_d (tuyệt đối KHÔNG chia thêm √2). Với tải đấu sao cân bằng, điện áp pha hài bậc h bằng U_{LL,h,rms}/√3.',
    timeBasis: 'Giá trị hiệu dụng (RMS) của từng sóng hài bậc h.',
  },
  'F-table1': {
    title: 'Quy đổi điện áp hài từ Bảng 4.1 (Nghịch lưu 1 pha bán cầu — chuẩn hóa biên độ / (U_d/2))',
    prompt: 'Khi tra hệ số sóng hài k_h từ Bảng 4.1 (hoặc Bảng 1 đề HK241 của bộ nghịch lưu một pha bán cầu điều chế SinPWM, chuẩn hóa theo biên độ hài trên U_d/2), viết công thức tính giá trị hiệu dụng điện áp hài bậc h (U_{h,rms}) theo k_h và U_d.',
    conditions: 'Áp dụng cho Bảng 4.1 (bộ nghịch lưu một pha bán cầu, m_f ≥ 9), hệ số k_h = Û_{Ao,h} / (U_d/2).',
    explanation: 'Hệ số k_h trong Bảng 4.1 là biên độ chuẩn hóa theo U_d/2 nên biên độ hài bậc h là Û_h = k_h·(U_d/2), sau đó chia √2 để ra giá trị hiệu dụng: U_{h,rms} = k_h·U_d / (2√2). Phân biệt với Bảng 4.2 (cầu H: chia U_d, RMS = k_h·U_d/√2) và Bảng 4.3 (3 pha: đã là RMS áp dây, U_{LL,h,rms} = k_h·U_d).',
    timeBasis: 'Giá trị hiệu dụng (RMS) của từng sóng hài bậc h.',
  },
  'F-delta': {
    title: 'Quan hệ điện áp nhánh và dòng điện dây đối với tải 3 pha đấu tam giác (Δ)',
    prompt: 'Cho bộ nghịch lưu áp ba pha cấp tải ba pha cân bằng đấu tam giác (Δ). Đối với một sóng hài bậc h không chia hết cho 3 (thứ tự thuận hoặc nghịch), viết công thức liên hệ giữa điện áp nhánh tải U_{branch,h} với điện áp dây U_{LL,h}, và giữa dòng điện dây I_{line,h} với dòng điện nhánh I_{branch,h}.',
    conditions: 'Tải ba pha cân bằng đấu tam giác (Δ), xét các sóng hài không chia hết cho 3.',
    explanation: 'Ở tải đấu tam giác, mỗi nhánh tải nối trực tiếp giữa hai dây pha nên U_{nhánh,h} = U_{LL,h}; với hài không chia hết cho 3, dòng điện dây có giá trị hiệu dụng bằng √3 lần dòng nhánh.',
    timeBasis: 'Giá trị hiệu dụng của từng bậc hài h.',
  },
  'F-common': {
    title: 'Điện áp chế độ chung u_{NO} của nghịch lưu 3 pha tải sao trung tính nổi',
    prompt: 'Cho bộ nghịch lưu áp ba pha nguồn U_d (O là trung điểm nguồn DC) cấp tải sao cân bằng có điểm trung tính N nổi. Viết công thức tính điện áp chế độ chung u_{NO} theo ba điện áp cực (u_{AO}, u_{BO}, u_{CO}) và theo trạng thái khóa trên (s_A, s_B, s_C).',
    conditions: 'Tải ba pha đấu sao cân bằng có trung tính N nổi, O là trung điểm nguồn DC.',
    explanation: 'Điện áp dịch chuyển trung tính u_{NO} = (u_{AO} + u_{BO} + u_{CO})/3 = (U_d/3)·(s_A + s_B + s_C − 3/2). Thành phần chung này tự triệt tiêu khi lấy hiệu tính điện áp dây và điện áp pha tải.',
    timeBasis: 'Giá trị tức thời tại mọi trạng thái đóng ngắt.',
  },
  'F-offset': {
    title: 'Điều chế PWM bơm thành phần thứ tự không (offset min–max) cho nghịch lưu 3 pha',
    prompt: 'Trong kỹ thuật điều chế PWM sóng mang có cộng điện áp thứ tự không v_0 (offset min–max) cho nghịch lưu ba pha với ba điện áp pha đặt v_a*, v_b*, v_c*, viết công thức tính điện áp offset v_0 và tín hiệu điều khiển chuẩn hóa r_x.',
    conditions: 'Tải ba pha trung tính nổi; các tín hiệu điều khiển chuẩn hóa r_x nằm trong [−1, 1].',
    explanation: 'Cộng cùng một lượng v_0 = −[max(v_a*, v_b*, v_c*) + min(v_a*, v_b*, v_c*)]/2 vào cả ba pha không làm thay đổi điện áp dây trung bình, nhưng mở rộng biên độ áp pha tuyến tính cực đại lên U_d/√3 (tăng 15,47% so với SinPWM chuẩn).',
    timeBasis: 'Trung bình cục bộ trong một chu kỳ sóng mang T_s.',
    supplementary: true,
    supplementaryReason: 'Kỹ thuật điều chế PWM nâng cao (P3).',
  },
  'F-overmod': {
    title: 'Miền biến thiên của hài cơ bản điện áp dây 3 pha trong vùng quá điều chế (m_a > 1)',
    prompt: 'Cho bộ nghịch lưu áp ba pha điều chế SinPWM làm việc trong vùng quá điều chế (m_a > 1), chuyển dần từ giới hạn tuyến tính sang chế độ 6 bước sóng vuông. Viết bất đẳng thức giới hạn của giá trị hiệu dụng hài cơ bản điện áp dây U_{LL,1,rms} theo U_d.',
    conditions: 'SinPWM ba pha cổ điển trong vùng quá điều chế (m_a > 1).',
    explanation: 'Khi m_a > 1, điện áp hài cơ bản tăng phi tuyến từ biên tuyến tính √(3/8)·U_d ≈ 0,612·U_d đến giới hạn sóng vuông 6 bước là (√6/π)·U_d ≈ 0,780·U_d; đồng thời xuất hiện thêm các hài bậc thấp (5, 7, ...).',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
  },
  'F-phase-shift': {
    title: 'Nghịch lưu cầu H điều khiển dịch pha góc δ: RMS hài cơ bản và RMS toàn phần',
    prompt: 'Cho bộ nghịch lưu cầu H một pha điều khiển dịch pha (hai nhánh chạy sóng vuông 50% lệch pha nhau một góc δ ∈ [0, π], tạo điện áp ngõ ra ba mức +U_d, 0, −U_d). Viết công thức tính giá trị hiệu dụng hài cơ bản U_{1,rms} và giá trị hiệu dụng toàn phần U_rms.',
    conditions: 'Điều khiển dịch pha (phase-shift PWM) với 0 ≤ δ ≤ π, nguồn một chiều U_d.',
    explanation: 'Khi δ = π mạch trở về sóng vuông lưỡng cực (U_{1,rms} = 2√2·U_d/π, U_rms = U_d); khi δ = 0 điện áp ra bằng 0. Tỉ lệ thời gian điện áp khác 0 là δ/π nên U_rms = U_d·√(δ/π).',
    timeBasis: 'Chu kỳ cơ bản T_1.',
    supplementary: true,
    supplementaryReason: 'Phương pháp điều khiển dịch pha mở rộng (P2).',
  },
  'F-square-duty': {
    title: 'Nghịch lưu cầu H điều chế PWM sóng vuông tham chiếu ±m: RMS hài cơ bản',
    prompt: 'Cho bộ nghịch lưu cầu H một pha điều chế PWM với tín hiệu tham chiếu dạng sóng vuông chuẩn hóa biên độ ±m (m ∈ [0, 1]) so sánh với sóng mang tam giác tần số cao. Viết công thức xấp xỉ giá trị hiệu dụng hài cơ bản điện áp đầu ra U_{1,rms}.',
    conditions: 'Tín hiệu điều khiển dạng sóng vuông chuẩn hóa ±m (0 ≤ m ≤ 1), tần số sóng mang cao.',
    explanation: 'Điện áp trung bình cục bộ theo chu kỳ sóng mang có dạng sóng vuông ±m·U_d nên hài cơ bản xấp xỉ U_{1,rms} ≈ (2√2/π)·m·U_d (khác với SinPWM tuyến tính là m_a·U_d/√2).',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
    supplementary: true,
    supplementaryReason: 'Phương pháp PWM sóng vuông mở rộng (P2).',
  },

  // === ĐIỀU ÁP XOAY CHIỀU AC–AC (75–83, 96–97) ===
  'F-ac-r': {
    title: 'Bộ điều áp xoay chiều 1 pha (2 SCR) tải thuần trở R: giá trị hiệu dụng điện áp tải',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha dùng 2 SCR mắc song song ngược cấp tải thuần trở R, nguồn xoay chiều hình sin có giá trị hiệu dụng U_s, điều khiển đối xứng với góc kích α ∈ [0, π]. Viết công thức tính giá trị hiệu dụng điện áp trên tải U_o.',
    conditions: 'Mạch điều áp AC 1 pha 2 SCR mắc song song ngược, tải thuần trở R, điều khiển đối xứng góc α ∈ [0, π] (dẫn từ α đến π và từ π+α đến 2π).',
    explanation: 'Lấy tích phân bình phương điện áp sin trên khoảng dẫn [α, π] (nhân đôi cho hai bán kỳ đối xứng) thu được U_o = U_s·√[1 − α/π + sin(2α)/(2π)].',
    timeBasis: 'Một chu kỳ điện áp lưới T_1 = 2π/ω (α tính bằng rad).',
  },
  'F-ac-r-pf': {
    title: 'Bộ điều áp xoay chiều 1 pha tải thuần trở R: dòng tải, công suất và hệ số công suất nguồn',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha tải thuần trở R có điện áp nguồn hiệu dụng U_s và điện áp tải hiệu dụng U_o. Viết công thức tính dòng điện hiệu dụng I_o, công suất tác dụng P trên tải và hệ số công suất nguồn PF.',
    conditions: 'Nguồn xoay chiều hình sin U_s, tải thuần trở R, dòng nguồn trùng dòng tải.',
    explanation: 'Dù tải thuần trở nhưng dòng nguồn bị cắt pha (méo hài) nên hệ số công suất tổng PF = P / (U_s·I_o) = U_o / U_s < 1 khi α > 0 (không bằng cosα).',
    timeBasis: 'Một chu kỳ điện áp lưới T_1.',
  },
  'F-ac-scr-r': {
    title: 'Dòng điện trung bình và hiệu dụng qua mỗi SCR trong bộ điều áp 1 pha tải R',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải thuần trở R, điều khiển đối xứng với góc kích α và biên độ điện áp nguồn U_m = √2·U_s. Viết công thức tính dòng trung bình I_{T,tb} và dòng hiệu dụng I_{T,rms} qua mỗi SCR.',
    conditions: 'Tải thuần trở R, điều khiển đối xứng góc kích α trên cả hai bán kỳ.',
    explanation: 'Mỗi SCR chỉ dẫn trong một nửa chu kỳ (từ α đến π trên tổng chu kỳ 2π) nên I_{T,tb} = U_m(1 + cosα)/(2πR) và I_{T,rms} = I_o / √2.',
    timeBasis: 'Tính trên toàn bộ một chu kỳ nguồn 2π.',
  },
  'F-ac-l-i': {
    title: 'Bộ điều áp xoay chiều 1 pha tải thuần cảm L: dòng điện tức thời và góc tắt dòng β',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải thuần cảm L, nguồn hình sin biên độ U_m, tần số góc ω, điều khiển đối xứng với góc kích α ∈ [π/2, π]. Viết biểu thức dòng điện tức thời i(θ) trong nửa chu kỳ dương và công thức xác định góc tắt dòng β.',
    conditions: 'Tải thuần cảm L lý tưởng, góc kích α ≥ π/2 (vùng điều khiển được), i(α) = 0.',
    explanation: 'Giải L·di/dt = U_m·sin(ωt) với điều kiện đầu i(α) = 0 cho i(θ) = (U_m/ωL)·(cosα − cosθ). Dòng đạt cực đại tại θ = π và về 0 tại góc tắt β = 2π − α. Nếu α < π/2 (xung kích kéo dài), mạch dẫn liên tục và không điều áp được.',
    timeBasis: 'Nửa chu kỳ dương θ ∈ [α, β] (bán kỳ âm đối xứng).',
  },
  'F-ac-rl': {
    title: 'Bộ điều áp xoay chiều 1 pha tải R–L: biểu thức dòng điện tức thời trong khoảng dẫn',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha dùng 2 SCR song song ngược cấp tải R–L (trở kháng Z = √(R² + (ωL)²), góc pha tải φ = arctan(ωL/R)), nguồn sin biên độ U_m, điều khiển đối xứng với góc kích α > φ. Viết biểu thức dòng điện tức thời i(θ) trong khoảng dẫn [α, β].',
    conditions: 'Tải R–L ở chế độ dòng gián đoạn (α > φ), điều kiện đầu i(α) = 0, góc tắt dòng β là nghiệm tiếp theo sau α của i(β) = 0.',
    explanation: 'Gồm thành phần xác lập hình sin và thành phần quá độ suy giảm theo hàm mũ e^{−(θ − α)R/(ωL)}. Do tính cảm kháng, dòng tiếp tục duy trì sau π cho đến khi triệt tiêu tại góc tắt β > π.',
    timeBasis: 'Khoảng dẫn bán kỳ dương θ ∈ [α, β] (bằng rad).',
  },
  'F-ac-rl-v': {
    title: 'Bộ điều áp xoay chiều 1 pha tải R–L / L: giá trị hiệu dụng điện áp tải',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha tải R–L hoặc thuần L làm việc ở chế độ dòng gián đoạn đối xứng, dẫn từ góc kích α đến góc tắt β (β ≤ α + π), nguồn hiệu dụng U_s. Viết công thức tính giá trị hiệu dụng điện áp tải U_o theo U_s, α và β.',
    conditions: 'Chế độ dòng gián đoạn đối xứng (α > φ), dẫn trong [α, β] với β ≤ α + π.',
    explanation: 'Tích phân điện áp nguồn trên khoảng dẫn [α, β] cho U_o = U_s·√[(β − α − (sin2β − sin2α)/2)/π]. Nếu α ≤ φ với xung kích đủ rộng, mạch dẫn liên tục và U_o = U_s.',
    timeBasis: 'Một chu kỳ điện áp lưới 2π (α, β tính bằng rad).',
  },
  'F-ac-rl-p': {
    title: 'Bộ điều áp xoay chiều 1 pha tải R–L: dòng hiệu dụng, công suất tác dụng và hệ số công suất',
    prompt: 'Cho bộ biến đổi điện áp xoay chiều một pha tải R–L (R > 0) làm việc ở chế độ dòng gián đoạn đối xứng trong khoảng [α, β]. Viết công thức xác định dòng tải hiệu dụng I_o, công suất tác dụng P và hệ số công suất nguồn PF.',
    conditions: 'Dẫn gián đoạn đối xứng trên hai bán kỳ, R > 0, dòng nguồn bằng dòng tải.',
    explanation: 'Tính I_o bằng tích phân bình phương i(θ) trên [α, β] chia π rồi khai căn; công suất tác dụng chỉ tiêu thụ trên điện trở P = R·I_o² và hệ số công suất nguồn PF = P / (U_s·I_o) = R·I_o / U_s.',
    timeBasis: 'Một chu kỳ lưới 2π.',
  },
  'F-tcr': {
    title: 'Cuộn kháng điều khiển bằng Thyristor (TCR): dòng điện hiệu dụng thành phần cơ bản',
    prompt: 'Cho mạch cuộn kháng điều khiển bằng Thyristor (TCR — hai SCR song song ngược nối tiếp cuộn cảm thuần L), nguồn sin hiệu dụng U_s, tần số góc ω và góc kích đối xứng α ∈ [π/2, π]. Viết công thức tính giá trị hiệu dụng thành phần cơ bản của dòng điện I_{L,1}.',
    conditions: 'Tải thuần cảm L, góc kích α ∈ [π/2, π] (vùng điều khiển liên tục cảm kháng tương đương).',
    explanation: 'Khai triển Fourier dòng dẫn gián đoạn qua tải thuần L cho I_{L,1} = [U_s/(ωL)]·[2(π − α) + sin2α]/π. Thành phần dòng cơ bản trễ pha 90° so với điện áp nguồn, cho phép điều chỉnh công suất phản kháng Q_1 = U_s·I_{L,1}.',
    timeBasis: 'Thành phần hài cơ bản (bậc 1) trên chu kỳ T_1.',
    supplementary: true,
    supplementaryReason: 'Ứng dụng bù công suất phản kháng TCR (P2).',
  },
  'F-burst': {
    title: 'Điều khiển đóng ngắt theo chu kỳ nguyên (On–Off) với tải thuần trở R',
    prompt: 'Cho bộ điều áp xoay chiều một pha tải thuần trở R hoạt động theo phương pháp đóng ngắt chu kỳ nguyên, trong đó tỉ số số chu kỳ đóng trên tổng số chu kỳ điều khiển là k (k = n / (n + m)), điện áp nguồn hiệu dụng U_s. Viết công thức tính điện áp tải hiệu dụng U_o và công suất trung bình P.',
    conditions: 'Tải thuần trở R, đóng ngắt tại điểm điện áp qua 0 theo nguyên chu kỳ nguồn, tỉ lệ chu kỳ dẫn k ∈ [0, 1].',
    explanation: 'Điện áp hiệu dụng lấy trên toàn chu kỳ điều khiển bằng U_o = U_s·√k và công suất trung bình tỉ lệ tuyến tính với k: P = k·U_s²/R. Không dùng công thức điều khiển pha theo góc α.',
    timeBasis: 'Tính trên toàn bộ chu kỳ đóng ngắt (n + m) chu kỳ lưới.',
    supplementary: true,
    supplementaryReason: 'Phương pháp đóng ngắt chu kỳ nguyên (P2).',
  },
  'F-ac-asym': {
    title: 'Điều áp xoay chiều 1 pha tải R với hai góc kích bất đối xứng (α_1, α_2)',
    prompt: 'Cho bộ điều áp xoay chiều một pha tải thuần trở R điều khiển độc lập hai bán kỳ với góc kích bán kỳ dương α_1 và bán kỳ âm α_2 (α_1, α_2 ∈ [0, π]), nguồn hiệu dụng U_s. Viết công thức tính giá trị hiệu dụng điện áp tải U_o.',
    conditions: 'Tải thuần trở R; hai bán kỳ có góc kích riêng α_1, α_2 ∈ [0, π] (mạch 1 SCR + 1 diode ứng với α_2 = 0).',
    explanation: 'Cộng riêng hai tích phân trên [α_1, π] và [π + α_2, 2π] chia cho 2π rồi khai căn. Trường hợp mạch 1 SCR + 1 diode song song ngược, bán kỳ âm dẫn tự nhiên toàn phần nên thay α_2 = 0.',
    timeBasis: 'Một chu kỳ điện áp lưới 2π.',
    supplementary: true,
    supplementaryReason: 'Mạch điều áp bất đối xứng mở rộng (P2).',
  },
  'F-ac-asym-dc': {
    title: 'Thành phần điện áp một chiều (DC) trong bộ điều áp 1 pha bất đối xứng',
    prompt: 'Cho bộ điều áp xoay chiều một pha tải thuần trở R điều khiển bất đối xứng với hai góc kích α_1 (bán kỳ dương) và α_2 (bán kỳ âm), nguồn sin biên độ U_m. Viết công thức tính thành phần điện áp trung bình (DC) trên tải U_{o,tb}.',
    conditions: 'Tải thuần trở R lý tưởng; với mạch 1 SCR + 1 diode song song ngược thì α_2 = 0.',
    explanation: 'Khi α_1 ≠ α_2, dạng sóng mất đối xứng nửa chu kỳ nên xuất hiện thành phần một chiều U_{o,tb} = [U_m/(2π)]·(cosα_1 − cosα_2). Với mạch 1 SCR + 1 diode (α_2 = 0), U_{o,tb} = [U_m/(2π)]·(cosα_1 − 1) ≤ 0.',
    timeBasis: 'Trung bình trên một chu kỳ lưới 2π.',
    supplementary: true,
    supplementaryReason: 'Mạch điều áp bất đối xứng mở rộng (P2).',
  },

  // === ĆUK & CÁC BỘ NGUỒN CÁCH LY (86–88, 90–95) ===
  'F-cuk-gain': {
    title: 'Hệ số truyền đạt điện áp của bộ biến đổi Ćuk đảo cực (CCM)',
    prompt: 'Cho bộ biến đổi DC–DC kiểu Ćuk lý tưởng làm việc ở chế độ dòng liên tục (CCM) trên cả hai cuộn cảm với tụ truyền năng lượng đủ lớn và tỷ số đóng D. Viết công thức tính hệ số truyền đạt điện áp có dấu U_o / U_d.',
    conditions: 'Mạch Ćuk lý tưởng, hai cuộn cảm hoạt động ở CCM, tụ trung gian có điện áp gần phẳng.',
    explanation: 'Áp dụng cân bằng volt–giây cho cả hai cuộn cảm thu được hệ số truyền đạt U_o / U_d = −D / (1 − D), đảo cực tương tự Buck–Boost nhưng cả dòng vào và dòng ra đều liên tục.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ biến đổi Ćuk chỉ giới thiệu tổng quan trong slide (P3).',
  },
  'F-flyback': {
    title: 'Tỷ số điện áp của bộ nguồn cách ly Flyback (CCM)',
    prompt: 'Cho bộ nguồn đóng ngắt cách ly kiểu Flyback lý tưởng làm việc ở chế độ dòng từ hóa liên tục (CCM), tỷ số vòng dây thứ cấp/sơ cấp N_s/N_p và tỷ số đóng D. Viết công thức tính tỷ số điện áp U_o / U_d.',
    conditions: 'Biến áp ghép từ lý tưởng (cực tính đảo như sơ đồ Flyback chuẩn), chế độ dòng từ hóa liên tục (CCM).',
    explanation: 'Flyback hoạt động tương tự Buck–Boost có cách ly biến áp nên U_o / U_d = (N_s/N_p)·D / (1 − D).',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3; tham khảo kèm câu HK221 Q1).',
  },
  'F-forward': {
    title: 'Tỷ số điện áp của bộ nguồn cách ly Forward (CCM)',
    prompt: 'Cho bộ nguồn đóng ngắt cách ly kiểu Forward lý tưởng có cuộn lọc thứ cấp làm việc ở chế độ dòng liên tục (CCM), biến áp được khử từ hoàn toàn mỗi chu kỳ, tỷ số vòng dây N_s/N_p và tỷ số đóng D. Viết công thức tính tỷ số điện áp U_o / U_d.',
    conditions: 'Mạch Forward lý tưởng, lọc đầu ra làm việc ở CCM, biến áp reset từ thông hoàn toàn.',
    explanation: 'Forward truyền năng lượng trực tiếp khi khóa S đóng nên hoạt động tương tự bộ Buck qua biến áp: U_o / U_d = (N_s/N_p)·D.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
  'F-flyback-il': {
    title: 'Dòng từ hóa trung bình và độ nhấp nhô dòng từ hóa của bộ nguồn Flyback (CCM)',
    prompt: 'Cho bộ nguồn cách ly Flyback lý tưởng làm việc ở chế độ CCM với điện cảm từ hóa quy đổi về sơ cấp L_m, tỷ số vòng dây N_s/N_p, dòng tải trung bình I_o, điện áp nguồn U_d, tỷ số đóng D và tần số f_s. Viết công thức tính dòng từ hóa trung bình I_{Lm} và độ nhấp nhô đỉnh–đỉnh Δi_{Lm}.',
    conditions: 'L_m quy đổi về phía sơ cấp, điện áp đầu ra gần phẳng, chế độ CCM.',
    explanation: 'Từ cân bằng điện lượng tụ lọc đầu ra: I_o = (1 − D)·I_{Lm}/(N_s/N_p) ⇒ I_{Lm} = (N_s/N_p)·I_o / (1 − D). Trong khoảng S đóng, điện áp đặt lên L_m bằng U_d nên Δi_{Lm} = U_d·D / (L_m·f_s).',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
  },
  'F-flyback-stress': {
    title: 'Độ lớn điện áp khóa cực đại trên khóa S và diode D của bộ nguồn Flyback lý tưởng',
    prompt: 'Cho bộ nguồn cách ly Flyback lý tưởng (bỏ qua xung quá áp do điện cảm tản) với nguồn U_d, điện áp đầu ra U_o và tỷ số vòng dây N_s/N_p. Viết công thức tính độ lớn điện áp khóa cực đại trên khóa sơ cấp U_{S,off,max} và độ lớn điện áp khóa ngược cực đại trên diode thứ cấp |u_{D,AK}|_max.',
    conditions: 'Cuộn dây ghép từ lý tưởng, bỏ qua điện cảm tản và xung quá áp khi chuyển mạch.',
    explanation: 'Khi S ngắt, điện áp thứ cấp phản xạ về sơ cấp là U_o·(N_p/N_s) cộng với U_d nên U_{S,off,max} = U_d + U_o·(N_p/N_s). Khi S đóng, điện áp sơ cấp phản xạ sang thứ cấp nên |u_{D,AK}|_max = U_o + U_d·(N_s/N_p).',
    timeBasis: 'Giá trị cực đại trong một chu kỳ T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
  'F-forward-reset': {
    title: 'Giới hạn tỷ số đóng cực đại của bộ nguồn Forward dùng cuộn khử từ N_r',
    prompt: 'Cho bộ nguồn cách ly Forward một khóa lý tưởng sử dụng cuộn dây khử từ (reset) có N_r vòng trả năng lượng từ hóa về nguồn (cuộn sơ cấp N_p vòng). Viết điều kiện giới hạn tỷ số đóng cực đại D để lõi biến áp không bị bão hòa.',
    conditions: 'Mạch Forward một khóa lý tưởng có cuộn khử từ N_r mắc về nguồn U_d.',
    explanation: 'Cân bằng volt–giây trên lõi từ cho U_d·t_on = U_d·(N_p/N_r)·t_reset. Điều kiện t_on + t_reset ≤ T_s dẫn đến D ≤ N_p / (N_p + N_r) (nếu N_r = N_p thì D ≤ 0,5).',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
  'F-iso_pushpull-gain': {
    title: 'Tỷ số điện áp của bộ nguồn cách ly đẩy–kéo (Push-pull — CCM)',
    prompt: 'Cho bộ nguồn cách ly kiểu đẩy–kéo (Push-pull) lý tưởng có chỉnh lưu toàn kỳ thứ cấp và bộ lọc L–C làm việc ở CCM, trong đó mỗi khóa đóng với tỷ số D = t_on/T_s (0 < D < 0,5). Viết công thức tính tỷ số điện áp U_o / U_d theo N_s/N_p và D.',
    conditions: 'Mỗi khóa đóng với tỷ số 0 < D < 0,5 (lệch pha nửa chu kỳ), mạch lọc đầu ra làm việc ở CCM.',
    explanation: 'Mỗi nửa cuộn sơ cấp N_p chịu toàn bộ điện áp nguồn U_d và mỗi chu kỳ T_s có 2 xung điện áp truyền sang thứ cấp ⇒ U_o / U_d = 2·(N_s/N_p)·D.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
  'F-iso_half-gain': {
    title: 'Tỷ số điện áp của bộ nguồn cách ly bán cầu (Half-bridge — CCM)',
    prompt: 'Cho bộ nguồn cách ly kiểu bán cầu lý tưởng có chỉnh lưu toàn kỳ thứ cấp và bộ lọc L–C làm việc ở CCM, trong đó mỗi khóa đóng với tỷ số D = t_on/T_s (0 < D < 0,5). Viết công thức tính tỷ số điện áp U_o / U_d theo N_s/N_p và D.',
    conditions: 'Mỗi khóa đóng với tỷ số 0 < D < 0,5 (lệch pha nửa chu kỳ), mạch lọc đầu ra làm việc ở CCM.',
    explanation: 'Do điện áp đặt lên cuộn sơ cấp chỉ có biên độ U_d/2 và mỗi chu kỳ T_s có 2 xung truyền sang thứ cấp ⇒ U_o / U_d = 2·(1/2)·(N_s/N_p)·D = (N_s/N_p)·D.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
  'F-iso_full-gain': {
    title: 'Tỷ số điện áp của bộ nguồn cách ly cầu H (Full-bridge — CCM)',
    prompt: 'Cho bộ nguồn cách ly kiểu cầu H lý tưởng có chỉnh lưu toàn kỳ thứ cấp và bộ lọc L–C làm việc ở CCM, trong đó mỗi cặp khóa chéo đóng với tỷ số D = t_on/T_s (0 < D < 0,5). Viết công thức tính tỷ số điện áp U_o / U_d theo N_s/N_p và D.',
    conditions: 'Mỗi cặp khóa chéo đóng với tỷ số 0 < D < 0,5 (lệch pha nửa chu kỳ), mạch lọc đầu ra làm việc ở CCM.',
    explanation: 'Cuộn sơ cấp chịu toàn bộ biên độ điện áp ±U_d (gấp đôi cấu trúc bán cầu) và mỗi chu kỳ T_s có 2 xung truyền sang thứ cấp ⇒ U_o / U_d = 2·(N_s/N_p)·D.',
    timeBasis: 'Một chu kỳ đóng ngắt T_s.',
    supplementary: true,
    supplementaryReason: 'Bộ nguồn cách ly phần nâng cao (P3).',
  },
};

export const EXTRA_FORMULA_QUESTION_MAP: Record<string, ExtraQuestionCopy> = {
  'QF-half-table': {
    prompt:
      'Cho bộ nghịch lưu áp một pha kiểu bán cầu điều chế SinPWM với điện áp nguồn một chiều U_d = 400 V, chỉ số điều chế biên độ m_a = 0,6 và chỉ số điều chế tần số m_f = 50. Tra Bảng 4.1 (chuẩn hóa biên độ hài theo U_d/2) được hệ số sóng hài tại bậc m_f là k_{mf} = 1,006. Tính giá trị hiệu dụng của sóng hài điện áp bậc m_f.',
    conditions: 'Áp dụng đúng chuẩn hóa của Bảng 4.1 (biên độ hài chia cho U_d/2).',
    explanation:
      'Với Bảng 4.1 (1 pha bán cầu), hệ số tra bảng là biên độ chuẩn hóa theo U_d/2: Û_{mf} = k_{mf}·(U_d/2) = 1,006 × 200 = 201,2 V. Chuyển sang giá trị hiệu dụng (chia √2): U_{mf,rms} = 201,2 / √2 ≈ 142,27 V. (Phân biệt: Bảng 4.2 cầu H chuẩn hóa biên độ theo U_d nên chia √2; Bảng 4.3 ba pha đã là RMS áp dây theo U_d nên không chia √2.)',
  },
  'QF-three-table': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha tải đấu sao cân bằng điều chế SinPWM với nguồn một chiều U_d = 400 V và chỉ số điều chế biên độ m_a = 0,8. Tra Bảng 4.3 (chuẩn hóa giá trị hiệu dụng điện áp dây theo U_d) tại một sóng hài không chia hết cho 3 được hệ số k_h = 0,135. Tính giá trị hiệu dụng của điện áp pha tải ở bậc hài tương ứng.',
    conditions: 'Áp dụng đúng chuẩn hóa của Bảng 4.3 (đã là giá trị hiệu dụng điện áp dây chia cho U_d), tải sao cân bằng.',
    explanation:
      'Với Bảng 4.3, hệ số k_h đã là giá trị hiệu dụng điện áp dây chuẩn hóa theo U_d nên U_{LL,h,rms} = k_h·U_d = 0,135 × 400 = 54 V (KHÔNG chia thêm √2). Với tải đấu sao cân bằng và hài không phải bội 3, giá trị hiệu dụng điện áp pha là U_{pha,h,rms} = 54 / √3 ≈ 31,177 V.',
  },

  // === 18 CÂU LUYỆN LỖI HAY SAI (QM-M-*) ===
  'QM-M-half': {
    prompt:
      'Cho bộ nghịch lưu áp một pha kiểu bán cầu điều chế SinPWM trong vùng tuyến tính với nguồn một chiều U_d = 400 V và chỉ số điều chế biên độ m_a = 0,8. Tính giá trị hiệu dụng thành phần cơ bản (U_{1,rms}) của điện áp đầu ra.',
    conditions: 'Nghịch lưu 1 pha bán cầu lý tưởng (mức áp ±U_d/2), điều chế SinPWM tuyến tính.',
    explanation: 'Với mạch bán cầu, biên độ hài cơ bản là m_a·U_d/2 nên U_{1,rms} = m_a·U_d / (2√2) = 0,8 × 400 / (2√2) ≈ 113,137 V. Tránh nhầm với cầu H (gấp đôi: 226,274 V).',
  },
  'QM-M-rms': {
    prompt:
      'Cho bộ nghịch lưu áp một pha kiểu cầu H điều chế SinPWM lưỡng cực (±400 V) lý tưởng với chỉ số điều chế biên độ m_a = 0,8. Xác định giá trị hiệu dụng toàn phần (U_rms) của điện áp đầu ra.',
    conditions: 'PWM lưỡng cực hai mức ±U_d lý tưởng, bỏ qua thời gian chết.',
    explanation: 'Điện áp đầu ra luôn có độ lớn |u_o(t)| = U_d = 400 V nên giá trị hiệu dụng toàn phần bằng đúng U_rms = 400 V (không phụ thuộc m_a). Giá trị 226,274 V chỉ là RMS hài cơ bản.',
  },
  'QM-M-line': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha cấp tải đấu sao cân bằng. Biết giá trị hiệu dụng thành phần cơ bản của điện áp dây là U_{AB,1,rms} = 300 V. Tính giá trị hiệu dụng thành phần cơ bản của điện áp pha tải U_{AN,1,rms}.',
    conditions: 'Tải ba pha đấu sao cân bằng, thành phần hài cơ bản (không chia hết cho 3).',
    explanation: 'Trong hệ ba pha cân bằng, điện áp pha hài cơ bản bằng điện áp dây chia √3: U_{AN,1,rms} = 300 / √3 ≈ 173,205 V.',
  },
  'QM-M-power': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha cấp tải R–L đấu sao cân bằng có điện trở mỗi pha R = 10 Ω. Biết giá trị hiệu dụng thành phần cơ bản của dòng điện pha là I_{1,rms} = 5 A. Tính công suất tác dụng thành phần cơ bản P_1 của cả ba pha tải.',
    conditions: 'Tải ba pha đấu sao cân bằng; tính công suất tổng 3 pha.',
    explanation: 'Công suất tác dụng thành phần cơ bản của cả ba pha là P_1 = 3·R·I_{1,rms}² = 3 × 10 × 5² = 750 W (không quên hệ số 3 pha).',
  },
  'QM-M-duty': {
    prompt:
      'Cho bộ biến đổi giảm áp (Buck) lý tưởng làm việc ở chế độ dòng liên tục (CCM) với dòng cuộn cảm gần phẳng I_L ≈ 4 A (bỏ qua độ nhấp nhô dòng) và tỷ số đóng D = 0,25. Tính giá trị hiệu dụng dòng điện qua khóa bán dẫn S (I_{S,rms}).',
    conditions: 'Chế độ CCM, bỏ qua độ nhấp nhô dòng Δi_L ≈ 0, tính trên cả chu kỳ T_s.',
    explanation: 'Giá trị hiệu dụng dòng qua khóa S tỉ lệ với căn bậc hai của tỷ số đóng: I_{S,rms} = √D · I_L = √0,25 × 4 = 2 A (còn dòng trung bình mới là D·I_L = 1 A).',
  },
  'QM-M-current': {
    prompt:
      'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ dòng liên tục (CCM) với dòng cuộn cảm trung bình I_L = 10 A và tỷ số đóng D = 0,6. Xác định giá trị dòng điện nguồn một chiều trung bình I_d (I_in).',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM.',
    explanation: 'Ở mạch Boost, cuộn cảm L mắc trực tiếp nối tiếp với nguồn một chiều nên dòng nguồn tức thời luôn bằng dòng cuộn cảm: I_d = I_L = 10 A (khác với mạch Buck là D·I_L).',
  },
  'QM-M-top': {
    prompt:
      'Cho bộ biến đổi tăng–giảm áp đảo cực (Buck–Boost) lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d = 60 V và tỷ số đóng D = 0,4. Xác định giá trị điện áp đầu ra trung bình có dấu U_o (đo tại cực O so với cực âm nguồn 0).',
    conditions: 'Mạch Buck–Boost đảo cực lý tưởng, chế độ CCM.',
    explanation: 'Áp dụng công thức có dấu của Buck–Boost đảo cực: U_o = −U_d·D / (1 − D) = −60 × 0,4 / 0,6 = −40 V (dấu âm thể hiện cực tính ngõ ra bị đảo so với nguồn).',
  },
  'QM-M-ripple': {
    prompt:
      'Cho bộ biến đổi giảm áp (Buck) làm việc ở chế độ dòng liên tục (CCM) có dòng cuộn cảm trung bình I_L = 4 A và độ nhấp nhô đỉnh–đỉnh Δi_L = 1,92 A. Xác định giá trị dòng cực tiểu i_{L,min} và cực đại i_{L,max} của dòng cuộn cảm.',
    conditions: 'Chế độ CCM, dòng cuộn cảm dạng tam giác đối xứng quanh I_L.',
    explanation: 'Vì Δi_L = 1,92 A là độ nhấp nhô đỉnh–đỉnh nên hai biên cộng/trừ một nửa độ nhấp nhô (±0,96 A): i_{L,min} = 4 − 0,96 = 3,04 A và i_{L,max} = 4 + 0,96 = 4,96 A.',
  },
  'QM-M-sign': {
    prompt:
      'Cho bộ biến đổi tăng áp (Boost) lý tưởng làm việc ở chế độ CCM với điện áp nguồn U_d = 40 V và điện áp đầu ra U_o = 100 V. Khi khóa bán dẫn S ngắt, độ lớn điện áp khóa cực đại đặt lên khóa S (U_{S,off,max}) bằng bao nhiêu?',
    conditions: 'Mạch Boost lý tưởng, chế độ CCM.',
    explanation: 'Khi khóa S ngắt, diode D dẫn nối cực dương khóa S trực tiếp tới điện áp đầu ra nên khóa S chịu điện áp U_{S,off,max} = U_o = 100 V (đồng thời điện áp trên cuộn cảm là u_L = U_d − U_o = −60 V).',
  },
  'QM-M-quadrant': {
    prompt:
      'Cho bộ băm xung cầu H (Chopper 4 góc phần tư) cấp tải một chiều có điện áp tải trung bình U_o = +20 V và dòng tải trung bình I_o = −5 A (bỏ qua độ nhấp nhô). Xác định công suất một chiều tại tải, chiều truyền năng lượng và góc phần tư làm việc (theo quy ước trục U thẳng đứng, trục I nằm ngang).',
    conditions: 'Quy ước thụ động tại tải; mặt phẳng tọa độ đặt trục điện áp U thẳng đứng, trục dòng điện I nằm ngang.',
    explanation: 'P_o = U_o·I_o = 20 × (−5) = −100 W < 0 nên năng lượng truyền ngược từ tải về nguồn (hãm tái sinh). Với U_o > 0 và I_o < 0 trên hệ trục U đứng – I ngang, điểm làm việc nằm ở góc phần tư II.',
  },
  'QM-M-table': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha điều chế SinPWM với nguồn một chiều U_d = 400 V. Tra Bảng 4.3 (chuẩn hóa giá trị hiệu dụng điện áp dây theo U_d) tại một sóng hài cho hệ số k_h = 0,135. Xác định giá trị hiệu dụng của sóng hài điện áp dây U_{LL,h,rms}.',
    conditions: 'Áp dụng đúng chuẩn hóa của Bảng 4.3: k_h = U_{LL,h,rms} / U_d.',
    explanation: 'Hệ số k_h trong Bảng 4.3 đã là giá trị hiệu dụng điện áp dây chuẩn hóa theo U_d nên chỉ cần nhân trực tiếp với U_d: U_{LL,h,rms} = 0,135 × 400 = 54 V (KHÔNG chia thêm √2).',
  },
  'QM-M-time': {
    prompt:
      'Cho bộ nghịch lưu áp một pha kiểu cầu H điều chế PWM đơn cực với nguồn U_d = 400 V. Giả sử tín hiệu điều khiển chuẩn hóa r = 0,6 giữ không đổi trong một chu kỳ sóng mang T_s. Xác định giá trị điện áp trung bình ū và giá trị hiệu dụng cục bộ U_{rms,Ts} trong chu kỳ sóng mang đó.',
    conditions: 'PWM đơn cực lý tưởng, r = 0,6 không đổi trong một chu kỳ sóng mang T_s.',
    explanation: 'Trong một chu kỳ T_s, điện áp ra bằng +400 V trong 60% chu kỳ và bằng 0 trong 40% chu kỳ ⇒ ū = r·U_d = 240 V và U_{rms,Ts} = U_d·√|r| = 400·√0,6 ≈ 309,839 V.',
    supplementary: true,
    supplementaryReason: 'Luyện phân biệt giá trị trung bình và RMS cục bộ trong 1 chu kỳ T_s.',
  },
  'QM-M-comparator': {
    prompt:
      'Trong bộ nghịch lưu áp ba pha điều chế PWM sóng mang tam giác (quy ước khóa trên S_1 đóng khi r_A > u_tri), tại một thời điểm có tín hiệu điều khiển chuẩn hóa nhánh A là r_A = 0,2 và giá trị sóng mang là u_tri = 0,5. Xác định trạng thái xung kích (gate) của khóa trên S_1 tại thời điểm đó.',
    conditions: 'So sánh chuẩn: khóa trên nhận xung kích ON khi r_A > u_tri, ngược lại nhận OFF.',
    explanation: 'Vì r_A = 0,2 < u_tri = 0,5 nên xung kích của khóa trên S_1 là OFF (khóa dưới S_4 nhận xung ON). Lưu ý xung kích chỉ phụ thuộc bộ so sánh r_A và u_tri, không phụ thuộc chiều dòng tải i_A.',
  },
  'QM-M-Z': {
    prompt:
      'Một tải R–L nối tiếp có điện trở R = 3 Ω và cảm kháng ở tần số cơ bản là ωL = 4 Ω. Biết sóng hài điện áp bậc 5 đặt lên tải có giá trị hiệu dụng U_5 = 20 V. Tính giá trị hiệu dụng dòng điện sóng hài bậc 5 (I_5).',
    conditions: 'Tải R–L tuyến tính; cảm kháng tỉ lệ theo bậc hài.',
    explanation: 'Ở hài bậc 5, cảm kháng là X_{L,5} = 5ωL = 20 Ω ⇒ |Z_5| = √(3² + 20²) = √409 ≈ 20,224 Ω ⇒ I_5 = 20 / √409 ≈ 0,989 A (không lấy nhầm trở kháng hài cơ bản 5 Ω).',
  },
  'QM-M-alpha': {
    prompt:
      'Cho bộ điều áp xoay chiều một pha dùng 2 SCR mắc song song ngược cấp tải R–L có góc pha tải φ = 57°. Nếu góc kích là α = 30° (α < φ) và xung kích kéo dài đủ rộng, xác định giá trị hiệu dụng điện áp trên tải U_o ở trạng thái xác lập.',
    conditions: 'Mạch điều áp AC 1 pha 2 SCR lý tưởng, tải R–L, xung kích kéo dài đủ rộng.',
    explanation: 'Khi α ≤ φ và xung kích kéo dài, SCR kế tiếp dẫn ngay khi dòng bán kỳ trước về 0 nên mạch chuyển sang chế độ dẫn liên tục hoàn toàn, điện áp tải trùng điện áp nguồn: U_o = U_s.',
  },
  'QM-M-crit': {
    prompt:
      'Cho bộ biến đổi tăng áp (Boost) lý tưởng giữ cố định tỷ số đóng D, điện cảm L và tần số đóng ngắt f_s. Nếu điện trở tải R tăng lên gấp đôi điện trở tới hạn R_crit (R = 2·R_crit), mạch sẽ làm việc ở chế độ dòng điện nào?',
    conditions: 'Giữ nguyên D, L, f_s; thay đổi điện trở tải R.',
    explanation: 'Khi R > R_crit (tải nhẹ hơn tải tới hạn), dòng trung bình I_L giảm xuống dưới Δi_L/2 nên dòng cuộn cảm chạm 0 trước cuối chu kỳ — mạch làm việc ở chế độ dòng gián đoạn (DCM).',
  },
  'QM-M-neutral': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha cấp tải đấu sao cân bằng có điểm trung tính N cô lập (nổi). Khi ba nhánh ở trạng thái khóa trên s_A = s_B = s_C = 0 (tất cả khóa dưới đóng), xác định điện áp pha tức thời u_{AN}.',
    conditions: 'Tải ba pha đấu sao cân bằng có điểm trung tính N cô lập.',
    explanation: 'Khi ba cực A, B, C cùng nối về thanh cái âm DC (trạng thái 000), điện thế điểm trung tính nổi N bằng đúng điện thế ba cực nên u_{AN} = (2·0 − 0 − 0)·U_d/3 = 0.',
  },
  'QM-M-ma': {
    prompt:
      'Cho bộ nghịch lưu áp ba pha điều chế SinPWM với chỉ số điều chế biên độ m_a = 0,8, chỉ số điều chế tần số m_f = 39 và tần số điện áp cơ bản f_1 = 50 Hz. Tính tần số sóng mang tam giác f_c.',
    conditions: 'Điều chế SinPWM chuẩn với m_f = f_c / f_1.',
    explanation: 'Tần số sóng mang xác định từ chỉ số điều chế tần số m_f (không phải m_a): f_c = m_f · f_1 = 39 × 50 = 1950 Hz.',
  },
};

export const MISTAKE_DISPLAY_MAP: Record<string, MistakeDisplayCopy> = {
  'M-half': {
    title: 'Nhầm hệ số 2 giữa nghịch lưu 1 pha bán cầu và cầu H',
    evidence: 'Dễ quên chia 2 khi tính biên độ hoặc RMS hài cơ bản của mạch bán cầu, hoặc nhầm hệ số 1 pha với 3 pha.',
    remediation: 'Luôn xác định ngay mức điện áp ngõ ra (±U_d/2 cho bán cầu, ±U_d cho cầu H) trước khi áp dụng công thức Fourier hoặc SinPWM.',
    categoryVi: 'Lỗi tính toán hay gặp',
  },
  'M-rms': {
    title: 'Nhầm lẫn giữa biên độ, RMS hài cơ bản và RMS toàn phần',
    evidence: 'Thường lấy biên độ hài cơ bản (m_a·U_d) làm giá trị hiệu dụng, hoặc nhầm RMS hài cơ bản với RMS toàn phần của điện áp PWM.',
    remediation: 'Phân biệt rõ ký hiệu biên độ (Û_n), RMS từng hài (U_{n,rms} = Û_n/√2) và RMS toàn phần (U_rms). Với cầu H PWM lưỡng cực, U_rms = U_d nhưng U_{1,rms} = m_a·U_d/√2.',
    categoryVi: 'Lỗi khái niệm trọng tâm',
  },
  'M-line': {
    title: 'Nhầm lẫn giữa điện áp cực (u_AO), điện áp pha (u_AN) và điện áp dây (u_AB)',
    evidence: 'Lấy điện áp dây chia cho trở kháng pha tải sao khi tính dòng điện pha, hoặc nhầm điện áp cực ±U_d/2 với điện áp pha tải.',
    remediation: 'Luôn gắn chỉ số rõ ràng U_{AO}, U_{AN}, U_{AB}. Khi tính dòng qua mỗi pha tải đấu sao (R, L), bắt buộc dùng điện áp pha U_{AN}.',
    categoryVi: 'Lỗi 3 pha hay gặp',
  },
  'M-power': {
    title: 'Quên hệ số 3 pha hoặc nhầm công suất tác dụng P với công suất biểu kiến S',
    evidence: 'Tính công suất tải 3 pha nhưng quên nhân 3, hoặc lấy trực tiếp U·I làm công suất tác dụng khi dòng và áp lệch pha / méo hài.',
    remediation: 'Với tải R–L, luôn viết P_1 = k·R·I_1² (k = 1 cho 1 pha, k = 3 cho 3 pha cân bằng); không đồng nhất U·I với P khi có lệch pha hoặc sóng hài.',
    categoryVi: 'Lỗi công suất',
  },
  'M-duty': {
    title: 'Nhầm công thức giá trị hiệu dụng và trung bình của dòng qua khóa bán dẫn',
    evidence: 'Tính I_{S,rms} bằng D·I_{L,rms} thay vì √D·I_{L,rms}.',
    remediation: 'Nhớ quy tắc: dòng trung bình nhân tuyến tính với tỷ số đóng (D·I_L), còn dòng hiệu dụng luôn nhân với căn bậc hai của tỷ số đóng (√D·I_{L,rms}).',
    categoryVi: 'Lỗi định mức van',
  },
  'M-current': {
    title: 'Nhầm lẫn giữa dòng nguồn, dòng khóa, dòng cuộn cảm và dòng tải trong DC–DC',
    evidence: 'Nhầm dòng trung bình qua khóa S với dòng nguồn ở mạch Boost, hoặc nhầm I_L = I_o ở mạch Boost / Buck–Boost.',
    remediation: 'Viết rõ i_d, i_S, i_D, i_L và kiểm tra KCL trong từng trạng thái ON/OFF: Buck có I_L = I_o; Boost & Buck–Boost có I_L = I_o / (1 − D).',
    categoryVi: 'Lỗi mạch DC–DC',
  },
  'M-top': {
    title: 'Nhầm công thức giữa các cấu trúc mạch Buck, Boost, Buck–Boost và Chopper',
    evidence: 'Áp dụng nhầm công thức điện áp đầu ra của Boost sang Buck–Boost, hoặc dùng R_crit tải R cho Chopper tải R–L–E.',
    remediation: 'Trước khi viết công thức, xác định vị trí cuộn cảm L, tụ lọc đầu ra C, cực tính diode và viết phương trình u_L ở hai trạng thái ON/OFF.',
    categoryVi: 'Lỗi nhận diện mạch',
  },
  'M-ripple': {
    title: 'Nhầm độ nhấp nhô đỉnh–đỉnh Δi_L với biên độ một phía (Δi_L / 2)',
    evidence: 'Tính i_{L,max} = I_L + Δi_L và i_{L,min} = I_L − Δi_L thay vì cộng/trừ một nửa độ nhấp nhô.',
    remediation: 'Δi_L luôn là độ nhấp nhô đỉnh–đỉnh (i_{L,max} − i_{L,min}), nên hai biên luôn là I_L ± Δi_L / 2.',
    categoryVi: 'Lỗi mạch DC–DC',
  },
  'M-sign': {
    title: 'Nhầm dấu điện áp ngược diode và cực tính điện áp khóa / công suất',
    evidence: 'Lấy điện áp khóa của Boost bằng U_d thay vì U_o, hoặc nhầm điện áp tức thời có dấu u_{D,AK} < 0 với độ lớn áp khóa ngược cực đại.',
    remediation: 'Xác định cực tính theo hai đầu linh kiện: u_{D,AK} = u_A − u_K mang dấu âm khi diode khóa ngược; còn điện áp định mức khóa ngược |u_{D,AK}|_max luôn là độ lớn dương.',
    categoryVi: 'Lỗi dấu & định mức',
  },
  'M-quadrant': {
    title: 'Nhầm chiều công suất và quy ước bốn góc phần tư làm việc của Chopper',
    evidence: 'Nhầm dấu công suất tải → nguồn ở góc phần tư II, hoặc nhầm trục vẽ giữa các tài liệu.',
    remediation: 'Xác định dấu công suất từ tích P = U_o·I_o (P > 0: nguồn cấp tải; P < 0: hãm tái sinh về nguồn) và nêu rõ quy ước trục U–I khi gọi tên góc phần tư.',
    categoryVi: 'Lỗi Chopper',
  },
  'M-table': {
    title: 'Trộn lẫn quy tắc chuẩn hóa giữa ba bảng tra sóng hài SinPWM (4.1, 4.2, 4.3)',
    evidence: 'Áp dụng cùng một công thức chia √2 cho cả bảng 1 pha và bảng 3 pha, hoặc nhầm bảng chuẩn hóa theo U_d/2 với U_d.',
    remediation: 'Luôn đọc kỹ tiêu đề chuẩn hóa của bảng: Bảng 4.1 (bán cầu) chuẩn hóa biên độ/(U_d/2) → chia 2√2; Bảng 4.2 (cầu H) chuẩn hóa biên độ/U_d → chia √2; Bảng 4.3 (3 pha) đã là RMS áp dây/U_d → không chia √2.',
    categoryVi: 'Lỗi bảng hài SinPWM',
  },
  'M-time': {
    title: 'Nhầm khoảng thời gian tích phân (1 chu kỳ sóng mang T_s với cả chu kỳ cơ bản T_1)',
    evidence: 'Áp dụng công thức RMS cục bộ trong một chu kỳ T_s cho cả chu kỳ cơ bản T_1, hoặc tính sai khoảng tích phân 6 bước.',
    remediation: 'Luôn ghi rõ cơ sở thời gian ở mẫu số (T_s hay T_1) và kiểm tra tổng tỉ lệ thời gian các khoảng bằng 1.',
    categoryVi: 'Lỗi tích phân & RMS',
  },
  'M-comparator': {
    title: 'So sánh ngược chiều sóng điều khiển – sóng mang hoặc vẽ thiếu dạng sóng yêu cầu',
    evidence: 'Đảo ngược dấu bất đẳng thức r > u_tri khi lập xung kích, hoặc bỏ sót một tín hiệu trong câu vẽ nhiều đồ thị.',
    remediation: 'Lập bảng mốc giao điểm r = u_tri, kiểm tra đúng điều kiện s = 1 khi r > u_tri và rà soát đủ mọi đại lượng đề yêu cầu vẽ.',
    categoryVi: 'Lỗi vẽ dạng sóng',
  },
  'M-Z': {
    title: 'Tính sai cảm kháng ở sóng hài bậc cao hoặc dùng trở kháng |Z_n| để tính công suất tác dụng',
    evidence: 'Quên nhân bậc hài n vào nωL, quên bình phương khi tính |Z_n| = √(R² + (nωL)²), hoặc lấy I²|Z| làm công suất tác dụng P.',
    remediation: 'Với mỗi hài bậc n: tính cảm kháng X_{L,n} = nωL, |Z_n| = √(R² + X_{L,n}²), I_n = U_n/|Z_n|, và công suất tác dụng luôn tính trên điện trở P_n = R·I_n².',
    categoryVi: 'Lỗi tính sóng hài tải RL',
  },
  'M-alpha': {
    title: 'Nhầm điều kiện góc kích α, góc pha tải φ và góc tắt dòng β trong điều áp AC–AC',
    evidence: 'Dùng công thức tải R (β = π) cho tải R–L, hoặc áp dụng công thức dẫn gián đoạn khi α ≤ φ.',
    remediation: 'Với tải R–L: so sánh α với φ = arctan(ωL/R) trước. Chỉ khi α > φ mới có dòng gián đoạn (tìm β từ i(β) = 0); khi α ≤ φ (xung kích kéo dài) mạch dẫn liên tục với U_o = U_s.',
    categoryVi: 'Lỗi AC–AC',
  },
  'M-crit': {
    title: 'Tính nhầm giá trị tới hạn R_crit, L_crit và đảo ngược điều kiện CCM / DCM',
    evidence: 'Nhầm chiều bất đẳng thức (tưởng R > R_crit là CCM) hoặc dùng sai quan hệ I_L ↔ I_o khi giải biên i_{L,min} = 0.',
    remediation: 'Đặt điều kiện biên i_{L,min} = 0 ⇔ I_L = Δi_L/2 rồi đổi I_L sang I_o đúng theo từng cấu trúc mạch. Mạch ở CCM khi L ≥ L_crit và R ≤ R_crit.',
    categoryVi: 'Lỗi biên CCM–DCM',
  },
  'M-neutral': {
    title: 'Quên dịch chuyển điện thế trung tính N nổi trong nghịch lưu 3 pha tải sao',
    evidence: 'Nhầm u_{AN} = u_{AO} dẫn đến tính sai trạng thái 000 hoặc 111 cho điện áp pha khác 0.',
    remediation: 'Với tải sao cân bằng trung tính N nổi, luôn dùng u_{AN} = (2s_A − s_B − s_C)·U_d/3; hai trạng thái 000 và 111 luôn cho u_{AN} = u_{BN} = u_{CN} = 0.',
    categoryVi: 'Lỗi 3 pha hay gặp',
  },
  'M-ma': {
    title: 'Nhầm lẫn giữa chỉ số điều chế biên độ m_a và chỉ số điều chế tần số m_f',
    evidence: 'Lấy nhầm m_a nhân với f_1 để tính tần số sóng mang hoặc nhầm m_f vào công thức điện áp hài cơ bản.',
    remediation: 'Nhớ tách bạch: m_a = Û_ref / Û_tri điều khiển biên độ điện áp hài cơ bản; m_f = f_c / f_1 điều khiển tần số sóng mang và vị trí bậc hài.',
    categoryVi: 'Lỗi SinPWM',
  },
};
