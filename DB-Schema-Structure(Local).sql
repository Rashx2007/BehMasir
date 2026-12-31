-- behmasir.access_permissions definition

create table `access_permissions` (
  `code` varchar(64) character set ascii collate ascii_bin not null,
`title` varchar(100) not null,
`is_active` tinyint(1) not null default '1',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`code`),
constraint `ck_ap_active` check ((`is_active` in (0, 1)))
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.app_meta definition

create table `app_meta` (
  `id` tinyint not null,
`revision` bigint unsigned not null default '0',
primary key (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.centers definition

create table `centers` (
  `id` int unsigned not null auto_increment,
`name` varchar(100) not null,
`lat` decimal(9, 6) default null,
`lng` decimal(10, 6) default null,
`version` int unsigned not null default '1',
`deleted_at` datetime(3) default null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `name` (`name`),
constraint `ck_center_coordinates` check ((((`lat` is null)
and (`lng` is null))
or ((`lat` is not null)
and (`lng` is not null)
and (`lat` between -(90) and 90)
and (`lng` between -(180) and 180))))
) engine = InnoDB auto_increment = 10 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.login_limits definition

create table `login_limits` (
  `bucket` char(64) character set ascii collate ascii_general_ci not null,
`failures` int unsigned not null default '0',
`window_start` datetime(3) not null,
primary key (`bucket`),
key `ix_limits_expiry` (`window_start`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.roles definition

create table `roles` (
  `code` varchar(24) character set ascii collate ascii_general_ci not null,
`title` varchar(80) not null,
`version` int unsigned not null default '1',
`created_at` datetime(3) default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`code`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.schema_migrations definition

create table `schema_migrations` (
  `version` int not null,
`applied_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`version`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.vehicle_types definition

create table `vehicle_types` (
  `id` int unsigned not null auto_increment,
`code` varchar(24) character set ascii collate ascii_general_ci not null,
`title` varchar(80) not null,
`is_active` tinyint(1) not null default '1',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
`deleted_at` datetime(3) default null,
primary key (`id`),
unique key `uq_vehicle_types_code` (`code`),
constraint `ck_vehicle_types_active` check ((`is_active` in (0, 1)))
) engine = InnoDB auto_increment = 43 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.workflow_settings definition

create table `workflow_settings` (
  `id` tinyint not null,
`enabled` tinyint(1) not null default '0',
`org_enabled` tinyint(1) not null default '0',
`contractor_enabled` tinyint(1) not null default '0',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
constraint `ck_ws_flags` check (((`enabled` in (0, 1))
and (`org_enabled` in (0, 1))
and (`contractor_enabled` in (0, 1)))),
  constraint `ck_ws_id` check ((`id` = 1))
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.access_role_permissions definition

create table `access_role_permissions` (
  `role_code` varchar(24) character set ascii collate ascii_general_ci not null,
`permission_code` varchar(64) character set ascii collate ascii_bin not null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`role_code`, `permission_code`),
key `fk_arp_permission` (`permission_code`),
constraint `fk_arp_permission` foreign key (`permission_code`) references `access_permissions` (`code`),
constraint `fk_arp_role` foreign key (`role_code`) references `roles` (`code`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.units definition

create table `units` (
  `id` int unsigned not null auto_increment,
`parent_id` int unsigned default null,
`name` varchar(100) not null,
`used_ever` tinyint(1) not null default '0',
`deleted_at` datetime(3) default null,
`version` int unsigned not null default '1',
`edited_at` datetime(3) default null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`id`),
unique key `name` (`name`),
key `fk_units_parent` (`parent_id`),
constraint `fk_units_parent` foreign key (`parent_id`) references `units` (`id`) on
delete
    restrict on
    update
        restrict
) engine = InnoDB auto_increment = 16 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.users definition

create table `users` (
  `id` int unsigned not null auto_increment,
`username` varchar(32) character set ascii collate ascii_general_ci not null,
`name` varchar(80) not null,
`role_code` varchar(24) character set ascii collate ascii_general_ci not null,
`password_hash` varchar(255) character set ascii collate ascii_general_ci not null,
`unit_id` int unsigned default null,
`active` tinyint(1) not null default '1',
`auth_version` int unsigned not null default '1',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `username` (`username`),
key `unit_id` (`unit_id`),
key `ix_users_role_active` (`role_code`,
`active`),
constraint `users_ibfk_1` foreign key (`role_code`) references `roles` (`code`),
constraint `users_ibfk_2` foreign key (`unit_id`) references `units` (`id`)
) engine = InnoDB auto_increment = 13 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.vehicles definition

create table `vehicles` (
  `id` int unsigned not null auto_increment,
`name` varchar(100) not null,
`plate` varchar(40) not null,
`plate_key` varchar(40) not null,
`body_type` varchar(24) not null,
`vehicle_type_id` int unsigned not null,
`service_type` varchar(16) not null,
`passenger_capacity` smallint unsigned not null default '0',
`cargo_capacity` smallint unsigned not null default '0',
`has_fridge` tinyint(1) not null default '0',
`fridge_capacity` smallint unsigned not null default '0',
`shift_start` time default null,
`shift_end` time default null,
`ownership` varchar(16) not null,
`contractor_name` varchar(150) not null default '',
`status` varchar(20) not null default 'ok',
`version` int unsigned not null default '1',
`deleted_at` datetime(3) default null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `plate_key` (`plate_key`),
key `ix_vehicles_type` (`vehicle_type_id`),
constraint `fk_vehicles_vehicle_type` foreign key (`vehicle_type_id`) references `vehicle_types` (`id`) on
delete
    restrict on
    update
        restrict,
        constraint `ck_vehicle_body` check ((`body_type` in (_utf8mb4'sedan', _utf8mb4'pickup_single', _utf8mb4'pickup_double', _utf8mb4'van', _utf8mb4'minibus', _utf8mb4'truck'))),
  constraint `ck_vehicle_fridge` check (((`fridge_capacity` <= `cargo_capacity`)
            and ((`has_fridge` = 1)
                or (`fridge_capacity` = 0)))),
        constraint `ck_vehicle_owner` check ((`ownership` in (_utf8mb4'org', _utf8mb4'contractor'))),
  constraint `ck_vehicle_service` check ((`service_type` in (_utf8mb4'passenger', _utf8mb4'cargo', _utf8mb4'both'))),
  constraint `ck_vehicle_shift` check ((((`shift_start` is null)
            and (`shift_end` is null))
            or ((`shift_start` is not null)
                and (`shift_end` is not null)
                    and (`shift_start` <> `shift_end`)))),
        constraint `ck_vehicle_status` check ((`status` in (_utf8mb4'ok', _utf8mb4'down', _utf8mb4'maintenance')))
) engine = InnoDB auto_increment = 14 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.workflow_grants definition

create table `workflow_grants` (
  `id` int unsigned not null auto_increment,
`user_id` int unsigned not null,
`unit_id` int unsigned not null,
`capability` varchar(40) character set ascii collate ascii_bin not null,
`include_descendants` tinyint(1) not null default '0',
`relationship` varchar(24) character set ascii collate ascii_bin not null default 'ordinary',
`active` tinyint(1) not null default '1',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `uq_wg_user_unit_cap` (`user_id`,
`unit_id`,
`capability`),
key `fk_wg_unit` (`unit_id`),
constraint `fk_wg_unit` foreign key (`unit_id`) references `units` (`id`),
constraint `fk_wg_user` foreign key (`user_id`) references `users` (`id`),
constraint `ck_wg_cap` check ((`capability` in (_utf8mb4'workflow.create', _utf8mb4'workflow.create_for_others', _utf8mb4'workflow.configure_approvers', _utf8mb4'workflow.unit_approve', _utf8mb4'workflow.fleet_approve', _utf8mb4'workflow.dispatch.org', _utf8mb4'workflow.dispatch.contractor', _utf8mb4'workflow.configure_sections'))),
  constraint `ck_wg_flags` check (((`active` in (0, 1))
    and (`include_descendants` in (0, 1)))),
  constraint `ck_wg_relationship` check ((`relationship` in (_utf8mb4'ordinary', _utf8mb4'superior', _utf8mb4'independent_peer')))
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.audit_log definition

create table `audit_log` (
  `id` bigint unsigned not null auto_increment,
`actor_id` int unsigned default null,
`action` varchar(64) not null,
`entity_type` varchar(32) not null,
`entity_id` varchar(128) character set ascii collate ascii_bin default null,
`payload` json not null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`id`),
key `actor_id` (`actor_id`),
key `ix_audit_created` (`created_at`,
`id`),
key `ix_audit_entity` (`entity_type`,
`entity_id`,
`id`),
constraint `audit_log_ibfk_1` foreign key (`actor_id`) references `users` (`id`)
) engine = InnoDB auto_increment = 47 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.idempotency_keys definition

create table `idempotency_keys` (
  `user_id` int unsigned not null,
`request_key` char(36) character set ascii collate ascii_general_ci not null,
`body_hash` char(64) character set ascii collate ascii_general_ci not null,
`response` json not null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`user_id`, `request_key`),
key `ix_idempotency_expiry` (`created_at`),
constraint `idempotency_keys_ibfk_1` foreign key (`user_id`) references `users` (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.sessions definition

create table `sessions` (
  `token_hash` char(64) character set ascii collate ascii_general_ci not null,
`user_id` int unsigned not null,
`csrf_token` char(64) character set ascii collate ascii_general_ci not null,
`auth_version` int unsigned not null,
`expires_at` datetime(3) not null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`token_hash`),
key `ix_sessions_user` (`user_id`),
key `ix_sessions_expiry` (`expires_at`),
constraint `sessions_ibfk_1` foreign key (`user_id`) references `users` (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.transport_requests definition

create table `transport_requests` (
  `id` int unsigned not null auto_increment,
`requester_user_id` int unsigned not null,
`unit_id` int unsigned not null,
`vehicle_id` int unsigned not null,
`origin_id` int unsigned not null,
`destination_id` int unsigned not null,
`unit_name` varchar(100) not null,
`origin_name` varchar(100) not null,
`destination_name` varchar(100) not null,
`vehicle_name` varchar(100) not null,
`plate` varchar(40) not null,
`service_date` date not null,
`service_time` time not null,
`status` varchar(20) not null default 'scheduled',
`version` int unsigned not null default '1',
`started_at` datetime(3) default null,
`delivered_at` datetime(3) default null,
`cancelled_at` datetime(3) default null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
key `unit_id` (`unit_id`),
key `origin_id` (`origin_id`),
key `destination_id` (`destination_id`),
key `ix_request_vehicle_date` (`vehicle_id`,
`service_date`,
`status`),
key `ix_request_owner_date` (`requester_user_id`,
`service_date`,
`id`),
key `ix_request_status_date` (`status`,
`service_date`,
`id`),
key `ix_request_delivered` (`delivered_at`,
`id`),
constraint `transport_requests_ibfk_1` foreign key (`requester_user_id`) references `users` (`id`),
constraint `transport_requests_ibfk_2` foreign key (`unit_id`) references `units` (`id`),
constraint `transport_requests_ibfk_3` foreign key (`vehicle_id`) references `vehicles` (`id`),
constraint `transport_requests_ibfk_4` foreign key (`origin_id`) references `centers` (`id`),
constraint `transport_requests_ibfk_5` foreign key (`destination_id`) references `centers` (`id`),
constraint `ck_request_route` check ((`origin_id` <> `destination_id`)),
constraint `ck_request_status` check ((`status` in (_utf8mb4'scheduled', _utf8mb4'enroute', _utf8mb4'delivered', _utf8mb4'cancelled')))
) engine = InnoDB auto_increment = 117 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.unit_role_assignments definition

create table `unit_role_assignments` (
  `id` int unsigned not null auto_increment,
`user_id` int unsigned not null,
`role_code` varchar(24) character set ascii collate ascii_general_ci not null,
`unit_id` int unsigned not null,
`include_descendants` tinyint(1) not null default '1',
`active` tinyint(1) not null default '1',
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `uq_ura_user_role_unit` (`user_id`,
`role_code`,
`unit_id`),
key `ix_ura_unit_active` (`unit_id`,
`active`),
key `fk_ura_role` (`role_code`),
constraint `fk_ura_role` foreign key (`role_code`) references `roles` (`code`),
constraint `fk_ura_unit` foreign key (`unit_id`) references `units` (`id`),
constraint `fk_ura_user` foreign key (`user_id`) references `users` (`id`),
constraint `ck_ura_flags` check (((`active` in (0, 1))
    and (`include_descendants` in (0, 1))))
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.user_preferences definition

create table `user_preferences` (
  `user_id` int unsigned not null,
`preferences` json not null,
primary key (`user_id`),
constraint `user_preferences_ibfk_1` foreign key (`user_id`) references `users` (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.user_vehicles definition

create table `user_vehicles` (
  `user_id` int unsigned not null,
`vehicle_id` int unsigned not null,
primary key (`user_id`, `vehicle_id`),
key `vehicle_id` (`vehicle_id`),
constraint `user_vehicles_ibfk_1` foreign key (`user_id`) references `users` (`id`),
constraint `user_vehicles_ibfk_2` foreign key (`vehicle_id`) references `vehicles` (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.workflow_requests definition

create table `workflow_requests` (
  `id` int unsigned not null auto_increment,
`creator_id` int unsigned not null,
`beneficiary_id` int unsigned not null,
`unit_id` int unsigned not null,
`origin_id` int unsigned not null,
`destination_id` int unsigned not null,
`service_date` date not null,
`service_time` time not null,
`needs` varchar(500) not null,
`passenger_count` smallint unsigned default null,
`package_type` varchar(24) character set ascii collate ascii_bin default null,
`temperature_requirement` varchar(16) character set ascii collate ascii_bin default null,
`package_count` smallint unsigned default null,
`state` varchar(24) character set ascii collate ascii_bin not null,
`content_version` int unsigned not null default '1',
`unit_approval` json default null,
`fleet_approval` json default null,
`ownership` varchar(16) character set ascii collate ascii_bin default null,
`transport_request_id` int unsigned default null,
`version` int unsigned not null default '1',
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
`edited_at` datetime(3) default null,
primary key (`id`),
unique key `uq_wr_transport` (`transport_request_id`),
key `fk_wr_origin_id` (`origin_id`),
key `fk_wr_destination_id` (`destination_id`),
key `ix_wr_queue` (`unit_id`,
`state`,
`id`),
key `ix_wr_creator` (`creator_id`,
`id`),
key `ix_wr_beneficiary` (`beneficiary_id`,
`id`),
constraint `fk_wr_beneficiary_id` foreign key (`beneficiary_id`) references `users` (`id`),
constraint `fk_wr_creator_id` foreign key (`creator_id`) references `users` (`id`),
constraint `fk_wr_destination_id` foreign key (`destination_id`) references `centers` (`id`),
constraint `fk_wr_origin_id` foreign key (`origin_id`) references `centers` (`id`),
constraint `fk_wr_transport_request_id` foreign key (`transport_request_id`) references `transport_requests` (`id`),
constraint `fk_wr_unit_id` foreign key (`unit_id`) references `units` (`id`),
constraint `ck_wr_content_version` check ((`content_version` >= 1)),
constraint `ck_wr_operational` check ((((`state` in (_utf8mb4'scheduled', _utf8mb4'enroute', _utf8mb4'delivered'))
    and (`transport_request_id` is not null)
        and (`ownership` is not null)
            and (`unit_approval` is not null)
                and (`fleet_approval` is not null))
    or ((`state` not in (_utf8mb4'scheduled', _utf8mb4'enroute', _utf8mb4'delivered'))
        and (`transport_request_id` is null)))),
constraint `ck_wr_owner` check (((`ownership` is null)
    or (`ownership` in (_utf8mb4'org', _utf8mb4'contractor')))),
  constraint `ck_wr_route` check ((`origin_id` <> `destination_id`)),
constraint `ck_wr_passenger` check (((`passenger_count` is null) or ((`passenger_count` >= 1) and (`passenger_count` <= 200)))),
constraint `ck_wr_package` check ((((`package_count` is null) and (`package_type` is null)) or ((`package_count` is not null) and (`package_type` is not null) and (`package_count` >= 1) and (`package_count` <= 200) and (`package_type` in (_utf8mb4'office', _utf8mb4'equipment', _utf8mb4'general', _utf8mb4'food', _utf8mb4'other', _utf8mb4'medicine', _utf8mb4'vaccine', _utf8mb4'lab_sample'))))),
constraint `ck_wr_temperature` check ((((`package_count` is null) and (`package_type` is null) and (`temperature_requirement` is null)) or ((`package_count` is not null) and (`package_type` in (_utf8mb4'medicine', _utf8mb4'vaccine', _utf8mb4'lab_sample')) and (`temperature_requirement` is not null) and (`temperature_requirement` in (_utf8mb4'cold', _utf8mb4'ambient'))) or ((`package_count` is not null) and (`package_type` in (_utf8mb4'office', _utf8mb4'equipment', _utf8mb4'general', _utf8mb4'food', _utf8mb4'other')) and (`temperature_requirement` is null)))),
constraint `ck_wr_state` check ((`state` in (_utf8mb4'awaiting_approver', _utf8mb4'awaiting_unit', _utf8mb4'awaiting_fleet', _utf8mb4'awaiting_dispatch', _utf8mb4'returned', _utf8mb4'rejected', _utf8mb4'cancelled', _utf8mb4'scheduled', _utf8mb4'enroute', _utf8mb4'delivered')))
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.request_drivers definition

create table `request_drivers` (
  `request_id` int unsigned not null,
`user_id` int unsigned not null,
primary key (`request_id`, `user_id`),
key `ix_driver_requests` (`user_id`,
`request_id`),
constraint `request_drivers_ibfk_1` foreign key (`request_id`) references `transport_requests` (`id`),
constraint `request_drivers_ibfk_2` foreign key (`user_id`) references `users` (`id`)
) engine = InnoDB default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
-- behmasir.request_events definition

create table `request_events` (
  `id` bigint unsigned not null auto_increment,
`request_id` int unsigned not null,
`actor_id` int unsigned not null,
`event_type` varchar(32) not null,
`payload` json not null,
`created_at` timestamp(3) not null default CURRENT_TIMESTAMP(3),
primary key (`id`),
key `actor_id` (`actor_id`),
key `ix_events_request` (`request_id`,
`id`),
constraint `request_events_ibfk_1` foreign key (`request_id`) references `transport_requests` (`id`),
constraint `request_events_ibfk_2` foreign key (`actor_id`) references `users` (`id`)
) engine = InnoDB auto_increment = 19 default CHARSET = utf8mb4 collate = utf8mb4_0900_ai_ci;
