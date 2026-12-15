// Chốt ca: xem từng ngày (anh Tiến 01/12/2026, thay bảng tuần bước 76) — ba thẻ ca của một cơ sở hoặc bảng cơ sở × ca, bấm để mở phiếu / đối soát ca
import { can, isManager } from '../app.js?v=2026.12.15.1';
import { WEEKDAYS, addDays, vnToday } from '../data.js?v=2026.12.15.1';
import { rpc } from '../sb.js?v=2026.12.15.1';
import { dmy, fmt, noKind, signed } from '../tien.js?v=2026.12.15.1';
import { $, $$, go, html, showSaved, str } from '../ui.js?v=2026.12.15.1';
import { oLich, thuNgay } from '../chon_ngay_tinh.js?v=2026.12.15.1';
import { START, chuaDung, chuaXong, khoang, loaiO, mauNgay, ngayMo, phieuDo, soPhieu } from '../chot_ca_ngay_tinh.js?v=2026.12.15.1';

export const perm = 'chot_ca';

export const STAFF_LABEL = { dang_chot: ['Đang chốt', 'warn'], hoan_thanh: ['Hoàn thành', 'ok'] };

// Bước 79: nhãn khách nợ / khách mượn trên ô ca (bảng tuần Chốt ca, Đối soát) — nợ phát sinh còn chưa trả / đã trả hết, nợ thu được trong ca
const nk = (n) => { const a = Math.abs(Number(n) || 0); return a >= 1e6 ? `${(a / 1e6).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')}tr` : a >= 1000 ? `${Math.round(a / 1000)}k` : `${a}`; };
export function debtBadges(x) {
  if (!x) return '';
  const tao = x.tao || []; const thu = x.thu || [];
  const open = tao.filter((d) => !d.paid); const sumA = (a) => a.reduce((t, d) => t + Number(d.amount || 0), 0);
  const who = (d) => `${noKind(d.kind)} ${d.name} ${nk(d.amount)}`;
  const word = () => 'Nợ';
  return html`${tao.length ? (open.length
      ? html`<span class="nb open" title="${tao.map((d) => `${who(d)} — ${d.paid ? `đã trả ${d.collect_kind === 'chuyen_khoan' ? 'CK' : 'TM'} ${d.thu_noi || `ca ${d.paid_shift || ''} ${String(d.paid_date || '').slice(8, 10)}/${String(d.paid_date || '').slice(5, 7)}`}` : 'CHƯA TRẢ'}`).join('\n')}">${word(open)} ${nk(sumA(open))} chưa trả</span>`
      : html`<span class="nb ok" title="${tao.map((d) => `${who(d)} — đã trả ${d.collect_kind === 'chuyen_khoan' ? 'CK' : 'TM'} ${d.thu_noi || `ca ${d.paid_shift || ''} ${String(d.paid_date || '').slice(8, 10)}/${String(d.paid_date || '').slice(5, 7)}`}`).join('\n')}">${word(tao)} ${nk(sumA(tao))} đã trả</span>`) : ''}
    ${thu.length ? html`<span class="nb thu" title="${thu.map((d) => `${who(d)} (${d.noi ? `nợ ${d.noi}` : `từ ca ${d.from_shift || 'quản lý ghi'} ${String(d.from_date || '').slice(8, 10)}/${String(d.from_date || '').slice(5, 7)}`}) trả ${d.collect_kind === 'chuyen_khoan' ? 'CK' : 'TM'}`).join('\n')}">Thu nợ ${nk(sumA(thu))}</span>` : ''}`;
}

// Bước 80 (anh Tiến 13/11): trong ô ca ghi từng khoản nợ + "đã trả ca … ngày …"; dưới bảng có phần Nợ của tuần
const dmS = (d) => (d ? `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}` : '');
const pk = (k) => (k === 'chuyen_khoan' ? 'CK' : 'TM');
const nf = (n) => fmt(Math.abs(Number(n) || 0));   // bước 81: số đầy đủ
export function debtLines(x) {
  if (!x) return '';
  const tao = x.tao || []; const thu = x.thu || [];
  const one = (d) => html`<span class="nl ${d.paid ? 'ok' : 'open'}">${noKind(d.kind)} ${d.name} ${nf(d.amount)} · ${d.collect_kind === 'gia_dinh' ? '→ công nợ gia đình' : d.paid ? `đã trả ${pk(d.collect_kind)} ${d.thu_noi || `ca ${d.paid_shift || ''} ${dmS(d.paid_date)}`}` : 'chưa trả'}</span>`;
  const two = (d) => html`<span class="nl thu">Thu ${noKind(d.kind)} ${d.name} ${nf(d.amount)} (${pk(d.collect_kind)}, nợ ${d.noi || `ca ${d.from_shift || 'QL ghi'} ${dmS(d.from_date)}`})</span>`;
  return html`${tao.map(one)}${thu.map(two)}`;
}
// reps: [{ report_id, day, shift }] theo thứ tự bảng
export function debtSection(DEBT, reps, { title = 'Khách nợ trong tuần', foot = 'Khoản nợ còn từ các tuần trước: quản lý xem ở Quản lý ca › Công nợ.' } = {}) {
  const rows = []; reps.forEach((r) => { const x = DEBT.get(r.report_id); (x?.tao || []).forEach((d) => rows.push({ ...d, day: r.day, shift: r.shift, report_id: r.report_id })); });
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const days = (d) => Math.max(0, Math.round((Date.parse(today) - Date.parse(d)) / 864e5));
  const open = rows.filter((d) => !d.paid);
  return html`<section class="card nd-card"><div class="nd-h"><h2>${title}</h2><span class="st-meta">${rows.length ? html`${rows.length} khoản · <b class="${open.length ? 'neg' : ''}">còn ${open.length} chưa trả</b>` : 'Không có'}</span></div>
    ${rows.length ? html`<div class="nd-list">${rows.map((d) => html`<a class="nd-r ${d.paid ? 'ok' : 'open'}" href="#/ca/phieu?id=${d.report_id}">
        <span class="nd-w"><b>${dmS(d.day)}</b> · ca ${d.shift}</span>
        <span class="nd-n"><b>${d.name}</b> <span class="st-meta">${noKind(d.kind)}</span></span>
        <span class="nd-a">${nf(d.amount)}</span>
        <span class="nd-s">${d.collect_kind === 'gia_dinh' ? '→ Chuyển công nợ gia đình' : d.paid ? `✓ Đã trả ${pk(d.collect_kind)} · ca ${d.paid_shift || ''} ${dmS(d.paid_date)}` : `Chưa trả · ${days(d.day)} ngày`}</span></a>`)}</div>` : ''}
    <div class="st-meta">${foot}</div></section>`;
}
export const ND_CSS = html`<style>
  .nl { display: block; font-size: 12.5px; font-weight: 700; border-radius: 6px; padding: 2px 6px; margin-top: 3px; line-height: 1.4; overflow-wrap: anywhere; }
  .nl.open { background: #fee2e2; color: #991b1b; } .nl.ok { background: #fff; color: var(--ok-ink); border: 1px solid #b7d8ab; } .nl.thu { background: var(--info-bg); color: var(--info-ink); }
  .nd-card { padding: 14px; display: flex; flex-direction: column; gap: 8px; } .nd-h { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; align-items: baseline; } .nd-h h2 { margin: 0; font-size: 17px; }
  .nd-h .neg { color: #b91c1c; }
  .nd-list { display: flex; flex-direction: column; }
  .nd-r { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto minmax(0, 220px); gap: 4px 10px; align-items: center; padding: 8px 6px; border-top: 1px solid var(--line-soft); text-decoration: none; color: inherit; font-size: 14px; }
  .nd-r:hover { background: var(--subtle); } .nd-a { font-weight: 800; font-variant-numeric: tabular-nums; }
  .nd-r.open .nd-s { color: #991b1b; font-weight: 700; } .nd-r.ok .nd-s { color: var(--ok-ink); font-weight: 600; }
  @media (max-width: 640px) { .nd-r { grid-template-columns: minmax(0, 1fr) auto; } .nd-w { grid-column: 1 / -1; font-size: 12px; color: var(--muted); } .nd-s { grid-column: 1 / -1; font-size: 13px; } }
</style>`;

