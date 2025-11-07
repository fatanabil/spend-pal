package wallets

import (
	"net/http"
	"strconv"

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
	group.GET("", h.list)
	group.POST("", h.create)
	group.PUT(":id", h.update)
	group.DELETE(":id", h.delete)
}

func (h *Handler) list(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	wallets, err := h.service.List(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load wallets"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": wallets})
}

type walletPayload struct {
	Name    string  `json:"name" binding:"required"`
	Balance float64 `json:"balance"`
}

func (h *Handler) create(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var payload walletPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	wallet, err := h.service.Create(c.Request.Context(), userID, CreateInput{
		Name:    payload.Name,
		Balance: payload.Balance,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create wallet"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": wallet})
}

func (h *Handler) update(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	walletID, err := parseIDParam(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid wallet id"})
		return
	}

	var payload walletPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	wallet, err := h.service.Update(c.Request.Context(), userID, walletID, UpdateInput{
		Name:    payload.Name,
		Balance: payload.Balance,
	})
	if err != nil {
		status := http.StatusInternalServerError
		message := "failed to update wallet"
		if err == ErrWalletNotFound {
			status = http.StatusNotFound
			message = err.Error()
		}
		c.JSON(status, gin.H{"error": message})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": wallet})
}

func (h *Handler) delete(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	walletID, err := parseIDParam(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid wallet id"})
		return
	}

	if err := h.service.Delete(c.Request.Context(), userID, walletID); err != nil {
		status := http.StatusInternalServerError
		message := "failed to delete wallet"
		switch err {
		case ErrWalletNotFound:
			status = http.StatusNotFound
			message = err.Error()
		case ErrWalletHasTransactions:
			status = http.StatusBadRequest
			message = err.Error()
		}
		c.JSON(status, gin.H{"error": message})
		return
	}

	c.Status(http.StatusNoContent)
}

func parseIDParam(value string) (uint, error) {
	id, err := strconv.ParseUint(value, 10, 64)
	if err != nil {
		return 0, err
	}
	return uint(id), nil
}
