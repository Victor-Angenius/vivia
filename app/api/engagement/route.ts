import { NextResponse } from "next/server";
import { queryWithRetry } from "@/lib/db";

function sessionToken(request: Request) {
  return request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
}

async function userId(request: Request) {
  const token = sessionToken(request);
  if (!token) return null;
  const rows = await queryWithRetry(
    "SELECT user_id FROM sessions WHERE token = ? AND expires_at > NOW()",
    [token]
  );
  return (rows as { user_id: number }[])[0]?.user_id ?? null;
}

// Fungsi pembantu untuk memvalidasi dan mengonversi ID film menjadi angka murni
function parseFilmId(value: any): number | null {
  const parsed = Number(value);
  return !isNaN(parsed) && parsed > 0 ? parsed : null;
}

async function engagementResponse(request: Request, filmId: number) {
  const id = await userId(request);
  
  // Menghitung rata-rata rating berdasarkan ID angka film
  const summary = await queryWithRetry(
    "SELECT AVG(rating) AS rating, COUNT(*) AS ratingCount FROM ratings WHERE film_id = ?",
    [filmId]
  );
  
  // Mengambil daftar komentar berdasarkan ID angka film
  const comments = await queryWithRetry(
    "SELECT comments.id, users.username AS author, users.avatar_url AS avatarUrl, comments.text, UNIX_TIMESTAMP(comments.created_at) * 1000 AS timestamp FROM comments JOIN users ON users.id = comments.user_id WHERE comments.film_id = ? ORDER BY comments.created_at DESC",
    [filmId]
  );
  
  const mine = id ? await queryWithRetry("SELECT rating FROM ratings WHERE film_id = ? AND user_id = ?", [filmId, id]) : [];
  const row = (summary as { rating: number | null; ratingCount: number }[])[0];
  
  return NextResponse.json({ 
    rating: Number(row?.rating ?? 0), 
    ratingCount: Number(row?.ratingCount ?? 0), 
    userRating: Number((mine as { rating: number }[])[0]?.rating ?? 0), 
    comments 
  });
}

export async function GET(request: Request) {
  const rawFilmId = new URL(request.url).searchParams.get("filmId");
  const filmId = parseFilmId(rawFilmId);
  
  if (!filmId) {
    return NextResponse.json({ error: "filmId berupa angka yang valid wajib diisi." }, { status: 400 });
  }
  return engagementResponse(request, filmId);
}

export async function POST(request: Request) {
  const id = await userId(request);
  if (!id) return NextResponse.json({ error: "Silakan login untuk berinteraksi." }, { status: 401 });
  
  const body = await request.json();
  const filmId = parseFilmId(body.filmId);
  const action = body.action;
  
  if (!filmId) {
    return NextResponse.json({ error: "filmId berupa angka yang valid wajib diisi." }, { status: 400 });
  }
  
  if (action === "rating") {
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating harus bernilai 1 sampai 5." }, { status: 400 });
    }
    
    // Query parameterized untuk menyimpan atau memperbarui rating pengguna
    await queryWithRetry(
      "INSERT INTO ratings (film_id, user_id, rating) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE rating = VALUES(rating)", 
      [filmId, id, rating]
    );
  } else if (action === "comment") {
    const text = String(body.text ?? "").trim();
    if (!text || text.length > 280) {
      return NextResponse.json({ error: "Komentar harus berisi 1 sampai 280 karakter." }, { status: 400 });
    }
    
    // Query parameterized dengan validasi input maksimal 280 karakter untuk menyimpan komentar baru
    await queryWithRetry(
      "INSERT INTO comments (film_id, user_id, text) VALUES (?, ?, ?)", 
      [filmId, id, text]
    );
  } else {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }
  
  return engagementResponse(request, filmId);
}