export const NB_CSS = html`<style>
  .nb { display: inline-block; font-size: 11px; font-weight: 700; border-radius: 6px; padding: 0 5px; margin-top: 2px; line-height: 1.5; white-space: nowrap; }
  .nb.open { background: #fee2e2; color: #991b1b; } .nb.ok { background: var(--ok-bg); color: var(--ok-ink); } .nb.thu { background: var(--info-bg); color: var(--info-ink); }
</style>`;


export function dayName(iso) {
  const d = new Date(iso + 'T00:00:00Z').getUTCDay();
  return WEEKDAYS[(d + 6) % 7];
}

export function datePicker(path, day, extra = '') {
  const today = vnToday();
  return html`<section class="card toolbar ca-date" style="padding:12px 14px;gap:8px">
    <a class="btn sm secondary" href="#${path}?ngay=${addDays(day, -1)}${extra}" aria-label="Ngày trước">‹</a>
    <div style="flex:1;text-align:center;min-width:140px"><div style="font-weight:700">${dayName(day)} ${dmy(day)}</div>
      ${day === today ? html`<div style="font-size:12px;color:var(--primary)">Hôm nay</div>` : html`<a href="#${path}?ngay=${today}${extra}" style="font-size:12px">Về hôm nay</a>`}</div>
    <a class="btn sm secondary" href="#${path}?ngay=${addDays(day, 1)}${extra}" aria-label="Ngày sau">›</a>
    <input class="input sm ca-date-input" type="date" value="${day}" aria-label="Chọn ngày" style="width:150px" data-path="${path}" data-extra="${extra}">
  </section>`;
}
export function bindDatePicker() {
  $$('.ca-date-input').forEach((i) => i.addEventListener('change', () => { if (i.value) go(`${i.dataset.path}?ngay=${i.value}${i.dataset.extra}`); }));
}

// 01/12/2026 (anh Tiến: "chọn ngày như vậy", chọn cách B, "duyệt a"): xem TỪNG NGÀY, bỏ bảng tuần của bước 76. Một quán: ba thẻ ca; Tất cả (quản lý): bảng quán × ca.
// Bấm ngày ra lịch tháng; dòng nhắc phiếu chưa chốt xong 7 ngày qua; 0–5 giờ sáng mà hôm qua còn ca dở thì mở hôm qua; ▶ dừng ở hôm nay (không mở nhầm phiếu ngày mai).
// Thẻ / ô: màu + chữ ngắn như bảng tuần cũ (Xong / Đang chốt / Chưa mở / Thiếu phiếu, hoặc trạng thái đối soát) + tiền mặt / chuyển khoản lệch; bấm vào mở đúng nơi như cũ.
const LS_BR = 'tcBranch', LS_ALL = 'ccTatCa';   // quán đang xem nhớ chung với Thu chi / Sổ quỹ; "Tất cả" nhớ riêng
const lsGet = () => { try { return Number(localStorage.getItem(LS_BR)) || null; } catch (_) { return null; } };
const lsSet = (v) => { try { localStorage.setItem(LS_BR, String(v)); } catch (_) { /* bỏ qua */ } };
const allGet = () => { try { return localStorage.getItem(LS_ALL) === '1'; } catch (_) { return false; } };
const allSet = (v) => { try { if (v) localStorage.setItem(LS_ALL, '1'); else localStorage.removeItem(LS_ALL); } catch (_) { /* bỏ qua */ } };
const kfmt = (n) => { const v = Number(n) || 0; return (v < 0 ? '−' : v > 0 ? '+' : '') + fmt(Math.abs(v)); };   // bước 81: ghi số đầy đủ
const overview = (d) => rpc('app_ca_overview', { p_date: d }).then((L) => L.map((r) => ({ ...r, day: d })));
const lich = (f, t, b) => rpc('app_ca_lich', { p_from: f, p_to: t, p_branch: b }).catch(() => null);   // tệp 236; máy chủ chưa có hàm / lỗi mạng → null (trang vẫn chạy)
const gop = async (K, b) => { const L = await Promise.all(K.map(([f, t]) => lich(f, t, b))); return L.some((x) => !Array.isArray(x)) ? null : soPhieu(L.flat()); };
const quanOf = (rows) => { const M = new Map(); rows.forEach((r) => { if (!M.has(r.branch_id)) M.set(r.branch_id, { id: r.branch_id, code: r.branch_code, name: r.branch_name, ca: [] }); M.get(r.branch_id).ca.push(r.shift); }); return [...M.values()]; };
const CHU = { miss: 'Thiếu phiếu', none: 'Chưa mở', dang: 'Đang chốt', ok: 'Xong', done: '✓ Đã đối soát xong', hold: 'QL đã đối soát', wait: 'QL chưa đối soát', kt: 'Chờ kế toán' };

