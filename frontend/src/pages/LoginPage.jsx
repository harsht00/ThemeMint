import { useEffect, useState } from "react";
import AuthLayout, { Field } from "../components/AuthLayout.jsx";
import { login, forgotPassword, resetPassword, currentUser, homeFor, safeNext } from "../lib/auth.js";

const params = new URLSearchParams(location.search);
const next = safeNext(params.get("next"));
const token = params.get("reset");

export default function LoginPage() {
  const [mode, setMode] = useState(token ? "reset" : "login");
  const [email, setEmail] = useState(params.get("email") || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState(params.get("registered") ? "Account created. Please sign in with your email and password." : "");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const u = currentUser();
    if (u && !token) location.replace(next || homeFor(u));
  }, []);

  const go = (m) => { setMode(m); setErr(""); setMsg(""); setLink(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (mode !== "reset" && !/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address.");
    if (mode !== "forgot" && !password) return setErr("Enter your password.");
    if (mode === "reset" && password.length < 8) return setErr("Password must be at least 8 characters.");
    if (mode === "reset" && password !== confirm) return setErr("Passwords do not match.");
    setBusy(true);
    setErr("");
    try {
      if (mode === "forgot") {
        const r = await forgotPassword(email.trim());
        setMsg(r.message);
        if (r.reset_link) setLink("login.html" + new URL(r.reset_link).search);
      } else if (mode === "reset") {
        await resetPassword(token, password);
        history.replaceState(null, "", "login.html");
        setPassword("");
        go("login");
        setMsg("Password changed. Sign in with your new password.");
      } else {
        const user = await login(email.trim(), password);
        location.assign(next || homeFor(user));
      }
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  const titles = { login: "Welcome back", forgot: "Forgot your password?", reset: "Choose a new password" };

  return (
    <AuthLayout seed={email.trim()}>
      <form onSubmit={submit} noValidate>
        <h1>{titles[mode]}</h1>
        <p className="au-lead">{mode === "forgot" ? "Enter your email and we will create a reset link." : mode === "reset" ? "Pick a password you have not used before." : "Sign in to open your saved themes."}</p>
        {msg && <p className="au-ok" role="status">{msg}</p>}
        {link && <p className="au-ok">No email server is set up yet. <a href={link}>Open the reset link</a></p>}

        {mode !== "reset" && <Field label="Email address" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} auto="email" />}
        {mode !== "forgot" && (
          <Field label={mode === "reset" ? "New password" : "Password"} type={show ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); setErr(""); }} auto={mode === "login" ? "current-password" : "new-password"}>
            <button type="button" className="au-eye" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </Field>
        )}
        {mode === "reset" && <Field label="Confirm password" type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} auto="new-password" />}
        {mode === "login" && <button type="button" className="au-forgot" onClick={() => go("forgot")}>Forgot password?</button>}

        {err && <p className="au-err" role="alert">{err}</p>}
        <button className="au-submit" disabled={busy}>{busy ? "Please wait..." : { login: "Sign in", forgot: "Send reset link", reset: "Change password" }[mode]}</button>

        <p className="au-switch">
          {mode === "login"
            ? <>New to ThemeMint? <a href={"register.html" + (next ? "?next=" + encodeURIComponent(next) : "")}>Create an account</a></>
            : <button type="button" onClick={() => go("login")}>Back to sign in</button>}
        </p>
        <a href="index.html" className="au-back">Back to home</a>
      </form>
    </AuthLayout>
  );
}
