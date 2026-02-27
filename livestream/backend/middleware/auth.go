package middleware

import (
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"regexp"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/example/livestream/config"
)

var (
	sessionIDRegex = regexp.MustCompile(`^[a-zA-Z0-9]+$`)
	phpClient      = &http.Client{Timeout: 5 * time.Second}
)

// ShopAuth validates the PHPSESSID cookie by delegating to the PHP
// session-verify endpoint. Only authenticated shop admins pass through.
func ShopAuth(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := c.Cookie("PHPSESSID")
		if err != nil {
			slog.Warn("ShopAuth: missing PHPSESSID cookie", "path", c.Request.URL.Path)
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing PHPSESSID cookie"})
			return
		}

		if !sessionIDRegex.MatchString(id) {
			slog.Warn("ShopAuth: invalid session id format", "session_id", id, "path", c.Request.URL.Path)
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid session id"})
			return
		}

		if err := callPHPVerify(cfg.PHPAuthURL, cfg.LivestreamSecret, id); err != nil {
			slog.Error("ShopAuth: PHP verify failed", "error", err, "session_id", id, "path", c.Request.URL.Path)
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		slog.Info("ShopAuth: authenticated", "session_id", id, "path", c.Request.URL.Path)
		c.Next()
	}
}

// callPHPVerify calls the PHP session-verify endpoint and returns nil on success.
func callPHPVerify(authURL, secret, sessionID string) error {
	req, err := http.NewRequest(http.MethodGet, authURL+"?session_id="+sessionID, nil)
	if err != nil {
		return fmt.Errorf("build request: %w", err)
	}
	req.Header.Set("X-Livestream-Token", secret)

	resp, err := phpClient.Do(req)
	if err != nil {
		return fmt.Errorf("call PHP verify: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("PHP returned %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var result struct {
		Ok bool `json:"ok"`
	}
	if err := json.Unmarshal(body, &result); err != nil || !result.Ok {
		return fmt.Errorf("session invalid")
	}
	return nil
}

// CORS adds permissive CORS headers for local development.
// Restrict AllowOrigin to your domain in production.
func CORS() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization, Cookie")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}
