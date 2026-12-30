// Bước 41 — Chốt ca mới (anh Tiến chốt 12/11/2026): 1 người chốt chính, gõ số theo đúng thứ tự trên phiếu Fabi,
// web tự kiểm tra từng bước; người khác trong ca chỉ giúp phần nhận hàng. Máy chủ kiểm tra lại khi GỬI (app__ca_part_check).
import { render as rerender, can, state } from './app.js?v=2026.12.30.4';
import { CV_CSS, mountCover } from './nghi_thay.js?v=2026.12.30.4';
import { rpc, sb } from './sb.js?v=2026.12.30.4';
import { bindMoneyInputs, chiaDeu, compressImage, dmy, dt, fmt, noKind, noName, parseMoney, signed, traNoFabi } from './tien.js?v=2026.12.30.4';
import { $, $$, dialog, flash, go, html, raw, showSaved, str } from './ui.js?v=2026.12.30.4';
import { noiChu } from './noi_tien.js?v=2026.12.30.4';
import { moNhap, theoDoi, xoaNhap } from './ca_nhap.js?v=2026.12.30.4';
import { gioLa, khoaGio } from './gio_ca_tinh.js?v=2026.12.30.4';

import { SHIFT_CSS, shiftFabiFields, shiftMoneyTable, collapseMoves, expandMoves, newExchangeKey, periodError, kindSeg, oneSeg, bindKindSeg, EXCH_LABEL, EXCH_DIRS, exchSigns, debtWhoSel, DEBT_GRP } from './ca_chung.js?v=2026.12.30.4';

const BUCKET = 'phieu-ca';
const XEM_LAI = 'Bước Nhân viên: xem lại giờ của';
const GOI_DAU = 1000000;
// Nội dung từng bước theo mã (B[mã], stepError); thứ tự hiện ra theo ORDER — ghi hết các khoản tiền (Thu chi) TRƯỚC khi đối chiếu
// chuyển khoản hotline, để không phải lùi lại khi thu chi / khách trả tiền mượn bằng chuyển khoản làm lệch (anh Tiến chốt 12/11/2026)
const LABEL = ['Nhận chốt ca', 'Ai làm ca', 'Phiếu Fabi', 'Khách nợ trong ca', 'Chuyển khoản hotline', 'Thu chi trong ca', 'Số cốc', 'Kết quả tiền', 'Bàn giao', 'Kết quả tiền & gửi phiếu'];
// Bước 77 (anh Tiến chốt 13/11): phiếu chia 2 phần — ① PHẦN VIỆC (Ai làm ca · Số cốc · Bàn giao & nhận hàng) làm trước,
// ② PHẦN TIỀN (Fabi · Khách nợ · Thu chi · Chuyển khoản · Kết quả tiền · Kiểm tra) mở khi xong phần việc. Nhận hàng không chặn phần tiền.
const ORDER_ALL = [0, 1, 6, 8, 2, 3, 5, 4, 9];   // bước 84: gộp Kết quả tiền (7) vào bước cuối (9)   // cơ sở dùng Fabi bỏ bước Số cốc (mã 6) — số cốc lấy theo file Fabi (bước 49)
const VIEC = [1, 8]; const TIEN = [11, 12];
const hm = (x) => (x ? String(x).slice(0, 5) : '');
const sum = (a, f) => (a || []).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

// Ghép giờ trên phiếu với ngày làm việc (qua nửa đêm → ngày hôm sau)
function toDT(date, time) {
  if (!time) return null;
  if (time >= '05:00') return `${date} ${time}`;
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
  return `${d.toISOString().slice(0, 10)} ${time}`;
}

// 30/11: giờ về bằng / trước giờ đến thì không cho qua (cùng luật máy chủ, tệp 227). Ca Tối về sau nửa đêm, tới 02:00, là hợp lệ.
export function loiGio(s, shift) {
  const ph = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const a = ph(s.time_in), b = ph(s.time_out);
  if (a == null || b == null || b > a || (shift === 'Tối' && b <= 120 && b !== a)) return '';
  return `Giờ về của ${s.name} (${hm(s.time_out)}) phải sau giờ đến (${hm(s.time_in)}).${b < 60 ? ` ${hm(s.time_out)} là nửa đêm, buổi trưa phải ghi 12:${hm(s.time_out).slice(3)}.` : ''}`;
}

const SMALL = 5000;   // lệch nhỏ: máy chủ tự tạo phiếu khi Hoàn thành (tệp 190)
const chieu = (m) => (Number(m.amount) > 0 ? 1 : Number(m.amount) < 0 ? -1 : Number(m.sign || m.chieu) > 0 ? 1 : -1);   // Thu 1 / Chi -1; chưa có số thì theo nút đang chọn
const gioNgay = (x) => { const z = String(x).replace('T', ' '); return `${z.slice(11, 16)} ${dmy(z.slice(0, 10))}`; };

