# Báo cáo rà soát, chuẩn hóa diễn đạt & kiểm chứng chuyên môn EE2021 (HCMUT)

Báo cáo này tổng hợp toàn bộ kết quả rà soát ngân hàng **485 câu hỏi**, **102 công thức**, **24 sơ đồ mạch**, **62 trạng thái đóng ngắt**, **27 dạng sóng**, **18 lỗi thường gặp** và **3 bảng sóng hài SinPWM** trong ứng dụng ôn thi EE2021.

> **Nguyên tắc bất biến được tuân thủ:** Toàn bộ 16 tệp JSON gốc trong `public/data/`, ID câu hỏi/công thức, biến nội bộ của bộ giải số (`solver`), đáp án chấm điểm và khóa tiến độ `localStorage` (`ee2021_quiz_state_v1`) được **giữ nguyên tuyệt đối**. Mọi cải thiện diễn đạt, Việt hóa thuật ngữ và tách nhãn bổ trợ được thực hiện qua lớp hiển thị tập trung (`src/lib/formulaCopy.ts`, `src/lib/questionCopy.ts`, `src/lib/harmonicReference.ts`, `src/lib/notation.ts`).

---

## 1. Thống kê số lượng nội dung đã rà soát và biên tập

### 1.1. Ngân hàng 485 câu hỏi

| Nhóm câu hỏi | Tổng số | Viết lại đề bài (`prompt`) | Biên tập điều kiện / lời giải / đáp án | Tổng số câu đã chỉnh hiển thị | Số câu gắn nhãn `Kiến thức bổ trợ` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Câu hỏi công thức (`QF-*`) | 104 | 104 | 104 | **104** | 27 |
| Câu hỏi luyện lỗi thường gặp (`QM-*`) | 18 | 18 | 18 | **18** | 1 |
| Nhận diện sơ đồ mạch (`QI-*`) | 22 | 22 | 22 | **22** | 10 |
| Phân tích trạng thái đóng ngắt (`QS-*`) | 56 | 56 | 56 | **56** | 11 |
| Đọc và phân tích dạng sóng (`QW-*`) | 24 | 24 | 24 | **24** | 6 |
| Bài tập tính nhanh tự sinh (`QC-*`) | 40 | 40 | 40 | **40** | 40 |
| Lý thuyết AC–AC bổ sung (`QT-AC*`) | 12 | 12 | 12 | **12** | 5 |
| Đề thi cuối kỳ cũ (`QX241-*`, `QX221-*`) | 9 | 9 | 9 | **9** | 0 |
| Ngân hàng bài tập 100 câu gốc (`QB-001..100`) | 100 | 0 *(giữ nguyên văn đề gốc)* | 100 | **100** | 0 |
| Ngân hàng lý thuyết 100 câu gốc (`QT-001..100`) | 100 | 0 *(giữ nguyên văn đề gốc)* | 55 *(45 câu đã chuẩn thuần Việt)* | **55** | 0 |
| **Tổng cộng toàn ngân hàng** | **485** | **285** | **416** | **440** | **100** *(385 câu sát đề/giáo trình)* |

### 1.2. Thư viện tra cứu & thành phần bổ trợ

- **Thư viện công thức (`formulas.json`):** **102 / 102 công thức** được viết lại tiêu đề, điều kiện áp dụng, lời giải, quy ước dấu/cơ sở thời gian và lọc chỉ hiển thị các biến thực sự xuất hiện trong biểu thức (`79` công thức trọng tâm/giáo trình + `23` công thức `Kiến thức bổ trợ`).
- **Sơ đồ mạch (`circuits.json`):** **24 / 24 mạch** có mô tả đặc điểm nhận diện chuẩn tiếng Việt, ẩn dòng `Netlist:` kỹ thuật vào mục gập *"Cấu trúc đấu nối các phần tử"* dùng ký hiệu $U_d, u_s$.
- **Trạng thái đóng ngắt (`switching_states.json`):** **62 / 62 trạng thái** được Việt hóa nhãn chip, khoảng làm việc, đường dẫn dòng và trạng thái xung kích (loại bỏ hoàn toàn JSON thô `{"S": 1}`, `"none"`, `upper_bits = [1, 0, 0]`).
- **Dạng sóng (`waveforms.json`):** **27 / 27 dạng sóng** có nhãn tiếng Việt dễ đọc thay cho mã `W-*`.
- **Lỗi thường gặp (`personal_mistakes.json`):** **18 / 18 mục** được Việt hóa tiêu đề, biểu hiện, cách khắc phục và ẩn mã `M-*` cùng metadata `user`/`mixed`.
- **Nguồn trích dẫn (`sources.json`):** Mọi thẻ nguồn hiển thị dạng đọc được (ví dụ: *Đề thi cuối kỳ HK241 · Câu 3b*, *Slide Chương 5 (P2) · tr.68*) thay cho mã nội bộ (`EX241:`, `BANK:`, `P07:`).

