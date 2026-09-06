"use client";

import { useState } from "react";
import { LogIn, UserPlus, X } from "lucide-react";

interface AuthPanelProps { onClose: () => void; onAuthenticated: (user: { email: string; username: string; role: "user" | "admin"; avatarUrl?: string | null }) => void; }

export default function AuthPanel({ onClose, onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: mode, username: form.get("username"), email: form.get("email"), password: form.get("password") }) });
      const data = await response.json().catch(() => ({ error: "Server tidak mengembalikan response yang valid." }));
      setMessage(response.ok ? `Masuk sebagai ${data.user.role}.` : data.error);
      if (response.ok) onAuthenticated(data.user);
    } catch {
      setMessage("Tidak dapat terhubung ke server. Pastikan MySQL dan server aplikasi aktif.");
    }
  };
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-void/80 p-5 backdrop-blur-sm"><div className="glass-panel w-full max-w-md rounded-xl p-6"><div className="flex justify-between"><h2 className="font-display text-2xl text-bone">Vivia Account</h2><button onClick={onClose} aria-label="Close"><X /></button></div><form onSubmit={submit} className="mt-6 space-y-4">{mode === "signup" && <input name="username" type="text" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" placeholder="Username (3-30 karakter)" className="w-full rounded border border-bone/15 bg-white/5 p-3 text-bone" />}<input name="email" type="email" required placeholder="Email" className="w-full rounded border border-bone/15 bg-white/5 p-3 text-bone" /><input name="password" type="password" minLength={6} required placeholder="Password (min. 6 karakter)" className="w-full rounded border border-bone/15 bg-white/5 p-3 text-bone" /><button className="flex w-full items-center justify-center gap-2 rounded bg-gold px-4 py-3 font-semibold text-void">{mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{mode === "login" ? "Login" : "Sign up"}</button></form><button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 text-sm text-gold-soft">{mode === "login" ? "Buat akun baru" : "Sudah punya akun? Login"}</button>{message && <p className="mt-4 text-sm text-gold-soft">{message}</p>}</div></div>;
}