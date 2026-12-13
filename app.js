/* Canlı Defter — app logic: router, reader, retrieval practice, Leitner, labs */
'use strict';
const $ = (s, el=document) => el.querySelector(s);
const L = (tr, en) => langMode()==='en' ? en : tr;
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const store = {
  get(k, d){ try{ return JSON.parse(localStorage.getItem('cd.'+k)) ?? d }catch{ return d } },
  set(k, v){ localStorage.setItem('cd.'+k, JSON.stringify(v)) }
};
const B = window.BOOK;
const ALLQ = B.chapters.flatMap(c => c.questions.map((q,i)=>({...q, id:`c${c.n}q${i}`, ch:c.n})));

/* ---------- language detection ---------- */
const TRW = /\b(bir|ve|ile|için|bu|şu|değildir|olarak|her|hangi|sonra|önce|göre|daha|çok|ise|gibi|kadar|içinde|üzerinde|yapar|kullanır|taşır|bulunur|sağlar|oluşur|göst|hangi|etkiler|değiş|sayesinde|yardımıyla)\b/g;
const ENW = /\b(the|and|of|is|are|in|to|a|an|which|for|with|that|this|from|when|into|can|must|may|both|each|becomes?|found|supports?|infer)\b/gi;
function langOf(t){
  const tr = (t.match(TRW)||[]).length + (t.match(/[çğıöşü]/g)||[]).length*1.5;
  const en = (t.match(ENW)||[]).length;
  if (en >= tr && tr < 3) return 'en';
  if (tr > en + 1) return 'tr';
  return 'mix';
}

/* ---------- Leitner ---------- */
const BOX_DAYS = [0, 1, 2, 4, 9, 30]; // box 0 = retest today
function leitner(){ return store.get('leitner', {}) }
function schedule(id, ok, conf){ // conf: 0 unsure .. 2 sure
  const L = leitner(); const cur = L[id] || {box:0};
  let b = ok ? Math.min(5, Math.max(1, cur.box + (conf===2?2:1))) : 0;
  const due = Date.now() + (b===0 ? 10*60*1000 : BOX_DAYS[b]*864e5);
  L[id] = {box:b, due}; store.set('leitner', L);
}
const dueList = () => ALLQ.filter(q => { const e = leitner()[q.id]; return e && e.due <= Date.now(); });

/* ---------- progress / errors ---------- */
const seen = () => store.get('seen', {});           // {"3:12": true} chapter:page
const markSeen = (ch,pg) => { const s = seen(); s[ch+':'+pg]=true; store.set('seen', s); };
const errs = () => store.get('errors', []);
function logErr(q){ const l = errs(); if(!l.find(e=>e.id===q.id)){ l.unshift({id:q.id, ch:q.ch, page:q.page, when:Date.now(), stem:(q.stem_tr||q.stem_en||'').slice(0,140)}); store.set('errors', l.slice(0,200)); } }

/* ---------- chrome ---------- */
function toolbar(extra=[]){
  const due = dueList().length;
  const en = langMode() === 'en';
  $('#toolbar').innerHTML = `
    <div class="seg" role="group" aria-label="Dil / language">
      ${['tr','both','en'].map(m=>`<button data-lang="${m}" class="${langMode()===m?'on':''}">${{tr:'TR',both:'TR+EN',en:'EN'}[m]}</button>`).join('')}
    </div>
    <a class="btn ghost" href="#/cards">🃏 ${due?`<span class="badge">${due}</span>`:(en?'Review':'Tekrar')}</a>
    <a class="btn ghost" href="#/quiz">🎓 ${en?'Exam':'Deneme'}</a>
    <a class="btn ghost" href="#/errors">${en?'Error log':'Hata Defteri'}${errs().length?` <span class="badge">${errs().length}</span>`:''}</a>
    <a class="btn ghost" href="#/about">👤 ${en?'About':'Hakkında'}</a>
    ...${''}${''}`.replace('...','');
  $$('#toolbar [data-lang]').forEach(b => b.onclick = () => { store.set('lang', b.dataset.lang); applyLang(); toolbar(); const v=currentView; render(); });
  $$('#toolbar a').forEach(a => {}); // hash links native
}
const langMode = () => store.get('lang', 'tr'); // research: L2 vocab — L1 exam language first, L2 on-demand scaffold (Webb & Chang 2015)
function applyLang(){ document.body.dataset.lang = langMode(); }

/* ---------- reveal on scroll ---------- */
let io;
function revealize(root){
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }}), {threshold:.08});
  $$('.blk,.chcard,.qcard', root).forEach((el,i) => { el.style.transitionDelay = Math.min(i*40, 350)+'ms'; io.observe(el); });
}

/* ---------- views ---------- */
const app = $('#app');
let currentView = '#/';
function go(hash){ if(location.hash===hash) render(); else location.hash = hash; }

function render(){
  currentView = location.hash || '#/';
  const m = /^#\/ch\/(\d+)/.exec(currentView);
  if (currentView.startsWith('#/cards')) viewCards();
  else if (currentView.startsWith('#/about')) viewAbout();
  else if (currentView.startsWith('#/quiz')) viewExam();
  else if (currentView.startsWith('#/errors')) viewErrors();
  else if (currentView.startsWith('#/lab/')) viewLab();
  else if (m) viewChapter(+m[1]);
  else viewHome();
  window.scrollTo({top:0});
  revealize(app);
}
window.addEventListener('hashchange', render);

