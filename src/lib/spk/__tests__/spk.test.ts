/**
 * Unit test engine SPK — verifikasi terhadap perhitungan manual langkah demi langkah.
 *
 * Studi kasus: 5 alternatif × 5 kriteria (A1–A5 dari data/destinasi_kedu.csv).
 * Nilai harapan (ground truth) dihitung TERPISAH dari kode TypeScript ini, langsung dari rumus SDD §4,
 * menggunakan aritmetika desimal presisi 50 digit (Python `decimal`) — setara hitungan manual Excel.
 * Untuk SAW, matriks R ditulis sebagai pecahan eksak agar mudah dicek dengan tangan.
 *
 * Toleransi verifikasi: ≤ 1e-6 (NFR-01).
 */
import { describe, expect, it } from "vitest";
import {
  bandingkan,
  bobotSkenario,
  hitungSAW,
  hitungSPK,
  hitungTOPSIS,
  interpretasiRho,
  normalisasiBobot,
  rankDescending,
  spearmanRho,
  SpkError,
  ujiSensitivitas,
  type SpkInput,
} from "@/lib/spk";

const TOL = 1e-6;

function expectVecClose(actual: readonly number[], expected: readonly number[], tol = TOL) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((a, i) => {
    expect(Number.isFinite(a)).toBe(true);
    expect(Math.abs(a - expected[i]), `indeks ${i}: ${a} vs ${expected[i]}`).toBeLessThanOrEqual(tol);
  });
}

function expectMatClose(actual: readonly number[][], expected: readonly number[][], tol = TOL) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((row, i) => expectVecClose(row, expected[i], tol));
}

