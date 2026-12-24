import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_BASE64_LENGTH = 28 * 1024 * 1024; // ~20 MB PDF binary

const app = express();
app.use(express.json({ limit: "35mb" }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Kunci API Gemini belum tersedia di environment server. Periksa panel Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function stripCodeFences(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/^```(?:html|xml|text)?\s*\n([\s\S]*?)\n```$/i);
  if (match) {
    return match[1].trim();
  }
  return trimmed;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("403")
  ) {
    return {
      status: 403,
      message:
        "Akses Gemini API ditolak atau kunci API tidak valid. Periksa kunci API Anda pada panel Settings > Secrets.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")) {
    return {
      status: 429,
      message:
        "Batas kuota Gemini API sementara tercapai. Tunggu beberapa saat atau periksa kuota pada panel Settings > Secrets.",
    };
  }
  if (rawMessage.includes("NOT_FOUND") || rawMessage.includes("404")) {
    return {
      status: 404,
      message: "Model pemrosesan tidak ditemukan. Hubungi pengelola aplikasi.",
    };
  }
  return {
    status: 500,
    message: rawMessage || "Terjadi kesalahan saat memproses dokumen.",
  };
}

const CONVERSION_SYSTEM_INSTRUCTION = `Kamu adalah asisten ahli konversi dokumen PDF menjadi halaman web HTML5 tunggal dengan ekspresi matematika yang ditulis dalam LaTeX profesional (MathJax v3).

## ATURAN UMUM
1. Pertahankan seluruh struktur asli dokumen: judul, bagian, subbagian, paragraf, daftar, tabel, gambar, dan persamaan.
2. Jangan mengubah makna, urutan, atau istilah teknis. Jangan menerjemahkan.
3. Jika ada bagian tidak terbaca (scan buram, rumus rusak, tabel terpotong), JANGAN mengarang. Tandai dengan komentar HTML persis berformat:
   <!-- UNCERTAIN: halaman X, alasan -->
4. Jika PDF adalah scan tanpa lapisan teks atau memiliki halaman yang tidak terbaca sama sekali, laporkan daftar halaman tersebut di array \`unreadablePages\`.

## ATURAN EKSPRESI MATEMATIKA (PALING PENTING)
1. Semua ekspresi matematika WAJIB ditulis dalam LaTeX profesional.
2. Inline math: gunakan \\( ... \\) — JANGAN gunakan $...$ agar tidak bentrok dengan konten.
3. Display math: gunakan \\[ ... \\] untuk persamaan tunggal, dan environment align untuk multi-baris:
   \\[
   \\begin{align}
   a &= b + c \\\\
   d &= e - f
   \\end{align}
   \\]
4. Gunakan perintah LaTeX standar dan profesional: \\frac, \\sqrt, \\sum, \\int, \\lim, \\infty, \\alpha, \\beta, \\partial, \\nabla, \\mathbb{R}, \\mathcal{F}, \\mathrm{d}, \\text{...}, dll.
5. Jangan menyederhanakan, mengubah notasi, atau menulis ulang simbol. Pertahankan persis seperti PDF.
6. Untuk vektor/matriks gunakan \\mathbf, \\boldsymbol, \\begin{pmatrix}, \\begin{bmatrix}, \\begin{vmatrix} sesuai konteks.
7. Untuk persamaan bernomor, gunakan \\tag{...} di dalam display math.
8. Jangan membungkus LaTeX dalam <code> atau <pre>. Biarkan MathJax yang merender.
9. Pastikan setiap \\( \\) dan \\[ \\] berpasangan seimbang. Periksa ulang sebelum output.

## ATURAN HTML
1. Gunakan HTML5 semantik: <article>, <section>, <h1>–<h6>, <p>, <ul>, <ol>, <table>, <figure>, <figcaption>.
2. Sertakan MathJax v3 di <head> untuk merender LaTeX persis seperti berikut:
   <script>
   window.MathJax = { tex: { inlineMath: [['\\\\(','\\\\)']], displayMath: [['\\\\[','\\\\]']] } };
   </script>
   <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
3. Sertakan CSS minimal yang rapi dan responsif (font, margin, max-width, tabel, gambar) langsung di dalam <style>.
4. Untuk tabel, gunakan <table> dengan <thead>/<tbody>, border kolaps, dan kelas CSS. Pertahankan jumlah kolom, header, dan isi sel persis seperti PDF.
5. Jika terdapat gambar, diagram, grafik, kurva, bangun geometri, rangkaian, bagan alur, atau ilustrasi apa pun di dalam PDF, WAJIB LANGSUNG DIGAMBAR ULANG sebagai vektor inline \`<svg>\` yang bersih, akurat, tajam, dan responsif di dalam \`<figure>\`:
   - Gunakan atribut \`viewBox\`, \`width="100%"\`, \`style="max-width: ...px; height: auto;"\`, \`role="img"\`, dan \`aria-label="..."\` yang deskriptif.
   - Pertahankan proporsi, sumbu koordinat, garis grid, titik penting, arah panah, warna, dan seluruh label teks/angka/simbol persis seperti pada PDF.
   - Jangan membuat placeholder \`<img src="placeholder-nama.png">\` atau komentar \`<!-- GANTI dengan file gambar asli -->\`. Semua gambar harus langsung digambar ulang dalam kode HTML sehingga file langsung siap dirender utuh di browser.
   - Untuk foto realistis atau lukisan yang sangat kompleks, gambar ulang versi skematik/ilustrasi vektor SVG yang paling representatif terhadap isi pentingnya, dan jika ada detail kecil yang tidak terbaca atau disederhanakan tambahkan komentar \`<!-- UNCERTAIN: halaman X, detail gambar disederhanakan/kurang jelas -->\`.
   - Sertakan \`<figcaption>\` jika terdapat caption/keterangan gambar di PDF.
   - Untuk CSS \`figure svg\`, pastikan responsif (\`max-width: 100%; height: auto; display: block; margin: 0 auto;\`).
6. Untuk kode/monospace, gunakan \`<code>\` atau \`<pre><code>\`.
7. Jangan menggunakan framework eksternal (Bootstrap, Tailwind) kecuali diminta. Cukup CSS inline di \`<style>\`.
8. Field \`html\` harus berisi SATU dokumen HTML lengkap dari <!DOCTYPE html> sampai </html> tanpa markdown code fence dan tanpa teks tambahan di luar HTML.
9. Pastikan escaping JSON benar untuk semua backslash LaTeX dan tanda kutip pada atribut SVG.`;

