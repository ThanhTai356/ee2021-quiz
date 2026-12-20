# Báo cáo Rà soát Thuật ngữ, Chuẩn hóa Ký hiệu & Đối chiếu Nguồn gốc — EE2021 (HCMUT)

> **Nguyên tắc thực hiện:**
> - Toàn bộ thư mục tài liệu môn học gốc (`Power_electronics`) và gói dữ liệu nguồn (`EE2021_Quiz_Package`) được đối chiếu cục bộ ở chế độ **chỉ đọc (read-only)** và **không đưa lên kho Git**.
> - Toàn bộ 16 tệp JSON trong `public/data/*.json`, ID câu hỏi, biến nội bộ của solver, biểu thức tính toán và nguyên văn đề bài gốc (`QB-*`, `QT-*`, `QX*`) được **bảo toàn tuyệt đối** (`validate_data.py` PASS).
> - Mọi chuẩn hóa ký hiệu và Việt hóa thuật ngữ được thực hiện tập trung qua lớp hiển thị duy nhất [`src/lib/notation.ts`](./src/lib/notation.ts) và tích hợp tìm kiếm hai chiều trong [`src/lib/search.ts`](./src/lib/search.ts).

---

## 1. Nguồn đối chiếu trực tiếp (theo thứ tự ưu tiên)

1. **Slide PPTX của giảng viên hiện tại (GS.TS Lê Minh Phương)** — bộ `1-BAI GIANG-DTCS-PPPT-SV/*.pptx` (trích xuất đầy đủ text + OMML và kiểm tra trực quan các ảnh công thức nhúng từ Deck 1–11).
2. **Hướng dẫn ôn thi / Trọng tâm môn học** — đối chiếu chéo với `COVERAGE_REPORT.md`, `VALIDATION_REPORT.md`, `GLOSSARY.md` và `personal_mistakes.json` trong gói dữ liệu.
3. **Đề thi và đáp án chính thức HCMUT** — đọc trực quan toàn bộ:
   - `Final test\HK241 Cuoi ky-Chinh quy-29-12-2024.pdf` (7 trang, đề + đáp án chính thức).
   - `Final test\CK 182.pdf` (8 trang, đáp án chính thức HK2/2018–2019 kèm chú thích sửa đáp án trang 8).
   - `Final test\CK231_De1.pdf` (5 trang, đề + đáp án).
   - `Dien tu cong suat\3. De thi tham khao\dap an ee2021.pdf` (4 trang, lời giải viết tay).
4. **Ngân hàng bài tập & lý thuyết** — 100 câu lý thuyết (`QT-*`) + 100 bài tập gốc (`QB-*`) trong `EE2021_Quiz_Package`.
5. **Slide PDF chuẩn Bộ môn / giảng viên khác** — đọc trực quan:
   - `Slide\Chuong-3.pdf` (Bộ biến đổi DC–DC & nguồn đóng ngắt, 33 trang / 66 slide; tương đương `Dien tu cong suat\1. Bai giang\Chuong 4.pdf`).
   - `Slide\Chuong-4_P1.pdf` (Nghịch lưu 1 pha & 3 pha 6 bước, 15 trang / 29 slide).
   - `Dien tu cong suat\1. Bai giang\Chuong 5_P2.pdf` (Nghịch lưu PWM 1 pha & 3 pha, Bảng 4.1 / 4.2 / 4.3, 21 trang / slide 30–70).
   - `Slide\Chuong-5.pdf` (Bộ biến đổi điện áp xoay chiều AC–AC, 31 trang / 62 slide).
6. **Gói dữ liệu tổng hợp** — `public/data/*.json` (102 công thức, 24 sơ đồ, 62 trạng thái đóng ngắt, 27 dạng sóng, 23 mẫu số WS, 40 mẫu tính nhanh, 109 bài tập/đề thi, 112 câu lý thuyết).

---

## 2. Bảng ánh xạ tập trung Ký hiệu & Thuật ngữ (Cũ → Chuẩn hiển thị EE2021)

