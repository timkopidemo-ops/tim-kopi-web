import React, { useState, useEffect, useRef, useCallback } from 'react';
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

// Pemutar Audio Bel Kustom dari public/bel-order.mp3
const CUSTOM_BELL_URL = '/bel-order.mp3';
let sharedAudioElement = null;
let audioUnlocked = false;

const getSharedBellAudio = () => {
  if (!sharedAudioElement) {
    sharedAudioElement = new Audio(CUSTOM_BELL_URL);
    sharedAudioElement.preload = 'auto';
  }
  return sharedAudioElement;
};

const unlockBellAudio = () => {
  if (audioUnlocked) return;
  try {
    const audio = getSharedBellAudio();
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
        audio.volume = 1;
        audioUnlocked = true;
      }).catch(() => {
        audio.muted = false;
      });
    }
  } catch (e) {}
};

const requestBrowserNotificationPermission = () => {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }
};

const triggerBrowserPopupNotification = (title, bodyText, onClickFocus) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const notif = new Notification(title, {
      body: bodyText,
      icon: encodeURI(LOGO_URL),
      badge: encodeURI(LOGO_URL),
      tag: 'timkopi-new-alert',
      renotify: true,
      silent: true, // Suara sudah diputar oleh playCustomBellAlert()
    });

    notif.onclick = () => {
      window.focus();
      if (typeof onClickFocus === 'function') onClickFocus();
      notif.close();
    };
  } catch (e) {}
};

const playCustomBellAlert = (onBlocked = null) => {
  try {
    const audio = new Audio(CUSTOM_BELL_URL);
    audio.volume = 1;
    audio.muted = false;

    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audioUnlocked = true;
      }).catch(() => {
        if (typeof onBlocked === 'function') onBlocked();
      });
    }
  } catch (e) {
    if (typeof onBlocked === 'function') onBlocked();
  }
};

const extractOrderKey = (o) => {
  if (!o || typeof o !== 'object') return '';
  const code = String(o.order_id || o.id || '').trim();
  if (code) return code;
  const fallback = `${o.waktu || o.created_at || ''}_${o.nama_pemesan || ''}_${o.total || ''}`.trim();
  return fallback !== '__' ? fallback : '';
};

const extractReservasiKey = (r) => {
  if (!r || typeof r !== 'object') return '';
  const code = String(r.kode_booking || r.id || '').trim();
  if (code) return code;
  const fallback = `${r.tanggal_acara || ''}_${r.jam_acara || ''}_${r.nama_pemesan || ''}`.trim();
  return fallback !== '__' ? fallback : '';
};

const isOrderFromToday = (ord) => {
  const rawDate = String(ord.tanggal || ord.created_at || ord.timestamp || ord.waktu || '').trim();
  if (!rawDate) return true;
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const isoToday = `${yyyy}-${mm}-${dd}`;
  const idToday = `${dd}/${mm}/${yyyy}`;
  return rawDate.includes(isoToday) || rawDate.includes(idToday);
};

const parseOrderItems = (itemsField) => {
  if (Array.isArray(itemsField)) return itemsField;
  if (typeof itemsField === 'string' && itemsField.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(itemsField);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }
  return null;
};

