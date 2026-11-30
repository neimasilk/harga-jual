// Uji rumus web = rumus aplikasi (angka diambil dari MpCalcTest.kt aplikasi Harga Jual). Jalankan: node test/mp.test.js
const assert = require('node:assert/strict');
const M = require('../docs/assets/mp.js');

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const byId = (id) => M.semua().find((m) => m.id === id);
const shopee = byId('shopee');   // Kategori A: 10% + Rp1.250/pesanan, program mati
const tiktok = byId('tiktok');   // 9% + 6,5% (maks Rp60rb) + Rp1.250 + Rp1.000

// shopee_defaultFeesOnPrice
{
  const r = M.pada(shopee, 20000, 50000, 1);
  near(r.totalPotongan, 6250);
  near(r.diterima, 43750);
  near(r.laba, 23750);
  assert.equal(r.potongan.length, 2);
}
// shopee_minimalPrice_noRounding: P = 21250 / 0,6 = 35416,67 -> 35417
{
  const r = M.hargaMinimal(shopee, 20000, 30, 0, 1);
  assert.ok(r.valid);
  near(r.harga, 35417);
  assert.ok(r.marginPersen >= 30 - 1e-6);
}
// rounding_keepsTarget
{
  const r = M.hargaMinimal(shopee, 20000, 30, 500, 1);
  near(r.harga, 35500);
  assert.ok(r.marginPersen >= 30);
}
// orderFee_isSharedByItemsInOrder
near(M.pada(shopee, 0, 10000, 1).totalPotongan, 1000 + 1250);
near(M.pada(shopee, 0, 10000, 5).totalPotongan, 1000 + 250);
// tiktok_dynamicCommissionIsCapped: P = 2.062.250 / 0,81
{
  const r = M.hargaMinimal(tiktok, 2000000, 10, 0, 1);
  assert.ok(r.valid);
  near(r.harga, 2545988);
  const d = r.potongan.find((p) => p.nama === 'Komisi dinamis');
  assert.ok(d.dibatasi);
  near(d.nilai, 60000);
}
// tiktok_smallItemUncapped: 2700 + 1950 + 1250 + 1000
{
  const r = M.pada(tiktok, 10000, 30000, 1);
  near(r.totalPotongan, 6900);
  assert.ok(!r.potongan.some((p) => p.dibatasi));
}
// optionalProgram_addsWhenEnabled
{
  const withGox = M.salin(shopee);
  withGox.komponen.find((x) => x.id === 'gox').aktif = true;
  near(M.pada(withGox, 0, 100000, 1).totalPotongan, 18750);
  near(M.pada(withGox, 0, 1000000, 1).totalPotongan, 100000 + 40000 + 1250);
}
// impossibleTarget_isInvalid
{
  const heavy = { komponen: [{ id: 'a', nama: 'A', persen: 50, maksPerItem: 0, perPesanan: 0, aktif: true }] };
  assert.ok(!M.hargaMinimal(heavy, 10000, 60, 0, 1).valid);
  assert.ok(!M.hargaMinimal(shopee, 0, 30, 0, 1).valid);
}
// capMakesHighTargetFeasibleAtHighPrice: P*0,4 = 11.000 -> 27.500
{
  const capped = { komponen: [{ id: 'a', nama: 'A', persen: 50, maksPerItem: 1000, perPesanan: 0, aktif: true }] };
  const r = M.hargaMinimal(capped, 10000, 60, 0, 1);
  assert.ok(r.valid);
  assert.ok(r.marginPersen >= 60 - 1e-6);
  near(r.harga, 27500);
}
// categoryChoice_setsCategoryFee (dan tidak mengubah objek asal)
{
  const c = M.pilihKategori(shopee, 2);
  assert.equal(c.komponen.find((x) => x.id === 'admin').persen, 6.75);
  assert.equal(c.kategoriDipilih, 2);
  assert.equal(shopee.komponen.find((x) => x.id === 'admin').persen, 10);
}
// Tokopedia sama dengan TikTok Shop kecuali batas logistik di keterangan
near(M.pada(byId('tokopedia'), 10000, 30000, 1).totalPotongan, 6900);

// Format
assert.equal(M.rupiah(35417), 'Rp35.417');
assert.equal(M.rupiah(-1250.4), '-Rp1.250');
assert.equal(M.parseRupiah('Rp 50.000'), 50000);
assert.equal(M.parseRupiah(''), null);
assert.equal(M.parseAngka('7,5'), 7.5);
assert.equal(M.parseAngka('abc'), null);
assert.equal(M.persen(12.5), '12,5%');
assert.equal(M.bulatkan(12300, 500), 12500);

console.log('mp.test.js: semua lulus');
