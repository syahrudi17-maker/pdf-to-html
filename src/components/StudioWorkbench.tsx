import { useEffect, useState } from "react";
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  FileText,
} from "lucide-react";
import {
  ActiveDocument,
  AuditReport,
  LeftPaneTab,
  StudioLayoutMode,
} from "../types";
import { formatBytes } from "../utils/htmlAudit";
import { CodeEditorPane } from "./CodeEditorPane";
import { AuditPanel } from "./AuditPanel";
import { IterationPanel } from "./IterationPanel";

interface StudioWorkbenchProps {
  doc: ActiveDocument;
  pdfObjectUrl: string | null;
  audit: AuditReport;
  isConverting: boolean;
  isRefining: boolean;
  refineError: string | null;
  canUndo: boolean;
  onBackToUpload: () => void;
  onHtmlChange: (nextHtml: string) => void;
  onDownloadHtml: () => void;
  onCopyHtml: () => Promise<boolean>;
  onForceConvertOcr: () => void;
  onReconvert: () => void;
  onTriggerUpload: () => void;
  onSubmitFeedback: (feedback: string, focusArea: string) => Promise<void>;
  onApplyPatch: (patchId: string) => { applied: boolean; reason?: string };
  onUndo: () => void;
}

export function StudioWorkbench({
  doc,
  pdfObjectUrl,
  audit,
  isConverting,
  isRefining,
  refineError,
  canUndo,
  onBackToUpload,
  onHtmlChange,
  onDownloadHtml,
  onCopyHtml,
  onForceConvertOcr,
  onReconvert,
  onTriggerUpload,
  onSubmitFeedback,
  onApplyPatch,
  onUndo,
}: StudioWorkbenchProps) {
  const [layoutMode, setLayoutMode] = useState<StudioLayoutMode>("split");
  const [leftTab, setLeftTab] = useState<LeftPaneTab>(
    doc.isSample ? "audit" : "pdf"
  );
  const [rightTab, setRightTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [debouncedHtml, setDebouncedHtml] = useState(doc.html);
  const [focusLineRequest, setFocusLineRequest] = useState<{
    line: number;
    nonce: number;
  } | null>(null);

  // Sync left tab when switching to/from sample document
  useEffect(() => {
    setLeftTab(doc.isSample ? "audit" : "pdf");
  }, [doc.id, doc.isSample]);

  // Light debounce for live iframe srcDoc so manual typing stays responsive
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedHtml(doc.html);
    }, 280);
    return () => clearTimeout(timer);
  }, [doc.html]);

  const handleCopy = async () => {
    const ok = await onCopyHtml();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleJumpToLine = (line: number) => {
    setRightTab("code");
    if (layoutMode === "preview" || layoutMode === "pdf") {
      setLayoutMode("split");
    }
    setFocusLineRequest({ line, nonce: Date.now() });
  };

  // Dedicated OCR report state (before generating HTML for unreadable scans)
  if (doc.status === "needs_ocr") {
    return (
      <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-12 space-y-6">
        <button
          type="button"
          onClick={onBackToUpload}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke unggah PDF</span>
        </button>

        <section className="bg-white border border-amber-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-6 h-6 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Daftar Halaman yang Memerlukan OCR
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pemeriksaan awal pada{" "}
                <span className="font-medium text-slate-900">{doc.fileName}</span>{" "}
                menemukan halaman scan atau teks buram tanpa lapisan teks yang
                memadai. Sesuai aturan, halaman berikut dilaporkan sebelum HTML
                dihasilkan.
              </p>
            </div>
          </div>

          {doc.summary && (
            <p className="text-sm text-slate-700 bg-amber-50/70 border border-amber-200 rounded-lg px-4 py-3">
              {doc.summary}
            </p>
          )}

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200 w-28">
                    Halaman
                  </th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">
                    Alasan / Kondisi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doc.unreadablePages.length > 0 ? (
                  doc.unreadablePages.map((item) => (
                    <tr key={item.page}>
                      <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-900">
                        Halaman {item.page}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.reason}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-slate-600">
                      Seluruh halaman terdeteksi sebagai scan tanpa lapisan teks yang jelas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onForceConvertOcr}
              disabled={isConverting}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <span>Konversi Tetap (Tandai UNCERTAIN)</span>
            </button>
            <button
              type="button"
              onClick={onTriggerUpload}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <span>Unggah PDF Lain</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  const totalFormulas = audit.inlineOpen + audit.displayOpen;

  return (
    <div className="flex flex-col h-[calc(100vh-56px)] min-h-[600px] overflow-hidden bg-slate-50">
      {/* Compact Workspace Toolbar */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToUpload}
            aria-label="Kembali ke beranda unggah"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate max-w-[320px] sm:max-w-[440px]">
              {doc.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
              <span className="truncate max-w-[180px]">{doc.fileName}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(doc.fileSizeBytes)}</span>
              <span aria-hidden="true">·</span>
              <span>{totalFormulas} rumus</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  audit.uncertainComments.length > 0
                    ? "text-amber-700 font-medium"
                    : "text-emerald-700"
                }
              >
                {audit.uncertainComments.length} UNCERTAIN
              </span>
              {doc.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700 font-medium">Contoh bawaan</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Layout segmented control */}
          <div className="hidden md:flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg border border-slate-200/80">
            {(
              [
                { id: "split", label: "Pisah" },
                { id: "preview", label: "Pratinjau" },
                { id: "code", label: "Kode" },
                { id: "pdf", label: "Asli" },
              ] as Array<{ id: StudioLayoutMode; label: string }>
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setLayoutMode(mode.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layoutMode === mode.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {!doc.isSample && pdfObjectUrl && (
            <button
              type="button"
              onClick={onReconvert}
              disabled={isConverting}
              title="Konversi ulang PDF asli"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ulangi</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin HTML</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unduh .html</span>
          </button>
        </div>
      </div>

      {/* Main split workbench */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Left pane: PDF / Audit / Iterasi */}
        {(layoutMode === "split" || layoutMode === "pdf") && (
          <section
            aria-label="Panel referensi, audit, dan iterasi"
            className={`flex flex-col min-h-0 min-w-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 ${
              layoutMode === "pdf"
                ? "w-full h-full"
                : "w-full md:w-[44%] lg:w-[42%] h-[45%] md:h-full"
            }`}
          >
            <div className="shrink-0 px-4 border-b border-slate-200 bg-slate-50/70 flex items-center gap-6 h-11">
              {(
                [
                  { id: "pdf", label: "PDF Asli" },
                  {
                    id: "audit",
                    label:
                      audit.uncertainComments.length > 0
                        ? `Audit (${audit.uncertainComments.length})`
                        : "Audit",
                  },
                  {
                    id: "iterate",
                    label:
                      doc.patches.length > 0
                        ? `Iterasi (${doc.patches.length})`
                        : "Iterasi",
                  },
                ] as Array<{ id: LeftPaneTab; label: string }>
              ).map((tab) => {
                const isActive = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={`relative h-full inline-flex items-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? "text-slate-900"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {leftTab === "pdf" &&
                (pdfObjectUrl ? (
                  <iframe
                    title={`Pratinjau PDF asli ${doc.fileName}`}
                    src={pdfObjectUrl}
                    className="w-full h-full border-0 bg-slate-100"
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50/70 space-y-3">
                    <div className="w-11 h-11 rounded-lg bg-slate-200/70 text-slate-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1 max-w-xs">
                      <p className="text-sm font-semibold text-slate-900">
                        {doc.isSample
                          ? "Dokumen Contoh Aktif"
                          : "Pratinjau PDF tidak tersimpan"}
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {doc.isSample
                          ? "Contoh ini dibuat untuk mencoba editor, audit LaTeX, dan protokol iterasi. Unggah PDF Anda untuk melihat perbandingan berdampingan."
                          : "File PDF biner tidak disimpan di penyimpanan lokal browser. Anda tetap dapat mengedit, mengaudit, dan memperbaiki hasil HTML."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onTriggerUpload}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Unggah File PDF
                    </button>
                  </div>
                ))}

              {leftTab === "audit" && (
                <AuditPanel
                  audit={audit}
                  unreadablePages={doc.unreadablePages}
                  onJumpToLine={handleJumpToLine}
                />
              )}

              {leftTab === "iterate" && (
                <IterationPanel
                  currentHtml={doc.html}
                  patches={doc.patches}
                  isRefining={isRefining}
                  errorMessage={refineError}
                  canUndo={canUndo}
                  onSubmitFeedback={onSubmitFeedback}
                  onApplyPatch={onApplyPatch}
                  onUndo={onUndo}
                />
              )}
            </div>
          </section>
        )}

        {/* Right pane: Live MathJax preview / Editable HTML code */}
        {(layoutMode === "split" ||
          layoutMode === "preview" ||
          layoutMode === "code") && (
          <section
            aria-label="Keluaran HTML dan pratinjau MathJax"
            className={`flex flex-col min-h-0 min-w-0 bg-white ${
              layoutMode === "split"
                ? "w-full md:w-[56%] lg:w-[58%] h-[55%] md:h-full"
                : "w-full h-full"
            }`}
          >
            {layoutMode === "split" && (
              <div className="shrink-0 px-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between h-11">
                <div className="flex items-center gap-6 h-full">
                  {(
                    [
                      { id: "preview", label: "Pratinjau MathJax" },
                      { id: "code", label: "Kode HTML" },
                    ] as Array<{ id: "preview" | "code"; label: string }>
                  ).map((tab) => {
                    const isActive = rightTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRightTab(tab.id)}
                        className={`relative h-full inline-flex items-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isActive
                            ? "text-slate-900"
                            : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        {tab.label}
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 hidden sm:inline">
                  {audit.inlineBalanced && audit.displayBalanced
                    ? "Delimiter seimbang"
                    : "Periksa delimiter"}
                </span>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-hidden bg-white">
              {layoutMode === "code" || (layoutMode === "split" && rightTab === "code") ? (
                <CodeEditorPane
                  code={doc.html}
                  onChange={onHtmlChange}
                  audit={audit}
                  focusLineRequest={focusLineRequest}
                />
              ) : (
                <iframe
                  title={`Pratinjau HTML MathJax v3 untuk ${doc.title}`}
                  srcDoc={debouncedHtml}
                  sandbox="allow-scripts"
                  className="w-full h-full border-0 bg-white"
                />
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
