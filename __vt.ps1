$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$arg=@('-h','127.0.0.1','-P','3306','-u','root',$pw,'behmasir','--skip-column-names')
& $mysql @arg -e "SELECT id,code,title FROM vehicle_types;" 2>$null
& $mysql @arg -e "SELECT DISTINCT body_type FROM vehicles;" 2>$null