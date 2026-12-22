import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  getImageEmbedding,
  isGeminiConfigured,
  isJinaConfigured,
} from "@/lib/embeddings";
import { searchDemoImages } from "@/lib/demo-data";
import type {
  FileCategory,
  SearchResponse,
  SearchResultItem,
} from "@/types/search";

export const maxDuration = 30;

interface ImageMatchRow {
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
    const formData = await req.formData();
    const file = formData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn hoặc kéo thả một tệp hình ảnh." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Tệp tải lên phải là hình ảnh (JPG, PNG, WEBP...)." },
        { status: 400 }
      );
    }

    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ảnh quá lớn (tối đa 4.5MB trên Vercel Serverless)." },
        { status: 400 }
      );
    }

    // Chế độ LIVE
    if (isSupabaseConfigured() && (isJinaConfigured() || isGeminiConfigured())) {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");

      const { embedding, caption } = await getImageEmbedding(base64, file.type);
      const supabase = getSupabaseAdmin();

      const { data, error } = await supabase.rpc("match_similar_images", {
        query_embedding: embedding,
        match_count: 12,
      });

      if (error) {
        throw new Error(`Supabase RPC error: ${error.message}`);
      }

      const rows = (data || []) as ImageMatchRow[];
      const results: SearchResultItem[] = rows.map((row) => ({
        fileId: row.file_id,
        name: row.name,
        mimeType: row.mime_type,
        category: "image",
        folderPath: row.folder_path,
        webViewLink: row.web_view_link,
        thumbnailLink: row.thumbnail_link,
        modifiedTime: row.modified_time,
        snippet: row.snippet,
        similarity: Number((row.similarity || 0).toFixed(2)),
      }));

      const payload: SearchResponse = {
        results,
        elapsedMs: Date.now() - startedAt,
        mode: "live",
        caption,
      };
      return NextResponse.json(payload);
    }

    // Chế độ DEMO
    const results = searchDemoImages(file.name);
    const payload: SearchResponse = {
      results,
      elapsedMs: Math.max(35, Date.now() - startedAt),
      mode: "demo",
      caption: `Đang mô phỏng tìm ảnh tương tự cho "${file.name}" (chế độ Demo).`,
    };
    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Đã xảy ra lỗi khi tìm kiếm hình ảnh.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
