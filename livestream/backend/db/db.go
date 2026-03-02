package db

import (
	"database/sql"
	"log"

	"github.com/go-sql-driver/mysql"
	_ "github.com/go-sql-driver/mysql"
)

func Open(dsn string) (*sql.DB, error) {
	d, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, err
	}
	if err := d.Ping(); err != nil {
		return nil, err
	}
	return d, migrate(d)
}

func migrate(d *sql.DB) error {
	_, err := d.Exec(`CREATE TABLE IF NOT EXISTS ls_livestream_sessions (
		id          int(11) unsigned NOT NULL AUTO_INCREMENT,
		room_name   varchar(64)  NOT NULL,
		merchant_id varchar(64)  NOT NULL,
		title       varchar(255) NOT NULL DEFAULT '',
		status      tinyint(4)   NOT NULL DEFAULT 1 COMMENT '1=live 0=ended',
		start_time  int(11) unsigned NOT NULL DEFAULT 0,
		end_time    int(11) unsigned NOT NULL DEFAULT 0,
		PRIMARY KEY (id),
		UNIQUE KEY uk_room_name (room_name),
		KEY idx_status (status)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
	if err != nil {
		return err
	}
	addColumnIfNotExists(d, `ALTER TABLE ls_livestream_sessions ADD COLUMN source VARCHAR(32) NOT NULL DEFAULT 'livekit'`)
	addColumnIfNotExists(d, `ALTER TABLE ls_livestream_sessions ADD COLUMN stream_url VARCHAR(512) NOT NULL DEFAULT ''`)
	return nil
}

func addColumnIfNotExists(d *sql.DB, query string) {
	if _, err := d.Exec(query); err != nil {
		if me, ok := err.(*mysql.MySQLError); ok && me.Number == 1060 {
			return // column already exists — safe to ignore
		}
		log.Printf("migration warning: %v", err)
	}
}
