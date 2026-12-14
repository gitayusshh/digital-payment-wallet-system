import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      await updateProfile({ name: name.trim(), mobile: mobile.trim() });
      setMessage("Profile updated successfully."); setError(false);
    } catch (e) {
      setMessage(e.response?.data?.message || "Unable to update profile."); setError(true);
    } finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">ACCOUNT</p><h1>Profile</h1><p className="muted">Manage your account information.</p></div></div>
    {message && <div className={`alert ${error ? "error" : "success"}`}>{message}</div>}
    <div className="form-panel"><form onSubmit={submit}>
      <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength="80"/></label>
      <label>Email address<input value={user?.email || ""} disabled/></label>
      <label>Mobile number<input value={mobile} onChange={(e) => setMobile(e.target.value)} required pattern="[0-9]{10,15}" title="Enter 10 to 15 digits"/></label>
      <label>Role<input value={user?.role || ""} disabled/></label>
      <label>Account status<input value={user?.status || ""} disabled/></label>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </form></div>
  </>;
}
