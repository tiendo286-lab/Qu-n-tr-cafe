// Chốt tháng: doanh thu (từ phiếu chốt ca), tiền mặt, chuyển khoản, chi phí & thu khác, khoản âm, lãi tạm tính → Chốt tháng (khóa)
// Chủ, Quản lý tổng: mọi cơ sở · Quản lý: cơ sở Chủ giao (máy chủ kiểm tra)
import { hoiLyDo } from '../ly_do.js?v=2026.12.08.3';
import { render as rerender } from '../app.js?v=2026.12.08.3';
import { vnToday } from '../data.js?v=2026.12.08.3';
import { rpc } from '../sb.js?v=2026.12.08.3';
import { bindMoneyInputs, dmy, dt, fmt, parseMoney, result, signed, vnd } from '../tien.js?v=2026.12.08.3';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.08.3';
import { khoaNut } from '../hoi_trung.js?v=2026.12.08.3';
import { danhSachViec, goiLech, hanChotTien, hangMuc, khongTinh, missHien, nutDong, phanTramChu, phepTinh, phieu, suaThangXem, thuTheoNgay, trungNo, xepMau, mauKhung, conTk, ckChiSo0, lechThangTruoc } from '../chot_thang_tinh.js?v=2026.12.08.3';
import { moHopThem, mountSua } from '../chot_thang_sua.js?v=2026.12.08.3';
import { daiMau, mountNo, secNo } from '../chot_thang_no.js?v=2026.12.08.3';
import { NT_STYLE } from '../noi_tien.js?v=2026.12.08.3';

export const perm = 'chot_thang';

const KA = [['chua_xu_ly', 'Chưa xử lý'], ['da_bu', 'Đã bù'], ['tru_luong', 'Trừ lương'], ['mien', 'Miễn']];
const PAY = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
const monthLabel = (m) => `Tháng ${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
const shiftMonth = (m, k) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const sum = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);
const MO = new Set();   // hạng mục đang mở (giữ lại khi trang vẽ lại sau mỗi lần lưu)
const NG = new Set();   // tệp 282: ngày đang mở ở bảng thu theo ngày
const VO = new Set();   // tệp 277: việc đang mở ở danh sách việc Chốt tiền
// tệp 277: "Xong khi" của từng việc (mẫu tab Chốt tháng anh Tiến duyệt 03/12)
const VIEC_KHI = {
  phieu: 'Không còn phiếu đang chốt dở; ca nào không mở quán thì đã ghi "Quán nghỉ" hoặc lý do.',
  ca: 'Mọi ca đã gửi phiếu đều bấm "Hoàn thành đối soát". Ca chưa Hoàn thành thì tiền chưa vào sổ.',
  no_khach: 'Nợ khách hàng phát sinh trong tháng đã thu, đã "Trừ lương" (khách không trả) hoặc Chủ đã bấm "Quán chịu". Nợ kho, nợ Chủ, người quen, người nhà không tính.',
  ghep_luong: 'Mọi lượt trả lương tiền mặt của tháng đã ghép phiếu chi (Duyệt theo buổi › Trả tiền mặt). Chưa đủ thì Chủ chưa Chốt tháng được.',
  xep: 'Mọi khoản thu / chi (trong ca và ngoài ca) đã có hạng mục hoặc "Không tính".',
  lech: 'Không còn ca thiếu "Chờ tiền về" / "Chờ gán người chịu", ghép chờ duyệt, ca dư "Để sau".',
  ngan_hang: 'Ngày nào kế toán đã nhập số dư ngân hàng thì tồn quỹ tài khoản của sổ cuối ngày bằng tổng số dư các tài khoản.',
  het: 'Tháng đã kết thúc.',
  kho: 'Mọi lần hàng kho tổng giao trong tháng đã nhận và quản lý đã đối soát.',
  kho_kt: 'Kế toán làm xong phần của mình ở mọi lần nhận trong tháng (hoá đơn bù, ghép hoá đơn kho, đối soát).',
  hh_chot: 'Chủ hoặc kế toán bấm Chốt tháng ở Hàng hoá (một lần cho mọi quán).',
  giao_bu: 'Chỉ nhắc — kho luôn giao bù, không trừ tiền.',
  rut: 'Đã ghi số thực tế đưa về cả tiền mặt và tài khoản (không có tiền thì ghi 0). Lúc Chốt tiền phải tích "đã rút hết".',
  kho_ok: 'Chủ bấm "Xác nhận đã đủ" ở Bảng chi phí (dòng Hàng kho tổng). Số đổi sau đó thì xác nhận lại.',
  tra_ncc: 'Đã xem lại: nếu là tiền trả hộ kho tổng thì đổi thành nợ kho tổng; nếu đúng là chi của quán thì giữ.',
  trung: 'Đã xem từng cặp: trùng thì xoá một bên (khoản chi ở Bảng chi phí, khoản nợ ở khung Nợ nội bộ / Khách nợ).',
  muc_thang: 'Các mục hay có mỗi tháng (mặt bằng, điện nước, lương…) đã ghi; thiếu thì lãi tạm tính đang cao giả.',
  rut_cho: 'Chủ bấm "Đã nhận tiền" từng phiếu rút của tháng.',
};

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
// 07/12/2026 (Chốt tháng xếp theo màu): công cụ dùng chung giữa dòng "Còn thiếu" và việc trong danh sách việc
const CA_HREF = { tien: (id) => `#/ca/doi-soat?id=${id}&tab=tien`, xong: (id) => `#/ca/doi-soat?id=${id}&tab=xong`, viec: (id) => `#/ca/doi-soat?id=${id}&tab=viec`, phieu: (id) => `#/ca/phieu?id=${id}` };
const caChips = (list, to, miss) => html`<div class="ct-chips">${list.map((x) => html`<a class="ct-chip" href="${to(x.id)}">${caLb(x)}${miss && (x.miss || []).length ? html`<small> · ${x.miss.join(', ')}</small>` : ''}</a>`)}</div>`;
// ca chưa hoàn thành đối soát, chia theo chỗ kẹt (M.recon của app_fin_missing)
const caGroups = (rc) => { const grp = MISS_GRP.filter(([k]) => (rc[k] || []).length);
  return grp.length ? html`<ul class="ct-sub">${grp.map(([k, t, w]) => html`<li><details><summary>${rc[k].length} ca ${t}</summary>${caChips(rc[k], CA_HREF[w], k === 'kt' || k === 'viec')}</details></li>`)}</ul>` : ''; };
// tích ca dự kiến thiếu phiếu → Quán nghỉ / Ghi lý do (gắn nút ở mountThieu)
const tpTools = (tp) => html`<details><summary>Chọn ca (${tp.length})</summary><div class="ct-chips">${tp.map((x, i) => html`<label class="ct-chip"><input type="checkbox" class="ct-tpc" value="${i}"> ${caLb(x)}</label>`)}</div>
      <div class="toolbar ct-tpb"><button type="button" class="btn sm secondary" id="ct-tp-all">Tích hết</button><button type="button" class="btn sm" data-tp="nghi">Quán nghỉ</button><button type="button" class="btn sm" data-tp="ly_do">Ghi lý do…</button></div></details>`;
