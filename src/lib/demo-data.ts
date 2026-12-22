import type { FileCategory, SearchResultItem } from "@/types/search";

interface DemoItem extends SearchResultItem {
  keywords: string[];
}

export const DEMO_ITEMS: DemoItem[] = [
  {
    fileId: "demo-sheet-speakers-2025",
    name: "Danh_sach_Dien_gia_CLB_2024_2026.xlsx",
    mimeType: "application/vnd.google-apps.spreadsheet",
    category: "spreadsheet",
    folderPath: "/Ban Đối Ngoại/Diễn giả & Đối tác",
    webViewLink: "https://docs.google.com/spreadsheets/d/demo-speakers",
    modifiedTime: "2026-11-18T09:30:00Z",
    snippet:
      "Sự kiện: TechTalk AI 2025 | Diễn giả: Anh Nguyễn Minh Quân | Chức vụ: AI Tech Lead tại FPT Software | Chủ đề: Ứng dụng RAG & LLM cho sinh viên | Email: quan.nm@example.com | Đánh giá: Rất nhiệt tình, sẵn sàng hỗ trợ CLB.",
    similarity: 0.94,
    keywords: [
      "dien gia",
      "speaker",
      "ai",
      "techtalk",
      "nguyen minh quan",
      "fpt",
      "doi ngoai",
      "lien he",
      "rag",
    ],
  },
  {
    fileId: "demo-doc-techtalk-plan",
    name: "Kế hoạch tổ chức Workshop AI & Career 2025.gdoc",
    mimeType: "application/vnd.google-apps.document",
    category: "document",
    folderPath: "/Sự kiện 2025/TechTalk AI",
    webViewLink: "https://docs.google.com/document/d/demo-techtalk-plan",
    modifiedTime: "2026-10-12T14:20:00Z",
    snippet:
      "Mục tiêu thu hút 300 sinh viên tham dự tại Hội trường A. Timeline chương trình gồm 3 phần: Keynote của anh Nguyễn Minh Quân, Live Demo xây dựng Chatbot, và Q&A hướng nghiệp ngành AI.",
    similarity: 0.91,
    keywords: [
      "ke hoach",
      "workshop",
      "su kien",
      "ai",
      "timeline",
      "hoi truong",
      "techtalk",
      "kich ban",
    ],
  },
  {
    fileId: "demo-sheet-sponsors",
    name: "Tong_hop_Nha_tai_tro_&_Marketing_2025.gsheet",
    mimeType: "application/vnd.google-apps.spreadsheet",
    category: "spreadsheet",
    folderPath: "/Ban Đối Ngoại/Tài trợ",
    webViewLink: "https://docs.google.com/spreadsheets/d/demo-sponsors",
    modifiedTime: "2026-11-02T11:00:00Z",
    snippet:
      "Diễn giả Marketing: Chị Trần Thu Hà (Head of Growth tại BrandX) | Gói tài trợ Bạc: 15.000.000 VNĐ | Quyền lợi: Đặt standee, bài đăng fanpage CLB và chia sẻ 20 phút tại sự kiện.",
    similarity: 0.88,
    keywords: [
      "tai tro",
      "sponsor",
      "marketing",
      "tran thu ha",
      "dien gia",
      "ngan sach",
      "tien",
      "doi ngoai",
    ],
  },
  {
    fileId: "demo-pdf-sop",
    name: "Quy_trinh_To_chuc_Su_kien_CLB_v3.pdf",
    mimeType: "application/pdf",
    category: "pdf",
    folderPath: "/Tài liệu Nội bộ/Quy trình (SOP)",
    webViewLink: "https://drive.google.com/file/d/demo-sop-pdf/view",
    modifiedTime: "2026-09-25T16:45:00Z",
    snippet:
      "Hướng dẫn chuẩn 5 bước tổ chức sự kiện CLB: (1) Xin chủ trương Ban chủ nhiệm, (2) Lập dự trù kinh phí trước 3 tuần, (3) Mời diễn giả & ký xác nhận, (4) Truyền thông đa kênh, (5) Tổng kết & lưu trữ hồ sơ lên Google Drive.",
    similarity: 0.86,
    keywords: [
      "quy trinh",
      "sop",
      "to chuc",
      "su kien",
      "huong dan",
      "noi bo",
      "kinh phi",
    ],
  },
  {
    fileId: "demo-slide-onboarding",
    name: "Slide_Onboarding_Thanh_vien_Gen8.gslides",
    mimeType: "application/vnd.google-apps.presentation",
    category: "presentation",
    folderPath: "/Ban Nhân Sự/Tuyển thành viên Gen 8",
    webViewLink: "https://docs.google.com/presentation/d/demo-onboarding",
    modifiedTime: "2026-12-01T08:15:00Z",
    snippet:
      "Chào mừng các thành viên Gen 8! Giới thiệu cơ cấu 4 ban: Chuyên môn, Truyền thông, Đối ngoại, Nhân sự. Quy tắc đặt tên file chuẩn trên kho Google Drive chung của CLB.",
    similarity: 0.84,
    keywords: [
      "slide",
      "onboarding",
      "gen 8",
      "tuyen thanh vien",
      "nhan su",
      "gioi thieu",
    ],
  },
  {
    fileId: "demo-img-stage-ai",
    name: "IMG_TechTalk_AI_San_khau_Dien_gia.jpg",
    mimeType: "image/jpeg",
    category: "image",
    folderPath: "/Sự kiện 2025/TechTalk AI/Ảnh sự kiện",
    webViewLink: "https://drive.google.com/file/d/demo-img-1/view",
    thumbnailLink:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=80",
    modifiedTime: "2026-10-20T18:00:00Z",
    snippet:
      "Ảnh diễn giả đang thuyết trình trên sân khấu hội trường lớn với màn hình LED xanh tím, phía dưới đông sinh viên theo dõi sự kiện TechTalk AI.",
    similarity: 0.93,
    keywords: [
      "anh",
      "hinh",
      "san khau",
      "dien gia",
      "hoi truong",
      "su kien",
      "techtalk",
      "ai",
    ],
  },
  {
    fileId: "demo-img-team-workshop",
    name: "Workshop_Coding_Nhom_Sinh_vien.jpg",
    mimeType: "image/jpeg",
    category: "image",
    folderPath: "/Sự kiện 2025/Hackathon Mùa Thu/Ảnh",
    webViewLink: "https://drive.google.com/file/d/demo-img-2/view",
    thumbnailLink:
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&q=80",
    modifiedTime: "2026-11-10T15:30:00Z",
    snippet:
      "Ảnh nhóm 4 thành viên CLB ngồi thảo luận quanh laptop trong buổi Hackathon và workshop lập trình nội bộ.",
    similarity: 0.89,
    keywords: [
      "anh",
      "hinh",
      "workshop",
      "hackathon",
      "nhom",
      "laptop",
      "sinh vien",
      "code",
    ],
  },
  {
    fileId: "demo-img-poster-event",
    name: "Poster_Chinh_thuc_Hackathon_2025.png",
    mimeType: "image/png",
    category: "image",
    folderPath: "/Ban Truyền Thông/Ấn phẩm 2025",
    webViewLink: "https://drive.google.com/file/d/demo-img-3/view",
    thumbnailLink:
      "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=600&q=80",
    modifiedTime: "2026-11-05T10:15:00Z",
    snippet:
      "Ảnh chụp không gian sân khấu sự kiện công nghệ và khu vực check-in, tone màu tối hiện đại, ánh đèn xanh.",
    similarity: 0.85,
    keywords: [
      "poster",
      "an pham",
      "truyen thong",
      "hackathon",
      "anh",
      "check in",
      "san khau",
    ],
  },
  {
    fileId: "demo-video-recap",
    name: "Video_Recap_TechTalk_AI_2025_FullHD.mp4",
    mimeType: "video/mp4",
    category: "video",
    folderPath: "/Ban Truyền Thông/Video Recap",
    webViewLink: "https://drive.google.com/file/d/demo-video-recap/view",
    modifiedTime: "2026-10-25T20:00:00Z",
    snippet:
      "Video tổng kết 2 phút sự kiện TechTalk AI 2025 — ghi lại khoảnh khắc check-in, phần chia sẻ của diễn giả và phỏng vấn nhanh sinh viên tham dự.",
    similarity: 0.82,
    keywords: ["video", "recap", "techtalk", "ai", "truyen thong", "tong ket"],
  },
];

