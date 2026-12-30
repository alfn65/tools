// Login nama + nomor telepon, sekaligus catat siapa membuka apa
(function () {
  const ambil = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const halaman = location.pathname.split("/").pop().replace(".html", "");
  const home = !halaman || halaman === "index";
  let user = ambil("tp-user", null), antre = ambil("tp-antre", []), sibuk = false;
  window.tpUser = user;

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
  function catat(action, extra) {
    antre.push(Object.assign({ app: "tec", action: action, waktu: Date.now(), nama: user.nama, telp: user.telp }, extra));
    simpan("tp-antre", antre); kirim();
  }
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
  if (user) window.tpCatat = catat;

  if (user) {
    addEventListener("DOMContentLoaded", () => {
      if (!home) return catat("aktivitas", { tool: halaman === "operator" ? "Kalkulator Operator" : "TecProtec" });
      kirim();
      const b = document.createElement("p");
      b.style.cssText = "text-align:center;font-size:13px";
      b.textContent = "Masuk sebagai " + user.nama + " · ";
      const a = document.createElement("a");
      a.href = "#"; a.textContent = "Ganti akun";
      a.onclick = e => { e.preventDefault(); localStorage.removeItem("tp-user"); location.reload(); };
      b.append(a); document.querySelector("main").append(b);
    });
    return;
  }
  if (!home) { location.replace("./"); return; }

  document.body.insertAdjacentHTML("afterbegin",
    '<div id="login" style="position:fixed;inset:0;z-index:99;background:#f3f7fb;display:flex;overflow:auto;padding:22px">' +
    '<form style="margin:auto;width:100%;max-width:380px;background:#fff;border-radius:22px;padding:24px;text-align:center;box-shadow:0 12px 30px #1c4fa026">' +
    '<img src="logo.png" alt="" style="width:120px"><h2 style="color:#1c4fa0;margin:8px 0">Masuk dulu ya</h2>' +
    '<input name="nama" placeholder="Nama lengkap" autocomplete="name" maxlength="50" required style="width:100%;padding:13px;margin:6px 0;border:1px solid #c9d8ee;border-radius:12px;font:inherit">' +
    '<input name="telp" type="tel" placeholder="Nomor telepon (08...)" autocomplete="tel" required style="width:100%;padding:13px;margin:6px 0;border:1px solid #c9d8ee;border-radius:12px;font:inherit">' +
    '<button style="width:100%">Masuk</button><p id="salah" style="color:#c0384c"></p>' +
    '<small style="color:#566a8c">Nama, nomor, dan pemakaian aplikasi dicatat untuk keperluan tim.</small></form></div>');
  const f = document.querySelector("#login form");
  f.onsubmit = e => {
    e.preventDefault();
    const nama = f.elements.nama.value.trim(), telp = f.elements.telp.value.replace(/\D/g, "").replace(/^62/, "0"), m = document.getElementById("salah");
    if (nama.length < 2 || !/^08\d{7,12}$/.test(telp)) { m.textContent = "Isi nama dan nomor HP yang benar (08...)."; return; }
    user = window.tpUser = { nama: nama, telp: telp };
    if (!simpan("tp-user", user)) { m.textContent = "Browser ini tidak bisa menyimpan login. Matikan mode incognito."; return; }
    catat("login");
    location.reload();
  };
})();
