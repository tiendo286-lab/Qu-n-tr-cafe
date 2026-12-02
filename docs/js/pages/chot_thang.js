// Chốt tháng: doanh thu (từ phiếu chốt ca), tiền mặt, chuyển khoản, chi phí & thu khác, khoản âm, lãi tạm tính → Chốt tháng (khóa)
// Chủ, Quản lý tổng: mọi cơ sở · Quản lý: cơ sở Chủ giao (máy chủ kiểm tra)
import { hoiLyDo } from '../ly_do.js?v=2026.12.02.5';
import { render as rerender } from '../app.js?v=2026.12.02.5';
import { vnToday } from '../data.js?v=2026.12.02.5';
import { rpc } from '../sb.js?v=2026.12.02.5';
import { bindMoneyInputs, dmy, dt, fmt, parseMoney, result, signed, vnd } from '../tien.js?v=2026.12.02.5';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.02.5';
import { khoaNut } from '../hoi_trung.js?v=2026.12.02.5';

export const perm = 'chot_thang';

const KA = [['chua_xu_ly', 'Chưa xử lý'], ['da_bu', 'Đã bù'], ['tru_luong', 'Trừ lương'], ['mien', 'Miễn']];
const PAY = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
const monthLabel = (m) => `Tháng ${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
const shiftMonth = (m, k) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const sum = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);

// chặng 3 (anh Tiến chốt 22/11/2026): khung "Còn thiếu để chốt tháng" — đếm đúng các việc nút Chốt tháng chặn (máy chủ app_fin_missing,
// cùng điều kiện với app_fin_close), chia ca chưa hoàn thành đối soát theo chỗ kẹt, bấm vào là tới chỗ làm.
const caLb = (x) => `${dmy(x.date).slice(0, 5)} ${x.shift}`;
const qs = (o) => Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `${k}=${v}`).join('&');
// [nhóm, chữ, tab mở ở trang đối soát của ca trong Chốt ca — Đối soát về Chốt ca (thiết kế 22/11): tien = ② Phần tiền · xong = ③ Hoàn thành · viec = ① Phần việc]
const MISS_GRP = [
  ['kt', 'chờ kế toán nhập file Fabi / số dư ngân hàng', 'tien'],
  ['fabi', 'chưa xác nhận Fabi', 'tien'],
  ['hoan_thanh', 'đã xác nhận Fabi, chưa bấm "Hoàn thành đối soát ca"', 'xong'],
  ['viec', 'phần tiền xong, còn phần việc (Nhân sự, Bàn giao…)', 'viec'],
  ['cho', 'đủ điều kiện nhưng chưa ghi nhận', 'xong'],
];
function missBox(M, D, cn, month, cur) {
  const R = D.revenue; const Tt = D.totals; const RC = D.recon || {}; const rc = M?.recon || {};
  const stc = (o) => '#/quan-ly/so-thu-chi?' + qs({ cn, thang: month, ...o });
  const caPg = (tab) => (id) => `#/ca/doi-soat?id=${id}&tab=${tab}`;
  const href = { tien: caPg('tien'), xong: caPg('xong'), viec: caPg('viec'), phieu: (id) => `#/ca/phieu?id=${id}` };
  const chips = (list, to, miss) => html`<div class="ct-chips">${list.map((x) => html`<a class="ct-chip" href="${to(x.id)}">${caLb(x)}${miss && (x.miss || []).length ? html`<small> · ${x.miss.join(', ')}</small>` : ''}</a>`)}</div>`;
  const lines = [];
  if (R.in_progress) lines.push(html`<li><b>${R.in_progress} phiếu chốt ca đang chốt dở</b> — nhân viên chốt xong phiếu mới tính.${(M?.in_progress || []).length ? chips(M.in_progress, href.phieu) : ''}</li>`);
  const left = Number(R.done) - Number(R.recon);
  if (left > 0) {
    const grp = MISS_GRP.filter(([k]) => (rc[k] || []).length);
    lines.push(html`<li><b>${left} ca chưa hoàn thành đối soát</b>${grp.length ? html`<ul class="ct-sub">${grp.map(([k, t, w]) => html`<li><details><summary>${rc[k].length} ca ${t}</summary>${chips(rc[k], href[w], k === 'kt' || k === 'viec')}</details></li>`)}</ul>` : ''}</li>`);
  }
  const nMv = Math.max(Number(M?.unchecked || 0), Number(Tt.uncat || 0));
  if (nMv) lines.push(html`<li><b>${nMv} khoản thu chi ở phiếu ca chưa chọn nhóm</b> — chọn nhóm (hoặc "Không tính") ở <button type="button" class="ct-go" data-go="ct-s4">mục 4 bên dưới</button> hoặc ở <a href="${stc({ tab: 'chi', loc: 'st:todo' })}">Sổ thu chi › Sổ chi</a>.</li>`);
  if (Number(M?.gap_pending)) lines.push(html`<li><b>${M.gap_pending} ca có chênh lệch tiền đang chờ xử lý</b> — xử lý ở trang đối soát của từng ca (<a href="#/ca?cn=${cn}">Chốt ca</a> › bấm ô ca › ② Phần tiền, bước Chênh lệch) hoặc <a href="${stc({ tab: 'tong' })}">Sổ thu chi › Tổng › Việc cần làm</a>.</li>`);
  const ext = Number(M?.ext_bad ?? D.ext_bad ?? 0);
  if (ext) lines.push(html`<li><b>${ext} khoản ở Quỹ ngoài chưa chia hết cho cơ sở</b> — Chủ vào <a href="#/quan-ly/so-thu-chi?${qs({ cn: 'ngoai', tab: 'tong', thang: month })}">Sổ thu chi › Quỹ ngoài</a> để chia.</li>`);
  // tệp 242: nợ khách hàng chưa thu / chưa trừ lương · ca dự kiến thiếu phiếu · ca dư để sau — ba thứ này chặn chốt tháng
  const nk = M?.no_khach || []; const tp = M?.thieu_phieu || []; const cd = M?.ca_du || [];
  if (nk.length) lines.push(html`<li class="ct-nk"><b>${nk.length} khoản nợ khách hàng chưa thu / chưa trừ lương · ${vnd(sum(nk, (x) => x.amount))}</b> — vào <a href="#/quan-ly/cong-no?cn=${cn}&p=khach|khách">Công nợ</a>: khách trả thì bấm Đã thu, khách không trả thì bấm "Khách không trả → Trừ lương". Tháng đã khoá lương thì Chủ bấm Mở khoá lương ở Bảng công trước.
    <details><summary>Xem ${nk.length} khoản</summary>${nk.map((x) => html`<div class="st-meta">${dmy(x.date).slice(0, 5)}${x.shift ? ` ca ${x.shift}` : ''} · ${x.name} · <b>${vnd(x.amount)}</b></div>`)}</details></li>`);
  if (tp.length) lines.push(html`<li class="ct-tp"><b>${tp.length} ca dự kiến chưa có phiếu chốt ca</b> — tích ca rồi ghi "Quán nghỉ" hoặc lý do.
    <details><summary>Chọn ca (${tp.length})</summary><div class="ct-chips">${tp.map((x, i) => html`<label class="ct-chip"><input type="checkbox" class="ct-tpc" value="${i}"> ${caLb(x)}</label>`)}</div>
      <div class="toolbar ct-tpb"><button type="button" class="btn sm secondary" id="ct-tp-all">Tích hết</button><button type="button" class="btn sm" data-tp="nghi">Quán nghỉ</button><button type="button" class="btn sm" data-tp="ly_do">Ghi lý do…</button></div></details></li>`);
  if (cd.length) lines.push(html`<li class="ct-cd"><b>${cd.length} ca dư tiền đang "Để sau"</b> — xử lý phiếu chênh lệch của ca.${chips(cd, href.tien)}</li>`);
  const rc2 = M?.rut_cho || [];   // tệp 254: phiếu rút quỹ chờ Chủ xác nhận cũng chặn chốt tháng
  if (rc2.length) lines.push(html`<li class="ct-rut"><b>${rc2.length} phiếu rút quỹ chờ Chủ xác nhận đã nhận</b>: ${rc2.map((x) => `${dmy(x.date).slice(0, 5)} ${x.method === 'tien_mat' ? 'tiền mặt' : 'chuyển khoản'} ${vnd(x.amount)}`).join(', ')} — Chủ bấm Đã nhận tiền ở <a href="${stc({ tab: 'tong' })}">Sổ thu chi › Tổng</a> (phiếu ghi nhầm thì xoá ở đó).</li>`);
  const gap = Number(RC.gap || 0);
  return html`<section class="card ct-miss ${lines.length ? '' : 'ok'}" id="ct-miss">
    <h2>${lines.length ? `Còn thiếu để chốt ${monthLabel(month).toLowerCase()}` : `✓ Không còn việc nào chặn chốt ${monthLabel(month).toLowerCase()}`}</h2>
    ${lines.length ? html`<ul class="ct-ml">${lines}</ul>` : ''}
    ${RC.active && gap ? html`<div class="st-meta">Tiền đã rút về đang lệch ${signed(gap)} so với tiền phải rút về — không chặn, nhưng khi chốt phải ghi lý do (xem <button type="button" class="ct-go" data-go="ct-s6">mục 6</button>; tiền rút về ghi ở <a href="${stc({ tab: 'tong' })}">Sổ thu chi › Tổng</a>).</div>` : ''}
    ${month >= cur ? html`<div class="st-meta">Tháng chưa kết thúc nên số còn thay đổi; chỉ bấm chốt được sau ngày cuối tháng.</div>` : ''}</section>`;
}
// trang Tất cả: mỗi cơ sở một dòng tóm tắt, bấm tên để vào khung chi tiết
function missOverview(rows, MS, month, cur, q) {
  const ext = Math.max(0, ...MS.map((M) => Number(M?.ext_bad || 0)));
  return html`<section class="card ct-miss" id="ct-miss"><h2>Còn thiếu để chốt ${monthLabel(month).toLowerCase()}</h2>
    <ul class="ct-ml">${rows.map((r, i) => {
      const M = MS[i]; const R = r.revenue || {}; const it = [];
      if (Number(R.in_progress)) it.push(`${R.in_progress} phiếu đang chốt dở`);
      if (Number(R.done) > Number(R.recon)) it.push(`${R.done - R.recon} ca chưa hoàn thành đối soát`);
      const nMv = Math.max(Number(M?.unchecked || 0), Number(r.totals?.uncat || 0));
      if (nMv) it.push(`${nMv} khoản thu chi chưa chọn nhóm`);
      if (Number(M?.gap_pending)) it.push(`${M.gap_pending} ca có chênh lệch chờ xử lý`);
      if ((M?.no_khach || []).length) it.push(`${M.no_khach.length} khoản nợ khách chưa xử lý`);
      if ((M?.thieu_phieu || []).length) it.push(`${M.thieu_phieu.length} ca thiếu phiếu`);
      if ((M?.rut_cho || []).length) it.push(`${M.rut_cho.length} phiếu rút chờ xác nhận`);
      if ((M?.ca_du || []).length) it.push(`${M.ca_du.length} ca dư để sau`);
      if (r.recon?.active && Number(r.recon.gap)) it.push(`tiền rút về lệch ${signed(r.recon.gap)} (ghi lý do khi chốt)`);
      return html`<li><a href="${q({ cn: r.branch_id })}"><b>${r.code}</b></a>: ${r.closed ? html`<span class="pill ok">Đã chốt</span>` : it.length ? it.join(' · ') : html`<span class="pill ok">Đủ điều kiện chốt</span>`}</li>`;
    })}${ext ? html`<li><b>${ext} khoản ở Quỹ ngoài chưa chia hết cho cơ sở</b> (chung mọi cơ sở) — Chủ vào <a href="#/quan-ly/so-thu-chi?${qs({ cn: 'ngoai', tab: 'tong', thang: month })}">Sổ thu chi › Quỹ ngoài</a> để chia.</li>` : ''}</ul>
    <div class="st-meta">Bấm tên cơ sở để xem từng ca còn kẹt ở đâu.${month >= cur ? ' Tháng chưa kết thúc nên số còn thay đổi.' : ''}</div></section>`;
}

