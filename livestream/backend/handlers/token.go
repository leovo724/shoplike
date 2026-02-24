package handlers

import (
	"time"

	"github.com/livekit/protocol/auth"
)

// generateBroadcasterToken creates a LiveKit JWT with publish + admin grants.
func generateBroadcasterToken(apiKey, apiSecret, roomName, merchantID string) (string, error) {
	at := auth.NewAccessToken(apiKey, apiSecret)

	canPublish := true
	canSubscribe := true
	canPublishData := true
	grant := &auth.VideoGrant{
		RoomJoin:       true,
		Room:           roomName,
		CanPublish:     &canPublish,
		CanSubscribe:   &canSubscribe,
		CanPublishData: &canPublishData,
		RoomAdmin:      true, // plain bool in livekit/protocol v1.44+
	}

	at.AddGrant(grant).SetIdentity(merchantID).SetValidFor(6 * time.Hour)
	return at.ToJWT()
}

// generateViewerToken creates a LiveKit JWT with subscribe-only + data grants.
func generateViewerToken(apiKey, apiSecret, roomName, viewerUsername string) (string, error) {
	at := auth.NewAccessToken(apiKey, apiSecret)

	canPublish := false
	canSubscribe := true
	canPublishData := true
	grant := &auth.VideoGrant{
		RoomJoin:       true,
		Room:           roomName,
		CanPublish:     &canPublish,
		CanSubscribe:   &canSubscribe,
		CanPublishData: &canPublishData,
	}

	at.AddGrant(grant).SetIdentity(viewerUsername).SetValidFor(6 * time.Hour)
	return at.ToJWT()
}
