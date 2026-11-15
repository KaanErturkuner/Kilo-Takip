@echo off
chcp 65001 >nul
title Kilo Takip - Telefon

rem Telefonu acan asil is burada: tools\telefon.ps1
set "SCRIPT=C:\dev\claude\Kilo Takip\kilo-takip\tools\telefon.ps1"

:menu
cls
echo.
echo   KILO TAKIP - TELEFON SECIMI
echo   ===========================
echo.
echo     1  Normal telefon    (Pixel 7)
echo     2  Kucuk ekran       (Pixel 4a)
echo     3  Tablet            (Pixel Tablet)
echo     4  Samsung S24+      (1440x3120)
echo.
echo     5  Son APK'yi acik telefona kur
echo     0  Cikis
echo.
set "CIHAZ="
set /p "SECIM=  Secimin: "

if "%SECIM%"=="1" set "CIHAZ=normal"
if "%SECIM%"=="2" set "CIHAZ=kucuk"
if "%SECIM%"=="3" set "CIHAZ=tablet"
if "%SECIM%"=="4" set "CIHAZ=samsung"
if "%SECIM%"=="5" goto kur
if "%SECIM%"=="0" exit /b

if not defined CIHAZ goto menu

echo.
echo   Aciliyor... ilk acilis 1 dakika surebilir.
powershell -ExecutionPolicy Bypass -File "%SCRIPT%" %CIHAZ%
goto son

:kur
echo.
echo   APK kuruluyor. Acik telefon yoksa Pixel 7 acilir.
powershell -ExecutionPolicy Bypass -File "%SCRIPT%" normal -Kur

:son
echo.
echo   Bitti. Bu pencereyi kapatabilirsin; telefon acik kalir.
pause >nul