Bảng dưới đây đồng bộ 1-1 với `NOTATION_GLOSSARY` trong `src/lib/notation.ts` và tab **Quy ước & Ký hiệu** trong mục Tra cứu của ứng dụng:

| Nhóm | Ký hiệu / Thuật ngữ cũ trong JSON | Chuẩn hiển thị EE2021 | Ý nghĩa vật lý & Ngữ cảnh áp dụng | Ghi chú chống nhầm lẫn |
|---|---|---|---|---|
| Nguồn DC | `V_s`, `Vs`, `V_{in}`, `Vdc`, `U_{DC}` | `U_d` | Điện áp nguồn một chiều (DC–DC & DC bus nghịch lưu) | **Không** thay cho nguồn xoay chiều `U_s` (Ch.5 AC–AC) và không nhầm với điện áp khóa `u_S` / `U_{S,\mathrm{off},\max}`. |
| Đầu ra | `V_o`, `Vo`, `V` (độ lớn), `U_t` | `U_o` và `\|U_o\|` | DC–DC: trị trung bình có dấu `U_o` (Buck–Boost có `U_o < 0`, độ lớn `\|U_o\|`). AC–AC: trị hiệu dụng tải `U_o`. | Ở `QC-buck-V` / `QC-boost-V` hiển thị `U_o`; ở `QC-buckboost-V` hiển thị rõ `\|U_o\|`. |
| Nguồn AC | `U`, `V_s` (AC) | `U_s`, `U_m = \sqrt{2}U_s` | Trị hiệu dụng (`U_s`) và biên độ (`U_m`) nguồn xoay chiều Ch.5 | Giữ nguyên `U_s` trong toàn bộ Ch.5 (`F-ac-*`). |
| Đại lượng tức thời | `v_L`, `v_S`, `v_C`, `v_o`, `vT1`, `vT2`, `v_0`, `v_a^*` | `u_L`, `u_S`, `u_C`, `u_o`, `u_{T1}`, `u_{T2}`, `u_0`, `u_a^*`, `i_L`, `i_S`, `i_D`, `i_C` | Điện áp và dòng điện tức thời biến thiên theo `t` hoặc `\omega t` | Chữ thường (`u, i`) = tức thời có dấu; chữ HOA (`U, I`) = trung bình / hiệu dụng / biên độ / cực đại. |
| Dòng nguồn | `iin`, `i_source`, `I_{in}` | `i_d` (tức thời), `I_{\mathrm{in}}` / `I_d` (trung bình) | Dòng điện phía nguồn DC | Phân biệt dòng nguồn `I_d`, dòng cuộn cảm `I_L`, dòng khóa `I_{S,\mathrm{tb}}` và dòng tải `I_o`. |
| Giá trị trung bình | `I_{T,av}`, `U_{o,av}`, `Is_avg`, `ID_avg` | `\bar{x}`, `U_o`, `I_L`, `I_{T,\mathrm{tb}}`, `U_{o,\mathrm{tb}}`, `I_{S,\mathrm{tb}}`, `I_{D,\mathrm{tb}}` | Giá trị trung bình theo đúng chu kỳ `T` | Khác trị hiệu dụng: `I_{S,\mathrm{tb}} = D I_L` nhưng `I_{S,\mathrm{rms}} = \sqrt{D} I_{L,\mathrm{rms}}`. |
| Giá trị hiệu dụng | `U_{rms}`, `U_{1,rms}`, `U_{ph,h,rms}`, `I_{\rm rms}` | `U_{\mathrm{rms}}`, `U_{1,\mathrm{rms}}`, `U_{\mathrm{pha},h,\mathrm{rms}}`, `I_{\mathrm{rms}}` | Phân tách rõ **RMS toàn phần** (`U_{\mathrm{rms}}`) và **RMS hài cơ bản** (`U_{1,\mathrm{rms}}`) | Cầu H bipolar `\pm U_d`: `U_{\mathrm{rms}} = U_d`, còn `U_{1,\mathrm{rms}} = m_a U_d / \sqrt{2}`. |
| Biên độ & Cực đại | `peak`, `imax`, `imin` | `\hat{X}_n`, `U_m` (biên độ sin); `i_{L,\max}`, `i_{L,\min}` (cực đại/cực tiểu) | `\hat{X}_n` là biên độ hài sin (`X_n = \hat{X}_n/\sqrt{2}`); `i_{L,\max/\min} = I_L \pm \Delta i_L / 2` | Bảng hài 1 pha (HK241 / Bảng 4.1) chuẩn hóa theo **biên độ** `/(U_d/2)`; Bảng 3 pha (Bảng 4.3) chuẩn hóa theo **RMS áp dây** `/U_d`. |
| Áp ngược có dấu | `vD_AK`, `v_{D,AK}` | `u_{D,AK} < 0` (có dấu A→K) | Điện áp tức thời giữa cực Anode và Cathode trên diode khi phân cực ngược | Mang dấu **âm** khi khóa ngược: Buck `-U_d`, Boost `-U_o`, Buck–Boost `-(U_d+\|U_o\|)`. |
| Độ lớn áp khóa / ngược cực đại | `V_{S,off}`, `V_{D,reverse}`, `Vstress`, `reverse blocking voltage`, `switch stress` | `U_{S,\mathrm{off},\max}`, `\|u_{D,AK}\|_{\max}` (`U_{\text{khóa,max}}`) | **Độ lớn dương** điện áp khóa cực đại trên khóa S và điện áp khóa ngược cực đại trên diode D | Luôn **dương (> 0)**, dùng để chọn điện áp định mức van; không đồng nhất dấu với `u_{D,AK} < 0`. |
| Độ nhấp nhô | `ripple`, `delta`, `delta_iL`, `rippleV`, `delta_Vo`, `\Delta V_o` | `\Delta i_L`, `\Delta U_o` (**độ nhấp nhô đỉnh–đỉnh**) | Hiệu cực đại − cực tiểu trong 1 chu kỳ `T_s` | Luôn là đỉnh–đỉnh (`i_{\max}-i_{\min}`), không phải biên độ một phía `\Delta/2`. |
| Tỷ số đóng | `duty cycle`, `D`, `\gamma`, `k` | `D = t_{\mathrm{on}}/T_s` (ghi chú `\equiv \gamma, k`) | Tỷ số thời gian đóng khóa bán dẫn DC–DC (`0 < D < 1`) | Giữ `D` đồng bộ với PPTX 10–11, CK182, CK231 và solver; chú thích rõ `\gamma` (Slide Ch.3, HK241) và `k` (PPTX Chopper). |
| Ranh giới CCM–DCM | `Rcrit`, `Lcrit`, `boundary` | `R_{\mathrm{crit}}`, `L_{\mathrm{crit}}` (`L_{\min}`) — ranh giới CCM–DCM | Điều kiện biên `i_{L,\min} = 0` (`I_L = \Delta i_L/2`) | Không viết tắt `R_{th}` để tránh nhầm với điện trở Thévenin. |
| Điều chế PWM | `m_a`, `m_f`, `carrier`, `overmodulation`, `bipolar`, `unipolar` | `m_a` (tỉ số điều chế biên độ), `m_f` (tỉ số điều chế tần số), sóng mang `u_{\mathrm{tri}}`, quá điều chế, lưỡng cực, đơn cực | Điều khiển SPWM 1 pha & 3 pha | `m_a` quyết định biên độ hài cơ bản; `m_f = f_c/f_1` quyết định vị trí nhóm hài `j m_f \pm k`. |
| Trạng thái đóng ngắt | `switching state`, `freewheeling diode`, `dead-time`, `shoot-through` | Trạng thái đóng ngắt, diode hồi tiếp, thời gian chết (dead-time), ngắn mạch nhánh (shoot-through) | Phân biệt xung kích (gate) với linh kiện thực sự dẫn theo chiều dòng | Đèn/viền vàng `(G)` = có xung gate; xanh lá = thực sự dẫn dòng (`i_D > 0` theo chiều A→K). |

