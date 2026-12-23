import * as readlineSync from "readline-sync"

// TAMBAHAN: tipe khusus status supaya salah ketik (mis. "selesai") ditandai TypeScript
type Status = "Belum" | "Proses" | "Selesai";

interface Tugas {
    id: number;
    nama: string;
    kategori: string 
    kesulitan: number;
    deadline: string
    estimasi: number
    status: Status; // REVISI: sebelumnya string
}

interface nilaiSkor {
    waktu: number;
    kesulitan: number;
    kategori: number;
    bonus: number;
}

interface kategori {
    nama: string;
    bobot: number;
}

const jam_kerja_perhari: number = 3;
const daftarStatus: string[] = ["Belum", "Proses", "Selesai"]
const daftarSatuan: string[] = ["Detik", "Menit", "Jam", "Hari", "Minggu", "Bulan"]
const daftarKategori: kategori[] = [
    { nama: "kuliah", bobot: 5 },
    { nama: "pekerjaan", bobot: 5 },
    { nama: "kesehatan", bobot: 4 },
    { nama: "organisasi", bobot: 3 },
    { nama: "pribadi", bobot: 4 },
    { nama: "hiburan", bobot: 2 },
    { nama: "lainnya", bobot: 1 }
]
let daftarTugas: Tugas[] = [];
let idTugas: number = 1;
let appberjalan: boolean = true;

function menu (): void {
    console.log("=== Aplikasi Prioritas Tugas ===");
    console.log("1. Tambah Tugas"); 
    console.log("2. Lihat Daftar Tugas"); 
    console.log("3. Lihat Daftar Tugas Berdasarkan Id");
    console.log("4. Ubah Tugas"); 
    console.log("5. Hapus Tugas"); 
    console.log("6. Cari Tugas") 
    console.log("7. Tabel Prioritas dan Jadwal Hari ini")
    console.log("8. Tandai Tugas Selesai"); // TAMBAHAN: menu baru
    console.log("0. Keluar");
    console.log("================================");
}

function konversiKeDetik(nilai: number, satuan: number): number {
    let pengali: number = 1;
    switch (satuan) {
        case 1:
            pengali = 1
            break;
            case 2:
                pengali = 60
                break;
                case 3:
                    pengali = 60 * 60
                    break
                    case 4:
                        pengali = 60 * 60 * 24
                        break
                        case 5: 
                        pengali = 60 * 60 * 24 * 7
                        break;
                        case 6: 
                            pengali = 60 * 60 * 24 * 30
                            break;
                            default:
                            pengali = 1
                            break;
    }
    return nilai * pengali;
}

function formatDurasi(detik: number): string {
    let angka: number = detik;
    let satuan: string = "detik";
    if (detik >= 60 * 60 * 24 *30) {
        angka = detik / (60 * 60 * 24 *30);
        satuan = "bulan";
    } else if (detik >= 60 * 60 * 24 * 7 ) {
        angka = detik / (60 * 60 * 24 * 7);
        satuan = "minggu";
    } else if (detik >= 60 * 60 * 24) {
        angka = detik / (60 * 60 * 24);
        satuan = "hari";
    } else if (detik >= 60 * 60) {
        angka = detik / (60 * 60);
        satuan = "jam";
    } else if (detik >= 60) {
        angka = detik / 60;
        satuan = "menit";
    }
    return `${Math.round(angka *10)/10} ${satuan}`;
}

function parseTanggal(teks: string): Date {
  const bagian: string[] = teks.split("-");
  const hari: number = Number(bagian[0]);
  const bulan: number = Number(bagian[1]);
  const tahun: number = Number(bagian[2]);
  return new Date(tahun, bulan - 1, hari);
}

function hitungSisaHari(deadline: string): number {
  const target: Date = parseTanggal(deadline);
  const hariIni: Date = new Date();
  hariIni.setHours(0, 0, 0, 0);
  const selisih: number = (target.getTime() - hariIni.getTime()) / (1000 * 60 * 60 * 24);
  return Math.round(selisih);
}

