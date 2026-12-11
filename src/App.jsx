import { useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./services/api";
import "./App.css";

const ngn = (v) =>
`₦${Number(v || 0).toLocaleString("en-NG", {
minimumFractionDigits: 2,
maximumFractionDigits: 2,
})}`;

const pick = (res, key) => res?.data?.[key] ?? res?.[key] ?? res?.data ?? res ?? [];

export default function App() {
const [token, setTok] = useState(getToken());
const [authMode, setAuthMode] = useState("login");
const [authForm, setAuthForm] = useState({
firstName: "",
lastName: "",
email: "",
password: "",
code: "",
setupToken: "",
});
const [loading, setLoading] = useState(false);
const [msg, setMsg] = useState({ type: "", text: "" });

const [tab, setTab] = useState("dashboard");
const [profile, setProfile] = useState(null);
const [kycStatus, setKycStatus] = useState(null);
const [salaryAcc, setSalaryAcc] = useState(null);
const [wallets, setWallets] = useState([]);
const [beneficiaries, setBeneficiaries] = useState([]);
const [banks, setBanks] = useState([]);
const [rules, setRules] = useState([]);
const [txns, setTxns] = useState([]);
const [notifs, setNotifs] = useState([]);
const [selectedTxn, setSelectedTxn] = useState(null);

const [kycForm, setKycForm] = useState({ bvn: "", nin: "", phoneNumber: "" });
const [walletForm, setWalletForm] = useState({ name: "", category: "Savings", targetAmount: "" });
const [benForm, setBenForm] = useState({
bankCode: "",
bankName: "",
accountNumber: "",
accountName: "",
relationship: "Family",
});
const [ruleForm, setRuleForm] = useState({
name: "",
destinationType: "WALLET",
destinationId: "",
splitType: "PERCENTAGE",
value: "",
priority: 1,
});
const [simAmount, setSimAmount] = useState("600000");
const [simResult, setSimResult] = useState(null);

const notify = (type, text) => setMsg({ type, text });

const loadAll = async () => {
if (!getToken()) return;
setLoading(true);
try {
const [u, k, s, w, b, bk, r, t, n] = await Promise.allSettled([
api("/api/v1/users/me"),
api("/api/v1/kyc/status"),
api("/api/v1/salary-account"),
api("/api/v1/wallets"),
api("/api/v1/beneficiaries"),
api("/api/v1/beneficiaries/banks"),
api("/api/v1/split-rules"),
api("/api/v1/transactions"),
api("/api/v1/notifications"),
]);
if (u.status === "fulfilled") setProfile(pick(u.value, "user"));
if (k.status === "fulfilled") setKycStatus(pick(k.value, "kyc"));
if (s.status === "fulfilled") setSalaryAcc(pick(s.value, "salaryAccount"));
if (w.status === "fulfilled") setWallets(Array.isArray(pick(w.value, "wallets")) ? pick(w.value, "wallets") : []);
if (b.status === "fulfilled") setBeneficiaries(Array.isArray(pick(b.value, "beneficiaries")) ? pick(b.value, "beneficiaries") : []);
if (bk.status === "fulfilled") setBanks(Array.isArray(pick(bk.value, "banks")) ? pick(bk.value, "banks") : []);
if (r.status === "fulfilled") setRules(Array.isArray(pick(r.value, "rules")) ? pick(r.value, "rules") : []);
if (t.status === "fulfilled") setTxns(Array.isArray(pick(t.value, "transactions")) ? pick(t.value, "transactions") : []);
if (n.status === "fulfilled") setNotifs(Array.isArray(pick(n.value, "notifications")) ? pick(n.value, "notifications") : []);
} finally {
setLoading(false);
}
};

useEffect(() => {
if (token) loadAll();
}, [token]);

const handleAuth = async (e) => {
e.preventDefault();
setLoading(true);
setMsg({ type: "", text: "" });
try {
if (authMode === "login") {
const res = await api("/api/v1/auth/login", {
method: "POST",
body: { email: authForm.email, password: authForm.password },
});
const t = res?.accessToken || res?.token || res?.data?.accessToken || res?.data?.token;
if (!t) throw new Error("No token returned from server.");
setToken(t);
setTok(t);
} else if (authMode === "signup") {
await api("/api/v1/auth/signup", {
method: "POST",
body: { firstName: authForm.firstName, lastName: authForm.lastName, email: authForm.email },
});
notify("ok", "Verification code sent to your email.");
setAuthMode("verify");
} else if (authMode === "verify") {
const res = await api("/api/v1/auth/email/verify", {
method: "POST",
body: { email: authForm.email, code: authForm.code },
});
const st = res?.setupToken || res?.data?.setupToken || res?.data?.token || res?.token || res?.data?.accessToken || res?.accessToken || "";
setAuthForm((f) => ({ ...f, setupToken: st }));
notify("ok", "Email verified. Create your password.");
setAuthMode("setpass");
} else if (authMode === "setpass") {
const res = await api("/api/v1/auth/password/set", {
method: "POST",
body: { setupToken: authForm.setupToken, password: authForm.password },
});
const t = res?.accessToken || res?.token || res?.data?.accessToken;
if (t) {
setToken(t);
setTok(t);
} else {
notify("ok", "Password set! Sign in now.");
setAuthMode("login");
}
}
} catch (err) {
notify("err", err.message);
} finally {
setLoading(false);
}
};

const logout = () => {
clearToken();
setTok("");
};

if (!token) {
return (
<div className="auth-wrap">
<div className="auth-card">
<div className="brand"><span className="brand-dot">P</span> PaySplit</div>
<h2 style={{ marginBottom: ".25rem" }}>
{authMode === "login" && "Welcome back"}
{authMode === "signup" && "Create your account"}
{authMode === "verify" && "Verify your email"}
{authMode === "setpass" && "Set your password"}
</h2>
<p style={{ color: "var(--muted)", fontSize: ".9rem", marginBottom: "1.25rem" }}>
Automate your salary partitions into wallets and beneficiaries.
</p>
{msg.text && <div className={`alert ${msg.type === "err" ? "alert-err" : "alert-ok"}`}>{msg.text}</div>}
<form onSubmit={handleAuth}>
{authMode === "signup" && (
<>
<div className="field">
<label>First Name</label>
<input required value={authForm.firstName} onChange={(e) => setAuthForm({ ...authForm, firstName: e.target.value })} />
</div>
<div className="field">
<label>Last Name</label>
<input required value={authForm.lastName} onChange={(e) => setAuthForm({ ...authForm, lastName: e.target.value })} />
</div>
</>
)}
{(authMode === "login" || authMode === "signup" || authMode === "verify") && (
<div className="field">
<label>Email</label>
<input type="email" required value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
</div>
)}
{authMode === "verify" && (
<div className="field">
<label>6-Digit Code</label>
<input required value={authForm.code} onChange={(e) => setAuthForm({ ...authForm, code: e.target.value })} />
</div>
)}
{(authMode === "login" || authMode === "setpass") && (
<div className="field">
<label>Password</label>
<input type="password" required value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
</div>
)}
<button className="btn" style={{ width: "100%" }} disabled={loading}>
{loading ? "Please wait..." : "Continue"}
</button>
</form>
<div style={{ marginTop: "1rem", fontSize: ".88rem", textAlign: "center" }}>
{authMode === "login" ? (
<span>
New to PaySplit?{" "}
<button type="button" onClick={() => setAuthMode("signup")} style={{ color: "var(--primary)", background: "none", border: "none", fontWeight: 700, cursor: "pointer" }}>
Sign up
</button>
</span>
) : (
<span>
Already have an account?{" "}
<button type="button" onClick={() => setAuthMode("login")} style={{ color: "var(--primary)", background: "none", border: "none", fontWeight: 700, cursor: "pointer" }}>
Sign in
</button>
</span>
)}
</div>
</div>
</div>
);
}

const totalPct = rules
.filter((r) => r.isActive !== false && (r.splitType || r.type) === "PERCENTAGE")
.reduce((s, r) => s + Number(r.value || r.amount || 0), 0);
const totalFixed = rules
.filter((r) => r.isActive !== false && (r.splitType || r.type) === "FIXED")
.reduce((s, r) => s + Number(r.value || r.amount || 0), 0);
const totalWalletBal = wallets.reduce((s, w) => s + Number(w.balance || 0), 0);

const submitKyc = async (e) => {
e.preventDefault();
setLoading(true);
try {
const phone = String(kycForm.phoneNumber || kycForm.phone || "").replace(/\D/g, "").replace(/^(234|0)/, "");
await api("/api/v1/kyc/profile", { method: "PUT", body: { countryCode: "NG", phoneNumber: phone } });
await api("/api/v1/kyc/identity/nigeria", { method: "POST", body: kycForm.bvn ? { method: "bvn", idNumber: kycForm.bvn } : { method: "nin", idNumber: kycForm.nin } });
await api("/api/v1/kyc/liveness", { method: "POST", body: { passed: true } }).catch(() => {});
notify("ok", "KYC submitted!");
loadAll();
} catch (err) {
notify("err", err.message);
} finally {
setLoading(false);
}
};

const provisionSalaryAccount = async () => {
setLoading(true);
try {
await api("/api/v1/salary-account/create", { method: "POST" });
notify("ok", "Dedicated salary collection account created!");
loadAll();
} catch (err) {
notify("err", err.message);
} finally {
setLoading(false);
}
};

const createWallet = async (e) => {
e.preventDefault();
setLoading(true);
try {
await api("/api/v1/wallets", {
method: "POST",
body: { name: walletForm.name, category: walletForm.category, targetAmount: Number(walletForm.targetAmount || 0) },
});
setWalletForm({ name: "", category: "Savings", targetAmount: "" });
notify("ok", "Wallet created.");
loadAll();
} catch (err) {
notify("err", err.message);
} finally {
setLoading(false);
}
};

const walletAction = async (id, action) => {
const amt = window.prompt(`Enter amount (₦) to ${action}:`);
if (!amt || Number(amt) <= 0) return;
try {
await api(`/api/v1/wallets/${id}/${action}`, { method: "POST", body: { amount: Number(amt) } });
notify("ok", `Wallet ${action} successful.`);
loadAll();
} catch (err) {
notify("err", err.message);
}
};

const resolveBeneficiary = async () => {
try {
const res = await api("/api/v1/beneficiaries/resolve", {
method: "POST",
body: { bankCode: benForm.bankCode, accountNumber: benForm.accountNumber },
});
const name = res?.accountName || res?.data?.accountName || "";
if (name) setBenForm((f) => ({ ...f, accountName: name }));
else notify("err", "Could not resolve account name; enter manually.");
} catch (err) {
notify("err", err.message);
}
};

const saveBeneficiary = async (e) => {
e.preventDefault();
try {
const bank = banks.find((b) => String(b.code) === String(benForm.bankCode));
await api("/api/v1/beneficiaries", {
method: "POST",
body: { ...benForm, bankName: bank?.name || benForm.bankName || "Bank" },
});
setBenForm({ bankCode: "", bankName: "", accountNumber: "", accountName: "", relationship: "Family" });
notify("ok", "Beneficiary added.");
loadAll();
} catch (err) {
notify("err", err.message);
}
};

const createRule = async (e) => {
e.preventDefault();
const val = Number(ruleForm.value);
if (val <= 0) return notify("err", "Rule value must be greater than 0.");
if (ruleForm.splitType === "PERCENTAGE" && totalPct + val > 100) {
return notify("err", `Over-allocation: adding ${val}% would exceed 100% (currently ${totalPct}%).`);
}
try {
await api("/api/v1/split-rules", {
method: "POST",
body: {
name: ruleForm.name,
destinationType: ruleForm.destinationType,
destinationId: ruleForm.destinationId,
walletId: ruleForm.destinationType === "WALLET" ? ruleForm.destinationId : undefined,
beneficiaryId: ruleForm.destinationType === "BENEFICIARY" ? ruleForm.destinationId : undefined,
splitType: ruleForm.splitType,
value: val,
priority: Number(ruleForm.priority || rules.length + 1),
},
});
setRuleForm({ name: "", destinationType: "WALLET", destinationId: "", splitType: "PERCENTAGE", value: "", priority: rules.length + 2 });
notify("ok", "Split rule saved.");
loadAll();
} catch (err) {
notify("err", err.message);
}
};

const toggleRule = async (id) => {
try {
await api(`/api/v1/split-rules/${id}/toggle`, { method: "PATCH" });
loadAll();
} catch (err) {
notify("err", err.message);
}
};

const deleteRule = async (id) => {
try {
await api(`/api/v1/split-rules/${id}`, { method: "DELETE" });
loadAll();
} catch (err) {
notify("err", err.message);
}
};

const runSimulation = async (executeCredit = false) => {
try {
const endpoint = executeCredit ? "/api/v1/salary-account/simulate-credit" : "/api/v1/split-rules/simulate";
const res = await api(endpoint, { method: "POST", body: { amount: Number(simAmount) } });
setSimResult(res?.data || res);
notify("ok", executeCredit ? "Simulated salary credit executed!" : "Preview calculated.");
if (executeCredit) loadAll();
} catch (err) {
notify("err", err.message);
}
};

const navItems = [
["dashboard", "Dashboard"],
["kyc", "KYC & Account"],
["rules", "Split Rules"],
["wallets", "Wallets"],
["beneficiaries", "Beneficiaries"],
["transactions", "Transactions"],
["notifications", `Notifications (${notifs.length})`],
["settings", "Settings"],
];

return (
<div className="app-shell">
<aside className="sidebar">
<div className="brand"><span className="brand-dot">P</span> PaySplit</div>
{navItems.map(([key, label]) => (
<button
key={key}
className={`nav-btn ${tab === key ? "active" : ""}`}
onClick={() => {
setTab(key);
setMsg({ type: "", text: "" });
}}
>
{label}
</button>
))}
<button className="nav-btn" style={{ marginTop: "auto", color: "#fca5a5" }} onClick={logout}>
Log Out
</button>
</aside>

<main className="main">
<div className="topbar">
<div>
<h1 style={{ fontSize: "1.45rem" }}>{navItems.find(([k]) => k === tab)?.[1]}</h1>
<p style={{ color: "var(--muted)", fontSize: ".88rem" }}>
{profile?.email || "Authenticated Workspace"} · KYC: <strong>{kycStatus?.status || "Pending"}</strong>
</p>
</div>
<button className="btn btn-outline btn-sm" onClick={loadAll} disabled={loading}>
{loading ? "Syncing..." : "Refresh"}
</button>
</div>

{msg.text && <div className={`alert ${msg.type === "err" ? "alert-err" : "alert-ok"}`}>{msg.text}</div>}

{tab === "dashboard" && (
<>
<div className="grid-3">
<div className="card">
<div className="stat-label">Salary Collection Balance</div>
<div className="stat-val">{ngn(salaryAcc?.balance)}</div>
<div style={{ fontSize: ".82rem", color: "var(--muted)", marginTop: ".35rem" }}>
{salaryAcc?.accountNumber ? `${salaryAcc.bankName || "PaySplit Bank"} · ${salaryAcc.accountNumber}` : "Complete KYC & create salary account"}
</div>
</div>
<div className="card">
<div className="stat-label">Total Wallets Balance</div>
<div className="stat-val">{ngn(totalWalletBal)}</div>
<div style={{ fontSize: ".82rem", color: "var(--muted)", marginTop: ".35rem" }}>{wallets.length} active wallets</div>
</div>
<div className="card">
<div className="stat-label">Next Scheduled Split</div>
<div className="stat-val">{rules.filter((r) => r.isActive !== false).length} Active Rules</div>
<div style={{ fontSize: ".82rem", color: "var(--muted)", marginTop: ".35rem" }}>
{totalPct}% percentage + {ngn(totalFixed)} fixed
</div>
</div>
</div>

<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Account & Verification Status</h3>
<div className="row"><span>Identity Verification (KYC)</span><span className="badge">{kycStatus?.status || "Not Submitted"}</span></div>
<div className="row"><span>Salary Collection Account</span><span className="badge">{salaryAcc?.accountNumber ? "Ready" : "Missing"}</span></div>
<div className="row"><span>Saved Beneficiaries</span><strong>{beneficiaries.length}</strong></div>
<div style={{ marginTop: "1rem", display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
{!salaryAcc?.accountNumber && (
<button className="btn btn-sm" onClick={() => setTab("kyc")}>Complete KYC / Account</button>
)}
<button className="btn btn-outline btn-sm" onClick={() => setTab("rules")}>Manage Split Rules</button>
</div>
</div>

<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Recent Activity</h3>
{txns.length === 0 ? (
<p style={{ color: "var(--muted)", fontSize: ".9rem" }}>
No transactions yet. Simulate a salary credit in Split Rules to see splits execute.
</p>
) : (
txns.slice(0, 5).map((t, i) => (
<div className="row" key={t.id || i}>
<div>
<strong>{t.description || t.type || "Transfer"}</strong>
<div style={{ fontSize: ".8rem", color: "var(--muted)" }}>{new Date(t.createdAt || Date.now()).toLocaleDateString()}</div>
</div>
<strong>{ngn(t.amount)}</strong>
</div>
))
)}
</div>
</div>
</>
)}

{tab === "kyc" && (
<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Step 1: Identity Verification (BVN / NIN)</h3>
<form onSubmit={submitKyc}>
<div className="field">
<label>BVN (11 digits)</label>
<input required maxLength={11} value={kycForm.bvn} onChange={(e) => setKycForm({ ...kycForm, bvn: e.target.value })} />
</div>
<div className="field">
<label>NIN (11 digits)</label>
<input maxLength={11} value={kycForm.nin} onChange={(e) => setKycForm({ ...kycForm, nin: e.target.value })} />
</div>
<div className="field">
<label>Phone Number</label>
<input required placeholder="08012345678" value={kycForm.phoneNumber} onChange={(e) => setKycForm({ ...kycForm, phoneNumber: e.target.value })} />
</div>
<button className="btn" disabled={loading}>Submit KYC</button>
</form>
</div>
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Step 2: Dedicated Salary Collection Account</h3>
<p style={{ color: "var(--muted)", fontSize: ".9rem", marginBottom: "1rem" }}>
Your employer sends salary to this dedicated virtual account. Incoming credits trigger your split rules automatically.
</p>
{salaryAcc?.accountNumber ? (
<div className="alert alert-ok">
<strong>{salaryAcc.accountName || profile?.firstName}</strong><br />
Account Number: <strong>{salaryAcc.accountNumber}</strong> ({salaryAcc.bankName || "PaySplit Bank"})
</div>
) : (
<button className="btn" onClick={provisionSalaryAccount} disabled={loading}>Generate Salary Account</button>
)}
</div>
</div>
)}

{tab === "rules" && (
<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Create Split Rule</h3>
<p style={{ fontSize: ".85rem", color: "var(--muted)", marginBottom: ".85rem" }}>
Allocated: <strong>{totalPct}%</strong> percentage · <strong>{ngn(totalFixed)}</strong> fixed
</p>
<form onSubmit={createRule}>
<div className="field">
<label>Rule Label</label>
<input required placeholder="e.g., Rent Savings or Mum Monthly" value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} />
</div>
<div className="field">
<label>Destination Type</label>
<select value={ruleForm.destinationType} onChange={(e) => setRuleForm({ ...ruleForm, destinationType: e.target.value, destinationId: "" })}>
<option value="WALLET">PaySplit Wallet</option>
<option value="BENEFICIARY">External Beneficiary</option>
</select>
</div>
<div className="field">
<label>Select Destination</label>
<select required value={ruleForm.destinationId} onChange={(e) => setRuleForm({ ...ruleForm, destinationId: e.target.value })}>
<option value="">-- Choose --</option>
{ruleForm.destinationType === "WALLET"
? wallets.map((w) => <option key={w.id} value={w.id}>{w.name} ({ngn(w.balance)})</option>)
: beneficiaries.map((b) => <option key={b.id} value={b.id}>{b.accountName} - {b.bankName}</option>)}
</select>
</div>
<div className="field">
<label>Split Mode</label>
<select value={ruleForm.splitType} onChange={(e) => setRuleForm({ ...ruleForm, splitType: e.target.value })}>
<option value="PERCENTAGE">Percentage (%)</option>
<option value="FIXED">Fixed Amount (₦)</option>
</select>
</div>
<div className="field">
<label>{ruleForm.splitType === "PERCENTAGE" ? "Percentage (1–100)" : "Amount (₦)"}</label>
<input type="number" step="any" required value={ruleForm.value} onChange={(e) => setRuleForm({ ...ruleForm, value: e.target.value })} />
</div>
<button className="btn">Add Rule</button>
</form>
</div>

<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Active Priority Rules & Simulator</h3>
{rules.length === 0 ? (
<p style={{ color: "var(--muted)", fontSize: ".9rem", marginBottom: "1rem" }}>No split rules configured yet.</p>
) : (
rules.map((r, idx) => (
<div className="row" key={r.id || idx}>
<div>
<strong>#{idx + 1} {r.name || "Split Rule"}</strong>
<div style={{ fontSize: ".82rem", color: "var(--muted)" }}>
{(r.splitType || r.type) === "PERCENTAGE" ? `${r.value || r.amount}%` : ngn(r.value || r.amount)} · {r.isActive === false ? "Paused" : "Active"}
</div>
</div>
<div style={{ display: "flex", gap: ".4rem" }}>
<button className="btn btn-outline btn-sm" onClick={() => toggleRule(r.id)}>{r.isActive === false ? "Resume" : "Pause"}</button>
<button className="btn btn-danger btn-sm" onClick={() => deleteRule(r.id)}>Delete</button>
</div>
</div>
))
)}

<div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
<label style={{ fontSize: ".85rem", fontWeight: 700 }}>Test Salary Paycheck (₦)</label>
<div style={{ display: "flex", gap: ".5rem", marginTop: ".4rem", flexWrap: "wrap" }}>
<input
type="number"
value={simAmount}
onChange={(e) => setSimAmount(e.target.value)}
style={{ padding: ".55rem", borderRadius: 8, border: "1px solid var(--border)", flex: 1 }}
/>
<button type="button" className="btn btn-outline btn-sm" onClick={() => runSimulation(false)}>Preview Split</button>
<button type="button" className="btn btn-sm" onClick={() => runSimulation(true)}>Simulate Salary Credit</button>
</div>
{simResult && (
<pre style={{ marginTop: ".75rem", background: "#f8fafc", padding: ".75rem", borderRadius: 8, fontSize: ".78rem", overflowX: "auto" }}>
{JSON.stringify(simResult, null, 2)}
</pre>
)}
</div>
</div>
</div>
)}

{tab === "wallets" && (
<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Create Purpose Wallet</h3>
<form onSubmit={createWallet}>
<div className="field">
<label>Wallet Name</label>
<input required placeholder="e.g., Emergency Vault" value={walletForm.name} onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })} />
</div>
<div className="field">
<label>Category</label>
<select value={walletForm.category} onChange={(e) => setWalletForm({ ...walletForm, category: e.target.value })}>
<option>Savings</option><option>Rent</option><option>Emergency</option><option>Bills</option><option>Investments</option>
</select>
</div>
<div className="field">
<label>Target Amount (₦)</label>
<input type="number" value={walletForm.targetAmount} onChange={(e) => setWalletForm({ ...walletForm, targetAmount: e.target.value })} />
</div>
<button className="btn">Create Wallet</button>
</form>
</div>
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Your Wallets</h3>
{wallets.length === 0 ? (
<p style={{ color: "var(--muted)" }}>No wallets yet.</p>
) : (
wallets.map((w) => (
<div className="row" key={w.id}>
<div>
<strong>{w.name}</strong> <span className="badge">{w.category || "General"}</span>
<div style={{ fontSize: ".9rem", marginTop: ".2rem" }}>Balance: <strong>{ngn(w.balance)}</strong></div>
</div>
<div style={{ display: "flex", gap: ".4rem" }}>
<button className="btn btn-outline btn-sm" onClick={() => walletAction(w.id, "sweep")}>Sweep</button>
<button className="btn btn-sm" onClick={() => walletAction(w.id, "withdraw")}>Withdraw</button>
</div>
</div>
))
)}
</div>
</div>
)}

{tab === "beneficiaries" && (
<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Add Beneficiary</h3>
<form onSubmit={saveBeneficiary}>
<div className="field">
<label>Bank</label>
<select required value={benForm.bankCode} onChange={(e) => setBenForm({ ...benForm, bankCode: e.target.value })}>
<option value="">-- Select Bank --</option>
{banks.map((b, i) => <option key={b.code || i} value={b.code}>{b.name}</option>)}
</select>
</div>
<div className="field">
<label>Account Number</label>
<div style={{ display: "flex", gap: ".5rem" }}>
<input required maxLength={10} style={{ flex: 1 }} value={benForm.accountNumber} onChange={(e) => setBenForm({ ...benForm, accountNumber: e.target.value })} />
<button type="button" className="btn btn-outline btn-sm" onClick={resolveBeneficiary}>Verify</button>
</div>
</div>
<div className="field">
<label>Account Name</label>
<input required value={benForm.accountName} onChange={(e) => setBenForm({ ...benForm, accountName: e.target.value })} />
</div>
<button className="btn">Save Beneficiary</button>
</form>
</div>
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Saved Beneficiaries</h3>
{beneficiaries.length === 0 ? (
<p style={{ color: "var(--muted)" }}>No beneficiaries saved yet.</p>
) : (
beneficiaries.map((b) => (
<div className="row" key={b.id}>
<div>
<strong>{b.accountName}</strong>
<div style={{ fontSize: ".82rem", color: "var(--muted)" }}>{b.bankName} · {b.accountNumber}</div>
</div>
<span className="badge">{b.relationship || "Saved"}</span>
</div>
))
)}
</div>
</div>
)}

{tab === "transactions" && (
<div className="grid-2">
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Transaction History</h3>
{txns.length === 0 ? (
<p style={{ color: "var(--muted)" }}>No transactions recorded yet.</p>
) : (
txns.map((t, i) => (
<div className="row" key={t.id || i} style={{ cursor: "pointer" }} onClick={() => setSelectedTxn(t)}>
<div>
<strong>{t.description || t.reference || "Split Movement"}</strong>
<div style={{ fontSize: ".8rem", color: "var(--muted)" }}>{t.status || "Completed"} · {new Date(t.createdAt || Date.now()).toLocaleString()}</div>
</div>
<strong>{ngn(t.amount)}</strong>
</div>
))
)}
</div>
<div className="card">
<h3 style={{ marginBottom: ".75rem" }}>Receipt / Statement Detail</h3>
{!selectedTxn ? (
<p style={{ color: "var(--muted)" }}>Click any transaction on the left to view and print its receipt.</p>
) : (
<div>
<div className="row"><span>Amount</span><strong>{ngn(selectedTxn.amount)}</strong></div>
<div className="row"><span>Type</span><strong>{selectedTxn.type || "Split Execution"}</strong></div>
<div className="row"><span>Status</span><span className="badge badge-ok">{selectedTxn.status || "SUCCESS"}</span></div>
<div className="row"><span>Reference</span><code>{selectedTxn.reference || selectedTxn.id}</code></div>
<button className="btn btn-outline btn-sm" style={{ marginTop: "1rem" }} onClick={() => window.print()}>Print / Save Receipt PDF</button>
</div>
)}
</div>
</div>
)}

{tab === "notifications" && (
<div className="card">
<div style={{ display: "flex", justifyContent: "space-between", marginBottom: ".75rem" }}>
<h3>Notifications</h3>
<button className="btn btn-outline btn-sm" onClick={async () => { await api("/api/v1/notifications/read-all", { method: "PATCH" }); loadAll(); }}>
Mark all read
</button>
</div>
{notifs.length === 0 ? (
<p style={{ color: "var(--muted)" }}>No notifications yet.</p>
) : (
notifs.map((n, i) => (
<div className="row" key={n.id || i}>
<div>
<strong>{n.title || "PaySplit Alert"}</strong>
<div style={{ fontSize: ".86rem", color: "var(--muted)" }}>{n.message || n.body}</div>
</div>
<span className="badge">{n.isRead ? "Read" : "New"}</span>
</div>
))
)}
</div>
)}

{tab === "settings" && (
<div className="card" style={{ maxWidth: 520 }}>
<h3 style={{ marginBottom: ".75rem" }}>Profile & Security</h3>
<div className="row"><span>Name</span><strong>{profile?.firstName} {profile?.lastName}</strong></div>
<div className="row"><span>Email</span><strong>{profile?.email}</strong></div>
<div className="row"><span>KYC Status</span><span className="badge">{kycStatus?.status || "Pending"}</span></div>
<button className="btn btn-danger" style={{ marginTop: "1rem" }} onClick={logout}>Sign Out</button>
</div>
)}
</main>
</div>
);
}