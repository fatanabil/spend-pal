package wallets

import (
	"context"
	"errors"
	"strings"

	"gorm.io/gorm"
)

var (
	ErrWalletNotFound        = errors.New("wallet not found")
	ErrWalletHasTransactions = errors.New("cannot delete wallet with existing transactions")
)

type Service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) *Service {
	return &Service{db: db}
}

func (s *Service) List(ctx context.Context, userID uint) ([]Wallet, error) {
	var wallets []Wallet
	if err := s.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Find(&wallets).Error; err != nil {
		return nil, err
	}
	return wallets, nil
}

type CreateInput struct {
	Name    string
	Balance float64
}

func (s *Service) Create(ctx context.Context, userID uint, input CreateInput) (*Wallet, error) {
	wallet := &Wallet{
		Name:    strings.TrimSpace(input.Name),
		Balance: input.Balance,
		UserID:  userID,
	}
	if err := s.db.WithContext(ctx).Create(wallet).Error; err != nil {
		return nil, err
	}
	return wallet, nil
}

type UpdateInput struct {
	Name    string
	Balance float64
}

func (s *Service) Update(ctx context.Context, userID, walletID uint, input UpdateInput) (*Wallet, error) {
	var wallet Wallet
	tx := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", walletID, userID).First(&wallet)
	if errors.Is(tx.Error, gorm.ErrRecordNotFound) {
		return nil, ErrWalletNotFound
	}
	if tx.Error != nil {
		return nil, tx.Error
	}

	wallet.Name = strings.TrimSpace(input.Name)
	wallet.Balance = input.Balance

	if err := s.db.WithContext(ctx).Save(&wallet).Error; err != nil {
		return nil, err
	}
	return &wallet, nil
}

func (s *Service) Delete(ctx context.Context, userID, walletID uint) error {
	var wallet Wallet
	tx := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", walletID, userID).First(&wallet)
	if errors.Is(tx.Error, gorm.ErrRecordNotFound) {
		return ErrWalletNotFound
	}
	if tx.Error != nil {
		return tx.Error
	}

	var transactionCount int64
	if err := s.db.WithContext(ctx).
		Table("transactions").
		Where("user_id = ? AND wallet_id = ?", userID, walletID).
		Count(&transactionCount).Error; err != nil {
		return err
	}

	if transactionCount > 0 {
		return ErrWalletHasTransactions
	}

	return s.db.WithContext(ctx).Delete(&wallet).Error
}

func (s *Service) AdjustBalance(ctx context.Context, walletID uint, amount float64) error {
	return s.db.WithContext(ctx).
		Model(&Wallet{}).
		Where("id = ?", walletID).
		UpdateColumn("balance", gorm.Expr("balance + ?", amount)).Error
}
