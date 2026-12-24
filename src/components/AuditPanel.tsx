import { CheckCircle2, AlertTriangle, Image as ImageIcon, ArrowUpRight } from "lucide-react";
import { AuditReport, UnreadablePage } from "../types";

interface AuditPanelProps {
  audit: AuditReport;
  unreadablePages: UnreadablePage[];
  onJumpToLine: (line: number) => void;
}

export function AuditPanel({
  audit,
  unreadablePages,
  onJumpToLine,
}: AuditPanelProps) {
  const checks = [
    {
      label: "Delimiter inline \\( ... \\)",
      ok: audit.inlineBalanced,
      detail: `${audit.inlineOpen} buka / ${audit.inlineClose} tutup`,
    },
    {
      label: "Delimiter display \\[ ... \\]",
      ok: audit.displayBalanced,
      detail: `${audit.displayOpen} buka / ${audit.displayClose} tutup`,
    },
    {
      label: "Tanpa pola $...$",
      ok: audit.strayDollarCount === 0,
      detail:
        audit.strayDollarCount === 0
          ? "Tidak ditemukan"
          : `${audit.strayDollarCount} potensi $...$`,
    },
    {
      label: "Konfigurasi MathJax v3",
      ok: audit.hasMathJaxScript,
      detail: audit.hasMathJaxScript ? "Tersedia di <head>" : "Belum ditemukan",
    },
    {
      label: "LaTeX di luar <code>/<pre>",
      ok: audit.latexInCodeCount === 0,
      detail:
        audit.latexInCodeCount === 0
          ? "Bersih"
          : `${audit.latexInCodeCount} blok perlu dicek`,
    },
    {
      label: "Gambar digambar ulang (<svg>)",
      ok: audit.imagePlaceholders.length === 0,
      detail:
        audit.imagePlaceholders.length === 0
          ? audit.svgCount > 0
            ? `${audit.svgCount} SVG aktif`
            : "Tidak ada gambar"
          : `${audit.imagePlaceholders.length} placeholder tersisa`,
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6 bg-white">
      {/* Summary counts */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Ringkasan Struktur Dokumen
        </h2>
        <div className="grid grid-cols-3 gap-y-4 gap-x-4 py-3 border-y border-slate-200 tabular-nums">
          <div>
            <p className="text-xl font-semibold text-slate-900">
              {audit.inlineOpen + audit.displayOpen}
            </p>
            <p className="text-xs text-slate-500">Ekspresi LaTeX</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-900">
              {audit.alignCount + audit.tagCount}
            </p>
            <p className="text-xs text-slate-500">Align &amp; Tag</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-900">
              {audit.sectionCount}
            </p>
            <p className="text-xs text-slate-500">Bagian</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-900">
              {audit.tableCount}
            </p>
            <p className="text-xs text-slate-500">Tabel</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-900">
              {audit.svgCount}
            </p>
            <p className="text-xs text-slate-500">Gambar SVG</p>
          </div>
          <div>
            <p
              className={`text-xl font-semibold ${
                audit.uncertainComments.length > 0
                  ? "text-amber-700"
                  : "text-slate-900"
              }`}
            >
              {audit.uncertainComments.length}
            </p>
            <p className="text-xs text-slate-500">UNCERTAIN</p>
          </div>
        </div>
      </section>

      {/* Automated rule checks */}
      <section className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Pemeriksaan Aturan LaTeX &amp; HTML
        </h2>
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {checks.map((item) => (
            <li
              key={item.label}
              className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {item.ok ? (
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="w-4 h-4 text-amber-700 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span className="font-medium text-slate-800 truncate">
                  {item.label}
                </span>
              </div>
              <span
                className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                  item.ok ? "text-emerald-700" : "text-amber-700 font-medium"
                }`}
              >
                {item.detail}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* UNCERTAIN comments */}
      <section className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Catatan UNCERTAIN ({audit.uncertainComments.length})
        </h2>
        {audit.uncertainComments.length === 0 ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Tidak ada komentar UNCERTAIN pada dokumen ini.
          </p>
        ) : (
          <div className="space-y-2">
            {audit.uncertainComments.map((item, idx) => (
              <button
                key={`${item.line}-${idx}`}
                type="button"
                onClick={() => onJumpToLine(item.line)}
                className="w-full text-left p-3 rounded-lg bg-amber-50/80 border border-amber-200 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-medium text-amber-800 tabular-nums">
                    Baris {item.line}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                    Buka di kode
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                  {item.text}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Redrawn SVG figures */}
      <section className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Gambar Vektor SVG ({audit.svgFigures.length})
        </h2>
        {audit.svgFigures.length === 0 ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Belum ada gambar SVG inline pada dokumen ini.
          </p>
        ) : (
          <div className="space-y-2">
            {audit.svgFigures.map((item, idx) => (
              <button
                key={`svg-${item.line}-${idx}`}
                type="button"
                onClick={() => onJumpToLine(item.line)}
                className="w-full text-left p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 tabular-nums">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                    Baris {item.line}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                    Buka di kode
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {item.text}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Leftover image placeholders if any */}
      {audit.imagePlaceholders.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-amber-800">
            Placeholder Belum Digambar Ulang ({audit.imagePlaceholders.length})
          </h2>
          <div className="space-y-2">
            {audit.imagePlaceholders.map((item, idx) => (
              <button
                key={`${item.line}-${idx}`}
                type="button"
                onClick={() => onJumpToLine(item.line)}
                className="w-full text-left p-3 rounded-lg bg-amber-50/70 border border-amber-200 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-800 tabular-nums">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    Baris {item.line}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                    Buka di kode
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                  {item.text}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* OCR pages warning history if any */}
      {unreadablePages.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Laporan Halaman Perlu OCR ({unreadablePages.length})
          </h2>
          <div className="border border-amber-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-amber-50 text-amber-900">
                <tr>
                  <th className="px-3 py-2 font-semibold border-b border-amber-200 w-20">
                    Halaman
                  </th>
                  <th className="px-3 py-2 font-semibold border-b border-amber-200">
                    Alasan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 bg-white">
                {unreadablePages.map((p) => (
                  <tr key={p.page}>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-900">
                      Hal. {p.page}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{p.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