function viewHome(){
  const s = seen();
  const totalPages = B.chapters.reduce((a,c)=>a+c.pages.length,0);
  const seenCount = Object.keys(s).length;
  const due = dueList().length;
  app.innerHTML = `
  <section class="hero">
    <div class="kicker">TYT Biology · ${new Date().getFullYear()+'–'+(new Date().getFullYear()+1)} · Malek Aldrea</div>
    <h1>${L('Okuma değil, <em>hatırlama</em> defteri', 'Not a reading log — a <em>remembering</em> system')}</h1>
    <p>${L('Kitabın 8 bölümü, <b>kanıtlanmış öğrenme bilimi</b> ile yeniden düzenlendi: parçalı okuma, aktif hatırlama, aralıklı tekrar ve hata takibi. Türkçe soru dilini korur, İngilizce desteği tek dokunuşta açar.', 'All 8 chapters rebuilt on <b>evidence-based learning science</b>: chunked reading, active recall, spaced repetition and error tracking. Turkish keeps the exam language; English is one tap away.')}</p>
    <div class="stats">
      <div class="stat"><b>${Math.round(100*seenCount/totalPages)}%</b><span>${L(`okunan sayfa (${seenCount}/${totalPages})`, `pages read (${seenCount}/${totalPages})`)}</span></div>
      <div class="stat"><b>${due}</b><span>${L('bugünkü tekrar (bilimsel aralıklı)', 'due today (spaced repetition)')}</span></div>
      <div class="stat"><b>${errs().length}</b><span>${L('hata defterinde', 'in your error log')}</span></div>
      <div class="stat"><b>${ALLQ.length}</b><span>${L('çözümlü soru + çıkarım merceği', 'worked questions + inference lens')}</span></div>
      <div class="stat"><b>${masteryPct()}%</b><span>${L('öğrenme gücü (tekrar takvimi gücü — okuma değil, hatırlama)', 'mastery (recall-schedule strength — remembering, not reading)')}</span></div>
    </div>
    <p style="margin-top:16px"><a class="btn pri" href="#/ch/${nextChapter()}">${L('Devam et → Bölüm', 'Continue → Chapter')} ${nextChapter()}</a>
      <button class="btn ghost" id="exportBtn" title="JSON export — verilerini yedekle">💾 ${L('Yedek al','Backup')}</button>
      <button class="btn ghost" id="importBtn">↺ ${L('Yükle','Load')}</button><input type="file" id="importFile" accept=".json" hidden></p>
  </section>
  <div class="map">${B.chapters.map((c,i)=>{
    const total = c.pages.length, dn = c.pages.filter(p=>s[c.n+':'+p.page]).length;
    const pct = Math.round(100*dn/total);
    const cDue = dueList().filter(q=>q.ch===c.n).length;
    return `<a class="chcard" href="#/ch/${c.n}" style="transition-delay:${i*55}ms">
      ${cDue?`<span class="badge duechip">${cDue} 🔁</span>`:''}
      <span class="num">${String(c.n).padStart(2,'0')}</span>
      <div class="glyph">${{life:'🌱',molecules:'⚗️',cell:'🔬',transport:'💧',tree:'🌳',divide:'➗',genes:'🧬',eco:'🌍'}[c.icon]}</div>
      <h3>${langMode()==='en' ? esc(c.en) : esc(c.tr)}</h3>${langMode()==='en' ? '' : `<div class="en">${c.en}</div>`}
      <div class="meta"><div class="progbar"><i style="width:${pct}%"></i></div><span>${pct}% · ${c.questions.length} ${L('soru','questions')}</span></div>
    </a>`;}).join('')}
  </div>
  <section class="lab" style="margin-top:26px">
    <h3>🧪 ${L('Laboratuvarlar — animate edilmiş kavramlar','Labs — animated concepts')}</h3>
    <p class="sub">${L('Çift-kodlama (dual coding): kavramı hem kelimeden hem hareketli görüntüden kodla. Animasyon süs değil, nedeni gösterir.','Dual coding: encode every concept as words AND motion. The animation is not decoration — it shows the cause.')}</p>
    <div class="row"><a class="btn" href="#/lab/osmos">💧 ${L('Osmoz simülasyonu','Osmosis simulation')}</a><a class="btn" href="#/lab/mitosis">➗ ${L('Mitoz aşamaları','Mitosis phases')}</a><a class="btn" href="#/lab/punnett">🧬 ${L('Punnett karesi','Punnett square')}</a></div>
  </section>`;
  toolbar();
  $('#exportBtn')?.addEventListener('click', () => {
    const data = {}; for (let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); if (k.startsWith('cd.')) data[k] = localStorage.getItem(k); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'}));
    a.download = 'canli-defter-yedek-' + new Date().toISOString().slice(0,10) + '.json'; a.click();
  });
  $('#importBtn')?.addEventListener('click', () => $('#importFile').click());
  $('#importFile')?.addEventListener('change', e => { const f = e.target.files[0]; if(!f) return;
    f.text().then(t => { const d = JSON.parse(t); Object.entries(d).forEach(([k,v]) => localStorage.setItem(k,v)); render(); }); });
}
function masteryPct(){ const L = leitner(); let s = 0; ALLQ.forEach(q => { s += Math.min(1, ((L[q.id]?.box)||0) / 3); }); return Math.round(100 * s / ALLQ.length); }
function nextChapter(){ const s = seen(); const c = B.chapters.find(c=>c.pages.some(p=>!s[c.n+':'+p.page])); return c?c.n:1; }

/* ---------- chapter reader ---------- */
function viewChapter(n){
  const c = B.chapters.find(x=>x.n===n); if(!c) return go('#/');
  let idx = +( /\/p\/(\d+)/.exec(currentView)?.[1] ?? firstUnseen(c) );
  idx = Math.max(0, Math.min(c.pages.length-1, idx));
  const page = c.pages[idx];
  const s = seen(); markSeen(n, page.page);
  const body = (page.items||[]).map(it => blockHTML(it)).join('');
  app.innerHTML = `
    <div class="chhead"><canvas id="chmotif" width="220" height="220"></canvas>
      <div class="supp-flag">${page.supp?L('Konu Eki','Supplement'):L('Sayfa','Page')+' '+String(page.page).padStart(3,'0')}</div>
      <h2>${String(c.n).padStart(2,'0')} · ${langMode()==='en' ? esc(c.en) : esc(c.tr)}</h2>${langMode()==='en' ? '' : `<p class="en">${esc(c.en)}</p>`}
      <div class="pager">
        <div class="dots" title="${L('Sayfalar','Pages')}">${c.pages.map((p,i)=>`<i class="${s[c.n+':'+p.page]?'seen':''} ${i===idx?'cur':''}" data-pg="${i}"></i>`).join('')}</div>
        <div style="display:flex;gap:8px">
          ${c.questions.length?`<a class="btn ghost" href="#/ch/${n}#qs">❓ ${L('Bu bölümün soruları','This chapter\'s questions')}</a>`:''}
          <button class="btn ghost" id="prevP" ${idx===0?'disabled style=opacity:.4':''}>←</button>
          <button class="btn pri" id="nextP">${idx===c.pages.length-1?L('Bölüm bitti ✓','Chapter done ✓'):L('Sonraki →','Next →')}</button>
        </div>
      </div>
    </div>
    <div class="blocks">${body}</div>
    ${c.questions.length && page.page%4===1 ? qcardHTML(pickQfor(c, idx)) : ''}
    <div id="qslot"></div>`;
  $$('.dots i').forEach(d => d.onclick = () => { location.hash = `#/ch/${n}/p/${+d.dataset.pg}`; });
  $('#prevP')?.addEventListener('click', ()=>{ location.hash = `#/ch/${n}/p/${idx-1}`; });
  $('#nextP')?.addEventListener('click', ()=>{ if(idx<c.pages.length-1) location.hash = `#/ch/${n}/p/${idx+1}`; else go('#/'); });
  bindQcards();
  motif(c.icon);
  toolbar();
  if (location.hash.endsWith('#qs')) $('#qslot')?.scrollIntoView();
}
function firstUnseen(c){ const s = seen(); const i = c.pages.findIndex(p=>!s[c.n+':'+p.page]); return i<0?0:i; }
function pickQfor(c, idx){ const qs = ALLQ.filter(q => q.ch === c.n); return qs.length ? qs[idx % qs.length] : null; }

