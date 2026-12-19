$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$arg=@('-h','127.0.0.1','-P','3306','-u','root',$pw,'behmasir','--skip-column-names')
function Q($q){& $mysql @arg -e $q 2>$null}
"== tables =="
Q("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA='behmasir' ORDER BY TABLE_NAME")
"== ap perms =="
Q("SELECT COUNT(*) FROM access_permissions")