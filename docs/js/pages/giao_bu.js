// Hàng hoá › Giao bù (tệp máy chủ 210, anh Tiến chốt 29/11/2026).
// Kho giao thiếu thì giao bù ở chuyến sau, viết tay lên phiếu giấy — phiếu xuất trên web không có dòng đó.
// Tab này: danh sách KHO CÒN NỢ của cơ sở (xếp theo phiếu gốc) → nhân viên chụp 1 nhóm hàng giao bù → tick món có trong ảnh, ghi số
// (không quá số còn nợ, mỗi ảnh tối đa 4 món) → lưu. Lần nhận bù gắn vào PHIẾU GỐC; quản lý xác nhận ở trang phiếu gốc (Đối soát).
import { render as rerender } from '../app.js?v=2026.12.23.14';
import { rpc, sb } from '../sb.js?v=2026.12.23.14';
import { dmy } from '../tien.js?v=2026.12.23.14';
import { $, $$, flash, html, showSaved, str } from '../ui.js?v=2026.12.23.14';
import { BUCKET, signLinks, uploadFiles } from './ke_toan_hoa_don.js?v=2026.12.23.14';
import { GH_CSS, branchesFor, numOf, q3, qs } from './giao_hang.js?v=2026.12.23.14';

export const perm = ['chot_ca', 'doi_soat', 'ke_toan'];
const BU = '#/hang-hoa/giao-bu';
const MAX = 4;
const d5 = (s) => (s ? dmy(String(s).slice(0, 10)).slice(0, 5) : '');
// rà soát 18/12 (anh Tiến xem ví dụ): tiêu đề "Đã nhận bù hôm nay" theo trạng thái — quản lý xác nhận hết thì không còn ghi "chờ"
const choXn = (mine) => { const all = mine.flatMap((p) => p.items || []); const n = all.filter((x) => !x.checked).length;
  return !n ? 'quản lý đã xác nhận' : n < all.length ? `còn ${n} món chờ quản lý xác nhận` : 'chờ quản lý xác nhận'; };

