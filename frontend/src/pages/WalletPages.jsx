import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { idempotencyKey } from "../services/api";
import { useAuth } from "../context/AuthContext";

const money = (paise = 0) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR"
}).format(paise / 100);

function Notice({ message, error }) {
  return message ? <div className={`alert ${error ? "error" : "success"}`}>{message}</div> : null;
}

export function WalletPage() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/wallet"), api.get("/wallet/transactions", { params: { page: 1, limit: 5 } })])
      .then(([w, t]) => { setWallet(w.data.wallet); setItems(t.data.items || []); })
      .catch((e) => setError(e.response?.data?.message || "Unable to load wallet details."))
      .finally(() => setLoading(false));
  }, []);

  return <>
    <div className="page-heading"><div><p className="eyebrow">WALLET</p><h1>My wallet</h1><p className="muted">Wallet balance and recent activity.</p></div><Link className="btn btn-primary" to="/add-money">Add money</Link></div>
    {error && <Notice message={error} error />}
    <div className="balance-card"><span>Available balance</span><strong>{loading ? "Loading…" : money(wallet?.availablePaise)}</strong><small>Total balance: {wallet ? money(wallet.balancePaise) : "—"} · {wallet?.currency || "INR"}</small></div>
    {wallet && <div className="panel wallet-meta"><div className="detail-row"><span>Wallet ID</span><b>{wallet.walletId}</b></div><div className="detail-row"><span>Held balance</span><b>{money(wallet.heldPaise)}</b></div><div className="detail-row"><span>Created</span><b>{new Date(wallet.createdAt).toLocaleString()}</b></div></div>}
    <p className="muted">This is a simulated wallet. No real money or payment network is connected.</p>
    <div className="panel"><div className="panel-heading"><div><h2>Recent wallet activity</h2><p className="muted">Latest five entries</p></div><Link to="/transactions">View all</Link></div>
      <div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Type</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
        {items.map((t) => <tr key={t._id}><td>{t.transactionId}</td><td>{t.type === "money_transfer" && String(t.receiver?._id || t.receiver) === String(user?.id) ? "money received" : t.type.replaceAll("_", " ")}</td><td>{money(t.amountPaise)}</td><td><span className={`status ${t.status}`}>{t.status}</span></td><td><Link to={`/transactions/${t._id}`}>Details</Link></td></tr>)}
      </tbody></table>{!loading && !items.length && <p className="empty">No wallet transactions yet.</p>}</div>
    </div>
  </>;
}

export function AddMoney() {
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState("");
  const [requestKey, setRequestKey] = useState(idempotencyKey());

  async function simulate(transactionId) {
    setBusy(true);
    try {
      const r = await api.post(`/payments/simulate/${transactionId}`);
      setMsg(`Recharge ${r.data.transaction.status}: ${r.data.transaction.transactionId}`);
      setErr(r.data.transaction.status !== "success");
      setPendingId(r.data.transaction.status === "pending" ? transactionId : "");
      if (r.data.transaction.status !== "pending") { setAmount(""); setRequestKey(idempotencyKey()); }
    } catch (e) {
      setMsg(`Payment is not confirmed yet. Transaction ID: ${transactionId}. You can retry the simulation.`);
      setErr(true);
      setPendingId(transactionId);
    } finally { setBusy(false); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg(""); setPendingId("");
    try {
      const initiated = await api.post("/wallet/add-money", { amount: Number(amount) }, {
        headers: { "Idempotency-Key": requestKey }
      });
      await simulate(initiated.data.transaction.transactionId);
    } catch (e) {
      setMsg(e.response?.data?.message || "Could not initiate simulated recharge.");
      setErr(true);
      setBusy(false);
    }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">WALLET</p><h1>Add money</h1><p className="muted">Run a simulated payment workflow.</p></div></div>
    <div className="form-panel"><Notice message={msg} error={err}/>
      <form onSubmit={submit}><label>Amount (INR)<input type="number" min="1" step="0.01" value={amount} disabled={Boolean(pendingId)} onChange={(e) => { setAmount(e.target.value); setRequestKey(idempotencyKey()); }} required placeholder="Enter amount"/></label>
        <p className="muted">The backend creates a pending transaction, simulates payment processing and updates the wallet only after success.</p>
        <button className="btn btn-primary" disabled={busy || Boolean(pendingId)}>{busy ? "Processing…" : "Continue recharge"}</button>
      </form>
      {pendingId && <button className="btn btn-light retry-payment" disabled={busy} onClick={() => simulate(pendingId)}>Retry payment simulation</button>}
    </div>
  </>;
}

export function Transfer() {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [found, setFound] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [requestKey, setRequestKey] = useState(idempotencyKey());

  async function search() {
    setFound(null); setMsg("");
    try {
      const r = await api.get("/wallet/search-users", { params: { q: recipient.trim() } });
      setFound(r.data.users[0] || false);
    } catch { setFound(false); }
  }

  async function submit(e) {
    e.preventDefault();
    if (!found) return;
    setBusy(true); setMsg("");
    try {
      const r = await api.post("/transfers", { recipient, amount: Number(amount), description }, {
        headers: { "Idempotency-Key": requestKey }
      });
      setMsg(`Transfer ${r.data.transaction.status}. Transaction ID: ${r.data.transaction.transactionId}`);
      setErr(r.data.transaction.status !== "success");
      setAmount(""); setDescription(""); setRequestKey(idempotencyKey());
    } catch (e) {
      setMsg(e.response?.data?.message || "Transfer failed."); setErr(true);
    } finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">PAYMENTS</p><h1>Send money</h1><p className="muted">Transfer simulated funds to another registered customer.</p></div></div>
    <div className="form-panel"><Notice message={msg} error={err}/><form onSubmit={submit}>
      <label>Recipient email or mobile<div className="inline-field"><input value={recipient} onChange={(e) => { setRecipient(e.target.value); setFound(null); setRequestKey(idempotencyKey()); }} required/><button type="button" className="btn btn-light" onClick={search} disabled={!recipient.trim()}>Verify</button></div></label>
      {found && <div className="alert success">Recipient verified: <b>{found.name}</b> · {found.email} · {found.mobile}</div>}
      {found === false && <div className="alert error">No exact match found. Enter the registered email or mobile number.</div>}
      <label>Amount (INR)<input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setRequestKey(idempotencyKey()); }} required/></label>
      <label>Description (optional)<input maxLength="250" value={description} onChange={(e) => { setDescription(e.target.value); setRequestKey(idempotencyKey()); }} placeholder="What is this payment for?"/></label>
      <p className="muted">Verify the recipient before confirming. You cannot transfer money to yourself.</p>
      <button className="btn btn-primary" disabled={busy || !found}>{busy ? "Processing transfer…" : "Confirm transfer"}</button>
    </form></div>
  </>;
}
