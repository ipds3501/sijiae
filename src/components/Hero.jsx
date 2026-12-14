export default function Hero() {
  return (
    <div className="hero-wrapper">
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      <div className="container hero-content">
        <div className="row align-items-center">
          <div className="col-lg-6 hero-text-side">
            <h1>SIJI AE</h1>
            <div className="hero-desc-container">
              <p>
                <strong>Siji-AE</strong> merupakan Sistem Informasi yang berisi kumpulan sistem informasi
                dan aplikasi yang digunakan oleh BPS Kabupaten Pacitan untuk mempermudah dalam melakukan
                tugas dan tanggung jawab sebagai <strong>"Penyedia Data Statistik Berkualitas untuk
                  Indonesia Maju"</strong>.
              </p>
            </div>
          </div>
          <div className="col-lg-6 hero-image-side d-none d-lg-flex">
            <div className="office-frame">
              <img 
                src="https://lh3.googleusercontent.com/d/1PhgCWKkg6bSLu68Tox1uX03A9DnfRffL"
                alt="Kantor BPS Pacitan" 
                className="office-img" 
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}