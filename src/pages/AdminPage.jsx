import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { timKopiApi } from '../gasApi';

const LOGO_URL = "/logo tim kopi.jpeg";

// KONFIGURASI PIN AKSES PER CABANG & OWNER
const PIN_ROLES = {
  '2026': { role: 'owner', label: 'Owner / Pusat (Semua Cabang)', branchId: 'Semua', branchName: 'Semua' },
  '1111': { role: 'kasir', label: 'Kasir Cabang Sukajati', branchId: 'sukajati', branchName: 'Sukajati' },
  '2222': { role: 'kasir', label: 'Kasir Cabang TPK Vintage', branchId: 'tpk-vintage', branchName: 'TPK Vintage' },
  '3333': { role: 'kasir', label: "Kasir Express x Nge'es", branchId: 'express-cipancuh', branchName: "Express x Nge'es" },
  '4444': { role: 'kasir', label: 'Kasir Cabang Wanguk', branchId: 'wanguk', branchName: 'Wanguk' },
};

const CABANG_LIST = [
  { id: 'sukajati', nama: 'Sukajati' },
  { id: 'tpk-vintage', nama: 'TPK Vintage' },
  { id: 'express-cipancuh', nama: "Express x Nge'es" },
  { id: 'wanguk', nama: 'Wanguk' },
];

const serifStyle = { fontFamily: "'Playfair Display', Georgia, serif" };

// Bunyi bel kasir (Web Audio API — tanpa perlu file mp3 eksternal)
const playNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1174.66, now + 0.15);
    gain2.gain.setValueAtTime(0.2, now + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.15);
    osc2.stop(now + 0.6);
  } catch (e) {}
};

// Cek apakah pesanan dibuat hari ini
const isOrderFromToday = (ord) => {
  const rawDate = String(ord.tanggal || ord.created_at || ord.timestamp || ord.waktu || '').trim();
  if (!rawDate) return true; // Jika server belum menyertakan kolom tanggal, anggap transaksi aktif hari ini
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const isoToday = `${yyyy}-${mm}-${dd}`;
  const idToday = `${dd}/${mm}/${yyyy}`;
  return rawDate.includes(isoToday) || rawDate.includes(idToday);
};

