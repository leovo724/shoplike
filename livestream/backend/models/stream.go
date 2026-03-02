package models

import (
	"database/sql"
	"time"
)

type Stream struct {
	RoomName   string `json:"roomName"`
	MerchantID string `json:"merchantId"`
	Title      string `json:"title"`
	StartTime  int64  `json:"startTime"`
	Source     string `json:"source"`
	StreamURL  string `json:"streamUrl"`
}

func SaveStream(db *sql.DB, roomName, merchantID, title, source, streamURL string) error {
	_, err := db.Exec(
		`INSERT INTO ls_livestream_sessions (room_name, merchant_id, title, status, start_time, source, stream_url) VALUES (?,?,?,1,?,?,?)`,
		roomName, merchantID, title, time.Now().Unix(), source, streamURL,
	)
	return err
}

func MarkStreamEnded(db *sql.DB, roomName string) error {
	_, err := db.Exec(
		`UPDATE ls_livestream_sessions SET status=0, end_time=? WHERE room_name=?`,
		time.Now().Unix(), roomName,
	)
	return err
}

func ListActiveStreams(db *sql.DB) ([]Stream, error) {
	rows, err := db.Query(
		`SELECT room_name, merchant_id, title, start_time, source, stream_url FROM ls_livestream_sessions WHERE status=1 ORDER BY start_time DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var streams []Stream
	for rows.Next() {
		var s Stream
		if err := rows.Scan(&s.RoomName, &s.MerchantID, &s.Title, &s.StartTime, &s.Source, &s.StreamURL); err != nil {
			return nil, err
		}
		streams = append(streams, s)
	}
	return streams, rows.Err()
}

func GetStreamStatus(db *sql.DB, roomName string) (status, source, streamURL string, err error) {
	var statusInt int
	err = db.QueryRow(
		`SELECT status, source, stream_url FROM ls_livestream_sessions WHERE room_name=?`,
		roomName,
	).Scan(&statusInt, &source, &streamURL)
	if err != nil {
		return
	}
	if statusInt == 1 {
		status = "live"
	} else {
		status = "ended"
	}
	return
}
