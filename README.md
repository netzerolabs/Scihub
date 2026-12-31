# Scihub · Thư viện cá nhân

[**Mở ứng dụng**](https://netzerolabs.github.io/Scihub/) · [Tải mã nguồn](https://github.com/netzerolabs/Scihub/archive/refs/heads/main.zip)

## Đọc trên trình duyệt

- Dùng Chrome hoặc Edge mới. Vào **Thêm ấn phẩm**, gắn tệp PDF hoặc EPUB, lưu và chọn **Phòng đọc**. Mỗi bản có mã riêng. Đổi trang hoặc chương bằng nút hoặc nhập số rồi Enter. Vị trí lưu sau khi mở thành công. EPUB hiển thị văn bản, bỏ mã thực thi, hình và bố cục phức tạp. PDF quét ảnh chưa có OCR. Không hỗ trợ DRM.
- Mở trang lần đầu có mạng, chờ tải xong các tài nguyên rồi thử mở lại khi ngoại tuyến. Service worker chỉ lưu tệp ứng dụng. IndexedDB lưu ấn phẩm, tệp và vị trí. Tính năng trực tuyến cần mạng.
- **Tra trong sách** tìm theo từ khóa cục bộ, tách đoạn dài tối đa 850 ký tự, ưu tiên khớp cụm từ và số từ khác nhau. Có thể dừng sớm. Chọn số trang để kiểm chứng. Tối đa 5 đoạn và câu hỏi sẽ được gửi qua Edge Function đến OpenAI khi chọn **Hỏi ChatGPT** và xác nhận. Phải cấu hình máy chủ trước. Không nhập API key OpenAI trên trang.
- **Báo cáo** có biểu đồ phân bố định dạng toàn kho, độc lập với các chỉ số lưu thông theo kỳ.

## Kết nối tùy chọn
 
- **[Đồng bộ Zotero trực tiếp](ZOTERO.md)**. Chọn Kết nối → Đồng bộ Zotero. Dùng Web API trên GitHub Pages hoặc bản Desktop qua launch.py trên PC. Lưu thông tin thư mục, trích dẫn, BibTeX và các PDF vào kho trình duyệt.

- **Google Drive cho máy tính**. Chọn thư mục riêng tư đã đồng bộ để ghi bản JSON có cả tệp và vị trí đọc. Ứng dụng không có quyền tự truy cập tài khoản Google. Có thể tải JSON và tải thủ công lên Drive. Kiểm tra đồng bộ trước khi đổi máy.
- **Google Sheets**. Tại Kết nối, sao chép bảng và dán vào A1 của trang Kho dạng văn bản thuần túy. Nếu bảng ngắn hơn lần trước hãy kiểm tra các hàng cũ còn sót. Sao chép lại A1:K đến hàng cuối để đối chiếu và nhập. Không dùng xuống dòng hoặc tab trong ô. Mã trống tạo bản mới, mã trùng cập nhật 11 cột sau xác nhận. Không xuất thông tin độc giả. Sao lưu JSON trước khi cập nhật. Không có tự đồng bộ.
- **Zotero**. Chọn Export Library → CSL JSON, sau đó nhập tệp ở Kết nối. Xuất theo chiều ngược lại bằng nút Xuất CSL JSON. Chuyển những trường thư mục cơ bản, không chuyển PDF, ghi chú hay quan hệ bộ sưu tập. Nhập lần nữa tạo thêm bản.
- **Supabase**. Đăng nhập bằng tài khoản đã tạo trong dự án Supabase của bạn. Có thể ghi đè bản danh mục của tài khoản hoặc nhập từ đó theo mã. Không đồng bộ tự động. Phiên chỉ lưu trong bộ nhớ. Thông tin AI và Postgres ở [hướng dẫn máy chủ](SUPABASE.md).

## Phát triển

HTML5, React và Tailwind CSS cho phòng đọc, kết nối và biểu đồ, JavaScript thuần cho các nghiệp vụ thư viện có sẵn. Thư viện đã đóng gói trong kho, không tải JavaScript từ CDN. Chạy Node.js 22+, `npm ci`, `npm run build`, `npm test`, sau đó `python launch.py`. Commit cả tệp sinh ra để GitHub Pages phục vụ trực tiếp. Khi đổi danh sách tài nguyên, cập nhật sw.js và launch.py. Xem THIRD-PARTY.txt và QR-LICENSE.txt.


## Chạy riêng trên máy Windows

Tải ZIP từ GitHub, giải nén, mở Terminal trong thư mục chứa index.html và chạy `py launch.py`. Mở http://127.0.0.1:8765 và dùng cố định địa chỉ này. Có thể triển khai các tệp tĩnh lên một tên miền riêng.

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