---

## 2. Ví dụ Trước / Sau theo từng dạng câu hỏi

### Ví dụ 1 — Công thức hệ số đóng cục bộ (`QF-dlocal`)
- **TRƯỚC:** `Duty nhánh một chu kỳ sóng mang — r tham chiếu chuẩn hóa [-1,1] giữ hằng, sóng mang ±1. Viết công thức.`
- **SAU:** `Trong một nhánh nghịch lưu điều chế PWM, giả sử tín hiệu điều khiển chuẩn hóa có giá trị r không đổi trong một chu kỳ sóng mang tam giác có biên độ ±1. Xác định hệ số đóng của khóa trên.`

### Ví dụ 2 — RMS hài cơ bản nghịch lưu 3 pha (`QF-inv_3y-pwm`)
- **TRƯỚC:** `SinPWM tuyến tính — RMS hài cơ bản inv_3y — 0≤ma≤1, ideal, áp pha đối với 3 pha; công thức thành phần cơ bản theo mô hình PWM chuẩn. Viết công thức.`
- **SAU:** `Cho bộ nghịch lưu áp ba pha tải nối sao, điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1). Xác định giá trị hiệu dụng thành phần cơ bản của điện áp pha tải (U_{AN,1,rms}) theo m_a và U_d.`

### Ví dụ 3 — Nhận diện sơ đồ mạch (`QI-buck`)
- **TRƯỚC:** `Render the netlist; identify converter topology.`
- **SAU:** `Quan sát sơ đồ nguyên lý mạch điện tử công suất dưới đây. Hãy xác định tên bộ biến đổi tương ứng.`

### Ví dụ 4 — Trạng thái đóng ngắt điều áp AC 1 pha (`QS-ac_scr-positive` / `negative` / `off`)
- **TRƯỚC:** Cả 3 câu đều lặp y hệt 1 câu: `Xác định van dẫn, dòng/áp chính trong trạng thái này của ac_scr.` và hiển thị xung kích dạng `{"T1": "fired", "T2": 0}`.
- **SAU:**
  - `QS-ac_scr-positive`: `Xét bộ điều áp xoay chiều một pha dùng 2 SCR mắc song song ngược làm việc ở chế độ dòng gián đoạn đối xứng với góc kích α và góc tắt β. Trong bán kỳ dương (α ≤ ωt ≤ β), hãy xác định linh kiện đang dẫn dòng, đường đi của dòng điện và biểu thức điện áp tức thời u_o, u_{T1}, u_{T2}.`
  - `QS-ac_scr-negative`: hỏi riêng cho bán kỳ âm ($\pi + \alpha \le \omega t \le \pi + \beta$).
  - `QS-ac_scr-off`: hỏi riêng cho các khoảng cả hai SCR đều khóa ($0 \le \omega t < \alpha$ và $\beta < \omega t < \pi + \alpha$).
  - Trạng thái xung kích hiển thị rõ: `T1 được kích mở, T2 khóa`.

### Ví dụ 5 — Đọc dạng sóng (`QW-ac_scr-RL`)
- **TRƯỚC:** `Nhận diện tín hiệu ẩn của ac_scr từ dạng sóng chuẩn.` *(kèm điều kiện tiếng Anh chứa mã `F-ac-rl`)*
- **SAU:** `Quan sát đồ thị dạng sóng của mạch Điều áp AC 1 pha — Tải R–L dưới đây. Dựa vào tín hiệu tham chiếu đi kèm, hãy xác định đại lượng ứng với đường đồ thị đang bị ẩn tên.`

### Ví dụ 6 — Bài tập tính nhanh tự sinh (`QC-inv_3y-Uline`)
- **TRƯỚC:** `Evaluate expressions using random samples.` *(gắn nhãn `inv_3y`)*
- **SAU:** *(gắn nhãn `Tự sinh · Bổ trợ`)* `Cho bộ nghịch lưu áp ba pha cấp tải R–L đấu sao cân bằng (mỗi pha gồm R và L mắc nối tiếp), điều chế SinPWM trong vùng tuyến tính (0 ≤ m_a ≤ 1) với các thông số dưới đây. Tính giá trị hiệu dụng thành phần cơ bản của điện áp dây (U_{LL,1,rms}).`

