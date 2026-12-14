# API Documentation

Base URL: `http://localhost:5001/api`

Authenticated routes use `Authorization: Bearer <JWT>`. Transfer and recharge initiation requests require an `Idempotency-Key` header. Keys are scoped to the user and operation.

## Authentication
- `POST /auth/register` — `{ name, email, mobile, password }`; creates the customer and wallet atomically.
- `POST /auth/login` — `{ email, password }`; email or mobile accepted in `email`.
- `GET /auth/profile` — current user.
- `PATCH /auth/profile` — update `name` and/or `mobile`.

## Wallet
- `GET /wallet` — wallet ID, balance, available balance, held balance and currency.
- `POST /wallet/add-money` — `{ amount }`; creates a `pending` simulated recharge transaction.
- `POST /payments/simulate/:transactionId` — authenticated simulation step; returns final success/failed status and updates balance only on success.
- `GET /wallet/transactions?page=1&limit=10`
- `GET /wallet/search-users?q=person@example.com` — exact registered email or mobile lookup.

## Transfers
- `POST /transfers` — `{ recipient, amount, description }`; recipient is email or mobile. Requires `Idempotency-Key`.
- `GET /transfers`
- `GET /transfers/:id`

## Transactions
- `GET /transactions?page=1&limit=10&status=success&type=money_transfer&from=2026-01-01&to=2026-12-31&q=TXN`
- Supported user-facing types include `wallet_recharge`, `money_transfer` (outgoing), `money_received` (incoming view), `refund`, and `failed`.
- `GET /transactions/:id`

## Refunds
- `GET /refunds/eligible` — successful outgoing transfers without an existing refund request.
- `POST /refunds` — `{ transactionId, reason }`; successful outgoing transfers only.
- `GET /refunds` — customer sees own requests; admin sees all.
- `PATCH /refunds/:id/status` — admin only; `{ status: "approved"|"rejected", adminNote }`. Approval atomically debits the original recipient and credits the original sender, subject to available balance.

## Payments
- `POST /payments/webhook` — simulated callback; requires `x-webhook-secret` and `{ eventId, transactionId, outcome }`.
- `POST /payments/retry/:transactionId` — authenticated retry for a failed simulated recharge.

## Admin
- `GET /admin/dashboard`
- `GET /admin/users?q=...&page=1&limit=20`
- `GET /admin/users/:id/wallet`
- `PATCH /admin/users/:id/status` — `{ status: "blocked"|"active" }`
- `GET /admin/transactions?status=failed&type=money_transfer&q=TXN&page=1&limit=20`
- `GET /admin/analytics/trends?days=14`
- `GET /admin/analytics/breakdown`

Amounts in request bodies are rupees. Database amounts and wallet API balances are integer paise. All payment flows are simulated; no real money or payment gateway is used.
