import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  generateQuickSummary,
  getTextEmbedding,
  isGeminiConfigured,
} from "@/lib/embeddings";
import { searchDemoText } from "@/lib/demo-data";
import type {
  FileCategory,
  SearchResponse,
  SearchResultItem,
} from "@/types/search";

export const maxDuration = 30;

interface HybridRow {
  file_id: string;
  name: string;
  mime_type: string;
  file_category: Exclude<FileCategory, "all">;
  folder_path: string;
  web_view_link: string;
  thumbnail_link: string | null;
  modified_time: string | null;
  snippet: string;
  similarity: number;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();

  try {
    const body = (await req.json()) as {
      prompt?: string;
      category?: FileCategory;
      includeSummary?: boolean;
    };

    const prompt = (body.prompt || "").trim();
    const category: FileCategory = body.category || "all";
    const includeSummary = Boolean(body.includeSummary);

    if (!prompt) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung cần tìm kiếm." },
        { status: 400 }
      );
    }

    // Chế độ LIVE (đã cấu hình Supabase + Gemini)
    if (isSupabaseConfigured() && isGeminiConfigured()) {
      const embedding = await getTextEmbedding(prompt);
      const supabase = getSupabaseAdmin();

      const { data, error } = await supabase.rpc("match_documents_hybrid", {
        query_text: prompt,
        query_embedding: embedding,
        filter_category: category === "all" ? null : category,
        match_count: 10,
      });

      if (error) {
        throw new Error(`Supabase RPC error: ${error.message}`);
      }

      const rows = (data || []) as HybridRow[];
      const results: SearchResultItem[] = rows.map((row) => ({
        fileId: row.file_id,
        name: row.name,
        mimeType: row.mime_type,
        category: row.file_category,
        folderPath: row.folder_path,
        webViewLink: row.web_view_link,
        thumbnailLink: row.thumbnail_link,
        modifiedTime: row.modified_time,
        snippet: row.snippet,
        similarity: Number((row.similarity || 0).toFixed(2)),
      }));

      const summary = includeSummary
        ? await generateQuickSummary(prompt, results)
        : null;

      const payload: SearchResponse = {
        results,
        elapsedMs: Date.now() - startedAt,
        mode: "live",
        summary,
      };
      return NextResponse.json(payload);
    }

    // Chế độ DEMO (chạy ngay khi chưa điền .env để test & deploy Vercel)
    const demoResults = searchDemoText(prompt, category);
    const demoSummary = includeSummary
      ? demoResults.length > 0
        ? `Tìm thấy ${demoResults.length} tài liệu liên quan nhất. Nổi bật: "${demoResults[0].name}" trong thư mục ${demoResults[0].folderPath}. (Đang ở chế độ Demo — hãy thêm biến môi trường để kết nối Google Drive thật của CLB).`
        : null
      : null;

    const payload: SearchResponse = {
      results: demoResults,
      elapsedMs: Math.max(18, Date.now() - startedAt),
      mode: "demo",
      summary: demoSummary,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Đã xảy ra lỗi khi tìm kiếm.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
