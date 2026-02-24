package config

import "os"

type Config struct {
	LiveKitAPIKey    string
	LiveKitAPISecret string
	LiveKitHost      string
	Port             string
}

func Load() *Config {
	return &Config{
		LiveKitAPIKey:    getEnv("LIVEKIT_API_KEY", ""),
		LiveKitAPISecret: getEnv("LIVEKIT_API_SECRET", ""),
		LiveKitHost:      getEnv("LIVEKIT_HOST", "wss://your.livekit.host"),
		Port:             getEnv("PORT", "8080"),
	}
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
