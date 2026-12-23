// Khung "Ai còn nợ" ở tab Tổng của Sổ thu chi (anh Tiến 04/12/2026: gộp tab Nợ + trang Công nợ vào Sổ thu chi).
// Chuyển gần nguyên trang Công nợ (bước 95, mẫu 28/11): cùng dữ liệu app_cn_book, cùng hộp Ghi nợ / Trừ lương / Sửa số / Thu một lần / Sửa người nợ,
// cùng cờ quyền can_edit / can_fix / can_tl / can_unthu của máy chủ. Khác (thiết kế 04/12 §5.2):
//  * mỗi khoản một nút "Thu nợ" = app_stc_collect (đường của tab Nợ cũ và Chốt tháng); người chưa được giao quán ở Bảng phân công (Sổ thu chi từ chối)
//    thì nút này đi đường của Công nợ cũ (app_cn_collect_many một khoản) — không ai thêm, không ai mất quyền;
//  * Quán chịu (chỉ Chủ): app_cn_quan_chiu / _huy như khung Khách nợ của Chốt tháng;
//  * dòng số tháng của tab Nợ cũ (Cho nợ · Đã thu nợ — từ sổ tháng) và từng khoản Cho nợ / Trả theo ca ở trang một người;
//  * vẽ lại bằng reload() của Sổ thu chi (giữ chỗ đang xem), đường dẫn qua link() (Sổ thu chi › tab Tổng, xem=no).
import { rpc } from './sb.js?v=2026.12.23.15';
import { bindMoneyInputs, dmy, fmt, noKind, parseMoney, vnd } from './tien.js?v=2026.12.23.15';
import { $, $$, dialog, flash, html, str } from './ui.js?v=2026.12.23.15';
import { bindPeopleSelect, loadPeople, peopleSelect } from './nguoi_no_chon.js?v=2026.12.23.15';
import { DEBT_GRP, DEBT_GRP_SHORT, DEBT_GRPS } from './ca_chung.js?v=2026.12.23.15';
import { khoaNut } from './hoi_trung.js?v=2026.12.23.15';
import { khoaTlMinh } from './khoa_minh.js?v=2026.12.23.15';
import { NT_STYLE, dongDuoi, noiChu } from './noi_tien.js?v=2026.12.23.15';
import { noKey, noTheoNguoi } from './so_thu_chi_tinh.js?v=2026.12.23.15';

export const GRP = DEBT_GRP; export const GRP_SHORT = DEBT_GRP_SHORT;
const GRP_HELP = { khach: 'gộp một dòng "Khách", mỗi khoản có ghi chú (khách / bàn…) — phiếu chốt ca nhắc thu', kho: 'chỉ quản lý thu',
  chu: 'nợ của Chủ — chỉ quản lý thu, không nhắc ở phiếu chốt ca', khac: 'người nhà, người quen… — chỉ quản lý thu' };
const PAY = { tien_mat: 'TM', chuyen_khoan: 'CK', gia_dinh: 'chuyển gia đình' };
const LATE = 7;
const days = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
export const dispName = (r) => `${(r.kind === 'bill' || !r.kind) && !r.by_ql && /^\s*\d+\s*$/.test(r.name || '') ? 'Bàn ' : ''}${(r.name || '').trim()}`;
export const keyOf = (r) => (r.grp === 'khach' ? 'khach|khách' : `${r.grp}|${dispName(r).toLowerCase()}`);   // chặng 6.4: nợ khách gộp một dòng
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();   // tìm không dấu cũng được (như ô tìm của tab Nợ cũ)

function people(rows, today) {
  const M = new Map();
  rows.forEach((r) => { const k = keyOf(r); if (!M.has(k)) M.set(k, { key: k, grp: r.grp, name: r.grp === 'khach' ? 'Khách' : dispName(r), phone: null, rows: [] }); const p = M.get(k); p.rows.push(r); if (r.phone && r.grp !== 'khach') p.phone = r.phone; });
  return [...M.values()].map((p) => {
    const open = p.rows.filter((r) => !r.closed);
    return { ...p, open, owe: open.reduce((t, r) => t + Number(r.amount), 0), oldest: open.length ? Math.max(...open.map((r) => days(r.date, today))) : 0 };
  });
}

// tệp 311 (Mở ca đợt 2): B.mo = app_cn_mo_info — ca đang chịu, lần tích lúc mở ca, đề nghị Quán chịu đang chờ / bị từ chối
const moMap = (B) => new Map(((B && B.mo && B.mo.ds) || []).map((x) => [Number(x.id), x]));
function moDong(m) {
  if (!m) return '';
  return html`${m.khong ? html` <span class="cn-mo khong">Không thấy khách</span>` : ''}${m.chiu_khac || (m.nhan || []).length ? html` <span class="cn-mo">Ca đang chịu: ${m.chiu}</span>` : ''}${(m.nhan || []).length ? html`<small class="cn-mon">Lúc mở ca: ${m.nhan.map((n) => `${n.ca} ${n.kind === 'ngoi' ? 'khách còn ngồi' : 'không thấy khách'}`).join(' · ')}</small>` : ''}${m.qc ? html`<small class="cn-mo cho">Chờ Chủ duyệt Quán chịu${m.qc.category ? ` · ${m.qc.category}` : ''} · ${m.qc.reason} · ${m.qc.by} đề nghị</small>` : m.tu_choi ? html`<small class="cn-mo tc">Chủ từ chối Quán chịu: ${m.tu_choi.note}</small>` : ''}`;
}
function moHop(khong, cho, sumOf) {
  return html`${khong.length ? html`<button type="button" class="cn-latebox cn-khongbox" aria-pressed="false">Không thấy khách lúc mở ca: <b>${khong.length} khoản · ${fmt(sumOf(khong))}</b> <span class="cn-kbt">— bấm để chỉ xem các khoản này</span></button>` : ''}${cho.length ? html`<div class="cn-latebox cn-chobox"><b>${cho.length} đề nghị Quán chịu</b> chờ Chủ duyệt</div>` : ''}`;
}

