$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pwArg='--password=' + $env:MYSQL_ROOT_PASSWORD
$mysql="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$err=Join-Path $env:TEMP "fks-err.txt"
$old=$OutputEncoding
$OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$code = (& $mysql --host=127.0.0.1 --port=3306 --user=root $pwArg --default-character-set=utf8mb4 behmasir -e "SELECT TABLE_NAME, CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='behmasir' AND CONSTRAINT_TYPE='FOREIGN KEY' ORDER BY TABLE_NAME, CONSTRAINT_NAME;" 2> $err)
$OutputEncoding=$old
if($LASTEXITCODE -ne 0){ Write-Host (Get-Content $err); exit 1 }
$code
Remove-Item Env:MYSQL_ROOT_PASSWORD