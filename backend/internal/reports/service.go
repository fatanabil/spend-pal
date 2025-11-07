package reports

import (
	"context"

	"spend-pal/internal/transactions"

	"gorm.io/gorm"
)

type Service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) *Service {
	return &Service{db: db}
}

type Summary struct {
	TotalIncome  float64 `json:"total_income"`
	TotalExpense float64 `json:"total_expense"`
	Balance      float64 `json:"balance"`
}

func (s *Service) GetSummary(ctx context.Context, userID uint) (*Summary, error) {
	var income float64
	if err := s.db.WithContext(ctx).
		Model(&transactions.Transaction{}).
		Select("COALESCE(SUM(amount),0)").
		Where("user_id = ? AND type = ?", userID, transactions.TransactionTypeIncome).
		Scan(&income).Error; err != nil {
		return nil, err
	}

	var expense float64
	if err := s.db.WithContext(ctx).
		Model(&transactions.Transaction{}).
		Select("COALESCE(SUM(amount),0)").
		Where("user_id = ? AND type = ?", userID, transactions.TransactionTypeExpense).
		Scan(&expense).Error; err != nil {
		return nil, err
	}

	summary := &Summary{
		TotalIncome:  income,
		TotalExpense: expense,
		Balance:      income - expense,
	}

	return summary, nil
}
