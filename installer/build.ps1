# Builds "Lumen Setup.exe" from the unpacked app that electron-builder makes:
#   .\installer\build.ps1 -App build\win-unpacked
param([Parameter(Mandatory)][string]$App, [string]$Icon = "$PSScriptRoot\..\_icons\icon.ico", [string]$Out = "$PSScriptRoot\..\build\installer")
$ErrorActionPreference = 'Stop'; $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"; $src = $PSScriptRoot; $stage = "$Out\Lumen"
if (-not (Test-Path "$App\Lumen.exe")) { throw "Lumen.exe is not in $App" }; if (Test-Path $stage) { throw "$stage is still there from an earlier build. Remove it first." }
New-Item -ItemType Directory -Force $stage | Out-Null; $version = (Get-Item "$App\Lumen.exe").VersionInfo.FileVersion
Get-ChildItem $App | Where-Object Name -notin 'Uninstall Lumen.exe', 'Uninstall.exe', 'files.txt' | Copy-Item -Destination $stage -Recurse
Set-Content "$Out\Version.cs" "using System.Reflection; [assembly: AssemblyTitle(`"Lumen Setup`")] [assembly: AssemblyProduct(`"Lumen`")] [assembly: AssemblyVersion(`"$version.0`")] [assembly: AssemblyFileVersion(`"$version.0`")] static class Build { public const string Version = `"$version`"; }" -Encoding UTF8
$common = '/nologo', '/optimize+', '/platform:x64', '/codepage:65001', "/win32icon:$Icon", "/win32manifest:$src\app.manifest", '/r:System.dll,System.Core.dll,System.Drawing.dll,System.Windows.Forms.dll,Microsoft.CSharp.dll'
$code = "$Out\Version.cs", "$src\Setup.cs", "$src\SetupWindow.cs", "$src\Look.cs", "$src\Pack.cs"
& $csc $common '/target:winexe' '/main:Setup' "/out:$stage\Uninstall.exe" $code; if ($LASTEXITCODE) { throw 'Uninstall.exe did not compile' }
& $csc '/nologo' '/optimize+' '/platform:x64' '/target:exe' '/r:System.dll,System.Core.dll' "/out:$Out\pack.exe" "$src\Pack.cs"; if ($LASTEXITCODE) { throw 'pack.exe did not compile' }
& "$Out\pack.exe" $stage "$Out\payload.bin"; if ($LASTEXITCODE) { throw 'The files could not be packed' }
& $csc $common '/target:winexe' '/main:Setup' "/resource:$Out\payload.bin,payload.bin" "/out:$Out\Lumen Setup.exe" $code; if ($LASTEXITCODE) { throw 'The installer did not compile' }
"Built $Out\Lumen Setup.exe, version $version, $([math]::Round((Get-Item "$Out\Lumen Setup.exe").Length / 1MB)) MB"