function blockHTML(it){
  const mode = langMode();
  if (it.t === 'h'){
    const parts = (it.text||'').split(' / ');
    return `<div class="blk head">${esc(mode==='en' && parts.length>1 ? parts.slice(-1)[0].trim() : it.text)}</div>`;
  }
  const tr = it.tr || '', en = it.en || '';
  if (!tr && !en) return '';
  if (!en) return `<div class="blk para${mode==='en'?' trdim':''}">${esc(tr)}</div>`;
  if (!tr) return `<div class="blk para">${esc(en)}</div>`;
  if (mode === 'en') return `<div class="blk para">${esc(en)}</div>`;
  return `<div class="blk para tr-main">${esc(tr)}<span class="enmirror">${esc(en)}</span></div>`;
}
/* stem of a question, respecting language mode (data is pre-aligned TR/EN) */
function pick(tr, en){ return langMode()==='en' ? (en || tr || '') : (tr || en || ''); }
function tkText(t){ const p = String(t||'').split('|'); return langMode()==='en' ? (p[1]||p[0]) : p[0]; }
function stemHTML(q){
  const mode = langMode();
  if (mode === 'en' && q.stem_en) return `<p class="stem">${esc(q.stem_en)}</p>`;
  return `<p class="stem">${esc(q.stem_tr || q.stem_en || '')}</p>${q.stem_en && mode!=='tr' ? `<p class="stem-en">${esc(q.stem_en)}</p>` : ''}${q.stem_en && mode==='tr' ? `<p class="stem-en en-only">${esc(q.stem_en)}</p>` : ''}`;
}
function splitBilingual(b){
  // find a sentence start beginning with an EN function word
  const re = /(?:^|(?<=[.!?]))\s*(?=(The|This|These|An\s|A\s|It\s|They|Which|When|Both|Each|Water|Cells|Proteins|DNA|An amino|A researcher|A student)\b)/g;
  let m, first = -1;
  while ((m = re.exec(b))) { const tail = b.slice(m.index); if ((tail.match(ENW)||[]).length >= 4 && (tail.match(TRW)||[]).length <= 1) { first = m.index; break; } }
  if (first > 20) { const tr = b.slice(0,first).trim(), en = b.slice(first).trim();
    if (langOf(tr)!=='en' && langOf(en)==='en') return {tr, en}; }
  return null;
}
const esc = t => t.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- question card (retrieval + self-explanation) ---------- */
function qcardHTML(q){
  if (!q) return '';
  const opts = (q.options && q.options.length>=4) ? q.options : null;
  return `<div class="qwrap"><div class="qcard" data-qid="${q.id}">
    <div class="src">❓ ${L('Çözümlü soru','Worked question')} · ${L('Sayfa','Page')} ${q.page} · ${L('önce KENDİN cevapla — denemeden önce hatırlamak, okumaktan 2× güçlü iz bırakır','answer it YOURSELF first — recall leaves a 2× stronger trace than re-reading')}</div>
    ${stemHTML(q)}
    ${opts ? opts.map(o=>{ const L = langMode()==='en' && o.en ? o.en : o.tr; return `<button class="opt" data-i="${o.l}">${o.l}) ${esc(L)}</button>`; }).join('')
      : `<button class="btn pri reveal-answer">◉ ${L('Cevabımı düşündüm — göster','I\'ve answered — show me')}</button>`}
    <div class="reveal why"><h4>${L('Çözüm mantığı','Reasoning')}</h4><p>${esc(langMode()==='en' && q.reason_en ? q.reason_en : (q.reason_tr||'—'))}</p></div>
    <div class="reveal"><div class="takeaway"><b>${L('CEVAP','ANSWER')}: ${q.answer||'—'}</b>${q.takeaway?` · 💡 ${esc(q.takeaway)}`:''}</div></div>
    <div class="reveal selfprompt">${L('✍️ Neden bu cevap? Kendi cümlenle tek satır yaz (kendi kendine açıklama = en ucuz hafıza hilesi):','✍️ Why this answer? One sentence in your own words (self-explanation = the cheapest memory hack):')}<textarea data-note></textarea></div>
    <div class="reveal conf"><span style="font-size:13px;color:var(--ink-soft);align-self:center">${L('Ne kadar emindin?','How sure were you?')}</span>
      <button class="btn" data-conf="0">🤔 ${L('Tahmin','Guess')}</button><button class="btn" data-conf="1">🙂 ${L('Eminim','Sure')}</button><button class="btn" data-conf="2">😎 ${L('Çok emin','Very sure')}</button></div>
  </div></div>`;
}
function bindQcards(){
  $$('.qcard').forEach(card => {
    const q = ALLQ.find(x=>x.id===card.dataset.qid); if(!q) return;
    let chosen = null;
    const show = sel => { $$('.reveal', card).forEach((r,i)=>{ if(sel==null||i<=sel) r.classList.add('show'); }); };
    $$('.opt', card).forEach(o => o.onclick = () => {
      if (chosen) return; chosen = o.dataset.i;
      $$('.opt', card).forEach(b => { if(b.dataset.i===q.answer) b.classList.add('right'); else if(b===o && chosen!==q.answer) b.classList.add('wrong'); else b.classList.add('dim'); });
      const ok = chosen===q.answer; if(!ok) logErr(q);
      show(1); if(ok) show(3);
      if(!ok) setTimeout(()=>{ $$('.reveal.why',card)[0]?.classList.add('show'); }, 650); // feedback timing: let them feel the miss first
    });
    $('.reveal-answer', card)?.addEventListener('click', e => { e.target.style.display='none'; show(0); });
    $$('.conf .btn', card).forEach(b => b.onclick = () => {
      const ok = chosen ? chosen===q.answer : true;
      schedule(q.id, ok, +b.dataset.conf);
      $$('.conf', card).forEach(c=>c.style.opacity=.45); b.style.opacity=1;
      b.insertAdjacentHTML('afterend','<span style="font-size:12.5px;color:var(--green)">✓ '+(langMode()==='en'?'Scheduled':'Takvime alındı')+'</span>');
    });
  });
}