const REFINE_SYSTEM_INSTRUCTION = `Kamu adalah asisten konversi dokumen PDF ke HTML5 + LaTeX (MathJax v3) yang sedang menjalankan PROTOKOL ITERASI DINAMIS.

Pengguna sudah membuka dokumen HTML hasil konversi di browser dan mengirimkan feedback spesifik (misalnya rumus tidak terender, tabel salah, gambar/diagram SVG perlu diperbaiki atau digambar ulang, bagian hilang, atau masalah konfigurasi MathJax).

## ATURAN PROTOKOL ITERASI DINAMIS
1. Perbaiki HANYA bagian yang disebutkan oleh pengguna.
2. JANGAN menulis ulang seluruh dokumen HTML.
3. Keluarkan HANYA potongan HTML/LaTeX/SVG yang berubah, diawali penanda lokasi komentar HTML yang jelas, misalnya:
   <!-- GANTI bagian Section 3.2 -->
   <!-- GANTI Gambar 1 (SVG) -->
   atau jika masalahnya konfigurasi MathJax:
   <!-- GANTI blok script MathJax di head -->
4. Jika pengguna meminta perbaikan atau penggambaran ulang gambar/diagram, keluarkan kode inline \`<svg>\` yang lengkap, akurat, proporsional, dan responsif di dalam \`<figure>\` (tanpa placeholder file gambar eksternal).
5. Pertahankan aturan LaTeX profesional: gunakan \\( ... \\) untuk inline, \\[ ... \\] untuk display, \\begin{align} untuk multi-baris, \\tag{...} untuk penomoran, JANGAN gunakan $...$, dan pastikan pasangan delimiter seimbang.
6. Jika kamu bisa mengidentifikasi blok teks asli yang persis ada di dokumen saat ini untuk diganti secara otomatis, salin blok asli persis karakter demi karakter ke \`searchBlock\` dan isi penggantinya (tanpa komentar penanda lokasi tambahan jika tidak perlu) ke \`replaceBlock\`. Jika tidak yakin atau bersifat penambahan baru, kosongkan \`searchBlock\`.
7. Tulis penjelasan singkat dan langsung dalam Bahasa Indonesia pada \`explanation\`.`;

