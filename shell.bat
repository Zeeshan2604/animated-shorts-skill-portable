@echo off
rem Opens a terminal in studio\ with portable python, ffmpeg, and whisper on PATH (uses system node).
set "ROOT=%~dp0"
if exist "%ROOT%tools\node\node.exe" set "PATH=%ROOT%tools\node;%PATH%"
set "PATH=%ROOT%tools\ffmpeg;%ROOT%tools\python;%ROOT%tools\whisper;%PATH%"
set "WHISPER_MODEL=%ROOT%tools\whisper\ggml-medium.en.bin"
cd /d "%ROOT%studio"
echo Portable tools ready: python, ffmpeg, ffprobe, whisper-cli  (model: %WHISPER_MODEL%)
echo   node   : uses system Node.js on PATH
echo   studio : node node_modules\@remotion\cli\remotion-cli.js studio src/index.ts
echo   sheet  : python src\engine\tools\sheet.py out\01_example_preview.mp4 out\sheets
cmd /k
