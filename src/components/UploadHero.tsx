import React, { useState } from "react";
import { FileUp, FileText, ArrowRight, AlertCircle } from "lucide-react";
import { SAMPLE_HTML_DOCUMENT } from "../utils/sampleDoc";

interface UploadHeroProps {
  onFileSelected: (file: File) => void;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
  errorMessage: string | null;
  onClearError: () => void;
}

export function UploadHero({
  onFileSelected,
  onTriggerUpload,
  onLoadSample,
  errorMessage,
  onClearError,
}: UploadHeroProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [sampleTab, setSampleTab] = useState<"preview" | "code">("preview");

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const snippetPreview = `<!DOCTYPE html>
<html lang="id">
<head>
  <script>
  window.MathJax = {
    tex: {
      inlineMath: [['\\\\(','\\\\)']],
      displayMath: [['\\\\[','\\\\]']]
    }
  };
  </script>
  <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
</head>
<body>
  <article>
    <section>
      <h2>1. Definisi Transformasi Fourier</h2>
      <p>Untuk \\(f \\in L^1(\\mathbb{R})\\):</p>
      \\[
      \\hat{f}(\\omega) = \\int_{-\\infty}^{\\infty}
        f(x)\\, e^{-i\\omega x}\\,\\mathrm{d}x \\tag{1}
      \\]
      <!-- UNCERTAIN: halaman 1, catatan tepi buram -->
    </section>
  </article>
</body>
</html>`;

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left column: Headline + PDF Dropzone */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              HTML5 Semantik · MathJax v3 · Audit LaTeX
            </p>
            <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-bold leading-[1.12] tracking-tight text-slate-900 [text-wrap:balance]">
              Konversi PDF ke HTML dan LaTeX Profesional
            </h1>
            <p className="text-base leading-relaxed text-slate-600 max-w-xl">
              Unggah satu dokumen PDF untuk disalin ulang menjadi satu berkas
              HTML5 bersih dengan seluruh ekspresi matematika dalam notasi LaTeX
              standar, deteksi otomatis halaman scan yang memerlukan OCR, dan
              perbaikan terarah per bagian.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900"
            >
              <AlertCircle
                className="w-4 h-4 text-red-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex-1">
                <p className="font-medium text-red-900">Konversi belum dapat dimulai</p>
                <p className="mt-0.5 text-red-800">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={onClearError}
                className="text-xs font-medium text-red-700 hover:text-red-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Drag & drop PDF surface */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={onTriggerUpload}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onTriggerUpload();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Seret dan lepas file PDF di sini atau klik untuk memilih file"
            className={`group rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              isDragging
                ? "border-blue-600 bg-blue-50/70"
                : "border-slate-300 bg-white hover:border-blue-500 hover:bg-slate-50/60"
            }`}
          >
            <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 group-hover:bg-blue-100 text-slate-700 group-hover:text-blue-700 flex items-center justify-center transition-colors">
              <FileUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">
              {isDragging
                ? "Lepaskan file PDF untuk mulai mengonversi"
                : "Seret file PDF ke sini atau klik untuk memilih"}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Format PDF · Maksimal 20 MB · Halaman scan dilaporkan terlebih dahulu
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Buka contoh dokumen</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs text-slate-500">
              Uji editor split-pane, audit rumus, dan protokol iterasi
            </span>
          </div>
        </div>

        {/* Right column: Authentic live MathJax v3 sample preview */}
        <div className="lg:col-span-6 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden min-h-[430px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 truncate">
                Contoh Keluaran HTML5 + MathJax v3
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setSampleTab("preview")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sampleTab === "preview"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pratinjau
              </button>
              <button
                type="button"
                onClick={() => setSampleTab("code")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sampleTab === "code"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Kode HTML
              </button>
            </div>
          </div>

          <div className="flex-1 relative bg-white">
            {sampleTab === "preview" ? (
              <iframe
                title="Contoh pratinjau HTML5 dengan MathJax v3"
                srcDoc={SAMPLE_HTML_DOCUMENT}
                sandbox="allow-scripts"
                className="w-full h-full min-h-[380px] border-0 bg-white"
              />
            ) : (
              <pre className="w-full h-full min-h-[380px] p-5 m-0 overflow-auto text-xs leading-relaxed font-mono text-slate-800 bg-slate-50">
                <code>{snippetPreview}</code>
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 3-column summary row */}
      <section
        aria-label="Standar konversi aktif"
        className="mt-14 pt-10 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12"
      >
        <div className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            01. Presisi LaTeX
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Seluruh rumus ditulis dengan delimiter inline{" "}
            <span className="font-mono text-slate-800">\(...\)</span> dan
            display <span className="font-mono text-slate-800">\[...\]</span>,
            lengkap dengan environment{" "}
            <span className="font-mono text-slate-800">align</span> dan{" "}
            <span className="font-mono text-slate-800">\tag</span> tanpa
            menggunakan <span className="font-mono text-slate-800">$...$</span>.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            02. Gambar Ulang &amp; Transparansi
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Gambar, diagram, dan grafik langsung digambar ulang sebagai vektor{" "}
            <span className="font-mono text-slate-800">&lt;svg&gt;</span> inline
            yang tajam. Halaman scan dilaporkan terlebih dahulu dan bagian
            meragukan ditandai komentar{" "}
            <span className="font-mono text-slate-800">UNCERTAIN</span>.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            03. Protokol Iterasi Dinamis
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Saat menemukan rumus tidak terender, angka tabel keliru, atau
            kebutuhan konfigurasi MathJax, kirim feedback singkat untuk menerima
            potongan perbaikan terarah tanpa menulis ulang seluruh dokumen.
          </p>
        </div>
      </section>
    </main>
  );
}