// o = { p, g, qua, isChu, link(over) } — link({ p, g, qua }) trả đường dẫn Sổ thu chi › tab Tổng › khung này
export function noKhoi(B, D, o) {
  if (!B) return html`<section class="card stack stc-nokhoi" id="stc-no"><div class="stc-ch"><h2>Ai còn nợ</h2></div><div class="alert warn">Không xem được công nợ quán này.</div></section>`;
  const today = B.today; const month = String(today).slice(0, 7); const ed = !!B.can_edit;
  const M = moMap(B), laChu = !!(B.mo && B.mo.chu), mo = (r) => (r.closed ? null : M.get(Number(r.id)) || null), cho = (r) => !!mo(r)?.qc;
  const moTxt = (r) => moDong(mo(r));
  // 04/12: số theo sổ (Cho nợ / Đã thu nợ) là của tháng đang xem; số của Công nợ (Đã thu, Đã trả) là tháng hiện tại → xem tháng khác thì ghi rõ từng tháng
  const mL = (m) => `tháng ${String(m).slice(5, 7)}/${String(m).slice(0, 4)}`; const same = !o.month || o.month === month;
  const viewL = same ? 'tháng này' : mL(o.month), nowL = same ? 'tháng này' : `${mL(month)} (tháng hiện tại)`;
  const P = people(B.rows, today);
  const late = (r) => r.grp === 'khach' && !r.closed && days(r.date, today) > LATE;
  const fromTxt = (r) => (r.report_id ? `ca ${r.shift || ''}` : r.mv_report ? `từ thu chi ca ${r.mv_ca || ''}` : r.gap_report ? `ghi ở đối soát ca ${r.gap_ca || ''}` : 'QL ghi');
  const paidTxt = (r) => (r.thu_noi ? noiChu(r, { thu: true }) : paidOld(r));   // tệp 287: Trả Ca … / Ngoài ca … · ai thu · giờ · loại tiền
  const paidOld = (r) => `${dmy(r.paid_date).slice(0, 5)}${r.paid_report ? ` ca ${r.paid_shift || ''}` : ' · quản lý thu'} · ${({ tien_mat: 'tiền mặt', chuyen_khoan: 'chuyển khoản' })[r.paid_kind] || PAY[r.paid_kind] || ''}`;
  const tlTxt = (r) => html`<span class="cn-tl"><b>Khách không trả — đã trừ lương</b>${(r.tl || []).length ? `: ${r.tl.map((t) => `${t.name} ${fmt(t.amount)}`).join(', ')}` : ''}. Khách trả thì đưa nhân viên, không cho vào két.</span>`;
  const qcTxt = () => html`<span class="cn-tl"><b>Quán chịu</b> — tính vào chi phí của tháng.</span>`;
  const tlHuy = (r) => (r.paid_kind === 'tru_luong' && ed && !(r.tl || []).some((t) => khoaTlMinh(t.employee_id)) ? html` <button type="button" class="btn sm secondary cn-tlhuy" data-id="${r.id}">Huỷ trừ lương</button>` : '');
  const qcHuy = (r) => (r.paid_kind === 'quan_chiu' && o.isChu ? html` <button type="button" class="btn sm secondary danger cn-qchuy" data-id="${r.id}">Huỷ Quán chịu</button>` : '');
  const thuBtn = (r, cls = 'btn sm') => (!r.closed && ed && !cho(r) ? html`<button type="button" class="${cls} cn-thuno" data-id="${r.id}">Thu nợ</button>` : '');
  // tệp 311: đang chờ Chủ duyệt Quán chịu thì ẩn Thu nợ / Trừ lương / Quán chịu (máy chủ cũng chặn); QL đề nghị, Chủ Duyệt / Từ chối, người đề nghị Rút
  const qcBtn = (r) => { const m = mo(r); if (!m) return '';
    if (m.qc) return html`${laChu ? html` <button type="button" class="btn sm cn-qcduyet" data-id="${r.id}">Duyệt / Từ chối</button>` : ''}${m.qc.mine ? html` <button type="button" class="btn sm secondary cn-qcrut" data-id="${r.id}">Rút đề nghị</button>` : ''}`;
    return !laChu && ed && m.can_dn ? html` <button type="button" class="btn sm secondary cn-qcdn" data-id="${r.id}">Đề nghị Quán chịu</button>` : ''; };
  const moBtn = (r) => html`${cho(r) ? qcBtn(r) : moBtn0(r)}`;
  const moBtn0 = (r) => html`${!r.closed && ed && r.grp === 'khach' && r.can_tl ? html` <button type="button" class="btn sm secondary cn-tlb" data-id="${r.id}">Trừ lương</button>` : ''}${!r.closed && ed && r.grp === 'khach' && o.isChu ? html` <button type="button" class="btn sm secondary cn-qc" data-id="${r.id}">Quán chịu</button>` : ''}${!r.closed && ed && r.can_fix ? html` <button type="button" class="btn sm secondary cn-fix" data-id="${r.id}">Sửa số / Xoá</button>` : ''}${qcBtn(r)}`;
  const doneTxt = (r) => (r.paid_kind === 'tru_luong' ? tlTxt(r) : r.paid_kind === 'quan_chiu' ? qcTxt() : r.paid_kind === 'bu_tru' ? html`<span class="cn-tl"><b>Bù trừ Quỹ kho</b> — kho trừ vào tiền LHP còn nợ kho, không có tiền vào quán.</span>` : html`<span class="cn-ok">Trả <b>${paidTxt(r)}</b> ✓</span>`);
  const line = (r) => html`<div class="cn-l ${r.closed ? 'done' : ''}" data-s="${fold(dispName(r) + ' ' + (r.phone || ''))}">
      <div class="cn-l1"><span>${r.grp === 'khach' ? html`<b class="cn-who">${dispName(r)}</b> · ` : ''}Nợ <b>${dmy(r.date).slice(0, 5)}</b> · ${r.noi ? '' : html`${r.report_id ? html`<a href="#/ca/doi-soat?id=${r.report_id}">${fromTxt(r)}</a>` : fromTxt(r)} · `}${noKind(r.kind)}${r.split && !r.closed ? ' (phần còn lại)' : ''}</span><b class="cn-amt">${fmt(r.amount)}</b></div>${dongDuoi(r, { meta: false })}
      <div class="cn-l2">→ ${r.closed ? doneTxt(r) : html`<span class="${late(r) ? 'cn-late' : ''}">chưa trả · ${days(r.date, today) ? `${days(r.date, today)} ngày` : 'hôm nay'}${late(r) ? ' ⚠' : ''}</span>`}
        ${r.note ? html`<span class="st-meta"> · ${r.note}</span>` : ''}${moTxt(r)}${r.closed && r.paid_note && !['Đã thu', 'Quản lý thu'].includes(r.paid_note) ? html`<span class="st-meta"> · ${r.paid_note}</span>` : ''}
        ${r.closed && r.can_unthu && ed ? html` <button type="button" class="btn sm secondary cn-unthu" data-id="${r.id}">Bỏ đã thu</button>` : ''}${thuBtn(r)}${r.grp === 'khach' && !r.closed && ed ? html` <button type="button" class="btn sm secondary cn-edit1" data-id="${r.id}">Sửa / đổi nhóm</button>` : ''}${moBtn(r)}${tlHuy(r)}${qcHuy(r)}</div></div>`;
  const R = D && !D.ext ? noTheoNguoi(D.items, D.open_debts) : null;   // dòng số tháng của tab Nợ cũ (sổ tháng — ca đã Hoàn thành đối soát)
  const head = html`<div class="stc-ch"><h2>Ai còn nợ <small>khách · kho tổng · Chủ · người nhà / quen — thu nợ, trừ lương, quán chịu ngay tại đây</small></h2>
      <span class="stc-tools">${ed ? html`<button type="button" class="btn sm cn-new" data-g="khach">+ Ghi nợ</button>` : ''}${D && !D.ext ? html`<button type="button" class="btn sm secondary" data-people="1">👥 Người nợ</button>` : ''}</span></div>`;

  // ---------- trang một người (trong khung)
  if (o.p) {
    const p = P.find((x) => x.key === o.p);
    const backA = html`<a class="cn-back" href="${o.link({ p: '' })}">‹ Tất cả người nợ</a>`;
    if (!p) return html`<section class="stack cn-wrap" id="stc-no">${head}<div class="card cn-one">${backA}<h3>Không còn người nợ này</h3></div></section>`;
    const paid = p.rows.filter((r) => r.closed).sort((a, b) => String(b.paid_date).localeCompare(String(a.paid_date)) || b.id - a.id);
    const g = R && p.grp !== 'khach' ? R.list.find((x) => !x.none && noKey(x.who) === noKey(p.name)) : null;
    const caName = (id) => { const c = (D?.cas || []).find((x) => x.id === id); return c ? 'Ca ' + c.shift : 'Ngoài ca'; };
    const kRow = (x) => { const cho = x.kind === 'cho';
      return html`<div class="stc-si stc-nk"><span><span class="stc-dtag ${cho ? 'd-cho' : 'd-tra'}">${cho ? 'Cho nợ' : 'Trả'}</span> ${x.noi ? dongDuoi(x) : html`${dm(x.date)} · ${caName(x.ca_id)} · ${x.pm === 'ck' ? 'chuyển khoản' : 'tiền mặt'}${x.meta ? html`<br><span class="st-meta">${x.meta}</span>` : ''}`}</span><b class="stc-amt ${cho ? 'chi' : 'thu'}">${cho ? '−' : '+'}${fmt(x.amount)}</b></div>`; };
    return html`<section class="stack cn-wrap" id="stc-no">${head}
      <div class="card stack cn-one" data-key="${p.key}">${backA}
        <h3 class="cn-pname">${p.name} <small class="st-meta">${GRP_SHORT[p.grp]}${p.phone ? ` · ${p.phone}` : ''}</small></h3>
        <div class="cn-big">Còn nợ <b>${vnd(p.owe)}</b></div>
        ${p.open.length ? html`<div class="st-meta">${p.open.length} khoản · ${p.oldest ? `lâu nhất ${p.oldest} ngày` : 'ghi hôm nay'}${p.grp === 'khach' && p.oldest > LATE ? ' ⚠' : ''}</div>` : html`<div class="cn-ok">✓ Đã trả hết</div>`}
        ${ed && p.grp === 'khach' ? html`<div class="cn-btns"><button type="button" class="btn sm secondary cn-more">+ Ghi nợ khách</button></div><div class="st-meta">Khách trả khoản nào thì bấm <b>Thu nợ</b> ở đúng khoản đó.</div>` : ''}
        ${ed && p.grp !== 'khach' ? html`<div class="cn-btns">${p.open.length ? html`<button type="button" class="btn sm cn-thumany">Thu một lần nhiều khoản</button>` : ''}<button type="button" class="btn sm secondary cn-more">+ Ghi thêm nợ</button><button type="button" class="btn sm secondary cn-editp">Sửa tên / SĐT / nhóm</button></div>` : ''}</div>
      <div class="card stack"><h3>Còn nợ (${p.open.length})</h3>${p.open.length ? p.open.map(line) : html`<div class="st-meta">Không còn khoản nào.</div>`}</div>
      ${g && g.ks.length ? html`<div class="card stack"><h3>Cho nợ / Trả trong tháng <small class="st-meta">theo ca · Cho nợ ${fmt(g.cho)} · Đã trả ${fmt(g.tra)}</small></h3>${g.ks.map(kRow)}</div>` : ''}
      <div class="card stack"><h3>Đã trả (${paid.length})</h3>${paid.length ? paid.map(line) : html`<div class="st-meta">Chưa có lần trả nào (180 ngày gần đây).</div>`}</div></section>`;
  }

  // ---------- danh sách (mẫu trang Công nợ 28/11)
  const onlyLate = o.qua === '1';
  const gOn = DEBT_GRPS.includes(o.g) ? o.g : '';
  const sumOf = (rs) => rs.reduce((t, r) => t + Number(r.amount || 0), 0);
  const gSum = (g) => P.filter((p) => p.grp === g).reduce((t, p) => t + p.owe, 0);
  const inMonth = (r) => r.closed && String(r.paid_date).slice(0, 7) === month;
  const total = P.reduce((t, p) => t + p.owe, 0); const nOpen = B.rows.filter((r) => !r.closed).length;
  const lateRows = B.rows.filter(late); const paidM = B.rows.filter(inMonth);
  const CHIP = { khach: 'Khách', kho: 'Kho tổng', chu: 'Chủ', khac: 'Người nhà / quen' };
  const TITLE = { khach: 'Nợ khách hàng', kho: 'Nợ kho tổng', chu: 'Nợ của Chủ', khac: 'Người nhà / người quen' };
  const ADD = { khach: '+ Ghi nợ khách', kho: '+ Kho tổng nợ', chu: '+ Ghi nợ', khac: '+ Thêm người nợ' };
  const nameOf = (r) => dispName(r) || 'Khách';
  const chip = (g) => html`<a class="cn-k ${gOn === g ? 'on' : ''} ${gSum(g) ? '' : 'zero'}" href="${o.link({ g: gOn === g ? '' : g, qua: o.qua })}"><span class="k">${CHIP[g]}</span> <b>${fmt(gSum(g))}</b></a>`;
  const khRow = (r) => { const n = days(r.date, today);
    return html`<div class="cn-r" data-s="${fold(nameOf(r) + ' ' + (r.phone || ''))}" data-khong="${mo(r)?.khong ? '1' : ''}">
      <div class="who"><b>${nameOf(r)}</b><small>Nợ ${dmy(r.date).slice(0, 5)} · ${r.noi ? '' : html`${r.report_id ? html`<a href="#/ca/doi-soat?id=${r.report_id}">${fromTxt(r)}</a>` : fromTxt(r)} · `}${noKind(r.kind)}${r.split ? ' (phần còn lại)' : ''} · <span class="${late(r) ? 'cn-late' : ''}">${n ? `${n} ngày` : 'hôm nay'}${late(r) ? ' ⚠' : ''}</span></small>${dongDuoi(r, { meta: false })}${moTxt(r)}</div>
      <b class="cn-amt">${fmt(r.amount)}</b>${thuBtn(r)}${(ed && (r.can_tl || r.can_fix || o.isChu)) || mo(r) ? html`<div class="cn-more">${moBtn(r)}</div>` : ''}</div>`; };
  const pRow = (p) => html`<div class="cn-p" data-s="${fold(p.name + ' ' + (p.phone || ''))}"><a class="cn-ph cn-r" href="${o.link({ p: p.key })}">
      <span class="who"><b>${p.name}</b>${p.phone ? html` <span class="st-meta">${p.phone}</span>` : ''}${p.grp === 'kho' ? html` <span class="pill ok">✓ không nhắc</span>` : ''}<small>${p.open.length} khoản · ${p.oldest ? `lâu nhất ${p.oldest} ngày` : 'ghi hôm nay'}</small></span>
      <b class="cn-amt">${fmt(p.owe)}</b><span class="go">›</span></a></div>`;
  const paidRow = (r) => html`<div class="cn-r paid" data-s="${fold(nameOf(r) + ' ' + (r.phone || ''))}">
      <div class="who"><span>${nameOf(r)}</span> <span class="st-meta">· nợ ${dmy(r.date).slice(0, 5)}</span>${r.paid_kind === 'tru_luong' ? html`<small>${tlTxt(r)}</small>` : r.paid_kind === 'quan_chiu' ? html`<small>${qcTxt()}</small>` : r.paid_kind === 'bu_tru' ? html`<small class="cn-tl"><b>Bù trừ Quỹ kho</b> — không có tiền vào quán</small>` : html`<small class="cn-ok">✓ Trả ${paidTxt(r)}</small>`}</div>
      <span class="cn-amt">${fmt(r.amount)}</span>${tlHuy(r)}${qcHuy(r)}${r.can_unthu && ed ? html`<button type="button" class="btn sm secondary cn-unthu" data-id="${r.id}">Bỏ đã thu</button>` : ''}</div>`;
  const group = (g) => {
    const rows = B.rows.filter((r) => r.grp === g);
    const open = g === 'khach' ? rows.filter((r) => !r.closed && (!onlyLate || late(r))).sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.id - b.id) : [];
    const ps = g === 'khach' ? [] : P.filter((p) => p.grp === g && p.owe > 0).sort((a, b) => b.oldest - a.oldest || b.owe - a.owe);
    const paid = onlyLate ? [] : rows.filter(inMonth).sort((a, b) => String(b.paid_date).localeCompare(String(a.paid_date)) || b.id - a.id);
    const lim = g === 'khach' ? 5 : paid.length;
    const addBtn = ed && !onlyLate ? html`<button type="button" class="btn sm secondary cn-new" data-g="${g}">${ADD[g]}</button>` : '';
    const hist = g === 'khach' && rows.length ? html`<a href="${o.link({ p: 'khach|khách' })}">Sửa khoản nợ · xem lịch sử ›</a>` : '';
    if (!open.length && !ps.length && !paid.length) return html`<section class="cn-g cn-empty" data-g="${g}"><span><h3>${TITLE[g]}</h3> — ${onlyLate ? 'không có khoản quá hạn' : 'không có ai nợ'}</span><b class="cn-gsum" hidden>${fmt(gSum(g))}</b>${addBtn}</section>`;
    return html`<section class="card stack cn-g" data-g="${g}"><div class="cn-gh"><h3 title="${GRP_HELP[g]}">${TITLE[g]}</h3><b class="cn-gsum">${fmt(gSum(g))}</b></div>
      ${open.map(khRow)}${ps.map(pRow)}${open.length || ps.length ? '' : html`<div class="cn-none st-meta">Không còn ai nợ.</div>`}
      ${paid.length ? html`<details class="cn-paid"><summary>Đã trả ${nowL} (${paid.length} khoản · ${fmt(sumOf(paid))})</summary>${paid.slice(0, lim).map(paidRow)}${paid.length > lim ? html`<div class="st-meta cn-rest">… còn ${paid.length - lim} khoản nữa — bấm "xem lịch sử" bên dưới</div>` : ''}</details>` : ''}
      ${addBtn || hist ? html`<div class="cn-foot">${addBtn}${hist}</div>` : ''}</section>`; };
  return html`<section class="stack cn-wrap" id="stc-no">${head}
    <div class="cn-top"><div class="cn-big">Còn nợ <b>${fmt(total)}</b> <span class="st-meta">· ${nOpen} khoản</span></div>
      ${R ? html`<div class="cn-paidm">Cho nợ ${viewL} <b class="stc-amt chi">−${fmt(R.cho)}</b> · Đã thu nợ ${viewL} <b class="stc-amt thu">+${fmt(R.tra)}</b></div>` : ''}
      <div class="cn-paidm">Đã thu ${nowL} (không tính trừ lương) <b>${fmt(sumOf(paidM.filter((r) => !['tru_luong', 'quan_chiu', 'bu_tru'].includes(r.paid_kind))))}</b></div></div>
    <div class="cn-ks"><a class="cn-k tot ${gOn ? '' : 'on'}" href="${o.link({ qua: o.qua })}"><span class="k">Tất cả</span></a>${DEBT_GRPS.map(chip)}</div>
    ${lateRows.length ? html`<a class="cn-latebox ${onlyLate ? 'on' : ''}" href="${o.link({ qua: onlyLate ? '' : '1', g: o.g })}">⚠ Khách nợ quá ${LATE} ngày: <b>${lateRows.length} khoản · ${fmt(sumOf(lateRows))}</b> ${onlyLate ? '— bấm để xem tất cả' : '— bấm để chỉ xem khách quá 7 ngày'}</a>` : ''}
    ${moHop(B.rows.filter((r) => mo(r)?.khong), B.rows.filter(cho), sumOf)}
    <input class="input" id="cn-find" type="search" placeholder="Tìm tên / số điện thoại…" autocomplete="off" aria-label="Tìm tên / số điện thoại người nợ">
    ${(onlyLate ? ['khach'] : DEBT_GRPS.filter((g) => !gOn || g === gOn)).map(group)}
    <div class="st-meta">Khách trả ngay trong ca thì nhân viên ghi ở phiếu chốt ca. "Cho nợ / Đã thu nợ" chỉ tính ca đã Hoàn thành đối soát.</div></section>`;
}