### Ví dụ 7 — Đề thi cuối kỳ HK241 (`QX241-3`)
- **TRƯỚC:** `HK241 Q3b: inv_half SPWM Ud=400, R=10, L=100mH, f1=50, mf=50, ma=0.6; bảng 1 k50=1.006, k48=k52=0.131. Tính I1, I50, I48, I52 và f_largest.`
- **SAU:** `Đề thi HK241 – Câu 3b: Cho bộ nghịch lưu áp một pha kiểu bán cầu điều chế SinPWM với điện áp nguồn U_d = 400 V, tải nối tiếp R = 10 Ω, L = 100 mH, tần số cơ bản f_1 = 50 Hz, chỉ số điều chế tần số m_f = 50 và chỉ số điều chế biên độ m_a = 0,6. Từ Bảng 4.1 (chuẩn hóa biên độ hài theo U_d/2) có k_{50} = 1,006 và k_{48} = k_{52} = 0,131. Tính giá trị hiệu dụng dòng hài cơ bản I_1, giá trị hiệu dụng các dòng hài bậc 50, 48, 52 (I_{50}, I_{48}, I_{52}) và tần số của sóng hài bậc cao đáng kể nhất.`

### Ví dụ 8 — Câu luyện lỗi bảng hài 3 pha (`QM-M-3ph-rms`)
- **TRƯỚC:** `Bảng slide 68 (3 pha, ma=0.8, Ud=300V), dòng hài 1 có k=0.490. Tính U_LL,1,rms.`
- **SAU:** `Cho bộ nghịch lưu áp ba pha điều chế SinPWM với điện áp nguồn U_d = 300 V và m_a = 0,8. Tra Bảng 4.3 (điện áp dây ba pha, Slide 68) ở hàng hài cơ bản (h = 1) thu được k_1 = 0,490. Tính giá trị hiệu dụng hài cơ bản của điện áp dây U_{LL,1,rms}.`

---

## 3. Kiểm chứng và tách riêng quy tắc 3 bảng sóng hài SinPWM

Đối chiếu trực tiếp **Slide Chương 5 Phần 2 (`Chuong 5_P2.pdf`)** và **Đề thi cuối kỳ HK241 (tr. 2)**, ứng dụng cài đặt hàm quy đổi tách biệt hoàn toàn (`convertHarmonicCoeff` trong `src/lib/harmonicReference.ts`) và bảng so sánh trực quan ngay đầu tab **Tra cứu → Bảng hài SinPWM (4.1–4.3)**:

| Bảng tra | Nguồn đối chiếu trực tiếp | Mạch áp dụng | Đại lượng chuẩn hóa $k_h$ | Quy đổi sang biên độ & RMS | Điểm dễ sai cần cảnh báo |
| --- | --- | --- | --- | --- | --- |
| **Bảng 4.1** *(và Bảng 1 HK241)* | `Chuong 5_P2.pdf` Slide 36–37; Đề HK241 tr.2 | Nghịch lưu 1 pha bán cầu | $k_h = \dfrac{(\hat{U}_{Ao})_h}{U_d/2}$ | $\hat{U}_{Ao,h} = k_h\dfrac{U_d}{2}$; $U_{Ao,h,\mathrm{rms}} = \dfrac{k_h U_d}{2\sqrt{2}}$ | Phải nhân $U_d/2$ rồi **chia $\sqrt{2}$**. |
| **Bảng 4.2** | `Chuong 5_P2.pdf` Slide 50–51 *(và Slide 57, 62 cho đơn cực)* | Nghịch lưu 1 pha cầu H (lưỡng cực & đơn cực) | $k_h = \dfrac{(\hat{U}_o)_h}{U_d}$ | $\hat{U}_{o,h} = k_h U_d$; $U_{o,h,\mathrm{rms}} = \dfrac{k_h U_d}{\sqrt{2}}$ | Nhân trực tiếp $U_d$ (**không chia 2** như Bảng 4.1) rồi **chia $\sqrt{2}$**. Với đơn cực $m_f$ chẵn, nhóm $m_f, 3m_f$ bị triệt tiêu. |
| **Bảng 4.3** | `Chuong 5_P2.pdf` Slide 68 | Nghịch lưu 3 pha (điện áp dây $U_{LL}$) | $k_h = \dfrac{(U_{LL})_{h,\mathrm{rms}}}{U_d}$ | $U_{LL,h,\mathrm{rms}} = k_h U_d$; $U_{\mathrm{pha},h,\mathrm{rms}} = \dfrac{k_h U_d}{\sqrt{3}}$ | Hệ số **đã là RMS** — **TUYỆT ĐỐI KHÔNG chia $\sqrt{2}$**! Đổi sang áp pha tải sao cân bằng thì chia $\sqrt{3}$. |