export default function AdminPage() {
  const [authSession, setAuthSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem('timkopi_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [activeTab, setActiveTab] = useState('orders');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState(
    () => authSession?.branchName || 'Semua'
  );
  const [loading, setLoading] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [orders, setOrders] = useState([]);
  const [reservasi, setReservasi] = useState([]);
  const [menuList, setMenuList] = useState([]);

  // QR Generator States (otomatis mengarah ke cabang kasir jika bukan owner)
  const [qrBranch, setQrBranch] = useState(
    () => (authSession?.role === 'kasir' ? authSession.branchId : 'sukajati')
  );
  const [qrTableStart, setQrTableStart] = useState(1);
  const [qrTableEnd, setQrTableEnd] = useState(8);
  const [downloadingMeja, setDownloadingMeja] = useState(null);

  const prevBranchOrderCountRef = useRef(null);

  const handleLogin = (e) => {
    e.preventDefault();
    const matchedRole = PIN_ROLES[pinInput.trim()];
    if (matchedRole) {
      sessionStorage.setItem('timkopi_admin_session', JSON.stringify(matchedRole));
      setAuthSession(matchedRole);
      setSelectedBranchFilter(matchedRole.branchName);
      if (matchedRole.role === 'kasir') {
        setQrBranch(matchedRole.branchId);
      }
      setPinError(false);
      prevBranchOrderCountRef.current = null;
    } else {
      setPinError(true);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('timkopi_admin_session');
    setAuthSession(null);
    setPinInput('');
    prevBranchOrderCountRef.current = null;
  };

  const fetchAllAdminData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [initRes, ordersRes, rsvRes] = await Promise.allSettled([
        timKopiApi.getInitData(),
        timKopiApi.getAdminData ? timKopiApi.getAdminData() : timKopiApi.postAction({ action: 'getAdminData' }),
        timKopiApi.getReservasi ? timKopiApi.getReservasi() : Promise.resolve(null),
      ]);

      if (initRes.status === 'fulfilled' && Array.isArray(initRes.value?.menu)) {
        setMenuList(initRes.value.menu);
      }

      let latestOrders = [];
      if (ordersRes.status === 'fulfilled' && ordersRes.value) {
        if (Array.isArray(ordersRes.value.orders)) {
          latestOrders = ordersRes.value.orders;
          setOrders(latestOrders);
        }
        if (Array.isArray(ordersRes.value.reservasi)) {
          setReservasi(ordersRes.value.reservasi);
        }
      }

      if (rsvRes.status === 'fulfilled' && Array.isArray(rsvRes.value?.reservasi)) {
        setReservasi(rsvRes.value.reservasi);
      }

      // Cek apakah ada pesanan baru khusus untuk cabang yang sedang dipantau
      if (authSession && latestOrders.length > 0) {
        const relevantOrders = latestOrders.filter((o) =>
          authSession.role === 'owner'
            ? true
            : String(o.cabang || '').toLowerCase().includes(authSession.branchName.toLowerCase())
        );

        if (
          prevBranchOrderCountRef.current !== null &&
          relevantOrders.length > prevBranchOrderCountRef.current &&
          soundEnabled
        ) {
          playNotificationChime();
        }
        prevBranchOrderCountRef.current = relevantOrders.length;
      }
    } catch (err) {
      if (!silent) console.error('Gagal memuat data admin:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!authSession) return;
    fetchAllAdminData(false);

    // Auto-refresh setiap 12 detik untuk memantau pesanan masuk secara real-time
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchAllAdminData(true);
      }
    }, 12000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authSession, soundEnabled]);

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.order_id === orderId ? { ...o, status: newStatus } : o))
    );
    try {
      await timKopiApi.postAction({
        action: 'updateOrderStatus',
        order_id: orderId,
        status: newStatus,
      });
    } catch (e) {}
  };

  const handleUpdateReservasiStatus = async (bookingCode, newStatus) => {
    setReservasi((prev) =>
      prev.map((r) => (r.kode_booking === bookingCode ? { ...r, status: newStatus } : r))
    );
    try {
      await timKopiApi.postAction({
        action: 'updateReservasiStatus',
        kode_booking: bookingCode,
        status: newStatus,
      });
    } catch (e) {}
  };

  const handleToggleMenuStock = async (menuId, currentStatus) => {
    const nextStatus = !currentStatus;
    setMenuList((prev) =>
      prev.map((m) => (m.id === menuId ? { ...m, tersedia: nextStatus } : m))
    );
    try {
      await timKopiApi.postAction({
        action: 'updateMenuStock',
        id: menuId,
        tersedia: nextStatus,
      });
    } catch (e) {}
  };

  const handleDownloadStickerPng = async (mejaNo, branchLabel, qrImgUrl) => {
    setDownloadingMeja(mejaNo);
    try {
      const response = await fetch(qrImgUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#1E1611';
      ctx.lineWidth = 8;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

      ctx.fillStyle = '#A86224';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`TIM KOPI ${branchLabel.toUpperCase()}`, canvas.width / 2, 95);

      ctx.fillStyle = '#1E1611';
      ctx.font = 'bold 56px Georgia, serif';
      ctx.fillText(`MEJA ${mejaNo}`, canvas.width / 2, 165);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(110, 200, 380, 380);
      ctx.strokeStyle = '#DFD6C7';
      ctx.lineWidth = 3;
      ctx.strokeRect(110, 200, 380, 380);

      ctx.drawImage(img, 130, 220, 340, 340);

      ctx.fillStyle = '#1E1611';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('SCAN UNTUK LIHAT MENU & PESAN', canvas.width / 2, 645);

      ctx.fillStyle = '#7A6B5D';
      ctx.font = '20px sans-serif';
      ctx.fillText('Kopi Enak, Harga Merakyat', canvas.width / 2, 685);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `QR-TimKopi-${branchLabel.replace(/\s+/g, '-')}-Meja-${mejaNo}.png`;
      link.href = pngUrl;
      link.click();

      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      alert('Gagal mengunduh gambar stiker QR. Coba gunakan tombol Cetak Semua (PDF).');
    } finally {
      setDownloadingMeja(null);
    }
  };

  // =========================================================================
  // LAYAR LOGIN MULTI-PIN (KASIR PER CABANG & OWNER)
  // =========================================================================
  if (!authSession) {
    return (
      <div className="min-h-screen bg-[#F5F1EB] text-[#1E1611] flex items-center justify-center p-4">
        <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-3xl max-w-md w-full p-7 shadow-lg text-center">
          <img
            src={encodeURI(LOGO_URL)}
            alt="Logo Tim Kopi"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-16 h-16 rounded-full object-cover mx-auto mb-3 border border-[#D4C8B8] bg-[#1E1611]"
          />
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A86224] mb-1">
            BACK-OFFICE &amp; POS CABANG
          </p>
          <h1 style={serifStyle} className="text-2xl font-bold text-[#1E1611] mb-1">
            Tim Kopi Roastery
          </h1>
          <p className="text-xs text-[#6E5F51] mb-5">
            Masukkan PIN Kasir cabang Anda atau PIN Owner untuk memantau operasional.
          </p>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="••••"
              className="w-full text-center tracking-[0.45em] text-xl font-extrabold bg-[#F5F1EB] border border-[#D4C8B8] focus:border-[#A86224] rounded-2xl py-3 outline-none"
            />
            {pinError && (
              <p className="text-xs font-semibold text-[#B83232]">
                PIN tidak dikenali. Periksa kembali PIN cabang Anda.
              </p>
            )}
            <button
              type="submit"
              className="w-full bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] font-bold py-3 rounded-full text-sm transition"
            >
              🔓 Masuk Dashboard
            </button>
          </form>

          {/* Panduan PIN Demo untuk Portofolio */}
          <div className="mt-6 pt-4 border-t border-[#EAE2D6] text-left bg-[#F3EDE3] rounded-2xl p-3.5 text-[11px] text-[#5C4D40]">
            <p className="font-bold text-[#1E1611] mb-1.5">🔑 Daftar PIN Akses (Simulasi Demo):</p>
            <div className="grid grid-cols-2 gap-1">
              <span>• Owner (Semua): <strong>2026</strong></span>
              <span>• Sukajati: <strong>1111</strong></span>
              <span>• TPK Vintage: <strong>2222</strong></span>
              <span>• Express x Nge'es: <strong>3333</strong></span>
              <span>• Wanguk: <strong>4444</strong></span>
            </div>
          </div>

          <Link
            to="/"
            className="inline-block mt-4 text-xs font-semibold text-[#6E5F51] hover:text-[#1E1611]"
          >
            ← Kembali ke Halaman Pelanggan
          </Link>
        </div>
      </div>
    );
  }

  // Isolasi data: Kasir hanya melihat cabangnya sendiri, Owner melihat sesuai filter
  const activeBranchScope =
    authSession.role === 'kasir' ? authSession.branchName : selectedBranchFilter;

  const filteredOrders = orders.filter((o) =>
    activeBranchScope === 'Semua'
      ? true
      : String(o.cabang || '').toLowerCase().includes(activeBranchScope.toLowerCase())
  );

  const filteredReservasi = reservasi.filter((r) =>
    activeBranchScope === 'Semua'
      ? true
      : String(r.cabang || '').toLowerCase().includes(activeBranchScope.toLowerCase())
  );

  // Perhitungan Omzet Hari Ini (dari pesanan berstatus "Selesai" hari ini)
  const completedTodayOrders = filteredOrders.filter(
    (o) => String(o.status || '').toLowerCase() === 'selesai' && isOrderFromToday(o)
  );
  const omzetHariIni = completedTodayOrders.reduce(
    (sum, o) => sum + Number(o.total || 0),
    0
  );

  const unavailableCount = menuList.filter(
    (m) => m.tersedia === false || String(m.tersedia).toUpperCase() === 'FALSE'
  ).length;

  const baseOrigin = window.location.origin;
  const generatedTables = [];
  const startNum = Math.max(1, Number(qrTableStart) || 1);
  const endNum = Math.max(startNum, Math.min(50, Number(qrTableEnd) || startNum));
  for (let i = startNum; i <= endNum; i++) {
    generatedTables.push(String(i).padStart(2, '0'));
  }

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#1E1611] pb-16 print:bg-white print:pb-0">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-qr-area, #printable-qr-area * { visibility: visible; }
          #printable-qr-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* HEADER PANEL KASIR & OWNER */}
      <header className="no-print sticky top-0 z-30 bg-[#F5F1EB]/95 backdrop-blur-md border-b border-[#E3DBD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={encodeURI(LOGO_URL)}
              alt="Logo Tim Kopi"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-10 h-10 rounded-full object-cover border border-[#D4C8B8] bg-[#1E1611]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 style={serifStyle} className="font-bold text-lg sm:text-xl text-[#1E1611]">
                  {authSession.role === 'owner' ? 'Panel Owner Pusat' : `Kasir ${authSession.branchName}`}
                </h1>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    authSession.role === 'owner'
                      ? 'bg-[#1E1611] text-[#FAF7F2]'
                      : 'bg-[#EFE5D8] text-[#9A561A]'
                  }`}
                >
                  {authSession.label}
                </span>
              </div>
              <p className="text-[11px] text-[#7A6B5D]">
                Auto-refresh aktif (12 dtk) • {authSession.role === 'owner' ? 'Akses Lintas 4 Cabang' : `Terkunci Khusus Cabang ${authSession.branchName}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playNotificationChime();
              }}
              title="Bunyi Notifikasi Pesanan Baru"
              className={`border text-xs font-bold px-3 py-2 rounded-full transition ${
                soundEnabled
                  ? 'bg-[#E9F5EE] border-[#B8DEC7] text-[#1F7A44]'
                  : 'bg-[#FAF7F2] border-[#D6CBB9] text-[#7A6B5D]'
              }`}
            >
              {soundEnabled ? '🔔 Bel Aktif' : '🔕 Bisukan'}
            </button>
            <button
              type="button"
              onClick={() => fetchAllAdminData(false)}
              disabled={loading}
              className="bg-[#FAF7F2] hover:bg-[#EAE3D8] border border-[#D6CBB9] text-[#1E1611] text-xs font-bold px-3.5 py-2 rounded-full transition flex items-center gap-1.5"
            >
              <span>🔄</span> {loading ? '...' : 'Refresh'}
            </button>
            <Link
              to="/"
              className="bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] text-xs font-bold px-4 py-2 rounded-full transition"
            >
              ← Web Pelanggan
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-[#FBEAEA] hover:bg-[#F5D6D6] border border-[#EBC2C2] text-[#B83232] text-xs font-bold px-3.5 py-2 rounded-full transition"
            >
              🔒 Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        {/* 4 KARTU KPI: OMZET HARI INI + PESANAN + RESERVASI + STOK */}
        <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-2xl p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A44]">
              💰 Omzet Hari Ini ({completedTodayOrders.length} Selesai)
            </p>
            <p style={serifStyle} className="text-xl sm:text-2xl font-bold text-[#1E1611] mt-1">
              Rp {omzetHariIni.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">Pesanan Masuk</p>
            <p style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#1E1611] mt-1">
              {filteredOrders.length}
            </p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">Data Reservasi</p>
            <p style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#A86224] mt-1">
              {filteredReservasi.length}
            </p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">Menu Habis</p>
            <p style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#B83232] mt-1">
              {unavailableCount}
            </p>
          </div>
        </div>

        {/* TABS NAVIGASI UTAMA */}
        <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#EAE3D8] p-1.5 rounded-2xl border border-[#DFD6C7] mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeTab === 'orders'
                ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                : 'text-[#5C4D40] hover:text-[#1E1611]'
            }`}
          >
            🧾 Pesanan Masuk ({filteredOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reservasi')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeTab === 'reservasi'
                ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                : 'text-[#5C4D40] hover:text-[#1E1611]'
            }`}
          >
            📅 Reservasi ({filteredReservasi.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stok')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeTab === 'stok'
                ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                : 'text-[#5C4D40] hover:text-[#1E1611]'
            }`}
          >
            ☕ Stok Menu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeTab === 'qr'
                ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                : 'text-[#5C4D40] hover:text-[#1E1611]'
            }`}
          >
            📱 Generator QR Meja
          </button>
        </div>

        {/* FILTER CABANG: HANYA MUNCUL JIKA LOGIN SEBAGAI OWNER (PIN 2026) */}
        {(activeTab === 'orders' || activeTab === 'reservasi') && (
          <div className="no-print flex flex-wrap items-center gap-2 mb-5">
            {authSession.role === 'owner' ? (
              <>
                <span className="text-xs font-bold text-[#6E5F51] mr-1">Filter Cabang Owner:</span>
                {['Semua', ...CABANG_LIST.map((c) => c.nama)].map((branchName) => (
                  <button
                    key={branchName}
                    type="button"
                    onClick={() => setSelectedBranchFilter(branchName)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                      selectedBranchFilter === branchName
                        ? 'bg-[#A86224] border-[#A86224] text-white'
                        : 'bg-[#FAF7F2] border-[#DDD3C5] text-[#5C4D40] hover:border-[#A86224]'
                    }`}
                  >
                    {branchName === 'Semua' ? 'Semua Cabang (4)' : branchName}
                  </button>
                ))}
              </>
            ) : (
              <div className="inline-flex items-center gap-2 bg-[#EFE5D8] border border-[#DEC9AF] text-[#8C4E18] text-xs font-bold px-4 py-1.5 rounded-full">
                <span>🔒 Mode Kasir Cabang: Hanya menampilkan data {authSession.branchName}</span>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: PESANAN MASUK */}
        {activeTab === 'orders' && (
          <div>
            {filteredOrders.length === 0 ? (
              <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-12 text-center">
                <p className="text-3xl mb-2">🧾</p>
                <p className="text-sm font-bold text-[#1E1611]">
                  Belum ada pesanan masuk {authSession.role === 'kasir' ? `di cabang ${authSession.branchName}` : ''}
                </p>
                <p className="text-xs text-[#7A6B5D] mt-1">
                  Pesanan dari pelanggan cabang ini akan muncul otomatis tanpa perlu reload halaman.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredOrders.map((ord, idx) => (
                  <div
                    key={ord.order_id || idx}
                    className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-5 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 border-b border-dashed border-[#D6CBB9] pb-3 mb-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A86224]">
                            {ord.cabang} • {ord.tipe_order} {ord.no_meja && ord.no_meja !== '-' ? `(Meja ${ord.no_meja})` : ''}
                          </span>
                          <h3 className="font-extrabold text-base text-[#1E1611]">
                            {ord.nama_pemesan} <span className="text-xs font-normal text-[#7A6B5D]">({ord.order_id})</span>
                          </h3>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            String(ord.status || '').toLowerCase() === 'selesai'
                              ? 'bg-[#E9F5EE] text-[#1F7A44]'
                              : 'bg-[#EFE5D8] text-[#9A561A]'
                          }`}
                        >
                          {ord.status || 'Menunggu'}
                        </span>
                      </div>

                      <div className="text-xs text-[#4A3D32] space-y-1 mb-3">
                        {Array.isArray(ord.items) ? (
                          ord.items.map((it, i) => (
                            <p key={i}>
                              • {it.nama} <strong>({it.qty}x)</strong> — Rp {Number(it.harga * it.qty).toLocaleString('id-ID')}
                            </p>
                          ))
                        ) : (
                          <p>{String(ord.items || '-')}</p>
                        )}
                      </div>

                      {ord.catatan && ord.catatan !== '-' && (
                        <p className="text-[11px] bg-[#F3EDE3] text-[#5C4D40] px-3 py-1.5 rounded-lg mb-3">
                          📝 Catatan: {ord.catatan}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#EAE2D6] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] text-[#7A6B5D]">{ord.metode_bayar}</p>
                        <p className="font-extrabold text-sm text-[#1E1611]">
                          Rp {Number(ord.total || 0).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.order_id, 'Diproses')}
                          className="bg-[#EFE5D8] hover:bg-[#E2D1BC] text-[#8C4E18] text-xs font-bold px-3 py-1.5 rounded-full transition"
                        >
                          ☕ Proses
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.order_id, 'Selesai')}
                          className="bg-[#25A25A] hover:bg-[#1E8A4B] text-white text-xs font-bold px-3 py-1.5 rounded-full transition"
                        >
                          ✓ Selesai
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: RESERVASI */}
        {activeTab === 'reservasi' && (
          <div>
            {filteredReservasi.length === 0 ? (
              <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-12 text-center">
                <p className="text-3xl mb-2">📅</p>
                <p className="text-sm font-bold text-[#1E1611]">
                  Belum ada jadwal reservasi {authSession.role === 'kasir' ? `di cabang ${authSession.branchName}` : ''}
                </p>
                <p className="text-xs text-[#7A6B5D] mt-1">
                  Reservasi meja atau acara #Bukber dari pelanggan akan otomatis muncul di sini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredReservasi.map((rsv, idx) => (
                  <div
                    key={rsv.kode_booking || idx}
                    className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-5 shadow-xs"
                  >
                    <div className="flex justify-between items-start border-b border-dashed border-[#D6CBB9] pb-3 mb-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#A86224]">
                          {rsv.cabang} • {rsv.area}
                        </span>
                        <h3 className="font-extrabold text-base text-[#1E1611]">
                          {rsv.nama_pemesan} ({rsv.jumlah_orang} Orang)
                        </h3>
                      </div>
                      <span className="bg-[#EFE5D8] text-[#9A561A] text-[10px] font-bold px-2.5 py-1 rounded-full">
                        {rsv.status || 'Menunggu Konfirmasi'}
                      </span>
                    </div>

                    <div className="text-xs text-[#4A3D32] space-y-1 mb-4">
                      <p>📅 <strong>{rsv.tanggal_acara}</strong> pukul <strong>{rsv.jam_acara} WIB</strong></p>
                      <p>📱 WhatsApp: <strong>{rsv.no_wa}</strong></p>
                      <p>🍽️ Pre-Order: {rsv.preorder_menu || '-'}</p>
                      <p>📝 Catatan: {rsv.catatan || '-'}</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE2D6]">
                      <button
                        type="button"
                        onClick={() => handleUpdateReservasiStatus(rsv.kode_booking, 'Terkonfirmasi')}
                        className="bg-[#25A25A] hover:bg-[#1E8A4B] text-white text-xs font-bold px-4 py-1.5 rounded-full transition"
                      >
                        ✓ Konfirmasi Meja
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: STOK MENU */}
        {activeTab === 'stok' && (
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                Kontrol Ketersediaan Menu
              </h2>
              <p className="text-xs text-[#6E5F51]">
                Matikan status menu secara real-time jika bahan baku habis agar tidak dipesan pelanggan.
              </p>
            </div>

            {menuList.length === 0 ? (
              <p className="text-xs text-[#7A6B5D] py-8 text-center">
                Data menu belum terhubung ke server atau masih memuat.
              </p>
            ) : (
              <div className="divide-y divide-[#EAE2D6]">
                {menuList.map((item) => {
                  const isAvailable =
                    item.tersedia !== false && String(item.tersedia).toUpperCase() !== 'FALSE';
                  return (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#1E1611]">{item.nama}</p>
                        <p className="text-xs text-[#7A6B5D]">
                          {item.kategori} • Rp {Number(item.harga || 0).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleMenuStock(item.id, isAvailable)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                          isAvailable
                            ? 'bg-[#E9F5EE] text-[#1F7A44] border border-[#B8DEC7]'
                            : 'bg-[#FBEAEA] text-[#B83232] border border-[#EBC2C2]'
                        }`}
                      >
                        {isAvailable ? '● Tersedia' : '● Habis'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GENERATOR QR MEJA */}
        {activeTab === 'qr' && (
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-5 sm:p-6">
            <div className="no-print flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <h2 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                  Cetak QR Code Meja Kafe
                </h2>
                <p className="text-xs text-[#6E5F51]">
                  Pelanggan yang memindai QR ini akan langsung masuk ke menu cabang tanpa perlu memilih cabang atau mengisi nomor meja.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] font-bold text-xs px-4 py-2.5 rounded-full transition flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <span>🖨️</span> Cetak Semua / Simpan PDF ({generatedTables.length} Meja)
              </button>
            </div>

            <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F3EDE3] p-4 rounded-2xl border border-[#E2D9CC] mb-6">
              <div>
                <label className="block text-xs font-bold text-[#4A3D32] mb-1">Cabang</label>
                <select
                  value={qrBranch}
                  disabled={authSession.role === 'kasir'}
                  onChange={(e) => setQrBranch(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DDD3C5] rounded-xl p-2.5 text-xs font-bold text-[#1E1611] disabled:opacity-75"
                >
                  {CABANG_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      Tim Kopi — {c.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A3D32] mb-1">Dari Meja No.</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={qrTableStart}
                  onChange={(e) => setQrTableStart(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DDD3C5] rounded-xl p-2.5 text-xs font-bold text-[#1E1611]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A3D32] mb-1">Sampai Meja No.</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={qrTableEnd}
                  onChange={(e) => setQrTableEnd(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DDD3C5] rounded-xl p-2.5 text-xs font-bold text-[#1E1611]"
                />
              </div>
            </div>

            <div id="printable-qr-area" className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:grid-cols-3 print:gap-3">
              {generatedTables.map((mejaNo) => {
                const targetUrl = `${baseOrigin}/?cabang=${qrBranch}&meja=${mejaNo}`;
                const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=340x340&data=${encodeURIComponent(
                  targetUrl
                )}`;
                const branchLabel = CABANG_LIST.find((c) => c.id === qrBranch)?.nama || qrBranch;

                return (
                  <div
                    key={mejaNo}
                    className="bg-white border-2 border-[#DFD6C7] print:border-[#1E1611] rounded-2xl p-4 text-center shadow-xs break-inside-avoid flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#A86224]">
                        TIM KOPI {branchLabel}
                      </p>
                      <p style={serifStyle} className="text-lg font-bold text-[#1E1611] mb-2">
                        MEJA {mejaNo}
                      </p>
                      <img
                        src={qrImgUrl}
                        alt={`QR Meja ${mejaNo}`}
                        className="w-32 h-32 mx-auto mb-2 rounded-lg"
                      />
                      <p className="hidden print:block text-[9px] font-bold text-[#1E1611] mt-1">
                        SCAN UNTUK PESAN &amp; MENU
                      </p>
                    </div>

                    <div className="no-print pt-2 border-t border-[#F0EAE0] flex items-center justify-center gap-2 mt-1">
                      <button
                        type="button"
                        disabled={downloadingMeja === mejaNo}
                        onClick={() => handleDownloadStickerPng(mejaNo, branchLabel, qrImgUrl)}
                        className="bg-[#EFE5D8] hover:bg-[#E2D1BC] text-[#8C4E18] text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
                      >
                        {downloadingMeja === mejaNo ? '...' : '⬇ Unduh'}
                      </button>
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-[#F5F1EB] hover:bg-[#EAE3D8] text-[#4A3D32] text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
                      >
                        Tes Link ↗
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
