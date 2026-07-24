-- anonimpsikolog — randevu talepleri (demo)

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  ad_soyad TEXT NOT NULL,
  telefon TEXT,
  eposta TEXT,
  mesaj TEXT NOT NULL,
  durum TEXT NOT NULL DEFAULT 'yeni',
  notlar TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_durum ON messages (durum);
