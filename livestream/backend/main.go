package main

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"github.com/example/livestream/config"
	"github.com/example/livestream/handlers"
	"github.com/example/livestream/middleware"
	"github.com/example/livestream/models"
)

func main() {
	// Load .env if present (silently ignored when running in production with real env vars).
	_ = godotenv.Load()

	cfg := config.Load()

	if cfg.LiveKitAPIKey == "" || cfg.LiveKitAPISecret == "" {
		log.Fatal("LIVEKIT_API_KEY and LIVEKIT_API_SECRET must be set")
	}

	blockList := models.NewBlockList()

	roomHandler := handlers.NewRoomHandler(cfg, blockList)
	participantHandler := handlers.NewParticipantHandler(cfg, blockList)

	r := gin.Default()
	r.Use(middleware.CORS())

	api := r.Group("/api/livestream")
	{
		api.POST("/create", roomHandler.CreateStream)
		api.POST("/join", participantHandler.JoinStream)
		api.POST("/:roomId/end", roomHandler.EndStream)
		api.POST("/:roomId/kick", participantHandler.KickParticipant)
		api.POST("/:roomId/block", participantHandler.BlockParticipant)
		api.GET("/:roomId/info", roomHandler.GetRoomInfo)
	}

	addr := ":" + cfg.Port
	log.Printf("Livestream backend listening on %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
