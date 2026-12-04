import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import hero2 from '../assets/belajar (3).jpeg';
import hero3 from '../assets/belajar (2).jpeg';
import hero4 from '../assets/belajar.jpeg';
import gedung from '../assets/tempat.jpeg';

import galeri1 from '../assets/bareng.jpeg';
import galeri2 from '../assets/bareng (1).jpeg';
import galeri3 from '../assets/bareng (2).jpeg';
import galeri4 from '../assets/bareng (3).jpeg';
import galeri5 from '../assets/bareng (4).jpeg';

import logoPalapa from '../assets/logoPalapa.png';
import strukturOrganisasi from '../assets/struktur-organisasi.png';

/* ------------------------------------------------------------------
   FOTO: file berada di folder src/assets/.
   Nama file harus sesuai dengan file yang ada di folder tersebut.
------------------------------------------------------------------- */
const FOTO = {
  hero2,
  hero3,
  hero4,
  gedung,
  galeri: [
    { src: galeri1, cap: 'Praktik di laboratorium komputer' },
    { src: galeri2, cap: 'Kelas desain grafis' },
    { src: galeri3, cap: 'Ujian sertifikasi' },
    { src: galeri4, cap: 'Kegiatan peserta' },
    { src: galeri5, cap: 'Kelas akuntansi komputer' },
    { src: galeri1, cap: 'Kunjungan industri' },
  ],
}

const KONTAK = {
  alamat: 'Jl. M. Yamin No 56 A, Malana Batusangkar, Kab Tanah Datar, Sumatera Barat',
  telepon: '0821-7070-5823',
  email: 'lpkpalapacomputer@gmail.com',
  jam: 'Senin – Sabtu, 08.00 – 17.00 WIB',
};

const PROGRAMS = [
  { kode: 'PPKT', nama: 'Pendidikan & Pelatihan Komputer Terpadu', desk: 'Kelas reguler dengan jadwal tetap, absensi, dan sertifikat resmi setelah seluruh mata kuliah selesai.', durasi: '6 bulan', pertemuan: '24 pertemuan', warna: '#2563EB', bg: '#EFF6FF' },
  { kode: 'PRIVAT', nama: 'Kursus Privat', desk: 'Belajar satu-satu dengan instruktur pada jadwal yang kamu tentukan sendiri.', durasi: 'Fleksibel', pertemuan: '24 pertemuan', warna: '#7C3AED', bg: '#F5F3FF' },
];

const MATERI = [
  'Microsoft Office (Word, Excel, PowerPoint)',
  'Desain Grafis (CorelDRAW, Photoshop)',
  'Akuntansi Komputer',
  'Bahasa Inggris',
  'Internet & Teknologi Informasi',
  'Administrasi Perkantoran',
];

const MISI = [
  'Menyelenggarakan pelatihan komputer yang sesuai kebutuhan dunia kerja.',
  'Menyediakan instruktur berpengalaman dan fasilitas praktik yang memadai.',
  'Memberikan sertifikat kompetensi yang diakui.',
  'Mempermudah layanan lewat sistem pendaftaran dan pembelajaran online.',
];

const NILAI = [
  { judul: 'Terstruktur', desk: 'Kurikulum, jadwal, dan penilaian tercatat rapi di sistem.' },
  { judul: 'Praktik langsung', desk: 'Setiap pertemuan diisi latihan di komputer, bukan hanya teori.' },
  { judul: 'Bersertifikat', desk: 'Peserta yang lulus menerima sertifikat resmi lembaga.' },
];

/* Ubah nama & jabatan sesuai kondisi sebenarnya */

const LANGKAH = [
  { num: '1', judul: 'Isi formulir', desk: 'Daftar online. Cukup isi nama, NIK, dan no. HP.' },
  { num: '2', judul: 'Bayar', desk: 'Bayar sesuai tarif, lalu unggah bukti dari halaman status.' },
  { num: '3', judul: 'Akun aktif', desk: 'Admin memverifikasi pembayaran, lalu akun langsung aktif.' },
  { num: '4', judul: 'Mulai belajar', desk: 'Login untuk melihat jadwal, absensi, nilai, dan sertifikat.' },
];

