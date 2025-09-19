# Cấu hình Apache XAMPP cho sr-pacific.vn

## Vấn đề hiện tại
- `sr-pacific.vn` (port 80) → Hoạt động
- `sr-pacific.vn:5173` → Không hoạt động
- Truy cập qua IP bằng HTTP → Lỗi camera/microphone

## Giải pháp
Sử dụng Apache làm reverse proxy để:
- `sr-pacific.vn` (HTTP) → proxy về Vite dev server (5173)
- `https://sr-pacific.vn` (HTTPS) → proxy về Vite dev server (5173) + hỗ trợ camera/mic

## Các bước thực hiện

### 1. Bật các Apache modules cần thiết
```bash
# Chạy file batch này với quyền Administrator
.\enable-apache-modules.bat
```

### 2. Tạo SSL certificate
```bash
# Chạy file batch này
.\create-ssl-cert.bat
```

### 3. Cấu hình VirtualHost
Mở file `F:\xampp\apache\conf\extra\httpd-vhosts.conf` và thêm nội dung từ file `sr-pacific.conf`

Hoặc copy trực tiếp:
```bash
type sr-pacific.conf >> "F:\xampp\apache\conf\extra\httpd-vhosts.conf"
```

### 4. Restart Apache
- Mở XAMPP Control Panel
- Stop Apache
- Start Apache

### 5. Kiểm tra
- Truy cập: `http://sr-pacific.vn` → Sẽ proxy về Vite
- Truy cập: `https://sr-pacific.vn` → Sẽ proxy về Vite + hỗ trợ camera/mic

## Lưu ý
- Không cần mở port 5173 ra internet nữa
- Chỉ cần NAT port 80 và 443
- Vite dev server chỉ cần chạy local: `npm run dev`
- SSL certificate là self-signed, trình duyệt sẽ cảnh báo lần đầu

## Troubleshooting
- Nếu lỗi "AH00526: Syntax error": Kiểm tra cú pháp trong httpd-vhosts.conf
- Nếu không proxy được: Kiểm tra Vite có đang chạy trên 5173 không
- Nếu WebSocket/HMR không hoạt động: Kiểm tra mod_rewrite đã bật chưa
