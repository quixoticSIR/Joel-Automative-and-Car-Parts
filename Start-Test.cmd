@echo off
setlocal
cd /d "%~dp0"
where dotnet >nul 2>nul || goto :sdk
dotnet --list-sdks | findstr /b "10." >nul || goto :sdk
where node >nul 2>nul || goto :node
where npm.cmd >nul 2>nul || goto :node
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22 || (a===22 && b>=12) ? 0 : 1)" || goto :node
pushd "frontend\carparts-web" || goto :failed
if exist "node_modules\.bin\vite.cmd" goto :ready
call npm.cmd ci
if errorlevel 1 goto :failed
:ready
popd
set "ConnectionStrings__DefaultConnection=Data Source=carparts.practice.db"
if not defined CARPARTS_ADMIN_PASSWORD goto :passwords
if not defined CARPARTS_SALES_PASSWORD goto :passwords
goto :launch
:passwords
echo For a new practice database, choose passwords in PowerShell:
echo $env:CARPARTS_ADMIN_PASSWORD = Read-Host "Admin password" -MaskInput
echo $env:CARPARTS_SALES_PASSWORD = Read-Host "Sales password" -MaskInput
echo Then run .\Start-Test.cmd in that same PowerShell 7 window.
goto :failed
:launch
start "Uncle Joel - test API" /D "%~dp0backend\CarParts.API" cmd /k dotnet run --launch-profile http
echo Waiting for the API to start. The first run may need to download packages.
powershell -NoProfile -Command "$end=(Get-Date).AddMinutes(5); do {try {$r=Invoke-WebRequest -UseBasicParsing http://localhost:5252/api/parts -TimeoutSec 2 -ErrorAction Stop} catch {if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) {exit 0}}; Start-Sleep -Seconds 1} while ((Get-Date) -lt $end); exit 1"
if errorlevel 1 goto :apierror
cd /d "%~dp0frontend\carparts-web"
call npm.cmd run dev -- --open /pos
pause
exit /b
:sdk
echo Install the .NET 10 SDK, then run this file again.
goto :failed
:node
echo Install Node.js 22.12 or later with npm, then run this file again.
goto :failed
:apierror
echo The API did not start. Check the test API window for its error.
:failed
pause
exit /b 1