---

## 3. Báo cáo Mâu thuẫn, Lỗi in & Điểm khác biệt phát hiện trong Tài liệu Gốc

Mọi sai khác dưới đây được ghi nhận trực tiếp từ việc đọc/kiểm chứng nguồn gốc, **không tự ý sửa ngầm vào dữ liệu chuyên môn**:

| STT | Nguồn & Vị trí (Slide / Trang) | Nội dung khác biệt / Đáng ngờ | Đánh giá chuyên môn & Đề xuất xử lý |
|---|---|---|---|
| **1** | `1-BAI GIANG-DTCS-PPPT-SV\8-PE_DC_DC_INTRODUCTION-SV.pptx` (s37, s49, s51, s63, s65), `10-PE_DC_DC 2-SV.pptx` (s11–15), `11-PE_DC_DC 3-SV.pptx` (s12, s24) | Ký hiệu điện áp nguồn DC không thống nhất ngay trong cùng bộ PPTX: trộn lẫn `U_{DC}`, `U`, `V_s`, `V_d`, `V_{in}` (ví dụ Deck 8 s49 viết `k < E/U_{DC}` nhưng s51 viết `k < E/V_s`; Deck 10 s11 định nghĩa `V_s` nhưng hình vẽ cùng trang ghi `V_d`). | Cùng chỉ 1 đại lượng vật lý (nguồn áp DC ngõ vào). **Xử lý:** Chuẩn hóa hiển thị là **`U_d`** (khớp `Slide\Chuong-3.pdf`, `HK241`, `CK182`); hỗ trợ tìm kiếm cả `Vs`, `Vin`, `Vd`, `Vdc`, `U_DC`. |
| **2** | `11-PE_DC_DC 3-SV.pptx` — **Slide 13, 14 (Boost)** và **Slide 25 (Buck–Boost)** | **Lỗi copy-paste rõ rệt:** Slide 13–14 mục Boost vẫn giữ chữ từ mạch Buck (`T1 on → Voi = Vd → VL = Vs - Vo` và `T1 off → voi = 0`), trái với chính hình đồ thị ngay Slide 12 (`deck11_s12_image8.png`: `v_L = V_d` khi ON, `-(V_o - V_d)` khi OFF). Slide 25 mục Buck–Boost ghi `"Xét khoảng S ngắt (t1: T)"` nhưng dòng dưới vẫn viết `"Ton period: T1 on → VL = -Vo"`. | **Xử lý:** Giữ đúng phương trình vật lý trong ứng dụng (Boost: `u_L = U_d` khi ON, `U_d - U_o` khi OFF; Buck–Boost: `u_L = U_d` khi ON, `-|U_o|` khi OFF — khớp `Slide\Chuong-3.pdf` s54, s61). Lưu ý sinh viên khi ôn lại PPTX gốc. |
| **3** | `9-PE_DC_DC 1-SV.pptx` — **Slide 20–21** | Ghi *"Giá trị điện cảm **lớn nhất** để dòng điện cảm liên tục"*. | **Sai chiều ngôn từ:** Để mạch luôn ở chế độ dòng liên tục (CCM), điện cảm phải thỏa `L \ge L_{\min} = L_{\mathrm{crit}}` (tức giá trị **nhỏ nhất / tối thiểu**), khớp `Slide\Chuong-3.pdf` (s49, 57, 64) và `CK 182.pdf` (Câu 2.2). **Xử lý:** Giữ công thức đúng `L \ge L_{\mathrm{crit}}` và cảnh báo trong bảng quy ước. |
| **4** | `8-PE_DC_DC_INTRODUCTION-SV.pptx` — **Slide 43 & 62** | Xuất hiện đề bài chỉnh lưu cầu một pha (*"chỉnh lưu cầu một pha..."*) nằm lẫn trong slide DC–DC Chopper. | Lỗi chèn nhầm slide khi biên soạn. Không đưa vào nội dung DC–DC. |
| **5** | `7-PE_AC_AC_CONVERTER_INTRODUCTION-SV.pptx` — **Slide 27** | Biểu thức text của dòng tải RL có dạng `exp((R*alpha)/L)` (thiếu `\omega` ở mẫu hoặc chuẩn hóa `\omega = 1`). | Công thức đúng thứ nguyên theo góc `\theta = \omega t` là `e^{-(\theta-\alpha)R/(\omega L)}` (khớp `F-ac-rl` và thuật toán `solveAcRlBeta` trong ứng dụng). **Xử lý:** Giữ nguyên công thức đúng thứ nguyên `F-ac-rl`. |
| **6** | `Slide\Chuong-3.pdf` (**Slide 15, 16, 22, 23, 26, 41**) vs `EE2021_Quiz_Package` (`GLOSSARY.md`, `F-quadrant`, `QM-M-quadrant`) | **Ngược trục tọa độ góc phần tư Chopper:** `Slide\Chuong-3.pdf` vẽ trục **`I_t` thẳng đứng, `U_t` nằm ngang**; còn `GLOSSARY.md` và câu hỏi `QM-M-quadrant` đặt trục **`U` thẳng đứng, `I` nằm ngang** (nên `U_o > 0, I_o < 0` là Q-II trong gói dữ liệu). | Ý nghĩa vật lý công suất `P = U \cdot I < 0` (hãm tái sinh: tải → nguồn) giống nhau hoàn toàn, chỉ khác tên số góc phần tư Q-II vs Q-IV do chọn trục đứng/ngang. **Xử lý:** Không tự đổi đáp án `QM-M-quadrant`; ghi cảnh báo rõ quy ước trục trong bảng **Quy ước & Ký hiệu**. |
| **7** | `Slide\Chuong-3.pdf` (**Slide 18**), `8-PE_DC_DC_INTRODUCTION-SV.pptx` (**s44**), `CK 182.pdf` (**Hình 1**) vs `public/data/circuits.json` (`C-chopper_current`) | **Đánh số khóa Chopper đảo dòng:** Các slide & đề CK182 đánh số nhánh gồm **`S1, D1 / S4, D4`** (`T1/T4`); còn `C-chopper_current` trong gói dùng **`S1, D1 / S2, D2`**. Ngoài ra `CK231_De1.pdf` và `dap an ee2021.pdf` ký hiệu transistor nghịch lưu là `T1..T6` thay vì `S1..S6`. | **Xử lý:** Bảo toàn nguyên netlist `circuits.json` & `switching_states.json` (không phá vỡ mã trạng thái và kiểm thử mạch); giải thích rõ quy ước tương đương trong Tab `Quy ước & Ký hiệu`. |
| **8** | `Slide\Chuong-4_P1.pdf`, `Chuong 5_P2.pdf` (**s45, 63**) vs `public/data/circuits.json` | **Đặt tên nút nguồn DC âm & trung tính tải Y:** Slide PDF dùng **`N`** cho thanh cái DC âm và **`n`** cho trung tính tải Y; gói dữ liệu dùng **`0`** cho thanh cái DC âm, **`O`** cho trung điểm DC và **`N`** cho trung tính tải Y nổi (`u_{AN}, u_{NO}`). | **Xử lý:** Giữ thống nhất `0` (DC−), `O` (trung điểm DC), `N` (trung tính tải Y nổi) như toàn bộ công thức `F-pole`, `F-common` và ghi chú đối chiếu rõ. |
| **9** | `Final test\HK241 Cuoi ky-Chinh quy-29-12-2024.pdf` (tr.5–6), `Final test\CK 182.pdf` (tr.8), `Slide\Chuong-3.pdf` (s28, s62), `Slide\Chuong-4_P1.pdf` (s10), `Chuong 5_P2.pdf` (s40), `Slide\Chuong-5.pdf` (s29) | **Các lỗi in / đánh máy nhỏ đã xác minh trong tài liệu gốc:**<br>• **HK241 Q1:** dòng cân bằng từ thông thiếu dấu trừ ở `V_{L(off)} = U_d - U_o` (kết quả `48 V` đúng).<br>• **HK241 Q3:** in nhầm nhãn `I_{AO_{50}}` thay cho hài bậc 52 (kết quả `11.34 mA` đúng).<br>• **CK182 tr.8:** có dòng sửa đáp án chính thức `"UT2 đảo lại so với hình bên"`.<br>• **Slide Chuong-3.pdf s28:** ghi nhầm `"S1=ON, S2=OFF"` thay cho `"S1=ON, S4=OFF"`.<br>• **Slide Chuong-3.pdf s62:** mục `P_o = P_d` in lặp `U_d/U_o` thay vì `I_o/I_d`.<br>• **Slide Chuong-4_P1.pdf s10:** in nhầm `400\cdot 300/(\pi\sqrt{2})` thay vì `4\cdot 300/(\pi\sqrt{2})` (kết quả `270.14 V` đúng).<br>• **Chuong 5_P2.pdf s40:** tính đúng `106.07` nhưng in nhầm `106.7` ở các dòng thay số phía dưới (kết quả số vẫn đúng).<br>• **Slide Chuong-5.pdf s29:** tiêu đề VD 3.5b ghi nhầm `R = 10 \Omega` thay vì `R = 1 \Omega` như s27 (phép tính vẫn chia cho `1`). | Toàn bộ các lỗi in trên đều không làm sai bản chất công thức chuẩn trong ứng dụng; liệt kê minh bạch để sinh viên tránh bối rối khi tự đối chiếu PDF gốc. |
| **10** | `public/data/harmonic_tables.json` vs `Chuong 5_P2.pdf` (**Bảng 4.1 s36–37, Bảng 4.2 s50–51, Bảng 4.3 s68**) & `HK241` (tr.2 Bảng 1) | Kiểm tra trực quan từng ô số trong 3 bảng hài: `HT-half241`, `HT-three68` (gồm cả ô `0.005` tại `4m_f\pm 1, m_a=0.6`) và `HT-half-slide` khớp **100%** với tài liệu gốc. Ngoài ra đã xác minh trực quan phần còn lại của Bảng 4.1 (s37) và Bảng 4.2 (s50–51) vốn được đánh dấu `U-EXTRA-TABLE` trong `unverified_notes.json`. | **Xử lý:** Giữ nguyên `harmonic_tables.json` và `unverified_notes.json` không chỉnh sửa theo nguyên tắc bảo toàn gói dữ liệu gốc; có thể bổ sung các hàng `2m_f\pm 3, 3m_f, 4m_f` ở phiên bản mở rộng sau nếu người dùng yêu cầu. |

