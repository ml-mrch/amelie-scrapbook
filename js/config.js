// ─────────────────────────────────────────────────────────────
//  Chỗ Amelie chỉnh nội dung sổ. Sửa chữ trong dấu nháy là xong.
// ─────────────────────────────────────────────────────────────

export const OWNER = {
  name: 'Amelie',
  year: 2026,
  // bìa trước: tên in chữ hoa nhỏ, dòng phụ in nghiêng, hai dòng viết tay dưới ô cửa sổ
  coverSub: 'scrapbook',
  // nhãn trên trang lót đầu sổ: dòng nhỏ trên, chữ lớn, dòng nhỏ dưới
  plate: ['', "Amelie's", '2026 Recap'],
  // trang ảnh của Amelie: đổi ảnh thì bỏ file mới vào thư mục photos/ rồi sửa tên ở đây
  album: {
    title: 'thank you 2026',
    photo: 'photos/amelie-2026.webp',
    caption: 'thank you 2026, next',
  },
  // thư mở đầu
  greeting: 'Dear,',
  intro: [
    'Đây là một quyển digital interactive scrapbook để recap lại năm 2026, mọi người viết gì vào đây cũng được.',
    'Cảm ơn mọi người đã là một phần trong 2026 của tui. Tui thương mọi người nhìu.',
  ],
  signoff: 'thương,',
  // hai ảnh nhét trong phong bì dưới thư mở đầu (ảnh dọc trước, ảnh ngang sau)
  letterPhotos: ['photos/amelie-flowers.webp', 'photos/amelie-helmet.webp'],
  // bìa sau
  backNote: 'hẹn gặp lại năm 2027',
};

// ─────────────────────────────────────────────────────────────
//  Firebase: dán cấu hình web app của bạn vào đây (xem README).
//  Để null thì sổ chạy chế độ thử: lời nhắn chỉ lưu trên máy đang mở.
// ─────────────────────────────────────────────────────────────

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDUFJDveVjmfy6yHZRsRUemxDM3Egjr_JU',
  authDomain: 'amelie-scrapbook.firebaseapp.com',
  projectId: 'amelie-scrapbook',
  storageBucket: 'amelie-scrapbook.firebasestorage.app',
  messagingSenderId: '864823974628',
  appId: '1:864823974628:web:95b46ee3e94006d2506af1',
};
