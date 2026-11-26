# Run this script from any location; it targets only generated/stale files in this project.
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

$obsolete = @(
  (Join-Path $projectRoot "apps\web\src\StaffAdminDashboard.jsx"),
  (Join-Path $projectRoot "apps\web\dist"),
  (Join-Path $projectRoot "apps\admin\dist"),
  (Join-Path $projectRoot "apps\support\dist"),
  (Join-Path $projectRoot "apps\web\node_modules\.vite"),
  (Join-Path $projectRoot "apps\admin\node_modules\.vite"),
  (Join-Path $projectRoot "apps\support\node_modules\.vite")
)

foreach ($path in $obsolete) {
  if (Test-Path -LiteralPath $path) {
    Remove-Item -LiteralPath $path -Recurse -Force
    Write-Host "Removed obsolete/generated item: $path"
  }
}

# .env.txt is a duplicate credential-file format, not a runtime env file.
# Keep normal .env files because local development may depend on them.
Get-ChildItem -LiteralPath $projectRoot -Recurse -Force -File -Filter ".env.txt" |
  Where-Object { $_.FullName -notmatch '[\\/](node_modules|\.git)[\\/]' } |
  ForEach-Object {
    Remove-Item -LiteralPath $_.FullName -Force
    Write-Host "Removed duplicate secret file: $($_.FullName)"
  }

Write-Host "Cleanup complete. Normal .env files and your backup folders were preserved."
