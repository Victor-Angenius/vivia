import { NextResponse } from "next/server";
import { db } from "@/lib/db";

function sessionToken(request: Request) {
  return request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
}

async function userId(request: Request) {
  const token = sessionToken(request);
  if (!token) return null;
  const [rows] = await db.query(
    "SELECT user_id FROM sessions WHERE token = ? AND expires_at > NOW()",
    [token]
  );
  return (rows as { user_id: number }[])[0]?.user_id ?? null;
}

async function engagementResponse(request: Request, filmId: string) {
  const id = await userId(request);
  const [summary] = await db.query(
    "SELECT AVG(rating) AS rating, COUNT(*) AS ratingCount FROM ratings WHERE film_id = ?",
    [filmId]
  );
  const [comments] = await db.query(
    "SELECT comments.id, users.username AS author, users.avatar_url AS avatarUrl, comments.text, UNIX_TIMESTAMP(comments.created_at) * 1000 AS timestamp FROM comments JOIN users ON users.id = comments.user_id WHERE comments.film_id = ? ORDER BY comments.created_at DESC",
    [filmId]
  );
  const [mine] = id ? await db.query("SELECT rating FROM ratings WHERE film_id = ? AND user_id = ?", [filmId, id]) : [[]];
  const row = (summary as { rating: number | null; ratingCount: number }[])[0];
  return NextResponse.json({ rating: Number(row?.rating ?? 0), ratingCount: Number(row?.ratingCount ?? 0), userRating: Number((mine as { rating: number }[])[0]?.rating ?? 0), comments });
}

export async function GET(request: Request) {
  const filmId = new URL(request.url).searchParams.get("filmId")?.trim();
  if (!filmId) return NextResponse.json({ error: "filmId wajib diisi." }, { status: 400 });
  return engagementResponse(request, filmId);
}

export async function POST(request: Request) {
  const id = await userId(request);
  if (!id) return NextResponse.json({ error: "Silakan login untuk berinteraksi." }, { status: 401 });
  const body = await request.json();
  const filmId = String(body.filmId ?? "").trim();
  const action = body.action;
  if (!filmId) return NextResponse.json({ error: "filmId wajib diisi." }, { status: 400 });
  if (action === "rating") {
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Rating harus 1 sampai 5." }, { status: 400 });
    await db.query("INSERT INTO ratings (film_id, user_id, rating) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE rating = VALUES(rating)", [filmId, id, rating]);
  } else if (action === "comment") {
    const text = String(body.text ?? "").trim();
    if (!text || text.length > 280) return NextResponse.json({ error: "Komentar harus 1 sampai 280 karakter." }, { status: 400 });
    await db.query("INSERT INTO comments (film_id, user_id, text) VALUES (?, ?, ?)", [filmId, id, text]);
  } else {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }
  return engagementResponse(request, filmId);
}
