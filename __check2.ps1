$env:MYSQL_ROOT_PASSWORD='vJu$6#Df'
$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$arg=@('-h','127.0.0.1','-P','3306','-u','root',$pw,'behmasir','--skip-column-names')
function Q($q){& $mysql @arg -e $q 2>$null}
"== vehicles =="
Q("SELECT COLUMN_NAME,IS_NULLABLE,DATA_TYPE,COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='behmasir' AND TABLE_NAME='vehicles' ORDER BY ORDINAL_POSITION")
"== units =="
Q("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='behmasir' AND TABLE_NAME='units' ORDER BY ORDINAL_POSITION")
"== roles =="
Q("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='behmasir' AND TABLE_NAME='roles' ORDER BY ORDINAL_POSITION")
"== audit_log entity_id =="
Q("SELECT DATA_TYPE,CHARACTER_MAXIMUM_LENGTH FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='behmasir' AND TABLE_NAME='audit_log' AND COLUMN_NAME='entity_id'")
"== fk on vehicles =="
Q("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='behmasir' AND CONSTRAINT_TYPE='FOREIGN KEY' AND TABLE_NAME='vehicles'")
"== fk on units =="
Q("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='behmasir' AND CONSTRAINT_TYPE='FOREIGN KEY' AND TABLE_NAME='units'")