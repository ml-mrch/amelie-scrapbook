# Amelie's 2026 Recap · House of Memories

Một cuốn scrapbook số để nhìn lại năm 2026: lật từng trang, đọc thư mở đầu, xem ảnh, và mọi người cùng viết một trang vào sổ.

**Mở sổ:** https://ml-mrch.github.io/amelie-scrapbook/

## Trong sổ có gì

- Bìa giấy kem in nổi, cửa sổ bầu dục "House of Memories", kim tuyến rắc khắp bìa
- Thư mở đầu kèm phong bì, thiệp cỏ bốn lá và ảnh polaroid
- Trang "thank you 2026" với ảnh của Amelie
- Mục lục tự cập nhật theo người viết
- Mỗi người viết một trang: ngày viết tự điền, chọn màu mực, gửi kèm tối đa 3 ảnh

## Sửa nội dung

Mọi chữ và ảnh của Amelie nằm trong `js/config.js`. Ảnh để trong thư mục `photos/`.

## Lời nhắn được lưu ở đâu

Trong Firebase (dự án `amelie-scrapbook`, Firestore, collection `entries`). Quy tắc ở `firestore.rules`: ai cũng đọc và viết thêm trang được, không ai sửa hay xoá trang của người khác. Muốn gỡ một trang thì xoá trong Firebase Console.

## Cập nhật trang

Sau khi sửa code, chạy `./bump-version.sh` trước khi đẩy lên để trình duyệt của mọi người tự tải bản mới.

## Ghi công

Lật trang: [StPageFlip](https://github.com/Nodlik/StPageFlip) (MIT). Hình vẽ: [Phosphor Icons](https://phosphoricons.com) (MIT), [Font Awesome Free](https://fontawesome.com) (CC BY 4.0). Chữ: Google Fonts (SIL OFL).
