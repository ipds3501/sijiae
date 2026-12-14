-- ============================================================================
-- SIJI AE — RESET TOTAL & SETUP DATABASE FINAL (Supabase PostgreSQL)
-- ============================================================================
-- CARA PAKAI (3 LANGKAH):
-- 1. Jalankan seluruh isi file SQL ini di Supabase Dashboard -> SQL Editor -> Run.
-- 2. Buat akun ADMIN utama di Supabase Dashboard:
--    - Buka menu: Authentication -> Users -> Add user -> Create new user
--    - Email: admin@sijiae.local
--    - Password: (isi password admin pilihan Anda, minimal 6 karakter)
--    - Centang: Auto Confirm User -> klik Create user
--    (Setelah dibuat, di halaman /admin atau Beranda Anda cukup login dengan username: admin)
-- 3. Masuk ke /admin, buka tab "Pengaturan & Sync", lalu klik "Import Data Awal"
--    untuk mengisi seluruh 90+ tautan E-Office.
--
-- AKUN PEGAWAI DEFAULT (Sudah otomatis dibuat oleh SQL ini):
-- - Username : pegawai3501
-- - Password : bps3501
-- (Segera ubah password atau tambah akun pegawai lain lewat /admin -> Tab "Kelola User")
-- ============================================================================

-- 0. RESET BERSIH OBJEK SIJI AE
DROP TABLE IF EXISTS
  public.e_office_links,
  public.e_office_categories,
  public.running_texts,
  public.info_cards,
  public.portal_settings,
  public.portal_users
CASCADE;

DROP FUNCTION IF EXISTS
  public.set_updated_at(),
  public.resolve_admin_email(TEXT),
  public.verify_portal_login(TEXT, TEXT),
  public.admin_list_portal_users(),
  public.admin_upsert_portal_user(UUID, TEXT, TEXT, TEXT, TEXT, BOOLEAN),
  public.admin_delete_portal_user(UUID)
CASCADE;

-- 1. EKSTENSI
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. TABEL KATEGORI E-OFFICE
CREATE TABLE public.e_office_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. TABEL DAFTAR LINK / APLIKASI E-OFFICE
CREATE TABLE public.e_office_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  ikon TEXT DEFAULT '',
  category TEXT NOT NULL,
  team TEXT,
  year INTEGER,
  accent_color TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_e_office_links_cat_active_sort
  ON public.e_office_links (category, is_active, sort_order);

-- 4. TABEL RUNNING TEXT
CREATE TABLE public.running_texts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge TEXT NOT NULL DEFAULT 'INFO',
  content TEXT NOT NULL,
  link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_running_texts_active_sort
  ON public.running_texts (is_active, sort_order);

-- 5. TABEL INFO CARDS (RANTAI HATI & INOVASI BERANDA)
CREATE TABLE public.info_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('quote', 'inovasi')),
  badge TEXT NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  author TEXT,
  date_label TEXT,
  link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_info_cards_active_sort
  ON public.info_cards (is_active, sort_order);

-- 6. TABEL PENGATURAN PORTAL
CREATE TABLE public.portal_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. TABEL USER PORTAL (PEGAWAI & ADMIN)
CREATE TABLE public.portal_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'pegawai' CHECK (role IN ('pegawai', 'admin')),
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. TRIGGER UPDATED_AT
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_e_office_links_updated
  BEFORE UPDATE ON public.e_office_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_running_texts_updated
  BEFORE UPDATE ON public.running_texts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_info_cards_updated
  BEFORE UPDATE ON public.info_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_portal_users_updated
  BEFORE UPDATE ON public.portal_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. ROW LEVEL SECURITY (RLS) & GRANTS
ALTER TABLE public.e_office_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.e_office_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.running_texts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.info_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_users ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.e_office_categories, public.e_office_links, public.running_texts, public.info_cards, public.portal_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.e_office_categories, public.e_office_links, public.running_texts, public.info_cards, public.portal_settings TO authenticated;
-- Catatan: portal_users tidak diberi grant langsung ke anon/authenticated; akses hanya via RPC aman.