/* ---------- flashcards (Leitner recall) ---------- */
function viewCards(){
  const due = dueList();
  app.innerHTML = `<section class="hero"><div class="kicker">${L('Aralıklı tekrar / spaced repetition','Spaced repetition')}</div>
    <h1>${due.length?`${L('Bugün','Due today')} <em>${due.length}</em> ${L('kart','cards')}`:L('Tekrar yok 🎉','Nothing due 🎉')}</h1>
    <p>${L('Bilimsel aralıklar: bugün hatırladığın bilgi 1→2→4→9→30 gün sonra tekrar sorulur. Zor kartlar erkene döner.','Evidence-based intervals: what you recall today returns in 1→2→4→9→30 days. Hard cards come back sooner.')}</p></section>
    <div id="cardslot">${due.length ? cardHTML(due[0], due.length) : `<p style="text-align:center"><a class="btn pri" href="#/">${L('Kitaba dön','Back to the book')}</a></p>`}</div>`;
  bindCardCycle(due);
  toolbar();
}
function cardHTML(q, left){
  return `<div class="qwrap"><div class="qcard" data-qid="${q.id}">
    <div class="src">🃏 ${L('Hatırlama kartı','Recall card')} · ${L('Bölüm','Chapter')} ${q.ch} · ${L('Sayfa','Page')} ${q.page} · ${left} ${L('kaldı','left')}${left>1?` — ${L('önce hatırlamaya ÇALIŞ','try to recall FIRST')}`:''}</div>
    ${stemHTML(q)}
    <button class="btn pri reveal-answer" style="margin-top:8px">${L('Cevabı aç','Reveal answer')}</button>
    <div class="reveal why"><h4>${L('Cevap','Answer')} ${q.answer||''}</h4><p>${esc(pick(q.reason_tr, q.reason_en) || q.stem_en || '')}</p>
      ${q.takeaway?`<div class="takeaway">💡 ${esc(tkText(q.takeaway))}</div>`:''}</div>
    <div class="reveal conf"><span style="font-size:13px;color:var(--ink-soft);align-self:center">${L('Nasıl geçti?','How did it go?')}</span>
      <button class="btn" data-conf="-1">😵 ${L('Zordu','Hard')}</button><button class="btn" data-conf="0">🙂 ${L('İyiydi','Okay')}</button><button class="btn" data-conf="1">😎 ${L('Kolaydı','Easy')}</button></div>
  </div></div>`;
}
function bindCardCycle(due){
  const slot = $('#cardslot'); if(!slot || !due.length) return;
  let i = 0;
  const bind = () => {
    const card = $('.qcard', slot); if(!card) return;
    const q = due[i];
    const showRev = () => { $$('.reveal', card).forEach(r=>r.classList.add('show')); };
    $('.reveal-answer', card)?.addEventListener('click', e => { e.target.style.display='none'; showRev(); });
    $$('.conf .btn', card).forEach(b => b.onclick = () => {
      const c = +b.dataset.conf;
      schedule(q.id, c>=0, c>0?2:c===0?1:0);
      if (c<0) logErr(q);
      i++;
      slot.innerHTML = i < due.length ? cardHTML(due[i], due.length-i) : `<section class="hero"><h1>Hepsi bitti ✨</h1><p>Yarının kartları takvimde. Şimdi en güçlü unutkanlık anında tekrar ettin.</p><p><a class="btn pri" href="#/">Dönerken bölüm oku →</a></p></section>`;
      bind();
    });
    revealize(slot);
  };
  bind();
}

/* ---------- exam mode (interleaved) ---------- */
function viewExam(){
  const set = store.get('exam', null) || pickExam();
  store.set('exam', set);
  let n = 0, score = 0, answers = [];
  app.innerHTML = `<section class="hero"><div class="kicker">${L('Deneme / mixed exam','Mixed exam')}</div><h1>${L('Karışık <em>deneme</em>','Mixed <em>exam</em>')}</h1>
    <p>${L('Bölümler karışık gelir — interleaving, sınav günündeymiş gibi hangi bilgiyi çağıracağını da sana seçtirir.','Chapters arrive shuffled — interleaving forces you to choose which knowledge to call on, like exam day.')}</p></section><div id="examslot"></div>`;
  const slot = $('#examslot');
  const draw = () => {
    if (n >= set.length){
      slot.innerHTML = `<section class="hero"><h1>${score}/${set.length}</h1><p>${score/set.length>=.7?L('TYT standardında gidiyorsun 💪','On TYT standard 💪'):L('Hatalar deftere düştü — oralardan başla.','Misses went to your error log — start there.')}</p>
        <p><a class="btn pri" href="#/errors">${L('Hataları incele →','Review errors →')}</a> <button class="btn" id="again">${L('Yeni set','New set')}</button></p></section>`;
      $('#again').onclick = () => { store.set('exam', pickExam()); render(); };
      return;
    }
    const q = ALLQ.find(x=>x.id===set[n]);
    slot.innerHTML = `<div style="font-size:13px;color:var(--ink-faint);margin:8px 0">${n+1}/${set.length} · Bölüm ${q.ch}</div>` + qcardHTML(q).replace('data-qid', 'data-qid');
    bindQcards();
    const card = $('.qcard', slot);
    const conf = $('.conf', card);
    const orig = $$('.conf .btn', card);
    orig.forEach(b => b.addEventListener('click', () => { n++; setTimeout(draw, 250); }, {once:true}));
    revealize(slot);
  };
  draw(); toolbar();
}
function pickExam(){ const pool=[...ALLQ].sort(()=>Math.random()-.5).slice(0,10); return pool.map(q=>q.id); }