---

## 4. Báo cáo riêng các sai sót / điểm cần kiểm chứng trong dữ liệu JSON gốc

Các điểm dưới đây được phát hiện trong quá trình đọc từng bản ghi của `public/data/*.json` và đối chiếu với tài liệu gốc của giảng viên. Theo nguyên tắc **không tự ý sửa dữ liệu gốc**, toàn bộ file JSON gốc được giữ nguyên; các lỗi hiển thị đã được xử lý an toàn tại lớp hiển thị và ghi nhận đầy đủ tại đây để kiểm chứng chuyên môn:

| STT | File & Mã bản ghi | Nội dung bất thường trong JSON gốc | Đối chiếu chuyên môn / Tài liệu gốc | Xử lý ở lớp hiển thị & Đề xuất |
| --- | --- | --- | --- | --- |
| 1 | `public/data/theory_questions.json` → `QT-090` | Trường `explanation` chứa chuỗi ký tự tiếng Georgia bị lỗi mã hóa: `"đo საშუალ bình DC input"` (trong khi `answer` ghi đúng `"đo trung bình"`). | Lỗi đánh máy/mã hóa từ bản trích xuất gốc (`BANK p.6, A090`). | Lớp hiển thị sửa `საშუალ bình` → `trung bình` và tự động gộp tránh lặp 2 đoạn giống nhau giữa `Đáp án` và `Giải thích`. **Đề xuất:** Cập nhật khi phát hành gói dữ liệu phiên bản mới. |
| 2 | `public/data/formulas.json` & `formula_questions.json` → `F-iso_pushpull-gain`, `F-iso_full-gain` | Trường `explanation` bị sao chép nhầm từ mạch bán cầu (`F-iso_half-gain`), ghi `"half primary amplitude Vs/2"`. | Về vật lý, **chỉ mạch nguồn cách ly bán cầu** đặt điện áp sơ cấp bằng $U_d/2$; cả **đẩy–kéo (Push-pull)** (mỗi nửa cuộn sơ cấp) và **cầu H cách ly (Full-bridge)** đều đặt trọn điện áp $U_d$ lên sơ cấp, cho hệ số truyền đạt $U_o/U_d = 2(N_s/N_p)D$. | `FORMULA_DISPLAY_MAP` đã viết lại lời giải chính xác riêng cho từng mạch (`Push-pull`, `Half-bridge`, `Full-bridge`) mà không đổi công thức đúng. **Đề xuất:** Sửa `explanation` trong JSON ở bản cập nhật dữ liệu sau. |
| 3 | `public/data/calculation_templates.json` → 4 câu `QC-inv_half-*` và 4 câu `QC-inv_h-*` | Danh sách `expressions` chứa dòng sao chép từ mạch 3 pha: `["Uline", "sqrt(3)*U1"]` (dù `Uline` không bao giờ được chọn làm `target`). | Nghịch lưu **1 pha** (bán cầu và cầu H) không có điện áp dây ba pha $\sqrt{3}U_1$. | `getRelevantTemplateStepKeys` lọc bảng bước thế số theo đúng cây phụ thuộc của `target`, nhờ đó `Uline` không bao giờ xuất hiện trên 8 câu nghịch lưu 1 pha. **Đề xuất:** Xóa dòng `Uline` thừa ở 8 template này khi cập nhật JSON gốc. |
| 4 | `public/data/switching_questions.json` → `QS-ac_scr-positive`, `QS-ac_scr-negative`, `QS-ac_scr-off` | Cả 3 câu hỏi có chung chuỗi `prompt` y hệt nhau, không nêu khoảng dẫn (bán kỳ dương, bán kỳ âm hay khoảng khóa). | Sinh viên không thể phân biệt câu đang hỏi bán kỳ nào trước khi lật đáp án. | Lớp hiển thị viết lại 3 đề bài tách biệt rõ ràng theo đúng khoảng $\alpha \le \omega t \le \beta$, $\pi+\alpha \le \omega t \le \pi+\beta$ và khoảng cả hai SCR khóa. |
| 5 | `public/data/switching_states.json` → 8 bản ghi `S-inv_3delta-*` | Tải đấu tam giác ($\Delta$) không có điểm trung tính thực $N$, nhưng trường `values` vẫn chứa `uAN`, `uBN`, `uCN` sao chép từ mạch tải sao `inv_3y`. | Với tải $\Delta$, điện áp đặt trực tiếp lên nhánh tải là điện áp dây ($u_{AB}, u_{BC}, u_{CA}$); các giá trị $u_{AN}, u_{BN}, u_{CN}$ chỉ là điện áp pha tương đương nếu quy đổi sang tải sao cân bằng. | Lớp hiển thị bổ sung câu chú thích tường minh ngay trong lời giải của nhóm `QS-inv_3delta-*`. **Đề xuất:** Nếu cập nhật JSON, ưu tiên liệt kê đủ 3 điện áp dây `uAB`, `uBC`, `uCA` cho `S-inv_3delta-*`. |
| 6 | `public/data/harmonic_tables.json` | Chỉ chứa 3 bảng (`HT-half-slide`, `HT-half241` cùng chuẩn Bảng 4.1 và `HT-three68` là Bảng 4.3), **thiếu Bảng 4.2** (nghịch lưu 1 pha cầu H, chuẩn hóa $\hat{U}_{o,h}/U_d$). Đồng thời `QF-half-table` và `QF-three-table` từng dùng chung 1 giải thích tiếng Anh ngắn. | Đối chiếu trực tiếp `Chuong 5_P2.pdf` Slide 50–51 xác nhận Bảng 4.2 tồn tại riêng với chuẩn hóa theo $U_d$ (gấp đôi Bảng 4.1). | Đã bổ sung `TABLE_4_2_SLIDE_REFERENCE` (chỉ ở lớp hiển thị tra cứu, không sửa `harmonic_tables.json`), bảng so sánh 3 chuẩn hóa, và lời giải riêng biệt cho `QF-half-table`, `QF-three-table`. **Đề xuất:** Bổ sung `HT-full-slide` (Bảng 4.2) vào `harmonic_tables.json` ở bản dữ liệu kế tiếp. |
| 7 | `public/data/formulas.json` → `F-iso_half-gain` | Chuỗi LaTeX gốc viết `1(N_s/N_p)D` (dư số `1` trước ngoặc). | Công thức tương đương về mặt toán học là $(N_s/N_p)D$. | `formatLatexForDisplay` tự động làm sạch `1(N_s/N_p)D` → `(N_s/N_p)D` khi hiển thị KaTeX. |

