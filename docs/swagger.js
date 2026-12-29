const router = require("express").Router();

const json = (ex) => ({
  content: { "application/json": { schema: { type: "object" }, example: ex } },
});
const paths = {};
function add(method, url, tag, { body, query = [], auth = true, file } = {}) {
  const params = [...url.matchAll(/\{(\w+)\}/g)].map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "integer" },
  }));
  query.forEach((name) =>
    params.push({ name, in: "query", schema: { type: "string" } }),
  );
  const op = {
    tags: [tag],
    parameters: params,
    responses: {
      [method === "post" ? "201" : "200"]: { description: "Berhasil" },
      400: { description: "Input tidak valid" },
      401: { description: "Belum login" },
      403: { description: "Akses ditolak" },
      404: { description: "Tidak ditemukan" },
      500: { description: "Kesalahan server" },
    },
  };
  if (auth) op.security = [{ bearer: [] }];
  if (body) op.requestBody = json(body);
  if (file)
    op.requestBody = {
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            properties: {
              ...Object.fromEntries(
                Object.keys(body || {}).map((k) => [
                  k,
                  { type: "string", example: body[k] },
                ]),
              ),
              [file]: { type: "string", format: "binary" },
            },
          },
        },
      },
    };
  (paths[url] = paths[url] || {})[method] = op;
}
function crud(url, tag, body, query, file) {
  add("get", url, tag, { query });
  add("post", url, tag, { body, file });
  add("get", `${url}/{id}`, tag);
  add("put", `${url}/{id}`, tag, { body, file });
  add("delete", `${url}/{id}`, tag);
}

add("post", "/auth/register", "Auth", {
  auth: false,
  body: {
    nama: "Siswa",
    username: "siswa1",
    email: "siswa@mail.com",
    password: "rahasia123",
  },
});
add("post", "/auth/login", "Auth", {
  auth: false,
  body: { identifier: "siswa1", password: "rahasia123" },
});
add("post", "/auth/refresh", "Auth", {
  auth: false,
  body: { refreshToken: "..." },
});
add("get", "/auth/me", "Auth");
crud(
  "/puasa-salat",
  "Puasa & Salat",
  { tanggal: "2027-02-10", status_puasa: true, salat: [] },
  ["search", "tanggal", "dari", "sampai", "status_puasa"],
);
crud(
  "/amalan",
  "Amalan",
  { tanggal: "2027-02-10", jenis_amalan: "Infak", nominal: 10000 },
  ["search", "tanggal", "jenis_amalan"],
);
crud(
  "/ceramah",
  "Ceramah",
  { tanggal: "2027-02-10", jenis_ceramah: "", judul: "Sabar" },
  ["search", "tanggal"],
  "foto_bukti",
);
crud(
  "/tilawah",
  "Tilawah",
  {
    tanggal: "2027-02-10",
    nama_surah: "Al-Mulk",
    jenis_range: "Ayat",
    ayat_awal: 1,
    ayat_akhir: 10,
  },
  ["search", "tanggal"],
);
crud("/laporan-ramadan", "Laporan", { tahun_ramadan: 2027 }, ["search"]);
add("get", "/laporan-ramadan/rekap", "Laporan", { query: ["tahun"] });
add("post", "/laporan-ramadan/foto", "Laporan", {
  body: { tahun: "2027" },
  file: "foto_bersama_orangtua",
});
add("post", "/laporan-ramadan/ekspor", "Laporan", { body: { tahun: 2027 } });
add("get", "/laporan-ramadan/bukti/{idUser}/{tahun}", "Laporan", {
  auth: false,
});
add("post", "/chat", "Chatbot", {
  body: { messages: [{ role: "user", content: "Halo" }] },
});

const spec = {
  openapi: "3.0.3",
  info: { title: "API BukuRamadan", version: "1.0.0" },
  paths,
  components: {
    securitySchemes: {
      bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  servers: [{ url: "/", description: "Server aktif (localhost atau Vercel)" }],
};
const cdn = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14";

router.get("/openapi.json", (req, res) => res.json(spec));
router.get("/api-docs", (req, res) =>
  res
    .type("html")
    .send(
      `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>API BukuRamadan - Swagger UI</title><link rel="stylesheet" href="${cdn}/swagger-ui.css"></head><body><div id="ui"></div><script src="${cdn}/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/openapi.json',dom_id:'#ui',deepLinking:true,validatorUrl:null})</script></body></html>`,
    ),
);

module.exports = router;
