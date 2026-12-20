export interface GroupMember {
  nim: string;
  nama: string;
}

export interface BulletItem {
  title: string;
  description: string;
  tag?: string;
}

export interface SpreadMeta {
  index: number;
  id: string;
  shortLabel: string;
  title: string;
  chapter?: string;
}

export const PRESENTATION_META = {
  code: 'KELOMPOK 9 // PRESENTASI',
  groupLabel: 'KELOMPOK 9',
  year: '2026',
  title: 'Perubahan Organisasi & Manajemen Stres',
  subtitle:
    'Memahami bagaimana organisasi beradaptasi dengan situasi baru, kenapa orang sering menolak perubahan, dan bagaimana menjaga kesehatan mental di tengah tekanan kerja.',
  course: 'Perubahan Organisasi & Manajemen Stres',
};

/**
 * DAFTAR 5 ANGGOTA KELOMPOK (HANYA NIM & NAMA)
 * Edit langsung di array ini — tampilan di Spread 1 otomatis menyesuaikan.
 */
export const GROUP_MEMBERS: GroupMember[] = [
  { nim: '2511120011', nama: 'Bayu Prastiya' },
  { nim: '[NIM Anggota 2]', nama: '[Nama Anggota 2]' },
  { nim: '[NIM Anggota 3]', nama: '[Nama Anggota 3]' },
  { nim: '[NIM Anggota 4]', nama: '[Nama Anggota 4]' },
  { nim: '[NIM Anggota 5]', nama: '[Nama Anggota 5]' },
];

export const SPREAD_DIRECTORY: SpreadMeta[] = [
  { index: 0, id: 'cover', shortLabel: 'Cover', title: 'Sampul Depan' },
  { index: 1, id: 'kelompok', shortLabel: '1 / 7', title: 'Perkenalan Kelompok' },
  { index: 2, id: 'bab1', shortLabel: '2 / 7', chapter: 'BAB 1', title: 'Memahami Perubahan Organisasi' },
  { index: 3, id: 'lewin', shortLabel: '3 / 7', chapter: 'MODEL KLASIK', title: 'Model Tiga Langkah Kurt Lewin' },
  { index: 4, id: 'bab2', shortLabel: '4 / 7', chapter: 'BAB 2', title: 'Resistensi Terhadap Perubahan' },
  { index: 5, id: 'bab3', shortLabel: '5 / 7', chapter: 'BAB 3', title: 'Mengatasi Resistensi & Stres Kerja' },
  { index: 6, id: 'stres', shortLabel: '6 / 7', chapter: 'STRATEGI STRES', title: 'Strategi Mengelola Stres' },
  { index: 7, id: 'kesimpulan', shortLabel: '7 / 7', chapter: 'PENUTUP', title: 'Organisasi Pembelajar & Inti' },
  { index: 8, id: 'closing', shortLabel: 'Penutup', title: 'Terima Kasih & Q&A' },
];

