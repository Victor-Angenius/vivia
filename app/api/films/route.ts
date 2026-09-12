import { NextResponse } from "next/server";
import { queryWithRetry } from "@/lib/db";
import cloudinary from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

const filmSelect = "SELECT id, title, description, category, creator_name AS creatorName, DATE_FORMAT(release_date, '%Y-%m-%d') AS releaseDate, runtime_seconds AS runtimeSeconds, video_path AS videoPath, thumbnail_url AS thumbnailUrl, created_at AS createdAt FROM films ORDER BY created_at DESC";
const legacyFilmSelect = "SELECT id, title, description, category, 'Vivia Cinema' AS creatorName, NULL AS releaseDate, NULL AS runtimeSeconds, video_path AS videoPath, NULL AS thumbnailUrl, created_at AS createdAt FROM films ORDER BY created_at DESC";

async function listFilms() {
  try { return await queryWithRetry(filmSelect); } catch { return await queryWithRetry(legacyFilmSelect); }
}

function databaseError() {
  return NextResponse.json({ error: "Database tidak tersambung. Periksa jaringan endpoint TiDB Cloud Anda." }, { status: 503 });
}

function localToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date()).reduce<Record<string, string>>((result, part) => {
    result[part.type] = part.value;
    return result;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function normalizeReleaseDate(value: unknown) {
  const input = String(value ?? "").trim();
  if (!input) return localToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
  const [year, month, day] = input.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? input : null;
}

// Menyisipkan optimasi otomatis q_auto,f_auto ke URL Cloudinary untuk efisiensi bandwidth
function optimizeCloudinaryImageUrl(url: string): string {
  if (!url || !url.includes("cloudinary.com") || url.includes("q_auto")) return url;
  return url.replace("/upload/", "/upload/q_auto,f_auto/");
}

function getCloudinaryPublicId(url: string) {
  if (!url || !url.includes("cloudinary.com")) return null;
  const parts = url.split("/");
  const uploadIndex = parts.indexOf("upload");
  if (uploadIndex === -1) return null;
  const fileParts = parts.slice(uploadIndex + 2); 
  const fullName = fileParts.join("/");
  return fullName.substring(0, fullName.lastIndexOf(".")); 
}

function getCloudinaryImagePublicId(url: string) {
  return getCloudinaryPublicId(url);
}

async function adminSession(request: Request) {
  const session = request.headers.get("cookie")?.match(/vivia_session=([^;]+)/)?.[1];
  if (!session) return null;
  const rows = await queryWithRetry("SELECT users.id, users.role FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires_at > NOW()", [session]);
  return (rows as { id: number; role: string }[])[0]?.role === "admin" ? { session, id: (rows as { id: number }[])[0].id } : null;
}

export async function GET(request: Request) {
  const isPublic = new URL(request.url).searchParams.get("public") === "1";
  try {
    if (!isPublic && !(await adminSession(request))) return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
    const rows = await listFilms();
    return NextResponse.json({ films: rows });
  } catch {
    return databaseError();
  }
}

export async function POST(request: Request) {
  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const category = String(form.get("category") ?? "Short").trim();
  const creatorName = String(form.get("creatorName") ?? "").trim();
  const releaseDate = normalizeReleaseDate(form.get("releaseDate"));
  const runtimeSeconds = Math.max(0, Number(form.get("runtimeSeconds") ?? 0) || 0);
  const video = form.get("video");
  const thumbnail = form.get("thumbnail");

  if (!title || !description || !category || !creatorName || !releaseDate || !(video instanceof File)) {
    return NextResponse.json({ error: "Judul, deskripsi, kategori, nama pembuat, tanggal, dan video wajib diisi dengan benar." }, { status: 400 });
  }
  if (!(thumbnail instanceof File) || thumbnail.size === 0) return NextResponse.json({ error: "Thumbnail wajib dipilih dari frame video atau upload gambar." }, { status: 400 });
  if (description.length > 2000) return NextResponse.json({ error: "Deskripsi maksimal 2000 karakter." }, { status: 400 });

  let admin;
  try { admin = await adminSession(request); } catch { return databaseError(); }
  if (!admin) return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const duplicateRows = await queryWithRetry("SELECT id FROM films WHERE LOWER(TRIM(title)) = LOWER(TRIM(?)) LIMIT 1", [title]);
  if ((duplicateRows as { id: number }[]).length > 0) {
    return NextResponse.json({ error: "Video dengan judul tersebut sudah ada atau sudah dipublish. Gunakan judul lain." }, { status: 409 });
  }

  const arrayBuffer = await video.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let cloudinaryUrl = "";
  let thumbnailUrl: string | null = null;

  try {
    const uploadToCloudinary = () => {
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: "video",
            folder: "vivia_cinema",
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );
        uploadStream.end(buffer);
      });
    };

    const uploadResult = (await uploadToCloudinary()) as any;
    cloudinaryUrl = uploadResult.secure_url;

  } catch (uploadError) {
    console.error("Cloudinary Upload Error:", uploadError);
    return NextResponse.json({ error: "Gagal mengunggah video ke Cloudinary server." }, { status: 502 });
  }

  if (thumbnail instanceof File && thumbnail.size > 0) {
    try {
      const thumbnailBuffer = Buffer.from(await thumbnail.arrayBuffer());
      const uploadThumbnail = () => new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "image", folder: "vivia_cinema/thumbnails" }, (error, result) => {
          if (error || !result) return reject(error ?? new Error("Upload thumbnail gagal."));
          resolve(result.secure_url);
        });
        stream.end(thumbnailBuffer);
      });
      const secureThumbnailUrl = await uploadThumbnail();
      thumbnailUrl = optimizeCloudinaryImageUrl(secureThumbnailUrl);
    } catch (thumbnailError) {
      console.error("Cloudinary Thumbnail Error:", thumbnailError);
      const publicId = getCloudinaryPublicId(cloudinaryUrl);
      if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: "video" }).catch(() => {});
      return NextResponse.json({ error: "Gagal mengunggah thumbnail ke Cloudinary." }, { status: 502 });
    }
  }

  try {
    await queryWithRetry(
      "INSERT INTO films (title, description, category, creator_name, release_date, runtime_seconds, video_path, thumbnail_url, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", 
      [title, description, category, creatorName, releaseDate, runtimeSeconds || null, cloudinaryUrl, thumbnailUrl, admin.id]
    );
  } catch (dbError) {
    console.error("Database Insert Error:", dbError);
    const publicId = getCloudinaryPublicId(cloudinaryUrl);
    if (publicId) {
      await cloudinary.uploader.destroy(publicId, { resource_type: "video" }).catch(() => {});
    }
    const thumbnailPublicId = thumbnailUrl ? getCloudinaryPublicId(thumbnailUrl) : null;
    if (thumbnailPublicId) await cloudinary.uploader.destroy(thumbnailPublicId, { resource_type: "image" }).catch(() => {});
    if (typeof dbError === "object" && dbError !== null && "code" in dbError && dbError.code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "Video dengan judul tersebut sudah ada atau sudah dipublish. Upload dibatalkan agar tidak terjadi duplikasi." }, { status: 409 });
    }
    return NextResponse.json({ error: "Terjadi kesalahan database internal saat mendaftarkan data film." }, { status: 500 });
  }

  return NextResponse.json({ message: "Video berhasil diupload ke Cloudinary.", videoPath: cloudinaryUrl });
}