const NAV = [
  ['Profil', '#profil'],
  ['Program', '#program'],
  ['Struktur', '#struktur'],
  ['Galeri', '#galeri'],
  ['Daftar', '#alur'],
  ['Kontak', '#kontak'],
];

/* Foto dengan fallback jika file belum tersedia */
function Foto({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [gagal, setGagal] = useState(false);
  return (
    <div className={`foto ${className}`} role="img" aria-label={alt}>
      {!gagal && <img src={src} alt="" loading="lazy" onError={() => setGagal(true)} />}
      {gagal && <span className="foto-kosong">{alt}</span>}
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="lp">
      {/* ================= NAVBAR ================= */}
      <header className={`nav ${scrolled || menu ? 'nav-solid' : ''}`}>
        <a href="#top" className="brand">
          <img src={logoPalapa} alt="Logo LPK Palapa Computer" className="logo-img" />
          <span>
            <b>LPK Palapa Computer</b>
            <small>Lembaga Kursus & Pelatihan</small>
          </span>
        </a>
        <nav className={`links ${menu ? 'open' : ''}`}>
          {NAV.map(([t, h]) => (
            <a key={h} href={h} onClick={() => setMenu(false)}>{t}</a>
          ))}
        </nav>
        <div className="nav-cta">
          <button className="btn ghost" onClick={() => navigate('/login')}>Masuk</button>
          <button className="btn primary" onClick={() => navigate('/daftar')}>Daftar</button>
          <button className="burger" aria-label="Menu" onClick={() => setMenu(m => !m)}>☰</button>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section id="top" className="hero">
        <div className="hero-in">
          <div className="hero-text">
            <span className="pill"><i className="dot" /> Pendaftaran online dibuka</span>
            <h1>Lembaga kursus komputer yang membekali kamu siap kerja</h1>
            <p>
              LKP Palapa Computer menyelenggarakan pelatihan komputer bersertifikat dengan instruktur
              berpengalaman. Daftar, bayar, dan belajar dalam satu sistem.
            </p>
            <div className="row">
              <button className="btn primary lg" onClick={() => navigate('/daftar')}>Daftar sekarang</button>
              <button className="btn outline lg" onClick={() => navigate('/cek-status')}>Cek status pendaftaran</button>
            </div>
            <dl className="stats">
              {[['500+', 'Alumni'], ['2', 'Program'], ['6+', 'Instruktur'], ['100%', 'Bersertifikat']].map(([a, l]) => (
                <div key={l}><dt>{a}</dt><dd>{l}</dd></div>
              ))}
            </dl>
          </div>

          <div className="collage">
            <Foto src={FOTO.hero2} alt="Suasana kelas" className="c1" />
            <Foto src={FOTO.hero2} alt="Laboratorium komputer" className="c2" />
            <Foto src={FOTO.hero3} alt="Instruktur mengajar" className="c3" />
            <Foto src={FOTO.hero4} alt=" peserta" className="c4" />
          </div>
        </div>
      </section>

      {/* ================= PROFIL ================= */}
      <section id="profil" className="sec light">
        <div className="wrap two">
          <Foto src={FOTO.gedung} alt="Gedung LKP Palapa Computer" className="gedung" />
          <div>
            <h2>Tentang LKP Palapa Computer</h2>
            <p className="lead">
              Kami adalah lembaga kursus dan pelatihan (LKP) yang berfokus pada keterampilan komputer
              untuk pelajar, mahasiswa, pencari kerja, dan pegawai. (Sesuaikan dengan tahun berdiri,
              izin operasional, dan akreditasi lembaga.)
            </p>
            <div className="vm">
              <div>
                <h3>Visi</h3>
                <p>Menjadi lembaga pelatihan komputer terpercaya yang menghasilkan lulusan siap kerja dan siap berwirausaha.</p>
              </div>
              <div>
                <h3>Misi</h3>
                <ul>{MISI.map(m => <li key={m}>{m}</li>)}</ul>
              </div>
            </div>
          </div>
        </div>

        <div className="wrap nilai">
          {NILAI.map(n => (
            <div key={n.judul} className="card">
              <h3>{n.judul}</h3>
              <p>{n.desk}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= PROGRAM & MATERI ================= */}
      <section id="program" className="sec">
        <div className="wrap">
          <h2 className="center">Layanan pendidikan kami</h2>
          <p className="sub center">Dua jalur belajar dengan materi yang sama. Pilih yang sesuai dengan waktumu.</p>
          <div className="grid2">
            {PROGRAMS.map(p => (
              <article key={p.kode} className="card prog">
                <span className="tag" style={{ background: p.bg, color: p.warna }}>{p.kode}</span>
                <h3>{p.nama}</h3>
                <p>{p.desk}</p>
                <div className="meta">
                  <div><small>Durasi</small><b>{p.durasi}</b></div>
                  <div><small>Pertemuan</small><b>{p.pertemuan}</b></div>
                </div>
              </article>
            ))}
          </div>

          <div className="materi">
            <h3>Materi yang dipelajari</h3>
            <ul>{MATERI.map(m => <li key={m}>{m}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* ================= STRUKTUR ORGANISASI ================= */}
      <section id="struktur" className="sec light">
  <div className="wrap">
    <h2 className="center">Struktur Organisasi</h2>
    <p className="sub center">
      Struktur organisasi LPK Palapa Computer.
    </p>

    <div className="org-image-wrap">
      <img
        src={strukturOrganisasi}
        alt="Struktur Organisasi LPK Palapa Computer"
        className="org-image"
      />
    </div>
  </div>
</section>

      {/* ================= GALERI ================= */}
      <section id="galeri" className="sec">
        <div className="wrap">
          <h2 className="center">Galeri kegiatan</h2>
          <p className="sub center">Sekilas suasana belajar di LKP Palapa Computer.</p>
          <div className="galeri">
            {FOTO.galeri.map((g, i) => (
              <figure key={g.src} className={i === 0 ? 'wide' : ''}>
                <Foto src={g.src} alt={g.cap} />
                <figcaption>{g.cap}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ALUR DAFTAR ================= */}
      <section id="alur" className="sec light">
        <div className="wrap">
          <h2 className="center">Cara mendaftar</h2>
          <p className="sub center">Empat langkah, semuanya online.</p>
          <ol className="steps">
            {LANGKAH.map(s => (
              <li key={s.num}>
                <span className="num">{s.num}</span>
                <b>{s.judul}</b>
                <p>{s.desk}</p>
              </li>
            ))}
          </ol>
          <div className="row center-row">
            <button className="btn primary lg" onClick={() => navigate('/daftar')}>Isi formulir pendaftaran</button>
            <button className="btn outline-dark lg" onClick={() => navigate('/login')}>Sudah punya akun</button>
          </div>
        </div>
      </section>

      {/* ================= KONTAK ================= */}
      <section id="kontak" className="sec dark">
        <div className="wrap two">
          <div>
            <h2>Hubungi kami</h2>
            <p className="lead">
              Ada pertanyaan tentang program atau biaya? Datang langsung atau hubungi kami.
            </p>
            <dl className="kontak">
              <div><dt>Alamat</dt><dd>{KONTAK.alamat}</dd></div>
              <div><dt>Telepon / WhatsApp</dt><dd>{KONTAK.telepon}</dd></div>
              <div><dt>Email</dt><dd>{KONTAK.email}</dd></div>
              <div><dt>Jam layanan</dt><dd>{KONTAK.jam}</dd></div>
            </dl>
          </div>
          <div className="peta">
            {/* Ganti src dengan link embed Google Maps lokasi lembaga */}
            <iframe
              title="Lokasi LKP Palapa Computer"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d5128.00212898063!2d100.59462175391266!3d-0.4620816525175416!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2fd52d6bbc71742f%3A0xf536e82585964e11!2sPalapa%20Computer%20-%20Kursus%20%26%20Pelatihan%20Komputer!5e1!3m2!1sen!2sid!4v1791184550355!5m2!1sen!2sid"
              width="600"
              height="450"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="foot">
        <div>
          <b>LKP Palapa Computer</b>
          <small>Lembaga Kursus dan Pelatihan</small>
        </div>
        <div className="foot-links">
          <a href="#profil">Profil</a>
          <a href="#program">Program</a>
          <button onClick={() => navigate('/daftar')}>Pendaftaran</button>
          <button onClick={() => navigate('/cek-status')}>Cek status</button>
          <button onClick={() => navigate('/login')}>Login</button>
        </div>
        <small className="copy">© {new Date().getFullYear()} LKP Palapa Computer. Hak cipta dilindungi.</small>
      </footer>

      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.lp{font-family:'DM Sans',sans-serif;color:#1E293B;overflow-x:hidden;scroll-behavior:smooth}
.lp *{box-sizing:border-box}
.lp h1,.lp h2,.lp h3{font-family:'Fraunces',serif;margin:0}
.lp a{color:inherit;text-decoration:none}
.lp :focus-visible{outline:2px solid #60A5FA;outline-offset:2px}
html{scroll-behavior:smooth}
section[id]{scroll-margin-top:64px}

.logo-img {
  width: 48px;
  height: 48px;
  object-fit: contain;
  flex-shrink: 0;
}

.org-image-wrap {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 30px;
}

.org-image {
  width: 100%;
  max-width: 1000px;
  height: auto;
  display: block;
  object-fit: contain;
  border-radius: 16px;
}

/* nav */
.nav{position:fixed;inset:0 0 auto 0;z-index:100;height:64px;padding:0 5vw;display:flex;align-items:center;justify-content:space-between;gap:16px;color:#1C2B3A;background:#fff;border-bottom:1px solid #E2E8F0;transition:box-shadow .25s}
.nav-solid{box-shadow:0 2px 12px rgba(15,23,42,.06)}
.brand{display:flex;align-items:center;gap:10px}
.logo{width:36px;height:36px;border-radius:8px;background:#1D4ED8;color:#fff;display:grid;place-items:center;font-family:'Fraunces',serif;font-weight:700}
.brand b{display:block;font-family:'Fraunces',serif;font-size:.95rem;line-height:1.1}
.brand small{font-size:.68rem;color:#64748B}
.links{display:flex;gap:22px;font-size:.86rem}
.links a{color:#475569;font-weight:500}
.links a:hover{color:#1D4ED8}
.nav-cta{display:flex;gap:8px;align-items:center}
.burger{display:none;background:none;border:0;color:#1C2B3A;font-size:1.4rem;cursor:pointer}

/* buttons */
.btn{border-radius:8px;border:1px solid transparent;cursor:pointer;font:600 .84rem 'DM Sans',sans-serif;padding:8px 18px;transition:opacity .15s,background .15s}
.btn.lg{padding:13px 26px;font-size:.92rem}
.btn.primary{background:#1D4ED8;color:#fff}
.btn.primary:hover{background:#1E40AF}
.btn.ghost{background:#fff;color:#1D4ED8;border-color:#BFDBFE}
.btn.ghost:hover{background:#EFF6FF}
.btn.outline{background:#fff;color:#1C2B3A;border-color:#CBD5E1}
.btn.outline:hover{background:#F1F5F9}
.btn.outline-dark{background:#fff;color:#1C2B3A;border-color:#CBD5E1}
.row{display:flex;gap:12px;flex-wrap:wrap}
.center-row{justify-content:center;margin-top:36px}

/* hero */
.hero{background:linear-gradient(180deg,#F5F9FF 0%,#fff 100%);color:#1C2B3A;padding:112px 5vw 72px}
.hero-in{max-width:1120px;margin:0 auto;display:grid;grid-template-columns:1.05fr 1fr;gap:48px;align-items:center}
.pill{display:inline-flex;align-items:center;gap:8px;padding:5px 14px;border-radius:20px;background:#EFF6FF;border:1px solid #BFDBFE;font-size:.78rem;color:#1D4ED8;font-weight:500;margin-bottom:22px}
.dot{width:6px;height:6px;border-radius:50%;background:#2563EB;animation:pulse 2s infinite}
.hero h1{font-size:clamp(2rem,4.2vw,3.1rem);line-height:1.18;letter-spacing:-.015em;margin-bottom:18px;color:#0F2A47}
.hero p{color:#475569;line-height:1.75;max-width:520px;margin:0 0 28px}
.stats{display:flex;gap:clamp(20px,4vw,44px);flex-wrap:wrap;margin:38px 0 0;padding-top:24px;border-top:1px solid #E2E8F0}
.stats dt{font-family:'Fraunces',serif;font-size:1.6rem;font-weight:700;color:#1D4ED8}
.stats dd{margin:2px 0 0;font-size:.78rem;color:#64748B}

/* collage */
.collage{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:180px 150px 150px;gap:12px}
.collage .c1{grid-row:1/3}
.collage .c2{grid-row:1/2}
.collage .c3{grid-row:2/4}
.collage .c4{grid-row:3/4;grid-column:1}
.foto{position:relative;overflow:hidden;border-radius:14px;background:linear-gradient(135deg,#DBEAFE,#EFF6FF);border:1px solid #DBEAFE;min-height:120px;box-shadow:0 6px 20px rgba(15,23,42,.08)}
.foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.foto-kosong{position:absolute;inset:0;display:grid;place-items:center;padding:12px;text-align:center;font-size:.76rem;color:#64748B}

/* sections */
.sec{padding:clamp(56px,8vw,92px) 5vw;background:#fff}
.sec.light{background:#F4F6F9}
.sec.dark{background:#EFF6FF;color:#1E293B}
.wrap{max-width:1040px;margin:0 auto}
.wrap.two{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center}
.lp h2{font-size:clamp(1.5rem,2.8vw,2.1rem);color:#1C2B3A;margin-bottom:12px;line-height:1.25}
.center{text-align:center}
.sub{color:#64748B;max-width:520px;margin:0 auto 40px;line-height:1.65}
.lead{color:#475569;line-height:1.75;margin:0 0 24px}
.card{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:24px}
.card h3{font-size:1.02rem;margin-bottom:8px;color:#1E293B}
.card p{margin:0;font-size:.86rem;color:#475569;line-height:1.65}

/* profil */
.gedung{aspect-ratio:4/3}
.vm h3{font-size:1rem;margin-bottom:6px;color:#1C2B3A}
.vm p,.vm li{font-size:.88rem;color:#475569;line-height:1.7}
.vm ul{margin:0;padding-left:18px}
.vm>div+div{margin-top:18px}
.nilai{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:48px}

/* program */
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}
.prog h3{font-size:1.08rem;line-height:1.35;margin:10px 0}
.prog p{margin-bottom:18px}
.tag{display:inline-block;font-size:.72rem;font-weight:700;padding:2px 10px;border-radius:20px}
.meta{display:flex;gap:28px;padding-top:16px;border-top:1px solid #F1F5F9}
.meta small{display:block;font-size:.72rem;color:#94A3B8}
.meta b{font-size:.88rem}
.materi{margin-top:36px;padding:28px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0}
.materi h3{font-size:1.05rem;margin-bottom:14px}
.materi ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px 24px}
.materi li{font-size:.88rem;padding-left:20px;position:relative}
.materi li:before{content:'';position:absolute;left:0;top:.5em;width:8px;height:8px;border-radius:2px;background:#2563EB}

/* struktur */
.org{display:flex;flex-direction:column;align-items:center}
.org-node{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:18px 20px;text-align:center;min-width:200px;display:flex;flex-direction:column;align-items:center;gap:2px}
.org-node.top{border-color:#1C2B3A;border-width:2px}
.org-node b{font-size:.92rem}
.org-node small{color:#2563EB;font-weight:600;font-size:.76rem}
.org-node p{margin:6px 0 0;font-size:.78rem;color:#64748B;max-width:190px}
.avatar{width:52px;height:52px;border-radius:50%;background:#1C2B3A;color:#fff;display:grid;place-items:center;font-family:'Fraunces',serif;font-size:1.2rem;margin-bottom:8px}
.org-line{width:2px;height:28px;background:#CBD5E1}
.org-row{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.org-inst{text-align:center}
.org-inst h3{font-size:1rem;margin-bottom:12px}
.org-inst ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.org-inst li{padding:7px 16px;border-radius:20px;background:#fff;border:1px solid #CBD5E1;font-size:.82rem}

/* galeri */
.galeri{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:190px;gap:12px}
.galeri figure{margin:0;position:relative;border-radius:14px;overflow:hidden}
.galeri figure.wide{grid-column:span 2;grid-row:span 2}
.galeri .foto{position:absolute;inset:0;border-radius:0}
.galeri figcaption{position:absolute;left:0;right:0;bottom:0;padding:24px 14px 10px;font-size:.78rem;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.65))}

/* langkah */
.steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
.steps li{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:22px}
.steps b{display:block;margin:12px 0 4px}
.steps p{margin:0;font-size:.82rem;color:#64748B;line-height:1.6}
.num{width:34px;height:34px;border-radius:50%;background:#2563EB;color:#fff;display:grid;place-items:center;font-weight:700}

/* kontak */
.kontak{margin:0;display:grid;gap:16px}
.kontak dt{font-size:.78rem;color:#64748B;margin-bottom:2px}
.kontak dd{margin:0;font-size:.94rem}
.peta{border-radius:14px;overflow:hidden;min-height:300px;background:#DBEAFE;border:1px solid #BFDBFE}
.peta iframe{width:100%;height:100%;min-height:300px;border:0}

/* footer */
.foot{background:#fff;color:#1C2B3A;border-top:1px solid #E2E8F0;padding:28px 5vw;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px}
.foot b{display:block;font-family:'Fraunces',serif}
.foot small{color:#64748B;font-size:.76rem}
.foot-links{display:flex;gap:18px;flex-wrap:wrap}
.foot-links a,.foot-links button{background:none;border:0;color:#475569;font:.82rem 'DM Sans',sans-serif;cursor:pointer;padding:0}
.foot-links a:hover,.foot-links button:hover{color:#1D4ED8}
.copy{width:100%;padding-top:14px;border-top:1px solid #F1F5F9}

@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.dot{animation:none}html{scroll-behavior:auto}}

/* responsive */
@media (max-width:900px){
  .hero-in,.wrap.two{grid-template-columns:1fr}
  .links{display:none;position:absolute;top:64px;left:0;right:0;background:#fff;border-bottom:1px solid #E2E8F0;flex-direction:column;padding:16px 5vw;gap:14px}
  .links.open{display:flex}
  .burger{display:block}
  .nav-cta .btn.ghost{display:none}
}
@media (max-width:600px){
  .collage{grid-template-rows:140px 120px 120px}
  .galeri{grid-template-columns:1fr 1fr;grid-auto-rows:150px}
  .galeri figure.wide{grid-column:span 2;grid-row:span 1}
}
`;