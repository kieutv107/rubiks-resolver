/* Nội dung bài học cho từng loại khối. Mọi công thức ở đây đều được kiểm
 * bằng mô phỏng: hình minh hoạ = trạng thái đã giải + công thức đảo ngược.
 * mask: tên bộ lọc tô xám các mảnh chưa cần quan tâm (định nghĩa trong app.js).
 * fig: 'mini' (khối 3D nhỏ), 'top' (nhìn từ trên xuống), 'net' (hình trải).
 * alg: dấu ngoặc gom các nước thành cụm dễ nhớ, "(...)×2" là lặp cụm hai lần.
 * intro: một đoạn văn, hoặc danh sách [nhãn, nội dung] để chia thành từng dòng.
 * blocks: các cụm nước có tên, dùng lại trong nhiều công thức.
 * terms: bảng giải thích từ ngữ.
 * groups + case.group: chia các trường hợp thành nhóm, mỗi nhóm có một câu gợi ý nhận dạng.
 * arrows: vẽ mũi tên cho 'corner', 'edge' hoặc 'all' trên hình nhìn từ trên. */
(function (root) {
  'use strict';
  const FACE_PAD = [
    ['Phải', "R R' R2"], ['Trái', "L L' L2"], ['Trên', "U U' U2"],
    ['Dưới', "D D' D2"], ['Trước', "F F' F2"], ['Sau', "B B' B2"],
  ];
  const CUBE_NOTE = 'Mỗi chữ là một mặt, quay 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó. Thêm dấu \' là quay ngược lại, thêm số 2 là quay nửa vòng. Bấm thử để thấy mặt nào chuyển động.';

  const T_GOC = ['Góc', 'Mảnh có ba màu, nằm ở góc của khối.'];
  const T_TANG = ['Tầng', 'Một lớp nằm ngang của khối: tầng dưới, tầng giữa (nếu có) và tầng trên.'];
  const T_MAUBEN = ['Màu bên', 'Các màu còn lại của một mảnh, ngoài màu trắng hoặc vàng.'];
  const T_VITRI = ['Trước-phải', 'Cách gọi vị trí: “trước-phải” là chỗ nằm giữa mặt trước và mặt phải. “Sau-trái”, “trên-trước” cũng đọc như vậy.'];
  const T_DENPHA = ['Đèn pha', 'Hai ô góc cùng màu nằm trên cùng một mặt bên của một tầng.'];
  const TERMS_2 = [
    T_GOC, T_TANG, T_MAUBEN,
    ['Chỗ của một góc', 'Vị trí mà góc đó phải nằm khi khối đã giải. Khối 2×2 không có tâm, nên chỗ của một góc được xác định theo các góc đã xếp xong bên cạnh nó.'],
    T_VITRI, T_DENPHA,
  ];
  const TERMS_3 = [
    ['Tâm', 'Ô ở giữa mỗi mặt, chỉ có một màu. Tâm không bao giờ đổi chỗ, nên nó cho biết màu của cả mặt.'],
    ['Cạnh', 'Mảnh có hai màu, nằm giữa hai góc.'],
    T_GOC, T_TANG, T_MAUBEN,
    ['Chỗ của một mảnh', 'Vị trí mà mảnh đó phải nằm khi khối đã giải: giữa các tâm cùng màu với nó. “Chỗ trống” là chỗ chưa có đúng mảnh.'],
    T_VITRI, T_DENPHA,
  ];

  const B_BON = { name: 'Bộ bốn phải', alg: "R U R' U'", desc: 'Bốn nước hay gặp nhất. Lặp sáu lần thì khối trở lại như cũ. Tập cho tới khi tay tự làm mà không cần nghĩ.' };
  const B_CHEN_P = { name: 'Bộ chèn phải', alg: "U R U' R'", desc: 'Đẩy mảnh ở tầng trên ra xa, mở chỗ trước-phải bằng R, kéo mảnh về rồi đóng lại bằng R\'. Dùng để đưa một cặp vào chỗ trước-phải.' };
  const B_CHEN_T = { name: 'Bộ chèn trước', alg: "U' F' U F", desc: 'Hình soi gương của bộ chèn phải, mở chỗ trước-phải bằng mặt trước thay vì mặt phải.' };
  const B_BUA = { name: 'Búa tạ', alg: "R' F R F'", desc: 'Bốn nước chỉ dùng mặt phải và mặt trước. Thường đứng ở cuối công thức, ngay sau bộ bốn phải.' };
  const B_SUNE = { group: 0, name: 'Sune', alg: "R U R' U R U2 R'", desc: 'Mặt phải lên xuống ba lần, xen giữa là U, U rồi U2. Vừa là một trường hợp làm vàng mặt trên, vừa là một cụm nằm trong công thức khác.' };

  const CORNER_CASES = [
    { name: 'Trắng hướng sang phải', alg: "R U R'", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt phải.' },
    { name: 'Trắng hướng về phía bạn', alg: "F' U' F", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trước.' },
    { name: 'Trắng hướng lên trên', alg: "(R U2 R') U' (R U R')", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trên. Cụm đầu lật ô trắng sang bên, cụm cuối là cách thứ nhất.' },
    { name: 'Góc đúng chỗ nhưng bị xoắn', alg: "(R U R' U')×2", desc: 'Góc đã ở tầng dưới nhưng ô trắng chưa quay xuống. Làm bộ bốn phải hai lần; nếu vẫn chưa được thì làm thêm hai lần nữa.' },
  ];
  const EJECT_CORNER = 'Không còn góc trắng nào ở tầng trên nghĩa là có góc đang nằm sai chỗ ở tầng dưới. Cầm khối để góc đó ở trước-phải, làm R U R\' để đẩy nó lên tầng trên, rồi làm như thường.';
  const OLL_GROUPS = [
    { name: 'Một góc vàng ở trên', cue: 'Đặt góc vàng như trong hình, rồi nhìn ô vàng của góc trước-phải: hướng về phía bạn hay hướng sang phải.' },
    { name: 'Không có góc vàng nào ở trên', cue: 'Bốn ô vàng đều nằm ở mặt bên. Chúng chia thành hai cặp nhìn về hai phía đối nhau, hay một cặp và hai ô lẻ?' },
    { name: 'Hai góc vàng ở trên', cue: 'Hai góc vàng nằm cùng một bên hay chéo nhau? Sau đó nhìn hai ô vàng còn lại hướng về đâu.' },
  ];
  const TOP_NOTE = 'Hình vẽ nhìn từ trên xuống; các dải mỏng quanh hình là ô ở mặt bên. Chỉ cần quan tâm màu vàng.';

  const LESSONS = {
    p2: {
      lead: 'Cách giải cho người mới gồm ba bước: xếp tầng trắng, làm vàng mặt trên, rồi đưa các góc tầng trên về đúng chỗ. Bấm vào một trường hợp để xem khối 3D thực hiện từng nước.',
      note: CUBE_NOTE, pad: FACE_PAD, terms: TERMS_2, blocks: [B_BON, B_BUA, B_SUNE],
      steps: [
        {
          color: 3, title: 'Xếp tầng trắng', mask: 'top', fig: 'mini',
          intro: [
            ['Mục tiêu', 'Bốn góc trắng nằm ở tầng dưới, ô trắng quay xuống, và hai góc cạnh nhau có màu bên giống nhau.'],
            ['Tìm', 'Đặt mặt trắng xuống dưới và chọn một góc trắng làm mốc. Tìm ở tầng trên một góc trắng có màu bên khớp với góc mốc.'],
            ['Đặt', 'Xoay tầng trên (U) để góc đó nằm ngay trên chỗ của nó, rồi cầm khối sao cho chỗ đó ở trước-phải.'],
            ['Làm', 'Ô trắng hướng về đâu thì dùng cách tương ứng. Xong một góc, xoay cả khối để làm góc kế tiếp.'],
            ['Nếu không giống hình nào', EJECT_CORNER],
            ['Xong khi', 'Mặt dưới toàn trắng và mỗi mặt bên của tầng dưới có hai ô cùng màu.'],
          ],
          cases: CORNER_CASES,
        },
        {
          color: 0, title: 'Làm vàng mặt trên', mask: 'topSides', fig: 'top', groups: OLL_GROUPS,
          intro: [
            ['Mục tiêu', 'Cả bốn ô của mặt trên thành màu vàng. Các góc chưa cần đúng chỗ.'],
            ['Tìm', 'Giữ mặt trắng ở dưới và đếm số ô vàng ở mặt trên: một, không hoặc hai.'],
            ['Đặt', 'Xoay tầng trên (U) cho đến khi giống một trong bảy hình. ' + TOP_NOTE],
            ['Xong khi', 'Mặt trên toàn vàng. Nếu đã vàng sẵn thì bỏ qua bước này.'],
          ],
          cases: [
            { group: 0, name: 'Sune', alg: "(R U R') U (R U2 R')", desc: 'Một ô vàng ở góc trước-trái. Ô vàng của góc trước-phải hướng về phía bạn.' },
            { group: 0, name: 'Sune ngược', alg: "(R U2 R') U' (R U' R')", desc: 'Một ô vàng ở góc sau-phải. Ô vàng của góc trước-phải hướng sang phải.' },
            { group: 1, name: 'Chữ H', alg: 'R2 U2 R U2 R2', desc: 'Không có ô vàng nào ở trên. Hai ô vàng hướng ra trước, hai ô hướng ra sau.' },
            { group: 1, name: 'Chữ Pi', alg: "R U2 (R2 U' R2 U') R2 U2 R", desc: 'Không có ô vàng nào ở trên. Hai ô vàng cùng hướng sang trái, hai ô kia hướng ra trước và ra sau.' },
            { group: 2, name: 'Chữ U', alg: "F (R U R' U') F'", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại cùng hướng sang trái. Công thức là F, bộ bốn phải, rồi F\'.' },
            { group: 2, name: 'Chữ T', alg: "(R U R' U') (R' F R F')", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại hướng ra trước và ra sau. Công thức là bộ bốn phải rồi búa tạ.' },
            { group: 2, name: 'Đường chéo', alg: "F (R U' R' U') (R U R') F'", desc: 'Hai ô vàng nằm chéo nhau: sau-trái và trước-phải. Ô vàng của góc trước-trái hướng về phía bạn.' },
          ],
        },
        {
          color: 5, title: 'Đưa các góc tầng trên về đúng chỗ', fig: 'top', arrows: 'all',
          intro: [
            ['Mục tiêu', 'Bốn góc tầng trên về đúng chỗ. Xong bước này là khối được giải.'],
            ['Tìm', 'Nhìn bốn mặt bên của tầng trên và tìm đèn pha: hai ô cùng màu trên cùng một mặt.'],
            ['Làm', 'Đúng một mặt có đèn pha thì dùng công thức thứ nhất. Không mặt nào có thì dùng công thức thứ hai.'],
            ['Xong khi', 'Cả bốn mặt bên đều có đèn pha; nếu đã như vậy từ đầu thì bỏ qua công thức. Cuối cùng xoay tầng trên (U) cho khớp màu với tầng dưới.'],
          ],
          cases: [
            { name: 'Đổi hai góc kề nhau', alg: "(R U R') F' (R U R' U') R' F R2 U' R'", desc: 'Đúng một mặt bên có đèn pha. Xoay tầng trên để đèn pha nằm bên trái rồi làm công thức.' },
            { name: 'Đổi hai góc chéo nhau', alg: "F (R U' R' U') (R U R') F' (R U R' U') (R' F R F')", desc: 'Không mặt bên nào có đèn pha. Cầm hướng nào cũng được. Công thức này là “Đường chéo” rồi tới “Chữ T” của bước 2.' },
          ],
        },
      ],
    },

    p3: {
      lead: 'Cách giải theo tầng cho người mới: làm xong tầng trắng, tới tầng giữa, rồi tầng vàng. Mỗi bước chỉ sửa một nhóm mảnh và giữ nguyên những gì đã xong. Các ô xám trong hình là mảnh chưa cần quan tâm ở bước đó.',
      note: CUBE_NOTE + ' Sáu ô tâm không bao giờ đổi chỗ, nên màu của tâm cho biết màu của cả mặt.', pad: FACE_PAD,
      terms: TERMS_3, blocks: [B_BON, B_CHEN_P, B_CHEN_T, B_BUA, B_SUNE],
      steps: [
        {
          color: 3, title: 'Chữ thập trắng', mask: 'cross', fig: 'mini',
          intro: [
            ['Mục tiêu', 'Bốn cạnh trắng nằm quanh tâm trắng ở mặt dưới, và màu bên của mỗi cạnh trùng với tâm của mặt bên đó.'],
            ['Làm', 'Đặt tâm trắng xuống dưới và làm từng cạnh một. Bước này chủ yếu tự mày mò. Cách dễ nhất là đưa cạnh trắng lên tầng trên trước, rồi dùng một trong hai trường hợp dưới đây.'],
            ['Đặt', 'Xoay tầng trên (U) cho đến khi cạnh trắng nằm ở trên-trước, ngay phía trên chỗ của nó: màu còn lại của cạnh trùng với tâm mặt trước.'],
            ['Nếu cạnh trắng không ở tầng trên', 'Quay mặt bên đang chứa nó cho đến khi cạnh lên tầng trên, xoay U để cạnh tránh ra, rồi quay mặt bên đó ngược lại để trả các cạnh trắng đã xong về chỗ cũ.'],
            ['Xong khi', 'Mặt dưới có chữ thập trắng và ở cả bốn mặt bên, cạnh dưới trùng màu với tâm.'],
          ],
          cases: [
            { name: 'Trắng hướng lên trên', alg: 'F2', desc: 'Cạnh ở trên-trước, màu bên đã trùng với tâm mặt trước. Quay mặt trước nửa vòng.' },
            { name: 'Trắng hướng về phía bạn', alg: "U' R' F R", desc: 'Cạnh ở trên-trước nhưng ô trắng quay ra trước, còn ô ở mặt trên trùng màu với tâm mặt trước. Công thức đưa nó xuống mà không phá các cạnh trắng đã xong.' },
          ],
        },
        {
          color: 3, title: 'Bốn góc trắng', mask: 'firstLayer', fig: 'mini',
          intro: [
            ['Mục tiêu', 'Bốn góc trắng vào tầng dưới, để cả tầng dưới hoàn chỉnh.'],
            ['Tìm', 'Một góc có màu trắng ở tầng trên.'],
            ['Đặt', 'Xoay tầng trên (U) để góc nằm ngay phía trên chỗ của nó, tức là giữa hai tâm trùng với hai màu bên của góc. Rồi cầm khối sao cho chỗ đó ở trước-phải.'],
            ['Làm', 'Ô trắng hướng về đâu thì dùng cách tương ứng.'],
            ['Nếu không giống hình nào', EJECT_CORNER],
            ['Xong khi', 'Mặt dưới toàn trắng và hàng dưới của mỗi mặt bên cùng màu với tâm.'],
          ],
          cases: CORNER_CASES,
        },
        {
          color: 2, title: 'Bốn cạnh tầng giữa', mask: 'twoLayers', fig: 'mini',
          intro: [
            ['Mục tiêu', 'Bốn cạnh không có màu vàng vào tầng giữa, để hai tầng dưới hoàn chỉnh.'],
            ['Tìm', 'Ở tầng trên, một cạnh không có màu vàng.'],
            ['Đặt', 'Xoay tầng trên (U) cho màu mặt bên của cạnh trùng với tâm ngay bên dưới, rồi xoay cả khối để mặt đó hướng về phía bạn.'],
            ['Làm', 'Nhìn màu ở mặt trên của cạnh: trùng với tâm mặt phải thì đưa sang phải, trùng với tâm mặt trái thì đưa sang trái.'],
            ['Nếu không giống hình nào', 'Mọi cạnh ở tầng trên đều có màu vàng nghĩa là có cạnh đang nằm sai ở tầng giữa. Cầm khối để cạnh đó ở trước-phải, làm “Đưa cạnh sang phải” một lần để đẩy nó lên tầng trên, rồi làm như thường.'],
            ['Xong khi', 'Hai tầng dưới của cả bốn mặt bên đều liền màu.'],
          ],
          cases: [
            { name: 'Đưa cạnh sang phải', alg: "(U R U' R') (U' F' U F)", desc: 'Màu ở mặt trên của cạnh trùng với tâm mặt phải. Công thức là bộ chèn phải rồi bộ chèn trước.' },
            { name: 'Đưa cạnh sang trái', alg: "(U' L' U L) (U F U' F')", desc: 'Màu ở mặt trên của cạnh trùng với tâm mặt trái.' },
          ],
        },
        {
          color: 0, title: 'Chữ thập vàng', mask: 'topCross', fig: 'top',
          intro: [
            ['Mục tiêu', 'Bốn cạnh của mặt trên quay ô vàng lên, thành chữ thập vàng.'],
            ['Tìm', 'Chỉ nhìn bốn cạnh của mặt trên, chưa cần để ý các góc và màu ở mặt bên.'],
            ['Đặt', 'Xoay tầng trên (U) cho giống một trong ba hình.'],
            ['Xong khi', 'Có chữ thập vàng. Nếu đã có sẵn thì bỏ qua bước này.'],
          ],
          cases: [
            { name: 'Đường thẳng', alg: "F (R U R' U') F'", desc: 'Hai cạnh vàng tạo thành đường nằm ngang qua tâm. Công thức là F, bộ bốn phải, rồi F\'.' },
            { name: 'Chữ L', alg: "F (U R U' R') F'", desc: 'Hai cạnh vàng kề nhau, đặt ở phía sau và bên trái. Công thức là F, bộ chèn phải, rồi F\'.' },
            { name: 'Chỉ có tâm', alg: "F (R U R' U') F' U2 F (U R U' R') F'", desc: 'Chưa có cạnh vàng nào quay lên. Đây là công thức đường thẳng, một nước U2, rồi tới công thức chữ L.' },
          ],
        },
        {
          color: 0, title: 'Khớp màu bốn cạnh vàng', mask: 'topEdges', fig: 'top', arrows: 'edge',
          intro: [
            ['Mục tiêu', 'Màu bên của bốn cạnh vàng trùng với tâm của mặt bên.'],
            ['Tìm', 'Xoay tầng trên (U) và đếm số cạnh có màu bên trùng với tâm. Luôn xoay được để có ít nhất hai cạnh trùng.'],
            ['Đặt', 'Hai cạnh trùng nằm kề nhau: đặt chúng ở phía sau và bên phải rồi làm công thức. Hai cạnh trùng nằm đối nhau: làm công thức một lần từ hướng bất kỳ rồi xét lại.'],
            ['Xong khi', 'Cả bốn cạnh trùng màu với tâm. Nếu xoay U mà được cả bốn thì bỏ qua bước này.'],
          ],
          cases: [
            { name: 'Đổi cạnh trước và cạnh trái', alg: "(R U R' U R U2 R') U", desc: 'Cạnh sau và cạnh phải đã trùng màu với tâm. Hai cạnh còn lại đổi chỗ cho nhau. Công thức là Sune rồi thêm một nước U.' },
          ],
        },
        {
          color: 5, title: 'Đưa bốn góc vàng về đúng chỗ', fig: 'top', arrows: 'corner',
          intro: [
            ['Mục tiêu', 'Mỗi góc của tầng trên nằm đúng chỗ, dù có thể còn bị xoay.'],
            ['Tìm', 'Một góc đúng chỗ: ba màu của nó trùng với ba tâm quanh nó.'],
            ['Đặt', 'Cầm khối để góc đó ở trước-phải rồi làm công thức. Làm thêm lần nữa nếu ba góc kia vẫn chưa đúng.'],
            ['Nếu không giống hình nào', 'Chưa có góc nào đúng chỗ thì làm công thức một lần từ hướng bất kỳ rồi tìm lại.'],
            ['Xong khi', 'Cả bốn góc đúng chỗ.'],
          ],
          cases: [
            { name: 'Xoay vòng ba góc', alg: "(U R U' L') (U R' U' L)", desc: 'Góc trước-phải đứng yên, ba góc còn lại đổi chỗ theo vòng.' },
          ],
        },
        {
          color: 0, title: 'Xoay các góc vàng', fig: 'top',
          intro: [
            ['Biết trước', 'Giữa chừng hai tầng dưới sẽ trông rối. Đừng dừng lại và đừng xoay cả khối: khi góc cuối cùng xong thì hai tầng dưới trở lại như cũ.'],
            ['Làm', 'Với góc ở trước-phải, lặp R\' D\' R D cho đến khi ô vàng quay lên trên: 2 hoặc 4 lần. Góc đã có vàng ở trên thì không cần làm gì.'],
            ['Tiếp theo', 'Chỉ xoay tầng trên (U) để đưa góc chưa xong kế tiếp về trước-phải, rồi lặp lại.'],
            ['Xong khi', 'Cả bốn góc có vàng ở trên. Xoay U cho khớp là khối được giải.'],
          ],
          cases: [
            { name: 'Ví dụ: hai góc bên phải', alg: "(R' D' R D)×2 U (R' D' R D)×4 U'", desc: 'Góc trước-phải cần 2 lần R\' D\' R D. Xoay U để đưa góc sau-phải tới, lần này cần 4 lần. Rồi U\' để khớp lại.' },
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
            { group: 1, name: 'Đổi hai cặp kề nhau', alg: "R L R L B R' B' L' R", desc: 'Tâm trước đổi với tâm phải, tâm sau đổi với tâm trái.' },
            { group: 1, name: 'Đổi hai cặp đối nhau', alg: "R L' B R' U' B U' B", desc: 'Tâm trước đổi với tâm sau, tâm phải đổi với tâm trái.' },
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
          intro: [
            ['Mục tiêu', 'Bốn ô cùng một màu nằm trên một mặt. Chưa cần màu bên của các góc khớp nhau.'],
            ['Tìm', 'Chọn màu nào đang dễ nhất, không nhất thiết là trắng.'],
            ['Làm', 'Bước này thường chỉ mất 3 đến 5 nước; người chơi nhanh tính xong cả bước ngay lúc quan sát khối. Ba cách đưa góc cuối cùng vào vẫn giống cách cho người mới.'],
            ['Xong khi', 'Một mặt đã cùng màu. Đặt mặt đó xuống dưới.'],
          ],
          cases: CORNER_CASES.slice(0, 3),
        },
        {
          color: 0, title: 'Làm vàng mặt trên', mask: 'topSides', fig: 'top', groups: OLL_GROUPS,
          intro: [
            ['Mục tiêu', 'Mặt trên cùng một màu.'],
            ['Đặt', 'Giống bước 2 của cách cho người mới: xoay tầng trên (U) cho khớp một trong bảy hình rồi làm công thức.'],
            ['Khác ở chỗ', 'Phải thuộc cả bảy để nhận ra ngay. Các công thức này không làm hỏng mặt dưới dù tầng dưới chưa đúng chỗ.'],
          ],
          cases: LESSONS.p2.steps[1].cases,
        },
        {
          color: 5, title: 'Xếp cả hai tầng cùng lúc', fig: 'net',
          intro: [
            ['Mục tiêu', 'Cả hai tầng về đúng chỗ cùng một lúc.'],
            ['Tìm', 'Nhìn bốn mặt bên của từng tầng và tìm đèn pha: hai ô cùng màu trên cùng một mặt. Tầng có đúng một đèn pha cần đổi hai góc kề nhau; tầng không có đèn pha nào cần đổi hai góc chéo; tầng có đủ bốn là đã xong.'],
            ['Đặt', 'Xoay U và D để đặt các đèn pha như mô tả rồi làm công thức. Nếu chỉ tầng dưới sai, lật ngược khối để nó thành tầng trên.'],
            ['Xong khi', 'Cả hai tầng có đủ đèn pha. Xoay U cho hai tầng khớp màu là khối được giải.'],
          ],
          cases: [
            { name: 'Trên chéo, dưới chéo', alg: 'R2 F2 R2', desc: 'Cả hai tầng đều không có đèn pha nào. Cầm hướng nào cũng được.' },
            { name: 'Trên kề, dưới kề', alg: "R2 U' B2 U2 R2 U' R2", desc: 'Mỗi tầng có một đèn pha. Đặt cả hai quay về phía bạn.' },
            { name: 'Trên kề, dưới chéo', alg: "(R U' R) F2 (R' U R')", desc: 'Tầng trên có một đèn pha, đặt nó quay về phía bạn. Tầng dưới không có đèn pha nào.' },
            { name: 'Trên chéo, dưới kề', alg: "(R' D R') F2 (R D' R)", desc: 'Tầng dưới có một đèn pha, đặt nó quay về phía bạn. Tầng trên không có đèn pha nào.' },
            { name: 'Chỉ tầng trên, hai góc kề', alg: "(R U R') F' (R U R' U') R' F R2 U' R'", desc: 'Tầng dưới đã xong. Tầng trên có một đèn pha, đặt nó ở bên trái.' },
            { name: 'Chỉ tầng trên, hai góc chéo', alg: "R U' R' U' F2 U' R U R' D R2", desc: 'Tầng dưới đã xong. Tầng trên không có đèn pha nào.' },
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
          intro: [
            ['Mục tiêu', 'Chữ thập trắng như cách cho người mới, nhưng làm thẳng ở mặt dưới.'],
            ['Làm', 'Giữ tâm trắng ở dưới suốt lúc giải để không phải lật khối. Trước khi xoay, quan sát cả bốn cạnh trắng và tính trước đường đi; chữ thập nào cũng làm được trong tối đa 8 nước.'],
            ['Lưu ý', 'Bước này không có công thức. Hai trường hợp dưới đây chỉ để nhắc lại cách đưa một cạnh từ tầng trên xuống.'],
          ],
          cases: LESSONS.p3.steps[0].cases,
        },
        {
          color: 2, title: 'Hai tầng đầu (F2L)', mask: 'twoLayers', fig: 'mini',
          groups: [
            { name: 'Cặp đã ghép', cue: 'Góc và cạnh dính nhau, hai màu bên khớp nhau. Chỉ cần một bộ chèn.' },
            { name: 'Tách rời', cue: 'Góc ở trên chỗ trống, cạnh ở xa góc và không chạm vào nó. Ba nước là xong.' },
            { name: 'Trắng hướng lên', cue: 'Ô trắng của góc quay lên trên. Nhìn xem cạnh đang ở đâu.' },
            { name: 'Góc đã vào chỗ', cue: 'Chỉ còn cạnh ở tầng trên. Hai bộ chèn nối nhau.' },
          ],
          intro: [
            ['Mục tiêu', 'Đưa góc trắng và cạnh tầng giữa vào chỗ cùng lúc, theo từng cặp. Xong bốn cặp là xong hai tầng dưới.'],
            ['Tìm', 'Một góc trắng và cạnh có chung hai màu bên với nó. Hai mảnh đó là một cặp.'],
            ['Đặt', 'Cầm khối sao cho chỗ của cặp ở trước-phải, rồi xoay tầng trên (U) cho giống một trong các hình.'],
            ['Đọc hình', 'Chỗ trống trong hình thuộc về màu xanh lá và cam. Các ô xám là tầng trên, chưa cần quan tâm.'],
            ['Nếu mảnh bị kẹt', 'Góc hoặc cạnh đang nằm ở một chỗ sai trong hai tầng dưới: cầm khối để chỗ đó ở trước-phải, làm R U R\' để đẩy mảnh lên tầng trên.'],
            ['Nếu không giống hình nào', 'Bài này mới có 9 trong 41 dạng. Với dạng khác, hãy tự xoay để đưa về một trong chín hình: R U R\' và F\' U\' F mở chỗ trước-phải rồi đóng lại mà không làm hỏng chữ thập và các cặp đã xong.'],
            ['Xong khi', 'Hai tầng dưới của cả bốn mặt bên đều liền màu.'],
          ],
          cases: [
            { group: 0, name: 'Cặp đã ghép, nằm bên phải', alg: "(U R U' R')", desc: 'Góc và cạnh dính nhau thành một khối ở bên phải tầng trên, ô trắng của góc hướng về phía bạn. Công thức chính là bộ chèn phải.' },
            { group: 0, name: 'Cặp đã ghép, nằm phía trước', alg: "(U' F' U F)", desc: 'Góc và cạnh dính nhau thành một khối ở phía trước tầng trên, ô trắng của góc hướng sang phải. Công thức chính là bộ chèn trước.' },
            { group: 1, name: 'Tách rời, trắng hướng sang phải', alg: "R U R'", desc: 'Góc ở trên chỗ trống, ô trắng hướng sang phải. Cạnh ở phía sau tầng trên, ô ở mặt trên của nó trùng màu với tâm mặt trước.' },
            { group: 1, name: 'Tách rời, trắng hướng về phía bạn', alg: "F' U' F", desc: 'Góc ở trên chỗ trống, ô trắng hướng về phía bạn. Cạnh ở bên trái tầng trên, ô ở mặt trên của nó trùng màu với tâm mặt phải.' },
            { group: 2, name: 'Trắng hướng lên, cạnh bên phải', alg: "(R U2 R') U' (R U R')", desc: 'Góc ở trên chỗ trống, ô trắng hướng lên trên. Cạnh nằm sát góc ở bên phải, ô ở mặt bên trùng màu với tâm mặt phải.' },
            { group: 2, name: 'Trắng hướng lên, cạnh phía trước', alg: "(F' U2 F) U (F' U' F)", desc: 'Góc ở trên chỗ trống, ô trắng hướng lên trên. Cạnh nằm sát góc ở phía trước, ô ở mặt bên trùng màu với tâm mặt trước.' },
            { group: 2, name: 'Trắng hướng lên, cạnh đã vào chỗ', alg: "(R U R' U')×2 (R U R')", desc: 'Cạnh đã nằm đúng ở tầng giữa, góc ở ngay phía trên với ô trắng hướng lên. Làm bộ bốn phải ba lần, bỏ nước U\' cuối.' },
            { group: 3, name: 'Góc đã vào chỗ, cạnh phía trước', alg: "(U R U' R') (U' F' U F)", desc: 'Góc trắng đã đúng. Cạnh ở phía trước tầng trên, ô ở mặt bên trùng màu với tâm mặt trước. Công thức là bộ chèn phải rồi bộ chèn trước, giống công thức tầng giữa của cách cho người mới.' },
            { group: 3, name: 'Góc đã vào chỗ, cạnh bên phải', alg: "(U' F' U F) (U R U' R')", desc: 'Góc trắng đã đúng. Cạnh ở bên phải tầng trên, ô ở mặt bên trùng màu với tâm mặt phải. Vẫn hai bộ chèn đó, đổi thứ tự.' },
          ],
        },
        {
          color: 0, title: 'OLL lượt 1: chữ thập vàng', mask: 'topCross', fig: 'top',
          intro: [
            ['Mục tiêu', 'OLL làm cho cả mặt trên thành màu vàng, chưa cần đúng chỗ. Bản nhập môn chia làm hai lượt; lượt đầu làm chữ thập vàng.'],
            ['Tìm', 'Chỉ nhìn bốn cạnh của mặt trên rồi xoay tầng trên (U) cho giống một trong ba hình.'],
            ['Xong khi', 'Có chữ thập vàng. Nếu đã có sẵn thì bỏ qua lượt này.'],
          ],
          cases: LESSONS.p3.steps[3].cases,
        },
        {
          color: 0, title: 'OLL lượt 2: làm vàng bốn góc', mask: 'topSides', fig: 'top', groups: OLL_GROUPS,
          intro: [
            ['Mục tiêu', 'Bốn góc quay ô vàng lên, để cả mặt trên vàng.'],
            ['Tìm', 'Đếm số góc có ô vàng ở mặt trên: một, không hoặc hai.'],
            ['Đặt', 'Xoay tầng trên (U) cho giống một trong bảy hình. ' + TOP_NOTE],
            ['Lưu ý', 'Tên hình giống bên 2×2 nhưng vài công thức khác, vì công thức của 2×2 làm hỏng các cạnh trên 3×3.'],
            ['Xong khi', 'Cả mặt trên vàng.'],
          ],
          cases: [
            { group: 0, name: 'Sune', alg: "(R U R') U (R U2 R')", desc: 'Một góc vàng ở trước-trái. Ô vàng của góc trước-phải hướng về phía bạn.' },
            { group: 0, name: 'Sune ngược', alg: "(R U2 R') U' (R U' R')", desc: 'Một góc vàng ở sau-phải. Ô vàng của góc trước-phải hướng sang phải.' },
            { group: 1, name: 'Chữ H', alg: "(R U R' U) (R U' R' U) (R U2 R')", desc: 'Không có góc vàng nào ở trên. Hai ô vàng hướng sang trái, hai ô hướng sang phải.' },
            { group: 1, name: 'Chữ Pi', alg: "R U2 (R2 U' R2 U') R2 U2 R", desc: 'Không có góc vàng nào ở trên. Hai ô vàng cùng hướng sang trái, hai ô kia hướng ra trước và ra sau.' },
            { group: 2, name: 'Chữ U', alg: "R2 D (R' U2 R) D' (R' U2 R')", desc: 'Hai góc vàng nằm phía sau. Hai ô vàng còn lại cùng hướng về phía bạn.' },
            { group: 2, name: 'Chữ T', alg: "(L F R' F' L') (F R F')", desc: 'Hai góc vàng nằm bên phải. Hai ô vàng còn lại hướng ra trước và ra sau.' },
            { group: 2, name: 'Đường chéo', alg: "(F R' F') L (F R F') L'", desc: 'Hai góc vàng nằm chéo nhau: sau-trái và trước-phải. Ô vàng của góc trước-trái hướng về phía bạn, của góc sau-phải hướng sang phải.' },
          ],
        },
        {
          color: 5, title: 'PLL lượt 1: đưa bốn góc về đúng chỗ', mask: 'topCorners', fig: 'top', arrows: 'corner',
          intro: [
            ['Mục tiêu', 'PLL đổi chỗ các mảnh tầng trên mà vẫn giữ mặt vàng. Lượt đầu đưa bốn góc về đúng chỗ.'],
            ['Tìm', 'Đèn pha: mặt bên có hai ô góc cùng màu. Đúng một mặt có đèn pha thì dùng công thức thứ nhất, không mặt nào có thì dùng công thức thứ hai.'],
            ['Lưu ý', 'Hai công thức này cũng làm đổi chỗ vài cạnh. Không sao, vì các cạnh được sửa ở lượt sau.'],
            ['Xong khi', 'Cả bốn mặt bên đều có đèn pha. Nếu đã như vậy từ đầu thì bỏ qua lượt này.'],
          ],
          cases: [
            { name: 'Đổi hai góc kề nhau', alg: "(R U R') F' (R U R' U') R' F R2 U' R'", desc: 'Đúng một mặt bên có đèn pha. Xoay tầng trên để đèn pha nằm bên trái rồi làm công thức.' },
            { name: 'Đổi hai góc chéo nhau', alg: "F (R U' R' U') (R U R') F' (R U R' U') (R' F R F')", desc: 'Không mặt bên nào có đèn pha. Cầm hướng nào cũng được. Hai cụm cuối là bộ bốn phải rồi búa tạ.' },
          ],
        },
        {
          color: 5, title: 'PLL lượt 2: đưa bốn cạnh về đúng chỗ', fig: 'top', arrows: 'edge',
          groups: [
            { name: 'Một mặt bên đã liền màu', cue: 'Đặt mặt liền màu ra phía sau. Mũi tên trong hình cho biết ba cạnh còn lại xoay theo chiều nào.' },
            { name: 'Không mặt nào liền màu', cue: 'Mỗi cạnh đổi chỗ với cạnh đối diện, hay với cạnh ngay bên cạnh?' },
          ],
          intro: [
            ['Mục tiêu', 'Bốn cạnh về đúng chỗ. Xong lượt này là khối được giải.'],
            ['Đặt', 'Xoay tầng trên (U) cho bốn góc khớp màu với tầng dưới, rồi nhìn bốn cạnh.'],
            ['Tìm', 'Có một mặt bên đã liền màu: ba cạnh còn lại đổi chỗ theo vòng, hãy đặt mặt đã xong ra phía sau. Không mặt nào liền màu: các cạnh đổi chỗ theo hai cặp.'],
            ['Xong khi', 'Cả bốn mặt bên liền màu. Nếu đã như vậy từ đầu thì khối đã giải xong.'],
          ],
          cases: [
            { group: 0, name: 'Ba cạnh xoay ngược chiều kim đồng hồ', alg: "(R U' R U) (R U R U') (R' U' R2)", desc: 'Mặt sau đã liền màu. Cạnh phía trước mang màu của mặt phải.' },
            { group: 0, name: 'Ba cạnh xoay theo chiều kim đồng hồ', alg: "(R2 U R U) (R' U' R' U') (R' U R')", desc: 'Mặt sau đã liền màu. Cạnh phía trước mang màu của mặt trái.' },
            { group: 1, name: 'Đổi hai cặp đối nhau', alg: '(R2 U2 R U2 R2) U2 (R2 U2 R U2 R2)', desc: 'Cạnh trước đổi với cạnh sau, cạnh trái đổi với cạnh phải: mỗi cạnh mang màu của mặt đối diện. Một cụm năm nước làm hai lần, cách nhau một nước U2.' },
            { group: 1, name: 'Đổi hai cặp kề nhau', alg: "(R' U' R U') (R U R U') (R' U R U) (R2 U' R') U2", desc: 'Cạnh trước đổi với cạnh trái, cạnh sau đổi với cạnh phải: cạnh phía trước mang màu của mặt trái. Nếu nó mang màu của mặt phải, xoay cả khối để mặt phải thành mặt trước rồi làm công thức.' },
          ],
        },
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS;
  else root.LESSONS = LESSONS;
})(typeof window !== 'undefined' ? window : globalThis);
