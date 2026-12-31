// Antrean kirim ke Google Sheet, jeda survei, dan tombol Konfirmasi (tanpa login)
(function () {
  const ambil = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const halaman = location.pathname.split("/").pop().replace(".html", "");
  const tool = halaman === "operator" ? "Kalkulator Operator" : halaman === "tecprotec" ? "TecProtec" : "";
  let antre = ambil("tp-antre", []).filter(x => x.action !== "login" && x.action !== "aktivitas"), sibuk = false;

  async function kirim() {
    if (sibuk || !window.API_URL) return;
    sibuk = true;
    try {
      while (antre.length) {
        const r = await (await fetch(window.API_URL, { method: "POST", keepalive: true, body: JSON.stringify(antre[0]) })).json();
        if (!r.ok) break;
        antre.shift(); simpan("tp-antre", antre);
      }
    } catch (e) {}
    sibuk = false;
  }
  // tandai setiap kiriman dengan ID HP, supaya nama konfirmasi bisa ditempel ke surveinya
  let alat = ambil("tp-alat", "");
  if (!alat) { alat = "hp-" + Math.random().toString(36).slice(2, 10); simpan("tp-alat", alat); }
  const asli = window.fetch;
  if (asli) window.fetch = function (url, opsi) {
    try {
      const d = JSON.parse(opsi.body);
      if (d.app === "tec") opsi = Object.assign({}, opsi, { body: JSON.stringify(Object.assign(d, { alat: alat })) });
    } catch (e) {}
    return asli.call(window, url, opsi);
  };
  window.tpCatat = function (action, extra) {
    antre.push(Object.assign({ app: "tec", action: action, waktu: Date.now() }, extra));
    simpan("tp-antre", antre); kirim();
  };
  addEventListener("online", kirim);

  // Pertanyaan tidak diulang kalau masuk lagi dalam 5 menit
  window.tpJeda = function (tool, id) {
    const box = document.getElementById(id), k = "tp-lewat-" + tool;
    const baru = () => Date.now() - ambil(k, 0) < 5 * 60 * 1000;
    const sentuh = () => { if (box.hidden) simpan(k, Date.now()); };
    if (baru()) box.hidden = true;
    sentuh();
    new MutationObserver(sentuh).observe(box, { attributes: true }); // begitu survei selesai
    setInterval(() => { if (!document.hidden) sentuh(); }, 15000);
    addEventListener("pagehide", sentuh);
    document.addEventListener("visibilitychange", () => { if (document.hidden) sentuh(); });
    addEventListener("pageshow", e => { if (e.persisted && box.hidden && !baru()) location.reload(); });
  };

  addEventListener("DOMContentLoaded", () => {
    kirim();
    if (!tool) return;
    (document.querySelector("main") || document.body).insertAdjacentHTML("beforeend",
      '<button type="button" id="kfBuka">✅ Konfirmasi</button>');
    document.body.insertAdjacentHTML("beforeend",
      '<style>#kfBuka{display:block;width:calc(100% - 32px);max-width:640px;margin:20px auto;padding:15px;border:0;border-radius:99px;background:#15803d;color:#fff;font:700 16px system-ui,sans-serif}' +
      '#kf{position:fixed;inset:0;z-index:80;background:#0b1a3acc;display:flex;overflow:auto;padding:18px}#kf[hidden]{display:none}' +
      '#kf form{margin:auto;width:100%;max-width:400px;background:#fff;color:#111a30;border-radius:20px;padding:20px;font:15px system-ui,sans-serif}' +
      '#kf input,#kf textarea,#kf button{display:block;width:100%;margin-top:10px;padding:12px;border:1px solid #c9d8ee;border-radius:12px;font:inherit;background:#fff;color:#111a30}' +
      '#kf #kfDeal{background:#15803d;color:#fff;font-weight:700}#kf #kfLose{background:#b91c1c;color:#fff;font-weight:700}#kf #kfKirim{background:#1c4fa0;color:#fff;font-weight:700}#kf [hidden]{display:none}' +
      '#kfInfo{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);z-index:85;background:#111a30;color:#fff;padding:10px 18px;border-radius:99px;white-space:nowrap}</style>' +
      '<div id="kf" role="dialog" aria-modal="true" aria-label="Konfirmasi" hidden><form><b>Konfirmasi penjelasan produk ' + tool + '</b>' +
      '<input name="nama" placeholder="Nama lo" maxlength="50" aria-label="Nama"><p id="kfSalah" style="color:#b91c1c;margin:6px 0 0"></p>' +
      '<button type="button" id="kfDeal">Deal</button><button type="button" id="kfLose">Lose</button>' +
      '<div id="kfAlasan" hidden><textarea name="alasan" rows="3" maxlength="300" placeholder="Alasan lose" aria-label="Alasan lose"></textarea><button type="button" id="kfKirim">Simpan</button></div>' +
      '<button type="button" id="kfBatal">Batal</button></form></div>');
    const g = id => document.getElementById(id), box = g("kf"), f = box.querySelector("form");
    f.onsubmit = e => e.preventDefault();
    const nama = () => { const n = f.elements.nama.value.trim(); g("kfSalah").textContent = n ? "" : "Isi nama dulu."; return n; };
    const selesai = (hasil, alasan) => {
      const n = nama(); if (!n) return;
      simpan("tp-nama", n);
      window.tpCatat("konfirmasi", { tool: tool, nama: n, hasil: hasil, alasan: alasan });
      box.hidden = true;
      const t = document.createElement("div"); t.id = "kfInfo"; t.textContent = hasil + " tercatat ✓";
      document.body.append(t); setTimeout(() => t.remove(), 2500);
    };
    g("kfBuka").onclick = () => { f.reset(); f.elements.nama.value = ambil("tp-nama", ""); g("kfSalah").textContent = ""; g("kfAlasan").hidden = true; box.hidden = false; };
    g("kfDeal").onclick = () => selesai("Deal", "");
    g("kfLose").onclick = () => { g("kfAlasan").hidden = false; f.elements.alasan.focus(); };
    g("kfKirim").onclick = () => { const al = f.elements.alasan.value.trim(); if (!al) { g("kfSalah").textContent = "Isi alasan lose-nya."; return; } selesai("Lose", al); };
    g("kfBatal").onclick = () => { box.hidden = true; };
  });
})();
