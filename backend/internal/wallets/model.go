package wallets

import "gorm.io/gorm"

type Wallet struct {
	gorm.Model
	Name    string  `gorm:"size:100;not null"`
	Balance float64 `gorm:"type:decimal(15,2);default:0"`
	UserID  uint    `gorm:"index;not null"`
}
