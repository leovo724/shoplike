package handlers

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/livekit/protocol/livekit"
	lksdk "github.com/livekit/server-sdk-go/v2"

	"github.com/example/livestream/config"
	"github.com/example/livestream/models"
)

// ParticipantHandler handles kick/block/join endpoints.
type ParticipantHandler struct {
	roomClient *lksdk.RoomServiceClient
	cfg        *config.Config
	blockList  *models.BlockList
}

func NewParticipantHandler(cfg *config.Config, blockList *models.BlockList) *ParticipantHandler {
	roomClient := lksdk.NewRoomServiceClient(cfg.LiveKitHost, cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)
	return &ParticipantHandler{
		roomClient: roomClient,
		cfg:        cfg,
		blockList:  blockList,
	}
}

// POST /api/livestream/join
// Body: { "roomId": "...", "username": "..." }
// Returns: { "token", "wsUrl" }
func (h *ParticipantHandler) JoinStream(c *gin.Context) {
	var req struct {
		RoomID   string `json:"roomId" binding:"required"`
		Username string `json:"username" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "roomId and username are required"})
		return
	}

	if h.blockList.IsBlocked(req.RoomID, req.Username) {
		c.JSON(http.StatusForbidden, gin.H{"error": "you are blocked from this stream"})
		return
	}

	token, err := generateViewerToken(h.cfg.LiveKitAPIKey, h.cfg.LiveKitAPISecret, req.RoomID, req.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"wsUrl": h.cfg.LiveKitHost,
	})
}

// POST /api/livestream/:roomId/kick
// Body: { "identity": "..." }
func (h *ParticipantHandler) KickParticipant(c *gin.Context) {
	roomId := c.Param("roomId")

	var req struct {
		Identity string `json:"identity" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "identity is required"})
		return
	}

	_, err := h.roomClient.RemoveParticipant(context.Background(), &livekit.RoomParticipantIdentity{
		Room:     roomId,
		Identity: req.Identity,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to kick participant"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "participant kicked"})
}

// POST /api/livestream/:roomId/block
// Body: { "identity": "..." }
// Adds to blocklist then removes from room.
func (h *ParticipantHandler) BlockParticipant(c *gin.Context) {
	roomId := c.Param("roomId")

	var req struct {
		Identity string `json:"identity" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "identity is required"})
		return
	}

	h.blockList.Block(roomId, req.Identity)

	_, err := h.roomClient.RemoveParticipant(context.Background(), &livekit.RoomParticipantIdentity{
		Room:     roomId,
		Identity: req.Identity,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to remove participant after block"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "participant blocked and kicked"})
}
