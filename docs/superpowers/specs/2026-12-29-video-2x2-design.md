# Video hướng dẫn giải Rubik 2×2 — bản thiết kế

Ngày: 2026-12-29. Trạng thái: chờ duyệt.

## Mục đích

Một video nằm ngang dạy người chưa biết gì giải được khối 2×2, bằng tiếng Việt. Ba yêu cầu
của chủ dự án: trực quan, dễ hiểu, hấp dẫn người xem. Video dùng lại khối 3D và nội dung bài
học của trang web, và dẫn người xem về trang web khi họ muốn học thêm.

## Mục tiêu, ngoài phạm vi, điều phải tránh

**Mục tiêu**

- Người xem cầm một khối 2×2 thật, làm theo, và giải được nó khi video kết thúc.
- Chỉ phải nhớ ba chuỗi nước.
- Sửa kịch bản xong là dựng lại được toàn bộ video bằng một lệnh, không quay hay dựng tay.

**Ngoài phạm vi (bản đầu)**

- Cảnh quay tay người cầm khối thật.
- Nhạc nền và hiệu ứng âm thanh. Chưa có bản nhạc nào được cấp phép; thêm sau.
- Đăng lên YouTube, ảnh bìa, tiêu đề, mô tả.
- Sửa bài học trên trang web cho khớp cách dạy của video.
- Video cho 3×3, 4×4, Skewb.

**Điều phải tránh**

- Dạy bảy trường hợp của bước 2 như bảy thứ phải thuộc.
- Giảng ký hiệu hoặc nói chuyện kênh trước nước xoay đầu tiên.
- Nói một sự thật về khối mà chưa kiểm bằng mô phỏng.
- Để công cụ dựng video lọt vào bản trang web đã phát hành.

## Các quyết định của chủ dự án

- Khung hình ngang 16:9.
- Hoạt hình hoàn toàn, dựng bằng chương trình.
- Giọng đọc là giọng máy; sau khi nghe thử, chọn giọng "Hải Đăng" của VieNeu-TTS.

## Các cách đã cân nhắc

1. **Hoạt hình hoàn toàn, dựng bằng chương trình — được chọn.** Hình chính xác, dựng lại được
   sau mỗi lần sửa. Không dạy được cách cầm và xoay ngón tay.
2. Hoạt hình cộng vài cảnh quay tay thật. Gần gũi hơn, nhưng cần quay phim và phần mềm dựng
   phim mà máy chưa có.
3. Quay màn hình trang web rồi dựng tay. Nhanh có bản đầu, nhưng mỗi lần sửa phải quay lại và
   giao diện trang web lọt vào khung hình.

Trong cách 1, ba cách kỹ thuật: (a) trang cảnh quay riêng, chụp từng khung bằng trình duyệt,
ghép bằng ffmpeg; (b) Remotion; (c) Motion Canvas. Chọn (a) vì dùng lại nguyên `js/nxn.js`,
`js/view3d.js` và `js/lessons.js`; hai cách kia phải viết lại phần hiển thị khối.

## Nội dung video

**Cách dạy: ba chuỗi nước thay cho 13 trường hợp.** Cả ba đã được kiểm bằng mô phỏng.

- Bước 1, tầng trắng: đưa góc trắng lên ngay trên chỗ của nó ở trước-phải rồi lặp
  `R U R' U'`. Cần 1, 3 hoặc 5 lần tuỳ ô trắng hướng sang phải, lên trên hay về phía người
  xem. Góc đã ở đúng chỗ nhưng bị xoắn cần 2 hoặc 4 lần. Góc nằm sai chỗ ở tầng dưới: làm
  một lần để đẩy nó lên.
- Bước 2, mặt vàng: Sune (`R U R' U R U2 R'`) kèm quy tắc đặt góc trước-trái trước mỗi lần:
  - một ô vàng ở trên: xoay U để nó nằm ở góc trước-trái;
  - không có ô vàng nào ở trên: xoay U đến khi ô vàng của góc trước-trái hướng sang trái;
  - hai ô vàng ở trên: xoay U đến khi ô vàng của góc trước-trái hướng về phía người xem.
  Luôn xong trong 1 đến 3 lần.
- Bước 3, đưa góc về đúng chỗ: `R U R' F' R U R' U' R' F R2 U' R'` với đèn pha đặt bên trái.
  Không có đèn pha thì làm một lần từ hướng bất kỳ, sẽ xuất hiện đúng một mặt có đèn pha.
  Cuối cùng xoay U cho khớp.

