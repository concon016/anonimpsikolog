/* Anonim Psikolog — admin paneli (randevu talepleri) */

const ADMIN_KEY_STORAGE = "ap_admin_key";

const DURUM_LABELS = {
  yeni: "Yeni",
  ilk_gorusme_yapildi: "İlk Görüşme Yapıldı",
  terapiye_basladi: "Terapiye Başladı",
  tamamlandi: "Tamamlandı",
  ilgilenmiyor: "İlgilenmiyor",
};

let allMessages = [];
let activeFilter = "hepsi";

function adminKey() {
  return sessionStorage.getItem(ADMIN_KEY_STORAGE) || "";
}

function showMsg(text, ok) {
  const el = document.getElementById("adminMsg");
  el.textContent = text;
  el.className = ok ? "ok" : "err";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function unauthorize() {
  sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  showMsg("Şifre hatalı görünüyor, lütfen tekrar giriş yap.", false);
  document.getElementById("adminGate").style.display = "";
  document.getElementById("adminPanel").style.display = "none";
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function durumOptions(selected) {
  return Object.entries(DURUM_LABELS)
    .map(([val, label]) => `<option value="${val}"${val === selected ? " selected" : ""}>${label}</option>`)
    .join("");
}

function drawMessages() {
  const list = document.getElementById("msgList");
  const filtered = activeFilter === "hepsi" ? allMessages : allMessages.filter((m) => m.durum === activeFilter);
  document.getElementById("msgCount").textContent = `${filtered.length} / ${allMessages.length} talep`;

  if (!filtered.length) {
    list.innerHTML = `<p class="admin-empty">Bu filtrede talep yok.</p>`;
    return;
  }

  list.innerHTML = filtered.map((m) => `
    <div class="msg-row">
      <div class="msg-head">
        <b>${esc(m.adSoyad)}</b>
        <span class="msg-date">${fmtDate(m.createdAt)}</span>
      </div>
      <div class="msg-sub">${esc(m.telefon) || "—"}${m.eposta ? " · " + esc(m.eposta) : ""}</div>
      <div class="msg-body">${esc(m.mesaj)}</div>
      <div class="msg-row-bottom">
        <select data-durum="${m.id}">${durumOptions(m.durum)}</select>
        <textarea data-notlar="${m.id}" placeholder="Not ekle...">${esc(m.notlar)}</textarea>
        <div class="msg-actions">
          ${m.telefon ? `<a href="tel:${esc(m.telefon)}" style="background:var(--bg);border:1px solid var(--border);color:var(--text);">Ara</a>` : ""}
          <button class="btn-primary-sm" data-save-notlar="${m.id}">Notu Kaydet</button>
          <button class="btn-del" data-msg-delete="${m.id}">Sil</button>
        </div>
      </div>
    </div>`).join("");
}

async function fetchMessages() {
  const res = await fetch("/api/messages", { headers: { "x-admin-key": adminKey() } });
  if (res.status === 401) return unauthorize();
  allMessages = await res.json();
  drawMessages();
}

async function updateDurum(id, durum) {
  const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-admin-key": adminKey() },
    body: JSON.stringify({ durum }),
  });
  if (res.status === 401) return unauthorize();
  showMsg("Durum güncellendi.", true);
  fetchMessages();
}

async function saveNotlar(id) {
  const notlar = document.querySelector(`[data-notlar="${id}"]`).value;
  const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-admin-key": adminKey() },
    body: JSON.stringify({ notlar }),
  });
  if (res.status === 401) return unauthorize();
  showMsg("Not kaydedildi.", true);
  fetchMessages();
}

async function deleteMessage(id) {
  if (!confirm("Bu talebi silmek istediğine emin misin?")) return;
  const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "x-admin-key": adminKey() },
  });
  if (res.status === 401) return unauthorize();
  showMsg("Talep silindi.", true);
  fetchMessages();
}

function enterPanel() {
  document.getElementById("adminGate").style.display = "none";
  document.getElementById("adminPanel").style.display = "";
  fetchMessages();
}

document.addEventListener("DOMContentLoaded", () => {
  if (adminKey()) enterPanel();

  document.getElementById("adminEnterBtn").addEventListener("click", () => {
    const pass = document.getElementById("adminPass").value;
    if (!pass) return;
    sessionStorage.setItem(ADMIN_KEY_STORAGE, pass);
    enterPanel();
  });

  document.getElementById("filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    document.querySelectorAll(".admin-filter").forEach((b) => b.classList.toggle("active", b === btn));
    drawMessages();
  });

  document.getElementById("msgList").addEventListener("click", (e) => {
    const delBtn = e.target.closest("[data-msg-delete]");
    if (delBtn) return deleteMessage(delBtn.dataset.msgDelete);

    const saveBtn = e.target.closest("[data-save-notlar]");
    if (saveBtn) return saveNotlar(saveBtn.dataset.saveNotlar);
  });

  document.getElementById("msgList").addEventListener("change", (e) => {
    const sel = e.target.closest("[data-durum]");
    if (sel) updateDurum(sel.dataset.durum, sel.value);
  });
});
