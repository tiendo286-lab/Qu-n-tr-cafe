// Bảng công tháng (bước 39): số ca / giờ thực tế từ phiếu chốt ca, giờ x2 được cộng, giờ bị trừ (nghỉ nhờ quản lý tìm người), lương tiền mặt đã trả.
// Dùng để đối chiếu khi chốt lương trên HRM. Kèm danh sách nghỉ & làm thay trong tháng + xử lý khiếu nại.
import { render as rerender } from './app.js?v=2026.12.09.16';
import { downloadXlsx } from './excel.js?v=2026.12.09.16';
import { rpc } from './sb.js?v=2026.12.09.16';
import { dmy, dt, fmt } from './tien.js?v=2026.12.09.16';
import { $, $$, dialog, flash, go, html, str } from './ui.js?v=2026.12.09.16';
import { hrmHtml, hrmMount, hrmXls } from './bang_cong_hrm.js?v=2026.12.09.16';
import { phieuHrm } from './bang_cong_hrm_tinh.js?v=2026.12.09.16';

const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// 09/12 (anh Tiến: "tách riêng tab này ra 1 trang riêng phần chốt tháng"): thẻ "Việc cần làm trên HRM" thành trang riêng #/quan-ly/chot-thang/hrm
// (pages/doi_soat_hrm.js gọi với o.hrm = true); Bảng công ở Chốt & báo cáo chỉ còn phần Tổng tháng. Nội dung dời nguyên, đổi sau.
export async function renderBangCong(params, nav, o = {}) {
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.thang || '') ? params.thang : today;   // a6.28
  const rieng = !!o.hrm, the = rieng ? 'hrm' : 'tong';   // trang riêng Đối soát lương HRM · Bảng công (Tổng tháng)
  const layX = () => rpc('app_bc_hrm', { p_month: month }).catch(() => null);
  // tệp 299: khoản cộng / trừ nhập tay của tháng — máy chủ chưa có thì null (ẩn khối nhập)
  let [D, H, KG, X, KT] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_ca_helpers').catch(() => null), rpc('app_kn258_list', { p_month: month }).catch(() => []), the === 'hrm' ? layX() : null,
    the === 'hrm' ? rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : null)).catch(() => null) : null]);
  // tệp 258: khiếu nại của dòng đã đổi (chuyển quán / đổi cơ sở / đổi lịch) mà người gửi không còn dòng nào trong ca — giữ lại để xem
  const kg = Array.isArray(KG) ? KG : [], kgCho = kg.filter((g) => !g.resolved_at).length;
  // tệp 205: người ngoài làm hộ ca (kể cả người đã ẩn) — ghi rõ trong bảng công. Không đọc được danh sách thì bảng vẫn hiện như cũ.
  const NN = new Set([...(H?.outside || []), ...(H?.outside_hidden || [])].map((x) => Number(x.id))); const isNN = (r) => NN.has(Number(r.employee_id));
  // tệp 233: ca trả tiền mặt (người ngoài, nhân viên cũ làm ngoài lịch…) tách khỏi phần trả qua HRM, kể cả x2. Tổng giờ, giờ trừ, phạt giữ nguyên. Máy chủ chưa có trường tm_* thì như cũ.
  const tmG = (r) => Number(r.tm_hours) || 0, hrmG = (r) => Math.round((Number(r.hours) - tmG(r)) * 100) / 100, hrmX = (r) => Math.round((Number(r.x2_hours) - (Number(r.tm_x2_hours) || 0)) * 100) / 100, hetTm = (r) => Number(r.tm_ca) > 0 && hrmG(r) <= 0;
  const daTra = (r) => (r.da_tra != null ? Number(r.da_tra) : Math.max(Number(r.cash_paid) || 0, Number(r.tm_paid) || 0));   // tệp 266 (a6.22): ô cũ + phiếu ghép + khoản gán kiểu cũ cộng lại (máy chủ tính; bản cũ lấy số lớn hơn)
  const app = D.rows.filter((r) => !r.pay_cash && !hetTm(r)); const cash = D.rows.filter((r) => r.pay_cash || hetTm(r));
  const tm = D.rows.filter((r) => Number(r.tm_ca) > 0), thieu = tm.filter((r) => Number(r.tm_thieu_ca) > 0), thieuCa = thieu.reduce((t, r) => t + Number(r.tm_thieu_ca), 0);
  const tmTable = () => html`<section class="card flush" id="bc-tm"><div class="card-head"><h2>Trả tiền mặt và HRM (${tm.length})</h2>${D.can_resolve ? html`<a class="st-meta" href="#/quan-ly/duyet-buoi?xem=tien&thang=${month}">Ghép phiếu chi</a>` : ''}</div><div class="table-wrap"><table class="table rt"><thead><tr><th>Nhân viên</th><th class="r">Tổng giờ</th><th class="r">Trả tiền mặt</th><th class="r">Chưa ghép phiếu</th><th class="r">Trả qua HRM</th><th class="r">x2 qua HRM</th></tr></thead>
    <tbody>${tm.map((r) => html`<tr data-tm="${r.employee_id}"><td data-label="Nhân viên"><strong>${r.code} – ${r.name}</strong>${isNN(r) ? html` <span class="pill warn">Người ngoài</span>` : r.status !== 'Đang làm' ? html` <span class="pill mute">${r.status}</span>` : ''}</td><td class="r" data-label="Tổng giờ">${h2(r.hours)}</td>
      <td class="r" data-label="Trả tiền mặt"><span>${h2(tmG(r))} giờ${r.tm_paid == null ? '' : html` · <strong>${fmt(r.tm_paid)}đ</strong>`}</span></td><td class="r" data-label="Chưa ghép phiếu">${Number(r.tm_thieu_ca) ? html`<strong style="color:#b91c1c">${h2(r.tm_thieu_hours)} giờ (${r.tm_thieu_ca} ca)</strong>` : '—'}</td>
      <td class="r" data-label="Trả qua HRM"><strong>${h2(hrmG(r))}</strong></td><td class="r" data-label="x2 qua HRM"><span><strong>${h2(hrmX(r))}</strong>${Number(r.tm_x2_hours) ? html`<br><span class="st-meta" style="display:inline-block;max-width:130px;white-space:normal">${h2(r.tm_x2_hours)} giờ ${Number(r.tm_thieu_ca) ? 'thuộc ca tiền mặt' : 'đã trả tiền mặt'}</span>` : ''}</span></td></tr>`)}</tbody></table></div></section>`;
  // tệp 237: ca tính HRM mà còn ô "Đã trả lương tiền mặt" — phải thu lại tiền rồi xoá ô ở trang của ca; chỉ hiển thị, ô xoá rồi thì nhãn tự hết
  const thuLai = (r) => (r.thu_lai?.length ? html`<details class="bc-thu" data-thu="${r.employee_id}" style="font-weight:400;white-space:normal"><summary style="cursor:pointer;color:#b91c1c;font-weight:700;min-height:32px;line-height:32px">Cần thu lại ${fmt(r.thu_lai.reduce((t, x) => t + Number(x.tien), 0))}đ</summary><div class="st-meta">Ca này tính lương HRM. Thu lại tiền rồi vào ca xoá ô Đã trả lương tiền mặt.</div>${r.thu_lai.map((x) => html`<div><a href="#/ca/doi-soat?id=${x.report_id}">${dmy(x.date)} · ${x.branch} · ca ${x.shift}</a>: <strong>${fmt(x.tien)}đ</strong></div>`)}</details>` : '');
  // tệp 238 (2b): Trừ âm tiền — phiếu trừ lương còn hiệu lực của tháng, bấm xem từng ca
  const truAm = (r) => (r.am?.length ? html`<details class="bc-am" data-am="${r.employee_id}" style="display:inline-block;text-align:left;white-space:normal"><summary style="cursor:pointer;color:#b91c1c;font-weight:700;min-height:32px;line-height:32px">−${fmt(r.tru_am)}đ</summary>${r.am.map((x) => html`<div style="font-size:13px"><a href="#/ca/doi-soat?id=${x.report_id}">${dmy(x.date)} · ${x.branch} · ca ${x.shift}</a>: <strong>${fmt(x.tien)}đ</strong> <span class="st-meta">${x.item || ''}</span></div>`)}</details>` : '—');
  const outs = D.covers.filter((c) => c.outsider);
  const ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  const note = (r) => {
    const cs = D.covers.filter((c) => c.approved && (c.absent_id === r.employee_id || c.helper_id === r.employee_id));
    return cs.filter((c) => (c.absent_id === r.employee_id ? c.nghi_tinh : c.thay_tinh) !== false).map((c) => (c.absent_id === r.employee_id ? `${dmy(c.date)} nghỉ (${c.reason_label})${Number(c.deduct_hours) > 0 ? ` −${h2(c.deduct_hours)}g` : ''}${Number(c.fine) > 0 ? ` phạt ${fmt(c.fine)}đ` : ''}` : `${dmy(c.date)} làm thay${c.x2 ? ` x2 +${h2(c.hours)}g` : ''}`)).join('; ');
  };
  const table = (rows, isCash) => html`<table class="table rt"><thead><tr><th>Nhân viên</th><th class="r">Ca</th><th class="r">Giờ thực tế</th><th class="r">Giờ đang đỏ</th><th class="r">Giờ x2 được cộng</th><th class="r">Giờ bị trừ</th><th class="r">Phạt</th><th class="r">Trừ âm tiền</th>
      ${isCash ? html`<th class="r">Lương tiền mặt đã trả</th>` : ''}<th>Ghi chú</th></tr></thead>
    <tbody>${rows.length ? rows.map((r) => html`<tr><td data-label="Nhân viên"><strong>${r.code} – ${r.name}</strong>${isNN(r) ? html` <span class="pill warn">Người ngoài</span>` : r.status !== 'Đang làm' ? html` <span class="pill mute">${r.status}</span>` : ''}${thuLai(r)}</td>
      <td class="r" data-label="Ca">${r.shifts}${r.pending ? html` <span class="st-meta">(${r.pending} chờ xác nhận)</span>` : ''}${r.absent ? html` <span class="st-meta">· nghỉ ${r.absent}</span>` : ''}</td>
      <td class="r" data-label="Giờ thực tế"><span>${h2(r.hours)}${tmG(r) && !isCash ? html`<br><span class="st-meta">qua HRM <strong>${h2(hrmG(r))}</strong></span>` : ''}</span></td>
      <td class="r" data-label="Giờ đang đỏ">${Number(r.red) ? html`<strong style="color:#b91c1c">${h2(r.red_hours)}</strong> <span class="st-meta">(${r.red} chỗ)</span>` : '—'}</td>
      <td class="r" data-label="Giờ x2 được cộng">${Number(r.x2_hours) ? html`<span><strong style="color:#15803d">+${h2(r.x2_hours)}</strong>${Number(r.tm_x2_hours) && !isCash ? html`<br><span class="st-meta">qua HRM <strong>${h2(hrmX(r))}</strong></span>` : ''}</span>` : '—'}</td>
      <td class="r" data-label="Giờ bị trừ">${Number(r.deduct_hours) ? html`<strong style="color:#b91c1c">−${h2(r.deduct_hours)}</strong>` : '—'}</td>
      <td class="r" data-label="Phạt">${Number(r.fine) ? html`<strong style="color:#b91c1c">${fmt(r.fine)}đ</strong>` : '—'}</td>
      <td class="r" data-label="Trừ âm tiền">${truAm(r)}</td>
      ${isCash ? html`<td class="r" data-label="Lương tiền mặt">${daTra(r) ? fmt(daTra(r)) + 'đ' : '—'}</td>` : ''}
      <td data-label="Ghi chú" style="font-size:13px">${note(r) || '—'}</td></tr>`) : html`<tr><td colspan="10">Không có dữ liệu.</td></tr>`}</tbody></table>`;
  const coverRow = (c) => html`<tr data-id="${c.id}"><td data-label="Ngày">${dmy(c.date)} · ${c.shift} ${c.branch}</td>
      <td data-label="Người nghỉ">${c.absent || '—'}</td><td data-label="Lý do">${c.reason_label}</td>
      <td data-label="Người làm thay">${c.helper || '—'}${c.outsider ? ' (ngoài quán)' : ''}${c.helper ? ` · ${h2(c.hours)}g` : ''}</td>
      <td data-label="Đãi ngộ">${c.helper ? (c.x2 ? html`<strong>x2</strong>` : 'thường') : '—'}${Number(c.deduct_hours) ? html` · <span style="color:#b91c1c">trừ ${h2(c.deduct_hours)}g</span>` : ''}${Number(c.fine) ? html` · <span style="color:#b91c1c">phạt ${fmt(c.fine)}đ</span>` : ''}</td>
      <td data-label="Trạng thái">${c.approved && (c.nghi_tinh === false || c.thay_tinh === false) ? html`<div class="st-meta" data-lech style="color:#b91c1c">Nhân sự đã đổi: ${c.nghi_tinh === false && c.absent_id ? `${c.absent} không tính nghỉ` : ''}${c.nghi_tinh === false && c.absent_id && c.thay_tinh === false && c.helper_id ? ', ' : ''}${c.thay_tinh === false && c.helper_id ? `${c.helper} không tính làm thay` : ''}</div>` : ''}${c.approved ? html`<span class="pill ok">Chủ đã duyệt</span>` : html`<span class="pill warn">Chờ duyệt</span>`}
        ${c.complaint_absent ? html`<div class="st-meta">KN người nghỉ: ${c.complaint_absent}</div>` : ''}${c.complaint_helper ? html`<div class="st-meta">KN người làm thay: ${c.complaint_helper}</div>` : ''}
        ${c.resolved_at ? html`<div class="st-meta">Đã xem ${dt(c.resolved_at)}${c.resolve_note ? ' · ' + c.resolve_note : ''}</div>` : ''}
        ${D.can_resolve && c.approved && c.open ? html`<button type="button" class="btn sm ${(c.complaint_absent || c.complaint_helper) && !c.resolved_at ? '' : 'secondary'} bc-fix">${(c.complaint_absent || c.complaint_helper) && !c.resolved_at ? 'Xem khiếu nại' : 'Sửa'}</button>` : ''}</td></tr>`;
  const redN = D.rows.filter((r) => Number(r.red)).length, redH = D.rows.reduce((t, r) => t + Number(r.red_hours || 0), 0);   // tệp 227
  const khoa = D.khoa;   // tệp 237: khoá lương
  const pendingKN = D.covers.filter((c) => (c.complaint_absent || c.complaint_helper) && !c.resolved_at).length;
  const choDuyet = D.covers.filter((c) => !c.approved).length;
  const dungP = (x) => phieuHrm(D, { ...(x || {}), ngoai: [...NN], khoan: KT || [] });
  const P = the === 'hrm' ? dungP(X) : null;
  const hrefThe = (t) => (t === 'tong' ? `#/quan-ly/bao-cao?tab=bang-cong&thang=${month}` : `#/quan-ly/chot-thang/hrm?thang=${month}`);
  return {
    title: rieng ? 'Đối soát lương HRM' : 'Bảng công tháng',
    html: html`<div class="page-head"><div><h1>${rieng ? 'Chốt tháng' : 'Chốt lịch & báo cáo'}</h1></div><div id="saved-indicator" class="saved" role="status" hidden></div></div>${nav}
      <section class="card stack" style="gap:10px">
        <div class="toolbar" style="justify-content:space-between;gap:8px"><div><h2 style="margin:0">${rieng ? 'Đối soát lương HRM' : 'Bảng công'} tháng ${ml}</h2>
          <div class="st-meta">Lấy từ phiếu chốt ca đã hoàn thành. "Chờ xác nhận" = quản lý chưa đối soát bước Nhân sự. Người FULL TIME nằm hai phiếu được tính giờ một lần, đếm 1 ca. Giờ x2 / giờ bị trừ chỉ tính dòng Chủ đã duyệt. Dùng để đối chiếu khi chốt lương trên HRM.</div></div>
          <div class="toolbar" style="gap:6px"><input class="input sm" type="month" id="bc-m" value="${month}" aria-label="Tháng"><button type="button" class="btn sm secondary" id="bc-xls">Tải Excel</button></div></div>
        ${khoa?.qua_han ? (khoa.mo ? html`<div class="alert error" id="bc-mo"><div><strong>Lương tháng ${ml} đang MỞ KHOÁ.</strong> ${khoa.boi || ''} mở ${dt(khoa.luc)}, lý do: ${khoa.ly_do}. Sửa xong phải bấm Khoá lại, web không tự khoá.</div>${D.is_owner ? html`<button type="button" class="btn sm" id="bc-khoa-lai">Khoá lại</button>` : ''}</div>`
          : html`<div class="toolbar" id="bc-khoa" style="gap:8px;justify-content:space-between"><span class="st-meta">Lương tháng ${ml} đã khoá (quá ngày 5 tháng sau): không ai sửa được nghỉ, làm thay, giờ công, ghép tiền mặt.</span>${D.is_owner ? html`<button type="button" class="btn sm secondary" id="bc-mo-khoa">Mở khoá lương</button>` : ''}</div>`) : ''}
        ${redN ? html`<div class="alert error" id="bc-red">Còn ${redN} người có giờ đang đỏ (${h2(redH)} giờ, vẫn đang cộng như phiếu ghi). <a href="#/quan-ly/gio-can-sua?thang=${month}">Sửa hết ở Giờ cần sửa</a> rồi hãy chốt lương.</div>` : ''}
        ${thieuCa ? html`<div class="alert warn" id="bc-thieu">Còn ${thieuCa} ca trả tiền mặt chưa ghép phiếu chi (${thieu.length} người). Các ca này không nằm trong phần trả qua HRM.${D.can_resolve ? html` <a href="#/quan-ly/duyet-buoi?xem=tien&thang=${month}">Ghép ở Trả tiền mặt</a>.` : ''}</div>` : ''}
        ${choDuyet ? html`<div class="alert warn" id="bc-cho">Còn ${choDuyet} dòng nghỉ / làm thay chưa duyệt — chưa vào x2, trừ, phạt.${D.can_resolve ? html` <a href="#/quan-ly/duyet-buoi">Duyệt ở Duyệt theo buổi</a>.` : ''}</div>` : ''}
        ${pendingKN ? html`<div class="alert warn">Có ${pendingKN} khiếu nại nghỉ / làm thay chưa xem — xem ở bảng "Nghỉ & làm thay" của <a href="${hrefThe('tong')}">Bảng công tháng</a>.</div>` : ''}
        ${kgCho ? html`<div class="alert warn" id="bc-kg-nhac">Có ${kgCho} khiếu nại của dòng đã đổi chưa xem — xem ở khung "Khiếu nại của dòng đã đổi" của <a href="${hrefThe('tong')}">Bảng công tháng</a>.</div>` : ''}
        ${rieng ? html`<div class="st-meta" id="bc-sang-tong">Số ca, giờ công, nghỉ &amp; làm thay của từng người: <a href="${hrefThe('tong')}">Bảng công tháng ${ml} ›</a></div>`
          : html`<div class="st-meta" id="bc-sang-hrm">Việc cần làm trên HRM (đối soát chấm công, phiếu cộng / trừ) đã chuyển sang <a href="${hrefThe('hrm')}">Chốt tháng › Đối soát lương HRM ›</a></div>`}
      </section>
      ${the === 'hrm' ? hrmHtml(P, X, ml, { khoan: KT, nguoi: D.rows }) : html`${tm.length ? tmTable() : ''}
      <section class="card flush"><div class="card-head"><h2>Nhân viên dùng HRM (${app.length})</h2></div><div class="table-wrap">${table(app, false)}</div></section>
      <section class="card flush"><div class="card-head"><h2>Trả lương tiền mặt (${cash.length})</h2></div><div class="table-wrap">${table(cash, true)}</div></section>
      <section class="card flush"><div class="card-head"><h2>Nghỉ & làm thay trong tháng (${D.covers.length})</h2></div><div class="table-wrap">
        <table class="table rt"><thead><tr><th>Ca</th><th>Người nghỉ</th><th>Lý do</th><th>Người làm thay</th><th>Đãi ngộ</th><th>Trạng thái</th></tr></thead>
        <tbody>${D.covers.length ? D.covers.map(coverRow) : html`<tr><td colspan="6">Không có.</td></tr>`}</tbody></table></div></section>
      ${kg.length ? html`<section class="card stack" id="bc-kg" style="gap:8px"><h2 style="margin:0">Khiếu nại của dòng đã đổi (${kg.length})</h2>
        <div class="st-meta">Dòng nghỉ / làm thay đã được đổi (chuyển quán, đổi cơ sở, đổi lịch) và người gửi không còn dòng nào trong ca đó.</div>
        ${kg.map((g) => html`<div class="bc-kg-i" data-kg="${g.id}" style="border:1px solid var(--line-soft);border-radius:10px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between">
          <div style="min-width:0;flex:1 1 220px"><strong>${dmy(g.date)} · ca ${g.shift} ${g.branch || ''}</strong> · ${g.who || ''} (${g.vai === 'thay' ? 'người làm thay' : 'người nghỉ'}) · ${g.why || ''}
            <div style="overflow-wrap:anywhere">${g.text}</div>${g.resolved_at ? html`<div class="st-meta">Đã xem: ${g.resolve_note || 'giữ nguyên'} · ${g.resolved_by_name || ''}</div>` : ''}</div>
          ${!g.resolved_at && D.can_resolve ? html`<button type="button" class="btn sm bc-kg-xong">Đã xem</button>` : g.resolved_at ? html`<span class="pill ok">Đã xem</span>` : html`<span class="pill warn">Chưa xem</span>`}</div>`)}</section>` : ''}
      ${outs.length ? html`<section class="card"><h2 style="margin-top:0">Người ngoài quán làm thay (ghi chú báo cáo lương)</h2>
        ${outs.map((c) => html`<div style="font-size:14px">${dmy(c.date)} · ca ${c.shift} ${c.branch}: <strong>${c.helper}</strong> làm thay ${c.absent || ''} · ${h2(c.hours)} giờ${c.x2 ? ' · x2' : ''}</div>`)}</section>` : ''}`}`,
    mount() {
      $('#bc-m').addEventListener('change', (ev) => { if (ev.target.value) go((rieng ? '/quan-ly/chot-thang/hrm?thang=' : '/quan-ly/bao-cao?tab=bang-cong&thang=') + ev.target.value); });
      if (the === 'hrm') hrmMount(P, month, ml, (m) => { flash(m, 'error'); rerender(); }, { nguoi: D.rows, covers: D.covers || [], tmCover: X?.tm_cover || [], xong: X?.xong || [], can: !!X?.can_tick, khoan: KT, xongKt: (m) => { flash(m); rerender(); } });
      $('#bc-khoa-lai')?.addEventListener('click', async (ev) => { ev.target.disabled = true;
        try { await rpc('app_luong_khoa', { p_month: month }); flash(`Đã khoá lại lương tháng ${ml}.`); } catch (e) { flash(e.message, 'error'); } rerender(); });
      $('#bc-mo-khoa')?.addEventListener('click', () => {
        const d = dialog(html`<form class="stack" id="bc-mo-f" style="gap:10px"><h2 style="margin:0">Mở khoá lương tháng ${ml}</h2><div>Mở rồi thì sửa được nghỉ, làm thay, giờ công, ghép tiền mặt của tháng này. Sửa xong anh bấm Khoá lại.</div>
          <label class="field"><span>Lý do mở khoá (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div data-err></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Mở khoá</button></div></form>`);
        d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
        d.querySelector('form').addEventListener('submit', async (ev) => { ev.preventDefault(); const w = ev.target.why.value.trim(), b = ev.target.querySelector('[type=submit]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
          if (!w) { loi('Ghi lý do mở khoá lương.'); return; } b.disabled = true;
          try { await rpc('app_luong_mo', { p_month: month, p_reason: w }); d.close(); d.remove(); flash(`Đã mở khoá lương tháng ${ml}. Sửa xong nhớ bấm Khoá lại.`); rerender(); } catch (e) { b.disabled = false; loi(e.message); } });
      });
      $('#bc-xls').addEventListener('click', async (ev) => { const b = ev.currentTarget; b.disabled = true; if (!X) X = await layX(); b.disabled = false; downloadXlsx(`Bang_cong_${month}.xlsx`, [
        { name: 'BANG_CONG', rows: [['MÃ NV', 'TÊN', 'NHÓM', 'SỐ CA', 'GIỜ THỰC TẾ', 'GIỜ ĐANG ĐỎ', 'CA CHỜ XÁC NHẬN', 'SỐ CA NGHỈ', 'GIỜ X2 ĐƯỢC CỘNG', 'GIỜ BỊ TRỪ', 'PHẠT', 'TRỪ ÂM TIỀN', 'LƯƠNG TIỀN MẶT ĐÃ TRẢ', 'GIỜ TRẢ TIỀN MẶT', 'TIỀN MẶT ĐÃ GHÉP PHIẾU', 'GIỜ CHƯA GHÉP PHIẾU', 'GIỜ TRẢ QUA HRM', 'GIỜ X2 QUA HRM', 'GHI CHÚ'],
          ...D.rows.map((r) => [r.code, r.name, isNN(r) ? 'Người ngoài (tiền mặt)' : r.pay_cash ? 'Tiền mặt' : hetTm(r) ? 'Tiền mặt (theo ca)' : 'HRM', r.shifts, Number(r.hours), Number(r.red_hours || 0), r.pending, r.absent, Number(r.x2_hours), Number(r.deduct_hours), Number(r.fine || 0), Number(r.tru_am || 0), daTra(r), tmG(r), r.tm_paid == null ? '' : Number(r.tm_paid), Number(r.tm_thieu_hours || 0), hrmG(r), hrmX(r), note(r)])] },
        { name: 'NGHI_LAM_THAY', rows: [['NGÀY', 'CA', 'CƠ SỞ', 'NGƯỜI NGHỈ', 'LÝ DO', 'NGƯỜI LÀM THAY', 'NGOÀI QUÁN', 'GIỜ', 'X2', 'GIỜ TRỪ', 'PHẠT', 'CHỦ DUYỆT'],
          ...D.covers.map((c) => [c.date, c.shift, c.branch, c.absent || '', c.reason_label, c.helper || '', c.outsider ? 'Có' : '', Number(c.hours), c.x2 ? 'x2' : '', Number(c.deduct_hours), Number(c.fine || 0), c.approved ? 'Đã duyệt' : 'Chờ'])] },
        hrmXls(P || dungP(X)),
      ]); });
      $$('.bc-kg-xong').forEach((b) => b.addEventListener('click', () => {
        const g = kg.find((x) => String(x.id) === b.closest('[data-kg]').dataset.kg); if (!g) return;
        const d = dialog(html`<form class="stack" style="gap:10px"><h2 style="margin:0">Khiếu nại ${dmy(g.date)} · ${g.shift} ${g.branch || ''}</h2><div>${g.who || ''}: ${g.text}</div>
          <label class="field"><span>Trả lời (gửi cho người gửi)</span><input class="input" name="note" placeholder="vd: Đã xem, giữ nguyên" autocomplete="off"></label><div data-err></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu & báo</button></div></form>`);
        d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
        d.querySelector('form').addEventListener('submit', async (ev) => { ev.preventDefault(); const sb = ev.target.querySelector('[type=submit]'); sb.disabled = true;
          try { await rpc('app_kn258_xong', { p_id: g.id, p_note: ev.target.note.value }); d.close(); d.remove(); flash('Đã lưu và báo cho người gửi.'); rerender(); }
          catch (e) { sb.disabled = false; d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } });
      }));
      $$('.bc-fix').forEach((b) => b.addEventListener('click', () => {
        const c = D.covers.find((x) => String(x.id) === b.closest('tr').dataset.id); if (!c) return;
        const d = dialog(html`<form class="stack" style="gap:10px"><h2 style="margin:0">Nghỉ / làm thay ${dmy(c.date)} · ${c.shift} ${c.branch}</h2>
          <div>${c.absent ? html`<strong>${c.absent}</strong> nghỉ · ${c.reason_label}` : c.reason_label}${c.helper ? html` · làm thay: <strong>${c.helper}</strong> (${h2(c.hours)} giờ)` : ''}</div>
          ${c.complaint_absent ? html`<div class="alert warn">Người nghỉ khiếu nại: ${c.complaint_absent}</div>` : ''}
          ${c.complaint_helper ? html`<div class="alert warn">Người làm thay khiếu nại: ${c.complaint_helper}</div>` : ''}
          ${c.helper && c.thay_tinh !== false ? html`<label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" class="check" name="x2" ${c.x2 ? 'checked' : ''}> Người làm thay được x2</label>` : ''}
          ${c.absent && c.reason === 'bo_ca' && c.nghi_tinh !== false ? html`<label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" class="check" name="fine" ${Number(c.fine) ? 'checked' : ''}> Phạt bỏ ca 200.000đ (bỏ tích = bỏ phạt)</label>` : ''}
          ${c.absent && c.nghi_tinh !== false ? html`<label class="field"><span>Giờ người nghỉ bị trừ</span><input class="input" type="number" name="ded" min="0" max="24" step="0.25" value="${c.deduct_hours}"></label>` : ''}
          <label class="field"><span>Trả lời (gửi cho cả 2 người)</span><input class="input" name="note" placeholder="vd: Giữ nguyên / đã sửa theo khiếu nại" autocomplete="off"></label>
          <div id="bc-err"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu & báo</button></div></form>`);
        d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
        d.querySelector('form').addEventListener('submit', async (ev) => {
          ev.preventDefault(); const f = ev.target;
          try {
            if (f.ded && String(f.ded.value).trim() === '') throw new Error('Nhập số giờ người nghỉ bị trừ (không trừ thì ghi 0).');   // a6.27: ô trống không tự thành 0
            const a = { p_cover: c.id, p_x2: f.x2 ? f.x2.checked : null, p_deduct: f.ded ? Number(f.ded.value) : null, p_note: f.note.value };
            if (f.fine) a.p_fine = f.fine.checked ? 200000 : 0;   // tệp 258: sửa / bỏ phạt
            await rpc('app_cv_resolve', a);
            d.close(); d.remove(); flash('Đã lưu và báo cho người nghỉ / người làm thay.'); rerender();
          } catch (e) { d.querySelector('#bc-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); }
        });
      }));
    },
  };
}
