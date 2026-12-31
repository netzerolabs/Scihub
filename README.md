# Scihub · Thư viện cá nhân

Ứng dụng web tiếng Việt, chạy trực tiếp bằng HTML, CSS và JavaScript. Không cần máy chủ cơ sở dữ liệu.

## Chạy riêng trên máy Windows

Tải ZIP từ GitHub, giải nén, mở Terminal trong thư mục chứa index.html và chạy `py -m http.server 8765 --bind 127.0.0.1`. Mở http://127.0.0.1:8765 và dùng cố định địa chỉ này. Có thể triển khai các tệp tĩnh lên một tên miền riêng.

## Bảo quản dữ liệu

Dữ liệu IndexedDB gắn với hồ sơ trình duyệt và nguồn web (giao thức, tên miền, cổng). Các tab cùng nguồn và hồ sơ dùng chung dữ liệu. Không có đăng nhập hay mã hóa. Nên dùng nguồn riêng vì các ứng dụng cùng nguồn có thể truy cập cùng kho. Xóa dữ liệu trang, hết dung lượng hoặc đóng cửa sổ riêng tư có thể làm mất dữ liệu. Sao lưu cả tệp số trước khi đổi máy. Không đưa bản sao lưu hoặc dữ liệu thật lên GitHub.

## Mở nhanh và sử dụng

- Windows có Python 3.8 trở lên, nhấp đúp **Mo-Scihub.cmd** và giữ cửa sổ lệnh mở. Có thể dùng `python launch.py` trên Linux hoặc macOS. Trình khởi chạy chỉ phục vụ các tài nguyên giao diện. Không cần npm hay CDN.
- **Thêm ấn phẩm** tạo mã cho từng bản. Gõ tên hoặc đính kèm tệp để lấy tiêu đề từ tên tệp. Mã ngôn ngữ gồm ba chữ thường, ví dụ vie, eng. Nhập nhiều tác giả cách nhau bằng dấu chấm phẩy. Chọn số bản và tên bộ sưu tập. Tệp lưu theo từng bản và chiếm dung lượng tương ứng.
- Chọn tên ấn phẩm để sửa, xem MARC, tải tệp, in tem hoặc lưu PDF. Trong **Quản lý dữ liệu** có thể in toàn bộ tem. QR và Code 128 chỉ mang mã nội bộ. Máy quét USB dùng chế độ bàn phím, nên tắt hậu tố Enter để kiểm tra thông tin trước khi xác nhận.
- **Độc giả** tạo thẻ, ghi nhận vào ra. **Mượn & trả** hỗ trợ từng bản, chặn mượn trùng và kiểm tra hạn thẻ. Báo cáo 7 hoặc 30 ngày tính cả hôm nay. Xóa hồ sơ không xóa tên trong lịch sử.
- **Tra cứu OPAC** tìm không dấu trong kho riêng. **Xuất trang OPAC** tạo trang HTML tra cứu độc lập, đưa lên host tĩnh riêng nếu muốn tra cứu trực tuyến từ máy khác. Trang này chỉ chứa dữ liệu thư mục chọn lọc và tình trạng tại lúc xuất. Xuất lại sau khi có thay đổi. Kiểm tra tên và các trường công khai trước khi chia sẻ.
- **Quản lý dữ liệu** sao lưu JSON kèm tệp. Khôi phục thay toàn bộ kho. Với kho lớn, JSON và quá trình chuyển Base64 có thể vượt bộ nhớ trình duyệt. Giữ bản gốc của các tệp quan trọng. Nên dùng một tab khi biên tập. Nếu có xung đột, tải lại trước khi sửa tiếp.

## Phạm vi biên mục

Hỗ trợ mô tả đơn giản theo AACR-2 và dấu phân cách ISBD cho tài liệu văn bản. Tự điền vùng trách nhiệm từ tác giả, tách tác giả đầu và tác giả bổ sung, dựng vùng xuất bản, phân biệt ISBN / ISSN theo loại. Cần người biên mục duyệt dạng tên chuẩn, tiêu đề chính, mô tả vật lý, chỉ thị, phân loại và các trường cố định. Không tự xác minh thông tin với cơ quan thư mục.

Trao đổi [MARC 21 theo cấu trúc ISO 2709](https://www.loc.gov/marc/specifications/specrecstruc.html) UTF-8 với Leader/09 = a và 245 $a. Hỗ trợ các trường thường dùng 001, 008, 020/022, 041, 082, 100, 245, 250, 260, 300, 500, 520, 650, 700, 852 và 980 nội bộ. Đọc thêm 264. Biểu ghi nhập giữ dữ liệu trường gốc cho đến khi sửa. Sau khi sửa, các trường ánh xạ được tạo lại, có thể mất các trường con và chỉ thị chi tiết. Mã bản nội bộ mới độc lập với 001 nguồn. Chưa hỗ trợ MARC-8 hay toàn bộ quy tắc cho mọi loại tài liệu.

QR dùng QRCode for JavaScript của Kazuhiko Arase (MIT), bản đóng gói trong qrcode-terminal. Xem phần đầu mô-đun index trong qr.js và QR-LICENSE.txt.

Kiểm tra tính toàn vẹn UTF-8, độ dài biểu ghi, trường bổ sung và tệp lỗi bằng `node test-marc.cjs` (Node.js 18+). Không cần Node.js để chạy ứng dụng.