/* ---------- error log ---------- */
function viewErrors(){
  const l = errs();
  app.innerHTML = `<section class="hero"><div class="kicker">${L('Hata defteri / error log','Error log')}</div><h1>${L('Hataların <em>en iyi öğretmenin</em>','Your mistakes are the <em>best teachers</em>')}</h1>
    <p>${L('Kitabın sonundaki defterin dijitali: yanlışlarını burada topla, kartlara karışsın.','The book\'s end-matter notebook, digitized: your misses gather here and feed the cards.')}</p></section>
    <div class="qwrap">${l.length ? l.map(e=>{ const q = ALLQ.find(x=>x.id===e.id);
      return `<div class="qcard" style="opacity:.95"><div class="src">${L('Bölüm','Chapter')} ${e.ch} · ${L('Sayfa','Page')} ${e.page} · ${new Date(e.when).toLocaleDateString('tr')}</div>
      <p class="stem">${esc((e.stem||'').slice(0,240))}</p>${q?`<p style="font-size:14px;color:var(--ink-soft)"><b>${q.answer}</b> · ${esc(q.reason_tr||'')}</p>`:''}</div>`;}).join('')
      : `<p style="text-align:center;color:var(--ink-soft)">${L('Henüz hata yok. Soru çözünce dolacak.','No errors yet. Solve questions and they will appear.')}</p>`}
    </div>
    ${l.length?`<p style="margin-top:18px"><button class="btn ghost" id="wipe">${L('Defteri temizle','Clear log')}</button></p>`:''}`;
  $('#wipe')?.addEventListener('click', ()=>{ store.set('errors', []); render(); });
  toolbar();
}

