package transactions

import (
	"context"
	"errors"
	"time"

	"spend-pal/internal/categories"
	"spend-pal/internal/wallets"

	"gorm.io/gorm"
)

var (
	ErrTransactionNotFound    = errors.New("transaction not found")
	ErrInvalidTransactionType = errors.New("transaction type must be income or expense")
	ErrInvalidAmount          = errors.New("amount must be greater than zero")
	ErrCategoryMismatch       = errors.New("category type does not match transaction type")
	ErrCategoryNotFound       = errors.New("category not found")
	ErrWalletNotFound         = errors.New("wallet not found")
)

type Service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) *Service {
	return &Service{db: db}
}

type Filter struct {
	From       *time.Time
	To         *time.Time
	CategoryID *uint
	WalletID   *uint
}

func (s *Service) List(ctx context.Context, userID uint, filter Filter) ([]Transaction, error) {
	query := s.db.WithContext(ctx).Where("user_id = ?", userID)

	if filter.From != nil {
		query = query.Where("date >= ?", *filter.From)
	}
	if filter.To != nil {
		query = query.Where("date <= ?", *filter.To)
	}
	if filter.CategoryID != nil {
		query = query.Where("category_id = ?", *filter.CategoryID)
	}
	if filter.WalletID != nil {
		query = query.Where("wallet_id = ?", *filter.WalletID)
	}

	var results []Transaction
	if err := query.Order("date DESC, created_at DESC").Find(&results).Error; err != nil {
		return nil, err
	}

	return results, nil
}

type CreateInput struct {
	CategoryID *uint
	WalletID   uint
	Amount     float64
	Note       string
	Type       TransactionType
	Date       time.Time
}

func (s *Service) Create(ctx context.Context, userID uint, input CreateInput) (*Transaction, error) {
	if err := validateType(input.Type); err != nil {
		return nil, err
	}
	if input.Amount <= 0 {
		return nil, ErrInvalidAmount
	}

	if _, err := s.ensureWallet(ctx, userID, input.WalletID); err != nil {
		return nil, err
	}

	if input.CategoryID != nil {
		category, err := s.ensureCategory(ctx, userID, *input.CategoryID)
		if err != nil {
			return nil, err
		}
		if TransactionType(category.Type) != input.Type {
			return nil, ErrCategoryMismatch
		}
	}

	tx := s.db.WithContext(ctx).Begin()
	if err := tx.Error; err != nil {
		return nil, err
	}

	transaction := &Transaction{
		UserID:     userID,
		CategoryID: input.CategoryID,
		WalletID:   input.WalletID,
		Amount:     input.Amount,
		Note:       input.Note,
		Type:       input.Type,
		Date:       input.Date,
	}

	if err := tx.Create(transaction).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	change := effectAmount(input.Type, input.Amount)
	if err := adjustWalletBalance(tx, userID, input.WalletID, change); err != nil {
		tx.Rollback()
		return nil, err
	}

	if err := tx.Commit().Error; err != nil {
		return nil, err
	}

	return transaction, nil
}

type UpdateInput struct {
	CategoryID *uint
	WalletID   uint
	Amount     float64
	Note       string
	Type       TransactionType
	Date       time.Time
}

func (s *Service) Update(ctx context.Context, userID, transactionID uint, input UpdateInput) (*Transaction, error) {
	if err := validateType(input.Type); err != nil {
		return nil, err
	}
	if input.Amount <= 0 {
		return nil, ErrInvalidAmount
	}

	if _, err := s.ensureWallet(ctx, userID, input.WalletID); err != nil {
		return nil, err
	}

	if input.CategoryID != nil {
		category, err := s.ensureCategory(ctx, userID, *input.CategoryID)
		if err != nil {
			return nil, err
		}
		if TransactionType(category.Type) != input.Type {
			return nil, ErrCategoryMismatch
		}
	}

	tx := s.db.WithContext(ctx).Begin()
	if err := tx.Error; err != nil {
		return nil, err
	}

	var existing Transaction
	if err := tx.Where("id = ? AND user_id = ?", transactionID, userID).First(&existing).Error; err != nil {
		tx.Rollback()
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrTransactionNotFound
		}
		return nil, err
	}

	oldEffect := effectAmount(existing.Type, existing.Amount)
	newEffect := effectAmount(input.Type, input.Amount)

	if existing.WalletID != input.WalletID {
		if err := adjustWalletBalance(tx, userID, existing.WalletID, -oldEffect); err != nil {
			tx.Rollback()
			return nil, err
		}
		if err := adjustWalletBalance(tx, userID, input.WalletID, newEffect); err != nil {
			tx.Rollback()
			return nil, err
		}
	} else {
		diff := newEffect - oldEffect
		if diff != 0 {
			if err := adjustWalletBalance(tx, userID, input.WalletID, diff); err != nil {
				tx.Rollback()
				return nil, err
			}
		}
	}

	existing.CategoryID = input.CategoryID
	existing.WalletID = input.WalletID
	existing.Amount = input.Amount
	existing.Note = input.Note
	existing.Type = input.Type
	existing.Date = input.Date

	if err := tx.Save(&existing).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	if err := tx.Commit().Error; err != nil {
		return nil, err
	}

	return &existing, nil
}

func (s *Service) Delete(ctx context.Context, userID, transactionID uint) error {
	tx := s.db.WithContext(ctx).Begin()
	if err := tx.Error; err != nil {
		return err
	}

	var existing Transaction
	if err := tx.Where("id = ? AND user_id = ?", transactionID, userID).First(&existing).Error; err != nil {
		tx.Rollback()
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return ErrTransactionNotFound
		}
		return err
	}

	if err := tx.Delete(&existing).Error; err != nil {
		tx.Rollback()
		return err
	}

	revert := -effectAmount(existing.Type, existing.Amount)
	if err := adjustWalletBalance(tx, userID, existing.WalletID, revert); err != nil {
		tx.Rollback()
		return err
	}

	return tx.Commit().Error
}

func (s *Service) ensureWallet(ctx context.Context, userID, walletID uint) (*wallets.Wallet, error) {
	var wallet wallets.Wallet
	if err := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", walletID, userID).First(&wallet).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrWalletNotFound
		}
		return nil, err
	}
	return &wallet, nil
}

func (s *Service) ensureCategory(ctx context.Context, userID, categoryID uint) (*categories.Category, error) {
	var category categories.Category
	if err := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", categoryID, userID).First(&category).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCategoryNotFound
		}
		return nil, err
	}
	return &category, nil
}

func adjustWalletBalance(tx *gorm.DB, userID, walletID uint, delta float64) error {
	if delta == 0 {
		return nil
	}
	return tx.Model(&wallets.Wallet{}).
		Where("id = ? AND user_id = ?", walletID, userID).
		UpdateColumn("balance", gorm.Expr("balance + ?", delta)).Error
}

func validateType(t TransactionType) error {
	switch t {
	case TransactionTypeIncome, TransactionTypeExpense:
		return nil
	default:
		return ErrInvalidTransactionType
	}
}

func effectAmount(t TransactionType, amount float64) float64 {
	if t == TransactionTypeExpense {
		return -amount
	}
	return amount
}
