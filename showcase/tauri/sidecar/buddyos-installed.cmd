@echo off
setlocal
"%~dp0buddyos-node.exe" "%~dp0sidecar\cli.mjs" %*
exit /b %ERRORLEVEL%
