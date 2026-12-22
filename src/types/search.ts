export type FileCategory =
  | "all"
  | "document"
  | "spreadsheet"
  | "presentation"
  | "pdf"
  | "image"
  | "video"
  | "other";

export interface SearchResultItem {
  fileId: string;
  name: string;
  mimeType: string;
  category: Exclude<FileCategory, "all">;
  folderPath: string;
  webViewLink: string;
  thumbnailLink?: string | null;
  modifiedTime?: string | null;
  snippet: string;
  similarity: number;
}

export interface SearchResponse {
  results: SearchResultItem[];
  elapsedMs: number;
  mode: "live" | "demo";
  summary?: string | null;
  caption?: string | null;
  totalIndexed?: number;
}

export interface SyncResponse {
  ok: boolean;
  mode: "live" | "demo";
  message: string;
  scanned: number;
  synced: number;
  skipped: number;
  failed: number;
  elapsedMs: number;
}
