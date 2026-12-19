$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pwArg='--password=' + $env:MYSQL_ROOT_PASSWORD
$mysql="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$err=Join-Path $env:TEMP "verify-err.txt"
$old=$OutputEncoding
$OutputEncoding=[System.Text.UTF8Encoding]::new($false)
& $mysql --host=127.0.0.1 --port=3306 --user=root $pwArg --default-character-set=utf8mb4 behmasir -e "SELECT version FROM schema_migrations ORDER BY version;" 2> $err
& $mysql --host=127.0.0.1 --port=3306 --user=root $pwArg --default-character-set=utf8mb4 behmasir -e "SELECT COUNT(*) triggers FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA='behmasir';" 2> $err
& $mysql --host=127.0.0.1 --port=3306 --user=root $pwArg --default-character-set=utf8mb4 behmasir -e "SELECT COUNT(*) fks FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='behmasir' AND CONSTRAINT_TYPE='FOREIGN KEY';" 2> $err
$OutputEncoding=$old
if($LASTEXITCODE -ne 0){ Write-Host (Get-Content $err); exit 1 }
Remove-Item Env:MYSQL_ROOT_PASSWORD