// phiếu rút quỹ chờ Chủ bấm Đã nhận tiền (dòng Còn thiếu, hoặc chi tiết việc vàng "Chủ nhận tiền các phiếu rút")
const rutChoBody = (rc2, hrefTong) => html`<b>${rc2.length} phiếu rút quỹ chờ Chủ xác nhận đã nhận</b>: ${rc2.map((x) => `${dmy(x.date).slice(0, 5)} ${x.method === 'tien_mat' ? 'tiền mặt' : 'chuyển khoản'} ${vnd(x.amount)}`).join(', ')} — Chủ bấm Đã nhận tiền ở <a href="${hrefTong}">Sổ thu chi › Tổng</a> (phiếu ghi nhầm thì xoá ở đó).`;
// các dòng "Còn thiếu để chốt tháng" (cùng điều kiện nút Chốt tháng — app_fin_missing); hien(key) = false → dòng trùng việc đang đỏ / vàng ở danh sách việc, bỏ
function missLines(M, D, cn, month, hien = () => true) {
  const R = D.revenue; const Tt = D.totals; const rc = M?.recon || {};
  const stc = (o) => '#/quan-ly/so-thu-chi?' + qs({ cn, thang: month, ...o });
  const L = []; const add = (k, mau, cls, body) => { if (hien(k)) L.push({ k, mau, h: html`<li class="ct-mi ${mau} ${cls}" data-m="${mau}"><span class="ct-chan">chặn Chốt tháng</span> ${body}</li>` }); };
  if (R.in_progress) add('in_progress', 'do', '', html`<b>${R.in_progress} phiếu chốt ca đang chốt dở</b> — nhân viên chốt xong phiếu mới tính.${(M?.in_progress || []).length ? caChips(M.in_progress, CA_HREF.phieu) : ''}`);
  const left = Number(R.done) - Number(R.recon);
  if (left > 0) add('ca_left', 'do', '', html`<b>${left} ca chưa hoàn thành đối soát</b>${caGroups(rc)}`);
  const nMv = Math.max(Number(M?.unchecked || 0), Number(Tt.uncat || 0));
  if (nMv) add('uncat', 'do', '', html`<b>${nMv} khoản thu chi ở phiếu ca chưa chọn nhóm</b> — chọn nhóm (hoặc "Không tính") ở <button type="button" class="ct-go" data-go="ct-s-khong">khung Khoản không tính</button> hoặc ở <a href="${stc({ tab: 'chi', loc: 'st:todo' })}">Sổ thu chi › Sổ chi</a>.`);
  if (Number(M?.gap_pending)) add('gap', 'do', '', html`<b>${M.gap_pending} ca có chênh lệch tiền đang chờ xử lý</b> — xử lý ở trang đối soát của từng ca (<a href="#/ca?cn=${cn}">Chốt ca</a> › bấm ô ca › ② Phần tiền, bước Chênh lệch) hoặc <a href="${stc({ tab: 'tong' })}">Sổ thu chi › Tổng › Việc cần làm</a>.`);
  const ext = Number(M?.ext_bad ?? D.ext_bad ?? 0);
  if (ext) add('ext', 'vang', '', html`<b>${ext} khoản ở Quỹ ngoài chưa chia hết cho cơ sở</b> — Chủ vào <a href="#/quan-ly/so-thu-chi?${qs({ cn: 'ngoai', tab: 'tong', thang: month })}">Sổ thu chi › Quỹ ngoài</a> để chia.`);
  // tệp 242: nợ khách hàng chưa thu / chưa trừ lương · ca dự kiến thiếu phiếu · ca dư để sau — ba thứ này chặn chốt tháng
  const nk = M?.no_khach || []; const tp = M?.thieu_phieu || []; const cd = M?.ca_du || [];
  if (nk.length) add('no_khach', 'do', 'ct-nk', html`<b>${nk.length} khoản nợ khách hàng chưa thu / chưa trừ lương · ${vnd(sum(nk, (x) => x.amount))}</b> — vào <a href="#/quan-ly/so-thu-chi?cn=${cn}&tab=tong&xem=no">Sổ thu chi › Ai còn nợ</a>: khách trả thì bấm Thu nợ, khách không trả thì bấm Trừ lương. Tháng đã khoá lương thì Chủ bấm Mở khoá lương ở Bảng công trước.
    <details><summary>Xem ${nk.length} khoản</summary>${nk.map((x) => html`<div class="st-meta">${dmy(x.date).slice(0, 5)}${x.shift ? ` ca ${x.shift}` : ''} · ${x.name} · <b>${vnd(x.amount)}</b></div>`)}</details>`);
  if (tp.length) add('thieu_phieu', 'do', 'ct-tp', html`<b>${tp.length} ca dự kiến chưa có phiếu chốt ca</b> — tích ca rồi ghi "Quán nghỉ" hoặc lý do.
    ${tpTools(tp)}`);
  if (cd.length) add('ca_du', 'do', 'ct-cd', html`<b>${cd.length} ca dư tiền đang "Để sau"</b> — xử lý phiếu chênh lệch của ca.${caChips(cd, CA_HREF.tien)}`);
  const rc2 = M?.rut_cho || [];   // tệp 254: phiếu rút quỹ chờ Chủ xác nhận cũng chặn chốt tháng
  if (rc2.length) add('rut_cho', 'vang', 'ct-rut', rutChoBody(rc2, stc({ tab: 'tong' })));
  return L;
}
// trong = nằm trong danh sách việc Chốt tiền (#ct-tien) thay cho khung riêng
function missBox(M, D, cn, month, cur, lines, trong = false) {
  const RC = D.recon || {}; const gap = Number(RC.gap || 0);
  const stc = (o) => '#/quan-ly/so-thu-chi?' + qs({ cn, thang: month, ...o });
  return html`<section class="${trong ? 'ct-miss ct-miss-in' : 'card ct-miss'} ${lines.length ? '' : 'ok'}" id="ct-miss">
    <h2>${lines.length ? `Còn thiếu để chốt ${monthLabel(month).toLowerCase()}` : `✓ Không còn việc nào chặn chốt ${monthLabel(month).toLowerCase()}`}</h2>
    ${lines.length ? html`<ul class="ct-ml">${lines.map((x) => x.h)}</ul>` : ''}
    ${RC.active && gap ? html`<div class="st-meta">Tiền đã rút về đang lệch ${signed(gap)} so với tiền phải rút về — không chặn, nhưng khi chốt phải ghi lý do (xem <button type="button" class="ct-go" data-go="ct-s6">khung Kết quả và chốt</button>; tiền rút về ghi ở <a href="${stc({ tab: 'tong' })}">Sổ thu chi › Tổng</a>).</div>` : ''}
    ${month >= cur ? html`<div class="st-meta">Tháng chưa kết thúc nên số còn thay đổi; chỉ bấm chốt được sau ngày cuối tháng.</div>` : ''}</section>`;
}
// trang Tất cả: mỗi cơ sở một dòng tóm tắt, bấm tên để vào khung chi tiết
// 07/12/2026: màu từng quán — xanh đã chốt · đỏ còn việc chặn chốt · vàng đủ điều kiện, chờ Chủ chốt; dòng đỏ lên đầu
function ovViec(r, M) {
  const R = r.revenue || {}; const it = [];
  if (Number(R.in_progress)) it.push(`${R.in_progress} phiếu đang chốt dở`);
  if (Number(R.done) > Number(R.recon)) it.push(`${R.done - R.recon} ca chưa hoàn thành đối soát`);
  const nMv = Math.max(Number(M?.unchecked || 0), Number(r.totals?.uncat || 0));
  if (nMv) it.push(`${nMv} khoản thu chi chưa chọn nhóm`);
  if (Number(M?.gap_pending)) it.push(`${M.gap_pending} ca có chênh lệch chờ xử lý`);
  if ((M?.no_khach || []).length) it.push(`${M.no_khach.length} khoản nợ khách chưa xử lý`);
  if ((M?.thieu_phieu || []).length) it.push(`${M.thieu_phieu.length} ca thiếu phiếu`);
  if ((M?.rut_cho || []).length) it.push(`${M.rut_cho.length} phiếu rút chờ xác nhận`);
  if ((M?.ca_du || []).length) it.push(`${M.ca_du.length} ca dư để sau`);
  return it;
}
const ovMau = (r, M) => (r.closed ? 'xanh' : ovViec(r, M).length ? 'do' : 'vang');
const MAU_THU = { do: 0, vang: 1, xanh: 2 };
function ovDem(rows, MS) {
  const n = { do: 0, vang: 0, xanh: 0 }; rows.forEach((r, i) => { n[ovMau(r, MS[i])] += 1; });
  return html`<section class="ct-dem" id="ct-dem" aria-label="Đếm quán">
    <div class="ct-dem-do"><b>${n.do}</b><span>quán còn việc</span></div>
    <div class="ct-dem-vang"><b>${n.vang}</b><span>đủ điều kiện, chờ Chủ chốt</span></div>
    <div class="ct-dem-xanh"><b>${n.xanh}</b><span>quán đã chốt</span></div></section>`;
}
function missOverview(rows, MS, month, cur, q) {
  const ext = Math.max(0, ...MS.map((M) => Number(M?.ext_bad || 0)));
  const L = rows.map((r, i) => ({ r, it: ovViec(r, MS[i]), mau: ovMau(r, MS[i]), i })).sort((x, y) => MAU_THU[x.mau] - MAU_THU[y.mau] || x.i - y.i);
  return html`<section class="card ct-miss" id="ct-miss"><h2>Còn thiếu để chốt ${monthLabel(month).toLowerCase()}</h2>
    <ul class="ct-ml">${L.map(({ r, it, mau }) => {
      if (!r.closed && r.recon?.active && Number(r.recon.gap)) it = [...it, `tiền rút về lệch ${signed(r.recon.gap)} (ghi lý do khi chốt)`];
      return html`<li data-m="${mau}" class="ct-ovl ${mau}"><a href="${q({ cn: r.branch_id })}"><b>${r.code}</b></a>: ${r.closed ? html`<span class="pill ok">Đã chốt</span>` : it.length ? it.join(' · ') : html`<span class="pill ok">Đủ điều kiện chốt</span>`}</li>`;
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
        <tbody>${rows.map((r, i) => html`<tr class="ct-r-${ovMau(r, MS[i])}">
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
    return { title: 'Chốt tháng', html: html`${STYLE}${head}${ovDem(rows, MS)}${miss}${body}`, mount: () => mountSettings(B) };
  }

  const [D, M, STC, TX] = await Promise.all([rpc('app_fin_month', { p_branch: cn, p_month: month }),
    rpc('app_fin_missing', { p_branch: cn, p_month: month }).catch(() => null),
    rpc('app_stc_month', { p_branch: cn, p_month: month }).catch(() => null),   // khung ②: gom chính các dòng của Sổ thu chi
    rpc('app_fin_tien_xem', { p_branch: cn, p_month: month }).catch(() => null)]);   // tệp 274: Chốt tiền của quản lý
  const R = D.revenue; const Tt = D.totals; const locked = !!D.closed;
  // 08/12: tài khoản lệch ngân hàng mà sổ thiếu → so với tiền tài khoản tháng trước còn chưa có phiếu rút
  const thTruoc = (() => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; })();
  const nhIt = ((TX && TX.dk && TX.dk.items) || []).find((x) => x.k === 'ngan_hang');
  const conT = nhIt && (nhIt.list || []).some((x) => Number(x.lech) < 0) ? conTk(await rpc('app_fin_month', { p_branch: cn, p_month: thTruoc }).then((r) => r.rut || null).catch(() => null)) : null;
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

  const tg = D.thieu_ghi || [];
  const secTg = tg.length ? html`<section class="card stack ct-sec" id="ct-tg"><details><summary>Ca không có phiếu đã ghi lý do (${tg.length})</summary>${tg.map((x, i) => html`<div class="ct-row"><div class="grow"><strong>${caLb(x)}</strong> · ${x.kind === 'nghi' ? 'Quán nghỉ' : x.reason}${x.kind === 'nghi' && x.reason ? ` · ${x.reason}` : ''}<div class="st-meta">${x.by || ''} · ${x.at || ''}</div></div>${locked ? '' : html`<button type="button" class="btn sm secondary ct-tgx" data-i="${i}">Bỏ ghi</button>`}</div>`)}</details></section>` : '';
  const secRev = html`<section class="card stack ct-sec"><h2>1. Doanh thu (từ phiếu chốt ca)</h2>
    <div class="kv">
      <div>Tổng doanh thu</div><div><strong>${vnd(R.total_revenue)}</strong></div>
      <div>Tiền mặt theo Fabi</div><div>${vnd(R.pos_cash)}</div>
      <div>Chuyển khoản theo Fabi</div><div>${vnd(R.pos_transfer)}</div>
      ${R.debt_new ? html`<div>Nợ phát sinh (chưa thu)</div><div>${vnd(R.debt_new)}</div>` : ''}
      ${R.debt_col_tm || R.debt_col_ck ? html`<div>Khách trả nợ</div><div>TM ${vnd(R.debt_col_tm)} · CK ${vnd(R.debt_col_ck)}</div>` : ''}
      <div>Số cốc</div><div>${fmt(R.cups)}</div>
      <div>Phiếu chốt ca</div><div>${R.done}/${R.expect} ca đã chốt · ${R.recon} ca đã đối soát${R.in_progress ? ` · ${R.in_progress} đang chốt` : ''}</div></div></section>`;

  const C = D.cash;
  const secCash = html`<section class="card stack ct-sec"><h2>2. Tiền mặt</h2>
    <div class="kv">
      <div>Tiền mặt theo Fabi</div><div>${vnd(C.pos_cash)}</div>
      <div>Thu / chi tiền mặt tại ca</div><div>${signed(C.moves_cash)}</div>
      ${C.debt_cash ? html`<div>Khách trả nợ bằng tiền mặt</div><div>${signed(C.debt_cash)}</div>` : ''}
      <div><strong>Tiền mặt thu ròng trong tháng</strong></div><div><strong>${vnd(Number(C.pos_cash) + Number(C.moves_cash) + Number(C.debt_cash))}</strong></div>
      <div>Lệch khi quản lý đếm cuối ngày</div><div>${result(C.gap)} ${C.gap ? html`<span class="st-meta">(${signed(C.gap)})</span>` : ''}</div>
      <div>Số ngày đã đếm cuối ngày</div><div>${C.days_counted}/${C.days_open} ngày có bán${C.days_counted < C.days_open ? html` <span class="pill warn">${C.days_open - C.days_counted} ngày chưa đếm</span>` : ''}</div></div>
    ${dayRows.length ? html`<details><summary>Chi tiết từng ngày (${dayRows.length})</summary><div class="table-wrap"><table class="table rt ct-days">
      <thead><tr><th>Ngày</th><th class="r">Ca xong</th><th class="r">Đầu ngày</th><th class="r">TM Fabi</th><th class="r">Thu chi TM</th><th class="r">Phải có</th><th class="r">QL đếm</th><th class="r">Lệch</th></tr></thead>
      <tbody>${dayRows.map((d) => html`<tr><th scope="row"><a href="#/quan-ly/doi-soat?ngay=${d.date}">${dmy(d.date)}</a></th>
        <td class="r" data-label="Ca xong">${d.done}</td><td class="r" data-label="Đầu ngày">${vnd(d.opening)}</td><td class="r" data-label="TM POS">${vnd(d.pos_cash)}</td>
        <td class="r" data-label="Thu chi TM">${signed(d.moves_cash)}</td><td class="r" data-label="Phải có">${vnd(d.expected)}</td>
        <td class="r" data-label="QL đếm">${d.counted === null ? html`<span class="st-meta">chưa đếm</span>` : vnd(d.counted)}</td>
        <td class="r ${d.gap < 0 ? 'ct-neg' : ''}" data-label="Lệch">${d.gap === null ? '—' : d.gap ? signed(d.gap) : 'Khớp'}</td></tr>`)}</tbody></table></div></details>` : html`<div class="st-meta">Chưa có ngày nào có phiếu ca hoàn thành.</div>`}</section>`;

  const K = D.bank;
  const secBank = html`<section class="card stack ct-sec"><h2>3. Chuyển khoản</h2>
    <div class="kv">
      <div>Chuyển khoản theo Fabi</div><div>${vnd(K.pos_transfer)}</div>
      <div>Thực nhận (kế toán nhập số dư)</div><div>${K.shifts_ok ? vnd(K.received) : '—'} <span class="st-meta">${K.shifts_ok}/${K.shifts} ca đã nhập đủ tài khoản</span></div>
      ${K.shifts_ok ? html`<div>Chênh lệch (các ca đã nhập)</div><div>${result(K.received - K.pos_transfer_ok)} <span class="st-meta">(${signed(K.received - K.pos_transfer_ok)})</span></div>` : ''}</div>
    ${K.shifts_ok < K.shifts ? html`<div class="st-meta">Còn ${K.shifts - K.shifts_ok} ca kế toán chưa nhập đủ số dư ngân hàng (tab Kế toán › Chuyển khoản thực nhận).</div>` : ''}</section>`;

  const catOpts = (kind, sel, withNone) => html`${withNone ? html`<option value="">— Chưa phân nhóm —</option>` : ''}${[...cats(kind), ...D.categories.filter((c) => sel && String(c.id) === String(sel) && !cats(kind).includes(c))].map((c) => html`<option value="${c.id}" ${String(sel) === String(c.id) ? 'selected' : ''}>${c.name}</option>`)}`;
  // ===== ① Rút tiền cuối tháng (tệp 267) =====
  const RT = D.rut || null; const isChu = !!(RT && RT.can_close); const thangSo = `${month.slice(5)}/${month.slice(0, 4)}`;
  // tệp 274: quản lý đã Chốt tiền → tiền của tháng khoá với quản lý (Chủ vẫn sửa được)
  const TC = (RT && RT.chot) || (TX && TX.chot) || null; const khoaQL = !!TC && !isChu; const ro = locked || khoaQL;
  const lechPill = (gp) => (gp === 0 ? html`<span class="pill ok">Khớp</span>` : html`<span class="pill off">${gp > 0 ? 'Thiếu' : 'Thừa'} ${fmt(Math.abs(gp))}</span>`);
  // tệp 273–274: một tháng nhiều phiếu rút; phiếu làm ở ca (Chuyển tiền về quỹ) chỉ sửa / xoá ở trang đối soát của ca
  const rutBlock = (p, ten) => { const x = RT[p]; const sl = phieu(RT, p); const tong = sum(sl, (y) => y.amount);
    const coDinh = x.gap !== null && x.gap !== undefined; const gp = coDinh ? Number(x.gap) : Number(x.gap_tam ?? (Number(x.book) - tong)); const moi = !ro && RT.ready;
    return html`<div class="ct-rb ${RT.ready && !TC && !sl.length ? 'thieu' : ''}" id="ct-rut-${p}">
      <div class="ct-rbh">${ten}</div>
      <div class="ct-rbb">
        <div class="ct-rl"><span>Theo sổ (phải rút)</span><b>${vnd(x.book)}</b></div>
        ${p === 'ck' && RT.bank_real !== null && RT.bank_real !== undefined ? html`<div class="ct-rl st-meta"><span>Số dư ngân hàng thật ${dmy(RT.date).slice(0, 5)}</span><span>${vnd(RT.bank_real)}${Number(RT.bank_real) !== Number(x.book) ? ` · khác sổ ${fmt(Math.abs(Number(RT.bank_real) - Number(x.book)))}` : ' · khớp sổ'}</span></div>` : ''}
        ${p === 'ck' && conTk(RT) > 0 ? html`<div class="ct-rl ct-rcon"><span>Còn trong tài khoản (chưa có phiếu rút)</span><b>${vnd(conTk(RT))}</b></div>` : ''}
        ${p === 'ck' && RT.ready && !locked ? html`<div class="ct-rl ct-rhint">Tiền tài khoản rút sau ngày ${dmy(RT.date).slice(0, 5)}: quản lý làm phiếu “Chuyển tiền về quỹ” ở ca của ngày chuyển (đối soát ca › Tiền), chọn tiền tháng ${thangSo}. Ở đây chỉ nhập 0 khi không còn tiền để rút.</div>` : ''}
        ${sl.map((y, i) => html`<div class="ct-rl ct-rs ${y.status !== 'da_nhan' ? 'cho' : ''}" data-id="${y.id}"><span class="grow">${p === 'tm' ? 'Quản lý đưa' : 'Chuyển về'}${sl.length > 1 ? ` (phiếu ${i + 1})` : ''}${y.ca ? html` · làm ở <a href="#/ca/doi-soat?id=${y.ca.id}&tab=tien">ca ${y.ca.shift} ${dmy(y.ca.date).slice(0, 5)}</a>` : ''}
            <br><span class="st-meta">${y.status === 'da_nhan' ? `Chủ đã nhận ${dt(y.received_at)} · đã khoá${isChu && !locked && !y.ca ? ' (Chủ xoá được, ghi lý do)' : ''}` : `${y.by || ''} nhập · chờ Chủ nhận`}</span></span>
          <span class="toolbar" style="gap:6px"><b>${vnd(y.amount)}</b>
            ${y.status !== 'da_nhan' && !locked && isChu ? html`<button type="button" class="btn sm ct-rok" data-p="${p}" data-id="${y.id}">Đã nhận tiền</button>` : ''}
            ${y.status !== 'da_nhan' && !y.ca && !ro ? html`<button type="button" class="btn sm secondary ct-red" data-p="${p}" data-id="${y.id}">Sửa</button><button type="button" class="btn sm secondary danger ct-rdel" data-id="${y.id}" aria-label="Xoá phiếu rút">×</button>` : ''}
            ${y.status === 'da_nhan' && !y.ca && !locked && isChu ? html`<button type="button" class="btn sm secondary danger ct-rdel" data-id="${y.id}" data-nhan="1" aria-label="Xoá phiếu rút đã nhận">×</button>` : ''}</span></div>`)}
        ${sl.length > 1 ? html`<div class="ct-rl"><span>Tổng thực tế</span><b>${vnd(tong)}</b></div>` : ''}
        ${moi ? html`<div class="ct-rl"><label for="ct-ri-${p}">${p === 'ck' && ckChiSo0(RT) ? 'Không còn tiền để rút (nhập 0)' : sl.length ? 'Thêm phiếu' : p === 'tm' ? 'Thực tế quản lý đưa' : 'Thực tế chuyển về'}</label>
          <input class="input money ct-ri" id="ct-ri-${p}" inputmode="numeric" value="" placeholder="${p === 'ck' && ckChiSo0(RT) ? '0' : 'nhập số'}" autocomplete="off"></div>` : ''}
        ${sl.length || coDinh ? html`<div class="ct-rl ct-rg"><b>Lệch${coDinh ? '' : ' nếu Chốt tiền bây giờ'}</b>${lechPill(gp)}</div>` : ''}
        <div class="ct-rl"><span class="st-meta">${!RT.ready ? 'Hết tháng mới rút được.' : !sl.length ? 'Chưa có phiếu rút (không có tiền để rút thì nhập 0).' : coDinh ? 'Lệch đã chốt.' : 'Một tháng có thể có nhiều phiếu. Lệch chỉ chốt khi quản lý Chốt tiền.'}</span>
          <span class="toolbar" style="gap:6px">${moi ? html`<button type="button" class="btn sm secondary ct-rsave" data-p="${p}">${p === 'ck' && ckChiSo0(RT) ? 'Lưu số 0' : sl.length ? 'Thêm phiếu' : 'Lưu số'}</button>` : ''}</span></div>
      </div></div>`; };
  const xuLy = RT ? RT.xu_ly || [] : []; const TR = trungNo(RT ? RT.dups : []);
  const secRut = RT ? html`<section class="card stack ct-sec" id="ct-s-rut">${daiMau(mauKhung({ RT, TC }).rut)}<div><h2>Tiền rút về cuối tháng</h2>
      <div class="st-meta">Tính đến hết ngày ${dmy(RT.date)}. Rút xong quỹ quán về 0, tháng sau bắt đầu từ 0 (không tính 1.000.000 gối đầu để lại két).</div></div>
    ${locked ? '' : R.recon < R.done ? html`<div class="alert warn">Còn ${R.done - R.recon} ca chưa đối soát xong — số theo sổ và phần lệch còn đổi khi đối soát tiếp.</div>` : html`<div class="alert ok">Mọi ca của tháng đã đối soát xong.</div>`}
    ${TR.n && !locked ? html`<details class="ct-dup"><summary>${TR.n} khoản nghi ghi trùng — cùng ngày, cùng số tiền</summary>
      ${TR.chiNo.length ? html`<div class="pc-sub">MỘT BÊN LÀ CHI, MỘT BÊN LÀ NỢ LẤY TỪ QUỸ</div><div class="ct-list">${TR.chiNo.map((x) => html`<div class="ct-row"><div class="grow"><strong>${dmy(x.date).slice(0, 5)} · ${x.pm === 'chuyen_khoan' ? 'Chuyển khoản' : 'Tiền mặt'}</strong>
        <div class="st-meta">Chi: ${x.chi || '(không ghi nội dung)'} · Nợ: ${x.no}</div></div><div class="ct-amt">${vnd(x.amount)}</div></div>`)}</div>` : ''}
      ${TR.noCa.length ? html`<div class="pc-sub">NỢ GHI NGOÀI CA TRÙNG NỢ GHI TRONG CA (cùng người)</div><div class="ct-list" id="ct-dup-noca">${TR.noCa.map((x) => html`<div class="ct-row"><div class="grow"><strong>${dmy(x.date).slice(0, 5)} · ${x.no}</strong>
        <div class="st-meta">Một khoản ghi ngoài ca, một khoản ghi ở <a href="#/ca/phieu?id=${x.no_ca.report_id}">ca ${x.no_ca.shift || ''} ${dmy(x.date).slice(0, 5)}</a></div></div><div class="ct-amt">${vnd(x.amount)}</div></div>`)}</div>` : ''}
      <div class="st-meta">Web chỉ báo, không tự sửa. Đúng là ghi trùng thì xoá một bên: khoản chi ở <button type="button" class="ct-lk ct-go-btn" data-go="ct-s4">Bảng chi phí</button>, khoản nợ ở <button type="button" class="ct-lk ct-go-btn" data-go="ct-s-nb">Nợ nội bộ</button>.</div></details>` : ''}
    <div class="ct-rbs">${rutBlock('tm', 'Tiền mặt')}${rutBlock('ck', 'Tài khoản')}</div>
    ${xuLy.length ? html`<div class="ct-xl"><div class="pc-sub">ĐÃ XỬ LÝ LỆCH KHI CHỐT</div>${xuLy.map((g) => html`<div class="ct-row"><div class="grow"><strong>${g.method === 'tien_mat' ? 'Tiền mặt' : 'Tài khoản'}: ${Number(g.gap) === 0 ? 'khớp' : `${g.gap > 0 ? 'thiếu' : 'thừa'} ${fmt(Math.abs(g.gap))}`}</strong>
      ${Number(g.gap) ? html`<div class="st-meta">${[g.gap < 0 ? 'ghi thu khác' : Number(g.quan_chiu) ? `quán chịu ${fmt(g.quan_chiu)}` : '', ...(g.people || []).map((x) => `${x.name} chịu ${fmt(x.amount)} (trừ lương)`)].filter(Boolean).join(' · ')}${g.reason ? ` · lý do: ${g.reason}` : ''}</div>` : ''}</div></div>`)}</div>` : ''}</section>` : '';

  // ===== ② Doanh thu − phiếu chi − nợ = phải rút về =====
  const PT = RT && STC ? phepTinh(STC, RT) : null;
  // 07/12/2026: bảng 3 cột Tiền mặt · Tài khoản · Cộng (số như cũ, chỉ chia cột)
  const ptSo = (v, dt) => (dt ? vnd(v) : signed(v));
  const ptRow = (r) => { const dt = r.k === 'dt'; const o = html`<span>${r.name}</span><b>${ptSo(r.tm, dt)}</b><b>${ptSo(r.ck, dt)}</b><b>${ptSo(r.total, dt)}</b>`;
    return r.people ? html`<details class="ct-ptd"><summary class="ct-ptr">${o}</summary>${r.people.map((x) => html`<div class="ct-ptr ct-pts"><span>${x.name}</span><span>${signed(x.tm)}</span><span>${signed(x.ck)}</span><span>${signed(x.total)}</span></div>`)}</details>`
      : html`<div class="ct-ptr">${o}</div>`; };
  const cuoiThieu = !!PT && (PT.cuoi.tm === null || PT.cuoi.ck === null);
  const secPhep = PT ? html`<section class="card stack ct-sec" id="ct-s-phep">${daiMau({ mau: 'xam', chu: 'Để biết · phép tính, không phải việc' })}<div><h2>Phải rút về = Doanh thu − phiếu chi − nợ</h2>
      <div class="st-meta">Cộng từ chính các dòng của <a href="#/quan-ly/so-thu-chi?tab=tong&thang=${month}&cn=${cn}">Sổ thu chi</a>. Dấu − là tiền ra khỏi quỹ, dấu + là tiền vào.</div></div>
    ${PT.khop ? '' : html`<div class="alert warn">Số ở khung này chưa khớp với "theo sổ" ở khung Tiền rút về — tải lại trang; vẫn lệch thì báo kỹ thuật.</div>`}
    <div class="ct-ptw"><div class="ct-pt">
      <div class="ct-ptr ct-pth"><span>Khoản</span><span>Tiền mặt</span><span>Tài khoản</span><span>Cộng</span></div>
      ${PT.rows.map(ptRow)}
      <div class="ct-ptr ct-ptp"><span>= Phải rút về</span><b>${vnd(PT.phai.tm)}</b><b>${vnd(PT.phai.ck)}</b><b>${vnd(PT.phai.total)}</b></div>
      ${PT.giua.total ? html`<div class="ct-ptr"><span>Đã rút giữa tháng</span><b>${vnd(PT.giua.tm)}</b><b>${vnd(PT.giua.ck)}</b><b>${vnd(PT.giua.total)}</b></div>` : ''}
      <div class="ct-ptr ct-ptc ${cuoiThieu ? 'thieu' : ''}"><span>Rút cuối tháng (thực tế)</span><b>${PT.cuoi.tm === null ? 'chưa nhập' : vnd(PT.cuoi.tm)}</b><b>${PT.cuoi.ck === null ? 'chưa nhập' : vnd(PT.cuoi.ck)}</b><b>${PT.cuoi.tm === null && PT.cuoi.ck === null ? 'chưa nhập' : vnd(Number(PT.cuoi.tm) + Number(PT.cuoi.ck))}</b></div>
      <div class="ct-ptr ct-ptt"><span>Thực tế rút về</span><b>${vnd(PT.thuc.tm)}</b><b>${vnd(PT.thuc.ck)}</b><b>${vnd(PT.thuc.total)}</b></div></div></div>
    <div class="ct-lq ${!PT.du ? 'cho' : PT.lechTong === 0 && !PT.lech.tm ? 'ok' : 'bad'}" id="ct-lq"><div class="ct-pr"><span><strong>Lệch quỹ cuối tháng</strong></span>
        <b>${!PT.du ? 'Chưa nhập đủ số rút' : !PT.lech.tm && !PT.lech.ck ? 'Khớp' : `${PT.lechTong > 0 ? 'Thiếu' : PT.lechTong < 0 ? 'Thừa' : 'Lệch'} ${fmt(Math.abs(PT.lechTong))}`}</b></div>
      ${PT.du && (PT.lech.tm || PT.lech.ck) ? html`<div class="st-meta">${[['tm', 'Tiền mặt'], ['ck', 'Tài khoản']].filter(([k]) => PT.lech[k]).map(([k, l]) => `${l} ${PT.lech[k] > 0 ? 'thiếu' : 'thừa'} ${fmt(Math.abs(PT.lech[k]))}`).join(' · ')}.${locked ? '' : ' Phải chọn ai chịu khi bấm Chốt tháng.'}</div>` : ''}</div></section>` : '';

  // ===== ③ Thu chi theo hạng mục (thay mục "4. Chi phí và thu khác") =====
  const HM = hangMuc(D); const KO = D.kho_ok || null; const khoXong = !!(KO && KO.khop);
  // tệp 279 (luật 5 + Q1): khoản của ca đã Hoàn thành đối soát → nút Sửa / × ngay đây (sửa thẳng, không cần mở lại ca); ca còn chờ đối soát → mở ca để sửa
  const CHO = new Set(((STC && STC.ca_cho) || []).map(Number));
  const XONG = new Set(((STC && STC.cas) || []).filter((c) => c.done && !CHO.has(Number(c.id))).map((c) => Number(c.id)));   // ca đã Hoàn thành đối soát
  // tệp 281: thêm Thành nợ (khoản chi) + Luân chuyển; khoản đang ở mục "Quán trả nhà cung cấp / kho tổng" → hộp Thành nợ chọn sẵn Kho tổng
  const khoCat = (id) => /nhà cung cấp|kho tổng/i.test((D.categories.find((c) => String(c.id) === String(id)) || {}).name || '');
  const rowMove = (m) => { const k = m.amount < 0 ? 'chi' : 'thu'; const v = m.excluded ? 'x' : m.category_id || ''; const cho = CHO.has(Number(m.report_id));
    const nd = nutDong(m, { ro, cho }); const dk = html`data-r="${m.report_id}" data-k="${m.mkey}"`;
    const nut = !nd.length ? '' : nd[0] === 'mo_ca' ? html`<a class="btn sm secondary ct-mvca" href="#/ca/doi-soat?id=${m.report_id}&tab=tien">Mở ca để sửa</a>`
      : html`<span class="toolbar ct-mvb" style="gap:6px"><button type="button" class="btn sm secondary ct-mved" ${dk}>Sửa</button>${nd.includes('no') ? html`<button type="button" class="btn sm secondary ct-mvno" ${dk} data-kho="${khoCat(m.category_id) ? 1 : 0}">Thành nợ</button>` : ''}<button type="button" class="btn sm secondary ct-mvlc" ${dk}>Luân chuyển</button><button type="button" class="btn sm secondary danger ct-mvdel" ${dk} aria-label="Xoá khoản của ca">×</button></span>`;
    return html`<div class="ct-row ${!m.excluded && !m.category_id ? 'todo' : ''} ${m.excluded ? 'off' : ''}" data-mv="${m.report_id}:${m.mkey}">
      <div class="grow"><strong>${m.note || '(không ghi nội dung)'}</strong><div class="st-meta"><a href="#/ca/phieu?id=${m.report_id}">Ca ${m.shift} ${dmy(m.date)}</a> · ${PAY[m.kind]} · ghi ở phiếu ca${cho ? ' · ca chờ đối soát' : ''}</div></div>
      <div class="ct-amt ${m.amount < 0 ? 'ct-neg' : ''}">${signed(m.amount)}</div>
      <select class="input sm ct-mv" data-r="${m.report_id}" data-k="${m.mkey}" aria-label="Đổi mục" ${ro || m.auto === 'muon' ? 'disabled' : ''}>${catOpts(k, v, true)}<option value="x" ${v === 'x' ? 'selected' : ''}>Không tính</option></select>${nut}</div>`; };
  const rowEntry = (e) => html`<div class="ct-row">
      <div class="grow"><strong>${e.note}</strong><div class="st-meta">${dmy(e.entry_date)} · ${PAY[e.pay_method]} · thêm tay, lấy từ quỹ quán · ${e.by || ''}</div></div>
      <div class="ct-amt ${e.kind === 'chi' ? 'ct-neg' : ''}">${e.kind === 'chi' ? '−' : '+'}${vnd(e.amount)}</div>
      ${(() => { const bc = (D.bank_ca || {})['e:' + e.id];   // tệp 281: phiếu chi CK cũ của ca đã Hoàn thành → Sửa (3 loại) / × ngay đây; ca chưa Hoàn thành → mở ca
        if (bc) return ro ? '' : !XONG.has(Number(bc.id)) ? html`<span class="st-meta ct-bk">🔒 <a href="#/ca/doi-soat?id=${bc.id}&tab=tien">Mở ca ${bc.shift} ${dmy(bc.date).slice(0, 5)} để sửa</a></span>`
          : html`<span class="toolbar ct-mvb" style="gap:6px"><button type="button" class="btn sm secondary ct-ckdoi" data-id="${e.id}">Sửa</button><button type="button" class="btn sm secondary danger ct-ckdel" data-id="${e.id}" aria-label="Xoá phiếu chi chuyển khoản">×</button></span>`;
        return ro || e.no_fund ? '' : html`<span class="toolbar ct-mvb" style="gap:6px"><button type="button" class="btn sm secondary ct-ed" data-id="${e.id}">Sửa</button>${e.kind === 'chi' ? html`<button type="button" class="btn sm secondary ct-enno" data-id="${e.id}" data-kho="${khoCat(e.category_id) ? 1 : 0}">Thành nợ</button><button type="button" class="btn sm secondary ct-enlc" data-id="${e.id}">Luân chuyển</button>` : ''}<button type="button" class="btn sm secondary danger ct-del" data-id="${e.id}" aria-label="Xóa">×</button></span>`; })()}</div>`;
  const rowExt = (x) => html`<div class="ct-row">
      <div class="grow"><strong>${x.note}</strong><div class="st-meta">${dmy(x.date)} · anh trả ngoài, không lấy tiền quán${Number(x.total) !== Number(x.amount) ? ` · phần của cơ sở / tổng ${vnd(x.total)}` : ''}</div></div>
      <div class="ct-amt ${x.kind === 'chi' ? 'ct-neg' : ''}">${x.kind === 'chi' ? '−' : '+'}${vnd(x.amount)}</div>
      ${!locked && isChu && x.mode === 'mot' ? html`<button type="button" class="btn sm secondary danger ct-xdel" data-id="${x.entry_id}" aria-label="Xóa khoản trả ngoài">×</button>` : ''}</div>`;
  const rowKho = (x) => html`<div class="ct-row"><div class="grow"><strong>${x.doc_no}</strong><div class="st-meta">${dmy(x.date)} · ${x.state === 'dang_chuyen' ? 'đang chuyển' : 'đã nhận'}</div></div><div class="ct-amt ct-neg">−${vnd(x.total)}</div></div>`;
  const hmRow = (r, kind) => { const key = `${kind}:${r.id}`; const it = r.items; const rong = r.amount === 0 && !r.n;
    const tag = r.kho ? (khoXong ? html`<span class="pill ok">Đã xác nhận</span>` : html`<span class="pill warn">Chưa chốt</span>`) : r.todo ? html`<span class="pill warn">Cần chọn nhóm</span>` : r.traNcc ? html`<span class="pill warn">Xem lại</span>` : '';
    const mau = r.todo || r.traNcc ? 'todo' : r.kho ? (khoXong ? 'ok' : 'cho') : rong && kind === 'chi' && HM.thieu.includes(r.name) ? 'thieu' : '';   // 07/12: dòng còn việc đỏ, kho chờ Chủ vàng
    return html`<details class="ct-hm ${rong ? 'rong' : ''} ${mau}" data-hm="${key}" ${MO.has(key) ? 'open' : ''}>
      <summary><span class="ct-hmn">${r.name} ${tag}</span><b class="ct-hma">${rong ? html`<span class="st-meta">Chưa ghi</span>` : vnd(r.amount)}</b><span class="ct-hmp">${rong ? '—' : phanTramChu(r.pct)}</span>
        <span class="ct-hmb"><i style="width:${Math.max(0, Math.min(100, (r.pct || 0) * 2)).toFixed(1)}%"></i></span></summary>
      <div class="ct-hmd">
        ${r.kho ? html`<div class="ct-row"><div class="grow st-meta">${it.kho.length} phiếu xuất kho tổng trong tháng, web tự cộng (không lấy tiền của quán) · <a href="#/hang-hoa/kiem-soat?thang=${month}&cn=${cn}">Nhận hàng hoá ›</a>${KO && !KO.khop ? html`<br><b>Số đã đổi sau lần xác nhận trước (${vnd(KO.total)}) — xác nhận lại.</b>` : KO ? html`<br>${KO.by || ''} xác nhận ${dt(KO.at)}` : ''}</div>
          ${locked || !isChu || !RT || !RT.ready ? '' : khoXong ? html`<button type="button" class="btn sm secondary ct-khook" data-ok="0">Bỏ xác nhận</button>` : html`<button type="button" class="btn sm ct-khook" data-ok="1">Xác nhận đã đủ</button>`}</div>` : ''}
        ${r.traNcc ? html`<div class="alert warn">Nếu đây là tiền quán trả hộ kho tổng thì không phải chi phí của quán: bấm <b>Thành nợ</b> ở khoản đó (người nợ: Kho tổng). Web không tự đổi.</div>` : ''}
        <div class="ct-list">${(it.kho || []).map(rowKho)}${it.moves.map(rowMove)}${it.entries.map(rowEntry)}${it.ext.map(rowExt)}</div>
        ${ro || r.kho || r.todo || r.traNcc ? '' : html`<button type="button" class="btn sm secondary ct-addc" data-cat="${r.cat}" data-kind="${kind}">+ Thêm khoản vào mục này</button>`}</div></details>`; };
  const tongRow = (ten, v, cls = '') => html`<div class="ct-hmt ${cls}"><span class="ct-hmn">${ten}</span><b class="ct-hma">${vnd(v)}</b><span class="ct-hmp">${phanTramChu(HM.rev > 0 ? (v / HM.rev) * 100 : null)}</span></div>`;
  const conThieu = [...(HM.thieu.length ? [`chưa ghi khoản nào: ${HM.thieu.join(', ')}`] : []), ...(khoXong ? [] : ['tiền nguyên liệu kho tổng chưa xác nhận'])];
  const secChi = html`<section class="card stack ct-sec" id="ct-s4">${daiMau(mauKhung({ HM, khoXong, conThieu: HM.thieu }).chi)}<div class="ct-subhead" style="margin:0"><div><h2>Bảng chi phí theo hạng mục</h2>
      <div class="st-meta">% tính trên doanh thu. Bấm một dòng để xem, sửa, đổi mục từng khoản.</div></div>
      ${ro ? '' : html`<button type="button" class="btn sm" id="ct-add">+ Thêm khoản chi</button>`}</div>
    <div class="ct-hmt ct-hmr"><span class="ct-hmn">Doanh thu</span><b class="ct-hma">${vnd(HM.rev)}</b><span class="ct-hmp">100%</span></div>
    <div class="pc-sub">CHI PHÍ</div>
    <div class="ct-hml">${HM.chi.map((r) => hmRow(r, 'chi'))}</div>
    ${tongRow('Tổng chi phí', HM.tongChi)}
    ${conThieu.length && !locked ? html`<div class="alert warn ct-alert-do" id="ct-hm-thieu">Còn thiếu: ${conThieu.join(' · ')}. Lãi tạm tính sẽ giảm khi thêm đủ.</div>` : ''}</section>`;
  // Bảng thu theo ngày (L2): mỗi ngày Doanh thu + Thu khác + Tổng; bấm ngày xem từng ca và từng khoản thu khác
  const TN = thuTheoNgay(D, STC);
  const ngayRow = (r) => { const dang = r.cas.some((c) => c.done === false);   // 07/12: ngày có ca chưa Hoàn thành đối soát → đỏ + ●
    return html`<details class="ct-ng ${dang ? 'do' : ''}" data-ng="${r.date}" ${NG.has(r.date) ? 'open' : ''}>
      <summary><span class="ct-ngd">${dmy(r.date).slice(0, 5)}${dang ? ' ●' : ''}</span><span class="ct-ngs">${fmt(r.dt)}</span><span class="ct-ngs">${r.thu ? fmt(r.thu) : '—'}</span><b class="ct-ngs">${fmt(r.tong)}</b></summary>
      <div class="ct-ngx">${r.cas.map((c) => html`<div class="ct-prs"><span><a href="#/ca/phieu?id=${c.id}">Ca ${c.shift}</a>${c.done ? '' : ' · chưa Hoàn thành đối soát'}</span><span>${vnd(c.dt)}</span></div>`)}
        ${r.khoan.map((k) => html`<div class="ct-prs"><span>Thu khác: ${k.note || '(không ghi nội dung)'}${k.src === 'ca' ? ` · ca ${k.shift || ''}` : k.src === 'chu' ? ' · Chủ nhận ngoài' : ' · ngoài ca'}</span><span>+${vnd(k.amount)}</span></div>`)}</div></details>`; };
  const secThu = html`<section class="card stack ct-sec" id="ct-s-thu">${daiMau(mauKhung({ TN }).thu)}<div class="ct-subhead" style="margin:0"><div><h2>Bảng thu theo ngày</h2>
      <div class="st-meta">Doanh thu lấy từ phiếu chốt ca (đơn vị: đồng). Bấm một ngày để xem từng ca và từng khoản thu khác.</div></div>
      ${ro ? '' : html`<button type="button" class="btn sm" id="ct-add-thu">+ Thêm khoản thu</button>`}</div>
    ${TN.rows.length ? html`<div class="ct-ngt"><div class="ct-ngh"><span class="ct-ngd">Ngày</span><span class="ct-ngs">Doanh thu</span><span class="ct-ngs">Thu khác</span><span class="ct-ngs">Tổng</span></div>
      ${TN.rows.map(ngayRow)}
      <div class="ct-ngh ct-ngf"><span class="ct-ngd">Cả tháng</span><span class="ct-ngs">${fmt(TN.tong.dt)}</span><span class="ct-ngs">${fmt(TN.tong.thu)}</span><span class="ct-ngs">${fmt(TN.tong.tong)}</span></div></div>` : html`<div class="st-meta">Tháng này chưa có ca nào có phiếu.</div>`}
    ${TN.rows.length && !TN.khopDt ? html`<div class="st-meta" id="ct-thu-lech">Doanh thu cộng theo ngày (${vnd(TN.tong.dt)}) khác số đầu trang (${vnd(HM.rev)}) — do có ca chưa xong phiếu / chưa đối soát.</div>` : ''}
    <div class="pc-sub">THU KHÁC THEO HẠNG MỤC</div>
    <div class="ct-hml">${HM.thu.length ? HM.thu.map((r) => hmRow(r, 'thu')) : html`<div class="st-meta">Chưa có khoản thu khác.</div>`}</div>
    ${tongRow('Tổng thu khác', HM.tongThu)}</section>`;
  // Khoản không tính vào thu chi (L3 + L18): khoản chưa ai chọn mục hiện riêng, phải chọn; còn lại xem được từng khoản
  const KT = khongTinh(D); const ktKhac = KT.muon.length + KT.tay.length;
  const secKhong = HM.khong.length ? html`<section class="card stack ct-sec" id="ct-s-khong">${daiMau(mauKhung({ KT }).khong)}<div><h2>Khoản không tính vào thu chi</h2>
      <div class="st-meta">Khoản ghi ở phiếu ca nhưng không phải chi phí / thu khác. Xếp nhầm thì chọn lại mục ngay trên dòng.</div></div>
    ${KT.can.length ? html`<div class="alert warn ct-alert-do" id="ct-can-muc">${KT.can.length} khoản ghi trong ca <b>chưa ai chọn mục</b> — đang để "Không tính" và chặn Chốt tiền. Chọn mục cho từng khoản (hoặc chọn "Không tính" nếu đúng là không tính).</div>
      <div class="ct-list" id="ct-can-list">${KT.can.map(rowMove)}</div>` : ''}
    ${ktKhac ? html`<details class="ct-hm" data-hm="khong" ${MO.has('khong') ? 'open' : ''}><summary><span class="ct-hmn">Khoản ở phiếu ca "Không tính" (${ktKhac})</span><b class="ct-hma"></b><span class="ct-hmp"></span></summary>
      <div class="ct-hmd">${KT.muon.length ? html`<div class="pc-sub">KHÁCH MƯỢN / CHO NỢ — WEB TỰ KHÔNG TÍNH (${KT.muon.length})</div><div class="ct-list">${KT.muon.map(rowMove)}</div>` : ''}
        ${KT.tay.length ? html`<div class="pc-sub">ĐÃ CÓ NGƯỜI CHỌN "KHÔNG TÍNH" (${KT.tay.length})</div><div class="st-meta">vd: đổi tiền, giải trình lệch. Chọn mục khác nếu xếp nhầm.</div><div class="ct-list">${KT.tay.map(rowMove)}</div>` : ''}</div></details>` : ''}</section>` : '';

  // ===== Chốt tiền của quản lý (tệp 274) =====
  const LOGT = { chot: 'Chốt tiền', mo: 'Mở lại Chốt tiền', tu_mo: 'Tự mở lại (ca tự mở lại: kế toán đổi số / thêm khoản vào ca)', chu_sua: 'Chủ sửa sau khi Chốt tiền' };
  // tệp 277 (mẫu "tab Chốt tháng" anh Tiến duyệt 03/12): danh sách việc chia nhóm, mỗi việc bấm vào xem còn gì + "Xử lý ›";
  // việc của kế toán / Chủ có ⏳ (quản lý chỉ xem); thanh tiến độ chỉ đếm việc chặn quản lý (dk.items của máy chủ).
  const DK = TX ? TX.dk : null;
  const tmCon = TX && TX.tm_con !== undefined && TX.tm_con !== null ? Number(TX.tm_con) : null;   // tệp 282 (L23); null = máy chủ chưa có
  const DS = danhSachViec({ dk: DK, rut: RT ? { ...RT, chot: TC } : null, khoOk: KO, hm: HM, rutCho: M ? M.rut_cho || [] : null, tmCon });
  const sua = !locked && (!TC || isChu);   // còn sửa được (quản lý đã Chốt tiền thì chỉ xem)
  const viecBox = (it) => {
    const L = it.list || []; const ca1 = L[0];
    // 07/12: dòng "ca thiếu phiếu" của khung Còn thiếu ẩn khi việc Phiếu chốt ca đang đỏ → công cụ tích ca nằm trong việc này
    const tpIn = it.k === 'phieu' && !it.ok && TX && !TC && !locked && (M?.thieu_phieu || []).length ? html`<div class="ct-tp">${tpTools(M.thieu_phieu)}</div>` : '';
    const goBtn = (id, t = 'Xử lý ›') => html`<button type="button" class="btn sm ct-go-btn" data-go="${id}">${t}</button>`;
    const goA = (h, t = 'Xử lý ›') => html`<a class="btn sm ct-go-btn" href="${h}">${t}</a>`;
    const caChip = (x) => (x.id ? html`<a class="ct-chip" href="${x.state === 'chua_gui' ? `#/ca/phieu?id=${x.id}` : `#/ca/doi-soat?id=${x.id}${it.k === 'lech' ? '&tab=tien' : ''}`}">${caLb(x)}${x.state === 'chua_gui' ? ' · chưa gửi' : ''}</a>` : html`<span class="ct-chip">${caLb(x)} · chưa có phiếu</span>`);
    const BUOC = { chua_nhan: 'hàng tới, chưa nhận', chua_doi_soat: 'chưa quản lý đối soát', cho_hd_bu: 'chờ kế toán tải hoá đơn bù', chua_ghep: 'chưa ghép hoá đơn kho', thua_chua_hd: 'hàng thừa chưa có hoá đơn kho', kt_chua_xong: 'chờ kế toán đối soát' };
    const khoChip = (x) => html`<a class="ct-chip" href="#/hang-hoa/doi-soat?ds=${x.id}">${dmy(x.date).slice(0, 5)}${x.doc_no ? ` · ${x.doc_no}` : ''} · ${BUOC[x.buoc] || x.buoc}</a>`;
    let chi = ''; let xl = '';
    if (it.k === 'ca' && !it.ok && MISS_GRP.some(([k]) => (M?.recon?.[k] || []).length)) chi = caGroups(M.recon);   // 07/12: ca chia theo chỗ kẹt (như khung Còn thiếu cũ)
    else if (it.k === 'phieu' || it.k === 'ca' || it.k === 'lech') chi = L.length ? html`<div class="ct-chips">${L.slice(0, 12).map(caChip)}${L.length > 12 ? html`<span class="st-meta">… ${L.length - 12} ca nữa</span>` : ''}</div>` : '';
    else if (it.k === 'kho' || it.k === 'kho_kt') chi = L.length ? html`<div class="ct-chips">${L.map(khoChip)}</div>` : '';
    else if (it.k === 'no_khach') chi = L.length ? html`<div class="ct-vl">${L.slice(0, 12).map((x) => html`<div>${dmy(x.date).slice(0, 5)}${x.shift ? ` ${x.shift}` : ''} · ${x.name || ''} · <b>${vnd(x.amount)}</b></div>`)}</div>` : '';
    else if (it.k === 'xep') chi = L.length ? html`<div class="ct-vl">${L.slice(0, 12).map((x) => html`<div>${dmy(x.date).slice(0, 5)} · ${x.note || '(không ghi nội dung)'} (${x.report_id ? `ca ${x.shift || ''}` : 'ngoài ca'}) · <b>${vnd(Math.abs(x.amount))}</b></div>`)}${L.length > 12 ? html`<div class="st-meta">… ${L.length - 12} khoản nữa</div>` : ''}</div>` : '';
    else if (it.k === 'rut_cho') chi = (M?.rut_cho || []).length ? html`<div class="ct-rut">${rutChoBody(M.rut_cho, `#/quan-ly/so-thu-chi?${qs({ cn, thang: month, tab: 'tong' })}`)}</div>` : '';
    else if (it.k === 'ngan_hang') chi = L.length ? html`<div class="ct-vl">${L.some((x) => lechThangTruoc(x, conT)) ? html`<div class="ct-nhtt">Lệch ${vnd(conT)} đúng bằng tiền tài khoản tháng ${thTruoc.slice(5)}/${thTruoc.slice(0, 4)} còn trong tài khoản, chưa có phiếu rút. Khi chuyển tiền ra, quản lý làm phiếu “Chuyển tiền về quỹ” ở ca của ngày chuyển, chọn tiền tháng ${thTruoc.slice(5)}/${thTruoc.slice(0, 4)} — các ngày này sẽ hết lệch.</div>` : ''}${L.slice(0, 8).map((x) => html`<div>${dmy(x.date).slice(0, 5)} · sổ ${vnd(x.so)} · ngân hàng ${vnd(x.bank)} · ${x.lech < 0 ? 'sổ thiếu' : 'sổ thừa'} ${vnd(Math.abs(x.lech))}${lechThangTruoc(x, conT) ? ' · tiền tháng trước chưa rút' : ''}</div>`)}${L.length > 8 ? html`<div class="st-meta">… ${L.length - 8} ngày nữa</div>` : ''}</div>` : '';
    if (!it.ok && sua) {
      if (it.k === 'phieu') xl = tpIn ? '' : L.some((x) => x.state === 'thieu') && !locked ? goBtn('ct-miss', 'Ghi "Quán nghỉ" / lý do ›') : goA(`#/ca?cn=${cn}`);
      else if (it.k === 'ca' && ca1) xl = goA(`#/ca/doi-soat?id=${ca1.id}`);
      else if (it.k === 'lech') xl = goA(ca1 && ca1.id ? `#/ca/doi-soat?id=${ca1.id}&tab=tien` : `#/ca?cn=${cn}`);
      else if (it.k === 'no_khach') xl = goBtn('ct-s-kn');
      else if (it.k === 'xep') xl = goBtn(L.some((x) => x.report_id) && KT.can.length ? 'ct-s-khong' : 'ct-s4');
      else if (it.k === 'ngan_hang' && ca1) xl = goA(`#/quan-ly/so-thu-chi?cn=${cn}&thang=${month}&pm=ck&ngay=${ca1.date}`);
      else if (it.k === 'kho') xl = goA(`#/hang-hoa?cn=${cn}`);
      else if (it.k === 'rut' || it.k === 'trung') xl = goBtn('ct-s-rut');
      else if (it.k === 'muc_thang') xl = goBtn('ct-s4');
      else if (it.k === 'tra_ncc') xl = goA(`#/quan-ly/so-thu-chi?tab=chi&thang=${month}&cn=${cn}`);
      else if (isChu && it.k === 'kho_ok') xl = goBtn('ct-s4');
      else if (isChu && it.k === 'rut_cho') xl = goBtn('ct-s-rut');
      else if (it.k === 'ghep_luong') xl = goA(`#/quan-ly/duyet-buoi?xem=tien&cs=${cn}`, 'Ghép phiếu chi ›');
      else if (isChu && (it.k === 'kho_kt' || it.k === 'hh_chot')) xl = goA(it.k === 'hh_chot' ? `#/hang-hoa?tab=chot&thang=${month}` : `#/hang-hoa?cn=${cn}`);
    }
    const ai = it.ai === 'kt' ? 'Kế toán làm' : it.ai === 'chu' ? 'Chủ làm' : '';
    // tệp 277: quán chưa có phiếu nào đã gửi trong tháng → một nút ghi "Quán nghỉ" cho cả tháng; đã ghi thì Bỏ ghi cả tháng được
    const nThieu = L.filter((x) => x.state === 'thieu').length;
    const chuaMo = it.k === 'phieu' && !locked && !TC ? html`${it.chua_mo ? html`<div class="ct-cm"><button type="button" class="btn sm" id="ct-chuamo" data-n="${nThieu}">Quán chưa mở cả tháng</button>
        <span class="st-meta">Ghi "Quán nghỉ" cho cả ${nThieu} ca thiếu phiếu của tháng, một lần (thay cho tích từng ca).</span></div>` : ''}
      ${Number(it.thang_ghi) ? html`<div class="ct-cm"><span class="st-meta">Đã ghi "Quán chưa mở cả tháng" cho ${it.thang_ghi} ca.</span><button type="button" class="btn sm secondary" id="ct-chuamo-bo" data-n="${it.thang_ghi}">Bỏ ghi cả tháng</button></div>` : ''}` : '';
    const ic = it.ok ? '✓' : it.cls === 'cho' ? '⏳' : String(it.n);
    return html`<li class="ct-vi ${it.cls}" data-k="${it.k}"${it.chan ? html` data-chan="1"` : ''}><details data-vi="${it.k}" ${VO.has(it.k) ? 'open' : ''}>
      <summary><i class="ct-ic" aria-label="${it.ok ? 'xong' : it.cls === 'cho' ? 'chờ người khác' : `còn ${it.n}`}">${ic}</i><span class="ct-vt"><b>${it.ten || it.k}${it.chan && !it.ok ? html` <span class="ct-chan">chặn Chốt tiền</span>` : ''}</b><small>${it.text}${ai ? ` · ${ai}` : ''}</small></span><span class="ct-va" aria-hidden="true">›</span></summary>
      <div class="ct-vd">${chi}${tpIn}${chuaMo}<div class="ct-when"><b>Xong khi:</b> ${VIEC_KHI[it.k] || it.ten || ''}</div>
        ${xl || (!it.ok && it.cls === 'cho' ? html`<div class="st-meta">Quản lý chỉ xem — ${ai.toLowerCase()}.</div>` : '')}</div></details></li>`;
  };
  // 07/12/2026 (anh Tiến duyệt mẫu): một danh sách việc theo màu — đỏ cần xử lý · vàng chờ kế toán / Chủ · xanh đã xong (gập)
  const XM = xepMau(DS);
  const ML = locked ? [] : missLines(M, D, cn, month, missHien({ DS, hienDS: !!TX && !TC }));
  const missEl = locked ? '' : missBox(M, D, cn, month, cur, ML, !!TX);
  const nMdo = ML.filter((x) => x.mau === 'do').length; const nMvang = ML.length - nMdo;
  const dem = !TX || locked ? '' : html`<section class="ct-dem" id="ct-dem" aria-label="Đếm việc">
    <div class="ct-dem-do"><b>${XM.do.length + nMdo}</b><span>việc cần xử lý</span>${XM.chanTien ? html`<small>${XM.chanTien} việc đang khoá nút Chốt tiền</small>` : ''}</div>
    <div class="ct-dem-vang"><b>${XM.vang.length + nMvang}</b><span>chờ kế toán / Chủ</span></div>
    <div class="ct-dem-xanh"><b>${XM.xanh.length}</b><span>việc đã xong</span></div></section>`;
  const vDo = XM.do.length ? html`<h3 class="ct-vh3" data-m="do">Cần xử lý (${XM.do.length})</h3><ul class="ct-vul ct-vdo">${XM.do.map(viecBox)}</ul>` : '';
  const vVang = XM.vang.length ? html`<h3 class="ct-vh3" data-m="vang">Chờ kế toán / Chủ (${XM.vang.length})</h3><ul class="ct-vul ct-vvang">${XM.vang.map(viecBox)}</ul>` : '';
  const vXong = XM.xanh.length ? html`<details class="ct-vxong"><summary>✓ Đã xong ${XM.xanh.length} việc — bấm để xem</summary><ul class="ct-vul">${XM.xanh.map(viecBox)}</ul></details>` : '';
  const han = hanChotTien(month); const quaHan = vnToday() > han;
  const secTien = !TX ? '' : html`<section class="card stack ct-sec ct-tien ${TC ? 'done' : ''}" id="ct-tien">
    ${TC ? html`<div class="ct-tien-ok"><div><strong>✓ ${TC.by || ''} đã Chốt tiền ${monthLabel(month).toLowerCase()} lúc ${dt(TC.at)}</strong>${TC.note ? ` · ${TC.note}` : ''}</div>
        <div class="ct-tien-n">Đã xong ${DS.xong}/${DS.tong} việc chặn Chốt tiền</div>
        <div class="st-meta">${locked ? 'Chủ đã chốt tháng.' : isChu ? 'Anh vẫn sửa được; người đã Chốt tiền sẽ nhận thông báo.' : 'Tiền của tháng đã khoá với quản lý. Muốn sửa thì bấm Mở lại Chốt tiền (ghi lý do).'}</div>
        ${!locked && TX.can ? html`<button type="button" class="btn sm secondary" id="ct-tien-mo">Mở lại Chốt tiền</button>` : ''}</div>`
      : html`<div class="ct-vh"><h2 id="ct-tien-tien">${DS.con ? `Đã xong ${DS.xong}/${DS.tong} việc` : 'Đã xong hết việc trước khi Chốt tiền'}</h2>
          <div class="st-meta">Chốt tiền của quản lý · ${D.branch_code} · ${monthLabel(month)}. Quản lý xong các việc dưới đây, soát thu chi theo hạng mục rồi bấm Chốt tiền; sau đó Chủ mới chốt tháng.</div>
          <div class="ct-track" role="progressbar" aria-label="Việc đã xong" aria-valuenow="${DS.xong}" aria-valuemin="0" aria-valuemax="${DS.tong}"><i style="width:${DS.tong ? Math.round((DS.xong / DS.tong) * 100) : 0}%"></i></div>
          <div class="st-meta">${DS.con ? `Còn ${DS.con} việc của quản lý phải xong mới Chốt tiền được. Việc có ⏳ là của kế toán / Chủ — không chặn quản lý.` : 'Bấm Chốt tiền ở cuối trang để soát lại và xác nhận.'}</div>
          ${locked ? '' : html`<div class="ct-due ${quaHan ? 'qua' : ''}" id="ct-han">${quaHan ? html`Đã quá hạn Chốt tiền (hết ngày <b>${dmy(han).slice(0, 5)}</b>) — lương ${monthLabel(month).toLowerCase()} đã tự khoá; muốn trừ lương quản lý phải nhờ Chủ mở khoá lương.`
            : html`Hạn: Chốt tiền trước hết ngày <b>${dmy(han).slice(0, 5)}</b> — sau ngày này lương ${monthLabel(month).toLowerCase()} tự khoá, lệch quỹ không trừ lương quản lý được nữa.`}</div>`}</div>`}
    ${TC ? html`<details class="ct-vtc"><summary>✓ Danh sách việc lúc Chốt tiền — ${XM.xanh.length}/${XM.xanh.length + XM.do.length + XM.vang.length} xong (bấm để xem)</summary>${vDo}${vVang}${vXong}</details>${missEl}` : html`${vDo}${missEl}${vVang}${vXong}`}
    ${TC || locked || !TX.can ? '' : html`<div class="st-meta" id="ct-xuong">Nút Chốt tiền nằm ở cuối trang — <button type="button" class="ct-lk ct-go-btn" data-go="ct-s6">tới chỗ chốt ›</button></div>`}
    ${secTg}${(TX.log || []).length ? html`<details><summary>Nhật ký Chốt tiền (${TX.log.length})</summary>${TX.log.map((l) => html`<div class="rc-log">${dt(l.at)} · ${l.by || ''} · <strong>${LOGT[l.action] || l.action}</strong>${l.reason ? ` · ${l.reason}` : ''}</div>`)}</details>` : ''}</section>`;

  const S = D.shortfalls;
  const secKa = html`<section class="card stack ct-sec"><h2>4. Khoản âm của nhân viên</h2>
    ${S.count ? html`<div class="kv"><div><strong>Tổng khoản âm (${S.count})</strong></div><div><strong>${vnd(S.total)}</strong></div>${KA.map(([k, l]) => html`<div>${l}</div><div>${vnd(S[k])}</div>`)}</div>
      <a class="st-meta" href="#/quan-ly/so-thu-chi?tab=chi&loc=st:tl&thang=${month}">Mở phiếu trừ lương trong Sổ chi ›</a>` : html`<div class="st-meta">Không có khoản âm trong tháng.</div>`}
    ${Number(S.khach_no) ? html`<div class="st-meta">Riêng: khách không trả nợ, đã trừ lương <b>${vnd(S.khach_no)}</b> (không thuộc tiền thiếu của ca, không phải chi phí).</div>` : ''}</section>`;

  const chanGhep = !!tmCon && !locked;   // tệp 282 (L23): ghép lương tiền mặt chưa xong → chưa Chốt tháng được (máy chủ cũng chặn)
  const nutTien = !TX || TC || locked || !TX.can ? '' : html`<div class="ct-vf" id="ct-vf"><div>
        <div class="st-meta">${DK?.ok ? 'Xong hết việc của quản lý. Việc của kế toán / Chủ không chặn bước này.' : `Còn ${DS.con} việc của quản lý chưa xong.`} ${DK?.ok ? '' : html`<button type="button" class="ct-lk ct-go-btn" data-go="ct-tien">Xem việc còn lại ›</button>`}</div></div>
      ${DK?.ok ? html`<a class="btn ct-tien-btn" id="ct-tien-go" href="#/quan-ly/chot-thang/tien?cn=${cn}&thang=${month}">Chốt tiền ${monthLabel(month).toLowerCase()} ›</a>`
        : html`<button type="button" class="btn ct-tien-btn" id="ct-tien-go" disabled>Chốt tiền ${monthLabel(month).toLowerCase()}</button>`}</div>`;
  // 07/12/2026: hai ô — đỏ còn chặn · vàng chờ bấm / chờ người kia · xanh đã xong (không đánh số bước — anh dặn 04/12)
  const mQl = TC ? 'xanh' : DK?.ok ? 'vang' : 'do';
  const oQl = !TX ? '' : html`<div class="ct-o2" data-ai="ql" data-m="${mQl}"><div class="ct-o2h">Quản lý: Chốt tiền</div>
      ${TC ? html`<div class="ct-o2t">✓ ${TC.by || ''} đã Chốt tiền lúc ${dt(TC.at)}</div>`
        : nutTien || html`<div class="st-meta">${DK?.ok ? 'Xong hết việc — chờ quản lý bấm Chốt tiền.' : `Còn ${DS.con} việc của quản lý chưa xong.`}</div>`}</div>`;
  const mChu = locked ? 'xanh' : chanGhep || (TC && nMdo) ? 'do' : 'vang';
  const secEnd = html`<section class="card stack ct-sec" id="ct-s6"><h2>Kết quả và chốt</h2>
    <div class="kv">
      <div>Doanh thu</div><div>${vnd(Tt.revenue)}</div>
      <div>+ Thu khác</div><div>${vnd(Tt.thu)}</div>
      <div>− Chi phí</div><div>${vnd(Tt.chi)} <span class="st-meta">(ở phiếu ca ${vnd(Tt.chi_ca)} · nhập thêm ${vnd(Tt.chi_tay)}${Tt.chi_ngoai ? ` · chia từ quỹ ngoài ${vnd(Tt.chi_ngoai)}` : ''}${Tt.chi_kho ? ` · hàng kho tổng ${vnd(Tt.chi_kho)}` : ''})</span></div></div>
    ${tongRow('Lãi tạm tính', HM.lai, HM.lai < 0 ? 'ct-neg' : 'ct-lai')}
    <div class="st-meta">"Tạm tính" vì chỉ gồm các khoản đã nhập. Khoản âm của nhân viên không trừ vào lãi (đã nằm trong tiền thiếu của ca).</div>
    <div class="ct-o2s">${oQl}<div class="ct-o2" data-ai="chu" data-m="${mChu}"><div class="ct-o2h">Chủ: Chốt tháng</div>
    ${chanGhep ? html`<div class="alert warn" id="ct-cho-ghep">Còn ${tmCon} lượt trả lương tiền mặt chưa ghép phiếu chi — ghép xong mới Chốt tháng được. <a href="#/quan-ly/duyet-buoi?xem=tien&cs=${cn}">Ghép phiếu chi ›</a></div>` : ''}
    <div class="toolbar">
      ${locked ? (D.can_reopen ? html`<button type="button" class="btn secondary danger" id="ct-reopen">Mở lại tháng (Chủ)</button>` : '')
        : month >= cur ? html`<button type="button" class="btn" disabled title="Chỉ chốt được tháng đã kết thúc">Chốt tháng (sau khi hết tháng)</button>`
        : RT && !isChu ? html`<span class="st-meta" id="ct-chi-chu">Chỉ Chủ chốt tháng. Quản lý nhập số rút, thêm / sửa khoản, đổi mục rồi bấm Chốt tiền ngay trên.</span>`
        : TX && !TC ? html`<button type="button" class="btn" id="ct-close" disabled>CHỐT ${monthLabel(month).toUpperCase()}</button><span class="st-meta" id="ct-cho-tien">Chờ quản lý Chốt tiền tháng này (nút ngay trên) rồi mới chốt được.</span>`
        : chanGhep ? html`<button type="button" class="btn" id="ct-close" disabled>CHỐT ${monthLabel(month).toUpperCase()}</button>`
        : html`<button type="button" class="btn" id="ct-close">CHỐT ${monthLabel(month).toUpperCase()}</button>`}</div></div></div>
    ${D.log.length ? html`<details><summary>Lịch sử chốt / mở lại (${D.log.length})</summary>${D.log.map((l) => html`<div class="rc-log">${dt(l.at)} · ${l.by} · <strong>${l.action === 'chot' ? 'Chốt tháng' : 'Mở lại tháng'}</strong>${l.reason ? ` · ${l.reason}` : ''}</div>`)}</details>` : ''}</section>`;
  const secChiTiet = html`<details class="ct-ct" id="ct-chi-tiet" ${MO.has('chitiet') ? 'open' : ''} data-hm="chitiet"><summary>Số liệu chi tiết: doanh thu, tiền mặt, chuyển khoản, khoản âm của nhân viên</summary>
    <div class="ct-grid">${secRev}${secCash}${secBank}${secKa}</div></details>`;

  return {
    title: `Chốt tháng ${D.branch_code}`,
    html: html`${STYLE}${head}${status}${kpi}${dem}${secTien}${TX ? '' : missEl}<div class="ct-grid ct-top">${secRut}${secPhep}</div>${secNo({ STC, TX, ro, locked, isChu, month, cn })}${secChi}${secThu}${secKhong}${secEnd}${secChiTiet}${TX ? '' : secTg}`,
    mount() {
      mountSettings(B); mountBranch(D, cn, month, cats, catOpts); mountSua({ D, STC, cn, month, catOpts }); mountNo({ STC, TX, cn, month, catOpts }); mountRut(D, cn, month); mountThieu(D, M, cn); mountTien(cn, month);
      $$('.ct-go, .ct-go-btn[data-go]').forEach((b) => b.addEventListener('click', () => document.getElementById(b.dataset.go)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
      $$('details[data-ng]').forEach((x) => x.addEventListener('toggle', () => { if (x.open) NG.add(x.dataset.ng); else NG.delete(x.dataset.ng); }));
      if (params.xem === 'khong') setTimeout(() => document.getElementById('ct-s-khong')?.scrollIntoView({ block: 'start' }), 60);   // 04/12: Sổ thu chi › Việc cần làm › Chọn mục ›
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
  const RT = D.rut || null; const isChu = !!(RT && RT.can_close);
  const entryForm = (e = {}) => {
    const kind = e.kind || 'chi'; const chonNguon = isChu && !e.id;   // khoản thêm ở Chốt tháng: mặc định anh trả ngoài (anh Tiến chốt 03/12)
    const d = dialog(html`<form class="stack ct-dlg" style="gap:12px"><h2 style="margin:0">${e.id ? 'Sửa khoản' : 'Thêm khoản chi / thu'}</h2>
      <div class="pc-line" role="radiogroup" aria-label="Loại"><label class="radio-pill"><input type="radio" name="kind" value="chi" ${kind === 'chi' ? 'checked' : ''}> Chi phí</label><label class="radio-pill"><input type="radio" name="kind" value="thu" ${kind === 'thu' ? 'checked' : ''}> Thu khác</label></div>
      ${chonNguon ? html`<div class="stack" style="gap:6px"><span class="pc-sub">TIỀN LẤY TỪ ĐÂU</span><div class="pc-line" role="radiogroup" aria-label="Tiền lấy từ đâu"><label class="radio-pill"><input type="radio" name="nguon" value="ngoai" checked> Anh trả ngoài</label><label class="radio-pill"><input type="radio" name="nguon" value="quy"> Lấy từ quỹ quán</label></div>
        <div class="st-meta" id="ct-nguon-gt">Không trừ vào quỹ quán, không đổi số phải rút về; chỉ tính vào chi phí của quán.</div></div>` : ''}
      <label class="field"><span>Ngày</span><input class="input" type="date" name="date" value="${e.entry_date || (vnToday().startsWith(month) ? vnToday() : month + '-01')}" min="${month}-01" max="${D.to}"></label>
      <label class="field"><span>Nhóm</span><select class="input" name="cat">${catOpts(kind, e.category_id || '', true)}</select></label>
      <label class="field"><span>Nội dung</span><input class="input" name="note" value="${e.note || ''}" placeholder="vd: Tiền nhà tháng ${Number(month.slice(5))}" autocomplete="off"></label>
      <label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" value="${e.amount ? fmt(e.amount) : ''}" autocomplete="off"></label>
      <div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" ${(e.pay_method || 'tien_mat') === 'tien_mat' ? 'checked' : ''}> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan" ${e.pay_method === 'chuyen_khoan' ? 'checked' : ''}> Chuyển khoản</label></div>
      ${e.id ? '' : html`<div class="st-meta" id="ct-ngoai-gt">Khoản này ghi <b>ngoài ca</b> (không đổi số của ca nào). Nếu đúng là khoản của một ca: <button type="button" class="ct-lk" id="ct-vao-ca">ghi vào ca đó ›</button></div>`}
      <div id="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    bindMoneyInputs(d);
    const f = d.querySelector('form');
    d.querySelector('#ct-vao-ca')?.addEventListener('click', () => { const k = f.querySelector('input[name=kind]:checked').value; d.close(); moHopThem(k); });
    f.addEventListener('change', (ev) => { if (ev.target.name === 'kind') f.cat.innerHTML = str(catOpts(ev.target.value, '', true));
      if (ev.target.name === 'nguon') d.querySelector('#ct-nguon-gt').textContent = ev.target.value === 'ngoai' ? 'Không trừ vào quỹ quán, không đổi số phải rút về; chỉ tính vào chi phí của quán.' : 'Trừ vào quỹ quán: số phải rút về giảm theo. Tháng đã rút tiền rồi thì sẽ sinh lệch quỹ.'; });
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
      const p = { branch_id: cn, entry_date: f.date.value, kind: f.querySelector('input[name=kind]:checked').value, category_id: f.cat.value || null, note: f.note.value, amount: parseMoney(f.amt.value), pay_method: f.querySelector('input[name=pay]:checked').value };
      const ngoai = chonNguon && f.querySelector('input[name=nguon]:checked').value === 'ngoai';
      try { if (ngoai) await rpc('app_ext_entry_save', { p_id: null, p: { entry_date: p.entry_date, kind: p.kind, category_id: p.category_id, note: p.note, amount: p.amount, pay_method: p.pay_method, alloc_mode: 'mot', alloc_branch: cn, manual: {} } });
        else await rpc('app_fin_entry_save', { p_id: e.id || null, p });
        d.close(); flash('Đã lưu.'); rerender(); }
      catch (err) { d.querySelector('#ct-err').innerHTML = str(html`<div class="alert error">${err.message}</div>`); }
    }); });
  };
  // tệp 279 (luật 5 + Q1): sửa thẳng / xoá khoản thu chi của ca đã Hoàn thành đối soát — hộp có khung vàng xem trước "số của ca này đổi…"
  const moveForm = (m, xoa) => {
    if (!m) { showSaved('Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.', true); return; }
    const kind0 = m.amount < 0 ? 'chi' : 'thu'; const cat0 = m.excluded ? '' : m.category_id || '';
    const d = dialog(html`<form class="stack ct-dlg" id="ct-st" style="gap:12px"><h2 style="margin:0">${xoa ? 'Xoá khoản' : 'Sửa khoản'} của ca ${m.shift} ${dmy(m.date).slice(0, 5)}</h2>
      <div class="st-meta">Ca đã Hoàn thành đối soát — ${xoa ? 'xoá' : 'sửa'} thẳng ở Chốt tháng, không cần mở lại ca. Phần chênh lệch đã xử lý (trừ lương, quán chịu, thu khác, ghép) giữ nguyên; phần chênh mới web tự ghi.</div>
      ${xoa ? html`<div class="ct-row"><div class="grow"><strong>${m.note || '(không ghi nội dung)'}</strong><div class="st-meta">${PAY[m.kind]}</div></div><div class="ct-amt ${m.amount < 0 ? 'ct-neg' : ''}">${signed(m.amount)}</div></div>`
        : html`<div class="pc-line" role="radiogroup" aria-label="Loại"><label class="radio-pill"><input type="radio" name="kind" value="chi" ${kind0 === 'chi' ? 'checked' : ''}> Khoản chi</label><label class="radio-pill"><input type="radio" name="kind" value="thu" ${kind0 === 'thu' ? 'checked' : ''}> Khoản thu</label></div>
      <label class="field"><span>Nội dung</span><input class="input" name="note" value="${m.note || ''}" autocomplete="off"></label>
      <label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" value="${fmt(Math.abs(m.amount))}" autocomplete="off"></label>
      <div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" ${m.kind !== 'chuyen_khoan' ? 'checked' : ''}> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan" ${m.kind === 'chuyen_khoan' ? 'checked' : ''}> Chuyển khoản</label></div>
      <label class="field"><span>Hạng mục</span><select class="input" name="cat">${m.excluded ? html`<option value="">Giữ "Không tính"</option>` : ''}${catOpts(kind0, cat0, !m.excluded)}</select></label>`}
      <label class="field"><span>Lý do ${xoa ? 'xoá' : 'sửa'} (bắt buộc)</span><input class="input" name="ly_do" maxlength="300" autocomplete="off" placeholder="vd: nhân viên ghi nhầm số"></label>
      <div class="alert warn ct-stx" id="ct-st-xem" aria-live="polite">Đang tính số của ca sau khi ${xoa ? 'xoá' : 'sửa'}…</div>
      <div id="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm ${xoa ? 'danger' : ''}" type="submit">${xoa ? 'Xoá khoản' : 'Lưu'}</button></div></form>`);
    bindMoneyInputs(d);
    const f = d.querySelector('form'); const xem = d.querySelector('#ct-st-xem'); const loi = (t) => { d.querySelector('#ct-err').innerHTML = t ? str(html`<div class="alert error">${t}</div>`) : ''; };
    const goi = () => { if (xoa) return { delete: true };
      const kd = f.querySelector('input[name=kind]:checked').value; const a = parseMoney(f.amt.value);
      return { kind: f.querySelector('input[name=pay]:checked').value, amount: kd === 'chi' ? -Math.abs(a || 0) : Math.abs(a || 0), note: f.note.value.trim(), ...(f.cat.value ? { category_id: Number(f.cat.value) } : {}) }; };
    let lan = 0; let hen = null;
    const tinh = async () => {
      const p = goi(); const n = ++lan;
      if (!xoa && (!p.amount || !p.note)) { xem.textContent = 'Ghi nội dung và số tiền để xem số của ca sau khi sửa.'; return; }
      try { const kq = await rpc('app_fin_ca_move_save', { p_report: m.report_id, p_mkey: m.mkey, p, p_reason: f.ly_do.value.trim() || null, p_xem: true });
        if (n === lan) { xem.innerHTML = str(html`${suaThangXem(kq, m.report_id).map((t, i) => (i ? html`<div class="st-meta">${t}</div>` : html`<b>${t}</b>`))}`); loi(''); } }
      catch (e) { if (n === lan) { xem.textContent = 'Chưa xem trước được.'; loi(e.message); } }
    };
    const doi = () => { clearTimeout(hen); hen = setTimeout(tinh, 450); };
    f.addEventListener('input', (ev) => { if (ev.target.name !== 'ly_do') doi(); });
    f.addEventListener('change', (ev) => { if (ev.target.name === 'kind') { f.cat.innerHTML = str(catOpts(ev.target.value, '', true)); } if (ev.target.name !== 'ly_do') doi(); });
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
      const ld = f.ly_do.value.trim(); if (!ld) { loi(`Ghi lý do ${xoa ? 'xoá' : 'sửa'}.`); f.ly_do.focus(); return; }
      const luu = () => rpc('app_fin_ca_move_save', { p_report: m.report_id, p_mkey: m.mkey, p: goi(), p_reason: ld, p_xem: false });
      try { await luu(); d.close(); flash(xoa ? 'Đã xoá khoản của ca.' : 'Đã sửa khoản của ca.'); rerender(); }
      catch (err) {
        // tệp 281: khoản đã "thành nợ" theo cách cũ (nợ ngoài ca đi kèm) — hỏi bỏ thành nợ cũ rồi lưu lại, cùng lý do
        if (!/đã thành nợ/.test(err.message) || !window.confirm('Khoản này đã thành nợ theo cách cũ (có khoản nợ ngoài ca đi kèm). Bỏ thành nợ cũ (xoá khoản nợ đó) rồi lưu?')) { loi(err.message); return; }
        try { await rpc('app_fin_ca_sua', { p_report: m.report_id, p_op: 'bo_no_cu', p: { mkey: m.mkey }, p_reason: ld, p_xem: false }); await luu(); d.close(); flash('Đã bỏ thành nợ cũ và lưu.'); rerender(); }
        catch (e2) { loi(e2.message); }
      }
    }); });
    tinh();
  };
  const mvOf = (b) => (D.moves || []).find((x) => String(x.report_id) === b.dataset.r && x.mkey === b.dataset.k);
  $$('.ct-mved').forEach((b) => b.addEventListener('click', () => moveForm(mvOf(b), false)));
  $$('.ct-mvdel').forEach((b) => b.addEventListener('click', () => moveForm(mvOf(b), true)));
  $('#ct-add')?.addEventListener('click', () => entryForm({ kind: 'chi' }));
  $('#ct-add-thu')?.addEventListener('click', () => entryForm({ kind: 'thu' }));
  $$('.ct-addc').forEach((b) => b.addEventListener('click', () => entryForm({ kind: b.dataset.kind, category_id: Number(b.dataset.cat) || '' })));
  $$('.ct-xdel').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; const ld = window.prompt('Xoá khoản anh trả ngoài này? Ghi lý do:', 'Ghi nhầm'); if (ld === null) return; if (!ld.trim()) { showSaved('Ghi lý do xoá.', true); return; }
    b.disabled = true; try { await rpc('app_ext_entry_delete', { p_id: Number(b.dataset.id), p_reason: ld.trim() }); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
  $$('.ct-ed').forEach((b) => b.addEventListener('click', () => entryForm(D.entries.find((x) => x.id === Number(b.dataset.id)))));
  $$('.ct-del').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; const ld = window.prompt('Xóa khoản này? Ghi lý do:', 'Ghi nhầm'); if (ld === null) return; if (!ld.trim()) { showSaved('Ghi lý do xoá.', true); return; }   // tệp 254
    b.disabled = true; try { await rpc('app_fin_entry_delete', { p_id: Number(b.dataset.id), p_reason: ld.trim() }); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
  $('#ct-close')?.addEventListener('click', () => {
    if (!RT) return;
    const thieuSo = ['tm', 'ck'].filter((k) => RT[k].gap === null || RT[k].gap === undefined);
    if (thieuSo.length) { showSaved(RT.chot === undefined ? `Chưa nhập số rút thực tế ${thieuSo.map((k) => (k === 'tm' ? 'tiền mặt' : 'tài khoản')).join(' và ')} ở khung Tiền rút về (không có tiền để rút thì nhập 0).` : 'Quản lý chưa Chốt tiền tháng này — lệch quỹ cuối tháng chỉ chốt khi quản lý Chốt tiền.', true); $('#ct-s-rut')?.scrollIntoView({ block: 'start' }); return; }
    const lech = { tm: Number(RT.tm.gap), ck: Number(RT.ck.gap) }; const QL = RT.managers || [];
    const khoi = (k, ten) => { const gp = lech[k]; if (!gp) return '';
      return html`<div class="ct-cl" data-p="${k}"><div class="ct-pr"><strong>${ten}: ${gp > 0 ? 'thiếu' : 'thừa'} ${vnd(Math.abs(gp))}</strong></div>
        ${gp < 0 ? html`<div class="st-meta">Tiền thừa được ghi vào Thu khác của tháng.</div>` : html`<div class="pc-line" role="radiogroup" aria-label="Ai chịu"><label class="radio-pill"><input type="radio" name="cach-${k}" value="quan" checked> Quán chịu</label><label class="radio-pill"><input type="radio" name="cach-${k}" value="ql" ${QL.length ? '' : 'disabled'}> Quản lý chịu</label></div>
          <div class="ct-clq stack" style="gap:6px" hidden>${QL.map((m) => html`<label class="ct-rl"><span>${m.name}${m.cua_quan ? '' : ' (quản lý tổng)'}</span><input class="input money ct-clp" data-e="${m.employee_id}" inputmode="numeric" placeholder="0" autocomplete="off"></label>`)}
            <div class="st-meta">Trừ vào lương tháng ${month.slice(5)}/${month.slice(0, 4)} của người đó. Phần còn lại quán chịu: <b class="ct-clr">${vnd(gp)}</b></div></div>`}
        <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="reason-${k}" autocomplete="off" placeholder="${gp > 0 ? 'vd: mất tiền lẻ, đếm thiếu' : 'vd: khách không lấy tiền thừa'}"></label></div>`; };
    const d = dialog(html`<form class="stack ct-dlg" id="ct-chot" style="gap:12px"><h2 style="margin:0">Chốt ${D.branch_code} tháng ${month.slice(5)}/${month.slice(0, 4)}</h2>
      <div class="st-meta">Sau khi chốt, phiếu ca, đối soát, chi phí và sổ quỹ của tháng này bị khoá. Tháng sau bắt đầu từ 0.</div>
      ${lech.tm || lech.ck ? html`<div class="pc-sub">XỬ LÝ LỆCH QUỸ CUỐI THÁNG</div>${khoi('tm', 'Tiền mặt')}${khoi('ck', 'Tài khoản')}` : html`<div class="alert ok">Quỹ cuối tháng khớp, không có lệch.</div>`}
      <label class="field"><span>Ghi chú (không bắt buộc)</span><input class="input" name="note" autocomplete="off"></label>
      <div id="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Chốt tháng</button></div></form>`);
    bindMoneyInputs(d); const f = d.querySelector('form');
    const tinhLai = (box) => { const k = box.dataset.p; const ps = [...box.querySelectorAll('.ct-clp')].reduce((s, i) => s + parseMoney(i.value), 0); const r = box.querySelector('.ct-clr'); if (r) r.textContent = vnd(Math.max(lech[k] - ps, 0)); };
    f.addEventListener('change', (ev) => { if (/^cach-/.test(ev.target.name)) ev.target.closest('.ct-cl').querySelector('.ct-clq').hidden = ev.target.value !== 'ql'; });
    f.addEventListener('input', (ev) => { if (ev.target.classList.contains('ct-clp')) tinhLai(ev.target.closest('.ct-cl')); });
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
      const chon = {};
      d.querySelectorAll('.ct-cl').forEach((box) => { const k = box.dataset.p; chon[k] = { cach: box.querySelector(`input[name=cach-${k}]:checked`)?.value || 'quan', reason: f[`reason-${k}`].value,
        people: [...box.querySelectorAll('.ct-clp')].map((i) => ({ employee_id: Number(i.dataset.e), amount: parseMoney(i.value) })) }; });
      const g = goiLech(lech, chon); const err = d.querySelector('#ct-err');
      if (g.loi.length) { err.innerHTML = str(html`<div class="alert error">${g.loi.join(' ')}</div>`); return; }
      try { await rpc('app_fin_close', { p_branch: cn, p_month: month, p_note: f.note.value, p_lech: g.lech }); d.close(); flash('Đã chốt tháng.'); rerender(); }
      catch (e) { err.innerHTML = str(html`<div class="alert error">${e.message}</div>`); }
    }); });
  });
  $('#ct-reopen')?.addEventListener('click', async () => {
    const why = prompt('Mở lại tháng đã chốt để sửa. Lý do (bắt buộc):', '');
    if (why === null) return;
    const bt = $('#ct-reopen'); if (bt.disabled) return; bt.disabled = true;
    try { await rpc('app_fin_reopen', { p_branch: cn, p_month: month, p_reason: why }); flash('Đã mở lại tháng.'); rerender(); } catch (e) { bt.disabled = false; showSaved(e.message, true); }
  });
}

