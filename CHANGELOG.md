## V3.4.66 — Sinkron spreadsheet: hemat kuota, peta ID proyek, termin client

- `/api/sync/ping`: Apps Script cukup 1 permintaan ringan bila tidak ada perubahan di sheet maupun KENDALI (hemat jatah eksekusi harian Google). Jadwal sinkron menjadi tiap 10 menit.
- Sheet **PETA KENDALI** kini menyimpan **ID KENDALI** per proyek, jadi pasangan tidak putus walau nama diganti. Pilihan **➕ Buat di KENDALI** membuat proyek baru dari baris DATA PROYEK (`POST /api/sync/projects`). Proyek KENDALI yang belum ada di spreadsheet ditampilkan.
- Sheet **TERMIN CLIENT** ⇄ Termin Pemasukan Client (`/api/sync/terms`): skema termin dua arah (% atau nominal), status/invoice/tanggal tagih dari KENDALI, dan **uang masuk** dicatat dari sheet bila tanggal + nominal + link bukti transfer diisi → termin PAID + Cash In. Termin yang sudah ditagih/lunas tidak diubah skemanya dari sheet.
- Kartu sinkron: status "Aktif" bila ada laporan < 60 menit; termin yang dicatat dari spreadsheet ditandai beserta link buktinya.

## V3.4.65 — Sinkron dua arah dengan Google Spreadsheet

- Endpoint baru `/api/sync/*` dengan **kunci sinkron** terpisah dari kunci backup (yang disimpan hanya hash SHA-256).
- **PROGRESS MINGGUAN ↔ laporan progress mingguan**: bobot per minggu di sheet dikonversi ke laporan kumulatif. Laporan terakhir tiap minggu = kumulatif minggu itu; minggu berisi bobot tanpa laporan dibuat laporan baru (status REVIEWED, sumber SPREADSHEET). Laporan yang diubah di website setelah sheet terakhir menarik data tidak ditimpa.
- **SPK VENDOR ↔ SPK vendor/subkon (po)**: proyek, vendor, pekerjaan, no/link SPK, tanggal, nilai, retensi, nominal termin, dan centang lunas. SPK lama dicocokkan dengan proyek + vendor + nilai sehingga tidak dobel. Pembayaran yang lunas di KENDALI ikut menandai termin di sheet.
- SPK dari spreadsheet: status otomatis ORDERED/PAID dan Hutang otomatis memakai jumlah yang sudah dicentang lunas.
- Tabel SPK Vendor & Subkon menghitung termin yang dicentang lunas di spreadsheet, plus tautan file SPK di Drive.
- Kartu **Sinkron dengan Google Spreadsheet** di menu Backup Data: buat/ganti kunci, status, dan riwayat sinkron.

## V3.4.64 — Status proyek mengikuti kondisi lapangan

- Dokumen awal (Kontrak, RAB Baseline, DED, Time Schedule, PCM, MC-0) hanya menahan status selama pekerjaan **belum dimulai**. Begitu ada progress, status mengikuti lapangan (Pelaksanaan / PHO / dst.) — tidak lagi tertahan di "Persiapan" walau progress sudah 100%.
- Dokumen yang kurang tampil sebagai peringatan **⚠ Dokumen kurang: …** di kepala halaman proyek (klik → tab Dokumen) dan di daftar "yang masih menghambat"; proyek tetap tidak bisa berstatus **Selesai/Closed** sebelum dokumennya lengkap.

## V3.4.63 — Notifikasi tugas lewat WhatsApp

- Tugas di Tugas Saya kini juga dikirim ke **WhatsApp** penerimanya (selain email), lewat Fonnte. Penerima **sama persis dengan email**: hanya karyawan yang berperan pada tugas itu — penerima langsung, antrean jabatan yang bertugas, dan untuk jabatan terikat proyek (Site Manager) hanya yang ditugaskan di proyek tersebut. Pembuat tindakan, karyawan nonaktif, tanpa nomor, atau yang mematikan WA tidak dikirimi.
- **Hemat kuota:** tugas biasa dikumpulkan menjadi 1 **rekap pagi** per orang (default 07.00 WITA, hanya tugas yang masih terbuka); tugas prioritas HIGH/CRITICAL dikirim langsung. Opsi "langsung setiap tugas" tersedia.
- **Jam tenang** (default 21.00–06.00 WITA), **penghitung kuota bulanan** (default 1.000), mode hemat mulai 80% kuota (hanya rekap & tugas mendesak), kuota habis → WA ditahan, email tetap terkirim. Gagal kirim dicoba ulang otomatis (maks 3×) oleh Cron.
- Karyawan & Akses: kolom **No. WhatsApp** (0812…/+62… dinormalisasi ke 62…) dan centang "Kirim notifikasi tugas ke WhatsApp"; kartu **Notifikasi WhatsApp Tugas** (status, pemakaian kuota, riwayat, Pengaturan, Kirim Ulang, Kirim Rekap Sekarang, Kirim Pesan Uji).
- Konfigurasi: `WA_PROVIDER=fonnte` (sudah di wrangler.jsonc) + Secret `WA_TOKEN` (token perangkat Fonnte).

## V3.4.62 — Backup Data ke Google Drive

- Menu baru **Pengaturan → Backup Data** (Administrator, Direktur, Head Unit Bisnis): status backup, kapasitas database & file Cloudflare, riwayat 30 backup terakhir, tombol **Buat/Ganti kunci backup**, **Unduh backup sekarang**, dan **Pulihkan data** dari file backup (semua data atau satu proyek saja; tidak menghapus data yang dibuat setelah backup).
- API `/api/backup/*`: manifest, ekspor per tabel bertahap (aman untuk batas CPU), daftar & unduh file R2, isi file R2 yang hilang (tidak pernah menimpa), laporan dari skrip, pulihkan per 50 baris. Kunci backup hanya disimpan dalam bentuk hash; tabel sesi/login tidak ikut dibackup.
- Skrip Google Apps Script `apps-script/backup-kendali/Kode.gs`: backup harian ±01.00 WITA ke folder "Backup KENDALI" (database JSON + salinan semua dokumen/foto, hanya yang baru), menyimpan 30 backup harian + 12 bulanan, menyusulkan file tiap jam bila belum selesai, dan `pulihkanFile` untuk mengembalikan file yang hilang.

