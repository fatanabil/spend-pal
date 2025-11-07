package middleware

import (
	"net/http"
	"os"
	"strings"

	"github.com/gin-gonic/gin"

	"spend-pal/pkg/utils"
)

const UserContextKey = "userID"

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		secret := os.Getenv("JWT_SECRET")
		if secret == "" {
			secret = "change-me"
		}

		header := c.GetHeader("Authorization")
		if header == "" {
			unauthorized(c)
			return
		}

		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			unauthorized(c)
			return
		}

		claims, err := utils.ParseToken(parts[1], secret)
		if err != nil {
			unauthorized(c)
			return
		}

		c.Set(UserContextKey, claims.UserID)
		c.Next()
	}
}

func unauthorized(c *gin.Context) {
	c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
}

func GetUserID(c *gin.Context) (uint, bool) {
	value, exists := c.Get(UserContextKey)
	if !exists {
		return 0, false
	}

	id, ok := value.(uint)
	return id, ok
}
