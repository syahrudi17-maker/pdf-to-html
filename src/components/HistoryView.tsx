import { useMemo, useState } from "react";
import { Download, Trash2, Search, FileUp } from "lucide-react";
import { HistoryItem } from "../types";
import { formatBytes, formatDateId } from "../utils/htmlAudit";

interface HistoryViewProps {
  items: HistoryItem[];
  onOpen: (item: HistoryItem) => void;
  onDownload: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onTriggerUpload: () => void;
}

export function HistoryView({
  items,
  onOpen,
  onDownload,
  onDelete,
  onTriggerUpload,
}: HistoryViewProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Riwayat Konversi
          </h1>
          <p className="text-sm text-slate-600">
            Hasil HTML tersimpan lokal di browser ini untuk dibuka kembali, diunduh,
            atau diteruskan ke protokol iterasi.
          </p>
        </div>

        {items.length > 0 && (
          <div className="relative w-full sm:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama dokumen..."
              aria-label="Cari dokumen di riwayat"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-4">
          <p className="text-base font-semibold text-slate-900">
            Belum ada dokumen yang dikonversi
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Setiap PDF yang berhasil dikonversi akan muncul di daftar ini agar Anda
            dapat mengakses kembali kode HTML dan daftar perbaikannya.
          </p>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            <span>Unggah PDF Pertama</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-12 px-6 text-center">
          <p className="text-sm text-slate-600">
            Tidak ditemukan dokumen yang cocok dengan pencarian “{query}”.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Dokumen</th>
                <th className="px-4 py-3 whitespace-nowrap">Waktu</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Ukuran</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Rumus</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">UNCERTAIN</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-5 py-3.5 min-w-[240px]">
                    <button
                      type="button"
                      onClick={() => onOpen(item)}
                      className="text-left group cursor-pointer"
                    >
                      <p className="font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.fileName}
                      </p>
                    </button>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDateId(item.convertedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatBytes(item.fileSizeBytes)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-800 text-right font-mono tabular-nums whitespace-nowrap">
                    {item.formulaCount}
                  </td>
                  <td
                    className={`px-4 py-3.5 text-xs text-right font-mono tabular-nums whitespace-nowrap ${
                      item.uncertainCount > 0
                        ? "text-amber-700 font-medium"
                        : "text-slate-600"
                    }`}
                  >
                    {item.uncertainCount}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                      >
                        Buka
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownload(item)}
                        aria-label={`Unduh HTML ${item.title}`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Hapus riwayat ${item.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
