param(
  [int]$Port = 8080,
  [string]$RootDir = $PSScriptRoot
)

$ErrorActionPreference = "Stop"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".csv"  = "text/csv; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Server lokal aktif di $prefix" -ForegroundColor Green
Write-Host "Direktori root: $RootDir"
Write-Host "Tekan Ctrl+C untuk menghentikan server."

$fullRoot = [System.IO.Path]::GetFullPath($RootDir)

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $urlPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath)
      if ($urlPath -eq "/" -or $urlPath -eq "") {
        $urlPath = "/index.html"
      }

      $relativePath = $urlPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      $candidatePath = [System.IO.Path]::GetFullPath((Join-Path $fullRoot $relativePath))

      if (-not $candidatePath.StartsWith($fullRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
        continue
      }

      if (-not (Test-Path $candidatePath -PathType Leaf)) {
        $response.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $urlPath")
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
        continue
      }

      $ext = [System.IO.Path]::GetExtension($candidatePath).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }

      $fileBytes = [System.IO.File]::ReadAllBytes($candidatePath)
      $response.StatusCode = 200
      $response.ContentType = $contentType
      $response.ContentLength64 = $fileBytes.Length
      $response.AddHeader("Cache-Control", "no-cache")
      $response.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
    } catch {
      $response.StatusCode = 500
      $errBytes = [System.Text.Encoding]::UTF8.GetBytes("500 Internal Server Error")
      $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
    } finally {
      $response.OutputStream.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