## V3.4.61 — Lebih mudah dipakai (tanpa mengurangi fitur)

- **Beranda** (halaman pertama setelah login, juga di navigasi bawah HP): sapaan, jumlah tugas & yang lewat batas waktu, daftar "Yang perlu Anda kerjakan" (urut batas waktu, tombol Buka langsung ke modul), **pintasan kerja sesuai jabatan** (Site Manager, Finance, QC, QS, Drafter, Admin Teknik, Admin Logistik, Head of Operational, Head of Engineering, pimpinan), dan kartu proyek berjalan. Dashboard Proyek tetap ada di menu.
- **Status dalam bahasa sehari-hari** di semua tabel (IN PROGRESS → Berjalan, CLOSED → Selesai, SETUP → Persiapan, FINANCIAL_CLOSE → Penyelesaian keuangan, dll.); kode aslinya tetap muncul saat kursor diarahkan. Data & API tidak berubah.
- **Nama menu lebih jelas** + penjelasan singkatan saat kursor diarahkan: QS → Volume Pekerjaan (QS), QC → Pemeriksaan Mutu (QC), CCO → Pekerjaan Tambah/Kurang, PR/Vendor → Pembelian & Vendor, Close-Out → Serah Terima & Penutupan, As-Built → Gambar As-Built.
- Tombol Hapus di tabel dibuat garis (tidak merah penuh) untuk mengurangi salah klik.

## V3.4.60 — Daftar Proyek mengikuti proyek terpilih

- Bila satu proyek dipilih di filter atas, menu Proyek hanya menampilkan proyek itu (dengan keterangan dan tombol "Tampilkan semua proyek"); angka pada filter cepat ikut menyesuaikan.

## V3.4.59 — Nilai kontrak dijabarkan: kontrak awal + adendum

- `projects.contractValue` = `contractValueOriginal` (kontrak awal) + Σ `addenda[].value`, selalu dihitung server. Form Proyek kini berlabel **Nilai Kontrak Awal**; menyimpan form tidak lagi menggandakan adendum, dan `addenda` tidak bisa ditimpa dari form biasa / impor sheet.
- Tab **Anggaran & Keuangan** proyek: kartu **Nilai Kontrak & Adendum** (kontrak awal, tiap adendum +/−, nilai kontrak saat ini) dengan tombol **+ Adendum (di luar sistem)** untuk proyek lama; Edit/Hapus adendum manual (hapus ditolak bila termin adendumnya sudah ditagih). Adendum dari CCO ditandai "CCO" dan dikelola dari menu CCO.
- API baru `POST /api/projects/:id/addenda`, `PUT|DELETE /api/projects/:id/addenda/:aid`.
- Setiap adendum bernilai positif (CCO maupun manual) otomatis mendapat termin client "Adendum N — judul" di Keuangan; edit adendum memperbarui termin yang belum ditagih.
- Form termin: Sumber Adendum memilih dari daftar adendum proyek (`addendumId`); nama termin terisi otomatis dari adendum yang dipilih (sebelumnya tetap "Uang Muka").
- Rincian "awal + adendum" tampil di Keuangan (judul Termin Pemasukan Client, ringkasan per proyek), form termin, dan form tutup CCO.

## V3.4.58 — Pemasukan Adendum

- **Tutup CCO = Adendum final**: form penutupan meminta nomor adendum & nilai adendum final (bawaan nilai RAB CCO; boleh minus untuk pekerjaan kurang). Setelah ditutup:
  - nilai kontrak proyek bertambah (nilai awal disimpan di `contractValueOriginal`, rincian di `projects.addenda`; sekali per CCO);
  - termin client **"Adendum N — judul"** (sumber Adendum, status Direncanakan) otomatis dibuat di Keuangan → tinggal Tagih.
- **Termin client punya Sumber**: Kontrak awal atau Adendum. Untuk Adendum pilih CCO yang sudah ditutup (persentase dihitung dari nilai adendum), atau "Adendum di luar sistem (proyek lama)" dengan nominal manual.
- Daftar termin menandai termin adendum dengan label **Adendum**.

## V3.4.57 — Buka aplikasi lebih cepat

- Saat membuka aplikasi, `/api/dashboard` sebelumnya diminta 3× berturut-turut; kini hasilnya dipakai bersama selama 5 detik (dibuang saat Refresh atau setelah menyimpan data).
- Kotak "Laporan Divisi Masuk" di Dashboard memuat ringkasan saja (`?slim=1`, ±20 KB) — sebelumnya seluruh snapshot laporan QC (±340 KB). Detail lengkap dimuat saat tombol Lihat ditekan.

## V3.4.56 — Sidebar lebih simpel

- Menu samping dikelompokkan: menu utama (Dashboard, Tugas Saya, Proyek, Dokumen) selalu tampil; Keuangan, Lapangan, Quality Control, Penyelesaian Proyek, Unit Grup, dan Pengaturan bisa dilipat/dibuka.
- Kelompok yang berisi menu aktif otomatis terbuka; status buka/tutup diingat per browser. Kelompok tanpa menu yang boleh dibuka role tersebut disembunyikan.

## V3.4.55 — Perbaikan "HTTP 503" (batas CPU Cloudflare) & status proyek lama

- **Penyebab 503**: Dashboard, Keuangan, dan daftar kas membaca seluruh ±7.800 baris kas (hasil impor) satu per satu sehingga Worker melewati batas CPU Cloudflare ("Worker exceeded resource limits").
  - Dashboard/ringkasan MAW: kas & dokumen kini dijumlahkan langsung di database (SQL) — hasil angka diuji identik dengan versi sebelumnya.
  - Ringkasan Keuangan: kas dijumlahkan di SQL; pencocokan pembayaran↔SPK↔mitra memakai indeks (sebelumnya 700 mitra × 3.400 pembayaran).
  - Daftar `cash_out`, `cash_in`, `partner_payments`, `email_outbox`, `workflow_tasks` tanpa parameter `limit` kini 300 baris terbaru.
  - Tampilan: permintaan GET yang kena 502/503/504 dicoba ulang otomatis (maks. 3×); pesan galat lebih jelas.
