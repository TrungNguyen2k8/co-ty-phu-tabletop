import type { CardDeck, CardDefinition } from '../types/game';

export const CHANCE_CARDS: readonly CardDefinition[] = [
  {
    id: 1,
    deck: 'chance',
    title: 'VỀ Ô BẮT ĐẦU',
    text: 'Tiến thẳng tới ô BẮT ĐẦU (ô 0) — Nhận $200.',
    effect: { kind: 'move_to', tileId: 0, collectGoIfPassed: true },
  },
  {
    id: 2,
    deck: 'chance',
    title: 'TIẾN TỚI HẬU GIANG',
    text: 'Tiến tới đường Hậu Giang (ô 24). Nếu đi qua BẮT ĐẦU, nhận $200.',
    effect: { kind: 'move_to', tileId: 24, collectGoIfPassed: true },
  },
  {
    id: 3,
    deck: 'chance',
    title: 'TIẾN TỚI HOÀNG VĂN THỤ',
    text: 'Tiến tới đường Hoàng Văn Thụ (ô 11). Nếu đi qua BẮT ĐẦU, nhận $200.',
    effect: { kind: 'move_to', tileId: 11, collectGoIfPassed: true },
  },
  {
    id: 4,
    deck: 'chance',
    title: 'TIỆN ÍCH GẦN NHẤT',
    text: 'Tiến tới Công ty Tiện ích gần nhất (Điện lực hoặc Cấp nước). Nếu chưa có chủ, bạn được mua; nếu đã có chủ, đổ xúc xắc và trả 10 lần tổng điểm.',
    effect: { kind: 'move_nearest_utility' },
  },
  {
    id: 5,
    deck: 'chance',
    title: 'BẾN XE GẦN NHẤT',
    text: 'Tiến tới Bến xe gần nhất. Nếu chưa có chủ, bạn được mua; nếu đã có chủ, trả gấp đôi tiền thuê bình thường.',
    effect: { kind: 'move_nearest_station' },
  },
  {
    id: 6,
    deck: 'chance',
    title: 'BẾN XE GẦN NHẤT',
    text: 'Tiến tới Bến xe gần nhất. Nếu chưa có chủ, bạn được mua; nếu đã có chủ, trả gấp đôi tiền thuê bình thường.',
    effect: { kind: 'move_nearest_station' },
  },
  {
    id: 7,
    deck: 'chance',
    title: 'CỔ TỨC NGÂN HÀNG',
    text: 'Ngân hàng trả cổ tức cho bạn — Nhận $50.',
    effect: { kind: 'gain_cash', amount: 50 },
  },
  {
    id: 8,
    deck: 'chance',
    title: 'THẺ RA TÙ MIỄN PHÍ',
    text: 'Thẻ Ra Tù Miễn Phí — Giữ lại để dùng khi ở tù hoặc đem trao đổi.',
    effect: { kind: 'get_out_of_jail' },
  },
  {
    id: 9,
    deck: 'chance',
    title: 'LÙI LẠI 3 BƯỚC',
    text: 'Lùi lại 3 bước (và thực hiện sự kiện tại ô dừng chân).',
    effect: { kind: 'move_back', steps: 3 },
  },
  {
    id: 10,
    deck: 'chance',
    title: 'VÀO TÙ NGAY',
    text: 'Vào Tù ngay lập tức! Không đi qua BẮT ĐẦU, không nhận $200.',
    effect: { kind: 'go_to_jail' },
  },
  {
    id: 11,
    deck: 'chance',
    title: 'SỬA CHỮA NHÀ ĐẤT',
    text: 'Sửa chữa toàn bộ nhà đất: trả $25 cho mỗi căn nhà và $100 cho mỗi khách sạn bạn sở hữu.',
    effect: { kind: 'repairs', perHouse: 25, perHotel: 100 },
  },
  {
    id: 12,
    deck: 'chance',
    title: 'PHẠT QUÁ TỐC ĐỘ',
    text: 'Bị phạt chạy quá tốc độ — Trả $15.',
    effect: { kind: 'pay_bank', amount: 15 },
  },
  {
    id: 13,
    deck: 'chance',
    title: 'TỚI BẾN XE CẦN GIUỘC',
    text: 'Đi chuyến xe tới Bến Xe Cần Giuộc (ô 5). Nếu đi qua BẮT ĐẦU, nhận $200.',
    effect: { kind: 'move_to', tileId: 5, collectGoIfPassed: true },
  },
  {
    id: 14,
    deck: 'chance',
    title: 'PHỐ ĐI BỘ NGUYỄN HUỆ',
    text: 'Dạo bước trên phố đi bộ Nguyễn Huệ — Tiến thẳng tới đường Nguyễn Huệ (ô 39).',
    effect: { kind: 'move_to', tileId: 39, collectGoIfPassed: true },
  },
  {
    id: 15,
    deck: 'chance',
    title: 'CHỦ TỊCH HĐQT',
    text: 'Bạn được bầu làm Chủ tịch Hội đồng quản trị — Trả cho đối thủ $50.',
    effect: { kind: 'pay_opponent', amount: 50 },
  },
  {
    id: 16,
    deck: 'chance',
    title: 'ĐẦU TƯ ĐÁO HẠN',
    text: 'Khoản đầu tư xây dựng đáo hạn — Nhận $150.',
    effect: { kind: 'gain_cash', amount: 150 },
  },
];

