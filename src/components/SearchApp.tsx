"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Image as ImageIcon,
  FileText,
  Table2,
  Presentation,
  FileSpreadsheet,
  Film,
  File,
  ExternalLink,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Upload,
  Zap,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import type {
  FileCategory,
  SearchResponse,
  SearchResultItem,
  SyncResponse,
} from "@/types/search";

interface StatusPayload {
  mode: "live" | "demo";
  totalFiles: number;
  services: {
    supabase: boolean;
    gemini: boolean;
    googleDrive: boolean;
    jinaClip: boolean;
  };
}

const CATEGORIES: Array<{ id: FileCategory; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "document", label: "Tài liệu" },
  { id: "spreadsheet", label: "Bảng tính" },
  { id: "pdf", label: "PDF" },
  { id: "presentation", label: "Slide" },
  { id: "image", label: "Hình ảnh" },
  { id: "video", label: "Video" },
];

const QUICK_PROMPTS = [
  "Tìm diễn giả từng nói về AI",
  "Quy trình tổ chức sự kiện CLB",
  "Nhà tài trợ & diễn giả Marketing",
  "Slide onboarding thành viên Gen 8",
];

function CategoryIcon({
  category,
  className = "h-5 w-5",
}: {
  category: SearchResultItem["category"];
  className?: string;
}) {
  switch (category) {
    case "document":
      return <FileText className={`${className} text-blue-600`} />;
    case "spreadsheet":
      return <Table2 className={`${className} text-emerald-600`} />;
    case "presentation":
      return <Presentation className={`${className} text-amber-600`} />;
    case "pdf":
      return <FileSpreadsheet className={`${className} text-rose-600`} />;
    case "image":
      return <ImageIcon className={`${className} text-violet-600`} />;
    case "video":
      return <Film className={`${className} text-fuchsia-600`} />;
    default:
      return <File className={`${className} text-slate-500`} />;
  }
}

function formatDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function SearchApp() {
  const [tab, setTab] = useState<"text" | "image">("text");
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<FileCategory>("all");
  const [includeSummary, setIncludeSummary] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<SearchResponse | null>(null);

  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncSecret, setSyncSecret] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d: StatusPayload) => setStatus(d))
      .catch(() => null);
  }, []);

  async function handleTextSearch(customPrompt?: string) {
    const q = (customPrompt ?? prompt).trim();
    if (!q) return;
    if (customPrompt !== undefined) setPrompt(customPrompt);

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/search/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          category,
          includeSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tìm kiếm thất bại");
      setResponse(data as SearchResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectImageFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).");
      return;
    }
    setError(null);
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleImageSearch() {
    if (!selectedImage) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("image", selectedImage);

      const res = await fetch("/api/search/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tìm kiếm ảnh thất bại");
      setResponse(data as SearchResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi");
    } finally {
      setLoading(false);
    }
  }

  async function handleSyncDrive() {
    setSyncing(true);
    setSyncError(null);
    setSyncResult(null);

    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(syncSecret ? { "x-sync-secret": syncSecret } : {}),
        },
        body: JSON.stringify({ batchSize: 4 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đồng bộ thất bại");
      setSyncResult(data as SyncResponse);

      // Cập nhật lại số lượng file
      const stRes = await fetch("/api/status");
      if (stRes.ok) setStatus((await stRes.json()) as StatusPayload);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Lỗi đồng bộ Drive");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                ClubDrive AI
              </h1>
              <p className="text-xs text-slate-500">
                Tìm kiếm kho Google Drive CLB siêu tốc
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {status && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  status.mode === "live"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    status.mode === "live" ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {status.mode === "live"
                  ? `Live · ${status.totalFiles} file`
                  : `Chế độ Demo · ${status.totalFiles} file mẫu`}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowSyncModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-indigo-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Đồng bộ Drive
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Tìm mọi file trên Google Drive{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              chỉ bằng 1 Prompt
            </span>
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Nhập mô tả tài liệu, tên diễn giả, hoặc tải lên 1 tấm ảnh — nhận ngay
            link mở thẳng Google Drive trong tích tắc.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mx-auto mt-7 flex max-w-md justify-center rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("text");
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              tab === "text"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Search className="h-4 w-4" />
            Tìm bằng Prompt
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("image");
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              tab === "image"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            Tìm bằng Hình ảnh
          </button>
        </div>

        {/* Search Panel */}
        <div className="mx-auto mt-5 max-w-3xl">
          {tab === "text" ? (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleTextSearch();
                }}
                className="relative flex items-center rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10"
              >
                <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="VD: Tìm diễn giả từng chia sẻ về AI năm 2025 hoặc file kế hoạch sự kiện..."
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Đang tìm...
                    </>
                  ) : (
                    "Tìm ngay"
                  )}
                </button>
              </form>

              {/* Category Filters + Quick AI Summary Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        category === c.id
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={includeSummary}
                    onChange={(e) => setIncludeSummary(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  AI tóm tắt nhanh
                </label>
              </div>

              {/* Quick Suggestions */}
              {!response && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <span className="text-xs text-slate-400">Gợi ý thử:</span>
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => handleTextSearch(qp)}
                      className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Image Search Dropzone */
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/60">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0] || null;
                  handleSelectImageFile(dropped);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleSelectImageFile(e.target.files?.[0] || null)
                  }
                />

                {imagePreview ? (
                  <div className="flex flex-col items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Ảnh cần tìm"
                      className="max-h-48 rounded-lg border border-slate-200 object-contain shadow-sm"
                    />
                    <p className="text-xs font-medium text-slate-600">
                      {selectedImage?.name} — Bấm để chọn ảnh khác
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Kéo thả ảnh vào đây hoặc bấm để chọn ảnh
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Hỗ trợ JPG, PNG, WEBP (tối đa 4.5MB) — Tìm các ảnh tương
                      tự trong Google Drive
                    </p>
                  </>
                )}
              </div>

              <div className="mt-4 flex justify-end gap-2">
                {selectedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setImagePreview(null);
                      setResponse(null);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Xóa ảnh
                  </button>
                )}
                <button
                  type="button"
                  disabled={!selectedImage || loading}
                  onClick={handleImageSearch}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Đang quét ảnh...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-4 w-4" />
                      Tìm ảnh tương tự
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {response && (
          <section className="mx-auto mt-8 max-w-4xl space-y-5">
            {/* Speed & Stats Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">
                  Tìm thấy {response.results.length} kết quả
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                  <Clock className="h-3 w-3" />
                  {(response.elapsedMs / 1000).toFixed(2)} giây
                </span>
              </div>
              {response.mode === "demo" && (
                <span className="text-amber-600">
                  Đang hiển thị dữ liệu CLB mẫu (Demo Mode)
                </span>
              )}
            </div>

            {/* Optional AI Quick Summary */}
            {response.summary && (
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-violet-50/60 p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Tổng hợp nhanh từ AI
                </div>
                <p className="text-sm leading-relaxed text-slate-800">
                  {response.summary}
                </p>
              </div>
            )}

            {/* Optional Image Caption */}
            {response.caption && (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  Phân tích ảnh tải lên:{" "}
                </span>
                {response.caption}
              </div>
            )}

            {/* Empty State */}
            {response.results.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Không tìm thấy tệp nào phù hợp.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hãy thử đổi từ khóa ngắn gọn hơn hoặc bấm &ldquo;Đồng bộ
                  Drive&rdquo; nếu bạn vừa tải file mới lên.
                </p>
              </div>
            ) : tab === "image" ? (
              /* Image Gallery Grid */
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {response.results.map((item) => (
                  <a
                    key={item.fileId}
                    href={item.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      {item.thumbnailLink ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbnailLink}
                          alt={item.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <ImageIcon className="h-10 w-10" />
                        </div>
                      )}
                      <span className="absolute right-2 top-2 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
                        {Math.round(item.similarity * 100)}% khớp
                      </span>
                    </div>
                    <div className="p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-indigo-600">
                          {item.name}
                        </h3>
                        <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600" />
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.folderPath}</span>
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                        {item.snippet}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              /* Document Result List */
              <div className="space-y-3">
                {response.results.map((item) => (
                  <div
                    key={item.fileId}
                    className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md sm:flex-row sm:items-start"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                        <CategoryIcon category={item.category} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={item.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate text-base font-semibold text-slate-900 transition hover:text-indigo-600"
                          >
                            {item.name}
                          </a>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {Math.round(item.similarity * 100)}% phù hợp
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <FolderOpen className="h-3.5 w-3.5" />
                            {item.folderPath}
                          </span>
                          {item.modifiedTime && (
                            <span>Cập nhật: {formatDate(item.modifiedTime)}</span>
                          )}
                        </div>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {item.snippet}
                        </p>
                      </div>
                    </div>

                    <a
                      href={item.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
                    >
                      Mở trên Drive
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs text-slate-500">
        ClubDrive AI Search · Next.js + Supabase pgvector + Google Drive API ·
        Sẵn sàng deploy trên Vercel
      </footer>

      {/* Admin Sync Modal */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Đồng bộ kho Google Drive
              </h3>
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Hệ thống sẽ chỉ quét và cập nhật các file mới thêm, vừa sửa hoặc
              đã xóa trên thư mục Google Drive CLB (tự ngắt an toàn dưới 45 giây
              mỗi lượt để không bao giờ bị timeout trên Vercel).
            </p>

            {status && (
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status.services.supabase
                        ? "bg-emerald-500"
                        : "bg-slate-300"
                    }`}
                  />
                  Supabase DB
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status.services.googleDrive
                        ? "bg-emerald-500"
                        : "bg-slate-300"
                    }`}
                  />
                  Google Drive
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status.services.gemini ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                  Gemini AI
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status.services.jinaClip
                        ? "bg-emerald-500"
                        : "bg-slate-300"
                    }`}
                  />
                  Jina CLIP (tùy chọn)
                </div>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">
                Mã bí mật đồng bộ (SYNC_SECRET)
              </label>
              <input
                type="password"
                value={syncSecret}
                onChange={(e) => setSyncSecret(e.target.value)}
                placeholder="Để trống nếu chưa cài SYNC_SECRET"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {syncError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{syncError}</span>
              </div>
            )}

            {syncResult && (
              <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{syncResult.message}</span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Quét: {syncResult.scanned} · Cập nhật: {syncResult.synced} ·
                  Bỏ qua: {syncResult.skipped} · Thời gian:{" "}
                  {(syncResult.elapsedMs / 1000).toFixed(1)}s
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={handleSyncDrive}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                {syncing ? "Đang đồng bộ..." : "Bắt đầu đồng bộ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
