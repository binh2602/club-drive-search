import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClubDrive AI — Tìm kiếm kho tài liệu CLB siêu tốc",
  description:
    "Tìm kiếm tài liệu, diễn giả, và hình ảnh tương tự trên Google Drive CLB chỉ bằng 1 câu prompt hoặc 1 tấm ảnh.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