export async function renderNew(R0, P, SH, o = {}) {   // o.dau: dòng đầu phiếu (Mở ca đầu giờ — tệp 309)
  const R = R0;
  const managerClose = can('doi_soat');
  // bước 134: 3 câu không phụ thuộc nhau → hỏi cùng lúc (trước: lần lượt)
  const [KTS, categories, debtPeople] = await Promise.all([
    rpc('app_ca_kt_state', { p_id: R0.id }).then((x) => ({ x }), () => null),   // lỗi = chưa có bước 44 → coi như cần Fabi
    managerClose ? rpc('app_fin_types') : [],
    rpc('app_ca_debt_people', { p_branch: R0.branch_id }).catch(() => []),   // bước 133: menu Người nợ
  ]);
  const fabiBranch = KTS ? !!KTS.x?.need : true;
  const ORDER = [0, 1, 8, 11, 12];
  LABEL[11] = 'Tiền'; LABEL[12] = 'Kiểm tra';
  const STEPS = ORDER.map((k) => LABEL[k]);
  const firstTien = ORDER.findIndex((k) => TIEN.includes(k)); const lastViec = firstTien - 1;
  const partOf = (i) => (VIEC.includes(ORDER[i]) ? 'viec' : TIEN.includes(ORDER[i]) ? 'tien' : '');
  const PT = Object.fromEntries((P.parts || []).map((p) => [p.part, p]));
  const first = R.shift === R.first_shift;
  const hand = R.cash_hand || null;
  const key = 'cm:' + R.id;
  let mem = {}; try { mem = JSON.parse(sessionStorage.getItem(key) || '{}'); } catch (_) { /* bỏ qua */ }
  const tienMine = !!PT.tien?.mine; const tienOther = PT.tien?.claimed_by && !PT.tien?.mine;
  const waiting = tienMine && PT.tien?.done_at;   // đã gửi, còn chờ phần nhận hàng của người khác

  const NH = tienMine && !waiting ? await moNhap(R) : null;   // tệp 241: bản nháp gõ dở
  let N = null;   // mount() gán
  // Dữ liệu đang sửa
  const V = {
    step: tienMine && !waiting ? Math.min(STEPS.length - 1, Math.max(1, Number(mem.step) || 1)) : 0,
    staff: (R.staff || []).map((s) => ({ ...s, worked: s.worked === undefined ? true : !!s.worked,
      // bước 74: gợi ý giờ theo LỊCH TUẦN của từng người (ca đã xếp, vd FULL TIME); người không có lịch ca này để trống
      time_in: s.time_in || (s.source === 'lich' ? (s.sched?.start ? hm(s.sched.start) : SH ? hm(SH.start) : null) : null),
      time_out: s.time_out || (s.source === 'lich' ? (s.sched?.end ? hm(s.sched.end) : SH ? hm(SH.end) : null) : null) })),
    open: (R.forced_start || R.rev_start || (first ? R.work_date + ' 06:45' : '')).replace(' ', 'T').slice(0, 16), close: (R.rev_end || '').replace(' ', 'T').slice(0, 16), checked: false,
    f: { ipos_opening: num(R.ipos_opening), total_revenue: num(R.total_revenue), pos_transfer: num(R.pos_transfer), pos_cash: num(R.pos_cash),
      pos_debt: num(R.pos_debt), cash_counted: num(R.cash_counted), pos_diff: num(R.pos_diff) },
    sign: Number(R.pos_diff) < 0 ? -1 : 1,
    opening_note: R.opening_note || '', debts: (R.debts || []).map((d) => ({ ...d })), reported_transfer: num(R.reported_transfer), transfer_note: R.transfer_note || '',
    moves: collapseMoves(R.moves || []).map((m, i) => { const saved = mem.categories?.[i]; return {...m, ...(m.kind === 'doi_tien' ? {} : { sign: chieu(m) }), category: saved && saved.kind === m.kind && saved.amount === m.amount && saved.note === m.note && saved.category !== 'x' ? saved.category : undefined, ly_do: saved && saved.kind === m.kind && saved.amount === m.amount && saved.note === m.note ? saved.ly_do : undefined}; }), noMoves: !!mem.noMoves, cups: num(R.cups), diff_note: R.diff_note || '',
    handover: (R.handover || []).map((h) => ({ ...h })), tried: false, gaps: {}, gioOk: mem.gioOk || {},
  };
  // tệp 241: mở lại bản nháp. Dòng nợ / bàn giao đã đổi ở nơi khác (đã thu, đã thành việc, đã xoá) thì theo máy chủ
  const NHAP = ['staff', 'open', 'close', 'f', 'sign', 'opening_note', 'debts', 'reported_transfer', 'transfer_note', 'moves', 'noMoves', 'cups', 'diff_note', 'handover', 'gioOk', 'hoXoa', 'noBiet'];   // noBiet: mã mọi dòng nợ màn hình này đã từng thấy
  const chup = () => JSON.stringify(Object.fromEntries(NHAP.map((k) => [k, V[k] ?? null])));
  V.noBiet = (R.debts || []).map((d) => d.id);
  const noR = V.noBiet, nenNhap = NH?.data ? { debts: V.debts, handover: V.handover } : null;
  if (NH?.data) {
    NHAP.forEach((k) => { if (NH.data[k] !== undefined && NH.data[k] !== null) V[k] = NH.data[k]; });
    ['reported_transfer', 'cups'].forEach((k) => { if (k in NH.data) V[k] = NH.data[k]; });
    const theo = (L, goc, khoa) => [...L.filter((x) => !x.id || goc.some((z) => z.id === x.id)).map((x) => goc.find((z) => z.id === x.id && z[khoa]) || x), ...goc.filter((z) => z[khoa] && !L.some((x) => x.id === z.id))];
    V.debts = theo(V.debts || [], nenNhap.debts, 'closed_at');
    // nợ máy chủ có mà lúc ghi nháp chưa từng thấy (khách trả thiếu sinh nợ mới) → giữ; đã từng thấy mà nháp không còn = người dùng cố ý xoá
    if (Array.isArray(NH.data.noBiet)) { V.debts.push(...nenNhap.debts.filter((z) => !NH.data.noBiet.includes(z.id) && !V.debts.some((x) => x.id === z.id))); V.noBiet = [...new Set([...NH.data.noBiet, ...noR])]; }
    V.handover = theo(V.handover || [], nenNhap.handover, 'task_id');
  }
  // Giờ lạ (tệp 235, anh Tiến chọn "A" 30/11): trùng giờ với phiếu khác đã gửi, giờ ngoài ca, đến sớm / về muộn bất thường → báo, tích "Đúng giờ này" rồi mới đi tiếp. Đổi giờ thì phải xem lại.
  let KH = null;   // giờ của mọi người trong phiếu ở phiếu khác cùng ngày. null = chưa đọc được (máy chủ chưa có hàm, mạng lỗi) → bỏ qua phần trùng giờ, vẫn chốt ca được
  const gioCa = { shift: R.shift, start: SH?.start, end: SH?.end, branch_id: R.branch_id };
  const laCua = (s) => (s.worked ? gioLa(s, gioCa, KH) : []);
  const daXem = (s) => { const la = laCua(s); return !la.length || V.gioOk[s.employee_id] === khoaGio(s, la); };
  const taiGio = async () => { try { KH = await Promise.race([rpc('app_ca_gio_khac', { p_id: R.id, p_emps: V.staff.map((s) => s.employee_id) }), new Promise((_, hong) => setTimeout(() => hong(new Error('chậm')), 4000))]); } catch (_) { /* giữ câu trả lời cũ */ } };
  const gioBox = (s, i) => { const la = laCua(s); return la.length ? html`<div class="cm-gio">${la.map((z) => html`<div>⚠ ${z.chu}</div>`)}<label><input type="checkbox" class="check" data-gio-ok="${i}" ${daXem(s) ? 'checked' : ''}> Đúng giờ này, đã xem lại</label></div>` : ''; };
  const photos = (R.photos || []).filter((p) => p.kind === 'ipos');
  // bước 77: phần việc xong (đã bấm "Xong phần việc", hoặc phiếu đã có số tiền) thì mới mở phần tiền
  V.viecDone = !!mem.viecDone || V.f.ipos_opening !== null || photos.length > 0;
  if (tienMine && !waiting && mem.code != null && ORDER.includes(Number(mem.code))) V.step = ORDER.indexOf(Number(mem.code));
  const HP = { tab: '', q: '' }; let HELP = null;   // bước 48: chọn người làm hộ — mục đang mở, chữ lọc, danh sách nhân viên
  const billSum = () => sum(V.debts.filter(isBill), (d) => d.amount);
  const prevCash = hand && hand.prev_cash !== null && hand.prev_cash !== undefined ? Number(hand.prev_cash) : null;
  const expStart = first ? { v: GOI_DAU, src: 'tiền gối đầu ca sáng' } : prevCash !== null ? { v: prevCash, src: `Tổng tiền ca ${hand.prev_shift} để lại` } : null;
  // khoản khách nợ: kind 'bill' (Nợ trên Fabi) hoặc 'muon' (bước 43: khách mượn tiền quán, ghi ở bước Thu chi)
  // bước 84: thêm Nợ CK (kind 'ck') — Fabi ghi chuyển khoản nhưng khách chưa chuyển → trừ khỏi tiền phải nhận trên hotline
  const isLoan = (d) => d.kind === 'muon'; const isCK = (d) => d.kind === 'ck'; const isBill = (d) => !d.kind || d.kind === 'bill';
  const col = (k, billOnly) => sum((R.open_debts || []).filter((d) => d.closed_report_id === R.id && d.collect_kind === k && (!billOnly || isBill(d))), (d) => d.amount);

  function money() {
    const f = V.f; const colTM = col('tien_mat'); const colTMbill = col('tien_mat', true); const colTMloan = colTM - colTMbill; const colCK = col('chuyen_khoan');
    const colTMfab = traNoFabi(R.work_date) ? colTMbill : 0;   // bước 96: từ 15/11 Fabi không cộng khách trả nợ → không trừ ra
    const loanOut = sum(V.debts.filter(isLoan), (d) => d.amount); const ckOut = sum(V.debts.filter(isCK), (d) => d.amount);
    const sal = sum(V.staff.filter((s) => s.worked), (s) => parseMoney(s.cash_paid) || 0);
    const mvTM = sum(expandMoves(V.moves).filter((m) => m.kind === 'tien_mat'), (m) => m.amount); const mvCK = sum(expandMoves(V.moves).filter((m) => m.kind === 'chuyen_khoan'), (m) => m.amount);
    const op = first ? GOI_DAU : f.ipos_opening;
    const ok = (...k) => k.every((x) => f[x] !== null);
    return {
      colTM, colTMbill, colTMfab, colTMloan, loanOut, ckOut, colCK, sal, mvTM, mvCK,
      sumGap: ok('total_revenue', 'pos_cash', 'pos_transfer', 'pos_debt') ? f.pos_cash + f.pos_transfer + f.pos_debt - f.total_revenue : null,
      diffGap: ok('cash_counted', 'ipos_opening', 'pos_cash', 'pos_diff') ? f.cash_counted - f.ipos_opening - f.pos_cash - colTMfab - f.pos_diff : null,
      tmLeft: ok('cash_counted', 'ipos_opening', 'pos_cash') ? f.cash_counted - op - f.pos_cash - (mvTM - sal - loanOut) - colTM : null,
      ckExp: (f.pos_transfer || 0) + mvCK + colCK - ckOut,
      ckLeft: V.reported_transfer === null || f.pos_transfer === null ? null : V.reported_transfer - f.pos_transfer - mvCK - colCK + ckOut,
      // bước 45: ca chiều / tối mở với tiền gối đầu 1.000.000 → phần dư ca trước để lại là "nộp quỹ khi giao ca" (không phải lệch)
      rutQuy: !first && prevCash !== null && f.ipos_opening === GOI_DAU && prevCash > GOI_DAU ? prevCash - GOI_DAU : 0,
      startBad: expStart && f.ipos_opening !== null && f.ipos_opening !== expStart.v && !(!first && prevCash !== null && f.ipos_opening === GOI_DAU && prevCash > GOI_DAU),
    };
  }

  function payload() {
    return {
      rev_start: R.forced_start || V.open.replace('T', ' '), rev_end: V.close.replace('T', ' '),
      total_revenue: V.f.total_revenue, pos_cash: V.f.pos_cash, pos_transfer: V.f.pos_transfer, cash_counted: V.f.cash_counted,
      ipos_opening: V.f.ipos_opening, opening_cash: V.f.ipos_opening, pos_debt: V.f.pos_debt, pos_diff: V.f.pos_diff,
      opening_note: V.opening_note.trim() || null, reported_transfer: V.reported_transfer, transfer_note: V.transfer_note.trim() || null,
      cups: V.cups, diff_note: V.diff_note.trim() || null,
      moves: expandMoves(V.moves).map((m) => ({ ...m, note: m.note.trim() })),
      staff: V.staff.map((s) => ({ employee_id: s.employee_id, source: s.source, role: s.role || null, worked: !!s.worked, time_in: s.worked ? s.time_in || null : null,
        time_out: s.worked ? s.time_out || null : null, absent_reason: s.worked ? null : (s.absent_reason || '').trim() || null, note: s.note || null, cash_paid: s.worked ? parseMoney(s.cash_paid) : null })),
      handover: V.handover.filter((h) => !h.task_id).map((h) => ({ id: h.id || null, content: h.content || '' })),
      debts: V.debts.map((d) => ({ id: d.id || null, table_name: d.table_name || '', amount: d.amount, note: d.note || '', kind: d.kind || 'bill', grp: d.grp || 'khach' })),
      goods: (R.goods || []).map((g) => ({ item: g.item, qty: g.qty })), goods_status: R.goods_status || null, goods_note: R.goods_note || null,
    };
  }
  let veLai = () => {}, veKhoa = () => {};   // mount() gán hàm vẽ lại
  // Thu nợ / bỏ trả mà mất câu trả lời (mất mạng, hết giờ): không biết máy chủ đã ghi chưa → khoá Lưu + Gửi, đọc lại phiếu rồi mới mở. Nhớ trong phiên (tải lại trang vẫn nhớ).
  // ngo[mã nợ] = { thu, doi (khoản Thu đã đổi thành Thu nợ, để trả lại nếu chưa ghi), daTra }. Chưa thấy ghi thì vẫn nhớ: máy chủ có thể ghi muộn nên lần Lưu sau đọc lại trước.
  const ngoKey = 'cmNgo:' + R.id; let ngo = {}; try { ngo = JSON.parse(sessionStorage.getItem(ngoKey) || '{}'); } catch (_) { /* bỏ qua */ }
  const ngoGhi = () => { try { if (Object.keys(ngo).length) sessionStorage.setItem(ngoKey, JSON.stringify(ngo)); else sessionStorage.removeItem(ngoKey); } catch (_) { /* bỏ qua */ } };
  let khoa = false, dangThu = false;
  const CHUA_BIET = 'Chưa biết khoản thu nợ đã ghi vào máy chủ hay chưa nên tạm khoá Lưu và Gửi. Số đang gõ vẫn còn. Có mạng thì bấm Thử lại.';
  const tuChoi = (e) => /^([0-9A-Z]{5}|PGRST\d+)$/.test(String(e?.code || '')) || (Number(e?.status) >= 400 && Number(e?.status) < 500 && Number(e?.status) !== 408);   // máy chủ từ chối rõ ràng
  const traKhoan = (o) => { const x = o.doi; if (!x) return; const i = x.con ? V.moves.findIndex((m) => m.kind === x.m.kind && m.note === x.m.note && Number(m.amount) === x.con) : -1; if (i >= 0) V.moves[i].amount = x.m.amount; else V.moves.splice(Math.min(x.i, V.moves.length), 0, { ...x.m }); };
  const giaiNgo = (r) => {
    R.open_debts = r.open_debts; V.debts = V.debts.filter((d) => !d.id || (r.debts || []).some((z) => z.id === d.id));
    (r.debts || []).forEach((z) => { if (!V.noBiet.includes(z.id)) { V.noBiet.push(z.id); if (!V.debts.some((d) => d.id === z.id)) V.debts.push({ ...z }); } });
    Object.entries(ngo).forEach(([k, o]) => { const daThu = (r.open_debts || []).some((d) => String(d.id) === k && d.closed_at && d.closed_report_id === R.id);
      if (daThu === o.thu) { delete ngo[k]; if (o.daTra && o.doi) showSaved('Khoản thu nợ vừa được máy chủ ghi xong. Kiểm tra lại, xoá khoản Thu trùng nếu có.', true); } else if (!o.daTra) { traKhoan(o); o.daTra = true; } });
    khoa = false;
  };
  const docLai = async () => { giaiNgo(await rpc('app_ca_get', { p_id: R.id })); };
  async function thuNo(ten, args, doi) {
    const k = String(args.p_debt); ngo[k] = { thu: args.p_kind !== null, doi: doi || null }; ngoGhi(); dangThu = true;
    try { await rpc(ten, args); delete ngo[k]; ngoGhi(); } catch (e) {
      if (tuChoi(e)) { traKhoan(ngo[k]); delete ngo[k]; ngoGhi(); throw e; }
      khoa = true; try { await docLai(); } catch (_) { veKhoa(); throw new Error(CHUA_BIET); }
      veLai(); if (ngo[k]) throw new Error(args.p_kind === null ? 'Chưa bỏ được khoản khách trả. Kiểm tra mạng rồi làm lại.' : 'Khoản thu nợ chưa ghi được. Kiểm tra mạng rồi làm lại.');
    } finally { dangThu = false; }
  }
  if (tienMine && !waiting && Object.keys(ngo).length) giaiNgo(R);
  async function save() {
    if (!tienMine || waiting) return;
    if (dangThu) throw new Error('Đang ghi khoản thu nợ, đợi một chút rồi bấm lại.');
    if (khoa) throw new Error(CHUA_BIET);
    if (Object.keys(ngo).length) { try { await docLai(); } catch (_) { khoa = true; veKhoa(); throw new Error(CHUA_BIET); } }
    const s0 = N ? await N.truoc() : '';
    try {
    const hoGui = V.handover.filter((h) => !h.task_id), p = payload(); let hoBao = '';
    const r = await rpc('app_ca_save', { p_id: R.id, p: V.hoXoa?.length ? { ...p, handover_xoa: V.hoXoa } : p });
    const conDoi = !!N && N.doi(s0);
    if (r.skipped) throw new Error('Bạn không còn nhận phần chốt ca này. Tải lại trang để kiểm tra.');
    if ((r.handover_giu || []).length) {   // tệp 244: dòng đã thành việc trong Công việc — máy chủ giữ nguyên, trả lại màn hình và nói rõ
      r.handover_giu.forEach((g) => { const h = V.handover.find((x) => x.id === g.id); if (h) { h.task_id = g.task_id; h.content = g.content; } else V.handover.push({ id: g.id, content: g.content, task_id: g.task_id }); });
      hoBao = `Dòng bàn giao “${r.handover_giu.map((g) => g.content).join('”, “')}” đã vào Công việc nên không sửa / xoá ở phiếu được — nhờ quản lý xử lý ở Công việc.`;
    }
    V.hoXoa = []; const ho = hoGui; (r.handover_ids || []).forEach((id, i) => { if (ho[i] && id) ho[i].id = id; });
    (r.debt_ids || []).forEach((id, i) => { if (V.debts[i] && id) V.debts[i].id = id; if (id && !V.noBiet.includes(id)) V.noBiet.push(id); });
    try { sessionStorage.setItem(key, JSON.stringify({ step: V.step, noMoves: V.noMoves, viecDone: V.viecDone, categories: V.moves.map(({kind, amount, note, category, ly_do}) => ({kind, amount, note, category, ly_do})), gioOk: V.gioOk })); } catch (_) { /* bỏ qua */ }
    ngoGhi(); N?.xong(r.goc || `${r.at}|${state.me?.account_id || 0}`, conDoi);
    if (hoBao) { veLai(); alert(hoBao); }
    } catch (e) { N?.hong(e); throw e; }
  }

  // ------------------------------------------------------------ các bước
  const moneyIn = (k, val, label) => html`<input class="input money cm-num" data-f="${k}" inputmode="numeric" autocomplete="off" placeholder="0" value="${val === null ? '' : fmt(Math.abs(val))}" aria-label="${label}">`;
  // Khách trả nợ cũ (bill nợ Fabi của ca trước) — chọn được ngay ở bước Phiếu Fabi vì Fabi đã cộng tiền trả nợ vào tiền phải có
  // bước 70: khách nợ quản lý ghi (tên, SĐT), số ngày nợ. Bước 159: khách trả MỘT LẦN — đưa thiếu (ô số tiền nhỏ hơn) thì hỏi,
  // khoản cũ ghi trả đủ, phần còn thiếu thành nợ mới (Nợ TM / Nợ CK) ngay trong ca này.
  const shortOk = (d, amt) => !(amt > 0 && amt < Number(d.amount)) || confirm(`Khách đưa thiếu ${fmt(Number(d.amount) - amt)}. Khoản nợ ${noName(d)} ghi đã trả đủ ${fmt(d.amount)}, phần còn thiếu ${fmt(Number(d.amount) - amt)} ghi thành nợ mới trong ca này (ca sau được nhắc thu). Đồng ý?`);
  const paidAt = (d) => (d.paid_date ? ` ${dmy(d.paid_date).slice(0, 5)}${d.paid_shift ? ' ca ' + d.paid_shift : ''}` : '');
  const dDays = (x) => { const n = Math.max(0, Math.round((Date.parse(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)) - Date.parse(x)) / 864e5)); return n ? `${n} ngày` : 'hôm nay'; };
  const debtPayRow = (d) => html`<div class="cm-person"><div><strong>${noName(d)}</strong>${d.phone ? ` · ${d.phone}` : ''} · ${fmt(d.amount)}đ <span class="st-meta">· ${d.noi ? noiChu(d, { meta: false }) : d.by_ql ? `quản lý ghi ${dmy(d.from_date)}` : `ca ${d.from_shift} ${dmy(d.from_date)}`}${d.closed_at ? '' : ` · ${dDays(d.from_date)}`}${d.note ? ' · ' + d.note : ''}</span></div>
            ${d.closed_at && d.closed_report_id !== R.id ? html`<span class="pill ok">Đã thu ở ca khác</span>`
              : html`<span class="cm-pay">${d.closed_at ? '' : html`<input class="input sm money cm-paidamt" data-paidamt="${d.id}" inputmode="numeric" autocomplete="off" value="${fmt(d.amount)}" aria-label="Số tiền khách trả" title="Trả thiếu thì sửa số này — phần còn lại vẫn nhắc ở ca sau">`}<select class="input sm" data-paid="${d.id}" aria-label="Khách ${d.table_name} trả chưa"><option value="">Chưa trả</option>
                <option value="tien_mat" ${d.closed_at && d.collect_kind === 'tien_mat' ? 'selected' : ''}>Trả bằng tiền mặt</option><option value="chuyen_khoan" ${d.closed_at && d.collect_kind === 'chuyen_khoan' ? 'selected' : ''}>Trả bằng chuyển khoản</option></select></span>`}</div>`;
  // bước 113: khách đã trả nợ trong ca — 1 dòng như Thu / Chi, đứng đầu danh sách
  const paidRow = (d) => html`<div class="sc-row cm-paid"><span class="sc-kt"><b>Thu nợ</b>${oneSeg([['tien_mat', 'TM'], ['chuyen_khoan', 'CK']], d.collect_kind, false, 'Khách trả bằng')}<select data-paid="${d.id}" hidden aria-hidden="true"><option value="">Chưa trả</option><option value="tien_mat" ${d.collect_kind === 'tien_mat' ? 'selected' : ''}>TM</option><option value="chuyen_khoan" ${d.collect_kind === 'chuyen_khoan' ? 'selected' : ''}>CK</option></select></span>
    <input class="input money" value="${fmt(d.amount)}" disabled aria-label="Số tiền khách trả"><button type="button" class="btn secondary danger" data-unpay="${d.id}" aria-label="Bỏ khoản thu nợ">×</button>
    <span class="sc-full st-meta">${noName(d)} · ${d.noi ? `nợ ${noiChu(d, { meta: false })}` : d.by_ql ? `quản lý ghi ${dmy(d.from_date)}` : `nợ ca ${d.from_shift} ${dmy(d.from_date)}`}${d.note ? ' · ' + d.note : ''}</span></div>`;
  const oldBills = () => (R.open_debts || []).filter((d) => isBill(d) && !(d.closed_at && d.closed_report_id !== R.id));
  // bước 75: anh chốt "nhắc chung nợ + mượn" — danh sách khách trả ở bước Phiếu Fabi hiện cả khách mượn tiền két
  const oldAll = () => (R.open_debts || []).filter((d) => !(d.closed_at && d.closed_report_id !== R.id));
  function fabiChecks() {
    const c = money(); const out = []; let bad = false;
    if (V.f.ipos_opening !== null && expStart) {
      out.push(c.startBad ? html`<div>🔴 Số dư đầu <b>${fmt(V.f.ipos_opening)}</b> khác ${expStart.src} (<b>${fmt(expStart.v)}</b>), lệch <b>${signed(V.f.ipos_opening - expStart.v)}</b> — quản lý sẽ kiểm tra khi đối soát</div>`
        : c.rutQuy ? html`<div>✅ Số dư đầu <b>${fmt(GOI_DAU)}</b> (tiền gối đầu) — phần dư <b>${fmt(c.rutQuy)}</b> của ${expStart.src.toLowerCase()} tính là <b>nộp quỹ khi giao ca</b></div>`
        : html`<div>✅ Số dư đầu đúng bằng ${expStart.src} (<b>${fmt(expStart.v)}</b>)</div>`);
    } else if (V.f.ipos_opening !== null && hand && hand.state === 'cho_ca_truoc') out.push(html`<div>⏳ Ca ${hand.prev_shift} chưa gửi phiếu nên chưa so được số dư đầu — web sẽ so khi ca ${hand.prev_shift} gửi.</div>`);
    if (c.sumGap !== null) {
      if (c.sumGap === 0) out.push(html`<div>✅ Chuyển khoản + Tiền mặt + Nợ = <b>${fmt(V.f.total_revenue)}</b> = Doanh thu NET</div>`);
      else { bad = true; out.push(html`<div>🔴 Chuyển khoản + Tiền mặt + Nợ = <b>${fmt(V.f.total_revenue + c.sumGap)}</b>, khác Doanh thu NET <b>${fmt(V.f.total_revenue)}</b>. Bạn gõ nhầm 1 số, xem lại phiếu.</div>`); }
    }
    if (c.diffGap !== null) {
      const lhs = V.f.cash_counted - V.f.ipos_opening - V.f.pos_cash - c.colTMfab;
      if (c.diffGap === 0) out.push(html`<div>✅ Tổng tiền − Số dư đầu − Tiền mặt${c.colTMfab ? ' − khách trả nợ tiền mặt' : ''} = <b>${signed(lhs)}</b> = Tiền chênh lệch</div>`);
      else { bad = true; out.push(html`<div>🔴 Tổng tiền − Số dư đầu − Tiền mặt${c.colTMfab ? ' − khách trả nợ tiền mặt' : ''} = <b>${signed(lhs)}</b>, khác Tiền chênh lệch <b>${signed(V.f.pos_diff)}</b>.${!traNoFabi(R.work_date) ? ' Bạn gõ nhầm 1 số, xem lại phiếu.' : (() => { const hit = oldBills().filter((d) => !d.closed_at && Number(d.amount) === c.diffGap);
          return hit.length ? html`<br>💡 Có thể khách <b>bàn ${hit.map((d) => d.table_name).join(' / ')}</b> (${fmt(c.diffGap)}) đã trả nợ tiền mặt — chọn "Trả bằng tiền mặt" ở mục <b>Khách trả nợ cũ</b> ngay bên dưới.`
            : oldBills().length ? ' Bạn gõ nhầm 1 số, hoặc có khách trả nợ cũ bằng tiền mặt (chọn ở mục Khách trả nợ cũ bên dưới).' : ' Bạn gõ nhầm 1 số, xem lại phiếu.'; })()}</div>`); }
    }
    return { h: out.length ? html`<div class="alert ${bad ? 'error' : c.startBad ? 'warn' : 'ok'} cm-checks">${out}</div>` : '', bad, all: Object.values(V.f).every((x) => x !== null) };
  }
  // Khung so sánh chuyển khoản hotline (vẽ lại riêng khi gõ)
  function ckBox() {   // bước 113: gọn 1 dòng — phép tính đầy đủ nằm ở Bảng tiền của ca
    const c = money(); const bad = c.ckLeft !== null && c.ckLeft !== 0;
    if (V.reported_transfer === null) return html`<div class="st-meta">Phải thấy trên hotline: <b>${fmt(c.ckExp)}</b> (dòng "Phải có / phải nhận" của bảng tiền).</div>`;
    return html`<div class="alert ${bad ? 'error' : 'ok'}" style="margin:0">${bad ? html`🔴 Phải thấy trên hotline <b>${fmt(c.ckExp)}</b>, bạn nhập <b>${fmt(V.reported_transfer)}</b> — lệch <b>${signed(c.ckLeft)}</b>. Cộng lại các giao dịch trên hotline; quên khoản Thu / Chi chuyển khoản hoặc Báo nợ CK thì thêm ở mục Các khoản tiền của ca.` : html`✅ Khớp — phải thấy trên hotline <b>${fmt(c.ckExp)}</b>`}</div>
      ${bad ? html`<label class="pc-f"><span>Ghi chú (không bắt buộc)</span><input class="input" id="cm-ck-note" value="${V.transfer_note}" placeholder="vd: 1 khách chuyển nhầm sang tài khoản khác"></label>` : ''}`;
  }
  // bước 84: một dòng thu / chi (tiền mặt hoặc chuyển khoản)
  const mvRow = (m, i) => html`<div class="cm-person"><div class="cm-ph"><div class="cm-seg"><button type="button" data-mt="${i}" data-v="-1" aria-pressed="${(m.sign || (Number(m.amount) > 0 ? 1 : -1)) < 0}">Chi ra</button><button type="button" data-mt="${i}" data-v="1" aria-pressed="${(m.sign || (Number(m.amount) > 0 ? 1 : -1)) > 0}">Thu vào</button></div>
      <button type="button" class="btn sm secondary danger" data-mx="${i}">Xóa</button></div>
    <div class="cm-line2"><input class="input sm" data-mv="${i}" data-k="note" value="${m.note || ''}" placeholder="${m.kind === 'chuyen_khoan' ? 'Nội dung, vd: hoàn tiền khách huỷ đơn' : 'Nội dung, vd: mua đá'}"><input class="input sm money" data-mv="${i}" data-k="amount" inputmode="numeric" value="${m.amount ? fmt(Math.abs(m.amount)) : ''}" placeholder="Số tiền"></div></div>`;
  // bước 84: bảng tính chi tiết từng dòng (bước Kết quả tiền & gửi phiếu)
  function resultBox() {
    const c = money(); const op = first ? GOI_DAU : V.f.ipos_opening;
    const paidOld = (R.open_debts || []).filter((d) => d.closed_report_id === R.id);
    const tmIn = V.moves.filter((m) => m.kind === 'tien_mat' && Number(m.amount) > 0); const tmOut = V.moves.filter((m) => m.kind === 'tien_mat' && Number(m.amount) < 0);
    const ckIn = V.moves.filter((m) => m.kind === 'chuyen_khoan' && Number(m.amount) > 0); const ckOutMv = V.moves.filter((m) => m.kind === 'chuyen_khoan' && Number(m.amount) < 0);
    const salRows = V.staff.filter((s) => s.worked && parseMoney(s.cash_paid) > 0);
    const sg = (n) => (Number(n) < 0 ? '−' : Number(n) > 0 ? '+' : '') + fmt(Math.abs(Number(n) || 0));
    const row = (l, v, cls = '') => html`<div class="${cls}">${l}</div><div class="${cls}">${v}</div>`;
    const sub = (list) => list.map(([l, v]) => row(l, fmt(Math.abs(v)), 'cm-sub'));
    const tmChi = sum(tmOut, (m) => m.amount) - c.sal; const tmThu = sum(tmIn, (m) => m.amount);
    const ckChi = sum(ckOutMv, (m) => m.amount); const ckThu = sum(ckIn, (m) => m.amount);
    const tmMust = op + V.f.pos_cash + c.colTM + tmThu + tmChi - c.loanOut;
    const paidOf = (k) => paidOld.filter((d) => d.collect_kind === k).map((d) => [`${noName(d)} (${d.noi || `${d.by_ql ? 'QL ghi' : 'ca ' + (d.from_shift || '')} ${dmy(d.from_date).slice(0, 5)}`})`, d.amount]);
    return html`<div class="cm-real">
      <div class="cm-rc"><div class="pc-sub" style="margin:0">TIỀN MẶT PHẢI CÓ TRONG KÉT</div><div class="st-meta" style="margin:2px 0 6px">= Số dư đầu + Doanh thu TM + Khách trả nợ TM + Thu TM − Chi TM − Nợ TM mới</div><div class="kv">
        ${row(first ? 'Số dư đầu ca (tiền gối đầu)' : 'Số dư đầu ca (Phiếu Fabi)', fmt(op))}
        ${row('+ Doanh thu tiền mặt (Phiếu Fabi)', fmt(V.f.pos_cash), 'cm-p')}
        ${row('+ Khách trả nợ tiền mặt (Phiếu Fabi)', fmt(c.colTM), 'cm-p')}${sub(paidOf('tien_mat'))}
        ${row('+ Thu tiền mặt (Thu chi)', fmt(tmThu), 'cm-p')}${sub(tmIn.map((m) => [m.note, m.amount]))}
        ${row('− Chi tiền mặt (Thu chi)', sg(tmChi), 'cm-m')}${sub(tmOut.map((m) => [m.note, m.amount]))}${sub(salRows.map((s) => [`Lương ${s.name} (trả tiền mặt)`, parseMoney(s.cash_paid)]))}
        ${row('− Nợ TM mới (Khách nợ)', sg(-c.loanOut), 'cm-m')}${sub(V.debts.filter(isLoan).map((d) => [d.table_name, d.amount]))}
        ${row('= PHẢI CÓ TRONG KÉT', fmt(tmMust), 'cm-t')}${row('Đếm thực tế (Tổng tiền)', fmt(V.f.cash_counted))}</div>
        <div class="alert ${c.tmLeft === 0 ? 'ok' : 'error'}" style="margin-top:6px"><b>${c.tmLeft === 0 ? 'Tiền mặt: KHỚP ✓' : 'Tiền mặt: LỆCH ' + signed(c.tmLeft)}</b></div></div>
      <div class="cm-rc"><div class="pc-sub" style="margin:0">CHUYỂN KHOẢN PHẢI NHẬN TRÊN HOTLINE</div><div class="st-meta" style="margin:2px 0 6px">= Doanh thu CK + Khách trả nợ CK + Thu CK − Chi CK − Nợ CK mới</div><div class="kv">
        ${row('+ Doanh thu chuyển khoản (Phiếu Fabi)', fmt(V.f.pos_transfer), 'cm-p')}
        ${row('+ Khách trả nợ chuyển khoản (Phiếu Fabi)', fmt(c.colCK), 'cm-p')}${sub(paidOf('chuyen_khoan'))}
        ${row('+ Thu chuyển khoản (Thu chi)', fmt(ckThu), 'cm-p')}${sub(ckIn.map((m) => [m.note, m.amount]))}
        ${row('− Chi chuyển khoản (Thu chi)', sg(ckChi), 'cm-m')}${sub(ckOutMv.map((m) => [m.note, m.amount]))}
        ${row('− Nợ CK mới (Khách nợ)', sg(-c.ckOut), 'cm-m')}${sub(V.debts.filter(isCK).map((d) => [d.table_name, d.amount]))}
        ${row('= PHẢI NHẬN TRÊN HOTLINE', fmt(c.ckExp), 'cm-t')}${row('Hotline nhân viên cộng', fmt(V.reported_transfer))}</div>
        <div class="alert ${c.ckLeft === 0 ? 'ok' : 'error'}" style="margin-top:6px"><b>${c.ckLeft === 0 ? 'Chuyển khoản: KHỚP ✓' : 'Chuyển khoản: LỆCH ' + signed(c.ckLeft)}</b></div></div>
      <div class="cm-rc cm-rt"><div class="kv">${row('Doanh thu NET (Phiếu Fabi)', fmt(V.f.total_revenue))}${row(`= Tiền mặt ${fmt(V.f.pos_cash)} + CK ${fmt(V.f.pos_transfer)} + Nợ HĐ ${fmt(V.f.pos_debt)}`, '', 'cm-sub')}</div></div></div>`;
  }
  // Việc #8 (anh Tiến 26/11): việc bàn giao chưa xong LUÔN hiện cho ca sau — máy chủ (app_ca_get → carried) đã mang theo mọi việc chưa xong của
  // các ca trước cùng cơ sở; web hiện ngay khi mở phiếu (bước đầu, cả người không chốt ca), nhắc gọn ở các bước khác, đầy đủ ở bước Bàn giao.
  // Anh chọn B (26/11): việc đã chuyển vào Công việc (task_id) ca sau cũng bấm "Đã xong" được — máy chủ tệp 181 đóng luôn thẻ Công việc.
  const carriedLeft = () => (R.carried || []).filter((h) => !h.done_at);
  function carriedBox(ed) {
    const L = R.carried || []; if (!L.length) return '';
    const left = carriedLeft().length;
    return html`<section class="cm-carried stack" id="cm-carried" style="gap:8px"><h3 style="margin:0">Việc chưa xong từ ca trước <span class="st-meta">(${left ? `còn ${left} việc` : 'đã xong hết'})</span></h3>
      ${L.map((h) => html`<div class="cm-person cm-ho-old" data-ho-old="${h.id}"><div>${h.content}<div class="st-meta">Ca ${h.from_shift} ${dmy(h.from_date)}${h.created_by_name ? ' · ' + h.created_by_name + ' ghi' : ''}${h.task_id && !h.done_at ? ' · cũng có trong Công việc' : ''}${h.done_at && h.done_by_name ? ' · ' + h.done_by_name + ' báo xong' : ''}</div></div>
        <div class="cm-ph">${h.done_at ? html`<span class="pill ok">Đã xong</span>` : html`<span class="pill warn">Chưa xong</span>`}
          ${ed ? html`<button type="button" class="btn sm ${h.done_at ? 'secondary' : ''}" data-hodone="${h.id}" data-undo="${h.done_at ? 1 : ''}">${h.done_at ? 'Bỏ đánh dấu' : 'Đã xong'}</button>` : ''}</div></div>`)}
      <div class="st-meta">Việc chưa xong tự hiện ở các ca sau cho tới khi làm xong.</div></section>`;
  }
  const carriedNhac = () => { const n = carriedLeft().length; return n ? html`<div class="alert warn cm-ho-nhac" style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0">
      <span><strong>Còn ${n} việc chưa xong từ ca trước</strong> <span class="st-meta">· xem ở bước Bàn giao</span></span><button type="button" class="btn sm secondary" data-shift-step="1">Xem việc ›</button></div>` : ''; };
  const B = {
    0: () => html`<div class="st-meta">Mỗi ca chỉ <strong>1 người chốt chính</strong>, chịu trách nhiệm cả phiếu. Hàng kho tổng tới thì nhận ở trang <b>Nhận hàng hoá</b> (không cần phiếu chốt ca).</div>
      <div class="kv"><div>Cơ sở</div><div>${R.branch_code || ''} ${R.branch_name || ''}</div><div>Ca</div><div>${R.shift} · ${dmy(R.work_date)}</div></div>
      ${R.an_tien ? html`<div class="alert info" data-an-tien>Bạn không có ca ở quán này ngày này nên phần tiền được ẩn.</div>` : ''   /* tệp 345: máy chủ không gửi tiền cho người ngoài ca; bấm nhận chốt ca là thấy lại đủ */}
      ${tienOther ? html`<div class="alert info"><strong>${PT.tien.claimed_name}</strong> đang chốt ca này (nhận lúc ${dt(PT.tien.claimed_at)}). Hàng kho tổng tới thì nhận ở trang Nhận hàng hoá.</div>
        ${P.can_claim ? html`<button type="button" class="btn secondary" id="cm-force">Nhận lại việc chốt ca này</button>` : ''}`
        : html`${ngoaiLich() ? html`<div class="alert warn cm-ngoailich" style="margin:0">Bạn <b>không có tên trong lịch ca ${R.shift} ở ${R.branch_code || ''}</b> hôm nay. Xem lại đúng cơ sở bạn đang làm trước khi bấm “Tôi chốt ca này” — đổi ca vẫn chốt được bình thường. <a href="#/ca?ngay=${R.work_date}">Chọn cơ sở khác ›</a></div>` : ''}
          <button type="button" class="btn" id="cm-claim">Tôi chốt ca này</button>`}`,
    1: () => html`<div class="st-meta">Danh sách lấy sẵn từ lịch. Chỉ sửa chỗ khác thực tế.</div>
      ${V.staff.length ? '' : html`<div class="st-meta">Lịch chưa xếp ai cho ca này — thêm người làm bên dưới.</div>`}
      ${notInCa() ? html`<div class="alert info cm-notinca" style="margin:0">Bạn <b>không có tên trong lịch</b> ca này ở <b>${R.branch_code || ''}</b> (có thể quản lý chưa đổi kịp lịch). Nếu bạn làm ca này, thêm tên mình ở mục <b>THÊM NGƯỜI LÀM HỘ</b> bên dưới; người có tên mà nghỉ thì bấm <b>Nghỉ</b> và ghi lý do.</div>` : ''}
      ${V.staff.map((s, i) => html`<div class="cm-person"><div class="cm-ph"><div><strong>${s.code} – ${s.name}</strong> <span class="st-meta">${s.role || ''}${s.source === 'lich' ? '' : ' · làm hộ / phát sinh'}</span>
          ${Number(s.cash_paid) > 0 ? html` <span class="pill info">Trả lương tiền mặt</span>` : ''}</div>
        <div class="cm-seg" role="group" aria-label="${s.name} có làm không"><button type="button" data-w="${i}" data-v="1" aria-pressed="${s.worked}">Có làm</button><button type="button" data-w="${i}" data-v="0" aria-pressed="${!s.worked}">Nghỉ</button></div></div>
        ${s.worked ? html`<div class="cm-times"><label>Đến <input class="input sm" type="time" data-t="${i}" data-k="time_in" value="${s.time_in || ''}"></label><label>Về <input class="input sm" type="time" data-t="${i}" data-k="time_out" value="${s.time_out || ''}"></label>
            ${Number(s.cash_paid) > 0 ? html`<label>Đã trả lương tiền mặt <input class="input sm money" data-cash="${i}" inputmode="numeric" placeholder="0" value="${s.cash_paid ? fmt(parseMoney(s.cash_paid)) : ''}" style="width:120px"></label>` : ''}
            ${s.source !== 'lich' ? html`<button type="button" class="btn sm secondary danger" data-rm="${i}">Bỏ</button>` : ''}</div><div data-gio-box="${i}">${gioBox(s, i)}</div>`
          : html`<input class="input sm" data-reason="${i}" placeholder="Lý do nghỉ (bắt buộc)" value="${s.absent_reason || ''}">`}</div>`)}
      <div class="cm-hp"><div class="pc-sub" style="margin:0">THÊM NGƯỜI LÀM HỘ</div>
        <div class="cm-seg cm-hp-tabs" role="group" aria-label="Chọn nhóm nhân viên"><button type="button" data-hp="in" aria-pressed="${HP.tab === 'in'}">Nhân viên trong quán</button><button type="button" data-hp="old" aria-pressed="${HP.tab === 'old'}">Nhân viên cũ</button><button type="button" data-hp="out" aria-pressed="${HP.tab === 'out'}">Người ngoài / thử việc</button></div>
        ${HP.tab ? html`<input class="input sm" id="cm-helper" maxlength="60" placeholder="${HP.tab === 'out' ? 'Gõ tên người ngoài, hoặc người thử việc chưa có trên web' : 'Lọc theo tên hoặc mã (không cần dấu)'}" aria-label="${HP.tab === 'out' ? 'Tên người ngoài / thử việc' : 'Lọc người làm hộ'}" value="${HP.q}" autocomplete="off">
          <div id="cm-help-list" class="cm-hlist"><span class="st-meta">Đang tải danh sách…</span></div>` : ''}</div>
      ${hasCover() ? html`<div class="alert info" style="margin:0"><b>Có nghỉ / làm thay trong ca.</b> Nội dung đã được ghi ngay trong bước Nhân viên; quản lý tổng tiếp tục phân loại sau.</div>` : html`<div class="st-meta">Không có người nghỉ hoặc làm thay trong ca.</div>`}`,
    2: () => {
      const ch = fabiChecks();
      return html`<div class="st-meta">Chụp phiếu chốt ca Fabi trước, rồi gõ <strong>lần lượt từ trên xuống</strong> đúng như trên phiếu.</div>
        <div class="cm-phrow"><div class="cm-photos">${photos.map((p) => html`<figure class="cm-thumb" data-path="${p.path}"><a target="_blank" rel="noopener" aria-label="Xem ảnh to"><img alt="Ảnh phiếu Fabi" loading="lazy"></a><button type="button" class="ph-del" data-id="${p.id}" aria-label="Xóa ảnh">×</button></figure>`)}</div>
          <div class="cm-phact">${photos.length ? html`<span class="pill ok">Đã có ${photos.length} ảnh ✓</span>` : ''}
            <label class="btn sm secondary">📷 ${photos.length ? 'Chụp thêm ảnh' : 'Chụp phiếu chốt ca Fabi'}<input type="file" id="cm-photo" accept="image/*" multiple hidden></label><span class="st-meta" id="cm-ph-st"></span></div></div>
        ${shiftFabiFields([
          ['Số dư đầu', moneyIn('ipos_opening', V.f.ipos_opening, 'Số dư đầu')],
          ['Doanh thu (NET)', moneyIn('total_revenue', V.f.total_revenue, 'Doanh thu NET')],
          ['Chuyển khoản', moneyIn('pos_transfer', V.f.pos_transfer, 'Chuyển khoản')],
          ['Tiền mặt', moneyIn('pos_cash', V.f.pos_cash, 'Tiền mặt')],
          ['Nợ trên phiếu', moneyIn('pos_debt', V.f.pos_debt, 'Nợ'), 'Không có dòng này thì nhập 0'],
          ['Tổng tiền thực đếm', moneyIn('cash_counted', V.f.cash_counted, 'Tổng tiền'), 'Số tiền thực tế trong két'],
          ['Tiền chênh lệch trên phiếu', html`<div class="cm-signed"><div class="cm-seg"><button type="button" data-sign="1" aria-pressed="${V.sign > 0}" aria-label="Dương">+</button><button type="button" data-sign="-1" aria-pressed="${V.sign < 0}" aria-label="Âm">−</button></div>${moneyIn('pos_diff', V.f.pos_diff, 'Tiền chênh lệch')}</div>`, 'Dòng cuối phiếu, có dấu + hoặc −'],
        ])}
        <div id="cm-checks">${ch.h}</div>
        ${expStart ? html`<label class="pc-f" id="cm-open-wrap" ${money().startBad ? '' : 'hidden'}><span>Ghi chú số dư đầu khác ${expStart.src} (không bắt buộc)</span><input class="input" id="cm-open-note" value="${V.opening_note}" placeholder="vd: chủ rút 500.000 lúc 14:00"></label>` : ''}`;
    },
    3: () => {   // bước 113: báo nợ gọn — mỗi khoản 1 dòng như Thu / Chi; TM / CK = bàn đã bấm thanh toán trên Fabi mà khách chưa trả
      // chặng 6.4 (anh Tiến chốt 23/11): mỗi khoản chọn Nợ khách (chỉ ghi chú khách / bàn) hoặc Nợ khác (chọn người nếu biết; chưa rõ thì quản lý phân loại ở bước 1 đối soát ca)
      const debtWho = (d, i) => { const kh = !d.grp || d.grp === 'khach'; const dis = d.closed_at ? 'disabled' : ''; const picked = !kh && debtPeople.some((p) => p.name === d.table_name);
        return html`<div class="sc-full sc-two cm-dwrap"><span class="sc-seg cm-dgrp" role="group" aria-label="Nợ khách hay nợ khác">${[['khach', 'Nợ khách'], ['khac', 'Nợ khác']].map(([k, l]) => html`<button type="button" data-dg="${i}" data-v="${k}" class="${(kh ? 'khach' : 'khac') === k ? 'on' : ''}" aria-pressed="${(kh ? 'khach' : 'khac') === k}" ${dis}>${l}</button>`)}</span>
          ${kh ? '' : raw(debtWhoSel(d, debtPeople, `data-dwho="${i}" ${dis}`, true))}
          ${picked ? '' : html`<input class="input" data-db="${i}" data-k="table_name" value="${d.table_name || ''}" placeholder="${kh ? 'Khách / bàn 5 (ghi chú)' : 'Ai nợ, nợ gì (vd: anh Tiến lấy 100k)'}" aria-label="${kh ? 'Khách hoặc bàn' : 'Ai nợ'}" ${dis}>`}<input class="input" data-db="${i}" data-k="note" value="${d.note || ''}" placeholder="SĐT, hẹn trả (không bắt buộc)" aria-label="Ghi chú nợ" ${dis}></div>
          ${kh ? '' : html`<span class="sc-full st-meta">${picked ? html`Vào <b>${DEBT_GRP[d.grp] || DEBT_GRP.khac}</b>` : html`Quản lý sẽ <b>phân loại</b> (Chủ / Người nhà / Kho tổng) ở bước 1 đối soát ca`} · ca sau không nhắc · quản lý thu ở Công nợ</span>`}`; };
      const c = money(); const pd = V.f.pos_debt || 0;
      return html`${V.debts.map((d, i) => html`<div class="sc-row cm-debt"><span class="sc-kt"><b>Báo nợ</b><span class="sc-seg" role="group" aria-label="Loại nợ">${[['muon', 'TM'], ['ck', 'CK'], ['bill', 'HĐ']].map(([k, l]) => html`<button type="button" data-dk="${i}" data-v="${k}" class="${(d.kind || '') === k ? 'on' : ''}" aria-pressed="${(d.kind || '') === k}" ${d.closed_at ? 'disabled' : ''}>${l}</button>`)}</span></span>
          <input class="input money" data-db="${i}" data-k="amount" inputmode="numeric" value="${d.amount ? fmt(d.amount) : ''}" placeholder="Số tiền" aria-label="Số tiền nợ" ${d.closed_at ? 'disabled' : ''}>
          ${d.closed_at ? html`<span class="pill ok">Đã thu${paidAt(d)}</span>` : html`<button type="button" class="btn secondary danger" data-dbx="${i}" aria-label="Xóa khoản nợ">×</button>`}
          ${debtWho(d, i)}</div>`)}
        ${V.debts.length ? html`<span class="st-meta"><b>TM / CK</b>: bàn đã bấm thanh toán tiền mặt / chuyển khoản trên Fabi mà khách chưa trả (hoặc khách mượn tiền mặt). <b>HĐ</b>: Fabi ghi nợ. Ca sau được nhắc thu.</span>` : ''}
        ${V.debts.length || pd ? html`<div class="alert ${billSum() === pd ? 'ok' : 'warn'}" id="cm-debt-sum" style="margin:0">${billSum() === pd ? '✅' : '⚠️'} Nợ HĐ đã ghi <b>${fmt(billSum())}</b> ${billSum() === pd ? '=' : '≠'} Nợ trên phiếu Fabi (${fmt(pd)})
          ${c.loanOut ? html`<br>Nợ TM <b>${fmt(c.loanOut)}</b> → trừ tiền két` : ''}${c.ckOut ? html`<br>Nợ CK <b>${fmt(c.ckOut)}</b> → trừ tiền hotline` : ''}</div>` : ''}`;
    },
    4: () => html`<div class="st-meta">Cộng các giao dịch chuyển khoản <strong>đã nhận trên hotline</strong> trong ca rồi nhập tổng.</div>
        <label class="pc-f"><span>Tổng chuyển khoản đã nhận trên hotline</span><input class="input money" id="cm-hot" inputmode="numeric" autocomplete="off" value="${V.reported_transfer === null ? '' : fmt(V.reported_transfer)}"></label>
        <div id="cm-ck-box">${ckBox()}</div>`,
    5: () => {   // bước 84: thu chi chia 2 phần — tiền mặt / chuyển khoản; Nợ TM / Nợ CK ghi ở bước Khách nợ
      const c = money(); const tm = V.moves.map((m, i) => [m, i]).filter(([m]) => m.kind !== 'chuyen_khoan'); const ck = V.moves.map((m, i) => [m, i]).filter(([m]) => m.kind === 'chuyen_khoan');
      return html`<div class="st-meta">Ghi các khoản <b>thu / chi trong ca</b> — chỉ chọn Thu / Chi và ghi nội dung, quản lý phân loại sau. Không cần ảnh hóa đơn. <b>Két thiếu tiền không ghi ở đây</b> (web tự tính chênh lệch).</div>
        <h3 style="margin:6px 0 0">1. Tiền mặt (trong két)</h3>
        <div class="st-meta">Tiền mặt lấy ra từ két để chi, hoặc bỏ thêm vào két (kể cả quản lý rút ra). Trả lương tiền mặt (người hỗ trợ, nhân viên cũ, người ngoài) thì ghi <b>Chi ra</b>, nội dung <b>"Chi lương + tên"</b>.</div>
        ${tm.map(([m, i]) => mvRow(m, i))}
        ${c.sal ? html`<div class="cm-person" style="background:var(--line-soft)"><div>Lương trả tiền mặt <span class="st-meta">(đã ghi ở bước Ai làm ca)</span></div><div class="st-meta">${fmt(c.sal)}đ</div></div>` : ''}
        <div class="pc-line"><button type="button" class="btn sm secondary" id="cm-add-move">+ Thêm khoản tiền mặt</button></div>
        <h3 style="margin:12px 0 0">2. Chuyển khoản (tài khoản hotline)</h3>
        <div class="st-meta">Tiền chuyển đi từ hotline (hoàn tiền khách huỷ đơn, trả tiền hàng…) hoặc tiền vào hotline không phải bán hàng.</div>
        ${ck.map(([m, i]) => mvRow(m, i))}
        <div class="pc-line"><button type="button" class="btn sm secondary" id="cm-add-ckmove">+ Thêm khoản chuyển khoản</button></div>
        ${V.moves.length ? '' : html`<label class="pc-line" style="gap:6px"><input type="checkbox" class="check" id="cm-nomoves" ${V.noMoves ? 'checked' : ''}> Ca này không có thu chi</label>`}
        <div class="st-meta">Nợ TM / Nợ CK <b>không ghi ở đây</b> — ghi ở bước "Khách nợ trong ca".</div>`;
    },
    6: () => html`<label class="pc-f"><span>Số cốc bán trong ca</span><input class="input" id="cm-cups" inputmode="numeric" value="${V.cups ?? ''}" placeholder="0"></label>`,
    8: () => html`${carriedBox(true)}
      <h3 style="margin:0">Bàn giao cho ca sau <span class="st-meta">(không bắt buộc)</span></h3>
      ${V.handover.map((h, i) => html`<div class="cm-line2" style="grid-template-columns:minmax(0,1fr) auto"><textarea class="input" rows="2" data-ho="${i}" placeholder="Việc ca sau làm tiếp / thiết bị / vệ sinh / sự cố" ${h.task_id ? 'disabled' : ''}>${h.content || ''}</textarea>
        ${h.task_id ? html`<span class="pill warn">Đã vào Công việc</span>` : html`<button type="button" class="btn sm secondary danger" data-hox="${i}" aria-label="Xóa">×</button>`}</div>`)}
      <div><button type="button" class="btn sm secondary" id="cm-add-ho">+ Thêm việc bàn giao</button></div>
      ${nhanHang()}`,
    9: () => {   // bước 84: gộp Kết quả tiền + Kiểm tra lần cuối; lệch không bắt ghi lý do — quản lý tự chốt khi đối soát
      const w = V.staff.filter((s) => s.worked); const ho = V.handover.filter((h) => (h.content || '').trim());
      return html`${resultBox()}
        <label class="pc-f" style="display:flex;flex-direction:column;gap:4px;align-items:stretch"><span>Ghi chú cho quản lý (không bắt buộc)</span><textarea class="input" id="cm-diff-note" rows="2" placeholder="vd: thối nhầm cho khách bàn 3">${V.diff_note}</textarea></label>
        <div class="alert warn" style="margin:0">Lệch <b>không cần ghi lý do</b> — quản lý sẽ kiểm tra và chốt khi đối soát.</div>
        <div class="cm-person"><div>① Phần việc ✓ <span class="st-meta">· ${w.length} người làm (${w.map((s) => s.name).join(', ')})${ho.length ? ` · ${ho.length} việc bàn giao` : ''}</span></div></div>
        <div class="st-meta">Đọc lại một lượt rồi bấm <b>GỬI PHIẾU</b>.</div>
        ${CV_CSS}<section class="stack" id="cm-cv" style="gap:8px" hidden></section>`;
    },
  };
  const hasCover = () => V.staff.some((x) => !x.worked || x.source !== 'lich');
  // việc #11 (tệp 182): người chốt không có tên trong danh sách ca (quản lý chưa đổi kịp lịch) → nhắc tự thêm tên mình
  const notInCa = () => tienMine && !managerClose && !!state.me?.employee_id && !V.staff.some((x) => Number(x.employee_id) === Number(state.me.employee_id));
  // tệp 335 (anh Tiến chốt 22/12): trước khi nhận chốt — người không có tên trong lịch ca này thấy rõ đang ở cơ sở nào (không chặn: đổi ca vẫn chốt được)
  const ngoaiLich = () => !tienMine && !managerClose && !!state.me?.employee_id && !V.staff.some((x) => Number(x.employee_id) === Number(state.me.employee_id));
  // tệp 335: số dư đầu trùng đúng tiền ca trước của CƠ SỞ KHÁC để lại → hỏi lại "bạn đang làm ở cơ sở nào?" (không chặn). Máy chủ chỉ trả
  // tên cơ sở trùng, không trả số tiền của cơ sở khác; lỗi mạng / máy chủ chưa có hàm → bỏ qua, chốt tiếp như cũ.
  const CS = { amt: null, list: [] };
  const csCan = () => tienMine && !waiting && !first && V.f.ipos_opening !== null && V.f.ipos_opening > 0 && V.f.ipos_opening !== GOI_DAU
    && !(expStart && V.f.ipos_opening === expStart.v) && V.csOk !== V.f.ipos_opening;
  async function coSoDung() {   // true = chốt tiếp ở phiếu này; false = dừng lại (đóng hộp, hoặc đã chuyển sang phiếu cơ sở khác)
    if (!csCan()) return true;
    const amt = V.f.ipos_opening;
    if (CS.amt !== amt) {
      try { CS.list = (await Promise.race([rpc('app_ca_so_du_khac', { p_id: R.id, p_amount: amt }), new Promise((_, hong) => setTimeout(() => hong(new Error('chậm')), 4000))])) || []; CS.amt = amt; }
      catch (_) { return true; }
    }
    if (!CS.list.length) return true;
    return new Promise((xong) => {
      const d = dialog(html`<form class="stack cs-dlg" style="gap:12px;max-width:460px" id="cs-f"><h2 style="margin:0">Bạn đang làm ở cơ sở nào?</h2>
        <p style="margin:0">Số dư đầu <b>${fmt(amt)}</b> bạn vừa nhập trùng đúng tiền <b>${CS.list.map((b) => `ca ${b.prev_shift} của ${b.branch_code}`).join(' / ')}</b> để lại${expStart && hand ? html`, còn ca ${hand.prev_shift} của <b>${R.branch_code}</b> để lại <b>${fmt(expStart.v)}</b>` : ''}.</p>
        <p class="st-meta" style="margin:0">Hôm nay bạn làm ở ${CS.list.map((b) => b.branch_code).join(' / ')} (đổi ca) thì bấm chuyển: số đã nhập, ảnh phiếu Fabi, thu chi, việc bàn giao được mang sang; bạn xem lại người làm ca rồi gửi. Phiếu ${R.branch_code} trở về như chưa ai chốt.</p>
        <div id="cs-err"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${CS.list.map((b) => html`<button type="button" class="btn" data-cs-to="${b.branch_id}">Chuyển sang phiếu ${b.branch_code}</button>`)}
          <button type="button" class="btn secondary" id="cs-giu">Vẫn chốt ${R.branch_code}</button></div></form>`);
      let chon = false;
      d.addEventListener('close', () => { if (!chon) xong(false); });   // đóng hộp (Esc) = đứng lại bước này, bấm tiếp thì hỏi lại
      d.querySelector('#cs-giu').onclick = () => { chon = true; V.csOk = amt; d.close(); xong(true); };
      d.querySelectorAll('[data-cs-to]').forEach((b) => { b.onclick = async () => {
        const to = CS.list.find((x) => String(x.branch_id) === b.dataset.csTo); const nut = [...d.querySelectorAll('button')]; nut.forEach((x) => { x.disabled = true; });
        try {
          await save();   // số đang gõ vào phiếu này trước, máy chủ mang sang phiếu đúng trong một lệnh
          const nid = await rpc('app_ca_doi_co_so', { p_id: R.id, p_branch: to.branch_id });
          chon = true; N?.tat(); xoaNhap(R.id);
          try { sessionStorage.removeItem(key); sessionStorage.setItem('cm:' + nid, JSON.stringify({ step: 1, viecDone: true })); } catch (_) { /* bỏ qua */ }
          d.close(); flash(`Đã chuyển sang phiếu ca ${R.shift} ${to.branch_code}. Xem lại người làm ca rồi gửi phiếu.`); go(`/ca/phieu?id=${nid}`); xong(false);
        } catch (e) { nut.forEach((x) => { x.disabled = false; }); d.querySelector('#cs-err').innerHTML = str(html`<div class="alert error">${e.message || String(e)}</div>`); }
      }; });
    });
  }
  const cats = () => Array.isArray(categories) ? categories : categories.cats || categories.categories || [];
  function ledgerRow(m, i) {
    const exchange = m.kind === 'doi_tien'; const positive = chieu(m) > 0;
    return html`<div class="sc-row ${exchange ? 'sc-exchange' : ''}">
      ${exchange ? html`<span class="sc-kt"><strong>${EXCH_LABEL}</strong><span class="sc-seg" role="group" aria-label="Chiều luân chuyển">${EXCH_DIRS.map(([k, l]) => html`<button type="button" data-xdir="${i}" data-v="${k}" class="${(m.dir || 'tm_ck') === k ? 'on' : ''}" aria-pressed="${(m.dir || 'tm_ck') === k}">${l}</button>`)}</span></span>` : html`<span class="sc-kt">${kindSeg(positive ? 'thu' : 'chi', m.kind === 'chuyen_khoan' ? 'ck' : 'tm')}<select data-mkind="${i}" hidden aria-hidden="true"><option value="chi_tm" ${!positive && m.kind === 'tien_mat' ? 'selected' : ''}>Chi · tiền mặt</option><option value="chi_ck" ${!positive && m.kind === 'chuyen_khoan' ? 'selected' : ''}>Chi · chuyển khoản</option><option value="thu_tm" ${positive && m.kind === 'tien_mat' ? 'selected' : ''}>Thu · tiền mặt</option><option value="thu_ck" ${positive && m.kind === 'chuyen_khoan' ? 'selected' : ''}>Thu · chuyển khoản</option></select></span>`}
      <input class="input money" data-mv="${i}" data-k="amount" inputmode="numeric" aria-label="Số tiền khoản ${i + 1}" value="${m.amount ? fmt(Math.abs(m.amount)) : ''}" placeholder="Số tiền">
      <button type="button" class="btn secondary danger" data-mx="${i}" aria-label="Xóa khoản ${i + 1}">×</button>
      <input class="input sc-full" data-mv="${i}" data-k="note" value="${m.note || ''}" aria-label="Nội dung khoản ${i + 1}" placeholder="${exchange ? 'Nội dung luân chuyển (vd khách CK rút TM, rút tiền về két)' : 'Thu / chi việc gì'}">
      ${exchange ? html`<small class="sc-full">Tiền mặt ${exchSigns(m.dir).tm < 0 ? '−' : '+'}${fmt(Math.abs(m.amount || 0))} · chuyển khoản ${exchSigns(m.dir).ck < 0 ? '−' : '+'}${fmt(Math.abs(m.amount || 0))} · không tính thu chi của quán.</small>` : html`<div class="sc-full sc-conv"><span class="st-meta">Đổi thành:</span><button type="button" class="btn sm secondary" data-tothu="${i}">Thu nợ</button><button type="button" class="btn sm secondary" data-tono="${i}">Báo nợ</button><button type="button" class="btn sm secondary" data-exchange="${i}">Luân chuyển TM – CK</button></div>`}
      ${managerClose && !exchange ? html`<label class="sc-full">Nhóm <select class="input" data-mcat="${i}" aria-label="Nhóm khoản ${i + 1}"><option value="">— Chọn nhóm —</option>${cats().filter((c) => c.active && c.kind === (positive ? 'thu' : 'chi')).map((c) => html`<option value="${c.id}" ${String(m.category) === String(c.id) ? 'selected' : ''}>${c.name}</option>`)}</select></label>` : ''}
    </div>`;
  }
  function commonMoney() {
    const c = money(); const ex = sum(V.moves.filter((m) => m.kind === 'doi_tien'), (m) => exchSigns(m.dir).ck * Math.abs(Number(m.amount)));   // CK + (TM ngược dấu)
    const ordinary = (kind, positive) => sum(V.moves.filter((m) => m.kind === kind && (positive ? Number(m.amount) > 0 : Number(m.amount) < 0)), (m) => m.amount);
    return shiftMoneyTable({ rows: [['Số dư đầu ca', first ? GOI_DAU : V.f.ipos_opening, null, true], ['+ Doanh thu Fabi', V.f.pos_cash, V.f.pos_transfer], ['+ Thu nợ', c.colTM, c.colCK], ['+ Thu', ordinary('tien_mat', true), ordinary('chuyen_khoan', true)], ['− Chi', ordinary('tien_mat', false), ordinary('chuyen_khoan', false)], ['− Báo nợ', -c.loanOut, -c.ckOut], ['± Luân chuyển TM – CK', -ex, ex], ['− Lương tiền mặt', -c.sal, null]], expected: [c.tmLeft === null ? null : V.f.cash_counted - c.tmLeft, V.f.pos_transfer === null ? null : c.ckExp], actual: [V.f.cash_counted, V.reported_transfer], gap: [c.tmLeft, c.ckLeft] });
  }
  // tệp 238 (8.1): không tích sẵn ai; tích ai thì chia đều số thiếu cho người đã tích (tới từng đồng, phần lẻ cho người đầu — a1.22), sửa tay được
  const gapPick = (item, gap) => { const pp = V.gaps[item]?.people || [];
    return html`<div class="stack" data-gap-box="${item}" style="gap:6px">${V.staff.filter((s) => s.worked).map((s) => { const p = pp.find((x) => Number(x.employee_id) === Number(s.employee_id)); const w = [s.role, s.rank, Number(s.employee_id) === Number(state.me?.employee_id) ? 'người chốt ca' : ''].filter(Boolean).join(' · ');
      return html`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="flex:1 1 180px;display:flex;flex-direction:row;gap:8px;align-items:center;min-width:0"><input type="checkbox" class="check" data-gap-p="${item}" value="${s.employee_id}" ${p ? 'checked' : ''}><span>${s.name}${w ? html` <small class="st-meta">${w}</small>` : ''}</span></label>
        <input class="input money" inputmode="numeric" data-gap-a="${item}" data-emp="${s.employee_id}" value="${p ? fmt(p.amount) : ''}" ${p ? '' : 'disabled'} style="flex:0 1 130px;min-width:0" aria-label="Số tiền trừ ${s.name}"></div>`; })}
      <span class="st-meta" data-gap-sum="${item}">${gapSum(item, gap)}</span></div>`; };
  const gapSum = (item, gap) => { const t = (V.gaps[item]?.people || []).reduce((a, p) => a + (Number(p.amount) || 0), 0); return t === Math.abs(gap) ? `Đã chia đủ ${fmt(t)}đ.` : `Đã chia ${fmt(t)}đ / ${fmt(Math.abs(gap))}đ.`; };
  const gapLoi = () => { for (const [item, g] of Object.entries(V.gaps)) { if (g.action !== 'chia') continue; const pp = g.people || []; const l = item === 'tien_mat' ? 'Tiền mặt' : 'Chuyển khoản';
    if (!pp.length) return `${l}: tích người phải chịu khoản thiếu.`; if (pp.some((p) => !(Number(p.amount) > 0))) return `${l}: số tiền từng người phải lớn hơn 0.`;
    if (pp.reduce((a, p) => a + Number(p.amount), 0) !== Math.abs(g.expected)) return `${l}: ${gapSum(item, g.expected)} Tổng phải bằng số thiếu.`; } return ''; };
  function gapChoices() {
    if (!managerClose) return '';
    const c = money();
    return html`${[['tien_mat', 'Tiền mặt', c.tmLeft], ['chuyen_khoan', 'Chuyển khoản', c.ckLeft]].filter(([, , g]) => g != null && g !== 0).map(([item, label, gap]) => {
      if (Math.abs(gap) <= SMALL) return html`<section class="sc-block" data-gap-nho="${item}"><h2>Lệch nhỏ · ${label} ${signed(gap)}</h2><span class="st-meta">Từ ${fmt(SMALL)}đ trở xuống: web tự tạo phiếu khi Hoàn thành, không phải chọn cách xử lý, không trừ lương ai.</span></section>`;
      const choice = V.gaps[item]?.expected === gap ? V.gaps[item].action : 'sau';
      return html`<section class="sc-block"><h2>Xử lý lệch · ${label}</h2><strong>${signed(gap)}</strong><label>Cách xử lý<select class="input" data-gap-action="${item}">${[['sau','Để sau — xử lý ở trang đối soát của ca (Chốt ca)'],['qc',gap < 0 ? 'Quán chịu (Chủ: ghi ngay · Quản lý tổng: chờ Chủ duyệt)' : 'Ghi thu khác (quán giữ)'],...(gap < 0 ? [['chia','Trừ lương người phải chịu']] : [])].map(([k,label]) => html`<option value="${k}" ${choice === k ? 'selected' : ''}>${label}</option>`)}</select></label>${choice === 'chia' ? gapPick(item, gap) : ''}<span class="st-meta">${choice === 'chia' ? 'Mỗi người được tích sẽ được báo khoản trừ lương khi gửi.' : 'Ca vẫn hoàn thành đối soát; khoản để sau được giữ riêng để xử lý.'}</span></section>`;
    })}`;
  }
  B[10] = () => html`<section class="sc-block"><h2>Nghỉ & làm thay</h2>${V.staff.filter((s) => !s.worked || s.source !== 'lich').map((s) => html`<div class="cm-person"><strong>${s.code} – ${s.name}</strong><span>${s.worked ? 'Làm hộ / hỗ trợ' : 'Nghỉ: ' + (s.absent_reason || 'chưa ghi lý do')}</span>${s.worked ? html`<span>${s.time_in || '—'} → ${s.time_out || '—'}</span>` : ''}</div>`)}<div class="alert info">Quản lý tổng phân loại và Chủ duyệt trong Công việc.${managerClose ? ' Việc này không chặn hoàn thành ca do quản lý tự chốt.' : ''}</div>${CV_CSS}<section class="stack" id="cm-cv" hidden></section></section>`;
  // bước 114: chốt ca xếp giống đối soát — kết quả trên cùng → bảng tiền → Phiếu Fabi (nhập đủ thì gọn 1 dòng) → các khoản → tiền thực tế
  const fabiDone = () => !stepError(2) && (fabiBranch || !stepError(6));
  const fabiSum = () => html`${fabiDone() ? html`<span class="sc-ic ok">✓</span><span>Phiếu Fabi đã nhập</span>` : html`<span class="sc-ic">!</span><span>Phiếu Fabi <small class="st-meta">chụp ảnh, ghi giờ và các số</small></span>`}<span class="sc-r">NET ${V.f.total_revenue === null ? '—' : fmt(V.f.total_revenue)} ›</span>`;
  function verdictBox() {
    const c = money();
    if (V.checked) {
      const gaps = [[c.tmLeft, 'Tiền mặt'], [c.ckLeft, 'Chuyển khoản']].filter(([g]) => g);
      return gaps.length ? html`<div class="sc-v bad">${gaps.map(([g, l]) => `${l} ${g < 0 ? 'thiếu' : 'thừa'} ${fmt(Math.abs(g))}đ`).join(' · ')}<small>Đếm lại tiền, xem lại các khoản. ${managerClose ? 'Chọn cách xử lý lệch ở cuối trang rồi bấm Gửi.' : 'Vẫn gửi được — số lệch giữ lại để quản lý xử lý.'}</small></div>`
        : html`<div class="sc-v ok">✓ Tiền mặt và chuyển khoản khớp<small>Đã ghi đủ — bấm ${managerClose ? 'Gửi & hoàn thành' : 'Gửi phiếu'}.</small></div>`;
    }
    const e = stepError(11);
    return e ? html`<div class="sc-v wait">Còn thiếu: ${e}<small>Ghi đủ rồi bấm Kiểm tra ở cuối trang.</small></div>` : html`<div class="sc-v ok">Đã ghi đủ các mục<small>Bấm Kiểm tra ở cuối trang rồi gửi phiếu.</small></div>`;
  }
  B[11] = () => html`<div id="cm-verdict">${verdictBox()}</div>
    <details class="sc-block sc-fabi" id="cm-fabi" ${(V.fabiOpen ?? !fabiDone()) ? 'open' : ''}><summary id="cm-fabi-sum">${fabiSum()}</summary>
      <h3 class="sc-h3">Thời gian doanh thu</h3><div class="sc-period"><label>Bắt đầu doanh thu<input class="input" type="datetime-local" id="cm-open" value="${V.open}" ${R.forced_start || first ? 'readonly' : ''}></label><label>Kết thúc doanh thu<input class="input" type="datetime-local" id="cm-close" value="${V.close}"></label></div><span class="st-meta">${first ? 'Ca sáng bắt đầu 06:45. ' : R.forced_start ? 'Bắt đầu theo kết thúc ca trước. ' : ''}Theo giờ trên phiếu POS, không phải giờ làm của nhân viên. Qua nửa đêm chọn ngày hôm sau.</span>
      <h3 class="sc-h3">Số trên phiếu</h3>${B[2]()}${fabiBranch ? '' : B[6]()}</details>
    <section class="sc-block"><h2>Các khoản tiền của ca${(() => { const n = (R.open_debts || []).filter((d) => d.closed_report_id === R.id).length + V.moves.length + V.debts.length; return n ? ` · ${n} khoản` : ''; })()}</h2><span class="st-meta">Ghi mỗi khoản một lần. Khách trả nợ cũ thì chọn Thu nợ.${managerClose ? '' : ' Không cần phân loại — quản lý phân loại sau.'}</span>
      ${(R.open_debts || []).filter((d) => d.closed_report_id === R.id).map(paidRow)}
      ${V.moves.map(ledgerRow)}
      ${B[3]()}
      <div class="sc-actions"><button type="button" class="btn secondary" id="cm-pick-debt">+ Thu nợ</button><button type="button" class="btn secondary" data-new-move="1">+ Thu</button><button type="button" class="btn secondary" data-new-move="-1">+ Chi</button><button type="button" class="btn secondary" id="cm-add-debt">+ Báo nợ</button><button type="button" class="btn secondary" id="cm-exchange">+ Luân chuyển TM – CK</button></div>
    </section>
    <section class="sc-block"><h2>Tiền thực tế</h2>${B[4]()}<span class="st-meta">Tiền mặt đếm được là ô Tổng tiền trên phiếu Fabi.</span><label>Ghi chú cho quản lý (không bắt buộc)<textarea class="input" id="cm-diff-note" rows="2">${V.diff_note}</textarea></label></section>
    <div id="cm-gap-choices">${gapChoices()}</div>
    <section class="sc-block" id="cm-money-table">${commonMoney()}</section>`;
  B[12] = () => {
    const worked = V.staff.filter((s) => s.worked);
    const handovers = V.handover.filter((h) => (h.content || '').trim());
    return html`<div id="cm-verdict">${verdictBox()}</div>
      <section class="sc-block"><h2>Kiểm tra trước khi gửi</h2>
        <div class="cm-review-row"><span>Nhân viên trong ca</span><b>${worked.length} người</b></div>
        <div class="cm-review-row"><span>Bàn giao ca</span><b>${handovers.length ? `${handovers.length} nội dung` : 'Không có'}</b></div>
        <div class="cm-review-row"><span>Phiếu Fabi</span><b>${fabiDone() ? 'Đã nhập đủ' : 'Chưa đủ'}</b></div>
        <div class="cm-review-row"><span>Các khoản tiền</span><b>${(R.open_debts || []).filter((d) => d.closed_report_id === R.id).length + V.moves.length + V.debts.length} khoản</b></div>
      </section>
      <div class="alert info" style="margin:0">Sau khi gửi, chính phiếu này chuyển sang <b>Chờ quản lý đối soát</b>. Số nhân viên đã gửi được giữ nguyên.</div>
      <section class="sc-block">${commonMoney()}</section>`;
  };
  // bước 104: nhận hàng đã tách hẳn sang menu Hàng hoá — chỉ còn nút cho phiếu cũ có người đã nhận phần "nhận hàng"
  function nhanHang() {
    const p = PT.nhan_hang || {};
    if (!p.claimed_by || p.done_at) return '';
    return html`<div class="st-meta" style="margin-top:6px">Phần nhận hàng (phiếu cũ): ${p.mine ? 'bạn' : p.claimed_name} đã nhận phần này. Nhận hàng kho tổng giờ làm ở menu Hàng hoá.</div>
      ${p.mine && !tienMine ? html`<button type="button" class="btn sm" id="cm-nh-done" style="align-self:flex-start">Xong phần nhận hàng</button>` : ''}`;
  }
  function stepError(code = ORDER[V.step]) {
    const c = money();
    switch (code) {
      case 11: {
        for (const k of [1, 2, 3, 4, 5, ...(fabiBranch ? [] : [6])]) { const e = stepError(k); if (e) return e; }
        if (managerClose && V.moves.some((m) => m.kind !== 'doi_tien' && !m.category)) return 'Chọn nhóm cho từng khoản Thu / Chi.';
        return '';
      }
      case 1: {
        if (!V.staff.some((s) => s.worked)) return 'Phải có ít nhất 1 người làm.';
        const b = V.staff.find((s) => s.worked && (!s.time_in || !s.time_out)); if (b) return `Nhập giờ đến và giờ về của ${b.name}.`;
        const g = V.staff.map((s) => (s.worked ? loiGio(s, R.shift) : '')).find(Boolean); if (g) return g;
        const l = V.staff.find((s) => !daXem(s)); if (l) return `${XEM_LAI} ${l.name}. ${laCua(l).map((z) => z.chu).join(' ')} Đúng thì tích "Đúng giờ này", sai thì sửa giờ.`;
        const r = V.staff.find((s) => !s.worked && !(s.absent_reason || '').trim()); if (r) return `Ghi lý do nghỉ của ${r.name}.`;
        return '';
      }
      case 2: {
        if (!photos.length) return 'Chụp ảnh phiếu chốt ca Fabi trước.';
        const bd = R.forced_start || V.open, pe = periodError(bd, V.close);
        if (pe && V.close && R.forced_start && !first && Date.parse(V.close) <= Date.parse(bd.replace(' ', 'T'))) return `Ca ${R.prev?.shift || 'trước'} ghi giờ kết thúc doanh thu ${gioNgay(bd)} nên giờ kết thúc ca này phải sau giờ đó. Nếu ca ${R.prev?.shift || 'trước'} ghi sai, nhờ quản lý sửa ở trang đối soát ca ${R.prev?.shift || 'trước'}.`;
        if (pe) return pe;
        if (R.end_at && Date.parse(V.close) > Date.parse(R.end_at.replace(' ', 'T')) + 6 * 3600e3) return `Giờ kết thúc doanh thu ca ${R.shift} ghi ${gioNgay(V.close)} — quá giờ hết ca hơn 6 tiếng. Kiểm tra lại ngày và giờ.`;
        const ch = fabiChecks();
        if (!ch.all) return 'Còn ô chưa nhập. Không có dòng nào thì nhập 0.';
        if (ch.bad) return 'Các số chưa khớp nhau: có số gõ nhầm, xem lại phiếu.';
        return '';
      }
      case 3: {
        const nk = V.debts.find((d) => !['bill', 'muon', 'ck'].includes(d.kind)); if (nk) return `Chọn HĐ / TM / CK cho khoản nợ ${nk.table_name || 'mới'}.`;
        if (V.debts.some((d) => !(d.table_name || '').trim() || !(Number(d.amount) > 0))) return 'Khoản nợ nào cũng phải có ghi chú (khách / bàn / ai nợ) và số tiền.';
        if (billSum() !== (V.f.pos_debt || 0)) return `Tổng Nợ HĐ (${fmt(billSum())}) phải bằng dòng Nợ trên phiếu Fabi (${fmt(V.f.pos_debt || 0)}).`;
        return '';
      }
      case 4:
        if (V.reported_transfer === null) return 'Nhập tổng chuyển khoản đã nhận trên hotline.';
        return '';
      case 5:

        if (V.moves.some((m) => !(m.note || '').trim() || !Number(m.amount))) return 'Khoản nào cũng phải có nội dung và số tiền.';
        // bước 73: tiền thiếu để thành chênh lệch — không ghi "âm / thiếu tiền" vào thu chi
        if (V.moves.some((m) => /(âm|thiếu|thieu|hụt|hut)\s*(tiền|tien|két|ket)/i.test(m.note || ''))) return 'Không ghi "âm / thiếu tiền" vào thu chi. Két thiếu thì cứ đếm đúng số thực tế — web tự tính chênh lệch, quản lý xử lý ở đối soát.';
        return '';
      case 6: return V.cups === null ? 'Nhập số cốc.' : '';
      default: return '';
    }
  }

  // ------------------------------------------------------------ khung
  function shell() {
    if (waiting) {
      return html`<div class="card stack cm-card"><h2 style="margin:0">Đã gửi phần chốt ca</h2>
        <div class="alert warn">Phiếu chờ <strong>${PT.nhan_hang?.claimed_name || 'người nhận hàng'}</strong> xong phần nhận hàng thì tự hoàn thành.</div>
        <button type="button" class="btn secondary" id="cm-undo" style="align-self:flex-start">Sửa lại phiếu</button>${nhanHang()}</div>`;
    }
    const s = V.step; const err = V.tried ? stepError() : '';
    const odOpen = (R.open_debts || []).filter((d) => !d.closed_at && !d.family);   // bước 75 / 85: khách nợ (không nhắc công nợ gia đình)
    const nhac = odOpen.length ? html`<div class="alert warn pc-nhac"><strong>Khách đang nợ: ${odOpen.length} khoản · ${fmt(sum(odOpen, (d) => d.amount))}đ</strong>
        <div class="st-meta">${odOpen.slice(0, 4).map((d) => `${noName(d)} ${fmt(d.amount)}`).join(' · ')}${odOpen.length > 4 ? ' · …' : ''} — khách trả thì chọn ở mục "Khách trả nợ trong ca" (② Phần tiền · ${LABEL[2]}).</div></div>` : '';
    const sc = ORDER[s] === 1 ? 0 : ORDER[s] === 8 ? 1 : ORDER[s] === 11 ? 2 : 3;
    const stepNav = html`<nav class="sc-steps cm-four-steps" aria-label="Các bước chốt ca">${['Nhân viên','Bàn giao','Tiền','Kiểm tra'].map((label,i) => html`<button type="button" data-shift-step="${i}" class="${i === sc ? 'on' : ''}" aria-current="${i === sc ? 'step' : 'false'}"><b>${i + 1}</b><span>${label}</span></button>`)}</nav>`;
    const hoBox = s === 0 ? carriedBox(false) : '';   // việc #8: mở phiếu là thấy việc ca trước chưa xong (cả người không chốt ca)
    return html`${s ? stepNav : ''}${s === 0 ? nhac : ''}${hoBox ? html`<div class="card stack cm-card">${hoBox}</div>` : s && ORDER[s] !== 8 ? carriedNhac() : ''}
      <div class="card stack cm-card" id="cm-body">${s === 1 || ORDER[s] === 8 ? html`<section class="sc-block"><h2>${STEPS[s]}</h2>${B[ORDER[s]]()}</section>` : B[ORDER[s]]()}${s === 0 && tienOther ? nhanHang() : ''}</div>
      <div id="cm-err" role="alert">${err ? html`<div class="alert error">${err}</div>` : ''}</div>
      <div id="cm-khoa"></div>
      ${s > 0 ? html`<div class="cm-nav"><button type="button" class="btn secondary" id="cm-back" ${s === 1 ? 'hidden' : ''}>‹ Quay lại</button><button type="button" class="btn" id="cm-next">${s === STEPS.length - 1 ? managerClose ? 'Gửi & hoàn thành' : 'Gửi phiếu' : ORDER[s] === 11 ? 'Kiểm tra & tiếp ›' : 'Lưu & tiếp tục ›'}</button></div>` : ''}
      ${R.can_xoa_nham ? html`<button type="button" class="btn sm secondary danger" id="cm-xoa" style="align-self:flex-start;margin-top:8px">Xoá phiếu mở nhầm</button>` : ''}`;
  }

  return {
    title: `Chốt ca ${R.shift}`,
    html: html`${CM_CSS}${SHIFT_CSS}<div class="ph-wrap sc-wrap"><div class="page-head cm-mobile-head"><div><a href="#/ca?ngay=${R.work_date}">‹ Danh sách ca</a><span class="cm-head-label">Phiếu chốt ca</span>
        <h1>Ca ${R.shift} · ${R.branch_code || ''}</h1><small>${dmy(R.work_date)} · ${managerClose ? 'Quản lý chốt và đối soát trên cùng phiếu' : 'Đang chốt'}</small>${NH ? html`<small id="cm-nhap" role="status">${NH.data ? `Đã mở lại bản nháp ${NH.luc} — chưa gửi` : NH.cu ? 'Số đang gõ giữ ở máy này tới khi bấm Lưu' : 'Dừng gõ là tự lưu nháp'}</small>` : ''}</div><div id="saved-indicator" class="saved" role="status" hidden></div></div>
      ${o.dau || ''}<div class="cm-col" id="cm-root">${shell()}</div></div>`,
    mount() {
      const root = $('#cm-root'); bindKindSeg(root);
      root.addEventListener('click', (e) => { if (e.target.closest('#cm-fabi-sum')) { const d = $('#cm-fabi'); if (d) V.fabiOpen = !d.open; } });   // nhớ khi nhân viên tự bấm mở / gọn Phiếu Fabi
      const draw = (top, checked = false) => { V.checked = checked; const y = window.scrollY; root.innerHTML = str(shell()); bind(); veKhoa(); if (top) window.scrollTo(0, 0); else window.scrollTo(0, y); };
      veLai = () => draw();
      veKhoa = () => { const x = $('#cm-khoa', root); if (!x) return; x.innerHTML = khoa ? str(html`<div class="alert error" role="alert" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span>${CHUA_BIET}</span><button type="button" class="btn sm" id="cm-thulai">Thử lại</button></div>`) : '';
        ['#cm-next', '#cm-back'].forEach((b) => { const y = $(b, root); if (y) y.disabled = khoa; });
        $('#cm-thulai', root)?.addEventListener('click', () => busy(async () => { try { await docLai(); } catch (_) { throw new Error('Vẫn chưa đọc lại được phiếu. Kiểm tra mạng rồi bấm Thử lại.'); } draw(); showSaved('Đã đọc lại phiếu — làm tiếp được.'); })); };
      const soft = () => {
        V.checked = false;
        const mt = $('#cm-money-table'); if (mt) mt.innerHTML = str(commonMoney());
        const vb = $('#cm-verdict'); if (vb) vb.innerHTML = str(verdictBox()); const fs = $('#cm-fabi-sum'); if (fs) fs.innerHTML = str(fabiSum());
        const c = money(); for (const [item,gap] of [['tien_mat',c.tmLeft],['chuyen_khoan',c.ckLeft]]) { if (V.gaps[item]?.expected !== gap) delete V.gaps[item]; }
        const gaps = $('#cm-gap-choices'); if (gaps) gaps.innerHTML = str(gapChoices());
        // bước 74: không vẽ lại cả bước khi đang gõ (trước đây ô Số dư đầu bị nhảy / mất số) — chỉ ẩn / hiện ô lý do tại chỗ
        if (ORDER[V.step] === 11) { $('#cm-checks').innerHTML = str(fabiChecks().h); const w = $('#cm-open-wrap'); if (w) w.hidden = !money().startBad; }
        if (V.tried) { const e = stepError(); $('#cm-err').innerHTML = e ? str(html`<div class="alert error">${e}</div>`) : ''; }
      };
      const veGio = () => $$('[data-gio-box]', root).forEach((x) => { const s = V.staff[x.dataset.gioBox]; if (s) x.innerHTML = str(html`${gioBox(s, x.dataset.gioBox)}`); });   // chỉ vẽ khung báo, không đụng ô giờ đang gõ
      const xemGio = async () => { await taiGio(); veGio(); soft(); };
      root.addEventListener('change', (e) => { const c = e.target.closest('[data-gio-ok]'); if (!c) return; const s = V.staff[c.dataset.gioOk];
        if (c.checked) V.gioOk[s.employee_id] = khoaGio(s, laCua(s)); else delete V.gioOk[s.employee_id];
        try { sessionStorage.setItem(key, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(key) || '{}'), gioOk: V.gioOk })); } catch (_) { /* bỏ qua */ }
        soft(); });
      if (tienMine && !waiting) xemGio();
      if (NH) {
        const bao = (chu, loi) => { const x = $('#cm-nhap'); if (!x || !root.isConnected) return; x.textContent = chu; x.classList.toggle('loi', !!loi); };
        N = theoDoi({ id: R.id, goc: NH.goc, chup, root, bao, cu: NH.cu });
        if (NH.bo) showSaved(`Số gõ dở lúc ${NH.bo} không mở lại được vì phiếu đã được lưu sau đó.`, true);
      }
      let inFlight = false;
      const busy = async (fn) => { if (inFlight) return; inFlight = true; try { await fn(); } catch (e) { showSaved(e.message, true); } finally { inFlight = false; } };
      function bind() {
        $('#cm-check')?.addEventListener('click', () => { const e = stepError(11); if (e) { V.tried = true; $('#cm-err').innerHTML = str(html`<div class="alert error">${e}</div>`); $('#cm-err').scrollIntoView({block:'center'}); } else { draw(false, true); $('#cm-verdict')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
        $$('[data-shift-step]', root).forEach((b) => b.addEventListener('click', () => busy(async () => { await save(); V.step = [1, 2, 3, 4][Number(b.dataset.shiftStep)]; V.tried = false; draw(true); })));
        root.oninput = (ev) => {
          const ga = ev.target.closest('[data-gap-a]');   // tệp 238: sửa số từng người chịu — không vẽ lại khung (mất con trỏ)
          if (ga) { const g = V.gaps[ga.dataset.gapA]; const p = g?.people?.find((x) => Number(x.employee_id) === Number(ga.dataset.emp)); if (!p) return;
            p.amount = parseMoney(ga.value) || 0; const s = $(`[data-gap-sum="${ga.dataset.gapA}"]`, root); if (s) s.textContent = gapSum(ga.dataset.gapA, g.expected); return; }
          if (ev.target.matches('input,textarea,select') && !ev.target.matches('[data-gap-action],[data-gap-p]')) soft(); };
        bindMoneyInputs(root);
        $('#cm-xoa')?.addEventListener('click', () => {   // tệp 241
          const d = dialog(html`<form class="stack" style="gap:12px" id="xn-f"><h2>Xoá phiếu mở nhầm?</h2><p style="margin:0">Ca <b>${R.shift}</b> ${dmy(R.work_date)} · <b>${R.branch_code || ''} ${R.branch_name || ''}</b>. Chỉ xoá được phiếu còn trống (người web tự đổ từ lịch không tính). Xoá xong mở lại ca được.</p>
            <label class="field"><span>Lý do xoá (bắt buộc)</span><input class="input" name="ly" maxlength="300" required></label><div id="xn-err" role="alert"></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="submit" class="btn danger">Xoá phiếu</button><button type="button" class="btn secondary" id="xn-thoi">Thôi</button></div></form>`);
          d.querySelector('#xn-thoi').onclick = () => d.close();
          d.querySelector('#xn-f').onsubmit = async (ev) => { ev.preventDefault(); const b = d.querySelector('[type=submit]'), ly = d.querySelector('[name=ly]').value.trim(); if (!ly) return; b.disabled = true;
            try { await rpc('app_ca_xoa_nham', { p_id: R.id, p_ly_do: ly }); N?.tat(); xoaNhap(R.id); try { sessionStorage.removeItem(key); } catch (_) { /* bỏ qua */ } d.close(); flash('Đã xoá phiếu mở nhầm.'); go(`/ca?ngay=${R.work_date}&cn=${R.branch_id}`); }
            catch (e) { b.disabled = false; d.querySelector('#xn-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } };
        });
        loadPhotos();
        // bước 46: Chủ / Quản lý tổng tự chốt ca → phân loại (Chủ duyệt luôn) nghỉ / làm thay ngay tại đây
        const cvBox = $('#cm-cv');
        if (cvBox) {
          const cvCtx = { onChange: () => mountCover(cvBox, R, cvCtx) };
          rpc('app_cv_get', { p_id: R.id }).then((C) => { if (C && C.can_classify && C.state !== 'khong_can') { cvBox.hidden = false; mountCover(cvBox, R, cvCtx); } }).catch(() => {});
        }
        $('#cm-claim')?.addEventListener('click', () => busy(async () => {
          await rpc('app_ca_part_claim', { p_id: R.id, p_part: 'tien', p_force: false });
          try { await rpc('app_ca_part_claim', { p_id: R.id, p_part: 'nhan_su', p_force: false }); }
          catch (e) { if (!confirm(`${e.message}\n\nNhận luôn phần nhân sự để chốt cả phiếu?`)) throw e; await rpc('app_ca_part_claim', { p_id: R.id, p_part: 'nhan_su', p_force: true }); }
          try { sessionStorage.setItem(key, JSON.stringify({ step: 1 })); } catch (_) { /* bỏ qua */ }
          flash('Bạn là người chốt ca này.'); rerender();
        }));
        $('#cm-force')?.addEventListener('click', () => busy(async () => {
          if (!confirm(`Nhận lại việc chốt ca từ ${PT.tien.claimed_name}? Người đó sẽ được báo và không sửa phiếu nữa.`)) return;
          await rpc('app_ca_part_claim', { p_id: R.id, p_part: 'tien', p_force: true }); await rpc('app_ca_part_claim', { p_id: R.id, p_part: 'nhan_su', p_force: true });
          try { sessionStorage.setItem(key, JSON.stringify({ step: 1 })); } catch (_) { /* bỏ qua */ }
          flash('Bạn đã nhận lại việc chốt ca này.'); rerender();
        }));
        $('#cm-nh-done')?.addEventListener('click', () => busy(async () => { const r = await rpc('app_ca_part_done', { p_id: R.id, p_part: 'nhan_hang', p_on: true }); if (r.completed) { go('/ca/xong?id=' + R.id); return; } flash('Đã xong phần nhận hàng.'); rerender(); }));   // 23/12: phiếu gửi xong → trang Chốt ca thành công
        $('#cm-undo')?.addEventListener('click', () => busy(async () => {
          await rpc('app_ca_part_done', { p_id: R.id, p_part: 'tien', p_on: false }); await rpc('app_ca_part_done', { p_id: R.id, p_part: 'nhan_su', p_on: false }).catch(() => {});
          try { sessionStorage.setItem(key, JSON.stringify({ step: STEPS.length - 1 })); } catch (_) { /* bỏ qua */ }
          rerender();
        }));
        const bindJump = () => $$('[data-jump]', root).forEach((b) => {
          if (b.dataset.bound) return; b.dataset.bound = '1';
          b.addEventListener('click', () => busy(async () => { await save(); V.step = ORDER.length - 1; V.tried = false; draw(true); }));
        });
        bindJump();
        $$('.cm-part', root).forEach((b) => b.addEventListener('click', () => busy(async () => {
          if (b.dataset.part === 'tien' && !V.viecDone) { showSaved('Làm xong phần việc (Ai làm ca, bàn giao…) rồi mới tới phần tiền.', true); return; }
          if (partOf(V.step) === b.dataset.part) return;
          await save(); V.step = b.dataset.part === 'tien' ? firstTien : 1; V.tried = false; draw(true);
        })));
        $('#cm-back')?.addEventListener('click', () => busy(async () => { await save(); V.step--; if (ORDER[V.step] === 10 && !hasCover()) V.step--; V.tried = false; draw(true); }));
        $('#cm-next')?.addEventListener('click', () => busy(async () => {
          if (ORDER[V.step] === 1) { await taiGio(); veGio(); }   // phiếu quán kia có thể vừa gửi
          const e = stepError();
          if (e) { V.tried = true; $('#cm-err').innerHTML = str(html`<div class="alert error">${e}</div>`); const o = e.startsWith(XEM_LAI) ? $('[data-gio-ok]:not(:checked)', root) : null; (o || $('#cm-err')).scrollIntoView({ block: o ? 'center' : 'nearest' }); return; }   // giờ lạ chưa xác nhận: đưa tới đúng khung vàng
          V.tried = false;
          if (ORDER[V.step] === 11 && !(await coSoDung())) return;   // tệp 335: rời bước Tiền → số dư đầu trùng cơ sở khác thì hỏi lại
          if (V.step === lastViec) V.viecDone = true;   // bước 77: xong phần việc → mở phần tiền
          if (V.step < STEPS.length - 1) { const previousStep = V.step; if (ORDER[V.step] === 11) V.checked = true; V.step++; try { await save(); } catch (er) { V.step = previousStep; throw er; } draw(true, V.checked); showSaved(V.step === firstTien ? 'Đã xong phần việc — làm tiếp phần tiền' : 'Đã lưu'); return; }
          await save();
          if (!V.checked) throw new Error('Bấm Kiểm tra lại trước khi gửi phiếu.');
          { const e = gapLoi(); if (e) { $('#cm-err').innerHTML = str(html`<div class="alert error">${e}</div>`); $('#cm-err').scrollIntoView({ block: 'nearest' }); return; } }
          if (!(await coSoDung())) return;   // tệp 335: hỏi lần cuối nếu chưa trả lời (nhảy thẳng tới bước cuối)
          const r = await rpc('app_ca_submit_unified', { p_id: R.id, p_gaps: V.gaps, p_categories: V.moves.filter((m) => m.kind !== 'doi_tien').map((m) => ({kind:m.kind,amount:m.amount,note:(m.note || '').trim(),category:m.category || null,ly_do:(m.ly_do || '').trim() || null})) });
          N?.tat(); try { sessionStorage.removeItem(key); } catch (_) { /* bỏ qua */ }
          if (r.completed) { if (r.self_reconciled) flash('Đã gửi và hoàn thành đối soát. Nghỉ / làm thay tiếp tục nhắc trong Công việc.'); go('/ca/xong?id=' + R.id); return; }   // 23/12: trang Chốt ca thành công
          flash('Đã gửi phần chốt ca.');
          rerender();
        }));
        // bước 1
        $$('[data-w]', root).forEach((b) => b.addEventListener('click', () => { V.staff[b.dataset.w].worked = b.dataset.v === '1'; draw(); }));
        $$('[data-t]', root).forEach((i) => i.addEventListener('input', () => { V.staff[i.dataset.t][i.dataset.k] = i.value || null; veGio(); soft(); }));
        $$('[data-cash]', root).forEach((i) => i.addEventListener('input', () => { V.staff[i.dataset.cash].cash_paid = parseMoney(i.value); }));
        $$('[data-reason]', root).forEach((i) => i.addEventListener('input', () => { V.staff[i.dataset.reason].absent_reason = i.value; soft(); }));
        $$('[data-rm]', root).forEach((b) => b.addEventListener('click', () => { V.staff.splice(Number(b.dataset.rm), 1); draw(); }));
        // bước 48: người làm hộ — "Nhân viên trong quán" (người của cơ sở này lên trước) / "Nhân viên cũ" (đã ngừng làm); bấm tên để thêm
        // tệp 203: thêm "Người ngoài" — chọn người ngoài đã từng làm, hoặc gõ tên rồi bấm thêm mới (hồ sơ gọn, không tài khoản)
        $$('[data-hp]', root).forEach((b) => b.addEventListener('click', () => { HP.tab = HP.tab === b.dataset.hp ? '' : b.dataset.hp; HP.q = ''; draw(); }));
        if ($('#cm-help-list')) {
          const norm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
          const hit = (x, q) => !q || norm(x.code).startsWith(q) || norm(x.name).startsWith(q) || norm(x.name).split(/\s+/).some((y) => y.startsWith(q));
          const addEmp = (e) => {
            if (V.staff.some((st) => st.employee_id === e.id)) { showSaved('Người này đã có trong danh sách.', true); return; }
            V.staff.push({ employee_id: e.id, code: e.code, name: e.name, rank: e.rank, source: 'ho_tro', worked: true, pay_cash: e.pay_cash, time_in: null, time_out: null });   // bước 74: người làm hộ để trống giờ
            showSaved(`Đã thêm ${e.code} – ${e.name}`); draw(); xemGio();
          };
          const showList = () => {
            const box = $('#cm-help-list'); if (!box || !HELP) return;
            const q = norm(HP.q); const free = (x) => !V.staff.some((st) => st.employee_id === x.id) && hit(x, q);
            const item = (x) => html`<button type="button" class="cm-hp-it" data-add-emp="${x.id}"><strong>${x.code} – ${x.name}</strong><span class="st-meta">${x.rank || ''}</span></button>`;
            const grp = (lbl, list) => (list.length ? html`<div class="cm-hp-g">${lbl} (${list.length})</div>${list.map(item)}` : '');
            if (HP.tab === 'out') {
              const name = HP.q.trim().replace(/\s+/g, ' '); const list = HELP.outside.filter(free);
              const same = HELP.outside.some((x) => norm(x.name).replace(/\s+/g, ' ') === norm(name));   // tệp 205: so tên bỏ dấu
              box.innerHTML = str(html`${grp('Người ngoài / thử việc đã từng làm', list)}${list.length ? '' : html`<span class="st-meta">${q ? `Chưa có người ngoài nào khớp "${HP.q}".` : 'Chưa có người ngoài nào. Gõ tên ở ô trên để thêm.'}</span>`}
                ${name.length >= 2 && !same ? html`<button type="button" class="btn sm secondary" id="cm-out-new" style="margin-top:6px;white-space:normal;text-align:left;text-transform:none">+ Thêm "${name}" (người ngoài / thử việc)</button>` : ''}`);
              $$('[data-add-emp]', box).forEach((b) => b.addEventListener('click', () => addEmp(HELP.outside.find((x) => String(x.id) === b.dataset.addEmp))));
              $('#cm-out-new')?.addEventListener('click', async (ev) => {
                ev.currentTarget.disabled = true;
                try { const e = await rpc('app_ca_outsider_add', { p_name: name, p_phone: null });
                  if (!HELP.outside.some((x) => x.id === e.id)) HELP.outside.push(e);
                  HP.q = ''; addEmp(e); }
                catch (err) { showSaved(err.message || String(err), true); showList(); }
              });
              return;
            }
            const pool = HP.tab === 'old' ? HELP.former : HELP.active;
            const mine = pool.filter((x) => free(x) && (x.branches || []).includes(R.branch_id));
            const other = pool.filter((x) => free(x) && !(x.branches || []).includes(R.branch_id));
            box.innerHTML = str(mine.length + other.length
              ? html`${grp(HP.tab === 'old' ? `Từng làm ở ${R.branch_code || 'cơ sở này'}` : `Cơ sở ${R.branch_code || 'này'}`, mine)}${grp(HP.tab === 'old' ? 'Từng làm ở cơ sở khác' : 'Cơ sở khác', other)}`
              : html`<span class="st-meta">${q ? `Không thấy ai khớp "${HP.q}".` : 'Không còn ai để thêm.'}</span>`);
            const all = [...HELP.active, ...HELP.former];
            $$('[data-add-emp]', box).forEach((b) => b.addEventListener('click', () => addEmp(all.find((x) => String(x.id) === b.dataset.addEmp))));
          };
          $('#cm-helper').addEventListener('input', (e) => { HP.q = e.target.value; showList(); });
          if (HELP) showList();
          else rpc('app_ca_helpers').then((h) => { HELP = { active: h?.active || [], former: h?.former || [], outside: h?.outside || [] }; showList(); }).catch((e) => { const b = $('#cm-help-list'); if (b) b.textContent = e.message; });
        }
        // bước 2
        $('#cm-photo')?.addEventListener('change', (ev) => busy(async () => {
          const files = [...ev.target.files]; if (!files.length) return;
          await save();
          for (let i = 0; i < files.length; i++) {
            $('#cm-ph-st').textContent = `Đang tải ảnh ${i + 1}/${files.length}…`;
            const blob = await compressImage(files[i]);
            const path = `r${R.id}/ipos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
            const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
            if (error) throw new Error(error.message);
            const id = await rpc('app_ca_photo_add', { p_id: R.id, p_path: path, p_kind: 'ipos' });
            photos.push({ id, path, kind: 'ipos' });
          }
          draw();
        }));
        $$('.cm-photos .ph-del', root).forEach((b) => b.addEventListener('click', () => busy(async () => {
          if (!confirm('Xóa ảnh này?')) return;
          const path = await rpc('app_ca_photo_del', { p_photo: Number(b.dataset.id) }); if (path) await sb.storage.from(BUCKET).remove([path]);
          photos.splice(photos.findIndex((p) => String(p.id) === b.dataset.id), 1); draw();
        })));
        $('#cm-open')?.addEventListener('input', (e) => { V.open = e.target.value; soft(); });
        $('#cm-close')?.addEventListener('input', (e) => { V.close = e.target.value; soft(); });
        $$('.cm-num', root).forEach((i) => i.addEventListener('input', () => { const k = i.dataset.f; const n = parseMoney(i.value); V.f[k] = n === null ? null : k === 'pos_diff' ? n * V.sign : n; soft(); }));
        $$('[data-sign]', root).forEach((b) => b.addEventListener('click', () => { V.sign = Number(b.dataset.sign); if (V.f.pos_diff !== null) V.f.pos_diff = Math.abs(V.f.pos_diff) * V.sign; draw(); }));
        $('#cm-open-note')?.addEventListener('input', (e) => { V.opening_note = e.target.value; soft(); });
        // bước 3
        $('#cm-add-debt')?.addEventListener('click', () => { V.debts.push({ table_name: '', amount: null, note: '', kind: '' }); draw(); });
        $$('[data-dk]', root).forEach((b) => b.addEventListener('click', () => { V.debts[b.dataset.dk].kind = b.dataset.v; draw(); }));
        $$('[data-db]', root).forEach((i) => i.addEventListener('input', () => {
          const d = V.debts[i.dataset.db]; d[i.dataset.k] = i.dataset.k === 'amount' ? parseMoney(i.value) : i.value;
          const s = $('#cm-debt-sum'); if (s && i.dataset.k === 'amount') { const c = money(); const ok = billSum() === (V.f.pos_debt || 0); s.className = `alert ${ok ? 'ok' : 'warn'}`;
            s.innerHTML = str(html`${ok ? '✅' : '⚠️'} Nợ HĐ đã ghi <b>${fmt(billSum())}</b> ${ok ? '=' : '≠'} Nợ trên phiếu Fabi (${fmt(V.f.pos_debt || 0)})${c.loanOut ? html`<br>Nợ TM <b>${fmt(c.loanOut)}</b> → trừ tiền két` : ''}${c.ckOut ? html`<br>Nợ CK <b>${fmt(c.ckOut)}</b> → trừ tiền hotline` : ''}`); }
          soft();
        }));
        $$('[data-dbx]', root).forEach((b) => b.addEventListener('click', () => { V.debts.splice(Number(b.dataset.dbx), 1); draw(); }));
        $$('[data-dg]', root).forEach((b) => b.addEventListener('click', () => {   // chặng 6.4: Nợ khách / Nợ khác
          const d = V.debts[Number(b.dataset.dg)]; const picked = d.grp && d.grp !== 'khach' && debtPeople.some((p) => p.name === d.table_name);
          if (b.dataset.v === 'khach') { if (picked) { d.table_name = d.note || ''; d.note = ''; } d.grp = 'khach'; } else if (!d.grp || d.grp === 'khach') d.grp = 'khac';
          draw();
        }));
        $$('[data-dwho]', root).forEach((sel) => sel.addEventListener('change', () => {   // bước 133: chọn người nợ → đúng nhóm Công nợ (chặng 6.4: chỉ ở Nợ khác)
          const d = V.debts[Number(sel.dataset.dwho)]; const o = sel.selectedOptions[0]; const picked = debtPeople.some((p) => p.name === d.table_name);
          if (!sel.value) { if (picked) { d.table_name = d.note || ''; d.note = ''; } d.grp = 'khac'; }
          else { if (!d.note && d.table_name && !picked) d.note = d.table_name; d.table_name = sel.value; d.grp = o.dataset.grp || 'khac'; }
          draw();
        }));
        $$('[data-unpay]', root).forEach((b) => b.addEventListener('click', () => { const sel = $(`[data-paid="${b.dataset.unpay}"]`, root); if (sel) { sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true })); } }));
        $$('[data-paid]', root).forEach((s) => s.addEventListener('change', () => busy(async () => {
          await save();
          const d = R.open_debts.find((x) => String(x.id) === s.dataset.paid); const am = $(`[data-paidamt="${s.dataset.paid}"]`, root);
          const amt = am ? parseMoney(am.value || '0') : Number(d.amount);
          if (s.value) {
            if (!shortOk(d, amt)) { s.value = ''; return; }
            await thuNo('app_ca_debt_collect_part', { p_debt: Number(s.dataset.paid), p_report: R.id, p_kind: s.value, p_amount: amt, p_note: null });
            if (amt < Number(d.amount)) { showSaved(`Đã lưu — khoản cũ trả đủ, phần còn thiếu ${fmt(Number(d.amount) - amt)} thành nợ mới ở bước Khách nợ.`); rerender(); return; }
          } else { await thuNo('app_ca_debt_collect', { p_debt: Number(s.dataset.paid), p_report: R.id, p_kind: null, p_note: null }); showSaved('Đã bỏ trả'); rerender(); return; }
          if (s.value) { d.closed_at = 'x'; d.closed_report_id = R.id; d.collect_kind = s.value; } else { d.closed_at = null; d.closed_report_id = null; d.collect_kind = null; }
          showSaved('Đã lưu'); soft();
        })));
        // bước 4
        // Ô tiền tự thêm dấu chấm khi gõ nên trình duyệt không phát 'change' → nghe 'input', chỉ vẽ lại khung so sánh (không mất cú bấm "Tiếp")
        const bindCkNote = () => $('#cm-ck-note')?.addEventListener('input', (e) => { V.transfer_note = e.target.value; soft(); });
        // lệch chuyển khoản → tạo phiếu chi / thu chuyển khoản ngay (thêm vào Thu chi của ca)
        const bindCkMv = () => $('#cm-ckmv')?.addEventListener('click', () => busy(async () => {
          const note = ($('#cm-ckmv-note')?.value || '').trim(); const gap = money().ckLeft;
          if (!note) { $('#cm-ckmv-err').innerHTML = str(html`<div class="alert error">Ghi nội dung phiếu (chi gì / thu gì).</div>`); return; }
          if (!gap) return;
          V.moves.push({ kind: 'chuyen_khoan', amount: gap, note }); V.noMoves = false;
          await save(); $('#cm-ck-box').innerHTML = str(ckBox()); bindCkNote(); bindJump(); bindCkMv(); soft();
          showSaved(`Đã tạo phiếu ${gap < 0 ? 'chi' : 'thu'} chuyển khoản ${fmt(Math.abs(gap))}đ`);
        }));
        $('#cm-hot')?.addEventListener('input', (e) => { V.reported_transfer = parseMoney(e.target.value); $('#cm-ck-box').innerHTML = str(ckBox()); bindCkNote(); bindJump(); bindCkMv(); soft(); });
        bindCkNote(); bindCkMv();
        // Thu / chi / đổi tiền dùng chung một danh sách.
        $$('[data-new-move]', root).forEach((b) => b.addEventListener('click', () => { V.moves.push({kind:'tien_mat',amount:null,note:'',sign:Number(b.dataset.newMove)}); draw(); }));
        $('#cm-exchange')?.addEventListener('click', () => { V.moves.push({kind:'doi_tien',amount:null,note:'',exchange_key:newExchangeKey(),dir:'tm_ck'}); draw(); });
        $$('[data-xdir]', root).forEach((b) => b.addEventListener('click', () => { V.moves[Number(b.dataset.xdir)].dir = b.dataset.v; draw(); }));
        $$('[data-tono]', root).forEach((x) => x.addEventListener('click', () => {   // bước 116: khoản Thu / Chi → Báo nợ (TM → khách mượn tiền mặt, CK → nợ chuyển khoản)
          const i = Number(x.dataset.tono); const m = V.moves[i];
          V.moves.splice(i, 1); V.debts.push({ table_name: (m.note || '').trim(), amount: m.amount ? Math.abs(Number(m.amount)) : null, note: '', kind: m.kind === 'chuyen_khoan' ? 'ck' : 'muon' });
          if (!V.moves.length) V.noMoves = false; draw(); showSaved('Đã đổi thành Báo nợ — kiểm tra tên khách và TM / CK.');
        }));
        $$('[data-exchange]', root).forEach((x) => x.addEventListener('click', () => { const m = V.moves[x.dataset.exchange]; m.dir = (m.kind === 'tien_mat') === (chieu(m) > 0) ? 'ck_tm' : 'tm_ck'; m.kind = 'doi_tien'; m.amount = Math.abs(m.amount || 0); m.exchange_key = newExchangeKey(); delete m.category; draw(); }));
        $$('[data-mkind]', root).forEach((x) => x.addEventListener('change', () => { const m = V.moves[x.dataset.mkind]; m.kind = x.value.endsWith('ck') ? 'chuyen_khoan' : 'tien_mat'; m.sign = x.value.startsWith('thu') ? 1 : -1; m.amount = m.amount == null ? null : Math.abs(m.amount) * m.sign; delete m.category; draw(); }));
        root.onchange = (e) => { const k = e.target.closest('[data-gap-p]');
          if (k) { const g = V.gaps[k.dataset.gapP]; if (!g) return; const on = $$(`[data-gap-p="${k.dataset.gapP}"]:checked`, root).map((x) => Number(x.value)); const tot = Math.abs(g.expected), ps = chiaDeu(tot, on.length);   // a1.22: chia tới từng đồng
            g.people = on.map((id, i) => ({ employee_id: id, amount: ps[i] })); const box = $('#cm-gap-choices'); if (box) { box.innerHTML = str(gapChoices()); bindMoneyInputs(box); } return; }
          const x = e.target.closest('[data-gap-action]'); if (x) { const c = money(); V.gaps[x.dataset.gapAction] = {action:x.value, expected:x.dataset.gapAction === 'tien_mat' ? c.tmLeft : c.ckLeft}; draw(); } };
        $$('[data-mcat]', root).forEach((x) => x.addEventListener('change', () => { V.moves[x.dataset.mcat].category = x.value; soft(); draw(); }));
        // bước 116: danh sách khách đang nợ — dùng cho "+ Thu nợ" và "Đổi thành Thu nợ" (conv = vị trí khoản Thu / Chi đang đổi)
        const pickDebt = (conv = null) => {
          const m0 = conv === null ? null : V.moves[conv]; const amt0 = m0 ? Math.abs(Number(m0.amount) || 0) : 0;
          const list = oldAll().filter((d) => !d.family && !d.closed_at);
          const d = dialog(html`<div class="stack" style="gap:12px"><h2>${m0 ? 'Đổi thành Thu nợ — khách nào trả?' : 'Khách nào trả nợ?'}</h2>${m0 ? html`<div class="st-meta">Khoản đang đổi: <b>${Number(m0.amount) > 0 || m0.sign === 1 ? 'Thu' : 'Chi'} ${m0.kind === 'chuyen_khoan' ? 'CK' : 'TM'} ${fmt(amt0)}</b> "${m0.note || ''}". Chọn khách, chọn trả TM / CK.</div>` : ''}<input class="input" id="cp-find" placeholder="Tìm tên khách / bàn" aria-label="Tìm khách nợ"><div id="cp-list" class="stack"></div><button class="btn secondary" id="cp-close">Đóng</button></div>`);
          const paint = () => { const q = d.querySelector('#cp-find').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase(); const rows = list.filter((x) => (x.table_name || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().includes(q));
            d.querySelector('#cp-list').innerHTML = str(html`${rows.length ? rows.map(debtPayRow) : html`<p>Không có khoản nợ phù hợp.</p>`}`);
            if (m0) d.querySelectorAll('[data-paidamt]').forEach((x) => { const debt = list.find((y) => String(y.id) === x.dataset.paidamt); x.value = fmt(Math.min(amt0, Number(debt.amount))); });
            d.querySelectorAll('[data-paid]').forEach((sel) => sel.addEventListener('change', async () => {
              if (!sel.value) return; sel.disabled = true; let doi = null, daLuu = false;
              try {
                const debt = list.find((x) => String(x.id) === sel.dataset.paid); const amt = parseMoney(d.querySelector(`[data-paidamt="${sel.dataset.paid}"]`).value);
                if (!shortOk(debt, amt)) { sel.value = ''; sel.disabled = false; return; }
                if (m0) { const rest = amt0 - amt; doi = { m: { ...m0 }, i: conv, con: rest > 0 ? (Number(m0.amount) < 0 ? -1 : 1) * rest : 0 }; if (rest > 0) m0.amount = (Number(m0.amount) < 0 ? -1 : 1) * rest; else V.moves.splice(conv, 1); }
                await save(); daLuu = true; await thuNo('app_ca_debt_collect_part', {p_debt:debt.id,p_report:R.id,p_kind:sel.value,p_amount:amt,p_note:null}, doi); d.close(); rerender();
              } catch(e) { if (doi && !daLuu) traKhoan({ doi }); if (doi && !khoa) await save().catch(() => {}); if (daLuu) { if (!khoa) draw(); d.close(); } sel.disabled = false; showSaved(e.message,true); } })); bindMoneyInputs(d); };
          d.querySelector('#cp-find').addEventListener('input',paint); d.querySelector('#cp-close').onclick = () => d.close(); paint();
        };
        $('#cm-pick-debt')?.addEventListener('click', () => pickDebt());
        $$('[data-tothu]', root).forEach((x) => x.addEventListener('click', () => { const m = V.moves[Number(x.dataset.tothu)]; if (!Number(m.amount)) { showSaved('Ghi số tiền trước rồi mới đổi.', true); return; } pickDebt(Number(x.dataset.tothu)); }));
        // bước 5
        $('#cm-add-move')?.addEventListener('click', () => { V.moves.push({ kind: 'tien_mat', amount: null, note: '', sign: -1 }); V.noMoves = false; draw(); });
        $('#cm-add-ckmove')?.addEventListener('click', () => { V.moves.push({ kind: 'chuyen_khoan', amount: null, note: '', sign: -1 }); V.noMoves = false; draw(); });
        $('#cm-nomoves')?.addEventListener('change', (e) => { V.noMoves = e.target.checked; soft(); });
        $$('[data-mt]', root).forEach((b) => b.addEventListener('click', () => { const m = V.moves[b.dataset.mt]; m.sign = Number(b.dataset.v); m.amount = m.amount ? Math.abs(Number(m.amount)) * m.sign : null; draw(); }));
        $$('[data-mx]', root).forEach((b) => b.addEventListener('click', () => { V.moves.splice(Number(b.dataset.mx), 1); draw(); }));
        $$('[data-mv]', root).forEach((i) => i.addEventListener('input', () => {
          const m = V.moves[i.dataset.mv];
          if (i.dataset.k === 'note') m.note = i.value;
          else { const n = parseMoney(i.value); const sg = m.kind === 'doi_tien' ? 1 : chieu(m); m.amount = n === null ? null : n * sg; }
          soft();
        }));
        // bước 6–8
        $('#cm-cups')?.addEventListener('input', (e) => { const d = e.target.value.replace(/\D/g, ''); V.cups = d === '' ? null : Number(d); soft(); });
        $('#cm-diff-note')?.addEventListener('input', (e) => { V.diff_note = e.target.value; soft(); });
        $('#cm-add-ho')?.addEventListener('click', () => { V.handover.push({ content: '' }); draw(); });
        $$('[data-ho]', root).forEach((t) => t.addEventListener('input', () => { V.handover[t.dataset.ho].content = t.value; }));
        $$('[data-hox]', root).forEach((b) => b.addEventListener('click', () => { const h = V.handover.splice(Number(b.dataset.hox), 1)[0]; if (h?.id) (V.hoXoa ||= []).push(h.id); draw(); }));
        $$('[data-hodone]', root).forEach((b) => b.addEventListener('click', () => busy(async () => {
          await save(); await rpc('app_ca_handover_done', { p_item: Number(b.dataset.hodone), p_report: R.id, p_done: !b.dataset.undo });
          const h = R.carried.find((x) => String(x.id) === b.dataset.hodone); h.done_at = b.dataset.undo ? null : 'x'; h.done_by_name = null; draw();
          if (h.task_id) showSaved(b.dataset.undo ? 'Đã bỏ đánh dấu — việc mở lại trong Công việc' : 'Đã xong — thẻ trong Công việc cũng tự đóng');
        })));
      }
      async function loadPhotos() {
        const figs = $$('.cm-photos figure[data-path]', root); if (!figs.length) return;
        const { data } = await sb.storage.from(BUCKET).createSignedUrls(figs.map((f) => f.dataset.path), 3600);
        const u = new Map((data || []).map((x) => [x.path, x.signedUrl]));
        figs.forEach((f) => { const url = u.get(f.dataset.path); if (url) { f.querySelector('img').src = url; f.querySelector('a').href = url; } });
      }
      bind();
    },
  };
}

const CM_CSS = html`<style>
  .ph-wrap { max-width: 560px; margin: 0 auto; }   /* bước 91: máy tính hiện giống điện thoại — 1 cột hẹp ở giữa */
  .cm-col { max-width: 560px; display: flex; flex-direction: column; gap: 12px; }
  .cm-card { gap: 10px; }
  .cm-sh { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; flex-wrap: wrap; }
  .cm-n { font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); }
  .cm-steps { display: flex; gap: 3px; width: 100%; } .cm-steps i { flex: 1; height: 5px; border-radius: 3px; background: var(--line); }
  .cm-parts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .cm-part { font: inherit; color: inherit; text-align: left; background: var(--card); border: 2px solid var(--line); border-radius: 14px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; cursor: pointer; min-width: 0; }
  .cm-part.cur { border-color: var(--primary); background: var(--caramel-soft); } .cm-part.done { border-color: var(--ok-line); background: var(--ok-bg); }
  .cm-part.lock { opacity: .6; cursor: not-allowed; }
  .cm-pn { font-weight: 800; font-size: 14px; } .cm-ps { font-size: 12px; color: var(--ink-2); }
  .cm-steps i.done { background: var(--ok-line); } .cm-steps i.cur { background: var(--primary); }
  .cm-nav { display: flex; gap: 8px; } .cm-nav .btn { flex: 1; min-height: 46px; }
  .cm-mobile-head { background: var(--forest); color: #fff; border-radius: 18px; padding: 16px 18px; margin-bottom: 12px; align-items: flex-start; }
  .cm-mobile-head a { color: inherit; font-size: 13px; font-weight: 600; opacity: .9; }
  .cm-mobile-head .cm-head-label { display: block; margin-top: 12px; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; opacity: .78; }
  .cm-mobile-head h1 { color: inherit; margin: 3px 0 0; font-size: 22px; }
  #cm-nhap.loi { background: #fff; color: #9b1c1c; border-radius: 8px; padding: 4px 8px; opacity: 1; font-weight: 600; }
  .cm-mobile-head small { display: block; margin-top: 5px; font-size: 12px; opacity: .82; }
  .cm-four-steps { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .cm-review-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
  .cm-review-row:last-child { border-bottom: 0; }
  .cm-review-row b { text-align: right; }
  .cm-fabi { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 170px); gap: 8px 10px; align-items: center; }
  .cm-lab { font-size: 14px; font-weight: 600; } .cm-lab small { display: block; font-weight: 400; color: var(--muted); font-size: 12px; }
  .cm-fabi .input.money { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
  .cm-signed { display: flex; gap: 4px; min-width: 0; } .cm-signed .input { min-width: 0; flex: 1; }
  .cm-checks { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
  .cm-person { border: 1px solid var(--line); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .cm-pay { display: flex; gap: 6px; flex-wrap: wrap; } .cm-pay .cm-paidamt { flex: 0 1 130px; width: auto; min-width: 0; } .cm-pay select { flex: 1 1 160px; width: auto; min-width: 0; }
  .cm-ph { display: flex; justify-content: space-between; gap: 8px; align-items: center; flex-wrap: wrap; }
  .cm-times { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 13px; color: var(--muted); }
  .cm-times label { display: inline-flex; gap: 4px; align-items: center; } .cm-times input[type=time] { width: 110px; }
  [data-gio-box]:empty { display: none; } .cm-gio { border: 1px solid #f59e0b; background: #fef3c7; color: #92400e; border-radius: 10px; padding: 8px 10px; font-size: 14px; display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; } .cm-gio label { display: flex; gap: 8px; align-items: center; font-weight: 600; min-height: 40px; margin: 0; cursor: pointer; }
  .cm-seg { display: inline-flex; border: 1px solid var(--line-strong); border-radius: 10px; overflow: hidden; flex: none; }
  .cm-seg button { border: 0; background: var(--card); color: var(--ink); font: inherit; font-size: 14px; font-weight: 600; padding: 7px 12px; min-height: 38px; cursor: pointer; }
  .cm-seg button[aria-pressed="true"] { background: var(--forest); color: #fff; }
  .cm-line { display: grid; grid-template-columns: minmax(0, 1fr) 120px auto; gap: 6px; align-items: center; }
  .cm-line .cm-wide { grid-column: 1 / -1; grid-row: 2; }
  .cm-line2 { display: grid; grid-template-columns: minmax(0, 1fr) 130px; gap: 6px; align-items: center; }
  .cm-big { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .cm-ckkv { grid-template-columns: minmax(0, 1fr) auto; } .cm-ckkv > div:nth-child(even) { text-align: right; font-variant-numeric: tabular-nums; } .cm-ckkv > .cm-ckt { border-top: 2px solid currentColor; padding-top: 4px; font-weight: 800; }
  .cm-dkk { display: flex; flex-direction: column; gap: 6px; font-size: 13px; line-height: 1.45; } .cm-dkk b:first-child { display: inline-block; min-width: 30px; }
  .cm-dk { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; } .cm-dk .input { flex: 1 1 150px; min-width: 0; width: auto; }
  .cm-debt .cm-line { grid-template-columns: minmax(0, 1fr) 120px auto; }
  .cm-real .kv > .cm-sub { padding-left: 14px; font-size: 13px; color: var(--ink-2); } .cm-real .kv > .cm-p { color: var(--ok-ink); } .cm-real .kv > .cm-m { color: #b91c1c; }
  .cm-real .kv > .cm-t { border-top: 2px solid currentColor; padding-top: 6px; margin-top: 4px; font-weight: 800; }
  .cm-ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }
  .cm-hp { display: flex; flex-direction: column; gap: 8px; border-top: 1px dashed var(--line); padding-top: 10px; }
  .cm-hp-tabs { align-self: flex-start; max-width: 100%; } .cm-hp-tabs button { white-space: nowrap; }
  @media (max-width: 480px) { .cm-hp-tabs { display: flex; width: 100%; } .cm-hp-tabs button { flex: 1 1 0; min-width: 0; padding: 7px 4px; font-size: 13px; line-height: 1.25; white-space: normal; } }   /* 30/11: thẻ Người ngoài bị cắt mép phải */
  .cm-hlist { display: flex; flex-direction: column; gap: 4px; max-height: 55vh; overflow-y: auto; border: 1px solid var(--line); border-radius: 10px; padding: 6px; }
  .cm-hp-g { font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--muted); padding: 6px 4px 2px; }
  .cm-hp-it { display: flex; justify-content: space-between; gap: 8px; align-items: center; text-align: left; font: inherit; font-size: 14px; background: var(--card); color: var(--ink);
    border: 1px solid var(--line-soft, var(--line)); border-radius: 8px; padding: 9px 10px; cursor: pointer; min-height: 42px; }
  .cm-hp-it:active { background: var(--line-soft); } .cm-hp-it strong { min-width: 0; overflow-wrap: anywhere; }
  .cm-real { display: flex; flex-direction: column; gap: 10px; } .cm-rc { border: 1px solid var(--line); border-radius: 12px; padding: 10px; }
  .cm-rc .kv { grid-template-columns: minmax(0, 1fr) auto; } .cm-rc .kv > div:nth-child(even) { text-align: right; font-variant-numeric: tabular-nums; } .cm-rt { background: var(--subtle, var(--line-soft)); }
  .cm-phrow { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .cm-photos { display: flex; gap: 6px; flex-wrap: wrap; }
  .cm-thumb { position: relative; margin: 0; width: 76px; height: 76px; flex: none; background: var(--line-soft); border-radius: 10px; overflow: hidden; border: 1px solid var(--line); }
  .cm-thumb a { display: block; width: 100%; height: 100%; }
  .cm-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cm-thumb .ph-del { position: absolute; top: 3px; right: 3px; width: 24px; height: 24px; border-radius: 50%; border: none; background: rgba(0,0,0,.6); color: #fff; font-size: 15px; line-height: 1; cursor: pointer; padding: 0; }
  .cm-phact { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; min-width: 0; }
  @media (max-width: 420px) { .ph-wrap.sc-wrap { padding-inline: 0; } .cm-mobile-head { border-radius: 0 0 20px 20px; margin-inline: -12px; margin-top: -12px; } .cm-fabi { grid-template-columns: minmax(0, 1fr) minmax(0, 140px); } .cm-line { grid-template-columns: minmax(0, 1fr) 105px auto; } .cm-line2 { grid-template-columns: minmax(0, 1fr) 110px; } }
</style>`;
