$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$arg=@('-h','127.0.0.1','-P','3306','-u','root',$pw,'behmasir')
Get-Content -Raw 'C:\Users\rashx\AppData\Local\Temp\kilo\upgrade-behmasir.sql' | & $mysql @arg 2>&1
Write-Host "EXIT=$LASTEXITCODE"