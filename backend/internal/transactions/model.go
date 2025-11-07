package transactions

import (
	"time"

	"gorm.io/gorm"
)

type TransactionType string

const (
	TransactionTypeIncome  TransactionType = "income"
	TransactionTypeExpense TransactionType = "expense"
)

type Transaction struct {
	gorm.Model
	UserID     uint            `gorm:"index;not null"`
	CategoryID *uint           `gorm:"index"`
	WalletID   uint            `gorm:"index;not null"`
	Amount     float64         `gorm:"type:decimal(15,2);not null"`
	Note       string          `gorm:"type:text"`
	Type       TransactionType `gorm:"type:varchar(20);not null"`
	Date       time.Time       `gorm:"not null"`
}