function labelSisaWaktu(sisaHari: number): string {
  if (sisaHari < 0) {
    return `Lewat ${Math.abs(sisaHari)} hari`;
  }
  if (sisaHari === 0) {
    return "Hari ini";
  }
  return `${sisaHari} hari`;
}

function cariBobotKategori(nama: string): number {
  const kategori: kategori | undefined = daftarKategori.find((k) => k.nama === nama);
  return kategori === undefined ? 0 : kategori.bobot;
}

function hitungNilaiSkor(tugas: Tugas): nilaiSkor {
  const sisaHari: number = hitungSisaHari(tugas.deadline);
  let waktu: number = 0;

  if (sisaHari < 0) {
    waktu += 60;
  } else if (sisaHari <= 1) {
    waktu += 50;
  } else if (sisaHari <= 3) {
    waktu += 40;
  } else if (sisaHari <= 7) {
    waktu += 25;
  } else {
    waktu += 10;
  }

  const kesulitan: number = tugas.kesulitan * 6;
  const kategori: number = cariBobotKategori(tugas.kategori);
  let bonus: number = 0;
  const durasiJam: number = tugas.estimasi/ 3600;

  if (durasiJam >= 5 && sisaHari <= 7) {
    bonus += 10;
  }

  if (tugas.status === "Proses") { // REVISI: sebelumnya "proses" (tidak pernah cocok)
    bonus -= 5;
  }

  return { waktu, kesulitan, kategori, bonus };
}

function hitungSkorPrioritas(tugas: Tugas): number {
  const poin: nilaiSkor = hitungNilaiSkor(tugas);
  let skor: number = poin.waktu + poin.kesulitan + poin.kategori + poin.bonus;

  if (tugas.status === "Selesai") { // REVISI: sebelumnya "selesai" (tidak pernah cocok)
    skor *= 0;
  }
  skor /= 1.1;

  return Math.round(skor * 10) / 10;
}

const labelLevel = (skor: number): string => {
  if (skor >= 70) {
    return "TINGGI";
  } else if (skor >= 45) {
    return "SEDANG";
  } else {
    return "RENDAH";
  }
};

function formatTanggal(tanggal: Date): string {
  const tahun: number = tanggal.getFullYear();
  const bulan: string = String(tanggal.getMonth() + 1).padStart(2, "0");
  const hari: string = String(tanggal.getDate()).padStart(2, "0");
  return `${hari}-${bulan}-${tahun}`;
}

function hitungTanggalMulai(tugas: Tugas): string {
  const durasiJam: number = tugas.estimasi / 3600;
  let hariButuh: number = Math.max(1, Math.ceil(durasiJam / jam_kerja_perhari));
  if (tugas.kesulitan >= 4) {
    hariButuh += 1;
  }
  const tanggalMulai: Date = parseTanggal(tugas.deadline);
  tanggalMulai.setDate(tanggalMulai.getDate() - hariButuh);

  const hariIni: Date = new Date();
  hariIni.setHours(0, 0, 0, 0);

  if (tanggalMulai < hariIni) {
    return `Hari ini (${formatTanggal(hariIni)})`;
  }

  return formatTanggal(tanggalMulai);
}

const labelKesulitan = (nilai: number): string => {
  let label: string = "";
  switch (nilai) {
    case 1:
      label = "Sangat mudah";
      break;
    case 2:
      label = "Mudah";
      break;
    case 3:
      label = "Sedang";
      break;
    case 4:
      label = "Sulit";
      break;
    default:
      label = "Sangat sulit";
      break;
  }
  return label;
}

function buatSaran(tugas: Tugas): string {
  let saran: string = "Kerjakan sesuai jadwal.";
  const sisaHari: number = hitungSisaHari(tugas.deadline);

  if (tugas.status !== "Selesai") { // REVISI: sebelumnya "selesai"
    if (sisaHari <= 3) {
      if (tugas.kesulitan >= 4) {
        saran = "SEGERA mulai! Tugas sulit dan deadline dekat.";
      } else {
        saran = "Selesaikan dalam waktu dekat.";
      }
    }
  } else {
    saran = "Sudah selesai, bagus!";
  }

  return saran;
}

function tanya(pertanyaan: string): string {
  return readlineSync.question(pertanyaan).trim();
}

