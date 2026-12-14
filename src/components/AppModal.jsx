import { useState, useMemo } from 'react';
import { getTeamColor } from '../data/appData';

export default function AppModal({ category, onClose }) {
  const [localSearch, setLocalSearch] = useState('');
  const [mrYear, setMrYear] = useState(2024);

  const filteredData = useMemo(() => {
    let data = category.data || [];
    if (category.title === "Manajemen Risiko") {
      data = data.filter(item => item.year === mrYear);
    }
    if (localSearch) {
      data = data.filter(item => 
        item.nama.toLowerCase().includes(localSearch.toLowerCase()) || 
        (item.desc && item.desc.toLowerCase().includes(localSearch.toLowerCase()))
      );
    }
    return data;
  }, [category, localSearch, mrYear]);

  const groupedMonitoringData = useMemo(() => {
    if (category.title !== "Monitoring") return null;
    return filteredData.reduce((acc, item) => {
      const teamName = item.team || 'Tim Lainnya';
      if (!acc[teamName]) acc[teamName] = [];
      acc[teamName].push(item);
      return acc;
    }, {});
  }, [filteredData, category.title]);

  return (
    <>
      <div className="modal-backdrop fade show" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}></div>
      <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1055 }}>
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content modal-content-glass shadow-lg">
            
            <div className="modal-header border-0 p-5 pb-0 flex-column align-items-start">
              <div className="d-flex justify-content-between align-items-center w-100 mb-3">
                <h2 className="modal-title h3 fw-bolder" style={{ letterSpacing: '-1px' }}>{category.title}</h2>
                <button type="button" className="btn-close" onClick={onClose}></button>
              </div>

              {!category.title.includes("Pencarian") && category.title !== "Manajemen Risiko" && (
                <div className="position-relative w-100">
                  <i className="fas fa-search position-absolute" style={{ left: '18px', top: '18px', color: '#94a3b8' }}></i>
                  <input 
                    type="text" 
                    className="form-control modal-search-input" 
                    placeholder="Cari aplikasi dalam kategori ini..." 
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                  />
                </div>
              )}

              {category.title === "Manajemen Risiko" && (
                <div className="w-100 mt-3">
                  <div className="d-flex gap-2">
                    <button className={`btn btn-filter-year ${mrYear === 2024 ? 'active-year' : ''}`} onClick={() => setMrYear(2024)}>Tahun 2024</button>
                    <button className={`btn btn-filter-year ${mrYear === 2025 ? 'active-year' : ''}`} onClick={() => setMrYear(2025)}>Tahun 2025</button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-body p-5 pt-4">
              {filteredData.length === 0 ? (
                <div className="text-center p-5 opacity-50 fw-bold">Tautan tidak ditemukan / Belum Tersedia.</div>
              ) : category.title === "Monitoring" ? (
                <div className="row row-cols-1 g-4">
                  {Object.entries(groupedMonitoringData).map(([team, items]) => (
                    <div key={team} className="col w-100 team-group-box">
                      <h4 className="team-header" style={{ color: getTeamColor(team) }}>
                        <i className="fas fa-users-rectangle me-2 opacity-75"></i> {team}
                      </h4>
                      <div className="team-sub-container">
                        {items.map((item, idx) => (
                          <a key={idx} href={item.url || '#'} target="_blank" rel="noreferrer" className="mon-sub-btn" style={{ '--team-color': getTeamColor(team) }}>
                            <img src={item.ikon || 'https://i.imgur.com/TLYK71d.png'} alt="icon" />
                            <div>
                              <div className="mon-sub-title">{item.nama}</div>
                              <small className="text-muted" style={{ fontSize: '0.75rem' }}>{item.desc}</small>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                  {filteredData.map((item, idx) => (
                    <div key={idx} className="col">
                      <a href={item.url || '#'} target="_blank" rel="noreferrer" className="app-item-box">
                        <div className="flex-shrink-0">
                          <img src={item.ikon || 'https://i.imgur.com/TLYK71d.png'} style={{ width: '50px', height: '50px', objectFit: 'contain' }} alt="Icon" />
                        </div>
                        <div className="app-info">
                          <div className="fw-bold text-dark" style={{ fontSize: '1.05rem' }}>{item.nama}</div>
                          <div className="text-muted small" style={{ lineHeight: '1.2' }}>{item.desc}</div>
                        </div>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer border-0 p-4 justify-content-between bg-light bg-opacity-50">
              {category.githubFile && (
                <a href={`https://github.com/ipds3501/ipds3501.github.io/blob/master/${category.githubFile}`} target="_blank" rel="noreferrer" className="btn btn-primary rounded-pill px-4">
                  <i className="fas fa-plus-circle me-2"></i> Kelola Tautan
                </a>
              )}
              <button type="button" className="btn btn-light rounded-pill px-4 fw-bold ms-auto" onClick={onClose}>Tutup</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}