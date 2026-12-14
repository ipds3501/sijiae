export const appData = {
  administrasi: [],
  teknis: [],
  sdm: [],
  kehumasan: [],
  pelayanan: [],
  inovasi: [],
  mr: [
    { year: 2024, nama: "Profil Risiko 2024", url: "#", ikon: "https://i.imgur.com/TLYK71d.png", desc: "Dokumen manajemen risiko 2024" }
  ],
  monitoring: [
    { team: "Tim Umum", nama: "Serapan Anggaran Tahunan", url: "#", ikon: "https://i.imgur.com/TLYK71d.png", desc: "Link Folder Drive DIPA." },
    { team: "Tim Umum", nama: "Kendaraan Dinas", url: "#", ikon: "https://i.imgur.com/TLYK71d.png", desc: "Jadwal dan maintenance mobil dinas." },
    { team: "Tim Humas", nama: "Analytics Website", url: "#", ikon: "https://i.imgur.com/yoELOpw.jpeg", desc: "Dashboard trafik pengunjung." },
    { team: "Tim Pojok Statistik", nama: "Daftar Hadir Pengunjung", url: "#", ikon: "https://i.imgur.com/PnqPjUo.png", desc: "Buku tamu layanan mahasiswa." },
    { team: "Tim Pengolahan dan Layanan Statistik", nama: "Progres Entri Kuesioner", url: "#", ikon: "https://i.imgur.com/TLYK71d.png", desc: "Rekap entri data dokumen." },
    { team: "Tim Distribusi", nama: "Harga Pasar Harian", url: "#", ikon: "https://i.imgur.com/1YDC6H2.png", desc: "Monitoring fluktuasi harga." },
  ]
};

export const getTeamColor = (teamName) => {
  const name = teamName.toLowerCase();
  if (name.includes('umum')) return '#3b82f6'; 
  if (name.includes('humas')) return '#ec4899'; 
  if (name.includes('pojok')) return '#8b5cf6'; 
  if (name.includes('pengolahan') || name.includes('layanan')) return '#f59e0b'; 
  if (name.includes('distribusi')) return '#10b981'; 
  if (name.includes('neraca')) return '#ef4444'; 
  return '#64748b'; 
};