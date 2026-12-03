// Chốt tháng — phần tính, không đụng giao diện (thiết kế 03/12/2026: rút tiền cuối tháng).
//  phepTinh: gom chính các dòng của Sổ thu chi thành "doanh thu − phiếu chi − nợ từng người = phải rút về" (tổng luôn bằng số theo sổ).
//  hangMuc: chi phí / thu khác theo hạng mục, có % trên doanh thu, kèm các khoản của từng hạng mục.
const N = (v) => Number(v || 0);
const khoa = (s) => String(s || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
const z = () => ({ tm: 0, ck: 0 });
const tong = (o) => o.tm + o.ck;
export const NO_LE = 500000;
// các phiếu rút cuối tháng của một loại tiền (bản máy chủ cũ chỉ có slip)
export const phieu = (rut, p) => { const x = rut && rut[p]; if (!x) return []; return Array.isArray(x.slips) ? x.slips : x.slip ? [x.slip] : []; };   // người có tổng nợ trong tháng dưới mức này gộp vào "Nợ lẻ khác"

// stc = app_stc_month của đúng tháng · rut = khối rut của app_fin_month
export function phepTinh(stc, rut, noLe = NO_LE) {
  const cho = new Set(((stc && stc.ca_cho) || []).map(Number));   // luật 3 (tệp 270): ca chờ đối soát chưa vào sổ
  const its = ((stc && stc.items) || []).filter((x) => !x.void && x.src !== 'lech_thang' && !(x.ca_id != null && cho.has(Number(x.ca_id))));
  const cuoiId = new Set(['tm', 'ck'].flatMap((p) => phieu(rut, p).map((x) => x.id)).filter(Boolean).map((i) => 'w:' + i));
  const g = { dt: z(), chi: z(), lech: z(), khac: z(), lc: z() }; const giua = z(); const nguoi = new Map();
  for (const x of its) {
    const pm = x.pm === 'ck' ? 'ck' : 'tm'; const v = (x.book === 'thu' ? 1 : -1) * N(x.amount);
    if (x.to_qn) { if (!cuoiId.has(x.id)) giua[pm] += N(x.amount); continue; }
    if (x.col === 'no') {
      const k = khoa(x.who) || '?';
      if (!nguoi.has(k)) nguoi.set(k, { name: String(x.who || '').trim() || 'chưa rõ tên', tm: 0, ck: 0, n: 0 });
      const p = nguoi.get(k); p[pm] += v; p.n += 1; continue;
    }
    (g[x.col] || g.khac)[pm] += v;
  }
  const dau = { tm: N(stc && stc.opening && stc.opening.tm), ck: N(stc && stc.opening && stc.opening.ck) };
  const ps = [...nguoi.values()].map((p) => ({ ...p, total: p.tm + p.ck }));
  const lon = ps.filter((p) => Math.abs(p.total) >= noLe).sort((a, b) => a.total - b.total);
  const le = ps.filter((p) => Math.abs(p.total) < noLe);
  const row = (k, name, o, extra = {}) => ({ k, name, tm: o.tm, ck: o.ck, total: tong(o), ...extra });
  const rows = [row('dt', 'Doanh thu (khách đã trả)', g.dt), row('chi', 'Phiếu chi', g.chi),
    ...lon.map((p) => row('no', `Nợ ${p.name}`, p, { n: p.n })),
    ...(le.length ? [row('no_le', `Nợ lẻ khác (${le.length} người)`, { tm: le.reduce((s, p) => s + p.tm, 0), ck: le.reduce((s, p) => s + p.ck, 0) }, { people: le })] : []),
    row('lech', 'Lệch ca', g.lech), row('khac', 'Thu thêm ghi trong ca', g.khac), row('lc', 'Luân chuyển, quỹ kho', g.lc), row('dau', 'Tồn đầu tháng', dau)]
    .filter((r) => r.k === 'dt' || r.k === 'chi' || r.total !== 0);
  const phai = { tm: dau.tm + g.dt.tm + g.chi.tm + g.lech.tm + g.khac.tm + g.lc.tm + ps.reduce((s, p) => s + p.tm, 0),
    ck: dau.ck + g.dt.ck + g.chi.ck + g.lech.ck + g.khac.ck + g.lc.ck + ps.reduce((s, p) => s + p.ck, 0) };
  // tệp 273–274: một tháng nhiều phiếu rút cuối tháng; đã Chốt tiền thì số đã đủ (kể cả rút 0)
  const co = (p) => phieu(rut, p).length > 0 || !!(rut && rut.chot);
  const tongP = (p) => phieu(rut, p).reduce((s, x) => s + N(x.amount), 0);
  const cuoi = { tm: co('tm') ? tongP('tm') : null, ck: co('ck') ? tongP('ck') : null };
  const thuc = { tm: giua.tm + N(cuoi.tm), ck: giua.ck + N(cuoi.ck) };
  const lech = { tm: co('tm') ? phai.tm - thuc.tm : null, ck: co('ck') ? phai.ck - thuc.ck : null };
  // tự kiểm: phải rút − đã rút giữa tháng phải bằng "theo sổ" máy chủ tính
  const khop = !rut || ['tm', 'ck'].every((p) => !rut[p] || phai[p] - giua[p] === N(rut[p].book));
  return { rows, phai: { ...phai, total: tong(phai) }, giua: { ...giua, total: tong(giua) }, cuoi, thuc: { ...thuc, total: tong(thuc) }, lech,
    du: co('tm') && co('ck'), lechTong: N(lech.tm) + N(lech.ck), khop };
}

export const phanTram = (a, rev) => (N(rev) > 0 ? (N(a) / N(rev)) * 100 : null);
export const phanTramChu = (p) => (p === null ? '—' : `${(Math.round(p * 10) / 10).toFixed(1).replace('.', ',')}%`);

export function hangMuc(D) {
  const T = D.totals || {}; const rev = N(T.revenue); const cats = D.categories || [];
  const laKho = (c) => /kho tổng/i.test((c && c.name) || '');
  const soTien = (kind) => new Map((D.by_cat || []).filter((x) => x.kind === kind).map((x) => [x.category_id == null ? 0 : Number(x.category_id), N(x.amount)]));
  const khoan = (kind, id) => {
    const cung = (c) => (id === 0 ? c == null : Number(c) === id);
    return {
      moves: (D.moves || []).filter((m) => !m.excluded && (kind === 'chi' ? m.amount < 0 : m.amount > 0) && cung(m.category_id)),
      entries: (D.entries || []).filter((e) => e.kind === kind && cung(e.category_id)),
      ext: (D.ext || []).filter((e) => e.kind === kind && cung(e.category_id)),
    };
  };
  const dem = (it) => it.moves.length + it.entries.length + it.ext.length + ((it.kho || []).length);
  const xep = (kind) => {
    const by = soTien(kind); const out = [];
    for (const c of cats.filter((c) => c.kind === kind)) {
      const id = Number(c.id); let amt = by.get(id) || 0;
      if (kind === 'chi' && laKho(c)) {
        const giao = N(T.chi_kho); amt -= giao;
        out.push({ id: 'kho', cat: id, name: 'Hàng kho tổng giao cho quán', amount: giao, kho: true, items: { moves: [], entries: [], ext: [], kho: D.kho || [] }, sort: -2 });
        const it = khoan(kind, id);
        if (amt !== 0 || dem(it)) out.push({ id, cat: id, name: 'Quán trả nhà cung cấp (đang xếp mục Nguyên liệu kho tổng)', amount: amt, traNcc: true, items: it, sort: -1 });
        continue;
      }
      const it = khoan(kind, id);
      if (!c.active && amt === 0 && !dem(it)) continue;
      out.push({ id, cat: id, name: c.name, amount: amt, items: it, sort: N(c.sort_order) });
    }
    const it0 = khoan(kind, 0);
    if ((by.get(0) || 0) !== 0 || dem(it0)) out.push({ id: 0, cat: null, name: 'Chưa phân nhóm', amount: by.get(0) || 0, todo: true, items: it0, sort: 999 });
    for (const r of out) { r.n = dem(r.items); r.pct = phanTram(r.amount, rev); }
    return out.sort((a, b) => (b.amount !== 0) - (a.amount !== 0) || b.amount - a.amount || a.sort - b.sort);
  };
  const chi = xep('chi'); const thu = xep('thu').filter((r) => r.amount !== 0 || r.n);
  return { rev, chi, thu, tongChi: N(T.chi), tongThu: N(T.thu), lai: N(T.profit), khong: (D.moves || []).filter((m) => m.excluded),
    thieu: chi.filter((r) => r.amount === 0 && !r.kho && !r.todo && !r.traNcc).map((r) => r.name) };
}

// Danh sách việc trước khi Chốt tiền (tệp 274 + 277, mẫu "tab Chốt tháng" anh Tiến duyệt 03/12/2026) — chia 3 nhóm.
//  chan = true: việc của quản lý do máy chủ kiểm (dk.items) — chưa xong thì nút Chốt tiền khoá; thanh tiến độ CHỈ đếm các việc này.
//  Việc không chặn: ai = 'kt' | 'chu' (việc của kế toán / Chủ — ⏳, quản lý chỉ xem) · 'nhac' (quản lý nên xem, không chặn).
//  dk = app_fin_tien_xem.dk ({items, xem}) · rut = app_fin_month.rut · khoOk = app_fin_month.kho_ok (đã thêm khop) · hm = hangMuc(D) · rutCho = app_fin_missing.rut_cho
export const VIEC_NHOM = [['tien', 'Chốt tiền', 'Xong hết nhóm này thì nút Chốt tiền mới sáng.'],
  ['nl', 'Tiền nguyên liệu', 'Dòng đầu chặn Chốt tiền; các dòng còn lại để biết, không chặn.'],
  ['khac', 'Việc khác', 'Không chặn Chốt tiền, nhưng nên xem trước khi chốt.']];
const NHOM_CUA = { kho: 'nl', kho_kt: 'nl', hh_chot: 'nl', giao_bu: 'nl', kho_ok: 'nl', tra_ncc: 'nl', trung: 'khac', muc_thang: 'khac', rut_cho: 'khac' };
export function danhSachViec({ dk, rut, khoOk, hm, rutCho } = {}) {
  const its = [];
  const them = (x, chan, ai) => { const n = N(x.n); its.push({ list: [], ...x, n, ok: chan ? !!x.ok : n === 0, chan, ai }); };
  for (const x of (dk && dk.items) || []) them(x, true, 'ql');
  for (const x of (dk && dk.xem) || []) them(x, false, x.ai || 'nhac');
  if (rut) {   // web tự đếm, không chặn: số rút cuối tháng (Chốt tiền bắt tích "đã rút hết" ở màn soát), Chủ xác nhận tiền kho, phiếu chờ Chủ nhận, ghi trùng
    const thieu = ['tm', 'ck'].filter((p) => !phieu(rut, p).length); const n = rut.chot || !rut.ready ? 0 : thieu.length;
    them({ k: 'rut', ten: 'Nhập số rút tiền cuối tháng', n, text: !rut.ready ? 'Hết tháng mới rút được' : n ? `Chưa nhập ${thieu.map((p) => (p === 'tm' ? 'tiền mặt' : 'tài khoản')).join(' và ')} (không có tiền để rút thì nhập 0)` : 'Đã có phiếu rút cả tiền mặt và tài khoản' }, false, 'nhac');
    const kOk = !!(khoOk && khoOk.khop);
    them({ k: 'kho_ok', ten: 'Chủ xác nhận tiền nguyên liệu kho tổng', n: kOk ? 0 : 1, text: kOk ? `Chủ đã xác nhận${khoOk.by ? ` (${khoOk.by})` : ''}` : khoOk ? 'Số đã đổi sau lần xác nhận — Chủ xác nhận lại' : 'Chưa xác nhận' }, false, 'chu');
    const dups = rut.dups || [];
    them({ k: 'trung', ten: 'Khoản nghi ghi trùng', n: dups.length, text: dups.length ? `${dups.length} cặp cùng ngày, cùng số tiền (không chặn)` : 'Không có khoản nghi ghi trùng' }, false, 'nhac');
  }
  if (hm) {
    const tn = (hm.chi || []).find((r) => r.traNcc);
    if (tn) them({ k: 'tra_ncc', ten: 'Khoản trả nhà cung cấp đang xếp mục "Nguyên liệu kho tổng"', n: tn.n || 1, text: `${tn.n || 1} khoản nên xem lại (không chặn)` }, false, 'nhac');
    const th = hm.thieu || [];
    them({ k: 'muc_thang', ten: 'Mục chi hằng tháng đã có khoản', n: th.length, text: th.length ? `Chưa có: ${th.join(', ')} (không chặn)` : 'Mục chi nào cũng đã có khoản' }, false, 'nhac');
  }
  if (rutCho) them({ k: 'rut_cho', ten: 'Chủ nhận tiền các phiếu rút', n: rutCho.length, text: rutCho.length ? `${rutCho.length} phiếu chờ Chủ bấm Đã nhận tiền` : 'Chủ đã nhận hết' }, false, 'chu');
  for (const x of its) x.cls = x.ok ? 'ok' : x.chan ? 'todo' : x.ai === 'kt' || x.ai === 'chu' ? 'cho' : 'nhac';
  const chan = its.filter((x) => x.chan); const xong = chan.filter((x) => x.ok).length;
  const nhom = VIEC_NHOM.map(([g, ten, note]) => ({ g, ten, note, items: its.filter((x) => (NHOM_CUA[x.k] || 'tien') === g).sort((a, b) => b.chan - a.chan) })).filter((g) => g.items.length);
  return { nhom, xong, tong: chan.length, con: chan.length - xong };
}
// hạn Chốt tiền: ngày 05 tháng sau (sau ngày này lương tháng tự khoá)
export const hanChotTien = (m) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo, 5)); return d.toISOString().slice(0, 10); };

