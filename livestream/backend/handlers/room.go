package handlers

import (
	"context"
	"crypto/rand"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/livekit/protocol/livekit"
	lksdk "github.com/livekit/server-sdk-go/v2"

	"github.com/example/livestream/config"
	"github.com/example/livestream/models"
)

// RoomHandler handles stream create/end/info endpoints.
type RoomHandler struct {
	roomClient *lksdk.RoomServiceClient
	cfg        *config.Config
	blockList  *models.BlockList
}

func NewRoomHandler(cfg *config.Config, blockList *models.BlockList) *RoomHandler {
	roomClient := lksdk.NewRoomServiceClient(cfg.LiveKitHost, cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)
	return &RoomHandler{
		roomClient: roomClient,
		cfg:        cfg,
		blockList:  blockList,
	}
}

// POST /api/livestream/create
// Body: { "merchantId": "..." }
// Returns: { "roomName", "token", "wsUrl" }
func (h *RoomHandler) CreateStream(c *gin.Context) {
	var req struct {
		MerchantID string `json:"merchantId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "merchantId is required"})
		return
	}

	roomName := generateRoomName()

	_, err := h.roomClient.CreateRoom(context.Background(), &livekit.CreateRoomRequest{
		Name:            roomName,
		EmptyTimeout:    60,
		MaxParticipants: 10001,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create room"})
		return
	}

	token, err := generateBroadcasterToken(h.cfg.LiveKitAPIKey, h.cfg.LiveKitAPISecret, roomName, req.MerchantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"roomName": roomName,
		"token":    token,
		"wsUrl":    h.cfg.LiveKitHost,
	})
}

// POST /api/livestream/:roomId/end
func (h *RoomHandler) EndStream(c *gin.Context) {
	roomId := c.Param("roomId")

	_, err := h.roomClient.DeleteRoom(context.Background(), &livekit.DeleteRoomRequest{
		Room: roomId,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to end stream"})
		return
	}

	h.blockList.Clear(roomId)

	c.JSON(http.StatusOK, gin.H{"message": "stream ended"})
}

// GET /api/livestream/:roomId/info
func (h *RoomHandler) GetRoomInfo(c *gin.Context) {
	roomId := c.Param("roomId")

	resp, err := h.roomClient.ListParticipants(context.Background(), &livekit.ListParticipantsRequest{
		Room: roomId,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get room info"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"roomName":         roomId,
		"participantCount": len(resp.Participants),
	})
}

func generateRoomName() string {
	b := make([]byte, 8)
	rand.Read(b)
	return fmt.Sprintf("room-%x", b)
}
