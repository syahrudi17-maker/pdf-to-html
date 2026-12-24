import { Upload } from "lucide-react";
import { AppView } from "../types";

interface TopNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onTriggerUpload: () => void;
  historyCount: number;
}

export function TopNav({
  activeView,
  onSelectView,
  onTriggerUpload,
  historyCount,
}: TopNavProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "converter", label: "Konverter" },
    {
      id: "history",
      label: historyCount > 0 ? `Riwayat (${historyCount})` : "Riwayat",
    },
    { id: "rules", label: "Panduan" },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8">
      <button
        type="button"
        onClick={() => onSelectView("converter")}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded"
      >
        TeXPage
      </button>

      <nav
        aria-label="Navigasi utama"
        className="flex items-center gap-6 sm:gap-8 h-full"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                isActive
                  ? "text-slate-900"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
        >
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Unggah PDF</span>
        </button>
      </div>
    </header>
  );
}