// kiểm tra hộp Chốt tháng trước khi gửi: lech = {tm, ck} (dương = thiếu), chon = {tm: {cach: 'quan'|'ql', people: [{employee_id, amount}], reason}, ck: …}
export function goiLech(lech, chon) {
  const out = []; const loi = [];
  for (const [p, method, ten] of [['tm', 'tien_mat', 'tiền mặt'], ['ck', 'chuyen_khoan', 'tài khoản']]) {
    const gp = N(lech[p]); if (!gp) continue;
    const c = (chon && chon[p]) || {}; const reason = String(c.reason || '').trim();
    if (!reason) loi.push(`Ghi lý do ${gp > 0 ? 'thiếu' : 'thừa'} quỹ ${ten}.`);
    if (gp < 0) { out.push({ method, quan_chiu: gp, reason, people: [] }); continue; }
    const people = c.cach === 'ql' ? (c.people || []).filter((x) => N(x.amount) > 0).map((x) => ({ employee_id: Number(x.employee_id), amount: N(x.amount) })) : [];
    const ps = people.reduce((s, x) => s + x.amount, 0);
    if (c.cach === 'ql' && !ps) loi.push(`Quỹ ${ten}: chọn Quản lý chịu thì gõ số tiền ít nhất một người.`);
    if (ps > gp) loi.push(`Quỹ ${ten}: quản lý chịu nhiều hơn số thiếu.`);
    out.push({ method, quan_chiu: Math.max(gp - ps, 0), reason, people });
  }
  return { lech: out, loi };
}

