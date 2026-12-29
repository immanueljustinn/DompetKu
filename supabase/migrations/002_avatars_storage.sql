-- ============================================================================
-- DompetKu — Avatars Storage Bucket & RLS Policies Migration
-- ============================================================================
-- Menambahkan bucket publik 'avatars' untuk foto profil pengguna beserta
-- Row Level Security (RLS) ketat agar setiap pengguna hanya dapat mengunggah,
-- memperbarui, dan menghapus file di dalam folder miliknya ({auth.uid()}/*).
-- ============================================================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  2097152, -- 2 MB (hasil kompresi 256x256 WebP/JPEG di browser biasanya < 100 KB)
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Pembacaan publik untuk menampilkan avatar pengguna
drop policy if exists "avatars_public_select" on storage.objects;
create policy "avatars_public_select"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

-- Upload hanya ke folder milik user sendiri: {auth.uid()}/...
drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Update (upsert) hanya untuk objek di folder milik user sendiri
drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Hapus hanya untuk objek di folder milik user sendiri
drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
