package transactions

import (
	"errors"
	"net/http"
	"strconv"
	"time"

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

	filter, err := parseFilter(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	transactions, err := h.service.List(c.Request.Context(), userID, filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load transactions"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": transactions})
}

type transactionPayload struct {
	CategoryID *uint   `json:"category_id"`
	WalletID   uint    `json:"wallet_id" binding:"required"`
	Amount     float64 `json:"amount" binding:"required"`
	Note       string  `json:"note"`
	Type       string  `json:"type" binding:"required"`
	Date       string  `json:"date" binding:"required"`
}

func (h *Handler) create(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var payload transactionPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	txType := TransactionType(payload.Type)
	date, err := parseTimeString(payload.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if payload.Amount <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "amount must be greater than zero"})
		return
	}

	transaction, err := h.service.Create(c.Request.Context(), userID, CreateInput{
		CategoryID: payload.CategoryID,
		WalletID:   payload.WalletID,
		Amount:     payload.Amount,
		Note:       payload.Note,
		Type:       txType,
		Date:       date,
	})
	if err != nil {
		h.handleServiceError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": transaction})
}

func (h *Handler) update(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	transactionID, err := parseIDParam(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transaction id"})
		return
	}

	var payload transactionPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	txType := TransactionType(payload.Type)
	date, err := parseTimeString(payload.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if payload.Amount <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "amount must be greater than zero"})
		return
	}

	transaction, err := h.service.Update(c.Request.Context(), userID, transactionID, UpdateInput{
		CategoryID: payload.CategoryID,
		WalletID:   payload.WalletID,
		Amount:     payload.Amount,
		Note:       payload.Note,
		Type:       txType,
		Date:       date,
	})
	if err != nil {
		h.handleServiceError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": transaction})
}

func (h *Handler) delete(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	transactionID, err := parseIDParam(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transaction id"})
		return
	}

	if err := h.service.Delete(c.Request.Context(), userID, transactionID); err != nil {
		h.handleServiceError(c, err)
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *Handler) handleServiceError(c *gin.Context, err error) {
	status := http.StatusInternalServerError
	message := "transaction error"

	switch err {
	case ErrInvalidTransactionType, ErrInvalidAmount, ErrCategoryMismatch:
		status = http.StatusBadRequest
		message = err.Error()
	case ErrCategoryNotFound:
		status = http.StatusNotFound
		message = err.Error()
	case ErrWalletNotFound:
		status = http.StatusNotFound
		message = err.Error()
	case ErrTransactionNotFound:
		status = http.StatusNotFound
		message = err.Error()
	default:
		message = err.Error()
	}

	c.JSON(status, gin.H{"error": message})
}

func parseFilter(c *gin.Context) (Filter, error) {
	filter := Filter{}

	if from := c.Query("from"); from != "" {
		t, err := parseTimeString(from)
		if err != nil {
			return filter, err
		}
		filter.From = &t
	}

	if to := c.Query("to"); to != "" {
		t, err := parseTimeString(to)
		if err != nil {
			return filter, err
		}
		filter.To = &t
	}

	if cid := c.Query("category_id"); cid != "" {
		id, err := strconv.ParseUint(cid, 10, 64)
		if err != nil {
			return filter, err
		}
		cast := uint(id)
		filter.CategoryID = &cast
	}

	if wid := c.Query("wallet_id"); wid != "" {
		id, err := strconv.ParseUint(wid, 10, 64)
		if err != nil {
			return filter, err
		}
		cast := uint(id)
		filter.WalletID = &cast
	}

	return filter, nil
}

func parseIDParam(value string) (uint, error) {
	id, err := strconv.ParseUint(value, 10, 64)
	if err != nil {
		return 0, err
	}
	return uint(id), nil
}

func parseTimeString(value string) (time.Time, error) {
	layouts := []string{time.RFC3339, "2006-01-02"}
	for _, layout := range layouts {
		if t, err := time.Parse(layout, value); err == nil {
			return t, nil
		}
	}
	return time.Time{}, errors.New("invalid date format, use RFC3339 or YYYY-MM-DD")
}
