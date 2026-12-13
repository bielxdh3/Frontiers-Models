param([string]$Destination = 'Cala-dOro-web.zip')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$Source = (Resolve-Path -LiteralPath (Join-Path $Root 'dist')).Path
$Evidence = Get-Content -LiteralPath (Join-Path $Root 'verification\build.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$Run = Get-Content -LiteralPath (Join-Path $Root 'verification\tests.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($Run.errors.Count -gt 0 -or $Run.checks[-1].label -notmatch 'Evidence completeness') { throw 'Run verification before packaging.' }
if ($Destination -ne [System.IO.Path]::GetFileName($Destination) -or -not $Destination.EndsWith('.zip')) { throw 'Use a ZIP filename.' }
$ZipPath = Join-Path $Root $Destination
if (Test-Path -LiteralPath $ZipPath) { throw 'A package with this name already exists. Use another output name.' }
$Archive = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($Entry in $Evidence.files) {
        $InputPath = [System.IO.Path]::GetFullPath((Join-Path $Source $Entry.name))
        if (-not $InputPath.StartsWith($Source+[System.IO.Path]::DirectorySeparatorChar) -or $Entry.name -match 'refs/|racing-v4|node_modules') {throw 'Bad archive entry'}
        if ((Get-FileHash -Algorithm SHA256 -LiteralPath $InputPath).Hash -ne $Entry.sha256) {throw ('Changed after verification ' + $Entry.name)}
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($Archive, $InputPath, $Entry.name, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $Archive.Dispose() }
$Check = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
try {
    if ($Check.Entries.Count -ne $Evidence.files.Count -or -not $Check.GetEntry('index.html')) {throw 'Invalid package listing'}
    foreach ($Entry in $Evidence.files) {
        $File = $Check.GetEntry($Entry.name)
        $Stream = $File.Open()
        $Digest = [System.Security.Cryptography.SHA256]::Create()
        try { $Hash = ([BitConverter]::ToString($Digest.ComputeHash($Stream))).Replace('-','') } finally { $Stream.Dispose(); $Digest.Dispose() }
        if ($Hash -ne $Entry.sha256) { throw ('Archive checksum mismatch ' + $Entry.name) }
    }
    [pscustomobject]@{Files=$Check.Entries.Count;Bytes=(Get-Item -LiteralPath $ZipPath).Length;SHA256=(Get-FileHash -LiteralPath $ZipPath -Algorithm SHA256).Hash}
} finally { $Check.Dispose() }