const normalizeMenuItem = (m) => {
  const fallbackBool =
    m.tersedia !== false &&
    String(m.tersedia).toUpperCase() !== 'FALSE' &&
    String(m.tersedia).toUpperCase() !== 'HABIS';

  const rawMap = m.stockByBranch && typeof m.stockByBranch === 'object' ? m.stockByBranch : {};
  const stockByBranch = {
    sukajati:
      rawMap.sukajati !== undefined ? Boolean(rawMap.sukajati) : fallbackBool,
    'tpk-vintage':
      rawMap['tpk-vintage'] !== undefined ? Boolean(rawMap['tpk-vintage']) : fallbackBool,
    'express-cipancuh':
      rawMap['express-cipancuh'] !== undefined ? Boolean(rawMap['express-cipancuh']) : fallbackBool,
    wanguk:
      rawMap.wanguk !== undefined ? Boolean(rawMap.wanguk) : fallbackBool,
  };

  return {
    ...m,
    stockByBranch,
    tersedia: fallbackBool,
  };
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
  const [stockBranchId, setStockBranchId] = useState(
    () => (authSession?.role === 'kasir' ? authSession.branchId : 'sukajati')
  );
  const [orderStatusFilter, setOrderStatusFilter] = useState('Semua');
  const [menuSearchQuery, setMenuSearchQuery] = useState('');

  const [loading, setLoading] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderAlertIds, setNewOrderAlertIds] = useState([]);
  const [newReservasiAlertIds, setNewReservasiAlertIds] = useState([]);
  const [deletingOrderId, setDeletingOrderId] = useState(null);

  const [orders, setOrders] = useState([]);
  const [reservasi, setReservasi] = useState([]);
  const [menuList, setMenuList] = useState([]);

  // State khusus cetak struk thermal
  const [receiptOrder, setReceiptOrder] = useState(null);

  // QR Generator States
  const [qrBranch, setQrBranch] = useState(
    () => (authSession?.role === 'kasir' ? authSession.branchId : 'sukajati')
  );
  const [qrTableStart, setQrTableStart] = useState(1);
  const [qrTableEnd, setQrTableEnd] = useState(8);
  const [downloadingMeja, setDownloadingMeja] = useState(null);

  const soundEnabledRef = useRef(true);
  const knownOrderIdsRef = useRef(null);
  const knownReservasiIdsRef = useRef(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    getSharedBellAudio();
    const handleFirstInteraction = () => {
      unlockBellAudio();
    };
    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => {
      setReceiptOrder(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const checkNewEntriesAndRing = useCallback((latestOrders, latestReservasi) => {
    if (!authSession) return;

    const matchesSessionBranch = (cabangStr) =>
      authSession.role === 'owner'
        ? true
        : String(cabangStr || '').toLowerCase().includes(authSession.branchName.toLowerCase());

    let shouldRing = false;

    // 1. Cek Pesanan Baru Sesuai Cabang Sesi
    if (Array.isArray(latestOrders)) {
      const relevantOrders = latestOrders.filter((o) => matchesSessionBranch(o.cabang));
      const currentOrderIds = new Set(relevantOrders.map(extractOrderKey).filter(Boolean));

      if (knownOrderIdsRef.current === null) {
        knownOrderIdsRef.current = currentOrderIds;
      } else if (!(currentOrderIds.size === 0 && knownOrderIdsRef.current.size > 0)) {
        const freshOrderIds = [];
        currentOrderIds.forEach((id) => {
          if (!knownOrderIdsRef.current.has(id)) {
            freshOrderIds.push(id);
          }
        });
        currentOrderIds.forEach((id) => knownOrderIdsRef.current.add(id));

        if (freshOrderIds.length > 0 && soundEnabledRef.current) {
          shouldRing = true;
          setNewOrderAlertIds((prev) => Array.from(new Set([...freshOrderIds, ...prev])));
          triggerBrowserPopupNotification(
            '☕ Pesanan Baru Tim Kopi!',
            `Order masuk (${authSession.branchName === 'Semua' ? 'Pusat' : authSession.branchName}): ${freshOrderIds.join(', ')}`,
            () => setActiveTab('orders')
          );
        }
      }
    }

    // 2. Cek Reservasi Baru Sesuai Cabang Sesi
    if (Array.isArray(latestReservasi)) {
      const relevantReservasi = latestReservasi.filter((r) => matchesSessionBranch(r.cabang));
      const currentRsvIds = new Set(relevantReservasi.map(extractReservasiKey).filter(Boolean));

      if (knownReservasiIdsRef.current === null) {
        knownReservasiIdsRef.current = currentRsvIds;
      } else if (!(currentRsvIds.size === 0 && knownReservasiIdsRef.current.size > 0)) {
        const freshRsvIds = [];
        currentRsvIds.forEach((id) => {
          if (!knownReservasiIdsRef.current.has(id)) {
            freshRsvIds.push(id);
          }
        });
        currentRsvIds.forEach((id) => knownReservasiIdsRef.current.add(id));

        if (freshRsvIds.length > 0 && soundEnabledRef.current) {
          shouldRing = true;
          setNewReservasiAlertIds((prev) => Array.from(new Set([...freshRsvIds, ...prev])));
          triggerBrowserPopupNotification(
            '📅 Reservasi Baru Tim Kopi!',
            `Booking masuk: ${freshRsvIds.join(', ')}`,
            () => setActiveTab('reservasi')
          );
        }
      }
    }

    if (shouldRing) {
      playCustomBellAlert();
    }
  }, [authSession]);

  const handlePrintReceipt = (orderObj) => {
    setReceiptOrder(orderObj);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    unlockBellAudio();
    requestBrowserNotificationPermission();
    const matchedRole = PIN_ROLES[pinInput.trim()];
    if (matchedRole) {
      sessionStorage.setItem('timkopi_admin_session', JSON.stringify(matchedRole));
      setAuthSession(matchedRole);
      setSelectedBranchFilter(matchedRole.branchName);
      if (matchedRole.role === 'kasir') {
        setQrBranch(matchedRole.branchId);
        setStockBranchId(matchedRole.branchId);
      } else {
        setStockBranchId('sukajati');
      }
      setPinError(false);
      knownOrderIdsRef.current = null;
      knownReservasiIdsRef.current = null;
    } else {
      setPinError(true);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('timkopi_admin_session');
    setAuthSession(null);
    setPinInput('');
    knownOrderIdsRef.current = null;
    knownReservasiIdsRef.current = null;
  };

  const fetchAllAdminData = useCallback(async (silent = false) => {
    if (!authSession) return;
    if (!silent) setLoading(true);
    try {
      const [initRes, ordersRes, rsvRes] = await Promise.allSettled([
        timKopiApi.getInitData(),
        timKopiApi.getAdminData ? timKopiApi.getAdminData() : timKopiApi.postAction({ action: 'getAdminData' }),
        timKopiApi.getReservasi ? timKopiApi.getReservasi() : Promise.resolve(null),
      ]);

      if (initRes.status === 'fulfilled' && Array.isArray(initRes.value?.menu)) {
        setMenuList(initRes.value.menu.map(normalizeMenuItem));
      }

      let latestOrders = null;
      let latestReservasi = null;

      if (ordersRes.status === 'fulfilled' && ordersRes.value) {
        if (Array.isArray(ordersRes.value.orders)) {
          latestOrders = ordersRes.value.orders;
          setOrders((prev) =>
            JSON.stringify(prev) === JSON.stringify(latestOrders) ? prev : latestOrders
          );
        }
        if (Array.isArray(ordersRes.value.reservasi)) {
          latestReservasi = ordersRes.value.reservasi;
        }
      }

      if (rsvRes.status === 'fulfilled' && Array.isArray(rsvRes.value?.reservasi)) {
        latestReservasi = rsvRes.value.reservasi;
      }

      if (latestReservasi !== null) {
        setReservasi((prev) =>
          JSON.stringify(prev) === JSON.stringify(latestReservasi) ? prev : latestReservasi
        );
      }

      checkNewEntriesAndRing(latestOrders, latestReservasi);
    } catch (err) {
      if (!silent) console.error('Gagal memuat data admin:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [authSession, checkNewEntriesAndRing]);

  useEffect(() => {
    if (!authSession) return;
    fetchAllAdminData(false);

    // Tetap berjalan di latar belakang meskipun pindah ke tab lain (tanpa filter visibilityState)
    const interval = setInterval(() => {
      fetchAllAdminData(true);
    }, 8000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchAllAdminData(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('timkopi_store_sync');
      channel.onmessage = (event) => {
        if (event?.data?.type === 'NEW_ORDER_CREATED' || event?.data?.type === 'NEW_RESERVASI_CREATED') {
          fetchAllAdminData(true);
        }
      };
    }

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      if (channel) channel.close();
    };
  }, [authSession, fetchAllAdminData]);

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

  const handleDeleteOrder = async (orderObj) => {
    const orderId = orderObj?.order_id;
    if (!orderId) return;

    const confirmed = window.confirm(
      `Hapus pesanan ${orderId} atas nama "${orderObj.nama_pemesan || '-'}"? Tindakan ini akan menghapus data pesanan.`
    );
    if (!confirmed) return;

    const previousOrders = orders;
    setDeletingOrderId(orderId);
    setOrders((prev) => prev.filter((o) => o.order_id !== orderId));

    try {
      const res = await timKopiApi.postAction({
        action: 'deleteOrder',
        order_id: orderId,
      });
      if (res?.error) {
        alert('Gagal menghapus pesanan: ' + res.error);
        setOrders(previousOrders);
      } else {
        if (knownOrderIdsRef.current) {
          knownOrderIdsRef.current.delete(String(orderId).trim());
        }
        setNewOrderAlertIds((prev) => prev.filter((id) => id !== String(orderId).trim()));
      }
    } catch (e) {
      alert('Terjadi kendala saat menghapus pesanan.');
      setOrders(previousOrders);
    } finally {
      setDeletingOrderId(null);
    }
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

  const activeStockBranch =
    authSession?.role === 'kasir' ? authSession.branchId : stockBranchId;

  const getItemStockByBranch = (item, branchId) => {
    if (item?.stockByBranch && Object.prototype.hasOwnProperty.call(item.stockByBranch, branchId)) {
      return Boolean(item.stockByBranch[branchId]);
    }
    return Boolean(item?.tersedia);
  };

  // Sinkron dengan Code.gs: action "toggleMenuStock", payload "menu_id" & "branch_id"
  const handleToggleMenuStock = async (menuId, currentStatus) => {
    const nextStatus = !currentStatus;
    const targetBranch = activeStockBranch;

    setMenuList((prev) =>
      prev.map((m) => {
        if (m.id !== menuId) return m;
        const nextMap = Object.assign({}, m.stockByBranch || {}, {
          [targetBranch]: nextStatus,
        });
        return {
          ...m,
          stockByBranch: nextMap,
          tersedia: nextStatus,
        };
      })
    );

    try {
      const res = await timKopiApi.postAction({
        action: 'toggleMenuStock',
        menu_id: menuId,
        branch_id: targetBranch,
        tersedia: nextStatus,
      });
      if (res?.error) {
        alert('Gagal menyimpan stok per cabang ke Google Sheets: ' + res.error);
        fetchAllAdminData(true);
      }
    } catch (e) {
      alert('Terjadi kendala saat memperbarui stok menu.');
      fetchAllAdminData(true);
    }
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

  const activeBranchScope =
    authSession.role === 'kasir' ? authSession.branchName : selectedBranchFilter;

  const branchScopedOrders = orders.filter((o) =>
    activeBranchScope === 'Semua'
      ? true
      : String(o.cabang || '').toLowerCase().includes(activeBranchScope.toLowerCase())
  );

  const displayedOrders = branchScopedOrders.filter((o) => {
    const st = String(o.status || 'Menunggu').toLowerCase();
    if (orderStatusFilter === 'Aktif') return st !== 'selesai';
    if (orderStatusFilter === 'Selesai') return st === 'selesai';
    return true;
  });

  const filteredReservasi = reservasi.filter((r) =>
    activeBranchScope === 'Semua'
      ? true
      : String(r.cabang || '').toLowerCase().includes(activeBranchScope.toLowerCase())
  );

  const filteredStockMenu = menuList.filter(
    (m) =>
      String(m.nama || '').toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
      String(m.kategori || '').toLowerCase().includes(menuSearchQuery.toLowerCase())
  );

  const completedTodayOrders = branchScopedOrders.filter(
    (o) => String(o.status || '').toLowerCase() === 'selesai' && isOrderFromToday(o)
  );
  const omzetHariIni = completedTodayOrders.reduce(
    (sum, o) => sum + Number(o.total || 0),
    0
  );

  const unavailableCount = menuList.filter(
    (m) => !getItemStockByBranch(m, activeStockBranch)
  ).length;

  const activeStockBranchLabel =
    CABANG_LIST.find((c) => c.id === activeStockBranch)?.nama || activeStockBranch;

  const baseOrigin = window.location.origin;
  const generatedTables = [];
  const startNum = Math.max(1, Number(qrTableStart) || 1);
  const endNum = Math.max(startNum, Math.min(50, Number(qrTableEnd) || startNum));
  for (let i = startNum; i <= endNum; i++) {
    generatedTables.push(String(i).padStart(2, '0'));
  }

  const receiptItemsList = receiptOrder ? parseOrderItems(receiptOrder.items || receiptOrder.items_json) : null;

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#1E1611] pb-16 print:bg-white print:pb-0">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          ${
            receiptOrder
              ? `
            #printable-receipt-area, #printable-receipt-area * { visibility: visible; }
            #printable-receipt-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 58mm;
              padding: 4mm;
              background: #FFFFFF;
              color: #000000;
              font-family: 'Courier New', Courier, monospace;
            }
          `
              : `
            #printable-qr-area, #printable-qr-area * { visibility: visible; }
            #printable-qr-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
          `
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {receiptOrder && (
        <div id="printable-receipt-area" className="hidden print:block text-black text-[11px] leading-snug">
          <div className="text-center border-b border-dashed border-black pb-2 mb-2">
            <p className="font-bold text-sm uppercase">TIM KOPI ROASTERY</p>
            <p className="font-bold uppercase">CABANG {receiptOrder.cabang}</p>
            <p className="text-[10px]">Kopi Enak, Harga Merakyat</p>
          </div>

          <div className="border-b border-dashed border-black pb-2 mb-2 space-y-0.5 text-[10px]">
            <p>No Order : {receiptOrder.order_id}</p>
            <p>Waktu    : {receiptOrder.waktu || new Date().toLocaleString('id-ID')}</p>
            <p>Tipe     : {receiptOrder.tipe_order}</p>
            {receiptOrder.no_meja && receiptOrder.no_meja !== '-' && (
              <p className="font-bold text-xs">MEJA     : {receiptOrder.no_meja}</p>
            )}
            <p>Pemesan  : {receiptOrder.nama_pemesan}</p>
          </div>

          <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1.5">
            {receiptItemsList ? (
              receiptItemsList.map((it, idx) => (
                <div key={idx}>
                  <p className="font-bold">{it.nama}</p>
                  <div className="flex justify-between text-[10px]">
                    <span>
                      {it.qty} x Rp {Number(it.harga).toLocaleString('id-ID')}
                    </span>
                    <span>Rp {Number(it.harga * it.qty).toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))
            ) : (
              <p>{String(receiptOrder.items || receiptOrder.items_json || '-')}</p>
            )}
          </div>

          {receiptOrder.catatan && receiptOrder.catatan !== '-' && (
            <div className="border-b border-dashed border-black pb-2 mb-2 text-[10px]">
              <p className="font-bold">CATATAN BARISTA/DAPUR:</p>
              <p>{receiptOrder.catatan}</p>
            </div>
          )}

          <div className="space-y-0.5 mb-3">
            <div className="flex justify-between font-bold text-xs">
              <span>TOTAL</span>
              <span>Rp {Number(receiptOrder.total || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-[10px]">
              <span>Pembayaran</span>
              <span>{receiptOrder.metode_bayar}</span>
            </div>
          </div>

          <div className="text-center border-t border-dashed border-black pt-2 text-[10px]">
            <p>Terima kasih telah berkunjung!</p>
            <p>@timkopi.id</p>
          </div>
        </div>
      )}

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
                Background Live Sync aktif (8 dtk) • {authSession.role === 'owner' ? 'Akses Lintas 4 Cabang' : `Terkunci Khusus Cabang ${authSession.branchName}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextState = !soundEnabled;
                setSoundEnabled(nextState);
                if (nextState) {
                  audioUnlocked = true;
                  requestBrowserNotificationPermission();
                  playCustomBellAlert();
                }
              }}
              title="Bunyi & Pop-up Notifikasi Pesanan Baru (bel-order.mp3)"
              className={`border text-xs font-bold px-3 py-2 rounded-full transition ${
                soundEnabled
                  ? 'bg-[#E9F5EE] border-[#B8DEC7] text-[#1F7A44]'
                  : 'bg-[#FAF7F2] border-[#D6CBB9] text-[#7A6B5D]'
              }`}
            >
              {soundEnabled ? '🔔 Bel Aktif' : '🔕 Bisukan'}
            </button>

            {soundEnabled && (
              <button
                type="button"
                onClick={() => {
                  requestBrowserNotificationPermission();
                  playCustomBellAlert();
                  triggerBrowserPopupNotification(
                    '☕ Tes Bel Tim Kopi!',
                    'Suara bel-order.mp3 dan pop-up notifikasi latar belakang aktif.',
                    () => setActiveTab('orders')
                  );
                }}
                title="Tes suara bel-order.mp3 & pop-up notifikasi"
                className="bg-[#EFE5D8] hover:bg-[#E2D1BC] border border-[#DEC9AF] text-[#8C4E18] text-xs font-bold px-3 py-2 rounded-full transition"
              >
                🔊 Tes
              </button>
            )}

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
        {/* ALERT STRIP PESANAN BARU */}
        {newOrderAlertIds.length > 0 && (
          <div className="no-print mb-4 bg-[#EFE5D8] border border-[#A86224]/50 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 shadow-xs">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#A86224]">
                🔔 Pesanan Baru Masuk!
              </p>
              <p className="text-sm font-bold text-[#1E1611]">
                Order: {newOrderAlertIds.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playCustomBellAlert();
                  setActiveTab('orders');
                }}
                className="bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] text-xs font-bold px-3.5 py-2 rounded-full transition"
              >
                Lihat Pesanan &amp; Bunyikan
              </button>
              <button
                type="button"
                onClick={() => setNewOrderAlertIds([])}
                className="bg-[#FAF7F2] border border-[#D6CBB9] text-[#5C4D40] hover:text-[#1E1611] text-xs font-bold px-3 py-2 rounded-full transition"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* ALERT STRIP RESERVASI BARU */}
        {newReservasiAlertIds.length > 0 && (
          <div className="no-print mb-4 bg-[#E9F5EE] border border-[#1F7A44]/40 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 shadow-xs">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1F7A44]">
                📅 Reservasi Baru Masuk!
              </p>
              <p className="text-sm font-bold text-[#1E1611]">
                Booking: {newReservasiAlertIds.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playCustomBellAlert();
                  setActiveTab('reservasi');
                }}
                className="bg-[#1F7A44] hover:bg-[#176135] text-white text-xs font-bold px-3.5 py-2 rounded-full transition"
              >
                Lihat Reservasi
              </button>
              <button
                type="button"
                onClick={() => setNewReservasiAlertIds([])}
                className="bg-[#FAF7F2] border border-[#D6CBB9] text-[#5C4D40] hover:text-[#1E1611] text-xs font-bold px-3 py-2 rounded-full transition"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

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
              {branchScopedOrders.length}
            </p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">Data Reservasi</p>
            <p style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#A86224] mt-1">
              {filteredReservasi.length}
            </p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">
              Menu Habis ({activeStockBranchLabel})
            </p>
            <p style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#B83232] mt-1">
              {unavailableCount}
            </p>
          </div>
        </div>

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
            🧾 Pesanan Masuk ({branchScopedOrders.length})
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
            ☕ Stok Menu ({menuList.length})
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

        {activeTab === 'orders' && (
          <div className="no-print bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EAE2D6]">
              <div>
                <h2 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                  Antrean Pesanan {activeBranchScope !== 'Semua' ? `— ${activeBranchScope}` : ''}
                </h2>
                <p className="text-xs text-[#6E5F51]">
                  Menampilkan {displayedOrders.length} dari {branchScopedOrders.length} pesanan masuk.
                </p>
              </div>

              <div className="flex gap-1.5 bg-[#EFE9DF] p-1 rounded-full border border-[#DFD6C7]">
                {['Semua', 'Aktif', 'Selesai'].map((stLabel) => (
                  <button
                    key={stLabel}
                    type="button"
                    onClick={() => setOrderStatusFilter(stLabel)}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
                      orderStatusFilter === stLabel
                        ? 'bg-[#1E1611] text-[#FAF7F2]'
                        : 'text-[#6E5F51] hover:text-[#1E1611]'
                    }`}
                  >
                    {stLabel === 'Aktif' ? 'Belum Selesai' : stLabel}
                  </button>
                ))}
              </div>
            </div>

            {displayedOrders.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-3xl mb-2">🧾</p>
                <p className="text-sm font-bold text-[#1E1611]">
                  Belum ada pesanan {orderStatusFilter !== 'Semua' ? `berstatus "${orderStatusFilter}"` : ''} {authSession.role === 'kasir' ? `di cabang ${authSession.branchName}` : ''}
                </p>
                <p className="text-xs text-[#7A6B5D] mt-1">
                  Pesanan dari pelanggan cabang ini akan muncul otomatis tanpa perlu reload halaman.
                </p>
              </div>
            ) : (
              <div className="max-h-[64vh] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedOrders.map((ord, idx) => {
                  const parsedItems = parseOrderItems(ord.items || ord.items_json);
                  const isDeleting = deletingOrderId === ord.order_id;
                  return (
                    <div
                      key={ord.order_id || idx}
                      className="bg-[#F5F1EB]/70 border border-[#DFD6C7] rounded-2xl p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 border-b border-dashed border-[#D6CBB9] pb-2.5 mb-2.5">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A86224]">
                              {ord.cabang} • {ord.tipe_order} {ord.no_meja && ord.no_meja !== '-' ? `(Meja ${ord.no_meja})` : ''}
                            </span>
                            <h3 className="font-extrabold text-base text-[#1E1611]">
                              {ord.nama_pemesan} <span className="text-xs font-normal text-[#7A6B5D]">({ord.order_id})</span>
                            </h3>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                              String(ord.status || '').toLowerCase() === 'selesai'
                                ? 'bg-[#E9F5EE] text-[#1F7A44]'
                                : 'bg-[#EFE5D8] text-[#9A561A]'
                            }`}
                          >
                            {ord.status || 'Menunggu'}
                          </span>
                        </div>

                        <div className="text-xs text-[#4A3D32] space-y-1 mb-2.5">
                          {parsedItems ? (
                            parsedItems.map((it, i) => (
                              <p key={i}>
                                - {it.nama} <strong>({it.qty}x)</strong> — Rp {Number(it.harga * it.qty).toLocaleString('id-ID')}
                              </p>
                            ))
                          ) : (
                            <p>{String(ord.items || ord.items_json || '-')}</p>
                          )}
                        </div>

                        {ord.catatan && ord.catatan !== '-' && (
                          <p className="text-[11px] bg-[#FAF7F2] border border-[#E5DDD0] text-[#5C4D40] px-3 py-1.5 rounded-lg mb-2.5">
                            📝 Catatan: {ord.catatan}
                          </p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-[#E3DBD0] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-[10px] text-[#7A6B5D]">{ord.metode_bayar}</p>
                          <p className="font-extrabold text-sm text-[#1E1611]">
                            Rp {Number(ord.total || 0).toLocaleString('id-ID')}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePrintReceipt(ord)}
                            title="Cetak Struk Thermal 58mm / 80mm"
                            className="bg-[#FAF7F2] hover:bg-[#EAE3D8] border border-[#D4C8B8] text-[#1E1611] text-xs font-bold px-2.5 py-1.5 rounded-full transition"
                          >
                            🖨️ Struk
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(ord.order_id, 'Diproses')}
                            className="bg-[#EFE5D8] hover:bg-[#E2D1BC] text-[#8C4E18] text-xs font-bold px-2.5 py-1.5 rounded-full transition"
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
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteOrder(ord)}
                            title="Hapus Pesanan"
                            className="bg-[#FBEAEA] hover:bg-[#F5D6D6] border border-[#EBC2C2] text-[#B83232] text-xs font-bold px-2.5 py-1.5 rounded-full transition disabled:opacity-60"
                          >
                            {isDeleting ? '...' : '🗑️ Hapus'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reservasi' && (
          <div className="no-print bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-5 sm:p-6 shadow-xs">
            <div className="pb-4 mb-4 border-b border-[#EAE2D6]">
              <h2 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                Daftar Reservasi &amp; Booking Tempat
              </h2>
              <p className="text-xs text-[#6E5F51]">
                Total {filteredReservasi.length} jadwal reservasi tercatat.
              </p>
            </div>

            {filteredReservasi.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-3xl mb-2">📅</p>
                <p className="text-sm font-bold text-[#1E1611]">
                  Belum ada jadwal reservasi {authSession.role === 'kasir' ? `di cabang ${authSession.branchName}` : ''}
                </p>
                <p className="text-xs text-[#7A6B5D] mt-1">
                  Reservasi meja atau acara #Bukber dari pelanggan akan otomatis muncul di sini.
                </p>
              </div>
            ) : (
              <div className="max-h-[64vh] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredReservasi.map((rsv, idx) => (
                  <div
                    key={rsv.kode_booking || idx}
                    className="bg-[#F5F1EB]/70 border border-[#DFD6C7] rounded-2xl p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start border-b border-dashed border-[#D6CBB9] pb-2.5 mb-2.5">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A86224]">
                            {rsv.cabang} • {rsv.area}
                          </span>
                          <h3 className="font-extrabold text-base text-[#1E1611]">
                            {rsv.nama_pemesan} ({rsv.jumlah_orang} Orang)
                          </h3>
                        </div>
                        <span className="bg-[#EFE5D8] text-[#9A561A] text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0">
                          {rsv.status || 'Menunggu Konfirmasi'}
                        </span>
                      </div>

                      <div className="text-xs text-[#4A3D32] space-y-1 mb-3">
                        <p>📅 <strong>{rsv.tanggal_acara}</strong> pukul <strong>{rsv.jam_acara} WIB</strong></p>
                        <p>📱 WhatsApp: <strong>{rsv.no_wa}</strong></p>
                        <p>🍽️ Pre-Order: {rsv.preorder_menu || '-'}</p>
                        <p>📝 Catatan: {rsv.catatan || '-'}</p>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2.5 border-t border-[#E3DBD0]">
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

        {activeTab === 'stok' && (
          <div className="no-print bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EAE2D6]">
              <div>
                <h2 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                  Kontrol Ketersediaan Menu — {activeStockBranchLabel}
                </h2>
                <p className="text-xs text-[#6E5F51]">
                  Perubahan stok berlaku khusus untuk cabang <strong>{activeStockBranchLabel}</strong> tanpa memengaruhi cabang lain.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {authSession.role === 'owner' ? (
                  <select
                    value={stockBranchId}
                    onChange={(e) => setStockBranchId(e.target.value)}
                    className="bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl px-3.5 py-2 text-xs font-bold text-[#1E1611] outline-none focus:border-[#A86224]"
                  >
                    {CABANG_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        Cabang: {c.nama}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="inline-flex items-center bg-[#EFE5D8] border border-[#DEC9AF] text-[#8C4E18] text-xs font-bold px-3.5 py-2 rounded-xl">
                    🔒 Cabang {authSession.branchName}
                  </div>
                )}

                <input
                  type="text"
                  value={menuSearchQuery}
                  onChange={(e) => setMenuSearchQuery(e.target.value)}
                  placeholder="🔍 Cari nama menu..."
                  className="w-full sm:w-56 bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl px-3.5 py-2 text-xs text-[#1E1611] placeholder-[#9A8B7C] outline-none focus:border-[#A86224]"
                />
              </div>
            </div>

            {filteredStockMenu.length === 0 ? (
              <p className="text-xs text-[#7A6B5D] py-10 text-center">
                {menuList.length === 0
                  ? 'Data menu belum terhubung ke server atau masih memuat.'
                  : 'Menu yang dicari tidak ditemukan.'}
              </p>
            ) : (
              <div className="max-h-[64vh] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredStockMenu.map((item) => {
                  const isAvailable = getItemStockByBranch(item, activeStockBranch);
                  return (
                    <div
                      key={item.id}
                      className={`border rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition ${
                        isAvailable
                          ? 'bg-[#F5F1EB]/60 border-[#E2D9CC]'
                          : 'bg-[#FBEAEA]/40 border-[#EBC2C2]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#1E1611] truncate">{item.nama}</p>
                        <p className="text-xs text-[#7A6B5D]">
                          {item.kategori} • Rp {Number(item.harga || 0).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleMenuStock(item.id, isAvailable)}
                        className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                          isAvailable
                            ? 'bg-[#E9F5EE] text-[#1F7A44] border border-[#B8DEC7] hover:bg-[#D9EFE2]'
                            : 'bg-[#FBEAEA] text-[#B83232] border border-[#EBC2C2] hover:bg-[#F6D6D6]'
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
                onClick={() => {
                  setReceiptOrder(null);
                  setTimeout(() => window.print(), 100);
                }}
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