**Thời lượng:** nhắm 10 đến 11 phút, tối đa 12, chia chương. Thời lượng từng chương trong
bảng là mục tiêu, không phải giới hạn cứng; giới hạn cứng duy nhất là 12 phút cho cả video.
Nếu lời đọc dài quá, cắt theo thứ tự: ví dụ thứ hai của mỗi bước, rồi tới các đoạn "lỗi hay
gặp". Không cắt các lần quay chậm và các thẻ tạm dừng. (Người dựng tự quyết.)

**Dàn ý**

| Chương | Thời lượng | Nội dung |
|---|---|---|
| Mở đầu | 0:15 | Khối bị xáo tự giải nhanh. Lời hứa: ba bước, ba chuỗi nước. |
| Lộ trình | 0:25 | Trắng, vàng, rồi đổi chỗ. Thanh tiến độ ba đoạn xuất hiện. |
| Làm quen | 1:00 | Cách cầm (trắng dưới, vàng trên, không nghiêng khối), góc là gì, R U F, dấu ' và số 2. Bài tập: `R U R' U'` sáu lần thì khối trở lại như cũ. Thẻ tạm dừng. |
| Bước 1 | khoảng 3:00 | Chọn góc mốc và so màu bên. Góc thứ nhất quay chậm, góc thứ hai nhanh hơn. Góc kẹt ở tầng dưới. Kiểm tra màu mặt bên. Thẻ tạm dừng. |
| Bước 2 | khoảng 2:30 | Sune quay chậm rồi quay nhanh. Ba quy tắc đặt góc. Một ví dụ cần hai lần Sune. Thẻ tạm dừng. |
| Bước 3 | khoảng 2:00 | Đèn pha. Công thức chia thành cụm, có hình nhìn từ trên và mũi tên. Trường hợp không có đèn pha. Thẻ tạm dừng. |
| Giải lại | 1:00 | Khối ở giây đầu tiên được giải từ đầu tới cuối, không dừng, có nhãn từng bước. |
| Kết | 0:25 | Tóm tắt ba chuỗi nước. Dẫn về trang web để học bảy trường hợp và luyện tập. Địa chỉ hiện trên màn hình và trong lời đọc: `rubiks-resolver.vercel.app`, là địa chỉ trang đang chạy. (Người dựng tự quyết.) |

Mỗi bước có một đoạn "lỗi hay gặp": nghiêng khối làm trắng rời mặt dưới; bỏ qua màu bên;
lặp Sune mà không đặt lại góc trước-trái; hoảng khi tầng trắng trông hỏng giữa chừng; đặt đèn
pha sai bên; quên nước U cuối.

**Trên màn hình**

- Khối 3D lớn, hướng cầm cố định, không đổi góc nhìn giữa một công thức. Khi cần xoay cả
  khối thì chiếu rõ động tác xoay.
- Các ô chưa cần nhìn được tô xám; mỗi lúc chỉ làm nổi một thứ.
- Dải ký hiệu: mỗi nước là chữ cái kèm chữ chỉ hướng tiếng Việt bên dưới, nước đang xoay
  được làm sáng, cụm nước được gạch chân như trên trang web.
- Nhãn bước và thanh tiến độ ba đoạn luôn hiện.
- Khối ví dụ: một khối bị xáo cố định xuất hiện ở mở đầu và được giải trọn vẹn ở chương
  "Giải lại". Giữa hai chỗ đó, nó nằm thu nhỏ ở góc màn hình, đứng yên ở trạng thái bị xáo,
  như lời nhắc về đích đến. Các chương dạy dùng trạng thái riêng cho từng cảnh, chọn sao cho
  dễ nhìn nhất, không phải giải dần khối ví dụ. (Người dựng tự quyết.)
- Hình nhìn từ trên với mũi tên cho bước 2 và bước 3.
- Thẻ tạm dừng đứng hình 4 giây: "Tạm dừng. Khối của bạn phải giống thế này." Vì mỗi người
  xem có một khối bị xáo khác nhau, thẻ chỉ chiếu trạng thái đích của bước đó: phần đã xong
  có màu, phần còn lại tô xám. (Người dựng tự quyết.)
- Chữ trên màn hình chỉ là từ khoá; toàn bộ lời đọc nằm trong tệp phụ đề rời.

