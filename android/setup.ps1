function Get-CnDigest([string]$FileName){
 $stream=[IO.File]::OpenRead($FileName)
 $sha=[Security.Cryptography.SHA256]::Create()
 try {return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','')} finally {$sha.Dispose();$stream.Dispose()}
}

$ErrorActionPreference='Stop'
$node=(Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if(!$node -or [int](& $node -p "process.versions.node.split('.')[0]") -lt 24){
 if((Read-Host 'Node.js 24+ required. Download portable Node.js 24.14.0 from nodejs.org? [y/N]') -ne 'y'){throw 'Please install Node.js 24 or later.'}
 $node=Join-Path $PSScriptRoot 'node.exe'
 [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
 Invoke-WebRequest -UseBasicParsing 'https://nodejs.org/dist/v24.14.0/win-x64/node.exe' -OutFile $node
 if((Get-CnDigest $node) -ne '63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088'){throw 'Node.js verification failed.'}
}
$base=Split-Path -LiteralPath $env:PATCH_FILE
Set-Location -LiteralPath $PSScriptRoot
$m=Get-Content -LiteralPath "$PSScriptRoot\android.json" -Raw|ConvertFrom-Json
$out=Join-Path $base ($m.slug+'-'+$m.version+'-ZH-CN.apk')
if(Test-Path -LiteralPath $out){throw 'Output exists. Move the old Chinese APK first.'}
$apk=Get-ChildItem -LiteralPath $base -Filter *.apk -File|Where-Object { $_.Name -notlike '*-ZH-CN.apk' -and (Get-CnDigest $_.FullName) -eq $m.sha256 }|Select-Object -First 1
if(!$apk){throw "Cannot find original APK for $($m.slug) $($m.version) beside BAT. Check SHA256 in README."}
$java=(Get-Command java.exe -CommandType Application -ErrorAction SilentlyContinue|Select-Object -First 1).Source
$keytool=(Get-Command keytool.exe -CommandType Application -ErrorAction SilentlyContinue|Select-Object -First 1).Source
if(!$java -or !$keytool){throw 'Please install JDK 17 or newer, including java and keytool on PATH.'}
$homeDir=Join-Path $env:LOCALAPPDATA 'ItchChinesePatch'
[void][IO.Directory]::CreateDirectory($homeDir)
$tools=@("$env:ANDROID_HOME\build-tools\35.0.0","$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0","$homeDir\sdk35\android-15")|Where-Object { (Test-Path -LiteralPath "$_\lib\apksigner.jar") -and (Test-Path -LiteralPath "$_\zipalign.exe") }|Select-Object -First 1
if(!$tools){
 if((Read-Host 'Download Google Android Build Tools 35.0.0 from dl.google.com? [y/N]') -ne 'y'){throw 'Android Build Tools required.'}
 [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
 $zipFile="$PSScriptRoot\build.zip"
 Invoke-WebRequest -UseBasicParsing 'https://dl.google.com/android/repository/build-tools_r35_windows.zip' -OutFile $zipFile
 if((Get-CnDigest $zipFile) -ne '5753C679A1B90BCF6FBC9945A2CE39DFB9E74F1DF0831A1E1866AE5B594326F0'){throw 'SDK verification failed.'}
 Expand-Archive -LiteralPath $zipFile -DestinationPath "$homeDir\sdk35" -Force
 $tools="$homeDir\sdk35\android-15"
}
& $node "$PSScriptRoot\apk.js" $apk.FullName "$PSScriptRoot\raw.apk"
if($LASTEXITCODE){throw 'Patch failed.'}
& "$tools\zipalign.exe" -P 16 4 raw.apk aligned.apk
if($LASTEXITCODE){throw 'Alignment failed.'}
$store="$homeDir\$($m.slug).p12"
$secret="$store.txt"
if(!(Test-Path -LiteralPath $store)){
 $env:CN_KEY_PASS=[guid]::NewGuid().ToString('N')
 [IO.File]::WriteAllText($secret,$env:CN_KEY_PASS)
 & $keytool -genkeypair -keystore $store -storetype PKCS12 -storepass:env CN_KEY_PASS -alias patch -dname 'CN=Local Chinese Patch' -keyalg RSA -keysize 3072 -validity 10000
 if($LASTEXITCODE){throw 'Key generation failed.'}
}
$env:CN_KEY_PASS=[IO.File]::ReadAllText($secret)
& $java -jar "$tools\lib\apksigner.jar" sign --ks $store --ks-pass env:CN_KEY_PASS --v4-signing-enabled false --out signed.apk aligned.apk
if($LASTEXITCODE){throw 'Signing failed.'}
$env:CN_KEY_PASS=$null
& $java -jar "$tools\lib\apksigner.jar" verify --verbose signed.apk
if($LASTEXITCODE){throw 'Signature verification failed.'}
& "$tools\zipalign.exe" -c -P 16 4 signed.apk
if($LASTEXITCODE){throw 'APK alignment check failed.'}
[IO.File]::Copy("$PSScriptRoot\signed.apk",$out,$false)
Write-Host "OK: $out"
