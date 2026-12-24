import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { MATHJAX_SNIPPET } from "../utils/sampleDoc";

export function RulesView() {
  const [copied, setCopied] = useState(false);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(MATHJAX_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="space-y-2 border-b border-slate-200 pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Panduan &amp; Standar Konversi
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          Seluruh dokumen PDF yang diproses melalui TeXPage mengikuti aturan ketat
          di bawah ini untuk menghasilkan HTML5 semantik dan ekspresi matematika
          LaTeX yang konsisten.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          01. Aturan Umum Dokumen
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 leading-relaxed">
          <li>
            Mempertahankan struktur asli: judul, bagian, subbagian, paragraf,
            daftar, tabel, gambar, dan persamaan.
          </li>
          <li>
            Tidak mengubah makna, urutan, atau istilah teknis, serta tidak
            menerjemahkan bahasa asli dokumen.
          </li>
          <li>
            Bagian yang tidak terbaca (scan buram, rumus rusak, tabel terpotong)
            tidak dikarang, melainkan ditandai dengan komentar{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              &lt;!-- UNCERTAIN: halaman X, alasan --&gt;
            </code>
            .
          </li>
          <li>
            Jika PDF berupa scan tanpa lapisan teks, daftar halaman yang perlu
            OCR dilaporkan terlebih dahulu sebelum menghasilkan HTML.
          </li>
        </ol>
      </section>

      <section className="space-y-3 pt-6 border-t border-slate-200">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          02. Aturan Ekspresi Matematika LaTeX
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 leading-relaxed">
          <li>
            Inline math wajib memakai{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              \( ... \)
            </code>{" "}
            dan menghindari <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">$...$</code>.
          </li>
          <li>
            Display math tunggal memakai{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              \[ ... \]
            </code>{" "}
            dan persamaan multi-baris memakai environment{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              align
            </code>
            .
          </li>
          <li>
            Menggunakan perintah standar profesional seperti{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              \frac, \sqrt, \sum, \int, \lim, \partial, \nabla, \mathbb&#123;R&#125;, \mathcal&#123;F&#125;, \mathrm&#123;d&#125;
            </code>
            .
          </li>
          <li>
            Vektor dan matriks memakai{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              \mathbf, \boldsymbol, pmatrix, bmatrix, vmatrix
            </code>{" "}
            sesuai konteks, dan penomoran persamaan memakai{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              \tag&#123;...&#125;
            </code>
            .
          </li>
          <li>
            Ekspresi LaTeX tidak dibungkus di dalam{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              &lt;code&gt;
            </code>{" "}
            atau{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
              &lt;pre&gt;
            </code>
            .
          </li>
        </ol>
      </section>

      <section className="space-y-4 pt-6 border-t border-slate-200">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          03. Struktur HTML5 &amp; Konfigurasi MathJax v3
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Keluaran berupa satu berkas HTML5 lengkap dengan CSS minimal responsif
          inline di dalam{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
            &lt;style&gt;
          </code>{" "}
          tanpa framework eksternal. Setiap gambar, diagram, atau grafik pada PDF
          langsung digambar ulang sebagai vektor inline{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
            &lt;svg&gt;
          </code>{" "}
          di dalam{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
            &lt;figure&gt;
          </code>{" "}
          tanpa placeholder file eksternal. Konfigurasi MathJax v3 berikut selalu
          disertakan di{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
            &lt;head&gt;
          </code>
          :
        </p>

        <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-900">
          <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-slate-300">
              MathJax v3 &lt;head&gt; snippet
            </span>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto m-0">
            <code>{MATHJAX_SNIPPET}</code>
          </pre>
        </div>
      </section>

      <section className="space-y-3 pt-6 border-t border-slate-200">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          04. Protokol Iterasi Dinamis
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Pada tab <strong>Iterasi</strong> di ruang kerja konversi, setiap
          feedback spesifik menghasilkan potongan HTML/LaTeX perubahan saja dengan
          penanda lokasi (misalnya{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
            &lt;!-- GANTI bagian Section 3.2 --&gt;
          </code>
          ) tanpa menulis ulang seluruh dokumen. Bila blok asli teridentifikasi
          persis, perubahan dapat diterapkan langsung ke kode dengan dukungan
          Urungkan (Undo).
        </p>
      </section>
    </main>
  );
}
