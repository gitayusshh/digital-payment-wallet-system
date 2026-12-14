import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const money = (paise = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default function Refunds() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [eligible, setEligible] = useState([]);
  const [txn, setTxn] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const r = await api.get("/refunds");
      setItems(r.data.items || []);
      if (user?.role !== "admin") {
        const e = await api.get("/refunds/eligible");
        setEligible(e.data.items || []);
      }
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to load refunds."); setError(true);
    }
  }
  useEffect(() => { load(); }, []);

  async function request(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      await api.post("/refunds", { transactionId: txn, reason });
      setMsg("Refund request submitted for admin review."); setError(false); setTxn(""); setReason(""); await load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Refund request failed."); setError(true);
    } finally { setBusy(false); }
  }

  async function review(id, status) {
    setBusy(true);
    try {
      await api.patch(`/refunds/${id}/status`, { status });
      setMsg(`Refund ${status}.`); setError(false); await load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Could not update refund."); setError(true);
    } finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">REFUNDS</p><h1>Refund management</h1><p className="muted">{user?.role === "admin" ? "Review customer refund requests." : "Request a refund for an eligible successful transfer."}</p></div></div>
    {msg && <div className={`alert ${error ? "error" : "success"}`}>{msg}</div>}
    {user?.role !== "admin" && <div className="form-panel refund-request"><form onSubmit={request}>
      <label>Eligible transaction<select value={txn} onChange={(e) => setTxn(e.target.value)} required><option value="">Select a successful transfer</option>{eligible.map((t) => <option key={t._id} value={t._id}>{t.transactionId} · {money(t.amountPaise)} · {new Date(t.createdAt).toLocaleDateString()}</option>)}</select></label>
      {!eligible.length && <p className="muted">No eligible transactions available for refund.</p>}
      <label>Reason<textarea value={reason} onChange={(e) => setReason(e.target.value)} required maxLength="500" placeholder="Explain why you are requesting a refund."/></label>
      <button className="btn btn-primary" disabled={busy || !eligible.length || !txn}>{busy ? "Submitting…" : "Submit refund request"}</button>
    </form></div>}
    <div className="panel table-wrap"><table><thead><tr><th>Request</th><th>Transaction</th><th>Requester</th><th>Reason</th><th>Status</th>{user?.role === "admin" && <th>Actions</th>}</tr></thead><tbody>
      {items.map((r) => <tr key={r._id}><td>{r._id.slice(-8)}</td><td>{r.transaction?.transactionId}</td><td>{r.requester?.name}</td><td>{r.reason}</td><td><span className={`status ${r.status}`}>{r.status}</span></td>{user?.role === "admin" && <td>{r.status === "pending" && <><button className="btn btn-primary btn-small" disabled={busy} onClick={() => review(r._id, "approved")}>Approve</button> <button className="btn btn-light btn-small" disabled={busy} onClick={() => review(r._id, "rejected")}>Reject</button></>}</td>}</tr>)}
    </tbody></table>{!items.length && <p className="empty">No refund requests found.</p>}</div>
  </>;
}
