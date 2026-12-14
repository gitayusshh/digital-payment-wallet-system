# Assessment coverage and verification notes

## Implemented in the project source
- JWT login/register, bcrypt password hashing, protected routes and customer/admin role checks.
- Atomic customer + wallet provisioning during registration.
- Wallet balances stored as integer paise.
- Transfer balance changes and transaction creation inside MongoDB sessions.
- User/operation-scoped idempotency keys for transfer and recharge initiation.
- Two-step simulated recharge: pending transaction initiation followed by a server-side simulation result.
- Simulated webhook callbacks with shared-secret comparison, unique event IDs and transactional event processing.
- Failed simulated recharge retry.
- Transaction search, date/status/type filtering and pagination.
- Refund eligibility listing, duplicate request prevention, and atomic reverse-ledger refund approval.
- Admin dashboard summary and analytics APIs, user search/block/unblock, individual wallet lookup and transaction filters.
- Frontend pages for authentication, customer dashboard, wallet, recharge, transfer, transactions, transaction details, profile, refunds, admin dashboard, user management, wallet details and admin transactions.

## Important operating requirements
- MongoDB Atlas or a local replica set is required for multi-document transactions.
- Configure `PAYMENT_WEBHOOK_SECRET` in backend `.env` for webhook tests.
- Keep `.env` files and credentials private; never include them in a project ZIP or commit them to Git.
- This is a simulated payment assessment project, not a production financial service.

## Verification status
- Backend JavaScript syntax checks are run as part of the supplied source validation.
- Full MongoDB integration tests, concurrent transaction tests, webhook race tests, browser QA and responsive-device QA still need to be run against a configured replica-set database and browser environment.
- The frontend build could not be verified in the Linux audit environment because the uploaded archive contained platform-specific/incomplete `node_modules`; reinstall dependencies on the target Mac with `npm install` before running `npm run build`.
