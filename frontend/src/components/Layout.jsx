import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Wallet, LayoutDashboard, ArrowLeftRight, History, UserRound, ShieldCheck, LogOut, PlusCircle, RefreshCcw } from "lucide-react";
export default function Layout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  const admin = user?.role === "admin";
  const links = admin ? [["/admin","Overview",ShieldCheck],["/admin/users","Users",UserRound],["/admin/transactions","Transactions",History],["/admin/refunds","Refunds",RefreshCcw]] :
    [["/dashboard","Overview",LayoutDashboard],["/wallet","My Wallet",Wallet],["/add-money","Add Money",PlusCircle],["/transfer","Transfer",ArrowLeftRight],["/transactions","Transactions",History],["/refunds","Refunds",RefreshCcw],["/profile","Profile",UserRound]];
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-icon"><Wallet size={21}/></span> NovaPay</div><div className="side-label">{admin ? "ADMIN CONSOLE" : "PERSONAL WALLET"}</div><nav>{links.map(([to,label,Icon])=><NavLink key={to} to={to} end><Icon size={18}/>{label}</NavLink>)}</nav><div className="side-user"><div className="avatar">{user?.name?.[0]?.toUpperCase()}</div><div><b>{user?.name}</b><small>{admin ? "Administrator" : "Customer"}</small></div></div></aside><main className="main-area"><header className="topbar"><div><span className="muted">Welcome back, </span><b>{user?.name}</b></div><button className="btn btn-light" onClick={()=>{logout();navigate("/login");}}><LogOut size={16}/> Logout</button></header><section className="page-content"><Outlet/></section></main></div>;
}