- **Proyek lama yang sudah selesai** tidak lagi kembali ke "Mobilisasi" saat Sync status (sebelumnya progress 0% di Nara membuatnya MOBILIZATION). Field baru `legacyCompleted` ("Sudah selesai"); yang tetap dicek hanya keuangan (piutang, hutang, CCO, approval) → Financial Close-Out bila masih ada.
- Layar "Proyek Lama & Internal" punya kolom **Sudah selesai**.

## V3.4.54 — Proyek Internal/Eksternal + filter Proyek lama

- Field baru **Jenis Proyek** (`projectScope`: EKSTERNAL/INTERNAL) di form Proyek. Internal = pekerjaan untuk perusahaan dalam grup MAW; default Eksternal.
- Tombol **"Proyek Lama & Internal"** di menu Proyek (menggantikan "Tandai Proyek Lama"): satu tabel untuk mencentang Proyek lama dan Internal sekaligus.
- Daftar Proyek: label Internal/Eksternal dan filter cepat Semua / Eksternal / Internal / Proyek lama / Proyek berjalan.

## V3.4.53 — Arsip Dokumen per folder + riwayat versi

- Menu **Dokumen** kini berbentuk arsip: pilih proyek → folder per jenis dokumen (Kontrak / SPK, Adendum, RAB Kontrak, RAB Adendum, RAB HPP, Time Schedule, DED, SPK / PO Vendor, dst.). Folder utama selalu tampil walau masih kosong.
- **Versi baru tanpa kehilangan versi lama**: tombol "⬆ Versi baru" (file atau link Drive) wajib disertai catatan revisi; versi sebelumnya disimpan di `history` dokumen dan tetap bisa dibuka lewat "Riwayat" (`GET /api/documents/:id/file?v=N`). Sebelumnya file lama di R2 dihapus saat diganti.
- Setiap dokumen menampilkan **v-terbaru**, tanggal & pengunggah terakhir, catatan revisi, dan **status dokumen** (Draf / Berlaku / Ditandatangani / Tidak berlaku). Dokumen yang paling baru diperbarui di tiap folder ditandai.
- "Edit info" hanya mengubah judul/folder/status/catatan (tidak menambah versi). Riwayat & nomor versi tidak bisa ditimpa dari klien.
- Menghapus dokumen menghapus semua versinya (dengan peringatan; disarankan ubah status menjadi "Tidak berlaku").
- Label kategori: CONTRACT → "Kontrak / SPK", RAB_BASELINE → "RAB Kontrak", CCO_ADDENDUM → "Adendum", CCO_RAB → "RAB Adendum" (kode kategori tidak berubah, data lama tetap terbaca).

## V3.4.40 — Login dari Sipatuo (portal grup)

- Karyawan yang sudah login di **Sipatuo** (portal grup) bisa langsung masuk ke Nara System lewat tombol **Masuk ke Natara Konstruksi**, tanpa mengetik password lagi.
- Akun dan jabatan **tetap diatur di Nara System**. Sipatuo hanya membuktikan identitas; akun dicocokkan lewat **username yang sama**. Bila username belum ada atau akun nonaktif, muncul pesan jelas dan tidak ada akun yang dibuat otomatis.
- Keamanan: tiket ditandatangani HMAC-SHA256 dengan kunci khusus Natara, berlaku 60 detik, **sekali pakai** (tabel `sso_tiket_terpakai`, dibersihkan Cron). Login tercatat di audit sebagai `LOGIN_SSO`.
- **Satu password**: karyawan masuk ke Sipatuo memakai username & password Nara System. Sipatuo memeriksanya ke `POST /api/sipatuo/verify-login` (server ke server, ditandatangani `SSO_SECRET`, berlaku 60 detik). Endpoint ini memakai batas percobaan login yang sama (5× gagal → kunci 15 menit), tidak membuat sesi, dan tercatat di audit sebagai `LOGIN_SIPATUO`.
- Login biasa (username + password) tetap berjalan seperti sebelumnya.
- Aktivasi: isi secret `SSO_SECRET` di Worker ini dengan nilai yang sama seperti secret `SSO_NK` di Worker `sipatuo`. Sebelum diisi, `/sso` menolak semua tiket.
- Migration baru: `0024_sipatuo_sso.sql` (additive). File baru: `scripts/sipatuo-sso-smoke.mjs` (fungsi verifikasi tiket disalin dari `sipatuo/docs/sso-verify.js` ke dalam `src/worker.js`).

## V3.4.39 — Perbaikan bug (ditemukan saat pembuatan video panduan)

- **PR / Vendor — Deklarasi Conflict of Interest**: bila form PR dibuka saat filter atas "Semua proyek" lalu proyek dipilih di dalam form, kotak COI tetap terkunci dan nilai centangnya tidak tersimpan, sehingga PR **tidak bisa dikirim** ke Head. Kini kotak COI aktif sesuai proyek yang dipilih dan nilainya tersimpan benar.
- **Form baru**: kolom tanggal utama (mis. Tanggal Update QS, Tanggal Pengajuan ATI) otomatis terisi tanggal hari ini — sebelumnya kosong dan form gagal disimpan tanpa pesan yang jelas.

## V3.4.38 — Rapikan alur

- **Pengajuan Dana khusus operasional & kas kecil**: kategori Operasional, Transport/BBM, Konsumsi, Alat Kecil, ATK/Administrasi, Lembur, Perizinan/Retribusi, Lainnya. Material, upah tukang, vendor, dan subkon ditolak dengan arahan ke **Pembayaran Proyek** (data lama tetap aman). Halaman diberi penjelasan + tombol ke Pembayaran Proyek.
- **Persetujuan Pengajuan Dana dipisah**: yang menyetujui Head of Operational (atau Head Unit Bisnis / Direktur / Administrator); **Finance hanya membayar** dan dapat **mengembalikan** pengajuan yang sudah disetujui bila ada masalah. Pengajuan milik sendiri tidak bisa disetujui sendiri; pengajuan Head of Operational otomatis masuk tugas Head Unit Bisnis.
- **PR Diterima → tombol "Ajukan Pembayaran"**: langsung membuka form Pembayaran Vendor/Subkon dengan SPK terkait sudah terpilih. Bila SPK belum diatur mitra & terminnya, muncul arahan untuk melengkapinya.
- **Proyek lama**: centang di form proyek atau sekaligus lewat tombol **Tandai Proyek Lama** di menu Proyek (ada "Centang semua yang SETUP"). Untuk proyek lama, dokumen tidak menahan status; status mengikuti progress, QC, dan keuangan. Label "Proyek lama" tampil di daftar & halaman proyek.
- Hambatan status proyek ditulis dalam bahasa Indonesia (mis. "Dokumen DED Final (Gambar) belum ada").