export async function render({ params }) {
  const today = vnToday(), gio = new Date(Date.now() + 7 * 3600e3).getUTCHours(), quaMay = addDays(today, -1);
  const nhieu = (Q) => isManager() && Q.length > 1;
  const chon = (Q) => {   // quán đang xem: 'tat' = tất cả
    const has = (v) => Q.some((b) => String(b.id) === String(v));
    if (nhieu(Q) && (params.cn === 'tat' || (!has(params.cn) && allGet()))) return 'tat';
    return has(params.cn) ? Number(params.cn) : has(lsGet()) ? Number(lsGet()) : Q[0]?.id; };
  // Nửa đêm (0–5 giờ), không chỉ định ngày: hôm qua của quán đang xem còn ca chưa chốt xong thì mở hôm qua
  let M = ngayMo({ ngay: params.ngay, tuan: params.tuan, today, gio, dang: false }), rows = null, S = null, dem = false;
  if (M.day === today && ngayMo({ ngay: params.ngay, tuan: params.tuan, today, gio, dang: true }).quaDem) {
    const L = await overview(quaMay), Q = quanOf(L), c = chon(Q), K = khoang(quaMay, today); S = await gop(K, c === 'tat' ? null : c); dem = true;
    const dang = L.some((r) => (c === 'tat' || r.branch_id === c) && r.status !== 'hoan_thanh' && (r.report_id || !S || !chuaDung(S.coNgay.get(r.branch_id), quaMay, today)));
    M = ngayMo({ ngay: params.ngay, tuan: params.tuan, today, gio, dang }); if (M.quaDem) rows = L;
  }
  const day = M.day;
  if (!rows) rows = await overview(day);
  const QUAN = quanOf(rows), cn = chon(QUAN), tat = cn === 'tat', mgr = nhieu(QUAN);
  if (tat) allSet(true); else if (cn) { lsSet(cn); if (params.cn != null && params.cn !== 'tat') allSet(false); }
  const BR = QUAN.find((b) => b.id === cn) || { id: cn, code: '', name: '', ca: [] };
  const [S2, DSO, DW, DSL, CON, MOC] = await Promise.all([dem ? S : gop(khoang(day, today), tat ? null : cn || null),
    isManager() ? rpc('app_ca_doi_so_ngay', { p_date: day }).catch(() => []) : [],   // tệp 280: ca có "Kế toán đổi số" chưa Hoàn thành lại
    ...(cn && !tat ? [rpc('app_ca_debt_week', { p_branch: cn, p_from: day, p_to: day }).catch(() => []),
      rpc('app_ca_ds_tuan', { p_branch: cn, p_from: day, p_to: day }).catch(() => []), rpc('app_ca_ds_con', { p_branch: cn }).catch(() => []),
      rpc('app_ca_mo_ngay', { p_date: day, p_branch: cn }).catch(() => null)] : [[], [], [], null])]);
  S = S2;
  const DEBT = new Map((DW || []).map((x) => [x.report_id, x]));   // bước 79
  const DSW = new Map((DSL || []).map((x) => [Number(x.id), x]));   // người đối soát: Việc · Tiền của từng ca (tệp 164)
  // tệp 309 Mở ca đầu giờ: ai mở lúc nào, mở muộn, mấy khoản "không thấy khách"; bắt buộc từ ngày MOC.tu, hôm nay / hôm qua, ca chưa xong
  const MOM = new Map((MOC?.ds || []).map((x) => [Number(x.report_id), x]));
  const moCan = (s) => !!MOC && day >= MOC.tu && day >= quaMay && day <= today && s.status !== 'hoan_thanh' && !khongMo(s);
  const moTag = (s) => { const m = s.report_id ? MOM.get(Number(s.report_id)) : null;
    if (m && m.opened_at) return html`<span class="cw-mo">Mở ca ${String(m.opened_at).slice(11, 16)}${m.opened_by_name ? ' · ' + m.opened_by_name : ''}</span>${m.muon ? html`<span class="cw-mo muon">Mở muộn</span>` : ''}${Number(m.n_khong) ? html`<span class="cw-mo khong">${m.n_khong} khoản không thấy khách</span>` : ''}`;
    return moCan(s) ? html`<span class="cw-mo chua">${m && m.cho ? 'Chưa mở · chờ ca trước gửi phiếu' : 'Chưa mở ca'}</span>` : ''; };
  const moChua = (s) => moCan(s) && !(s.report_id && MOM.get(Number(s.report_id))?.opened_at) && !(s.report_id && MOM.get(Number(s.report_id))?.cho);
  const KTD = new Set((Array.isArray(DSO) ? DSO : []).map(Number));
  const ktTag = (s) => (s.report_id && KTD.has(Number(s.report_id)) ? html`<span class="cw-kt">⚠ Kế toán đổi số</span>` : '');
  const conOk = (CON || []).filter((x) => x.st !== 'kt'), nKt = (CON || []).length - conOk.length;
  const q = (o) => '#/ca?' + Object.entries({ ngay: day, cn, ...o }).map(([k, v]) => `${k}=${v}`).join('&');
  const chua = (b, d) => (S ? chuaDung(S.coNgay.get(b), d, today) : false);
  const miss = (s) => !s.report_id && day < today && day >= START && !chua(s.branch_id, day);
  // tệp 241: ai được MỞ phiếu mới của ca này (máy chủ chặn lại lần nữa). '' = được
  const khongMo = (s) => {
    if (s.report_id) return ''; if (day > today) return 'Chưa tới ngày làm việc này.';
    const [h, p] = /^\d{1,2}:\d{2}/.test(s.start_time || '') ? s.start_time.split(':').map(Number) : [], luc = h === undefined ? null : Date.parse(`${day}T00:00:00Z`) + (h * 60 + p - 60) * 6e4;
    if (luc !== null && Date.now() + 7 * 3600e3 < luc) return `Chưa tới giờ ca ${s.shift} — mở phiếu được từ ${new Date(luc).toISOString().slice(11, 16)}.`;
    return cuQua(day); };
  const cuQua = (d) => (d < quaMay && !can('doi_soat') ? 'Nhân viên chỉ mở phiếu mới của hôm nay và hôm qua. Ca cũ hơn nhờ quản lý cơ sở, Quản lý tổng hoặc Chủ mở.' : '');
  const tien = (s) => (s.status === 'hoan_thanh' && s.cash_left != null ? html`<span class="cw-m"><span class="${Number(s.cash_left) < 0 ? 'neg' : Number(s.cash_left) > 0 ? 'pos' : ''}">TM ${kfmt(s.cash_left)}</span><span class="${Number(s.transfer_left) < 0 ? 'neg' : Number(s.transfer_left) > 0 ? 'pos' : ''}">CK ${kfmt(s.transfer_left)}</span></span>` : '');
  const KL = { hoan_thanh: 'ok' }, loai = (s) => (s.status === 'hoan_thanh' ? 'ok' : s.report_id ? 'warn' : miss(s) ? 'miss' : 'none');
  const nut = (s, x, k) => (x ? (k.k === 'done' || k.k === 'kt' ? 'Xem ca' : 'Đối soát ca này') : KL[s.status] ? 'Xem phiếu' : moChua(s) ? 'Mở ca' : s.report_id ? 'Chốt tiếp' : khongMo(s) ? (cuQua(day) ? 'Nhờ quản lý mở' : 'Chưa tới giờ') : miss(s) ? 'Mở phiếu bổ sung' : 'Mở phiếu chốt ca');
  // ---- thẻ của một ca (xem một quán)
  const the = (s) => {
    const x = s.report_id ? DSW.get(Number(s.report_id)) : null, k = x ? dsKind(x) : null;   // người đối soát: màu theo AI đang giữ việc (anh Tiến 28/11)
    const st = x ? (k.k === 'done' ? html`<span class="cw-st">✓ Đã đối soát xong</span>`
      : html`<span class="cw-st">${DSLB[k.k]}</span>${k.why.map((w) => html`<span class="cw-why">${w}</span>`)}<span class="cw-vt"><span class="cw-dv">Việc ${x.viec?.xong ? '✓' : '–'}</span><span class="cw-dt">Tiền ${TSYM[x.tien?.st] || '…'}</span></span>`)
      : html`<span class="cw-st">${{ ok: 'Xong', warn: 'Đang chốt', miss: 'Thiếu phiếu', none: 'Chưa mở' }[loai(s)]}</span>`;
    const tip = x && x.recon !== 'hoan_thanh' ? ` · Việc: ${x.viec?.xong ? 'xong' : 'còn ' + (x.viec?.thieu || []).join(', ')} · Tiền: ${TTXT[x.tien?.st] || ''}${(x.tien?.thieu || []).length ? ' (thiếu ' + x.tien.thieu.join(', ') + ')' : ''}` : '';
    return html`<button type="button" class="ca-shift cw-c ccn-the ${loai(s)} ${k ? 'ds-' + k.k : ''} ${x && x.recon === 'hoan_thanh' ? 'dsok' : ''}" ${k ? html`data-dsk="${k.k}"` : ''} data-b="${s.branch_id}" data-s="${s.shift}" data-d="${day}" data-id="${s.report_id || ''}" ${x ? html`data-ds="1" data-tab="${x.tab || 'viec'}"` : ''} title="Ca ${s.shift} ${dmy(day)}${s.completed_by ? ' · chốt: ' + s.completed_by : ''}${tip}">
      <span class="ccn-t"><b>${s.shift}</b>${s.start_time ? html`<small>${s.start_time}–${s.end_time || ''}</small>` : ''}</span>${st}${moTag(s)}${ktTag(s)}${tien(s)}${s.report_id ? debtLines(DEBT.get(s.report_id)) : ''}<span class="ccn-nut">${nut(s, x, k)}</span></button>`; };
  // ---- ô của một ca (xem tất cả quán): trạng thái nhẹ từ app_ca_lich
  const oTat = (s) => { if (!s) return html`<td class="cw-na">—</td>`;
    const r = s.report_id && S ? S.o.get(`${s.branch_id}|${day}|${s.shift}`) : null, z = r ? loaiO(r, { d: day, today, chua: false }) : { ok: 'ok', warn: 'dang', miss: 'miss', none: 'none' }[loai(s)], ds = r && r.q && r.st === 'hoan_thanh', k = ds && r.ds ? dsKind(r.ds) : null;
    return html`<td><button type="button" class="ca-shift cw-c ${loai(s)} ${ds ? 'ds-' + z : ''}" data-z="${z}" data-b="${s.branch_id}" data-s="${s.shift}" data-d="${day}" data-id="${s.report_id || ''}" ${ds ? html`data-ds="1" data-tab="${r.ds?.tab || 'xong'}"` : ''} title="${s.branch_code} · Ca ${s.shift} ${dmy(day)}${s.completed_by ? ' · chốt: ' + s.completed_by : ''}">
      <span class="cw-st">${z === 'done' ? '✓ Xong' : CHU[z]}</span>${(k?.why || []).map((w) => html`<span class="cw-why">${w}</span>`)}${ktTag(s)}${tien(s)}</button></td>`; };
  const ca = []; rows.forEach((r) => { if (!ca.includes(r.shift)) ca.push(r.shift); });
  const mine = rows.filter((r) => r.branch_id === cn), nXong = mine.filter((s) => s.status === 'hoan_thanh').length, nDs = mine.filter((s) => DSW.get(Number(s.report_id))?.recon === 'hoan_thanh').length;
  const DO = S ? phieuDo({ quan: tat ? QUAN : QUAN.filter((b) => b.id === cn), S, today, boNgay: day }) : [];
  const demTat = () => { const n = { xong: 0, chua: 0, miss: 0 }; rows.forEach((s) => { const r = s.report_id && S ? S.o.get(`${s.branch_id}|${day}|${s.shift}`) : null, z = r ? loaiO(r, { d: day, today, chua: false }) : loai(s);
    if (['done', 'ok'].includes(z)) n.xong += 1; else if (z === 'miss') n.miss += 1; else if (['wait', 'hold', 'kt', 'dang', 'warn'].includes(z)) n.chua += 1; });
    return html`${n.xong} ca xong · ${n.chua} ca chưa xong${n.miss ? html` · <b class="neg">${n.miss} thiếu phiếu</b>` : ''}`; };
  const nhanNgay = `${thuNgay(day, today)}${day === today ? ' · Hôm nay' : day === quaMay ? ' · Hôm qua' : ''}`;
  // dòng nhắc nằm DƯỚI ba thẻ ca / bảng (anh Tiến 01/12: để nhân viên thấy ngay ca đang làm)
  const nhac = DO.length ? html`<section class="card ccn-do"><b>Phiếu chưa chốt xong 7 ngày qua</b><div class="ccn-dl">${DO.slice(0, 3).map((x) => html`<button type="button" class="ca-mo ${x.k}" data-b="${x.b}" data-s="${x.s}" data-d="${x.d}" data-id="${x.id || ''}">${tat ? `${x.code} · ` : ''}${thuNgay(x.d, today)} · ${x.s} · ${x.k === 'dang' ? 'đang chốt' : 'thiếu phiếu'} ›</button>`)}${DO.length > 3 ? html`<button type="button" class="ccn-them" data-lich>còn ${DO.length - 3} phiếu nữa, xem lịch</button>` : ''}</div></section>` : '';
  const body = html`${STYLE}${WSTYLE}${NB_CSS}${ND_CSS}${CCN_CSS}
    <section class="card ccn-bar"><nav class="branch-tabs" aria-label="Cơ sở">${mgr ? html`<a class="${tat ? 'on' : ''}" href="${q({ cn: 'tat' })}" title="Tất cả cơ sở">Tất cả</a>` : ''}${QUAN.map((b) => html`<a class="${cn === b.id ? 'on' : ''}" href="${q({ cn: b.id })}" title="${b.name}">${b.code}</a>`)}</nav>
      <div class="ccn-h"><div class="ccn-d">${day > START ? html`<a class="ccn-mui" id="ccn-tr" href="${q({ ngay: addDays(day, -1) })}" aria-label="Ngày trước">◀</a>` : html`<span class="ccn-mui tat" aria-disabled="true">◀</span>`}
          <button type="button" class="ccn-ng" id="ccn-ngay" aria-expanded="false" data-ngay="${day}">${nhanNgay} ▾</button>
          ${day < today ? html`<a class="ccn-mui" id="ccn-sau" href="${q({ ngay: addDays(day, 1) })}" aria-label="Ngày sau">▶</a>` : html`<span class="ccn-mui tat" aria-disabled="true">▶</span>`}</div>
        ${day !== today ? html`<a class="ccn-ve" href="${q({ ngay: today })}">Về hôm nay</a>` : ''}
        ${(CON || []).length ? html`<div class="cw-con">Còn <b>${CON.length} ca chưa đối soát xong</b>${nKt ? ` (${nKt} ca chờ kế toán)` : ''}${conOk.length
          ? html` · <a href="#/ca/doi-soat?id=${conOk[0].id}&tab=${conOk[0].tab || 'viec'}">Làm ca cũ nhất ›</a>` : ' · các ca còn lại đều chờ kế toán'}</div>` : tat && rows.length ? html`<div class="ccn-dem">${demTat()}</div>` : ''}</div>
      <div id="ccn-lich"></div></section>
    ${M.quaDem ? html`<div class="alert info" id="ccn-dem">Đang xem hôm qua vì còn ca chưa chốt xong. <a href="${q({ ngay: today })}">Về hôm nay</a></div>` : ''}
    ${!QUAN.length ? html`<div class="card">Chưa có cơ sở nào bật ca làm việc.</div>` : tat
      ? html`<section class="card cw-card"><div class="cw-h"><h2>${dayName(day)}, ${dmy(day)}</h2><span class="st-meta">Bấm ô để mở ca</span></div>
        <div class="cw-wrap"><table class="cw-t"><thead><tr><th></th>${ca.map((s) => html`<th>${s}</th>`)}</tr></thead><tbody>${QUAN.map((b) => html`<tr><th><b>${b.code}</b></th>${ca.map((sh) => oTat(rows.find((r) => r.branch_id === b.id && r.shift === sh)))}</tr>`)}</tbody></table></div>${chuThich(true)}</section>${nhac}`
      : html`<section class="card cw-card"><div class="cw-h"><h2>${BR.code} – ${BR.name}</h2><span class="st-meta">${DSW.size ? `${nDs} / ${mine.length} ca đối soát xong` : `${nXong} / ${mine.length} phiếu xong`}</span></div>
        <div class="ccn-3">${mine.map(the)}</div>${chuThich(DSW.size > 0)}</section>
      ${nhac}
      ${debtSection(DEBT, mine.filter((s) => s.report_id).map((s) => ({ report_id: s.report_id, day, shift: s.shift })), { title: 'Khách nợ trong ngày', foot: 'Khoản nợ của các ngày trước: quản lý xem ở Quản lý ca › Công nợ.' })}`}`;
  return {
    title: 'Chốt ca',
    html: html`<div class="page-head"><div><h1>Chốt ca</h1><div class="sub">Xem từng ngày${isManager() ? ': nhân viên chốt ca, quản lý đối soát' : ''}. Bấm vào ngày để xem lịch tháng.</div></div></div><div class="stack" style="max-width:1200px;gap:12px">${body}</div>`,
    mount(root) {
      $$('.cw-c[data-b], .ca-mo[data-b]').forEach((b) => b.addEventListener('click', async () => {
        if (b.dataset.id) return go(b.dataset.ds ? `/ca/doi-soat?id=${b.dataset.id}&tab=${b.dataset.tab || 'viec'}` : `/ca/phieu?id=${b.dataset.id}`);   // người đối soát → trang đối soát của ca
        const d = b.dataset.d, cam = d === day ? khongMo(rows.find((r) => String(r.branch_id) === b.dataset.b && r.shift === b.dataset.s) || {}) : cuQua(d);
        if (cam) { showSaved(cam, true); return; }
        if (!confirm(`Mở phiếu chốt ca ${b.dataset.s} ngày ${dmy(d)}${d < vnToday() ? ' (phiếu bổ sung)' : ''}?`)) return;
        b.disabled = true;
        try { const id = await rpc('app_ca_open', { p_branch: Number(b.dataset.b), p_date: d, p_shift: b.dataset.s }); go(`/ca/phieu?id=${id}`); }
        catch (e) { b.disabled = false; showSaved(e.message, true); }
      }));
      lichThang(root || document, { day, today, quan: tat ? QUAN : QUAN.filter((b) => b.id === cn), b: tat ? null : cn || null, mgr: isManager(), link: (d) => q({ ngay: d }) });
    },
  };
}

