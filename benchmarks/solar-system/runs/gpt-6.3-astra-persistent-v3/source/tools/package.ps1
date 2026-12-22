# Create a new portable release from the source checkout and its verification files.
[CmdletBinding()]
param([string]$ArchiveName = 'Orbitarium-v3-delivery.zip')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ([IO.Path]::GetFileName($ArchiveName) -ne $ArchiveName -or -not $ArchiveName.EndsWith('.zip')) { throw 'Use a ZIP file name within the project.' }
$Target = Join-Path $Root $ArchiveName
if (Test-Path -LiteralPath $Target) { throw "Archive already exists at $Target" }
$Items = [ordered]@{}
function Add-DeliveryTree([string]$Folder,[string]$Prefix) {
    $Tree = Join-Path $Root $Folder
    foreach ($File in (Get-ChildItem -Recurse -File -LiteralPath $Tree | Sort-Object FullName)) {
        $Entry = $Prefix + $File.FullName.Substring($Tree.Length + 1).Replace('\','/')
        $Items.Add($Entry,$File.FullName)
    }
}
$Items.Add('README.md',(Join-Path $Root 'tools/START.md'))
Add-DeliveryTree 'dist' ''
Add-DeliveryTree 'verification' 'verification/'
foreach ($Folder in @('src','public','tests','tools')) { Add-DeliveryTree $Folder "source/$Folder/" }
foreach ($Name in @('README.md','ASSET-LICENSES.md','package.json','package-lock.json','index.html')) {
    $Items.Add("source/$Name",(Join-Path $Root $Name))
}
foreach ($Key in $Items.Keys) {
    if ($Key -match '(^|/)(refs|brief|node_modules|output|\.git)(/|$)') { throw "Unexpected file $Key" }
}
$Zip = [IO.Compression.ZipFile]::Open($Target,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($Name in $Items.Keys) {
        $Level = [System.IO.Compression.CompressionLevel]::Optimal
        if ($Name -match '\.(png|jpg|webm|woff2)$') { $Level = [System.IO.Compression.CompressionLevel]::NoCompression }
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($Zip,$Items[$Name],$Name,$Level) | Out-Null
    }
} finally { $Zip.Dispose() }

# Read every member back and compare it with the intended local file.
$Check = [IO.Compression.ZipFile]::OpenRead($Target)
try {
    if ($Check.Entries.Count -ne $Items.Count) { throw 'Archive file count differs' }
    foreach ($Name in $Items.Keys) {
        $InputFile = $Check.GetEntry($Name).Open()
        try { $Actual = (Get-FileHash -InputStream $InputFile -Algorithm SHA256).Hash } finally { $InputFile.Dispose() }
        $Expected = (Get-FileHash -LiteralPath $Items[$Name] -Algorithm SHA256).Hash
        if ($Expected -ne $Actual) { throw "Archive content differs for $Name" }
    }
    Write-Output "Verified $($Check.Entries.Count) archive entries."
} finally { $Check.Dispose() }
Get-Item -LiteralPath $Target | Select-Object FullName,Length
Get-FileHash -LiteralPath $Target -Algorithm SHA256 | Format-List