## V3.4.37 — Halaman Proyek

- Kartu proyek di **Dashboard**, baris tabel **Kontrol Semua Proyek**, dan tombol **Buka** di menu **Proyek** kini bisa diklik → membuka **halaman proyek** berisi semua data proyek tersebut, tanpa perlu memilih proyek di filter atas.
- Kepala halaman: nama, status & schedule, Site Manager, owner, lokasi, tanggal mulai/target, progress aktual, tombol **← Semua proyek**.
- Tab (menyesuaikan hak akses jabatan):
  - **Ringkasan**: angka utama, angka keuangan (bila berhak), kurva progress, tahap proyek & hambatannya, kelengkapan dokumen inti.
  - **Dokumen**: semua dokumen/link Drive dikelompokkan per kategori, sekali klik terbuka; tambah link langsung.
  - **Anggaran & Keuangan**: kontrak, HPP, uang masuk/keluar, saldo, sisa anggaran, pemakaian anggaran, pengeluaran per kategori, termin client.
  - **Progress**: kurva, laporan harian terbaru, kendala lapangan terbuka.
  - **QC**: ringkasan temuan & daftar temuan belum selesai.
  - **Pembelian & Bayar**: PR, SPK/PO, pembayaran ke mitra.
- Setiap tab punya tombol ke menu lengkapnya; filter proyek ikut terpilih sehingga menu lain langsung menampilkan proyek tersebut.

## V3.4.36 — Impor link dokumen dari sheet DATA PROYEK

- Impor link kini bisa dari **file .xlsx** (Google Sheet → File → Download → Microsoft Excel): **hyperlink** di balik tulisan sel (mis. "Ada", "Vendor") ikut terbaca; sheet yang paling banyak berisi link dipilih otomatis.
- **Tempel langsung dari Google Sheet** juga membaca hyperlink (dari versi HTML clipboard), tidak hanya tulisannya.
- Baris judul dikenali otomatis walau ada baris catatan di atasnya (contoh: sheet DATA PROYEK, judul di baris 4).
- Kolom peta/lokasi (Link Maps) dilewati; link Google Maps tidak dijadikan dokumen.
- Nama proyek kembar (mis. "Sumur Bor" No 16 & No 46) dicocokkan memakai kolom **No** → "Sumur Bor (No 16)".
- Kategori baru: **RAB HPP (internal)** dan **Laporan Progress**. Pemetaan judul kolom: SPK → Kontrak/SPK Client, RAB JUAL → RAB Baseline, Kurva S → Time Schedule, SPK Vendor → PO/SPK Vendor, SPK/RAB Adendum → Addendum/RAB CCO, Gambar → DED Final, PHO/FHO → BAST.
- Link "Https://" (huruf besar) tetap terbaca. Baris yang proyeknya tidak dikenali tidak dicentang otomatis.

## V3.4.35 — Dokumen berupa link Google Drive

- Menu **Dokumen**: dokumen kini bisa berupa **link** (file Google Drive, folder Google Drive, Google Docs/Sheets/Slides, atau URL https lain) — file tetap di Drive, Nara hanya menyimpan link-nya. Upload file tetap tersedia.
- Tombol **🔗 Tambah Link Drive**, **⇪ Impor dari Google Sheet**, **⬆ Upload File**. Tombol **Buka** membuka link langsung di Google Drive.
- **Impor banyak link sekaligus**: salin tabel dari Google Sheet/Excel lalu tempel. Dua format dikenali otomatis:
  - satu baris per dokumen (Proyek | Kategori | Judul | Link)
  - satu baris per proyek (Proyek | Kontrak | RAB | DED | Time Schedule | Folder …, isi sel = link)
  Proyek & kategori dikenali dari nama (bisa dikoreksi per baris), pratinjau sebelum disimpan, link duplikat dilewati, maks. 500 per simpan.
- Link dengan kategori Kontrak / RAB Baseline / DED Final / Time Schedule dihitung sebagai **dokumen inti** → proyek otomatis keluar dari status SETUP.
- Saat satu proyek dipilih, halaman Dokumen menampilkan kelengkapan 4 dokumen inti.
- Kategori ditampilkan dalam bahasa Indonesia; daftar dokumen per halaman + pencarian.
- Menghapus link di Nara tidak menghapus file di Google Drive.
- API: `POST /api/documents/link`, `POST /api/documents/links/bulk`; `GET /api/documents/:id/file` mengarahkan (302) ke link.

## V3.4.34 — Tampilan HP

- **Tabel otomatis menjadi kartu** di layar HP (≤640px): setiap baris tampil sebagai kartu dengan label kolom, sehingga tidak perlu geser ke samping dan tombol Aksi selalu terlihat. Berlaku untuk semua menu & tabel di dalam form.
- **Navigasi bawah** di HP: Beranda · Tugas (dengan angka) · 2 menu utama sesuai jabatan · Menu. Contoh: Site Manager → Progress & QC; QC → QC & Arsip QC; Finance → Keuangan & Bayar; Head of Operational → Proyek & Bayar.
- Header HP: judul satu baris, pilihan proyek selebar layar; header tetap di atas saat menggulir.
- Menu samping: latar gelap di belakang, ketuk di luar menu untuk menutup.
- Form (modal) tampil sebagai lembar penuh dari bawah; tombol Batal/Simpan besar dan selalu terlihat.
- Tombol & isian lebih besar untuk jari; ukuran huruf isian 16px (HP tidak lagi zoom otomatis saat mengetik).
- Kotak angka (KPI) tidak lagi membuat halaman melebar (Dashboard Finance).
- **Tugas Saya**: daftar panjang dibagi per halaman (8 di HP / 15 di desktop) + pencarian + filter status.

## V3.4.33 — Rute QC: Jumat hari kondisional

