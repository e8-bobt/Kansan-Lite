# Kansan PWA (v2.2.0)

Ứng dụng web tiến bộ (**Progressive Web App**) quy đổi tiền tệ nhanh theo tỷ giá ngân hàng Việt Nam, phát triển từ extension **Kansan 2.1.0** theo hệ thống nhận diện **Eleventh8**.

## Tính năng chính
- **Bảng quy đổi 2 cột song song (1 → 100K)**: Hiển thị sẵn các mốc `1..9`, `10..90`, `100..900`, `1.000..9.000`, `10.000..90.000` và `100.000 (100K)`.
- **Mở rộng mức quy đổi lẻ (Accordion)**:
  - Bấm vào mốc `1` → hiện `1,1` đến `1,9`; đóng lại khi bấm sang mốc `2` (`2,1` đến `2,9`).
  - Từ `10` → nhảy bậc `11, 12, ..., 19`.
  - Từ `100` → nhảy bậc `110, 120, ..., 190` tương tự tới mốc giới hạn `100K`.
  - Bấm vào từng dòng lẻ để sao chép nhanh kết quả.
- **Ô nhập số tự chọn**: Quy đổi hai chiều tức thì giữa hai đơn vị tiền tệ bất kỳ.
- **Cài đặt PWA & Offline**: Có `manifest.json`, Service Worker (`sw.js`) lưu bộ nhớ đệm giao diện và bộ icon đầy đủ từ biểu tượng **Kansan / Eleventh8**.

## Cách chạy & triển khai
1. Giải nén gói `kansan-pwa.zip`.
2. Phục vụ thư mục qua bất kỳ máy chủ tĩnh HTTPS hoặc localhost nào, ví dụ:
   ```bash
   npx serve kansan-pwa
   # hoặc Python:
   python3 -m http.server 8080 --directory kansan-pwa
   ```
3. Mở trên trình duyệt (Chrome, Edge, Safari) và chọn **Cài đặt App / Add to Home Screen** để sử dụng như ứng dụng độc lập.
