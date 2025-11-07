package main

import (
	"log"
	"os"
	"strings"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"spend-pal/internal/auth"
	"spend-pal/internal/categories"
	"spend-pal/internal/db"
	"spend-pal/internal/reports"
	"spend-pal/internal/transactions"
	"spend-pal/internal/wallets"
	"spend-pal/pkg/middleware"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Printf(".env file not found: %v", err)
	}

	database := db.MustConnect()
	if err := db.Migrate(database); err != nil {
		log.Fatalf("migration failed: %v", err)
	}

	router := gin.Default()

	router.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOrigins(),
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	api := router.Group("/api")

	authService := auth.NewService(database)
	authHandler := auth.NewHandler(authService)
	authHandler.RegisterRoutes(api.Group("/auth"))

	authMiddleware := middleware.AuthMiddleware()

	categoryService := categories.NewService(database)
	categoryHandler := categories.NewHandler(categoryService)
	categoryHandler.RegisterRoutes(api.Group("/categories"), authMiddleware)

	walletService := wallets.NewService(database)
	walletHandler := wallets.NewHandler(walletService)
	walletHandler.RegisterRoutes(api.Group("/wallets"), authMiddleware)

	transactionService := transactions.NewService(database)
	transactionHandler := transactions.NewHandler(transactionService)
	transactionHandler.RegisterRoutes(api.Group("/transactions"), authMiddleware)

	reportService := reports.NewService(database)
	reportHandler := reports.NewHandler(reportService)
	reportHandler.RegisterRoutes(api.Group("/reports"), authMiddleware)

	port := os.Getenv("SERVER_PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server running on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("failed to start server: %v", err)
	}
}

func allowedOrigins() []string {
	origins := os.Getenv("CORS_ALLOWED_ORIGINS")
	if origins == "" {
		return []string{"http://localhost:3000"}
	}

	parts := strings.Split(origins, ",")
	for i := range parts {
		parts[i] = strings.TrimSpace(parts[i])
	}
	return parts
}