// tệp 279 (luật 5 + Q1): câu xem trước của hộp "Sửa khoản của ca" ở Chốt tháng.
// kq = kết quả app_fin_ca_move_save(..., p_xem = true): { lech_cu: {tien_mat, chuyen_khoan}, lech_moi: {…}, bu: [{report_id, item, lech_cu, lech_moi, bu_cu, bu_moi, xu_ly}] }
// lệch dương = dư, âm = thiếu; dòng bù dương = Thu khác, âm = Quán chịu. Trả mảng câu (câu đầu là câu chính).
const VND = (v) => Math.abs(N(v)).toLocaleString('vi-VN');
const LOAI = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
const lechChu = (v) => (N(v) === 0 ? 'khớp' : `${N(v) > 0 ? 'dư' : 'thiếu'} ${VND(v)}`);
const buChu = (v) => `${N(v) > 0 ? 'Thu khác' : 'Quán chịu'} ${VND(v)}`;
export function suaThangXem(kq, caId) {
  const cu = (kq && kq.lech_cu) || {}; const moi = (kq && kq.lech_moi) || {};
  const bu = ((kq && kq.bu) || []).filter((b) => caId === undefined || caId === null || Number(b.report_id) === Number(caId));
  const doi = ['tien_mat', 'chuyen_khoan'].filter((k) => N(cu[k]) !== N(moi[k]));
  if (!doi.length) return ['Sửa xong, số dư / thiếu của ca này không đổi.'];
  const out = [`Sửa xong, số của ca này đổi: ${doi.map((k) => `${LOAI[k]} ${lechChu(cu[k])} → ${lechChu(moi[k])}`).join(' · ')}.`];
  for (const k of doi) {
    const b = bu.find((x) => x.item === k);
    if (!b || !b.xu_ly) { out.push(`${LOAI[k]}: ca chưa xử lý chênh lệch — số chờ xử lý đổi theo, quản lý xử lý ở trang đối soát ca như thường.`); continue; }
    const c = N(b.bu_cu); const m = N(b.bu_moi);
    if (c === m) out.push(`${LOAI[k]}: phần đã xử lý vẫn đủ — không cần ghi thêm.`);
    else if (m === 0) out.push(`${LOAI[k]}: phần đã xử lý giữ nguyên; web bỏ dòng bù đã ghi trước (${buChu(c)}).`);
    else out.push(`${LOAI[k]}: phần đã xử lý (trừ lương, quán chịu, thu khác, ghép) giữ nguyên; web tự ghi ${buChu(m)}${c ? ` (trước đó ${buChu(c)})` : ''}.`);
  }
  return out;
}