export async function render({ params, can }) {
  const [G, IN] = await Promise.all([rpc('app_gh_bu_inbox', { p_branch: null }), rpc('app_gh_inbox', { p_branch: null }).catch(() => null)]);
  const { brs, br, BR } = await branchesFor(params, G, can);
  const owed = (G.owed || []).filter((x) => x.branch_id === br);
  // tệp 324 (anh Tiến 18/12 "Sửa cả 4 chỗ"): chuyến hàng mới chưa soát có phần dư trùng món kho đang nợ (bu_co) hoặc quản lý đã ghi là hàng bù (bu_link)
  // → nhắc nhân viên: có thể chính là hàng bù, đừng ghi lại ở đây (ghi hai lần thì kho bị tính nợ sai)
  const nm = (s) => String(s || '').trim().toLowerCase();
  const moi = ((IN && IN.rows) || []).filter((r) => r.branch_id === br && !r.recon_at && r.doc_no);
  const duOf = (x) => moi.flatMap((r) => (r.lines || []).filter((l) => nm(l.name) === nm(x.name) && (Number(l.bu_co || 0) > 0 || Number(l.bu_link || 0) > 0))
    .map((l) => ({ doc: r.doc_no, co: Number(l.bu_co || 0), da: Number(l.bu_link || 0), dv: l.unit || x.unit || '' })));
  const nhac = (x) => duOf(x).map((u) => html`<div class="gb-du">${u.da > 0
    ? `Chuyến hàng mới (phiếu ${u.doc}): quản lý đã ghi ${q3(u.da)} ${u.dv} là hàng bù cho món này. Đừng ghi lại ở đây.`
    : `Chuyến hàng mới (phiếu ${u.doc}) có ${q3(u.co)} ${u.dv} dư trùng món này — có thể chính là hàng bù. Nếu đúng là số hàng đó thì đừng ghi lại ở đây (quản lý sẽ ghi lúc soát chuyến đó); kho mang bù riêng thì vẫn ghi bình thường.`}</div>`);
  const mine = (G.mine || []).filter((p) => p.branch_id === br);
  const nOwed = (id) => (G.owed || []).filter((x) => x.branch_id === id).length;
  const groups = []; owed.forEach((x) => { let g = groups.find((y) => y.id === x.invoice_id); if (!g) { g = { id: x.invoice_id, doc_no: x.doc_no, date: x.received_date, rows: [] }; groups.push(g); } g.rows.push(x); });
  return {
    title: 'Giao bù',
    html: html`${GH_CSS}${GB_CSS}<div class="gh-wrap" id="gb-page"><div class="page-head"><div><h1>Hàng giao bù</h1><div class="sub">Kho giao thiếu lần trước, nay giao bù: chụp hàng → tick món có trong ảnh → lưu. Quản lý xác nhận xong thì món nợ đóng. Hàng bù không tính thêm tiền.</div></div><div id="saved-indicator" class="saved" role="status" hidden></div></div>
      ${brs.length > 1 ? html`<nav class="branch-tabs" aria-label="Cơ sở">${brs.map((b) => html`<a class="${b.id === br ? 'on' : ''}" href="${qs(BU, { cn: b.id })}">${b.code}${nOwed(b.id) ? html` <span class="badge">${nOwed(b.id)}</span>` : ''}</a>`)}</nav>` : ''}
      ${groups.length ? html`<section class="card stack" style="gap:8px" id="gb-owed"><b>Kho còn nợ — ${BR.code || ''} <span class="st-meta">(${owed.length} món)</span></b>
          ${groups.map((g) => html`<div class="gb-g"><div class="gb-gh">Phiếu ${g.doc_no || '(chưa có số)'}${g.date ? ` · nhận ${d5(g.date)}` : ''}</div>
            ${g.rows.map((x) => html`<div class="gh-li"><div class="grow"><b>${x.name}</b><span class="st-meta">còn thiếu <b class="${x.days >= 7 ? 'gb-old' : ''}">${q3(x.left)} ${x.unit || ''}</b>${Number(x.got) > 0 ? ` · đã nhận bù ${q3(x.got)}/${q3(x.qty)}` : ''}${x.days >= 7 ? html` · <b class="gb-old">chờ ${x.days} ngày</b>` : ''}</span>${nhac(x)}</div></div>`)}</div>`)}</section>
          ${G.can_recv ? html`<label class="gh-cam"><input type="file" accept="image/*" capture="environment" id="gb-shot" hidden><span class="gh-shot"></span><b>📷 NHẬN HÀNG GIAO BÙ</b>
              <span class="st-meta">Bày hàng giao bù ra → chụp → tick các món có trong ảnh</span></label>` : ''}`
        : html`<div class="card st-meta" id="gb-none">Kho không còn nợ món nào của ${BR.code || 'cơ sở này'}.</div>`}
      <div id="gb-pick"></div>
      ${mine.length ? html`<section class="card stack" style="gap:8px" id="gb-mine"><b>Đã nhận bù hôm nay <span class="st-meta">— ${choXn(mine)}</span></b>
          ${mine.map((p) => html`<div class="gb-ph" data-ph="${p.photo_id}"><a target="_blank" rel="noopener"><img data-path="${p.path}" alt="Ảnh hàng giao bù"></a>
            <div class="grow">${(p.items || []).map((x) => html`<div><b>${x.name}</b> · ${q3(x.qty)} ${x.unit || ''} <span class="st-meta">phiếu ${x.doc_no || ''}</span>${x.checked ? html` <span class="pill ok">✓ đã xác nhận</span>` : ''}</div>`)}
              <span class="st-meta">${String(p.at).slice(11, 16)}${p.by ? ` · ${p.by}` : ''}</span></div>
            ${(G.can_recv || G.can_recon) && !(p.items || []).some((x) => x.checked) ? html`<button type="button" class="btn sm secondary danger gb-del">Xoá</button>` : ''}</div>`)}</section>` : ''}
      ${can('doi_soat') ? html`<a class="card gh-link" href="#/hang-hoa?xem=toi">✔ Xác nhận hàng giao bù ở Nhận hàng hoá ›</a>` : ''}</div>`,
    mount() {
      const root = $('#gb-page'); if (!root) return;
      signLinks(root);
      $('#gb-shot')?.addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) pick(f); });
      $$('.gb-del', root).forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Xoá lần nhận giao bù này? Các món trong ảnh quay lại danh sách kho còn nợ.')) return;
        b.disabled = true;
        try { const path = await rpc('app_gh_bu_del', { p_photo: Number(b.closest('[data-ph]').dataset.ph) }); if (path) await sb.storage.from(BUCKET).remove([path]); flash('Đã xoá lần nhận giao bù.'); rerender(); }
        catch (e) { b.disabled = false; showSaved(e.message, true); }
      }));
    },
  };

  // chọn các món giao bù có trong ảnh vừa chụp
  function pick(file) {
    const url = URL.createObjectURL(file); const box = $('#gb-pick');
    box.innerHTML = str(html`<section class="card stack gh-pickc" style="gap:8px"><img class="gh-prev" src="${url}" alt="Ảnh vừa chụp">
      <b>Món giao bù có trong ảnh này?</b><span class="st-meta">Tick món → số tự điền bằng số còn thiếu. Kho bù ít hơn thì sửa số; phần còn lại vẫn nằm trong danh sách nợ.</span>
      <div>${groups.map((g) => html`<div class="gb-gh">Phiếu ${g.doc_no || '(chưa có số)'}${g.date ? ` · ${d5(g.date)}` : ''}</div>${g.rows.map((x) => html`<div class="gh-sel${x.units ? ' gb-u2' : ''}" data-f="${x.followup_id}"><label class="gh-chk"><input type="checkbox" class="gh-c"><span><b>${x.name}</b><span class="st-meta">còn thiếu ${q3(x.left)} ${x.unit || ''}</span>${nhac(x)}</span></label>
          <input class="input sm gh-q" inputmode="decimal" autocomplete="off" disabled aria-label="Số nhận bù ${x.name}">${x.units ? html`<select class="input sm gh-u" disabled aria-label="Đơn vị nhận bù ${x.name}">${x.units.map((u) => html`<option value="${u.unit}">${u.unit}</option>`)}</select>` : ''}</div>`)}`)}</div>
      <div class="gh-max st-meta" hidden>Mỗi ảnh tối đa ${MAX} món — chụp ảnh khác cho các món còn lại.</div>
      <div class="gh-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" id="gb-pc">Huỷ ảnh</button><button type="button" class="btn sm gh-ok" id="gb-ps">✓ Lưu ảnh</button></div></section>`);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const rowOf = (el) => owed.find((x) => x.followup_id === Number(el.dataset.f));
    // tệp 355: món có hai đơn vị — hs = số đơn vị món nợ trong 1 đơn vị đang chọn; số gửi lên kèm đơn vị, máy chủ đổi về đơn vị món nợ
    const hsOf = (row, x) => { const u = row.querySelector('.gh-u'); const o = u && (x.units || []).find((y) => y.unit === u.value); return o ? Number(o.hs) : 1; };
    const leftIn = (row, x) => Math.round((Number(x.left) / hsOf(row, x)) * 1000) / 1000;
    const tooMuch = (row, x, v) => v * hsOf(row, x) > Number(x.left) + 1e-9;
    $$('.gh-u', box).forEach((u) => u.addEventListener('change', () => { const row = u.closest('.gh-sel'); row.querySelector('.gh-q').value = q3(leftIn(row, rowOf(row))); }));
    const upd = () => {
      let n = 0;
      $$('.gh-sel', box).forEach((row) => { const x = rowOf(row); const c = row.querySelector('.gh-c'); const qi = row.querySelector('.gh-q');
        const su = row.querySelector('.gh-u'); if (su) { su.disabled = !c.checked; if (!c.checked) su.selectedIndex = 0; }
        qi.disabled = !c.checked; if (c.checked && qi.value === '') qi.value = q3(leftIn(row, x)); if (!c.checked) qi.value = '';
        const v = numOf(qi.value); qi.classList.toggle('gh-w', c.checked && v !== null && tooMuch(row, x, v)); if (c.checked) n++; });
      const full = n >= MAX;
      $$('.gh-sel .gh-c', box).forEach((c) => { c.disabled = full && !c.checked; c.closest('.gh-sel').classList.toggle('gh-off', c.disabled); });
      box.querySelector('.gh-max').hidden = !full;
      $('#gb-ps').textContent = n ? `✓ Lưu ảnh · ${n}/${MAX} món` : '✓ Lưu ảnh';
    };
    box.addEventListener('change', upd); box.addEventListener('input', upd);
    $('#gb-pc').addEventListener('click', () => { box.innerHTML = ''; URL.revokeObjectURL(url); });
    $('#gb-ps').addEventListener('click', async (ev) => {
      const err = (m) => { box.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${m}</div>`); };
      const picked = $$('.gh-sel', box).filter((row) => row.querySelector('.gh-c').checked).map((row) => ({ row, x: rowOf(row), qv: numOf(row.querySelector('.gh-q').value), u: row.querySelector('.gh-u')?.value || null }));
      if (!picked.length) { err('Tick ít nhất 1 món giao bù có trong ảnh.'); return; }
      if (picked.length > MAX) { err(`Mỗi ảnh tối đa ${MAX} món — chụp ảnh khác cho các món còn lại.`); return; }
      const bad = picked.find((p) => p.qv === null || p.qv <= 0); if (bad) { err(`Nhập số nhận được cho ${bad.x.name} (lớn hơn 0).`); return; }
      const over = picked.find((p) => tooMuch(p.row, p.x, p.qv)); if (over) { err(`${over.x.name}: kho chỉ còn nợ ${q3(over.x.left)} ${over.x.unit || ''}. Kho giao dư thì ghi "món ngoài phiếu" ở chuyến hàng mới.`); return; }
      ev.target.disabled = true; ev.target.textContent = 'Đang tải ảnh…';
      try {
        await uploadFiles(`gb${br}`, [file], (path) => rpc('app_gh_bu_receive', { p_branch: br, p_path: path, p_items: picked.map((p) => (p.u ? { followup_id: p.x.followup_id, qty: p.qv, unit: p.u } : { followup_id: p.x.followup_id, qty: p.qv })) }));
        URL.revokeObjectURL(url); flash(`Đã lưu ${picked.length} món giao bù — chờ quản lý xác nhận.`); rerender();
      } catch (e) { ev.target.disabled = false; ev.target.textContent = '✓ Lưu ảnh'; err(e.message); }
    });
    upd();
  }
}

const GB_CSS = html`<style>
  .gb-g + .gb-g { margin-top: 6px; } .gb-gh { font-weight: 700; font-size: 13.5px; color: var(--muted); padding: 6px 0 2px; border-top: 1px dashed var(--line); } .gb-g:first-of-type .gb-gh { border-top: 0; }
  .gb-old { color: #b42318; } .gh-sel.gb-u2 { grid-template-columns: minmax(0, 1fr) 76px 68px; } .gh-u { padding-left: 4px; padding-right: 2px; }
  .gb-du { background: #fffaf0; border-left: 3px solid #e9b44c; padding: 3px 8px; font-size: 12.5px; border-radius: 4px; margin-top: 4px; color: var(--ink); overflow-wrap: anywhere; }
  .gb-ph { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid var(--line); } .gb-ph:first-of-type { border-top: 0; }
  .gb-ph img { width: 72px; height: 72px; object-fit: cover; border-radius: 8px; background: #1f2622; display: block; } .gb-ph .grow { min-width: 0; overflow-wrap: anywhere; }
</style>`;
