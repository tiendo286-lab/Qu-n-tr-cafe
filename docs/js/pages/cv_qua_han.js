// Bước 109 — Quá hạn & phạt: việc quá hạn tự vào đây; Chủ xác nhận phạt (sửa được số tiền) hoặc bỏ qua (ghi lý do). Quản lý tổng xem.
// 23/12 (tệp 348, anh Tiến: "Thêm nút quyết nhiều khoản"): Chủ tích nhiều khoản rồi Phạt / Bỏ qua một lần — máy chủ quyết từng khoản như bấm lẻ, một khoản lỗi thì không ghi khoản nào.
import { rpc } from '../sb.js?v=2026.12.23.12';
import { vnToday } from '../data.js?v=2026.12.23.12';
import { $, dialog, html, str } from '../ui.js?v=2026.12.23.12';
import { JOBS, ROLE, jobName, STYLE, dur, fd, money, ms, shortName, toast } from '../cv_chung.js?v=2026.12.23.12';

export const perm = 'phan_cong';
let TAB = 'cho';
let FJOB = '', FQ = '';   // bộ lọc (anh Tiến 29/11): loại việc + tên người
const bo = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export async function render({ params }) {
  const month = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : vnToday().slice(0, 7);
  let D = await rpc('app_pc_penalties', { p_month: month });
  const SEL = new Set(), AMT = new Map();   // khoản đang tích; số tiền đã sửa (giữ khi vẽ lại)
  let hien = [];   // các khoản chờ đang hiện trên màn (theo bộ lọc)
  const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
  const amtText = (x) => (AMT.has(x.id) ? AMT.get(x.id) : vnd(x.fine || D.default_fine));
  const amtOf = (x) => +String(amtText(x)).replace(/\D/g, '');
  const chon = () => hien.filter((x) => SEL.has(x.id));
  const draw = () => {
    const ALL = D.rows || [], ed = D.can_edit, now = D.now;
    const jobs = [...new Set(ALL.map((x) => x.job))].map((j) => ({ j, name: jobName(j) || 'Việc khác', n: ALL.filter((x) => x.job === j).length })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    if (FJOB && !jobs.some((x) => String(x.j) === FJOB)) FJOB = '';
    const R = ALL.filter((x) => (!FJOB || String(x.job) === FJOB) && (!FQ || bo(x.name).includes(bo(FQ))));
    const filtered = !!FJOB || !!FQ;
    const by = { cho: R.filter((x) => x.status === 'cho'), phat: R.filter((x) => x.status === 'phat'), bo: R.filter((x) => x.status === 'bo') };
    const per = {};
    R.forEach((x) => { const r = per[x.name] = per[x.name] || { n: 0, ph: 0, amt: 0, bo: 0 }; r.n++; if (x.status === 'phat') { r.ph++; r.amt += Number(x.amount || 0); } if (x.status === 'bo') r.bo++; });
    const row = (x) => {
      const end = x.end_at || now, open = !x.end_at, late = ms(end) - ms(x.due_at);
      let act;
      if (x.status === 'cho') act = ed ? html`<input class="input" inputmode="numeric" aria-label="Số tiền phạt" value="${amtText(x)}" data-amt="${x.id}"><button class="btn sm danger" data-phat="${x.id}">Xác nhận phạt</button><button class="btn sm secondary" data-bo="${x.id}">Bỏ qua</button>` : html`<span class="pill warn">Chờ Chủ xác nhận</span>`;
      else if (x.status === 'phat') act = html`<span class="pill off">Đã phạt ${money(x.amount)} · ${fd(x.decided_at)}</span>${ed ? html`<button class="btn sm secondary" data-undo="${x.id}">Huỷ</button>` : ''}`;
      else act = html`<span class="pill mute">Bỏ qua: ${x.reason}</span>${ed ? html`<button class="btn sm secondary" data-undo="${x.id}">Huỷ</button>` : ''}`;
      return html`<div class="qh-row"><div>${x.status === 'cho' && ed ? html`<label class="qh-ck"><input type="checkbox" data-ck="${x.id}" ${SEL.has(x.id) ? 'checked' : ''} aria-label="Chọn khoản của ${shortName(x.name)}"><b>${shortName(x.name)}</b></label>` : html`<b>${shortName(x.name)}</b>`}<div class="pc-sub">${ROLE[x.role] || ''}</div></div>
        <div><span class="pc-jb">${jobName(x.job)}</span>${x.code ? html` <span class="pc-br">${x.code}</span>` : ''}${x.step ? html` <span class="pc-sub">bước: ${x.step}</span>` : ''}<div style="margin-top:3px;font-size:14px">${x.title}</div>${(x.others || []).length ? html`<div class="pc-sub">Giao cùng ${x.others.map(shortName).join(', ')} — phạt người nào anh chọn</div>` : ''}</div>
        <div style="font-size:13px">Hạn ${fd(x.due_at)}<br><b class="red">Trễ ${dur(late)}</b> · ${open ? html`<span class="pill off">vẫn chưa làm</span>` : html`<span class="pill mute">đã làm, trễ</span>`}</div>
        <div class="qh-act">${act}</div></div>`;
    };
    const L = by[TAB];
    hien = TAB === 'cho' && ed ? L : [];
    [...SEL].forEach((id) => { if (!hien.some((x) => x.id === id)) SEL.delete(id); });
    return html`
      <div class="pc-info">Việc quá hạn tự vào đây. <b>Không tự trừ tiền</b>: Chủ xem rồi bấm <b>Xác nhận phạt</b> (sửa được số tiền) hoặc <b>Bỏ qua</b> (ghi lý do)${ed ? html`; tích nhiều khoản để quyết <b>một lần</b>` : ''}. Phạt xong, nhân viên nhận thông báo và thấy ở "Việc của tôi", lý do "Bị phạt do không hoàn thành công việc đúng hạn". Trừ vào lương khi làm Bảng công (đợt 3).${ed ? '' : html` <b>Quản lý tổng chỉ xem.</b>`}</div>
      <div class="pc-chips" style="align-items:center">${[['cho', 'Chờ xác nhận'], ['phat', 'Đã phạt'], ['bo', 'Đã bỏ qua']].map(([k, l]) => html`<button class="pc-chip ${TAB === k ? 'on' : ''}" data-tab="${k}">${l} (${by[k].length})</button>`)}
        <input class="input" type="month" id="qh-m" value="${month}" style="margin-left:auto;max-width:170px" aria-label="Tháng"></div>
      <div class="qh-flt"><select class="input" id="qh-job" aria-label="Lọc theo loại việc"><option value="">Tất cả loại việc (${ALL.length})</option>${jobs.map((x) => html`<option value="${x.j}" ${String(x.j) === FJOB ? 'selected' : ''}>${x.name} (${x.n})</option>`)}</select>
        <input class="input" type="search" id="qh-q" value="${FQ}" placeholder="Tìm tên người…" aria-label="Tìm theo tên người">
        ${filtered ? html`<button class="btn sm secondary" id="qh-clr">Bỏ lọc</button><span class="pc-sub" id="qh-n">Đang lọc: ${R.length}/${ALL.length} dòng</span>` : ''}</div>
      ${hien.length ? html`<label class="qh-ck qh-all"><input type="checkbox" id="qh-all"><span>Chọn tất cả ${hien.length} khoản đang hiện</span></label>` : ''}
      <div class="card" style="padding:0">${L.length ? L.map(row) : html`<div class="pc-sub" style="padding:20px;text-align:center">Không có</div>`}</div>
      ${ed ? html`<div class="qh-bar" id="qh-bar" role="region" aria-label="Quyết các khoản đã chọn" hidden><b id="qh-k"></b><div class="qh-bar-b"><button type="button" class="btn sm secondary" id="qh-bochon">Bỏ chọn</button><button type="button" class="btn sm secondary" id="qh-bon">Bỏ qua</button><button type="button" class="btn sm danger" id="qh-phatn">Phạt</button></div></div>` : ''}
      <div class="pc-sec">Tổng tháng ${month.split('-').reverse().join('/')}${filtered ? ' · theo bộ lọc' : ''}</div>
      <div class="card" style="padding:6px 8px;overflow-x:auto"><table class="pc-tbl"><thead><tr><th>Người</th><th class="n">Lần quá hạn</th><th class="n">Đã phạt</th><th class="n">Tiền phạt</th><th class="n">Bỏ qua</th></tr></thead>
        <tbody>${Object.entries(per).map(([n, r]) => html`<tr><td><b>${shortName(n)}</b></td><td class="n">${r.n}</td><td class="n">${r.ph}</td><td class="n"><b>${money(r.amt)}</b></td><td class="n">${r.bo}</td></tr>`)}${Object.keys(per).length ? '' : html`<tr><td colspan="5" class="pc-sub">Chưa có</td></tr>`}</tbody></table></div>`;
  };
  return {
    title: 'Quá hạn & phạt',
    html: html`${STYLE}<style>.qh-row{display:grid;grid-template-columns:150px minmax(0,1fr) 170px auto;gap:12px;align-items:center;padding:12px 14px;border-top:1px solid var(--line-soft)}.qh-row:first-child{border-top:0}
      .qh-act{display:flex;gap:6px;align-items:center;justify-content:flex-end;flex-wrap:wrap}.qh-act input{width:100px;text-align:right}
      .qh-flt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}.qh-flt select{max-width:280px;min-width:0;flex:1 1 200px}.qh-flt input{max-width:240px;min-width:0;flex:1 1 160px}
      .qh-ck{display:inline-flex;gap:8px;align-items:center;cursor:pointer;min-height:32px}.qh-ck input{width:20px;height:20px;flex:none;margin:0}.qh-all{margin:2px 0 8px 14px;font-size:14px}
      .qh-bar{position:sticky;bottom:8px;z-index:5;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:10px;padding:10px 14px;background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.16)}.qh-bar[hidden]{display:none}.qh-bar-b{display:flex;gap:6px;flex-wrap:wrap}
      .qh-ds{max-height:38vh;overflow:auto;border:1px solid var(--line-soft);border-radius:10px;padding:4px 10px}.qh-ds div{display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:14px}
      @media (max-width:1180px) and (min-width:861px){.qh-row{grid-template-columns:130px minmax(0,1fr)}.qh-act{justify-content:flex-start}}   /* UI-06: máy tính nhỏ không tràn ngang */
      @media (max-width:860px){.qh-row{grid-template-columns:1fr;gap:6px}.qh-act{justify-content:flex-start}}</style>
      <div class="page-head"><div><h1>Quá hạn & phạt</h1><div class="sub">Mỗi lần quá hạn: Chủ xác nhận phạt hoặc bỏ qua</div></div></div><div id="pc-body">${draw()}</div>`,
    mount(root) {
      const body = $('#pc-body', root);
      // thanh dưới danh sách: hiện khi có khoản được tích
      const bar = () => {
        const K = chon(), b = $('#qh-bar', body), all = $('#qh-all', body);
        if (all) { all.checked = K.length > 0 && K.length === hien.length; all.indeterminate = K.length > 0 && K.length < hien.length; }
        if (!b) return; b.hidden = !K.length;
        $('#qh-k', b).textContent = `Đã chọn ${K.length} khoản · tổng ${money(K.reduce((s, x) => s + amtOf(x), 0))}`;
      };
      const ve = () => { body.innerHTML = str(draw()); bar(); };
      const reload = async (msg) => { D = await rpc('app_pc_penalties', { p_month: month }); ve(); if (msg) toast(msg); };
      // quyết các khoản đang tích: hỏi lại rồi gửi MỘT lần
      const nhieu = (kieu) => {
        const K = chon(), phat = kieu === 'phat'; if (!K.length) return;
        if (K.length > 500) { alert('Mỗi lần quyết tối đa 500 khoản. Lọc bớt rồi chọn lại.'); return; }
        const sai = phat ? K.find((x) => !amtOf(x)) || K.find((x) => amtOf(x) > 5000000) : null;
        if (sai) { alert(amtOf(sai) ? `Tiền phạt tối đa 5.000.000đ một khoản — xem lại khoản của ${shortName(sai.name)}` : `Nhập số tiền phạt cho khoản của ${shortName(sai.name)}`); $(`[data-amt="${sai.id}"]`, body)?.focus(); return; }
        const tong = K.reduce((s, x) => s + amtOf(x), 0), ng = new Map();
        K.forEach((x) => { const g = ng.get(x.name) || { n: 0, t: 0 }; g.n++; g.t += amtOf(x); ng.set(x.name, g); });
        const d = dialog(html`<div class="stack pc-dlg"><h2>${phat ? `Phạt ${K.length} khoản · tổng ${money(tong)}` : `Bỏ qua ${K.length} khoản, không phạt`}</h2>
          <div class="qh-ds">${[...ng].map(([n, g]) => html`<div><span><b>${shortName(n)}</b> · ${g.n} khoản</span>${phat ? html`<b>${money(g.t)}</b>` : ''}</div>`)}</div>
          ${phat ? html`<div style="font-size:13px;color:var(--muted)">Mỗi người nhận thông báo từng khoản. Phạt nhầm thì bấm Huỷ ở thẻ Đã phạt.</div>` : html`<label class="pc-fld"><span>Lý do chung (bắt buộc)</span><input class="input" id="qh-why" placeholder="vd: nghỉ phép, kế toán chậm file…"></label>`}
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn secondary" data-close>Đóng</button><button type="button" class="btn ${phat ? 'danger' : ''}" data-ok>${phat ? 'Phạt' : 'Bỏ qua'} ${K.length} khoản</button></div></div>`);
        $('[data-close]', d).onclick = () => d.close();
        const nut = $('[data-ok]', d);
        nut.onclick = async () => {
          const why = phat ? null : $('#qh-why', d).value.trim(); if (!phat && !why) { alert('Ghi lý do bỏ qua'); return; }
          if (nut.disabled) return; nut.disabled = true; nut.textContent = 'Đang ghi…';
          let loi = null; const items = K.map((x) => (phat ? { id: x.id, amount: amtOf(x) } : { id: x.id }));
          try { await rpc('app_pc_penalty_set_many', { p_items: items, p_status: kieu, p_reason: why }); SEL.clear(); K.forEach((x) => AMT.delete(x.id)); } catch (e) { loi = e; }
          d.close();
          try { await reload(loi ? null : phat ? `Đã phạt ${K.length} khoản · ${money(tong)} — đã báo cho người bị phạt` : `Đã bỏ qua ${K.length} khoản`); } catch (e) { loi = loi || e; }
          if (loi) alert(loi.message || loi);   // máy chủ từ chối: không khoản nào được ghi, danh sách vừa tải lại
        };
      };
      bar();
      const set = async (id, status, amount, reason, msg) => { try { await rpc('app_pc_penalty_set', { p_id: id, p_status: status, p_amount: amount, p_reason: reason }); await reload(msg); } catch (e) { alert(e.message || e); } };
      body.addEventListener('change', (e) => { if (e.target.id === 'qh-job') { FJOB = e.target.value; SEL.clear(); ve(); }
        else if (e.target.id === 'qh-all') { const on = e.target.checked; SEL.clear(); if (on) hien.forEach((x) => SEL.add(x.id)); body.querySelectorAll('[data-ck]').forEach((c) => { c.checked = on; }); bar(); }
        else if (e.target.dataset.ck) { const id = +e.target.dataset.ck; if (e.target.checked) SEL.add(id); else SEL.delete(id); bar(); } });
      body.addEventListener('input', (e) => { if (e.target.dataset.amt) { AMT.set(+e.target.dataset.amt, e.target.value); bar(); return; }
        if (e.target.id !== 'qh-q') return; FQ = e.target.value; SEL.clear(); const at = e.target.selectionStart; ve();
        const q = $('#qh-q', body); q.focus(); try { q.setSelectionRange(at, at); } catch (_) { /* bỏ qua */ } });
      body.addEventListener('change', (e) => { if (e.target.id === 'qh-m' && /^\d{4}-\d{2}$/.test(e.target.value)) location.hash = `#/cong-viec/qua-han?thang=${e.target.value}`; });
      body.addEventListener('click', (e) => {
        if (e.target.closest('#qh-clr')) { FJOB = ''; FQ = ''; SEL.clear(); ve(); return; }
        if (e.target.closest('#qh-bochon')) { SEL.clear(); ve(); return; }
        if (e.target.closest('#qh-phatn')) { nhieu('phat'); return; }
        if (e.target.closest('#qh-bon')) { nhieu('bo'); return; }
        const t = e.target.closest('[data-tab]'); if (t) { TAB = t.dataset.tab; SEL.clear(); ve(); return; }
        const p = e.target.closest('[data-phat]'), b = e.target.closest('[data-bo]'), u = e.target.closest('[data-undo]');
        if (p) {
          const id = +p.dataset.phat, x = D.rows.find((r) => r.id === id), amt = +String($(`[data-amt="${id}"]`, body).value).replace(/\D/g, '');
          if (!amt) { alert('Nhập số tiền phạt'); return; }
          p.disabled = true; set(id, 'phat', amt, null, `Đã phạt ${money(amt)} · ${shortName(x.name)} — đã báo cho người bị phạt`);
        } else if (b) {
          const id = +b.dataset.bo, x = D.rows.find((r) => r.id === id);
          const d = dialog(html`<div class="stack pc-dlg"><h2>Bỏ qua, không phạt ${shortName(x.name)}</h2><label class="pc-fld"><span>Lý do (bắt buộc)</span><input class="input" id="qh-why" placeholder="vd: nghỉ phép, kế toán chậm file…"></label>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn secondary" data-close>Đóng</button><button type="button" class="btn" data-ok>Bỏ qua</button></div></div>`);
          $('[data-close]', d).onclick = () => d.close();
          $('[data-ok]', d).onclick = () => { const w = $('#qh-why', d).value.trim(); if (!w) { alert('Ghi lý do bỏ qua'); return; } d.close(); set(id, 'bo', null, w, 'Đã bỏ qua'); };
        } else if (u) set(+u.dataset.undo, 'cho', null, null, 'Đã huỷ — quay về Chờ xác nhận');
      });
    },
  };
}