- Kolom **Jumat** di Jadwal mingguan diberi tanda **KONDISIONAL** dan keterangan "QC bebas berkunjung ke proyek mana saja sesuai kebutuhan" (tidak lagi "Tidak ada kunjungan").
- Saat hari Jumat, bagian **Rute hari ini** menampilkan pilihan proyek + tombol **Mulai Inspeksi** untuk proyek mana pun.
- Kunjungan wajib tetap bisa dijadwalkan di hari Jumat bila perlu; di form, Jumat ditandai * (kondisional).

## V3.4.32 — PR / Vendor: edit & hapus

- Tabel **Purchase Request**: tombol **Edit** kini tersedia untuk Head of Operational / Head Unit Bisnis / Direktur / Administrator di semua tahap (sebelumnya hanya saat Draft). Tombol **Hapus** untuk Head & Administrator; Site Manager hanya bisa menghapus PR miliknya yang masih Draft / Ditolak.
- Tabel **PO / SPK**: tombol **Hapus** untuk Head of Operational, Admin Teknik, dan Administrator.
- Pengaman:
  - PR yang sudah punya SPK/PO tidak bisa dihapus sebelum SPK/PO-nya dihapus.
  - SPK/PO yang sudah dipakai di Pembayaran Proyek tidak bisa dihapus.
  - Admin Teknik tidak bisa menghapus SPK/PO yang sudah ditindaklanjuti ke vendor (Ordered/Diterima).
  - Menghapus SPK/PO dari PR mengembalikan PR ke "Vendor disetujui" (tugas kembali ke Admin Teknik) dan menghapus hutang otomatis (AUTO-PO).
  - Mengubah No. SPK/PO ikut memperbarui referensi di PR.

## V3.4.31 — QC disederhanakan

- Halaman QC kini diawali **alur 1-2-3-4**: Inspeksi → Konfirmasi → Perbaikan → Verifikasi → Selesai, masing-masing dengan jumlahnya; klik langkah untuk langsung ke bagiannya, arahkan kursor untuk penjelasan.
- Isi dibagi **tab**: Tugas saya (default, dengan angka) · Inspeksi · Temuan · Ringkasan · Laporan. Halaman tidak lagi memanjang puluhan ribu piksel.
- **Tugas saya**:
  - QC / Head of Supporting: verifikasi hasil perbaikan + konfirmasi yang perlu diputuskan.
  - Site Manager: daftar temuan yang harus diperbaiki (urut deadline, tanda lewat deadline, catatan QC bila perbaiki ulang) dengan tombol **Mulai** dan **Kirim Perbaikan** langsung di daftar; serta yang sudah dikirim dan menunggu dicek.
- Tabel Temuan, Inspeksi, Perlu Perhatian, Temuan per Proyek, Performa Site Manager: **per halaman (20)** + pencarian + filter status (default "Belum selesai").
- Status temuan berbahasa sehari-hari: Belum dikerjakan · Sedang diperbaiki · Menunggu verifikasi · Perbaiki ulang · Selesai. Label angka diperjelas.
- Pesan aksi diperjelas (mis. "Perbaikan dimulai…", "Temuan selesai (ditutup)").

## V3.4.30 — Verifikasi perbaikan temuan oleh Head of Supporting

- Tugas **Verifikasi Perbaikan QC** kini masuk ke Tugas Saya (dan email) **QC dan Head of Supporting** sekaligus — siapa pun yang lebih dulu mengerjakan. Tugas lama yang hanya untuk QC otomatis dipindah ke antrean bersama.
- Antrean tugas mendukung beberapa jabatan sekaligus (`assigneeRole: "qc,koordinator_supporting"`).
- QC Dashboard: kartu **Menunggu verifikasi hasil perbaikan** + layar verifikasi dengan foto sebelum/sesudah, catatan perbaikan Site Manager, centang banyak → **Sesuai — tutup temuan**, atau **Tidak sesuai** + catatan per temuan (kembali ke Site Manager).
- Endpoint `POST /api/qc/findings/verify-bulk {ids}`.

## V3.4.29 — Pindah jenis mitra

- Database Mitra punya tab baru **Reimburse** (perorangan/karyawan yang menalangi belanja), di samping Tukang, Vendor, Subkon, Toko Material.
- **Pindahkan**: centang satu atau banyak baris (atau "pilih semua yang tampil" setelah mencari) → pilih tujuan → Pindahkan. Bisa juga dari tombol Edit → Jenis.
  - Riwayat pembayaran ikut pindah. Pembayaran lunas tanpa SPK ikut ganti kategori pengeluaran (Toko/Reimburse = Material, Vendor = Vendor, Subkon = Subkon) sehingga rekap Keuangan per kategori ikut benar.
  - Nama yang sama di tab tujuan otomatis digabung.
  - Pihak yang punya SPK hanya bisa dipindah antara Vendor dan Subkon.
- Vendor/Subkon kini juga menampilkan **pembayaran tanpa SPK** (mis. hasil impor) di kolom Sudah dibayar.
- Impor ulang dari Google Sheet mengikuti jenis yang sudah dipindah/digabung (tidak memunculkan lagi sebagai toko).
- Endpoint `POST /api/finance/directory/move {ids, toType}` (Head of Operational, Finance, pimpinan).

## V3.4.28 — Impor Keuangan dari Google Sheet / Excel

- Menu **Keuangan → Impor file…** (Finance & pimpinan): baca file .xlsx hasil unduhan Google Sheet rekap proyek. Sheet yang dibaca: REKAP DANA PROYEK, Keuangan PROYEK, DATA BELANJA PROYEK, IMPOR BELANJA.
- Proyek: nilai kontrak, HPP, tanggal mulai/target, status, owner, lokasi, no. kontrak, adendum. Dicocokkan otomatis ke proyek Nara System berdasarkan nama; bisa dipilih manual, dibuat baru, atau dilewati. Nama kembar (mis. "Sumur Bor" No 16 & 46) dibedakan.
- Pengeluaran: hanya baris "Dihitung ke Proyek = Ya" (sama dengan REKAP). Kategori Material → Material (atau Subkon bila uraian "subkon"), Gaji → Tukang, Operasional/Lainnya → Operasional. Nama toko, jumlah, satuan, harga diambil dari IMPOR BELANJA; satu nota per tanggal + toko + proyek.
- Toko material otomatis masuk Database Mitra beserta nominal pembelian.
- Pratinjau sebelum impor: total per kategori, baris dilewati beserta alasannya, dan cek "Dana keluar REKAP" vs "Akan diimpor" per proyek.
- Impor ulang file yang sama memperbarui (ID deterministik), tidak dobel. Riwayat impor + **Hapus hasil impor** per batch.
- Endpoint: `POST /api/finance/import/projects`, `POST /api/finance/import/transactions`, `GET /api/finance/import`, `DELETE /api/finance/import/:batch`.
- Pembaca Excel (SheetJS 0.18.5, Apache-2.0) disertakan lokal di `public/vendor/`.