// Lịch tháng của thanh chọn ngày: đọc khi mở (tháng đang xem + tháng trước), nhớ lại trong trang; lỗi thì báo một dòng, vẫn chọn ngày được.
function lichThang(root, A) {
  const box = $('#ccn-lich', root), btn = $('#ccn-ngay', root); if (!box || !btn) return;
  const kho = new Map(), dang = new Set(); let mo = false, th = A.day.slice(0, 7);
  const cong = (t, k) => { const [y, m] = t.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); };
  const cuoi = (t) => `${t}-${String(oLich(t).cuoi).padStart(2, '0')}`;
  const doc = async (t) => { if (dang.has(t)) return; dang.add(t); const f = addDays(`${cong(t, -1)}-01`, -6), k = addDays(cuoi(t), 6);
    const L = await lich(f < START ? START : f, k > A.today ? A.today : k, A.b); dang.delete(t); kho.set(t, soPhieu(L)); if (mo) ve(); };
  const loai = (S, d) => A.quan.flatMap((b) => { const c = chuaDung(S.coNgay.get(b.id), d, A.today); return b.ca.map((s) => loaiO(S.o.get(`${b.id}|${d}|${s}`) || null, { d, today: A.today, chua: c })); });
  function ve(f) {
    btn.setAttribute('aria-expanded', String(mo)); if (!mo) { box.innerHTML = ''; return; }
    const S = kho.get(th), { dau, cuoi: n } = oLich(th), [y, m] = th.split('-').map(Number), tr = cong(th, -1), st = dang.has(th) ? 'dang' : S ? 'xong' : 'loi', g = f || (box.contains(document.activeElement) ? document.activeElement.id : '');
    const ngay = Array.from({ length: n }, (_, i) => { const d = `${th}-${String(i + 1).padStart(2, '0')}`, K = S && d <= A.today && d >= START ? loai(S, d) : [], z = mauNgay(K), c = chuaXong(K), ms = K.filter((k) => k === 'miss').length, khoa = d > A.today || d < START;
      const nho = ['done', 'ok'].includes(z) ? '✓' : A.mgr ? (c ? `${c} ca` : '') : ms ? `thiếu ${ms}` : z === 'dang' ? 'đang' : '';
      return html`<a class="ccn-o z-${z} ${khoa ? 'khoa' : ''}" id="ccn-o${i + 1}" data-ccnd="${d}" ${khoa ? html`aria-disabled="true"` : html`href="${A.link(d)}"`} ${d === A.day ? html`aria-current="date"` : ''} aria-label="${thuNgay(d, A.today)}${K.length ? `: ${CHU[z]}${c ? `, ${c} ca chưa xong` : ''}` : ''}">${i + 1}${nho ? html`<small>${nho}</small>` : ''}</a>`; });
    let nTr = 0; if (S && tr >= START.slice(0, 7)) for (let i = 1; i <= oLich(tr).cuoi; i++) { const d = `${tr}-${String(i).padStart(2, '0')}`; if (d >= START && d <= A.today) nTr += chuaXong(loai(S, d)); }
    box.innerHTML = str(html`<div class="ccn-lich" role="dialog" aria-label="Chọn ngày" data-th="${th}" data-doc="${st}"><div class="ccn-th"><button type="button" class="ccn-mui" id="ccn-thtr" ${th <= START.slice(0, 7) ? 'disabled' : ''} aria-label="Tháng trước">◀</button><b>Tháng ${m}/${y}</b><button type="button" class="ccn-mui" id="ccn-thsau" ${th >= A.today.slice(0, 7) ? 'disabled' : ''} aria-label="Tháng sau">▶</button></div>
      <div class="ccn-7">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => html`<b>${x}</b>`)}${Array.from({ length: dau }, () => html`<span></span>`)}${ngay}</div>
      ${st === 'dang' ? html`<div class="st-meta">Đang đọc trạng thái của tháng…</div>` : st === 'loi' ? html`<div class="st-meta">Chưa đọc được trạng thái của tháng này. Vẫn chọn ngày được.</div>` : ''}
      <div class="ccn-cg">${(A.mgr ? [['miss', 'thiếu phiếu'], ['wait', 'chưa đối soát / đang chốt'], ['kt', 'chờ kế toán'], ['hold', 'QL đã bấm Hoàn thành'], ['done', 'xong']] : [['miss', 'thiếu phiếu'], ['dang', 'đang chốt'], ['ok', 'đã chốt']]).map(([k, t]) => html`<span><i class="z-${k}"></i>${t}</span>`)}</div>
      ${nTr ? html`<button type="button" class="ccn-kh" id="ccn-kh">Tháng ${Number(tr.slice(5))} còn ${nTr} ca chưa xong ▸</button>` : ''}</div>`);
    if (g) box.querySelector(`#${g}`)?.focus({ preventScroll: true });
  }
  const sang = (t, f) => { th = t; if (!kho.get(t)) { kho.delete(t); doc(t); } ve(f); };
  const bat = (v) => { mo = v; if (v) sang(A.day.slice(0, 7)); else ve(); };
  btn.addEventListener('click', () => bat(!mo));
  $$('[data-lich]', root).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); bat(true); btn.scrollIntoView({ block: 'nearest' }); }));
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation();
    if (b.id === 'ccn-thtr') sang(cong(th, -1), b.id); else if (b.id === 'ccn-thsau') sang(cong(th, 1), b.id); else if (b.id === 'ccn-kh') sang(cong(th, -1), 'ccn-thsau'); });
  const ngoai = (e) => { if (!btn.isConnected) { document.removeEventListener('click', ngoai); return; } if (mo && !box.contains(e.target) && !btn.contains(e.target)) bat(false); };
  const phim = (e) => { if (!btn.isConnected) { document.removeEventListener('keydown', phim); return; } if (e.key === 'Escape' && mo) { bat(false); btn.focus(); } };
  document.addEventListener('click', ngoai); document.addEventListener('keydown', phim);
}

