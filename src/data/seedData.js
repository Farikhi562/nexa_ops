export const APP_URL = 'https://ops.nexatechlabs.my.id';

export const ROLES = {
  CEO: ['all'],
  CTO: ['dashboard', 'projects', 'tasks', 'attendance', 'payroll', 'qa', 'security', 'reports', 'sop'],
  'Biz Dev + QA': ['dashboard', 'crm', 'projects', 'tasks', 'attendance', 'payroll', 'qa', 'clientRisk', 'reports', 'sop'],
  'Project Manager': ['dashboard', 'projects', 'tasks', 'attendance', 'payroll', 'crm', 'qa', 'reports', 'team', 'sop'],
  'UI/UX Designer': ['dashboard', 'tasks', 'attendance', 'payroll', 'projects', 'qa', 'reports', 'sop'],
  Marketing: ['dashboard', 'crm', 'tasks', 'attendance', 'payroll', 'marketing', 'reports', 'sop'],
  'Staff Finance': ['dashboard', 'finance', 'contracts', 'payroll', 'tasks', 'attendance', 'reports', 'sop'],
  Guest: ['dashboard', 'sop']
};

// Roles that can mark attendance for other members (absenin orang lain)
export const ATTENDANCE_MANAGERS = ['CEO', 'CTO', 'Project Manager'];

// Roles that can generate & issue pay slips (slip gaji dikasih oleh finance)
export const PAYROLL_MANAGERS = ['CEO', 'Staff Finance'];

export const projectWorkflow = [
  'Lead', 'Discovery', 'Proposal', 'Contract', 'DP Paid', 'Development', 'Internal QA', 'Client Demo', 'Revision', 'Handover', 'Paid', 'Post-Mortem', 'Closed'
];

export const kickoffChecklist = [
  'Kebutuhan client sudah didiskusikan dan dicatat detail oleh PM',
  'Scope project sudah didefinisikan: fitur masuk dan tidak masuk',
  'Estimasi waktu sudah disetujui CTO dan PM',
  'Harga sudah disepakati dan disetujui CEO',
  'Kontrak dibuat, dikirim via email, dan ditandatangani kedua pihak',
  'DP minimal 30% sudah masuk ke rekening kas NEXA',
  'Briefing tim internal dilakukan oleh PM',
  'Folder Drive /Projek/[Nama Client] dibuat',
  'Timeline project disetujui tim',
  'PIC per bagian ditentukan',
  'Tools dan akses disiapkan CEO/CTO',
  'Jadwal update rutin ke client disepakati'
];

export const handoverChecklist = [
  'Semua fitur dalam kontrak selesai',
  'Semua fitur di-QA dan test run tersimpan',
  'Demo/presentasi akhir ke client dilakukan',
  'Pelunasan 30% masuk ke rekening kas NEXA',
  'Dokumentasi teknis diserahkan jika diperlukan',
  'Post-mortem dijadwalkan maksimal 7 hari',
  'Fee dibagikan setelah pelunasan lunas'
];

export const discoveryQuestions = [
  'Bisnis Anda bergerak di bidang apa dan sudah berapa lama?',
  'Apa masalah utama yang ingin diselesaikan dengan teknologi ini?',
  'Sudah pernah pakai sistem serupa sebelumnya? Apa yang kurang?',
  'Berapa kira-kira budget yang disiapkan untuk project ini?',
  'Target kapan sistem ini sudah bisa digunakan?',
  'Siapa yang akan menggunakan sistem ini sehari-hari?'
];