// ===== tệp 281 (anh Tiến chọn 03/12): Chốt tháng sửa hết thu chi — nút trên từng dòng + khung ④ Nợ · Thu nợ · Luân chuyển =====
// nút của một khoản ở phiếu ca (D.moves): 'sua' · 'no' (chỉ khoản chi) · 'lc' · 'xoa'; ca chờ đối soát → ['mo_ca']; chỉ xem / khoản tự động → []
export function nutDong(m, { ro = false, cho = false } = {}) {
  if (ro || !m || m.auto) return [];
  if (cho) return ['mo_ca'];
  return Number(m.amount) < 0 ? ['sua', 'no', 'lc', 'xoa'] : ['sua', 'lc', 'xoa'];
}
// các dòng Nợ · Thu nợ · Luân chuyển của tháng, lấy từ Sổ thu chi (app_stc_month): mỗi dòng { id, loai, ca_id, date, pm, amount, title, ref }
//  loai: no_ca (cho nợ trong ca, ref = id nợ) · no_ngoai · thu_ca (khách trả nợ trong ca, ref = id nợ) · thu_ngoai · lc_ca (ref = mkey) · lc_ngoai (ref = id phiếu) · khac (chỉ xem)
//  luân chuyển 2 vế chỉ lấy vế chi (một phiếu một dòng); dòng gạch (void) bỏ
export function noLc(STC) {
  const out = [];
  for (const x of (STC && STC.items) || []) {
    if (x.void || (x.col !== 'no' && x.col !== 'lc')) continue;
    const id = String(x.id || ''); const ca = x.ca_id ? Number(x.ca_id) : null; let loai = 'khac'; let ref = null;
    if (x.col === 'no' && id.startsWith('dn:')) { loai = ca ? 'no_ca' : 'no_ngoai'; ref = Number(id.slice(3)); }
    else if (x.col === 'no' && id.startsWith('dc:')) { loai = ca ? 'thu_ca' : 'thu_ngoai'; ref = Number(id.split(':')[1]); }
    else if (x.col === 'lc' && id.startsWith('m:')) { if (x.book !== 'chi') continue; loai = 'lc_ca'; ref = id.split(':').slice(2).join(':'); }
    else if (x.col === 'lc' && id.startsWith('t:')) { if (x.book !== 'chi') continue; loai = 'lc_ngoai'; ref = Number(id.split(':')[1]); }
    out.push({ id, loai, ca_id: ca, date: x.date, pm: x.pm, book: x.book, amount: Number(x.amount || 0), title: x.title || x.who || '', meta: x.meta || '', ref });
  }
  return out.sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.ca_id || 0) - (b.ca_id || 0));
}
// ca thêm được khoản ở Chốt tháng: ca đã Hoàn thành đối soát, không nằm trong danh sách chờ (STC.ca_cho)
export function caThemDuoc(STC) {
  const cho = new Set(((STC && STC.ca_cho) || []).map(Number));
  const thu = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
  return ((STC && STC.cas) || []).filter((c) => c.done && !cho.has(Number(c.id)))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || (thu[a.shift] ?? 9) - (thu[b.shift] ?? 9));
}
