import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  ActiveDocument,
  AppView,
  ConversionResult,
  HistoryItem,
  PatchItem,
} from "./types";
import {
  analyzeHtmlDocument,
  downloadTextFile,
  formatBytes,
} from "./utils/htmlAudit";
import { createSampleDocument } from "./utils/sampleDoc";
import { TopNav } from "./components/TopNav";
import { UploadHero } from "./components/UploadHero";
import { StudioWorkbench } from "./components/StudioWorkbench";
import { HistoryView } from "./components/HistoryView";
import { RulesView } from "./components/RulesView";

const HISTORY_STORAGE_KEY = "texpage_history_v1";
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_HISTORY_ITEMS = 10;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Gagal membaca konten file PDF."));
        return;
      }
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Tidak dapat membaca file PDF."));
    reader.readAsDataURL(file);
  });
}

function loadHistoryFromStorage(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistoryToStorage(items: HistoryItem[]) {
  try {
    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function toHtmlFileName(pdfName: string): string {
  const base = pdfName.replace(/\.pdf$/i, "").trim() || "dokumen";
  return `${base.replace(/[^\w\-]+/g, "-")}.html`;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("converter");
  const [activeDoc, setActiveDoc] = useState<ActiveDocument | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() =>
    loadHistoryFromStorage()
  );

  const [isConverting, setIsConverting] = useState(false);
  const [convertingMeta, setConvertingMeta] = useState<{
    fileName: string;
    size: number;
    forced: boolean;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentPdfRef = useRef<{
    fileName: string;
    size: number;
    base64: string;
  } | null>(null);

  // Clean up object URLs on unmount or replacement
  useEffect(() => {
    return () => {
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
      }
    };
  }, [pdfObjectUrl]);

  const audit = useMemo(
    () => analyzeHtmlDocument(activeDoc?.html || ""),
    [activeDoc?.html]
  );

  const syncHistoryEntry = (doc: ActiveDocument) => {
    if (doc.isSample || doc.status !== "ready" || !doc.html.trim()) return;
    const report = analyzeHtmlDocument(doc.html);
    const entry: HistoryItem = {
      id: doc.id,
      fileName: doc.fileName,
      title: doc.title,
      summary: doc.summary,
      fileSizeBytes: doc.fileSizeBytes,
      pageCount: doc.pageCount,
      convertedAt: doc.convertedAt,
      formulaCount: report.inlineOpen + report.displayOpen,
      uncertainCount: report.uncertainComments.length,
      patchCount: doc.patches.length,
      html: doc.html,
    };
    setHistory((prev) => {
      const next = [entry, ...prev.filter((item) => item.id !== doc.id)].slice(
        0,
        MAX_HISTORY_ITEMS
      );
      saveHistoryToStorage(next);
      return next;
    });
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const runConversion = async (
    payload: { fileName: string; size: number; base64: string },
    forceConvert: boolean
  ) => {
    setIsConverting(true);
    setConvertingMeta({
      fileName: payload.fileName,
      size: payload.size,
      forced: forceConvert,
    });
    setUploadError(null);
    setRefineError(null);
    setActiveView("converter");

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: payload.fileName,
          pdfBase64: payload.base64,
          forceConvert,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Gagal mengonversi dokumen PDF.");
      }

      const result = data as ConversionResult;
      const newDoc: ActiveDocument = {
        id: `doc-${Date.now()}`,
        fileName: payload.fileName,
        title: result.title || payload.fileName.replace(/\.pdf$/i, ""),
        summary: result.summary || "",
        fileSizeBytes: payload.size,
        pageCount: result.pageCount || 1,
        convertedAt: new Date().toISOString(),
        isSample: false,
        status: result.status,
        unreadablePages: result.unreadablePages || [],
        html: result.html || "",
        originalHtml: result.html || "",
        patches: [],
      };

      setActiveDoc(newDoc);
      setUndoStack([]);
      if (newDoc.status === "ready") {
        syncHistoryEntry(newDoc);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kendala saat menghubungi server konversi.";
      setUploadError(message);
    } finally {
      setIsConverting(false);
      setConvertingMeta(null);
    }
  };

  const handleFileSelected = async (file: File) => {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setActiveView("converter");
      setUploadError("Format file harus PDF (.pdf).");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setActiveView("converter");
      setUploadError("Ukuran file PDF melebihi batas maksimal 20 MB.");
      return;
    }

    try {
      const base64 = await readFileAsBase64(file);
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setPdfObjectUrl(nextUrl);
      const pdfPayload = {
        fileName: file.name,
        size: file.size,
        base64,
      };
      currentPdfRef.current = pdfPayload;
      await runConversion(pdfPayload, false);
    } catch (err) {
      setActiveView("converter");
      setUploadError(
        err instanceof Error ? err.message : "Gagal membaca file PDF."
      );
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void handleFileSelected(file);
    }
  };

  const handleLoadSample = () => {
    if (pdfObjectUrl) {
      URL.revokeObjectURL(pdfObjectUrl);
      setPdfObjectUrl(null);
    }
    currentPdfRef.current = null;
    setUploadError(null);
    setRefineError(null);
    setUndoStack([]);
    setActiveDoc(createSampleDocument());
    setActiveView("converter");
  };

  const handleBackToUpload = () => {
    setActiveDoc(null);
    setRefineError(null);
    setUndoStack([]);
    setActiveView("converter");
  };

  const handleHtmlChange = (nextHtml: string) => {
    setActiveDoc((prev) => {
      if (!prev) return null;
      const updated = { ...prev, html: nextHtml };
      if (!updated.isSample && updated.status === "ready") {
        syncHistoryEntry(updated);
      }
      return updated;
    });
  };

  const handleCopyHtml = async (): Promise<boolean> => {
    if (!activeDoc?.html) return false;
    try {
      await navigator.clipboard.writeText(activeDoc.html);
      return true;
    } catch {
      return false;
    }
  };

  const handleDownloadHtml = () => {
    if (!activeDoc?.html) return;
    downloadTextFile(toHtmlFileName(activeDoc.fileName), activeDoc.html);
  };

  const handleForceConvertOcr = () => {
    if (!currentPdfRef.current) return;
    void runConversion(currentPdfRef.current, true);
  };

  const handleReconvert = () => {
    if (!currentPdfRef.current) return;
    void runConversion(currentPdfRef.current, false);
  };

  const handleSubmitFeedback = async (feedback: string, focusArea: string) => {
    if (!activeDoc) return;
    setIsRefining(true);
    setRefineError(null);

    try {
      const response = await fetch("/api/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: activeDoc.fileName,
          currentHtml: activeDoc.html,
          feedback,
          focusArea,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Gagal membuat potongan perbaikan.");
      }

      const patch: PatchItem = {
        id: `patch-${Date.now()}`,
        createdAt: new Date().toISOString(),
        feedback,
        focusArea,
        marker: data.marker || "<!-- GANTI bagian terkait -->",
        targetType: data.targetType || "general",
        explanation: data.explanation || "",
        patchHtml: data.patchHtml || "",
        searchBlock: data.searchBlock || "",
        replaceBlock: data.replaceBlock || "",
        applied: false,
      };

      setActiveDoc((prev) => {
        if (!prev) return null;
        const updated = { ...prev, patches: [patch, ...prev.patches] };
        syncHistoryEntry(updated);
        return updated;
      });
    } catch (err) {
      setRefineError(
        err instanceof Error
          ? err.message
          : "Terjadi kendala saat memproses feedback."
      );
    } finally {
      setIsRefining(false);
    }
  };

  const handleApplyPatch = (
    patchId: string
  ): { applied: boolean; reason?: string } => {
    if (!activeDoc) return { applied: false, reason: "Tidak ada dokumen aktif." };
    const patch = activeDoc.patches.find((p) => p.id === patchId);
    if (!patch) return { applied: false, reason: "Potongan tidak ditemukan." };
    if (!patch.searchBlock || !activeDoc.html.includes(patch.searchBlock)) {
      return {
        applied: false,
        reason:
          "Blok asli tidak cocok persis dengan HTML saat ini. Salin potongan lalu tempel secara manual di tab Kode HTML.",
      };
    }

    const replacement = patch.replaceBlock || patch.patchHtml;
    const nextHtml = activeDoc.html.replace(patch.searchBlock, replacement);

    setUndoStack((prev) => [...prev.slice(-14), activeDoc.html]);
    setActiveDoc((prev) => {
      if (!prev) return null;
      const updated = {
        ...prev,
        html: nextHtml,
        patches: prev.patches.map((p) =>
          p.id === patchId ? { ...p, applied: true } : p
        ),
      };
      syncHistoryEntry(updated);
      return updated;
    });

    return { applied: true };
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || !activeDoc) return;
    const previousHtml = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setActiveDoc((prev) => {
      if (!prev) return null;
      const updated = { ...prev, html: previousHtml };
      syncHistoryEntry(updated);
      return updated;
    });
  };

  const handleOpenHistoryItem = (item: HistoryItem) => {
    if (pdfObjectUrl) {
      URL.revokeObjectURL(pdfObjectUrl);
      setPdfObjectUrl(null);
    }
    currentPdfRef.current = null;
    setUndoStack([]);
    setRefineError(null);
    setActiveDoc({
      id: item.id,
      fileName: item.fileName,
      title: item.title,
      summary: item.summary,
      fileSizeBytes: item.fileSizeBytes,
      pageCount: item.pageCount,
      convertedAt: item.convertedAt,
      isSample: false,
      status: "ready",
      unreadablePages: [],
      html: item.html,
      originalHtml: item.html,
      patches: [],
    });
    setActiveView("converter");
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistoryToStorage(next);
      return next;
    });
  };

  const handleDownloadHistoryItem = (item: HistoryItem) => {
    downloadTextFile(toHtmlFileName(item.fileName), item.html);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Pilih file PDF"
      />

      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        onTriggerUpload={triggerUpload}
        historyCount={history.length}
      />

      {activeView === "converter" && (
        <>
          {isConverting ? (
            <main className="flex-1 flex items-center justify-center px-6 py-20">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
                <div className="mx-auto w-11 h-11 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Loader2
                    className="w-5 h-5 animate-spin"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-lg font-semibold text-slate-900">
                    {convertingMeta?.forced
                      ? "Mengonversi dengan penanda UNCERTAIN"
                      : "Membaca dan mengonversi PDF"}
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {convertingMeta?.forced
                      ? "Sedang menyusun HTML5 dan ekspresi LaTeX sambil menandai bagian yang kurang jelas."
                      : "Memeriksa keterbacaan halaman, mendeteksi kebutuhan OCR, lalu menyusun HTML5 semantik dan LaTeX profesional."}
                  </p>
                </div>
                {convertingMeta && (
                  <p className="text-xs font-mono text-slate-500 tabular-nums pt-2 border-t border-slate-100 truncate">
                    {convertingMeta.fileName} · {formatBytes(convertingMeta.size)}
                  </p>
                )}
              </div>
            </main>
          ) : activeDoc ? (
            <StudioWorkbench
              doc={activeDoc}
              pdfObjectUrl={pdfObjectUrl}
              audit={audit}
              isConverting={isConverting}
              isRefining={isRefining}
              refineError={refineError}
              canUndo={undoStack.length > 0}
              onBackToUpload={handleBackToUpload}
              onHtmlChange={handleHtmlChange}
              onDownloadHtml={handleDownloadHtml}
              onCopyHtml={handleCopyHtml}
              onForceConvertOcr={handleForceConvertOcr}
              onReconvert={handleReconvert}
              onTriggerUpload={triggerUpload}
              onSubmitFeedback={handleSubmitFeedback}
              onApplyPatch={handleApplyPatch}
              onUndo={handleUndo}
            />
          ) : (
            <UploadHero
              onFileSelected={(file) => void handleFileSelected(file)}
              onTriggerUpload={triggerUpload}
              onLoadSample={handleLoadSample}
              errorMessage={uploadError}
              onClearError={() => setUploadError(null)}
            />
          )}
        </>
      )}

      {activeView === "history" && (
        <HistoryView
          items={history}
          onOpen={handleOpenHistoryItem}
          onDownload={handleDownloadHistoryItem}
          onDelete={handleDeleteHistoryItem}
          onTriggerUpload={triggerUpload}
        />
      )}

      {activeView === "rules" && <RulesView />}
    </div>
  );
}