export async function PUT(request: Request) {
  if (!(await adminSession(request))) return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
  const form = await request.formData();
  const id = Number(form.get("id"));
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const category = String(form.get("category") ?? "").trim();
  const creatorName = String(form.get("creatorName") ?? "").trim();
  const releaseDate = normalizeReleaseDate(form.get("releaseDate"));
  const replacementVideo = form.get("video");
  const replacementThumbnail = form.get("thumbnail");
  if (description.length > 2000) return NextResponse.json({ error: "Deskripsi maksimal 2000 karakter." }, { status: 400 });
  if (!id || !title || !description || !category || !creatorName || !releaseDate) return NextResponse.json({ error: "Metadata tanggal tidak valid atau belum lengkap." }, { status: 400 });
  
  const existingRows = await queryWithRetry("SELECT description, video_path AS videoPath, thumbnail_url AS thumbnailUrl FROM films WHERE id = ?", [id]);
  const existing = (existingRows as { description: string; videoPath: string; thumbnailUrl: string | null }[])[0];
  if (!existing) return NextResponse.json({ error: "Film tidak ditemukan." }, { status: 404 });
  if (description.length > 2000 && description !== existing.description) {
    return NextResponse.json({ error: "Deskripsi baru maksimal 2000 karakter." }, { status: 400 });
  }

  let newVideoUrl: string | null = null;
  let newThumbnailUrl: string | null = null;

  try {
    if (replacementVideo instanceof File && replacementVideo.size > 0) {
      const buffer = Buffer.from(await replacementVideo.arrayBuffer());
      newVideoUrl = await new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "video", folder: "vivia_cinema" }, (error, result) => {
          if (error || !result) return reject(error ?? new Error("Upload video pengganti gagal."));
          resolve(result.secure_url);
        });
        stream.end(buffer);
      });
    }

    if (replacementThumbnail instanceof File && replacementThumbnail.size > 0) {
      const buffer = Buffer.from(await replacementThumbnail.arrayBuffer());
      newThumbnailUrl = await new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "image", folder: "vivia_cinema/thumbnails" }, (error, result) => {
          if (error || !result) return reject(error ?? new Error("Upload thumbnail pengganti gagal."));
          resolve(result.secure_url);
        });
        stream.end(buffer);
      });
      newThumbnailUrl = optimizeCloudinaryImageUrl(newThumbnailUrl);
    }

    const nextVideoUrl = newVideoUrl ?? existing.videoPath;
    const nextThumbnailUrl = newThumbnailUrl ?? (newVideoUrl ? null : existing.thumbnailUrl);
    const runtimeSeconds = Math.max(0, Number(form.get("runtimeSeconds") ?? 0) || 0);
    
    await queryWithRetry("UPDATE films SET title = ?, description = ?, category = ?, creator_name = ?, release_date = ?, runtime_seconds = ?, video_path = ?, thumbnail_url = ? WHERE id = ?", [title, description, category, creatorName, releaseDate, runtimeSeconds || null, nextVideoUrl, nextThumbnailUrl, id]);

    if (newVideoUrl) {
      const oldVideoId = getCloudinaryPublicId(existing.videoPath);
      if (oldVideoId) await cloudinary.uploader.destroy(oldVideoId, { resource_type: "video" }).catch(() => {});
    }
    if ((newThumbnailUrl || newVideoUrl) && existing.thumbnailUrl) {
      const oldThumbnailId = getCloudinaryPublicId(existing.thumbnailUrl);
      if (oldThumbnailId) await cloudinary.uploader.destroy(oldThumbnailId, { resource_type: "image" }).catch(() => {});
    }
  } catch (error: unknown) {
    if (newVideoUrl) { 
      const id = getCloudinaryPublicId(newVideoUrl); 
      if (id) await cloudinary.uploader.destroy(id, { resource_type: "video" }).catch(() => {}); 
    }
    if (newThumbnailUrl) { 
      const id = getCloudinaryPublicId(newThumbnailUrl); 
      if (id) await cloudinary.uploader.destroy(id, { resource_type: "image" }).catch(() => {}); 
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "Judul film sudah dipakai film lain." }, { status: 409 });
    }
    console.error("Film update error:", error);
    return NextResponse.json({ error: "Video, thumbnail, atau metadata gagal diperbarui." }, { status: 500 });
  }
  return NextResponse.json({ message: "Film, video, dan thumbnail berhasil diperbarui." });
}

