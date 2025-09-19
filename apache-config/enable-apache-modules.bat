@echo off
echo Checking and enabling required Apache modules...

set HTTPD_CONF="F:\xampp\apache\conf\httpd.conf"
set BACKUP_CONF="F:\xampp\apache\conf\httpd.conf.backup"

REM Create backup
copy %HTTPD_CONF% %BACKUP_CONF%
echo Backup created: %BACKUP_CONF%

REM Enable required modules
echo Enabling Apache modules...

REM Enable SSL module
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#LoadModule ssl_module', 'LoadModule ssl_module' | Set-Content %HTTPD_CONF%"

REM Enable proxy modules
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#LoadModule proxy_module', 'LoadModule proxy_module' | Set-Content %HTTPD_CONF%"
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#LoadModule proxy_http_module', 'LoadModule proxy_http_module' | Set-Content %HTTPD_CONF%"

REM Enable rewrite module
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#LoadModule rewrite_module', 'LoadModule rewrite_module' | Set-Content %HTTPD_CONF%"

REM Enable headers module
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#LoadModule headers_module', 'LoadModule headers_module' | Set-Content %HTTPD_CONF%"

REM Enable SSL config
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#Include conf/extra/httpd-ssl.conf', 'Include conf/extra/httpd-ssl.conf' | Set-Content %HTTPD_CONF%"

REM Enable vhosts
powershell -Command "(Get-Content %HTTPD_CONF%) -replace '#Include conf/extra/httpd-vhosts.conf', 'Include conf/extra/httpd-vhosts.conf' | Set-Content %HTTPD_CONF%"

echo.
echo Apache modules enabled successfully!
echo.
echo Next steps:
echo 1. Add VirtualHost configuration to httpd-vhosts.conf
echo 2. Create SSL certificate
echo 3. Restart Apache in XAMPP Control Panel
echo.
pause
