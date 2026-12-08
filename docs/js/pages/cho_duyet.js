// Thẻ "Yêu cầu duyệt" (anh Tiến chốt 29/11/2026; 30/11 đặt tên Yêu cầu duyệt, nằm cùng mục với Nghỉ & làm thay): gom mọi việc đang chờ Chủ (và Quản lý tổng) duyệt về một chỗ.
//  * Số đếm + danh sách: MỘT lần gọi app_duyet_cho (chỉ đọc). Chủ thấy 8 loại; Quản lý tổng thấy 3 loại mình duyệt được.
//  * Bấm duyệt = gọi đúng hàm duyệt SẴN CÓ của từng loại — trang này không đặt luật mới, không tính tiền.
//  * Nghỉ & làm thay: nhúng nguyên bảng của tab Duyệt theo buổi (mountX2Board trong duyet_buoi_bang.js — 30/11 anh Tiến bỏ tab cũ), không viết lại.
//  * Thiết kế: tai_lieu/superpowers/specs/2026-11-29-cho-chu-duyet-design.md
import { state } from '../app.js?v=2026.12.08.16';
import { catalog } from '../data.js?v=2026.12.08.16';
import { rpc } from '../sb.js?v=2026.12.08.16';
import { fmt } from '../tien.js?v=2026.12.08.16';
import { $, $$, dialog, html, raw, str } from '../ui.js?v=2026.12.08.16';
import { afterAction, firstN, linkOf, total, visibleGroups } from '../cho_duyet_tinh.js?v=2026.12.08.16';
import { mountX2Board } from './duyet_buoi_bang.js?v=2026.12.08.16';

export const perm = null;   // vào được theo VAI (Chủ / Quản lý tổng), kiểm ở dưới và ở máy chủ
const HREF = '/quan-ly/cho-duyet';
const CHUNK = 50;           // "Xem tất cả": vẽ từng đợt để nhóm vài trăm dòng không đứng trang
const dm = (d) => (d ? `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}` : '');
const STYLE = raw(`<style>
#cd-page{max-width:1240px;display:flex;flex-direction:column;gap:20px}
.cd-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.cd-tile{display:flex;flex-direction:column;gap:2px;min-height:68px;justify-content:center;padding:10px 14px;border-radius:14px;text-align:left;cursor:pointer;background:var(--card);border:1px solid var(--line-strong);color:var(--ink)}
.cd-tile b{font-size:24px;line-height:1.1}.cd-tile span{font-size:13px;font-weight:500;line-height:1.3}
.cd-tile.zero{background:var(--subtle);border-color:var(--line);color:var(--muted)}
.cd-grp{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
.cd-grp>*{min-width:0}
.cd-gh{display:flex;align-items:center;justify-content:space-between;gap:8px}.cd-gh h2{margin:0;font-size:17px}
.cd-rest{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px;align-items:start}
.cd-row{border-top:1px solid var(--line-soft);padding:12px 0 6px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.cd-tx{flex:1 1 200px;min-width:0;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.cd-acts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.cd-acts .btn,.cd-bulk .btn,.cd-more{min-height:44px}
.cd-bulk{background:var(--subtle);border-radius:12px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cd-bulk label{display:flex;align-items:center;gap:8px;min-height:44px;font-weight:600;flex:1 1 140px}
.cd-more{border:1px dashed var(--line-strong);border-radius:12px;background:transparent;color:var(--ink-2);font:inherit;font-weight:600;cursor:pointer}
.cd-foot{border-top:1px solid var(--line);padding-top:14px;display:flex;flex-direction:column;gap:4px}
#cd-x2{min-width:0;overflow-x:auto}
#cd-msg{position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;width:max-content;max-width:min(560px,calc(100% - 32px));gap:12px;align-items:center;box-shadow:0 8px 24px rgba(43,29,20,.22)}
#cd-msg:not([hidden]){display:flex}#cd-msg span{min-width:0;overflow-wrap:anywhere}#cd-msg .btn{flex:none;min-height:40px}
body:has(#ver-bar) #cd-msg{bottom:100px}
</style>`);