const maxAbsError = (a: readonly number[], b: readonly number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

// ─────────────────────────────────────────────────────────────────────────────
// Studi kasus 5 × 5
//                      C1 Harga(cost)  C2 Rating(benefit)  C3 Ulasan(benefit)  C4 Fasilitas(benefit)  C5 Jarak(cost)
// A1 Candi Borobudur        50000            4.7               104545                 5                  17.9
// A2 Punthuk Setumbu        20000            4.6                 9296                 5                  21.1
// A3 Ketep Pass             10500            4.5                21172                 4                  27.1
// A4 Bukit Rhema            25000            4.8                24435                 5                  20.8
// A5 Nepal Van Java         10000            4.6                10686                 4                  21.5
// Bobot W = [0.25, 0.25, 0.15, 0.20, 0.15]  (Σ = 1.0)
// ─────────────────────────────────────────────────────────────────────────────
const KASUS: SpkInput = {
  alternatif: [
    { kode: "A1", nama: "Candi Borobudur" },
    { kode: "A2", nama: "Punthuk Setumbu" },
    { kode: "A3", nama: "Ketep Pass" },
    { kode: "A4", nama: "Bukit Rhema" },
    { kode: "A5", nama: "Nepal Van Java" },
  ],
  kriteria: [
    { kode: "C1", nama: "Harga Tiket", jenis: "cost", bobot: 0.25 },
    { kode: "C2", nama: "Rating", jenis: "benefit", bobot: 0.25 },
    { kode: "C3", nama: "Jumlah Ulasan", jenis: "benefit", bobot: 0.15 },
    { kode: "C4", nama: "Fasilitas", jenis: "benefit", bobot: 0.2 },
    { kode: "C5", nama: "Jarak", jenis: "cost", bobot: 0.15 },
  ],
  matriks: [
    [50000, 4.7, 104545, 5, 17.9],
    [20000, 4.6, 9296, 5, 21.1],
    [10500, 4.5, 21172, 4, 27.1],
    [25000, 4.8, 24435, 5, 20.8],
    [10000, 4.6, 10686, 4, 21.5],
  ],
};

describe("SAW — studi kasus 5×5 (manual)", () => {
  const saw = hitungSAW(KASUS);

  it("Langkah 1: max & min tiap kriteria", () => {
    expectVecClose(saw.max, [50000, 4.8, 104545, 5, 27.1]);
    expectVecClose(saw.min, [10000, 4.5, 9296, 4, 17.9]);
  });

  it("Langkah 2: matriks normalisasi R (benefit x/max, cost min/x) — pecahan eksak", () => {
    // C1 cost: 10000/x | C2 benefit: x/4.8 | C3 benefit: x/104545 | C4 benefit: x/5 | C5 cost: 17.9/x
    expectMatClose(saw.R, [
      [10000 / 50000, 4.7 / 4.8, 104545 / 104545, 5 / 5, 17.9 / 17.9],
      [10000 / 20000, 4.6 / 4.8, 9296 / 104545, 5 / 5, 17.9 / 21.1],
      [10000 / 10500, 4.5 / 4.8, 21172 / 104545, 4 / 5, 17.9 / 27.1],
      [10000 / 25000, 4.8 / 4.8, 24435 / 104545, 5 / 5, 17.9 / 20.8],
      [10000 / 10000, 4.6 / 4.8, 10686 / 104545, 4 / 5, 17.9 / 21.5],
    ]);
    // Bentuk desimal hasil hitung manual (ground truth presisi tinggi)
    expectMatClose(saw.R, [
      [0.2, 0.97916666666666667, 1, 1, 1],
      [0.5, 0.95833333333333333, 0.088918647472380315, 1, 0.84834123222748815],
      [0.95238095238095238, 0.9375, 0.20251566311157875, 0.8, 0.66051660516605166],
      [0.4, 1, 0.23372710316131809, 1, 0.86057692307692308],
      [1, 0.95833333333333333, 0.10221435745372806, 0.8, 0.83255813953488372],
    ]);
  });

  it("Langkah 3: nilai preferensi V_i = Σ w_j · r_ij", () => {
    // Contoh manual A1: 0.25·0.2 + 0.25·0.979167 + 0.15·1 + 0.20·1 + 0.15·1 = 0.794792
    expect(Math.abs(saw.V[0] - (0.25 * 0.2 + 0.25 * (4.7 / 4.8) + 0.15 * 1 + 0.2 * 1 + 0.15 * 1))).toBeLessThanOrEqual(TOL);
    const expectedV = [0.79479166666666667, 0.7051723152883136, 0.76192507833688266, 0.71414560393573618, 0.7897992078816251];
    expectVecClose(saw.V, expectedV);
    expect(maxAbsError(saw.V, expectedV)).toBeLessThan(1e-12); // presisi aktual jauh di bawah toleransi
    // WR = w·r dan Σ baris WR = V
    saw.WR.forEach((row, i) => expect(Math.abs(row.reduce((s, x) => s + x, 0) - saw.V[i])).toBeLessThanOrEqual(1e-12));
  });

  it("Langkah 4: peringkat descending (A1 > A5 > A3 > A4 > A2)", () => {
    expect(saw.rank).toEqual([1, 5, 3, 4, 2]);
    expect(saw.urutan.map((u) => u.kode)).toEqual(["A1", "A5", "A3", "A4", "A2"]);
    expect(saw.adaTies).toBe(false);
  });
});

describe("TOPSIS — studi kasus 5×5 (manual)", () => {
  const t = hitungTOPSIS(KASUS);

  it("Langkah 1: pembagi normalisasi vektor sqrt(Σ x²)", () => {
    // Contoh manual C4: sqrt(5² + 5² + 4² + 5² + 4²) = sqrt(107) = 10.344080
    expect(Math.abs(t.pembagi[3] - Math.sqrt(107))).toBeLessThanOrEqual(TOL);
    expectVecClose(t.pembagi, [61116.691664389034, 10.377861051295686, 110343.03804952989, 10.3440804327886, 48.937919857713609]);
  });

  it("Langkah 2: matriks normalisasi R = x / sqrt(Σx²)", () => {
    expectMatClose(t.R, [
      [0.81810711015847713, 0.45288715822738834, 0.94745442800906652, 0.4833682445228318, 0.36576953111296979],
      [0.32724284406339085, 0.44325126124382688, 0.084246366280283919, 0.4833682445228318, 0.43115849756891969],
      [0.1718024931332802, 0.43361536426026543, 0.19187436175625765, 0.38669459561826544, 0.55376280967382577],
      [0.40905355507923856, 0.46252305521094979, 0.22144577883592272, 0.4833682445228318, 0.42502828196367439],
      [0.16362142203169543, 0.44325126124382688, 0.096843445575636183, 0.38669459561826544, 0.43933211837591343],
    ]);
  });

  it("Langkah 3: matriks terbobot Y = w · r", () => {
    expectMatClose(t.Y, [
      [0.20452677753961928, 0.11322178955684708, 0.14211816420135998, 0.09667364890456636, 0.054865429666945468],
      [0.081810711015847713, 0.11081281531095672, 0.012636954942042588, 0.09667364890456636, 0.064673774635337954],
      [0.042950623283320049, 0.10840384106506636, 0.028781154263438648, 0.077338919123653088, 0.083064421451073865],
      [0.10226338876980964, 0.11563076380273745, 0.033216866825388407, 0.09667364890456636, 0.063754242294551159],
      [0.040905355507923856, 0.11081281531095672, 0.014526516836345428, 0.077338919123653088, 0.065899817756387015],
    ]);
  });

  it("Langkah 4: solusi ideal A⁺ (benefit max / cost min) dan A⁻ (benefit min / cost max)", () => {
    expectVecClose(t.idealPositif, [0.040905355507923856, 0.11563076380273745, 0.14211816420135998, 0.09667364890456636, 0.054865429666945468]);
    expectVecClose(t.idealNegatif, [0.20452677753961928, 0.10840384106506636, 0.012636954942042588, 0.077338919123653088, 0.083064421451073865]);
    // C1 & C5 cost → A⁺ = minimum kolom, A⁻ = maksimum kolom
    expect(t.idealPositif[0]).toBe(Math.min(...t.Y.map((r) => r[0])));
    expect(t.idealNegatif[4]).toBe(Math.max(...t.Y.map((r) => r[4])));
  });

  it("Langkah 5: jarak D⁺ dan D⁻", () => {
    expectVecClose(t.dPlus, [0.16363915455841108, 0.13622792635569705, 0.11861999944166285, 0.12531285570868281, 0.12960875973944439]);
    expectVecClose(t.dMinus, [0.13400601140346976, 0.12560686209752302, 0.16238069095795956, 0.10807532865009346, 0.16454776500681985]);
  });

  it("Langkah 6: preferensi V = D⁻ / (D⁺ + D⁻) dan peringkat (A3 > A5 > A2 > A4 > A1)", () => {
    const expectedV = [0.45022068801423705, 0.47971800401138901, 0.57786580782784353, 0.46307112310344954, 0.55938845874235394];
    expectVecClose(t.V, expectedV);
    expect(maxAbsError(t.V, expectedV)).toBeLessThan(1e-12);
    expect(t.rank).toEqual([5, 3, 1, 4, 2]);
    expect(t.urutan.map((u) => u.kode)).toEqual(["A3", "A5", "A2", "A4", "A1"]);
  });
});

describe("Perbandingan SAW vs TOPSIS — studi kasus 5×5", () => {
  const hasil = hitungSPK(KASUS);
  const p = hasil.perbandingan;

  it("d_i = Rank_SAW − Rank_TOPSIS, d², Σd²", () => {
    // Rank SAW  = [1, 5, 3, 4, 2]; Rank TOPSIS = [5, 3, 1, 4, 2]
    expect(p.baris.map((b) => b.d)).toEqual([-4, 2, 2, 0, 0]);
    expect(p.baris.map((b) => b.d2)).toEqual([16, 4, 4, 0, 0]);
    expect(p.sumD2).toBe(24);
  });

  it("Spearman ρ = 1 − 6Σd² / (m(m²−1)) = 1 − 144/120 = −0.2", () => {
    expect(p.metodeRho).toBe("spearman-klasik");
    expect(Math.abs((p.spearmanRho ?? NaN) - -0.2)).toBeLessThanOrEqual(TOL);
    expect(p.interpretasi).toBe("Sangat lemah (berlawanan/negatif)");
  });

  it("Irisan Top-5 dan jumlah peringkat identik", () => {
    // m = 5 → Top-5 memuat semua alternatif, irisan = 5 (100%)
    expect(p.topN).toBe(5);
    expect(p.irisanTop.jumlah).toBe(5);
    expect(p.irisanTop.persen).toBe(100);
    expect(p.rankIdentik.kode).toEqual(["A4", "A5"]);
    expect(p.rankIdentik.jumlah).toBe(2);
    expect(p.rankIdentik.persen).toBe(40);
  });

  it("Top-3 SAW {A1,A5,A3} vs TOPSIS {A3,A5,A2} → irisan 2", () => {
    const top3 = bandingkan(hasil.saw, hasil.topsis, KASUS.alternatif, 3);
    expect(top3.topSaw).toEqual(["A1", "A5", "A3"]);
    expect(top3.topTopsis).toEqual(["A3", "A5", "A2"]);
    expect(top3.irisanTop.kode.sort()).toEqual(["A3", "A5"]);
  });
});

describe("Uji sensitivitas (perubahan relatif + normalisasi ulang)", () => {
  it("C1 +10%: w'₁ = 0.25·1.1 = 0.275, Σw' = 1.025, w'' = w'/1.025", () => {
    const { sebelum, sesudah } = bobotSkenario([0.25, 0.25, 0.15, 0.2, 0.15], 0, 0.1);
    expectVecClose(sebelum, [0.275, 0.25, 0.15, 0.2, 0.15]);
    expectVecClose(sesudah, [0.26829268292682927, 0.24390243902439024, 0.14634146341463415, 0.1951219512195122, 0.14634146341463415]);
    expect(Math.abs(sesudah.reduce((s, w) => s + w, 0) - 1)).toBeLessThanOrEqual(1e-12);
  });

  it("C1 +10%: V SAW & TOPSIS dihitung ulang dengan bobot ternormalisasi", () => {
    const { sesudah } = bobotSkenario([0.25, 0.25, 0.15, 0.2, 0.15], 0, 0.1);
    const saw = hitungSAW(KASUS, sesudah);
    const topsis = hitungTOPSIS(KASUS, sesudah);
    expectVecClose(saw.V, [0.78028455284552846, 0.70016811247640352, 0.76657034355746972, 0.70648351603486456, 0.79492605646987815]);
    expectVecClose(topsis.V, [0.42676299505335639, 0.50019876847894322, 0.60071349365862543, 0.47841326484287496, 0.58249290257594487]);
    expect(saw.rank).toEqual([2, 5, 3, 4, 1]); // Top-1 SAW bergeser A1 → A5
    expect(topsis.rank).toEqual([5, 3, 1, 4, 2]);
  });

  const hasil = ujiSensitivitas(KASUS);

  it("menghasilkan n × 4 skenario (±10%, ±20%) dengan Σw'' = 1.0 di setiap skenario", () => {
    expect(hasil.deltas).toEqual([-0.2, -0.1, 0.1, 0.2]);
    expect(hasil.skenario).toHaveLength(5 * 4);
    for (const s of hasil.skenario) {
      expect(Math.abs(s.bobot.reduce((a, w) => a + w, 0) - 1)).toBeLessThanOrEqual(1e-12);
      const k = KASUS.kriteria.findIndex((c) => c.kode === s.kriteria);
      expect(Math.abs(s.bobotSebelumNormalisasi[k] - KASUS.kriteria[k].bobot * (1 + s.delta))).toBeLessThanOrEqual(1e-15);
    }
    expect(hasil.skenario.map((s) => s.nama).slice(0, 4)).toEqual([
      "Sensitivitas C1 -20%",
      "Sensitivitas C1 -10%",
      "Sensitivitas C1 +10%",
      "Sensitivitas C1 +20%",
    ]);
  });

  it("skenario dasar identik dengan hitungSPK dan stabilitas tercatat", () => {
    const dasar = hitungSPK(KASUS);
    expect(hasil.dasar.top1Saw).toBe("A1");
    expect(hasil.dasar.top1Topsis).toBe("A3");
    expect(hasil.dasar.spearmanSawVsTopsis).toBeCloseTo(dasar.perbandingan.spearmanRho!, 12);
    expect(hasil.dasar.spearmanSawVsDasar).toBe(1);
    const c1plus10 = hasil.skenario.find((s) => s.nama === "Sensitivitas C1 +10%")!;
    expect(c1plus10.top1Saw).toBe("A5");
    expect(c1plus10.top1SawBerubah).toBe(true);
    expect(c1plus10.top1TopsisBerubah).toBe(false);
    expect(c1plus10.rankSaw).toEqual([2, 5, 3, 4, 1]);
  });

  it("tidak mengubah bobot master pada input (FR-10)", () => {
    expect(KASUS.kriteria.map((k) => k.bobot)).toEqual([0.25, 0.25, 0.15, 0.2, 0.15]);
  });

  it("menolak δ ≤ −100%", () => {
    expect(() => bobotSkenario([0.5, 0.5], 0, -1)).toThrow(SpkError);
  });
});

describe("Peringkat dengan nilai kembar (ties)", () => {
  const alt = ["A1", "A2", "A3", "A4"].map((kode) => ({ kode }));

  it("peringkat kompetisi standar & fraksional", () => {
    const r = rankDescending([0.5, 0.9, 0.7, 0.7], alt);
    expect(r.rank).toEqual([4, 1, 2, 2]);
    expect(r.rankFraksional).toEqual([4, 1, 2.5, 2.5]);
    expect(r.adaTies).toBe(true);
    expect(r.urutan.map((u) => u.kode)).toEqual(["A2", "A3", "A4", "A1"]); // ties: urutan input stabil
  });

  it("nilai yang sama secara matematis tetapi berbeda ~1e-16 tetap dianggap kembar", () => {
    const a = 0.1 + 0.2; // 0.30000000000000004
    const r = rankDescending([a, 0.3], alt.slice(0, 2));
    expect(r.rank).toEqual([1, 1]);
  });

  it("SAW: alternatif identik mendapat V & peringkat sama", () => {
    const input: SpkInput = {
      alternatif: alt.slice(0, 3),
      kriteria: [
        { kode: "C1", jenis: "benefit", bobot: 0.6 },
        { kode: "C2", jenis: "cost", bobot: 0.4 },
      ],
      matriks: [
        [3, 2],
        [3, 2],
        [1, 4],
      ],
    };
    const saw = hitungSAW(input);
    // A1 = A2 = 0.6·1 + 0.4·1 = 1.0 ; A3 = 0.6·(1/3) + 0.4·(2/4) = 0.4
    expectVecClose(saw.V, [1, 1, 0.4]);
    expect(saw.rank).toEqual([1, 1, 3]);
  });
});

describe("Spearman ρ", () => {
  it("tanpa ties: identik = 1, terbalik = −1", () => {
    expect(spearmanRho([1, 2, 3, 4, 5], [1, 2, 3, 4, 5])).toEqual({ rho: 1, metode: "spearman-klasik" });
    expect(spearmanRho([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]).rho).toBeCloseTo(-1, 12);
  });

  it("dengan ties: Pearson pada peringkat fraksional (hitung manual = 0.850841)", () => {
    // V_A = [0.9, 0.7, 0.7, 0.5, 0.3, 0.3] → rank [1, 2.5, 2.5, 4, 5.5, 5.5]
    // V_B = [0.8, 0.9, 0.6, 0.6, 0.4, 0.2] → rank [2, 1, 3.5, 3.5, 5, 6]
    const alt6 = ["A1", "A2", "A3", "A4", "A5", "A6"].map((kode) => ({ kode }));
    const ra = rankDescending([0.9, 0.7, 0.7, 0.5, 0.3, 0.3], alt6).rankFraksional;
    const rb = rankDescending([0.8, 0.9, 0.6, 0.6, 0.4, 0.2], alt6).rankFraksional;
    expect(ra).toEqual([1, 2.5, 2.5, 4, 5.5, 5.5]);
    expect(rb).toEqual([2, 1, 3.5, 3.5, 5, 6]);
    const { rho, metode } = spearmanRho(ra, rb);
    expect(metode).toBe("pearson-rank-ties");
    expect(Math.abs((rho ?? NaN) - 0.85084104348780828)).toBeLessThanOrEqual(TOL);
  });

  it("tidak terdefinisi bila m < 2 atau seluruh peringkat kembar", () => {
    expect(spearmanRho([1], [1])).toEqual({ rho: null, metode: "tidak-terdefinisi" });
    expect(spearmanRho([1, 1, 1], [1, 2, 3]).rho).toBeNull();
    expect(interpretasiRho(null)).toBe("Tidak terdefinisi");
  });

  it("interpretasi kekuatan korelasi", () => {
    expect(interpretasiRho(0.85)).toBe("Sangat kuat (searah/positif)");
    expect(interpretasiRho(0.65)).toBe("Kuat (searah/positif)");
    expect(interpretasiRho(0.45)).toBe("Sedang (searah/positif)");
    expect(interpretasiRho(-0.25)).toBe("Lemah (berlawanan/negatif)");
    expect(interpretasiRho(0)).toBe("Tidak ada korelasi");
  });
});

describe("Guard & validasi input (NFR-05: tanpa NaN/Infinity, error jelas)", () => {
  const base = (): SpkInput => structuredClone(KASUS);

  it("menolak x = 0 (pembagi 0 pada cost SAW) dengan SpkError, bukan Infinity", () => {
    const input = base();
    input.matriks[2][0] = 0;
    expect(() => hitungSAW(input)).toThrow(SpkError);
    expect(() => hitungTOPSIS(input)).toThrow(SpkError);
    try {
      hitungSAW(input);
    } catch (e) {
      expect((e as SpkError).details.join(" ")).toContain("A3 × C1");
    }
  });

  it("menolak nilai negatif, NaN, dan Infinity", () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const input = base();
      input.matriks[0][1] = bad;
      expect(() => hitungSAW(input)).toThrow(SpkError);
    }
  });

  it("menolak total bobot ≠ 1.0 (FR-03) dan menerima selisih ≤ 1e-6", () => {
    expect(() => hitungSAW(KASUS, [0.3, 0.25, 0.15, 0.2, 0.15])).toThrow(/Total bobot/);
    expect(() => hitungSAW(KASUS, [0.2500004, 0.25, 0.15, 0.2, 0.15])).not.toThrow();
  });

  it("menolak dimensi tidak konsisten", () => {
    const input = base();
    input.matriks[0] = [1, 2, 3];
    expect(() => hitungTOPSIS(input)).toThrow(SpkError);
    expect(() => hitungSAW(KASUS, [0.5, 0.5])).toThrow(SpkError);
  });

  it("TOPSIS: semua alternatif identik → D⁺ + D⁻ = 0 → V = 0 (guard SDD), semua peringkat 1", () => {
    const input: SpkInput = {
      alternatif: [{ kode: "A1" }, { kode: "A2" }, { kode: "A3" }],
      kriteria: [
        { kode: "C1", jenis: "benefit", bobot: 0.5 },
        { kode: "C2", jenis: "cost", bobot: 0.5 },
      ],
      matriks: [
        [2, 3],
        [2, 3],
        [2, 3],
      ],
    };
    const t = hitungTOPSIS(input);
    expect(t.V).toEqual([0, 0, 0]);
    expect(t.rank).toEqual([1, 1, 1]);
    expect(hitungSPK(input).perbandingan.spearmanRho).toBeNull();
  });
});