function normalizeVN(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export function searchDemoText(
  prompt: string,
  category: FileCategory = "all"
): SearchResultItem[] {
  const q = normalizeVN(prompt).trim();
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);

  const filtered = DEMO_ITEMS.filter(
    (item) => category === "all" || item.category === category
  );

  if (!q) return filtered.slice(0, 6);

  const scored = filtered.map((item) => {
    const haystack = normalizeVN(
      `${item.name} ${item.folderPath} ${item.snippet} ${item.keywords.join(" ")}`
    );
    let hits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) hits += 1;
    }
    const ratio = tokens.length > 0 ? hits / tokens.length : 0;
    const score =
      hits > 0
        ? Math.min(0.98, 0.55 + ratio * 0.42)
        : 0.32 + Math.random() * 0.08;

    return {
      fileId: item.fileId,
      name: item.name,
      mimeType: item.mimeType,
      category: item.category,
      folderPath: item.folderPath,
      webViewLink: item.webViewLink,
      thumbnailLink: item.thumbnailLink,
      modifiedTime: item.modifiedTime,
      snippet: item.snippet,
      similarity: Number(score.toFixed(2)),
    };
  });

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, 6);
}

export function searchDemoImages(fileName?: string): SearchResultItem[] {
  const images = DEMO_ITEMS.filter((item) => item.category === "image");
  const hint = normalizeVN(fileName || "");

  return images
    .map((item, idx) => {
      const bonus =
        hint && normalizeVN(item.name + " " + item.snippet).includes(hint)
          ? 0.05
          : 0;
      return {
        fileId: item.fileId,
        name: item.name,
        mimeType: item.mimeType,
        category: item.category,
        folderPath: item.folderPath,
        webViewLink: item.webViewLink,
        thumbnailLink: item.thumbnailLink,
        modifiedTime: item.modifiedTime,
        snippet: item.snippet,
        similarity: Number(Math.min(0.97, 0.92 - idx * 0.04 + bonus).toFixed(2)),
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
}
