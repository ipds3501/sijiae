export default function MenuGrid({ onOpenCategory }) {
  const menus = [
    { id: 'administrasi', title: 'Administrasi', icon: 'fa-file-signature', className: 'card-adm', file: 'administrasi.js' },
    { id: 'teknis', title: 'Teknis & Evaluasi', icon: 'fa-microchip', className: 'card-tek', file: 'teknis.js' },
    { id: 'sdm', title: 'SDM', icon: 'fa-user-check', className: 'card-sdm', file: 'sdm.js' },
    { id: 'kehumasan', title: 'Kehumasan', icon: 'fa-bullhorn', className: 'card-hum', file: 'kehumasan.js' },
    { id: 'pelayanan', title: 'Pelayanan Statistik', icon: 'fa-chart-pie', className: 'card-pel', file: 'pelayanan.js' },
    { id: 'inovasi', title: 'Inovasi', icon: 'fa-rocket', className: 'card-ino', file: 'inovasi.js' },
    { id: 'monitoring', title: 'Monitoring', icon: 'fa-desktop', className: 'card-mon', file: 'monitoring.js' },
    { id: 'mr', title: 'Manajemen Risiko', icon: 'fa-shield-alt', className: 'card-mr', file: 'mr.js' },
  ];

  return (
    <div className="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-4 justify-content-center">
      {menus.map((menu) => (
        <div key={menu.id} className="col category-item">
          <button 
            className={`menu-card w-100 border-0 ${menu.className}`}
            onClick={() => onOpenCategory(menu.title, menu.id, menu.file)}
          >
            <div className="icon-box"><i className={`fas ${menu.icon}`}></i></div>
            <div className="card-title">{menu.title}</div>
          </button>
        </div>
      ))}
    </div>
  );
}