const chuThich = (ds) => html`<details class="ccn-ct"><summary>Chú thích</summary>
  ${ds ? html`<div class="cw-lg"><span class="cw-c ds-done">Đã đối soát xong</span><span class="cw-c ds-hold">QL đã bấm Hoàn thành, còn thiếu dấu / chờ Chủ duyệt</span><span class="cw-c ds-wait">QL chưa đối soát xong</span><span class="cw-c ds-kt">Chờ kế toán</span></div>` : ''}
  <div class="cw-lg">${ds ? '' : html`<span class="cw-c ok">Xong</span>`}<span class="cw-c warn">Đang chốt</span><span class="cw-c none">Chưa mở</span><span class="cw-c miss">Thiếu phiếu</span><span class="st-meta">TM / CK: tiền mặt / chuyển khoản lệch (âm = thiếu, dương = dư). Đỏ: khách nợ chưa trả · xanh: đã trả (ghi ca trả) · xanh dương: ca thu nợ. Thiếu phiếu: ngày đã qua mà chưa có phiếu (quán 7 ngày liền không có phiếu nào thì không tính).</span></div>
  ${ds ? html`<div class="cw-lg cw-lgds st-meta"><b>Đối soát:</b> Việc ✓ xong · – còn việc &nbsp;|&nbsp; Tiền ⏳ chờ kế toán · 🔴 ô đỏ (mở ca / doanh thu / nợ) · 🔵 chờ xác nhận Fabi · 🟡 chưa bấm Hoàn thành · 🟠 còn chênh lệch chờ xử lý · ✓ xong. Bấm thẻ để đối soát ca đó.</div>` : ''}</details>`;