function tanyaAngka(pesan: string, min: number, max: number): number {
  let hasil: number = NaN;
  while (Number.isNaN(hasil) || hasil < min || hasil > max || !Number.isInteger(hasil)) {
    const teks: string = tanya(pesan);
    hasil = teks === "" ? NaN : Number(teks);
    if (Number.isNaN(hasil) || hasil < min || hasil > max || !Number.isInteger(hasil)) {
      console.log(`  ! Input tidak valid. Masukkan angka ${min} sampai ${max}.`);
    }
  }
  return hasil;
}

function tanyaDurasi(): number {
  console.log("Satuan durasi:");
  for (const [i, nama] of daftarSatuan.entries()) {
    console.log(`  ${i + 1}. ${nama}`);
  }
  const satuan: number = tanyaAngka(`Pilih satuan (1-${daftarSatuan.length}): `, 1, daftarSatuan.length);
  const jumlah: number = tanyaAngka(`Berapa ${daftarSatuan[satuan - 1]}? `, 1, 100000);
  return konversiKeDetik(jumlah, satuan);
}

function tampilkanKategori(): void {
  console.log("Kategori:");
  for (const [i, k] of daftarKategori.entries()) {
    console.log(`  ${i + 1}. ${k.nama} (bobot ${k.bobot})`);
  }
}

function tanggalValid(teks: string): boolean {
  const formatBenar: boolean = /^\d{2}-\d{2}-\d{4}$/.test(teks);
  if (!formatBenar) {
    return false;
  }
  const tanggal: Date = parseTanggal(teks);
  const bagian: string[] = teks.split("-");
  return (
    tanggal.getDate() === Number(bagian[0]) &&
    tanggal.getMonth() === Number(bagian[1]) - 1 &&
    tanggal.getFullYear() === Number(bagian[2])
  );
}

function tanyaTanggal(pesan: string): string {
  let jawaban: string = "";
  do {
    jawaban = tanya(pesan);
    if (!tanggalValid(jawaban)) {
      console.log("  ! Tanggal tidak valid. Gunakan format DD-MM-YYYY, contoh 31-12-2026.");
    }
  } while (!tanggalValid(jawaban));
  return jawaban;
}

function tanyaStatus(pesan: string, boleKosong: boolean): string {
  let jawaban: string = "";
  let valid: boolean = false;
  while (!valid) {
    jawaban = tanya(pesan)
    // TAMBAHAN: input status tidak membedakan huruf besar/kecil, hasilnya disamakan dengan daftarStatus
    const cocok: string | undefined = daftarStatus.find((st) => st.toLowerCase() === jawaban.toLowerCase());
    if (cocok !== undefined) {
      jawaban = cocok;
    }
    valid = (boleKosong && jawaban === "") || cocok !== undefined; // REVISI: sebelumnya daftarStatus.includes(jawaban)
    if (!valid) {
      console.log(`  ! Status harus salah satu dari: ${daftarStatus.join(", ")}`);
    }
  }
  return jawaban;
}

function tanyaYaTidak(pesan: string): boolean {
  let jawaban: string = "";
  while (jawaban !== "y" && jawaban !== "n") {
    jawaban = tanya(pesan).toLowerCase();
    if (jawaban !== "y" && jawaban !== "n") {
      console.log("  ! Jawab dengan Y atau N.");
    }
  }
  return jawaban === "y";
}

