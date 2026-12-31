# Đồng bộ Zotero vào Scihub

Mở **Kết nối → Đồng bộ Zotero**. Chọn một trong hai nguồn sau và dùng ổn định nguồn đó. Đây là đồng bộ một chiều, theo yêu cầu. Scihub không ghi vào Zotero, không xóa bản cũ nếu mục hay PDF biến mất khỏi Zotero.

## Trên GitHub Pages

1. Vào [cài đặt API của Zotero](https://www.zotero.org/settings/keys). Ghi nhận User ID dạng số, tạo khóa cá nhân chỉ có quyền đọc thư viện và truy cập tệp. Không cấp quyền ghi. Không đăng khóa trong issue hoặc gửi qua trò chuyện.
2. Trên [Scihub](https://netzerolabs.github.io/Scihub/), chọn Zotero Web API, nhập User ID và API key. Đây là quyền dành cho trình duyệt, độc lập với kết nối Zotero của ChatGPT. Ứng dụng gửi khóa dưới dạng Authorization tới api.zotero.org, không ghi vào URL, IndexedDB hoặc sao lưu. Khóa không được giữ cho lần sau. Có thể thu hồi trong cài đặt Zotero.
3. Chọn kiểu trích dẫn, bật hoặc tắt tải PDF, bấm **Đồng bộ từ Zotero**. Dùng thư viện cá nhân, chưa hỗ trợ nhóm. Chỉ PDF có trên Zotero File Storage và được quyền tải mới lấy được qua Web API. Nếu gặp lỗi CORS, tệp liên kết, tệp trên WebDAV hoặc tài liệu chưa đồng bộ lên Zotero, dùng Desktop trên PC có tệp.

## Trên PC có Zotero Desktop

1. Cập nhật và mở Zotero Desktop. Bật quyền để ứng dụng khác trên máy liên lạc với Zotero trong phần cài đặt nâng cao. Tải sẵn bản PDF trên máy.
2. Tải [ZIP](https://github.com/netzerolabs/Scihub/archive/refs/heads/main.zip), giải nén và mở **Mo-Scihub.cmd** hoặc chạy `python launch.py`. Giữ cửa sổ mở. Dùng đúng địa chỉ http://127.0.0.1:8765/. Máy chủ tĩnh thông thường không có chức năng chuyển tiếp API.
3. Chọn **Zotero Desktop trên PC** và đồng bộ. Không cần Web API key. Bộ chuyển tiếp Python chỉ phục vụ yêu cầu cùng nguồn tới các đường dẫn đọc thư viện cá nhân trên 127.0.0.1:23119. Tệp PDF được xác định theo mã đính kèm, không nhận đường dẫn do trình duyệt cung cấp. Đóng trình khởi chạy khi xong.

## Đọc, trích dẫn và cập nhật

- Chọn tên tài liệu để xem và sao chép trích dẫn hoặc tài liệu tham khảo. Chọn **Đọc** để mở PDF trong Phòng đọc. Có thể tải BibTeX từng mục hoặc xuất cả kho đã đồng bộ. Một mục có nhiều PDF chỉ xuất một lần khi xuất chung. Zotero tạo trích dẫn theo từng mục, các kiểu đánh số cần đánh số lại khi soạn danh sách chung.
- Mỗi PDF được lưu thành một bản. Khi không có PDF, Scihub vẫn lưu biên mục. Các lần bấm sau đọc lại danh mục theo trang 25 mục, đối chiếu mã Zotero và tệp đính kèm, cập nhật trường chưa sửa, giữ mã bản, giao dịch và trường sửa cục bộ. Tệp tự thay hoặc gỡ trong Scihub được ưu tiên. Nút tải lại cho phép làm mới các PDF do Zotero quản lý. Nếu Desktop thiếu thông tin phiên bản tệp, ứng dụng tải lại để tránh dùng bản cũ.
- Đợi báo cáo hoàn tất. Nút Dừng giữ các đợt đã ghi. Có thể chạy lại khi gặp lỗi. Khi tải PDF mới thất bại, bản trước được giữ nguyên nếu có. Không đổi hồ sơ Zotero Desktop trong cùng kho. Hai nguồn Web và Desktop có định danh riêng, dữ liệu nhập thủ công bằng CSL JSON cũng độc lập.
- Mỗi hồ sơ trình duyệt và nguồn web có kho riêng. Các tab cùng nguồn và hồ sơ dùng chung kho. Đóng trình duyệt riêng tư hay xóa dữ liệu trang có thể mất sách. Nếu cần chuyển kho, sao lưu JSON rồi khôi phục ở đích sau khi sao lưu đích. Khôi phục thay thế toàn bộ kho. Bản JSON có tài liệu riêng tư, không được mã hóa.
- Kiểm thử cục bộ bằng `python tests/zotero.py` với Playwright, Chromium và ReportLab. Bộ thử dùng dữ liệu mô phỏng, không cần API key thật. Đóng launch.py trước khi thử để trống cổng 8765.

Tài liệu kỹ thuật của Zotero về [API v3](https://www.zotero.org/support/dev/web_api/v3/basics) và [tệp đính kèm](https://www.zotero.org/support/dev/web_api/v3/file_upload).
