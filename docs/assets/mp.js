/* Biaya admin marketplace per barang. Sama persis dengan aplikasi Harga Jual (calc/MpCalc.kt + model/Marketplace.kt).
   Fungsi murni, bisa diuji dengan Node: node test/mp.test.js */
(function (root) {
  'use strict';

  // Tarif mengikuti pemberitaan, karena tabel lengkapnya hanya ada di Seller Centre. Dicek ulang 30 Nov 2026.
  // - Shopee: biaya admin per kategori sejak 1 Jan 2026 (Metro TV News, 25 Jan 2026); biaya proses pesanan Rp1.250 sejak Jul 2025;
  //   Gratis Ongkir XTRA sejak 2 Mei 2026 (Katadata 13 Apr 2026; CNN Indonesia 6 Mei 2026).
  // - TikTok Shop / Tokopedia: komisi dinamis 3-8% maks Rp60.000 per barang sejak 16 Sep 2026 (Katadata 17 Sep 2026);
  //   komisi platform non-mall 2,5-10% dan layanan logistik sejak 1 Mei 2026 (Katadata, Mei 2026);
  //   biaya pemrosesan pesanan Rp1.250 sejak 11 Agu 2025 (Bisnis.com).
  var DICEK = '30 November 2026';

  function k(id, nama, o) {
    o = o || {};
    return { id: id, nama: nama, persen: o.persen || 0, maksPerItem: o.maksPerItem || 0, perPesanan: o.perPesanan || 0,
      aktif: o.aktif !== false, opsional: !!o.opsional, keterangan: o.keterangan || '' };
  }

  var KATEGORI_TIKTOK = [
    { nama: 'Makanan & minuman, kesehatan, olahraga', persen: 6.5 },
    { nama: 'Fashion, hijab, sepatu, tas, tekstil, mainan, buku, alat dapur', persen: 8 },
    { nama: 'Kecantikan & perawatan, ibu & bayi, perkakas', persen: 7 },
    { nama: 'Otomotif, perbaikan rumah', persen: 7.5 },
    { nama: 'Peralatan rumah tangga, voucher & produk virtual', persen: 6 },
    { nama: 'Komputer & perlengkapan kantor', persen: 4 },
    { nama: 'HP & elektronik', persen: 3 },
  ];

  function tiktokLike(id, nama, logistikMaks) {
    return {
      id: id, nama: nama, kategori: KATEGORI_TIKTOK.slice(), komponenKategori: 'dinamis', kategoriDipilih: 0,
      komponen: [
        k('platform', 'Komisi platform', { persen: 9,
          keterangan: 'Non-mall 2,5–10% sesuai kategori, kebanyakan 9–10%. Cocokkan dengan Seller Center.' }),
        k('dinamis', 'Komisi dinamis', { persen: 6.5, maksPerItem: 60000,
          keterangan: '3–8% sesuai kategori, maks Rp60.000 per barang (sejak 16 Sep 2026).' }),
        k('proses', 'Biaya pemrosesan pesanan', { perPesanan: 1250, keterangan: 'Per pesanan.' }),
        k('logistik', 'Layanan logistik (perkiraan)', { perPesanan: 1000,
          keterangan: 'Persentase dari ongkir sesuai rute: sekitar Rp260 (Jawa–Jawa) sampai Rp3.000, maks ' + logistikMaks + ' per pesanan (sejak 1 Mei 2026).' }),
      ],
    };
  }

  function shopee() {
    return {
      id: 'shopee', nama: 'Shopee', komponenKategori: 'admin', kategoriDipilih: 0,
      kategori: [
        { nama: 'Kategori A: fashion, FMCG, dll.', persen: 10 },
        { nama: 'Kategori B: elektronik, perawatan kulit tertentu', persen: 9.5 },
        { nama: 'Kategori C: susu formula, suplemen', persen: 6.75 },
        { nama: 'Kategori D: elektronik high-end', persen: 5.25 },
        { nama: 'Kategori E: logam mulia, perhiasan', persen: 4.25 },
        { nama: 'Khusus: e-money, tiket', persen: 2.5 },
      ],
      komponen: [
        k('admin', 'Biaya administrasi', { persen: 10,
          keterangan: 'Non-Star, Star, dan Star+, sesuai kategori produk (sejak 1 Jan 2026). Shopee Mall berbeda.' }),
        k('proses', 'Biaya proses pesanan', { perPesanan: 1250,
          keterangan: 'Per pesanan selesai. Toko Non-Star baru bebas biaya ini untuk 50 pesanan pertama.' }),
        k('gox', 'Gratis Ongkir XTRA', { persen: 7.5, maksPerItem: 40000, aktif: false, opsional: true,
          keterangan: 'Program opsional. 1–8% sesuai kategori, maks Rp40.000 per produk ukuran biasa (sejak 2 Mei 2026).' }),
        k('promo', 'Promo XTRA+', { persen: 6.5, maksPerItem: 80000, aktif: false, opsional: true,
          keterangan: 'Program opsional. Cek tarif persisnya di menu Program Saya.' }),
        k('po', 'Pre-order', { persen: 3, aktif: false, opsional: true, keterangan: 'Hanya untuk produk pre-order.' }),
      ],
    };
  }

  function semua() {
    return [shopee(), tiktokLike('tiktok', 'TikTok Shop', 'Rp5.055'), tiktokLike('tokopedia', 'Tokopedia', 'Rp10.110')];
  }

  function salin(m) { return JSON.parse(JSON.stringify(m)); }

  /** Pilih kategori: tarifnya disalin ke komponen biaya yang mengikuti kategori. */
  function pilihKategori(m, i) {
    var kat = m.kategori[i];
    if (!kat) return m;
    var c = salin(m);
    c.kategoriDipilih = i;
    c.komponen.forEach(function (x) { if (x.id === c.komponenKategori) x.persen = kat.persen; });
    return c;
  }

  /** Potongan untuk satu barang seharga [harga], kalau satu pesanan rata-rata berisi [barangPerPesanan] barang. */
  function potongan(m, harga, barangPerPesanan) {
    var n = Math.max(1, Math.floor(barangPerPesanan) || 1);
    return m.komponen.filter(function (x) { return x.aktif; }).map(function (x) {
      var dariPersen = harga * x.persen / 100;
      var dibatasi = x.maksPerItem > 0 && dariPersen > x.maksPerItem;
      var bagianPersen = x.maksPerItem > 0 ? Math.min(dariPersen, x.maksPerItem) : dariPersen;
      return { id: x.id, nama: x.nama, nilai: bagianPersen + x.perPesanan / n, dibatasi: dibatasi };
    }).filter(function (p) { return p.nilai > 0; });
  }

  /** Laba dan rincian potongan kalau dijual di harga tertentu. */
  function pada(m, hpp, harga, barangPerPesanan) {
    var pot = potongan(m, harga, barangPerPesanan);
    var total = pot.reduce(function (s, p) { return s + p.nilai; }, 0);
    var diterima = harga - total;
    var laba = diterima - hpp;
    return {
      harga: harga, potongan: pot, totalPotongan: total, diterima: diterima, hpp: hpp, laba: laba,
      marginPersen: harga > 0 ? laba / harga * 100 : 0,
      potonganPersen: harga > 0 ? total / harga * 100 : 0,
      valid: harga > 0,
    };
  }

  /** Bulatkan ke atas ke kelipatan (mis. 500: Rp12.300 jadi Rp12.500); 0 = ke rupiah utuh. */
  function bulatkan(harga, kelipatan) {
    return kelipatan <= 0 ? Math.ceil(harga) : Math.ceil(harga / kelipatan) * kelipatan;
  }

  /**
   * Harga terendah (dibulatkan ke atas ke [pembulatan]) yang labanya minimal [marginPersen]% dari harga.
   * g(P) = P(1 - margin) - potongan(P) - hpp cembung di P (potongan yang dibatasi cekung) dan negatif di P = 0,
   * jadi harga yang memenuhi membentuk satu interval [b, ∞) dan bisection menemukan b.
   */
  function hargaMinimal(m, hpp, marginPersen, pembulatan, barangPerPesanan) {
    var target = marginPersen / 100;
    function g(p) { return p * (1 - target) - potongan(m, p, barangPerPesanan).reduce(function (s, x) { return s + x.nilai; }, 0) - hpp; }
    var gagal = { harga: 0, potongan: [], totalPotongan: 0, diterima: 0, hpp: hpp, laba: 0, marginPersen: 0, potonganPersen: 0, valid: false };
    if (!(hpp > 0) || target >= 1) return gagal;
    var hi = Math.max(hpp, 1);
    while (g(hi) < 0) {
      hi *= 2;
      if (hi > 1e13) return gagal;
    }
    var lo = 0;
    for (var i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2;
      if (g(mid) >= 0) hi = mid; else lo = mid;
    }
    var harga = bulatkan(hi - 1e-6, pembulatan);
    if (g(harga) < -1e-6) harga = bulatkan(hi, pembulatan); // jaga-jaga tepi floating point
    return pada(m, hpp, harga, barangPerPesanan);
  }

  function rupiah(n) {
    var r = Math.round(n);
    return (r < 0 ? '-Rp' : 'Rp') + Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  /** '50.000', 'Rp 50.000', '50000' -> 50000; null kalau kosong/tidak valid. */
  function parseRupiah(s) {
    var d = String(s || '').replace(/[^0-9]/g, '');
    return d ? Number(d) : null;
  }

  /** '7,5' atau '7.5' -> 7.5; null kalau kosong/tidak valid. */
  function parseAngka(s) {
    var t = String(s || '').trim().replace(',', '.');
    if (t === '' || !/^\d*\.?\d+$/.test(t)) return null;
    return Number(t);
  }

  function persen(n) {
    var t = (Math.round(n * 100) / 100).toString().replace('.', ',');
    return t + '%';
  }

  var api = { DICEK: DICEK, semua: semua, salin: salin, pilihKategori: pilihKategori, potongan: potongan, pada: pada,
    bulatkan: bulatkan, hargaMinimal: hargaMinimal, rupiah: rupiah, parseRupiah: parseRupiah, parseAngka: parseAngka, persen: persen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Mp = api;
})(typeof window !== 'undefined' ? window : this);
