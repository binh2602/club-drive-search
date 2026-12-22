-- ============================================================
-- ClubDrive AI Search - Supabase PostgreSQL + pgvector Schema
-- Copy toàn bộ file này dán vào Supabase SQL Editor -> Run
-- ============================================================

-- 1. Bật extension pgvector
create extension if not exists vector;

-- 2. Bảng lưu metadata các file trên Google Drive
create table if not exists public.drive_files (
  id text primary key, -- Google Drive File ID
  name text not null,
  mime_type text not null,
  file_category text not null default 'other', -- document | spreadsheet | presentation | pdf | image | video | other
  folder_path text not null default '/',
  web_view_link text not null,
  thumbnail_link text,
  modified_time timestamptz,
  image_caption text,
  image_embedding vector(768),
  synced_at timestamptz not null default now()
);

-- 3. Bảng lưu các đoạn nội dung (chunks) + vector tìm kiếm
create table if not exists public.file_chunks (
  id bigserial primary key,
  file_id text not null references public.drive_files(id) on delete cascade,
  chunk_index integer not null default 0,
  content text not null,
  content_tsv tsvector generated always as (
    to_tsvector('simple', coalesce(content, ''))
  ) stored,
  embedding vector(768),
  created_at timestamptz not null default now()
);

-- 4. Index tối ưu tốc độ tìm kiếm (< 50ms)
create index if not exists idx_file_chunks_file_id
  on public.file_chunks (file_id);

create index if not exists idx_file_chunks_tsv
  on public.file_chunks using gin (content_tsv);

create index if not exists idx_file_chunks_embedding_hnsw
  on public.file_chunks using hnsw (embedding vector_cosine_ops);

create index if not exists idx_drive_files_category
  on public.drive_files (file_category);

create index if not exists idx_drive_files_image_embedding_hnsw
  on public.drive_files using hnsw (image_embedding vector_cosine_ops);

-- 5. Hàm RPC: Tìm kiếm lai (Vector + Full-Text) & gom theo từng file
create or replace function public.match_documents_hybrid(
  query_text text,
  query_embedding vector(768),
  filter_category text default null,
  match_count integer default 10
)
returns table (
  file_id text,
  name text,
  mime_type text,
  file_category text,
  folder_path text,
  web_view_link text,
  thumbnail_link text,
  modified_time timestamptz,
  snippet text,
  similarity double precision
)
language sql
stable
as $$
  with ranked_chunks as (
    select
      f.id as file_id,
      f.name,
      f.mime_type,
      f.file_category,
      f.folder_path,
      f.web_view_link,
      f.thumbnail_link,
      f.modified_time,
      c.content as snippet,
      (
        0.78 * (1 - (c.embedding <=> query_embedding)) +
        0.22 * least(
          1.0,
          ts_rank(c.content_tsv, plainto_tsquery('simple', query_text)) * 2.5
        )
      )::double precision as score
    from public.file_chunks c
    join public.drive_files f on f.id = c.file_id
    where c.embedding is not null
      and (filter_category is null or filter_category = 'all' or f.file_category = filter_category)
  ),
  best_per_file as (
    select distinct on (file_id)
      file_id,
      name,
      mime_type,
      file_category,
      folder_path,
      web_view_link,
      thumbnail_link,
      modified_time,
      snippet,
      score as similarity
    from ranked_chunks
    order by file_id, score desc
  )
  select *
  from best_per_file
  order by similarity desc
  limit match_count;
$$;

-- 6. Hàm RPC: Tìm kiếm ảnh tương tự (Image-to-Image)
create or replace function public.match_similar_images(
  query_embedding vector(768),
  match_count integer default 12
)
returns table (
  file_id text,
  name text,
  mime_type text,
  file_category text,
  folder_path text,
  web_view_link text,
  thumbnail_link text,
  modified_time timestamptz,
  snippet text,
  similarity double precision
)
language sql
stable
as $$
  select
    f.id as file_id,
    f.name,
    f.mime_type,
    f.file_category,
    f.folder_path,
    f.web_view_link,
    f.thumbnail_link,
    f.modified_time,
    coalesce(f.image_caption, 'Hình ảnh trong thư mục ' || f.folder_path) as snippet,
    (1 - (f.image_embedding <=> query_embedding))::double precision as similarity
  from public.drive_files f
  where f.file_category = 'image'
    and f.image_embedding is not null
  order by f.image_embedding <=> query_embedding asc
  limit match_count;
$$;
