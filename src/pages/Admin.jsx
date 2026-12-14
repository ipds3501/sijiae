import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import PortalHeader from '../components/PortalHeader';
import PortalFooter from '../components/PortalFooter';
import { usePortalData } from '../context/PortalDataContext';
import { THEMES, useTheme } from '../context/ThemeContext';
import { useEmployeeAuth } from '../context/EmployeeAuthContext';
import {
  INITIAL_CATEGORIES,
  INITIAL_INFO_CARDS,
  INITIAL_LINKS,
  INITIAL_RUNNING_TEXTS,
} from '../data/seedLinks';
import {
  createEphemeralSupabaseClient,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { resolveIconUrl } from '../utils/imageUrl';
import { uploadAppIcon } from '../utils/iconUpload';
import '../styles/admin.css';

const EMPTY_LINK_FORM = {
  id: null,
  nama: '',
  description: '',
  url: '',
  ikon: '',
  category: 'Administrasi',
  team: '',
  year: '',
  is_active: true,
};

const EMPTY_RT_FORM = {
  id: null,
  badge: 'INFO',
  content: '',
  link_url: '',
  is_active: true,
};

const EMPTY_INFO_FORM = {
  id: null,
  type: 'quote',
  badge: 'RANTAI HATI',
  title: '',
  content: '',
  author: '',
  date_label: '',
  link_url: '',
  is_active: true,
};

const EMPTY_CAT_FORM = {
  id: null,
  name: '',
  color: '#3b82f6',
  is_active: true,
};

const EMPTY_USER_FORM = {
  id: null,
  username: '',
  full_name: '',
  role: 'pegawai',
  password: '',
  is_active: true,
};

export default function Admin() {
  const { categories, links, runningTexts, infoCards, defaultTheme, source, refreshData } =
    usePortalData();
  const { applyDefaultTheme } = useTheme();
  const { adminSession, logoutAdmin } = useEmployeeAuth();
  const [themeDraft, setThemeDraft] = useState(null);
  const activeDefaultTheme = themeDraft ?? defaultTheme ?? 'light';

  const categoryNames = useMemo(
    () => (categories || []).map((c) => c.name),
    [categories]
  );

  const [session, setSession] = useState(adminSession);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured && !adminSession);
  const [loginUsername, setLoginUsername] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);

  const [activeTab, setActiveTab] = useState('links');
  const [filterCat, setFilterCat] = useState('Semua');
  const [searchTerm, setSearchTerm] = useState('');

  const [linkForm, setLinkForm] = useState(EMPTY_LINK_FORM);
  const [rtForm, setRtForm] = useState(EMPTY_RT_FORM);
  const [infoForm, setInfoForm] = useState(EMPTY_INFO_FORM);
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);

  // User Management & My Admin Account state
  const [portalUsers, setPortalUsers] = useState([]);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [myUsernameDraft, setMyUsernameDraft] = useState(null);
  const [myNewPassword, setMyNewPassword] = useState('');

  const currentAdminUsername = useMemo(() => {
    const metaUser = session?.user?.user_metadata?.username;
    if (metaUser) return metaUser;
    const em = session?.user?.email || '';
    return em.includes('@') ? em.split('@')[0] : em;
  }, [session]);

  const activeMyUsername = myUsernameDraft ?? currentAdminUsername;

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadUsersList = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data, error } = await supabase.rpc('admin_list_portal_users');
    if (!error && Array.isArray(data)) {
      setPortalUsers(data);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    supabase.rpc('admin_list_portal_users').then(({ data, error }) => {
      if (!cancelled && !error && Array.isArray(data)) {
        setPortalUsers(data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    const raw = loginUsername.trim();
    if (!raw || !password) {
      showToast('error', 'Masukkan username dan kata sandi.');
      return;
    }

    setBusy(true);
    let loginEmail = raw;
    if (!raw.includes('@')) {
      const { data: resolvedEmail } = await supabase.rpc('resolve_admin_email', {
        p_username: raw,
      });
      loginEmail = resolvedEmail || `${raw.toLowerCase()}@sijiae.local`;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });
    setBusy(false);
    if (error) {
      showToast('error', 'Username atau kata sandi Administrator salah.');
    } else {
      showToast('success', 'Berhasil masuk sebagai Administrator.');
    }
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    setSession(null);
    showToast('success', 'Anda telah keluar dari sesi Administrator.');
  };

  const filteredLinks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (links || []).filter((l) => {
      const catOk = filterCat === 'Semua' || l.category === filterCat;
      const qOk =
        !q ||
        l.nama.toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [links, filterCat, searchTerm]);

  const requireDatabase = () => {
    if (!isSupabaseConfigured || !supabase) {
      showToast('error', 'Koneksi database belum aktif.');
      return false;
    }
    return true;
  };

  const getNextSortOrder = (items) =>
    Math.max(0, ...(items || []).map((i) => Number(i.sort_order) || 0)) + 1;

  const isPersistedUuid = (id) =>
    typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  // === REORDER NAIK / TURUN ===
  const moveOrder = async (tableName, displayedList, index, direction) => {
    if (!requireDatabase()) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= displayedList.length) return;

    const currentItem = displayedList[index];
    const targetItem = displayedList[targetIndex];
    if (!isPersistedUuid(currentItem?.id) || !isPersistedUuid(targetItem?.id)) {
      showToast('error', 'Silakan import data awal terlebih dahulu sebelum mengatur urutan.');
      return;
    }

    const reordered = [...displayedList];
    reordered[index] = targetItem;
    reordered[targetIndex] = currentItem;

    setBusy(true);
    try {
      const orders = reordered.map((item) => Number(item.sort_order) || 0);
      const hasDuplicateOrders = new Set(orders).size !== orders.length;

      if (!hasDuplicateOrders) {
        const orderA = Number(currentItem.sort_order) || 0;
        const orderB = Number(targetItem.sort_order) || 0;
        const [resA, resB] = await Promise.all([
          supabase.from(tableName).update({ sort_order: orderB }).eq('id', currentItem.id),
          supabase.from(tableName).update({ sort_order: orderA }).eq('id', targetItem.id),
        ]);
        if (resA.error) throw resA.error;
        if (resB.error) throw resB.error;
      } else {
        const results = await Promise.all(
          reordered.map((item, idx) =>
            supabase
              .from(tableName)
              .update({ sort_order: idx + 1 })
              .eq('id', item.id)
          )
        );
        const failed = results.find((r) => r.error);
        if (failed?.error) throw failed.error;
      }

      showToast('success', 'Urutan berhasil diperbarui.');
      await refreshData();
    } catch (err) {
      showToast('error', `Gagal mengubah urutan: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  // === TOGGLE MATA (TAMPIL / SEMBUNYIKAN) ===
  const toggleActive = async (tableName, item) => {
    if (!requireDatabase()) return;
    if (!isPersistedUuid(item?.id)) {
      showToast('error', 'Silakan import data awal terlebih dahulu sebelum mengubah visibilitas.');
      return;
    }
    const nextActive = item.is_active === false;
    setBusy(true);
    const { error } = await supabase
      .from(tableName)
      .update({ is_active: nextActive })
      .eq('id', item.id);
    setBusy(false);
    if (error) {
      showToast('error', `Gagal mengubah visibilitas: ${error.message}`);
    } else {
      showToast('success', nextActive ? 'Item ditampilkan.' : 'Item disembunyikan.');
      await refreshData();
    }
  };

  // === UPLOAD LOGO IKON ===
  const handleIconFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingIcon(true);
    try {
      const result = await uploadAppIcon(file, isSupabaseConfigured ? supabase : null);
      setLinkForm((prev) => ({ ...prev, ikon: result.url }));
      showToast('success', 'Logo berhasil diunggah!');
    } catch (err) {
      showToast('error', err.message || 'Gagal mengunggah logo.');
    } finally {
      setUploadingIcon(false);
    }
  };

  // === CRUD E-OFFICE LINKS ===
  const saveLink = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    setBusy(true);
    const isUpdate = isPersistedUuid(linkForm.id);
    const payload = {
      nama: linkForm.nama.trim(),
      description: linkForm.description.trim(),
      url: linkForm.url.trim(),
      ikon: resolveIconUrl(linkForm.ikon),
      category: linkForm.category,
      team: linkForm.team.trim() || null,
      year: linkForm.year ? Number(linkForm.year) : null,
      is_active: Boolean(linkForm.is_active),
    };
    if (!isUpdate) {
      payload.sort_order = getNextSortOrder(links);
    }

    const res = isUpdate
      ? await supabase.from('e_office_links').update(payload).eq('id', linkForm.id)
      : await supabase.from('e_office_links').insert([payload]);

    setBusy(false);
    if (res.error) {
      showToast('error', res.error.message);
    } else {
      showToast('success', isUpdate ? 'Tautan diperbarui!' : 'Tautan disimpan ke database!');
      setLinkForm(EMPTY_LINK_FORM);
      refreshData();
    }
  };

  const deleteLink = async (id) => {
    if (!requireDatabase()) return;
    if (!isPersistedUuid(id)) {
      showToast('error', 'Data ini masih contoh lokal. Klik "Import Data Awal" terlebih dahulu agar tersimpan di database.');
      return;
    }
    if (!window.confirm('Hapus tautan ini?')) return;
    setBusy(true);
    const { error } = await supabase.from('e_office_links').delete().eq('id', id);
    setBusy(false);
    if (error) showToast('error', error.message);
    else {
      showToast('success', 'Tautan dihapus.');
      refreshData();
    }
  };

  // === CRUD RUNNING TEXT ===
  const saveRunningText = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    setBusy(true);
    const isUpdate = isPersistedUuid(rtForm.id);
    const payload = {
      badge: rtForm.badge.trim() || 'INFO',
      content: rtForm.content.trim(),
      link_url: rtForm.link_url.trim() || null,
      is_active: Boolean(rtForm.is_active),
    };
    if (!isUpdate) {
      payload.sort_order = getNextSortOrder(runningTexts);
    }
    const res = isUpdate
      ? await supabase.from('running_texts').update(payload).eq('id', rtForm.id)
      : await supabase.from('running_texts').insert([payload]);
    setBusy(false);
    if (res.error) showToast('error', res.error.message);
    else {
      showToast('success', isUpdate ? 'Running text diperbarui!' : 'Running text disimpan ke database!');
      setRtForm(EMPTY_RT_FORM);
      refreshData();
    }
  };

  const deleteRunningText = async (id) => {
    if (!requireDatabase()) return;
    if (!isPersistedUuid(id)) {
      showToast('error', 'Data ini masih contoh lokal. Klik "Import Data Awal" terlebih dahulu agar tersimpan di database.');
      return;
    }
    if (!window.confirm('Hapus running text ini?')) return;
    setBusy(true);
    const { error } = await supabase.from('running_texts').delete().eq('id', id);
    setBusy(false);
    if (error) showToast('error', error.message);
    else {
      showToast('success', 'Running text dihapus.');
      refreshData();
    }
  };

  // === CRUD INFO CARDS ===
  const saveInfoCard = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    setBusy(true);
    const isUpdate = isPersistedUuid(infoForm.id);
    const payload = {
      type: infoForm.type,
      badge: infoForm.badge.trim() || (infoForm.type === 'inovasi' ? 'INOVASI' : 'RANTAI HATI'),
      title: infoForm.title.trim() || null,
      content: infoForm.content.trim(),
      author: infoForm.author.trim() || null,
      date_label: infoForm.date_label.trim() || null,
      link_url: infoForm.link_url.trim() || null,
      is_active: Boolean(infoForm.is_active),
    };
    if (!isUpdate) {
      payload.sort_order = getNextSortOrder(infoCards);
    }
    const res = isUpdate
      ? await supabase.from('info_cards').update(payload).eq('id', infoForm.id)
      : await supabase.from('info_cards').insert([payload]);
    setBusy(false);
    if (res.error) showToast('error', res.error.message);
    else {
      showToast('success', isUpdate ? 'Info box diperbarui!' : 'Info box disimpan ke database!');
      setInfoForm(EMPTY_INFO_FORM);
      refreshData();
    }
  };

  const deleteInfoCard = async (id) => {
    if (!requireDatabase()) return;
    if (!isPersistedUuid(id)) {
      showToast('error', 'Data ini masih contoh lokal. Klik "Import Data Awal" terlebih dahulu agar tersimpan di database.');
      return;
    }
    if (!window.confirm('Hapus info box ini?')) return;
    setBusy(true);
    const { error } = await supabase.from('info_cards').delete().eq('id', id);
    setBusy(false);
    if (error) showToast('error', error.message);
    else {
      showToast('success', 'Info box dihapus.');
      refreshData();
    }
  };

  // === CRUD KATEGORI ===
  const saveCategory = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    setBusy(true);
    const isUpdate = isPersistedUuid(catForm.id);
    const payload = {
      name: catForm.name.trim(),
      color: catForm.color || '#3b82f6',
      is_active: Boolean(catForm.is_active),
    };
    if (!isUpdate) {
      payload.sort_order = getNextSortOrder(categories);
    }
    const res = isUpdate
      ? await supabase.from('e_office_categories').update(payload).eq('id', catForm.id)
      : await supabase.from('e_office_categories').insert([payload]);
    setBusy(false);
    if (res.error) showToast('error', res.error.message);
    else {
      showToast('success', isUpdate ? 'Kategori diperbarui!' : 'Kategori disimpan ke database!');
      setCatForm(EMPTY_CAT_FORM);
      refreshData();
    }
  };

  const deleteCategory = async (id) => {
    if (!requireDatabase()) return;
    if (!isPersistedUuid(id)) {
      showToast('error', 'Data ini masih contoh lokal. Klik "Import Data Awal" terlebih dahulu agar tersimpan di database.');
      return;
    }
    if (!window.confirm('Hapus kategori ini?')) return;
    setBusy(true);
    const { error } = await supabase.from('e_office_categories').delete().eq('id', id);
    setBusy(false);
    if (error) showToast('error', error.message);
    else {
      showToast('success', 'Kategori dihapus.');
      refreshData();
    }
  };

  // === KELOLA USER & AKUN ADMIN ===
  const saveMyAdminAccount = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    const cleanUser = activeMyUsername.trim().split('@')[0].toLowerCase();
    if (!cleanUser) {
      showToast('error', 'Username admin tidak boleh kosong.');
      return;
    }
    if (myNewPassword && myNewPassword.length < 6) {
      showToast('error', 'Password baru minimal 6 karakter.');
      return;
    }

    setBusy(true);
    const updatePayload = {
      data: { username: cleanUser },
    };
    if (myNewPassword) {
      updatePayload.password = myNewPassword;
    }
    const { data, error } = await supabase.auth.updateUser(updatePayload);
    setBusy(false);
    if (error) {
      showToast('error', `Gagal memperbarui akun: ${error.message}`);
    } else {
      if (data?.user) {
        setSession((prev) => (prev ? { ...prev, user: data.user } : prev));
      }
      setMyUsernameDraft(null);
      setMyNewPassword('');
      showToast('success', 'Username & kata sandi admin berhasil diperbarui!');
    }
  };

  const savePortalUser = async (e) => {
    e.preventDefault();
    if (!requireDatabase()) return;
    const cleanUser = userForm.username.trim().split('@')[0].toLowerCase();
    if (!cleanUser) {
      showToast('error', 'Username wajib diisi.');
      return;
    }
    if (!userForm.id && !userForm.password.trim()) {
      showToast('error', 'Kata sandi wajib diisi untuk user baru.');
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.rpc('admin_upsert_portal_user', {
        p_id: userForm.id,
        p_username: cleanUser,
        p_full_name: userForm.full_name.trim(),
        p_role: userForm.role,
        p_password: userForm.password,
        p_is_active: Boolean(userForm.is_active),
      });
      if (error) throw error;

      // Jika menambah user baru bertipe admin, daftarkan juga akun Auth agar bisa login ke /admin
      let extraNote = '';
      if (!userForm.id && userForm.role === 'admin') {
        if (userForm.password.length < 6) {
          extraNote = ' (Catatan: password admin Auth butuh min. 6 karakter)';
        } else {
          const ephemeral = createEphemeralSupabaseClient();
          if (ephemeral) {
            const { error: signUpErr } = await ephemeral.auth.signUp({
              email: `${cleanUser}@sijiae.local`,
              password: userForm.password,
              options: {
                data: {
                  username: cleanUser,
                  full_name: userForm.full_name.trim(),
                  role: 'admin',
                },
              },
            });
            if (signUpErr) {
              extraNote = ` (Info Auth: ${signUpErr.message})`;
            }
          }
        }
      }

      showToast(
        'success',
        `${userForm.id ? 'Data user diperbarui!' : 'User baru ditambahkan!'}${extraNote}`
      );
      setUserForm(EMPTY_USER_FORM);
      await loadUsersList();
    } catch (err) {
      showToast('error', `Gagal menyimpan user: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const deletePortalUser = async (id) => {
    if (!requireDatabase()) return;
    if (!window.confirm('Hapus user ini?')) return;
    setBusy(true);
    const { error } = await supabase.rpc('admin_delete_portal_user', { p_id: id });
    setBusy(false);
    if (error) {
      showToast('error', error.message);
    } else {
      showToast('success', 'User dihapus.');
      loadUsersList();
    }
  };

  const saveDefaultTheme = async () => {
    if (!requireDatabase()) return;
    setBusy(true);
    const { error } = await supabase
      .from('portal_settings')
      .upsert(
        { key: 'default_theme', value: { theme: activeDefaultTheme } },
        { onConflict: 'key' }
      );
    setBusy(false);
    if (error) {
      showToast('error', `Gagal menyimpan tema default: ${error.message}`);
    } else {
      applyDefaultTheme(activeDefaultTheme, true);
      setThemeDraft(null);
      showToast('success', `Tema default portal diubah ke "${activeDefaultTheme}".`);
      refreshData();
    }
  };

  // === SEED INITIAL DATA TO DATABASE ===
  const seedInitialData = async () => {
    if (!requireDatabase()) return;
    setBusy(true);
    try {
      const catRows = INITIAL_CATEGORIES.map((c) => ({
        name: c.name,
        color: c.color,
        sort_order: c.sort_order,
        is_active: true,
      }));
      await supabase
        .from('e_office_categories')
        .upsert(catRows, { onConflict: 'name' });

      const linkRows = INITIAL_LINKS.map((l) => ({
        nama: l.nama,
        description: l.description,
        url: l.url,
        ikon: l.ikon,
        category: l.category,
        team: l.team,
        year: l.year,
        accent_color: l.accent_color,
        is_active: true,
        sort_order: l.sort_order,
      }));
      const { error: linkErr } = await supabase.from('e_office_links').insert(linkRows);
      if (linkErr) throw linkErr;

      const rtRows = INITIAL_RUNNING_TEXTS.map((r) => ({
        badge: r.badge,
        content: r.content,
        link_url: r.link_url || null,
        is_active: true,
        sort_order: r.sort_order,
      }));
      await supabase.from('running_texts').insert(rtRows);

      const icRows = INITIAL_INFO_CARDS.map((c) => ({
        type: c.type,
        badge: c.badge,
        title: c.title,
        content: c.content,
        author: c.author,
        date_label: c.date_label,
        link_url: c.link_url,
        is_active: true,
        sort_order: c.sort_order,
      }));
      await supabase.from('info_cards').insert(icRows);

      showToast('success', `Berhasil mengimpor ${linkRows.length} tautan E-Office ke database!`);
      refreshData();
    } catch (err) {
      showToast('error', `Gagal import: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-page">
      <PortalHeader />

      <main className="admin-main">
        <div className="admin-header-bar">
          <div>
            <h1 className="admin-title">Panel Admin SIJI AE</h1>
            <p className="admin-subtitle">
              Kelola daftar tautan E-Office, Running Text, Spotlight Beranda, tema, dan akun pengguna.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="admin-status-badge">
              <span className={`admin-status-dot ${isSupabaseConfigured ? 'ok' : 'warn'}`} />
              <span>
                {isSupabaseConfigured
                  ? source === 'supabase'
                    ? 'Database Terhubung'
                    : 'Database Siap (Data Kosong)'
                  : 'Mode Offline'}
              </span>
            </span>

            {session && (
              <button type="button" className="admin-btn-ghost" onClick={handleSignOut}>
                <LogOut size={15} />
                <span>Keluar Admin</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className="admin-alert"
            style={{
              borderColor: feedback.type === 'error' ? '#ef4444' : '#10b981',
              background:
                feedback.type === 'error' ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
            }}
          >
            {feedback.text}
          </div>
        )}

        {authLoading ? (
          <div className="admin-card">Memeriksa sesi administrator...</div>
        ) : !isSupabaseConfigured ? (
          <div className="admin-card admin-auth-box">
            <h2 className="admin-card-title">Database Belum Terhubung</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
              Koneksi database belum dikonfigurasi. Hubungi pengelola sistem untuk mengaktifkan
              layanan autentikasi dan penyimpanan data.
            </p>
          </div>
        ) : !session ? (
          <div className="admin-card admin-auth-box anim-scale-in">
            <h2 className="admin-card-title">Login Administrator</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 0 }}>
              Masuk cukup menggunakan username awal (tanpa @email) dan kata sandi Administrator.
            </p>
            <form className="admin-form-grid" onSubmit={handleSignIn}>
              <div className="admin-field">
                <label>Username</label>
                <input
                  type="text"
                  className="admin-input"
                  required
                  placeholder="Contoh: admin"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                />
              </div>
              <div className="admin-field">
                <label>Kata Sandi</label>
                <input
                  type="password"
                  className="admin-input"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="admin-btn-primary" disabled={busy}>
                {busy ? 'Memproses...' : 'Masuk Panel Admin'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {source === 'supabase-empty' && (
              <div
                className="admin-alert"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <span>
                  Daftar E-Office di database masih kosong (saat ini menampilkan contoh lokal).
                  Import data awal agar seluruh tautan bisa langsung diedit, diatur urutannya, atau
                  dihapus.
                </span>
                <button
                  type="button"
                  className="admin-btn-primary"
                  disabled={busy}
                  onClick={seedInitialData}
                >
                  <UploadCloud size={15} />
                  <span>Import Data Awal Sekarang</span>
                </button>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="admin-tabs">
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'links' ? 'active' : ''}`}
                onClick={() => setActiveTab('links')}
              >
                <LayoutGrid size={16} />
                <span>Daftar E-Office ({links.length})</span>
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
                onClick={() => setActiveTab('categories')}
              >
                <FolderPlus size={16} />
                <span>Kategori ({categories.length})</span>
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'running' ? 'active' : ''}`}
                onClick={() => setActiveTab('running')}
              >
                <Megaphone size={16} />
                <span>Running Text ({runningTexts.length})</span>
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'info' ? 'active' : ''}`}
                onClick={() => setActiveTab('info')}
              >
                <Sparkles size={16} />
                <span>Info Box Beranda ({infoCards.length})</span>
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
                onClick={() => setActiveTab('users')}
              >
                <Users size={16} />
                <span>Kelola User ({portalUsers.length})</span>
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'sync' ? 'active' : ''}`}
                onClick={() => setActiveTab('sync')}
              >
                <Database size={16} />
                <span>Pengaturan &amp; Sync</span>
              </button>
            </div>

            {/* TAB 1: E-OFFICE LINKS */}
            {activeTab === 'links' && (
              <div className="admin-grid-layout">
                <div className="admin-card">
                  <h2 className="admin-card-title">
                    <span>{linkForm.id ? 'Edit Tautan E-Office' : 'Tambah Tautan Baru'}</span>
                    {linkForm.id && (
                      <button
                        type="button"
                        className="admin-btn-ghost"
                        onClick={() => setLinkForm(EMPTY_LINK_FORM)}
                      >
                        Batal
                      </button>
                    )}
                  </h2>

                  <form className="admin-form-grid" onSubmit={saveLink}>
                    <div className="admin-field">
                      <label>Nama Aplikasi / Tautan *</label>
                      <input
                        type="text"
                        className="admin-input"
                        required
                        placeholder="Contoh: SIMPEG / SAKTI"
                        value={linkForm.nama}
                        onChange={(e) => setLinkForm({ ...linkForm, nama: e.target.value })}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Kategori *</label>
                      <select
                        className="admin-select"
                        value={linkForm.category}
                        onChange={(e) => setLinkForm({ ...linkForm, category: e.target.value })}
                      >
                        {categoryNames.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-field">
                      <label>URL Tujuan *</label>
                      <input
                        type="url"
                        className="admin-input"
                        required
                        placeholder="https://..."
                        value={linkForm.url}
                        onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Logo / Ikon Aplikasi (Opsional)</label>
                      <div className="admin-icon-upload-bar">
                        <div className="admin-icon-preview-box">
                          {resolveIconUrl(linkForm.ikon) ? (
                            <>
                              <img
                                src={resolveIconUrl(linkForm.ikon)}
                                alt="Preview ikon"
                                className="admin-icon-preview-lg"
                                referrerPolicy="no-referrer"
                              />
                              <button
                                type="button"
                                className="admin-icon-clear-btn"
                                onClick={() => setLinkForm((prev) => ({ ...prev, ikon: '' }))}
                                title="Hapus ikon"
                                aria-label="Hapus ikon"
                              >
                                <X size={12} />
                              </button>
                            </>
                          ) : (
                            <ImagePlus size={20} style={{ opacity: 0.45 }} />
                          )}
                        </div>

                        <label
                          className={`admin-upload-btn ${uploadingIcon || busy ? 'is-disabled' : ''}`}
                        >
                          <ImagePlus size={15} />
                          <span>{uploadingIcon ? 'Mengunggah...' : 'Upload Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={uploadingIcon || busy}
                            onChange={handleIconFileChange}
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        className="admin-input"
                        style={{ marginTop: '0.55rem' }}
                        placeholder="Atau tempel link gambar / Google Drive..."
                        value={linkForm.ikon}
                        onChange={(e) => setLinkForm({ ...linkForm, ikon: e.target.value })}
                      />
                      <span className="admin-field-hint">
                        Upload PNG/JPG/WebP/SVG (maks 5 MB) atau tempel link gambar.
                      </span>
                    </div>

                    <div className="admin-field">
                      <label>Deskripsi Singkat</label>
                      <textarea
                        rows={2}
                        className="admin-textarea"
                        placeholder="Penjelasan singkat fungsi aplikasi..."
                        value={linkForm.description}
                        onChange={(e) => setLinkForm({ ...linkForm, description: e.target.value })}
                      />
                    </div>

                    <div className="admin-row-2">
                      <div className="admin-field">
                        <label>Tim (Untuk Monitoring)</label>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Contoh: Tim Umum"
                          value={linkForm.team}
                          onChange={(e) => setLinkForm({ ...linkForm, team: e.target.value })}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Tahun (Untuk MR)</label>
                        <input
                          type="number"
                          className="admin-input"
                          placeholder="2026"
                          value={linkForm.year}
                          onChange={(e) => setLinkForm({ ...linkForm, year: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="admin-field">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={linkForm.is_active}
                          onChange={(e) =>
                            setLinkForm({ ...linkForm, is_active: e.target.checked })
                          }
                        />
                        <span>Tampilkan (Aktif)</span>
                      </label>
                    </div>

                    <button type="submit" className="admin-btn-primary" disabled={busy}>
                      {linkForm.id ? <Save size={16} /> : <Plus size={16} />}
                      <span>{linkForm.id ? 'Simpan Perubahan' : 'Tambah Tautan'}</span>
                    </button>
                  </form>
                </div>

                <div className="admin-card">
                  <div className="admin-list-toolbar">
                    <input
                      type="text"
                      className="admin-input"
                      style={{ flex: 1, minWidth: '180px' }}
                      placeholder="Cari tautan..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select
                      className="admin-select"
                      style={{ width: 'auto', minWidth: '170px' }}
                      value={filterCat}
                      onChange={(e) => setFilterCat(e.target.value)}
                    >
                      <option value="Semua">Semua Kategori</option>
                      {categoryNames.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-item-list">
                    {filteredLinks.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`admin-item-row ${item.is_active === false ? 'is-hidden' : ''}`}
                      >
                        <div className="admin-item-info">
                          <div className="admin-item-title">
                            {item.nama} {item.is_active === false && '(Tersembunyi)'}
                          </div>
                          <div className="admin-item-meta">
                            {item.category}
                            {item.team ? ` • ${item.team}` : ''}
                            {item.year ? ` • ${item.year}` : ''} — {item.url}
                          </div>
                        </div>
                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className={`admin-eye-btn ${item.is_active === false ? 'is-off' : ''}`}
                            disabled={busy}
                            onClick={() => toggleActive('e_office_links', item)}
                            title={item.is_active === false ? 'Tampilkan aplikasi' : 'Sembunyikan aplikasi'}
                            aria-label={item.is_active === false ? 'Tampilkan aplikasi' : 'Sembunyikan aplikasi'}
                          >
                            {item.is_active === false ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <div className="admin-order-group">
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveOrder('e_office_links', filteredLinks, idx, -1)}
                              title="Naikkan urutan"
                              aria-label="Naikkan urutan"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === filteredLinks.length - 1 || busy}
                              onClick={() => moveOrder('e_office_links', filteredLinks, idx, 1)}
                              title="Turunkan urutan"
                              aria-label="Turunkan urutan"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="admin-btn-ghost"
                            onClick={() =>
                              setLinkForm({
                                id: item.id,
                                nama: item.nama || '',
                                description: item.description || '',
                                url: item.url || '',
                                ikon: item.ikon || '',
                                category: item.category || 'Administrasi',
                                team: item.team || '',
                                year: item.year || '',
                                is_active: item.is_active !== false,
                              })
                            }
                            title="Edit"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() => deleteLink(item.id)}
                            title="Hapus"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: KATEGORI */}
            {activeTab === 'categories' && (
              <div className="admin-grid-layout">
                <div className="admin-card">
                  <h2 className="admin-card-title">
                    <span>{catForm.id ? 'Edit Kategori' : 'Tambah Kategori Baru'}</span>
                    {catForm.id && (
                      <button
                        type="button"
                        className="admin-btn-ghost"
                        onClick={() => setCatForm(EMPTY_CAT_FORM)}
                      >
                        Batal
                      </button>
                    )}
                  </h2>

                  <form className="admin-form-grid" onSubmit={saveCategory}>
                    <div className="admin-field">
                      <label>Nama Kategori *</label>
                      <input
                        type="text"
                        required
                        className="admin-input"
                        placeholder="Contoh: Keuangan / Umum"
                        value={catForm.name}
                        onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Warna Aksen</label>
                      <input
                        type="color"
                        className="admin-input"
                        style={{ height: '42px', padding: '0.25rem' }}
                        value={catForm.color}
                        onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
                      />
                    </div>

                    <div className="admin-field">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={catForm.is_active}
                          onChange={(e) =>
                            setCatForm({ ...catForm, is_active: e.target.checked })
                          }
                        />
                        <span>Aktif</span>
                      </label>
                    </div>

                    <button type="submit" className="admin-btn-primary" disabled={busy}>
                      {catForm.id ? <Save size={16} /> : <Plus size={16} />}
                      <span>{catForm.id ? 'Simpan Perubahan' : 'Tambah Kategori'}</span>
                    </button>
                  </form>
                </div>

                <div className="admin-card">
                  <h2 className="admin-card-title">Daftar Kategori E-Office</h2>
                  <div className="admin-item-list">
                    {categories.map((cat, idx) => (
                      <div
                        key={cat.id || cat.name}
                        className={`admin-item-row ${cat.is_active === false ? 'is-hidden' : ''}`}
                      >
                        <div className="admin-item-info" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              background: cat.color || '#3b82f6',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div className="admin-item-title">
                              {cat.name} {cat.is_active === false && '(Tersembunyi)'}
                            </div>
                            <div className="admin-item-meta">Posisi #{idx + 1}</div>
                          </div>
                        </div>
                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className={`admin-eye-btn ${cat.is_active === false ? 'is-off' : ''}`}
                            disabled={busy}
                            onClick={() => toggleActive('e_office_categories', cat)}
                            title={cat.is_active === false ? 'Tampilkan kategori' : 'Sembunyikan kategori'}
                            aria-label={cat.is_active === false ? 'Tampilkan kategori' : 'Sembunyikan kategori'}
                          >
                            {cat.is_active === false ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <div className="admin-order-group">
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveOrder('e_office_categories', categories, idx, -1)}
                              title="Naikkan urutan"
                              aria-label="Naikkan urutan"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === categories.length - 1 || busy}
                              onClick={() => moveOrder('e_office_categories', categories, idx, 1)}
                              title="Turunkan urutan"
                              aria-label="Turunkan urutan"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="admin-btn-ghost"
                            onClick={() =>
                              setCatForm({
                                id: cat.id,
                                name: cat.name || '',
                                color: cat.color || '#3b82f6',
                                is_active: cat.is_active !== false,
                              })
                            }
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() => deleteCategory(cat.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: RUNNING TEXT */}
            {activeTab === 'running' && (
              <div className="admin-grid-layout">
                <div className="admin-card">
                  <h2 className="admin-card-title">
                    <span>{rtForm.id ? 'Edit Running Text' : 'Tambah Running Text'}</span>
                    {rtForm.id && (
                      <button
                        type="button"
                        className="admin-btn-ghost"
                        onClick={() => setRtForm(EMPTY_RT_FORM)}
                      >
                        Batal
                      </button>
                    )}
                  </h2>

                  <form className="admin-form-grid" onSubmit={saveRunningText}>
                    <div className="admin-field">
                      <label>Label Badge</label>
                      <input
                        type="text"
                        className="admin-input"
                        placeholder="PENGUMUMAN / INFO / DEADLINE"
                        value={rtForm.badge}
                        onChange={(e) => setRtForm({ ...rtForm, badge: e.target.value })}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Isi Teks Berjalan *</label>
                      <textarea
                        rows={3}
                        required
                        className="admin-textarea"
                        placeholder="Tulis pengumuman yang akan tampil di running text..."
                        value={rtForm.content}
                        onChange={(e) => setRtForm({ ...rtForm, content: e.target.value })}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Link Tautan (Opsional)</label>
                      <input
                        type="url"
                        className="admin-input"
                        placeholder="https://..."
                        value={rtForm.link_url}
                        onChange={(e) => setRtForm({ ...rtForm, link_url: e.target.value })}
                      />
                    </div>
                    <div className="admin-field">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={rtForm.is_active}
                          onChange={(e) => setRtForm({ ...rtForm, is_active: e.target.checked })}
                        />
                        <span>Aktif</span>
                      </label>
                    </div>
                    <button type="submit" className="admin-btn-primary" disabled={busy}>
                      <Save size={16} />
                      <span>{rtForm.id ? 'Simpan Perubahan' : 'Tambah Running Text'}</span>
                    </button>
                  </form>
                </div>

                <div className="admin-card">
                  <h2 className="admin-card-title">Daftar Running Text</h2>
                  <div className="admin-item-list">
                    {runningTexts.map((rt, idx) => (
                      <div
                        key={rt.id}
                        className={`admin-item-row ${rt.is_active === false ? 'is-hidden' : ''}`}
                      >
                        <div className="admin-item-info">
                          <div className="admin-item-title">
                            [{rt.badge}] {rt.content}
                          </div>
                          <div className="admin-item-meta">
                            {rt.is_active !== false ? 'Aktif' : 'Tersembunyi'}
                            {rt.link_url ? ` • ${rt.link_url}` : ''}
                          </div>
                        </div>
                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className={`admin-eye-btn ${rt.is_active === false ? 'is-off' : ''}`}
                            disabled={busy}
                            onClick={() => toggleActive('running_texts', rt)}
                            title={rt.is_active === false ? 'Tampilkan running text' : 'Sembunyikan running text'}
                            aria-label={rt.is_active === false ? 'Tampilkan running text' : 'Sembunyikan running text'}
                          >
                            {rt.is_active === false ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <div className="admin-order-group">
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveOrder('running_texts', runningTexts, idx, -1)}
                              title="Naikkan urutan"
                              aria-label="Naikkan urutan"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === runningTexts.length - 1 || busy}
                              onClick={() => moveOrder('running_texts', runningTexts, idx, 1)}
                              title="Turunkan urutan"
                              aria-label="Turunkan urutan"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="admin-btn-ghost"
                            onClick={() =>
                              setRtForm({
                                id: rt.id,
                                badge: rt.badge || 'INFO',
                                content: rt.content || '',
                                link_url: rt.link_url || '',
                                is_active: rt.is_active !== false,
                              })
                            }
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() => deleteRunningText(rt.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: INFO BOX BERANDA */}
            {activeTab === 'info' && (
              <div className="admin-grid-layout">
                <div className="admin-card">
                  <h2 className="admin-card-title">
                    <span>{infoForm.id ? 'Edit Info Box' : 'Tambah Info Box Beranda'}</span>
                    {infoForm.id && (
                      <button
                        type="button"
                        className="admin-btn-ghost"
                        onClick={() => setInfoForm(EMPTY_INFO_FORM)}
                      >
                        Batal
                      </button>
                    )}
                  </h2>

                  <form className="admin-form-grid" onSubmit={saveInfoCard}>
                    <div className="admin-row-2">
                      <div className="admin-field">
                        <label>Tipe Kartu</label>
                        <select
                          className="admin-select"
                          value={infoForm.type}
                          onChange={(e) => setInfoForm({ ...infoForm, type: e.target.value })}
                        >
                          <option value="quote">Kutipan (Rantai Hati)</option>
                          <option value="inovasi">Spotlight Inovasi</option>
                        </select>
                      </div>
                      <div className="admin-field">
                        <label>Badge</label>
                        <input
                          type="text"
                          className="admin-input"
                          value={infoForm.badge}
                          onChange={(e) => setInfoForm({ ...infoForm, badge: e.target.value })}
                        />
                      </div>
                    </div>

                    {infoForm.type === 'inovasi' && (
                      <div className="admin-field">
                        <label>Judul Inovasi</label>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Contoh: LintasPacitan"
                          value={infoForm.title}
                          onChange={(e) => setInfoForm({ ...infoForm, title: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="admin-field">
                      <label>Isi Kutipan / Deskripsi *</label>
                      <textarea
                        rows={3}
                        required
                        className="admin-textarea"
                        value={infoForm.content}
                        onChange={(e) => setInfoForm({ ...infoForm, content: e.target.value })}
                      />
                    </div>

                    {infoForm.type === 'quote' ? (
                      <div className="admin-row-2">
                        <div className="admin-field">
                          <label>Penulis / Pegawai</label>
                          <input
                            type="text"
                            className="admin-input"
                            value={infoForm.author}
                            onChange={(e) => setInfoForm({ ...infoForm, author: e.target.value })}
                          />
                        </div>
                        <div className="admin-field">
                          <label>Tanggal</label>
                          <input
                            type="text"
                            className="admin-input"
                            placeholder="16 September 2026"
                            value={infoForm.date_label}
                            onChange={(e) =>
                              setInfoForm({ ...infoForm, date_label: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="admin-field">
                        <label>Link Inovasi</label>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="https://..."
                          value={infoForm.link_url}
                          onChange={(e) => setInfoForm({ ...infoForm, link_url: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="admin-field">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={infoForm.is_active}
                          onChange={(e) =>
                            setInfoForm({ ...infoForm, is_active: e.target.checked })
                          }
                        />
                        <span>Aktif</span>
                      </label>
                    </div>

                    <button type="submit" className="admin-btn-primary" disabled={busy}>
                      <Save size={16} />
                      <span>{infoForm.id ? 'Simpan Perubahan' : 'Tambah Info Box'}</span>
                    </button>
                  </form>
                </div>

                <div className="admin-card">
                  <h2 className="admin-card-title">Daftar Spotlight Beranda</h2>
                  <div className="admin-item-list">
                    {infoCards.map((c, idx) => (
                      <div
                        key={c.id}
                        className={`admin-item-row ${c.is_active === false ? 'is-hidden' : ''}`}
                      >
                        <div className="admin-item-info">
                          <div className="admin-item-title">
                            [{c.badge}] {c.title || c.content}
                          </div>
                          <div className="admin-item-meta">
                            {c.author ? `${c.author} • ` : ''}
                            {c.content}
                          </div>
                        </div>
                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className={`admin-eye-btn ${c.is_active === false ? 'is-off' : ''}`}
                            disabled={busy}
                            onClick={() => toggleActive('info_cards', c)}
                            title={c.is_active === false ? 'Tampilkan info box' : 'Sembunyikan info box'}
                            aria-label={c.is_active === false ? 'Tampilkan info box' : 'Sembunyikan info box'}
                          >
                            {c.is_active === false ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <div className="admin-order-group">
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveOrder('info_cards', infoCards, idx, -1)}
                              title="Naikkan urutan"
                              aria-label="Naikkan urutan"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="admin-order-btn"
                              disabled={idx === infoCards.length - 1 || busy}
                              onClick={() => moveOrder('info_cards', infoCards, idx, 1)}
                              title="Turunkan urutan"
                              aria-label="Turunkan urutan"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="admin-btn-ghost"
                            onClick={() =>
                              setInfoForm({
                                id: c.id,
                                type: c.type || 'quote',
                                badge: c.badge || 'RANTAI HATI',
                                title: c.title || '',
                                content: c.content || '',
                                author: c.author || '',
                                date_label: c.date_label || '',
                                link_url: c.link_url || '',
                                is_active: c.is_active !== false,
                              })
                            }
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() => deleteInfoCard(c.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: KELOLA USER & PENGATURAN AKUN */}
            {activeTab === 'users' && (
              <div className="admin-grid-layout">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Card 1: Akun Admin Saya */}
                  <div className="admin-card">
                    <h2 className="admin-card-title">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <KeyRound size={17} />
                        Pengaturan Akun Saya
                      </span>
                    </h2>
                    <form className="admin-form-grid" onSubmit={saveMyAdminAccount}>
                      <div className="admin-field">
                        <label>Username Admin (Tanpa @email)</label>
                        <input
                          type="text"
                          required
                          className="admin-input"
                          placeholder="admin"
                          value={activeMyUsername}
                          onChange={(e) => setMyUsernameDraft(e.target.value)}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Kata Sandi Baru (Kosongkan jika tidak diubah)</label>
                        <input
                          type="password"
                          className="admin-input"
                          placeholder="Minimal 6 karakter"
                          value={myNewPassword}
                          onChange={(e) => setMyNewPassword(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="admin-btn-primary" disabled={busy}>
                        <Save size={16} />
                        <span>Simpan Akun Saya</span>
                      </button>
                    </form>
                  </div>

                  {/* Card 2: Tambah / Edit User Portal */}
                  <div className="admin-card">
                    <h2 className="admin-card-title">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <UserPlus size={17} />
                        {userForm.id ? 'Edit User Portal' : 'Tambah User Baru'}
                      </span>
                      {userForm.id && (
                        <button
                          type="button"
                          className="admin-btn-ghost"
                          onClick={() => setUserForm(EMPTY_USER_FORM)}
                        >
                          Batal
                        </button>
                      )}
                    </h2>

                    <form className="admin-form-grid" onSubmit={savePortalUser}>
                      <div className="admin-field">
                        <label>Username (Tanpa @email) *</label>
                        <input
                          type="text"
                          required
                          className="admin-input"
                          placeholder="Contoh: budi3501"
                          value={userForm.username}
                          onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                        />
                      </div>

                      <div className="admin-field">
                        <label>Nama Lengkap</label>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Nama pegawai"
                          value={userForm.full_name}
                          onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                        />
                      </div>

                      <div className="admin-row-2">
                        <div className="admin-field">
                          <label>Peran / Role</label>
                          <select
                            className="admin-select"
                            value={userForm.role}
                            onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                          >
                            <option value="pegawai">Pegawai (Akses E-Office)</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>

                        <div className="admin-field" style={{ display: 'flex', alignItems: 'end', paddingBottom: '0.45rem' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={userForm.is_active}
                              onChange={(e) =>
                                setUserForm({ ...userForm, is_active: e.target.checked })
                              }
                            />
                            <span>Aktif</span>
                          </label>
                        </div>
                      </div>

                      <div className="admin-field">
                        <label>
                          {userForm.id
                            ? 'Kata Sandi Baru (Kosongkan jika tetap)'
                            : 'Kata Sandi *'}
                        </label>
                        <input
                          type="password"
                          required={!userForm.id}
                          className="admin-input"
                          placeholder={userForm.id ? '••••••••' : 'Minimal 6 karakter'}
                          value={userForm.password}
                          onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        />
                      </div>

                      <button type="submit" className="admin-btn-primary" disabled={busy}>
                        {userForm.id ? <Save size={16} /> : <Plus size={16} />}
                        <span>{userForm.id ? 'Simpan Perubahan User' : 'Tambah User'}</span>
                      </button>
                    </form>
                  </div>
                </div>

                {/* Card 3: Daftar User */}
                <div className="admin-card">
                  <h2 className="admin-card-title">
                    <span>Daftar User Terdaftar</span>
                    <button
                      type="button"
                      className="admin-btn-ghost"
                      onClick={loadUsersList}
                      disabled={busy}
                    >
                      <RefreshCw size={14} />
                      <span>Muat Ulang</span>
                    </button>
                  </h2>

                  {portalUsers.length === 0 ? (
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
                      Belum ada user terdaftar di daftar pengguna. Tambahkan user baru di formulir
                      sebelah kiri.
                    </p>
                  ) : (
                    <div className="admin-item-list">
                      {portalUsers.map((u) => (
                        <div key={u.id} className="admin-item-row">
                          <div className="admin-item-info">
                            <div className="admin-item-title">
                              {u.username}{' '}
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  padding: '0.12rem 0.48rem',
                                  borderRadius: '999px',
                                  background: 'var(--accent-soft)',
                                  marginLeft: '0.35rem',
                                }}
                              >
                                {u.role === 'admin' ? 'Admin' : 'Pegawai'}
                              </span>
                              {u.is_active === false && ' (Nonaktif)'}
                            </div>
                            <div className="admin-item-meta">
                              {u.full_name || 'Tanpa nama lengkap'}
                            </div>
                          </div>
                          <div className="admin-item-actions">
                            <button
                              type="button"
                              className="admin-btn-ghost"
                              onClick={() =>
                                setUserForm({
                                  id: u.id,
                                  username: u.username || '',
                                  full_name: u.full_name || '',
                                  role: u.role || 'pegawai',
                                  password: '',
                                  is_active: u.is_active !== false,
                                })
                              }
                              title="Edit user"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn-danger"
                              onClick={() => deletePortalUser(u.id)}
                              title="Hapus user"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: PENGATURAN & SINKRONISASI DATABASE */}
            {activeTab === 'sync' && (
              <div className="admin-grid-layout">
                <div className="admin-card">
                  <h2 className="admin-card-title">Tema Default Portal</h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    Pilih tema bawaan yang otomatis aktif untuk pengunjung baru.
                  </p>
                  <div className="admin-form-grid">
                    <div className="admin-field">
                      <label>Tema Default</label>
                      <select
                        className="admin-select"
                        value={activeDefaultTheme}
                        onChange={(e) => setThemeDraft(e.target.value)}
                      >
                        {THEMES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className="admin-btn-primary"
                      disabled={busy}
                      onClick={saveDefaultTheme}
                    >
                      <Save size={16} />
                      <span>Simpan Tema Default</span>
                    </button>
                  </div>
                </div>

                <div className="admin-card">
                  <h2 className="admin-card-title">Sinkronisasi Data Awal</h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    Tombol di bawah ini akan mengimpor seluruh daftar E-Office awal (
                    {INITIAL_LINKS.length} aplikasi), kategori, running text awal, dan kartu info
                    beranda ke database portal.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="admin-btn-primary"
                      disabled={busy}
                      onClick={seedInitialData}
                    >
                      <UploadCloud size={17} />
                      <span>Import Data Awal</span>
                    </button>

                    <button
                      type="button"
                      className="admin-btn-ghost"
                      disabled={busy}
                      onClick={refreshData}
                    >
                      <RefreshCw size={16} />
                      <span>Muat Ulang Data</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}
