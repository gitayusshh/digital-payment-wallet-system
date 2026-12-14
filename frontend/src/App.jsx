import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import { AddMoney, Transfer, WalletPage } from "./pages/WalletPages";
import Transactions from "./pages/Transactions";
import TransactionDetails from "./pages/TransactionDetails";
import Profile from "./pages/Profile";
import Refunds from "./pages/Refunds";
import { AdminDashboard, AdminUsers, AdminTransactions, AdminWalletDetails } from "./pages/Admin";
function Home(){const {user,loading}=useAuth();if(loading)return <div className="center">Loading…</div>;return <Navigate to={user?(user.role==="admin"?"/admin":"/dashboard"):"/login"} replace/>;}
function AppRoutes(){return <Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route element={<ProtectedRoute/>}><Route element={<Layout/>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/wallet" element={<WalletPage/>}/><Route path="/add-money" element={<AddMoney/>}/><Route path="/transfer" element={<Transfer/>}/><Route path="/transactions" element={<Transactions/>}/><Route path="/transactions/:id" element={<TransactionDetails/>}/><Route path="/refunds" element={<Refunds/>}/><Route path="/profile" element={<Profile/>}/></Route></Route><Route element={<ProtectedRoute role="admin"/>}><Route element={<Layout/>}><Route path="/admin" element={<AdminDashboard/>}/><Route path="/admin/users" element={<AdminUsers/>}/><Route path="/admin/users/:id/wallet" element={<AdminWalletDetails/>}/><Route path="/admin/transactions" element={<AdminTransactions/>}/><Route path="/admin/refunds" element={<Refunds/>}/></Route></Route><Route path="*" element={<Home/>}/></Routes>}
export default function App(){return <AuthProvider><AppRoutes/></AuthProvider>}