export const COMMUNITY_CARDS: readonly CardDefinition[] = [
  {
    id: 1,
    deck: 'community',
    title: 'VỀ Ô BẮT ĐẦU',
    text: 'Tiến thẳng tới ô BẮT ĐẦU (ô 0) — Nhận $200.',
    effect: { kind: 'move_to', tileId: 0, collectGoIfPassed: true },
  },
  {
    id: 2,
    deck: 'community',
    title: 'NGÂN HÀNG NHẦM LẪN',
    text: 'Ngân hàng tính nhầm có lợi cho bạn — Nhận $200.',
    effect: { kind: 'gain_cash', amount: 200 },
  },
  {
    id: 3,
    deck: 'community',
    title: 'TIỀN KHÁM BỆNH',
    text: 'Trả tiền khám bệnh — Trả $50.',
    effect: { kind: 'pay_bank', amount: 50 },
  },
  {
    id: 4,
    deck: 'community',
    title: 'BÁN CỔ PHIẾU',
    text: 'Bán cổ phiếu thu lời — Nhận $50.',
    effect: { kind: 'gain_cash', amount: 50 },
  },
  {
    id: 5,
    deck: 'community',
    title: 'THẺ RA TÙ MIỄN PHÍ',
    text: 'Thẻ Ra Tù Miễn Phí — Giữ lại để dùng khi ở tù hoặc đem trao đổi.',
    effect: { kind: 'get_out_of_jail' },
  },
  {
    id: 6,
    deck: 'community',
    title: 'VÀO TÙ NGAY',
    text: 'Vào Tù ngay lập tức! Không đi qua BẮT ĐẦU, không nhận $200.',
    effect: { kind: 'go_to_jail' },
  },
  {
    id: 7,
    deck: 'community',
    title: 'QUỸ DU LỊCH ĐÁO HẠN',
    text: 'Quỹ tiết kiệm du lịch đáo hạn — Nhận $100.',
    effect: { kind: 'gain_cash', amount: 100 },
  },
  {
    id: 8,
    deck: 'community',
    title: 'HOÀN THUẾ THU NHẬP',
    text: 'Được hoàn thuế thu nhập — Nhận $20.',
    effect: { kind: 'gain_cash', amount: 20 },
  },
  {
    id: 9,
    deck: 'community',
    title: 'QUÀ SINH NHẬT',
    text: 'Hôm nay là sinh nhật bạn — Nhận $10 từ đối thủ.',
    effect: { kind: 'collect_from_opponent', amount: 10 },
  },
  {
    id: 10,
    deck: 'community',
    title: 'BẢO HIỂM ĐÁO HẠN',
    text: 'Bảo hiểm nhân thọ đáo hạn — Nhận $100.',
    effect: { kind: 'gain_cash', amount: 100 },
  },
  {
    id: 11,
    deck: 'community',
    title: 'TRẢ VIỆN PHÍ',
    text: 'Trả viện phí — Trả $100.',
    effect: { kind: 'pay_bank', amount: 100 },
  },
  {
    id: 12,
    deck: 'community',
    title: 'ĐÓNG HỌC PHÍ',
    text: 'Đóng học phí — Trả $50.',
    effect: { kind: 'pay_bank', amount: 50 },
  },
  {
    id: 13,
    deck: 'community',
    title: 'THÙ LAO TƯ VẤN',
    text: 'Nhận thù lao tư vấn — Nhận $25.',
    effect: { kind: 'gain_cash', amount: 25 },
  },
  {
    id: 14,
    deck: 'community',
    title: 'SỬA CHỮA ĐƯỜNG PHỐ',
    text: 'Đóng phí sửa chữa đường phố: trả $40 cho mỗi căn nhà và $115 cho mỗi khách sạn bạn sở hữu.',
    effect: { kind: 'repairs', perHouse: 40, perHotel: 115 },
  },
  {
    id: 15,
    deck: 'community',
    title: 'GIẢI NHÌ SẮC ĐẸP',
    text: 'Đoạt giải Nhì cuộc thi sắc đẹp — Nhận $10.',
    effect: { kind: 'gain_cash', amount: 10 },
  },
  {
    id: 16,
    deck: 'community',
    title: 'THỪA KẾ GIA TÀI',
    text: 'Bạn được thừa kế gia tài — Nhận $100.',
    effect: { kind: 'gain_cash', amount: 100 },
  },
];

export function getCardById(deck: CardDeck, id: number): CardDefinition {
  const list = deck === 'chance' ? CHANCE_CARDS : COMMUNITY_CARDS;
  const card = list.find((item) => item.id === id);
  if (!card) {
    throw new RangeError(`Invalid ${deck} card id: ${id}`);
  }
  return card;
}

export function createShuffledDeck(rng: () => number = Math.random): number[] {
  const deck = Array.from({ length: 16 }, (_, idx) => idx + 1);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}