const CCN_CSS = html`<style>
  #ccn-lich:empty { display: none; }
  .ccn-bar { position: relative; display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; }
  .ccn-h { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; } .ccn-d { display: flex; gap: 6px; align-items: center; }
  .ccn-mui, .ccn-ng { min-height: 44px; border: 1px solid var(--line-strong); background: var(--card); color: var(--ink); border-radius: 10px; font: inherit; cursor: pointer; }
  .ccn-mui { width: 44px; padding: 0; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; font-size: 14px; } .ccn-mui.tat, .ccn-mui:disabled { opacity: .4; cursor: default; }
  .ccn-ng { scroll-margin-top: 110px; min-width: 190px; padding: 4px 14px; font-weight: 700; white-space: nowrap; } .ccn-ng[aria-expanded="true"] { border-color: var(--primary); background: var(--caramel-soft); }
  .ccn-ve { font-weight: 600; min-height: 44px; display: inline-flex; align-items: center; } .ccn-h .cw-con, .ccn-dem { margin-left: auto; font-size: 14px; } .ccn-dem { color: var(--muted); } .ccn-dem .neg { color: #b91c1c; }
  .ccn-do { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; } .ccn-dl { display: flex; flex-wrap: wrap; gap: 8px; } .ca-mo, .ccn-them { font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 6px 12px; border-radius: 10px; cursor: pointer; text-align: left; }
  .ca-mo.miss { background: var(--off-bg); border: 1px solid #f3b4ad; color: #991b1b; } .ca-mo.dang { background: var(--warn-bg); border: 1px solid #f6d58a; color: var(--warn-ink); } .ccn-them { border: 0; background: none; color: var(--primary); text-decoration: underline; padding: 6px 4px; }
  .ccn-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } .cw-c.ccn-the { min-height: 150px; padding: 12px 14px; gap: 4px; font-size: 14px; }
  .ccn-t { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; } .ccn-t b { font-size: 16px; } .ccn-t small { font-size: 12px; font-weight: 600; white-space: nowrap; }
  .ccn-nut { margin-top: auto; min-height: 40px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-weight: 700; background: rgba(255, 255, 255, .78); border: 1px solid rgba(0, 0, 0, .08); } .ccn-the.ds-done .ccn-nut { color: #166534; }
  .ccn-lich { position: absolute; top: calc(100% + 6px); left: 14px; z-index: 20; width: 372px; max-width: calc(100% - 28px); background: var(--card); border: 1px solid var(--line-strong); border-radius: 12px; padding: 12px; box-shadow: 0 10px 28px rgba(43, 29, 20, .16); display: flex; flex-direction: column; gap: 10px; }
  .ccn-th { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .ccn-7 { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; font-variant-numeric: tabular-nums; } .ccn-7 > b { text-align: center; font-size: 12px; color: var(--muted); font-weight: 600; }
  .ccn-o { min-height: 44px; border: 2px solid transparent; border-radius: 8px; font-weight: 600; line-height: 1.15; display: flex; flex-direction: column; align-items: center; justify-content: center; text-decoration: none; color: var(--muted); } .ccn-o small { font-size: 11px; } .ccn-o[aria-current="date"] { border-color: var(--ink); } .ccn-o.khoa { opacity: .4; }
  .z-miss { background: #fee2e2; color: #991b1b; } .z-wait, .z-dang { background: #fff1c7; color: #6b4a00; } .z-kt { background: #ece4f7; color: #47307a; } .z-hold { background: #dbe9fb; color: #123f7a; } .z-done { background: #1f8a4c; color: #fff; } .z-ok { background: var(--ok-bg); color: var(--ok-ink); }
  .ccn-cg { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--muted); } .ccn-cg i { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; } .ccn-kh { border: 0; border-radius: 8px; min-height: 44px; font: inherit; font-weight: 600; text-align: left; padding: 4px 12px; background: #fff1c7; color: #6b4a00; cursor: pointer; }
  .ccn-ct summary { cursor: pointer; color: var(--muted); font-size: 14px; min-height: 32px; } .ccn-ct .cw-lg { margin-top: 6px; }
  @media (max-width: 640px) { .ccn-d { flex: 1 1 100%; } .ccn-ng { flex: 1 1 auto; min-width: 0; } .ccn-h .cw-con, .ccn-dem { margin-left: 0; } .ccn-3 { grid-template-columns: minmax(0, 1fr); } .cw-c.ccn-the { min-height: 0; } .ccn-nut { margin-top: 4px; } .ccn-dl > * { flex: 1 1 100%; } .ccn-lich { position: static; width: 100%; max-width: 100%; box-shadow: none; } }
</style>`;