## V3.4.27 — Arsip Laporan QC

- Menu baru **Arsip Laporan QC** (view `qc_archive`) untuk QC, Head of Supporting, Head of Operational, Admin Teknik, dan pimpinan: tabel Dikirim · Laporan · Lingkup · Hasil · Perlu tindakan · Nilai · Status (Dibaca/Belum dibaca) dengan tombol Buka PDF, Rincian, Hapus; filter jenis, bulan, status baca, dan pencarian.
- Buat laporan QC kini memilih **jenis** (Inspeksi / Temuan), **lingkup** (semua proyek atau satu proyek), dan **sertakan foto**. Judul otomatis, mis. "Laporan Inspeksi QC Mingguan 26 Okt 2026 – 30 Okt 2026". Laporan kosong ditolak.
- **Buka PDF**: halaman cetak A4 berlogo Natara (ringkasan nilai, KPI, rekap per item, perlu tindakan, rincian pemeriksaan / temuan dengan foto sebelum–sesudah) → Simpan sebagai PDF.
- **Status baca**: otomatis "Dibaca" (nama & tanggal) saat Head Unit Bisnis/Direktur membuka Rincian atau PDF — `POST /api/reports/qc/:id/read`.
- Laporan lama tetap tampil sebagai "Inspeksi + Temuan".
- Perbaikan: menu yang diklik saat aplikasi masih memuat tidak lagi tertimpa Dashboard.

## V3.4.26 — Temuan QC dikunci untuk QC & Head of Supporting

- Edit, hapus, dan buat temuan QC manual hanya untuk **QC** dan **Head of Supporting** (plus Administrator sistem untuk darurat). Berlaku di tombol layar, endpoint `/api/qc/findings/:id` (PATCH/DELETE), dan CRUD generik `defects`.
- Site Manager (PIC) tetap: melihat temuan, **Mulai** tindak lanjut, dan **Kirim Perbaikan** dengan foto hasil perbaikan. QC lalu memverifikasi.
- Head of Operational, Direktur, Head Unit Bisnis: hanya membaca temuan (tetap bisa membantu Mulai/Kirim Perbaikan seperti sebelumnya).
- Tes peran QC diperbarui.

## V3.4.25 — Database Mitra

- Menu baru **Database Mitra** (view `directory`): tab Tukang, Vendor, Subkon, Toko Material — kontak, rekening, status, dan nominal masing-masing (nilai SPK/dikerjakan/dibayar/belum dibayar/retensi; total beli/dibayar; upah absensi/dibayar/dalam pengajuan/belum diajukan). Pencarian, filter status, urutan.
- Detail per pihak: `GET /api/finance/directory/(tukang|partners)/:id/history` — SPK, tagihan, pembelian, pembayaran + bukti; untuk tukang: per proyek, upah, absensi.
- Gabung duplikat: `POST /api/finance/directory/merge` (Head of Operational/Finance/pimpinan) — memindahkan SPK, pengajuan, Cash Out, absensi, dan baris upah ke data utama.
- Absensi lama yang hanya berisi nama ditandai "belum terhubung" → tombol **Hubungkan** (ke tukang yang ada atau jadikan tukang baru). Nama yang sama persis otomatis dicocokkan ke data tukang.
- SPK dengan vendor yang belum terdaftar → tombol **Daftarkan**.
- Pencegahan: nama dobel ditolak (tukang: kecuali No. HP berbeda); data yang sudah dipakai transaksi tidak bisa dihapus (409) — nonaktifkan.
- Form laporan harian: tombol **+ Tukang baru** langsung menyimpan ke Database Mitra dan memilihnya di absensi. Site Manager & Finance kini boleh menambah/mengubah data tukang.
- Tes `scripts/directory-smoke.mjs`. Tidak ada migration baru.

## V3.4.24 — Keuangan Proyek (Pemasukan & Pengeluaran)

- Koleksi baru (tanpa migration, tetap `app_records`): `partners` (Vendor/Subkon/Toko Material, terbentuk otomatis saat pertama diajukan), `project_terms` (termin client), `partner_payments` (pengajuan pembayaran), setting `app_settings/finance` (`materialHubThreshold`, default Rp 5.000.000).
- SPK (`po`) diperluas jadi kontrak: `partnerType` VENDOR/SUBKON, `retentionPct` (0–20%), `terms[]` (≤ 100%). `POST /api/finance/contracts[/:poId]` untuk atur SPK lama atau catat SPK baru.
- Alur pembayaran: Site Manager → Head of Operational → (Material > batas: Head Unit Bisnis) → Finance verifikasi + bukti transfer → `cash_out` `PP-<id>` otomatis per kategori.
  - Vendor/Subkon: per termin SPK, nilai kumulatif tidak boleh melebihi progres pekerjaan & nilai SPK; retensi dipotong otomatis; pelepasan retensi di akhir.
  - Tukang: mingguan dari absensi laporan harian (`GET /api/finance/payroll-preview`), periode tidak boleh tumpang tindih.
  - Material: item + toko (baru/terdaftar), lampiran wajib.
- Pemasukan: Admin Teknik menyusun termin & menagih (`/api/finance/terms/:id/bill`, syarat progres + invoice) → Finance verifikasi uang masuk (`/receive`, bukti TF) → `cash_in` `TERM-<id>`.
- Rekap: `GET /api/finance/summary` — per proyek, per Vendor/Subkon (dikerjakan, dibayar, belum dibayar, belum dikerjakan, retensi), per Toko, per Tukang.
- Tugas Saya: tahap `PAY_OPS_APPROVE`, `PAY_HUB_APPROVE`, `PAY_FINANCE`, `PAY_FIX`, `TERM_RECEIVE`, `TERM_FIX` (+ email).
- Frontend: menu **Pembayaran Proyek**; menu **Keuangan** berisi ringkasan, termin client, buku kas rinci.
- Perbaikan: halaman tidak lagi reload sendiri saat kunjungan pertama (service worker) — sebelumnya isian login bisa terhapus.
- Tes `scripts/finance-smoke.mjs`.

