"use client";

import { ChangeEvent, useRef, useState } from "react";
import { ImagePlus, LogOut, Pencil, Shield, Trash2, UserCircle, X } from "lucide-react";

interface ProfilePanelProps {
  user: { email: string; username: string; usernameChangedAt?: string | null; role: "user" | "admin"; avatarUrl?: string | null; loginAt?: string };
  onClose: () => void;
  onLogout: () => void;
  onAvatarChange: (avatarUrl: string | null) => void;
  onUsernameChange: (username: string, usernameChangedAt: string) => void;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024;

export default function ProfilePanel({ user, onClose, onLogout, onAvatarChange, onUsernameChange }: ProfilePanelProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [username, setUsername] = useState(user.username);
  const [editingUsername, setEditingUsername] = useState(false);
  const [showCooldownWarning, setShowCooldownWarning] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);
  const loginDate = user.loginAt ? new Date(user.loginAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" }) : "Sesi aktif";
  const nextUsernameChangeAt = user.usernameChangedAt ? new Date(new Date(user.usernameChangedAt).getTime() + 30 * 24 * 60 * 60 * 1000) : null;
  const usernameCooldownActive = Boolean(nextUsernameChangeAt && Date.now() < nextUsernameChangeAt.getTime());
  const handleEditUsername = () => {
    if (usernameCooldownActive) {
      setShowCooldownWarning(true);
      return;
    }
    setShowCooldownWarning(false);
    setEditingUsername(true);
  };
  const updateAvatar = async (avatarUrl: string | null) => {
    const response = await fetch("/api/auth", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatarUrl }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Foto profil gagal disimpan.");
    onAvatarChange(data.avatarUrl);
    setMessage(avatarUrl ? "Foto profil berhasil disimpan." : "Foto profil dihapus.");
  };
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_FILE_SIZE) {
      setMessage("Pilih foto JPG, PNG, WEBP, atau GIF maksimal 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateAvatar(String(reader.result)).catch((error: Error) => setMessage(error.message));
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const saveUsername = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingUsername(true);
    try {
      const response = await fetch("/api/auth", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: username.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Username gagal disimpan.");
      onUsernameChange(data.username, data.usernameChangedAt);
      setUsername(data.username);
      setEditingUsername(false);
      setMessage("Username berhasil disimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Username gagal disimpan."); }
    finally { setSavingUsername(false); }
  };
  return <div className="fixed inset-0 z-[80] flex items-start justify-end bg-void/60 p-4 pt-20 backdrop-blur-sm" onClick={onClose}>
    <section className="glass-panel w-full max-w-sm rounded-xl border border-gold/15 p-6" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-center justify-between"><h2 className="font-display text-xl text-bone">Profil Akun</h2><button onClick={onClose} aria-label="Tutup profil" className="rounded-full p-2 text-ash hover:bg-white/5 hover:text-bone"><X className="h-4 w-4" /></button></div>
      <div className="mt-6 flex items-center gap-4"><div className="relative"><div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gold text-xl font-bold text-void">{user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil" className="h-full w-full object-cover" /> : user.username.slice(0, 1).toUpperCase()}</div><button onClick={() => fileInput.current?.click()} aria-label="Ganti foto profil" title="Ganti foto profil" className="absolute -bottom-1 -right-1 rounded-full border border-void bg-gold p-1.5 text-void hover:bg-gold-soft"><ImagePlus className="h-3.5 w-3.5" /></button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFile} className="hidden" /></div><div><div className="flex items-center gap-2"><p className="font-body text-sm font-medium text-bone">@{user.username}</p><button type="button" onClick={handleEditUsername} aria-label="Edit username" title="Edit username" className="text-ash hover:text-gold-soft"><Pencil className="h-3.5 w-3.5" /></button></div>{showCooldownWarning && usernameCooldownActive && nextUsernameChangeAt && <p className="mt-1 text-xs text-red-400">Tunggu 30 hari untuk mengganti username lagi. Bisa pada {nextUsernameChangeAt.toLocaleDateString("id-ID")}.</p>}<p className="mt-1 text-xs text-ash">{user.email}</p><p className="mt-1 flex items-center gap-1 font-body text-xs uppercase tracking-wide text-gold-soft"><Shield className="h-3.5 w-3.5" /> {user.role}</p><button onClick={() => updateAvatar(null).catch((error: Error) => setMessage(error.message))} disabled={!user.avatarUrl} className="mt-2 flex items-center gap-1 text-xs text-ash hover:text-bone disabled:cursor-not-allowed disabled:opacity-40"><Trash2 className="h-3 w-3" /> Hapus foto</button></div></div>
      {message && <p className="mt-4 text-xs text-gold-soft" role="status">{message}</p>}
      {editingUsername && <form onSubmit={saveUsername} className="mt-5 border-t border-gold/10 pt-5"><label htmlFor="profile-username" className="font-body text-xs text-ash">Username baru</label><div className="mt-2 flex gap-2"><input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" required autoFocus className="min-w-0 flex-1 rounded border border-bone/15 bg-white/5 px-3 py-2 font-body text-sm text-bone" /><button type="submit" disabled={savingUsername || username === user.username} className="rounded bg-gold px-3 py-2 font-body text-xs font-semibold text-void disabled:cursor-not-allowed disabled:opacity-40">{savingUsername ? "..." : "Simpan"}</button></div><p className="mt-1 text-[11px] text-ash/70">Username hanya dapat diganti setiap 30 hari.</p></form>}
      <dl className="mt-6 space-y-3 border-t border-gold/10 pt-5 font-body text-sm"><div className="flex justify-between gap-4"><dt className="text-ash">Email</dt><dd className="max-w-[65%] truncate text-right text-bone">{user.email}</dd></div><div className="flex justify-between gap-4"><dt className="text-ash">Tipe akun</dt><dd className="text-right capitalize text-bone">{user.role}</dd></div><div className="flex justify-between gap-4"><dt className="text-ash">Masuk pada</dt><dd className="text-right text-bone">{loginDate}</dd></div></dl>
      <button onClick={onLogout} className="mt-6 flex w-full items-center justify-center gap-2 rounded-md border border-crimson/50 px-4 py-3 font-body text-sm text-bone hover:bg-crimson/15"><LogOut className="h-4 w-4" /> Keluar Akun</button>
      <UserCircle className="mx-auto mt-5 h-4 w-4 text-ash/40" />
    </section>
  </div>;
}
