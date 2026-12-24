import React, { useState } from "react";
import { Copy, Check, Send, Undo2, Loader2, AlertCircle } from "lucide-react";
import { PatchItem } from "../types";
import { formatDateId } from "../utils/htmlAudit";

interface IterationPanelProps {
  currentHtml: string;
  patches: PatchItem[];
  isRefining: boolean;
  errorMessage: string | null;
  canUndo: boolean;
  onSubmitFeedback: (feedback: string, focusArea: string) => Promise<void>;
  onApplyPatch: (patchId: string) => { applied: boolean; reason?: string };
  onUndo: () => void;
}

const FOCUS_AREAS = [
  { id: "Rumus LaTeX", hint: "Contoh: Persamaan (2) di Bagian 1 belum terender, perbaiki delimiter align." },
  { id: "Gambar SVG", hint: "Contoh: Gambar ulang kurva pada Gambar 1 dengan label sumbu x dan y yang lebih jelas." },
  { id: "Tabel", hint: "Contoh: Kolom ke-3 pada Tabel 1 bergeser atau nilainya perlu diperiksa ulang." },
  { id: "Struktur", hint: "Contoh: Subbagian 2.1 belum dibungkus tag <section> dan daftar belum memakai <ol>." },
  { id: "MathJax", hint: "Contoh: Perbarui blok <script> MathJax v3 agar mendukung paket ams dan penomoran otomatis." },
];

export function IterationPanel({
  currentHtml,
  patches,
  isRefining,
  errorMessage,
  canUndo,
  onSubmitFeedback,
  onApplyPatch,
  onUndo,
}: IterationPanelProps) {
  const [feedback, setFeedback] = useState("");
  const [focusArea, setFocusArea] = useState("Rumus LaTeX");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<Record<string, string>>({});

  const activeHint =
    FOCUS_AREAS.find((a) => a.id === focusArea)?.hint ||
    "Jelaskan bagian spesifik yang perlu diperbaiki.";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (!trimmed || isRefining) return;
    await onSubmitFeedback(trimmed, focusArea);
    setFeedback("");
  };

  const handleCopySnippet = async (patch: PatchItem) => {
    try {
      await navigator.clipboard.writeText(patch.patchHtml);
      setCopiedId(patch.id);
      setTimeout(() => setCopiedId((prev) => (prev === patch.id ? null : prev)), 1800);
    } catch {
      // Clipboard API fallback ignored silently
    }
  };

  const handleApplyClick = (patch: PatchItem) => {
    const result = onApplyPatch(patch.id);
    if (!result.applied && result.reason) {
      setApplyFeedback((prev) => ({ ...prev, [patch.id]: result.reason! }));
    } else {
      setApplyFeedback((prev) => ({ ...prev, [patch.id]: "Potongan berhasil diterapkan ke dokumen." }));
    }
  };

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden">
      <div className="p-5 border-b border-slate-200 space-y-4 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Protokol Iterasi Dinamis
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
              Perbaiki hanya bagian yang Anda sebutkan tanpa menulis ulang seluruh HTML.
            </p>
          </div>
          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              Urungkan
            </button>
          )}
        </div>

        {/* Interactive focus area selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FOCUS_AREAS.map((area) => {
            const active = focusArea === area.id;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => setFocusArea(area.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-blue-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {area.id}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={3}
            placeholder={activeHint}
            aria-label="Deskripsi perbaikan yang diinginkan"
            className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 resize-none"
          />

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              Output berupa potongan HTML/LaTeX dengan penanda lokasi.
            </span>
            <button
              type="submit"
              disabled={!feedback.trim() || isRefining}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRefining ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Minta Perbaikan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Patch list */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
        {patches.length === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-700">
              Belum ada potongan perbaikan
            </p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              Periksa pratinjau HTML di sisi kanan. Bila ada rumus, tabel, atau
              blok MathJax yang perlu dikoreksi, kirimkan catatan di atas.
            </p>
          </div>
        ) : (
          patches.map((patch) => {
            const canAutoApply =
              !patch.applied &&
              patch.searchBlock.trim().length > 0 &&
              currentHtml.includes(patch.searchBlock);
            const isCopied = copiedId === patch.id;

            return (
              <article
                key={patch.id}
                className="border border-slate-200 rounded-lg overflow-hidden bg-white"
              >
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-xs text-slate-600 truncate">
                    <span className="font-medium text-slate-900">
                      {patch.focusArea}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-300">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {formatDateId(patch.createdAt)}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      patch.applied ? "text-emerald-700" : "text-slate-500"
                    }`}
                  >
                    {patch.applied ? "Diterapkan" : "Usulan"}
                  </span>
                </div>

                <div className="p-3.5 space-y-3">
                  <p className="text-xs font-medium text-slate-800">
                    “{patch.feedback}”
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {patch.explanation}
                  </p>

                  <pre className="p-3 rounded-md bg-slate-900 text-slate-100 font-mono text-[11.5px] leading-relaxed overflow-x-auto max-h-56">
                    <code>{patch.patchHtml}</code>
                  </pre>

                  {applyFeedback[patch.id] && (
                    <p
                      className={`text-[11px] ${
                        patch.applied ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {applyFeedback[patch.id]}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopySnippet(patch)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Salin Potongan</span>
                        </>
                      )}
                    </button>

                    {!patch.applied && (
                      <button
                        type="button"
                        onClick={() => handleApplyClick(patch)}
                        disabled={!canAutoApply}
                        title={
                          canAutoApply
                            ? "Ganti bagian terkait langsung di editor HTML"
                            : "Blok asal tidak ditemukan persis; salin potongan secara manual."
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {canAutoApply ? "Terapkan ke HTML" : "Terapkan Manual"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
