"use client";

import { useEffect, useRef, useState } from "react";
import { categories } from "@/lib/data";

type AdminFilm = {
  id: number;
  title: string;
  description: string;
  category: string;
  creatorName: string;
  releaseDate?: string;
  runtimeSeconds?: number;
  videoPath: string;
  thumbnailUrl?: string | null;
  createdAt?: string;
};

const MAX_DESCRIPTION_LENGTH = 2000;

const today = () => {
  const date = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date).reduce<Record<string, string>>((result, part) => {
    result[part.type] = part.value;
    return result;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const formatReleaseDate = (value?: string) => {
  if (!value) return "Tanggal belum diisi";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Tanggal tidak valid" : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

const inputReleaseDate = (value?: string) => value ? value.slice(0, 10) : today();

export default function AdminPage() {
  const [films, setFilms] = useState<AdminFilm[]>([]);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [editing, setEditing] = useState<AdminFilm | null>(null);
  const [releaseDateValue, setReleaseDateValue] = useState(today());
  const [runtimeSeconds, setRuntimeSeconds] = useState(0);
  const [videoPreview, setVideoPreview] = useState("");
  const [videoDuration, setVideoDuration] = useState(0);
  const [frameTime, setFrameTime] = useState(0);
  const [thumbnailMode, setThumbnailMode] = useState<"frame" | "image" | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const submitLockRef = useRef(false);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const catalogue = films.map((film) => ({ ...film, source: "database" as const }));

  const load = async () => {
    const response = await fetch("/api/films");
    const payload = await response.json();
    if (response.ok) setFilms(payload.films);
    else setMessage(payload.error ?? "Gagal memuat film.");
  };

  useEffect(() => {
    fetch("/api/auth").then((response) => response.json()).then((data) => {
      if (data.user?.role !== "admin") window.location.assign("/");
      else return load();
    }).catch(() => setMessage("Gagal memuat sesi."));
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setUploading(true);
    try {
      setMessage("");
      setMessageError(false);
      const formElement = event.currentTarget;
      const form = new FormData(formElement);
      if (editing) form.set("id", String(editing.id));
      const releaseDate = releaseDateValue;
      form.set("releaseDate", releaseDate);
      const description = String(form.get("description") ?? "");
      if (description.length > MAX_DESCRIPTION_LENGTH && (!editing || description !== editing.description)) {
        setMessage(`Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter.`);
        setMessageError(true);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
        setMessage("Tanggal film belum valid. Pilih tanggal dengan format tahun-bulan-tanggal.");
        setMessageError(true);
        return;
      }
      if (!editing && !thumbnailMode) {
        setMessage("Pilih salah satu metode thumbnail: frame dari video atau upload gambar.");
        setMessageError(true);
        return;
      }
    if (thumbnailMode === "frame" && previewVideoRef.current) {
      const video = previewVideoRef.current;
      await new Promise<void>((resolve) => {
        const finish = () => { video.removeEventListener("seeked", finish); resolve(); };
        video.addEventListener("seeked", finish, { once: true });
        video.currentTime = frameTime;
        if (Math.abs(video.currentTime - frameTime) < 0.01) requestAnimationFrame(finish);
      });
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frameBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
      if (frameBlob) form.set("thumbnail", new File([frameBlob], "video-frame.jpg", { type: "image/jpeg" }));
    } else if (thumbnailMode === "image" && thumbnailFile) {
      form.set("thumbnail", thumbnailFile);
    } else {
      form.delete("thumbnail");
    }
    const response = await fetch("/api/films", {
      method: editing ? "PUT" : "POST",
      body: form,
    });
    const payload = await response.json();
    setMessage(payload.message ?? payload.error ?? "Permintaan gagal.");
    setMessageError(!response.ok);
    if (response.ok) { setEditing(null); setReleaseDateValue(today()); formElement.reset(); setThumbnailMode(null); setThumbnailFile(null); setThumbnailPreview(""); setVideoPreview(""); await load(); notifyFilmsUpdated(); }
    } catch {
      setMessage("Upload gagal atau koneksi terputus. Silakan coba lagi.");
      setMessageError(true);
    } finally {
      submitLockRef.current = false;
      setUploading(false);
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm("Hapus film ini?")) return;
    const response = await fetch(`/api/films?id=${id}`, { method: "DELETE" });
    const payload = await response.json();
    setMessage(payload.message ?? payload.error ?? "Penghapusan gagal.");
    if (response.ok) { await load(); notifyFilmsUpdated(); }
  };

  const notifyFilmsUpdated = () => {
    localStorage.setItem("vivia-films-updated", String(Date.now()));
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("vivia-films-updated");
      channel.postMessage("updated");
      channel.close();
    }
  };

  const readDuration = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const preview = document.createElement("video");
    preview.preload = "metadata";
    const url = URL.createObjectURL(file);
    setVideoPreview(url);
    if (editing) {
      setThumbnailMode(null);
      setThumbnailFile(null);
      setThumbnailPreview("");
    }
    preview.onloadedmetadata = () => { setRuntimeSeconds(Math.round(preview.duration)); setVideoDuration(preview.duration); setFrameTime(0); };
    preview.src = url;
  };

  const chooseThumbnailImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setThumbnailMode("image");
    setFrameTime(0);
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const chooseFrameMode = () => {
    setThumbnailMode("frame");
    setThumbnailFile(null);
    setThumbnailPreview(videoPreview);
  };

  const startEditing = (film: AdminFilm) => {
    setEditing(film);
    setReleaseDateValue(inputReleaseDate(film.releaseDate));
    setThumbnailMode(null);
    setThumbnailFile(null);
    setThumbnailPreview(film.thumbnailUrl ?? "");
    setVideoPreview(film.videoPath);
    setRuntimeSeconds(film.runtimeSeconds ?? 0);
  };

  return (
    <main className="min-h-screen bg-void px-5 py-10 text-bone sm:px-10">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="text-sm text-gold-soft">← Vivia Cinema</a>
        <h1 className="mt-8 font-display text-4xl">Admin Cinema</h1>
        <p className="mt-2 text-ash">Semua listing film yang tersedia di Vivia Cinema.</p>
        <form key={editing?.id ?? "new"} onSubmit={submit} className="mt-8 grid gap-3 rounded-lg border border-gold/15 bg-reel p-5">
          <input name="title" required defaultValue={editing?.title ?? ""} placeholder="Judul film" className="rounded border border-bone/15 bg-white/5 p-3 text-bone placeholder:text-ash" />
          <textarea name="description" required maxLength={MAX_DESCRIPTION_LENGTH} defaultValue={editing?.description ?? ""} placeholder={`Deskripsi film (maksimal ${MAX_DESCRIPTION_LENGTH} karakter)`} className="min-h-28 rounded border border-bone/15 bg-white/5 p-3 text-bone placeholder:text-ash" />
          <input name="creatorName" required defaultValue={editing?.creatorName ?? ""} placeholder="Nama pembuat film" className="rounded border border-bone/15 bg-white/5 p-3 text-bone placeholder:text-ash" />
            <label className="grid gap-1 text-sm text-ash">Tanggal dan bulan film
            <input name="releaseDate" type="date" value={releaseDateValue} onChange={(event) => setReleaseDateValue(event.target.value)} required className="rounded border border-bone/15 bg-white/5 p-3 text-bone" />
          </label>
          <select name="category" defaultValue={editing?.category ?? categories[0]} className="rounded border border-bone/15 bg-white/5 p-3 text-bone">{categories.map((category) => <option key={category} className="bg-reel text-bone">{category}</option>)}</select>
          <>
            <label className="grid gap-1 text-sm text-ash">{editing ? "Ganti video (opsional)" : "Video film"}
              <input name="video" type="file" accept="video/*" required={!editing} onChange={readDuration} className="text-sm text-ash" />
            </label>
            {editing && videoPreview && <div className="rounded border border-bone/15 p-3"><p className="mb-2 text-xs text-ash">Video saat ini</p><video src={videoPreview} controls crossOrigin="anonymous" onLoadedMetadata={(event) => { setVideoDuration(event.currentTarget.duration); }} className="aspect-video max-h-56 w-full rounded bg-black object-contain" /></div>}
            <input type="hidden" name="runtimeSeconds" value={runtimeSeconds} />
            <fieldset className="grid gap-3 rounded border border-gold/15 p-4">
              <legend className="px-1 text-sm font-semibold text-gold-soft">Thumbnail / tampilan beranda</legend>
              <p className="text-xs text-ash">{editing ? "Pilih thumbnail baru jika ingin mengganti thumbnail lama." : "Pilih satu metode saja."}</p>
              <button type="button" onClick={chooseFrameMode} disabled={!videoPreview} className={`rounded border p-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 ${thumbnailMode === "frame" ? "border-gold bg-gold/10 text-bone" : "border-bone/15 text-ash"}`}>Pilih frame dari video</button>
              {thumbnailMode === "frame" && videoPreview && <div className="grid gap-2"><video ref={previewVideoRef} src={videoPreview} controls crossOrigin="anonymous" onLoadedMetadata={(event) => setVideoDuration(event.currentTarget.duration)} className="aspect-video max-h-56 w-full rounded object-contain bg-black" /><label className="text-xs text-ash">Posisi frame: {frameTime.toFixed(1)} detik<input type="range" min="0" max={Math.max(videoDuration, 0.1)} step="0.1" value={frameTime} onChange={(event) => { setFrameTime(Number(event.target.value)); if (previewVideoRef.current) previewVideoRef.current.currentTime = Number(event.target.value); }} className="w-full accent-gold" /></label></div>}
              <label className={`cursor-pointer rounded border p-3 text-left text-sm ${thumbnailMode === "image" ? "border-gold bg-gold/10 text-bone" : "border-bone/15 text-ash"}`}><span>Upload gambar thumbnail</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseThumbnailImage} className="mt-2 block w-full text-xs" /></label>
              {thumbnailMode === "image" && thumbnailPreview && <img src={thumbnailPreview} alt="Preview thumbnail" className="aspect-video max-h-56 w-full rounded object-cover" />}
            </fieldset>
          </>
          <div className="flex gap-3"><button disabled={uploading} className="rounded bg-gold px-4 py-2 font-semibold text-void disabled:cursor-wait disabled:opacity-60">{uploading ? "Sedang mengupload..." : editing ? "Simpan perubahan" : "Upload video"}</button>{editing && <button type="button" onClick={() => { setEditing(null); setReleaseDateValue(today()); }} disabled={uploading} className="rounded border border-bone/20 px-4 py-2 disabled:opacity-50">Batal</button>}</div>
        </form>
        {message && <p className={`mt-4 text-sm ${messageError ? "text-red-400" : "text-gold-soft"}`} role="status">{message}</p>}
        <div className="mt-8 space-y-3">
          {catalogue.map((film) => <article key={`${film.source}-${film.id}-${film.title}`} className="grid gap-4 border-b border-celluloid py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="break-words font-display text-lg">{film.title}</h2><span className="rounded bg-white/10 px-2 py-1 text-xs text-ash">{film.category}</span></div><p className="mt-1 text-sm text-ash">{film.creatorName || "Vivia Cinema"} · {formatReleaseDate(film.releaseDate)}</p><p className="mt-1 max-h-24 overflow-hidden break-words text-sm leading-relaxed text-ash">{film.description}</p>{film.description.length > MAX_DESCRIPTION_LENGTH && <p className="mt-1 text-xs text-amber-300">Deskripsi lama melebihi batas baru ({film.description.length}/{MAX_DESCRIPTION_LENGTH} karakter).</p>}</div><div className="flex shrink-0 gap-2 sm:pt-1"><button onClick={() => startEditing(film)} className="rounded border border-bone/20 px-3 py-1 text-sm">Edit</button><button onClick={() => remove(film.id)} className="rounded border border-red-400/30 px-3 py-1 text-sm text-red-300">Hapus</button></div></article>)}
        </div>
      </div>
    </main>
  );
}
