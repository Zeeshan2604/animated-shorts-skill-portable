@echo off
rem Double-click (Windows) -> pick a video -> checks -> render on THIS computer. Uses system Node.js (or tools\node if present).
setlocal EnableDelayedExpansion
set "ROOT=%~dp0"
if exist "%ROOT%tools\node\node.exe" set "PATH=%ROOT%tools\node;%PATH%"
set "PATH=%ROOT%tools\ffmpeg;%ROOT%tools\python;%ROOT%tools\whisper;%PATH%"
cd /d "%ROOT%studio"

where node >nul 2>nul || (echo Node.js not found on PATH. Install Node.js LTS from https://nodejs.org & pause & exit /b 1)
if not exist "node_modules\remotion" (echo Missing studio\node_modules. Run npm ci inside studio\ first. & pause & exit /b 1)

set N=0
for /d %%D in (src\videos\*) do (
  set "NAME=%%~nxD"
  if not "!NAME:~0,1!"=="_" (
    set /a N+=1
    set "VID!N!=%%~nxD"
  )
)
if %N%==0 (echo No videos found in studio\src\videos & pause & exit /b 1)
echo Videos:
for /l %%I in (1,1,%N%) do echo   %%I^) !VID%%I!
if %N%==1 (set n=1) else (set /p n=Which video? )
set "VIDEO=!VID%n%!"
if "%VIDEO%"=="" (echo Invalid choice. & pause & exit /b 1)

echo == checks ==
if not exist out mkdir out
node node_modules\tsx\dist\cli.mjs --tsconfig src/videos/%VIDEO%/tsconfig.json src/engine/check/gates.ts
if errorlevel 1 (echo CHECKS FAILED - send this window to the agent. & pause & exit /b 1)

echo 1^) Preview (540x960)   2^) Full HD (1080x1920)
set /p c=Choose 1 or 2: 
if "%c%"=="2" (set COMP=Video& set SUF=full) else (set COMP=Preview& set SUF=preview)

set "F=out\%VIDEO%_%SUF%.mp4"
for %%X in (b c d e f g h i j k) do if exist "!F!" set "F=out\%VIDEO%_%SUF%_%%X.mp4"

node node_modules\@remotion\cli\remotion-cli.js render src/index.ts %COMP% "%F%" --codec h264 --concurrency=2
if errorlevel 1 (echo RENDER FAILED - send this window to the agent. & pause & exit /b 1)
echo Saved: studio\%F%
start "" explorer "%ROOT%studio\out"
pause