## V3.4.23 — Periode Laporan Bebas

- `reportPeriod(periodType, anchorDate, startDate, endDate)`: rentang bebas, tipe `CUSTOM`, validasi ≤ 366 hari; kompatibel dengan tanggal acuan lama.
- Form laporan QC/ATI: dari–sampai tanggal + pilih cepat. Tes `scripts/report-range-smoke.mjs`.

## V3.4.22 — Aplikasi HP (PWA)

- Manifest, ikon (any + maskable + apple-touch), service worker `nara-shell-<versi>` (shell cache, API network-only, navigasi network-first dengan fallback 4 detik, halaman `/offline`).
- Tombol pasang (beforeinstallprompt / panduan iOS), banner pembaruan (SKIP_WAITING), safe-area untuk mode standalone.
- Tes `scripts/pwa-smoke.mjs`. Tidak ada migration baru.

## V3.4.21 — Alur Konfirmasi QC

- `qc_inspection_items` masuk workflow: tahap `QC_CONFIRM_ANSWER` (Site Manager / Head of Engineering), `QC_CONFIRM_DECIDE` (QC penanya), `QC_CONFIRM_ESCALATED` (Head of Operational).
- Field: `confirmTarget`, `confirmStatus`, `confirmDueDate` (+3 hari WITA), `confirmAnswer*`, `confirmEscalated*`, `confirmHistory`.
- Endpoint: `POST /api/qc/session-items/:id/confirm-answer` (multipart), `POST /api/qc/session-items/:id/confirm-reask`.
- Cron: `escalateOverdueQcConfirmations` sebelum flush email.
- Frontend: pilih penjawab, form Jawab/Putuskan, deep-open dari Tugas Saya. Tidak ada migration baru.

## V3.4.20 — QC Butuh Konfirmasi

- Hasil ketiga `BUTUH KONFIRMASI` pada sub-pekerjaan inspeksi (keterangan wajib; jejak `confirmationRequestedAt/ResolvedAt/Resolution`).
- Sesi: field `konfirmasi`; skor kesesuaian dari item yang sudah diputuskan; tutup catatan diblokir bila masih ada konfirmasi.
- QC Dashboard: KPI dan kartu Menunggu Konfirmasi; gate PHO menghitung konfirmasi sebagai belum lolos; laporan QC `butuhKonfirmasi`.
- Tes `scripts/qc-konfirmasi-smoke.mjs`. Tidak ada migration baru.

## V3.4.19 — Notifikasi Email Tugas

- Outbox `email_outbox` + pengiriman latar belakang (`ctx.waitUntil`) + Cron `*/5 * * * *` untuk retry (maks 5).
- Provider: `gas` (Apps Script relay Gmail), `brevo`, `resend` via vars/secrets.
- Endpoint: `GET /api/notifications/email`, `POST /api/notifications/email/test`, `POST /api/notifications/email/retry` (pimpinan).
- Karyawan: opsi `emailNotifications`; deep link `/?view=tasks`.
- Tidak ada migration baru.

## V3.4.18 — Performa & Stabilitas

- Tugas Saya: backfill massal + throttle 10 menit; endpoint `/api/tasks/count`; badge non-blocking.
- Dashboard O(n) via `groupRowsByProject`; daftar sesi QC tanpa N+1.
- Frontend: `loadCollection` aman terhadap hak baca + dedupe request; batas render 200 baris; asset berversi.
- Bug: tugas lama hilang karena limit 2500; Progress error untuk QC; ATI error untuk Site Manager; menu Dokumen ATI; "undefined" di log ATI.
- Tes baru `scripts/performance-smoke.mjs`. Tidak ada migration baru.

## V3.4.17 — Site Manager & Divisi Operational

- Role `project_manager` dan `pelaksana_lapangan` dilebur menjadi `site_manager` (label **Site Manager**), langsung di bawah Head of Operational.
- Master Proyek: satu field `siteManagerUserId`; `pmUserId`/`projectManagerUserId` disinkronkan otomatis untuk kompatibilitas; field Pelaksana dikosongkan.
- Progress harian/mingguan: status baru `SUBMITTED_TO_OPERATIONAL`; tahap Review PM dihapus. Status lama `SUBMITTED_TO_PM`/`PM_APPROVED` tetap diterima sebagai menunggu Head of Operational.
- Issue: review/penutupan oleh Head of Operational.
- Tabel Laporan Harian: kolom Status + tombol workflow.
- Logistik → **Admin Logistik** di grup **Divisi Operational**.
- Validasi: penanggung jawab proyek, PIC progress, dan pengaju CCO wajib Site Manager.
- Migration `0023_site_manager_restructure.sql`; tes baru `scripts/site-manager-smoke.mjs`; tes lama diperbarui.

## V3.4.16 — Rute Kunjungan QC

- Kartu baru **Rute Kunjungan QC** di QC Dashboard: rute hari ini + jadwal mingguan berulang.
- CRUD titik rute (Tambah/Edit/Nonaktifkan/Hapus) untuk QC, Head of Supporting, Head of Operational, manajemen; PM/Pelaksana read-only sesuai proyeknya.
- Tombol Mulai/Lanjutkan Inspeksi dari rute hari ini membuka Continuous QC Inspection proyek.
- Penanda "Ada inspeksi hari ini" berdasarkan aktivitas catatan inspeksi proyek.
- Collection `qc_visit_routes`, capability `qcRouteManage`, validasi `normalizeQcVisitRoute`.
- Migration `0022_qc_visit_routes.sql`; smoke test `scripts/qc-visit-route-smoke.mjs`.

## V3.4.15

