import { JWT } from "google-auth-library";
import type { FileCategory } from "@/types/search";

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  thumbnailLink?: string;
  modifiedTime?: string;
  description?: string;
  parents?: string[];
  folderPath: string;
  category: Exclude<FileCategory, "all">;
}

export function isGoogleDriveConfigured(): boolean {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  return Boolean(
    folderId &&
      email &&
      key &&
      !folderId.includes("your-root") &&
      !email.includes("your-sa@")
  );
}

export async function getDriveAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (!email || !rawKey) {
    throw new Error("Thiếu thông tin Google Service Account");
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");
  const client = new JWT({
    email,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });

  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) {
    throw new Error("Không lấy được Google Drive Access Token");
  }
  return tokenResponse.token;
}

export function classifyMimeType(
  mimeType: string
): Exclude<FileCategory, "all"> {
  if (
    mimeType === "application/vnd.google-apps.document" ||
    mimeType.includes("wordprocessingml") ||
    mimeType === "application/msword" ||
    mimeType === "text/plain" ||
    mimeType === "text/markdown"
  ) {
    return "document";
  }
  if (
    mimeType === "application/vnd.google-apps.spreadsheet" ||
    mimeType.includes("spreadsheetml") ||
    mimeType === "text/csv"
  ) {
    return "spreadsheet";
  }
  if (
    mimeType === "application/vnd.google-apps.presentation" ||
    mimeType.includes("presentationml")
  ) {
    return "presentation";
  }
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  return "other";
}

/**
 * Quét đệ quy thư mục Google Drive của CLB
 */
export async function listDriveFilesRecursive(
  rootFolderId: string,
  accessToken: string,
  maxDepth = 5
): Promise<DriveFileMeta[]> {
  const results: DriveFileMeta[] = [];

  async function walk(folderId: string, currentPath: string, depth: number) {
    if (depth > maxDepth) return;

    let pageToken: string | undefined;
    do {
      const q = `'${folderId}' in parents and trashed = false`;
      const params = new URLSearchParams({
        q,
        fields:
          "nextPageToken, files(id, name, mimeType, webViewLink, thumbnailLink, modifiedTime, description, parents)",
        pageSize: "100",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
      });
      if (pageToken) params.set("pageToken", pageToken);

      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!res.ok) {
        throw new Error(`Google Drive API error: ${await res.text()}`);
      }

      const data = (await res.json()) as {
        nextPageToken?: string;
        files?: Array<{
          id: string;
          name: string;
          mimeType: string;
          webViewLink?: string;
          thumbnailLink?: string;
          modifiedTime?: string;
          description?: string;
          parents?: string[];
        }>;
      };

      for (const file of data.files || []) {
        if (file.mimeType === "application/vnd.google-apps.folder") {
          const nextPath =
            currentPath === "/" ? `/${file.name}` : `${currentPath}/${file.name}`;
          await walk(file.id, nextPath, depth + 1);
        } else {
          results.push({
            id: file.id,
            name: file.name,
            mimeType: file.mimeType,
            webViewLink:
              file.webViewLink ||
              `https://drive.google.com/file/d/${file.id}/view`,
            thumbnailLink: file.thumbnailLink,
            modifiedTime: file.modifiedTime,
            description: file.description,
            parents: file.parents,
            folderPath: currentPath,
            category: classifyMimeType(file.mimeType),
          });
        }
      }

      pageToken = data.nextPageToken;
    } while (pageToken);
  }

  await walk(rootFolderId, "/", 0);
  return results;
}

/**
 * Chuyển CSV từ Google Sheets thành dạng "Cột: Giá trị | ..." để tìm diễn giả cực chính xác
 */
function formatCsvRows(csvText: string): string {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return csvText;

  const parseLine = (line: string) =>
    line.split(",").map((cell) => cell.replace(/^"|"$/g, "").trim());

  const headers = parseLine(lines[0]);
  const formatted: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]);
    const pairs = headers
      .map((h, idx) => (cols[idx] ? `${h || `Cột ${idx + 1}`}: ${cols[idx]}` : ""))
      .filter(Boolean);
    if (pairs.length > 0) {
      formatted.push(pairs.join(" | "));
    }
  }
  return formatted.join("\n");
}

/**
 * Trích xuất nội dung chữ từ Google Docs / Sheets / Slides / Text
 */
export async function extractFileText(
  file: DriveFileMeta,
  accessToken: string
): Promise<string> {
  const header = `Tên file: ${file.name}\nThư mục: ${file.folderPath}${
    file.description ? `\nMô tả: ${file.description}` : ""
  }`;

  try {
    if (
      file.mimeType === "application/vnd.google-apps.document" ||
      file.mimeType === "application/vnd.google-apps.presentation"
    ) {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/plain`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const body = (await res.text()).trim();
        return `${header}\n\n${body}`;
      }
    }

    if (file.mimeType === "application/vnd.google-apps.spreadsheet") {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/csv`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const csv = await res.text();
        return `${header}\n\n${formatCsvRows(csv)}`;
      }
    }

    if (
      file.mimeType === "text/plain" ||
      file.mimeType === "text/markdown" ||
      file.mimeType === "text/csv"
    ) {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const text = await res.text();
        const body = file.mimeType === "text/csv" ? formatCsvRows(text) : text;
        return `${header}\n\n${body}`;
      }
    }
  } catch {
    // Nếu không trích được nội dung, vẫn giữ header (tên file + thư mục)
  }

  return header;
}

/**
 * Tải thumbnail ảnh từ Drive (siêu nhẹ, tránh tràn RAM trên Vercel)
 */
export async function fetchDriveThumbnailBase64(
  thumbnailLink: string
): Promise<{ base64: string; mimeType: string } | null> {
  try {
    const sizedUrl = thumbnailLink.replace(/=s\d+$/, "=s512");
    const res = await fetch(sizedUrl);
    if (!res.ok) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    const mimeType = res.headers.get("content-type") || "image/jpeg";
    return { base64: buffer.toString("base64"), mimeType };
  } catch {
    return null;
  }
}

/**
 * Chia văn bản thành các đoạn (chunks) gọn gàng để tạo Vector
 */
export function chunkText(
  text: string,
  maxChars = 1000,
  overlap = 150
): string[] {
  const clean = text.replace(/\s+\n/g, "\n").trim();
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(start + maxChars, clean.length);
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = end - overlap;
  }
  return chunks;
}
