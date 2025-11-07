package reports

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"spend-pal/pkg/middleware"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterRoutes(group *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	group.Use(authMiddleware)
	group.GET("/summary", h.summary)
}

func (h *Handler) summary(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	summary, err := h.service.GetSummary(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to calculate summary"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": summary})
}