/* ---------- labs ---------- */
function viewLab(){
  const kind = location.hash.split('/')[2];
  app.innerHTML = `<section class="hero"><div class="kicker">${L('Laboratuvar','Lab')}</div><h1 id="labtitle"></h1></section><div id="labslot"></div><p style="margin-top:14px"><a class="btn ghost" href="#/">← ${L('Haritaya dön','Back to map')}</a></p>`;
  if (kind==='osmos') labOsmos(); else if (kind==='mitosis') labMitosis(); else if (kind==='punnett') labPunnett();
  toolbar();
}
function labOsmos(){
  $('#labtitle').textContent = L('💧 Osmoz — su neden tuzun peşinden gider?', '💧 Osmosis — why does water chase the salt?');
  $('#labslot').innerHTML = `<div class="lab"><canvas id="osm" height="260"></canvas>
    <div class="row"><label style="font-size:13.5px">${L('Sağ taraftaki tuz:','Salt on the right:')} <input id="salt" type="range" min="0" max="100" value="60" style="width:180px;vertical-align:middle"></label>
    <button class="btn" id="pump">${L('Çözeltiyi eşitle','Equalize the solution')}</button></div>
    <p class="obs" id="osmobs"></p></div>
    <div class="qcard"><div class="src">${L('Neden önemli?','Why it matters?')}</div><p class="stem">${L('Bol su → az su yönüne (çok çözeltiden az çözeltiye) su geçişi = osmoz. Hücre tuzlu suya girerse sitoplazma su kaybeder (plazmoliz). Şimdi kaydıracı oyna ve su akışının yönünü tahmin et — sonra izle.', 'Water flows from where water is plentiful to where it is scarce (from dilute to concentrated solution) = osmosis. If a cell enters salty water, the cytoplasm loses water (plasmolysis). Now play with the slider and predict the direction of flow — then watch.')}</p></div>`;
  const cv = $('#osm'), cx = cv.getContext('2d'); let parts = [], salt = 60, W;
  const fit = () => { W = cv.clientWidth; cv.width = W; cv.height = 260; };
  fit(); window.addEventListener('resize', fit);
  const R = () => Math.random();
  const seed = () => { parts = []; for (let i=0;i<240;i++) parts.push({x:R()*W, y:R()*260, side:0, kind:'w', vx:0, vy:0});
    for (let i=0;i<salt*0.4;i++) parts.push({x:W*0.55+R()*W*0.42, y:R()*260, kind:'s', vx:0, vy:0});
    for (let i=0;i<24;i++) parts.push({x:R()*W*0.45, y:R()*260, kind:'s', vx:0, vy:0}); };
  seed();
  $('#salt').oninput = e => { salt = +e.target.value; seed(); };
  $('#pump').onclick = seed;
  const MX = () => W*0.5;
  function tick(){
    if (!document.body.contains(cv) || location.hash !== '#/lab/osmos') return;
    cx.clearRect(0,0,W,260);
    cx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--blue-soft'); cx.fillRect(0,0,W,260);
    // membrane
    cx.strokeStyle = '#888'; cx.setLineDash([6,7]); cx.beginPath(); cx.moveTo(MX(),0); cx.lineTo(MX(),260); cx.stroke(); cx.setLineDash([]);
    let flow = 0;
    for (const p of parts){
      p.x += (R()-.5)*2.4; p.y += (R()-.5)*2.4;
      if (p.kind==='w' && Math.abs(p.x-MX()) < 3 && R() < (p.x < MX() ? salt/1400 : 0.05)) { p.x += p.x<MX() ? 6:-6; flow += p.x<MX()?1:-1; }
      p.x = Math.max(2, Math.min(W-2, p.x)); p.y = Math.max(2, Math.min(258, p.y));
      if (p.kind==='w'){ cx.fillStyle = 'rgba(80,150,220,.55)'; cx.beginPath(); cx.arc(p.x,p.y,2.2,0,7); cx.fill(); }
      else { cx.fillStyle = '#c9a227'; cx.fillRect(p.x-2.5,p.y-2.5,5,5); }
    }
    const lv = 40 + Math.max(-30, Math.min(30, flow*0.6));
    cx.fillStyle = 'rgba(80,150,220,.85)'; cx.fillRect(0, 260-(100+lv*0.5), W*0.5-2, 100+lv*0.5);
    cx.fillStyle = 'rgba(80,150,220,.6)'; cx.fillRect(W*0.5+2, 260-(100-lv*0.5), W*0.5-2, 100-lv*0.5);
    $('#osmobs').textContent = flow>1 ? L(`→ Su soldan sağa akıyor (tuzlu tarafa). Seviye sağda yükseliyor. Akış: ${flow}`, `→ Water flows left to right (to the salty side). Level rises on the right. Flow: ${flow}`) : flow<-1 ? L(`← Su sağdan sola akıyor. Akış: ${-flow}`, `← Water flows right to left. Flow: ${-flow}`) : L('Denge: iki yönde eşit akış (dinamik denge).', 'Balance: equal flow both ways (dynamic equilibrium).');
    requestAnimationFrame(tick);
  }
  tick();
}
function labMitosis(){
  $('#labtitle').textContent = L('➗ Mitoz — bir hücrenin kendi kopyası olması', '➗ Mitosis — how one cell becomes its own copy');
  const PHASES = langMode()==='en' ? ['Interphase','Prophase','Metaphase','Anaphase','Telophase'] : ['Interfaz','Profaz','Metafaz','Anafaz','Telofaz'];
  $('#labslot').innerHTML = `<div class="lab"><canvas id="mit" height="260"></canvas>
    <div class="row">${PHASES.map((p,i)=>`<button class="btn ${i===0?'pri':''}" data-ph="${i}">${i+1}. ${p}</button>`).join('')}</div>
    <p class="obs" id="mitobs"></p></div>
    <div class="qcard"><div class="src">${L('Sınav tuzağı','Exam trap')}</div><p class="stem">${L('Kromozom sayısı 2n olan hücre mitozda <b>2n</b> kalır (kromatitler ayrılır, kromozom sayısı interfazda DNA replikasyonuyla iki katlanmaz — kromatit sayısı iki katına çıkar). Kopyala-yapıştır = eşeyli üremede değil, mitozda.', 'A cell with 2n chromosomes stays <b>2n</b> through mitosis (chromatids separate; chromosome number is not doubled by DNA replication at interphase — chromatid number doubles). Copy-paste = mitosis, not sexual reproduction.')}</p></div>`;
  const cv = $('#mit'), cx = cv.getContext('2d'); let ph = 0, t = 0;
  const fit = () => { cv.width = cv.clientWidth; cv.height = 260; };
  fit(); window.addEventListener('resize', fit);
  const OBS = langMode()==='en'
    ? ['DNA free and replicating (S phase). Chromosomes not visible yet.',
       'Membrane dissolves, chromosomes become visible (sister chromatid pairs). Spindle fibers form.',
       'Chromosomes line up single-file on the equator — KEY TRAP: single file in mitosis, PAIRS in meiosis-1!',
       'Sister chromatids are pulled to the poles; once split, EACH is its own chromosome.',
       'Nuclear envelope reforms, cytokinesis → two identical 2n cells.']
    : ['DNA serbest, kopyalanıyor (S). Kromozomlar henüz görünmez.',
    'Zar erir, kromozomlar görünür (kromatit çiftleri). İğ iplikleri kurulur.',
    'Kromozomlar ekvatoral düzlemde tek sıra — ANA FARK: metafazda tek sıra, mayoz-1de çift sıra!',
    'Kardeş kromatitler kutuplara çekilir; ayrılınca HER BİRİ bir kromozomdur.',
    'Çekirdek zarı yeniden oluşur, sitokinez → iki özdeş 2n hücre.'];
  $$('[data-ph]').forEach(b => b.onclick = () => { ph = +b.dataset.ph; t = 0; $$('[data-ph]').forEach(x=>x.classList.toggle('pri', x===b)); $('#mitobs').textContent = OBS[ph]; });
  $('#mitobs').textContent = OBS[0];
  function tick(){
    if (!document.body.contains(cv) || !location.hash.startsWith('#/lab/mitosis')) return;
    t += 0.012; const W = cv.width, H = 260, mx = W/2, my = H/2;
    cx.clearRect(0,0,W,H);
    cx.strokeStyle = '#5b8'; cx.lineWidth = 3; cx.beginPath();
    if (ph===4){ cx.ellipse(mx-70, my, 80, 90, 0, 0, 7); cx.stroke(); cx.beginPath(); cx.ellipse(mx+70, my, 80, 90, 0, 0, 7); cx.stroke(); }
    else { cx.ellipse(mx, my, ph===4?150:140, 100, 0, 0, 7); cx.stroke(); }
    const chrom = (x, y, s, col) => { cx.strokeStyle = col; cx.lineWidth = 5; cx.lineCap='round'; cx.beginPath();
      cx.moveTo(x-6*s, y-14*s); cx.quadraticCurveTo(x+8*s, y-5*s, x-4*s, y+2*s); cx.quadraticCurveTo(x+9*s, y+8*s, x-6*s, y+16*s); cx.stroke(); };
    const cols = ['#33608c','#b4405b','#1c7c54','#b7791f'];
    if (ph===0){ for(let i=0;i<4;i++) { cx.globalAlpha=.5; chrom(mx+Math.cos(i*1.7+t)*45, my+Math.sin(i*1.7+t)*40, 1, cols[i]); cx.globalAlpha=1; } }
    if (ph===1){ for(let i=0;i<4;i++) chrom(mx+Math.cos(i*1.57+.4)*55, my+Math.sin(i*1.57+.4)*45, 1.15, cols[i]); }
    if (ph===2){ for(let i=0;i<4;i++) chrom(mx-8, my-63+i*42, 1.15, cols[i]); }
    if (ph===3){ const d = 30+Math.sin(t*2)*34;
      for(let i=0;i<4;i++){ chrom(mx-d-10, my-63+i*42, .9, cols[i]); chrom(mx+d+10, my-63+i*42, .9, cols[i]);
        cx.strokeStyle='rgba(120,120,120,.5)'; cx.lineWidth=1; cx.beginPath(); cx.moveTo(mx-140,my-63+i*42); cx.lineTo(mx+140,my-63+i*42); cx.stroke(); } }
    if (ph===4){ for(const off of [-70,70]) for(let i=0;i<4;i++){ chrom(mx+off-6, my-45+i*30, .8, cols[i]); } }
    requestAnimationFrame(tick);
  }
  tick();
}
function labPunnett(){
  $('#labtitle').textContent = L('🧬 Punnett karesi — iki ebeveyn, dört olasılık', '🧬 Punnett square — two parents, four outcomes');
  $('#labslot').innerHTML = `<div class="lab">
    <div class="row">${L('Anne (ana birey):','Parent A:')} <select id="pa">${['MM','Mm','mm'].map(x=>`<option ${x==='Mm'?'selected':''}>${x}</option>`).join('')}</select>
    ${L('Baba (baba birey):','Parent B:')} <select id="pb">${['MM','Mm','mm'].map(x=>`<option ${x==='Mm'?'selected':''}>${x}</option>`).join('')}</select></div>
    <div class="punnett" id="grid"></div>
    <p class="obs" id="pratio"></p></div>
    <div class="qcard"><div class="src">${L('Neden işe yarar?','Why it works?')}</div><p class="stem">${L('Mayoz sırasında aleller ayrılır — her gamet tek bir alel taşır. Punnett karesi bu ayrılmanın tüm olasılıklı sonuçlarını gösterir; Mendel\u0027in 3:1 oranı buradan çıkar. Ebeveynleri değiştir ve oranı kendin tahmin et, sonra kontrol et.', 'During meiosis alleles separate — each gamete carries a single allele. The Punnett square shows every possible outcome of that separation; Mendel\u0027s 3:1 ratio comes from here. Swap the parents and predict the ratio yourself, then check.')}
    </p></div>`;
  const g = $('#grid');
  const draw = () => {
    const a = $('#pa').value, b = $('#pb').value;
    const ga = [a[0], a[1]], gb = [b[0], b[1]];
    let dom = 0; let html = `<div class="h"></div><div class="h">${gb[0]}</div><div class="h">${gb[1]}</div>`;
    for (const x of ga){ html += `<div class="h">${x}</div>`;
      for (const y of gb){ const geno = (x<=y ? x+y : y+x); const isD = geno.includes('M'); if (isD) dom++;
        html += `<div class="${isD?'dom':'rec'}">${geno}<br><small>${isD?L('sarı-düz','yellow-smooth'):L('yeşil-buruşuk','green-wrinkled')}</small></div>`; } }
    g.innerHTML = html;
    $('#pratio').textContent = L(`Fenotip oranı: ${dom}:${4-dom} (sarı-düz : yeşil-buruşuk)${dom===3&&4-dom===1?' — 🎯 Mendel\u0027in meşhur 3:1 oranı!':''}`, `Phenotype ratio: ${dom}:${4-dom} (yellow-smooth : green-wrinkled)${dom===3&&4-dom===1?' — 🎯 Mendel\u0027s famous 3:1 ratio!':''}`);
  };
  $('#pa').onchange = draw; $('#pb').onchange = draw; draw();
}

