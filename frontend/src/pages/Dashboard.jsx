import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowDownLeft, Wallet, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
const money = p => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format((p||0)/100);
export default function Dashboard(){
 const {user}=useAuth();
 const [wallet,setWallet]=useState(null),[txns,setTxns]=useState([]),[error,setError]=useState("");
 useEffect(()=>{Promise.all([api.get("/wallet"),api.get("/transactions?limit=5")]).then(([w,t])=>{setWallet(w.data.wallet);setTxns(t.data.items);}).catch(e=>setError(e.response?.data?.message||"Could not load dashboard."));},[]);
 return <><div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Your dashboard</h1><p className="muted">A quick look at your wallet activity.</p></div><Link className="btn btn-primary" to="/add-money">+ Add money</Link></div>{error&&<div className="alert error">{error}</div>}<div className="stats-grid"><StatCard label="Wallet balance" value={wallet?money(wallet.balancePaise):"Loading…"} note="Total wallet funds" icon={Wallet}/><StatCard label="Available balance" value={wallet?money(wallet.availablePaise):"—"} note="Available to spend" icon={Activity}/><StatCard label="Recent activity" value={txns.length} note="Latest transactions" icon={ArrowUpRight}/></div><div className="panel"><div className="panel-heading"><div><h2>Recent transactions</h2><p className="muted">Your latest wallet activity</p></div><Link to="/transactions">View all</Link></div>{txns.length===0?<p className="empty">No transactions yet. Add money to get started.</p>:<div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>{txns.map(t=><tr key={t._id}><td><b>{t.transactionId}</b></td><td>{t.type==="money_transfer"&&String(t.receiver?._id||t.receiver)===String(user?.id)?"money received":t.type.replaceAll("_"," ")}</td><td>{money(t.amountPaise)}</td><td><span className={`status ${t.status}`}>{t.status}</span></td><td>{new Date(t.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}</div><div className="quick-grid"><Link className="quick-card" to="/transfer"><ArrowUpRight/><b>Send money</b><small>Transfer to another NovaPay user</small></Link><Link className="quick-card" to="/transactions"><ArrowDownLeft/><b>Transaction history</b><small>Review your payments and receipts</small></Link></div></>;
}
