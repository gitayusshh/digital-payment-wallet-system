
# Digital Payment & Wallet Management System

A modern full-stack fintech application designed to simulate digital payments, wallet management, money transfers, recharges, refunds, and transaction monitoring through a secure and user-friendly interface.

**Disclaimer:** This application uses simulated money only. No real money or payment gateway is involved.

## Live Deployment

- **Frontend:** https://digital-payment-wallet-system.vercel.app
- **Backend:** https://digital-payment-wallet-system.onrender.com
- **GitHub:** https://github.com/gitayusshh/digital-payment-wallet-system

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| API Communication | Axios, REST APIs |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git, GitHub |

## Key Features

### Customer Features

- User registration and login
- JWT-based authentication
- Digital wallet management
- Add simulated money to wallet
- Money transfers between users
- Transaction history
- Simulated recharge and payment processing
- Refund requests
- User profile management

### Admin Features

- Dedicated admin dashboard
- User management
- Transaction monitoring
- Refund management
- Payment analytics
- Account status management

### Security and Reliability

- Password hashing using bcrypt
- Role-based access control
- Protected API endpoints
- API rate limiting
- CORS configuration
- MongoDB atomic transactions
- Idempotency protection against duplicate transactions
- Secure environment variable management

## Admin Login Credentials

- **Email:** admin@example.com
- **Password:** ayush123456789
- **Role:** Administrator

Admin credentials are configured securely through backend environment variables.

## Project Architecture

The application follows a three-tier architecture:

1. **Presentation Layer:** React.js frontend deployed on Vercel.
2. **Application Layer:** Node.js and Express.js REST API deployed on Render.
3. **Database Layer:** MongoDB Atlas for storing users, wallets, transactions, and payment records.

## Prerequisites

- Node.js 20 or higher
- npm
- MongoDB Atlas or a local MongoDB replica set
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/gitayusshh/digital-payment-wallet-system.git
cd digital-payment-wallet-system
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the following environment variables:

env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
ADMIN_NAME=System Admin
ADMIN_EMAIL=ayush@gmail.com
ADMIN_PASSWORD=ayush123456789


Create the admin account:

bash
npm run seed:admin


If upgrading an existing database from an earlier version, run:

bash
npm run migrate:idempotency


Run backend tests:

bash
npm test


Start the backend server:

bash
npm run dev


The backend runs at `http://localhost:5001`.

### 3. Frontend Setup

Open another terminal from the project root:

bash
cd frontend
npm install


Create a frontend `.env` file:

env
VITE_API_URL=http://localhost:5001/api


Start the frontend:

bash
npm run dev


Open `http://localhost:5173` in your browser.

## Deployment Configuration

### Vercel — Frontend

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`

Environment variable:

env
VITE_API_URL=https://digital-payment-wallet-system.onrender.com/api


SPA rewrites are configured through `vercel.json` to support client-side routing and page refreshes.

### Render — Backend

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `node server.js`

Production configuration:

env
PORT=10000
NODE_ENV=production
CLIENT_URL=https://digital-payment-wallet-system.vercel.app

Configure the remaining database, authentication, admin, and webhook secrets securely through the Render dashboard.

## MongoDB Transactions

Wallet transfers, refunds, and recharge processing use Mongoose sessions and `withTransaction()` to maintain data consistency.

MongoDB Atlas or a local replica set is required because standalone MongoDB servers do not support multi-document transactions.





Initialize the replica set:

javascript
rs.initiate()

## API Modules

| Module | Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Wallet | `/api/wallet` |
| Money Transfers | `/api/transfers` |
| Transactions | `/api/transactions` |
| Refunds | `/api/refunds` |
| Payments | `/api/payments` |
| Admin | `/api/admin` |
| Admin Analytics | `/api/admin/analytics` |
| Health Check | `/api/health` |

For detailed API documentation, refer to `docs/API_DOCUMENTATION.md`.

Additional assessment coverage is available in `docs/ASSESSMENT-COVERAGE.md`.

The Postman collection is available in the `postman/` directory.

## Important Implementation Details

- All wallet balances are stored as integer paise to prevent floating-point currency calculation errors.
- Wallet updates and ledger records are committed together using MongoDB transactions.
- Transfer and recharge initiation requests require an `Idempotency-Key` header.
- Duplicate requests return the original transaction instead of applying the wallet change twice.
- Refund approval reverses the original transfer atomically.
- Refunds are rejected when the recipient has insufficient available balance.
- Payment processing, webhook callbacks, and retries are simulated on the server.
- Environment variables and sensitive credentials must never be committed to GitHub.

## Future Enhancements

- Two-factor authentication
- Advanced fraud detection
- Real-time transaction notifications
- Enhanced financial analytics
- Automated reconciliation
- Improved monitoring and audit logging
- Additional security and performance testing

## Disclaimer

This project is developed for technical assessment, educational, and demonstration purposes. It is not intended for real financial transactions.

Production usage would require independent security testing, regulatory compliance, reconciliation mechanisms, monitoring, and stronger operational controls.

## Developer

**Ayush Agnihotri**

GitHub: https://github.com/gitayusshh
