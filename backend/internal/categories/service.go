package categories

import (
	"context"
	"errors"
	"strings"

	"gorm.io/gorm"
)

var (
	ErrCategoryNotFound = errors.New("category not found")
	ErrInvalidType      = errors.New("category type must be income or expense")
)

type Service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) *Service {
	return &Service{db: db}
}

func (s *Service) List(ctx context.Context, userID uint) ([]Category, error) {
	var categories []Category
	if err := s.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Find(&categories).Error; err != nil {
		return nil, err
	}
	return categories, nil
}

type UpsertInput struct {
	Name string
	Type CategoryType
}

func (s *Service) Create(ctx context.Context, userID uint, input UpsertInput) (*Category, error) {
	if err := validateType(input.Type); err != nil {
		return nil, err
	}
	category := &Category{
		Name:   strings.TrimSpace(input.Name),
		Type:   input.Type,
		UserID: userID,
	}
	if err := s.db.WithContext(ctx).Create(category).Error; err != nil {
		return nil, err
	}
	return category, nil
}

func (s *Service) Update(ctx context.Context, userID uint, categoryID uint, input UpsertInput) (*Category, error) {
	if err := validateType(input.Type); err != nil {
		return nil, err
	}

	var category Category
	tx := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", categoryID, userID).First(&category)
	if errors.Is(tx.Error, gorm.ErrRecordNotFound) {
		return nil, ErrCategoryNotFound
	}
	if tx.Error != nil {
		return nil, tx.Error
	}

	category.Name = strings.TrimSpace(input.Name)
	category.Type = input.Type

	if err := s.db.WithContext(ctx).Save(&category).Error; err != nil {
		return nil, err
	}
	return &category, nil
}

func (s *Service) Delete(ctx context.Context, userID, categoryID uint) error {
	var category Category
	tx := s.db.WithContext(ctx).Where("id = ? AND user_id = ?", categoryID, userID).First(&category)
	if errors.Is(tx.Error, gorm.ErrRecordNotFound) {
		return ErrCategoryNotFound
	}
	if tx.Error != nil {
		return tx.Error
	}

	if err := s.db.WithContext(ctx).
		Table("transactions").
		Where("user_id = ? AND category_id = ?", userID, categoryID).
		Update("category_id", nil).Error; err != nil {
		return err
	}

	return s.db.WithContext(ctx).Delete(&category).Error
}

func validateType(t CategoryType) error {
	switch t {
	case CategoryTypeIncome, CategoryTypeExpense:
		return nil
	default:
		return ErrInvalidType
	}
}