export const services = [
  { id: 'L1', name: 'Sistem Kasir & POS', min: 3500000, standard: 5000000, complex: 7500000, eta: '2–4 minggu', desc: 'Aplikasi kasir web/mobile untuk UMKM F&B: menu, transaksi, laporan.' },
  { id: 'L2', name: 'Sistem Manajemen Stok', min: 2000000, standard: 3500000, complex: 5000000, eta: '2–3 minggu', desc: 'Tracking stok bahan baku, alert minimum stok, laporan waste.' },
  { id: 'L3', name: 'Dashboard Analitik Bisnis', min: 1500000, standard: 2500000, complex: 4000000, eta: '1–2 minggu', desc: 'Visualisasi penjualan, margin, menu terlaris, dan tren.' },
  { id: 'L4', name: 'Landing Page / Website Profil', min: 1000000, standard: 2000000, complex: 3500000, eta: '1–2 minggu', desc: 'Website sederhana mobile-friendly untuk profil, menu, kontak, lokasi.' },
  { id: 'L5', name: 'Sistem Reservasi / Pre-Order', min: 2500000, standard: 4000000, complex: 6000000, eta: '2–4 minggu', desc: 'Pemesanan online untuk restoran/katering, notifikasi WhatsApp.' },
  { id: 'L6', name: 'Integrasi WhatsApp Business', min: 500000, standard: 1000000, complex: 2000000, eta: '1 minggu', desc: 'Setup WhatsApp Business API, auto-reply, broadcast promo.' },
  { id: 'L7', name: 'Custom / Enterprise', min: 5000000, standard: 10000000, complex: 0, eta: 'Sesuai scope', desc: 'Kombinasi layanan atau fitur custom sesuai kebutuhan client.' }
];

export const latePaymentProtocol = [
  { day: 'H+1', action: 'Rangga kirim reminder sopan via WhatsApp ke PM/CEO', pic: 'Rangga', level: 'Friendly' },
  { day: 'H+3', action: 'PM kirim reminder formal via email + WhatsApp ke client', pic: 'Iqbal', level: 'Formal' },
  { day: 'H+7', action: 'CEO hubungi client langsung, tanya kendala pembayaran', pic: 'Fauzan', level: 'Escalated' },
  { day: 'H+14', action: 'Surat Peringatan Formal via email dengan batas final', pic: 'Fauzan', level: 'Warning' },
  { day: 'H+21', action: 'Development/support ditangguhkan sampai pembayaran lunas', pic: 'Fauzan', level: 'Suspended' },
  { day: 'H+30+', action: 'Eskalasi: mediasi, tuntutan tertulis, atau putus kontrak', pic: 'Fauzan', level: 'Legal' }
];

export const clientRiskTypes = [
  { type: 'A', label: 'Tidak Realistis', level: 'Kuning', signs: 'Fitur sangat banyak, budget minim, deadline tidak masuk akal, scope sering berubah.' },
  { type: 'B', label: 'Sulit Dikomunikasikan', level: 'Kuning', signs: 'Slow response, tidak hadir meeting, keputusan berubah-ubah.' },
  { type: 'C', label: 'Tidak Mau Bayar', level: 'Oranye', signs: 'Menunda pembayaran berulang, mencari alasan, menghindari pelunasan.' },
  { type: 'D', label: 'Intimidatif / Toxic', level: 'Merah', signs: 'Kasar, mengancam, tekanan psikologis tidak wajar.' },
  { type: 'E', label: 'Beritikad Buruk', level: 'Merah', signs: 'Mencoba pakai produk tanpa lunas, menyebarkan tuduhan, berpotensi merugikan hukum.' }
];

export const revisionRules = [
  { service: 'Landing Page / Website', included: 3, extra: 'Revisi tambahan dikenakan biaya sesuai scope.' },
  { service: 'UI/UX Design', included: 3, extra: 'Perubahan besar setelah approval masuk change request.' },
  { service: 'POS / Stok / Reservasi', included: 2, extra: 'Revisi fitur di luar kontrak wajib addendum.' },
  { service: 'Custom / Enterprise', included: 2, extra: 'Ditentukan di kontrak per project.' }
];

export const licenseRules = [
  { license: 'MIT', decision: 'Aman', note: 'Boleh digunakan di project komersial.' },
  { license: 'Apache-2.0', decision: 'Aman', note: 'Include copyright notice jika diperlukan.' },
  { license: 'BSD', decision: 'Aman', note: 'Permisif, umumnya aman.' },
  { license: 'GPL v2/v3', decision: 'Hindari', note: 'Berisiko wajib open source kode project.' },
  { license: 'LGPL', decision: 'Cek CTO', note: 'Aman terbatas, jangan modifikasi sembarangan.' },
  { license: 'Proprietary / Paid', decision: 'Butuh izin CEO', note: 'Tidak boleh dipakai tanpa lisensi resmi.' },
  { license: 'Creative Commons', decision: 'Cek varian', note: 'CC-NC tidak boleh untuk komersial.' }
];

