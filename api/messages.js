const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

const VALID_DURUM = ["yeni", "ilk_gorusme_yapildi", "terapiye_basladi", "tamamlandi", "ilgilenmiyor"];

function toClient(row) {
  return {
    id: row.id,
    adSoyad: row.ad_soyad,
    telefon: row.telefon,
    eposta: row.eposta,
    mesaj: row.mesaj,
    durum: row.durum,
    notlar: row.notlar,
    createdAt: row.created_at,
  };
}

function requireAdmin(req, res) {
  const key = req.headers["x-admin-key"];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    res.status(401).json({ error: "Yetkisiz. Admin şifresi hatalı." });
    return false;
  }
  return true;
}

module.exports = async (req, res) => {
  try {
    if (req.method === "POST") {
      const b = req.body || {};
      if (b.botcheck) return res.status(201).json({ ok: true }); // spam honeypot
      if (!b.name || !b.phone || !b.message) {
        return res.status(400).json({ error: "Ad, telefon ve mesaj zorunlu." });
      }
      await sql`
        INSERT INTO messages (ad_soyad, telefon, eposta, mesaj)
        VALUES (${b.name}, ${b.phone}, ${b.email ?? null}, ${b.message})
      `;
      return res.status(201).json({ ok: true });
    }

    if (req.method === "GET") {
      if (!requireAdmin(req, res)) return;
      const rows = await sql`SELECT * FROM messages ORDER BY created_at DESC`;
      return res.status(200).json(rows.map(toClient));
    }

    if (req.method === "PATCH") {
      if (!requireAdmin(req, res)) return;
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "id gerekli." });
      const b = req.body || {};

      if (b.durum !== undefined && !VALID_DURUM.includes(b.durum)) {
        return res.status(400).json({ error: "Geçersiz durum değeri." });
      }

      let rows;
      if (b.durum !== undefined) {
        rows = await sql`UPDATE messages SET durum = ${b.durum} WHERE id = ${id} RETURNING *`;
      } else if (b.notlar !== undefined) {
        rows = await sql`UPDATE messages SET notlar = ${b.notlar} WHERE id = ${id} RETURNING *`;
      } else {
        return res.status(400).json({ error: "Güncellenecek bir alan belirtilmedi." });
      }

      if (rows.length === 0) return res.status(404).json({ error: "Talep bulunamadı." });
      return res.status(200).json(toClient(rows[0]));
    }

    if (req.method === "DELETE") {
      if (!requireAdmin(req, res)) return;
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "id gerekli." });
      const rows = await sql`DELETE FROM messages WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return res.status(404).json({ error: "Talep bulunamadı." });
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "Desteklenmeyen method." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Sunucu hatası." });
  }
};
