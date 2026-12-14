import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import StatCard from "../components/StatCard";

const money = (paise = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

function TrendBars({ items = [] }) {
  const recent = items.slice(-14);
  const max = Math.max(1, ...recent.map((x) => x.count));
  return <div className="trend-chart" aria-label="Daily transaction count for the last 14 days">
    {recent.map((item) => <div className="trend-column" key={item._id} title={`${item._id}: ${item.count} transactions`}>
      <div className="trend-bar-wrap"><div className="trend-bar" style={{ height: `${Math.max(4, item.count / max * 100)}%` }}/></div>
      <small>{item._id.slice(5)}</small>
    </div>)}
    {!recent.length && <p className="empty">No trend data available.</p>}
  </div>;
}

export function AdminDashboard() {
  const [data, setData] = useState(null);
  const [trends, setTrends] = useState([]);
  const [breakdown, setBreakdown] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/admin/dashboard"),
      api.get("/admin/analytics/trends", { params: { days: 14 } }),
      api.get("/admin/analytics/breakdown")
    ]).then(([summary, trend, split]) => {
      setData(summary.data);
      setTrends(trend.data.items || []);
      setBreakdown(split.data.statuses || []);
    }).catch((e) => setError(e.response?.data?.message || "Unable to load admin analytics."))
      .finally(() => setLoading(false));
  }, []);

  const totalStatus = breakdown.reduce((sum, item) => sum + item.count, 0) || 1;
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Admin overview</h1><p className="muted">Monitor platform activity and simulated wallet operations.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    <div className="stats-grid admin-stats">
      <StatCard label="Registered users" value={data?.totalUsers ?? (loading ? "Loading…" : "—")}/>
      <StatCard label="Total wallet balance" value={data ? money(data.totalWalletBalancePaise) : "—"}/>
      <StatCard label="Total transactions" value={data?.totalTransactions ?? "—"}/>
      <StatCard label="Successful transactions" value={data?.successfulTransactions ?? "—"}/>
      <StatCard label="Failed transactions" value={data?.failedTransactions ?? "—"}/>
      <StatCard label="Transaction volume" value={data ? money(data.totalTransactionVolumePaise) : "—"}/>
    </div>
    <div className="admin-analytics-grid">
      <div className="panel"><div className="panel-heading"><div><h2>Transaction activity</h2><p className="muted">Daily transaction count · last 14 days</p></div></div><TrendBars items={trends}/></div>
      <div className="panel"><div className="panel-heading"><div><h2>Transaction status</h2><p className="muted">Platform-wide status distribution</p></div></div>
        <div className="status-breakdown">{breakdown.map((item) => <div className="breakdown-row" key={item._id}><div><span className={`status ${item._id}`}>{item._id}</span><b>{item.count}</b></div><div className="breakdown-track"><span style={{ width: `${item.count / totalStatus * 100}%` }}/></div></div>)}{!breakdown.length && <p className="empty">No transaction data available.</p>}</div>
      </div>
    </div>
  </>;
}

export function AdminUsers() {
  const [data, setData] = useState({ items: [], pages: 1 });
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    try { const r = await api.get("/admin/users", { params: { q, page, limit: 10 } }); setData(r.data); setMsg(""); }
    catch (e) { setMsg(e.response?.data?.message || "Unable to load users."); }
    finally { setBusy(false); }
  }
  useEffect(() => { load(); }, [q, page]);

  async function toggle(user) {
    setBusy(true);
    try { await api.patch(`/admin/users/${user._id}/status`, { status: user.status === "active" ? "blocked" : "active" }); await load(); }
    catch (e) { setMsg(e.response?.data?.message || "Could not update user status."); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>User management</h1><p className="muted">Search customers, inspect wallet details and manage account status.</p></div></div>
    {msg && <div className="alert error">{msg}</div>}
    <input className="search-input" placeholder="Search name, email or mobile" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}/>
    <div className="panel table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Status</th><th>Wallet</th><th>Action</th></tr></thead><tbody>
      {data.items.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.mobile}</td><td><span className={`status ${u.status}`}>{u.status}</span></td><td><Link to={`/admin/users/${u._id}/wallet`}>View wallet</Link></td><td><button className="btn btn-light btn-small" disabled={busy} onClick={() => toggle(u)}>{u.status === "active" ? "Block" : "Unblock"}</button></td></tr>)}
    </tbody></table>{!data.items.length && <p className="empty">No users found.</p>}</div>
    <div className="pagination"><button className="btn btn-light" disabled={page <= 1 || busy} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pages || 1}</span><button className="btn btn-light" disabled={page >= (data.pages || 1) || busy} onClick={() => setPage(page + 1)}>Next</button></div>
  </>;
}

export function AdminWalletDetails() {
  const { id } = useParams();
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/admin/users/${id}/wallet`).then((r) => setWallet(r.data.wallet)).catch((e) => setError(e.response?.data?.message || "Unable to load wallet.")); }, [id]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Customer wallet details</h1></div><Link to="/admin/users">Back to users</Link></div>
    {error && <div className="alert error">{error}</div>}
    {wallet && <div className="form-panel details"><h2>{money(wallet.balancePaise)}</h2><p className="muted">Total wallet balance</p>
      {[ ["Customer", wallet.user?.name], ["Email", wallet.user?.email], ["Mobile", wallet.user?.mobile], ["Wallet ID", wallet._id], ["Available balance", money(wallet.balancePaise - wallet.heldPaise)], ["Held balance", money(wallet.heldPaise)], ["Currency", wallet.currency], ["Created", new Date(wallet.createdAt).toLocaleString()] ].map(([label, value]) => <div className="detail-row" key={label}><span>{label}</span><b>{value || "—"}</b></div>)}
    </div>}
  </>;
}

export function AdminTransactions() {
  const [data, setData] = useState({ items: [], pages: 1 });
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/admin/transactions", { params: { status, type, q, page, limit: 10 } })
      .then((r) => { setData(r.data); setError(""); })
      .catch((e) => setError(e.response?.data?.message || "Unable to load transactions."));
  }, [status, type, q, page]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>All transactions</h1><p className="muted">Search and filter all wallet transactions.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    <div className="filter-row"><input placeholder="Search transaction ID" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}/>
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["pending", "processing", "success", "failed", "refunded"].map((x) => <option key={x}>{x}</option>)}</select>
      <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">All types</option>{["wallet_recharge", "money_transfer", "refund", "failed"].map((x) => <option key={x} value={x}>{x.replaceAll("_", " ")}</option>)}</select>
    </div>
    <div className="panel table-wrap"><table><thead><tr><th>ID</th><th>Sender</th><th>Receiver</th><th>Amount</th><th>Type</th><th>Status</th><th>Date</th></tr></thead><tbody>
      {data.items.map((t) => <tr key={t._id}><td>{t.transactionId}</td><td>{t.sender?.name || "System"}</td><td>{t.receiver?.name || "—"}</td><td>{money(t.amountPaise)}</td><td>{t.type.replaceAll("_", " ")}</td><td><span className={`status ${t.status}`}>{t.status}</span></td><td>{new Date(t.createdAt).toLocaleString()}</td></tr>)}
    </tbody></table>{!data.items.length && <p className="empty">No matching transactions.</p>}</div>
    <div className="pagination"><button className="btn btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pages || 1}</span><button className="btn btn-light" disabled={page >= (data.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
  </>;
}
