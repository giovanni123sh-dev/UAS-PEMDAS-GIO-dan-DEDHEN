"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var readlineSync = require("readline-sync");
var jam_kerja_perhari = 3;
var daftarStatus = ["Belum", "Proses", "Selesai"];
var daftarSatuan = ["Detik", "Menit", "Jam", "Hari", "Minggu", "Bulan"];
var daftarKategori = [
    { nama: "kuliah", bobot: 5 },
    { nama: "pekerjaan", bobot: 5 },
    { nama: "kesehatan", bobot: 4 },
    { nama: "organisasi", bobot: 3 },
    { nama: "pribadi", bobot: 4 },
    { nama: "hiburan", bobot: 2 },
    { nama: "lainnya", bobot: 1 }
];
var daftarTugas = [];
var idTugas = 1;
var appberjalan = true;
function menu() {
    console.log("=== Aplikasi Prioritas Tugas ===");
    console.log("1. Tambah Tugas"); // ini create
    console.log("2. Lihat Daftar Tugas"); //ini read
    console.log("3. Lihat Daftar Tugas Berdasarkan Id");
    console.log("4. Ubah Tugas"); // ini Update
    console.log("5. Hapus Tugas"); // ini delete
    console.log("6. Cari Tugas"); // in search
    console.log("7. Tabel Prioritas dan Jadwal Hari ini");
    console.log("0. Keluar");
    console.log("================================");
}
function konversiKeDetik(nilai, satuan) {
    var pengali = 1;
    switch (satuan) {
        case 1:
            pengali = 1;
            break;
        case 2:
            pengali = 60;
            break;
        case 3:
            pengali = 60 * 60;
            break;
        case 4:
            pengali = 60 * 60 * 24;
            break;
        case 5:
            pengali = 60 * 60 * 24 * 7;
            break;
        case 6:
            pengali = 60 * 60 * 24 * 30;
            break;
        default:
            pengali = 1;
            break;
    }
    return nilai * pengali;
}
function formatDurasi(detik) {
    var angka = detik;
    var satuan = "detik";
    if (detik >= 60 * 60 * 24 * 7 * 30) {
        angka = detik / (60 * 60 * 24 * 7 * 30);
        satuan = "bulan";
    }
    else if (detik >= 60 * 60 * 24 * 7) {
        angka = detik / (60 * 60 * 24 * 7);
        satuan = "minggu";
    }
    else if (detik >= 60 * 60 * 24) {
        angka = detik / (60 * 60 * 24);
        satuan = "hari";
    }
    else if (detik >= 60 * 60) {
        angka = detik / (60 * 60);
        satuan = "jam";
    }
    else if (detik >= 60) {
        angka = detik / 60;
        satuan = "menit";
    }
    return "".concat(Math.round(angka * 10) / 10, " ").concat(satuan);
}
function parseTanggal(teks) {
    var bagian = teks.split("-");
    var hari = Number(bagian[0]);
    var bulan = Number(bagian[1]);
    var tahun = Number(bagian[2]);
    return new Date(tahun, bulan - 1, hari);
}
function hitungSisaHari(deadline) {
    var target = parseTanggal(deadline);
    var hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);
    var selisih = (target.getTime() - hariIni.getTime()) / (1000 * 60 * 60 * 24);
    return Math.round(selisih);
}
function labelSisaWaktu(sisaHari) {
    if (sisaHari < 0) {
        return "Lewat ".concat(Math.abs(sisaHari), " hari");
    }
    if (sisaHari === 0) {
        return "Hari ini";
    }
    return "".concat(sisaHari, " hari");
}
function cariBobotKategori(nama) {
    var kategori = daftarKategori.find(function (k) { return k.nama === nama; });
    return kategori === undefined ? 0 : kategori.bobot;
}
function hitungNilaiSkor(tugas) {
    var sisaHari = hitungSisaHari(tugas.deadline);
    var waktu = 0;
    if (sisaHari < 0) {
        waktu += 60;
    }
    else if (sisaHari <= 1) {
        waktu += 50;
    }
    else if (sisaHari <= 3) {
        waktu += 40;
    }
    else if (sisaHari <= 7) {
        waktu += 25;
    }
    else {
        waktu += 10;
    }
    var kesulitan = tugas.kesulitan * 6;
    var kategori = cariBobotKategori(tugas.kategori);
    var bonus = 0;
    var durasiJam = tugas.estimasi / 3600;
    if (durasiJam >= 5 && sisaHari <= 7) {
        bonus += 10;
    }
    if (tugas.status === "proses") {
        bonus -= 5;
    }
    return { waktu: waktu, kesulitan: kesulitan, kategori: kategori, bonus: bonus };
}
function hitungSkorPrioritas(tugas) {
    var poin = hitungNilaiSkor(tugas);
    var skor = poin.waktu + poin.kesulitan + poin.kategori + poin.bonus;
    if (tugas.status === "selesai") {
        skor *= 0;
    }
    skor /= 1.1;
    return Math.round(skor * 10) / 10;
}
var labelLevel = function (skor) {
    if (skor >= 70) {
        return "TINGGI";
    }
    else if (skor >= 45) {
        return "SEDANG";
    }
    else {
        return "RENDAH";
    }
};
function formatTanggal(tanggal) {
    var tahun = tanggal.getFullYear();
    var bulan = String(tanggal.getMonth() + 1).padStart(2, "0");
    var hari = String(tanggal.getDate()).padStart(2, "0");
    return "".concat(hari, "-").concat(bulan, "-").concat(tahun);
}
function hitungTanggalMulai(tugas) {
    var durasiJam = tugas.estimasi / 3600;
    var hariButuh = Math.max(1, Math.ceil(durasiJam / jam_kerja_perhari));
    if (tugas.kesulitan >= 4) {
        hariButuh += 1;
    }
    var tanggalMulai = parseTanggal(tugas.deadline);
    tanggalMulai.setDate(tanggalMulai.getDate() - hariButuh);
    var hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);
    if (tanggalMulai < hariIni) {
        return "Hari ini (".concat(formatTanggal(hariIni), ")");
    }
    return formatTanggal(tanggalMulai);
}
var labelKesulitan = function (nilai) {
    var label = "";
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
};
function buatSaran(tugas) {
    var saran = "Kerjakan sesuai jadwal.";
    var sisaHari = hitungSisaHari(tugas.deadline);
    if (tugas.status !== "selesai") {
        if (sisaHari <= 3) {
            if (tugas.kesulitan >= 4) {
                saran = "SEGERA mulai! Tugas sulit dan deadline dekat.";
            }
            else {
                saran = "Selesaikan dalam waktu dekat.";
            }
        }
    }
    else {
        saran = "Sudah selesai, bagus!";
    }
    return saran;
}
function tanya(pertanyaan) {
    return readlineSync.question(pertanyaan).trim();
}
function tanyaAngka(pesan, min, max) {
    var hasil = NaN;
    while (Number.isNaN(hasil) || hasil < min || hasil > max || !Number.isInteger(hasil)) {
        var teks = tanya(pesan);
        hasil = teks === "" ? NaN : Number(teks);
        if (Number.isNaN(hasil) || hasil < min || hasil > max || !Number.isInteger(hasil)) {
            console.log("  ! Input tidak valid. Masukkan angka ".concat(min, " sampai ").concat(max, "."));
        }
    }
    return hasil;
}
function tanyaDurasi() {
    console.log("Satuan durasi:");
    for (var _i = 0, _a = daftarSatuan.entries(); _i < _a.length; _i++) {
        var _b = _a[_i], i = _b[0], nama = _b[1];
        console.log("  ".concat(i + 1, ". ").concat(nama));
    }
    var satuan = tanyaAngka("Pilih satuan (1-".concat(daftarSatuan.length, "): "), 1, daftarSatuan.length);
    var jumlah = tanyaAngka("Berapa ".concat(daftarSatuan[satuan - 1], "? "), 1, 100000);
    return konversiKeDetik(jumlah, satuan);
}
function tampilkanKategori() {
    console.log("Kategori:");
    for (var _i = 0, _a = daftarKategori.entries(); _i < _a.length; _i++) {
        var _b = _a[_i], i = _b[0], k = _b[1];
        console.log("  ".concat(i + 1, ". ").concat(k.nama, " (bobot ").concat(k.bobot, ")"));
    }
}
function tanggalValid(teks) {
    var formatBenar = /^\d{2}-\d{2}-\d{4}$/.test(teks);
    if (!formatBenar) {
        return false;
    }
    var tanggal = parseTanggal(teks);
    var bagian = teks.split("-");
    return (tanggal.getDate() === Number(bagian[0]) &&
        tanggal.getMonth() === Number(bagian[1]) - 1 &&
        tanggal.getFullYear() === Number(bagian[2]));
}
function tanyaTanggal(pesan) {
    var jawaban = "";
    do {
        jawaban = tanya(pesan);
        if (!tanggalValid(jawaban)) {
            console.log("  ! Tanggal tidak valid. Gunakan format DD-MM-YYYY, contoh 31-12-2026.");
        }
    } while (!tanggalValid(jawaban));
    return jawaban;
}
function tanyaStatus(pesan, boleKosong) {
    var jawaban = "";
    var valid = false;
    while (!valid) {
        jawaban = tanya(pesan).toLowerCase();
        valid = (boleKosong && jawaban === "") || daftarStatus.includes(jawaban);
        if (!valid) {
            console.log("  ! Status harus salah satu dari: ".concat(daftarStatus.join(", ")));
        }
    }
    return jawaban;
}
function tanyaYaTidak(pesan) {
    var jawaban = "";
    while (jawaban !== "y" && jawaban !== "n") {
        jawaban = tanya(pesan).toLowerCase();
        if (jawaban !== "y" && jawaban !== "n") {
            console.log("  ! Jawab dengan Y atau N.");
        }
    }
    return jawaban === "y";
}
function tampilkanTabel(data) {
    if (data.length === 0) {
        console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
        return;
    }
    console.log("\nID  | Nama                 | Kategori   | Kesulitan    | Deadline   | Durasi      | Status   | Skor");
    console.log("-".repeat(108));
    for (var i = 0; i < data.length; i++) {
        var t = data[i];
        var tanda = (i + 1) % 2 === 0 ? "*" : " ";
        console.log("".concat(String(t.id).padEnd(3), " | ").concat(t.nama.padEnd(20).slice(0, 20), " | ").concat(t.kategori.padEnd(10).slice(0, 10), " | ") +
            "".concat(labelKesulitan(t.kesulitan).padEnd(12), " | ").concat(t.deadline, " | ").concat(formatDurasi(t.estimasi).padEnd(11), " | ") +
            "".concat(t.status.padEnd(8), " | ").concat(hitungSkorPrioritas(t), " ").concat(tanda));
    }
}
function tampilkanTabelPrioritas(terurut) {
    console.log("\n=== TABEL PRIORITAS (urut dari skor tertinggi) ===");
    console.log("No | Nama               | Kategori   | Sisa waktu   | Kesulitan    | Durasi      | P.Wkt | P.Sulit | P.Kat | Skor  | Level");
    console.log("-".repeat(124));
    terurut.forEach(function (t, urutan) {
        var poin = hitungNilaiSkor(t);
        var skor = hitungSkorPrioritas(t);
        console.log("".concat(String(urutan + 1).padEnd(2), " | ").concat(t.nama.padEnd(18).slice(0, 18), " | ").concat(t.kategori.padEnd(10).slice(0, 10), " | ") +
            "".concat(labelSisaWaktu(hitungSisaHari(t.deadline)).padEnd(12), " | ").concat(labelKesulitan(t.kesulitan).padEnd(12), " | ") +
            "".concat(formatDurasi(t.estimasi).padEnd(11), " | ").concat(String(poin.waktu).padEnd(5), " | ").concat(String(poin.kesulitan).padEnd(7), " | ") +
            "".concat(String(poin.kategori).padEnd(5), " | ").concat(String(skor).padEnd(5), " | ").concat(labelLevel(skor)));
    });
    console.log("Keterangan: P.Wkt = poin waktu, P.Sulit = poin kesulitan, P.Kat = poin kategori. Skor total skala 0-100.");
}
function tampilkanDetail(t) {
    var poin = hitungNilaiSkor(t);
    console.log("\n--- Detail Tugas ---");
    console.log("ID           : ".concat(t.id));
    console.log("Nama         : ".concat(t.nama));
    console.log("Kategori     : ".concat(t.kategori, " (bobot ").concat(cariBobotKategori(t.kategori), ")"));
    console.log("Kesulitan    : ".concat(t.kesulitan, " (").concat(labelKesulitan(t.kesulitan), ")"));
    console.log("Deadline     : ".concat(t.deadline, " (").concat(labelSisaWaktu(hitungSisaHari(t.deadline)), ")"));
    console.log("Durasi       : ".concat(formatDurasi(t.estimasi)));
    console.log("Status       : ".concat(t.status));
    console.log("Poin         : waktu ".concat(poin.waktu, ", kesulitan ").concat(poin.kesulitan, ", kategori ").concat(poin.kategori, ", bonus ").concat(poin.bonus));
    console.log("Skor         : ".concat(hitungSkorPrioritas(t), " (").concat(labelLevel(hitungSkorPrioritas(t)), ")"));
    console.log("Mulai paling lambat: ".concat(hitungTanggalMulai(t)));
    console.log("Saran        : ".concat(buatSaran(t)));
}
function tambahTugas() {
    console.log("\n--- Tambah Tugas ---");
    var nama = "";
    while (nama === "") {
        nama = tanya("Nama tugas   : ");
        if (nama === "") {
            console.log("  ! Nama tidak boleh kosong.");
        }
    }
    tampilkanKategori();
    var nomorKategori = tanyaAngka("Pilih kategori (nomor): ", 1, daftarKategori.length);
    var kesulitan = tanyaAngka("Kesulitan (1-5): ", 1, 5);
    var deadline = tanyaTanggal("Deadline (DD-MM-YYYY): ");
    console.log("Perkiraan lama pengerjaan:");
    var estimasi = tanyaDurasi();
    var tugasBaru = {
        id: idTugas,
        nama: nama,
        kategori: daftarKategori[nomorKategori - 1].nama,
        kesulitan: kesulitan,
        deadline: deadline,
        estimasi: estimasi,
        status: daftarStatus[0],
    };
    idTugas += 1;
    daftarTugas.push(tugasBaru);
    console.log("  \u2713 Tugas berhasil ditambahkan dengan id ".concat(tugasBaru.id, "."));
}
function lihatSemua() {
    tampilkanTabel(daftarTugas);
}
function lihatDetail() {
    if (daftarTugas.length === 0) {
        console.log("\n(Data tugas masih kosong. Tambahkan lewat menu 1.)");
        return;
    }
    var id = tanyaAngka("Masukkan id tugas: ", 1, 999999);
    var tugas = daftarTugas.find(function (t) { return t.id === id; });
    if (tugas === undefined) {
        console.log("  ! Tugas dengan id tersebut tidak ditemukan.");
    }
    else {
        tampilkanDetail(tugas);
    }
}
function ubahTugas() {
    console.log("Fitur Ubah Tugasakan diimplementasikan pada Progress 3.");
}
function hapusTugas() {
    console.log("Fitur Hapus Tugas akan diimplementasikan pada Progress 3.");
}
function cariTugas() {
    console.log("Fitur Cari Tugas akan diimplementasikan pada Progress 4.");
}
function rekomendasiPrioritas() {
    console.log("Fitur Tabel Prioritas & Jadwal akan diimplementasikan pada Progress 4.");
}
function main() {
    console.log("Selamat datang di PRIORITIZATION - penentu prioritas kegiatanmu!");
    while (appberjalan) {
        menu();
        var pilihan = tanya("Pilih menu: ");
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
