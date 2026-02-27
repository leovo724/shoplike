CREATE TABLE `ls_livestream_sessions` (
  `id`          int(11) unsigned NOT NULL AUTO_INCREMENT,
  `room_name`   varchar(64)  NOT NULL,
  `merchant_id` varchar(64)  NOT NULL,
  `title`       varchar(255) NOT NULL DEFAULT '',
  `status`      tinyint(4)   NOT NULL DEFAULT 1 COMMENT '1=live 0=ended',
  `start_time`  int(11) unsigned NOT NULL DEFAULT 0,
  `end_time`    int(11) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_room_name` (`room_name`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
