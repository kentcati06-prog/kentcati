(() => {
  const app = document.getElementById('app');
  const toastEl = Object.assign(document.createElement('div'), { id: 'toast' }); toastEl.setAttribute('role', 'status'); document.body.append(toastEl);
  let tt; const toast = (t, bad) => { toastEl.textContent = t; toastEl.className = bad ? 'bad' : ''; clearTimeout(tt); tt = setTimeout(() => (toastEl.textContent = ''), bad ? 7000 : 3000); };
  // Küçük yardımcı: tüm metinler textContent ile yazılır, HTML olarak yorumlanmaz.
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v);
    e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
  };
  async function api(path, method = 'GET', data) {
    const raw = data instanceof Blob;
    let r; try { r = await fetch('/api/' + path, { method, headers: data && !raw ? { 'content-type': 'application/json' } : {}, body: raw ? data : data && JSON.stringify(data) }); } catch { throw new Error('İnternet bağlantısı yok. Tekrar deneyin.'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== 'giris') { loginView('Oturumunuz sona erdi. Tekrar giriş yapın.'); throw new Error('Oturumunuz sona erdi.'); }
    if (!r.ok) throw new Error(j.error || 'İşlem tamamlanamadı.');
    return j;
  }
  let data, tab = 'ana', dirty = false;
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  const leave = () => !dirty || confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?');

  // Fotoğrafı telefonda küçültür, sonra yükler.
  async function upload(file, isLogo) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
      bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Bu dosya açılamadı. JPG veya PNG bir fotoğraf seçin.')); i.src = URL.createObjectURL(file); });
    }
    const w0 = bmp.width || 800, h0 = bmp.height || 400;
    for (const [max, q] of isLogo ? [[800, .92], [500, .85]] : [[1800, .82], [1500, .75], [1100, .68]]) {
      const k = Math.min(1, max / Math.max(w0, h0)), c = el('canvas', { width: Math.round(w0 * k), height: Math.round(h0 * k) });
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const mk = (t) => new Promise((r) => c.toBlob(r, t, q));
      let b = await mk('image/webp'); if (b?.type !== 'image/webp') b = await mk(isLogo ? 'image/png' : 'image/jpeg');
      if (b && b.size < 1450000) return (await api('fotograf', 'POST', b)).url;
    }
    throw new Error('Fotoğraf çok büyük.');
  }

  // Alanlar
  const field = (name, label, val, { rows, hint, max = 400, type = 'text', ph = '', req } = {}) => el('label', {}, label,
    el(rows ? 'textarea' : 'input', { name, value: val ?? '', maxLength: max, placeholder: ph, required: !!req, ...(rows ? { rows } : { type }) }), hint && el('small', {}, hint));
  function photo(name, label, val, { logo, hint, removable } = {}) {
    const hid = el('input', { type: 'hidden', name, value: val || '' }), pv = el('div', { className: 'pv' + (logo ? ' logo' : '') });
    const id = 'f' + Math.random().toString(36).slice(2);
    const rm = el('button', { type: 'button', className: 'b d', onclick: () => set('') }, 'Kaldır');
    const lab = el('label', { className: 'b', htmlFor: id }, 'Fotoğraf seç');
    const show = () => { pv.replaceChildren(hid.value ? el('img', { src: hid.value, alt: label }) : logo ? 'Hazır logo kullanılıyor' : 'Fotoğraf yok'); rm.hidden = !removable || !hid.value; };
    const set = (v) => { hid.value = v; dirty = true; show(); };
    const inp = el('input', { type: 'file', id, accept: 'image/*', 'aria-label': label, onchange: async () => {
      if (!inp.files[0]) return; lab.textContent = 'Yükleniyor…';
      try { set(await upload(inp.files[0], logo)); toast('Fotoğraf yüklendi. Yayınlamak için kaydedin.'); } catch (e) { toast(e.message, true); }
      lab.textContent = 'Fotoğraf seç'; inp.value = '';
    } });
    show(); return el('div', { className: 'fld' }, label, el('div', { className: 'pic' }, pv, el('div', { className: 'act' }, inp, lab, rm)), hid, hint && el('small', {}, hint));
  }
  function form(kids, save, back) {
    const btn = el('button', { className: 'b y' }, 'Kaydet');
    const f = el('form', { className: 'form', oninput: () => (dirty = true), onsubmit: async (e) => {
      e.preventDefault(); btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      try { await save(Object.fromEntries(new FormData(f))); dirty = false; toast('Kaydedildi. Sitede yayında.'); back?.(); } catch (x) { toast(x.message, true); }
      btn.disabled = false; btn.textContent = 'Kaydet';
    } }, kids, el('div', { className: 'save' }, btn, back && el('button', { type: 'button', className: 'b', onclick: () => leave() && ((dirty = false), back()) }, 'Vazgeç')));
    return f;
  }
  const saveSettings = async (v) => { Object.assign(data.settings, (await api('ayarlar', 'PUT', v)).settings); };
  const sec = (t, ...k) => el('div', { className: 'sec' }, el('h3', {}, t), k), g2 = (...k) => el('div', { className: 'g2' }, k);

  const views = {
    ana: ['Ana sayfa', () => { const s = data.settings; return [el('h2', {}, 'Ana sayfa'), form([
      photo('logo', 'Logo', s.logo, { logo: true, removable: true, hint: 'Arka planı şeffaf PNG en iyi sonucu verir. Kaldırırsanız hazır logo kullanılır.' }),
      g2(field('brand', 'Firma adı', s.brand, { max: 40, req: true }), field('slogan', 'Slogan', s.slogan, { max: 80 })),
      sec('Giriş bölümü', photo('hero_image', 'Büyük fotoğraf', s.hero_image, { hint: 'Yatay fotoğraf seçin. Yazı solda durduğu için çatı sağ tarafta olmalı.' }), field('hero_kicker', 'Üst satır', s.hero_kicker, { max: 80 }), field('hero_text', 'Tanıtım yazısı', s.hero_text, { rows: 2, max: 160 }),
        g2(...[1, 2, 3, 4].map((i) => field('feature_' + i, `${i}. özellik`, s['feature_' + i], { max: 30 })))),
      sec('Hakkımızda', photo('about_image', 'Hakkımızda fotoğrafı', s.about_image), field('about_title', 'Başlık', s.about_title, { max: 60 }), field('about_text', 'Yazı', s.about_text, { rows: 6, max: 3000 }), g2(...[1, 2, 3].map((i) => field('about_badge_' + i, `${i}. madde`, s['about_badge_' + i], { max: 30 })))),
    ], saveSettings)]; }],
    hizmet: ['Hizmetler', () => listView('hizmetler', 'services', 'Hizmet', (x) => [
      photo('image', 'Fotoğraf', x.image, { removable: true }), field('title', 'Hizmet adı', x.title, { max: 80, req: true }), field('summary', 'Kısa açıklama', x.summary, { rows: 2, max: 300, hint: 'Hizmet sayfasının başında ve Google sonuçlarında görünür.' }),
      field('body', 'Ayrıntılı açıklama', x.body, { rows: 14, max: 8000, hint: 'Paragraflar arasında boş satır bırakın. Maddeli liste için satıra "- " ile başlayın.' })], (x) => x.image, (x) => x.summary)],
    proje: ['Projeler', () => listView('projeler', 'projects', 'Proje', (x) => [
      field('title', 'Proje adı', x.title, { max: 120, req: true, ph: 'Mamak, 180 m² çatı aktarma' }), g2(photo('before_image', 'Öncesi fotoğrafı', x.before_image, { removable: true }), photo('after_image', 'Sonrası fotoğrafı', x.after_image, { removable: true })), field('note', 'Not', x.note, { max: 300, hint: 'Fotoğrafın altında küçük yazıyla görünür. Boş bırakabilirsiniz.' })], (x) => x.after_image || x.before_image, (x) => x.note)],
    iletisim: ['İletişim', () => { const s = data.settings; return [el('h2', {}, 'İletişim bilgileri'), form([
      g2(field('phone', 'Telefon', s.phone, { type: 'tel', max: 20, req: true }), field('contact_person', 'Yetkili', s.contact_person, { max: 60 })),
      g2(field('whatsapp', 'WhatsApp numarası', s.whatsapp, { type: 'tel', max: 20, req: true }), field('instagram', 'Instagram', s.instagram, { ph: 'kullaniciadi', hint: 'Kullanıcı adı veya bağlantı yazın. Boşsa sitede Instagram düğmesi görünmez.' })),
      field('whatsapp_message', 'WhatsApp hazır mesajı', s.whatsapp_message, { rows: 2 }),
      sec('Adres', g2(field('address_1', 'Cadde ve numara', s.address_1, { max: 100 }), field('address_2', 'Mahalle, ilçe / il', s.address_2, { max: 100 })), field('map_url', 'Google Haritalar bağlantısı', s.map_url, { hint: 'Boşsa yol tarifi adrese göre açılır. İşletmeniz haritada kayıtlıysa paylaşım bağlantısını yapıştırın.' })),
      sec('Çalışma saatleri', g2(field('hours_1', '1. satır', s.hours_1, { max: 60 }), field('hours_2', '2. satır', s.hours_2, { max: 60 }))),
    ], saveSettings)]; }],
    seo: ['Google (SEO)', () => { const s = data.settings; return [el('h2', {}, 'Google görünümü'), form([
      field('seo_title', 'Sayfa başlığı', s.seo_title, { max: 120, hint: "Google'da mavi yazıyla çıkar. 60 karakteri geçmemesi iyi olur." }), field('seo_description', 'Açıklama', s.seo_description, { rows: 3, max: 320, hint: 'Başlığın altında çıkar. 155 karakter civarı idealdir.' }),
    ], saveSettings)]; }],
    sifre: ['Şifre', () => {
      const pw = (name, label, ac, hint) => el('label', {}, label, el('input', { type: 'password', name, required: true, maxLength: 200, autocomplete: ac }), hint && el('small', {}, hint));
      return [el('h2', {}, 'Şifre değiştir'), form([
        pw('eski', 'Şu anki şifre', 'current-password'),
        pw('yeni', 'Yeni şifre', 'new-password', 'En az 8 karakter. Harf ve rakam karıştırın.'),
        pw('tekrar', 'Yeni şifre (tekrar)', 'new-password'),
        el('p', {}, el('small', {}, 'Şifre değişince diğer cihazlardaki açık oturumlar kapanır.')),
      ], async (v) => {
        if (v.yeni !== v.tekrar) throw new Error('Yeni şifreler birbirini tutmuyor.');
        await api('sifre', 'PUT', { eski: v.eski, yeni: v.yeni });
        setTimeout(() => { show(); toast('Şifre değişti. Yeni şifrenizi not alın.'); });
      })];
    }],
  };

  function listView(path, key, noun, fields, pic, sub) {
    const list = data[key];
    const edit = (x) => { main.replaceChildren(el('h2', {}, x.id ? `${noun} düzenle` : `Yeni ${noun.toLocaleLowerCase('tr')}`), form(fields(x), async (v) => {
      const r = await api(path + (x.id ? '/' + x.id : ''), x.id ? 'PUT' : 'POST', v), i = list.findIndex((y) => y.id === r.id); i < 0 ? list.push(r) : (list[i] = r);
    }, show)); scrollTo(0, 0); };
    const move = async (i, d) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; try { await api(path + '/sirala', 'PUT', { ids: n.map((x) => x.id) }); data[key] = n; show(); } catch (e) { toast(e.message, true); } };
    const del = async (x) => { if (!confirm(`"${x.title}" silinsin mi? Bu işlem geri alınamaz.`)) return; try { await api(`${path}/${x.id}`, 'DELETE'); data[key] = list.filter((y) => y !== x); toast('Silindi.'); show(); } catch (e) { toast(e.message, true); } };
    return [el('div', { className: 'top' }, el('h2', {}, noun === 'Proje' ? 'Projeler' : 'Hizmetler'), el('button', { className: 'b y', onclick: () => edit({}) }, `${noun} ekle`)),
      noun === 'Proje' && list.some((x) => x.note === 'Örnek uygulama görseli') && el('p', { className: 'warn' }, 'Hazır gelen projeler örnektir. Kendi işlerinizin fotoğraflarını ekleyip örnekleri silin.'),
      ...(list.length ? list.map((x, i) => el('div', { className: 'item' }, pic(x) ? el('img', { src: pic(x), alt: '' }) : el('div', { className: 'no' }), el('div', { className: 'tx' }, el('h3', {}, x.title), el('small', {}, sub(x))),
        el('div', { className: 'act' }, el('button', { className: 'b s', disabled: !i, onclick: () => move(i, -1), 'aria-label': `${x.title} yukarı taşı` }, '↑'), el('button', { className: 'b s', disabled: i === list.length - 1, onclick: () => move(i, 1), 'aria-label': `${x.title} aşağı taşı` }, '↓'), el('button', { className: 'b g', onclick: () => edit(x) }, 'Düzenle'), el('button', { className: 'b d g', onclick: () => del(x) }, 'Sil')))) : [el('p', {}, `Henüz ${noun.toLocaleLowerCase('tr')} yok. İlkini eklemek için yukarıdaki düğmeyi kullanın.`)])];
  }

  let main, tabs;
  const show = () => { main.replaceChildren(...views[tab][1]().filter(Boolean)); [...tabs.children].forEach((b) => (b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); scrollTo(0, 0); };
  function panel() {
    main = el('main', { className: 'main' });
    tabs = el('nav', { className: 'tabs', 'aria-label': 'Panel bölümleri' }, Object.entries(views).map(([k, [t]]) => { const b = el('button', { onclick: () => { if (leave()) { dirty = false; tab = k; show(); } } }, t); b.dataset.t = k; return b; }));
    app.replaceChildren(el('header', { className: 'head' }, el('div', { className: 'hrow' }, el('h1', {}, 'Yönetim paneli'), el('a', { className: 'b', href: '/', target: '_blank' }, 'Siteyi gör'), el('button', { className: 'b', onclick: async () => { if (!leave()) return; dirty = false; try { await api('cikis', 'POST'); loginView(); } catch (e) { toast(e.message, true); } } }, 'Çıkış')), tabs), main);
    show();
  }
  function loginView(msg = '') {
    dirty = false;
    const err = el('p', { className: 'err', role: 'alert' }, msg), pw = el('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true, id: 'pw' }), btn = el('button', { className: 'b y' }, 'Giriş yap');
    const eye = el('button', { type: 'button', onclick: () => { const h = pw.type === 'password'; pw.type = h ? 'text' : 'password'; eye.textContent = h ? 'Gizle' : 'Göster'; } }, 'Göster');
    app.replaceChildren(el('div', { className: 'login' }, el('form', { onsubmit: async (e) => { e.preventDefault(); btn.disabled = true; err.textContent = ''; try { await api('giris', 'POST', { password: pw.value }); data = await api('icerik'); panel(); } catch (x) { err.textContent = x.message; } btn.disabled = false; } },
      el('h1', {}, 'Yönetim paneli'), el('div', { className: 'fld' }, el('label', { htmlFor: 'pw' }, 'Şifre'), el('div', { className: 'pw' }, pw, eye)), err, btn))); pw.focus();
  }
  fetch('/api/icerik').then(async (r) => { if (r.ok) { data = await r.json(); panel(); } else loginView(); }).catch(() => loginView('Sunucuya ulaşılamadı.'));
})();
