# Scihub · Thư viện cá nhân

Ứng dụng web tiếng Việt, chạy trực tiếp bằng HTML, CSS và JavaScript. Không cần máy chủ cơ sở dữ liệu.

## Chạy riêng trên máy Windows

Tải ZIP từ GitHub, giải nén, mở Terminal trong thư mục chứa index.html và chạy `py -m http.server 8765 --bind 127.0.0.1`. Mở http://127.0.0.1:8765 và dùng cố định địa chỉ này. Có thể triển khai các tệp tĩnh lên một tên miền riêng.

## Bảo quản dữ liệu

Dữ liệu IndexedDB gắn với hồ sơ trình duyệt và nguồn web (giao thức, tên miền, cổng). Các tab cùng nguồn và hồ sơ dùng chung dữ liệu. Không có đăng nhập hay mã hóa. Nên dùng nguồn riêng vì các ứng dụng cùng nguồn có thể truy cập cùng kho. Xóa dữ liệu trang, hết dung lượng hoặc đóng cửa sổ riêng tư có thể làm mất dữ liệu. Sao lưu cả tệp số trước khi đổi máy. Không đưa bản sao lưu hoặc dữ liệu thật lên GitHub.
