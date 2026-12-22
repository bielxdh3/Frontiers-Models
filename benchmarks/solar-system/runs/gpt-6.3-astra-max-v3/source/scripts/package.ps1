$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$stage = Join-Path $root ('output/packages-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage -Force | Out-Null
$site = Join-Path $stage 'Orbitarium-WebGPU.zip'
$project = Join-Path $stage 'Orbitarium-project.zip'
[System.IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $root 'dist'), $site)
$archive = [System.IO.Compression.ZipFile]::Open($project,'Create')
try {
    foreach ($part in 'index.html','src','assets','scripts','package.json','package-lock.json','README.md','ASSET-LICENSES.md','verification') {
        $files = Get-ChildItem -LiteralPath (Join-Path $root $part) -File -Recurse
        foreach ($file in $files) {
            $entry = [System.IO.Path]::GetRelativePath($root, $file.FullName).Replace('\','/')
            $level = if ($file.Extension -in @('.jpg','.webm','.png','.woff2')) { 'NoCompression' } else { 'Optimal' }
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entry, $level) | Out-Null
        }
    }
} finally { $archive.Dispose() }
foreach ($path in $site,$project) {
    $check = [System.IO.Compression.ZipFile]::OpenRead($path)
    try {
        if ($null -eq $check.GetEntry('index.html') -or $check.Entries.FullName -match '^refs/') {throw 'Unexpected archive layout'}
        if ($path -eq $project -and $null -eq $check.GetEntry('verification/toolbox.webm')) {throw 'Missing recordings'}
        foreach ($entry in $check.Entries) {
            $stream = $entry.Open()
            try { $stream.CopyTo([System.IO.Stream]::Null) } finally { $stream.Dispose() }
        }
        Write-Output ('{0}   {1} files   {2:N2} MiB' -f $path,$check.Entries.Count,((Get-Item -LiteralPath $path).Length/1MB))
    } finally { $check.Dispose() }
    Copy-Item -LiteralPath $path -Destination $root -Force
}
