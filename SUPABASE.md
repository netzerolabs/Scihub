# Cài đặt máy chủ tùy chọn

Không cần cấu hình để mở phòng đọc hoặc tìm kiếm cục bộ. Bản triển khai này dùng RAG theo từ khóa trong một tài liệu. PostgreSQL giữ bản sao danh mục, không lưu nội dung các đoạn trích.

1. Chọn một dự án Supabase của bạn. Tạo người dùng email và mật khẩu trong Auth, giới hạn đăng ký nếu dùng riêng. Không dùng mật khẩu Google.
2. Chạy một lần tệp SQL trong [migrations](supabase/migrations/202612310001_catalog.sql) bằng SQL Editor. Bảng sci_catalog dùng RLS, mỗi tài khoản chỉ truy cập được hàng mang UID của mình. Kiểm tra thử bằng hai người dùng trước khi đưa dữ liệu thực lên. Dữ liệu danh mục có giới hạn dưới 10 MB theo kích thước JSON trong SQL.
3. Dùng **Project Ref** và **publishable key** bắt đầu bằng sb_publishable_ của dự án tại mục Kết nối. Không sử dụng service role hoặc khóa bí mật. Đăng nhập lại nếu phiên hết hạn. Trong trình duyệt, chỉ sử dụng bản triển khai trên nguồn mà bạn tin cậy.
4. Để bật AI, đặt OPENAI_API_KEY trong Edge Function Secrets của Supabase. Tùy chọn SCI_MODEL (mặc định gpt-4.1-mini) và SCI_ORIGINS (danh sách origin ngăn cách bằng dấu phẩy, mặc định https://netzerolabs.github.io,http://127.0.0.1:8765). Không commit khóa hay tệp .env. Từ gốc dự án chạy `supabase functions deploy ask --project-ref YOUR_PROJECT_REF`. Function xác thực token với Auth trong mã trước khi gọi mô hình.
5. Cấp hạn mức bằng cách thêm hàng trong sci_ai_access ở Table Editor. Đặt owner bằng UUID của tài khoản, remaining bằng số lần gọi được phép. Mỗi lần xử lý hợp lệ trừ một lượt trước khi gọi API, kể cả khi API lỗi. Không cấp lượt mặc định. Chi phí tùy tài khoản API. Mã 401 yêu cầu đăng nhập lại, 429 báo cần kiểm tra hạn mức, 503 thường do thiếu khóa.
6. Mở sách có văn bản, tìm cụm từ đặc trưng, xem các đoạn trích rồi xác nhận gửi nếu phù hợp. Đối chiếu câu trả lời với số nguồn. Không gửi tài liệu nhạy cảm nếu chưa có quyền.

Quyền của plugin trong ChatGPT độc lập với phiên đăng nhập của ứng dụng web. Chỉ chia sẻ mã nguồn và hướng dẫn, không đưa bảng Google riêng hoặc JSON sao lưu lên kho công khai.