describe("Invarian matematis", () => {
  const { saw, topsis } = hitungSPK(KASUS);

  it("SAW: 0 < r ≤ 1, nilai terbaik tiap kolom = 1, 0 < V ≤ 1", () => {
    saw.R.flat().forEach((r) => expect(r > 0 && r <= 1).toBe(true));
    for (let j = 0; j < 5; j++) expect(Math.max(...saw.R.map((row) => row[j]))).toBe(1);
    saw.V.forEach((v) => expect(v > 0 && v <= 1).toBe(true));
  });

  it("TOPSIS: Σ r² tiap kolom = 1, 0 ≤ V ≤ 1, D⁺/D⁻ ≥ 0", () => {
    for (let j = 0; j < 5; j++) expect(Math.abs(topsis.R.reduce((s, row) => s + row[j] ** 2, 0) - 1)).toBeLessThanOrEqual(1e-12);
    topsis.V.forEach((v) => expect(v >= 0 && v <= 1).toBe(true));
    [...topsis.dPlus, ...topsis.dMinus].forEach((d) => expect(d >= 0).toBe(true));
  });

  it("normalisasiBobot: hasil berjumlah 1 dan proporsional", () => {
    const w = normalisasiBobot([2, 1, 1]);
    expectVecClose(w, [0.5, 0.25, 0.25]);
    expect(() => normalisasiBobot([0, 0])).toThrow(SpkError);
  });
});
