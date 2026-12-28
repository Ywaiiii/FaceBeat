@echo off
chcp 65001 >nul
set PYTHONUTF8=1
set "APP_DIR=%~dp0"

if not defined FACEBEAT_PY (
  if exist "%APP_DIR%.venv\Scripts\python.exe" (
    set "FACEBEAT_PY=%APP_DIR%.venv\Scripts\python.exe"
  ) else if exist "%APP_DIR%..\GNM\.venv\Scripts\python.exe" (
    set "FACEBEAT_PY=%APP_DIR%..\GNM\.venv\Scripts\python.exe"
  ) else (
    set "FACEBEAT_PY=python"
  )
)

cd /d "%APP_DIR%"
echo 正在启动 颜奏 FaceBeat（100%% 浏览器本地运算，请勿关闭此窗口）...
echo 浏览器将自动打开 http://127.0.0.1:8767
start "" /b cmd /c "timeout /t 1 /nobreak >nul && start http://127.0.0.1:8767"
"%FACEBEAT_PY%" -m http.server 8767 --bind 127.0.0.1
pause
