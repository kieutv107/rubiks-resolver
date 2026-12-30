/* Kịch bản video "Giải Rubik 2×2 với ba chuỗi nước".
 * Mỗi cảnh tự đặt trạng thái khối của mình; `expect` là điều lời đọc khẳng định về khối ở cuối
 * cảnh và được kiểm bằng mô phỏng (npm test). Lời đọc không gọi tên ký hiệu: nước xoay được
 * nói bằng chữ, ký hiệu chỉ hiện trên màn hình. Cảnh có mã bắt đầu bằng "vd2-" là ví dụ thứ
 * hai, cảnh "loi-" là lỗi hay gặp: khi video quá dài thì cắt theo thứ tự đó. */

const BON = "(R U R' U')";
const SUNE = "(R U R' U R U2 R')";
const SUNE_CUM = "(R U R') U (R U2 R')";
const DOI = "(R U R') F' (R U R' U') R' F R2 U' R'";
const WEB = 'rubiks-resolver.vercel.app';

// Giọng máy đọc "Sune" theo cách viết phiên âm; phụ đề vẫn ghi "Sune".
const beat = (say, acts, more = {}) => ({
  say,
  ...(say && /Sune/.test(say) ? { speak: say.replaceAll('Sune', 'Su nê') } : {}),
  ...(acts ? { acts } : {}),
  ...more,
});
const after = (say, acts, more = {}) => beat(say, acts, { sync: 'after', ...more });
const set = (patch) => ({ set: patch });
const scene = (id, start, beats, expect) => ({ id, set: start, beats, ...(expect ? { expect } : {}) });
// Từ "Lộ trình" tới hết "Bước 3", khối cần giải nằm thu nhỏ ở góc màn hình.
const lesson = (id, start, beats, expect) => scene(id, { ...start, thumb: true }, beats, expect);

const TOP = { arrows: null };

