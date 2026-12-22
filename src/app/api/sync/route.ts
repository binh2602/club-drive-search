import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  chunkText,
  extractFileText,
  fetchDriveThumbnailBase64,
  getDriveAccessToken,
  isGoogleDriveConfigured,
  listDriveFilesRecursive,
} from "@/lib/google-drive";
import {
  getImageEmbedding,
  getTextEmbedding,
  isGeminiConfigured,
} from "@/lib/embeddings";
import type { SyncResponse } from "@/types/search";

export const maxDuration = 60;

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.SYNC_SECRET;
  const cronSecret = process.env.CRON_SECRET;
  if (!expected) return true;

  const headerSecret = req.headers.get("x-sync-secret");
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  return (
    headerSecret === expected ||
    bearer === expected ||
    Boolean(cronSecret && bearer === cronSecret)
  );
}

async function runSync(req: NextRequest) {
  const startedAt = Date.now();

  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: "Sai mã bí mật đồng bộ (SYNC_SECRET)." },
      { status: 401 }
    );
  }

  // Nếu chưa cấu hình đủ biến môi trường -> trả về Demo response
  if (
    !isGoogleDriveConfigured() ||
    !isSupabaseConfigured() ||
    !isGeminiConfigured()
  ) {
    const demoResp: SyncResponse = {
      ok: true,
      mode: "demo",
      message:
        "Đang chạy chế độ Demo. Để đồng bộ Google Drive thật, hãy cấu hình GOOGLE_DRIVE_FOLDER_ID, GOOGLE_SERVICE_ACCOUNT_*, SUPABASE_* và GEMINI_API_KEY trong Vercel Environment Variables.",
      scanned: 9,
      synced: 0,
      skipped: 9,
      failed: 0,
      elapsedMs: Date.now() - startedAt,
    };
    return NextResponse.json(demoResp);
  }

  try {
    let batchSize = 4;
    try {
      if (req.method === "POST") {
        const body = (await req.json()) as { batchSize?: number };
        if (body.batchSize && body.batchSize > 0 && body.batchSize <= 25) {
          batchSize = body.batchSize;
        }
      }
    } catch {
      // ignore empty body
    }

    const accessToken = await getDriveAccessToken();
    const rootFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID!;
    const driveFiles = await listDriveFilesRecursive(rootFolderId, accessToken);

    const supabase = getSupabaseAdmin();
    const { data: existingRows } = await supabase
      .from("drive_files")
      .select("id, modified_time");

    const existingMap = new Map<string, string | null>(
      (existingRows || []).map((r: { id: string; modified_time: string | null }) => [
        r.id,
        r.modified_time,
      ])
    );

    // Xóa các file đã bị xóa khỏi Google Drive
    const currentIds = new Set(driveFiles.map((f) => f.id));
    const removedIds = Array.from(existingMap.keys()).filter(
      (id) => !currentIds.has(id)
    );
    if (removedIds.length > 0) {
      await supabase.from("drive_files").delete().in("id", removedIds);
    }

    // Lọc các file mới hoặc vừa được chỉnh sửa
    const toSync = driveFiles.filter((file) => {
      if (!existingMap.has(file.id)) return true;
      const oldTime = existingMap.get(file.id);
      if (!oldTime || !file.modifiedTime) return false;
      return new Date(file.modifiedTime).getTime() > new Date(oldTime).getTime();
    });

    const batch = toSync.slice(0, batchSize);
    let synced = 0;
    let failed = 0;

    const TIME_BUDGET_MS = 42_000;
    for (const file of batch) {
      if (Date.now() - startedAt > TIME_BUDGET_MS) {
        break;
      }
      try {
        let imageEmbedding: number[] | null = null;
        let imageCaption: string | null = null;

        // Nếu là ảnh -> tạo Image Embedding từ thumbnail (nhẹ & nhanh)
        if (file.category === "image" && file.thumbnailLink) {
          const thumb = await fetchDriveThumbnailBase64(file.thumbnailLink);
          if (thumb) {
            const imgResult = await getImageEmbedding(
              thumb.base64,
              thumb.mimeType
            );
            imageEmbedding = imgResult.embedding;
            imageCaption = imgResult.caption;
          }
        }

        // Upsert metadata vào bảng drive_files
        const { error: upsertError } = await supabase.from("drive_files").upsert(
          {
            id: file.id,
            name: file.name,
            mime_type: file.mimeType,
            file_category: file.category,
            folder_path: file.folderPath,
            web_view_link: file.webViewLink,
            thumbnail_link: file.thumbnailLink || null,
            modified_time: file.modifiedTime || null,
            image_caption: imageCaption,
            image_embedding: imageEmbedding,
            synced_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

        if (upsertError) throw upsertError;

        // Trích xuất nội dung chữ + tạo Text Embeddings
        const baseText = await extractFileText(file, accessToken);
        const fullText = imageCaption
          ? `${baseText}\nMô tả ảnh: ${imageCaption}`
          : baseText;
        const chunks = chunkText(fullText, 1000, 150).slice(0, 20);

        // Xóa chunks cũ của file này trước khi chèn mới
        await supabase.from("file_chunks").delete().eq("file_id", file.id);

        const chunkRows = [];
        for (let i = 0; i < chunks.length; i++) {
          const vector = await getTextEmbedding(chunks[i]);
          chunkRows.push({
            file_id: file.id,
            chunk_index: i,
            content: chunks[i],
            embedding: vector,
          });
        }

        if (chunkRows.length > 0) {
          const { error: chunkErr } = await supabase
            .from("file_chunks")
            .insert(chunkRows);
          if (chunkErr) throw chunkErr;
        }

        synced += 1;
      } catch (fileErr) {
        console.error(`Lỗi sync file ${file.name}:`, fileErr);
        failed += 1;
      }
    }

    const remaining = Math.max(0, toSync.length - (synced + failed));
    const resp: SyncResponse = {
      ok: true,
      mode: "live",
      message:
        remaining > 0
          ? `Đã đồng bộ ${synced} file. Còn ${remaining} file chưa xử lý — bấm Đồng bộ thêm 1 lần nữa để hoàn tất.`
          : `Đồng bộ hoàn tất! Đã cập nhật ${synced} file mới/sửa đổi.`,
      scanned: driveFiles.length,
      synced,
      skipped: driveFiles.length - toSync.length,
      failed,
      elapsedMs: Date.now() - startedAt,
    };
    return NextResponse.json(resp);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi không xác định khi đồng bộ.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return runSync(req);
}

export async function POST(req: NextRequest) {
  return runSync(req);
}
