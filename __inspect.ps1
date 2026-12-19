$pw='--password='+$env:MYSQL_ROOT_PASSWORD
$mysql='C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'
$common=@('-h','127.0.0.1','-P','3306','-u','root',$pw,'--skip-column-names','behmasir')
function Q($q){& $mysql @common -e $q 2>$null}
"== TABLES =="
Q("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA='behmasir' ORDER BY TABLE_NAME")
"== TRIGGERS =="
Q("SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA='behmasir' ORDER BY TRIGGER_NAME")
"== COLUMNS vehicles/units/roles/centers/transport_requests/audit_log =="
Q("SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='behmasir' AND TABLE_NAME IN ('vehicles','units','roles','centers','transport_requests','audit_log') ORDER BY TABLE_NAME,ORDINAL_POSITION")
"== FKs =="
Q("SELECT TABLE_NAME,CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='behmasir' AND CONSTRAINT_TYPE='FOREIGN KEY' ORDER BY TABLE_NAME,CONSTRAINT_NAME")