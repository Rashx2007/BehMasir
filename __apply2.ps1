$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$arg=@('-h','127.0.0.1','-P','3306','-u','root',$pw)
$ts=Get-Date -Format 'yyyyMMdd-HHmmss'
$out="private\pre-alter-$ts.sql"
Get-Content -Raw 'C:\Users\rashx\AppData\Local\Temp\kilo\upgrade-behmasir.sql' | Out-File -FilePath 'C:\Users\rashx\AppData\Local\Temp\kilo\__plan.txt' -Encoding UTF8
& $mysql @arg -e "mysqldump --databases behmasir" 2>$null | Out-File -FilePath $out -Encoding UTF8
Write-Host "backup=$out bytes=$(if(Test-Path $out){(Get-Item $out).Length})"
Get-Content -Raw 'C:\Users\rashx\AppData\Local\Temp\kilo\upgrade-behmasir.sql' | & $mysql @arg -D behmasir 2>&1
Write-Host "APPLY_EXIT=$LASTEXITCODE"