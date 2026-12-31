-- Workflow package types and temperature condition, schema 006.
-- Additive migration from schema 005. Run only after a verified backup and with
-- the API/HTTPS tasks stopped. Each statement is separated by -- @statement.

-- @statement
ALTER TABLE workflow_requests DROP CHECK ck_wr_package

-- @statement
ALTER TABLE workflow_requests ADD COLUMN temperature_requirement VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER package_type

-- @statement
ALTER TABLE workflow_requests ADD CONSTRAINT ck_wr_package CHECK (((package_count IS NULL) AND (package_type IS NULL)) OR ((package_count IS NOT NULL) AND (package_type IS NOT NULL) AND (package_count >= 1) AND (package_count <= 200) AND (package_type IN ('office','equipment','general','food','other','medicine','vaccine','lab_sample'))))

-- @statement
ALTER TABLE workflow_requests ADD CONSTRAINT ck_wr_temperature CHECK (((package_count IS NULL) AND (package_type IS NULL) AND (temperature_requirement IS NULL)) OR ((package_count IS NOT NULL) AND (package_type IN ('medicine','vaccine','lab_sample')) AND (temperature_requirement IS NOT NULL) AND (temperature_requirement IN ('cold','ambient'))) OR ((package_count IS NOT NULL) AND (package_type IN ('office','equipment','general','food','other')) AND (temperature_requirement IS NULL)))

-- @statement
DROP TRIGGER bh5_wr_bu

-- @statement
DROP TRIGGER bh5_wr_ai

-- @statement
DROP TRIGGER bh5_wr_au

-- @statement
CREATE TRIGGER `bh5_wr_bu` BEFORE UPDATE ON `workflow_requests` FOR EACH ROW
BEGIN
IF NOT ((OLD.`id` <=> NEW.`id`) AND (OLD.`created_at` <=> NEW.`created_at`) AND (OLD.`creator_id` <=> NEW.`creator_id`)) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Workflow identity and creation time are immutable.'; END IF;
IF (OLD.`beneficiary_id` <=> NEW.`beneficiary_id`) AND (OLD.`unit_id` <=> NEW.`unit_id`) AND (OLD.`origin_id` <=> NEW.`origin_id`) AND (OLD.`destination_id` <=> NEW.`destination_id`) AND (OLD.`service_date` <=> NEW.`service_date`) AND (OLD.`service_time` <=> NEW.`service_time`) AND (OLD.`needs` <=> NEW.`needs`) AND (OLD.`passenger_count` <=> NEW.`passenger_count`) AND (OLD.`package_type` <=> NEW.`package_type`) AND (OLD.`temperature_requirement` <=> NEW.`temperature_requirement`) AND (OLD.`package_count` <=> NEW.`package_count`) AND (OLD.`state` <=> NEW.`state`) AND (OLD.`content_version` <=> NEW.`content_version`) AND (OLD.`unit_approval` <=> NEW.`unit_approval`) AND (OLD.`fleet_approval` <=> NEW.`fleet_approval`) AND (OLD.`ownership` <=> NEW.`ownership`) AND (OLD.`transport_request_id` <=> NEW.`transport_request_id`) THEN SET NEW.version=OLD.version; SET NEW.edited_at=OLD.edited_at; ELSE SET NEW.version=OLD.version+1; SET NEW.edited_at=UTC_TIMESTAMP(3); END IF;
END

-- @statement
CREATE TRIGGER `bh5_wr_ai` AFTER INSERT ON `workflow_requests` FOR EACH ROW
BEGIN
INSERT INTO audit_log(actor_id,action,entity_type,entity_id,payload) VALUES (@behmasir_actor_id,'workflow.wr_create','workflow_requests',NEW.id,JSON_OBJECT('workflow_format',1,'record_version',NEW.version,'before',NULL,'after',JSON_OBJECT('id',NEW.`id`,'creator_id',NEW.`creator_id`,'beneficiary_id',NEW.`beneficiary_id`,'unit_id',NEW.`unit_id`,'origin_id',NEW.`origin_id`,'destination_id',NEW.`destination_id`,'service_date',NEW.`service_date`,'service_time',NEW.`service_time`,'needs',NEW.`needs`,'passenger_count',NEW.`passenger_count`,'package_type',NEW.`package_type`,'temperature_requirement',NEW.`temperature_requirement`,'package_count',NEW.`package_count`,'state',NEW.`state`,'content_version',NEW.`content_version`,'unit_approval',NEW.`unit_approval`,'fleet_approval',NEW.`fleet_approval`,'ownership',NEW.`ownership`,'transport_request_id',NEW.`transport_request_id`,'version',NEW.`version`,'created_at',NEW.`created_at`,'edited_at',NEW.`edited_at`),'change_id',@behmasir_change_id,'db_account',USER()));
END

-- @statement
CREATE TRIGGER `bh5_wr_au` AFTER UPDATE ON `workflow_requests` FOR EACH ROW
BEGIN
IF NEW.version<>OLD.version THEN INSERT INTO audit_log(actor_id,action,entity_type,entity_id,payload) VALUES (@behmasir_actor_id,'workflow.wr_update','workflow_requests',NEW.id,JSON_OBJECT('workflow_format',1,'record_version',NEW.version,'before',JSON_OBJECT('id',OLD.`id`,'creator_id',OLD.`creator_id`,'beneficiary_id',OLD.`beneficiary_id`,'unit_id',OLD.`unit_id`,'origin_id',OLD.`origin_id`,'destination_id',OLD.`destination_id`,'service_date',OLD.`service_date`,'service_time',OLD.`service_time`,'needs',OLD.`needs`,'passenger_count',OLD.`passenger_count`,'package_type',OLD.`package_type`,'temperature_requirement',OLD.`temperature_requirement`,'package_count',OLD.`package_count`,'state',OLD.`state`,'content_version',OLD.`content_version`,'unit_approval',OLD.`unit_approval`,'fleet_approval',OLD.`fleet_approval`,'ownership',OLD.`ownership`,'transport_request_id',OLD.`transport_request_id`,'version',OLD.`version`,'created_at',OLD.`created_at`,'edited_at',OLD.`edited_at`),'after',JSON_OBJECT('id',NEW.`id`,'creator_id',NEW.`creator_id`,'beneficiary_id',NEW.`beneficiary_id`,'unit_id',NEW.`unit_id`,'origin_id',NEW.`origin_id`,'destination_id',NEW.`destination_id`,'service_date',NEW.`service_date`,'service_time',NEW.`service_time`,'needs',NEW.`needs`,'passenger_count',NEW.`passenger_count`,'package_type',NEW.`package_type`,'temperature_requirement',NEW.`temperature_requirement`,'package_count',NEW.`package_count`,'state',NEW.`state`,'content_version',NEW.`content_version`,'unit_approval',NEW.`unit_approval`,'fleet_approval',NEW.`fleet_approval`,'ownership',NEW.`ownership`,'transport_request_id',NEW.`transport_request_id`,'version',NEW.`version`,'created_at',NEW.`created_at`,'edited_at',NEW.`edited_at`),'change_id',@behmasir_change_id,'db_account',USER())); END IF;
END
