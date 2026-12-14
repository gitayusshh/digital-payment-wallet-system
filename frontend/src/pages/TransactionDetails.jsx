import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const money = (paise = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default function TransactionDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [txn, setTxn] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    api.get(`/transactions/${id}`)
      .then((r) => { setTxn(r.data.transaction); setError(""); })
      .catch((e) => setError(e.response?.data?.message || "Transaction unavailable."))
      .finally(() => setLoading(false));
  }, [id]);

  async function retryPayment() {
    setRetrying(true); setActionMessage(""); setActionError(false);
    try {
      const result = await api.post(`/payments/retry/${txn.transactionId}`);
      const refreshed = await api.get(`/transactions/${result.data.transaction._id}`);
      setTxn(refreshed.data.transaction);
      setActionMessage(`Retry completed: ${result.data.transaction.status}.`);
      setActionError(result.data.transaction.status !== "success");
    } catch (e) {
      setActionMessage(e.response?.data?.message || "Payment retry failed.");
      setActionError(true);
    } finally { setRetrying(false); }
  }

  const typeLabel = txn?.type === "money_transfer" && String(txn.receiver?._id || txn.receiver) === String(user?.id)
    ? "money received" : txn?.type?.replaceAll("_", " ");

  return <>
    <div className="page-heading"><div><p className="eyebrow">PAYMENT DETAILS</p><h1>Transaction details</h1></div><Link to="/transactions">Back</Link></div>
    {error && <div className="alert error">{error}</div>}
    {loading && <p className="muted">Loading transaction…</p>}
    {txn && <div className="form-panel details"><span className={`status ${txn.status}`}>{txn.status}</span><h2>{money(txn.amountPaise)}</h2><p className="muted">{txn.transactionId}</p>
      {[["Type", typeLabel], ["Description", txn.description || "—"], ["Payment reference", txn.paymentReferenceId || "—"], ["Sender", txn.sender?.name || "—"], ["Sender email", txn.sender?.email || "—"], ["Receiver", txn.receiver?.name || "—"], ["Receiver email", txn.receiver?.email || "—"], ["Created", new Date(txn.createdAt).toLocaleString()], ["Processed", txn.processedAt ? new Date(txn.processedAt).toLocaleString() : "—"], ["Failure reason", txn.failureReason || "—"]].map(([key, value]) => <div className="detail-row" key={key}><span>{key}</span><b>{value}</b></div>)}
      {actionMessage && <div className={`alert ${actionError ? "error" : "success"}`}>{actionMessage}</div>}
      {txn.type === "failed" && txn.failedOperation === "wallet_recharge" && <button className="btn btn-primary retry-payment" disabled={retrying} onClick={retryPayment}>{retrying ? "Retrying…" : "Retry simulated payment"}</button>}
      {txn.type === "money_transfer" && txn.status === "success" && String(txn.sender?._id || txn.sender) === String(user?.id) && <p className="muted refund-hint">Need to reverse this transfer? Visit <Link to="/refunds">Refunds</Link> to request a refund.</p>}
    </div>}
  </>;
}
