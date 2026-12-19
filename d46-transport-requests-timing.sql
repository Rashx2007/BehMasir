USE behmasir_upgrade_verify;

ALTER TABLE transport_requests
  ADD COLUMN mission_type ENUM('local','intercity','emergency') NOT NULL DEFAULT 'local' AFTER status,
  ADD COLUMN duration_min SMALLINT UNSIGNED NULL AFTER delivered_at,
  ADD COLUMN crosses_midnight TINYINT(1) NULL AFTER duration_min;

CREATE TABLE IF NOT EXISTS mission_deadline_config (
  mission_type ENUM('local','intercity','emergency') NOT NULL,
  deadline_working_days TINYINT UNSIGNED NOT NULL,
  working_days_per_week TINYINT UNSIGNED NOT NULL DEFAULT 5,
  weekend_days SET('sat','sun','mon','tue','wed','thu','fri') NOT NULL DEFAULT 'thu,fri',
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (mission_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO mission_deadline_config (mission_type, deadline_working_days) VALUES
  ('local', 1),
  ('intercity', 3),
  ('emergency', 0);

DELIMITER $$

DROP TRIGGER IF EXISTS trg_tr_timing_bi $$
CREATE TRIGGER trg_tr_timing_bi BEFORE INSERT ON transport_requests
FOR EACH ROW
BEGIN
  IF NEW.started_at IS NOT NULL AND NEW.delivered_at IS NOT NULL THEN
    IF NEW.delivered_at < NEW.started_at THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'delivered_at before started_at';
    END IF;
    SET NEW.duration_min = TIMESTAMPDIFF(MINUTE, NEW.started_at, NEW.delivered_at);
    SET NEW.crosses_midnight = DATE(DATE_ADD(NEW.started_at, INTERVAL 210 MINUTE))
                             <> DATE(DATE_ADD(NEW.delivered_at, INTERVAL 210 MINUTE));
  ELSE
    SET NEW.duration_min = NULL;
    SET NEW.crosses_midnight = NULL;
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_tr_timing_bu $$
CREATE TRIGGER trg_tr_timing_bu BEFORE UPDATE ON transport_requests
FOR EACH ROW
BEGIN
  IF NEW.started_at IS NOT NULL AND NEW.delivered_at IS NOT NULL THEN
    IF NEW.delivered_at < NEW.started_at THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'delivered_at before started_at';
    END IF;
    SET NEW.duration_min = TIMESTAMPDIFF(MINUTE, NEW.started_at, NEW.delivered_at);
    SET NEW.crosses_midnight = DATE(DATE_ADD(NEW.started_at, INTERVAL 210 MINUTE))
                             <> DATE(DATE_ADD(NEW.delivered_at, INTERVAL 210 MINUTE));
  ELSE
    SET NEW.duration_min = NULL;
    SET NEW.crosses_midnight = NULL;
  END IF;
END $$

DELIMITER ;
