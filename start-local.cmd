@echo off
setlocal
cd /d "%~dp0"
title soutest - Local preview
set "NODE_RUNTIME="
for %%N in (node.exe) do set "NODE_RUNTIME=%%~$PATH:N"
if not defined NODE_RUNTIME for /f "delims=" %%N in ('powershell.exe -NoProfile -Command "Get-AppxPackage OpenAI.CodexPrimaryRuntime* | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'} | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1"') do set "NODE_RUNTIME=%%N"
if not defined NODE_RUNTIME (
  echo Please install Node.js or open dist/index.html for offline use.
  pause
  exit /b 1
)
echo Keep this window open for the local server. Press Ctrl+C to stop.
"%NODE_RUNTIME%" "%~dp0server.cjs" 4175
if errorlevel 1 pause
