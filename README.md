# Digital Payment & Wallet Management System

A simulated-money fintech application. No real payment gateway or real money is used.

## Requirements
- Node.js 20+
- MongoDB Atlas or local MongoDB configured as a **replica set** (required for multi-document transactions)
- npm

## Setup
1. Open this folder in VS Code.
2. Backend:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   # Fill MONGODB_URI, JWT_SECRET, CLIENT_URL in .env
   # If upgrading an existing database from the earlier ZIP, run this once:
   npm run migrate:idempotency
   npm run seed:admin
   npm test
   npm run dev
   ```
3. Frontend, in another terminal:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
4. Open the Vite URL shown in terminal (normally http://localhost:5173).

The admin seed script reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD from backend/.env.
Do not use the example secrets in production. Use a long random JWT_SECRET.

## MongoDB transactions
Wallet transfers, refunds and recharge processing use Mongoose sessions and `withTransaction`.
A standalone MongoDB server does not support transactions. Use MongoDB Atlas or a local replica set.
For local development, start MongoDB with `mongod --replSet rs0`, then run `mongosh` and execute:
`rs.initiate()`.

## Important implementation notes
- All balances are stored as integer paise to avoid floating-point currency errors.
- Wallet changes and ledger records are committed together.
- Transfer and recharge initiation requests require an `Idempotency-Key` header. Keys are scoped by user and operation; reusing a key returns the original transaction rather than applying the wallet change twice.
- Refund approval reverses the original transfer by debiting the recipient and crediting the sender in one MongoDB transaction. It is rejected if the recipient no longer has enough available balance.
- Payment processing is simulated on the server. Never connect real money or expose secrets in frontend code.
- This is an assessment/learning implementation. Before production use, add formal security review, monitoring, reconciliation, stronger operational controls and independent testing.

## Main API
See `docs/API_DOCUMENTATION.md`.


Extended APIs: webhook callback and retry (`/api/payments`), plus admin analytics (`/api/admin/analytics`). See `docs/ASSESSMENT-COVERAGE.md` and import the Postman collection from `postman/`. Configure `PAYMENT_WEBHOOK_SECRET` in backend `.env`.