export const sopLibrary = [
  { section: 'Onboarding Karyawan Baru', owner: 'CEO + Finance', rule: '1) CEO tambah anggota di modul Team (nama, email login, role, fee %). 2) Admin buat akun di Supabase Auth dengan email yang SAMA + password sementara, centang Auto Confirm. 3) Kirim password via DM pribadi (bukan grup). 4) Hari pertama: login, check-in absensi, baca SOP Center. 5) Fee % awal kecil, naik sesuai kontribusi (contoh: Yusuf 2% sampai konsisten posting).' },
  { section: 'Email Login', owner: 'CEO + CTO', rule: 'Email login boleh email apa saja (Gmail pribadi sah) — yang penting email di Supabase Auth = email di Team Directory. Email domain nexatechlabs.my.id tidak wajib aktif karena app tidak mengirim email verifikasi (Auto Confirm). Disarankan Gmail aktif agar fitur reset password bisa dipakai.' },
  { section: 'Install Aplikasi (PWA)', owner: 'Semua', rule: 'Buka app di browser HP, ketuk menu browser → Add to Home Screen / Install. Di desktop Chrome ada ikon install di address bar atau tombol Install di pojok kanan atas app. Setelah terinstall, app jalan seperti aplikasi biasa, bisa diakses dari home screen.' },
  { section: 'Offboarding', owner: 'CEO', rule: 'Anggota keluar: klik Nonaktifkan di Team Directory (akses langsung jadi Guest), hapus user di Supabase Auth maksimal 24 jam, slip gaji terakhir diselesaikan Finance.' },
  { section: 'Visi, Misi & Nilai', owner: 'CEO', rule: 'Profesional tapi manusiawi, transparan, saling support, berani salah cepat belajar.' },
  { section: 'Jam Kerja', owner: 'PM', rule: 'Senin-Jumat 18.00–22.00 WIB, Sabtu 13.00–17.00, Minggu on-call urgent.' },
  { section: 'Kontrak & Client', owner: 'CEO + Finance', rule: 'Kontrak tertulis, email, DP 30%, scope spesifik, out-of-scope kena addendum.' },
  { section: 'Laporan Mingguan', owner: 'PM', rule: 'Setiap Jumat maksimal 22.00 WIB: done, next, blocker, need help.' },
  { section: 'Credentials & Akses', owner: 'CEO + CTO', rule: 'Credential kritis tidak dikirim WA, akses dicabut 24 jam setelah keluar.' },
  { section: 'Crisis Management', owner: 'CEO + PM + CTO', rule: 'Bug critical/sistem down dilaporkan 30 menit, CTO first responder 1 jam, update client tiap jam.' },
  { section: 'Discovery & CRM', owner: 'Biz Dev + CEO', rule: 'Lead dicatat, initial contact 24 jam, discovery call 30–45 menit, proposal sebelum kontrak.' },
  { section: 'Payment Delay', owner: 'Finance + CEO', rule: 'Reminder H+1, formal H+3, CEO H+7, SP H+14, suspend H+21, eskalasi H+30+.' },
  { section: 'Demo & Testing Client', owner: 'PM + QA', rule: 'Produk tidak boleh demo final tanpa test run, bug critical/high harus jelas statusnya.' },
  { section: 'Client Bermasalah', owner: 'CEO', rule: 'Client toxic/escalated ditangani CEO, semua komunikasi didokumentasikan.' }
];