---

## 4. Kết quả kiểm thử sau chuẩn hóa

- **Kiểm tra dữ liệu gốc (`validate_data.py`)**: PASS — 16 tệp JSON gốc không bị thay đổi, 780 ID duy nhất, 100+100 câu ngân hàng gốc nguyên vẹn.
- **Unit tests (`tests/notation.test.ts` + 3 bộ test hiện có)**: 4/4 tệp test, **27/27 tests PASS**:
  - 102/102 công thức sau chuẩn hóa biên dịch KaTeX thành công ở chế độ `strict: 'error'` (0 lỗi, 0 cảnh báo font metric).
  - 100% câu hỏi MCQ (công thức, lỗi hay sai, dạng sóng, nhận diện mạch) giữ nguyên tính phân biệt giữa các phương án (0 phương án trùng lặp sau chuẩn hóa) và đáp án khớp chính xác 1-1.
  - Tìm kiếm hỗ trợ đồng thời tiếng Anh, tiếng Việt có/không dấu, ký hiệu cũ và ký hiệu mới (kể cả truy vấn ghép như `"buck reverse blocking voltage"`, `"buck độ dợn sóng"`).
  - Khóa lưu tiến độ `localStorage` (`ee2021_quiz_state_v1`) được giữ nguyên hoàn toàn.
- **Build tĩnh (`tsc --noEmit && vite build`)**: PASS (đã nâng `CACHE_VERSION = 'v4'` trong `public/sw.js`).
