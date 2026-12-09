// THANH CHỌN NGÀY của bảng Duyệt theo buổi (anh Tiến duyệt 30/11/2026: "một dòng ngày + 3 ca") — thay ô chọn buổi dài và ô Xem ngày.
// ◀ ngày ▶ (nhảy theo NGÀY còn chờ) · ba nút Sáng Chiều Tối · còn bao nhiêu ca; bấm ngày bật lịch tháng; đang chọn dở mà đổi buổi thì hỏi lại.
// Chỉ chọn buổi: không lưu, không duyệt. Hàm thuần ở chon_ngay_tinh.js. Trạng thái tháng (app_cv_thang) chỉ đọc khi mở lịch hoặc khi ngày đang xem ở tháng khác tháng đã đọc.
import { $, html, str } from '../ui.js?v=2026.12.09.12';
import { SH, caCua, gan, gomCa, ngayCho, ngayCua, oLich, thangKhac, thuNgay, vaoCa } from '../chon_ngay_tinh.js?v=2026.12.09.12';

export const NGAY_CSS = `.cnb{position:relative;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
:where(.cnb) button{font:inherit;cursor:pointer}.cnb button:disabled{opacity:.4;cursor:default}.cnb-d,.cnb-3{display:flex;gap:6px;align-items:center}
.cnb-mui,.cnb-ng{min-height:44px;border:1px solid var(--line-strong);background:var(--card);color:var(--ink);border-radius:10px}.cnb-mui{width:44px;padding:0;font-size:14px}.cnb-ng{min-width:150px;padding:4px 14px;font-weight:700;white-space:nowrap}.cnb-ng[aria-expanded="true"]{border-color:var(--primary);background:var(--caramel-soft)}
.cnb .d{background:#fee2e2;color:#b91c1c}.cnb .c{background:#fef3c7;color:#78350f}.cnb .x{background:#dcfce7;color:#166534}.cnb .k{background:#f2ebe1;color:var(--muted)}.cnb .t{background:none;color:var(--muted)}
.cnb-ca{min-height:44px;min-width:92px;padding:4px 12px;border:2px solid transparent;border-radius:10px;font-weight:600;white-space:nowrap}.cnb-ca.t{border:1px dashed var(--line-strong)}.cnb-ca[aria-pressed="true"]{border:2px solid var(--ink)}
.cnb-con{margin-left:auto;font-size:14px;color:var(--muted)}
.cnb-hoi{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fef3c7;color:#78350f;border-radius:10px;padding:8px 12px;font-weight:600}.cnb-hoi .btn{min-height:44px}
.cnb-lich{position:absolute;top:calc(100% + 6px);left:10px;z-index:20;width:372px;max-width:calc(100% - 20px);background:var(--card);border:1px solid var(--line-strong);border-radius:12px;padding:12px;box-shadow:0 10px 28px rgba(43,29,20,.16);display:flex;flex-direction:column;gap:10px}
.cnb-th{display:flex;align-items:center;justify-content:space-between;gap:8px}.cnb-7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-variant-numeric:tabular-nums}.cnb-7>b{text-align:center;font-size:12px;color:var(--muted);font-weight:600}
.cnb-o{min-height:44px;border:2px solid transparent;border-radius:8px;padding:0;font-weight:600;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center}.cnb-o small{font-size:11px;font-weight:600}.cnb-o[aria-current="date"]{border-color:var(--ink)}
.cnb-cg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted)}.cnb-cg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.cnb-kh{border:0;border-radius:8px;min-height:44px;font-weight:600;text-align:left;padding:4px 12px}
#db-x2:has(.cnb-lich),#cd-x2:has(.cnb-lich){overflow:visible}
@media(max-width:640px){.cnb-d,.cnb-3{flex:1 1 100%}.cnb-ng{flex:1 1 auto;min-width:0}.cnb-ca{flex:1 1 0;min-width:0;padding:4px 6px}.cnb-con{margin-left:0}.cnb-hoi span{flex:1 1 100%}.cnb-lich{position:static;width:100%;max-width:100%;box-shadow:none;flex:1 1 100%}}`;

const CHU = { d: 'có giờ sai', c: 'còn chờ', x: 'đã duyệt xong', k: 'không ai nghỉ', t: 'chưa chốt ca' }, DAU = { d: '⚠', c: '', x: '✓', k: '–', t: '' };
const cong = (th, k) => { const [y, m] = th.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); };

