@echo off
rem Sign the engine list and KoalaCut's update feed with the Khalm Coast Labs key.
rem Double-click: signs manifest.json, and updates.json if it's here.
rem Drag files onto this: signs those as well (each gets a .sig next to it).
rem The private key comes from KOALACUT_SIGNING_KEY (see README.md). It never leaves this PC.
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js isn't installed or isn't on the PATH. & goto :fail)
echo Signing the engine list (manifest.json)...
node tools\sign.mjs || goto :fail
if exist updates.json (
  echo Signing the update feed ^(updates.json^)...
  node tools\sign-file.mjs updates.json || goto :fail
)
:next
if "%~1"=="" goto :done
echo Signing %~nx1...
node tools\sign-file.mjs "%~1" || goto :fail
shift
goto :next
:done
echo.
echo All signed. Commit each file together with its .sig.
pause
exit /b 0
:fail
echo.
echo Not signed - read the message above.
pause
exit /b 1
