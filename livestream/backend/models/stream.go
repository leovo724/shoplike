package models

// Stream holds metadata about an active livestream room.
type Stream struct {
	RoomName   string `json:"roomName"`
	MerchantID string `json:"merchantId"`
}
