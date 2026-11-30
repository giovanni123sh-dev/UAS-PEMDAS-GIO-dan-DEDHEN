import * as readlineSync from "readline-sync"

interface Tugas {
    id: number;
    nama: string;
    kategori: string 
    kesulitan: number;
    deadline: string
    estimasi: number
    status: string;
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
    console.log("1. Tambah Tugas"); // ini create
    console.log("2. Lihat Daftar Tugas"); //ini read
    console.log("3. Lihat Daftar Tugas Berdasarkan Id");
    console.log("4. Ubah Tugas"); // ini Update
    console.log("5. Hapus Tugas"); // ini delete
    console.log("6. Cari Tugas") // in search
    console.log("7. Tabel Prioritas dan Jadwal Hari ini")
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
    if (detik >= 60 * 60 * 24 * 7 * 30) {
        angka = detik / (60 * 60 * 24 * 7 * 30);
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

  if (tugas.status === "proses") {
    bonus -= 5;
  }

  return { waktu, kesulitan, kategori, bonus };
}

function hitungSkorPrioritas(tugas: Tugas): number {
  const poin: nilaiSkor = hitungNilaiSkor(tugas);
  let skor: number = poin.waktu + poin.kesulitan + poin.kategori + poin.bonus;

  if (tugas.status === "selesai") {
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


  if (tugas.status !== "selesai") {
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


function tambahTugas(): void {
  console.log("Fitur Tambah Tugas akan diimplementasikan pada Progress 3.");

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
    status: daftarStatus[0],
  };
  idTugas += 1;
  daftarTugas.push(tugasBaru);
  console.log(`  ✓ Tugas berhasil ditambahkan dengan id ${tugasBaru.id}.`);

}

function lihatSemua(): void {
  console.log("Fitur Lihat Semua Tugas akan diimplementasikan pada Progress 3.");
}

function lihatDetail(): void {
  console.log("Fitur Lihat Detail Tugas akan diimplementasikan pada Progress 3.");
}

function ubahTugas(): void {
  console.log("Fitur Ubah Tugasakan diimplementasikan pada Progress 3.");
}

function hapusTugas(): void {
  console.log("Fitur Hapus Tugas akan diimplementasikan pada Progress 3.");
}

function cariTugas(): void {
  console.log("Fitur Cari Tugas akan diimplementasikan pada Progress 4.");
}

function rekomendasiPrioritas(): void {
  console.log("Fitur Tabel Prioritas & Jadwal akan diimplementasikan pada Progress 4.");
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
}