export async function render() {
  const role = state.me?.role;
  if (!['chu', 'ql_tong'].includes(role)) return { title: 'Không có quyền', html: html`<div class="card">Bạn không có quyền vào trang này.</div>` };
  const title = 'Yêu cầu duyệt';
  let D = await rpc('app_duyet_cho');
  const C = await catalog().catch(() => null);   // 04/12: mã cơ sở → id, để nút Xem của Chênh lệch tiền mở đúng quán
  const cnOf = Object.fromEntries((C?.activeBranches || []).map((b) => [b.display_code || b.code, b.id]));
  const openAll = new Set();   // nhóm đã bấm "Xem tất cả"
  const groups = () => visibleGroups(D);
  // 30/11: dấu tích nhớ ngoài trang, để vẽ lại (duyệt việc khác, Xem tất cả, tải lại) không mất. Gửi đi vẫn lấy theo ô đang tích trên màn hình.
  const tick = new Set(), khoa = (gid, id) => `${gid}:${id}`;
  const tichDu = (g, list) => list.length > 0 && list.every((it) => tick.has(khoa(g.id, it.id)));
  const donTich = () => { const con = new Set(groups().flatMap((g) => g.items.map((it) => khoa(g.id, it.id)))); tick.forEach((k) => { if (!con.has(k)) tick.delete(k); }); };   // việc không còn trong danh sách thì bỏ dấu tích

  // 30/11: ô số là NÚT cuộn tới nhóm, không phải đường dẫn — "#cd-g-…" bị bộ chuyển trang hiểu là một trang và báo "Đường dẫn không đúng".
  const tiles = () => html`<div class="cd-tiles" id="cd-tiles">${groups().map((g) => html`<button type="button" class="cd-tile ${g.count ? '' : 'zero'}" data-tile="${g.id}"><b>${g.count}</b><span>${g.name}</span></button>`)}</div>`;
  const rowHtml = (g, it) => html`<div class="cd-row" data-id="${it.id}">
      ${g.bulk ? html`<input type="checkbox" class="check cd-pick" aria-label="Tích khoản này" ${tick.has(khoa(g.id, it.id)) ? 'checked' : ''}>` : ''}
      <div class="cd-tx"><div><strong>${[it.branch, it.shift ? 'Ca ' + it.shift : '', it.by && g.id === 'phat' ? it.by : ''].filter(Boolean).join(' · ')}</strong>${it.date ? html` <span class="st-meta">· ${g.id === 'phat' ? 'hạn ' : ''}${dm(it.date)}</span>` : ''}</div>
        <div>${it.text}${it.amount != null ? html` · <b>${fmt(it.amount)}đ</b>` : ''}</div>
        ${it.by && g.id !== 'phat' ? html`<div class="st-meta">${it.by} gửi</div>` : ''}</div>
      <div class="cd-acts">
        ${g.viewOnly ? '' : html`<button type="button" class="btn sm" data-yes="1">${g.yes}</button>${g.no ? html`<button type="button" class="btn sm secondary" data-no="1">${g.no}</button>` : ''}`}
        <a class="btn sm ${g.viewOnly ? '' : 'secondary'} cd-view" href="${linkOf(g.id, it, cnOf)}">Xem</a></div></div>`;
  const grpHtml = (g) => { const all = openAll.has(g.id), list = firstN(g.items, 3, all).slice(0, all ? CHUNK : 3);
    return html`<section class="cd-grp" id="cd-g-${g.id}" data-grp="${g.id}">
      <div class="cd-gh"><h2>${g.name}</h2><span class="pill warn">${g.count} chờ</span></div>
      <div class="st-meta">${g.hint}</div>
      ${g.bulk ? html`<div class="cd-bulk"><label><input type="checkbox" class="check" data-all="1" ${tichDu(g, firstN(g.items, 3, all)) ? 'checked' : ''}><span>Tích tất cả</span></label>
        <button type="button" class="btn sm" data-bulk="phat">Phạt các khoản đã tích</button><button type="button" class="btn sm secondary" data-bulk="bo">Bỏ qua các khoản đã tích</button></div>` : ''}
      <div class="cd-rows">${list.map((it) => rowHtml(g, it))}</div>
      ${!all && g.items.length > 3 ? html`<button type="button" class="cd-more" data-more="1">Xem tất cả ${g.items.length} việc</button>` : ''}</section>`; };
  const rest = () => html`<div class="cd-rest" id="cd-rest">${groups().filter((g) => g.id !== 'nghi' && g.count > 0).map(grpHtml)}</div>`;
  const foot = () => { const z = groups().filter((g) => !g.count).map((g) => g.name);
    return html`<div class="cd-foot" id="cd-foot">${total(D) ? '' : html`<div class="card" style="text-align:center;font-weight:600">Không còn việc nào chờ duyệt.</div>`}
      ${z.length ? html`<strong>Đang không có việc chờ</strong><div class="st-meta cd-empty">${z.join(' · ')}</div><div class="st-meta">Loại nào có việc mới sẽ tự hiện lên trên.</div>` : ''}</div>`; };
  const nghi = () => groups().find((g) => g.id === 'nghi');

  return {
    title,
    html: html`${STYLE}<div id="cd-page">
      <div class="page-head"><div><h1>${title}</h1><div class="sub">Mọi việc đang chờ duyệt, gom về một chỗ. <strong id="cd-total">${total(D)}</strong> việc đang chờ.</div></div></div>
      ${tiles()}
      <div class="alert" id="cd-msg" role="status" hidden><span></span><button type="button" class="btn sm secondary" data-dong="1">Đóng</button></div>
      ${nghi() ? html`<section class="cd-grp" id="cd-g-nghi" data-grp="nghi"><div class="cd-gh"><h2>Nghỉ & làm thay</h2><span class="pill warn" id="cd-nghi-n">${nghi().count} chờ</span></div>
        <div id="cd-x2"><div class="st-meta">Đang tải bảng theo ca…</div></div></section>` : ''}
      ${rest()}${foot()}</div>`,
    async mount(root) {
      const page = $('#cd-page', root); let busy = false;
      // Câu báo nổi trên màn hình (30/11: trước đây nằm ở đầu trang, đang ở dưới thì không thấy). Báo xong việc tự ẩn sau 5 giây; báo lỗi ở lại tới khi bấm Đóng hoặc làm việc khác.
      let hen = 0;
      const msg = (t, bad) => { const m = $('#cd-msg', page); clearTimeout(hen); $('span', m).textContent = t; m.className = 'alert ' + (bad ? 'error off' : 'ok'); m.setAttribute('role', bad ? 'alert' : 'status'); m.hidden = !t;
        if (t && !bad) hen = setTimeout(() => { m.hidden = true; }, 5000); };
      const badge = () => { state.cd = total(D); $('#cd-total', page).textContent = String(state.cd);
        document.querySelectorAll(`a[href="#${HREF}"]`).forEach((a) => { let b = a.querySelector('.badge, .tb-n');   // menu nằm ngoài trang → tìm trên cả tài liệu
          if (!b && state.cd && a.matches('.item, .hub-tabs a')) { (a.querySelector('span') || a).insertAdjacentHTML('beforeend', ' <span class="badge"></span>'); b = a.querySelector('.badge'); }   // lúc mở trang đang 0 thì menu chưa có chấm
          if (b) { b.textContent = String(state.cd); b.hidden = !state.cd; b.style.display = state.cd ? '' : 'none'; } }); };   // .badge có display riêng nên chỉ hidden thì vẫn hiện số 0
      const redraw = () => { donTich(); $('#cd-tiles', page).outerHTML = str(tiles()); $('#cd-rest', page).outerHTML = str(rest()); $('#cd-foot', page).outerHTML = str(foot());
        const n = $('#cd-nghi-n', page); if (n) n.textContent = `${nghi()?.count || 0} chờ`; badge(); fill(); };
      // "Xem tất cả": các đợt sau vẽ dần
      const fill = () => openAll.forEach((gid) => { const g = groups().find((x) => x.id === gid), box = $(`.cd-grp[data-grp="${gid}"] .cd-rows`, page); if (!g || !box) return;
        let i = box.children.length; const step = () => { if (!box.isConnected || i >= g.items.length) return;
          box.insertAdjacentHTML('beforeend', str(html`${g.items.slice(i, i + CHUNK).map((it) => rowHtml(g, it))}`)); i += CHUNK; setTimeout(step, 0); }; setTimeout(step, 0); });
      const reload = async () => { try { D = await rpc('app_duyet_cho'); } catch (e) { redraw(); msg(`Chưa đọc lại được danh sách (${e?.message || e}) — số đang hiện là số cũ.`, true); return false; } redraw(); return true; };
      // Hỏi một ô (lý do / số tiền). Trả về chuỗi đã nhập, hoặc null nếu đóng.
      const ask = (head, label, { type = 'text', value = '', need = true } = {}) => new Promise((res) => {
        const d = dialog(html`<form class="stack" method="dialog" style="gap:12px;min-width:min(86vw,360px)"><h3 style="margin:0">${head}</h3>
          <label class="field"><span>${label}</span><input class="input" name="v" type="${type}" value="${value}" ${type === 'number' ? 'min="1" step="1000" inputmode="numeric"' : ''}></label>
          <div class="alert error off cd-err" hidden></div>
          <div class="toolbar" style="justify-content:flex-end;gap:8px"><button type="button" class="btn secondary" data-x="1">Đóng</button><button type="submit" class="btn">Đồng ý</button></div></form>`);
        let out = null; d.querySelector('[data-x]').onclick = () => d.close();
        d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const v = d.querySelector('[name=v]').value.trim();
          if (need && (!v || (type === 'number' && !(Number(v) > 0)))) { const er = d.querySelector('.cd-err'); er.textContent = type === 'number' ? 'Nhập số tiền lớn hơn 0.' : 'Ghi lý do.'; er.hidden = false; return; }
          out = v; d.close(); });
        d.addEventListener('close', () => res(out)); });
      // Một lời gọi duyệt cho một dòng; trả về câu lỗi (hoặc '' khi máy chủ nhận).
      const send = async (gid, id, yes, extra) => {
        try {
          if (gid === 'phat') await rpc('app_pc_penalty_set', { p_id: id, p_status: yes ? 'phat' : 'bo', p_amount: yes ? Number(extra) : null, p_reason: yes ? null : extra });
          else if (gid === 'fabi') await rpc('app_ds2_fix_decide', { p_req: id, p_ok: yes, p_note: extra || null });
          else if (gid === 'qc') await rpc('app_stc_gap_approve', { p_kind: 'qc', p_id: id, p_ok: yes });
          else if (gid === 'ghep') await rpc('app_gap_match_approve', { p_id: id, p_ok: yes });
          else if (gid === 'rut') await rpc('app_fund_withdraw_confirm', { p_id: id });
          else return 'Loại việc này mở ở trang gốc (bấm Xem).';
          return '';
        } catch (e) { return e?.message || String(e); }
      };
      // Hỏi thêm thông tin trước khi gửi; null = người dùng đóng hộp.
      const extraFor = async (g, yes, n = 1) => {
        if (g.id === 'phat' && yes) return ask(n > 1 ? `Phạt ${n} khoản đã tích` : 'Phạt khoản này', n > 1 ? 'Số tiền phạt MỖI khoản (đồng)' : 'Số tiền phạt (đồng)', { type: 'number', value: '50000' });
        if (!yes && g.needReason) return ask(n > 1 ? `${g.no} ${n} khoản đã tích` : g.no, 'Lý do');
        if (!yes) return confirm(`${g.no} khoản này?`) ? '' : null;
        if (g.id === 'rut') return confirm('Xác nhận ĐÃ NHẬN tiền? Phiếu rút sẽ khoá, không sửa / xoá được nữa.') ? '' : null;
        return '';
      };

      // Ô số → cuộn tới nhóm; nhóm đang bằng 0 (không vẽ) → dòng cuối trang. Bảng theo ca tải xong đẩy nội dung xuống thì cuộn lại, trừ khi người dùng đã tự cuộn.
      let toi = null; const thoi = () => { toi = null; };
      const cuonToi = (id) => ($(`#cd-g-${id}`, page) || $('.cd-empty', page) || page).scrollIntoView({ block: $(`#cd-g-${id}`, page) ? 'start' : 'center' });
      ['wheel', 'touchmove', 'keydown'].forEach((k) => document.addEventListener(k, thoi, { passive: true }));
      page.addEventListener('click', (e) => { const o = e.target.closest('[data-tile]'); toi = o ? o.dataset.tile : null; if (o) cuonToi(toi); if (e.target.closest('[data-dong]')) msg(''); });

      const nhoTich = (c) => { const k = khoa(c.closest('.cd-grp').dataset.grp, c.closest('.cd-row').dataset.id); if (c.checked) tick.add(k); else tick.delete(k); };
      page.addEventListener('change', (e) => { const c = e.target; if (!c.matches('.cd-pick')) return; nhoTich(c);
        const sec = c.closest('.cd-grp'); $('[data-all]', sec).checked = $$('.cd-pick', sec).every((x) => x.checked); });

      page.addEventListener('click', async (e) => {
        const t = e.target, sec = t.closest('.cd-grp'); if (!sec || sec.dataset.grp === 'nghi') return;
        const g = groups().find((x) => x.id === sec.dataset.grp); if (!g) return;
        if (t.closest('[data-more]')) { openAll.add(g.id); sec.outerHTML = str(grpHtml(g)); fill(); return; }
        if (t.matches('[data-all]')) { $$('.cd-pick', sec).forEach((c) => { c.checked = t.checked; nhoTich(c); }); return; }
        const one = t.closest('[data-yes],[data-no]'), bulk = t.closest('[data-bulk]');
        if ((!one && !bulk) || busy) return;
        const yes = one ? !!one.dataset.yes : bulk.dataset.bulk === 'phat';
        const ids = one ? [Number(one.closest('.cd-row').dataset.id)] : $$('.cd-pick:checked', sec).map((c) => Number(c.closest('.cd-row').dataset.id));
        if (!ids.length) { msg('Chưa tích khoản nào.', true); return; }
        busy = true; msg(''); const btn = one || bulk; btn.disabled = true;   // chặn bấm trùng: đang gửi thì không nhận lần bấm nữa
        try {
          const extra = await extraFor(g, yes, ids.length); if (extra === null) return;
          const done = [], errs = [];
          for (const id of ids) { const er = await send(g.id, id, yes, extra); if (er) errs.push(er); else done.push(id); }
          (bulk ? ids : done).forEach((id) => tick.delete(khoa(g.id, id)));   // gửi hàng loạt xong thì bỏ hết dấu tích của lượt đó, kể cả khoản bị từ chối
          D = afterAction(D, g.id, done);
          const verb = yes ? g.yes : g.no;
          if (!errs.length) { redraw(); msg(ids.length > 1 ? `Đã ${verb.toLowerCase()} ${done.length} khoản.` : `Đã bấm "${verb}".`); }
          else { await reload(); msg(ids.length > 1 ? `Đã ${verb.toLowerCase()} ${done.length}, lỗi ${errs.length}: ${errs[0]}` : errs[0], true); }   // lỗi (vd người khác đã duyệt) → tải lại số thật
        } finally { busy = false; if (btn.isConnected) btn.disabled = false; }
      });

      const host = $('#cd-x2', page);
      const taiBang = async () => {
        try { await mountX2Board(host, { tab: 'duyet', all: true, onChange: (left) => { const cur = nghi()?.count || 0; D = afterAction(D, 'nghi', [], cur - left); redraw(); } }); }   // số đi đúng theo bảng, cả khi tăng
        catch (e) { host.innerHTML = str(html`<div class="alert error off">Không tải được bảng theo ca: ${e?.message || e} <button type="button" class="btn sm secondary" id="cd-lai">Thử lại</button> <a href="#/quan-ly/duyet-buoi">Mở Duyệt theo buổi</a></div>`); $('#cd-lai', host).onclick = () => { host.innerHTML = '<div class="st-meta">Đang tải bảng theo ca…</div>'; taiBang(); }; }
        if (toi && page.isConnected) cuonToi(toi);
      };
      if (host) taiBang();   // không bắt trang chờ bảng: chờ thì app.js kéo về đầu trang sau khi bảng tải xong, mất chỗ đang xem
      badge();
      return () => ['wheel', 'touchmove', 'keydown'].forEach((k) => document.removeEventListener(k, thoi));
    },
  };
}