export default {
  fps: 30,
  voice: 'Hải Đăng',
  gap: 1.0,
  chapters: [
    { id: 'mo-dau', title: 'Giải Rubik 2×2', step: 0, scenes: [
      scene('giai-nhanh', { state: 'example' }, [
        beat('Khối Rubik hai nhân hai này đang bị xáo. Hết video này, bạn sẽ tự tay giải được nó.', [{ wait: 1.2 }, { replay: 'example', pace: 'blitz' }]),
        beat('Bạn chỉ cần ba bước, và ba chuỗi nước xoay. Không cần biết gì trước.', [set({ keyword: '3 bước · 3 chuỗi nước', strip: null })]),
      ], 'solved'),
    ] },

    { id: 'lo-trinh', title: 'Lộ trình', step: 0, scenes: [
      lesson('ba-buoc', { state: 'solved', mask: 'top', keyword: 'Bước 1: tầng trắng' }, [
        beat('Bước một: xếp xong tầng trắng, ở dưới cùng.'),
        beat('Bước hai: đưa cả mặt vàng lên trên.', [set({ mask: 'topSides', keyword: 'Bước 2: mặt vàng' })]),
        beat('Bước ba: đưa các góc về đúng chỗ. Thế là xong.', [set({ mask: null, keyword: 'Bước 3: đổi chỗ góc' })]),
        beat('Mỗi bước có một chỗ tạm dừng, để bạn làm xong trên khối của mình rồi mới đi tiếp.', [set({ keyword: 'Xem · tạm dừng · tự làm' })]),
        beat('Khối cần giải nằm ở góc màn hình. Cuối video, mình sẽ giải lại nó từ đầu.', [set({ keyword: 'Khối cần giải ở góc phải' })]),
      ]),
    ] },

    { id: 'lam-quen', title: 'Làm quen', step: 0, scenes: [
      lesson('cam-khoi', { state: 'solved', keyword: 'Vàng ở trên · Trắng ở dưới' }, [
        beat('Trong video này, màu vàng luôn ở trên, màu trắng luôn ở dưới. Khi làm theo, bạn đừng nghiêng khối.'),
        beat('Khối hai nhân hai có tám mảnh góc. Mỗi góc có ba màu.', [set({ mask: { only: ['UFR'] }, keyword: '8 góc · mỗi góc 3 màu' })]),
      ]),
      lesson('ky-hieu', { state: 'solved', keyword: 'Đọc ký hiệu' }, [
        beat('Dưới màn hình là ký hiệu của từng nước xoay. Bạn không cần thuộc, chỉ cần nhìn theo.'),
        { say: 'R: mặt phải xoay lên.', speak: 'Mặt phải, xoay lên.', acts: [{ moves: 'R', pace: 'slow' }] },
        { say: "R': có dấu phẩy là xoay ngược lại, mặt phải xoay xuống.", speak: 'Có dấu phẩy là xoay ngược lại: mặt phải, xoay xuống.', acts: [{ moves: "R'", pace: 'slow' }] },
        { say: "U: mặt trên xoay sang trái. U': sang phải.", speak: 'Mặt trên, xoay sang trái. Có dấu phẩy thì sang phải.', acts: [{ moves: 'U', pace: 'slow' }, { moves: "U'", pace: 'slow' }] },
        { say: "F: mặt trước xoay xuôi chiều kim đồng hồ. F': ngược chiều.", speak: 'Mặt trước, xoay xuôi chiều kim đồng hồ. Có dấu phẩy thì ngược chiều.', acts: [{ moves: 'F', pace: 'slow' }, { moves: "F'", pace: 'slow' }] },
        { say: 'Số 2 là xoay nửa vòng.', speak: 'Còn số hai là xoay nửa vòng.', acts: [{ moves: 'U2', pace: 'slow' }, { moves: 'U2', pace: 'normal' }] },
      ], 'sameAsStart'),
      lesson('bo-bon', { state: 'solved', keyword: 'Bộ bốn' }, [
        beat('Đây là chuỗi nước quan trọng nhất của video. Mình gọi nó là bộ bốn.'),
        beat('Phải lên, trên sang trái, phải xuống, trên sang phải.', [{ moves: BON, pace: 'slow' }]),
        beat('Làm bộ bốn sáu lần liên tiếp, khối sẽ trở lại y như cũ.', [{ moves: `${BON}×5`, pace: 'fast' }], { sync: 'after' }),
        after('Bạn hãy tạm dừng video và tự làm sáu lần, cho quen tay.', [{ card: 'pause', text: 'Tạm dừng. Làm bộ bốn 6 lần: khối trở lại như lúc đầu.' }]),
      ], 'sameAsStart'),
    ] },

    { id: 'buoc-1', title: 'Bước 1: tầng trắng', step: 1, scenes: [
      lesson('muc-tieu', { state: 'solved', mask: 'top', keyword: 'Tầng dưới: mỗi mặt bên 2 ô cùng màu' }, [
        beat('Bước một: tầng trắng. Khi xong, mặt dưới toàn màu trắng, và mỗi mặt bên của tầng dưới có hai ô cùng màu.'),
      ]),
      lesson('goc-moc', { state: 'solved', mask: { only: ['DFL'] }, keyword: 'Góc mốc' }, [
        beat('Hãy tìm trên khối của bạn một góc có ô trắng, rồi xoay cả khối để ô trắng đó quay xuống dưới. Đó là góc mốc.'),
        beat('Cầm khối để góc mốc nằm ở tầng dưới, phía trước, bên trái. Bạn sẽ thấy màu bên của nó. Ở đây là xanh lá.'),
      ]),
      lesson('goc-dau', { state: { undo: `U' ${BON}×3` }, mask: { only: ['DFL', 'DFR'] }, keyword: 'Chỗ trống: trước, phải' }, [
        beat('Chỗ cần xếp tiếp theo ở ngay bên phải góc mốc: tầng dưới, phía trước, bên phải.'),
        beat('Góc đặt vào đó phải có ô trắng, và có màu bên giống góc mốc. Ở đây là trắng và xanh lá.', [set({ keyword: 'Tìm góc: trắng + cùng màu bên' })]),
        after('Nó đang ở tầng trên. Xoay mặt trên để đưa nó về ngay phía trên chỗ trống.', [{ moves: "U'", pace: 'normal' }]),
        beat('Rồi làm bộ bốn. Phải lên, trên sang trái, phải xuống, trên sang phải.', [set({ keyword: 'Làm bộ bốn' }), { moves: "R U R' U'", of: `${BON}×3`, at: 0, pace: 'slow' }]),
        beat('Ô trắng chưa quay xuống dưới. Bạn cứ lặp lại bộ bốn, cho tới khi nó quay xuống.', [set({ keyword: 'Lặp tới khi trắng quay xuống' }), { moves: "R U R' U' R U R' U'", of: `${BON}×3`, at: 4, pace: 'normal' }]),
        beat('Góc trắng đã vào chỗ, và hai ô xanh lá nằm cạnh nhau.', [set({ keyword: 'Màu bên khớp nhau' })]),
      ], 'solved'),
      lesson('mot-lan', { state: { undo: BON }, mask: { only: ['DFL', 'DFR'] }, keyword: 'Trắng quay sang phải: 1 lần' }, [
        beat('Số lần lặp tuỳ vào hướng của ô trắng. Ô trắng quay sang phải thì chỉ cần một lần.', [{ moves: BON, pace: 'normal' }], { sync: 'after' }),
      ], 'solved'),
      lesson('vd2-nam-lan', { state: { undo: `${BON}×5` }, mask: { only: ['DFL', 'DFR'] }, keyword: 'Lặp tới khi trắng quay xuống' }, [
        beat('Nếu ô trắng quay về phía bạn thì cần năm lần. Bạn không phải nhớ con số: cứ lặp lại tới khi xong.', [{ moves: `${BON}×5`, pace: 'fast' }]),
      ], 'solved'),
      lesson('xoan', { state: { undo: `${BON}×2` }, mask: { only: ['DFL', 'DFR'] }, keyword: 'Đúng chỗ nhưng bị xoắn' }, [
        beat('Có khi góc đã nằm đúng chỗ, nhưng ô trắng lại quay ra ngoài.'),
        beat('Vẫn là bộ bốn. Lặp lại tới khi ô trắng quay xuống dưới.', [{ moves: `${BON}×2`, pace: 'normal' }]),
      ], 'solved'),
      lesson('goc-tiep', { state: { undo: `y U2 ${BON}` }, mask: { only: ['DBL', 'DFL', 'DFR'] }, top: TOP, keyword: 'Xoay cả khối sang góc kế tiếp' }, [
        after('Xong một góc. Bây giờ xoay cả khối một phần tư vòng, để chỗ trống kế tiếp về phía trước, bên phải.', [{ turn: 'y', pace: 'slow' }]),
        after('Rồi làm lại đúng như cũ. Tìm góc trắng có màu bên khớp, đưa nó về phía trên chỗ trống.', [{ moves: 'U2', pace: 'normal' }]),
        beat('Và lặp bộ bốn. Cứ thế cho đủ bốn góc.', [{ moves: BON, pace: 'normal' }]),
      ], 'solved'),
      lesson('ket-duoi', { state: { undo: `y' ${BON} y U' ${BON}` }, mask: { only: ['DFR', 'DBL', 'DBR'] }, top: TOP, keyword: 'Góc trắng kẹt sai chỗ' }, [
        beat('Còn một tình huống nữa: góc trắng bạn cần lại nằm ở tầng dưới, nhưng sai chỗ.'),
        after('Xoay cả khối để nó về phía trước, bên phải, rồi làm bộ bốn một lần. Nó sẽ bật lên tầng trên.', [{ turn: "y'", pace: 'normal' }, { moves: BON, pace: 'normal' }]),
        after('Xoay khối trở lại, rồi xếp nó như bình thường.', [{ turn: 'y', pace: 'normal' }, { moves: "U'", pace: 'normal' }, { moves: BON, pace: 'normal' }]),
      ], 'solved'),
      lesson('on-lai', { state: 'solved', mask: 'top', keyword: '1. Tìm góc trắng có màu bên khớp' }, [
        beat('Nhắc lại bước một. Một: tìm góc trắng có màu bên khớp với góc bên cạnh.'),
        beat('Hai: xoay mặt trên, đưa nó về ngay phía trên chỗ trống.', [set({ keyword: '2. Đưa nó lên trên chỗ trống' })]),
        beat('Ba: lặp bộ bốn, tới khi ô trắng quay xuống dưới.', [set({ keyword: '3. Lặp bộ bốn tới khi trắng xuống' })]),
        beat('Bốn: xoay cả khối sang chỗ trống kế tiếp, và làm lại.', [set({ keyword: '4. Xoay cả khối, làm góc kế tiếp' })]),
      ]),
      lesson('loi-nghieng', { state: 'solved', mask: 'top', keyword: 'Lỗi hay gặp: nghiêng khối' }, [
        beat('Lỗi hay gặp thứ nhất: nghiêng khối trong lúc xoay. Mặt trắng phải luôn ở dưới, mặt vàng luôn ở trên.'),
      ]),
      lesson('loi-mau-ben', { state: { apply: 'R2 F2 R2' }, mask: 'top', keyword: 'Lỗi hay gặp: quên màu bên' }, [
        beat('Lỗi thứ hai: chỉ nhìn màu trắng mà quên màu bên. Mặt dưới toàn trắng, nhưng màu ở mặt bên lệch nhau như thế này là chưa xong.'),
      ]),
      lesson('tam-dung', { state: 'solved', mask: 'top', keyword: 'Xong bước 1' }, [
        after('Bây giờ bạn hãy tạm dừng video và xếp xong tầng trắng. Khi xong, tầng dưới của bạn giống thế này.', [{ card: 'pause' }]),
      ]),
    ] },

    { id: 'buoc-2', title: 'Bước 2: mặt vàng', step: 2, scenes: [
      lesson('muc-tieu', { state: { undo: SUNE }, mask: 'topSides', top: TOP, keyword: 'Đưa 4 ô vàng lên trên' }, [
        beat('Bước hai: mặt vàng. Tầng trắng đã xong, bây giờ ta đưa cả bốn ô vàng lên mặt trên.'),
        beat('Bên phải màn hình là hình nhìn từ trên xuống, để bạn thấy cả những ô vàng bị khuất.'),
      ]),
      lesson('sune-cham', { state: { undo: SUNE }, mask: 'topSides', top: TOP, keyword: 'Sune: 7 nước' }, [
        beat('Bước này chỉ dùng một chuỗi bảy nước, tên là Sune. Xem chậm nhé.'),
        beat('Phải lên, trên sang trái, phải xuống.', [{ moves: "R U R'", of: SUNE_CUM, at: 0, pace: 'slow' }]),
        beat('Trên sang trái thêm một lần.', [{ moves: 'U', of: SUNE_CUM, at: 3, pace: 'slow' }]),
        beat('Phải lên, trên nửa vòng, phải xuống.', [{ moves: "R U2 R'", of: SUNE_CUM, at: 4, pace: 'slow' }]),
        beat('Cả bốn ô vàng đã quay lên trên.'),
      ], 'yellowFace'),
      lesson('sune-nhanh', { state: { undo: SUNE }, mask: 'topSides', top: TOP, keyword: 'Sune: 7 nước' }, [
        beat('Xem lại một lần nữa, liền một mạch.', [{ moves: SUNE, pace: 'normal' }]),
      ], 'yellowFace'),
      lesson('mot-o', { state: { undo: `U ${SUNE}` }, mask: 'topSides', top: TOP, keyword: 'Đếm ô vàng trên mặt trên' }, [
        beat('Sune chỉ có tác dụng khi bạn cầm khối đúng hướng. Vì vậy, trước mỗi lần làm, hãy đếm số ô vàng trên mặt trên.'),
        after('Ở đây có một ô vàng. Xoay mặt trên để ô vàng đó nằm ở phía trước, bên trái.', [set({ keyword: '1 ô vàng: đặt nó ở trước-trái' }), { moves: 'U', pace: 'normal' }]),
        beat('Rồi làm Sune.', [{ moves: SUNE, pace: 'normal' }]),
      ], 'yellowFace'),
      lesson('khong-o', { state: { undo: `U ${SUNE} U' ${SUNE}` }, mask: 'topSides', top: TOP, keyword: '0 ô vàng: quay sang trái' }, [
        after('Không có ô vàng nào ở trên: xoay mặt trên tới khi góc trước-trái có ô vàng quay sang bên trái. Nhìn hình bên phải để thấy rõ.', [{ moves: 'U', pace: 'normal' }]),
        beat('Làm Sune.', [{ moves: SUNE, pace: 'normal' }]),
        after('Chưa xong, nhưng đừng lo. Đếm lại: bây giờ có một ô vàng. Đặt nó về trước-trái, rồi làm Sune lần nữa.', [set({ keyword: 'Đếm lại · đặt lại · làm lại' }), { moves: "U'", pace: 'normal' }, { moves: SUNE, pace: 'fast' }]),
      ], 'yellowFace'),
      lesson('hai-o', { state: { undo: `U ${SUNE} ${SUNE} U2 ${SUNE}` }, mask: 'topSides', top: TOP, keyword: '2 ô vàng: quay về phía bạn' }, [
        after('Hai ô vàng: xoay mặt trên tới khi góc trước-trái có ô vàng quay về phía bạn.', [{ moves: 'U', pace: 'normal' }]),
        beat('Làm Sune.', [{ moves: SUNE, pace: 'normal' }]),
        after('Rồi đếm lại, đặt lại, làm lại. Nhiều nhất là ba lần Sune, mặt vàng sẽ xong.', [set({ keyword: 'Đếm lại · đặt lại · làm lại' }), { moves: SUNE, pace: 'fast' }, { moves: 'U2', pace: 'normal' }, { moves: SUNE, pace: 'fast' }]),
      ], 'yellowFace'),
      lesson('on-lai', { state: 'solved', mask: 'topSides', keyword: '1 ô vàng: đặt nó ở trước-trái' }, [
        beat('Nhắc lại ba quy tắc đặt góc trước-trái. Một ô vàng ở trên: đặt chính ô đó vào trước-trái.'),
        beat('Không có ô vàng nào: ô vàng của góc trước-trái quay sang trái.', [set({ keyword: '0 ô vàng: quay sang trái' })]),
        beat('Hai ô vàng: ô vàng của góc trước-trái quay về phía bạn.', [set({ keyword: '2 ô vàng: quay về phía bạn' })]),
        beat('Đặt xong thì làm Sune, rồi đếm lại.', [set({ keyword: 'Đặt góc → Sune → đếm lại' })]),
      ]),
      lesson('loi-dat-lai', { state: { undo: `U2 ${SUNE}` }, mask: 'topSides', top: TOP, keyword: 'Lỗi hay gặp: quên đếm lại' }, [
        beat('Lỗi hay gặp: làm Sune lần thứ hai mà quên đếm lại. Lần nào cũng phải đếm ô vàng, và đặt lại góc trước-trái.'),
      ]),
      lesson('loi-hoang', { state: { undo: SUNE }, top: TOP, keyword: 'Lỗi hay gặp: dừng giữa chừng' }, [
        beat('Giữa chừng, tầng trắng trông như bị phá hỏng.', [{ moves: "R U R' U", of: SUNE, at: 0, pace: 'normal' }]),
        beat('Đừng dừng lại. Làm hết bảy nước, tầng trắng sẽ tự về chỗ.', [{ moves: "R U2 R'", of: SUNE, at: 4, pace: 'normal' }]),
      ], 'yellowFace'),
      lesson('tam-dung', { state: 'solved', mask: 'topSides', keyword: 'Xong bước 2' }, [
        after('Bạn hãy tạm dừng video và làm xong mặt vàng. Khi xong, mặt trên của bạn toàn màu vàng.', [{ card: 'pause' }]),
      ]),
    ] },

    { id: 'buoc-3', title: 'Bước 3: đổi chỗ góc', step: 3, scenes: [
      lesson('den-pha', { state: { undo: `U ${DOI} U'` }, top: TOP, keyword: 'Các góc còn sai chỗ' }, [
        beat('Bước ba, cũng là bước cuối. Mặt vàng đã xong, nhưng các góc ở tầng trên còn đứng sai chỗ.'),
        beat('Hãy nhìn bốn mặt bên của tầng trên. Mặt nào có hai ô cùng màu, mình gọi đó là đèn pha.', [set({ keyword: 'Đèn pha: 2 ô cùng màu' })]),
        after('Xoay mặt trên để đưa đèn pha sang bên trái.', [set({ keyword: 'Đèn pha đặt bên trái' }), { moves: 'U', pace: 'normal' }]),
        beat('Công thức này đổi chỗ hai góc bên phải. Nó hơi dài, nên mình chia thành bốn cụm.', [set({ top: { arrows: DOI }, keyword: 'Đổi chỗ 2 góc bên phải', strip: DOI })]),
        beat('Cụm một: phải lên, trên sang trái, phải xuống.', [{ moves: "R U R'", of: DOI, at: 0, pace: 'slow' }]),
        beat('Cụm hai chỉ có một nước: mặt trước, ngược chiều kim đồng hồ.', [{ moves: "F'", of: DOI, at: 3, pace: 'slow' }]),
        beat('Cụm ba là bộ bốn quen thuộc.', [{ moves: "R U R' U'", of: DOI, at: 4, pace: 'slow' }]),
        beat('Cụm cuối: phải xuống, mặt trước xuôi chiều, phải nửa vòng, trên sang phải, phải xuống.', [{ moves: "R' F R2 U' R'", of: DOI, at: 8, pace: 'slow' }]),
        after('Cuối cùng, xoay mặt trên cho các màu khớp nhau. Xong!', [set({ top: TOP, keyword: 'Xoay mặt trên cho khớp' }), { moves: "U'", pace: 'normal' }]),
      ], 'solved'),
      lesson('vd2-lien-mach', { state: { undo: `U ${DOI} U'` }, top: { arrows: DOI }, keyword: 'Đèn pha bên trái → đổi góc' }, [
        beat('Xem lại một lần, liền mạch. Đèn pha sang trái, làm công thức, rồi xoay mặt trên.', [{ moves: 'U', pace: 'normal' }, { moves: DOI, pace: 'normal' }, { moves: "U'", pace: 'normal' }]),
      ], 'solved'),
      lesson('khong-den', { state: { undo: `${DOI} U ${DOI} U` }, top: TOP, keyword: 'Không có đèn pha' }, [
        after('Nếu không mặt nào có đèn pha, bạn cứ làm công thức một lần, cầm hướng nào cũng được.', [{ moves: DOI, pace: 'fast' }]),
      ], { headlights: 1 }),
      lesson('co-den', { state: 'keep', top: TOP, keyword: 'Giờ đã có đèn pha' }, [
        after('Bây giờ đã có đúng một mặt có đèn pha. Đặt nó sang trái, làm công thức lần nữa, rồi xoay mặt trên cho khớp.', [{ moves: 'U', pace: 'normal' }, { moves: DOI, pace: 'fast' }, { moves: 'U', pace: 'normal' }]),
      ], 'solved'),
      lesson('on-lai', { state: { undo: DOI }, top: TOP, keyword: '1. Tìm đèn pha, đặt bên trái' }, [
        beat('Nhắc lại bước ba. Tìm mặt có đèn pha, đặt nó sang bên trái. Không có thì làm công thức một lần trước.'),
        beat('Làm công thức đổi góc.', [set({ keyword: '2. Làm công thức đổi góc', strip: DOI })]),
        beat('Rồi xoay mặt trên cho các màu khớp nhau.', [set({ keyword: '3. Xoay mặt trên cho khớp', strip: null })]),
      ]),
      lesson('loi-sai-ben', { state: { undo: `U2 ${DOI}` }, top: TOP, keyword: 'Lỗi hay gặp: đèn pha bên phải' }, [
        after('Lỗi hay gặp: để đèn pha ở bên phải, như thế này. Đèn pha phải nằm bên trái, phía tay trái của bạn.', [{ moves: 'U2', pace: 'normal' }, set({ keyword: 'Đèn pha phải ở bên trái' })]),
      ], { headlights: 1 }),
      lesson('loi-quen-u', { state: { apply: 'U' }, top: TOP, keyword: 'Lỗi hay gặp: quên nước cuối' }, [
        after('Và đừng quên nước cuối cùng: xoay mặt trên cho tới khi các màu khớp nhau.', [{ moves: "U'", pace: 'normal' }]),
      ], 'solved'),
      lesson('tam-dung', { state: 'solved', keyword: 'Xong bước 3' }, [
        after('Bạn hãy tạm dừng video và hoàn thành khối của mình. Sáu mặt, mỗi mặt một màu.', [{ card: 'pause' }]),
      ]),
    ] },

    { id: 'giai-lai', title: 'Giải lại từ đầu', step: 0, scenes: [
      scene('tu-dau', { state: 'example', keyword: 'Khối ở đầu video' }, [
        beat('Bây giờ mình giải lại khối ở đầu video, từ đầu tới cuối, không dừng.'),
        beat('Bước một: xếp lần lượt từng góc trắng bằng bộ bốn.', [{ replay: 'example', step: 1, pace: 'fast' }]),
        beat('Bước hai: Sune. Mỗi lần đều đếm lại ô vàng.', [{ replay: 'example', step: 2, pace: 'normal' }]),
        beat('Bước ba: đặt đèn pha bên trái, rồi đổi góc.', [{ replay: 'example', step: 3, pace: 'normal' }]),
        beat('Xong!', [set({ keyword: 'Đã giải xong', strip: null })]),
      ], 'solved'),
    ] },

    { id: 'ket', title: 'Tóm tắt', step: 0, scenes: [
      scene('ba-chuoi', { state: 'solved', keyword: '3 chuỗi nước' }, [
        beat('Tóm lại, bạn chỉ cần nhớ ba chuỗi nước.'),
        beat('Bộ bốn, cho tầng trắng.', [set({ keyword: 'Bộ bốn → tầng trắng', strip: BON })]),
        beat('Sune, cho mặt vàng.', [set({ keyword: 'Sune → mặt vàng', strip: SUNE })]),
        beat('Và công thức đổi góc, cho bước cuối.', [set({ keyword: 'Đổi góc → về đúng chỗ', strip: DOI })]),
      ]),
      scene('trang-web', { state: 'solved', keyword: WEB }, [
        { say: `Muốn học cách giải nhanh hơn và luyện tập, bạn vào trang ${WEB}. Địa chỉ có trên màn hình.`,
          speak: 'Muốn học cách giải nhanh hơn và luyện tập, bạn vào trang ru bích ri dôn vơ, chấm vơ xeo, chấm áp. Địa chỉ có trên màn hình.' },
        beat('Chúc bạn giải thành công!'),
      ]),
    ] },
  ],
};
