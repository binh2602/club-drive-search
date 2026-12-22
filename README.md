# ClubDrive AI — Tìm kiếm Google Drive CLB bằng Prompt & Hình ảnh

Web tìm kiếm kho tài liệu nội bộ CLB trên Google Drive siêu tốc (< 1 giây):
- **Tìm bằng Prompt:** Hiểu ngữ nghĩa + từ khóa (Hybrid Search), trả thẳng link Google Drive + đoạn trích (hỗ trợ tối ưu tìm diễn giả trong Google Sheets).
- **Tìm bằng Hình ảnh:** Kéo thả ảnh để tìm các ảnh tương tự trong Google Drive.
- **Tự động đồng bộ (Auto-Sync):** Quét theo lô (batch) tương thích hoàn toàn với **Vercel Free (Hobby)** và có nút đồng bộ thủ công cho Admin.
- **Chạy ngay ở Chế độ Demo:** Deploy lên Vercel là dùng thử được liền ngay cả khi chưa nhập API key!

---

## 1. Deploy nhanh lên Vercel (5 phút — Chạy bản Demo ngay)

1. Đẩy thư mục dự án này lên một repository **GitHub**.
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo GitHub vừa tạo.
3. Bấm **Deploy** (chưa cần nhập biến môi trường vẫn chạy ngay chế độ Demo!).

---

## 2. Kết nối Google Drive thật của CLB (Chế độ Live — 0đ)

### Bước A: Tạo Database Supabase (`pgvector`)
1. Tạo project miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor** → copy toàn bộ nội dung file `supabase/schema.sql` → bấm **Run**.
3. Vào **Project Settings → API** lấy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

### Bước B: Lấy Gemini API Key
1. Vào [aistudio.google.com/apikey](https://aistudio.google.com/apikey) tạo API key miễn phí.
2. Lưu lại vào `GEMINI_API_KEY`.
3. *(Tùy chọn cho tìm ảnh siêu chuẩn)* Tạo key miễn phí tại [jina.ai](https://jina.ai) điền vào `JINA_API_KEY`. Nếu bỏ trống, hệ thống tự dùng Gemini Vision + Embedding.

### Bước C: Kết nối Google Drive API (Service Account)
1. Vào [Google Cloud Console](https://console.cloud.google.com/) → tạo Project → bật **Google Drive API**.
2. Vào **IAM & Admin → Service Accounts** → tạo 1 Service Account → vào tab **Keys → Add Key → JSON**.
3. Mở file JSON lấy `client_email` (`GOOGLE_SERVICE_ACCOUNT_EMAIL`) và `private_key` (`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`).
4. Mở thư mục Google Drive của CLB → bấm **Share** cho email Service Account với quyền **Viewer (Người xem)**.
5. Copy **Folder ID** trên thanh địa chỉ URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`) điền vào `GOOGLE_DRIVE_FOLDER_ID`.

### Bước D: Nhập Environment Variables trên Vercel
Vào **Vercel Project → Settings → Environment Variables**, dán các biến từ `.env.example` rồi **Redeploy**. Sau đó bấm nút **Đồng bộ Drive** trên web để nạp kho tài liệu CLB!