-- Policies: Categories
CREATE POLICY "Public read active categories"
  ON public.e_office_categories FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Admin read all categories"
  ON public.e_office_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write categories"
  ON public.e_office_categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies: Links
CREATE POLICY "Public read active links"
  ON public.e_office_links FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Admin read all links"
  ON public.e_office_links FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write links"
  ON public.e_office_links FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies: Running texts
CREATE POLICY "Public read active running texts"
  ON public.running_texts FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Admin read all running texts"
  ON public.running_texts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write running texts"
  ON public.running_texts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies: Info cards
CREATE POLICY "Public read active info cards"
  ON public.info_cards FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Admin read all info cards"
  ON public.info_cards FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write info cards"
  ON public.info_cards FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies: Portal settings
CREATE POLICY "Public read portal settings"
  ON public.portal_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin write portal settings"
  ON public.portal_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 10. FUNGSI RPC AMAN UNTUK LOGIN & MANAJEMEN USER
CREATE OR REPLACE FUNCTION public.resolve_admin_email(p_username TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT;
  v_clean TEXT := lower(trim(COALESCE(p_username, '')));
BEGIN
  IF v_clean = '' THEN
    RETURN NULL;
  END IF;

  SELECT u.email INTO v_email
  FROM auth.users u
  WHERE lower(COALESCE(u.raw_user_meta_data->>'username', '')) = v_clean
     OR lower(split_part(u.email, '@', 1)) = v_clean
  ORDER BY u.created_at ASC
  LIMIT 1;

  RETURN v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_admin_email(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_admin_email(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_portal_login(p_username TEXT, p_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_count INTEGER;
  v_user RECORD;
  v_clean TEXT := lower(split_part(trim(COALESCE(p_username, '')), '@', 1));
BEGIN
  SELECT count(*) INTO v_count FROM public.portal_users;
  IF v_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'has_users', false);
  END IF;

  SELECT id, username, full_name, role, password_hash, is_active
  INTO v_user
  FROM public.portal_users
  WHERE lower(username) = v_clean
  LIMIT 1;

  IF v_user.id IS NOT NULL
     AND v_user.is_active = true
     AND v_user.password_hash = extensions.crypt(COALESCE(p_password, ''), v_user.password_hash) THEN
    RETURN jsonb_build_object(
      'ok', true,
      'has_users', true,
      'username', v_user.username,
      'full_name', v_user.full_name,
      'role', v_user.role
    );
  END IF;

  RETURN jsonb_build_object('ok', false, 'has_users', true);
END;
$$;

REVOKE ALL ON FUNCTION public.verify_portal_login(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_portal_login(TEXT, TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_portal_users()
RETURNS TABLE (
  id UUID,
  username TEXT,
  full_name TEXT,
  role TEXT,
  is_active BOOLEAN,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT u.id, u.username, u.full_name, u.role, u.is_active, u.created_at
  FROM public.portal_users u
  ORDER BY u.created_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_portal_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_portal_users() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_portal_user(
  p_id UUID,
  p_username TEXT,
  p_full_name TEXT,
  p_role TEXT,
  p_password TEXT,
  p_is_active BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user TEXT := lower(split_part(trim(COALESCE(p_username, '')), '@', 1));
  v_role TEXT := CASE WHEN p_role = 'admin' THEN 'admin' ELSE 'pegawai' END;
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_user = '' THEN
    RAISE EXCEPTION 'Username wajib diisi';
  END IF;

  IF p_id IS NULL THEN
    IF length(trim(COALESCE(p_password, ''))) = 0 THEN
      RAISE EXCEPTION 'Password wajib diisi untuk user baru';
    END IF;

    INSERT INTO public.portal_users (username, full_name, role, password_hash, is_active)
    VALUES (
      v_user,
      trim(COALESCE(p_full_name, '')),
      v_role,
      extensions.crypt(p_password, extensions.gen_salt('bf')),
      COALESCE(p_is_active, true)
    )
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.portal_users
    SET username = v_user,
        full_name = trim(COALESCE(p_full_name, '')),
        role = v_role,
        is_active = COALESCE(p_is_active, true),
        password_hash = CASE
          WHEN length(trim(COALESCE(p_password, ''))) > 0
            THEN extensions.crypt(p_password, extensions.gen_salt('bf'))
          ELSE password_hash
        END
    WHERE id = p_id
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_portal_user(UUID, TEXT, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_portal_user(UUID, TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_portal_user(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  DELETE FROM public.portal_users WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_portal_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_portal_user(UUID) TO authenticated;

-- 11. STORAGE BUCKET UNTUK UPLOAD LOGO APLIKASI (app-icons)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'app-icons',
  'app-icons',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read app icons" ON storage.objects;
CREATE POLICY "Public read app icons"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'app-icons');

DROP POLICY IF EXISTS "Admin upload app icons" ON storage.objects;
CREATE POLICY "Admin upload app icons"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'app-icons');

DROP POLICY IF EXISTS "Admin update app icons" ON storage.objects;
CREATE POLICY "Admin update app icons"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'app-icons')
  WITH CHECK (bucket_id = 'app-icons');

DROP POLICY IF EXISTS "Admin delete app icons" ON storage.objects;
CREATE POLICY "Admin delete app icons"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'app-icons');

-- 12. SEED DATA AWAL
INSERT INTO public.portal_settings (key, value)
VALUES ('default_theme', '{"theme": "light"}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.e_office_categories (name, color, sort_order, is_active)
VALUES
  ('Administrasi', '#3b82f6', 1, true),
  ('Teknis & Evaluasi', '#06b6d4', 2, true),
  ('SDM', '#f97316', 3, true),
  ('Kehumasan', '#ec4899', 4, true),
  ('Pelayanan Statistik', '#8b5cf6', 5, true),
  ('Inovasi', '#84cc16', 6, true),
  ('Monitoring', '#10b981', 7, true),
  ('Manajemen Risiko', '#ef4444', 8, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.running_texts (badge, content, is_active, sort_order)
VALUES
  ('PENGUMUMAN', 'Selamat datang di SIJI AE v2.0 — Portal Internal Terintegrasi BPS Kabupaten Pacitan (3501).', true, 1),
  ('E-OFFICE', 'Seluruh tautan E-Office kini dikelola secara dinamis melalui Portal Admin SIJI AE.', true, 2),
  ('AKHLAK', 'Ber-AKHLAK • Bangga Melayani Bangsa • Penyedia Data Statistik Berkualitas untuk Indonesia Maju.', true, 3);

INSERT INTO public.info_cards (type, badge, title, content, author, date_label, link_url, is_active, sort_order)
VALUES
  ('quote', 'RANTAI HATI', NULL, 'Tidak ada sesuatu yang besar tercapai tanpa pengorbanan', 'Rimassatya Pawestri, S.Tr.Stat', '16 September 2026', NULL, true, 1),
  ('inovasi', 'INOVASI', 'LintasPacitan', 'Literasi dan Indikator Strategis Kabupaten Pacitan', NULL, NULL, 'https://literasi-statistik.vercel.app/', true, 2),
  ('quote', 'RANTAI HATI', NULL, 'Nilai seseorang itu ada pada sesuatu yang dia kerjakan dengan baik', 'Fakhry Aliyudin, SST', '30 September 2026', NULL, true, 3),
  ('inovasi', 'INOVASI', 'Sistem PUSAKA', 'Pendataan Usaha Terpadu UMKM Desa Cantik Ploso', NULL, NULL, 'https://s.bps.go.id/pusaka-pacitan', true, 4);

-- Akun Pegawai default (username: pegawai3501 | password: bps3501)
INSERT INTO public.portal_users (username, full_name, role, password_hash, is_active)
VALUES (
  'pegawai3501',
  'Pegawai BPS 3501',
  'pegawai',
  extensions.crypt('bps3501', extensions.gen_salt('bf')),
  true
)
ON CONFLICT (username) DO NOTHING;
