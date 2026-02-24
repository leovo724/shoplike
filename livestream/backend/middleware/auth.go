package middleware

import "github.com/gin-gonic/gin"

// Auth is a placeholder middleware that passes through cookies.
// Implement proper merchant session validation here once auth is integrated.
func Auth() gin.HandlerFunc {
	return func(c *gin.Context) {
		// TODO: Validate merchant session cookie / JWT from the existing platform.
		// Example:
		//   cookie, err := c.Cookie("merchant_session")
		//   if err != nil || !validateSession(cookie) {
		//       c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		//       return
		//   }
		c.Next()
	}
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
