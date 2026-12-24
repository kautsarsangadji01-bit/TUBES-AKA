<#
.SYNOPSIS
  Ekstrak subset dataset asli LinkedIn Job Postings (postings.csv) menjadi JSON ringan
  agar aplikasi web lokal dapat memuat data secara cepat tanpa mem-parsing file 500+ MB di browser.
#>
param(
  [string]$InputCsv = (Join-Path $PSScriptRoot "..\postings.csv"),
  [string]$OutputJson = (Join-Path $PSScriptRoot "..\data\linkedin_postings_sample.json"),
  [int]$MaxRows = 2500
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $InputCsv)) {
  throw "File dataset asli tidak ditemukan: $InputCsv"
}

$outDir = Split-Path -Parent $OutputJson
if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

Add-Type -AssemblyName Microsoft.VisualBasic
$parser = New-Object Microsoft.VisualBasic.FileIO.TextFieldParser($InputCsv, [System.Text.Encoding]::UTF8)
$parser.TextFieldType = [Microsoft.VisualBasic.FileIO.FieldType]::Delimited
$parser.SetDelimiters(",")
$parser.HasFieldsEnclosedInQuotes = $true

$headers = $parser.ReadFields()
$idxJobId = [Array]::IndexOf($headers, "job_id")
$idxCompany = [Array]::IndexOf($headers, "company_name")
$idxTitle = [Array]::IndexOf($headers, "title")
$idxLocation = [Array]::IndexOf($headers, "location")
$idxWorkType = [Array]::IndexOf($headers, "formatted_work_type")
$idxExp = [Array]::IndexOf($headers, "formatted_experience_level")
$idxListed = [Array]::IndexOf($headers, "listed_time")
$idxOrigListed = [Array]::IndexOf($headers, "original_listed_time")
$idxUrl = [Array]::IndexOf($headers, "job_posting_url")

$records = New-Object System.Collections.Generic.List[object]
$scanned = 0

# Ambil sampel tersebar dari 10.000 baris pertama (setiap baris ke-4) agar variasi waktu merata
while (-not $parser.EndOfData -and $records.Count -lt $MaxRows) {
  $fields = $parser.ReadFields()
  $scanned++
  if (($scanned % 4) -ne 1) { continue }

  $title = if ($idxTitle -ge 0) { $fields[$idxTitle] } else { "" }
  if ([string]::IsNullOrWhiteSpace($title)) { continue }

  $records.Add([PSCustomObject]@{
    job_id = if ($idxJobId -ge 0) { $fields[$idxJobId] } else { "" }
    title = $title.Trim()
    company_name = if ($idxCompany -ge 0) { $fields[$idxCompany] } else { "" }
    listed_time = if ($idxListed -ge 0) { $fields[$idxListed] } else { "" }
    original_listed_time = if ($idxOrigListed -ge 0) { $fields[$idxOrigListed] } else { "" }
    location = if ($idxLocation -ge 0) { $fields[$idxLocation] } else { "" }
    work_type = if ($idxWorkType -ge 0) { $fields[$idxWorkType] } else { "" }
    experience_level = if ($idxExp -ge 0) { $fields[$idxExp] } else { "" }
    job_posting_url = if ($idxUrl -ge 0) { $fields[$idxUrl] } else { "" }
  })
}

$parser.Close()

$payload = [PSCustomObject]@{
  source = "postings.csv (LinkedIn Job Postings 2023-2024)"
  extracted_count = $records.Count
  scanned_rows = $scanned
  jobs = $records
}

$jsonText = $payload | ConvertTo-Json -Depth 4 -Compress
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($OutputJson, $jsonText, $utf8NoBom)

Write-Output "Berhasil mengekstrak $($records.Count) lowongan kerja (dari $scanned baris yang dipindai) ke $OutputJson"
