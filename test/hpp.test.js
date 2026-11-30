// Uji rumus web = rumus aplikasi (angka dari CalcTest.kt aplikasi Harga Jual). Jalankan: node test/hpp.test.js
const assert = require('node:assert/strict');
const H = require('../docs/assets/hpp.js');

const near = (a, b, eps = 0.0001) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const ojol = { komisiPersen: 20, biayaTetap: 0 };
const langsung = { komisiPersen: 0, biayaTetap: 0 };
const mp = { komisiPersen: 8, biayaTetap: 1000 };

// hargaPerBase_convertsUnits
near(H.hargaPerBase(18000, 1, 'kg'), 18);
near(H.hargaPerBase(20000, 1, 'L'), 20);

// hpp_withYieldWasteLaborPackaging: baris gula (beli kg, pakai sdm) dilewati dan dilaporkan
{
  const h = H.hitungHpp({
    bahan: [
      { harga: 18000, isi: 1, satuanBeli: 'kg', pakai: 2, satuanPakai: 'sdm' },
      { harga: 20000, isi: 1, satuanBeli: 'L', pakai: 1, satuanPakai: 'L' },
    ],
    hasil: 10, susut: 10, tenaga: 5000, kemasan: 1500, overhead: 500,
  });
  assert.deepEqual(h.masalah, [0]);
  near(h.biayaBahanBatch, 22000);
  near(h.perUnitProduksi, (22000 + 5000) / 10);
  near(h.hppPerUnit, 2700 + 1500 + 500);
}

// hargaDiKanal_perChannelPriceList: HPP = kemasan saja Rp6.000, margin 30%, tanpa pembulatan
near(H.hargaUntukKanal(6000, langsung, 30, 0).harga, 8572);
near(H.hargaUntukKanal(6000, ojol, 30, 0).harga, 12000);
near(H.hargaUntukKanal(6000, mp, 30, 0).harga, 11291);
assert.ok(!H.hargaUntukKanal(6000, { komisiPersen: 75, biayaTetap: 0 }, 30, 0).valid);

// channelPriceHitsTargetMarginAfterCommission
{
  const r = H.hargaUntukKanal(6000, ojol, 40, 0);
  near(r.harga, 15000);
  near(r.laba, 6000);
  near(r.marginPersen, 40);
}
// roundingAndFixedFee: (10000+1000)/(1-0,08-0,30)=17741,9 -> 18000
{
  const r = H.hargaUntukKanal(10000, mp, 30, 500);
  near(r.harga, 18000);
  assert.ok(r.marginPersen >= 30);
}
// impossibleMarginIsInvalid
assert.ok(!H.hargaUntukKanal(5000, { komisiPersen: 70, biayaTetap: 0 }, 40, 500).valid);
// manualPriceUsedOffline
near(H.labaPada(4000, langsung, 12000).laba, 8000);

// Contoh di halaman: es kopi susu gula aren, 10 gelas
{
  const h = H.hitungHpp({
    bahan: [
      { harga: 60000, isi: 500, satuanBeli: 'g', pakai: 150, satuanPakai: 'g' },
      { harga: 20000, isi: 1, satuanBeli: 'L', pakai: 1500, satuanPakai: 'ml' },
      { harga: 35000, isi: 1, satuanBeli: 'L', pakai: 300, satuanPakai: 'ml' },
      { harga: 10000, isi: 5, satuanBeli: 'kg', pakai: 2, satuanPakai: 'kg' },
    ],
    hasil: 10, susut: 5, tenaga: 20000, kemasan: 1500, overhead: 500,
  });
  near(h.biayaBahanBatch, 65625);
  near(h.hppPerUnit, 10562.5);
  near(H.hargaUntukKanal(h.hppPerUnit, langsung, 40, 500).harga, 18000);
  near(H.hargaUntukKanal(h.hppPerUnit, ojol, 40, 500).harga, 26500);
}
// Satuan lusin dan butir
near(H.biayaBahan({ harga: 30000, isi: 1, satuanBeli: 'lusin', pakai: 3, satuanPakai: 'butir' }), 7500);
assert.equal(H.biayaBahan({ harga: 30000, isi: 1, satuanBeli: 'kg', pakai: 3, satuanPakai: 'butir' }), null);

console.log('hpp.test.js: semua lulus');
