import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";

// Membaca sertifikat CA secara aman dan kompatibel dengan deployment serverless (Vercel)
const getSslConfig = () => {
  try {
    const certPath = path.join(process.cwd(), "certs", "isrgrootx1.pem");
    if (fs.existsSync(certPath)) {
      return {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true,
        ca: fs.readFileSync(certPath),
      };
    }
  } catch (error) {
    console.warn("Peringatan: Berkas CA tidak ditemukan, menggunakan SSL default internal.");
  }
  return {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
  };
};

// Konfigurasi pool koneksi dasar
const poolConfig: mysql.PoolOptions = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  ssl: getSslConfig(),
};

// Pola Singleton untuk mencegah kebocoran koneksi selama masa development (Next.js Hot Reload)
let cachedPool: mysql.Pool | null = (global as any).mysqlPool || null;

if (!cachedPool) {
  cachedPool = mysql.createPool(poolConfig);
  if (process.env.NODE_ENV !== "production") {
    (global as any).mysqlPool = cachedPool;
  }
}

export const db = cachedPool;

/**
 * Wrapper kueri aman dengan mekanisme Auto-Retry terbatas (Maksimal 3 kali percobaan).
 * Hanya mendeteksi eror kegagalan koneksi awal (transient connection errors) yang aman untuk dicoba ulang,
 * sehingga menghindarkan risiko data ganda/terduplikasi pada operasi tulis (INSERT/UPDATE).
 */
export async function queryWithRetry(sql: string, params: any[] = [], retries = 3): Promise<any> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const [rows] = await db.execute(sql, params);
      return rows;
    } catch (error: any) {
      // Kode eror MySQL untuk kegagalan koneksi intermiten (ECONNREFUSED, PROTOCOL_CONNECTION_LOST, dsb)
      const isConnectionError = [
        "ECONNREFUSED",
        "PROTOCOL_CONNECTION_LOST",
        "TIMEOUT",
        "ETIMEDOUT",
      ].includes(error.code);

      if (isConnectionError && attempt < retries) {
        console.warn(`Koneksi database gagal (Percobaan ${attempt}/${retries}). Mencoba ulang dalam 1 detik...`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }
      throw error;
    }
  }
}
