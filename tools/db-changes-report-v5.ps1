param([int]$Hours = 24)
$ErrorActionPreference = 'Stop'
$mysql = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$db = 'behmasir_pilot'
$outDir = 'C:\BehMasir\reports'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$pc = New-Object System.Globalization.PersianCalendar
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$htmlPath = Join-Path $outDir "db-changes-v5-$stamp.html"
$lC = 'ایجاد شده'; $lE = 'ویرایش شده'; $lD = 'حذف شده'
$env:MYSQL_PWD = (Get-Content 'C:\BehMasir\private\report-ro.txt' -Raw).Trim()

function Invoke-Q([string]$sql) {
  $lines = & $mysql -h 127.0.0.1 -P 3307 -u behmasir_report_ro --default-character-set=utf8mb4 -B $db -e $sql
  if ($LASTEXITCODE -ne 0) { throw 'mysql failed' }
  if (-not $lines) { return @() }
  return @($lines | ConvertFrom-Csv -Delimiter "`t")
}
function Enc($s) { [System.Net.WebUtility]::HtmlEncode([string]$s) }
function FaDate($v) {
  $s = [string]$v
  if ($s -match '^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?') {
    $d = [datetime]::new([int]$matches[1], [int]$matches[2], [int]$matches[3])
    $r = '{0:0000}/{1:00}/{2:00}' -f $pc.GetYear($d), $pc.GetMonth($d), $pc.GetDayOfMonth($d)
    if ($matches[4]) { $r += ' ' + $matches[4] + ':' + $matches[5] }
    return $r
  }
  return $s
}
$lbl = @{ id='شناسه'; created_at='تاریخ ایجاد'; deleted_at='تاریخ حذف'; edited_at='تاریخ ویرایش'; updated_at='تاریخ بهروزرسانی'; name='نام'; username='نام کاربری'; actor='کاربر'; action='عملیات'; entity_type='نوع موجودیت'; entity_id='شناسه موجودیت'; change_type='نوع تغییر'; version='نسخه'; lat='عرض جغرافیایی'; lng='طول جغرافیایی'; role='نقش'; is_active='فعال'; table='جدول'; count='تعداد' }
function Lbl($c) { if ($lbl.ContainsKey($c)) { $lbl[$c] } else { $c } }
function ToTable($rows, $cols) {
  $h = '<div class="tw"><table><thead><tr>' + (($cols | ForEach-Object { '<th>' + (Enc (Lbl $_)) + '</th>' }) -join '') + '</tr></thead><tbody>'
  foreach ($r in $rows) {
    $h += '<tr>'
    foreach ($c in $cols) {
      $v = [string]$r.$c
      if ($c -eq 'change_type') {
        $cls = 'n'
        if ($v -eq $lC) { $cls = 'c' } elseif ($v -eq $lE) { $cls = 'e' } elseif ($v -eq $lD) { $cls = 'd' }
        $h += "<td><span class='b $cls'>" + (Enc $v) + '</span></td>'
      } else { $h += '<td>' + (Enc (FaDate $v)) + '</td>' }
    }
    $h += '</tr>'
  }
  return $h + '</tbody></table></div>'
}

$win = "DATE_SUB(NOW(), INTERVAL $Hours HOUR)"
$q = [string][char]96
$body = ''; $summary = @(); $totalRows = 0

$aud = Invoke-Q "SELECT a.created_at, u.username AS actor, a.action, a.entity_type, a.entity_id FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id WHERE a.created_at >= $win ORDER BY a.id DESC LIMIT 200"
$audSec = "<section><h2>رویدادهای audit <span class='cnt'>$(@($aud).Count) مورد</span></h2>"
if (@($aud).Count) { $audSec += ToTable $aud @('created_at','actor','action','entity_type','entity_id') } else { $audSec += '<p class="empty">موردی نیست.</p>' }
$audSec += '</section>'

$cols = Invoke-Q "SELECT table_name AS t, column_name AS c, data_type AS d FROM information_schema.columns WHERE table_schema='$db' ORDER BY table_name, ordinal_position"
$skipTables = @('audit_log','sessions','login_limits','idempotency_keys','schema_migrations')
$skipCols = 'password|hash|token|phone|mobile|secret|payload'
$badTypes = @('json','blob','longblob','mediumblob','text','mediumtext','longtext')
foreach ($g in ($cols | Group-Object t)) {
  $t = $g.Name
  if ($t -in $skipTables) { continue }
  $names = @($g.Group | ForEach-Object { $_.c })
  if ($names -notcontains 'created_at') { continue }
  $hasDel = $names -contains 'deleted_at'
  $edit = @('edited_at','updated_at') | Where-Object { $names -contains $_ } | Select-Object -First 1
  $conds = @("created_at >= $win")
  if ($hasDel) { $conds += "deleted_at >= $win" }
  if ($edit) { $conds += "$edit >= $win" }
  $ct = 'CASE '
  if ($hasDel) { $ct += "WHEN deleted_at >= $win THEN '$lD' " }
  $ct += "WHEN created_at >= $win THEN '$lC' "
  if ($edit) { $ct += "WHEN $edit >= $win THEN '$lE' " }
  $ct += "ELSE '' END"
  $show = @($g.Group | Where-Object { $_.c -notmatch $skipCols -and $_.d -notin $badTypes } | ForEach-Object { $_.c } | Select-Object -First 9)
  $sel = ($show | ForEach-Object { $q + $_ + $q }) -join ','
  $order = if ($names -contains 'id') { 'id DESC' } else { 'created_at DESC' }
  $rows = @(Invoke-Q ("SELECT $ct AS change_type, $sel FROM $q$t$q WHERE " + ($conds -join ' OR ') + " ORDER BY $order LIMIT 50"))
  if (-not $rows.Count) { continue }
  $totalRows += $rows.Count
  $summary += [pscustomobject]@{ table = $t; count = $rows.Count }
  $body += "<section><h2>جدول $(Enc $t) <span class='cnt'>$($rows.Count) ردیف</span></h2>" + (ToTable $rows (@('change_type') + $show)) + '</section>'
}
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue

