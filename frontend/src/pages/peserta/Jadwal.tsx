import { useEffect, useState } from "react";
import { akunApi, pertemuanApi, pendaftaranApi, kelasApi, jadwalApi, pembayaranApi } from "../../lib/api";
import { formatDateTime } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";

const HARI_LABEL: Record<string, string> = {
  senin: "Senin", selasa: "Selasa", rabu: "Rabu", kamis: "Kamis", jumat: "Jumat", sabtu: "Sabtu", minggu: "Minggu",
};

function PilihJadwalPrivatPanel({ pendaftaran_id }: { pendaftaran_id: number }) {
  const { showToast } = useToast();
  const [bookingList, setBookingList] = useState<any[]>([]);
  const [tersedia, setTersedia] = useState<any[]>([]);
  const [statusBayar, setStatusBayar] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showPilih, setShowPilih] = useState(false);
  const [saving, setSaving] = useState<number | null>(null);
  const [batalLoading, setBatalLoading] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [b, t, s] = await Promise.all([
        jadwalApi.bookingAktifList(pendaftaran_id).catch(() => []),
        jadwalApi.jadwalTersedia().catch(() => []),
        pembayaranApi.statusPembayaran(pendaftaran_id).catch(() => null),
      ]);
      setBookingList(Array.isArray(b) ? b : []);
      setTersedia(Array.isArray(t) ? t : []);
      setStatusBayar(s);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, [pendaftaran_id]);

  const sudahLunas = !!statusBayar?.sudah_bayar_kursus;
  const idJadwalDipilih = new Set(bookingList.map((b) => b.jadwal?.id_jadwal));

  async function handlePilih(jadwal_id: number) {
    setSaving(jadwal_id);
    try {
      await jadwalApi.pilihJadwal({ pendaftaran_id, jadwal_id });
      showToast("Jadwal berhasil ditambahkan");
      load();
    } catch (e: any) {
      showToast(e.message || "Gagal memilih jadwal", "error");
    } finally {
      setSaving(null);
    }
  }

  async function handleBatalkan(jadwal_id: number) {
    if (!confirm("Batalkan jadwal instruktur ini?")) return;
    setBatalLoading(jadwal_id);
    try {
      await jadwalApi.batalkanJadwal(pendaftaran_id, jadwal_id);
      showToast("Jadwal berhasil dibatalkan");
      load();
    } catch (e: any) {
      showToast(e.message || "Gagal membatalkan jadwal", "error");
    } finally {
      setBatalLoading(null);
    }
  }

  if (loading) return null;

  return (
    <div className="card" style={{ marginBottom: "16px" }}>
      <div className="card-header">
        <span className="card-title">Jadwal Instruktur Privat</span>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowPilih(true)}
            disabled={!sudahLunas}
            title={!sudahLunas ? "Selesaikan pembayaran biaya kursus terlebih dahulu" : undefined}
          >
            {bookingList.length > 0 ? "+ Tambah Jadwal" : "Pilih Jadwal"}
          </button>
        </div>
      </div>

      {!sudahLunas && (
        <div style={{ padding: "12px 16px", margin: "0 16px 12px", fontSize: ".82rem", color: "#9a3412", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: "8px" }}>
          Selesaikan pembayaran biaya kursus privat dulu di halaman <strong>Pembayaran</strong> sebelum bisa memilih jadwal instruktur.
        </div>
      )}

      {bookingList.length > 0 ? (
        <div className="table-wrap" style={{ margin: "0 16px 12px", width: "auto" }}>
          <table>
            <thead>
              <tr><th>Instruktur</th><th>Hari</th><th>Jam</th><th></th></tr>
            </thead>
            <tbody>
              {bookingList.map((booking: any) => (
                <tr key={booking.id_booking}>
                  <td style={{ fontWeight: 500 }}>{booking.jadwal?.instruktur?.akun?.nama}</td>
                  <td>{HARI_LABEL[booking.jadwal?.hari] || booking.jadwal?.hari}</td>
                  <td>{booking.jadwal?.jam_mulai}–{booking.jadwal?.jam_selesai}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" disabled={batalLoading === booking.jadwal?.id_jadwal}
                      onClick={() => handleBatalkan(booking.jadwal?.id_jadwal)}>
                      {batalLoading === booking.jadwal?.id_jadwal ? "..." : "Batalkan"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ padding: "16px", fontSize: ".82rem", color: "var(--text3)" }}>
          Kamu belum memilih jadwal instruktur. Pilih salah satu instruktur & jadwal yang tersedia di bawah.
        </div>
      )}

      <p style={{ fontSize: ".76rem", color: "var(--text3)", margin: "0 16px 12px" }}>
        Kamu bisa memilih lebih dari satu jadwal instruktur sekaligus. Kalau jadwal yang kamu mau sudah penuh, hubungi admin melalui WA untuk penambahan kuota.
      </p>

      {showPilih && (
        <div className="modal-backdrop" onClick={() => setShowPilih(false)}>
          <div className="modal" style={{ maxWidth: "560px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Pilih Jadwal Instruktur</span>
              <button className="btn-icon" onClick={() => setShowPilih(false)}>✕</button>
            </div>
            <div className="modal-body">
              {tersedia.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">🗓️</div>
                  <div className="empty-text">Belum ada jadwal instruktur tersedia</div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Instruktur</th>
                        <th>Hari</th>
                        <th>Jam</th>
                        <th>Sisa Kuota</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {tersedia.map((j: any) => (
                        <tr key={j.id_jadwal}>
                          <td style={{ fontWeight: 500 }}>{j.instruktur?.akun?.nama}</td>
                          <td>{HARI_LABEL[j.hari] || j.hari}</td>
                          <td>{j.jam_mulai}–{j.jam_selesai}</td>
                          <td>
                            <span className={`badge ${j.sisa_kuota > 0 ? "badge-green" : "badge-red"}`}>{j.sisa_kuota} tersisa</span>
                          </td>
                          <td>
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={j.sisa_kuota <= 0 || saving === j.id_jadwal || idJadwalDipilih.has(j.id_jadwal)}
                              onClick={() => handlePilih(j.id_jadwal)}
                            >
                              {idJadwalDipilih.has(j.id_jadwal) ? "Dipilih" : saving === j.id_jadwal ? "..." : j.sisa_kuota <= 0 ? "Penuh" : "Pilih"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPilih(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PesertaJadwalPage() {
  const [pertemuanList, setPertemuanList] = useState<any[]>([]);
  const [program, setProgram] = useState<string>("");
  const [pendaftaranId, setPendaftaranId] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        if (prof?.peserta) {
          const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
          const list = Array.isArray(p) ? p : [];

          if (list.length > 0) {
            const pend = list.find((x: any) => x.status === "aktif") || list[0];
            setProgram(pend.program ?? "");
            setPendaftaranId(pend.id_pendaftaran ?? 0);

            if (pend.program === "ppkt") {
              const kelass = await kelasApi.findAll("ppkt");
              const arr = await Promise.all(kelass.map((m: any) => pertemuanApi.getPertemuanPPKT(m.id_kelas)));
              const flat = arr.flat().filter(Boolean);
              flat.sort((a: any, b: any) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());
              setPertemuanList(flat);
            } else {
              const data = await pertemuanApi.getPertemuanPrivat(pend.id_pendaftaran);
              const arr = Array.isArray(data) ? data : [];
              arr.sort((a: any, b: any) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());
              setPertemuanList(arr);
            }
          }
        }
      } catch {
        setPertemuanList([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );

  const now = new Date().getTime();

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jadwal Pertemuan</h1>
          <p className="page-sub">Lihat jadwal dan riwayat pertemuan</p>
        </div>
      </div>

      {program === "privat" && pendaftaranId > 0 && <PilihJadwalPrivatPanel pendaftaran_id={pendaftaranId} />}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Daftar Pertemuan</span>
          {program && <span className={`badge ${program === "ppkt" ? "badge-blue" : "badge-purple"}`}>{program.toUpperCase()}</span>}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ke-</th>
                <th>Mata Kuliah</th>
                <th>Tanggal</th>
                <th>Instruktur</th>
              </tr>
            </thead>
            <tbody>
              {pertemuanList.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>
                    Belum ada pertemuan
                  </td>
                </tr>
              ) : (pertemuanList.map((pt: any) => {
                  const isPast = new Date(pt.tanggal).getTime() < now;
                  return (
                  <tr key={pt.id_pertemuan} style={{ opacity: isPast ? 0.6 : 1 }}>
                    <td>
                      <span className={`badge ${program === "ppkt" ? "badge-blue" : "badge-purple"}`}>{isPast ? '✓' : 'Ke-'}{pt.pertemuan_ke}</span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{pt.kelas?.nama}</td>
                    <td style={{ fontSize: ".82rem", fontWeight: isPast ? 400 : 700, color: isPast ? "inherit" : "var(--blue)" }}>{formatDateTime(pt.tanggal)}</td>
                    <td style={{ fontSize: ".82rem", color: "var(--text2)" }}>{pt.instruktur?.akun?.nama || "—"}</td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}