param(
  [int]$Port = 8765
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$dataDir = Join-Path $root 'data'
$dbFile = Join-Path $dataDir 'aamb-db.json'

if (-not (Test-Path $dataDir)) {
  New-Item -ItemType Directory -Path $dataDir | Out-Null
}

$syncLock = New-Object System.Object

function Read-CentralDb {
  if (-not (Test-Path $dbFile)) {
    return $null
  }
  $raw = [System.IO.File]::ReadAllText($dbFile, [System.Text.Encoding]::UTF8)
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  return $raw | ConvertFrom-Json
}

function Write-CentralDb($dbObj) {
  $json = $dbObj | ConvertTo-Json -Depth 20
  [System.IO.File]::WriteAllText($dbFile, $json, [System.Text.Encoding]::UTF8)
}

function Ensure-DbShape($obj) {
  $runners = @()
  $runs = @()
  $settings = @{ eventName = 'AAMB Virtual Run & Health Challenge'; appsScriptUrl = '' }
  if ($null -ne $obj) {
    if ($null -ne $obj.runners) { $runners = @($obj.runners) }
    if ($null -ne $obj.runs) { $runs = @($obj.runs) }
    if ($null -ne $obj.settings) { $settings = $obj.settings }
  }
  return @{
    runners = $runners
    runs = $runs
    settings = $settings
    updatedAt = (Get-Date).ToUniversalTime().ToString('o')
  }
}

function Send-Json($ctx, $obj, [int]$statusCode = 200) {
  $json = $obj | ConvertTo-Json -Depth 20
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $ctx.Response.StatusCode = $statusCode
  $ctx.Response.ContentType = 'application/json; charset=utf-8'
  $ctx.Response.Headers.Add('Cache-Control', 'no-store')
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Read-RequestBody($ctx) {
  $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
  $body = $reader.ReadToEnd()
  $reader.Close()
  return $body
}

$listener = New-Object System.Net.HttpListener
try {
  $listener.Prefixes.Add("http://+:$Port/")
  $listener.Start()
  $bindMode = "All interfaces (http://+:$Port/)"
} catch {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()
  $bindMode = "Localhost only (http://localhost:$Port/)"
}

Write-Host "=================================================="
Write-Host " AAMB Virtual Run Central Server"
Write-Host " Binding : $bindMode"
Write-Host " Data    : $dbFile"
Write-Host " Local   : http://localhost:$Port/"
try {
  $ips = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
    Where-Object { $_.AddressFamily -eq 'InterNetwork' -and $_.IPAddressToString -ne '127.0.0.1' } |
    ForEach-Object { $_.IPAddressToString }
  foreach ($ip in $ips) {
    Write-Host " LAN URL : http://${ip}:$Port/"
  }
} catch {}
Write-Host " Press Ctrl+C to stop."
Write-Host "=================================================="

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.gs'   = 'text/plain; charset=utf-8'
}

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $reqPath = $ctx.Request.Url.AbsolutePath
    $method = $ctx.Request.HttpMethod.ToUpper()

    if ($reqPath -eq '/api/ping') {
      Send-Json $ctx @{ ok = $true; mode = 'local-server'; hasDb = (Test-Path $dbFile) }
      $ctx.Response.Close()
      continue
    }

    if ($reqPath -eq '/api/db' -and $method -eq 'GET') {
      [System.Threading.Monitor]::Enter($syncLock)
      try {
        $existing = Read-CentralDb
        if ($null -eq $existing) {
          Send-Json $ctx @{ ok = $true; initialized = $false; db = $null }
        } else {
          Send-Json $ctx @{ ok = $true; initialized = $true; db = (Ensure-DbShape $existing) }
        }
      } finally {
        [System.Threading.Monitor]::Exit($syncLock)
      }
      $ctx.Response.Close()
      continue
    }

    if ($reqPath -eq '/api/action' -and $method -eq 'POST') {
      $bodyText = Read-RequestBody $ctx
      $payload = $bodyText | ConvertFrom-Json

      [System.Threading.Monitor]::Enter($syncLock)
      try {
        $db = Ensure-DbShape (Read-CentralDb)
        $action = [string]$payload.action

        if ($action -eq 'initIfEmpty') {
          if (-not (Test-Path $dbFile) -and $null -ne $payload.db) {
            $db = Ensure-DbShape $payload.db
            Write-CentralDb $db
          }
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'replaceAll' -and $null -ne $payload.db) {
          $db = Ensure-DbShape $payload.db
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'upsertRunner' -and $null -ne $payload.runner) {
          $r = $payload.runner
          $runnersList = [System.Collections.ArrayList]@($db.runners)
          $idx = -1
          for ($i = 0; $i -lt $runnersList.Count; $i++) {
            if ($runnersList[$i].id -eq $r.id) { $idx = $i; break }
          }
          if ($idx -ge 0) { $runnersList[$idx] = $r } else { [void]$runnersList.Add($r) }
          $db.runners = @($runnersList)
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'deleteRunner' -and $null -ne $payload.runnerId) {
          $rid = [string]$payload.runnerId
          $db.runners = @($db.runners | Where-Object { $_.id -ne $rid })
          $db.runs = @($db.runs | Where-Object { $_.runnerId -ne $rid })
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'upsertRun' -and $null -ne $payload.run) {
          $run = $payload.run
          $runsList = [System.Collections.ArrayList]@($db.runs)
          $idx = -1
          for ($i = 0; $i -lt $runsList.Count; $i++) {
            if ($runsList[$i].id -eq $run.id) { $idx = $i; break }
          }
          if ($idx -ge 0) { $runsList[$idx] = $run } else { [void]$runsList.Add($run) }
          $db.runs = @($runsList)
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'deleteRun' -and $null -ne $payload.runId) {
          $runId = [string]$payload.runId
          $db.runs = @($db.runs | Where-Object { $_.id -ne $runId })
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'mergeData' -and $null -ne $payload.data) {
          $incRunners = @($payload.data.runners)
          $incRuns = @($payload.data.runs)
          $runnersList = [System.Collections.ArrayList]@($db.runners)
          foreach ($r in $incRunners) {
            if ($null -eq $r -or [string]::IsNullOrWhiteSpace($r.id)) { continue }
            $found = $false
            for ($i = 0; $i -lt $runnersList.Count; $i++) {
              if ($runnersList[$i].id -eq $r.id -or $runnersList[$i].phone -eq $r.phone) { $found = $true; break }
            }
            if (-not $found) { [void]$runnersList.Add($r) }
          }
          $runsList = [System.Collections.ArrayList]@($db.runs)
          foreach ($rn in $incRuns) {
            if ($null -eq $rn -or [string]::IsNullOrWhiteSpace($rn.id)) { continue }
            $found = $false
            for ($i = 0; $i -lt $runsList.Count; $i++) {
              if ($runsList[$i].id -eq $rn.id) { $found = $true; break }
            }
            if (-not $found) { [void]$runsList.Add($rn) }
          }
          $db.runners = @($runnersList)
          $db.runs = @($runsList)
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        elseif ($action -eq 'updateSettings' -and $null -ne $payload.settings) {
          $db.settings = $payload.settings
          Write-CentralDb $db
          Send-Json $ctx @{ ok = $true; db = $db }
        }
        else {
          Send-Json $ctx @{ ok = $false; error = "Unknown action: $action" } 400
        }
      } finally {
        [System.Threading.Monitor]::Exit($syncLock)
      }
      $ctx.Response.Close()
      continue
    }

    # Static file serving
    $cleanPath = $reqPath.TrimStart('/')
    if ([string]::IsNullOrEmpty($cleanPath)) { $cleanPath = 'index.html' }
    $fullPath = Join-Path $root $cleanPath
    if ((Test-Path $fullPath -PathType Leaf) -and ($fullPath -notlike "$dataDir*")) {
      $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
  } catch {
    try {
      Send-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500
      $ctx.Response.Close()
    } catch {}
  }
}