/* ---------- chapter motif + background ---------- */
function motif(kind){
  const cv = $('#chmotif'); if (!cv) return;
  const cx = cv.getContext('2d'); let t = 0;
  const cols = {life:'#1c7c54',molecules:'#b7791f',cell:'#33608c',transport:'#33608c',tree:'#1c7c54',divide:'#b4405b',genes:'#b4405b',eco:'#1c7c54'};
  function tick(){
    if (!document.body.contains(cv) || !location.hash.startsWith('#/ch/')) return;
    t += 0.015; cx.clearRect(0,0,220,220); cx.globalAlpha = .5;
    for (let i=0;i<7;i++){ const r = 22+i*11, a = t*(i%2?1:-1)*0.5 + i;
      cx.strokeStyle = cols[kind]; cx.lineWidth = 1.4; cx.beginPath();
      cx.arc(110+Math.cos(a)*6, 110+Math.sin(a)*6, r, a, a+4.6); cx.stroke(); }
    cx.globalAlpha = 1; requestAnimationFrame(tick);
  }
  tick();
}
(function bg(){
  const cv = $('#bg-canvas'); const cx = cv.getContext('2d');
  const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
  fit(); addEventListener('resize', fit);
  const cells = Array.from({length: 26}, () => ({x:Math.random()*innerWidth, y:Math.random()*innerHeight, r:8+Math.random()*26, vx:(Math.random()-.5)*.22, vy:(Math.random()-.5)*.22, h:['#1c7c54','#33608c','#b4405b'][Math.floor(Math.random()*3)]}));
  (function loop(){
    cx.clearRect(0,0,cv.width,cv.height);
    for (const c of cells){ c.x+=c.vx; c.y+=c.vy;
      if(c.x<-40)c.x=cv.width+40; if(c.x>cv.width+40)c.x=-40; if(c.y<-40)c.y=cv.height+40; if(c.y>cv.height+40)c.y=-40;
      cx.globalAlpha=.09; cx.fillStyle=c.h; cx.beginPath(); cx.arc(c.x,c.y,c.r,0,7); cx.fill();
      cx.globalAlpha=.16; cx.strokeStyle=c.h; cx.beginPath(); cx.arc(c.x,c.y,c.r*.45,0,7); cx.stroke(); }
    cx.globalAlpha=1; requestAnimationFrame(loop);
  })();
})();