// A: nguon() → { cho, xong, ngay } đang có trong trang · cs · owner · nay · cur() → 'YYYY-MM-DD|Ca' · thang: { 'YYYY-MM': dòng app_cv_thang } đã đọc sẵn · thangXong: tháng mà danh sách đã duyệt phủ tới
//    docThang(th) → Promise dòng · di(key): đổi buổi và vẽ lại bảng · dangDo(): có lựa chọn chưa lưu không
export function taoNgay(A) {
  const S = { mo: false, th: '', hoi: '' }, kho = {}, dang = {}; let list = null;   // kho[th] = mảng dòng | 'loi'
  for (const [t, v] of Object.entries(A.thang || {})) if (Array.isArray(v)) kho[t] = v;
  const M = () => gomCa({ ...A.nguon(), thang: Object.values(kho).filter(Array.isArray).flat(), cs: A.cs });
  const ngayNay = () => A.cur().split('|')[0] || '', caNay = () => A.cur().split('|')[1] || '';
  const tai = (th) => { if (dang[th]) return dang[th]; dang[th] = A.docThang(th).then((x) => { kho[th] = x || []; }, () => { kho[th] = 'loi'; }).then(() => { delete dang[th]; ve(); }); return dang[th]; };
  const canThang = (th) => { if (!th || Array.isArray(kho[th]) || dang[th]) return; delete kho[th]; tai(th); };

  const lich = (m) => { const { dau, cuoi } = oLich(S.th), [y, t] = S.th.split('-').map(Number), doc = kho[S.th] === 'loi' ? 'loi' : Array.isArray(kho[S.th]) ? 'xong' : 'dang';
    return html`<div class="cnb-lich" role="dialog" aria-label="Chọn ngày" data-th="${S.th}" data-doc="${doc}"><div class="cnb-th"><button type="button" class="cnb-mui" id="cnb-thtr" data-cnth="${cong(S.th, -1)}" aria-label="Tháng trước">◀</button><b>Tháng ${t}/${y}</b><button type="button" class="cnb-mui" id="cnb-thsau" data-cnth="${cong(S.th, 1)}" ${S.th >= A.nay.slice(0, 7) ? 'disabled' : ''} aria-label="Tháng sau">▶</button></div>
      <div class="cnb-7">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => html`<b>${x}</b>`)}${Array.from({ length: dau }, () => html`<span></span>`)}${Array.from({ length: cuoi }, (_, i) => { const d = `${S.th}-${String(i + 1).padStart(2, '0')}`, o = ngayCua(m, d), khoa = d > A.nay || (!A.owner && !o.n);
        return html`<button type="button" class="cnb-o ${d > A.nay ? 't' : o.c}" id="cnb-o${i + 1}" data-cnd="${d}" ${khoa ? 'disabled' : ''} ${d === ngayNay() ? html`aria-current="date"` : ''} aria-label="${thuNgay(d, A.nay)}: ${CHU[o.c]}${o.n ? `, ${o.n} ca chờ` : ''}">${i + 1}${o.n ? html`<small>${o.n} ca</small>` : o.c === 'x' ? html`<small>✓</small>` : ''}</button>`; })}</div>
      ${doc === 'dang' ? html`<div class="st-meta">Đang đọc trạng thái của tháng…</div>` : doc === 'loi' ? html`<div class="st-meta">Chưa đọc được trạng thái của tháng này (chỉ hiện ngày còn chờ). Vẫn chọn ngày được.</div>` : ''}
      <div class="cnb-cg"><span><i class="c"></i>còn chờ</span><span><i class="d"></i>có giờ sai</span><span><i class="x"></i>đã duyệt xong</span><span><i class="k"></i>không ai nghỉ</span></div>
      ${thangKhac(m, S.th).map(([th, n]) => html`<button type="button" class="cnb-kh c" data-cnth="${th}" data-cnkh="${th}">Tháng ${Number(th.slice(5))}${th.slice(0, 4) === A.nay.slice(0, 4) ? '' : `/${th.slice(0, 4)}`} còn ${n} ca chờ ▸</button>`)}</div>`; };

  const thanh = () => { const m = M(), d = ngayNay(), g = gan(m, d), L = ngayCho(m), n = L.reduce((t, x) => t + ngayCua(m, x).n, 0);
    return html`<div class="cnb" data-ca="${A.cur()}"><div class="cnb-d"><button type="button" class="cnb-mui" id="cnb-lui" data-cndi="${g.truoc}" ${g.truoc ? '' : 'disabled'} aria-label="Ngày còn chờ trước đó">◀</button><button type="button" class="cnb-ng" id="cnb-ngay" data-cnmo aria-expanded="${S.mo}">${thuNgay(d, A.nay)} ▾</button><button type="button" class="cnb-mui" id="cnb-toi" data-cndi="${g.sau}" ${g.sau ? '' : 'disabled'} aria-label="Ngày còn chờ kế tiếp">▶</button></div>
      ${S.mo ? lich(m) : ''}
      <div class="cnb-3" role="group" aria-label="Ca">${SH.map((s, i) => { const o = caCua(m, d, s); return html`<button type="button" class="cnb-ca ${o.c}" id="cnb-ca${i}" data-cnca="${s}" aria-pressed="${s === caNay()}" aria-label="Ca ${s}: ${CHU[o.c]}${o.n ? `, ${o.n} ca chờ` : ''}" ${!d || (!A.owner && !o.n) ? 'disabled' : ''}>${s}${o.n ? ` ${o.n}` : DAU[o.c] ? ` ${DAU[o.c]}` : ''}</button>`; })}</div>
      <span class="cnb-con">${n ? `Còn ${n} ca chờ, ở ${L.length} ngày` : 'Không còn ca nào chờ'}</span>
      ${S.hoi ? html`<div class="cnb-hoi" role="alert"><span>Ca này đang chọn dở, chưa lưu.</span><button type="button" class="btn sm" id="cnb-o-lai" data-cnhoi="o">Ở lại</button><button type="button" class="btn sm secondary" id="cnb-bo" data-cnhoi="bo">Bỏ và chuyển</button></div>` : ''}</div>`; };

  const nut = (id) => (id && list ? list.querySelector(`#${id}`) : null), chu = (id) => nut(id)?.focus({ preventScroll: true });
  // Vẽ lại riêng thanh (không đụng các cột): số ca chờ, lịch, câu hỏi. Lựa chọn đã lưu / trả về như cũ thì câu hỏi tự đóng.
  function ve(id) { const el = list?.querySelector('.cnb'); if (!el) return; if (S.hoi && !A.dangDo()) S.hoi = '';
    const f = id || (el.contains(document.activeElement) ? document.activeElement.id : ''); el.outerHTML = str(thanh()); chu(f); }
  const dong = () => { S.mo = false; S.hoi = ''; };
  async function di(k, id) { dong(); await A.di(k); chu(id); }
  function den(k, id) { if (k === A.cur()) { dong(); ve(id); return; } if (A.dangDo()) { S.mo = false; S.hoi = k; ve('cnb-o-lai'); return; } di(k, id); }

  return { html: thanh, ve, dong, can: (th) => { if (th && th !== A.thangXong) canThang(th); },
    cu: (d) => { const th = (d || '').slice(0, 7); delete kho[th]; if (S.mo && S.th === th) canThang(th); },   // sửa xong một ca: số của tháng đó cũ, lần mở lịch sau đọc lại
    bind(root) { list = root;
      list.addEventListener('click', (e) => { const b = e.target.closest('.cnb button'); if (!b || b.disabled) return; const s = b.dataset;
        if (s.cnhoi) { const k = S.hoi; S.hoi = ''; if (s.cnhoi === 'bo') di(k, 'cnb-ngay'); else ve('cnb-ngay'); }
        else if ('cnmo' in s) { S.mo = !S.mo; S.hoi = ''; if (S.mo) { S.th = ngayNay().slice(0, 7) || A.nay.slice(0, 7); canThang(S.th); } ve('cnb-ngay'); }
        else if (s.cnth) { S.th = s.cnth; canThang(S.th); ve(s.cnkh ? 'cnb-thsau' : b.id); }
        else if (s.cnd || s.cndi) { const d = s.cnd || s.cndi; den(`${d}|${vaoCa(M(), d, caNay())}`, s.cnd ? 'cnb-ngay' : b.id); }
        else if (s.cnca) den(`${ngayNay()}|${s.cnca}`, b.id); });
      const ngoai = (e) => { if (!list.isConnected) { document.removeEventListener('click', ngoai); return; } if (S.mo && !e.target.closest?.('.cnb')) { S.mo = false; ve(); } };
      const phim = (e) => { if (!list.isConnected) { document.removeEventListener('keydown', phim); return; } if (e.key === 'Escape' && S.mo) { S.mo = false; ve('cnb-ngay'); } };
      document.addEventListener('click', ngoai); document.addEventListener('keydown', phim); } };
}
