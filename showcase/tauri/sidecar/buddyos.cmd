@echo off
setlocal
set "NODE=%~dp0..\src-tauri\binaries\buddyos-node-x86_64-pc-windows-msvc.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" "%~dp0cli.mjs" %*
exit /b %ERRORLEVEL%
