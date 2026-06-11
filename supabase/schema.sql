-- ============================================================
-- NEXA Ops Center v3.0 — Supabase setup
-- Jalankan SELURUH file ini di Supabase Dashboard → SQL Editor.
-- ============================================================

-- 1. Tabel penyimpanan koleksi data (document store per modul).
create table if not exists public.nexa_collections (
  name        text primary key,
  items       jsonb not null default '[]'::jsonb,
  updated_by  text,
  client_id   text,
  updated_at  timestamptz not null default now()
);

-- 2. Row Level Security: hanya user yang sudah login yang boleh akses.
alter table public.nexa_collections enable row level security;

drop policy if exists "nexa_select_authenticated" on public.nexa_collections;
create policy "nexa_select_authenticated"
  on public.nexa_collections for select
  to authenticated using (true);

drop policy if exists "nexa_insert_authenticated" on public.nexa_collections;
create policy "nexa_insert_authenticated"
  on public.nexa_collections for insert
  to authenticated with check (true);

drop policy if exists "nexa_update_authenticated" on public.nexa_collections;
create policy "nexa_update_authenticated"
  on public.nexa_collections for update
  to authenticated using (true) with check (true);

-- Sengaja TIDAK ada policy delete: koleksi tidak boleh dihapus dari client.

-- 3. Realtime: broadcast perubahan ke semua client yang sedang online.
do $$
begin
  alter publication supabase_realtime add table public.nexa_collections;
exception
  when duplicate_object then null;
end $$;

-- ============================================================
-- 4. BUAT USER LOGIN (lakukan manual, bukan SQL):
--    Supabase Dashboard → Authentication → Users → Add user
--    → "Create new user", isi email + password, centang "Auto Confirm User".
--
--    Email default yang dikenali aplikasi (bisa diubah di modul Team):
--      fauzan@nexatechlabs.my.id   → CEO
--      rian@nexatechlabs.my.id     → CTO
--      mirza@nexatechlabs.my.id    → Biz Dev + QA
--      iqbal@nexatechlabs.my.id    → Project Manager
--      syawal@nexatechlabs.my.id   → UI/UX Designer
--      yusuf@nexatechlabs.my.id    → Marketing
--      rangga@nexatechlabs.my.id   → Staff Finance
--
--    User dengan email yang tidak terdaftar di Team Directory tetap bisa
--    login tapi hanya berperan sebagai Guest (akses sangat terbatas).
--
-- 5. Matikan signup publik (wajib untuk app internal):
--    Authentication → Sign In / Up → matikan "Allow new users to sign up".
-- ============================================================
