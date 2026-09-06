import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const token = request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
  if (!token) return NextResponse.json({ user: null });
  const [rows] = await db.query("SELECT users.email, users.username, users.username_changed_at AS usernameChangedAt, users.role, users.avatar_url AS avatarUrl, NOW() AS loginAt FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires_at > NOW()", [token]);
  const user = (rows as { email: string; username: string; usernameChangedAt: string | null; role: "user" | "admin"; avatarUrl: string | null; loginAt: string }[])[0] ?? null;
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const token = request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
  if (!token) return NextResponse.json({ error: "Sesi login tidak ditemukan." }, { status: 401 });
  const body = await request.json();
  const hasAvatarUpdate = Object.prototype.hasOwnProperty.call(body, "avatarUrl");
  const avatarUrl = hasAvatarUpdate ? (body.avatarUrl === null ? null : String(body.avatarUrl ?? "")) : undefined;
  const username = body.username === undefined ? undefined : String(body.username ?? "").trim();
  if (username !== undefined && !/^[a-zA-Z0-9_]{3,30}$/.test(username)) return NextResponse.json({ error: "Username harus 3-30 karakter: hanya huruf, angka, dan underscore." }, { status: 400 });
  if (avatarUrl && (!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(avatarUrl) || avatarUrl.length > 2_800_000)) {
    return NextResponse.json({ error: "Foto harus berupa JPG, PNG, WEBP, atau GIF maksimal 2 MB." }, { status: 400 });
  }
  const [sessions] = await db.query("SELECT user_id, username, username_changed_at AS usernameChangedAt, avatar_url AS avatarUrl FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires_at > NOW()", [token]);
  const currentUser = (sessions as { user_id: number; username: string; usernameChangedAt: string | null; avatarUrl: string | null }[])[0];
  const userId = currentUser?.user_id;
  if (!userId) return NextResponse.json({ error: "Sesi login sudah kedaluwarsa." }, { status: 401 });
  if (username !== undefined && username !== currentUser.username && currentUser.usernameChangedAt) {
    const nextChange = new Date(currentUser.usernameChangedAt).getTime() + 30 * 24 * 60 * 60 * 1000;
    if (Date.now() < nextChange) return NextResponse.json({ error: `Username baru bisa diganti lagi pada ${new Date(nextChange).toLocaleDateString("id-ID")}.`, nextChangeAt: new Date(nextChange).toISOString() }, { status: 429 });
  }
  try {
    const usernameChanged = username !== undefined && username !== currentUser.username;
    if (usernameChanged && hasAvatarUpdate) await db.query("UPDATE users SET username = ?, username_changed_at = NOW(), avatar_url = ? WHERE id = ?", [username, avatarUrl || null, userId]);
    else if (usernameChanged) await db.query("UPDATE users SET username = ?, username_changed_at = NOW() WHERE id = ?", [username, userId]);
    else if (hasAvatarUpdate) await db.query("UPDATE users SET avatar_url = ? WHERE id = ?", [avatarUrl || null, userId]);
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Username sudah dipakai akun lain." }, { status: 409 });
    throw error;
  }
  return NextResponse.json({ ...(hasAvatarUpdate ? { avatarUrl: avatarUrl || null } : {}), ...(username !== undefined ? { username, usernameChangedAt: username !== currentUser.username ? new Date().toISOString() : currentUser.usernameChangedAt } : {}) });
}

export async function POST(request: Request) {
  const body = await request.json();
  const action = body.action === "signup" ? "signup" : "login";
  const email = String(body.email ?? "").trim().toLowerCase();
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!email || password.length < 6) return NextResponse.json({ error: "Email dan password minimal 6 karakter wajib diisi." }, { status: 400 });
  if (action === "signup" && !/^[a-zA-Z0-9_]{3,30}$/.test(username)) return NextResponse.json({ error: "Username harus 3-30 karakter: hanya huruf, angka, dan underscore." }, { status: 400 });
  const hash = createHash("sha256").update(password).digest("hex");

  if (action === "signup") {
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if ((existing as unknown[]).length) return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
    try { await db.query("INSERT INTO users (email, username, password_hash, role) VALUES (?, ?, ?, 'user')", [email, username, hash]); } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Username sudah dipakai akun lain." }, { status: 409 });
      throw error;
    }
  }

  const [rows] = await db.query("SELECT id, email, username, username_changed_at AS usernameChangedAt, role, avatar_url AS avatarUrl FROM users WHERE email = ? AND password_hash = ?", [email, hash]);
  const user = (rows as { id: number; email: string; username: string; usernameChangedAt: string | null; role: "user" | "admin"; avatarUrl: string | null }[])[0];
  if (!user) return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  const token = randomBytes(32).toString("hex");
  await db.query("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))", [token, user.id]);
  const response = NextResponse.json({ user: { email: user.email, username: user.username, usernameChangedAt: user.usernameChangedAt, role: user.role, avatarUrl: user.avatarUrl, loginAt: new Date().toISOString() } });
  response.cookies.set("vivia_session", token, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 7, path: "/" });
  return response;
}

export async function DELETE(request: Request) {
  const token = request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
  if (token) await db.query("DELETE FROM sessions WHERE token = ?", [token]);
  const response = NextResponse.json({ user: null });
  response.cookies.set("vivia_session", "", { httpOnly: true, sameSite: "lax", maxAge: 0, path: "/" });
  return response;
}