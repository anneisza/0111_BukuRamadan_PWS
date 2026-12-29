const fs = require("fs");
const path = require("path");
const { Op } = require("sequelize");
const db = require("../models");

const User = db.User || db.user;
const Puasa = db.Puasa || db.puasa;
const Salat = db.Salat || db.salat;
const Ceramah = db.Ceramah || db.ceramah;
const Tilawah = db.Tilawah || db.tilawah;
const Amalan = db.Amalan || db.amalan;
const LaporanRamadan = db.LaporanRamadan || db.laporan_ramadan;

const escapeHtml = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatTanggalID = (tanggalStr) => {
  if (!tanggalStr) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${tanggalStr}T00:00:00+07:00`));
};

const getTodayWIB = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );

const getBaseUrl = (req) => `${req.protocol}://${req.get("host")}`;

const toPublicUrl = (req, relPath) =>
  relPath ? `${getBaseUrl(req)}${relPath}` : null;

const hapusFileLama = (fotoPath) => {
  if (!fotoPath) return;
  try {
    const relativePath = fotoPath.replace(/^\/+/, '');
    const fullPath = path.join(__dirname, '..', relativePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (_) {
  }
};


const getRekapLaporan = async (req, res, next) => {
  try {
    const today = getTodayWIB();
    const tahun = Number(req.query.tahun || today.slice(0, 4));
    const awalTahun = `${tahun}-01-01`;
    const akhirTahun = `${tahun}-12-31`;
    const id_user = req.user.id_user;

    const [user, puasaList, ceramahList, tilawahList, amalanList, laporan] =
      await Promise.all([
        User.findByPk(id_user, {
          attributes: ["id_user", "nama", "username", "email", "role"],
        }),
        Puasa.findAll({
          where: {
            id_user,
            tanggal: { [Op.between]: [awalTahun, akhirTahun] },
          },
          order: [["tanggal", "DESC"]],
        }),
        Ceramah.findAll({
          where: {
            id_user,
            tanggal: { [Op.between]: [awalTahun, akhirTahun] },
          },
          order: [
            ["tanggal", "DESC"],
            ["id_ceramah", "DESC"],
          ],
        }),
        Tilawah.findAll({
          where: {
            id_user,
            tanggal: { [Op.between]: [awalTahun, akhirTahun] },
          },
          order: [
            ["tanggal", "DESC"],
            ["id_tilawah", "DESC"],
          ],
        }),
        Amalan.findAll({
          where: {
            id_user,
            tanggal: { [Op.between]: [awalTahun, akhirTahun] },
          },
          order: [
            ["tanggal", "DESC"],
            ["id_amalan", "DESC"],
          ],
        }),
        LaporanRamadan.findOne({ where: { id_user, tahun_ramadan: tahun } }),
      ]);

    const puasaDenganSalat = await Promise.all(
      puasaList.map(async (p) => {
        const salat = await Salat.findAll({
          where: { id_puasa: p.id_puasa },
          order: [["id_salat", "ASC"]],
        });
        return { ...p.toJSON(), salat };
      }),
    );

    const semuaSalat = puasaDenganSalat.flatMap((p) => p.salat);
    const hariPuasa = puasaDenganSalat.filter(
      (p) => p.status_puasa === true,
    ).length;
    const salatBerjamaah = semuaSalat.filter(
      (s) =>
        s.terlaksana === true &&
        (s.cara_pelaksanaan || "").toLowerCase().includes("jamaah"),
    ).length;
    const salatSunah = semuaSalat.filter(
      (s) => s.terlaksana === true && s.jenis_salat !== "wajib",
    ).length;

    const hariIniPuasa =
      puasaDenganSalat.find((p) => p.tanggal === today) || null;
    const hariIniSalat = hariIniPuasa ? hariIniPuasa.salat : [];
    const hariIniJamaahWajib = hariIniSalat.filter(
      (s) =>
        s.jenis_salat === "wajib" &&
        s.terlaksana === true &&
        (s.cara_pelaksanaan || "").toLowerCase().includes("jamaah"),
    ).length;
    const hariIniTarawih = hariIniSalat.some(
      (s) => s.nama_salat.toLowerCase() === "tarawih" && s.terlaksana === true,
    );
    const hariIniKultumSubuh = ceramahList.some(
      (c) => c.tanggal === today && c.jenis_ceramah === "Kultum Subuh",
    );
    const hariIniTilawah = tilawahList.find((t) => t.tanggal === today) || null;
    const hariIniTotalInfak = amalanList
      .filter(
        (a) => a.tanggal === today && a.jenis_amalan === "Infak" && a.nominal,
      )
      .reduce((acc, a) => acc + Number(a.nominal), 0);

    const ceramahDenganUrl = ceramahList.map((c) => {
      const obj = c.toJSON();
      return {
        ...obj,
        foto_bukti_url: toPublicUrl(req, obj.foto_bukti),
      };
    });

    const fotoOrtuPath = laporan ? laporan.foto_bersama_orangtua : null;

    return res.status(200).json({
      data: {
        user,
        tahun_ramadan: tahun,
        ringkasan_hari_ini: {
          tanggal: today,
          puasa: hariIniPuasa
            ? hariIniPuasa.status_puasa
              ? "Ya"
              : "Tidak"
            : "-",
          salat_berjamaah: `${hariIniJamaahWajib}/5`,
          tarawih: hariIniTarawih,
          kultum_subuh: hariIniKultumSubuh,
          tilawah: hariIniTilawah,
          total_infak: hariIniTotalInfak,
        },
        capaian: {
          hari_puasa: hariPuasa,
          salat_berjamaah: salatBerjamaah,
          salat_sunah: salatSunah,
          ceramah: ceramahList.length,
          tilawah: tilawahList.length,
          amalan: amalanList.length,
          total_hari_tercatat: puasaDenganSalat.length,
        },
        laporan: {
          id_laporan: laporan ? laporan.id_laporan : null,
          tahun_ramadan: tahun,
          foto_bersama_orangtua: fotoOrtuPath,
          foto_bersama_orangtua_url: toPublicUrl(req, fotoOrtuPath),
          tanggal_ekspor: laporan ? laporan.tanggal_ekspor : null,
          siap_ekspor: Boolean(fotoOrtuPath),
          link_galeri_bukti: `${getBaseUrl(req)}/laporan-ramadan/bukti/${id_user}/${tahun}`,
        },
        rekap: {
          puasa_salat: puasaDenganSalat,
          ceramah: ceramahDenganUrl,
          tilawah: tilawahList,
          amalan: amalanList,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

const uploadFotoOrangtua = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "File foto_bersama_orangtua wajib diunggah.",
      });
    }

    const tahun = Number(req.body.tahun_ramadan || getTodayWIB().slice(0, 4));
    const fotoBaru = `/uploads/${req.file.filename}`;

    let laporan = await LaporanRamadan.findOne({
      where: {
        id_user: req.user.id_user,
        tahun_ramadan: tahun,
      },
    });

    if (laporan) {
      const fotoLama = laporan.foto_bersama_orangtua;
      await laporan.update({ foto_bersama_orangtua: fotoBaru });
      if (fotoLama) hapusFileLama(fotoLama);
    } else {
      laporan = await LaporanRamadan.create({
        id_user: req.user.id_user,
        tahun_ramadan: tahun,
        foto_bersama_orangtua: fotoBaru,
        tanggal_ekspor: null,
      });
    }

    return res.status(200).json({
      message: "Foto bersama orang tua berhasil diunggah.",
      data: {
        ...laporan.toJSON(),
        foto_bersama_orangtua_url: toPublicUrl(
          req,
          laporan.foto_bersama_orangtua,
        ),
      },
    });
  } catch (error) {
    if (req.file) {
      hapusFileLama(`/uploads/${req.file.filename}`);
    }
    return next(error);
  }
};

const tandaiEksporLaporan = async (req, res, next) => {
  try {
    const tahun = Number(req.body.tahun_ramadan || getTodayWIB().slice(0, 4));

    const laporan = await LaporanRamadan.findOne({
      where: {
        id_user: req.user.id_user,
        tahun_ramadan: tahun,
      },
    });

    if (!laporan || !laporan.foto_bersama_orangtua) {
      return res.status(400).json({
        message:
          "Unggah foto bersama orang tua terlebih dahulu sebelum mengekspor laporan.",
      });
    }

    await laporan.update({ tanggal_ekspor: new Date() });

    return res.status(200).json({
      message: "Status ekspor laporan berhasil diperbarui.",
      data: {
        ...laporan.toJSON(),
        foto_bersama_orangtua_url: toPublicUrl(
          req,
          laporan.foto_bersama_orangtua,
        ),
        link_galeri_bukti: `${getBaseUrl(req)}/laporan-ramadan/bukti/${req.user.id_user}/${tahun}`,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const lihatGaleriBuktiPublik = async (req, res, next) => {
  try {
    const id_user = Number(req.params.idUser);
    const tahun = Number(req.params.tahun);

    if (!Number.isInteger(id_user) || !Number.isInteger(tahun)) {
      return res.status(400).send("Parameter tidak valid.");
    }

    const [user, laporan, ceramahList] = await Promise.all([
      User.findByPk(id_user, {
        attributes: ["nama", "username"],
      }),
      LaporanRamadan.findOne({
        where: { id_user, tahun_ramadan: tahun },
      }),
      Ceramah.findAll({
        where: {
          id_user,
          tanggal: {
            [Op.between]: [`${tahun}-01-01`, `${tahun}-12-31`],
          },
          foto_bukti: { [Op.ne]: null },
        },
        order: [["tanggal", "ASC"]],
      }),
    ]);

    if (!user) {
      return res.status(404).send("Data siswa tidak ditemukan.");
    }

    const escapeHtml = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const formatTanggalSingkat = (tanggal) => {
      if (!tanggal) return "-";

      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(new Date(`${tanggal}T00:00:00+07:00`));
    };

    const formatTanggalLengkap = (tanggal) => {
      if (!tanggal) return "-";

      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(`${tanggal}T00:00:00+07:00`));
    };

    const items = [];
    let urutanKultum = 0;
    let urutanTarawih = 0;

    ceramahList.forEach((c, index) => {
      const urutan = index + 1;
      const jenisLower = String(c.jenis_ceramah || "").toLowerCase();

      let labelPendek = `Ceramah ${urutan}`;
      if (jenisLower.includes("subuh") || jenisLower.includes("kultum")) {
        urutanKultum += 1;
        labelPendek = `Kultum subuh ${urutanKultum}`;
      } else if (jenisLower.includes("tarawih")) {
        urutanTarawih += 1;
        labelPendek = `Ceramah tarawih ${urutanTarawih}`;
      }

      items.push({
        id: `ceramah-${urutan}`,
        rawId: `ceramah-${c.id_ceramah ?? urutan}`,
        tanggal: String(c.tanggal || ""),
        tanggalSingkat: formatTanggalSingkat(c.tanggal),
        tanggalLengkap: formatTanggalLengkap(c.tanggal),
        labelPendek,
        kategori: c.jenis_ceramah || `Ceramah ${urutan}`,
        judul: c.judul || `Dokumentasi Ceramah ${urutan}`,
        src: toPublicUrl(req, c.foto_bukti),
        masjid: c.nama_masjid || "",
        penceramah: c.nama_penceramah || "",
        imam: c.nama_imam || "",
        ringkasan: c.ringkasan || "",
      });
    });

    if (laporan?.foto_bersama_orangtua) {
      items.push({
        id: "ortu",
        rawId: "ortu",
        tanggal: `${tahun}-99-99`,
        tanggalSingkat: `${tahun}`,
        tanggalLengkap: `Ramadan ${tahun}`,
        labelPendek: "Foto orang tua",
        kategori: "Foto Bersama Orang Tua",
        judul: "Dokumentasi Akhir Ramadan",
        src: toPublicUrl(req, laporan.foto_bersama_orangtua),
        masjid: "",
        penceramah: "",
        imam: "",
        ringkasan: `${user.nama} (@${user.username})`,
      });
    }

    const requestedId = String(req.query.foto || req.query.id || "").trim();
    const requestedDate = String(
      req.query.tanggal || req.query.tgl || req.query.date || "",
    ).trim();

    let initialIndex = 0;

    if (requestedId) {
      const idxById = items.findIndex(
        (item) =>
          item.id.toLowerCase() === requestedId.toLowerCase() ||
          item.rawId.toLowerCase() === requestedId.toLowerCase(),
      );
      if (idxById !== -1) initialIndex = idxById;
    } else if (requestedDate) {
      const idxByDate = items.findIndex((item) => {
        const tgl = item.tanggal.toLowerCase();
        const target = requestedDate.toLowerCase();
        return (
          tgl === target || tgl.endsWith(`-${target}`) || tgl.includes(target)
        );
      });
      if (idxByDate !== -1) initialIndex = idxByDate;
    }

    const safeItemsJson = JSON.stringify(items).replace(/</g, "\\u003c");

    const html = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>BukuRamadan - ${escapeHtml(user.nama)}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #e9ecea;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #1f2421;
          }

          .phone-frame {
            position: relative;
            width: 100%;
            max-width: 410px;
            min-height: 100vh;
            background: #ffffff;
            display: flex;
            flex-direction: column;
            box-shadow: 0 20px 50px rgba(20, 32, 25, 0.12);
          }

          @media (min-width: 460px) {
            .phone-frame {
              min-height: 820px;
              border-radius: 28px;
              overflow: hidden;
              border: 5px solid #d7ded9;
            }
          }

          .brand-header {
            padding: 14px 16px 10px;
            text-align: center;
            background: #ffffff;
          }

          .brand-header svg {
            width: 34px;
            height: 34px;
            stroke: #1f2421;
            fill: none;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
            margin-bottom: 2px;
          }

          .brand-name {
            margin: 0;
            font-size: 20px;
            font-weight: 800;
            letter-spacing: -0.3px;
            color: #1f2421;
          }

          /* Frame vertikal ala Reels: foto tidak terpotong + latar glassmorphism lembut */
          .reels-stage {
            position: relative;
            width: 100%;
            aspect-ratio: 4 / 5;
            overflow: hidden;
            background: #edf2ef;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .reels-blur-bg {
            position: absolute;
            inset: -18px;
            background-position: center;
            background-size: cover;
            filter: blur(22px) saturate(1.15);
            transform: scale(1.08);
            z-index: 1;
          }

          .reels-glass-tint {
            position: absolute;
            inset: 0;
            background: rgba(244, 247, 245, 0.45);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            z-index: 2;
          }

          .reels-stage img {
            position: relative;
            z-index: 3;
            width: 100%;
            height: 100%;
            object-fit: contain;
            display: block;
          }

          /* Area bawah rapat tanpa ruang kosong besar */
          .lower-area {
            flex: 1;
            padding: 10px 18px 18px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            background: #ffffff;
          }

          .stack-picker-wrap {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 5px;
          }

          .stack-list {
            list-style: none;
            margin: 0;
            padding: 0;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 2px;
            max-height: 76px;
            overflow-y: auto;
            scroll-behavior: smooth;
            scrollbar-width: none;
          }

          .stack-list::-webkit-scrollbar {
            display: none;
          }

          .stack-item-btn {
            border: none;
            background: transparent;
            padding: 1px 0;
            cursor: pointer;
            text-align: right;
            font-size: 13px;
            line-height: 1.3;
            color: #4a524d;
          }

          .stack-item-btn:hover {
            color: #5F7F69;
          }

          .stack-item-btn.active {
            color: #181d1a;
            font-weight: 700;
          }

          /* Kontrol scroll bertingkat hijau #5F7F69 */
          .scroll-track-btn {
            border: none;
            background: transparent;
            padding: 2px 0;
            cursor: pointer;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
          }

          .scroll-track-btn span {
            display: block;
            height: 4px;
            border-radius: 999px;
            background: #5F7F69;
            transition: width 0.2s ease, opacity 0.2s ease;
          }

          .scroll-track-btn span:nth-child(1) {
            width: 24px;
          }

          .scroll-track-btn span:nth-child(2) {
            width: 14px;
          }

          .scroll-track-btn span:nth-child(3) {
            width: 6px;
          }

          .scroll-track-btn.is-mid span:nth-child(2) {
            width: 20px;
          }

          .scroll-track-btn.is-end span:nth-child(3) {
            width: 14px;
          }

          .detail-block {
            padding-top: 2px;
          }

          .detail-category {
            margin: 0 0 2px;
            font-size: 12.5px;
            color: #2e3431;
          }

          .detail-title {
            margin: 0 0 3px;
            font-size: 17px;
            font-weight: 700;
            line-height: 1.25;
            color: #5F7F69;
          }

          .detail-meta {
            margin: 0 0 6px;
            font-size: 12.5px;
            color: #262b28;
          }

          .detail-desc {
            margin: 0;
            font-size: 12.5px;
            font-style: italic;
            line-height: 1.4;
            color: #464e4a;
          }

          .empty-msg {
            position: relative;
            z-index: 3;
            padding: 24px 18px;
            text-align: center;
            font-size: 14px;
            color: #555e59;
          }
        </style>
      </head>

      <body>
        <div class="phone-frame" id="phoneFrame">
          <header class="brand-header">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M6 42h36" />
              <path d="M10 42V22a3 3 0 0 1 6 0v20" />
              <path d="M16 42V27c0-6.5 4-11 8-14 4 3 8 7.5 8 14v15" />
              <path d="M24 7v6" />
              <path d="M32 42V22a3 3 0 0 1 6 0v20" />
            </svg>
            <h1 class="brand-name">BukuRamadan</h1>
          </header>

          <section class="reels-stage" id="reelsStage">
            <div class="reels-blur-bg" id="reelsBlurBg"></div>
            <div class="reels-glass-tint"></div>
            <div id="photoSlot" style="position:relative;z-index:3;width:100%;height:100%;display:flex;align-items:center;justify-content:center;"></div>
          </section>

          <main class="lower-area">
            <div class="stack-picker-wrap">
              <ul class="stack-list" id="stackList"></ul>
              <button
                type="button"
                class="scroll-track-btn"
                id="scrollTrackBtn"
                title="Klik untuk scroll daftar"
                aria-label="Scroll daftar dokumentasi"
              >
                <span></span>
                <span></span>
                <span></span>
              </button>
            </div>

            <div class="detail-block" id="detailBlock"></div>
          </main>
        </div>

        <script>
          const items = ${safeItemsJson};
          let currentIndex = ${initialIndex};

          const reelsBlurBg = document.getElementById('reelsBlurBg');
          const photoSlot = document.getElementById('photoSlot');
          const detailBlock = document.getElementById('detailBlock');
          const stackList = document.getElementById('stackList');
          const scrollTrackBtn = document.getElementById('scrollTrackBtn');

          function esc(str) {
            return String(str ?? '')
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;');
          }

          function syncScrollIndicator() {
            const maxScroll = stackList.scrollHeight - stackList.clientHeight;
            scrollTrackBtn.classList.remove('is-mid', 'is-end');
            if (maxScroll <= 0) return;

            const ratio = stackList.scrollTop / maxScroll;
            if (ratio >= 0.85) {
              scrollTrackBtn.classList.add('is-end');
            } else if (ratio > 0.15) {
              scrollTrackBtn.classList.add('is-mid');
            }
          }

          function renderView() {
            if (!items.length) {
              reelsBlurBg.style.backgroundImage = 'none';
              photoSlot.innerHTML =
                '<div class="empty-msg">Belum ada foto dokumentasi untuk ditampilkan.</div>';
              detailBlock.innerHTML = '';
              return;
            }

            const item = items[currentIndex] || items[0];
            reelsBlurBg.style.backgroundImage = \`url("\${esc(item.src)}")\`;
            photoSlot.innerHTML = \`
              <img src="\${esc(item.src)}" alt="\${esc(item.judul)}" />
            \`;

            const extraParts = [];
            if (item.masjid) extraParts.push(esc(item.masjid));
            if (item.penceramah) extraParts.push('Pemateri: ' + esc(item.penceramah));
            if (item.imam) extraParts.push('Imam: ' + esc(item.imam));
            if (item.ringkasan) extraParts.push(esc(item.ringkasan));

            detailBlock.innerHTML = \`
              <p class="detail-category">\${esc(item.kategori)}</p>
              <h2 class="detail-title">\${esc(item.judul)}</h2>
              <p class="detail-meta">\${esc(item.tanggalLengkap)} &middot; \${currentIndex + 1}/\${items.length}</p>
              \${extraParts.length ? \`<p class="detail-desc">\${extraParts.join(' &middot; ')}</p>\` : ''}
            \`;
          }

          function renderList() {
            if (!items.length) {
              stackList.innerHTML =
                '<li class="stack-item-btn">Belum ada dokumentasi</li>';
              return;
            }

            stackList.innerHTML = items
              .map(
                (item, idx) => \`
                  <li>
                    <button
                      type="button"
                      class="stack-item-btn \${idx === currentIndex ? 'active' : ''}"
                      data-index="\${idx}"
                    >
                      \${esc(item.labelPendek)} &middot; \${esc(item.tanggalSingkat)}
                    </button>
                  </li>
                \`
              )
              .join('');

            stackList.querySelectorAll('.stack-item-btn').forEach((btn) => {
              btn.addEventListener('click', () => {
                currentIndex = Number(btn.dataset.index);
                renderView();
                renderList();
              });
            });

            const activeBtn = stackList.querySelector('.stack-item-btn.active');
            if (activeBtn) {
              activeBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
            syncScrollIndicator();
          }

          scrollTrackBtn.addEventListener('click', () => {
            const maxScroll = stackList.scrollHeight - stackList.clientHeight;
            if (maxScroll <= 0) return;

            if (stackList.scrollTop + 36 >= maxScroll) {
              stackList.scrollTop = 0;
            } else {
              stackList.scrollTop += 36;
            }
            syncScrollIndicator();
          });

          stackList.addEventListener('scroll', syncScrollIndicator, { passive: true });

          renderView();
          renderList();
        </script>
      </body>
      </html>
    `;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(html);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getRekapLaporan,
  uploadFotoOrangtua,
  tandaiEksporLaporan,
  lihatGaleriBuktiPublik,
};