app.post("/api/convert", async (req: Request, res: Response) => {
  try {
    const { fileName, pdfBase64, forceConvert } = req.body as {
      fileName?: unknown;
      pdfBase64?: unknown;
      forceConvert?: unknown;
    };

    if (typeof pdfBase64 !== "string" || !pdfBase64.trim()) {
      res.status(400).json({ error: "File PDF tidak ditemukan dalam permintaan." });
      return;
    }

    const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/i, "").trim();
    if (cleanBase64.length > MAX_BASE64_LENGTH) {
      res.status(413).json({
        error: "Ukuran file PDF melebihi batas maksimal 20 MB.",
      });
      return;
    }

    const safeFileName =
      typeof fileName === "string" && fileName.trim()
        ? fileName.trim().slice(0, 180)
        : "dokumen.pdf";

    const shouldForce = Boolean(forceConvert);

    const userPrompt = shouldForce
      ? `Konversikan file PDF "${safeFileName}" ini menjadi SATU dokumen HTML5 + LaTeX (MathJax v3) lengkap sesuai seluruh aturan. Pengguna telah meminta konversi tetap dijalankan meskipun ada bagian buram atau hasil scan. Untuk setiap bagian atau halaman yang tidak terbaca dengan jelas, JANGAN mengarang — tandai menggunakan komentar <!-- UNCERTAIN: halaman X, alasan -->. Set status ke "ready" dan kembalikan HTML lengkap di field html.`
      : `Periksa terlebih dahulu keterbacaan seluruh halaman file PDF "${safeFileName}".
- Jika dokumen adalah scan tanpa lapisan teks atau memiliki halaman yang buram/tidak terbaca sehingga memerlukan OCR sebelum konversi penuh, set status ke "needs_ocr", daftarkan seluruh halaman bermasalah pada "unreadablePages" (beserta nomor halaman dan alasannya), dan biarkan "html" kosong "".
- Jika seluruh halaman terbaca dengan baik, set status ke "ready", biarkan "unreadablePages" kosong [], dan langsung hasilkan satu file HTML5 lengkap (dari <!DOCTYPE html> sampai </html>) dengan semua ekspresi matematika dalam LaTeX profesional (MathJax v3) sesuai seluruh aturan. Jika hanya ada 1–2 simbol kecil yang agak kabur pada halaman yang secara umum terbaca, tetap konversikan dengan status "ready" dan beri komentar <!-- UNCERTAIN: halaman X, alasan -->.`;

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: CONVERSION_SYSTEM_INSTRUCTION,
      input: [
        {
          type: "document",
          mime_type: "application/pdf",
          data: cleanBase64,
        },
        {
          type: "text",
          text: userPrompt,
        },
      ],
      generation_config: {
        thinking_level: "high",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            status: {
              type: "string",
              description: '"ready" jika HTML dihasilkan, atau "needs_ocr" jika perlu laporan halaman OCR terlebih dahulu.',
            },
            title: {
              type: "string",
              description: "Judul dokumen dari PDF (atau nama file bila tidak terdeteksi).",
            },
            summary: {
              type: "string",
              description: "Ringkasan singkat hasil pembacaan dalam Bahasa Indonesia (1-2 kalimat).",
            },
            pageCount: {
              type: "integer",
              description: "Perkiraan jumlah halaman PDF yang diperiksa.",
            },
            unreadablePages: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  page: { type: "integer", description: "Nomor halaman (mulai dari 1)." },
                  reason: { type: "string", description: "Alasan halaman perlu OCR atau tidak terbaca." },
                },
                required: ["page", "reason"],
              },
            },
            html: {
              type: "string",
              description: "Dokumen HTML5 lengkap dari <!DOCTYPE html> hingga </html>, atau string kosong jika status needs_ocr.",
            },
          },
          required: ["status", "title", "summary", "pageCount", "unreadablePages", "html"],
        },
      },
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({
        error: "Model tidak mengembalikan hasil konversi. Silakan coba lagi.",
      });
      return;
    }

    let parsed: {
      status?: string;
      title?: string;
      summary?: string;
      pageCount?: number;
      unreadablePages?: Array<{ page: number; reason: string }>;
      html?: string;
    };

    try {
      parsed = JSON.parse(stripCodeFences(outputText));
    } catch {
      // Fallback gracefully if model returned raw HTML instead of JSON wrapper
      const cleaned = stripCodeFences(outputText);
      if (cleaned.toLowerCase().includes("<!doctype html")) {
        parsed = {
          status: "ready",
          title: safeFileName.replace(/\.pdf$/i, ""),
          summary: "Dokumen berhasil dikonversi menjadi HTML5 dan LaTeX.",
          pageCount: 1,
          unreadablePages: [],
          html: cleaned,
        };
      } else {
        throw new Error("Format respons model tidak dapat dibaca. Silakan coba konversi ulang.");
      }
    }

    const normalizedHtml = parsed.html ? stripCodeFences(parsed.html) : "";
    const status = parsed.status === "needs_ocr" && !shouldForce ? "needs_ocr" : "ready";

    res.json({
      status,
      title: parsed.title || safeFileName.replace(/\.pdf$/i, ""),
      summary: parsed.summary || "",
      pageCount: typeof parsed.pageCount === "number" && parsed.pageCount > 0 ? parsed.pageCount : 1,
      unreadablePages: Array.isArray(parsed.unreadablePages) ? parsed.unreadablePages : [],
      html: normalizedHtml,
    });
  } catch (err) {
    console.error("[/api/convert error]:", err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post("/api/refine", async (req: Request, res: Response) => {
  try {
    const { fileName, currentHtml, feedback, focusArea } = req.body as {
      fileName?: unknown;
      currentHtml?: unknown;
      feedback?: unknown;
      focusArea?: unknown;
    };

    if (typeof currentHtml !== "string" || !currentHtml.trim()) {
      res.status(400).json({ error: "Konten HTML saat ini tidak ditemukan." });
      return;
    }
    if (typeof feedback !== "string" || !feedback.trim()) {
      res.status(400).json({ error: "Tuliskan feedback perubahan terlebih dahulu." });
      return;
    }

    const safeFileName =
      typeof fileName === "string" && fileName.trim() ? fileName.trim().slice(0, 180) : "dokumen.pdf";
    const areaHint =
      typeof focusArea === "string" && focusArea.trim() ? `Area fokus: ${focusArea.trim()}.\n` : "";

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: REFINE_SYSTEM_INSTRUCTION,
      input: [
        {
          type: "text",
          text: `Dokumen: ${safeFileName}
${areaHint}Feedback pengguna: ${feedback.trim()}

HTML saat ini (referensi — JANGAN tulis ulang seluruhnya):
\`\`\`html
${currentHtml}
\`\`\`

Berikan HANYA potongan HTML/LaTeX yang berubah sesuai protokol iterasi dinamis.`,
        },
      ],
      generation_config: {
        thinking_level: "high",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            marker: {
              type: "string",
              description: "Penanda lokasi HTML, misalnya <!-- GANTI bagian Section 3.2 -->",
            },
            targetType: {
              type: "string",
              description: "Salah satu dari: mathjax, section, table, formula, general",
            },
            explanation: {
              type: "string",
              description: "Penjelasan singkat apa yang diperbaiki (1-2 kalimat Bahasa Indonesia).",
            },
            patchHtml: {
              type: "string",
              description: "Hanya potongan HTML/LaTeX yang berubah, diawali komentar penanda lokasi.",
            },
            searchBlock: {
              type: "string",
              description: "Potongan eksak dari HTML saat ini yang harus diganti (kosongkan jika tidak yakin atau hanya menyisipkan).",
            },
            replaceBlock: {
              type: "string",
              description: "Potongan HTML pengganti persis untuk searchBlock (tanpa membungkus seluruh dokumen).",
            },
          },
          required: ["marker", "targetType", "explanation", "patchHtml", "searchBlock", "replaceBlock"],
        },
      },
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({
        error: "Model tidak mengembalikan potongan perbaikan. Silakan coba lagi.",
      });
      return;
    }

    const parsed = JSON.parse(stripCodeFences(outputText)) as {
      marker?: string;
      targetType?: string;
      explanation?: string;
      patchHtml?: string;
      searchBlock?: string;
      replaceBlock?: string;
    };

    res.json({
      marker: parsed.marker || "<!-- GANTI bagian terkait -->",
      targetType: parsed.targetType || "general",
      explanation: parsed.explanation || "Perbaikan terarah telah disiapkan.",
      patchHtml: parsed.patchHtml ? stripCodeFences(parsed.patchHtml) : "",
      searchBlock: typeof parsed.searchBlock === "string" ? parsed.searchBlock : "",
      replaceBlock: typeof parsed.replaceBlock === "string" ? parsed.replaceBlock : "",
    });
  } catch (err) {
    console.error("[/api/refine error]:", err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd =
    process.env.NODE_ENV === "production" ||
    process.env.npm_lifecycle_event === "start" ||
    Boolean(process.env.K_SERVICE);

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TeXPage server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
