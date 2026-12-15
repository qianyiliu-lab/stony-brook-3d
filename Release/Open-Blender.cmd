@echo off
setlocal
set "app=%~dp0..\blender-4.5.17-windows-x64\blender.exe"
if exist "%app%" (
  start "" "%app%" "%~dp0model\StonyBrook.blend"
) else (
  start "" "%~dp0model\StonyBrook.blend"
)
