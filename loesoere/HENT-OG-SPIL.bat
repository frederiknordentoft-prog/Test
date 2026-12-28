@echo off
rem Henter den nyeste udgave af Loesoere, hvis der er en, og starter spillet.
rem Filen kan ligge hvor som helst. Spillet selv ligger i %LOCALAPPDATA%\Loesoere, og der skrives kun der.
setlocal
title Loesoere

set "REPO=frederiknordentoft-prog/test"
set "GREN=claude/pensive-hopper-hmqe5u"
set "BASE=%LOCALAPPDATA%\Loesoere"
set "CURL=%SystemRoot%\System32\curl.exe"
set "TAR=%SystemRoot%\System32\tar.exe"

if not exist "%BASE%" mkdir "%BASE%"
cd /d "%BASE%"
if errorlevel 1 goto fejl
if exist hent rmdir /s /q hent
mkdir hent

rem --- Godot hentes foerste gang, fra Godots egen side paa GitHub
if exist godot\Godot_v4.8-stable_win64.exe goto godot_ok
echo Henter Godot 4.8. Det sker kun foerste gang ...
"%CURL%" -fL --retry 3 -o hent\godot.zip "https://github.com/godotengine/godot/releases/download/4.8-stable/Godot_v4.8-stable_win64.exe.zip"
if errorlevel 1 goto intet_net
if not exist godot mkdir godot
"%TAR%" -xf hent\godot.zip -C godot
if not exist godot\Godot_v4.8-stable_win64.exe goto fejl
:godot_ok
set "GODOT=%BASE%\godot\Godot_v4.8-stable_win64.exe"

rem --- Er der en nyere udgave?
set "NY="
set "HAR="
if exist spil\version.txt set /p HAR=<spil\version.txt
echo Ser efter en ny udgave ...
"%CURL%" -fsL --max-time 20 -H "Accept: application/vnd.github.sha" -o hent\ny.txt "https://api.github.com/repos/%REPO%/commits/%GREN%"
if errorlevel 1 goto uden_ny
set /p NY=<hent\ny.txt
if not defined NY goto uden_ny
if "%NY%"=="%HAR%" goto nyeste

echo Henter den nyeste udgave ...
"%CURL%" -fL --retry 3 -o hent\spil.zip "https://github.com/%REPO%/archive/%NY%.zip"
if errorlevel 1 goto uden_ny
mkdir hent\ud
"%TAR%" -xf hent\spil.zip -C hent\ud --strip-components=2 "*/loesoere/*"
if errorlevel 1 goto fejl
if not exist hent\ud\game\project.godot goto fejl

rem --- Byt den gamle ud. Det, Godot har gjort klar foer, genbruges, saa det gaar hurtigere.
if exist gammel rmdir /s /q gammel
if exist spil move spil gammel >nul
if exist spil goto fejl
move hent\ud spil >nul
if not exist spil\game\project.godot goto fejl
if exist gammel\game\.godot move gammel\game\.godot spil\game\.godot >nul
echo Goer filerne klar. Foerste gang tager det et par minutter ...
"%GODOT%" --headless --path "%BASE%\spil\game" --import >hent\import.txt 2>&1
if not exist spil\game\.godot\imported goto fejl
>spil\version.txt echo %NY%
if exist gammel rmdir /s /q gammel
echo Du har nu den nyeste udgave: %NY:~0,7%
goto start

:nyeste
echo Du har allerede den nyeste udgave: %NY:~0,7%
goto start

:uden_ny
if not defined HAR goto intet_net
echo Kunne ikke hente en ny udgave. Starter den, du har.

:start
start "" "%GODOT%" --path "%BASE%\spil\game"
exit /b 0

:intet_net
echo.
echo Kunne ikke hente filerne. Er der forbindelse til nettet?
goto stop

:fejl
echo.
echo Noget gik galt, da filerne skulle laegges paa plads.
echo Luk spillet, hvis det er aabent, og proev igen.

:stop
echo.
pause
exit /b 1
