@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 请安装 Node.js 20.10 或更新版本后重试。
  pause
  exit /b 1
)
node scripts\start.mjs --open
if errorlevel 1 pause