// Đối soát về Chốt ca: ký hiệu dòng Tiền (giống Đối soát Fabi)
const TSYM = { kt: '⏳', red: '🔴', xn: '🔵', ht: '🟡', lech: '🟠', ok: '✓' };   // 🟠: anh Tiến chốt 23/11
const TTXT = { kt: 'chờ kế toán', red: 'còn ô đỏ (mở ca / doanh thu / nợ)', xn: 'chờ xác nhận Fabi', ht: 'chưa bấm Hoàn thành', lech: 'còn chênh lệch chờ xử lý / chờ Chủ duyệt', ok: 'xong' };
// Anh Tiến 28/11: xếp loại ô ca theo AI đang giữ việc (chỉ hiển thị — đọc đúng trạng thái máy chủ trả, không đổi luật).
//   done = đã đối soát xong · kt = chờ kế toán · wait = quản lý còn việc (dấu phần việc, ô đỏ, xác nhận Fabi, bấm Hoàn thành)
//   hold = quản lý đã bấm Hoàn thành, còn: mục tiền thiếu dấu (🟠), Chủ duyệt x2
const DSLB = { hold: 'QL đã đối soát', wait: 'QL chưa đối soát', kt: 'Chờ kế toán' };
const X2 = 'Chờ duyệt x2';
export function dsKind(x) {
  if (x.recon === 'hoan_thanh') return { k: 'done', why: [] };
  const t = x.tien?.st, thieu = x.viec?.thieu || [];
  if (t === 'kt') return { k: 'kt', why: [] };
  if (thieu.some((v) => v !== X2) || (!x.viec?.xong && !thieu.length) || !['lech', 'ok'].includes(t)) return { k: 'wait', why: [] };
  const why = [];
  if (t === 'lech') why.push((x.tien?.thieu || []).length ? 'Thiếu dấu: ' + x.tien.thieu.join(', ') : 'Còn mục tiền chưa có dấu');   // 28/11: ghi đúng dấu đang thiếu (không ca nào "chờ tiền về")
  if (thieu.includes(X2)) why.push(X2);
  return { k: 'hold', why: why.length ? why : ['Chờ hoàn tất'] };
}
const WSTYLE = html`<style>
  .cw-c.cw-c.ds-done { background: #1f8a4c; border-color: #1f8a4c; color: #fff; } .cw-c.cw-c.ds-done .cw-st, .cw-c.cw-c.ds-done .cw-m, .cw-c.cw-c.ds-done .cw-m span { color: #fff; } .cw-c.cw-c.ds-done .cw-m .neg { color: #ffd9d4; }
  .cw-c.cw-c.ds-hold { background: #dbe9fb; border-color: #7fa9e3; color: #123f7a; }
  .cw-c.cw-c.ds-wait { background: #fff1c7; border-color: #e6bd4a; color: #6b4a00; }
  .cw-c.cw-c.ds-kt { background: #ece4f7; border-color: #b79ee0; color: #47307a; }
  .cw-why { display: block; font-size: 12px; font-weight: 700; line-height: 1.3; }
  .cw-mo { display: inline-block; align-self: flex-start; font-size: 11.5px; font-weight: 700; line-height: 1.4; border-radius: 6px; padding: 1px 6px; margin: 1px 0; background: var(--ok-bg); color: var(--ok-ink); white-space: normal; overflow-wrap: anywhere; } .cw-mo.muon, .cw-mo.chua { background: var(--warn-bg); color: var(--warn-ink); } .cw-mo.khong { background: var(--off-bg); color: var(--off-ink); }
  .cw-kt { display: inline-block; align-self: flex-start; font-size: 11.5px; font-weight: 800; line-height: 1.4; border-radius: 6px; padding: 1px 6px; margin: 2px 0; background: var(--warn-bg); color: var(--warn-ink); border: 1px solid var(--warn-line); white-space: normal; overflow-wrap: anywhere; } .cw-vt { display: flex; flex-wrap: wrap; gap: 0 8px; opacity: .85; }
  .cw-dv, .cw-dt { font-size: 12px; font-weight: 600; line-height: 1.35; }
  .cw-con { font-size: 14px; padding: 8px 10px; border-radius: 8px; background: var(--warn-bg, #fff7e6); border: 1px solid var(--warn-line, #f3d19c); overflow-wrap: anywhere; }
  .cw-lgds { font-size: 12px; }
  .cw-card { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .cw-h { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; } .cw-h h2 { margin: 0; font-size: 17px; }
  .cw-wrap { overflow-x: auto; }
  .cw-t { width: 100%; min-width: 620px; border-collapse: separate; border-spacing: 5px; table-layout: fixed; }
  .cw-t thead th { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); font-weight: 700; }
  .cw-t thead th:first-child { width: 58px; }
  .cw-t tbody th { text-align: left; font-size: 13px; font-weight: 400; color: var(--ink-2); }
  .cw-t tbody th b { display: block; } .cw-t tbody th span { font-size: 11px; color: var(--muted); }
  .cw-t td { padding: 0; vertical-align: top; height: 1px; } .cw-na { text-align: center; color: var(--muted); }
  .cw-c { width: 100%; height: 100%; min-height: 56px; border-radius: 10px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; align-items: stretch; justify-content: flex-start; font: inherit; cursor: pointer; border: 1px solid var(--line); text-align: left; }
  .cw-c.ok { background: var(--ok-bg); border-color: #b7d8ab; color: var(--ok-ink); } .cw-c.warn { background: var(--warn-bg); border-color: #f6d58a; color: var(--warn-ink); }
  .cw-c.none { background: #fff; color: var(--muted); } .cw-c.miss { background: var(--off-bg); border-color: #f3b4ad; color: #991b1b; }
  .cw-st { font-size: 14px; font-weight: 800; } .cw-m { display: flex; flex-direction: column; font-size: 13px; font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; line-height: 1.3; }
  .cw-m .neg, .cw-h .neg { color: #b91c1c; } .cw-m .pos { color: var(--ok-ink); }
  .cw-lg { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; } .cw-lg .cw-c { width: auto; height: auto; min-height: 0; padding: 2px 8px; font-size: 12px; font-weight: 700; cursor: default; }
  /* rà soát 20/11: điện thoại thấy đủ 3 ca, không phải vuốt ngang */
  @media (max-width: 560px) { .cw-t { border-spacing: 3px; min-width: 0; } .cw-c { padding: 6px 5px; overflow-wrap: anywhere; } .cw-t thead th:first-child { width: 42px; } .cw-st { font-size: 12.5px; } .cw-m { font-size: 11.5px; } }
</style>`;

export const STYLE = html`<style>
  .ca-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  @media (max-width: 560px) { .ca-grid { grid-template-columns: minmax(0, 1fr); } }
  .ca-shift { text-align: left; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; cursor: pointer; font: inherit; color: var(--ink); }
  .ca-shift:hover { border-color: var(--primary); box-shadow: 0 2px 8px rgba(0,0,0,.06); }
  .ca-shift-top { display: flex; justify-content: space-between; gap: 6px; align-items: baseline; }
  .ca-time, .ca-who { font-size: 12px; color: var(--muted); }
  .ca-diff { font-size: 12px; font-weight: 600; color: var(--ink-2); }
  .ca-date { display: grid !important; grid-template-columns: 48px minmax(0, 1fr) 48px auto; align-items: center; }
  .ca-date .btn { min-width: 44px; padding: 0; }
  @media (max-width: 560px) { .ca-date { grid-template-columns: 48px minmax(0, 1fr) 48px; } .ca-date .ca-date-input { grid-column: 1 / -1; width: 100% !important; } }
</style>`;
