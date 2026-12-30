import { api, setAuthLostHandler } from "./api.js";

let user = null;
export let serverDown = false;

export async function initAuth() {
  try {
    user = await api("/auth/me", { quiet: true });
  } catch (e) {
    user = null;
    serverDown = !!e.network;
  }
}

export const currentUser = () => user;
export const register = (data) => api("/auth/register", { method: "POST", body: data });
export const forgotPassword = (email) => api("/auth/forgot-password", { method: "POST", body: { email } });
export const resetPassword = (token, password) => api("/auth/reset-password", { method: "POST", body: { token, password } });

export async function login(email, password) {
  user = await api("/auth/login", { method: "POST", body: { email, password } });
  return user;
}

export async function logout() {
  try { await api("/auth/logout", { method: "POST" }); } catch {}
  user = null;
}

export const homeFor = (u) => (u.role === "admin" ? "admin.html" : "generator.html");

export const safeNext = (n) => (/^[a-z-]+\.html(\?[\w=&%.-]*)?(#[\w-]*)?$/i.test(n || "") ? n : null);

const here = () => encodeURIComponent(location.pathname.replace(/^\//, "") + location.search + location.hash);
export const loginUrl = () => `login.html?next=${here()}`;
export const registerUrl = () => `register.html?next=${here()}`;

export function requireLogin() {
  if (!user) location.replace(loginUrl());
  return !!user;
}

export function requireAdmin() {
  if (!requireLogin()) return false;
  if (user.role !== "admin") location.replace("index.html");
  return user.role === "admin";
}

setAuthLostHandler(() => { user = null; location.replace(loginUrl()); });
