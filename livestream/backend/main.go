package main

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"github.com/example/livestream/config"
	"github.com/example/livestream/db"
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

	sqlDB, err := db.Open(cfg.DBDSN)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer sqlDB.Close()

	blockList := models.NewBlockList()

	roomHandler := handlers.NewRoomHandler(cfg, blockList, sqlDB)
	participantHandler := handlers.NewParticipantHandler(cfg, blockList)

	r := gin.Default()
	r.Use(middleware.CORS())

	api := r.Group("/api/livestream")

	// Open routes — no authentication required (viewers/customers).
	open := api.Group("")
	open.POST("/join", participantHandler.JoinStream)
	open.GET("/list", roomHandler.ListStreams)
	open.GET("/:roomId/status", roomHandler.GetStreamStatus)
	open.GET("/:roomId/info", roomHandler.GetRoomInfo)

	// Merchant-only routes — require a valid PHP shop admin session.
	merchant := api.Group("")
	merchant.Use(middleware.ShopAuth(cfg))
	merchant.POST("/create", roomHandler.CreateStream)
	merchant.POST("/:roomId/end", roomHandler.EndStream)
	merchant.POST("/:roomId/kick", participantHandler.KickParticipant)
	merchant.POST("/:roomId/block", participantHandler.BlockParticipant)

	addr := ":" + cfg.Port
	log.Printf("Livestream backend listening on %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