- Sistem Informasi Publik `/info` diubah menjadi website company profile Natara yang lengkap.
- Menambahkan section Tentang, Filosofi, Visi/Misi, Nilai Perusahaan, Layanan, Pendekatan Kerja, Keunggulan, Segmentasi Klien, Portofolio, dan Kontak.
- Mengimpor 7 portofolio dari Company Profile: Rumah Losari, Rumah Espana, Kost Samata, YD Cafe, Rumah Nordic, Rumah Amirullah, dan RD House.
- Mengimpor dan mengoptimalkan 33 visual company profile sebagai static WebP assets.
- Public portfolio API mendukung `coverUrl`, `galleryUrls`, dan `specs` selain media R2.
- Admin `Profil & Portofolio` dapat mengedit konten company profile dan tetap mempertahankan static portfolio assets.
- Migration baru: `0021_public_company_profile_seed.sql`.

## V3.4.14
- Hapus assignment satu QC dari Master Proyek dan kolom QC pada Daftar Proyek.
- QC menjadi team-wide: seluruh user role QC dan Head of Supporting dapat inspeksi lintas proyek.
- PIC Temuan QC otomatis Project Manager proyek.
- PM dapat membuat/edit/hapus Temuan dan menerima Tugas Saya untuk tindak lanjut.
- Pelaksana tetap dapat melihat Temuan proyek tetapi tidak menjadi PIC workflow.
- Migration `0020_qc_pm_pic.sql` memindahkan PIC Temuan lama ke PM proyek.

# Changelog

## V3.4.12 — QS Volume + As-Built Drafter

- QS disederhanakan menjadi Volume RAB dan Volume Realisasi, dengan % realisasi otomatis.
- QS auto mengikuti assignment proyek dan edit dikunci setelah submit kecuali dikembalikan.
- Modul baru As-Built / Drafter dengan progress Arsitektur, Struktur, MEP, Overall, dan status.
- Drafter dapat upload/ganti file As-Built per disiplin.
- Workflow As-Built: Drafter → Head of Engineering → Approved/Revisi, terintegrasi Tugas Saya.
- Gate PHO membaca As-Built Approved bila tracker baru digunakan, dengan fallback legacy.
- Tidak ada migration baru.

## V3.4.11 — QC Before / After

- Detail Temuan QC menampilkan **dua foto berdampingan: BEFORE dan AFTER**.
- BEFORE menggunakan bukti dari Continuous QC Inspection atau foto temuan manual.
- AFTER menggunakan foto hasil perbaikan terbaru yang dikirim Pelaksana.
- Setiap panel menampilkan tanggal dan catatan; jika foto belum ada tampil placeholder yang jelas.
- Bukti selain foto utama tetap tampil sebagai **Bukti Tambahan**.
- Modal detail QC diperlebar dan responsif; pada mobile Before/After ditumpuk vertikal.
- Tombol `Simpan` di modal detail dihilangkan karena detail bersifat read-only; tombol `Tutup` digunakan.
- Upload hasil perbaikan (`After`) divalidasi sebagai gambar di backend.


- Nama vendor pada PR diketik langsung oleh Project Manager; tidak perlu mendaftarkan/upload nama vendor ke Master Vendor.
- Dropdown vendor dan ketergantungan load Master Vendor di PR dihapus.
- Quotation tetap dapat dilampirkan secara opsional; alur approval Head → Admin Teknik SPK/PO → PM tetap sama.

- Head of Supporting ditegaskan sebagai role QC penuh untuk input, edit/hapus, publish finding, verifikasi, close/delete session, dan laporan QC.
- Menambah capability `qcDeleteFinding` dan memperluas `qcDeleteSession` untuk QC/Head of Supporting/manajemen.
- Menambah PATCH session QC untuk edit tanggal mulai/catatan.
- Menambah PATCH/DELETE dedicated untuk Temuan QC.
- Delete sub-pekerjaan yang sudah terhubung Finding dapat melakukan cleanup relasi QC terkait dengan konfirmasi dan audit.
- Delete session melakukan cleanup item, finding yang berasal dari session, history/task/evidence terkait, sambil mempertahankan audit trail.
- UI Inspeksi QC mempunyai aksi `Buka / Edit / Hapus`.
- UI sub-pekerjaan mempunyai `Edit / Hapus / Ganti Foto`.
- UI Temuan QC mempunyai `Detail / Edit / Hapus` ditambah tombol workflow sesuai status.
- Menambah edit/hapus Laporan QC/ATI bagi role yang berwenang; snapshot periode tidak dimanipulasi oleh Edit metadata.
- Memperjelas copy/alur QC pada dashboard.
- Menambah `qc-control-smoke.mjs` untuk hak Head of Supporting/QC dan PM read-only.
- Menambah `button-flow-audit.mjs` untuk memeriksa wiring tombol/route kritikal dan menolak placeholder tombol kosong.
- Tidak ada migration database baru; tetap memakai migration terakhir `0019_workflow_inbox.sql`.

## V3.4.8 — PM Vendor Flow

- Menghapus Procurement sebagai tahap wajib workflow PR.
- PM mengisi kebutuhan + pembanding vendor.
- Head of Operational/Head Unit Bisnis memilih vendor.
- Admin Teknik membuat SPK/PO.
- Tugas kembali ke PM untuk tindak lanjut/order dan penerimaan.

## V3.4.7 — PM QC + PR Runtime Fix

- PM dapat membuka QC dan PR/Vendor tanpa gagal akibat pemanggilan koleksi yang tidak diizinkan.

## V3.4.6 — PM Access Fix

- Perbaikan resolusi role agar Posisi/Jabatan menjadi basis utama akses.
- PM memperoleh akses read QC dan PR/Vendor pada proyek yang ditugaskan.

## V3.4.4 — Nara System Branding

- Branding produk diubah dari KENDALI menjadi Nara System tanpa mengganti identifier teknis produksi lama.


## V3.4.13
- Dashboard proyek: grafik dua garis **Rencana** dan **Realisasi**.
- Sumbu X mengikuti tanggal sebenarnya, bukan hanya indeks titik.
- Tambah ringkasan Rencana, Realisasi, dan Deviasi per proyek.
- Titik awal master proyek menjadi anchor 0% agar grafik tetap berupa garis walau baru ada satu laporan progress.
- Baseline rencana dapat dibentuk dari Time Schedule/Kurva-S bila tersedia; input planProgress harian/mingguan tetap diprioritaskan.
