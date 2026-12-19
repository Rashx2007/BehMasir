# db-changes-report.ps1 - گزارش PDF تغییرات (فقط SELECT)
param([int]$Hours = 24)
$ErrorActionPreference = 'Stop'
chcp 65001 | Out-Null
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$mysql  = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$pwFile = 'C:\BehMasir\private\report-ro.txt'
$outDir = 'C:\BehMasir\reports'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp  = Get-Date -Format 'yyyyMMdd-HHmm'
$env:MYSQL_PWD = (Get-Content -Path $pwFile -Raw).Trim()

function Invoke-Q([string]$sql) {
  $lines = & $mysql -h 127.0.0.1 -P 3307 -u behmasir_report_ro --default-character-set=utf8mb4 -B -e $sql behmasir_pilot 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'MySQL error' }
  $lines = @($lines | Where-Object { $_ })
  if ($lines.Count -lt 2) { return @() }
  $h = $lines[0].Split("`t")
  $out = @()
  foreach ($l in $lines[1..($lines.Count - 1)]) {
    $c = $l.Split("`t"); $o = [ordered]@{}
    for ($i = 0; $i -lt $h.Count; $i++) { $o[$h[$i]] = if ($i -lt $c.Count) { $c[$i] } else { '' } }
    $out += [pscustomobject]$o
  }
  return $out
}
function Enc($s) { [Net.WebUtility]::HtmlEncode([string]$s) }
function BadgeCls($a) {
  if ($a -match 'delete|failed|rejected|expired') { return 'red' }
  if ($a -match 'login|post|create') { return 'green' }
  if ($a -match 'put|update|refresh') { return 'amber' }
  return 'blue'
}

$audit  = Invoke-Q "SELECT a.id, a.created_at, a.action, a.entity_type, a.entity_id, COALESCE(u.username,'-') AS actor FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id WHERE a.created_at >= NOW() - INTERVAL $Hours HOUR ORDER BY a.id DESC;"
$tables = Invoke-Q "SELECT TABLE_NAME AS tbl, TABLE_ROWS AS n, UPDATE_TIME AS upd FROM information_schema.TABLES WHERE TABLE_SCHEMA='behmasir_pilot' ORDER BY UPDATE_TIME DESC;"

$cut = (Get-Date).AddHours(-$Hours)
$changedCount = 0
$tableRows = ''
foreach ($t in $tables) {
  $isNew = $false
  if ($t.upd -and $t.upd -ne 'NULL') { $isNew = ([datetime]$t.upd) -ge $cut }
  if ($isNew) { $changedCount++; $st = "<span class='b green'>تغییر جدید</span>" }
  else { $st = "<span class='b blue'>بدون تغییر</span>" }
  $tableRows += "<tr><td>$(Enc $t.tbl)</td><td>$(Enc $t.n)</td><td>$(Enc $t.upd)</td><td>$st</td></tr>`n"
}
$auditRows = ''
foreach ($r in $audit) {
  $cls = BadgeCls $r.action
  $auditRows += "<tr><td>$(Enc $r.created_at)</td><td><span class='b $cls'>$(Enc $r.action)</span></td><td>$(Enc $r.entity_type)</td><td>$(Enc $r.entity_id)</td><td>$(Enc $r.actor)</td></tr>`n"
}
$total  = @($audit).Count
$logins = @($audit | Where-Object { $_.action -eq 'auth.login' }).Count
$fails  = @($audit | Where-Object { $_.action -match 'failed|rejected' }).Count
$dels   = @($audit | Where-Object { $_.action -match 'delete' }).Count
$now    = Get-Date -Format 'yyyy-MM-dd HH:mm'

$html = @"
<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<style>
 body{font-family:Vazirmatn,Tahoma,'Segoe UI',sans-serif;color:#1e293b;margin:28px;font-size:12px}
 h1{color:#0f766e;margin:0 0 4px} .sub{color:#64748b;margin-bottom:18px}
 .cards{display:flex;gap:12px;margin-bottom:18px}
 .card{flex:1;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px;text-align:center}
 .card b{display:block;font-size:22px;color:#0f766e}
 h2{font-size:15px;border-right:4px solid #0f766e;padding-right:8px;margin:20px 0 8px}
 table{width:100%;border-collapse:collapse} th{background:#0f766e;color:#fff;padding:7px;text-align:right}
 td{padding:6px 7px;border-bottom:1px solid #e2e8f0} tr:nth-child(even) td{background:#f8fafc}
 .b{padding:2px 8px;border-radius:999px;font-size:11px;color:#fff} .green{background:#16a34a} .red{background:#dc2626} .amber{background:#d97706} .blue{background:#2563eb}
 .note{margin-top:16px;color:#64748b;font-size:11px}
</style></head><body>
<h1>گزارش تغییرات پایگاه داده behmasir_pilot</h1>
<div class="sub">بازه: $Hours ساعت اخیر تا $now</div>
<div class="cards">
 <div class="card"><b>$total</b>رویداد</div>
 <div class="card"><b>$logins</b>ورود موفق</div>
 <div class="card"><b>$fails</b>ناموفق/رد شده</div>
 <div class="card"><b>$dels</b>حذف</div>
 <div class="card"><b>$changedCount</b>جدول با تغییر</div>
</div>
<h2>وضعیت جدول‌ها</h2>
<table><tr><th>جدول</th><th>ردیف (تقریبی)</th><th>آخرین تغییر</th><th>وضعیت</th></tr>
$tableRows</table>
<h2>رویدادهای audit_log</h2>
<table><tr><th>زمان</th><th>عملیات</th><th>نوع موجودیت</th><th>شناسه</th><th>کاربر</th></tr>
$auditRows</table>
<div class="note">زمان آخرین تغییر تقریبی است. payload و اطلاعات شخصی در گزارش نیست.</div>
</body></html>
"@

$htmlPath = Join-Path $outDir "db-changes-$stamp.html"
$pdfPath  = Join-Path $outDir "db-changes-$stamp.pdf"
Set-Content -Encoding UTF8 -Path $htmlPath -Value $html
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
Write-Host "HTML: $htmlPath" -ForegroundColor Green

