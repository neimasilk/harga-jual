/* HPP per porsi dan harga jual per kanal. Sama dengan aplikasi Harga Jual (calc/Calc.kt, model/Models.kt),
   tanpa bahan setengah jadi. Fungsi murni, bisa diuji dengan Node: node test/hpp.test.js */
(function (root) {
  'use strict';

  // Satuan dengan faktor ke satuan dasar keluarganya (g, ml, pcs). Sama dengan enum Satuan di aplikasi.
  var SATUAN = [
    { id: 'kg', label: 'kg', fam: 'massa', base: 1000 },
    { id: 'ons', label: 'ons', fam: 'massa', base: 100 },
    { id: 'g', label: 'g', fam: 'massa', base: 1 },
    { id: 'L', label: 'liter', fam: 'volume', base: 1000 },
    { id: 'ml', label: 'ml', fam: 'volume', base: 1 },
    { id: 'gelas', label: 'gelas (250 ml)', fam: 'volume', base: 250 },
    { id: 'sdm', label: 'sdm (15 ml)', fam: 'volume', base: 15 },
    { id: 'sdt', label: 'sdt (5 ml)', fam: 'volume', base: 5 },
    { id: 'pcs', label: 'pcs', fam: 'jumlah', base: 1 },
    { id: 'butir', label: 'butir', fam: 'jumlah', base: 1 },
    { id: 'porsi', label: 'porsi', fam: 'jumlah', base: 1 },
    { id: 'lusin', label: 'lusin', fam: 'jumlah', base: 12 },
  ];
  function satuan(id) { return SATUAN.filter(function (s) { return s.id === id; })[0]; }
  function cocok(a, b) { var x = satuan(a), y = satuan(b); return !!x && !!y && x.fam === y.fam; }

  /** Harga satu satuan dasar (g/ml/pcs) dari harga satu kemasan. */
  function hargaPerBase(hargaKemasan, isiKemasan, satuanKemasan) {
    var s = satuan(satuanKemasan), base = s ? isiKemasan * s.base : 0;
    return base > 0 ? hargaKemasan / base : 0;
  }

  /** Biaya satu baris bahan di resep; null kalau satuan pakai tidak cocok dengan satuan beli. */
  function biayaBahan(b) {
    if (!cocok(b.satuanBeli, b.satuanPakai)) return null;
    return hargaPerBase(b.harga, b.isi, b.satuanBeli) * b.pakai * satuan(b.satuanPakai).base;
  }

  /**
   * HPP per unit terjual:
   * (bahan × (1 + susut%) + tenaga per batch) ÷ hasil per batch + kemasan + overhead per unit.
   */
  function hitungHpp(r) {
    var masalah = [], bahan = 0;
    (r.bahan || []).forEach(function (b, i) {
      var v = biayaBahan(b);
      if (v === null) masalah.push(i); else bahan += v;
    });
    var bahanSusut = bahan * (1 + Math.max(0, r.susut || 0) / 100);
    var hasil = r.hasil > 0 ? r.hasil : 1;
    var tenaga = r.tenaga || 0, kemasan = r.kemasan || 0, overhead = r.overhead || 0;
    var perUnit = (bahanSusut + tenaga) / hasil;
    return { biayaBahanBatch: bahanSusut, bahanPerUnit: bahanSusut / hasil, tenagaBatch: tenaga, perUnitProduksi: perUnit,
      kemasan: kemasan, overhead: overhead, hppPerUnit: perUnit + kemasan + overhead, masalah: masalah };
  }

  function bulatkan(harga, kelipatan) {
    return kelipatan <= 0 ? Math.ceil(harga) : Math.ceil(harga / kelipatan) * kelipatan;
  }

  /** Laba kalau dijual di harga tertentu pada kanal dengan komisi % dan biaya tetap per pesanan. */
  function labaPada(hpp, kanal, harga) {
    var laba = harga * (1 - kanal.komisiPersen / 100) - kanal.biayaTetap - hpp;
    return { harga: harga, laba: laba, marginPersen: harga > 0 ? laba / harga * 100 : 0, valid: harga > 0 };
  }

  /** harga × (1 − komisi) − biaya tetap − hpp = margin × harga  →  harga = (hpp + biaya tetap) ÷ (1 − komisi − margin). */
  function hargaUntukKanal(hpp, kanal, marginPersen, pembulatan) {
    var denom = 1 - kanal.komisiPersen / 100 - marginPersen / 100;
    if (denom <= 0) return { harga: 0, laba: 0, marginPersen: 0, valid: false };
    return labaPada(hpp, kanal, bulatkan((hpp + kanal.biayaTetap) / denom, pembulatan));
  }

  var api = { SATUAN: SATUAN, satuan: satuan, cocok: cocok, hargaPerBase: hargaPerBase, biayaBahan: biayaBahan,
    hitungHpp: hitungHpp, bulatkan: bulatkan, labaPada: labaPada, hargaUntukKanal: hargaUntukKanal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Hpp = api;
})(typeof window !== 'undefined' ? window : this);
