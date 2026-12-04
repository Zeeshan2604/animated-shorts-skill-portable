@echo off
setlocal
echo ============================================================
echo  AnimatedShorts Studio - Windows Electron Portable Builder
echo ============================================================
echo.
echo [1/4] Checking Node.js and installing app dependencies...
where node >nul 2>nul || (echo ERROR: Node.js 20+ is required on the build machine. & pause & exit /b 1)
call npm install || exit /b 1

echo.
echo [2/4] Building production Vite frontend (dist/)...
call npm run build || exit /b 1

echo.
echo [3/4] Installing Electron & electron-builder locally (dev-only)...
call npm install --no-save electron electron-builder || exit /b 1

echo.
echo [4/4] Packaging portable folder (release\win-unpacked\) and portable .exe...
call npx electron-builder --win dir portable --config electron-builder.yml || exit /b 1

echo.
echo DONE!
echo - Portable folder (copy to any PC): release\win-unpacked\
echo - Single portable EXE:              release\AnimatedShortsStudio-Portable-*.exe
echo.
echo Optional local tools inside release\win-unpacked\resources\tools\:
echo   tools\ffmpeg\ffmpeg.exe  + ffprobe.exe   (audio/video normalization)
echo   tools\whisper\whisper-cli.exe + ggml-base.en.bin (offline Whisper sync)
echo   tools\python\python.exe                  (timeline.py word alignment)
echo.
pause
