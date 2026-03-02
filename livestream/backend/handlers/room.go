package handlers

import (
	"context"
	"crypto/rand"
	"database/sql"
	"fmt"
	"log"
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
	db         *sql.DB
}

func NewRoomHandler(cfg *config.Config, blockList *models.BlockList, db *sql.DB) *RoomHandler {
	roomClient := lksdk.NewRoomServiceClient(cfg.LiveKitHost, cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)
	return &RoomHandler{
		roomClient: roomClient,
		cfg:        cfg,
		blockList:  blockList,
		db:         db,
	}
}

// POST /api/livestream/create
// Body: { "merchantId": "...", "title": "...", "source": "livekit", "streamUrl": "" }
// Returns: { "roomName", "token", "wsUrl" }
func (h *RoomHandler) CreateStream(c *gin.Context) {
	var req struct {
		MerchantID string `json:"merchantId" binding:"required"`
		Title      string `json:"title"`
		Source     string `json:"source"`
		StreamURL  string `json:"streamUrl"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "merchantId is required"})
		return
	}

	if req.Source == "" {
		req.Source = "livekit"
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

	if h.db != nil {
		if err := models.SaveStream(h.db, roomName, req.MerchantID, req.Title, req.Source, req.StreamURL); err != nil {
			log.Printf("failed to save stream session: %v", err)
		}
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

	if h.db != nil {
		if err := models.MarkStreamEnded(h.db, roomId); err != nil {
			log.Printf("failed to mark stream ended: %v", err)
		}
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

// GET /api/livestream/list
func (h *RoomHandler) ListStreams(c *gin.Context) {
	if h.db == nil {
		c.JSON(http.StatusOK, []gin.H{})
		return
	}

	streams, err := models.ListActiveStreams(h.db)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list streams"})
		return
	}

	type streamWithViewers struct {
		RoomName    string `json:"roomName"`
		MerchantID  string `json:"merchantId"`
		Title       string `json:"title"`
		StartTime   int64  `json:"startTime"`
		ViewerCount int    `json:"viewerCount"`
		Source      string `json:"source"`
		StreamURL   string `json:"streamUrl"`
	}

	result := make([]streamWithViewers, 0, len(streams))
	for _, s := range streams {
		viewerCount := 0
		if s.Source == "livekit" {
			resp, err := h.roomClient.ListParticipants(context.Background(), &livekit.ListParticipantsRequest{
				Room: s.RoomName,
			})
			if err == nil {
				viewerCount = len(resp.Participants)
			}
		}
		result = append(result, streamWithViewers{
			RoomName:    s.RoomName,
			MerchantID:  s.MerchantID,
			Title:       s.Title,
			StartTime:   s.StartTime,
			ViewerCount: viewerCount,
			Source:      s.Source,
			StreamURL:   s.StreamURL,
		})
	}

	c.JSON(http.StatusOK, result)
}

// GET /api/livestream/:roomId/status
func (h *RoomHandler) GetStreamStatus(c *gin.Context) {
	roomId := c.Param("roomId")
	status, source, streamURL, err := models.GetStreamStatus(h.db, roomId)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "stream not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get status"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": status, "source": source, "streamUrl": streamURL})
}

func generateRoomName() string {
	b := make([]byte, 8)
	rand.Read(b)
	return fmt.Sprintf("room-%x", b)
}