export const PRESENTATION_SPREADS = {
  bab1: {
    chapter: 'BAB 1 · MEMAHAMI PERUBAHAN',
    title: 'Apa Itu Perubahan Organisasi & Pemicunya?',
    items: [
      {
        tag: '01',
        title: 'Apa itu Perubahan Organisasi?',
        description:
          'Proses penyesuaian terencana maupun bertahap yang dilakukan perusahaan atau lembaga, baik pada struktur kerja, teknologi, kebijakan, maupun cara kerja orang-orang di dalamnya, supaya tetap relevan dan mampu mencapai tujuan.',
      },
      {
        tag: '02',
        title: 'Pendorong dari Luar (Eksternal)',
        description:
          'Munculnya teknologi baru (seperti otomasi dan AI), berubahnya selera konsumen, ketatnya persaingan bisnis, hingga kondisi ekonomi dan regulasi pemerintah.',
      },
      {
        tag: '03',
        title: 'Pendorong dari Dalam (Internal)',
        description:
          'Pergantian strategi pimpinan, komposisi tim yang makin beragam lintas generasi, atau hasil evaluasi kerja yang menuntut sistem lama segera diperbarui.',
      },
    ] as BulletItem[],
    metaphorTitle: 'Dua Cara Memandang Perubahan',
    metaphors: [
      {
        title: 'Metafora Perairan Tenang',
        tag: 'CALM WATERS',
        description:
          'Mengibaratkan organisasi seperti kapal di danau yang tenang. Kondisi normalnya stabil, sedangkan perubahan dianggap cuma "badai sesaat" yang datang sekali-sekali, bisa diprediksi, lalu keadaan bakal kembali tenang lagi.',
      },
      {
        title: 'Metafora Arung Jeram',
        tag: 'WHITE-WATER RAPIDS',
        description:
          'Menggambarkan dunia kerja sekarang seperti sungai berarus deras. Ketidakpastian adalah kondisi sehari-hari. Belum selesai satu penyesuaian, tantangan baru sudah muncul, sehingga organisasi harus lincah membaca situasi secara langsung.',
      },
    ] as BulletItem[],
  },

  lewin: {
    badge: 'MODEL TIGA LANGKAH KURT LEWIN',
    title: 'Model Tiga Langkah Kurt Lewin',
    introLabel: 'Apa itu Model Kurt Lewin?',
    intro:
      'Kerangka klasik psikologi sosial yang memetakan perubahan bukan sebagai kejadian semalam, melainkan tiga fase berurutan agar pola kerja baru benar-benar menempel.',
    steps: [
      {
        step: '01',
        name: 'Unfreezing (Mencairkan)',
        summary:
          'Tahap persiapan mental untuk membongkar pola pikir lama. Tim diajak paham kenapa cara lama sudah tidak efektif lagi sehingga muncul kesiapan untuk berubah.',
      },
      {
        step: '02',
        name: 'Changing (Mengubah)',
        summary:
          'Tahap eksekusi dan transisi. Di sini sistem, aturan, atau perilaku kerja baru mulai diterapkan sambil terus didampingi karena biasanya fase ini paling rawan kebingungan.',
      },
      {
        step: '03',
        name: 'Refreezing (Membekukan Kembali)',
        summary:
          'Tahap menstabilkan hasil perubahan agar jadi kebiasaan baru. Caranya lewat dukungan aturan, evaluasi rutin, dan apresiasi supaya organisasi tidak diam-diam balik ke kebiasaan lama.',
      },
    ],
    takeaway:
      'Kerangka klasik psikologi sosial yang memetakan perubahan bukan sebagai kejadian semalam, melainkan tiga fase berurutan agar pola kerja baru benar-benar menempel.',
    flapChecklist: [
      { phase: '01 · UNFREEZING', action: 'Bongkar pola pikir lama & jelaskan alasan perubahan.' },
      { phase: '02 · CHANGING', action: 'Terapkan sistem baru dengan pendampingan aktif.' },
      { phase: '03 · REFREEZING', action: 'Kunci kebiasaan baru lewat aturan, evaluasi, & apresiasi.' },
    ],
  },

  bab2: {
    chapter: 'BAB 2 · RESISTENSI PERUBAHAN',
    title: 'Apa Itu Resistensi & Kenapa Muncul?',
    items: [
      {
        tag: 'DEFINISI',
        title: 'Apa itu Resistensi Perubahan?',
        description:
          'Sikap menolak, ragu, atau memperlambat proses perubahan yang sedang dijalankan. Secara psikologis, ini respons wajar otak manusia ketika rasa aman dan rutinitasnya terganggu.',
      },
      {
        tag: 'INDIVIDU',
        title: 'Alasan Individu Menolak',
        description:
          'Sudah telanjur nyaman dengan rutinitas lama, cemas tidak bisa menguasai tugas baru, atau takut perubahan bakal berdampak pada gaji, jabatan, hingga keamanan kerja.',
      },
      {
        tag: 'ORGANISASI',
        title: 'Alasan Organisasi Menolak',
        description:
          'Budaya kerja yang kaku, aturan birokrasi yang sulit digeser, kepentingan kelompok yang merasa posisinya terancam, serta kurangnya kepercayaan pada pemimpin.',
      },
    ] as BulletItem[],
    resistanceFormsTitle: 'Dua Wujud Perlawanan',
    resistanceForms: [
      {
        title: 'Terbuka & Langsung',
        tag: 'OVERT',
        description:
          'Penolakan yang kelihatan jelas di permukaan, misalnya protes terang-terangan di rapat, menolak menjalankan SOP baru, hingga aksi mogok. Cenderung lebih mudah dideteksi dan langsung diajak dialog.',
      },
      {
        title: 'Terselubung & Tertunda',
        tag: 'IMPLICIT',
        description:
          'Penolakan yang diam-diam dan sering baru terasa belakangan, seperti semangat kerja turun, sering absen, kerja asal-asalan, sampai akhirnya karyawan memilih resign tanpa banyak bicara.',
      },
    ] as BulletItem[],
    flapSignals: [
      {
        label: 'Sinyal Overt (Terbuka)',
        detail: 'Protes langsung di rapat, menolak SOP baru secara terbuka, hingga aksi mogok.',
      },
      {
        label: 'Sinyal Implicit (Terselubung)',
        detail: 'Semangat kerja turun, sering absen, kerja asal-asalan, hingga resign diam-diam.',
      },
    ],
  },

  overcomeAndStressIntro: {
    overcomeTitle: 'Cara Mengelola Penolakan',
    overcomeItems: [
      {
        tag: '01',
        title: 'Edukasi & Komunikasi Terbuka',
        description:
          'Jelaskan alasan, tujuan, dan dampak perubahan secara jujur sebelum rumor liar menyebar. Orang lebih mudah menerima perubahan kalau paham alasannya.',
      },
      {
        tag: '02',
        title: 'Libatkan Sejak Awal (Partisipasi)',
        description:
          'Ajak anggota tim ikut memberi masukan saat merancang perubahan. Saat merasa dilibatkan, orang berubah dari "objek yang diatur" menjadi "bagian dari solusi".',
      },
      {
        tag: '03',
        title: 'Dukungan & Fasilitasi Nyata',
        description:
          'Jangan cuma menuntut berubah tanpa bekal. Sediakan pelatihan keterampilan, masa adaptasi yang manusiawi, dan ruang konseling bila diperlukan.',
      },
    ] as BulletItem[],
    stressChapter: 'BAB 3 · STRES KERJA',
    stressTitle: 'Apa Itu Stres Kerja?',
    stressItems: [
      {
        tag: 'DEFINISI',
        title: 'Definisi Stres Kerja',
        description:
          'Tekanan fisik maupun emosional yang muncul ketika tuntutan pekerjaan terasa melampaui kemampuan, waktu, atau sumber daya yang dimiliki seseorang.',
      },
      {
        tag: 'PEMICU',
        title: 'Kenapa Perubahan Memicu Stres?',
        description:
          'Saat transisi terjadi, sering muncul ketidakjelasan tugas (role ambiguity), target yang mendadak naik, dan rasa waswas soal nasib karier ke depan.',
      },
      {
        tag: 'DAMPAK',
        title: 'Dampaknya ke Organisasi',
        description:
          'Jika dibiarkan, stres memicu kelelahan emosional (burnout), turunnya kualitas kerja, meningkatnya absensi, dan tingginya angka keluar-masuk karyawan (turnover).',
      },
    ] as BulletItem[],
  },

  stressStrategies: {
    individualTitle: 'Langkah dari Diri Sendiri',
    individualItems: [
      {
        tag: '01',
        title: 'Atur Prioritas & Waktu',
        description:
          'Pilah mana tugas mendesak dan mana yang bisa dijadwalkan ulang, kurangi multitasking berlebihan, dan berani menetapkan batas kerja yang sehat.',
      },
      {
        tag: '02',
        title: 'Jaga Keseimbangan Fisik & Mental',
        description:
          'Olahraga teratur, tidur cukup, serta latihan relaksasi sederhana (seperti teknik pernapasan atau mindfulness) membantu menurunkan ketegangan tubuh.',
      },
      {
        tag: '03',
        title: 'Bangun Jaringan Dukungan',
        description:
          'Jangan memendam beban sendirian. Berbagi cerita dengan rekan kerja, mentor, atau orang terdekat terbukti meredam tekanan psikologis.',
      },
    ] as BulletItem[],
    organizationalTitle: 'Peran Perusahaan',
    organizationalItems: [
      {
        tag: '01',
        title: 'Rancang Ulang Beban Kerja',
        description:
          'Pastikan pembagian tugas masuk akal dan seimbang dengan kapasitas karyawan, bukan menumpuk di satu orang saja.',
      },
      {
        tag: '02',
        title: 'Perjelas Target & Peran',
        description:
          'Beri deskripsi kerja dan ekspektasi yang tegas supaya karyawan tidak stres karena menebak-nebak apa yang diharapkan atasan.',
      },
      {
        tag: '03',
        title: 'Sediakan Program Kesejahteraan',
        description:
          'Hadirkan dukungan nyata seperti akses konseling, jam kerja yang lebih fleksibel, atau program kesehatan mental rutin.',
      },
      {
        tag: '04',
        title: 'Bangun Komunikasi Transparan',
        description:
          'Sampaikan kondisi dan arah perusahaan secara terbuka agar karyawan merasa aman dan tidak dihantui ketidakpastian.',
      },
    ] as BulletItem[],
  },

  closing: {
    learningOrgTitle: 'Apa Itu Organisasi Pembelajar?',
    learningOrgSubtitle: 'Learning Organization',
    learningOrgItems: [
      {
        tag: 'PENGERTIAN',
        title: 'Pengertian',
        description:
          'Organisasi yang tidak sekadar menjalankan rutinitas, tapi terbiasa belajar dari pengalaman, terbuka pada ide baru, dan terus memperbaiki cara kerjanya.',
      },
      {
        tag: 'TIGA PILAR',
        title: 'Tiga Pilarnya',
        description:
          'Menjadikan kegagalan sebagai bahan evaluasi (bukan sekadar menyalahkan), memiliki pemimpin yang membimbing dengan empati, serta rutin mengukur dampak dari setiap perubahan yang sudah dilakukan.',
      },
    ] as BulletItem[],
    conclusionTitle: 'Inti Pembahasan',
    conclusionItems: [
      {
        title: 'Perubahan itu Pasti, Stres bisa Dikelola',
        description:
          'Tekanan di masa transisi adalah hal yang normal, tapi cara kita merespons dan dukungan sistem di sekitar kita yang menentukan apakah kita tumbang atau justru bertumbuh.',
      },
      {
        title: 'Kuncinya Ada pada Manusia',
        description:
          'Teknologi dan strategi secanggih apa pun tidak akan berhasil jika aspek psikologis manusianya diabaikan. Organisasi yang kuat adalah organisasi yang berubah bersama orang-orangnya, bukan mengorbankan mereka.',
      },
    ] as BulletItem[],
  },
};
