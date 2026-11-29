import React, { useState, useEffect } from 'react';
import { timKopiApi } from '../gasApi';

const DRAFT_KEY = "timkopi_checkout_draft_v2";
const DEFAULT_WA = "6281958085966";

const LOGO_URL = "/logo tim kopi.jpeg";

const FALLBACK_CABANG = [
  {
    id: 'sukajati',
    nama: 'Sukajati',
    tag: 'CABANG UTAMA',
    jam_buka: '14:00',
    jam_tutup: '23:00',
    wa_admin: DEFAULT_WA,
    alamat: 'Sukajati, Haurgeulis, Indramayu',
    deskripsi: 'Ruang lega dengan suasana hangat, area indoor & outdoor, Wi-Fi cepat, dan menu lengkap.',
    image: '/Tim Kopi Sukajati.jpeg',
    status: 'BUKA',
    maps_url: 'https://www.google.com/maps/search/Tim+Kopi+Sukajati+Indramayu',
  },
  {
    id: 'tpk-vintage',
    nama: 'TPK Vintage',
    tag: 'VINTAGE ROASTERY',
    jam_buka: '10:00',
    jam_tutup: '23:00',
    wa_admin: DEFAULT_WA,
    alamat: 'TPK Vintage, Indramayu',
    deskripsi: 'Konsep klasik nyaman untuk ngopi pagi, kerja santai, hingga kumpul sore.',
    image: '/Tim Kopi TPK.jpeg',
    status: 'BUKA',
    maps_url: 'https://www.google.com/maps/search/Tim+Kopi+TPK+Vintage+Indramayu',
  },
  {
    id: 'express-cipancuh',
    nama: "Express x Nge'es",
    tag: 'GRAB & CHILL',
    jam_buka: '16:30',
    jam_tutup: '24:00',
    wa_admin: DEFAULT_WA,
    alamat: 'Cipancuh, Haurgeulis, Indramayu',
    deskripsi: 'Sajian cepat nan menyegarkan untuk teman nongkrong malam dan take-away praktis.',
    image: "/Tim Kopi Express x Nge'es.jpeg",
    status: 'BUKA',
    maps_url: 'https://www.google.com/maps/search/Tim+Kopi+Cipancuh+Indramayu',
  },
  {
    id: 'wanguk',
    nama: 'Wanguk',
    tag: 'COZY SPOT',
    jam_buka: '14:00',
    jam_tutup: '23:00',
    wa_admin: DEFAULT_WA,
    alamat: 'Wanguk, Anjatan, Indramayu',
    deskripsi: 'Tempat singgah favorit dengan racikan kopi pilihan dan aneka rice bowl hangat.',
    image: '/Tim Kopi Wanguk.jpeg',
    status: 'BUKA',
    maps_url: 'https://www.google.com/maps/search/Tim+Kopi+Wanguk+Indramayu',
  },
];

const FALLBACK_MENU = [
  { id: 'DRK-01', nama: 'Choco Latte Crumble', kategori: 'Signature', harga: 18000, deskripsi: 'Perpaduan cokelat creamy dengan topping KitKat crumble', badge: 'NEW MENU', variants: ['ICE', 'HOT'], tersedia: true },
  { id: 'DRK-02', nama: 'Pistachio Latte', kategori: 'Signature', harga: 20000, deskripsi: 'Espresso dengan susu lembut dan saus pistachio autentik', badge: 'NEW MENU', variants: ['ICE', 'HOT'], tersedia: true },
  { id: 'DRK-03', nama: 'Pistachio Creamy', kategori: 'Non-Kopi', harga: 18000, deskripsi: 'Minuman non-kopi rasa pistachio manis dan gurih', badge: 'FAVORIT', variants: ['ICE'], tersedia: true },
  { id: 'DRK-04', nama: 'Tim Kopi Susu', kategori: 'Kopi', harga: 15000, deskripsi: 'Kopi susu gula aren khas Tim Kopi Roastery', badge: 'BEST SELLER', variants: ['ICE', 'HOT'], tersedia: true },
  { id: 'DRK-05', nama: 'Cappuccino', kategori: 'Kopi', harga: 16000, deskripsi: 'Espresso pilihan dengan steamed milk lembut dan foam tebal', badge: '', variants: ['ICE', 'HOT'], tersedia: true },
  { id: 'DRK-06', nama: 'Matcha Latte', kategori: 'Non-Kopi', harga: 17000, deskripsi: 'Pure ceremonial matcha dengan susu segar creamy', badge: '', variants: ['ICE', 'HOT'], tersedia: true },
  { id: 'RB-01', nama: 'Katsu Saus Teriyaki', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken katsu renyah dengan saus teriyaki gurih dan nasi hangat', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-02', nama: 'Katsu Saus + Mayo', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken katsu dengan saus spesial dan mayones creamy', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-03', nama: 'Katsu Saus BBQ', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken katsu dengan saus BBQ smoky pedas manis', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-04', nama: 'Katsu Saus Lada Hitam', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken katsu dengan saus lada hitam aromatik', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-05', nama: 'Paru Oseng Mercon', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Paru sapi empuk dioseng bumbu mercon pedas nampol', badge: 'PEDAS', variants: [], tersedia: true },
  { id: 'RB-06', nama: 'Sosis Baso Mercon', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Potongan sosis dan bakso dengan tumisan sambal mercon', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-07', nama: 'Ayam Mercon', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Daging ayam fillet dengan sambal mercon pedas gurih', badge: 'FAVORIT', variants: [], tersedia: true },
  { id: 'RB-08', nama: 'Ayam Teriyaki', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Potongan ayam lembut dimasak dengan saus teriyaki Jepang', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-09', nama: 'Ayam Sambel Ijo', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Ayam suwir/potong dengan sambal cabai rawit hijau segar', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-10', nama: 'Chicken Pop Saus Teriyaki', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Bite-size chicken pop renyah siram saus teriyaki', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-11', nama: 'Chicken Pop Saus + Mayo', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken pop gurih dengan paduan saus dan mayo', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-12', nama: 'Chicken Pop Saus BBQ', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken pop renyah berbalut saus BBQ', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-13', nama: 'Chicken Pop Saus Lada Hitam', kategori: 'Rice Bowl', harga: 19000, deskripsi: 'Chicken pop renyah dengan siraman saus lada hitam', badge: '19K', variants: [], tersedia: true },
  { id: 'RB-14', nama: 'Cumi Sambal Ijo', kategori: 'Rice Bowl', harga: 25000, deskripsi: 'Cumi gurih tumis sambal hijau pedas segar', badge: '25K', variants: [], tersedia: true },
  { id: 'RB-15', nama: 'Cumi Sambal Mercon', kategori: 'Rice Bowl', harga: 25000, deskripsi: 'Cumi tumis cabai mercon pedas menggugah selera', badge: '25K', variants: [], tersedia: true },
  { id: 'RB-16', nama: 'Beef Teriyaki', kategori: 'Rice Bowl', harga: 30000, deskripsi: 'Irisan daging sapi premium dengan saus teriyaki', badge: '30K', variants: [], tersedia: true },
  { id: 'RB-17', nama: 'Beef Mercon', kategori: 'Rice Bowl', harga: 30000, deskripsi: 'Daging sapi slice pedas bumbu mercon', badge: '30K', variants: [], tersedia: true },
  { id: 'RB-18', nama: 'Beef Sambal Ijo', kategori: 'Rice Bowl', harga: 30000, deskripsi: 'Daging sapi slice lembut dengan sambal cabai hijau', badge: '30K', variants: [], tersedia: true },
  { id: 'SNK-01', nama: 'Dimsum Kuah', kategori: 'Makanan & Snack', harga: 15000, deskripsi: 'Dimsum ayam hangat dengan siraman kuah chili oil gurih', badge: 'FAVORIT', variants: [], tersedia: true },
  { id: 'SNK-02', nama: 'Cireng Bumbu Rujak', kategori: 'Makanan & Snack', harga: 12000, deskripsi: 'Cireng renyah di luar kenyal di dalam dengan bumbu rujak', badge: 'SNACK', variants: [], tersedia: true },
  { id: 'SNK-03', nama: 'Croissant Almond', kategori: 'Makanan & Snack', harga: 18000, deskripsi: 'Pastry renyah berlapis dengan topping almond panggang', badge: '', variants: [], tersedia: true },
];

const isManualPageReload = () => {
  try {
    const navEntries = performance.getEntriesByType?.('navigation');
    if (navEntries && navEntries.length > 0) return navEntries[0].type === 'reload';
    if (performance.navigation) return performance.navigation.type === 1;
  } catch (e) {}
  return false;
};

const loadDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const validCart = Array.isArray(parsed.cart) ? parsed.cart : [];
    if (validCart.length === 0 && isManualPageReload()) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed;
  } catch (e) {
    return null;
  }
};