export async function DELETE(request: Request) {
  if (!(await adminSession(request))) return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID film wajib diisi." }, { status: 400 });

  const rows = await queryWithRetry("SELECT video_path AS videoPath, thumbnail_url AS thumbnailUrl FROM films WHERE id = ?", [id]);
  const film = (rows as { videoPath: string; thumbnailUrl: string | null }[])[0];
  if (!film) return NextResponse.json({ error: "Film tidak ditemukan." }, { status: 404 });

  // Hapus data film dari tabel films TiDB Cloud.
  // Berkat relasi Foreign Key ON DELETE CASCADE yang kita pasang di HeidiSQL,
  // data komentar dan rating yang terkait film ini otomatis terhapus bersih secara berantai.
  await queryWithRetry("DELETE FROM films WHERE id = ?", [id]);

  const publicId = getCloudinaryPublicId(film.videoPath);
  if (publicId) {
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" }).catch((err) => {
      console.error("Gagal menghapus video lama dari Cloudinary:", err);
    });
  }
  const thumbnailPublicId = film.thumbnailUrl ? getCloudinaryImagePublicId(film.thumbnailUrl) : null;
  if (thumbnailPublicId) {
    await cloudinary.uploader.destroy(thumbnailPublicId, { resource_type: "image" }).catch((err) => {
      console.error("Gagal menghapus thumbnail dari Cloudinary:", err);
    });
  }

  return NextResponse.json({ message: "Film berhasil dihapus dari sistem dan Cloudinary." });
}