/* ---------- about (Hakkında / About Me) ---------- */
function viewAbout(){
  app.innerHTML = `
  <section class="ab">
    <div class="ab-kicker">${L('Hakkında', 'About me')}</div>
    <div class="ab-photo-wrap" id="abPhoto">
      <img class="ab-photo" src="assets/malek-collage.jpg" alt="Malek Aldrea — photo collage" loading="lazy">
      <div class="ab-glow" aria-hidden="true"></div>
    </div>
    <h1 class="ab-name">Malek <a class="ab-name-link" href="#/about">Aldrea</a></h1>
    <div class="ab-role">${L('Biyoloji Öğretmeni · Bilim Mentörü', 'Biology Teacher · Science Mentor')}
      <span class="ab-ar" lang="ar">مالك الدرع</span></div>

    <blockquote class="ab-quote">“${L(
      'Bedenle disiplin. Zihinle berraklık. Öğretide amaç. Hayat boyunca etki.',
      'Discipline in body. Clarity in mind. Purpose in teaching. Impact for life.')}”</blockquote>

    <div class="ab-stats" id="abStats">
      <div class="ab-stat"><b data-count="10" data-suffix="+">0</b><span>${L('yılluk öğretim', 'years of teaching')}</span></div>
      <div class="ab-stat"><b data-count="1000" data-suffix="+">0</b><span>${L('mentorluk edilen öğrenci', 'students mentored')}</span></div>
      <div class="ab-stat"><b data-count="500" data-suffix="+">0</b><span>${L('gerçekleştirilen lab', 'lab sessions conducted')}</span></div>
      <div class="ab-stat"><b data-count="100" data-suffix="%">0</b><span>${L('bilim tutkusu', 'passion for science')}</span></div>
    </div>

    <div class="ab-copy">
      <p>${L(
        'Malek için biyoloji ezber değildir — bir hücrenin, bir ormanın, bir kalbin sabırla okunmasıdır. Sınıfa girdiği ilk gündeki heyecanı hâlâ aynı; ama terazisi hiç şaşmaz: <b>sakin bir sınıf, net sorular, kararlı bir hedef.</b> 10 yılı aşkın sürede 1000’den fazla öğrenciye şunu kanıtladı: doğru anlatılan hiçbir konu “zor” değildir.',
        'For Malek, biology was never memorization — it is reading a cell, a forest, a heart — patiently. The spark of his first day of class still burns; but his balance never tips: <b>a calm classroom, precise questions, a determined goal.</b> In 10+ years he has proven it to 1000+ students: no topic is ever “hard” when it is taught right.')}
      </p>
      <p>${L(
        'Onunla çalışmak bir ders değil, bir <b>antrenman</b>dır: ter, tekrar ve o “anladım!” anının ödüllendirdiği disiplin. İngilizce, Arapça ve Türkçe üç dilde; 9–12. sınıf ve TYT sahnesinde.',
        'Working with him is not a lesson, it is <b>training</b>: sweat, repetition, and the reward of that “I get it!” moment. Teaching in English, Arabic and Turkish — Grades 9–12 and the TYT stage.')}
      </p>
    </div>

    <div class="ab-posters">
      <div class="ab-poster"><img src="assets/malek-poster-1.jpg" alt="Malek Aldrea — profile poster: Discipline in body" loading="lazy"></div>
      <div class="ab-poster"><img src="assets/malek-poster-2.jpg" alt="Malek Aldrea — profile poster: Calm in class" loading="lazy"></div>
    </div>

    <div class="ab-groups">
      <div class="ab-group"><h3>🧬 ${L('Uzmanlık', 'Expertise')}</h3><div class="ab-chips">
        ${L('İnsan Biyolojisi|Genetik|Ekoloji|Bilimsel Yöntem|Lab Teknikleri', 'Human Biology|Genetics|Ecology|Scientific Method|Lab Techniques').split('|').map(t=>`<span class="ab-chip">${t}</span>`).join('')}</div></div>
      <div class="ab-group"><h3>💪 ${L('Güçlü Yönleri', 'Strengths')}</h3><div class="ab-chips">
        ${L('Net Anlatım|Sınıf Liderliği|Müfredat Tasarımı|Öğrenci Motivasyonu', 'Clear Explanation|Classroom Leadership|Curriculum Design|Student Motivation').split('|').map(t=>`<span class="ab-chip">${t}</span>`).join('')}</div></div>
      <div class="ab-group"><h3>🛠️ ${L('Araç & Yöntem', 'Tools & Methods')}</h3><div class="ab-chips">
        ${L('Sunum|İnteraktif Quizler|Çalışma Yaprakları|Lab Etkinlikleri|Görsel Öğrenme', 'Presentations|Interactive Quizzes|Worksheets|Lab Activities|Visual Learning').split('|').map(t=>`<span class="ab-chip">${t}</span>`).join('')}</div></div>
      <div class="ab-group"><h3>🎯 ${L('Odak Alanları', 'Focus Areas')}</h3><div class="ab-chips">
        ${L('Hücre & Sistemler|Genetik & Evrim|İnsan Sağlığı|Çevre Biyolojisi', 'Cells & Systems|Genetics & Evolution|Human Health|Environmental Biology').split('|').map(t=>`<span class="ab-chip">${t}</span>`).join('')}</div></div>
    </div>

    <div class="ab-contact" id="abContact">
      <h3>📮 ${L('İletişim', 'Contact')}</h3>
      <div class="ab-contact-row">
        <a class="ab-ct" href="tel:+900000000000" data-placeholder>📱 +90 000 000 00 00</a>
        <a class="ab-ct" href="mailto:malek.aldrea@example.com" data-placeholder>✉️ malek.aldrea@example.com</a>
        <a class="ab-ct" href="#" data-placeholder>📷 @malek.aldrea</a>
      </div>
      <p class="ab-ct-note">${L('Kişisel iletişim bilgileri yer tutucu — yakında güncellenecek.', 'Personal contact details are placeholders — updating soon.')}</p>
      <p class="ab-langs">EN · العربية · TR</p>
    </div>

    <p style="text-align:center"><a class="btn pri" href="#/">← ${L('Deftere dön', 'Back to the notebook')}</a></p>
  </section>`;
  // micro-interactions: count-up stats on reveal
  const nums = $$('#abStats b[data-count]');
  const seenOnce = new WeakSet();
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || seenOnce.has(e.target)) return;
    seenOnce.add(e.target);
    const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1100;
    (function tick(t){ const p = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
      el.textContent = v + suf; if (p < 1) requestAnimationFrame(tick); })(t0);
  }), { threshold: .4 });
  nums.forEach(n => cio.observe(n));
  // photo tilt
  const wrap = $('#abPhoto'), img = $('.ab-photo', wrap);
  if (matchMedia('(hover:hover)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    wrap.addEventListener('mousemove', ev => {
      const r = wrap.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      img.style.transform = `perspective(700px) rotateY(${x*7}deg) rotateX(${-y*7}deg) scale(1.02)`;
    });
    wrap.addEventListener('mouseleave', () => { img.style.transform = ''; });
  }
  $$('.ab-chip').forEach((c, i) => c.style.animationDelay = (i * 28) + 'ms');
}

/* ---------- boot ---------- */
applyLang(); render();
