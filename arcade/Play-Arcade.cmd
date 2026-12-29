@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 goto python
py -3 play.py
goto done
:python
python play.py
:done
if errorlevel 1 (
 echo The local arcade needs Python 3.8 or newer and a free port 8963.
 echo You can also use the game links in README.md.
 pause
)