export async function render({ params }) {
  const cur = vnToday().slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : cur;
  const B = await rpc('app_fin_branches');
  if (!B.branches.length) {
    return { title: 'Chốt tháng', html: html`${STYLE}<div class="page-head"><div><h1>Chốt tháng</h1></div></div>
      <div class="card">Chủ chưa giao cơ sở nào cho bạn. Nhờ anh chủ vào <strong>Chốt tháng › Cài đặt › Giao cơ sở cho quản lý</strong>.</div>` };
  }
  const cn = params.cn === 'all' && B.admin ? 'all' : B.branches.some((b) => String(b.id) === params.cn) ? Number(params.cn) : B.admin ? 'all' : B.branches[0].id;
  const q = (o) => '#/quan-ly/chot-thang?' + Object.entries({ thang: month, cn, ...o }).map(([k, v]) => `${k}=${v}`).join('&');
  const head = html`<div class="page-head"><div><h1>Chốt tháng</h1>
      <div class="sub">Doanh thu lấy từ phiếu chốt ca (số đã đối soát). Chi phí: khoản chi ở phiếu ca + khoản nhập thêm. Chốt tháng xong thì số liệu tháng đó bị khóa.</div></div>
      <div class="toolbar"><div id="saved-indicator" class="saved" role="status" hidden></div>
      ${B.admin ? html`<button type="button" class="btn sm secondary" id="ct-set">⚙ Cài đặt</button>` : ''}</div></div>
    <section class="card ct-bar">
      <div class="ct-month"><a class="btn sm secondary" href="${q({ thang: shiftMonth(month, -1) })}" aria-label="Tháng trước">‹</a>
        <strong>${monthLabel(month)}</strong>${month === cur ? html`<span class="pill info">Tháng này</span>` : ''}
        <a class="btn sm secondary" href="${q({ thang: shiftMonth(month, 1) })}" aria-label="Tháng sau">›</a></div>
      <nav class="branch-tabs" aria-label="Cơ sở">${B.admin ? html`<a class="${cn === 'all' ? 'on' : ''}" href="${q({ cn: 'all' })}">Tất cả</a>` : ''}
        ${B.branches.map((b) => html`<a class="${cn === b.id ? 'on' : ''}" href="${q({ cn: b.id })}" title="${b.name}">${b.code}</a>`)}</nav>
    </section>`;

  if (cn === 'all') {
    const [rows, ...MB] = await Promise.all([rpc('app_fin_overview', { p_month: month }),
      ...B.branches.map((b) => rpc('app_fin_missing', { p_branch: b.id, p_month: month }).catch(() => null))]);
    const MS = rows.map((r) => MB.find((M) => M && Number(M.branch_id) === Number(r.branch_id)) || null);
    const T = (k) => sum(rows, (r) => r.totals[k]);
    const body = html`<section class="card flush"><div class="card-head"><h2>Tổng hợp ${monthLabel(month)}</h2><span class="st-meta">Bấm tên cơ sở để xem chi tiết và chốt</span></div>
      <div class="table-wrap"><table class="table rt ct-ov">
        <thead><tr><th>Cơ sở</th><th class="r">Doanh thu</th><th class="r">Chi phí</th><th class="r">Thu khác</th><th class="r">Lãi tạm tính</th><th class="r">Lệch tiền mặt</th><th class="r">Khoản âm</th><th class="r" title="Tiền đã rút về so với tiền phải rút về">Đối chiếu tiền</th><th title="Ca đã chốt / số ca dự kiến · ĐS = đã đối soát">Phiếu ca</th><th>Trạng thái</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr>
          <th scope="row"><a href="${q({ cn: r.branch_id })}" title="${r.name}">${r.code}</a></th>
          <td class="r" data-label="Doanh thu">${vnd(r.totals.revenue)}</td><td class="r" data-label="Chi phí">${vnd(r.totals.chi)}</td>
          <td class="r" data-label="Thu khác">${vnd(r.totals.thu)}</td>
          <td class="r ${r.totals.profit < 0 ? 'ct-neg' : 'ct-pos'}" data-label="Lãi tạm tính"><strong>${signed(r.totals.profit)}</strong></td>
          <td class="r" data-label="Lệch tiền mặt">${r.cash.gap ? signed(r.cash.gap) : '0đ'}</td>
          <td class="r" data-label="Khoản âm">${vnd(r.shortfalls.total)}</td>
          <td class="r" data-label="Đối chiếu tiền">${!r.recon?.active ? '—' : Number(r.recon.gap) === 0 ? html`<span class="pill ok">KHỚP</span>` : html`<span class="pill warn">Lệch ${signed(r.recon.gap)}</span>`}</td>
          <td data-label="Phiếu ca">${r.revenue.done}/${r.revenue.expect} · ĐS ${r.revenue.recon}</td>
          <td data-label="Trạng thái">${r.closed ? html`<span class="pill ok">Đã chốt</span>` : html`<span class="pill mute">Chưa chốt</span>`}</td></tr>`)}
          <tr class="ct-total"><th scope="row">Tổng</th><td class="r" data-label="Doanh thu">${vnd(T('revenue'))}</td><td class="r" data-label="Chi phí">${vnd(T('chi'))}</td>
            <td class="r" data-label="Thu khác">${vnd(T('thu'))}</td><td class="r" data-label="Lãi tạm tính"><strong>${signed(T('profit'))}</strong></td>
            <td class="r" data-label="Lệch tiền mặt">${signed(sum(rows, (r) => r.cash.gap))}</td><td class="r" data-label="Khoản âm">${vnd(sum(rows, (r) => r.shortfalls.total))}</td><td></td><td></td>
            <td data-label="Đã chốt">${rows.filter((r) => r.closed).length}/${rows.length}</td></tr></tbody></table></div></section>`;
    const miss = rows.every((r) => r.closed) ? '' : missOverview(rows, MS, month, cur, q);
    return { title: 'Chốt tháng', html: html`${STYLE}${head}${miss}${body}`, mount: () => mountSettings(B) };
  }

  const [D, M] = await Promise.all([rpc('app_fin_month', { p_branch: cn, p_month: month }),
    rpc('app_fin_missing', { p_branch: cn, p_month: month }).catch(() => null)]);
  const R = D.revenue; const Tt = D.totals; const locked = !!D.closed;
  const cats = (k) => D.categories.filter((c) => c.kind === k && c.active && !/kho tổng/i.test(c.name || ''));   // tệp 242: tiền hàng kho không ghi tay — trả kho ở Quỹ kho
  const RC = D.recon || {}; const gap = Number(RC.gap || 0);
  const note = R.done < R.expect ? `Mới có ${R.done}/${R.expect} ca có phiếu chốt ca hoàn thành (tính tới hôm nay) — kiểm tra ngày nào thiếu phiếu.` : '';
  const dayRows = D.days.map((d) => { const gap = d.counted !== null && d.expected !== null ? d.counted - d.expected : null; return { ...d, gap }; });

  const kpi = html`<section class="ct-kpis">
    <div class="ct-k"><span>Doanh thu</span><b>${vnd(Tt.revenue)}</b></div>
    <div class="ct-k"><span>Chi phí</span><b>${vnd(Tt.chi)}</b></div>
    <div class="ct-k"><span>Thu khác</span><b>${vnd(Tt.thu)}</b></div>
    <div class="ct-k ${Tt.profit < 0 ? 'ct-neg' : 'ct-pos'}"><span>Lãi tạm tính</span><b>${signed(Tt.profit)}</b></div></section>`;
  const status = html`<section class="card ct-status ${locked ? 'done' : ''}">
    <div><strong>${D.branch_code} – ${D.branch_name} · ${monthLabel(month)}</strong>
      ${locked ? html`<div class="st-meta">ĐÃ CHỐT bởi ${D.closed.by} · ${dt(D.closed.at)}${D.closed.note ? ' · ' + D.closed.note : ''}. Số liệu tháng này đã khóa.</div>`
        : html`<div class="st-meta">Chưa chốt. Kiểm tra từng phần bên dưới rồi bấm <strong>Chốt tháng</strong> (sau khi hết tháng).</div>`}</div>
    ${locked ? html`<span class="pill ok">ĐÃ CHỐT</span>` : html`<span class="pill mute">Chưa chốt</span>`}
    ${note && !locked ? html`<div class="st-meta ct-warn">Lưu ý: ${note}</div>` : ''}</section>`;
  const miss = locked ? '' : missBox(M, D, cn, month, cur);

  const tg = D.thieu_ghi || [];
  const secTg = tg.length ? html`<section class="card stack ct-sec" id="ct-tg"><details><summary>Ca không có phiếu đã ghi lý do (${tg.length})</summary>${tg.map((x, i) => html`<div class="ct-row"><div class="grow"><strong>${caLb(x)}</strong> · ${x.kind === 'nghi' ? 'Quán nghỉ' : x.reason}${x.kind === 'nghi' && x.reason ? ` · ${x.reason}` : ''}<div class="st-meta">${x.by || ''} · ${x.at || ''}</div></div>${locked ? '' : html`<button type="button" class="btn sm secondary ct-tgx" data-i="${i}">Bỏ ghi</button>`}</div>`)}</details></section>` : '';
  const secRev = html`<section class="card stack ct-sec"><h2>1. Doanh thu (từ phiếu chốt ca)</h2>
    <div class="kv">
      <div>Tổng doanh thu</div><div><strong>${vnd(R.total_revenue)}</strong></div>
      <div>Tiền mặt theo POS</div><div>${vnd(R.pos_cash)}</div>
      <div>Chuyển khoản theo POS</div><div>${vnd(R.pos_transfer)}</div>
      ${R.debt_new ? html`<div>Nợ phát sinh (chưa thu)</div><div>${vnd(R.debt_new)}</div>` : ''}
      ${R.debt_col_tm || R.debt_col_ck ? html`<div>Khách trả nợ</div><div>TM ${vnd(R.debt_col_tm)} · CK ${vnd(R.debt_col_ck)}</div>` : ''}
      <div>Số cốc</div><div>${fmt(R.cups)}</div>
      <div>Phiếu chốt ca</div><div>${R.done}/${R.expect} ca đã chốt · ${R.recon} ca đã đối soát${R.in_progress ? ` · ${R.in_progress} đang chốt` : ''}</div></div></section>`;

  const C = D.cash;
  const secCash = html`<section class="card stack ct-sec"><h2>2. Tiền mặt</h2>
    <div class="kv">
      <div>Tiền mặt theo POS</div><div>${vnd(C.pos_cash)}</div>
      <div>Thu / chi tiền mặt tại ca</div><div>${signed(C.moves_cash)}</div>
      ${C.debt_cash ? html`<div>Khách trả nợ bằng tiền mặt</div><div>${signed(C.debt_cash)}</div>` : ''}
      <div><strong>Tiền mặt thu ròng trong tháng</strong></div><div><strong>${vnd(Number(C.pos_cash) + Number(C.moves_cash) + Number(C.debt_cash))}</strong></div>
      <div>Lệch khi quản lý đếm cuối ngày</div><div>${result(C.gap)} ${C.gap ? html`<span class="st-meta">(${signed(C.gap)})</span>` : ''}</div>
      <div>Số ngày đã đếm cuối ngày</div><div>${C.days_counted}/${C.days_open} ngày có bán${C.days_counted < C.days_open ? html` <span class="pill warn">${C.days_open - C.days_counted} ngày chưa đếm</span>` : ''}</div></div>
    ${dayRows.length ? html`<details><summary>Chi tiết từng ngày (${dayRows.length})</summary><div class="table-wrap"><table class="table rt ct-days">
      <thead><tr><th>Ngày</th><th class="r">Ca xong</th><th class="r">Đầu ngày</th><th class="r">TM POS</th><th class="r">Thu chi TM</th><th class="r">Phải có</th><th class="r">QL đếm</th><th class="r">Lệch</th></tr></thead>
      <tbody>${dayRows.map((d) => html`<tr><th scope="row"><a href="#/quan-ly/doi-soat?ngay=${d.date}">${dmy(d.date)}</a></th>
        <td class="r" data-label="Ca xong">${d.done}</td><td class="r" data-label="Đầu ngày">${vnd(d.opening)}</td><td class="r" data-label="TM POS">${vnd(d.pos_cash)}</td>
        <td class="r" data-label="Thu chi TM">${signed(d.moves_cash)}</td><td class="r" data-label="Phải có">${vnd(d.expected)}</td>
        <td class="r" data-label="QL đếm">${d.counted === null ? html`<span class="st-meta">chưa đếm</span>` : vnd(d.counted)}</td>
        <td class="r ${d.gap < 0 ? 'ct-neg' : ''}" data-label="Lệch">${d.gap === null ? '—' : d.gap ? signed(d.gap) : 'Khớp'}</td></tr>`)}</tbody></table></div></details>` : html`<div class="st-meta">Chưa có ngày nào có phiếu ca hoàn thành.</div>`}</section>`;

  const K = D.bank;
  const secBank = html`<section class="card stack ct-sec"><h2>3. Chuyển khoản</h2>
    <div class="kv">
      <div>Chuyển khoản theo POS</div><div>${vnd(K.pos_transfer)}</div>
      <div>Thực nhận (kế toán nhập số dư)</div><div>${K.shifts_ok ? vnd(K.received) : '—'} <span class="st-meta">${K.shifts_ok}/${K.shifts} ca đã nhập đủ tài khoản</span></div>
      ${K.shifts_ok ? html`<div>Chênh lệch (các ca đã nhập)</div><div>${result(K.received - K.pos_transfer_ok)} <span class="st-meta">(${signed(K.received - K.pos_transfer_ok)})</span></div>` : ''}</div>
    ${K.shifts_ok < K.shifts ? html`<div class="st-meta">Còn ${K.shifts - K.shifts_ok} ca kế toán chưa nhập đủ số dư ngân hàng (tab Kế toán › Chuyển khoản thực nhận).</div>` : ''}</section>`;

  const catOpts = (kind, sel, withNone) => html`${withNone ? html`<option value="">— Chưa phân nhóm —</option>` : ''}${[...cats(kind), ...D.categories.filter((c) => sel && String(c.id) === String(sel) && !cats(kind).includes(c))].map((c) => html`<option value="${c.id}" ${String(sel) === String(c.id) ? 'selected' : ''}>${c.name}</option>`)}`;
  const byChi = D.by_cat.filter((x) => x.kind === 'chi'); const byThu = D.by_cat.filter((x) => x.kind === 'thu');
  const secCost = html`<section class="card stack ct-sec" id="ct-s4"><h2>4. Chi phí và thu khác</h2>
    <div class="ct-cats">
      <div><div class="pc-sub">CHI PHÍ THEO NHÓM</div>${byChi.length ? html`<div class="kv">${byChi.map((x) => html`<div>${x.name}</div><div>${vnd(x.amount)}</div>`)}<div><strong>Tổng chi</strong></div><div><strong>${vnd(Tt.chi)}</strong></div></div>` : html`<div class="st-meta">Chưa có khoản chi.</div>`}</div>
      <div><div class="pc-sub">THU KHÁC THEO NHÓM</div>${byThu.length ? html`<div class="kv">${byThu.map((x) => html`<div>${x.name}</div><div>${vnd(x.amount)}</div>`)}<div><strong>Tổng thu khác</strong></div><div><strong>${vnd(Tt.thu)}</strong></div></div>` : html`<div class="st-meta">Chưa có khoản thu khác.</div>`}</div></div>

    <div class="pc-sub">KHOẢN THU CHI GHI Ở PHIẾU CHỐT CA (${D.moves.length}) <span class="st-meta">— chọn nhóm (hoặc "Không tính" nếu không phải chi phí, vd: giải trình lệch tiền) là đã đối soát khoản đó. Xem đầy đủ ở <a href="#/quan-ly/so-thu-chi?tab=chi&thang=${month}&cn=${cn}">Sổ thu chi › Sổ chi</a></span></div>
    ${D.moves.length ? html`<div class="ct-list">${D.moves.map((m) => { const k = m.amount < 0 ? 'chi' : 'thu'; const v = m.excluded ? 'x' : m.category_id || '';
      return html`<div class="ct-row ${!m.excluded && !m.category_id ? 'todo' : ''} ${m.excluded ? 'off' : ''}">
        <div class="grow"><strong>${m.note || '(không ghi nội dung)'}</strong><div class="st-meta"><a href="#/ca/phieu?id=${m.report_id}">Ca ${m.shift} ${dmy(m.date)}</a> · ${PAY[m.kind]}</div></div>
        <div class="ct-amt ${m.amount < 0 ? 'ct-neg' : ''}">${signed(m.amount)}</div>
        <select class="input sm ct-mv" data-r="${m.report_id}" data-k="${m.mkey}" aria-label="Nhóm" ${locked || m.auto === 'muon' ? 'disabled' : ''}>${catOpts(k, v, true)}<option value="x" ${v === 'x' ? 'selected' : ''}>Không tính</option></select></div>`; })}</div>`
      : html`<div class="st-meta">Không có khoản thu chi nào ở phiếu ca.</div>`}

    <div class="ct-subhead"><div class="pc-sub" style="margin:0">KHOẢN NHẬP THÊM (${D.entries.length}) <span class="st-meta">— mặt bằng, lương, điện nước… (trả tiền kho tổng ghi ở <a href="#/quan-ly/quy-kho">Quỹ kho</a>)</span></div>
      ${locked ? '' : html`<button type="button" class="btn sm" id="ct-add">+ Thêm khoản chi / thu</button>`}</div>
    ${D.entries.length ? html`<div class="ct-list">${D.entries.map((e) => html`<div class="ct-row">
        <div class="grow"><strong>${e.note}</strong><div class="st-meta">${dmy(e.entry_date)} · ${e.kind === 'chi' ? 'Chi' : 'Thu'} · ${e.category || 'Chưa phân nhóm'} · ${PAY[e.pay_method]} · ${e.by || ''}</div></div>
        <div class="ct-amt ${e.kind === 'chi' ? 'ct-neg' : ''}">${e.kind === 'chi' ? '−' : '+'}${vnd(e.amount)}</div>
        ${(D.bank_ca || {})['e:' + e.id] ? html`<span class="st-meta ct-bk">🔒 <a href="#/ca/doi-soat?id=${D.bank_ca['e:' + e.id].id}&tab=tien">Mở ca ${D.bank_ca['e:' + e.id].shift} ${dmy(D.bank_ca['e:' + e.id].date).slice(0, 5)} để sửa</a></span>` : locked ? '' : html`<span class="toolbar" style="gap:6px"><button type="button" class="btn sm secondary ct-ed" data-id="${e.id}">Sửa</button><button type="button" class="btn sm secondary danger ct-del" data-id="${e.id}" aria-label="Xóa">×</button></span>`}</div>`)}</div>`
      : html`<div class="st-meta">Chưa nhập khoản nào.</div>`}
    <div class="pc-sub" style="margin-top:8px">HÀNG KHO TỔNG (${(D.kho || []).length} hóa đơn · ${vnd(Tt.chi_kho || 0)}) <span class="st-meta">— tổng bill phiếu xuất kho tổng trong tháng, thanh toán 1 lần cuối tháng (không lấy tiền của quán) · <a href="#/hang-hoa/kiem-soat?thang=${month}&cn=${cn}">Hàng hoá › Kiểm soát ›</a></span></div>
    ${(D.kho || []).length ? html`<div class="ct-list">${D.kho.map((x) => html`<div class="ct-row"><div class="grow"><strong>${x.doc_no}</strong><div class="st-meta">${dmy(x.date)} · ${x.state === 'dang_chuyen' ? 'đang chuyển' : 'đã nhận'}</div></div><div class="ct-amt ct-neg">−${vnd(x.total)}</div></div>`)}</div>` : ''}
    <div class="pc-sub" style="margin-top:8px">CHI PHÍ / THU CHIA TỪ QUỸ NGOÀI (${(D.ext || []).length}) <span class="st-meta">— Chủ ghi ở Sổ thu chi › Quỹ ngoài, chia cho cơ sở; không lấy tiền của quán</span></div>
    ${(D.ext || []).length ? html`<div class="ct-list">${D.ext.map((x) => html`<div class="ct-row">
        <div class="grow"><strong>${x.note}</strong><div class="st-meta">${dmy(x.date)} · ${x.kind === 'chi' ? 'Chi' : 'Thu'} · ${x.category || ''} · phần của cơ sở / tổng ${vnd(x.total)}</div></div>
        <div class="ct-amt ${x.kind === 'chi' ? 'ct-neg' : ''}">${x.kind === 'chi' ? '−' : '+'}${vnd(x.amount)}</div></div>`)}</div>`
      : html`<div class="st-meta">Không có.</div>`}</section>`;

  const S = D.shortfalls;
  const secKa = html`<section class="card stack ct-sec"><h2>5. Khoản âm của nhân viên</h2>
    ${S.count ? html`<div class="kv"><div><strong>Tổng khoản âm (${S.count})</strong></div><div><strong>${vnd(S.total)}</strong></div>${KA.map(([k, l]) => html`<div>${l}</div><div>${vnd(S[k])}</div>`)}</div>
      <a class="st-meta" href="#/quan-ly/so-thu-chi?tab=chi&loc=st:tl&thang=${month}">Mở phiếu trừ lương trong Sổ chi ›</a>` : html`<div class="st-meta">Không có khoản âm trong tháng.</div>`}
    ${Number(S.khach_no) ? html`<div class="st-meta">Riêng: khách không trả nợ, đã trừ lương <b>${vnd(S.khach_no)}</b> (không thuộc tiền thiếu của ca, không phải chi phí).</div>` : ''}</section>`;

  const secEnd = html`<section class="card stack ct-sec" id="ct-s6"><h2>6. Kết quả và chốt tháng</h2>
    <div class="kv">
      <div>Doanh thu</div><div>${vnd(Tt.revenue)}</div>
      <div>+ Thu khác</div><div>${vnd(Tt.thu)}</div>
      <div>− Chi phí</div><div>${vnd(Tt.chi)} <span class="st-meta">(ở phiếu ca ${vnd(Tt.chi_ca)} · nhập thêm ${vnd(Tt.chi_tay)}${Tt.chi_ngoai ? ` · chia từ quỹ ngoài ${vnd(Tt.chi_ngoai)}` : ''}${Tt.chi_kho ? ` · hàng kho tổng ${vnd(Tt.chi_kho)}` : ''})</span></div>
      <div><strong>Lãi tạm tính</strong></div><div class="${Tt.profit < 0 ? 'ct-neg' : 'ct-pos'}"><strong>${signed(Tt.profit)}</strong></div></div>
    <div class="st-meta">"Tạm tính" vì chỉ gồm các khoản đã nhập. Khoản âm của nhân viên không trừ vào lãi (đã nằm trong tiền thiếu của ca).</div>
    ${RC.active ? html`<div class="pc-sub" style="margin-top:6px">ĐỐI CHIẾU: LÃI TẠM TÍNH → TIỀN PHẢI RÚT VỀ</div>
      <div class="kv ct-rc">
        <div>Lãi tạm tính</div><div>${signed(RC.profit)}</div>
        ${RC.debt_new ? html`<div>− Khách nợ phát sinh (chưa thu)</div><div>−${vnd(RC.debt_new)}</div>` : ''}
        ${RC.debt_col ? html`<div>+ Thu được nợ</div><div>+${vnd(RC.debt_col)}</div>` : ''}
        ${RC.ext_cost ? html`<div>+ Chi phí chia từ Quỹ ngoài (không lấy tiền quán)</div><div>${signed(RC.ext_cost)}</div>` : ''}
        ${RC.kho_cost ? html`<div>+ Hàng kho tổng (thanh toán cuối tháng, không lấy tiền quán)</div><div>+${vnd(RC.kho_cost)}</div>` : ''}
        ${RC.moves_excluded ? html`<div>+ Thu chi phiếu ca "Không tính"</div><div>${signed(RC.moves_excluded)}</div>` : ''}
        ${RC.shortfalls ? html`<div>− Khoản âm nhân viên (tiền thiếu)</div><div>−${vnd(RC.shortfalls)}</div>` : ''}
        ${RC.kho_quy ? html`<div>${RC.kho_quy < 0 ? '− Cho kho tổng mượn' : '+ Kho tổng trả tiền mượn'} (Quỹ kho)</div><div>${signed(RC.kho_quy)}</div>` : ''}
        ${RC.bu ? html`<div>+ Nhân viên bù khoản âm vào quỹ</div><div>+${vnd(RC.bu)}</div>` : ''}
        ${RC.opening ? html`<div>+ Số dư quỹ đầu tháng</div><div>+${vnd(RC.opening)}</div>` : ''}
        <div><strong>= Tiền phải rút về</strong></div><div><strong>${vnd(RC.must)}</strong></div>
        <div><strong>Tiền đã rút về</strong> <a class="st-meta" href="#/quan-ly/so-thu-chi?tab=tong&thang=${month}&cn=${cn}">Sổ thu chi ›</a></div><div><strong>${vnd(RC.withdrawn)}</strong> <span class="st-meta">(TM ${vnd(RC.withdrawn_tm)} · CK ${vnd(RC.withdrawn_ck)})</span></div>
        <div><strong>Kết quả</strong></div><div>${gap === 0 ? html`<span class="pill ok">KHỚP</span>` : html`<span class="pill warn">LỆCH ${signed(gap)}</span>`}</div></div>
      ${gap !== 0 ? html`<div class="st-meta">Lệch do: ${[RC.closing ? `còn trong quỹ chưa rút ${vnd(RC.closing)}` : '', RC.cash_diff ? `tiền mặt nộp quỹ chênh so với phiếu ca ${signed(RC.cash_diff)}` : '', RC.bank_diff ? `chuyển khoản về chênh so với phiếu ca ${signed(RC.bank_diff)}` : ''].filter(Boolean).join(' · ') || 'xem Sổ thu chi › Tổng'}. Khi chốt tháng phải ghi lý do lệch.</div>` : ''}` : ''}
    <div class="toolbar">
      ${locked ? (D.can_reopen ? html`<button type="button" class="btn secondary danger" id="ct-reopen">Mở lại tháng (Chủ)</button>` : '')
        : month >= cur ? html`<button type="button" class="btn" disabled title="Chỉ chốt được tháng đã kết thúc">Chốt tháng (sau khi hết tháng)</button>`
        : html`<button type="button" class="btn" id="ct-close">CHỐT ${monthLabel(month).toUpperCase()}</button>`}</div>
    ${D.log.length ? html`<details><summary>Lịch sử chốt / mở lại (${D.log.length})</summary>${D.log.map((l) => html`<div class="rc-log">${dt(l.at)} · ${l.by} · <strong>${l.action === 'chot' ? 'Chốt tháng' : 'Mở lại tháng'}</strong>${l.reason ? ` · ${l.reason}` : ''}</div>`)}</details>` : ''}</section>`;

  return {
    title: `Chốt tháng ${D.branch_code}`,
    html: html`${STYLE}${head}${status}${miss}${kpi}<div class="ct-grid">${secRev}${secCash}${secBank}${secKa}</div>${secTg}${secCost}${secEnd}`,
    mount() {
      mountSettings(B); mountBranch(D, cn, month, cats, catOpts); mountThieu(D, M, cn);
      $$('.ct-go').forEach((b) => b.addEventListener('click', () => document.getElementById(b.dataset.go)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
    },
  };
}

function mountBranch(D, cn, month, cats, catOpts) {
  $$('.ct-mv').forEach((s) => s.addEventListener('change', async () => {
    let ld = null; const mv = (D.moves || []).find((m) => String(m.report_id) === s.dataset.r && m.mkey === s.dataset.k);
    if (s.value === 'x' && mv && !(mv.excluded && mv.set) && !/^(Chi lương – |Khách mượn – )/.test(mv.note || '')) { ld = await hoiLyDo(`${mv.note || ''} · ${fmt(Math.abs(mv.amount))}đ`); if (ld === null) { rerender(); return; } }   // tệp 240
    if (s.dataset.gui) return; s.dataset.gui = '1'; s.disabled = true;
    try { await rpc('app_fin_move_set', { p_report: Number(s.dataset.r), p_mkey: s.dataset.k, p_category: s.value && s.value !== 'x' ? Number(s.value) : null, p_excluded: s.value === 'x', p_ly_do: ld }); rerender(); }
    catch (e) { delete s.dataset.gui; s.disabled = false; showSaved(e.message, true); }
  }));
  const entryForm = (e = {}) => {
    const kind = e.kind || 'chi';
    const d = dialog(html`<form class="stack ct-dlg" style="gap:12px"><h2 style="margin:0">${e.id ? 'Sửa khoản' : 'Thêm khoản chi / thu'}</h2>
      <div class="pc-line" role="radiogroup" aria-label="Loại"><label class="radio-pill"><input type="radio" name="kind" value="chi" ${kind === 'chi' ? 'checked' : ''}> Chi phí</label><label class="radio-pill"><input type="radio" name="kind" value="thu" ${kind === 'thu' ? 'checked' : ''}> Thu khác</label></div>
      <label class="field"><span>Ngày</span><input class="input" type="date" name="date" value="${e.entry_date || (vnToday().startsWith(month) ? vnToday() : month + '-01')}" min="${month}-01" max="${D.to}"></label>
      <label class="field"><span>Nhóm</span><select class="input" name="cat">${catOpts(kind, e.category_id || '', true)}</select></label>
      <label class="field"><span>Nội dung</span><input class="input" name="note" value="${e.note || ''}" placeholder="vd: Tiền nhà tháng ${Number(month.slice(5))}" autocomplete="off"></label>
      <label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" value="${e.amount ? fmt(e.amount) : ''}" autocomplete="off"></label>
      <div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" ${(e.pay_method || 'tien_mat') === 'tien_mat' ? 'checked' : ''}> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan" ${e.pay_method === 'chuyen_khoan' ? 'checked' : ''}> Chuyển khoản</label></div>
      <div id="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    bindMoneyInputs(d);
    const f = d.querySelector('form');
    f.addEventListener('change', (ev) => { if (ev.target.name === 'kind') f.cat.innerHTML = str(catOpts(ev.target.value, '', true)); });
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
      const p = { branch_id: cn, entry_date: f.date.value, kind: f.querySelector('input[name=kind]:checked').value, category_id: f.cat.value || null, note: f.note.value, amount: parseMoney(f.amt.value), pay_method: f.querySelector('input[name=pay]:checked').value };
      try { await rpc('app_fin_entry_save', { p_id: e.id || null, p }); d.close(); flash('Đã lưu.'); rerender(); }
      catch (err) { d.querySelector('#ct-err').innerHTML = str(html`<div class="alert error">${err.message}</div>`); }
    }); });
  };
  $('#ct-add')?.addEventListener('click', () => entryForm());
  $$('.ct-ed').forEach((b) => b.addEventListener('click', () => entryForm(D.entries.find((x) => x.id === Number(b.dataset.id)))));
  $$('.ct-del').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; const ld = window.prompt('Xóa khoản này? Ghi lý do:', 'Ghi nhầm'); if (ld === null) return; if (!ld.trim()) { showSaved('Ghi lý do xoá.', true); return; }   // tệp 254
    b.disabled = true; try { await rpc('app_fin_entry_delete', { p_id: Number(b.dataset.id), p_reason: ld.trim() }); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
  $('#ct-close')?.addEventListener('click', async () => {
    const g = D.recon?.active ? Number(D.recon.gap) : 0;
    const note = prompt(`Chốt ${D.branch_code} tháng ${month.slice(5)}/${month.slice(0, 4)}?\nSau khi chốt, phiếu ca, đối soát, kiểm đếm cuối ngày, chi phí và sổ quỹ của tháng này bị khóa.\n${g ? `Tiền đã rút về LỆCH ${fmt(g)}đ so với tiền phải rút về — ghi lý do (bắt buộc):` : 'Ghi chú (không bắt buộc):'}`, '');
    if (note === null) return;
    if (g && !note.trim()) { showSaved('Phải ghi lý do lệch tiền rồi mới chốt tháng.', true); return; }
    const bt = $('#ct-close'); if (bt.disabled) return; bt.disabled = true;
    try { await rpc('app_fin_close', { p_branch: cn, p_month: month, p_note: note }); flash('Đã chốt tháng.'); rerender(); } catch (e) { bt.disabled = false; showSaved(e.message, true); }
  });
  $('#ct-reopen')?.addEventListener('click', async () => {
    const why = prompt('Mở lại tháng đã chốt để sửa. Lý do (bắt buộc):', '');
    if (why === null) return;
    const bt = $('#ct-reopen'); if (bt.disabled) return; bt.disabled = true;
    try { await rpc('app_fin_reopen', { p_branch: cn, p_month: month, p_reason: why }); flash('Đã mở lại tháng.'); rerender(); } catch (e) { bt.disabled = false; showSaved(e.message, true); }
  });
}

