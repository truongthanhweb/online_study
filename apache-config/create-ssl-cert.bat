@echo off
echo Creating SSL certificate for sr-pacific.vn...

REM Change to XAMPP Apache bin directory
cd /d "F:\xampp\apache\bin"

REM Create SSL certificate using OpenSSL
openssl req -x509 -nodes -newkey rsa:2048 -keyout "..\conf\ssl.key\sr-pacific.vn.key" -out "..\conf\ssl.crt\sr-pacific.vn.crt" -days 365 -subj "/C=VN/ST=HCM/L=HoChiMinh/O=SR-Pacific/CN=sr-pacific.vn"

echo.
echo SSL Certificate created successfully!
echo Certificate: F:\xampp\apache\conf\ssl.crt\sr-pacific.vn.crt
echo Private Key: F:\xampp\apache\conf\ssl.key\sr-pacific.vn.key
echo.
echo Next steps:
echo 1. Copy the VirtualHost configuration to httpd-vhosts.conf
echo 2. Enable required Apache modules
echo 3. Restart Apache
echo.
pause