## Sản xuất

- **Khung hình:** 1920×1080, 30 khung hình mỗi giây.
- **Giọng đọc:** giọng "Hải Đăng" (nam, miền Bắc) của VieNeu-TTS v3 Turbo, mô hình mã nguồn
  mở (Apache 2.0) chạy ngay trên máy, không gửi kịch bản ra ngoài. Người dùng đã nghe thử sáu
  giọng và chọn giọng này. Cài bằng `uv` vào môi trường riêng trong `video/`, Python 3.12, kèm
  ràng buộc `numba>=0.60` (thiếu thì cài lỗi). Đo trên máy này: 16 giây lời đọc tạo trong
  khoảng 3 giây. Mỗi câu một tệp âm thanh 48 kHz; độ dài từng tệp quyết định dòng thời gian.
  Lời đọc viết nước xoay bằng chữ ("phải lên, trên sang trái"), ký hiệu chỉ hiện trên màn
  hình. Giọng này đọc nhanh hơn giọng macOS khoảng một phần ba, nên chèn khoảng nghỉ giữa các
  câu. Giọng tách khỏi phần hình, nên đổi giọng sau này chỉ cần tạo lại âm thanh rồi dựng lại.
- **Kịch bản là dữ liệu:** danh sách cảnh, mỗi cảnh gồm các câu đọc và hành động (đặt trạng
  thái, chạy một chuỗi nước, tô xám, hiện mũi tên, hiện thẻ). Lấy tên cụm nước từ
  `js/lessons.js`.
- **Trang cảnh quay:** một trang riêng nạp `js/nxn.js`, `js/view3d.js`, `js/lessons.js` và
  `css/style.css`. Nó vẽ đúng một khung hình cho một thời điểm cho trước, không phụ thuộc
  đồng hồ thật. `Player.play()` của trang web chạy theo thời gian thật nên không dùng.
- **Chụp và ghép:** trình duyệt Chrome có sẵn được điều khiển để chụp từng khung; ffmpeg ghép
  khung hình với lời đọc. Tệp phụ đề `.srt` được tạo từ cùng dòng thời gian.
- **Nơi đặt:** mã nguồn công cụ trong thư mục `video/` của dự án, loại khỏi bản phát hành
  bằng `.vercelignore`. Thư viện cài cục bộ trong thư mục đó, không cài toàn máy. Khung hình
  và âm thanh trung gian nằm ở ổ ngoài `/Volumes/Workspace/claude-scratch/`. Thành phẩm
  (`.mp4`, `.srt`, danh sách chương) nằm ở `video/out/`, không đưa vào git.
- **Thay đổi với trang web:** không có. Các hàm vẽ hình nhìn từ trên và tô xám đang nằm kín
  trong `js/app.js`; trang cảnh quay có bản riêng của chúng.

## Kiểm tra

- Mọi chuỗi nước trong kịch bản được mô phỏng: trạng thái sau cảnh đúng như lời đọc nói.
- Lần giải cuối video kết thúc ở khối đã giải.
- Dựng cùng một thời điểm hai lần cho ra cùng một khung hình.
- Xem các khung hình mẫu ở mỗi chương; nghe thử lời đọc ở các câu có ký hiệu.
- Thời lượng thành phẩm nằm trong khoảng 9 đến 12 phút.

## Những gì do người dựng tự quyết

- Câu chữ cụ thể của lời đọc, miễn giữ đúng cách dạy và dàn ý ở trên.
- Bố cục và kiểu chữ của khung hình, theo màu và phông chữ của trang web.
- Khối bị xáo dùng làm ví dụ xuyên suốt, miễn lần giải của nó dùng đủ cả ba bước.
- Thư viện điều khiển trình duyệt và cách có ffmpeg, miễn không cài toàn máy.

## Rủi ro đã biết

- Giọng máy có thể đọc sai dấu hoặc ngắt câu lạ ở vài câu; phải nghe lại toàn bộ lời đọc
  trước khi ghép hình, câu nào sai thì viết lại hoặc tạo lại riêng câu đó.
- Trình duyệt chạy ẩn có thể vẽ khối 3D khác trình duyệt thường; kiểm một khung hình sớm.
- Thời gian chụp khoảng 18 nghìn khung hình chưa được đo.
- Không có cảnh tay thật nên video không dạy cách cầm và xoay ngón tay.
