package categories

import "gorm.io/gorm"

type CategoryType string

const (
	CategoryTypeIncome  CategoryType = "income"
	CategoryTypeExpense CategoryType = "expense"
)

type Category struct {
	gorm.Model
	Name   string       `gorm:"size:100;not null"`
	Type   CategoryType `gorm:"type:varchar(20);not null"`
	UserID uint         `gorm:"index;not null"`
}
