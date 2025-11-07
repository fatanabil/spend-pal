# Spend-Pal Backend

Backend service for the Spend-Pal expense tracker. Built with Go, Gin, GORM, and MySQL, it provides REST APIs for authentication, categories, wallets, transactions, and financial reports.

## Requirements

- Go 1.24+
- MySQL 8 (or compatible)
- Configured `.env` file (see below)

## Environment Variables (`.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `SERVER_PORT` | HTTP port | `8080` |
| `DB_HOST` | MySQL host | `127.0.0.1` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USER` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | `secret` |
| `DB_NAME` | Database name | `spend_pal` |
| `DB_PARAMS` | Extra DSN params | `charset=utf8mb4&parseTime=True&loc=Local` |
| `JWT_SECRET` | HMAC secret | `super-secret-key` |
| `JWT_EXPIRES_IN` | Token TTL (`duration`) | `24h` |

## Getting Started

```bash
cd backend
go run cmd/server/main.go
```

Server runs on `http://localhost:<SERVER_PORT>` with all endpoints prefixed by `/api`.

## Authentication

- `POST /api/auth/register` – create account (`name`, `email`, `password`)
- `POST /api/auth/login` – obtain JWT (`email`, `password`)

Attach JWT via `Authorization: Bearer <token>` for all protected routes. Middleware sets `user_id` context, ensuring a user only sees their own data.

## Endpoints

### Categories
- `GET /api/categories` – list user categories
- `POST /api/categories` – create (`name`, `type`=`income|expense`)
- `PUT /api/categories/:id` – update name/type
- `DELETE /api/categories/:id` – delete (transactions retain but `category_id` cleared)

### Wallets
- `GET /api/wallets` – list wallets with balances
- `POST /api/wallets` – create (`name`, optional `balance`)
- `PUT /api/wallets/:id` – update name/balance
- `DELETE /api/wallets/:id` – delete (blocked if transactions exist)

### Transactions
- `GET /api/transactions` – list transactions; query params `from`, `to`, `category_id`, `wallet_id`
- `POST /api/transactions` – create (`category_id?`, `wallet_id`, `amount`, `note`, `type`, `date`)
- `PUT /api/transactions/:id` – update transaction (reconciles wallet balance)
- `DELETE /api/transactions/:id` – delete and rollback wallet balance impact

`type` accepts `income` or `expense`. Dates support RFC3339 or `YYYY-MM-DD`.

### Reports
- `GET /api/reports/summary` – returns totals: `total_income`, `total_expense`, `balance`

## Data Model Notes

- All models embed `gorm.Model` for `ID`, timestamps, and soft delete metadata.
- Wallet balances automatically adjust based on transaction type and amount.
- Deleting a category unlinks existing transactions by setting `category_id = NULL`.

## Testing

```bash
go test ./...
```

## Next Steps

- Add request/response schemas or OpenAPI specs for stricter contract validation.
- Implement rate limiting or email verification as needed.

