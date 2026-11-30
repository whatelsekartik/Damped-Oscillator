$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$outputDirectory = Split-Path $projectRoot -Parent
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$zipPath = Join-Path $outputDirectory "Damped-Oscillator-$timestamp.zip"
$excludedDirectories = @(".git", "node_modules", ".venv", ".qodo", "__pycache__", ".pytest_cache", ".env", ".cache", ".vite", "coverage")
$pendingDirectories = [System.Collections.Generic.Stack[string]]::new()
$projectFiles = [System.Collections.Generic.List[System.IO.FileInfo]]::new()
$pendingDirectories.Push($projectRoot)

while ($pendingDirectories.Count -gt 0) {
    $currentDirectory = $pendingDirectories.Pop()
    foreach ($item in Get-ChildItem -LiteralPath $currentDirectory -Force) {
        if ($item.PSIsContainer) {
            if (
                $item.Name -notin $excludedDirectories -and
                -not $item.Name.StartsWith(".env.")
            ) {
                $pendingDirectories.Push($item.FullName)
            }
        } elseif (
            $item.Extension -ne ".zip" -and
            $item.Name -ne ".env" -and
            -not $item.Name.StartsWith(".env.") -and
            -not $item.Name.EndsWith(".env")
        ) {
            $projectFiles.Add($item)
        }
    }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open(
    $zipPath,
    [System.IO.Compression.ZipArchiveMode]::Create
)

try {
    foreach ($file in $projectFiles) {
        $relativePath = $file.FullName.Substring($projectRoot.Length).TrimStart("\")
        $entryName = $relativePath.Replace("\", "/")
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $archive,
            $file.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
} finally {
    $archive.Dispose()
}

Write-Output "Created clean project archive: $zipPath"
