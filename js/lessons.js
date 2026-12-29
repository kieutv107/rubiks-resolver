/* Nội dung bài học cho từng loại khối. Mọi công thức ở đây đều được kiểm
 * bằng mô phỏng: hình minh hoạ = trạng thái đã giải + công thức đảo ngược.
 * mask: tên bộ lọc tô xám các mảnh chưa cần quan tâm (định nghĩa trong app.js).
 * fig: 'mini' (khối 3D nhỏ), 'top' (nhìn từ trên xuống), 'net' (hình trải). */
(function (root) {
  'use strict';
  const FACE_PAD = [
    ['Phải', "R R' R2"], ['Trái', "L L' L2"], ['Trên', "U U' U2"],
    ['Dưới', "D D' D2"], ['Trước', "F F' F2"], ['Sau', "B B' B2"],
  ];
  const CUBE_NOTE = 'Mỗi chữ là một mặt, quay 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó. Thêm dấu \' là quay ngược lại, thêm số 2 là quay nửa vòng. Bấm thử để thấy mặt nào chuyển động.';

  const CORNER_CASES = [
    { name: 'Trắng hướng sang phải', alg: "R U R'", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt phải.' },
    { name: 'Trắng hướng về phía bạn', alg: "F' U' F", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trước.' },
    { name: 'Trắng hướng lên trên', alg: "R U2 R' U' R U R'", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trên. Ba nước đầu lật ô trắng sang bên, phần còn lại là cách thứ nhất.' },
    { name: 'Góc đúng chỗ nhưng bị xoắn', alg: "R U R' U' R U R' U'", desc: 'Góc đã ở tầng dưới nhưng ô trắng chưa quay xuống. Lặp R U R\' U\' hai lần; nếu vẫn chưa được thì làm thêm hai lần nữa.' },
  ];

  const LESSONS = {
    p2: {
      lead: 'Cách giải cho người mới gồm ba bước: xếp tầng trắng, làm vàng mặt trên, rồi đưa các góc tầng trên về đúng chỗ. Bấm vào một trường hợp để xem khối 3D thực hiện từng nước.',
      note: CUBE_NOTE, pad: FACE_PAD,
      steps: [
        {
          color: 3, title: 'Xếp tầng trắng', mask: 'top', fig: 'mini',
          intro: 'Đặt mặt trắng xuống dưới. Chọn một góc trắng làm mốc, rồi tìm góc trắng có màu bên khớp với nó. Xoay tầng trên (U) để góc đó nằm ngay phía trên chỗ trống ở trước-phải. Ô trắng đang hướng về đâu thì dùng cách tương ứng. Xong một góc, xoay cả khối để làm góc kế tiếp.',
          cases: CORNER_CASES,
        },
        {
          color: 0, title: 'Làm vàng mặt trên', mask: 'topSides', fig: 'top',
          intro: 'Giữ mặt trắng ở dưới và nhìn mặt trên: đếm số ô vàng rồi xoay tầng trên (U) cho đến khi giống một trong bảy hình. Hình vẽ nhìn từ trên xuống, các thanh mỏng là ô ở mặt bên. Chỉ cần quan tâm màu vàng.',
          cases: [
            { name: 'Sune', alg: "R U R' U R U2 R'", desc: 'Một ô vàng ở góc trước-trái. Ô vàng của góc trước-phải hướng về phía bạn.' },
            { name: 'Sune ngược', alg: "R U2 R' U' R U' R'", desc: 'Một ô vàng ở góc sau-phải. Ô vàng của góc trước-phải hướng sang phải.' },
            { name: 'Chữ H', alg: 'R2 U2 R U2 R2', desc: 'Không có ô vàng nào ở trên. Hai ô vàng hướng ra trước, hai ô hướng ra sau.' },
            { name: 'Chữ Pi', alg: "R U2 R2 U' R2 U' R2 U2 R", desc: 'Không có ô vàng nào ở trên. Hai ô vàng cùng hướng sang trái, hai ô kia hướng ra trước và ra sau.' },
            { name: 'Đèn pha', alg: "F R U R' U' F'", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại cùng hướng sang trái.' },
            { name: 'Chữ T', alg: "R U R' U' R' F R F'", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại hướng ra trước và ra sau.' },
            { name: 'Đường chéo', alg: "F R U' R' U' R U R' F'", desc: 'Hai ô vàng nằm chéo nhau: sau-trái và trước-phải. Ô vàng của góc trước-trái hướng về phía bạn.' },
          ],
        },
        {
          color: 5, title: 'Đưa các góc tầng trên về đúng chỗ', fig: 'top',
          intro: 'Mặt trên đã vàng. Giờ nhìn bốn mặt bên của tầng trên và tìm mặt có hai ô cùng màu. Nếu cả bốn mặt đều cùng màu thì bỏ qua công thức. Cuối cùng xoay tầng trên (U) cho khớp màu với tầng dưới là xong.',
          cases: [
            { name: 'Đổi hai góc kề nhau', alg: "R U R' F' R U R' U' R' F R2 U' R'", desc: 'Đúng một mặt bên có hai ô cùng màu. Xoay tầng trên để cặp đó nằm bên trái rồi làm công thức.' },
            { name: 'Đổi hai góc chéo nhau', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", desc: 'Không mặt bên nào có hai ô cùng màu. Cầm hướng nào cũng được.' },
          ],
        },
      ],
    },

    p3: {
      lead: 'Cách giải theo tầng cho người mới: làm xong tầng trắng, tới tầng giữa, rồi tầng vàng. Mỗi bước chỉ sửa một nhóm mảnh và giữ nguyên những gì đã xong. Các ô xám trong hình là mảnh chưa cần quan tâm ở bước đó.',
      note: CUBE_NOTE + ' Sáu ô tâm không bao giờ đổi chỗ, nên màu của tâm cho biết màu của cả mặt.', pad: FACE_PAD,
      steps: [
        {
          color: 3, title: 'Chữ thập trắng', mask: 'cross', fig: 'mini',
          intro: 'Đặt tâm trắng xuống dưới. Lần lượt đưa bốn cạnh có màu trắng về quanh tâm trắng, sao cho màu bên của mỗi cạnh trùng với tâm của mặt bên đó. Bước này chủ yếu tự mày mò. Hai trường hợp dưới đây gặp khi cạnh trắng đã nằm ở tầng trên, ngay phía trên chỗ của nó.',
          cases: [
            { name: 'Trắng hướng lên trên', alg: 'F2', desc: 'Cạnh ở trên-trước, màu bên đã trùng với tâm mặt trước. Quay mặt trước nửa vòng.' },
            { name: 'Trắng hướng về phía bạn', alg: "U' R' F R", desc: 'Cạnh ở trên-trước nhưng ô trắng quay ra trước. Công thức đưa nó xuống mà không phá các cạnh trắng đã xong.' },
          ],
        },
        {
          color: 3, title: 'Bốn góc trắng', mask: 'firstLayer', fig: 'mini',
          intro: 'Tìm một góc có màu trắng ở tầng trên. Xoay tầng trên (U) để nó nằm ngay phía trên chỗ của nó, tức là giữa hai tâm trùng với hai màu bên của góc, rồi cầm khối sao cho chỗ đó ở trước-phải. Ô trắng hướng về đâu thì dùng cách tương ứng.',
          cases: CORNER_CASES,
        },
        {
          color: 2, title: 'Bốn cạnh tầng giữa', mask: 'twoLayers', fig: 'mini',
          intro: 'Tìm ở tầng trên một cạnh không có màu vàng. Xoay tầng trên cho màu mặt bên của cạnh trùng với tâm ngay bên dưới, rồi quay mặt đó về phía bạn. Màu ở mặt trên của cạnh cho biết nó cần sang phải hay sang trái. Nếu một cạnh nằm sai ở tầng giữa, làm một trong hai công thức để đẩy nó lên tầng trên trước.',
          cases: [
            { name: 'Đưa cạnh sang phải', alg: "U R U' R' U' F' U F", desc: 'Màu ở mặt trên của cạnh trùng với tâm mặt phải.' },
            { name: 'Đưa cạnh sang trái', alg: "U' L' U L U F U' F'", desc: 'Màu ở mặt trên của cạnh trùng với tâm mặt trái.' },
          ],
        },
        {
          color: 0, title: 'Chữ thập vàng', mask: 'topCross', fig: 'top',
          intro: 'Chỉ nhìn bốn cạnh của mặt trên, chưa cần để ý các góc và màu ở mặt bên. Xoay tầng trên cho giống một trong ba hình.',
          cases: [
            { name: 'Đường thẳng', alg: "F R U R' U' F'", desc: 'Hai cạnh vàng tạo thành đường nằm ngang qua tâm.' },
            { name: 'Chữ L', alg: "F U R U' R' F'", desc: 'Hai cạnh vàng kề nhau, đặt ở phía sau và bên trái.' },
            { name: 'Chỉ có tâm', alg: "F R U R' U' F' U2 F U R U' R' F'", desc: 'Chưa có cạnh vàng nào quay lên. Đây là công thức đường thẳng rồi tới công thức chữ L.' },
          ],
        },
        {
          color: 0, title: 'Khớp màu bốn cạnh vàng', mask: 'topEdges', fig: 'top',
          intro: 'Xoay tầng trên và đếm số cạnh có màu bên trùng với tâm. Luôn có cách xoay để được ít nhất hai cạnh trùng. Nếu hai cạnh đó kề nhau, đặt chúng ở phía sau và bên phải rồi làm công thức. Nếu chúng đối nhau, làm công thức một lần từ hướng bất kỳ rồi xét lại.',
          cases: [
            { name: 'Đổi cạnh trước và cạnh trái', alg: "R U R' U R U2 R' U", desc: 'Cạnh sau và cạnh phải đã trùng màu với tâm. Hai cạnh còn lại đổi chỗ cho nhau.' },
          ],
        },
        {
          color: 5, title: 'Đưa bốn góc vàng về đúng chỗ', fig: 'top',
          intro: 'Một góc là đúng chỗ khi ba màu của nó trùng với ba tâm quanh nó, dù có thể còn bị xoay. Tìm một góc đúng chỗ, cầm khối để nó ở trước-phải rồi làm công thức; làm thêm lần nữa nếu ba góc kia vẫn chưa đúng. Nếu chưa có góc nào đúng chỗ, làm công thức một lần rồi tìm lại.',
          cases: [
            { name: 'Xoay vòng ba góc', alg: "U R U' L' U R' U' L", desc: 'Góc trước-phải đứng yên, ba góc còn lại đổi chỗ theo vòng.' },
          ],
        },
        {
          color: 0, title: 'Xoay các góc vàng', fig: 'top',
          intro: 'Giữ nguyên cách cầm suốt bước này. Với góc ở trước-phải, lặp R\' D\' R D cho đến khi ô vàng quay lên trên: 2 hoặc 4 lần. Sau đó chỉ xoay tầng trên (U) để đưa góc chưa xong kế tiếp về trước-phải và lặp lại. Giữa chừng hai tầng dưới trông rối, nhưng khi góc cuối cùng xong thì chúng trở lại như cũ. Cuối cùng xoay U cho khớp.',
          cases: [
            { name: 'Ví dụ: hai góc bên phải', alg: "R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'", desc: 'Góc trước-phải cần 2 lần R\' D\' R D. Xoay U để đưa góc sau-phải tới, lần này cần 4 lần. Rồi U\' để khớp lại.' },
          ],
        },
      ],
    },

    p4: {
      lead: 'Khối 4×4 không có tâm cố định và mỗi cạnh gồm hai mảnh. Cách giải là rút gọn nó về một khối 3×3: gom 4 ô tâm của từng mặt, ghép 24 mảnh cạnh thành 12 cặp, rồi giải như 3×3. Đôi khi gặp parity, tình huống không có trên 3×3.',
      note: CUBE_NOTE + ' Trên 4×4 có thêm hai kiểu: Rw là quay hai lớp bên phải cùng lúc, 2R là chỉ quay lớp bên trong.',
      pad: FACE_PAD.concat([
        ['Hai lớp phải', "Rw Rw' Rw2"], ['Hai lớp trên', "Uw Uw' Uw2"],
        ['Lớp trong phải', "2R 2R' 2R2"], ['Lớp trong trên', "2U 2U' 2U2"],
      ]),
      steps: [
        {
          color: 3, title: 'Gom tâm', mask: 'centers', fig: 'mini',
          intro: 'Gom 4 ô tâm cùng màu về từng mặt. Vì không có tâm cố định, bạn phải tự giữ đúng bảng màu: trắng đối vàng, xanh lá đối xanh dương, cam đối đỏ; khi vàng ở trên và xanh lá ở trước thì cam ở bên phải. Làm hai mặt đối nhau trước, rồi tới bốn mặt bên. Bốn mặt đầu khá tự do. Với hai mặt cuối, đặt chúng ở trên và ở trước rồi dùng hai công thức sau; chúng chỉ đổi ô giữa hai mặt này.',
          cases: [
            { name: 'Đổi hai thanh', alg: "Rw U2 Rw'", desc: 'Thanh sai của mặt trên nằm ở cột trái, thanh sai của mặt trước nằm ở cột phải.' },
            { name: 'Đổi một ô', alg: "Rw U Rw' U Rw U2 Rw'", desc: 'Mặt trên sai ô tâm gần bạn bên phải, mặt trước sai ô tâm phía trên bên phải.' },
          ],
        },
        {
          color: 2, title: 'Ghép cạnh', mask: 'noCorners', fig: 'net',
          intro: 'Tìm hai mảnh cạnh có cùng cặp màu. Chỉ dùng các lớp ngoài để đưa hai cạnh chứa chúng về trước-trái và trước-phải, sao cho hai mảnh cùng màu nằm ngang hàng nhau. Công thức dưới đây ghép chúng lại mà không làm hỏng tâm và những cạnh đã ghép, nên dùng được từ cặp đầu tới cặp cuối.',
          cases: [
            { name: 'Ghép hai cạnh', alg: "Uw' R U R' F R' F' R Uw", desc: 'Hai cạnh ở trước-trái và trước-phải mỗi bên có một mảnh của bên kia. Sau công thức cả hai cạnh đều liền màu.' },
          ],
        },
        {
          color: 5, title: 'Giải như 3×3', fig: 'mini',
          intro: 'Từ đây coi mỗi cụm 4 ô tâm là một tâm, mỗi cặp cạnh là một cạnh, và chỉ xoay các lớp ngoài. Làm đúng bảy bước ở phần 3×3. Nếu tới tầng vàng mà gặp hình không có trong bài 3×3 thì đó là parity ở bước kế.',
          cases: [],
        },
        {
          color: 4, title: 'Sửa parity', fig: 'top',
          intro: 'Parity xuất hiện ở khoảng một nửa số lần giải, do cách các mảnh cạnh được ghép. Có hai loại, mỗi loại một công thức. Cả hai giữ nguyên tâm và các cặp cạnh.',
          cases: [
            { name: 'Một cạnh bị lật', alg: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", desc: 'Ở bước chữ thập vàng mà số cạnh vàng quay lên là 1 hoặc 3. Đặt cạnh bị lật ở phía trước rồi làm công thức.' },
            { name: 'Hai cạnh đổi chỗ', alg: '2R2 U2 2R2 Uw2 2R2 2U2', desc: 'Ở cuối mà chỉ còn đúng hai cạnh hoặc hai góc sai chỗ. Công thức đổi cạnh trước với cạnh sau của tầng trên; sau đó giải tiếp như 3×3.' },
          ],
        },
      ],
    },

    sk: {
      lead: 'Skewb xoay quanh các góc thay vì các mặt: mỗi nước quay nửa khối quanh một góc. Khối chỉ có 8 góc và 6 tâm. Cách giải: xếp lớp trắng, xoay các góc tầng trên, rồi xếp các tâm.',
      note: 'Ký hiệu chuẩn dùng bốn góc. Chữ đứng một mình là quay 120° theo chiều kim đồng hồ khi nhìn thẳng vào góc đó, dấu \' là quay ngược lại. Góc trên-trước-phải không bao giờ di chuyển, nên cứ cầm khối cố định và làm theo.',
      pad: [
        ['R: dưới-phải-sau', "R R'"], ['L: dưới-trái-trước', "L L'"],
        ['U: trên-trái-sau', "U U'"], ['B: dưới-trái-sau', "B B'"],
      ],
      steps: [
        {
          color: 3, title: 'Xếp lớp trắng', mask: 'skLayer', fig: 'mini',
          intro: 'Xếp tâm trắng và bốn góc trắng thành một lớp, sao cho hai góc kề nhau có màu bên giống nhau. Bước này tự mày mò là chính: mỗi nước chỉ di chuyển 4 góc và 3 tâm nên dễ quan sát. Ví dụ dưới đây đưa góc trắng cuối cùng vào chỗ mà không phá ba góc đã xong.',
          cases: [
            { name: 'Đưa góc trắng cuối vào chỗ', alg: "R U' R'", desc: 'Chỗ trống ở dưới-trước-phải. Góc trắng đang ở trên-trước-trái, ô trắng hướng về phía bạn.' },
          ],
        },
        {
          color: 0, title: 'Xoay các góc tầng trên', mask: 'skCorners', fig: 'net',
          intro: 'Giữ lớp trắng ở dưới. Bốn góc tầng trên luôn tự đúng chỗ, chỉ có thể bị xoay. Xoay cả khối quanh trục dọc cho đến khi giống một trong hai hình: hai góc chéo nhau đã có vàng ở trên, hai góc kia bị xoay. Nếu không góc nào có vàng ở trên, làm công thức thứ nhất một hoặc hai lần cho tới khi có hai góc vàng, rồi nhận dạng lại.',
          cases: [
            { name: 'Hai góc xoay, kiểu 1', alg: "B' L' U B R' L' R'", desc: 'Ô vàng của góc sau-phải hướng sang phải, của góc trước-trái hướng về phía bạn.' },
            { name: 'Hai góc xoay, kiểu 2', alg: "U R L' U' R L R", desc: 'Ô vàng của góc sau-phải hướng ra sau, của góc trước-trái hướng sang trái.' },
          ],
        },
        {
          color: 5, title: 'Xếp các tâm', fig: 'net',
          intro: 'Các góc đã xong, chỉ còn các tâm. Những công thức này chỉ đổi chỗ tâm, không động tới góc. Trước hết đưa tâm vàng lên trên. Sau đó xoay cả khối quanh trục dọc để nhận ra một trong bốn hình còn lại.',
          cases: [
            { name: 'Tâm vàng ở mặt bên', mask: 'skYellow', alg: "U' R' U R L' B' U B", desc: 'Xoay cả khối để tâm vàng quay về phía bạn. Sau công thức tâm vàng lên trên; các tâm bên có thể đổi chỗ.' },
            { name: 'Ba tâm đổi vòng, chiều 1', alg: "R U R' U' L B R' B'", desc: 'Tâm bên trái đã đúng. Tâm mặt trước đang mang màu của mặt phải.' },
            { name: 'Ba tâm đổi vòng, chiều 2', alg: "U' R U B' U' B L R'", desc: 'Tâm bên trái đã đúng. Tâm mặt trước đang mang màu của mặt sau.' },
            { name: 'Đổi hai cặp kề nhau', alg: "R L R L B R' B' L' R", desc: 'Tâm trước đổi với tâm phải, tâm sau đổi với tâm trái.' },
            { name: 'Đổi hai cặp đối nhau', alg: "R L' B R' U' B U' B", desc: 'Tâm trước đổi với tâm sau, tâm phải đổi với tâm trái.' },
          ],
        },
      ],
    },
  };

  /* 2×2 có hai phương pháp: cách theo tầng cho người mới và Ortega để giải nhanh. */
  LESSONS.p2.methods = [
    { name: 'Cho người mới', lead: LESSONS.p2.lead, steps: LESSONS.p2.steps },
    {
      name: 'Ortega (giải nhanh)',
      lead: 'Ortega là phương pháp phổ biến để giải nhanh 2×2: ba bước, mỗi bước nhìn một lần rồi làm một công thức. Khác với cách cho người mới, bước đầu chỉ cần một mặt cùng màu chứ chưa cần đúng tầng; cả hai tầng được xếp về đúng chỗ cùng lúc ở bước cuối. Cần thuộc 7 công thức làm vàng mặt trên và 6 công thức xếp hai tầng.',
      steps: [
        {
          color: 3, title: 'Làm một mặt', mask: 'bottomFace', fig: 'mini',
          intro: 'Chọn màu nào đang dễ nhất, không nhất thiết là trắng, rồi đưa 4 ô màu đó về cùng một mặt. Không cần để ý màu bên của các góc, nên bước này thường chỉ mất 3 đến 5 nước; người chơi nhanh tính xong cả bước ngay lúc quan sát khối. Xong thì đặt mặt đó xuống dưới. Ba cách đưa góc cuối cùng vào vẫn giống cách cho người mới.',
          cases: CORNER_CASES.slice(0, 3),
        },
        {
          color: 0, title: 'Làm vàng mặt trên', mask: 'topSides', fig: 'top',
          intro: 'Giống bước 2 của cách cho người mới: xoay tầng trên (U) cho khớp một trong bảy hình rồi làm công thức. Điểm khác là phải thuộc cả bảy để nhận ra ngay, vì các công thức này không làm hỏng mặt dưới dù tầng dưới chưa đúng chỗ.',
          cases: LESSONS.p2.steps[1].cases,
        },
        {
          color: 5, title: 'Xếp cả hai tầng cùng lúc', fig: 'net',
          intro: 'Nhìn bốn mặt bên của từng tầng và tìm “thanh”: hai ô cạnh nhau cùng màu. Tầng có đúng một thanh cần đổi hai góc kề nhau; tầng không có thanh nào cần đổi hai góc chéo; tầng có đủ bốn thanh là đã xong. Xoay U và D để đặt các thanh như mô tả rồi làm công thức. Nếu chỉ tầng dưới sai, lật ngược khối để nó thành tầng trên. Cuối cùng xoay U cho hai tầng khớp màu.',
          cases: [
            { name: 'Trên chéo, dưới chéo', alg: 'R2 F2 R2', desc: 'Cả hai tầng đều không có thanh nào. Cầm hướng nào cũng được.' },
            { name: 'Trên kề, dưới kề', alg: "R2 U' B2 U2 R2 U' R2", desc: 'Mỗi tầng có một thanh. Đặt cả hai thanh quay về phía bạn.' },
            { name: 'Trên kề, dưới chéo', alg: "R U' R F2 R' U R'", desc: 'Tầng trên có một thanh, đặt nó quay về phía bạn. Tầng dưới không có thanh nào.' },
            { name: 'Trên chéo, dưới kề', alg: "R' D R' F2 R D' R", desc: 'Tầng dưới có một thanh, đặt nó quay về phía bạn. Tầng trên không có thanh nào.' },
            { name: 'Chỉ tầng trên, hai góc kề', alg: "R U R' F' R U R' U' R' F R2 U' R'", desc: 'Tầng dưới đã xong. Tầng trên có một thanh, đặt nó ở bên trái.' },
            { name: 'Chỉ tầng trên, hai góc chéo', alg: "R U' R' U' F2 U' R U R' D R2", desc: 'Tầng dưới đã xong. Tầng trên không có thanh nào.' },
          ],
        },
      ],
    },
  ];

  /* 3×3 có hai phương pháp: cách theo tầng cho người mới và CFOP để giải nhanh.
   * Đây là CFOP nhập môn: F2L theo trực giác, OLL và PLL mỗi phần chia làm hai lượt.
   * Mọi công thức chỉ dùng nước quay mặt, không cần M hay xoay cả khối. */
  LESSONS.p3.methods = [
    { name: 'Cho người mới', lead: LESSONS.p3.lead, steps: LESSONS.p3.steps },
    {
      name: 'CFOP (giải nhanh)',
      lead: 'CFOP là phương pháp giải nhanh 3×3 phổ biến nhất, gồm bốn phần: chữ thập (Cross), hai tầng đầu (F2L), làm vàng mặt trên (OLL) và hoán vị tầng trên (PLL). Khác biệt lớn nhất so với cách cho người mới là F2L: góc trắng và cạnh tầng giữa được ghép thành cặp rồi đưa vào cùng lúc. Bài này dạy bản nhập môn: OLL và PLL mỗi phần chia làm hai lượt, nên chỉ cần thuộc 10 công thức OLL và 6 công thức PLL thay vì 57 và 21 của bản đầy đủ.',
      steps: [
        {
          color: 3, title: 'Chữ thập trắng (Cross)', mask: 'cross', fig: 'mini',
          intro: 'Vẫn là chữ thập trắng như cách cho người mới, nhưng làm thẳng ở mặt dưới: giữ tâm trắng ở dưới suốt lúc giải để không phải lật khối. Trước khi xoay, quan sát cả bốn cạnh trắng và tính trước đường đi; chữ thập nào cũng làm được trong tối đa 8 nước. Bước này không có công thức. Hai trường hợp dưới đây chỉ để nhắc lại cách đưa một cạnh từ tầng trên xuống.',
          cases: LESSONS.p3.steps[0].cases,
        },
        {
          color: 2, title: 'Hai tầng đầu (F2L)', mask: 'twoLayers', fig: 'mini',
          intro: 'Mỗi góc trắng đi cùng một cạnh tầng giữa có chung hai màu bên; hai mảnh đó làm thành một cặp, và có bốn cặp cho bốn chỗ trống. Tìm một cặp ở tầng trên, cầm khối sao cho chỗ của nó ở trước-phải, xoay tầng trên (U) cho giống một trong các hình rồi làm công thức. Trong hình, chỗ trống thuộc về màu xanh lá và cam; các ô xám là tầng trên, chưa cần quan tâm. Nếu góc hoặc cạnh đang kẹt ở một chỗ sai, cầm khối để chỗ đó ở trước-phải rồi làm R U R\' để đẩy nó lên tầng trên. Khi đã quen, hãy tự ghép cặp bằng trực giác thay vì nhớ công thức.',
          cases: [
            { name: 'Cặp đã ghép, nằm bên phải', alg: "U R U' R'", desc: 'Góc và cạnh dính nhau thành một khối ở bên phải tầng trên, ô trắng của góc hướng về phía bạn.' },
            { name: 'Cặp đã ghép, nằm phía trước', alg: "U' F' U F", desc: 'Góc và cạnh dính nhau thành một khối ở phía trước tầng trên, ô trắng của góc hướng sang phải.' },
            { name: 'Tách rời, trắng hướng sang phải', alg: "R U R'", desc: 'Góc ở trên chỗ trống, ô trắng hướng sang phải. Cạnh ở phía sau tầng trên, ô ở mặt trên của nó trùng màu với tâm mặt trước.' },
            { name: 'Tách rời, trắng hướng về phía bạn', alg: "F' U' F", desc: 'Góc ở trên chỗ trống, ô trắng hướng về phía bạn. Cạnh ở bên trái tầng trên, ô ở mặt trên của nó trùng màu với tâm mặt phải.' },
            { name: 'Trắng hướng lên, cạnh bên phải', alg: "R U2 R' U' R U R'", desc: 'Góc ở trên chỗ trống, ô trắng hướng lên trên. Cạnh nằm sát góc ở bên phải, ô ở mặt bên trùng màu với tâm mặt phải.' },
            { name: 'Trắng hướng lên, cạnh phía trước', alg: "F' U2 F U F' U' F", desc: 'Góc ở trên chỗ trống, ô trắng hướng lên trên. Cạnh nằm sát góc ở phía trước, ô ở mặt bên trùng màu với tâm mặt trước.' },
            { name: 'Trắng hướng lên, cạnh đã vào chỗ', alg: "R U R' U' R U R' U' R U R'", desc: 'Cạnh đã nằm đúng ở tầng giữa, góc ở ngay phía trên với ô trắng hướng lên. Lặp R U R\' U\' ba lần, bỏ nước U\' cuối.' },
            { name: 'Góc đã vào chỗ, cạnh phía trước', alg: "U R U' R' U' F' U F", desc: 'Góc trắng đã đúng. Cạnh ở phía trước tầng trên, ô ở mặt bên trùng màu với tâm mặt trước. Đây là công thức tầng giữa của cách cho người mới.' },
            { name: 'Góc đã vào chỗ, cạnh bên phải', alg: "U' F' U F U R U' R'", desc: 'Góc trắng đã đúng. Cạnh ở bên phải tầng trên, ô ở mặt bên trùng màu với tâm mặt phải.' },
          ],
        },
        {
          color: 0, title: 'OLL lượt 1: chữ thập vàng', mask: 'topCross', fig: 'top',
          intro: 'OLL làm cho cả mặt trên thành màu vàng, chưa cần đúng chỗ. Bản nhập môn chia làm hai lượt. Lượt đầu chỉ nhìn bốn cạnh của mặt trên và dùng ba công thức chữ thập vàng đã biết. Nếu chữ thập vàng đã có sẵn thì bỏ qua lượt này.',
          cases: LESSONS.p3.steps[3].cases,
        },
        {
          color: 0, title: 'OLL lượt 2: làm vàng bốn góc', mask: 'topSides', fig: 'top',
          intro: 'Chữ thập vàng đã xong, giờ đếm số góc có ô vàng ở mặt trên rồi xoay tầng trên (U) cho giống một trong bảy hình. Hình vẽ nhìn từ trên xuống, các thanh mỏng là ô ở mặt bên. Chỉ cần quan tâm màu vàng. Mỗi hình một công thức, làm xong là cả mặt trên vàng.',
          cases: [
            { name: 'Sune', alg: "R U R' U R U2 R'", desc: 'Một góc vàng ở trước-trái. Ô vàng của góc trước-phải hướng về phía bạn.' },
            { name: 'Sune ngược', alg: "R U2 R' U' R U' R'", desc: 'Một góc vàng ở sau-phải. Ô vàng của góc trước-phải hướng sang phải.' },
            { name: 'Chữ H', alg: "R U R' U R U' R' U R U2 R'", desc: 'Không có góc vàng nào ở trên. Hai ô vàng hướng sang trái, hai ô hướng sang phải.' },
            { name: 'Chữ Pi', alg: "R U2 R2 U' R2 U' R2 U2 R", desc: 'Không có góc vàng nào ở trên. Hai ô vàng cùng hướng sang trái, hai ô kia hướng ra trước và ra sau.' },
            { name: 'Đèn pha', alg: "R2 D R' U2 R D' R' U2 R'", desc: 'Hai góc vàng nằm phía sau. Hai ô vàng còn lại cùng hướng về phía bạn.' },
            { name: 'Chữ T', alg: "L F R' F' L' F R F'", desc: 'Hai góc vàng nằm bên phải. Hai ô vàng còn lại hướng ra trước và ra sau.' },
            { name: 'Đường chéo', alg: "F R' F' L F R F' L'", desc: 'Hai góc vàng nằm chéo nhau: sau-trái và trước-phải. Ô vàng của góc trước-trái hướng về phía bạn, của góc sau-phải hướng sang phải.' },
          ],
        },
        {
          color: 5, title: 'PLL lượt 1: đưa bốn góc về đúng chỗ', mask: 'topCorners', fig: 'top',
          intro: 'PLL đổi chỗ các mảnh tầng trên mà vẫn giữ mặt vàng. Lượt đầu chỉ nhìn các góc: tìm mặt bên có hai ô góc cùng màu, gọi là “đèn pha”. Nếu cả bốn mặt bên đều có đèn pha thì các góc đã xong, bỏ qua lượt này. Hai công thức dưới đây cũng làm đổi chỗ vài cạnh; không sao, vì các cạnh được sửa ở lượt sau.',
          cases: [
            { name: 'Đổi hai góc kề nhau', alg: "R U R' F' R U R' U' R' F R2 U' R'", desc: 'Đúng một mặt bên có đèn pha. Xoay tầng trên để đèn pha nằm bên trái rồi làm công thức.' },
            { name: 'Đổi hai góc chéo nhau', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", desc: 'Không mặt bên nào có đèn pha. Cầm hướng nào cũng được.' },
          ],
        },
        {
          color: 5, title: 'PLL lượt 2: đưa bốn cạnh về đúng chỗ', fig: 'top',
          intro: 'Xoay tầng trên (U) cho bốn góc khớp màu với tầng dưới, rồi nhìn bốn cạnh. Nếu có một mặt bên đã liền màu thì ba cạnh còn lại đổi chỗ theo vòng: đặt mặt đã xong ra phía sau và xem cạnh phía trước mang màu của mặt nào. Nếu không mặt nào liền màu thì các cạnh đổi chỗ theo hai cặp. Làm xong công thức là khối được giải.',
          cases: [
            { name: 'Ba cạnh đổi vòng, chiều 1', alg: "R U' R U R U R U' R' U' R2", desc: 'Mặt sau đã liền màu. Cạnh phía trước mang màu của mặt phải.' },
            { name: 'Ba cạnh đổi vòng, chiều 2', alg: "R2 U R U R' U' R' U' R' U R'", desc: 'Mặt sau đã liền màu. Cạnh phía trước mang màu của mặt trái.' },
            { name: 'Đổi hai cặp đối nhau', alg: 'R2 U2 R U2 R2 U2 R2 U2 R U2 R2', desc: 'Cạnh trước đổi với cạnh sau, cạnh trái đổi với cạnh phải: mỗi cạnh mang màu của mặt đối diện.' },
            { name: 'Đổi hai cặp kề nhau', alg: "R' U' R U' R U R U' R' U R U R2 U' R' U2", desc: 'Cạnh trước đổi với cạnh trái, cạnh sau đổi với cạnh phải. Cạnh phía trước mang màu của mặt trái.' },
          ],
        },
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS;
  else root.LESSONS = LESSONS;
})(typeof window !== 'undefined' ? window : globalThis);
