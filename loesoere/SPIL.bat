@echo off
rem Starter den bedste udgave af Loesoere indtil nu. Ingen menu, direkte i rummet.
setlocal
cd /d "%~dp0"

set "SPIL=game"
if exist "spilbar\game\project.godot" set "SPIL=spilbar\game"
if exist "spilbar\loesoere\game\project.godot" set "SPIL=spilbar\loesoere\game"

if defined GODOT if exist "%GODOT%" goto fundet
set "GODOT="
for %%F in (tools\godot\Godot_v4.8*win64.exe Godot_v4.8*win64.exe) do set "GODOT=%%~fF"
if defined GODOT goto fundet
for /f "delims=" %%F in ('where godot 2^>nul') do set "GODOT=%%F"
if defined GODOT goto fundet

echo Godot 4.8 blev ikke fundet.
echo.
echo  1. Hent "Godot Engine 4.8 - Windows 64-bit, Standard" paa godotengine.org
echo  2. Pak zip-filen ud, og laeg exe-filen i mappen tools\godot
echo  3. Start SPIL.bat igen
echo.
pause
exit /b 1

:fundet
if not exist "%SPIL%\.godot\imported" (
  echo Foerste start: goer filerne klar. Det tager et oejeblik ...
  "%GODOT%" --headless --path "%SPIL%" --import
)
start "" "%GODOT%" --path "%SPIL%"