const checkBranchOpenNow = (cabang) => {
  if (!cabang) return true;
  if (String(cabang.status || '').toUpperCase() === 'TUTUP') return false;
  try {
    const now = new Date();
    const curMins = now.getHours() * 60 + now.getMinutes();
    const [openH, openM] = String(cabang.jam_buka || '10:00').split(':').map(Number);
    const [closeH, closeM] = String(cabang.jam_tutup || '23:00').split(':').map(Number);
    const startMins = openH * 60 + (openM || 0);
    const endMins = closeH === 24 ? 1440 : closeH * 60 + (closeM || 0);
    return curMins >= startMins && curMins < endMins;
  } catch (e) {
    return true;
  }
};

const serifStyle = { fontFamily: "'Playfair Display', Georgia, serif" };

export default function HomePage() {
  const urlParams = new URLSearchParams(window.location.search);
  const qrCabangParam = (urlParams.get('cabang') || '').toLowerCase().trim();
  const qrMejaParam = (urlParams.get('meja') || '').trim();
  const isQrTableMode = Boolean(qrCabangParam && qrMejaParam);

  const [initialDraft] = useState(() => loadDraft());
  const [branches, setBranches] = useState(FALLBACK_CABANG);
  const [menuList, setMenuList] = useState(FALLBACK_MENU);

  const [selectedBranchId, setSelectedBranchId] = useState(
    () => qrCabangParam || initialDraft?.selectedBranchId || ''
  );
  const [activeTab, setActiveTab] = useState('menu');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState({});

  const [tableNumber, setTableNumber] = useState(() => qrMejaParam || initialDraft?.tableNumber || '');
  const [orderType, setOrderType] = useState(() =>
    isQrTableMode ? 'Dine-In (QR Meja)' : initialDraft?.orderType || 'Take-Away'
  );
  const [cart, setCart] = useState(() => initialDraft?.cart || []);
  const [isCartOpen, setIsCartOpen] = useState(() => Boolean(initialDraft?.isCartOpen));
  const [customerName, setCustomerName] = useState(() => initialDraft?.customerName || '');
  const [customerWa, setCustomerWa] = useState(() => initialDraft?.customerWa || '');
  const [orderNote, setOrderNote] = useState(() => initialDraft?.orderNote || '');
  const [paymentMethod, setPaymentMethod] = useState(() => initialDraft?.paymentMethod || 'Bayar di Kasir');
  const [paymentProof, setPaymentProof] = useState(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);

  const [rsvArea, setRsvArea] = useState('Indoor');
  const [rsvDate, setRsvDate] = useState('');
  const [rsvTime, setRsvTime] = useState('17:30');
  const [rsvPax, setRsvPax] = useState(4);
  const [rsvName, setRsvName] = useState('');
  const [rsvWa, setRsvWa] = useState('');
  const [rsvPreorder, setRsvPreorder] = useState('');
  const [rsvNote, setRsvNote] = useState('');
  const [submittingRsv, setSubmittingRsv] = useState(false);
  const [rsvSuccess, setRsvSuccess] = useState(null);

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const res = await timKopiApi.getInitData();
        if (Array.isArray(res?.cabang) && res.cabang.length > 0) {
          setBranches((prev) =>
            res.cabang.map((srv) => {
              const localMatch = prev.find((p) => String(p.id).toLowerCase() === String(srv.id).toLowerCase()) || {};
              return { ...localMatch, ...srv };
            })
          );
        }
        if (Array.isArray(res?.menu) && res.menu.length > 0) {
          setMenuList(
            res.menu.map((m) => ({
              ...m,
              harga: Number(m.harga || 0),
              variants: Array.isArray(m.variants)
                ? m.variants
                : ['Signature', 'Kopi', 'Non-Kopi', 'Coffee'].includes(m.kategori)
                ? ['ICE', 'HOT']
                : [],
              tersedia: String(m.tersedia).toUpperCase() !== 'FALSE',
            }))
          );
        }
      } catch (err) {
        // Tetap gunakan data bawaan jika offline
      }
    };
    fetchInit();
  }, []);

  useEffect(() => {
    try {
      const hasContent =
        cart.length > 0 || customerName.trim() !== '' || customerWa.trim() !== '' || isCartOpen;
      if (!hasContent) {
        localStorage.removeItem(DRAFT_KEY);
        return;
      }
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          selectedBranchId,
          tableNumber,
          orderType,
          cart,
          isCartOpen,
          customerName,
          customerWa,
          orderNote,
          paymentMethod,
        })
      );
    } catch (e) {}
  }, [selectedBranchId, tableNumber, orderType, cart, isCartOpen, customerName, customerWa, orderNote, paymentMethod]);

  const activeBranchObj =
    branches.find((b) => String(b.id).toLowerCase() === String(selectedBranchId).toLowerCase()) || null;

  const handleSelectBranchCard = (branchId) => {
    if (selectedBranchId && selectedBranchId !== branchId && cart.length > 0) {
      const ok = window.confirm('Ganti cabang akan mengosongkan keranjang sebelumnya. Lanjutkan?');
      if (!ok) return;
      setCart([]);
    }
    setSelectedBranchId(branchId);
    setActiveTab('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToBranchSelector = () => {
    if (isQrTableMode) return;
    setSelectedBranchId('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categories = ['Semua', ...Array.from(new Set(menuList.map((m) => m.kategori)))];

  const filteredMenu = menuList.filter((item) => {
    const matchCat = selectedCategory === 'Semua' || item.kategori === selectedCategory;
    const matchSearch =
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.deskripsi || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const getActiveVariant = (item) => {
    if (!item.variants || item.variants.length === 0) return '';
    return selectedVariants[item.id] || item.variants[0];
  };

  const addToCart = (item) => {
    if (!item.tersedia) return;
    const variant = getActiveVariant(item);
    const cartKey = variant ? `${item.id}__${variant}` : item.id;
    const displayName = variant ? `${item.nama} (${variant})` : item.nama;

    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => c.cartKey === cartKey);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx] = { ...updated[existingIdx], qty: updated[existingIdx].qty + 1 };
        return updated;
      }
      return [...prev, { ...item, cartKey, nama: displayName, qty: 1 }];
    });
  };

  const updateQty = (cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.cartKey === cartKey ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.harga * i.qty, 0);

  const fileToCompressedDataUrl = (file) =>
    new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 800;
          const scale = img.width > maxW ? maxW / img.width : 1;
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = () => resolve('');
        img.src = ev.target.result;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return alert('Keranjang masih kosong!');
    if (!customerName.trim()) return alert('Masukkan nama pemesan terlebih dahulu.');
    if (orderType.includes('Dine-In') && !tableNumber.trim()) {
      return alert('Masukkan nomor meja kamu.');
    }
    if (paymentMethod === 'QRIS Website' && !paymentProof) {
      return alert('Silakan upload bukti pembayaran QRIS terlebih dahulu.');
    }

    setSubmittingOrder(true);
    const generatedId = `TK-${new Date().getDate()}${new Date().getHours()}-${Math.floor(100 + Math.random() * 900)}`;

    try {
      const proofBase64 = paymentMethod === 'QRIS Website' ? await fileToCompressedDataUrl(paymentProof) : '';
      const payload = {
        action: 'createOrder',
        order_id: generatedId,
        cabang: activeBranchObj?.nama || selectedBranchId,
        tipe_order: orderType,
        no_meja: orderType.includes('Dine-In') ? tableNumber.trim() : '-',
        nama_pemesan: customerName.trim(),
        no_wa: customerWa.trim(),
        items: cart.map((c) => ({ nama: c.nama, qty: c.qty, harga: c.harga })),
        catatan: orderNote.trim() || '-',
        total: totalPrice,
        metode_bayar: paymentMethod,
        proof_base64: proofBase64,
      };

      const res = await timKopiApi.postAction(payload);
      const finalOrderId = res?.order_id || generatedId;
      const targetWa = String(activeBranchObj?.wa_admin || DEFAULT_WA).replace(/[^0-9]/g, '');

      const itemsText = cart
        .map((c) => `• ${c.nama} (${c.qty}x) — Rp ${(c.harga * c.qty).toLocaleString('id-ID')}`)
        .join('\n');

      const waText =
        `Halo Kasir *Tim Kopi (${activeBranchObj?.nama})*! ☕\n` +
        `Saya baru saja membuat pesanan melalui website:\n\n` +
        `🧾 *Kode Order:* ${finalOrderId}\n` +
        `📍 *Tipe:* ${orderType}${orderType.includes('Dine-In') ? ` (Meja ${tableNumber})` : ''}\n` +
        `👤 *Nama:* ${customerName.trim()}\n` +
        `💳 *Pembayaran:* ${paymentMethod}\n\n` +
        `🛒 *Daftar Pesanan:*\n${itemsText}\n\n` +
        `📝 *Catatan:* ${orderNote.trim() || '-'}\n` +
        `💰 *Total:* Rp ${totalPrice.toLocaleString('id-ID')}\n\n` +
        `Mohon diproses ya kak, terima kasih! 🙏`;

      const waUrl = `https://wa.me/${targetWa}?text=${encodeURIComponent(waText)}`;

      localStorage.removeItem(DRAFT_KEY);
      setCart([]);
      setIsCartOpen(false);
      setPaymentProof(null);
      setOrderNote('');
      setOrderSuccess({
        orderId: finalOrderId,
        branchName: activeBranchObj?.nama,
        orderType,
        tableNumber,
        totalPrice,
        paymentMethod,
        waUrl,
      });
    } catch (err) {
      alert('Terjadi kendala saat mengirim pesanan. Coba lagi.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleReservasiSubmit = async (e) => {
    e.preventDefault();
    if (!rsvName.trim() || !rsvDate || !rsvWa.trim()) {
      return alert('Lengkapi nama, tanggal acara, dan nomor WhatsApp.');
    }

    setSubmittingRsv(true);
    const branchObj = activeBranchObj || branches[0];

    try {
      const res = await timKopiApi.postAction({
        action: 'createReservasi',
        cabang: branchObj?.nama,
        area: rsvArea,
        tanggal_acara: rsvDate,
        jam_acara: rsvTime,
        jumlah_orang: Number(rsvPax),
        nama_pemesan: rsvName.trim(),
        no_wa: rsvWa.trim(),
        preorder_menu: rsvPreorder.trim() || '-',
        catatan: rsvNote.trim() || '-',
      });

      const bookingCode = res?.kode_booking || `RSV-${Math.floor(1000 + Math.random() * 9000)}`;
      const targetWa = String(branchObj?.wa_admin || DEFAULT_WA).replace(/[^0-9]/g, '');
      const waMsg =
        `Halo Admin Reservasi *Tim Kopi (${branchObj?.nama})*! ☕✨\n` +
        `Saya ingin konfirmasi booking tempat dengan detail berikut:\n\n` +
        `🎟️ *Kode Booking:* ${bookingCode}\n` +
        `🏠 *Cabang:* ${branchObj?.nama}\n` +
        `🪑 *Area:* ${rsvArea}\n` +
        `📅 *Tanggal & Jam:* ${rsvDate} pukul ${rsvTime} WIB\n` +
        `👥 *Jumlah Orang:* ${rsvPax} orang\n` +
        `👤 *Atas Nama:* ${rsvName.trim()}\n` +
        `🍽️ *Pre-Order Menu:* ${rsvPreorder.trim() || '-'}\n` +
        `📝 *Catatan:* ${rsvNote.trim() || '-'}\n\n` +
        `Mohon info ketersediaan tempatnya ya kak, terima kasih! 🙏`;

      const waUrl = `https://wa.me/${targetWa}?text=${encodeURIComponent(waMsg)}`;
      setRsvSuccess({
        bookingCode,
        branchName: branchObj?.nama,
        date: rsvDate,
        time: rsvTime,
        pax: rsvPax,
        waUrl,
      });
    } catch (err) {
      alert('Gagal mengirim reservasi.');
    } finally {
      setSubmittingRsv(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#1E1611] selection:bg-[#C87A32] selection:text-white">
      {/* HEADER EDITORIAL WARM CREAM */}
      <header className="sticky top-0 z-30 bg-[#F5F1EB]/95 backdrop-blur-md border-b border-[#E3DBD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToBranchSelector}
            className="flex items-center gap-3 text-left group"
          >
            <img
              src={encodeURI(LOGO_URL)}
              alt="Logo Tim Kopi"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-10 h-10 rounded-full object-cover border border-[#D4C8B8] bg-[#1E1611]"
            />
            <div>
              <span style={serifStyle} className="font-bold text-xl tracking-tight text-[#1E1611] block leading-none">
                Tim Kopi
              </span>
              <span className="text-[11px] text-[#7A6B5D] tracking-wide">
                Kopi Enak, Harga Merakyat
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {activeBranchObj && !isQrTableMode && (
              <button
                type="button"
                onClick={handleBackToBranchSelector}
                className="text-xs font-semibold text-[#5C4D40] hover:text-[#1E1611] bg-[#EAE3D8] hover:bg-[#DFD6C7] px-3 py-2 rounded-full transition"
              >
                ← Ganti Cabang
              </button>
            )}
            <a
              href={`https://wa.me/${DEFAULT_WA}`}
              target="_blank"
              rel="noreferrer"
              className="bg-[#25A25A] hover:bg-[#1E8A4B] text-white text-xs font-semibold px-4 py-2 rounded-full transition flex items-center gap-1.5 shadow-sm"
            >
              <span>💬</span> Hubungi Kami
            </a>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* TAMPILAN 1: LANDING PILIH 4 CABANG (SAAT BELUM PILIH CABANG & NON-QR) */}
      {/* ===================================================================== */}
      {!activeBranchObj ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A86224] mb-2">
              TIM KOPI ROASTERY • INDRAMAYU
            </p>
            <h1 style={serifStyle} className="text-3xl sm:text-5xl font-bold text-[#1E1611] leading-tight mb-3">
              Pilih Cabang Tim Kopi
            </h1>
            <p className="text-sm sm:text-base text-[#6E5F51]">
              Silakan pilih salah satu cabang tujuan Anda di bawah ini untuk melihat daftar menu, memesan Take-Away, atau melakukan reservasi meja.
            </p>
          </div>

          {/* GRID 4 KARTU FOTO CABANG */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {branches.map((branch) => {
              const openNow = checkBranchOpenNow(branch);
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => handleSelectBranchCard(branch.id)}
                  className="group text-left bg-[#FAF7F2] border border-[#E2D9CC] hover:border-[#B86B28] rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  <div className="relative aspect-square w-full bg-[#E8E0D4] overflow-hidden">
                    <img
                      src={encodeURI(branch.image || '/Tim Kopi Sukajati.jpeg')}
                      alt={`Tim Kopi ${branch.nama}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm ${
                          openNow
                            ? 'bg-[#FAF7F2]/95 text-[#1F7A44]'
                            : 'bg-[#FAF7F2]/95 text-[#B83232]'
                        }`}
                      >
                        {openNow ? '● Buka Sekarang' : '● Tutup'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#A86224] mb-1">
                        {branch.tag || 'CABANG TIM KOPI'}
                      </p>
                      <h2
                        style={serifStyle}
                        className="text-xl font-bold text-[#1E1611] group-hover:text-[#A86224] transition-colors mb-1"
                      >
                        {branch.nama}
                      </h2>
                      <p className="text-xs text-[#6E5F51] leading-relaxed line-clamp-2 mb-3">
                        {branch.deskripsi || branch.alamat}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#EAE2D6] flex items-center justify-between text-xs">
                      <span className="text-[#7A6B5D] font-medium">
                        🕒 {branch.jam_buka} – {branch.jam_tutup}
                      </span>
                      <span className="font-bold text-[#A86224] group-hover:translate-x-1 transition-transform">
                        Pilih →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-14 pt-8 border-t border-[#E3DBD0] text-center text-xs text-[#7A6B5D]">
            <p>Sudah berada di meja kafe? Scan kode QR yang tersedia di meja untuk pemesanan langsung tanpa pilih cabang.</p>
          </div>
        </main>
      ) : (
        /* ===================================================================== */
        /* TAMPILAN 2: HALAMAN CABANG TERPILIH (MENU + STRUK + RESERVASI)        */
        /* ===================================================================== */
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 lg:pb-16">
          {/* BANNER IDENTITAS CABANG AKTIF */}
          <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl overflow-hidden mb-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-4 h-48 md:h-auto bg-[#E5DDD0] relative">
                <img
                  src={encodeURI(activeBranchObj.image || '/Tim Kopi Sukajati.jpeg')}
                  alt={activeBranchObj.nama}
                  className="w-full h-full object-cover"
                />
                {isQrTableMode && (
                  <div className="absolute bottom-3 left-3 bg-[#1E1611]/90 text-[#FAF7F2] text-xs font-bold px-3.5 py-1.5 rounded-full">
                    📍 QR Meja {tableNumber}
                  </div>
                )}
              </div>

              <div className="md:col-span-8 p-5 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#A86224]">
                      {activeBranchObj.tag || 'CABANG AKTIF'}
                    </span>
                    <span className="text-[#C9BEB0]">•</span>
                    <span className="text-xs font-semibold text-[#1F7A44]">
                      {checkBranchOpenNow(activeBranchObj)
                        ? `Buka Hari Ini (${activeBranchObj.jam_buka} – ${activeBranchObj.jam_tutup} WIB)`
                        : `Tutup (Buka ${activeBranchObj.jam_buka} – ${activeBranchObj.jam_tutup} WIB)`}
                    </span>
                  </div>

                  <h1 style={serifStyle} className="text-2xl sm:text-4xl font-bold text-[#1E1611] mb-2">
                    Tim Kopi {activeBranchObj.nama}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6E5F51] mb-4">
                    📍 {activeBranchObj.alamat}
                  </p>
                </div>

                {/* MODE PEMESANAN & LINK MAPS */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EAE2D6]">
                  {isQrTableMode ? (
                    <div className="inline-flex items-center gap-2 bg-[#E9F5EE] border border-[#B8DEC7] text-[#1B6B3B] text-xs font-bold px-4 py-2 rounded-full">
                      <span>🍽️ Dine-In Otomatis • Meja {tableNumber}</span>
                    </div>
                  ) : (
                    <div className="inline-flex bg-[#EFE9DF] p-1 rounded-full border border-[#DFD6C7]">
                      <button
                        type="button"
                        onClick={() => setOrderType('Take-Away')}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                          orderType === 'Take-Away'
                            ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                            : 'text-[#6E5F51] hover:text-[#1E1611]'
                        }`}
                      >
                        🛍️ Take-Away
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrderType('Dine-In (QR Meja)')}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                          orderType.includes('Dine-In')
                            ? 'bg-[#1E1611] text-[#FAF7F2] shadow-sm'
                            : 'text-[#6E5F51] hover:text-[#1E1611]'
                        }`}
                      >
                        🍽️ Dine-In (Makan di Tempat)
                      </button>
                    </div>
                  )}

                  <a
                    href={activeBranchObj.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#5C4D40] hover:text-[#A86224] underline"
                  >
                    🗺️ Buka Lokasi di Google Maps ↗
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* NAVIGASI UTAMA: MENU VS RESERVASI */}
          <div className="flex gap-2 bg-[#EAE3D8] p-1.5 rounded-2xl border border-[#DFD6C7] max-w-md mb-6">
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                activeTab === 'menu'
                  ? 'bg-[#FAF7F2] text-[#1E1611] shadow-sm'
                  : 'text-[#6E5F51] hover:text-[#1E1611]'
              }`}
            >
              ☕ Daftar Menu &amp; Order
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reservasi')}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                activeTab === 'reservasi'
                  ? 'bg-[#FAF7F2] text-[#1E1611] shadow-sm'
                  : 'text-[#6E5F51] hover:text-[#1E1611]'
              }`}
            >
              📅 Reservasi / #Bukber
            </button>
          </div>

          {/* TAB 1: MENU ALA BUKU MENU KAFE + STRUK PESANAN STICKY DI KANAN */}
          {activeTab === 'menu' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <div className="bg-[#EAE3D8]/80 border border-[#DFD6C7] rounded-2xl p-3 mb-5 space-y-3">
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                          selectedCategory === cat
                            ? 'bg-[#FAF7F2] text-[#1E1611] shadow-sm'
                            : 'text-[#6E5F51] hover:text-[#1E1611]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="🔍 Cari kopi, matcha, chicken katsu, dimsum..."
                    className="w-full bg-[#FAF7F2] border border-[#DDD3C5] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1E1611] placeholder-[#9A8B7C] outline-none focus:border-[#A86224]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredMenu.map((item) => {
                    const activeVar = getActiveVariant(item);
                    const cartKey = activeVar ? `${item.id}__${activeVar}` : item.id;
                    const inCart = cart.find((c) => c.cartKey === cartKey);

                    return (
                      <div
                        key={item.id}
                        className={`bg-[#FAF7F2] border rounded-2xl p-4 flex flex-col justify-between transition ${
                          !item.tersedia
                            ? 'border-[#E5DDD0] opacity-55'
                            : 'border-[#E2D9CC] hover:border-[#B86B28] shadow-xs'
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C7A6B]">
                              {item.kategori}
                            </span>
                            {!item.tersedia ? (
                              <span className="bg-[#FBEAEA] text-[#B83232] text-[10px] font-bold px-2 py-0.5 rounded-full">
                                Habis
                              </span>
                            ) : item.badge ? (
                              <span className="bg-[#EFE5D8] text-[#9A561A] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                                {item.badge}
                              </span>
                            ) : null}
                          </div>

                          <h3 style={serifStyle} className="font-bold text-lg text-[#1E1611] mb-1">
                            {item.nama}
                          </h3>
                          <p className="text-xs text-[#6E5F51] leading-relaxed mb-3">
                            {item.deskripsi}
                          </p>

                          {item.variants && item.variants.length > 0 && (
                            <div className="flex items-center gap-1.5 mb-3">
                              {item.variants.map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => setSelectedVariants((prev) => ({ ...prev, [item.id]: v }))}
                                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition ${
                                    activeVar === v
                                      ? 'bg-[#1E1611] text-[#FAF7F2] border-[#1E1611]'
                                      : 'bg-[#F0EAE0] text-[#6E5F51] border-[#DDD3C5] hover:border-[#A86224]'
                                  }`}
                                >
                                  {v}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#EDE6DC]">
                          <span className="font-extrabold text-sm sm:text-base text-[#1E1611]">
                            Rp {Number(item.harga).toLocaleString('id-ID')}
                          </span>

                          {!item.tersedia ? (
                            <span className="text-xs text-[#9A8B7C] font-semibold">Stok Kosong</span>
                          ) : inCart ? (
                            <div className="flex items-center gap-2 bg-[#EFE8DD] border border-[#D4C7B4] rounded-full px-2 py-1">
                              <button
                                type="button"
                                onClick={() => updateQty(cartKey, -1)}
                                className="w-6 h-6 rounded-full bg-[#FAF7F2] hover:bg-white text-[#1E1611] font-bold text-xs shadow-xs"
                              >
                                -
                              </button>
                              <span className="text-xs font-extrabold px-1.5 text-[#1E1611]">{inCart.qty}</span>
                              <button
                                type="button"
                                onClick={() => updateQty(cartKey, 1)}
                                className="w-6 h-6 rounded-full bg-[#1E1611] text-[#FAF7F2] font-bold text-xs"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToCart(item)}
                              className="bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] text-xs font-bold px-4 py-2 rounded-full transition"
                            >
                              + Tambah
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PANEL STRUK PESANAN STICKY DESKTOP */}
              <aside className="hidden lg:block lg:col-span-4 sticky top-24">
                <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-3xl p-5 shadow-sm">
                  <div className="border-b border-dashed border-[#D6CBB9] pb-3.5 mb-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#A86224]">
                      STRUK PESANAN
                    </p>
                    <h3 style={serifStyle} className="text-xl font-bold text-[#1E1611]">
                      Tim Kopi {activeBranchObj.nama}
                    </h3>
                    <p className="text-xs text-[#7A6B5D] mt-0.5">
                      {orderType} {orderType.includes('Dine-In') && tableNumber ? `• Meja ${tableNumber}` : ''}
                    </p>
                  </div>

                  {cart.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-3xl mb-2">☕</p>
                      <p className="text-xs font-semibold text-[#6E5F51]">Belum ada menu dipilih</p>
                      <p className="text-[11px] text-[#9A8B7C] mt-1">
                        Klik tombol "+ Tambah" pada menu di samping untuk mulai memesan.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 mb-4">
                        {cart.map((item) => (
                          <div
                            key={item.cartKey}
                            className="bg-[#F3EDE3] rounded-xl p-2.5 flex justify-between items-center gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-[#1E1611] truncate">{item.nama}</p>
                              <p className="text-[11px] text-[#7A6B5D]">
                                Rp {(item.harga * item.qty).toLocaleString('id-ID')}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateQty(item.cartKey, -1)}
                                className="w-6 h-6 rounded-full bg-[#FAF7F2] text-xs font-bold"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => updateQty(item.cartKey, 1)}
                                className="w-6 h-6 rounded-full bg-[#1E1611] text-white text-xs font-bold"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-dashed border-[#D6CBB9] pt-3 mb-4 flex justify-between items-center">
                        <span className="text-xs font-bold text-[#6E5F51]">Total ({totalItems} item)</span>
                        <span className="text-lg font-extrabold text-[#1E1611]">
                          Rp {totalPrice.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsCartOpen(true)}
                        className="w-full bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] font-bold py-3 rounded-full text-xs transition shadow-sm"
                      >
                        Lanjut Isi Data &amp; Checkout →
                      </button>
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}

          {/* TAB 2: RESERVASI TEMPAT & #BUKBER */}
          {activeTab === 'reservasi' && (
            <div className="bg-[#FAF7F2] border border-[#E2D9CC] rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto shadow-sm">
              <span className="text-xs font-bold uppercase tracking-widest text-[#A86224]">
                BOOKING TEMPAT &amp; ACARA
              </span>
              <h2 style={serifStyle} className="text-2xl sm:text-3xl font-bold text-[#1E1611] mt-1 mb-1.5">
                Reservasi di Tim Kopi {activeBranchObj.nama}
              </h2>
              <p className="text-xs text-[#6E5F51] mb-6">
                Amankan meja untuk nongkrong rombongan, meeting santai, atau buka bersama tanpa khawatir kehabisan tempat.
              </p>

              <form onSubmit={handleReservasiSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Cabang Tujuan</label>
                    <input
                      type="text"
                      readOnly
                      value={`Tim Kopi — ${activeBranchObj.nama}`}
                      className="w-full bg-[#EFE9DF] border border-[#DDD3C5] rounded-xl p-2.5 text-sm font-semibold text-[#1E1611]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Pilihan Area</label>
                    <select
                      value={rsvArea}
                      onChange={(e) => setRsvArea(e.target.value)}
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    >
                      <option value="Indoor">Indoor (Non-Smoking)</option>
                      <option value="Outdoor">Outdoor / Teras</option>
                      <option value="Area Rombongan">Area Rombongan / Lesehan</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Tanggal *</label>
                    <input
                      type="date"
                      required
                      value={rsvDate}
                      onChange={(e) => setRsvDate(e.target.value)}
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-xs sm:text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Jam Datang *</label>
                    <input
                      type="time"
                      required
                      value={rsvTime}
                      onChange={(e) => setRsvTime(e.target.value)}
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-xs sm:text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Jumlah Orang</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={rsvPax}
                      onChange={(e) => setRsvPax(e.target.value)}
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-xs sm:text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Nama Pemesan *</label>
                    <input
                      type="text"
                      required
                      value={rsvName}
                      onChange={(e) => setRsvName(e.target.value)}
                      placeholder="Nama lengkap kamu"
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">No. WhatsApp *</label>
                    <input
                      type="text"
                      required
                      value={rsvWa}
                      onChange={(e) => setRsvWa(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A3D32] mb-1">
                    Pre-Order Menu <span className="text-[#8C7A6B] font-normal">(opsional — disarankan untuk rombongan)</span>
                  </label>
                  <textarea
                    rows="2"
                    value={rsvPreorder}
                    onChange={(e) => setRsvPreorder(e.target.value)}
                    placeholder="Contoh: 4x Ayam Mercon, 4x Tim Kopi Susu, 2x Dimsum Kuah"
                    className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A3D32] mb-1">Catatan Tambahan</label>
                  <input
                    type="text"
                    value={rsvNote}
                    onChange={(e) => setRsvNote(e.target.value)}
                    placeholder="Contoh: Minta meja digabung / dekat colokan"
                    className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none focus:border-[#A86224]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingRsv}
                  className="w-full bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md"
                >
                  {submittingRsv ? 'Menyimpan Reservasi...' : '📅 Booking Sekarang & Konfirmasi WhatsApp'}
                </button>
              </form>
            </div>
          )}
        </main>
      )}

      {/* FLOATING CART BAR KHUSUS LAYAR HP/TABLET */}
      {activeBranchObj && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#DFD6C7] shadow-lg z-40">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-[#7A6B5D]">
                {activeBranchObj.nama} {orderType.includes('Dine-In') && tableNumber ? `• Meja ${tableNumber}` : `• ${orderType}`}
              </p>
              {cart.length === 0 ? (
                <p className="text-sm font-bold text-[#4A3D32]">Keranjang masih kosong</p>
              ) : (
                <p className="text-sm font-extrabold text-[#1E1611]">
                  {totalItems} Item • Rp {totalPrice.toLocaleString('id-ID')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="bg-[#1E1611] hover:bg-[#A86224] text-[#FAF7F2] font-bold px-5 py-2.5 rounded-full text-xs flex items-center gap-2 shadow-sm"
            >
              <span>🧾 Lihat Struk</span>
              <span className="bg-[#A86224] text-white px-2 py-0.5 rounded-full text-[11px]">{totalItems}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL CHECKOUT STRUK */}
      {isCartOpen && activeBranchObj && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-dashed border-[#D6CBB9] pb-3.5 mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#A86224]">KONFIRMASI PESANAN</p>
                <h3 style={serifStyle} className="font-bold text-xl text-[#1E1611]">
                  Tim Kopi {activeBranchObj.nama}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-[#EFE9DF] text-[#1E1611] font-bold"
              >
                ✕
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="text-center text-[#7A6B5D] py-8 text-sm">Belum ada menu yang dipilih.</p>
            ) : (
              <>
                <div className="space-y-2 mb-4">
                  {cart.map((item) => (
                    <div
                      key={item.cartKey}
                      className="bg-[#F3EDE3] rounded-xl p-3 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#1E1611]">{item.nama}</p>
                        <p className="text-xs text-[#6E5F51]">
                          Rp {(item.harga * item.qty).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, -1)}
                          className="w-6 h-6 bg-[#FAF7F2] rounded-full font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, 1)}
                          className="w-6 h-6 bg-[#1E1611] text-white rounded-full font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center py-3 border-y border-dashed border-[#D6CBB9] mb-4">
                  <span className="text-sm font-bold text-[#5C4D40]">Total Pembayaran</span>
                  <span className="text-xl font-extrabold text-[#1E1611]">
                    Rp {totalPrice.toLocaleString('id-ID')}
                  </span>
                </div>

                <form onSubmit={handleOrderSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Nama Pemesan *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nama kamu"
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none"
                    />
                  </div>

                  {orderType.includes('Dine-In') && (
                    <div>
                      <label className="block text-xs font-bold text-[#4A3D32] mb-1">Nomor Meja *</label>
                      <input
                        type="text"
                        required
                        readOnly={isQrTableMode}
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        placeholder="Contoh: 04"
                        className={`w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none ${
                          isQrTableMode ? 'opacity-75 cursor-not-allowed bg-[#E9F5EE]' : ''
                        }`}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">
                      No. WhatsApp <span className="text-[#8C7A6B] font-normal">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={customerWa}
                      onChange={(e) => setCustomerWa(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">
                      Catatan Pesanan <span className="text-[#8C7A6B] font-normal">(less sugar, pedas, dll)</span>
                    </label>
                    <input
                      type="text"
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Contoh: Kopi less sugar, katsu pedas sedang"
                      className="w-full bg-[#F5F1EB] border border-[#DDD3C5] rounded-xl p-2.5 text-sm text-[#1E1611] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A3D32] mb-1">Metode Pembayaran</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('Bayar di Kasir')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                          paymentMethod === 'Bayar di Kasir'
                            ? 'bg-[#1E1611] border-[#1E1611] text-[#FAF7F2]'
                            : 'bg-[#F5F1EB] border-[#DDD3C5] text-[#6E5F51]'
                        }`}
                      >
                        💵 Bayar di Kasir
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('QRIS Website')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                          paymentMethod === 'QRIS Website'
                            ? 'bg-[#1E1611] border-[#1E1611] text-[#FAF7F2]'
                            : 'bg-[#F5F1EB] border-[#DDD3C5] text-[#6E5F51]'
                        }`}
                      >
                        📱 QRIS Website
                      </button>
                    </div>
                  </div>

                  {paymentMethod === 'QRIS Website' && (
                    <div className="bg-[#F3EDE3] border border-[#DDD3C5] rounded-xl p-3 text-center">
                      <p className="text-xs font-bold text-[#1E1611] mb-2">
                        Scan QRIS Tim Kopi ({activeBranchObj.nama})
                      </p>
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                          `QRIS-TIMKOPI-${activeBranchObj.id}-RP${totalPrice}`
                        )}`}
                        alt="QRIS Tim Kopi"
                        className="w-36 h-36 mx-auto bg-white p-2 rounded-lg mb-2"
                      />
                      <label className="block border border-dashed border-[#A86224] rounded-lg p-2.5 text-xs text-[#4A3D32] cursor-pointer">
                        {paymentProof ? `✅ ${paymentProof.name}` : '☁️ Upload Bukti Transfer QRIS *'}
                        <input
                          type="file"
                          accept="image/*"
                          required
                          onChange={(e) => setPaymentProof(e.target.files[0])}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="w-full bg-[#25A25A] hover:bg-[#1E8A4B] text-white font-bold py-3 rounded-full text-sm transition shadow-sm"
                  >
                    {submittingOrder ? 'Mengirim Pesanan...' : '✓ Kirim Pesanan Sekarang'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL SUKSES ORDER */}
      {orderSuccess && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-3xl max-w-md w-full p-6 text-center shadow-2xl">
            <div className="text-4xl mb-2">✅</div>
            <h3 style={serifStyle} className="text-2xl font-bold text-[#1E1611] mb-1">
              Pesanan Diterima!
            </h3>
            <p className="text-xs text-[#6E5F51] mb-4">
              Kode Order: <span className="text-[#A86224] font-extrabold">{orderSuccess.orderId}</span>
            </p>
            <div className="bg-[#F3EDE3] rounded-2xl p-4 text-xs text-left space-y-1.5 mb-5 border border-[#E2D9CC]">
              <p><span className="text-[#7A6B5D]">Cabang:</span> <strong>{orderSuccess.branchName}</strong></p>
              <p><span className="text-[#7A6B5D]">Tipe:</span> <strong>{orderSuccess.orderType} {orderSuccess.tableNumber ? `(Meja ${orderSuccess.tableNumber})` : ''}</strong></p>
              <p><span className="text-[#7A6B5D]">Pembayaran:</span> <strong>{orderSuccess.paymentMethod}</strong></p>
              <p><span className="text-[#7A6B5D]">Total:</span> <strong className="text-[#1E1611]">Rp {orderSuccess.totalPrice.toLocaleString('id-ID')}</strong></p>
            </div>
            <a
              href={orderSuccess.waUrl}
              target="_blank"
              rel="noreferrer"
              className="block w-full bg-[#25A25A] hover:bg-[#1E8A4B] text-white font-bold py-3 rounded-full text-sm mb-2"
            >
              💬 Konfirmasi ke WhatsApp Kasir
            </a>
            <button
              type="button"
              onClick={() => setOrderSuccess(null)}
              className="w-full bg-[#EFE9DF] hover:bg-[#E2D9CC] text-[#4A3D32] font-bold py-2.5 rounded-full text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* MODAL SUKSES RESERVASI */}
      {rsvSuccess && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FAF7F2] border border-[#DFD6C7] rounded-3xl max-w-md w-full p-6 text-center shadow-2xl">
            <div className="text-4xl mb-2">🎉</div>
            <h3 style={serifStyle} className="text-2xl font-bold text-[#1E1611] mb-1">
              Reservasi Tercatat!
            </h3>
            <p className="text-xs text-[#6E5F51] mb-4">
              Kode Booking: <span className="text-[#A86224] font-extrabold">{rsvSuccess.bookingCode}</span>
            </p>
            <p className="text-xs text-[#5C4D40] mb-5 leading-relaxed">
              Booking untuk <strong>{rsvSuccess.pax} orang</strong> di <strong>Tim Kopi {rsvSuccess.branchName}</strong> pada <strong>{rsvSuccess.date} ({rsvSuccess.time} WIB)</strong> sudah masuk sistem. Klik tombol di bawah untuk konfirmasi langsung ke WhatsApp Admin:
            </p>
            <a
              href={rsvSuccess.waUrl}
              target="_blank"
              rel="noreferrer"
              className="block w-full bg-[#25A25A] hover:bg-[#1E8A4B] text-white font-bold py-3 rounded-full text-sm mb-2"
            >
              💬 Lanjut ke WhatsApp Reservasi
            </a>
            <button
              type="button"
              onClick={() => setRsvSuccess(null)}
              className="w-full bg-[#EFE9DF] hover:bg-[#E2D9CC] text-[#4A3D32] font-bold py-2.5 rounded-full text-xs"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
