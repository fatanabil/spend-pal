package db

import (
	"fmt"
	"log"
	"os"
	"sync"

	"spend-pal/internal/categories"
	"spend-pal/internal/transactions"
	"spend-pal/internal/users"
	"spend-pal/internal/wallets"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var (
	dbInstance *gorm.DB
	once       sync.Once
)

// Connect initializes the database connection using environment variables.
func Connect() (*gorm.DB, error) {
	var err error
	once.Do(func() {
		dsn := buildDSN()
		config := &gorm.Config{
			Logger: logger.Default.LogMode(logger.Info),
		}
		conn, connErr := gorm.Open(mysql.Open(dsn), config)
		if connErr != nil {
			err = fmt.Errorf("failed to connect database: %w", connErr)
			return
		}
		dbInstance = conn
	})

	return dbInstance, err
}

func buildDSN() string {
	host := getenvOrDefault("DB_HOST", "127.0.0.1")
	port := getenvOrDefault("DB_PORT", "3306")
	user := getenvOrDefault("DB_USER", "root")
	password := os.Getenv("DB_PASSWORD")
	name := getenvOrDefault("DB_NAME", "spend_pal")
	params := getenvOrDefault("DB_PARAMS", "charset=utf8mb4&parseTime=True&loc=Local")

	return fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?%s", user, password, host, port, name, params)
}

func getenvOrDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

// MustConnect wraps Connect and terminates the application when a connection cannot be established.
func MustConnect() *gorm.DB {
	db, err := Connect()
	if err != nil {
		log.Fatalf("database connection error: %v", err)
	}
	return db
}

// Migrate performs database migrations for all models.
func Migrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&users.User{},
		&categories.Category{},
		&wallets.Wallet{},
		&transactions.Transaction{},
	)
}