// tệp 242: ca dự kiến thiếu phiếu — ghi "Quán nghỉ" hoặc lý do
function mountThieu(D, M, cn) {
  const tp = M?.thieu_phieu || [];
  $('#ct-tp-all')?.addEventListener('click', () => { const cs = $$('.ct-tpc'); const on = !cs.every((c) => c.checked); cs.forEach((c) => { c.checked = on; }); });
  $$('[data-tp]').forEach((b) => b.addEventListener('click', async () => {
    const ca = $$('.ct-tpc').filter((c) => c.checked).map((c) => tp[Number(c.value)]);
    if (!ca.length) { showSaved('Tích ca trước.', true); return; }
    const box = b.closest('.ct-tpb'); let ld = null;
    if (b.dataset.tp === 'ly_do') { ld = await hoiLyDo(`${ca.length} ca không có phiếu`, 'Ca không có phiếu: ghi lý do', 'vd: mất điện, phiếu ghi trên giấy'); if (!ld) return; }
    else if (!confirm(`Ghi "Quán nghỉ" cho ${ca.length} ca đã tích?`)) return;
    await khoaNut(box, async () => { try { await rpc('app_fin_thieu_ghi', { p_branch: cn, p_ca: ca, p_kind: b.dataset.tp, p_reason: ld }); flash(`Đã ghi ${ca.length} ca.`); rerender(); } catch (e) { showSaved(e.message, true); } });
  }));
  $$('.ct-tgx').forEach((b) => b.addEventListener('click', async () => {
    const x = (D.thieu_ghi || [])[Number(b.dataset.i)]; if (!x || b.disabled) return; b.disabled = true;
    try { await rpc('app_fin_thieu_ghi', { p_branch: cn, p_ca: [{ date: x.date, shift: x.shift }], p_kind: 'bo', p_reason: null }); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
}

// Cài đặt (Chủ / Quản lý tổng): nhóm chi / thu; Chủ: giao cơ sở cho quản lý
function mountSettings(B) {
  $('#ct-set')?.addEventListener('click', async () => {
    const D = await rpc('app_fin_month', { p_branch: B.branches[0].id, p_month: vnToday().slice(0, 7) });
    const M = B.owner ? await rpc('app_fin_managers').catch(() => []) : [];
    const catRow = (c) => html`<div class="pc-line ct-cat" data-id="${c.id}"><span class="pill ${c.kind === 'chi' ? 'warn' : 'ok'}">${c.kind === 'chi' ? 'Chi' : 'Thu'}</span>
      <input class="input sm grow" value="${c.name}" aria-label="Tên nhóm"><label class="st-meta" style="display:flex;gap:4px;align-items:center"><input type="checkbox" ${c.active ? 'checked' : ''}> Dùng</label></div>`;
    const d = dialog(html`<div class="stack ct-dlg" style="gap:14px"><h2 style="margin:0">Cài đặt chốt tháng</h2>
      <div class="pc-sub" style="margin:0">NHÓM CHI / THU</div>
      <div class="stack" style="gap:6px" id="ct-cats">${D.categories.map(catRow)}</div>
      <div class="pc-line"><select class="input sm" id="ct-nk" aria-label="Loại nhóm mới"><option value="chi">Chi</option><option value="thu">Thu</option></select><input class="input sm grow" id="ct-nn" placeholder="Tên nhóm mới" autocomplete="off"><button type="button" class="btn sm secondary" id="ct-na">+ Thêm</button></div>
      ${B.owner ? html`<div class="pc-sub" style="margin:0">GIAO CƠ SỞ CHO QUẢN LÝ <span class="st-meta">— quản lý chỉ xem / chốt cơ sở được giao</span></div>
        ${M.length ? M.map((m) => html`<div class="ct-mgr" data-acc="${m.account_id}"><strong>${m.name}</strong><div class="pc-line">${B.branches.map((b) => html`<label class="radio-pill"><input type="checkbox" value="${b.id}" ${m.branches.includes(b.id) ? 'checked' : ''}> ${b.code}</label>`)}</div></div>`)
          : html`<div class="st-meta">Chưa có tài khoản vai trò Quản lý.</div>`}` : ''}
      <div id="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Đóng</button><button type="button" class="btn sm" id="ct-save">Lưu</button></div></div>`);
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    const err = (m) => { d.querySelector('#ct-err').innerHTML = str(html`<div class="alert error">${m}</div>`); };
    d.querySelector('#ct-na').addEventListener('click', () => khoaNut(d, async () => {
      const name = d.querySelector('#ct-nn').value.trim(); if (!name) return;
      try { await rpc('app_fin_category_save', { p_id: null, p_kind: d.querySelector('#ct-nk').value, p_name: name, p_sort: 50, p_active: true }); d.close(); flash('Đã thêm nhóm.'); rerender(); } catch (e) { err(e.message); }
    }));
    d.querySelector('#ct-save').addEventListener('click', () => khoaNut(d, async () => {
      try {
        for (const r of d.querySelectorAll('.ct-cat')) {
          const c = D.categories.find((x) => x.id === Number(r.dataset.id)); const name = r.querySelector('input.input').value.trim(); const on = r.querySelector('input[type=checkbox]').checked;
          if (c && (c.name !== name || !!c.active !== on)) await rpc('app_fin_category_save', { p_id: c.id, p_kind: c.kind, p_name: name, p_sort: c.sort_order, p_active: on });
        }
        for (const r of d.querySelectorAll('.ct-mgr')) {
          const ids = [...r.querySelectorAll('input:checked')].map((x) => Number(x.value)); const m = M.find((x) => x.account_id === Number(r.dataset.acc));
          if (JSON.stringify([...m.branches].sort()) !== JSON.stringify([...ids].sort())) await rpc('app_fin_manager_set', { p_account: m.account_id, p_branches: ids });
        }
        d.close(); flash('Đã lưu cài đặt.'); rerender();
      } catch (e) { err(e.message); }
    }));
  });
}

const STYLE = html`<style>
  .ct-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; }
  .ct-month { display: flex; align-items: center; gap: 10px; }
  .ct-month strong { font-size: 17px; min-width: 120px; text-align: center; }
  .ct-status { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; padding: 14px 16px; }
  .ct-status.done { border-left: 5px solid var(--ok-line); }
  .ct-warn { flex-basis: 100%; }
  .ct-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .ct-k { background: var(--card); border-radius: 14px; box-shadow: var(--shadow); padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; border-top: 4px solid var(--primary); min-width: 0; }
  .ct-k span { font-size: 12px; font-weight: 700; color: var(--ink-2); text-transform: uppercase; letter-spacing: .03em; }
  .ct-k b { font-size: 20px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .ct-k.ct-pos { border-top-color: var(--ok-line); } .ct-k.ct-neg { border-top-color: var(--off-line); }
  .ct-neg, .ct-neg b, .ct-neg strong { color: #b91c1c; } .ct-pos b, .ct-pos strong { color: var(--ok-ink); }
  .ct-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
  .ct-sec { gap: 12px; padding: 16px; min-width: 0; }
  .ct-sec h2 { font-size: 17px; }
  .ct-sec .kv { grid-template-columns: minmax(0, max-content) minmax(0, 1fr); }
  .ct-sec .kv > div { min-width: 0; overflow-wrap: anywhere; }
  .ct-sec .pill { white-space: normal; }
  .ct-cats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .ct-list { display: flex; flex-direction: column; }
  .ct-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--line); flex-wrap: wrap; }
  .ct-row .grow { flex: 1 1 200px; min-width: 0; }
  .ct-row.todo { background: var(--warn-bg); border-radius: 8px; padding: 8px; }
  .ct-row.off .ct-amt, .ct-row.off strong { color: var(--muted); text-decoration: line-through; }
  .ct-amt { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ct-row select { width: 190px; max-width: 100%; }
  .ct-subhead { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
  .table .r { text-align: right; }
  .ct-ov th, .ct-ov td { padding-left: 10px; padding-right: 10px; } .ct-ov tbody th { background: none; } .ct-total th, .ct-total td { background: var(--sage-bg); font-weight: 700; }
  .ct-dlg { width: min(520px, calc(100vw - 56px)); }
  .ct-mgr { display: flex; flex-direction: column; gap: 6px; padding: 8px 0; border-bottom: 1px dashed var(--line); }
  .pc-sub { font-size: 12px; font-weight: 700; letter-spacing: .03em; color: var(--ink-2); }
  .pc-line { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .pc-line .grow { flex: 1 1 160px; min-width: 0; }
  .radio-pill { display: inline-flex; gap: 6px; align-items: center; border: 1px solid var(--line-strong); border-radius: 10px; padding: 8px 12px; font-size: 14px; cursor: pointer; }
  .radio-pill:has(input:checked) { border-color: var(--primary); background: var(--caramel-soft); font-weight: 600; }
  .rc-log { font-size: 13px; padding: 3px 0; border-bottom: 1px dashed var(--line-soft); }
  details > summary { cursor: pointer; font-weight: 600; }
  .ct-miss { padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; border-left: 5px solid var(--warn-line); min-width: 0; }
  .ct-miss.ok { border-left-color: var(--ok-line); }
  .ct-miss h2 { font-size: 17px; margin: 0; }
  .ct-ml { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  .ct-ml li { overflow-wrap: anywhere; min-width: 0; }
  .ct-sub { margin: 6px 0 0; padding-left: 2px; display: flex; flex-direction: column; gap: 4px; list-style: none; }
  .ct-sub summary { font-weight: 500; }
  .ct-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 2px; }
  .ct-chip { display: inline-block; border: 1px solid var(--line-strong); border-radius: 999px; padding: 3px 10px; font-size: 13px; text-decoration: none; background: var(--card); max-width: 100%; overflow-wrap: anywhere; }
  .ct-chip small { color: var(--ink-2); }
  .ct-go { background: none; border: 0; padding: 0; color: var(--primary-dark); text-decoration: underline; cursor: pointer; font: inherit; }
  @media (max-width: 900px) { .ct-grid, .ct-cats { grid-template-columns: minmax(0, 1fr); } .ct-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 760px) { .ct-k b { font-size: 17px; } .ct-row select { width: 100%; } }
</style>`;
