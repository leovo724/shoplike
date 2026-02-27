package config

import "os"

type Config struct {
	LiveKitAPIKey    string
	LiveKitAPISecret string
	LiveKitHost      string
	Port             string
	PHPAuthURL       string // PHP session-verify endpoint (internal Docker URL)
	LivestreamSecret string // Shared secret for Go → PHP calls (X-Livestream-Token)
	DBDSN            string
}

func Load() *Config {
	return &Config{
		LiveKitAPIKey:    getEnv("LIVEKIT_API_KEY", ""),
		LiveKitAPISecret: getEnv("LIVEKIT_API_SECRET", ""),
		LiveKitHost:      getEnv("LIVEKIT_HOST", "wss://your.livekit.host"),
		Port:             getEnv("PORT", "8080"),
		PHPAuthURL:       getEnv("PHP_AUTH_URL", "http://localhost/shop/livestream/verify"),
		LivestreamSecret: getEnv("LIVESTREAM_SECRET", ""),
		DBDSN:            getEnv("DB_DSN", "root:root@tcp(localhost:3306)/likeshopb2b2c?parseTime=true&charset=utf8mb4"),
	}
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
