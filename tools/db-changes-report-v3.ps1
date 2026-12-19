param([int]$Hours = 24)
$ErrorActionPreference = 'Stop'
$mysql = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$db = 'behmasir_pilot'
$outDir = 'C:\BehMasir\reports'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$htmlPath = Join-Path $outDir "db-changes-v3-$stamp.html"
$env:MYSQL_PWD = (Get-Content 'C:\BehMasir\private\report-ro.txt' -Raw).Trim()

function Invoke-Q([string]$sql) {
  $lines = & $mysql -h 127.0.0.1 -P 3307 -u behmasir_report_ro --default-character-set=utf8mb4 -B $db -e $sql
  if ($LASTEXITCODE -ne 0) { throw "mysql failed" }
  if (-not $lines) { return @() }
  return @($lines | ConvertFrom-Csv -Delimiter "`t")
}
function Enc($s) { [System.Net.WebUtility]::HtmlEncode([string]$s) }
function ToTable($rows, $cols) {
  $h = '<table><tr>' + (($cols | ForEach-Object { '<th>' + (Enc $_) + '</th>' }) -join '') + '</tr>'
  foreach ($r in $rows) {
    $h += '<tr>'
    foreach ($c in $cols) {
      $v = [string]$r.$c
      if ($c -eq 'change_type') {
        $cls = switch ($v) { 'ایجادشده' {'c'} 'ویرایششده' {'e'} 'حذفشده' {'d'} default {''} }
        $h += "<td><span class='b $cls'>" + (Enc $v) + '</span></td>'
      } else { $h += '<td>' + (Enc $v) + '</td>' }
    }
    $h += '</tr>'
  }
  return $h + '</table>'
}

$win = "DATE_SUB(NOW(), INTERVAL $Hours HOUR)"
$body = ''
$summary = @()

# audit
$aud = Invoke-Q "SELECT a.id, a.created_at, u.username AS actor, a.action, a.entity_type, a.entity_id FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id WHERE a.created_at >= $win ORDER BY a.id DESC LIMIT 200"
$body += "<h2>رویدادهای audit ($($aud.Count))</h2>"
if ($aud.Count) { $body += ToTable $aud @('id','created_at','actor','action','entity_type','entity_id') } else { $body += '<p>موردی نیست.</p>' }

# tables
$cols = Invoke-Q "SELECT table_name AS t, column_name AS c, data_type AS d FROM information_schema.columns WHERE table_schema='$db' ORDER BY table_name, ordinal_position"
$tables = $cols | Group-Object t
$skip = 'password|hash|token|phone|mobile|secret|payload'
foreach ($g in $tables) {
  $names = @($g.Group | ForEach-Object { $_.c })
  if ($g.Name -in 'audit_log','sessions','login_limits','idempotency_keys','schema_migrations') { continue }
  if ($names -notcontains 'created_at') { continue }
  $hasDel = $names -contains 'deleted_at'
  $edit = @('edited_at','updated_at') | Where-Object { $names -contains $_ } | Select-Object -First 1
  $conds = @("created_at >= $win")
  if ($hasDel) { $conds += "deleted_at >= $win" }
  if ($edit)   { $conds += "$edit >= $win" }
  $ct = 'CASE '
  if ($hasDel) { $ct += "WHEN deleted_at >= $win THEN 'حذفشده' " }
  $ct += "WHEN created_at >= $win THEN 'ایجادشده' "
  if ($edit)   { $ct += "WHEN $edit >= $win THEN 'ویرایششده' " }
  $ct += "ELSE '' END"
  $show = @($g.Group | Where-Object { $_.c -notmatch $skip -and $_.d -notin 'json','blob','longblob','mediumblob','text','mediumtext','longtext' } | ForEach-Object { $_.c } | Select-Object -First 9)
  $sel = ($show | ForEach-Object { "``$_``" }) -join ','
  $order = if ($names -contains 'id') { 'id DESC' } else { 'created_at DESC' }
  $sql = "SELECT $ct AS change_type, $sel FROM ``$($g.Name)`` WHERE " + ($conds -join ' OR ') + " ORDER BY $order LIMIT 50"
  $rows = Invoke-Q $sql
  if (-not $rows.Count) { continue }
  $summary += [pscustomobject]@{ table = $g.Name; count = $rows.Count }
  $body += "<h2>جدول $(Enc $g.Name) ($($rows.Count))</h2>" + (ToTable $rows (@('change_type') + $show))
}
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue

$sum = if ($summary.Count) { ToTable $summary @('table','count') } else { '<p>در این بازه تغییری ثبت نشده است.</p>' }
$html = @"
<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش تغییرات</title>
<style>body{font-family:Tahoma,Segoe UI,sans-serif;margin:24px;color:#222}
table{border-collapse:collapse;margin:8px 0 20px;width:100%;font-size:13px}
th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}th{background:#f0f2f5}
h1{font-size:20px}h2{font-size:16px;margin-top:26px;border-bottom:2px solid #ddd}
.b{padding:2px 8px;border-radius:10px;color:#fff}.c{background:#2e7d32}.e{background:#ef6c00}.d{background:#c62828}</style></head><body>
<h1>گزارش تغییرات دیتابیس - $Hours ساعت اخیر</h1>
<p>زمان تولید: $(Get-Date -Format 'yyyy-MM-dd HH:mm') (زمانها طبق ساعت دیتابیس)</p>
<h2>خلاصه</h2>$sum
$body
</body></html>
"@
[System.IO.File]::WriteAllText($htmlPath, $html, (New-Object System.Text.UTF8Encoding($true)))
Write-Host "HTML: $htmlPath" -ForegroundColor Green