param([string]$Name = 'StreamersPoint-Ready.zip')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if ($Name -notmatch '^StreamersPoint-[A-Za-z0-9-]+\.zip$'){throw 'Use StreamersPoint-NAME.zip'}
$output=Join-Path (Split-Path -Parent $PWD.Path) $Name
if(Test-Path -LiteralPath $output){throw 'Choose a new package name'}
$secrets=@()
foreach($f in '.env.local','.env.server','.env.watch','.env'){
 if(Test-Path -LiteralPath $f){
  foreach($line in Get-Content -LiteralPath $f){
   if($line -match '^\s*(?:export\s+)?[A-Za-z_0-9]*(?:SECRET|PASSWORD|DB_OWNER|TOKEN|KEY|SMTP_URL|DATABASE_URL|CLIENT_ID|PILOT_EMAILS)\s*=(.+)$'){
    $value=$Matches[1].Trim().Trim('"').Trim("'")
    if($value.Length -ge 8){$secrets+=$value}
   }
  }
 }
}
function Test-ReleaseContent([byte[]]$bytes,[string]$name){
 foreach($encoding in [Text.Encoding]::UTF8,[Text.Encoding]::Unicode){
  $data=$encoding.GetString($bytes)
  foreach($secret in $secrets){if($data.Contains($secret)){throw "Private setting in $name"}}
 }
}
$files=@('src','public','migrations','scripts','tests','deploy','compose.json','SUNUCU.md','README.md','PLAN.md','PILOT.md','Kick-Ayar.exe','next.config.mjs','drizzle.config.ts','tsconfig.json','package.json','package-lock.json','.gitattributes','.gitignore','.env.example','Dockerfile','.dockerignore','.github','Baslat.cmd','Eposta-Kur.cmd','Dogrulama.cmd','Durdur.cmd','Durum.cmd','Kick-Kur.cmd','Yayin-Kontrol.cmd','Yedek-Kontrol.cmd','Yedekle.cmd','Yeniden-Baslat.cmd','Yonetici-Kur.cmd','Sunucu-Kontrol.cmd')
$expected=@{}
foreach($f in $files){
 foreach($item in (Get-ChildItem -LiteralPath $f -Recurse -File -Force)){
  $nameInZip=$item.FullName.Substring($PWD.Path.Length+1) -replace '\\','/'
  if($nameInZip -match '(^|/)(\.env(?!\.example$)|\.local/|node_modules/|\.next/|.*\.(log|dump|tgz|part|pem|key|zip)$)'){throw "Unexpected file $nameInZip"}
  if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Unexpected link $nameInZip"}
  $bytes=[IO.File]::ReadAllBytes($item.FullName)
  Test-ReleaseContent $bytes $nameInZip
  $expected[$nameInZip]=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes))
 }
}
$staging=Join-Path $PWD.Path ('.local/staging-'+[guid]::NewGuid().ToString()+'.zip')
[IO.Directory]::CreateDirectory((Split-Path -Parent $staging))|Out-Null
Compress-Archive -LiteralPath $files -DestinationPath $staging
$z=[IO.Compression.ZipFile]::OpenRead($staging)
try{
 foreach($entry in $z.Entries){
 $path=$entry.FullName -replace '\\','/'
 if(!$entry.Name){continue}
 $stream=$entry.Open()
 try{if($expected[$path] -ne [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream))){throw "Invalid file $path"}}finally{$stream.Dispose()}
 $expected.Remove($path)
 }
 if($expected.Count){throw "Incomplete archive"}
 Write-Output "Verified $($z.Entries.Count) entries"
} finally {$z.Dispose()}
[IO.File]::Move($staging,$output)
Write-Output $Name