export const seedData = {
  meta: {
    appName: 'NEXA Ops Center',
    appVersion: 'v4.0 Supabase Edition',
    storageVersion: 400,
    databaseMode: 'SUPABASE_POSTGRES_CLOUD',
    targetUrl: APP_URL,
    sopVersion: 'NEXA SOP v2.3 FINAL · Berlaku 8 Juni 2026',
    updatedAt: new Date().toISOString()
  },
  team: [
    { id: 'user-fauzan', name: 'Muhamad Fauzan', username: 'fauzan', role: 'CEO', division: 'Executive', level: 'C-Level', fee: 20, status: 'Active', phone: '', email: 'fauzan@nexatechlabs.my.id', focus: 'Strategi, keputusan final, client relations, negosiasi, cashflow, evaluasi tim, rekrut.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-rian', name: 'Rian', username: 'rian', role: 'CTO', division: 'Tech', level: 'C-Level', fee: 25, status: 'Active', phone: '', email: 'rian@nexatechlabs.my.id', focus: 'Development produk, tech stack, arsitektur, blocker teknis, kualitas kode dan dokumentasi.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-mirza', name: 'Mirza', username: 'mirza', role: 'Biz Dev + QA', division: 'Business Dev + QA', level: 'Staff', fee: 13, status: 'Active', phone: '', email: 'mirza@nexatechlabs.my.id', focus: 'Cari client, partnership, lead tracker, QA checklist, pipeline laporan Jumat.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-iqbal', name: 'Iqbal', username: 'iqbal', role: 'Project Manager', division: 'Operations', level: 'Staff', fee: 13, status: 'Active', phone: '', email: 'iqbal@nexatechlabs.my.id', focus: 'Timeline project, komunikasi client, deadline, teguran awal, eskalasi ke CEO.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-syawal', name: 'Syawal', username: 'syawal', role: 'UI/UX Designer', division: 'Design', level: 'Staff', fee: 11, status: 'Active', phone: '', email: 'syawal@nexatechlabs.my.id', focus: 'Desain produk, aset visual, iterasi feedback, feasibility dengan CTO, naming Figma versi.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-yusuf', name: 'Yusuf', username: 'yusuf', role: 'Marketing', division: 'Marketing', level: 'Staff', fee: 2, status: 'Active', phone: '', email: 'yusuf@nexatechlabs.my.id', focus: 'Sosmed, minimal 3 konten/minggu, tren UMKM/tech, performa konten bulanan.', weeklyDue: 'Jumat 22.00 WIB' },
    { id: 'user-rangga', name: 'Rangga', username: 'rangga', role: 'Staff Finance', division: 'Finance', level: 'Staff', fee: 7, status: 'Active', phone: '', email: 'rangga@nexatechlabs.my.id', focus: 'Pemasukan, pengeluaran, invoice, cashflow, kas darurat, reminder pembayaran client.', weeklyDue: 'Jumat 22.00 WIB' }
  ],
  projects: [
    { id: 'project-campus', name: 'NEXA Campus Ecosystem', client: 'Internal Product', serviceId: 'L7', workflow: 'Development', status: 'In Development', health: 'Watch', pm: 'Iqbal', owner: 'Fauzan', techLead: 'Rian', value: 0, startDate: '2026-06-01', deadline: '2026-07-15', progress: 80, contractStatus: 'Internal', dpStatus: 'Internal', paymentStage: 'Internal', scope: 'Campus productivity ecosystem: dashboard, deadline, reminder, study room, profile, chat, growth features.', driveUrl: '', figmaUrl: '', repoUrl: '', kickoffDone: ['Scope project sudah didefinisikan: fitur masuk dan tidak masuk', 'Timeline project disetujui tim'], handoverDone: [], notes: 'Internal product, bukan client berbayar.' },
    { id: 'project-sphere', name: 'NEXA Sphere', client: 'Internal Product / Research', serviceId: 'L7', workflow: 'Discovery', status: 'Research', health: 'On Track', pm: 'Iqbal', owner: 'Fauzan', techLead: 'Rian', value: 0, startDate: '2026-06-01', deadline: '2026-08-20', progress: 45, contractStatus: 'Internal', dpStatus: 'Internal', paymentStage: 'Internal', scope: 'ERP/AI concept for UMKM F&B operational efficiency, stock waste reduction, profit maximization.', driveUrl: '', figmaUrl: '', repoUrl: '', kickoffDone: [], handoverDone: [], notes: 'Research-backed internal product.' },
    { id: 'project-dimaum', name: 'Dimaum Menrai Kmyrn Client', client: 'Dimaum Menrai Kmyrn', serviceId: 'L7', workflow: 'Discovery', status: 'Discovery', health: 'Watch', pm: 'Iqbal', owner: 'Mirza', techLead: 'Rian', value: 0, startDate: '', deadline: '', progress: 10, contractStatus: 'Not Started', dpStatus: 'Belum DP', paymentStage: 'Lead / Discovery', scope: 'Perlu discovery. Jangan mulai development sebelum scope, kontrak, dan DP jelas.', driveUrl: '', figmaUrl: '', repoUrl: '', kickoffDone: [], handoverDone: [], notes: 'Detail client belum lengkap. Update setelah discovery call.' },
    { id: 'project-citcha', name: 'Citcha Studio Client', client: 'Citcha Studio', serviceId: 'L7', workflow: 'Discovery', status: 'Discovery', health: 'Watch', pm: 'Iqbal', owner: 'Mirza', techLead: 'Rian', value: 0, startDate: '', deadline: '', progress: 10, contractStatus: 'Not Started', dpStatus: 'Belum DP', paymentStage: 'Lead / Discovery', scope: 'Perlu discovery. Jangan mulai development sebelum scope, kontrak, dan DP jelas.', driveUrl: '', figmaUrl: '', repoUrl: '', kickoffDone: [], handoverDone: [], notes: 'Detail client belum lengkap. Update setelah discovery call.' }
  ],
  tasks: [
    { id: 'task-001', title: 'Lengkapi discovery Citcha Studio sebelum quote harga', project: 'Citcha Studio Client', division: 'Operations', assignee: 'Iqbal', status: 'Todo', priority: 'High', dueDate: '', notes: 'Isi kebutuhan, budget, timeline, user harian, scope awal.' },
    { id: 'task-002', title: 'Buat lead tracker aktif dan update next follow-up', project: 'Dimaum Menrai Kmyrn Client', division: 'Business Dev + QA', assignee: 'Mirza', status: 'Todo', priority: 'High', dueDate: '', notes: 'Klasifikasikan cold/warm/hot dan update setiap interaksi.' },
    { id: 'task-003', title: 'Audit credential NEXA dan catat owner akses', project: 'NEXA Campus Ecosystem', division: 'Tech', assignee: 'Rian', status: 'Todo', priority: 'Critical', dueDate: '', notes: 'Jangan simpan secret/API key di aplikasi ini. Catat lokasi vault saja.' },
    { id: 'task-004', title: 'Siapkan 3 konten edukasi UMKM minggu ini', project: 'NEXA Tech Labs', division: 'Marketing', assignee: 'Yusuf', status: 'In Progress', priority: 'Medium', dueDate: '', notes: 'Konten wajib approval CEO/Mirza sebelum publish.' }
  ],
  leads: [
    { id: 'lead-001', business: 'Dimaum Menrai Kmyrn', contactName: '', whatsapp: '', email: '', source: 'Client', status: 'New', temperature: 'Warm', serviceInterest: 'Belum dikonfirmasi', budget: 0, timeline: '', nextFollowUp: '', referredBy: '', owner: 'Mirza', discoveryNotes: '', lastInteraction: '', riskLevel: 'Normal', notes: 'Belum ada detail discovery.' },
    { id: 'lead-002', business: 'Citcha Studio', contactName: '', whatsapp: '', email: '', source: 'Client', status: 'New', temperature: 'Warm', serviceInterest: 'Belum dikonfirmasi', budget: 0, timeline: '', nextFollowUp: '', referredBy: '', owner: 'Mirza', discoveryNotes: '', lastInteraction: '', riskLevel: 'Normal', notes: 'Belum ada detail discovery.' }
  ],
  approvals: [
    { id: 'approval-001', type: 'Pricing', title: 'Harga final Citcha Studio belum boleh disampaikan', requestedBy: 'Mirza', project: 'Citcha Studio Client', status: 'Pending CEO', amount: 0, notes: 'Isi setelah discovery dan estimasi CTO/PM.' }
  ],
  changeRequests: [
    { id: 'cr-001', project: 'Citcha Studio Client', title: 'Template change request siap pakai', requestedBy: 'Client', status: 'Draft', impactTime: '', impactCost: 0, approvedByClient: 'No', notes: 'Gunakan saat client minta fitur di luar scope.' }
  ],
  invoices: [
    { id: 'inv-001', number: 'NEXA-202606-001', client: 'Citcha Studio', project: 'Citcha Studio Client', stage: 'DP 30%', amount: 0, dueDate: '', status: 'Draft', sentAt: '', paidAt: '', proofUrl: '', notes: 'Isi nilai setelah harga disetujui CEO.' }
  ],
  transactions: [
    { id: 'trx-001', date: new Date().toISOString().slice(0, 10), type: 'Income', category: 'Opening Balance', project: 'Internal', description: 'Saldo awal kas NEXA. Ubah sesuai kas nyata.', amount: 0, proofUrl: '' }
  ],
  expenses: [
    { id: 'exp-001', date: new Date().toISOString().slice(0, 10), category: 'Hosting/Domain/Tools', project: 'Internal', vendor: '', amount: 0, status: 'Planned', approvedBy: 'Fauzan', proofUrl: '', notes: 'Contoh pengeluaran. Ganti sesuai real.' }
  ],
  bugs: [
    { id: 'bug-001', title: 'Demo final tidak boleh jalan tanpa QA evidence', project: 'NEXA Campus Ecosystem', module: 'Release Process', severity: 'High', priority: 'High', status: 'Open', reporter: 'Fauzan', assignee: 'Mirza', environment: 'Production/Preview', steps: 'Sebelum demo/release, cek test run dan evidence.', expected: 'Ada test run lengkap sebelum client melihat produk.', actual: 'Belum ada evidence QA terpusat.', evidenceUrl: '', rootCause: '', fixNotes: '' }
  ],
  testCases: [
    { id: 'tc-001', project: 'NEXA Campus Ecosystem', module: 'Authentication', title: 'Login valid user berhasil masuk dashboard', type: 'Functional', priority: 'High', status: 'Not Run', owner: 'Mirza', expected: 'User masuk dashboard sesuai session.', lastRun: '', evidenceUrl: '' },
    { id: 'tc-002', project: 'Citcha Studio Client', module: 'Demo', title: 'Client demo final punya summary feedback tertulis', type: 'Process QA', priority: 'High', status: 'Not Run', owner: 'Iqbal', expected: 'PM kirim summary feedback via email maksimal 24 jam setelah demo final.', lastRun: '', evidenceUrl: '' }
  ],
  demoSessions: [
    { id: 'demo-001', project: 'Citcha Studio Client', stage: 'Demo 1 — Wireframe/Prototype', date: '', owner: 'Iqbal', clientAttendees: '', status: 'Planned', feedback: '', summarySent: 'No', recordingUrl: '', actionItems: '' }
  ],
  marketing: [
    { id: 'mkt-001', title: 'Behind the scenes: NEXA membangun Ops Center', pillar: 'Behind the scenes NEXA', channel: 'Instagram', owner: 'Yusuf', publishDate: '', status: 'Idea', approval: 'Need CEO/Mirza approval', notes: 'Content tidak boleh publish tanpa approval.' },
    { id: 'mkt-002', title: 'Edukasi UMKM: kenapa stok harus dicatat rapi', pillar: 'Edukasi UMKM', channel: 'LinkedIn', owner: 'Yusuf', publishDate: '', status: 'Draft', approval: 'Need CEO/Mirza approval', notes: 'Target UMKM F&B.' }
  ],
  weeklyReports: [
    { id: 'wr-001', member: 'Fauzan', week: '', done: '', next: '', blocker: '', needHelp: '', submittedAt: '' }
  ],
  meetings: [
    { id: 'meet-001', title: 'Meeting Rutin NEXA', date: '', type: 'Rutin', leader: 'Fauzan + Iqbal', attendees: 'Semua anggota', agenda: 'Update progress project, target bulan depan, isu, pengumuman CEO/PM.', notes: '', driveUploaded: 'No' }
  ],
  paySlips: [],
  announcements: [
    { id: 'ann-001', date: new Date().toISOString().slice(0, 10), author: 'Muhamad Fauzan', title: 'Selamat datang di Ops Center v3.2', body: 'Semua koordinasi project, absensi, dan slip gaji sekarang lewat sini. Pengumuman penting dari CEO muncul di panel ini.', pinned: true }
  ],
  decisions: [
    { id: 'dec-002', date: new Date().toISOString().slice(0, 10), title: 'Fee Yusuf disesuaikan menjadi 2% dari pool', type: 'Finance', owner: 'Fauzan', status: 'Active', notes: 'Baru 1 kali posting konten. Persentase naik lagi seiring konsistensi output. Sisa pool masuk kas NEXA.' },
    { id: 'dec-001', date: new Date().toISOString().slice(0, 10), title: 'Gunakan NEXA Ops Center sebagai dashboard internal', type: 'Operations', owner: 'Fauzan', status: 'Active', notes: 'v3.0 Supabase Edition: Postgres + Auth + Realtime, deploy ke ops.nexatechlabs.my.id.' }
  ],
  clientRisks: [
    { id: 'risk-001', client: 'Citcha Studio', type: 'A', level: 'Kuning', status: 'Monitoring', owner: 'Iqbal', evidence: '', action: 'Pastikan scope tertulis sebelum development.', notes: '' }
  ],
  credentials: [
    { id: 'cred-001', platform: 'Domain ops.nexatechlabs.my.id', owner: 'Fauzan', accessLevel: 'Critical', storedIn: 'Drive / Vault', rotationDue: '', status: 'Need setup', notes: 'Jangan simpan password/API key di aplikasi ini. Hanya catat lokasi vault.' }
  ],
  accessReviews: [
    { id: 'access-001', member: 'Fauzan', platform: 'Vercel / Domain / GitHub', access: 'Owner', lastReviewed: '', nextReview: '', status: 'Need Review', notes: 'Review akses minimal 3 bulan sekali.' }
  ],
  licenses: [
    { id: 'lic-001', project: 'NEXA Campus Ecosystem', packageName: 'react', license: 'MIT', decision: 'Aman', checkedBy: 'Rian', checkedAt: '', notes: 'Contoh. Tambahkan package utama yang dipakai project client.' }
  ],
  wellbeing: [
    { id: 'well-001', member: 'Rian', status: 'Normal', workload: 'Medium', academicPeriod: 'No', note: 'Pastikan deadline tidak bentrok UTS/UAS.', followUpBy: 'Fauzan' }
  ],
  warnings: [
    { id: 'warn-001', member: 'Template', level: 'Teguran 1', issuedBy: 'Iqbal', date: '', reason: 'Gunakan hanya jika perlu. Klarifikasi dulu sebelum dicatat resmi.', status: 'Draft', notes: '' }
  ],
  documents: [
    { id: 'doc-001', project: 'Citcha Studio Client', type: 'Drive Folder', title: 'Folder Project Drive', url: '', owner: 'Iqbal', status: 'Missing', notes: 'Wajib dibuat saat kickoff internal.' }
  ],
  postMortems: [
    { id: 'pm-001', project: 'Template Post-Mortem', date: '', rating: 0, revenue: 0, expense: 0, wentWell: '', wentWrong: '', lessons: '', nextOpportunity: '', status: 'Draft' }
  ],
  attendance: [
    { id: 'att-001', date: new Date().toISOString().slice(0, 10), member: 'Muhamad Fauzan', status: 'Hadir', checkIn: '09:00', checkOut: '', markedBy: 'System', note: 'Contoh data absensi. Hapus atau update sesuai real.' }
  ],
  auditLogs: [
    { id: 'log-001', at: new Date().toISOString(), actor: 'System', action: 'Seed data initialized', module: 'System', detail: 'NEXA Ops Center v3.0 Supabase Edition ready.' }
  ]
};