// tệp 242: ca dự kiến thiếu phiếu — ghi "Quán nghỉ" hoặc lý do
function mountRut(D, cn, month) {
  const RT = D.rut || null;
  $$('details[data-hm]').forEach((x) => x.addEventListener('toggle', () => { if (x.open) MO.add(x.dataset.hm); else MO.delete(x.dataset.hm); }));
  if (!RT) return;
  const tenP = (k) => (k === 'tm' ? 'tiền mặt' : 'chuyển về từ tài khoản');
  const CK_CA = `Tiền tài khoản rút sau ngày cuối tháng: làm phiếu “Chuyển tiền về quỹ” ở ca của ngày chuyển (đối soát ca › Tiền), chọn tiền tháng ${month.slice(5)}/${month.slice(0, 4)}. Ở đây chỉ nhập 0 khi không còn tiền để rút.`;
  const allSl = () => [...phieu(RT, 'tm'), ...phieu(RT, 'ck')];
  const luu = async (b, id, k, amt, note) => {
    if (b.disabled) return; b.disabled = true;
    try { await rpc('app_fund_withdraw_save', { p_id: id, p: { branch_id: cn, method: k === 'tm' ? 'tien_mat' : 'chuyen_khoan', kind: 'cuoi_thang', wdate: RT.date, amount: amt, note: note || '' } });
      flash(RT.can_close ? 'Đã lưu số rút.' : 'Đã lưu số rút — đã báo Chủ xác nhận.'); rerender(); }
    catch (e) { b.disabled = false; showSaved(e.message, true); }
  };
  $$('.ct-rsave').forEach((b) => b.addEventListener('click', async () => {   // thêm một phiếu rút (tệp 273: một tháng nhiều phiếu)
    const k = b.dataset.p; const raw = ($(`#ct-ri-${k}`)?.value || '').trim();
    if (!raw) { showSaved('Nhập số thực tế (không có tiền để rút thì nhập 0).', true); return; }
    if (k === 'ck' && ckChiSo0(RT) && parseMoney(raw) > 0) { showSaved(CK_CA, true); return; }
    await luu(b, null, k, parseMoney(raw), '');
  }));
  $$('.ct-red').forEach((b) => b.addEventListener('click', async () => {
    const sl = allSl().find((x) => String(x.id) === b.dataset.id); if (!sl) return;
    const v = window.prompt(`Sửa số tiền phiếu ${tenP(b.dataset.p)}:`, fmt(sl.amount)); if (v === null) return;
    if (!String(v).trim()) { showSaved('Nhập số tiền (không có tiền thì nhập 0).', true); return; }
    if (b.dataset.p === 'ck' && ckChiSo0(RT) && parseMoney(v) > Number(sl.amount || 0)) { showSaved(CK_CA, true); return; }
    await luu(b, sl.id, b.dataset.p, parseMoney(v), sl.note);
  }));
  $$('.ct-rdel').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; const ld = b.dataset.nhan ? window.prompt('Xoá phiếu rút ĐÃ NHẬN này? Số phải rút về của tháng đổi theo; người nhập phiếu sẽ được báo. Ghi lý do (bắt buộc):', '') : window.prompt('Xoá phiếu rút này? Ghi lý do:', 'Ghi nhầm');
    if (ld === null) return; if (!ld.trim()) { showSaved('Ghi lý do xoá.', true); return; }
    b.disabled = true; try { await rpc('app_fund_withdraw_delete', { p_id: Number(b.dataset.id), p_reason: ld.trim() }); flash('Đã xoá phiếu rút.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
  $$('.ct-rok').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.p; const sl = allSl().find((x) => String(x.id) === b.dataset.id); if (!sl || b.disabled) return;
    if (!window.confirm(`Xác nhận đã nhận ${fmt(sl.amount)}đ ${tenP(k)}?\nNhận rồi thì số này bị khoá.`)) return;
    b.disabled = true; try { await rpc('app_fund_withdraw_confirm', { p_id: sl.id }); flash('Đã nhận tiền — đã khoá.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
  $$('.ct-khook').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; b.disabled = true;
    try { await rpc('app_fin_kho_ok', { p_branch: cn, p_month: month, p_ok: b.dataset.ok === '1' }); flash(b.dataset.ok === '1' ? 'Đã xác nhận tiền nguyên liệu kho tổng.' : 'Đã bỏ xác nhận.'); rerender(); }
    catch (e) { b.disabled = false; showSaved(e.message, true); }
  }));
}

// tệp 274: Mở lại Chốt tiền (lý do bắt buộc; Chủ đã chốt tháng thì máy chủ chặn)
function mountTien(cn, month) {
  $$('details[data-vi]').forEach((x) => x.addEventListener('toggle', () => { if (x.open) VO.add(x.dataset.vi); else VO.delete(x.dataset.vi); }));
  // tệp 277: Quán chưa mở cả tháng — ghi "Quán nghỉ" cho mọi ca thiếu phiếu của tháng (lý do bắt buộc); Bỏ ghi cả tháng
  $('#ct-chuamo')?.addEventListener('click', async (ev) => {
    const b = ev.currentTarget; if (b.disabled) return;
    const ld = await hoiLyDo(`Ghi "Quán nghỉ" cho cả ${b.dataset.n} ca thiếu phiếu của ${monthLabel(month).toLowerCase()}.`, 'Quán chưa mở cả tháng: ghi lý do', 'vd: quán chưa khai trương'); if (!ld) return;
    if (b.disabled) return; b.disabled = true;
    try { const n = await rpc('app_fin_chua_mo_thang', { p_branch: cn, p_month: month, p_reason: ld, p_bo: false }); flash(`Đã ghi "Quán nghỉ" cho ${n} ca.`); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  });
  $('#ct-chuamo-bo')?.addEventListener('click', async (ev) => {
    const b = ev.currentTarget; if (b.disabled) return;
    if (!window.confirm(`Bỏ ghi "Quán chưa mở cả tháng" cho ${b.dataset.n} ca? Các ca đó lại thành ca thiếu phiếu.`)) return;
    b.disabled = true;
    try { const n = await rpc('app_fin_chua_mo_thang', { p_branch: cn, p_month: month, p_reason: null, p_bo: true }); flash(`Đã bỏ ghi ${n} ca.`); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  });
  $('#ct-tien-mo')?.addEventListener('click', async (ev) => {
    const b = ev.currentTarget; if (b.disabled) return;
    const why = window.prompt('Mở lại Chốt tiền để sửa tiền của tháng. Lý do (bắt buộc):', ''); if (why === null) return;
    if (!why.trim()) { showSaved('Ghi lý do mở lại Chốt tiền.', true); return; }
    b.disabled = true; try { await rpc('app_fin_tien_mo', { p_branch: cn, p_month: month, p_reason: why.trim() }); flash('Đã mở lại Chốt tiền.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
  });
}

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

export const STYLE = html`${NT_STYLE}<style>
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
  .ct-sec .kv { grid-template-columns: minmax(0, max-content) minmax(min-content, 1fr); }   /* 03/12 (a10b.8): cột số đủ rộng cho cả "28.350.000đ" — chữ đ không rơi dòng */
  .ct-sec .kv > div { min-width: 0; overflow-wrap: break-word; }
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
  .ct-hm > summary, .ct-dup > summary, details.ct-pr > summary { text-transform: none; letter-spacing: 0; font-size: inherit; color: inherit; }
  .ct-rbs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .ct-rb { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; min-width: 0; }
  .ct-rbh { background: var(--sage-bg); font-weight: 700; padding: 8px 12px; }
  .ct-rbb { padding: 6px 12px 10px; display: flex; flex-direction: column; }
  .ct-rl { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 6px 0; flex-wrap: wrap; min-width: 0; }
  .ct-rl b, .ct-pr b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ct-rl .ct-ri, .ct-rl .ct-clp { width: 150px; max-width: 100%; text-align: right; }
  .ct-rg { border-top: 1px dashed var(--line); }
  .ct-dup { border: 1px solid var(--warn-line); background: var(--warn-bg); border-radius: 10px; padding: 8px 12px; }
  .ct-xl { border-top: 1px dashed var(--line); padding-top: 8px; }
  .ct-prl { display: flex; flex-direction: column; }
  .ct-pr { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 6px 0; border-bottom: 1px dashed var(--line); min-width: 0; }
  details.ct-pr { display: block; } details.ct-pr > summary { display: flex; justify-content: space-between; gap: 10px; font-weight: 400; }
  .ct-prs { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: var(--ink-2); padding: 2px 0 4px 12px; flex-wrap: wrap; }
  .ct-prt { background: var(--sage-bg); border-radius: 8px; padding: 8px; font-weight: 700; border-bottom: 0; margin-top: 4px; }
  .ct-lq { border-radius: 10px; padding: 4px 12px 8px; border: 1px solid var(--line); }
  .ct-lq .ct-pr { border-bottom: 0; }
  .ct-lq.ok { background: var(--ok-bg, #ecfdf5); border-color: var(--ok-line); } .ct-lq.bad { background: var(--warn-bg); border-color: var(--warn-line); }
  .ct-ptw { overflow-x: auto; max-width: 100%; min-width: 0; }
  .ct-pt { min-width: 400px; display: flex; flex-direction: column; font-size: 13px; }
  .ct-ptr { display: grid; grid-template-columns: minmax(96px, 1.3fr) repeat(3, minmax(84px, 1fr)); gap: 6px; padding: 6px 4px; border-bottom: 1px dashed var(--line); align-items: baseline; }
  .ct-ptr > :not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } .ct-ptr > b { font-weight: 500; }
  .ct-pth { font-size: 12px; font-weight: 700; color: var(--ink-2); text-transform: uppercase; letter-spacing: .03em; border-bottom: 1px solid var(--line); }
  details.ct-ptd > summary { list-style: none; cursor: pointer; text-transform: none; letter-spacing: 0; font-size: inherit; color: inherit; font-weight: inherit; }
  details.ct-ptd > summary::-webkit-details-marker { display: none; } details.ct-ptd > summary > span:first-child::after { content: ' ›'; color: var(--ink-2); }
  .ct-pts { font-size: 13px; color: var(--ink-2); padding-left: 18px; border-bottom: 0; }
  .ct-ptp, .ct-ptt, .ct-ptp > b, .ct-ptt > b { font-weight: 700; } .ct-ptp { background: var(--sage-bg); border-radius: 8px; border-bottom: 0; margin: 4px 0; }
  .ct-ptc.thieu { background: #fdf0ee; color: #b91c1c; border-radius: 8px; }
  .ct-lq.cho, .ct-lq.bad { background: #fbe2df; border-color: #dc2626; color: #7f1d1d; } .ct-lq.ok { background: #d6ecce; border-color: #4f8a3c; }
  .ct-hml { display: flex; flex-direction: column; }
  .ct-hm { border-bottom: 1px dashed var(--line); min-width: 0; }
  .ct-hm > summary, .ct-hmt { display: grid; grid-template-columns: minmax(0, 1fr) auto 64px; column-gap: 10px; row-gap: 4px; align-items: center; padding: 9px 0; font-weight: 400; }
  .ct-hm > summary { list-style: none; } .ct-hm > summary::-webkit-details-marker { display: none; }
  .ct-hmn { min-width: 0; overflow-wrap: anywhere; } .ct-hm > summary .ct-hmn::before { content: '▸ '; color: var(--ink-2); } .ct-hm[open] > summary .ct-hmn::before { content: '▾ '; }
  .ct-hma { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } .ct-hmp { text-align: right; color: var(--ink-2); font-size: 13px; font-variant-numeric: tabular-nums; }
  .ct-hmb { grid-column: 1 / -1; height: 4px; border-radius: 4px; background: var(--line-soft, #eee); overflow: hidden; } .ct-hmb i { display: block; height: 100%; background: var(--primary); }
  .ct-hm.rong > summary .ct-hmn { color: var(--ink-2); } .ct-hm.rong .ct-hmb { display: none; }
  .ct-hmd { padding: 4px 0 12px 14px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .ct-hmt { font-weight: 700; border-top: 2px solid var(--line-strong); } .ct-hmt.ct-hmr { border-top: 0; background: var(--sage-bg); border-radius: 8px; padding: 9px 8px; }
  .ct-hmt.ct-lai b { color: var(--ok-ink); }
  .ct-tien { border-left: 5px solid var(--warn-line); } .ct-tien.done { border-left-color: var(--ok-line); }
  .ct-tien-ok { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; } .ct-tien-ok strong { color: var(--ok-ink); }
  .ct-dk { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; } .ct-dk li:not(.ct-vi) { display: flex; gap: 8px; align-items: flex-start; min-width: 0; overflow-wrap: anywhere; }
  .ct-dk li:not(.ct-vi) i { font-style: normal; width: 18px; flex: none; } .ct-dk li.ok:not(.ct-vi) i { color: var(--ok-ink); } .ct-dk li.todo:not(.ct-vi) { color: var(--off-ink, #8a2a22); } .ct-dk li:not(.ct-vi) > span { min-width: 0; }
  .ct-tien-btn { align-self: flex-start; }
  /* tệp 277: danh sách việc Chốt tiền theo mẫu */
  .ct-vh { display: flex; flex-direction: column; gap: 6px; min-width: 0; } .ct-vh h2 { margin: 0; }
  .ct-track { height: 10px; border-radius: 10px; background: var(--line-soft, #eee); border: 1px solid var(--line); overflow: hidden; } .ct-track i { display: block; height: 100%; background: var(--ok-line); }
  .ct-due { font-size: 13px; background: var(--warn-bg); color: var(--warn-ink, #9a3412); border-radius: 10px; padding: 7px 10px; } .ct-due.qua { background: var(--off-bg, #fbe2df); color: var(--off-ink, #8a2a22); }
  .ct-vg { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; min-width: 0; }
  .ct-vgh { display: flex; align-items: center; gap: 8px; padding: 10px 12px 4px; } .ct-vgh h3 { margin: 0; font-size: 15px; } .ct-vgh .pill { margin-left: auto; }
  .ct-vgn { padding: 0 12px 6px; font-size: 12px; }
  .ct-vul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 0; }
  .ct-tien .ct-vi { display: block; border-top: 1px solid var(--line); min-width: 0; }
  .ct-vi > details > summary { list-style: none; display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; min-height: 48px; cursor: pointer; text-transform: none; letter-spacing: 0; font-size: inherit; color: inherit; font-weight: 400; }
  .ct-vi > details > summary::-webkit-details-marker { display: none; }
  .ct-ic { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-weight: 700; font-size: 13px; }
  .ct-vi.ok .ct-ic { background: var(--ok-bg, #d6ecce); color: var(--ok-ink); } .ct-vi.todo .ct-ic { background: var(--warn-bg); color: var(--warn-ink, #9a3412); }
  .ct-vi.cho .ct-ic { background: var(--info-bg, #e3eaf1); color: var(--info-ink, #2d4a66); } .ct-vi.nhac .ct-ic { background: var(--sage-bg); color: var(--ink-2); border: 1px dashed var(--line-strong); }
  .ct-vt { flex: 1; min-width: 0; overflow-wrap: anywhere; } .ct-vt b { display: block; font-weight: 600; } .ct-vt small { display: block; color: var(--ink-2); font-size: 13px; }
  .ct-vi.todo .ct-vt small { color: var(--off-ink, #8a2a22); }
  .ct-va { color: var(--ink-2); padding-top: 4px; transition: transform .2s; } .ct-vi > details[open] .ct-va { transform: rotate(90deg); }
  .ct-vd { padding: 0 12px 12px 50px; font-size: 13px; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; min-width: 0; }
  .ct-vd > * { max-width: 100%; } .ct-vl { display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  /* 07/12/2026: xếp theo màu — đỏ cần xử lý · vàng chờ kế toán / Chủ · xanh đã xong */
  .ct-dem { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .ct-dem > div { border-radius: 14px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; min-width: 0; border: 1px solid; overflow-wrap: anywhere; }
  .ct-dem b { font-size: 24px; line-height: 1.1; font-variant-numeric: tabular-nums; } .ct-dem span { font-weight: 600; font-size: 13px; } .ct-dem small { font-size: 12px; }
  .ct-dem-do { background: #fbe2df; border-color: #f5c2bc; color: #7f1d1d; } .ct-dem-vang { background: #fef3c7; border-color: #fcd98a; color: #78350f; } .ct-dem-xanh { background: #d6ecce; border-color: #b9d9ab; color: #24502a; }
  .ct-vh3 { margin: 6px 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: .04em; } .ct-vh3[data-m=do] { color: #b91c1c; } .ct-vh3[data-m=vang] { color: #92400e; }
  .ct-vdo, .ct-vvang { gap: 6px; }
  .ct-tien .ct-vdo > .ct-vi { background: #fdf0ee; border: 1px solid #f5c2bc; border-radius: 12px; }
  .ct-vdo .ct-vi .ct-ic { background: #dc2626; color: #fff; border: 0; } .ct-vdo .ct-vt small { color: #7f1d1d; }
  .ct-vdo .ct-go-btn { background: #dc2626; border-color: #dc2626; color: #fff; }
  .ct-tien .ct-vvang > .ct-vi { background: #fffbeb; border: 1px solid #fcd98a; border-radius: 12px; } .ct-vvang .ct-vi .ct-ic { background: #fef3c7; color: #78350f; border: 0; }
  .ct-vxong, .ct-vtc { background: #f1f8ee; border: 1px solid #cfe5c4; border-radius: 12px; min-width: 0; }
  .ct-vxong > summary, .ct-vtc > summary { padding: 10px 12px; color: #24502a; font-weight: 600; cursor: pointer; text-transform: none; letter-spacing: 0; font-size: 14px; }
  .ct-vtc { padding-bottom: 4px; } .ct-vtc[open] { padding: 0 8px 8px; }
  .ct-chan { display: inline-block; font-size: 11px; font-weight: 600; color: #b91c1c; background: #fde8e5; border-radius: 999px; padding: 1px 8px; vertical-align: 1px; white-space: nowrap; }
  .ct-mi.vang .ct-chan { color: #92400e; background: #fef3c7; }
  .ct-miss.ct-miss-in { border: 1px solid #f5c2bc; background: #fdf0ee; border-radius: 12px; padding: 10px 12px; }
  .ct-miss.ct-miss-in h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .04em; color: #b91c1c; }
  .ct-miss.ct-miss-in.ok { background: #f1f8ee; border-color: #cfe5c4; } .ct-miss.ct-miss-in.ok h2 { color: #24502a; text-transform: none; letter-spacing: 0; font-size: 14px; }
  .ct-vd .ct-tp { display: flex; flex-direction: column; gap: 6px; }
  .ct-tien #ct-tg { box-shadow: none; border: 1px solid var(--line); padding: 8px 12px; }
  .ct-ov tr.ct-r-do > * { background: #fdf0ee; } .ct-ov tr.ct-r-vang > * { background: #fffbeb; } .ct-ov tr.ct-r-xanh > * { background: #f1f8ee; }
  .ct-ovl.do > a b { color: #b91c1c; } .ct-ovl.vang > a b { color: #92400e; } .ct-ovl.xanh > a b { color: #24502a; }
  .ct-o2s { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .ct-o2 { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; min-width: 0; overflow-wrap: anywhere; }
  .ct-o2h { font-weight: 700; } .ct-o2 .toolbar { flex-wrap: wrap; }
  .ct-o2[data-m=do] { background: #fdf0ee; border-color: #f5c2bc; } .ct-o2[data-m=do] .ct-o2h { color: #b91c1c; }
  .ct-o2[data-m=vang] { background: #fffbeb; border-color: #fcd98a; } .ct-o2[data-m=vang] .ct-o2h { color: #92400e; }
  .ct-o2[data-m=xanh] { background: #f1f8ee; border-color: #b9d9ab; } .ct-o2[data-m=xanh] .ct-o2h, .ct-o2t { color: #24502a; }
  .ct-tien-n { color: #24502a; font-size: 13px; }
  .ct-status.done { background: #d6ecce; }
  @media (max-width: 600px) { .ct-o2s { grid-template-columns: 1fr; } .ct-pt { min-width: 0; font-size: 12px; } .ct-ptr { grid-template-columns: minmax(52px, .7fr) repeat(3, minmax(0, 1fr)); gap: 6px; padding: 6px 0; } .ct-ptr > :not(:first-child) { font-size: 11px; letter-spacing: -.2px; } .ct-pth { font-size: 10px; letter-spacing: 0; } }
  .ct-mk { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 10px; font-size: 13px; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
  .ct-mk::before { content: ''; flex: none; width: 10px; height: 10px; border-radius: 50%; }
  .ct-mk[data-m=do] { background: #fbe2df; color: #7f1d1d; } .ct-mk[data-m=do]::before { background: #dc2626; }
  .ct-mk[data-m=vang] { background: #fef3c7; color: #78350f; } .ct-mk[data-m=vang]::before { background: #f59e0b; }
  .ct-mk[data-m=xanh] { background: #d6ecce; color: #24502a; } .ct-mk[data-m=xanh]::before { background: #4f8a3c; }
  .ct-mk[data-m=xam] { background: #efe9e1; color: #5c4d42; } .ct-mk[data-m=xam]::before { background: #a8988a; }
  .ct-sec:has(> .ct-mk[data-m=do]) { border-left: 5px solid #dc2626; } .ct-sec:has(> .ct-mk[data-m=vang]) { border-left: 5px solid #f59e0b; } .ct-sec:has(> .ct-mk[data-m=xanh]) { border-left: 5px solid #4f8a3c; }
  .ct-alert-do { background: #fbe2df; border-color: #f5c2bc; color: #7f1d1d; }
  .ct-rcon b { color: #b91c1c; } .ct-rhint { display: block; font-size: 12.5px; color: #92400e; background: #fffbeb; border-radius: 8px; padding: 6px 8px; margin: 4px 0; }
  .ct-nhtt { color: #92400e; background: #fffbeb; border-radius: 8px; padding: 6px 8px; margin-bottom: 4px; }
  .ct-rb.thieu { outline: 2px solid #dc2626; outline-offset: -2px; } .ct-rs.cho { background: #fffbeb; border-radius: 8px; }
  .ct-hm.todo { background: #fdf0ee; } .ct-hm.todo > summary .ct-hmn { color: #7f1d1d; } .ct-hm.cho { background: #fffbeb; } .ct-hm.ok { background: #f1f8ee; }
  .ct-hm.thieu .ct-hmn, .ct-hm.thieu .ct-hma .st-meta { color: #b91c1c; }
  .ct-ng.do { background: #fdf0ee; } .ct-ng.do .ct-ngd { color: #b91c1c; font-weight: 600; }
  #ct-can-list .ct-row { background: #fdf0ee; border-radius: 8px; }
  #ct-s-kn .ct-no.con { background: #fdf0ee; border-radius: 8px; } .ct-kn-xong { background: #f1f8ee; }
  @media (max-width: 600px) { .ct-dem { gap: 6px; } .ct-dem > div { padding: 8px 10px; } .ct-dem b { font-size: 20px; } }
  .ct-when { color: var(--ink-2); }
  .ct-cm { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .ct-vf { display: flex; flex-direction: column; gap: 6px; }
  @media (max-width: 760px) { .ct-vd { padding-left: 12px; } }
  @media (prefers-reduced-motion: reduce) { .ct-va { transition: none; } }
  .ct-rs .grow { flex: 1 1 180px; min-width: 0; }
  .ct-cl { border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; display: flex; flex-direction: column; gap: 8px; } .ct-cl .ct-pr { border-bottom: 0; padding: 0; }
  [hidden].ct-clq { display: none !important; }
  @media (max-width: 900px) { .ct-grid, .ct-cats { grid-template-columns: minmax(0, 1fr); } .ct-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 760px) { .ct-k b { font-size: 17px; } .ct-row select { width: 100%; } }

  /* tệp 282: Chốt tháng một trang */
  .ct-lk{background:none;border:0;padding:0;font:inherit;color:var(--pri,#0b6bcb);text-decoration:underline;cursor:pointer}
  .ct-ngt{display:flex;flex-direction:column;border:1px solid var(--line,#e5e7eb);border-radius:10px;overflow:hidden}
  .ct-ngh,.ct-ng>summary{display:grid;grid-template-columns:minmax(56px,1fr) repeat(3,minmax(0,1.3fr));gap:8px;align-items:center;padding:8px 10px}
  .ct-ngh{background:var(--bg2,#f6f7f9);font-weight:600;font-size:.85rem}.ct-ngf{border-top:1px solid var(--line,#e5e7eb)}
  .ct-ng{border-top:1px solid var(--line,#e5e7eb)}.ct-ng>summary{cursor:pointer;list-style:none}.ct-ng>summary::-webkit-details-marker{display:none}
  .ct-ngs{text-align:right;font-variant-numeric:tabular-nums;min-width:0;white-space:nowrap;text-transform:none;letter-spacing:0}.ct-ngd{font-weight:600}
  .ct-ng>summary{text-transform:none;letter-spacing:0;font-weight:400}.ct-ng>summary b{font-weight:700}
  .ct-ngx{padding:4px 10px 10px;background:var(--bg2,#f6f7f9)}
  .ct-ct{margin:12px 0}.ct-ct>summary{cursor:pointer;padding:10px 12px;font-weight:600}
  .ct-no .pill{vertical-align:middle}.ct-no.quan_chiu,.ct-no.tru_luong,.ct-no.da_thu{opacity:.85}
  #ct-vf{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border-top:1px solid var(--line,#e5e7eb);padding-top:12px}
  @media (max-width:520px){.ct-ngh,.ct-ng>summary{grid-template-columns:44px repeat(3,minmax(0,1fr));gap:4px;padding:8px 6px;font-size:.78rem}}
</style>`;
