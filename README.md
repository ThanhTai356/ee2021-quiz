# EE2021 – Công cụ ôn thi Cơ sở Điện tử Công suất (HCMUT)

Ứng dụng web tĩnh (Vite + TypeScript thuần, không backend, không CDN bắt buộc) sử dụng trực tiếp bộ dữ liệu kiểm chứng `EE2021_Quiz_Package` (`public/data/*.json`) để ôn thi cuối kỳ môn **EE2021 – Cơ sở Điện tử Công suất (HCMUT)**.

## Tính năng chính
- **100% cục bộ & Offline-first (PWA)**: KaTeX + phông chữ toán cục bộ (`woff2`) được đóng gói trực tiếp trong `dist/assets/` và precache bởi Service Worker (`sw.js`, versioned cache). Có nút **Lưu sóng Offline** để tải trước `waveform_samples.json` (5,1 MB) và chỉ báo trạng thái thực tế từ Cache Storage.
- **Hai bộ lọc độc lập đồng thời**:
  1. Loại nội dung: *Hỗn hợp (Mixed), Nhớ công thức (Recall), Trắc nghiệm công thức (MCQ), Nhận diện mạch, Trạng thái khóa (Switching), Dạng sóng (Waveform), Lý thuyết (100+ câu gốc), Tính nhanh (40 mẫu + 9 đề thi), Bài tập gốc (100 bài), Lỗi hay sai (18 lỗi)*.
  2. Chương & Topology (chọn nhiều cùng lúc), kết hợp lọc mức ưu tiên (mặc định **P1 + P2**, checkbox riêng mở **P3**), độ khó và phương pháp (`general`, `square`, `spwm`, `bipolar`, `unipolar`, `R`, `L`, `RL`).
  - Các bản ghi `UNVERIFIED` (`unverified_notes.json`, `C-ac_3delta`) **không bao giờ** xuất hiện trong đề quiz mặc định mà nằm riêng tại **Tra cứu → Vùng kiểm chứng**.
- **Sơ đồ mạch SVG chuẩn netlist (24 mạch)**: Từng linh kiện nối đúng cặp cực (nguồn `+/-`, diode/SCR `A→K`, tụ phân cực theo netlist — kể cả tụ Buck–Boost cực dương ở mass `0`, biến áp có dấu chấm cực tính `dot` và lõi ghép). Phân tách rõ **xung gate** (viền vàng `(G)`) và **linh kiện thực sự dẫn** (xanh lá) theo chiều dòng tải/pha.
- **Đồ thị dạng sóng chính xác**: Dùng mẫu số `WS-*` khi khớp thông số; tự tính theo thuật toán `W-*` khi khác thông số (kể cả `W-ac_ssr-burst`, `W-iso_*`, sóng mang bắt đầu `+1` của `QX241-4b` theo đúng breakpoints đề, và tùy chọn đảo cực tính `u_o = O − A` của HK241 Q3). Hỗ trợ `step-after`, ngắt đoạn tại điểm nhảy (không nối dốc qua cạnh cắt sin), bật/tắt legend và phóng to trong modal.
- **Tính nhanh an toàn**: Parser toán học whitelist (không dùng `eval`/`new Function`), duyệt `expressions` theo thứ tự rồi kiểm tra toàn bộ `preconditions`, hỗ trợ chuyển đổi đơn vị SI (`mA`, `uH`, `mH`, `uF`, `kHz`, `deg`/`rad` tách bạch) và kiểm tra sai số theo `max(abs, rel * |expected|)`.
- **Tiến độ & Lặp lại ngắt quãng (SRS)**: Lưu `localStorage` theo schema versioned (`v1`), tự động lặp lại câu sai/chưa thuộc cuối phiên, ưu tiên câu sai & đến hạn, thống kê theo chương/loại/topology/P, hỗ trợ Xuất/Nhập file JSON (merge hoặc replace có xác nhận) và Reset có xác nhận.
- **Tra cứu**: Tìm kiếm tiếng Việt không dấu, tên tiếng Anh và ký hiệu công thức; bảng so sánh Buck/Boost/Buck–Boost và nghịch lưu 1 pha / 3 pha cùng chuẩn hóa; **3 bảng hài tách biệt** giữ nguyên chuẩn hóa và ô `null` (không nội suy `ma`).
- **Tối ưu Mobile (390px) & Laptop**: Nút chạm tối thiểu 44px, thanh điều khiển ngón cái phía dưới trên điện thoại, giao diện Sáng/Tối theo hệ thống + nút chuyển lưu cục bộ, phím tắt laptop (`1–4`, `Space`, `Enter`, `←/→`, tự vô hiệu hóa khi đang gõ ô nhập liệu).

## Cài đặt & Chạy cục bộ

Yêu cầu: Node.js ≥ 18 và npm.

```bash
# Cài dependencies (tạo/khớp package-lock.json)
npm install

# Chạy server phát triển (hot reload)
npm run dev

# Chạy toàn bộ unit tests (dữ liệu, parser, công thức vàng, lọc, SRS, mạch, sóng)
npm test

# Kiểm tra TypeScript và tạo bản build tĩnh trong dist/
npm run build

# Xem thử bản build tĩnh cục bộ
npm run preview
```

## Deploy lên GitHub Pages

- **URL chính thức**: https://thanhtai356.github.io/ee2021-quiz/
- **Repository**: https://github.com/ThanhTai356/ee2021-quiz

Ứng dụng cấu hình `base: '/ee2021-quiz/'` trong `vite.config.ts` và workflow tự động tại `.github/workflows/deploy.yml`:

1. Mỗi khi push lên nhánh `main`, GitHub Actions tự động chạy `npm ci`, `npm test`, `npm run build` và deploy thư mục `dist/` lên GitHub Pages.
2. Service Worker (`sw.js`) được gắn tự động mã phiên bản cache theo hash của bản build (`CACHE_VERSION = 'v4-<hash>'`), tự xóa cache cũ khi cập nhật ứng dụng mới mà vẫn giữ nguyên 100% tiến độ học tập trong `localStorage` (`ee2021_quiz_state_v1`).
3. Trên iPhone Safari: mở URL → **Chia sẻ (Share)** → **Thêm vào Màn hình chính (Add to Home Screen)**, sau đó bấm **↓ Lưu sóng Offline** trên thanh tiêu đề để dùng hoàn toàn không cần mạng.

## Giới hạn đã biết (giữ trung thực theo gói dữ liệu)
- Dữ liệu gốc `public/data/*.json` được giữ nguyên, không tự sửa công thức hay tự điền các ô `null` trong bảng hài.
- Đáp án 100 câu lý thuyết A và 100 bài tập gốc B được biên soạn từ nguồn kiểm chứng (`official_answer: false`) và hiển thị nhãn thông báo rõ sau khi lật đáp án.
- Không có đồng bộ đám mây giữa hai thiết bị; dùng chức năng **Xuất/Nhập tiến độ (JSON)** trong mục *Thống kê*.
- Mạch `C-ac_3delta` và 5 mục trong `unverified_notes.json` được giữ trong **Tra cứu → Vùng kiểm chứng** và loại khỏi mọi phiên quiz mặc định.