function tampilkanTabel(data: Tugas[]): void {
  if (data.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  console.log("\nID  | Nama                 | Kategori   | Kesulitan    | Deadline   | Durasi      | Status   | Skor");
  console.log("-".repeat(108));
  for (let i = 0; i < data.length; i++) {
    const t: Tugas = data[i];
    const tanda: string = (i + 1) % 2 === 0 ? "*" : " ";
    console.log(
      `${String(t.id).padEnd(3)} | ${t.nama.padEnd(20).slice(0, 20)} | ${t.kategori.padEnd(10).slice(0, 10)} | ` +
        `${labelKesulitan(t.kesulitan).padEnd(12)} | ${t.deadline} | ${formatDurasi(t.estimasi).padEnd(11)} | ` +
        `${t.status.padEnd(8)} | ${hitungSkorPrioritas(t)} ${tanda}`
    );
  }
}

function tampilkanTabelPrioritas(terurut: Tugas[]): void {
  console.log("\n=== TABEL PRIORITAS (urut dari skor tertinggi) ===");
  console.log("No | Nama               | Kategori   | Sisa waktu   | Kesulitan    | Durasi      | P.Wkt | P.Sulit | P.Kat | Skor  | Level");
  console.log("-".repeat(124));
  terurut.forEach((t, urutan) => {
    const poin: nilaiSkor = hitungNilaiSkor(t);
    const skor: number = hitungSkorPrioritas(t);
    console.log(
      `${String(urutan + 1).padEnd(2)} | ${t.nama.padEnd(18).slice(0, 18)} | ${t.kategori.padEnd(10).slice(0, 10)} | ` +
        `${labelSisaWaktu(hitungSisaHari(t.deadline)).padEnd(12)} | ${labelKesulitan(t.kesulitan).padEnd(12)} | ` +
        `${formatDurasi(t.estimasi).padEnd(11)} | ${String(poin.waktu).padEnd(5)} | ${String(poin.kesulitan).padEnd(7)} | ` +
        `${String(poin.kategori).padEnd(5)} | ${String(skor).padEnd(5)} | ${labelLevel(skor)}`
    );
  });
  console.log("Keterangan: P.Wkt = poin waktu, P.Sulit = poin kesulitan, P.Kat = poin kategori. Skor total skala 0-100.");
}

function tampilkanDetail(t: Tugas): void {
  const poin: nilaiSkor = hitungNilaiSkor(t);
  console.log("\n--- Detail Tugas ---");
  console.log(`ID           : ${t.id}`);
  console.log(`Nama         : ${t.nama}`);
  console.log(`Kategori     : ${t.kategori} (bobot ${cariBobotKategori(t.kategori)})`);
  console.log(`Kesulitan    : ${t.kesulitan} (${labelKesulitan(t.kesulitan)})`);
  console.log(`Deadline     : ${t.deadline} (${labelSisaWaktu(hitungSisaHari(t.deadline))})`);
  console.log(`Durasi       : ${formatDurasi(t.estimasi)}`);
  console.log(`Status       : ${t.status}`);
  console.log(`Poin         : waktu ${poin.waktu}, kesulitan ${poin.kesulitan}, kategori ${poin.kategori}, bonus ${poin.bonus}`);
  console.log(`Skor         : ${hitungSkorPrioritas(t)} (${labelLevel(hitungSkorPrioritas(t))})`);
  console.log(`Mulai paling lambat: ${hitungTanggalMulai(t)}`);
  console.log(`Saran        : ${buatSaran(t)}`);
}


function tambahTugas(): void {
  console.log("\n--- Tambah Tugas ---");
  let nama: string = "";
  while (nama === "") {
    nama = tanya("Nama tugas   : ");
    if (nama === "") {
      console.log("  ! Nama tidak boleh kosong.");
    }
  }
  tampilkanKategori();
  const nomorKategori: number = tanyaAngka("Pilih kategori (nomor): ", 1, daftarKategori.length);
  const kesulitan: number = tanyaAngka("Kesulitan (1-5): ", 1, 5);
  const deadline: string = tanyaTanggal("Deadline (DD-MM-YYYY): ");
  console.log("Perkiraan lama pengerjaan:");
  const estimasi: number = tanyaDurasi();
  const tugasBaru: Tugas = {
    id: idTugas,
    nama,
    kategori: daftarKategori[nomorKategori - 1].nama,
    kesulitan,
    deadline,
    estimasi,
    status: "Belum", // REVISI: sebelumnya daftarStatus[0] (string), disesuaikan dengan tipe Status
  };
  idTugas += 1;
  daftarTugas.push(tugasBaru);
  console.log(`  ✓ Tugas berhasil ditambahkan dengan id ${tugasBaru.id}.`);
}

function lihatSemua(): void {
 tampilkanTabel(daftarTugas);
}

function lihatDetail(): void {
  if (daftarTugas.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  const id: number = tanyaAngka("Masukkan id tugas: ", 1, 999999);
  const tugas: Tugas | undefined = daftarTugas.find((t) => t.id === id);
  if (tugas === undefined) {
    console.log("  ! Tugas dengan id tersebut tidak ditemukan.");
  } else {
    tampilkanDetail(tugas);
  }
}

function ubahTugas(): void {
  if (daftarTugas.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  const id: number = tanyaAngka("Masukkan id tugas yang diubah: ", 1, 999999);
  const index: number = daftarTugas.findIndex((t) => t.id === id);
  if (index === -1) {
    console.log("  ! Tugas dengan id tersebut tidak ditemukan.");
    return;
  }
  const tugas: Tugas = daftarTugas[index];
  tampilkanDetail(tugas);
  console.log("\n(Kosongkan jawaban untuk mempertahankan nilai lama)");
  const namaBaru: string = tanya(`Nama [${tugas.nama}]: `);
  if (namaBaru !== "") {
    tugas.nama = namaBaru;
  }
  tampilkanKategori();
  const kategoriBaru: string = tanya(`Nomor kategori [${tugas.kategori}]: `);
  if (kategoriBaru !== "") {
    const nomor: number = Number(kategoriBaru);
    if (Number.isInteger(nomor) && nomor >= 1 && nomor <= daftarKategori.length) {
      tugas.kategori = daftarKategori[nomor - 1].nama;
    } else {
      console.log("  ! Nomor kategori tidak valid, nilai lama dipertahankan.");
    }
  }
  const kesulitanBaru: string = tanya(`Kesulitan 1-5 [${tugas.kesulitan}]: `);
  if (kesulitanBaru !== "") {
    const angka: number = Number(kesulitanBaru);
    if (Number.isInteger(angka) && angka >= 1 && angka <= 5) {
      tugas.kesulitan = angka;
    } else {
      console.log("  ! Kesulitan tidak valid, nilai lama dipertahankan.");
    }
  }
  const deadlineBaru: string = tanya(`Deadline DD-MM-YYYY [${tugas.deadline}]: `);
  if (deadlineBaru !== "") {
    if (tanggalValid(deadlineBaru)) {
      tugas.deadline = deadlineBaru;
    } else {
      console.log("  ! Deadline tidak valid (pakai DD-MM-YYYY), nilai lama dipertahankan.");
    }
  }
  if (tanyaYaTidak(`Ubah estimasi (sekarang ${formatDurasi(tugas.estimasi)})? (Y/N): `)) {
    tugas.estimasi = tanyaDurasi();
  }
  const statusBaru: string = tanyaStatus(`Status (${daftarStatus.join("/")}) [${tugas.status}]: `, true);
  if (statusBaru !== "") {
    tugas.status = statusBaru as Status; // REVISI: ditambah "as Status" karena tipe status kini Status
  }
  console.log("  ✓ Tugas berhasil diubah.");
}

function hapusTugas(): void {
  if (daftarTugas.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  const id: number = tanyaAngka("Masukkan id tugas yang dihapus: ", 1, 999999);
  const index: number = daftarTugas.findIndex((t) => t.id === id);
  if (index === -1) {
    console.log("  ! Tugas dengan id tersebut tidak ditemukan.");
    return;
  }
  const yakin: boolean = tanyaYaTidak(`Yakin hapus "${daftarTugas[index].nama}"? (Y/N): `);
  if (yakin) {
    daftarTugas.splice(index, 1);
    console.log("  ✓ Tugas berhasil dihapus.");
  } else {
    console.log("  Penghapusan dibatalkan.");
  }
}

// TAMBAHAN: fungsi untuk menandai tugas selesai langsung dengan id
function tandaiSelesai(): void {
  if (daftarTugas.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  const id: number = tanyaAngka("Masukkan id tugas yang selesai: ", 1, 999999);
  const tugas: Tugas | undefined = daftarTugas.find((t) => t.id === id);
  if (tugas === undefined) {
    console.log("  ! Tugas dengan id tersebut tidak ditemukan.");
    return;
  }
  tugas.status = "Selesai";
  console.log(`  ✓ "${tugas.nama}" ditandai selesai.`);
}

function cariTugas(): void {
  if (daftarTugas.length === 0) {
    console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
    return;
  }
  console.log("\n--- Cari Tugas ---");
  const kataKunci: string = tanya("Kata kunci (nama/kategori, kosong = semua): ").toLowerCase();
  const filterStatus: string = tanyaStatus(`Filter status (${daftarStatus.join("/")}, kosong = semua): `, true);
  const minKesulitan: number = tanyaAngka("Kesulitan minimal (1-5): ", 1, 5);
  const maxKesulitan: number = tanyaAngka("Kesulitan maksimal (1-5): ", minKesulitan, 5);
  const hasil: Tugas[] = daftarTugas.filter((t) => {
    const cocokKata: boolean = t.nama.toLowerCase().includes(kataKunci) || t.kategori.toLowerCase().includes(kataKunci);
    const cocokStatus: boolean = filterStatus === "" || t.status === filterStatus;
    const cocokRentang: boolean = t.kesulitan >= minKesulitan && t.kesulitan <= maxKesulitan;
    return cocokKata && cocokStatus && cocokRentang;
  });
  if (hasil.length === 0) {
    console.log("  ! Tidak ada tugas yang cocok dengan pencarian.");
  } else {
    console.log(`\nDitemukan ${hasil.length} tugas:`);
    tampilkanTabel(hasil);
  }
}

function rekomendasiPrioritas(): void {
  const aktif: Tugas[] = daftarTugas.filter((t) => t.status !== "Selesai"); // REVISI: sebelumnya "selesai"
  if (aktif.length === 0) {
    console.log("\n(Belum ada tugas aktif untuk diprioritaskan. Tambahkan lewat menu 1.)");
    return;
  }
  const terurut: Tugas[] = [...aktif].sort((a, b) => hitungSkorPrioritas(b) - hitungSkorPrioritas(a));

  tampilkanTabelPrioritas(terurut);

  console.log("\n=== SARAN & TANGGAL MULAI ===");
  terurut.forEach((t, urutan) => {
    console.log(`#${urutan + 1} ${t.nama}: mulai paling lambat ${hitungTanggalMulai(t)} -> ${buatSaran(t)}`);
  });

  console.log("\nBerapa waktu luang kamu hari ini?");
  const luangDetik: number = tanyaDurasi();
  let sisaDetik: number = luangDetik;
  let posisi: number = 0;
  const batasPerTugas: number = jam_kerja_perhari * 3600;
  console.log("\n=== JADWAL HARI INI ===");
  while (sisaDetik > 0 && posisi < terurut.length) {
    const t: Tugas = terurut[posisi];
    const alokasi: number = Math.min(batasPerTugas, t.estimasi, sisaDetik);
    console.log(`- ${formatDurasi(alokasi)} untuk "${t.nama}" (kesulitan ${labelKesulitan(t.kesulitan)})`);
    sisaDetik -= alokasi;
    posisi += 1;
  }
  if (sisaDetik > 0) {
    console.log(`- ${formatDurasi(sisaDetik)} sisa untuk istirahat / fleksibel`);
  }
}

function main(): void {
  console.log("Selamat datang di PRIORITIZATION - penentu prioritas kegiatanmu!");

  while (appberjalan) {
    menu();
    const pilihan: string = tanya("Pilih menu: ");

    switch (pilihan) {
      case "1":
        tambahTugas();
        break;
      case "2":
        lihatSemua();
        break;
      case "3":
        lihatDetail();
        break;
      case "4":
        ubahTugas();
        break;
      case "5":
        hapusTugas();
        break;
      case "6":
        cariTugas();
        break;
      case "7":
        rekomendasiPrioritas();
        break;
      case "8": // TAMBAHAN: pilihan menu baru
        tandaiSelesai();
        break;
      case "0":
        appberjalan = false;
        console.log("Terima kasih, semangat mengerjakan tugasmu!");
        break;
      default:

        console.log("  ! Pilihan menu tidak valid, coba lagi.");
        break;
    }
  }
}
main();

main();