### Đánh giá ảnh hưởng của cả 7 nhóm bất thường đến Solver & Chấm điểm

Kết luận kiểm tra chuyên sâu toàn bộ bộ giải số (`src/lib/templateSolver.ts`, `src/lib/mathParser.ts`, `src/lib/units.ts`, `src/lib/harmonicReference.ts`, `src/lib/switchingHelper.ts`) và đáp án chấm điểm: **0 / 7 nhóm bất thường gây sai lệch phép tính hoặc chấm điểm**:

1. **`QT-090`:** Thẻ lý thuyết tự chấm (`options: []`); trường `answer` đúng, lỗi `საშუალ` chỉ ở `explanation` ⇒ **không ảnh hưởng tính toán/chấm điểm**.
2. **`F-iso_pushpull-gain` & `F-iso_full-gain`:** Thẻ nhớ công thức tự chấm (`options: []`); công thức $V_o/V_s = 2(N_s/N_p)D$ chính xác 100%, chỉ lỗi văn bản `explanation` sao chép nhầm từ mạch bán cầu ⇒ **không ảnh hưởng tính toán/chấm điểm**.
3. **8 template `QC-inv_half-*` và `QC-inv_h-*`:** Biến dư `Uline = sqrt(3)*U1` là biến chết — không bao giờ là `target`, không xuất hiện trong `answer.expression`, không xuất hiện trong `preconditions` (`['ma<=1']`), và không được bất kỳ biểu thức nào khác (`U1`, `Z1`, `I1`, `P1`, `phi_deg`) sử dụng ⇒ **giá trị `expected` và chấm sai số chính xác 100%**; bảng bước giải đã lọc ẩn `Uline` theo đúng cây phụ thuộc.
4. **3 câu `QS-ac_scr-*`:** Dạng trạng thái đóng ngắt tự chấm; 3 bản ghi `S-ac_scr-positive/negative/off` có danh sách van dẫn (`['T1']`, `['T2']`, `[]`) và biểu thức giá trị tức thời tách biệt chính xác ⇒ **không ảnh hưởng tính toán/chấm điểm**.
5. **8 bản ghi `S-inv_3delta-*`:** Dạng trạng thái đóng ngắt tự chấm; `uAO`, `uAB` và hàm `resolveSwitchingConduction` tính đúng 100% cho cầu 3 pha; `uAN/uBN/uCN` là áp pha tương đương tải sao cân bằng và đã được chú thích rõ ⇒ **không ảnh hưởng tính toán/chấm điểm**.
6. **Bảng hài SinPWM (`harmonic_tables.json` & 5 câu hỏi bảng hài):** Toàn bộ 5 câu (`QF-table1`, `QF-table3`, `QF-half-table`, `QF-three-table`, `QM-M-table`) có đáp án khớp chính xác tuyệt đối với chuẩn hóa của từng bảng; máy tính tra bảng tương tác dùng 3 nhánh công thức riêng (`convertHarmonicCoeff`) cho Bảng 4.1, 4.2, 4.3 ⇒ **không ảnh hưởng tính toán/chấm điểm**.
7. **`F-iso_half-gain` (`1(N_s/N_p)D`):** Thẻ nhớ công thức tự chấm; $1\cdot(N_s/N_p)D \equiv (N_s/N_p)D$ về mặt đại số ⇒ **không ảnh hưởng tính toán/chấm điểm**.

