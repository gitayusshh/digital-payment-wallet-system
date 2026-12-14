const test = require("node:test");
const assert = require("node:assert/strict");
const schemas = require("../validations/schemas");
const { toPaise } = require("../utils/money");

test("login validation returns boolean true for valid credentials", () => {
  assert.equal(schemas.login({ email: "customer@example.com", password: "StrongPass123" }), true);
});

test("login validation never returns the submitted password", () => {
  const password = "SecretPass123";
  assert.equal(schemas.login({ email: "invalid", password }), "Enter valid email/mobile and password.");
});

test("registration validation checks all required fields", () => {
  assert.equal(schemas.register({
    name: "Test Customer", email: "customer@example.com", mobile: "9876543210", password: "StrongPass123"
  }), true);
  assert.equal(typeof schemas.register({ name: "", email: "bad", mobile: "1", password: "x" }), "string");
});

test("amount validation accepts common floating point decimal values", () => {
  assert.equal(schemas.amount({ amount: 0.29 }), true);
  assert.equal(schemas.amount({ amount: 12.34 }), true);
  assert.equal(typeof schemas.amount({ amount: 1.999 }), "string");
});

test("transfer validation requires recipient and valid amount", () => {
  assert.equal(schemas.transfer({ recipient: "friend@example.com", amount: 20, description: "Lunch" }), true);
  assert.equal(typeof schemas.transfer({ recipient: "", amount: 0 }), "string");
});

test("rupees convert to integer paise without floating point errors", () => {
  assert.equal(toPaise(0.29), 29);
  assert.equal(toPaise(12.34), 1234);
  assert.throws(() => toPaise(0), { statusCode: 400 });
  assert.throws(() => toPaise(1.999), { statusCode: 400 });
});