// o = { cn, p, isChu, viaStc (Sổ thu chi mở được — Thu nợ đi app_stc_collect), reload(), catOpts() → Promise<html option>, link(over) }
// tệp 311: hộp Chủ Duyệt / Từ chối đề nghị Quán chịu — dùng ở trang Công nợ và khung Khách nợ của Chốt tháng.
// xong(dl, chữ): đóng hộp + báo + tải lại (mỗi trang tự đưa).
export function qcDuyetHop({ id, ten, amount, date, q, opts, xong }) {
  const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Duyệt Quán chịu ${vnd(amount)}</h2>
    <div>${ten || 'Khách'} · nợ ngày ${dmy(date).slice(0, 5)}</div>
    <div class="alert info">${q.by} đề nghị lúc ${String(q.at || '').slice(11, 16)} ${dmy(String(q.at || '').slice(0, 10)).slice(0, 5)}<br>Lý do: <b>${q.reason}</b></div>
    <label class="field"><span>Tính vào hạng mục chi</span><select class="input" name="cat"><option value="">— Chọn hạng mục —</option>${opts}</select></label>
    <div class="st-meta">Duyệt: khoản nợ đóng lại, ${vnd(amount)} tính vào chi phí của tháng, tiền quỹ không đổi.</div>
    <label class="field"><span>Lời nhắn khi từ chối</span><input class="input" name="note" maxlength="300" autocomplete="off" placeholder="vd: còn đòi được, gọi lại khách"></label><div class="cn-err" role="alert"></div>
    <div class="toolbar" style="justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn sm secondary" data-x>Thôi</button><button type="button" class="btn sm secondary danger" data-tc>Từ chối</button><button class="btn sm" type="submit">Duyệt</button></div></form>`);
  const f = dl.querySelector('form'); if (q.category_id) f.cat.value = String(q.category_id);
  const err = (e) => { dl.querySelector('.cn-err').innerHTML = str(html`<div class="alert error">${e.message || e}</div>`); };
  dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  dl.querySelector('[data-tc]').addEventListener('click', () => khoaNut(dl, async () => {
    try { const nt = f.note.value.trim(); if (!nt) throw new Error('Ghi lời nhắn cho quản lý (vì sao từ chối).');
      await rpc('app_cn_qc_tu_choi', { p_debt: Number(id), p_note: nt }); xong(dl, 'Đã từ chối — khoản nợ vẫn còn.'); } catch (e) { err(e); } }));
  f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
    try { if (!f.cat.value) throw new Error('Chọn hạng mục chi.');
      await rpc('app_cn_qc_duyet', { p_debt: Number(id), p_category: Number(f.cat.value) }); xong(dl, 'Đã duyệt Quán chịu — tính vào chi phí của tháng.'); } catch (e) { err(e); }
  }); });
  return dl;
}

export function noBind(root, B, D, o) {
  const box = $('#stc-no', root); if (!box || !B) return;
  const today = B.today; const P = people(B.rows, today);
  const of = (b) => B.rows.find((r) => String(r.id) === String(b.dataset.id));
  const err = (dl, e) => { dl.querySelector('.cn-err').innerHTML = str(html`<div class="alert error">${e.message || e}</div>`); };
  const done = (dl, msg) => { dl?.close(); flash(msg); o.reload(); };
  const find = $('#cn-find', box);
  find?.addEventListener('input', (e) => { const s = fold(e.target.value.trim());
    $$('[data-s]', box).forEach((x) => { x.hidden = !!s && !x.dataset.s.includes(s); });
    if (s) $$('.cn-paid', box).forEach((d) => { d.open = true; }); });
  const one = (r) => ({ key: keyOf(r), grp: r.grp, name: dispName(r) || 'Khách', phone: r.phone || null, rows: [r], open: [r], owe: Number(r.amount) });
  box.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b || !box.contains(b)) return;
    if (b.classList.contains('cn-khongbox')) { const on = box.classList.toggle('cn-chikhong'); b.setAttribute('aria-pressed', String(on)); b.querySelector('.cn-kbt').textContent = on ? '— bấm để xem tất cả' : '— bấm để chỉ xem các khoản này'; return; }
    const r = b.dataset.id ? of(b) : null;
    if (b.dataset.id && !r) { flash('Khoản nợ này vừa thay đổi — tải lại trang.'); return; }
    if (b.classList.contains('cn-thuno')) thuNo(r);
    else if (b.classList.contains('cn-tlb')) khoaNut(b.parentElement, async () => { await truLuong(r).catch((e) => alert(e.message)); });
    else if (b.classList.contains('cn-tlhuy')) lyDoDlg(r, 'Huỷ trừ lương', 'Khoản trừ lương bị huỷ (nhân viên được báo), khoản nợ mở lại.', 'Huỷ trừ lương', (why) => rpc('app_cn_tl_huy', { p_debt: r.id, p_reason: why }), 'Đã huỷ — khoản nợ mở lại.');
    else if (b.classList.contains('cn-qc')) quanChiu(r);
    else if (b.classList.contains('cn-qcdn')) deNghi(r);
    else if (b.classList.contains('cn-qcduyet')) duyet(r);
    else if (b.classList.contains('cn-qcrut')) { if (confirm('Rút đề nghị Quán chịu khoản này?')) khoaNut(b.parentElement, async () => { try { await rpc('app_cn_qc_rut', { p_debt: Number(r.id) }); done(null, 'Đã rút đề nghị.'); } catch (e) { alert(e.message); } }); }
    else if (b.classList.contains('cn-qchuy')) lyDoDlg(r, 'Huỷ Quán chịu', 'Khoản chi "Quán chịu" bị xoá, khoản nợ quay lại "Còn nợ".', 'Huỷ Quán chịu', (why) => rpc('app_cn_quan_chiu_huy', { p_debt: r.id, p_reason: why }), 'Đã huỷ Quán chịu — khoản nợ mở lại.');
    else if (b.classList.contains('cn-fix')) suaSo(r);
    else if (b.classList.contains('cn-edit1')) editPerson(one(r));
    else if (b.classList.contains('cn-unthu')) unthu(b, r);
    else if (b.classList.contains('cn-new')) newDebt(b.dataset.g);
    else { const p = o.p && P.find((x) => x.key === o.p); if (!p) return;
      if (b.classList.contains('cn-thumany')) collectMany(p);
      else if (b.classList.contains('cn-more')) (p.grp === 'khach' ? newDebt('khach') : newDebt(p.grp, p));
      else if (b.classList.contains('cn-editp')) editPerson(p); }
  });

  // Thu nợ một khoản — app_stc_collect (Sổ thu chi, như tab Nợ cũ / Chốt tháng); chưa được giao quán thì đường của Công nợ cũ
  function thuNo(r) {
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Thu nợ — ${dispName(r) || 'Khách'}</h2>
      <div>Còn nợ <b>${vnd(r.amount)}</b> · ghi ${dmy(r.date).slice(0, 5)} · ${noKind(r.kind)}</div>
      <div class="st-meta">Trả đủ thì khoản nợ đóng lại; trả thiếu thì phần còn thiếu thành khoản nợ riêng. Sổ thu chi cộng khoản thu vào ngày thu.</div>
      <label class="field"><span>Số tiền trả</span><input class="input money" name="amount" inputmode="numeric" autocomplete="off" value="${fmt(r.amount)}"></label>
      <div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" checked> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan"> Chuyển khoản</label></div>
      <label class="field"><span>Ngày thu</span><input class="input" type="date" name="date" value="${today}" min="${r.date}" max="${today}"></label>
      <label class="field"><span>Lý do (bắt buộc khi trả khác số nợ)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label>
      <div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Ghi thu nợ</button></div></form>`);
    bindMoneyInputs(dl); const f = dl.querySelector('form');
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try {
        const amt = parseMoney(f.amount.value); const why = f.why.value.trim(); const kind = [...f.pay].find((x) => x.checked).value;
        if (!(amt > 0)) throw new Error('Nhập số tiền trả lớn hơn 0.');
        if (amt > Number(r.amount)) throw new Error(`Số tiền trả không được lớn hơn số nợ ${fmt(r.amount)}.`);
        if (!f.date.value) throw new Error('Chọn ngày thu.');
        if (f.date.value < r.date) throw new Error(`Khoản nợ ghi ${dmy(r.date).slice(0, 5)} — ngày thu phải từ ngày đó trở đi.`);
        if (amt !== Number(r.amount) && !why) throw new Error(`Trả ${fmt(amt)}, khác số nợ ${fmt(r.amount)} — ghi lý do.`);
        if (o.viaStc) await rpc('app_stc_collect', { p_debt: Number(r.id), p: { date: f.date.value, kind, amount: amt }, p_reason: why || null });
        else await rpc('app_cn_collect_many', { p_ids: [r.id], p_date: f.date.value, p_kind: kind, p_amount: amt, p_note: why });
        done(dl, 'Đã ghi thu nợ.');
      } catch (e) { err(dl, e); }
    }); });
  }
  async function quanChiu(r) {
    let opts = ''; try { opts = await o.catOpts(); } catch (_) { /* không tải được hạng mục: hộp báo chọn */ }
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Quán chịu khoản nợ ${vnd(r.amount)}</h2>
      <div class="st-meta">${dispName(r) || 'Khách'} nợ ngày ${dmy(r.date).slice(0, 5)} không đòi được. Khoản nợ đóng lại, ${vnd(r.amount)} tính vào chi phí của tháng (lãi giảm đúng số này). Tiền quỹ không đổi vì tiền đã ra từ lúc cho nợ.</div>
      <label class="field"><span>Tính vào hạng mục chi</span><select class="input" name="cat"><option value="">— Chọn hạng mục —</option>${opts}</select></label>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label><div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm danger" type="submit">Quán chịu</button></div></form>`);
    const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try { if (!f.cat.value) throw new Error('Chọn hạng mục chi.'); const why = f.why.value.trim(); if (!why) throw new Error('Ghi lý do.');
        await rpc('app_cn_quan_chiu', { p_debt: Number(r.id), p_category: Number(f.cat.value), p_reason: why }); done(dl, 'Đã ghi Quán chịu — tính vào chi phí của tháng.'); } catch (e) { err(dl, e); }
    }); });
  }
  // tệp 311: quản lý đề nghị Quán chịu (lý do + hạng mục) → Chủ Duyệt (đổi được hạng mục) / Từ chối (ghi lời)
  async function deNghi(r) {
    let opts = ''; try { opts = await o.catOpts(); } catch (_) { /* không tải được hạng mục: hộp báo chọn */ }
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Đề nghị Quán chịu ${vnd(r.amount)}</h2>
      <div class="st-meta">${dispName(r) || 'Khách'} nợ ngày ${dmy(r.date).slice(0, 5)} không đòi được. Gửi đề nghị để Chủ duyệt — Chủ duyệt thì khoản nợ đóng lại và tính vào chi phí của tháng; Chủ từ chối thì khoản nợ vẫn còn. Trong lúc chờ không thu nợ / trừ lương khoản này được (rút đề nghị trước).</div>
      <label class="field"><span>Tính vào hạng mục chi</span><select class="input" name="cat"><option value="">— Chọn hạng mục —</option>${opts}</select></label>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label><div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Gửi đề nghị</button></div></form>`);
    const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try { if (!f.cat.value) throw new Error('Chọn hạng mục chi.'); const why = f.why.value.trim(); if (!why) throw new Error('Ghi lý do.');
        await rpc('app_cn_qc_de_nghi', { p_debt: Number(r.id), p_category: Number(f.cat.value), p_reason: why }); done(dl, 'Đã gửi đề nghị Quán chịu — chờ Chủ duyệt.'); } catch (e) { err(dl, e); }
    }); });
  }
  async function duyet(r) {
    const q = moMap(B).get(Number(r.id))?.qc; if (!q) { flash('Đề nghị này vừa thay đổi — tải lại trang.'); return; }
    let opts = ''; try { opts = await o.catOpts(); } catch (_) { /* không tải được hạng mục */ }
    qcDuyetHop({ id: r.id, ten: dispName(r), amount: r.amount, date: r.date, q, opts, xong: done });
  }
  async function unthu(b, r) {
    if (!confirm('Bỏ lần thu này? Khoản nợ quay lại "chưa trả", Sổ thu chi bỏ khoản thu.')) return;
    b.disabled = true;
    try { await rpc('app_cn_debt_uncollect', { p_id: Number(r.id) }); done(null, 'Đã bỏ lần thu.'); } catch (e) { b.disabled = false; alert(e.message); }
  }
  // tệp 242: khách không trả → trừ lương người làm ca (hộp chọn người của Sổ thu chi)
  async function truLuong(r) {
    const [X, T] = await Promise.all([rpc('app_cn_tl_xem', { p_debt: r.id }), import('./pages/so_thu_chi.js?v=2026.12.23.15')]);
    const dl = dialog(html`<form class="stack cn-dlg cn-tld" style="gap:12px"><h2 style="margin:0">Khách không trả → Trừ lương</h2>
      <div>${dispName(r) || 'Khách'} · ca ${X.shift} ${dmy(X.date).slice(0, 5)}${moMap(B).get(Number(r.id))?.chiu_khac ? ' (ca đang chịu — nhận lúc mở ca)' : ''} · còn nợ <b>${vnd(X.amount)}</b></div>
      <div class="st-meta">Tích người làm ca đang chịu khoản này — web tự chia đều, sửa tay được. Tổng phải đúng ${fmt(X.amount)}. Khoản nợ đóng lại; không phải chi phí, không đổi két và đối soát của ca.</div>
      ${(X.people || []).length ? T.tlPick(X.people, Number(X.amount), 'kn') : html`<div class="alert warn">Phiếu ca chưa có người làm ca.</div>`}
      <div class="alert info cn-nhac">Đã trừ lương — khách trả thì đưa nhân viên, không cho vào két.</div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off" placeholder="vd: khách quỵt, không liên lạc được"></label>
      <div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Trừ lương</button></div></form>`);
    dl.querySelectorAll('[data-money]').forEach((i) => i.classList.add('money')); bindMoneyInputs(dl); T.bindTlPick(dl);
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try {
        const ps = T.tlPicked(dl, X.people || [], 'kn').filter((p) => p.amount > 0); const why = dl.querySelector('[name=why]').value.trim();
        if (!ps.length) throw new Error('Tích người phải chịu.');
        const t = ps.reduce((a, p) => a + p.amount, 0); if (t !== Number(X.amount)) throw new Error(`Tổng ${fmt(t)} — phải đúng ${fmt(X.amount)}.`);
        if (!why) throw new Error('Ghi lý do.');
        await rpc('app_cn_tl', { p_debt: r.id, p_people: ps, p_reason: why }); done(dl, 'Đã trừ lương — khách trả thì đưa nhân viên, không cho vào két.');
      } catch (e) { err(dl, e); }
    }); });
  }
  function lyDoDlg(r, tieu, note, nut, fn, xong) {
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">${tieu}</h2><div>${dispName(r) || 'Khách'} · ${vnd(r.amount)}</div><div class="st-meta">${note}</div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label><div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">${nut}</button></div></form>`);
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try { const why = dl.querySelector('[name=why]').value.trim(); if (!why) throw new Error('Ghi lý do.'); await fn(why); done(dl, xong); } catch (e) { err(dl, e); }
    }); });
  }
  function suaSo(r) {
    const dl = dialog(html`<form class="stack cn-dlg cn-fixd" style="gap:12px"><h2 style="margin:0">Sửa số / Xoá khoản ghi nhầm</h2><div>${dispName(r) || 'Khách'} · ghi ${dmy(r.date).slice(0, 5)} · ${noKind(r.kind)} · ${vnd(r.amount)}</div>
      <label class="field"><span>Số tiền đúng</span><input class="input money" name="amount" inputmode="numeric" autocomplete="off" value="${fmt(r.amount)}"></label>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off" placeholder="vd: gõ thừa số 0, ghi trùng"></label><div class="cn-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary danger cn-xoa" style="margin-right:auto">Xoá khoản này</button><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    bindMoneyInputs(dl); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    const go = (xoa) => khoaNut(dl, async () => {
      try { const why = dl.querySelector('[name=why]').value.trim(); if (!why) throw new Error('Ghi lý do.');
        const amt = xoa ? null : parseMoney(dl.querySelector('[name=amount]').value); if (!xoa && !(amt > 0)) throw new Error('Nhập số tiền nợ lớn hơn 0.');
        await rpc('app_cn_debt_fix', { p_id: r.id, p_amount: amt, p_reason: why }); done(dl, xoa ? 'Đã xoá khoản nợ.' : 'Đã sửa số nợ.'); } catch (e) { err(dl, e); }
    });
    dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); go(false); });
    dl.querySelector('.cn-xoa').addEventListener('click', () => go(true));
  }
  async function newDebt(g, p = null) {
    const cn = o.cn; const code = (B.branches || []).find((b) => String(b.id) === String(cn))?.code || '';
    const ppl = p ? null : await loadPeople(cn);   // chặng 4 (22/11): chọn người nợ trong danh sách (+ Thêm người nợ…); không lấy được thì giữ ô gõ tên
    const namesOf = (gg) => [...new Set(P.filter((x) => x.grp === gg).map((x) => x.name))];
    const kind0 = g === 'khach' ? 'bill' : 'muon';
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">${p ? `Ghi thêm nợ — ${p.name}` : `Ghi nợ — ${code}`}</h2>
      ${p ? '' : html`<div class="pc-line" role="radiogroup" aria-label="Nhóm">${Object.entries(GRP_SHORT).map(([k, l]) => html`<label class="radio-pill"><input type="radio" name="grp" value="${k}" ${k === g ? 'checked' : ''}> ${l}</label>`)}</div>`}
      ${p ? '' : html`<label class="field cn-kh"><span>Khách / bàn (ghi chú)</span><input class="input" name="kname" autocomplete="off" placeholder="vd: khách, bàn 5, áo xanh"></label>`}
      <div class="stack cn-ppl" style="gap:12px">${p ? '' : ppl ? html`<label class="field"><span>Người nợ</span>${peopleSelect(ppl, { cur: g === 'kho' && ppl.some((q) => q.name === 'Kho tổng') ? 'Kho tổng' : '' })}</label>
        <label class="field"><span>Số điện thoại</span><input class="input" name="phone" inputmode="tel" autocomplete="off"></label>`
        : html`<label class="field"><span>Tên người nợ</span><input class="input" name="name" list="cn-names" autocomplete="off" value="${g === 'kho' ? 'Kho tổng' : ''}" placeholder="vd: Anh Dũng, Bàn 5"><datalist id="cn-names"></datalist></label>
        <label class="field"><span>Số điện thoại</span><input class="input" name="phone" inputmode="tel" autocomplete="off"></label>
        <div class="st-meta">Chỉ ghi được tên đã có trong danh sách người nợ của cơ sở. Chưa có thì thêm trước ở 👥 Người nợ.</div>`}</div>
      <div class="pc-line" role="radiogroup" aria-label="Loại nợ">${[['bill', 'Nợ HĐ', 'khách chưa trả hoá đơn'], ['muon', 'Nợ TM', 'cầm tiền mặt của quán'], ['ck', 'Nợ CK', 'quán chuyển khoản cho']].map(([k, l, t]) => html`<label class="radio-pill" title="${t}"><input type="radio" name="kind" value="${k}" ${k === kind0 ? 'checked' : ''}> ${l}</label>`)}</div>
      <label class="field"><span>Số tiền nợ</span><input class="input money" name="amount" inputmode="numeric" autocomplete="off"></label>
      <label class="field"><span>Ngày nợ</span><input class="input" type="date" name="date" value="${today}" max="${today}"></label>
      <label class="field"><span>Ghi chú</span><input class="input" name="note" autocomplete="off" placeholder="vd: trả hộ tiền sữa, hẹn trả cuối tuần"></label>
      <label class="cn-fo"><input type="checkbox" name="fund_out"> <span>Tiền đưa từ <b>quỹ</b> (Nợ TM / Nợ CK) — Sổ thu chi trừ ra</span></label>
      <div class="cn-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Ghi nợ</button></div></form>`);
    bindMoneyInputs(dl); const f = dl.querySelector('form');
    if (ppl) bindPeopleSelect(dl, ppl, cn, { grp0: () => f.grp.value, onPick: (n, gp) => { if (gp) { const x = f.querySelector(`[name=grp][value="${gp}"]`); if (x) x.checked = true; }
      const q = ppl.find((x) => x.name === n); if (q?.phone && !f.phone.value) f.phone.value = q.phone; } });
    const fill = () => { const gg = p ? p.grp : f.grp.value; const dlist = dl.querySelector('#cn-names'); if (dlist) dlist.innerHTML = str(html`${namesOf(gg).map((n) => html`<option value="${n}"></option>`)}`);
      const k = [...f.kind].find((x) => x.checked)?.value; f.fund_out.disabled = k === 'bill'; if (k === 'bill') f.fund_out.checked = false;
      const kh = gg === 'khach'; const a = dl.querySelector('.cn-kh'); if (a) a.hidden = !kh; dl.querySelector('.cn-ppl').hidden = kh && !p; };
    fill(); f.addEventListener('change', fill);
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      const gg = p ? p.grp : f.grp.value;
      try {
        if (!p && gg !== 'khach' && !f.name.value) throw new Error('Chọn người nợ.');
        await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: Number(cn), grp: gg, name: p ? (p.rows.find((r) => r.by_ql)?.name || p.name) : gg === 'khach' ? f.kname.value.trim() : f.name.value, phone: p ? p.phone || '' : gg === 'khach' ? '' : f.phone.value,
          kind: [...f.kind].find((x) => x.checked).value, amount: parseMoney(f.amount.value), date: f.date.value, note: f.note.value, fund_out: f.fund_out.checked } });
        done(dl, 'Đã ghi nợ.');
      } catch (e) { btn.disabled = false; err(dl, e); }
    });
  }
  // trang một người: thu gộp nhiều khoản (cũ trước) — app_cn_collect_many như trang Công nợ
  function collectMany(p) {
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Thu một lần nhiều khoản — ${p.name}</h2>
      <div>Còn nợ <b>${vnd(p.owe)}</b> · ${p.open.length} khoản</div>
      <div class="st-meta">Web trừ dần từ <b>khoản cũ nhất</b>, mỗi khoản trả đủ một lần. Đưa thiếu thì khoản cuối ghi trả đủ, phần còn thiếu thành <b>nợ mới</b> (tiền đưa từ quỹ). Sổ thu chi cộng khoản thu vào.</div>
      <label class="field"><span>Số tiền người đó trả</span><input class="input money" name="amount" inputmode="numeric" autocomplete="off" value="${fmt(p.owe)}"></label>
      <div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" checked> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan"> Chuyển khoản</label></div>
      <label class="field"><span>Ngày thu</span><input class="input" type="date" name="date" value="${today}" max="${today}"></label>
      <label class="field"><span>Ghi chú</span><input class="input" name="note" autocomplete="off"></label>
      <div class="cn-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Ghi đã thu</button></div></form>`);
    bindMoneyInputs(dl); const f = dl.querySelector('form');
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const btn = f.querySelector('[type=submit]');
      const amt = parseMoney(f.amount.value);
      if (amt > 0 && amt < p.owe && !confirm(`${p.name} đưa thiếu ${fmt(p.owe - amt)} so với tổng nợ ${fmt(p.owe)}. Các khoản cũ nhất ghi trả đủ; khoản cuối ghi trả đủ, phần còn thiếu thành nợ mới (tiền đưa từ quỹ). Đồng ý?`)) return;
      btn.disabled = true;
      try {
        const n = await rpc('app_cn_collect_many', { p_ids: p.open.map((r) => r.id), p_date: f.date.value, p_kind: [...f.pay].find((x) => x.checked).value, p_amount: amt, p_note: f.note.value });
        done(dl, `Đã ghi thu (${n} khoản).`);
      } catch (e) { btn.disabled = false; err(dl, e); }
    });
  }
  function editPerson(p) {
    const dl = dialog(html`<form class="stack cn-dlg" style="gap:12px"><h2 style="margin:0">Sửa người nợ</h2>
      <label class="field"><span>Tên</span><input class="input" name="name" autocomplete="off" value="${p.rows.find((r) => r.by_ql)?.name || p.name}"></label>
      <label class="field"><span>Số điện thoại</span><input class="input" name="phone" inputmode="tel" autocomplete="off" value="${p.phone || ''}"></label>
      <div class="pc-line" role="radiogroup" aria-label="Nhóm">${Object.entries(GRP_SHORT).map(([k, l]) => html`<label class="radio-pill"><input type="radio" name="grp" value="${k}" ${k === p.grp ? 'checked' : ''}> ${l}</label>`)}</div>
      <div class="st-meta">Đổi cho cả ${p.rows.length} khoản của người này. Nợ khách hàng mới được nhắc ở phiếu chốt ca.</div>
      <div class="cn-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    const f = dl.querySelector('form');
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      try {
        const g = [...f.grp].find((x) => x.checked).value;
        await rpc('app_cn_person_save', { p_ids: p.rows.map((r) => r.id), p_name: f.name.value, p_phone: f.phone.value, p_grp: g });
        dl.close(); flash('Đã lưu.');
        if (!o.p) { o.reload(); return; }   // sửa từ danh sách: vẽ lại tại chỗ
        location.hash = o.link({ p: g === 'khach' ? 'khach|khách' : `${g}|${dispName({ ...p.rows[0], name: f.name.value.trim() }).toLowerCase()}` });
      } catch (e) { btn.disabled = false; err(dl, e); }
    });
  }
}

export const NO_STYLE = html`${NT_STYLE}<style>
  .cn-wrap { min-width: 0; gap: 10px; scroll-margin-top: 70px; } .cn-wrap h3 { margin: 0; }
  .cn-big { font-size: 17px; } .cn-big b { font-size: 21px; color: #b91c1c; font-variant-numeric: tabular-nums; }
  .cn-top { display: flex; justify-content: space-between; gap: 2px 12px; align-items: baseline; flex-wrap: wrap; } .cn-paidm { color: var(--ink-2); font-size: 13.5px; } .cn-paidm b { font-variant-numeric: tabular-nums; }
  .cn-ks { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px 0; } .cn-ks::-webkit-scrollbar { display: none; }
  .cn-k { flex: none; padding: 8px 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--card); font-size: 14px; white-space: nowrap; color: inherit; text-decoration: none; }
  .cn-k b { font-variant-numeric: tabular-nums; } .cn-k.zero { color: var(--ink-2); }
  .cn-k.on { background: var(--accent, #8b5a2b); border-color: var(--accent, #8b5a2b); color: #fff; font-weight: 600; }
  .cn-mo { display: inline-block; font-size: 12px; font-weight: 700; border-radius: 6px; padding: 1px 6px; margin: 2px 4px 0 0; background: var(--warn-bg); color: #92400e; white-space: normal; overflow-wrap: anywhere; }
  .cn-mo.khong, .cn-mo.tc { background: var(--off-bg); color: var(--off-ink); } .cn-mo.cho { background: #e0ecff; color: #1e3a8a; } small.cn-mo { display: table; } .cn-mon { display: block; color: var(--ink-2); font-size: 12.5px; overflow-wrap: anywhere; }
  button.cn-latebox { width: 100%; text-align: left; border: 0; font: inherit; font-size: 14px; cursor: pointer; } .cn-khongbox { background: var(--off-bg) !important; color: var(--off-ink) !important; } .cn-khongbox[aria-pressed="true"] { outline: 2px solid #c0504d; } .cn-chobox { background: #e0ecff !important; color: #1e3a8a !important; }
  .cn-chikhong .cn-g:not([data-g="khach"]), .cn-chikhong .cn-r:not([data-khong="1"]), .cn-chikhong .cn-paid, .cn-chikhong .cn-foot { display: none !important; }
  .cn-latebox { display: block; padding: 8px 10px; border-radius: 10px; background: var(--warn-bg); color: #92400e; text-decoration: none; font-size: 14px; } .cn-latebox.on { outline: 2px solid #d97706; }
  .card.cn-g { gap: 0; padding-top: 12px; padding-bottom: 10px; } .cn-gh { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; padding-bottom: 6px; }
  .cn-g h3 { font-size: 13px; letter-spacing: .04em; text-transform: uppercase; color: var(--ink-2); } .cn-gsum { font-size: 17px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .cn-empty { display: flex; justify-content: space-between; gap: 8px; align-items: center; padding: 10px 14px; border: 1px dashed var(--line); border-radius: 12px; color: var(--ink-2); font-size: 14px; }
  .cn-empty h3 { display: inline; font-size: 14px; letter-spacing: 0; text-transform: none; color: inherit; } .cn-empty .btn { width: auto; flex: none; }
  .cn-r { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 9px 0; border-top: 1px solid var(--line); min-height: 44px; color: inherit; text-decoration: none; } .cn-r[hidden], .cn-p[hidden], .cn-l[hidden] { display: none; }
  .cn-r .who { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.3; } .cn-r .who small { display: block; color: var(--ink-2); font-size: 13px; } .cn-r .cn-late { white-space: nowrap; }
  .cn-more { flex-basis: 100%; display: flex; gap: 6px; flex-wrap: wrap; } .cn-more:empty { display: none; } .cn-tl { color: #92400e; font-weight: 400; } .cn-l2 .btn { margin-top: 4px; }
  .stc-tkp { display: flex; flex-direction: column; gap: 6px; } .stc-tkr { display: flex; gap: 8px; align-items: center; } .stc-tkc { flex: 1; min-width: 0; display: flex; gap: 8px; align-items: center; } .stc-tkr .input { flex: 0 1 130px; min-width: 0; } .stc-tkw { color: var(--ink-2); }
  .cn-r .btn { width: auto; flex: none; } .cn-r .go { color: var(--ink-2); font-size: 18px; font-weight: 400; text-decoration: none; }
  @media (min-width: 700px) { .cn-ks { flex-wrap: wrap; overflow: visible; } }
  .cn-paid { border-top: 1px solid var(--line); } .cn-paid summary { padding: 10px 0; color: var(--ink-2); font-size: 14px; font-weight: 400; cursor: pointer; } .cn-paid[open] summary { color: inherit; font-weight: 600; }
  .cn-r.paid { border-top: 0; border-left: 3px solid var(--ok-line); padding: 5px 0 5px 10px; margin: 4px 0; min-height: 0; color: var(--ink-2); } .cn-r.paid .who small.cn-ok { color: var(--ok-ink); font-weight: 500; } .cn-rest { padding: 2px 0 8px; }
  .cn-wrap a.cn-ph, .cn-wrap a.cn-k, .cn-wrap a.cn-latebox { text-decoration: none; } .cn-back { font-weight: 600; }
  .cn-none { padding: 9px 0; border-top: 1px solid var(--line); }
  .cn-foot { display: flex; gap: 8px 14px; align-items: center; flex-wrap: wrap; padding-top: 8px; border-top: 1px solid var(--line); font-size: 14px; } .cn-foot .btn { width: auto; }
  .cn-l { padding: 4px 0 4px 10px; border-left: 3px solid var(--line); margin: 4px 0; font-size: 14px; } .cn-l.done { opacity: .6; border-left-color: var(--ok-line); }
  .cn-l1 { display: flex; justify-content: space-between; gap: 8px; } .cn-l1 span { min-width: 0; overflow-wrap: anywhere; } .cn-amt { white-space: nowrap; font-variant-numeric: tabular-nums; }
  .cn-l2 { color: var(--ink-2); overflow-wrap: anywhere; } .cn-late { color: #b91c1c; font-weight: 700; } .cn-ok { color: var(--ok-ink); font-weight: 600; }
  .cn-btns { display: flex; gap: 8px; flex-wrap: wrap; } .cn-btns .btn { width: auto; }
  .cn-dlg { width: min(460px, calc(100vw - 56px)); } .cn-fo { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; }
</style>`;