$sum = if ($summary.Count) { '<section><h2>خلاصه</h2>' + (ToTable $summary @('table','count')) + '</section>' } else { '<section><h2>خلاصه</h2><p class="empty">در این بازه تغییری ثبت نشده است.</p></section>' }

$fontCss = ''; $nf = 0
foreach ($f in @(@('Regular',400), @('Bold',700))) {
  $fp = "C:\BehMasir\tools\fonts\Vazirmatn-$($f[0]).woff2"
  if (Test-Path $fp) {
    $nf++
    $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($fp))
    $fontCss += "@font-face{font-family:'Vazirmatn';font-weight:$($f[1]);src:url(data:font/woff2;base64,$b64) format('woff2');}`n"
  }
}
$nowD = Get-Date
$now = FaDate $nowD.ToString('yyyy-MM-dd') + ' ' + $nowD.ToString('HH:mm')
$html = @"
<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش تغییرات دیتابیس</title>
<style>
$fontCss
*{box-sizing:border-box}
body{font-family:'Vazirmatn',Tahoma,sans-serif;margin:0;background:#f3f5f9;color:#1f2937;font-size:13px;line-height:1.8}
.wrap{max-width:1100px;margin:0 auto;padding:24px}
.hero{background:linear-gradient(135deg,#0b3b6f,#1e74d0);color:#fff;border-radius:14px;padding:26px 30px;box-shadow:0 6px 18px rgba(11,59,111,.25)}
.hero h1{margin:0 0 4px;font-size:22px;font-weight:700}
.hero p{margin:0;opacity:.88}
.cards{display:flex;gap:14px;margin:18px 0;flex-wrap:wrap}
.card{flex:1;min-width:180px;background:#fff;border-radius:12px;padding:14px 18px;border-top:4px solid #1e74d0;box-shadow:0 1px 6px rgba(0,0,0,.07);text-align:center}
.card .num{font-size:26px;font-weight:700;color:#0b3b6f;background:none}
.card .lbl{color:#6b7280}
section{background:#fff;border-radius:12px;padding:4px 18px 14px;margin:16px 0;box-shadow:0 1px 6px rgba(0,0,0,.07)}
h2{font-size:15px;font-weight:700;color:#0b3b6f;border-right:5px solid #1e74d0;padding-right:10px;margin:14px 0 8px}
.cnt{font-size:12px;font-weight:400;color:#6b7280;margin-right:8px}
.tw{overflow-x:auto}
table{border-collapse:collapse;width:100%}
th{background:#eaf1fb;color:#0b3b6f;font-weight:700}
th,td{padding:7px 10px;text-align:right;border-bottom:1px solid #e7eaf0;white-space:nowrap}
tbody tr:nth-child(even) td{background:#fafbfd}
tbody tr:hover td{background:#f0f6ff}
.b{display:inline-block;padding:1px 12px;border-radius:12px;color:#fff;font-size:12px}
.c{background:#2e7d32}.e{background:#ef6c00}.d{background:#c62828}.n{background:#6b7280}
.legend{margin:6px 0;text-align:center}
.legend .b{margin:0 6px}
.empty{color:#6b7280}
footer{text-align:center;color:#9ca3af;margin:20px 0 6px;font-size:12px}
@media print{body{background:#fff}.hero{-webkit-print-color-adjust:exact;print-color-adjust:exact}section,.card{box-shadow:none;border:1px solid #ddd}}
</style></head><body><div class="wrap">
<div class="hero"><h1>گزارش تغییرات دیتابیس BehMasir</h1><p>بازه: $Hours ساعت اخیر | زمان تولید: $now</p></div>
<div class="cards">
<div class="card"><div class="num">$($summary.Count)</div><div class="lbl">جدول دارای تغییر</div></div>
<div class="card"><div class="num">$totalRows</div><div class="lbl">ردیف تغییریافته</div></div>
<div class="card"><div class="num">$(@($aud).Count)</div><div class="lbl">رویداد audit</div></div>
</div>
<div class="legend"><span class="b c">ایجاد شده</span><span class="b e">ویرایش شده</span><span class="b d">حذف شده</span></div>
$sum
$body
$audSec
<footer>گزارش فقطخواندنی | بدون نمایش رمز و دادههای حساس</footer>
</div></body></html>
"@
[System.IO.File]::WriteAllText($htmlPath, $html, (New-Object System.Text.UTF8Encoding($true)))
Write-Host "HTML: $htmlPath (فونت جاسازیشده: $nf)" -ForegroundColor Green