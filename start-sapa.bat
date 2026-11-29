@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "ROOT=%~dp0"
set "BACKEND_DIR=%ROOT%backend"
set "WEB_DIR=%ROOT%web"
set "MODE=%~1"

echo ==================================================
echo   SAPA Remaja AI - Local ^& LAN Launcher
echo ==================================================
echo.

if not exist "%BACKEND_DIR%\.venv\Scripts\python.exe" (
    echo [ERROR] Python venv not found at:
    echo   %BACKEND_DIR%\.venv\Scripts\python.exe
    echo Please create the venv and install backend requirements first.
    pause
    exit /b 1
)

if not exist "%WEB_DIR%\node_modules" (
    echo [ERROR] Frontend dependencies not found at:
    echo   %WEB_DIR%\node_modules
    echo Please run "npm install" inside "%WEB_DIR%" first.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\.env" (
    echo [INFO] Creating backend\.env from .env.example ^(SQLite mode^)...
    powershell -NoProfile -Command "(Get-Content '%BACKEND_DIR%\.env.example') -replace '^SAPA_DATABASE_URL=', '# SAPA_DATABASE_URL=' | Set-Content '%BACKEND_DIR%\.env'"
)

if not exist "%BACKEND_DIR%\sapa_demo.db" (
    findstr /B /C:"SAPA_DATABASE_URL=" "%BACKEND_DIR%\.env" >nul 2>&1
    if errorlevel 1 (
        echo [INFO] Initializing SQLite database and synthetic demo data...
        pushd "%BACKEND_DIR%"
        .venv\Scripts\python.exe -m alembic upgrade head
        if errorlevel 1 (
            popd
            echo [ERROR] Alembic migration failed.
            pause
            exit /b 1
        )
        .venv\Scripts\python.exe -m app.seed --reset
        if errorlevel 1 (
            popd
            echo [ERROR] Database seeding failed.
            pause
            exit /b 1
        )
        popd
    )
)

set "NEED_BUILD=0"
if /I "%MODE%"=="rebuild" set "NEED_BUILD=1"
if /I not "%MODE%"=="dev" (
    if not exist "%WEB_DIR%\.next\BUILD_ID" set "NEED_BUILD=1"
)

if "%NEED_BUILD%"=="1" (
    echo [INFO] Building frontend for LAN serving...
    pushd "%WEB_DIR%"
    call npm run build
    if errorlevel 1 (
        popd
        echo [ERROR] Frontend build failed.
        pause
        exit /b 1
    )
    popd
)

netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo [WARN] Port 8000 is already in use. Skipping backend launch.
) else (
    echo [INFO] Starting Backend on 0.0.0.0:8000...
    start "SAPA Remaja - Backend (8000)" /D "%BACKEND_DIR%" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000"
)

netstat -ano | findstr ":3100 " | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo [WARN] Port 3100 is already in use. Skipping frontend launch.
) else (
    if /I "%MODE%"=="dev" (
        echo [INFO] Starting Frontend ^(dev mode^) on 0.0.0.0:3100...
        start "SAPA Remaja - Frontend Dev (3100)" /D "%WEB_DIR%" cmd /k "npm run dev -- -H 0.0.0.0 -p 3100"
    ) else (
        echo [INFO] Starting Frontend ^(production mode^) on 0.0.0.0:3100...
        start "SAPA Remaja - Frontend (3100)" /D "%WEB_DIR%" cmd /k "npm start -- -H 0.0.0.0 -p 3100"
    )
)

echo.
echo Open in browser:
echo   Local:   http://localhost:3100
powershell -NoProfile -Command "$ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'vEthernet|VMware|VirtualBox|Loopback' }; if (-not $ips) { $ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } }; foreach ($ip in $ips) { Write-Host ('  Network (' + $ip.InterfaceAlias + '): http://' + $ip.IPAddress + ':3100') }"
echo   API Docs: http://localhost:8000/docs
echo.
echo Tips:
echo   - If another device on Wi-Fi/LAN cannot connect, allow port 3100 ^(Node.js^)
echo     in Windows Defender Firewall for Private networks.
echo   - Camera ^(/refleksi-visual^) on a phone needs HTTPS: run "npm run lan:https" in web and open https://^<IP^>:3443 ^(accept the certificate warning^).
echo   - Run "start-sapa.bat rebuild" after editing frontend files.
echo.
pause
