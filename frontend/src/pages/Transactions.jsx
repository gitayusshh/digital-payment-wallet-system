import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const money = (paise = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default function Transactions() {
  const { user } = useAuth();
  const [data, setData] = useState({ items: [], pages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get("/transactions", { params: { page, limit: 10, status, type, q, from, to } })
      .then((r) => { setData(r.data); setError(""); })
      .catch((e) => setError(e.response?.data?.message || "Unable to load transactions."))
      .finally(() => setLoading(false));
  }, [page, status, type, q, from, to]);

  return <>
    <div className="page-heading"><div><p className="eyebrow">ACTIVITY</p><h1>Transactions</h1><p className="muted">Search and filter your payment history.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    <div className="filter-row">
      <input placeholder="Search transaction ID" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}/>
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["pending", "processing", "success", "failed", "refunded"].map((x) => <option key={x}>{x}</option>)}</select>
      <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">All types</option>{["wallet_recharge", "money_transfer", "money_received", "refund", "failed"].map((x) => <option key={x} value={x}>{x.replaceAll("_", " ")}</option>)}</select>
      <input aria-label="From date" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }}/>
      <input aria-label="To date" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }}/>
    </div>
    <div className="panel table-wrap"><table><thead><tr><th>Transaction ID</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th><th></th></tr></thead><tbody>
      {data.items.map((t) => <tr key={t._id}><td>{t.transactionId}</td><td>{t.type === "money_transfer" && String(t.receiver?._id || t.receiver) === String(user?.id) ? "money received" : t.type.replaceAll("_", " ")}</td><td>{money(t.amountPaise)}</td><td><span className={`status ${t.status}`}>{t.status}</span></td><td>{new Date(t.createdAt).toLocaleDateString()}</td><td><Link to={`/transactions/${t._id}`}>Details</Link></td></tr>)}
    </tbody></table>{loading && <p className="empty">Loading transactions…</p>}{!loading && !data.items.length && <p className="empty">No matching transactions.</p>}</div>
    <div className="pagination"><button className="btn btn-light" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pages || 1}</span><button className="btn btn-light" disabled={page >= (data.pages || 1) || loading} onClick={() => setPage(page + 1)}>Next</button></div>
  </>;
}
