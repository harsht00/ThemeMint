import { useEffect, useState } from "react";
import AuthLayout, { Field } from "../components/AuthLayout.jsx";
import { register, currentUser, homeFor, safeNext } from "../lib/auth.js";

const next = safeNext(new URLSearchParams(location.search).get("next"));
const levels = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const strength = (p) => [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

export default function RegisterPage() {
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const score = strength(f.password);

  useEffect(() => {
    const u = currentUser();
    if (u) location.replace(next || homeFor(u));
  }, []);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return setErr("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr("Enter a valid email address.");
    if (f.password.length < 8) return setErr("Password must be at least 8 characters.");
    if (f.password !== f.confirm) return setErr("Passwords do not match.");
    setBusy(true);
    try {
      await register({ name: f.name.trim(), email: f.email.trim(), password: f.password });
      const q = new URLSearchParams({ registered: "1", email: f.email.trim().toLowerCase() });
      if (next) q.set("next", next);
      location.assign("login.html?" + q);
    } catch (ex) {
      setErr(ex.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout seed={f.name + f.email}>
      <form onSubmit={submit} noValidate>
        <h1>Create your account</h1>
        <p className="au-lead">Save themes, preview them and export in seconds.</p>
        <Field label="Full name" value={f.name} onChange={set("name")} auto="name" />
        <Field label="Email address" type="email" value={f.email} onChange={set("email")} auto="email" />
        <Field label="Password" type={show ? "text" : "password"} value={f.password} onChange={set("password")} auto="new-password">
          <button type="button" className="au-eye" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
        </Field>
        <div className="au-meter">
          {[0, 1, 2, 3].map((i) => <i key={i} className={i < score ? "on" : ""} />)}
          <small>{f.password ? levels[score] : "Use 8+ characters, a capital, a number and a symbol"}</small>
        </div>
        <Field label="Confirm password" type={show ? "text" : "password"} value={f.confirm} onChange={set("confirm")} auto="new-password" />
        {err && <p className="au-err" role="alert">{err}</p>}
        <button className="au-submit" disabled={busy}>{busy ? "Please wait..." : "Create account"}</button>
        <p className="au-switch">Already have an account? <a href={"login.html" + (next ? "?next=" + encodeURIComponent(next) : "")}>Sign in</a></p>
        <a href="index.html" className="au-back">Back to home</a>
      </form>
    </AuthLayout>
  );
}