### Kiểm chứng toán học độc lập
- Toàn bộ **40 template tính nhanh (`calculation_templates.json`)**, **9 bài đề thi cũ (`QX241-1..5`, `QX221-1,2,5`)** và **15 câu trắc nghiệm tính số** trong `formula_questions.json` đã được kiểm chứng lại bằng kịch bản Python độc lập: **100% khớp tuyệt đối với công thức vật lý**.
- Đáp án gốc của **Đề HK241 Câu 1** (`QX241-1`) có lỗi in thiếu dấu trừ ở bước viết trung gian cân bằng volt–giây trên bản PDF gốc nhưng kết quả số ($D = 0{,}5$; $I_L = 5\,\text{A}$; $\Delta i_L = 2\,\text{A}$; $i_{L,\min}=4\,\text{A}$; $i_{L,\max}=6\,\text{A}$) hoàn toàn chính xác — đã được ghi chú rõ trong tóm tắt đáp án.

---

## 5. Ưu tiên nội dung sát đề thi & phân biệt kiến thức bổ trợ

1. **Gắn nhãn rõ ràng:** Toàn bộ **40 câu tính nhanh tự sinh (`QC-*`)**, các công thức suy dẫn ngoài slide cốt lõi (như DCM các bộ DC–DC, ESR tụ, xấp xỉ RMS toàn phần PWM đơn cực/3 pha, các mạch cách ly/Cuk P3, TCR/burst/bất đối xứng AC–AC) được gắn nhãn **`Kiến thức bổ trợ`** (hoặc **`Tự sinh · Bổ trợ`**) có chú giải lý do khi rê chuột.
2. **Ưu tiên câu sát đề thi trong chế độ mặc định:** Hàm `buildSessionQueue()` trong `src/lib/filters.ts` giữ nguyên ưu tiên lặp lại SRS (câu sai/đến hạn lên đầu), sau đó tự động sắp xếp câu chưa làm theo thứ tự độ sát đề thi:
   - Hạng 0: Đề thi cuối kỳ cũ (`QX241-*`, `QX221-*`)
   - Hạng 1: Công thức, lỗi trọng tâm, mạch/sóng/trạng thái cốt lõi P1
   - Hạng 2: Ngân hàng 200 câu gốc & mục P2 trong giáo trình
   - Hạng 3–5: Câu tự sinh `QC-*` và kiến thức bổ trợ / nâng cao P3
3. **Nút lọc chủ động trên Trang chủ:** Bổ sung tùy chọn *"Bao gồm câu tự sinh & kiến thức bổ trợ"* (mặc định bật để đảm bảo đủ 485 câu nhưng vẫn đẩy câu sát đề lên đầu; sinh viên có thể bỏ tích bất kỳ lúc nào để chỉ ôn đúng **385 câu sát đề thi & bài giảng**).
