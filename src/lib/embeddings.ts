import type { SearchResultItem } from "@/types/search";

const EMBEDDING_DIM = 768;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && !key.includes("your-gemini"));
}

export function isJinaConfigured(): boolean {
  const key = process.env.JINA_API_KEY;
  return Boolean(key && key.trim().length > 10);
}

/**
 * Tạo Text Embedding 768 chiều bằng Gemini Embedding API
 */
export async function getTextEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY");
  }

  const trimmed = text.trim().slice(0, 6000);
  const models = ["gemini-embedding-001", "text-embedding-004"];
  let lastError = "";

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text: trimmed }] },
          outputDimensionality: EMBEDDING_DIM,
        }),
      }
    );

    if (res.ok) {
      const data = (await res.json()) as { embedding?: { values?: number[] } };
      if (data.embedding?.values?.length) {
        return data.embedding.values;
      }
    } else {
      lastError = await res.text();
    }
  }

  throw new Error(`Lỗi tạo Gemini embedding: ${lastError}`);
}

/**
 * Tạo Image Embedding 768 chiều:
 * - Ưu tiên Jina CLIP v2 nếu có JINA_API_KEY (siêu nhanh, chuẩn thị giác)
 * - Dự phòng: dùng Gemini Flash mô tả ảnh chi tiết + Text Embedding (không cần thêm key)
 */
export async function getImageEmbedding(
  base64Data: string,
  mimeType: string
): Promise<{ embedding: number[]; caption: string }> {
  if (isJinaConfigured()) {
    const res = await fetch("https://api.jina.ai/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.JINA_API_KEY}`,
      },
      body: JSON.stringify({
        model: "jina-clip-v2",
        dimensions: EMBEDDING_DIM,
        normalized: true,
        input: [{ image: `data:${mimeType};base64,${base64Data}` }],
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        data?: Array<{ embedding?: number[] }>;
      };
      const vector = data.data?.[0]?.embedding;
      if (vector?.length) {
        return {
          embedding: vector,
          caption: "Đã mã hóa đặc trưng hình ảnh bằng Jina CLIP v2",
        };
      }
    }
  }

  // Fallback: Gemini Vision mô tả ảnh -> Text Embedding
  const caption = await describeImageWithGemini(base64Data, mimeType);
  const embedding = await getTextEmbedding(caption);
  return { embedding, caption };
}

export async function describeImageWithGemini(
  base64Data: string,
  mimeType: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY");
  }

  const models = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash"];
  let lastError = "";

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "Mô tả ngắn gọn, chi tiết bằng tiếng Việt bức ảnh này để phục vụ tìm kiếm ảnh tương tự: chủ thể chính, số người, bối cảnh (sân khấu/poster/slide/họp nhóm), màu sắc chủ đạo và toàn bộ chữ viết nhìn thấy trong ảnh.",
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      return (
        data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
        "Hình ảnh sự kiện câu lạc bộ"
      );
    }
    lastError = await res.text();
  }

  throw new Error(`Lỗi Gemini Vision: ${lastError}`);
}

/**
 * Tóm tắt cực nhanh 2-3 câu từ Top kết quả (chỉ gọi khi người dùng bật AI tóm tắt)
 */
export async function generateQuickSummary(
  prompt: string,
  results: SearchResultItem[]
): Promise<string | null> {
  if (!isGeminiConfigured() || results.length === 0) return null;

  const context = results
    .slice(0, 4)
    .map(
      (r, idx) =>
        `[${idx + 1}] File: ${r.name} (${r.folderPath})\nNội dung: ${r.snippet.slice(0, 450)}`
    )
    .join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY!)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Bạn là trợ lý tra cứu tài liệu nội bộ CLB. Dựa vào các đoạn trích dưới đây, hãy trả lời ngắn gọn tối đa 3 câu bằng tiếng Việt cho câu hỏi: "${prompt}". Nếu có tên diễn giả/liên hệ/ngày tháng thì nêu rõ. Chỉ dùng thông tin có sẵn.\n\n${context}`,
              },
            ],
          },
        ],
      }),
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}
