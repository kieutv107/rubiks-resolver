# Video hướng dẫn giải Rubik 2×2

Công cụ dựng video từ kịch bản. Thư mục này không nằm trong bản phát hành của trang web
(`.vercelignore`).

## Dựng

```bash
cd video
npm install            # lần đầu; nếu bộ nhớ đệm npm trỏ vào ổ ngoài chưa cắm: npm_config_cache=.cache/npm npm install
npm run build          # ra out/rubik-2x2.mp4, out/rubik-2x2.srt, out/chapters.txt
```

Cần có `uv` và Google Chrome. Lần đầu, giọng đọc tải mô hình VieNeu-TTS về thư mục làm việc
(khoảng 2 GB tính cả môi trường Python); mọi thứ chạy trên máy, lời thoại không gửi đi đâu.

Các lệnh khác:

| Lệnh | Việc |
|---|---|
| `npm test` | Mô phỏng mọi cảnh: lời đọc nói gì về khối thì khối phải đúng như thế |
| `npm run draft` | Dựng nhanh không có giọng đọc, để xem hình |
| `node build.js --audio` | Chỉ tạo lời đọc: `out/narration.wav` và bảng từng câu |
| `node build.js --frames 12.5,80` | Ghi các khung tại những giây đó ra `out/frames/` |
| `node build.js --chapter buoc-2` | Dựng riêng một chương |

## Sửa nội dung

Toàn bộ nội dung nằm trong `script/script.js`. Mỗi câu có `say` (phụ đề) và, khi giọng máy
đọc sai, `speak` (cách viết để đọc cho đúng). Sửa câu nào thì chỉ câu đó được tạo lại.
`gap` là khoảng nghỉ sau mỗi câu. Đổi giọng: sửa `voice` rồi dựng lại.

Thành phẩm phải dài 9 đến 12 phút. Khi quá dài, cắt các cảnh `vd2-` trước, rồi tới các cảnh
`loi-`; không cắt lần quay chậm và thẻ tạm dừng.

## Nơi đặt tệp

- Thành phẩm: `out/` (không đưa vào git).
- Tệp tạm, âm thanh từng câu, mô hình giọng đọc: `/Volumes/Workspace/claude-scratch/video-2x2`
  nếu ổ ngoài đang cắm, nếu không thì `.cache/`. Xoá đi đều tạo lại được.

Bản thiết kế: `docs/superpowers/specs/2026-12-29-video-2x2-design.md`.
