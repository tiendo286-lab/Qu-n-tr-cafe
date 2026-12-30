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
    .filter((r) => r.k === 'dt' || r.k === 'chi' || r.total !== 0 || r.tm !== 0 || r.ck !== 0);   // tệp 343: dòng đổi tiền mặt ↔ tài khoản (cộng = 0) vẫn hiện để cộng từng cột ra đúng dòng cuối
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
  return { rev, chi, thu, tongChi: N(T.chi), tongThu: N(T.thu), lai: N(T.profit),
    thieu: chi.filter((r) => r.amount === 0 && !r.kho && !r.todo && !r.traNcc).map((r) => r.name) };
}

// Danh sách việc trước khi Chốt tiền (tệp 274 + 277, mẫu "tab Chốt tháng" anh Tiến duyệt 03/12/2026) — chia 3 nhóm.
//  chan = true: việc của quản lý do máy chủ kiểm (dk.items) — chưa xong thì nút Chốt tiền khoá; thanh tiến độ CHỈ đếm các việc này.
//  Việc không chặn: ai = 'kt' | 'chu' (việc của kế toán / Chủ — ⏳, quản lý chỉ xem) · 'nhac' (quản lý nên xem, không chặn).
//  dk = app_fin_tien_xem.dk ({items, xem}) · rut = app_fin_month.rut · khoOk = app_fin_month.kho_ok (đã thêm khop) · hm = hangMuc(D) · rutCho = app_fin_missing.rut_cho
export const VIEC_NHOM = [['tien', 'Chốt tiền', 'Xong hết nhóm này thì nút Chốt tiền mới sáng.'],
  ['nl', 'Tiền nguyên liệu', 'Dòng đầu chặn Chốt tiền; các dòng còn lại để biết, không chặn.'],
  ['khac', 'Việc khác', 'Không chặn Chốt tiền, nhưng nên xem trước khi chốt.']];
const NHOM_CUA = { kho: 'nl', kho_kt: 'nl', hh_chot: 'nl', giao_bu: 'nl', kho_ok: 'nl', tra_ncc: 'nl', trung: 'khac', muc_thang: 'khac', rut_cho: 'khac', ghep_luong: 'khac' };
export function danhSachViec({ dk, rut, khoOk, hm, rutCho, tmCon } = {}) {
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
    const nc = dups.filter((x) => x.no_ca).length;
    them({ k: 'trung', ten: 'Khoản nghi ghi trùng', n: dups.length, text: dups.length ? `${dups.length} cặp cùng ngày, cùng số tiền${nc ? ` (${nc} cặp nợ ngoài ca trùng nợ trong ca)` : ''} (không chặn)` : 'Không có khoản nghi ghi trùng' }, false, 'nhac');
  }
  if (hm) {
    const tn = (hm.chi || []).find((r) => r.traNcc);
    if (tn) them({ k: 'tra_ncc', ten: 'Khoản trả nhà cung cấp đang xếp mục "Nguyên liệu kho tổng"', n: tn.n || 1, text: `${tn.n || 1} khoản nên xem lại (không chặn)` }, false, 'nhac');
    const th = hm.thieu || [];
    them({ k: 'muc_thang', ten: 'Mục chi hằng tháng đã có khoản', n: th.length, text: th.length ? `Chưa có: ${th.join(', ')} (không chặn)` : 'Mục chi nào cũng đã có khoản' }, false, 'nhac');
  }
  const gl = viecGhepLuong(tmCon); if (gl) them(gl, false, 'chu');   // tệp 282 (L23): không chặn Chốt tiền của quản lý, chặn Chốt tháng của Chủ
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
  if (kq && kq.mo_lai) {   // tệp 282 (L15): THÊM khoản vào ca đã Hoàn thành → ca tự mở lại, web không ghi dòng bù
    const so = doi.length ? `Số của ca đổi: ${doi.map((k) => `${LOAI[k]} ${lechChu(cu[k])} → ${lechChu(moi[k])}`).join(' · ')}.` : 'Số dư / thiếu của ca không đổi.';
    return ['Lưu xong, ca này sẽ TỰ MỞ LẠI — quản lý vào trang đối soát của ca xem lại rồi bấm Hoàn thành lại.', so, 'Tới khi Hoàn thành lại, tiền của ca chưa vào sổ; nếu tháng đã Chốt tiền thì dấu Chốt tiền tự bỏ.'];
  }
  if (!doi.length) return ['Sửa xong, số dư / thiếu của ca này không đổi.'];
  const out = [`Sửa xong, số của ca này đổi: ${doi.map((k) => `${LOAI[k]} ${lechChu(cu[k])} → ${lechChu(moi[k])}`).join(' · ')}.`];
  for (const k of doi) {
    const b = bu.find((x) => x.item === k);
    if (b && b.mo_lai) { out.push(`${LOAI[k]}: ca đang khớp, sửa xong thành ${lechChu(moi[k])} — lưu xong ca sẽ TỰ MỞ LẠI; quản lý vào trang đối soát của ca xử lý phần lệch rồi bấm Hoàn thành lại (tới lúc đó tiền của ca chưa vào sổ; tháng đã Chốt tiền thì dấu Chốt tiền tự bỏ).`); continue; }   // tệp 343
    if (!b || !b.xu_ly) { out.push(`${LOAI[k]}: ca chưa xử lý chênh lệch — số chờ xử lý đổi theo, quản lý xử lý ở trang đối soát ca như thường.`); continue; }
    const c = N(b.bu_cu); const m = N(b.bu_moi);
    if (c === m) out.push(`${LOAI[k]}: phần đã xử lý vẫn đủ — không cần ghi thêm.`);
    else if (m === 0) out.push(`${LOAI[k]}: phần đã xử lý giữ nguyên; web bỏ dòng bù đã ghi trước (${buChu(c)}).`);
    else out.push(`${LOAI[k]}: phần đã xử lý (trừ lương, quán chịu, thu khác, ghép) giữ nguyên; web tự ghi ${buChu(m)}${c ? ` (trước đó ${buChu(c)})` : ''}.`);
  }
  return out;
}

// ===== tệp 281 (anh Tiến chọn 03/12): Chốt tháng sửa hết thu chi — nút trên từng dòng + khung ④ Nợ · Thu nợ · Luân chuyển =====
// nút của một khoản ở phiếu ca (D.moves): 'sua' · 'no' (chỉ khoản chi) · 'thu_no' (chỉ khoản thu, tệp 291) · 'lc' · 'xoa'; ca chờ đối soát → ['mo_ca']; chỉ xem / khoản tự động → []
export function nutDong(m, { ro = false, cho = false } = {}) {
  if (ro || !m || m.auto) return [];
  if (cho) return ['mo_ca'];
  return Number(m.amount) < 0 ? ['sua', 'no', 'lc', 'xoa'] : ['sua', 'thu_no', 'lc', 'xoa'];
}
// các dòng Nợ · Thu nợ · Luân chuyển của tháng, lấy từ Sổ thu chi (app_stc_month): mỗi dòng { id, loai, ca_id, date, pm, amount, title, ref }
//  loai: no_ca (cho nợ trong ca, ref = id nợ) · no_ngoai · thu_ca (khách trả nợ trong ca, ref = id nợ) · thu_ngoai · lc_ca (ref = mkey) · lc_ngoai (ref = id phiếu) · khac (chỉ xem)
//  luân chuyển 2 vế chỉ lấy vế chi (một phiếu một dòng); dòng gạch (void) bỏ
// tệp 287: chữ nơi · ai ghi · giờ máy chủ gửi kèm mỗi khoản — dòng dựng lại giữ nguyên để vẽ dòng dưới (chỉ hiện, không dùng để tính)
const NOI_K = ['noi', 'noi_ca', 'ai', 'luc', 'sua_luc', 'luc_kieu'];
const noiCua = (x) => Object.fromEntries(NOI_K.filter((k) => x && x[k] !== undefined).map((k) => [k, x[k]]));
export function noLc(STC) {
  const out = [];
  for (const x of (STC && STC.items) || []) {
    if (x.void || (x.col !== 'no' && x.col !== 'lc')) continue;
    const id = String(x.id || ''); const ca = x.ca_id ? Number(x.ca_id) : null; let loai = 'khac'; let ref = null;
    if (x.col === 'no' && id.startsWith('dn:')) { loai = ca ? 'no_ca' : 'no_ngoai'; ref = Number(id.slice(3)); }
    else if (x.col === 'no' && id.startsWith('dc:')) { loai = ca ? 'thu_ca' : 'thu_ngoai'; ref = Number(id.split(':')[1]); }
    else if (x.col === 'lc' && id.startsWith('m:')) { if (x.book !== 'chi') continue; loai = 'lc_ca'; ref = id.split(':').slice(2).join(':'); }
    else if (x.col === 'lc' && id.startsWith('t:')) { if (x.book !== 'chi') continue; loai = 'lc_ngoai'; ref = Number(id.split(':')[1]); }
    out.push({ id, loai, ca_id: ca, date: x.date, pm: x.pm, book: x.book, amount: Number(x.amount || 0), title: x.title || x.who || '', meta: x.meta || '', ref, src: x.src || '', ...noiCua(x) });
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

// ===== tệp 282 (anh Tiến duyệt mẫu 03–04/12): Chốt tháng một trang =====
// Bảng thu theo ngày: mỗi ngày Doanh thu (từng ca) + Thu khác (từng khoản) + Tổng. Doanh thu của ca lấy số phiếu ca (app_stc_month.cas[].nv_raw.revenue);
//  thu khác = khoản thu ở phiếu ca đã có mục + khoản thu thêm tay + khoản thu Chủ nhận ngoài. khopDt / khopThu = tổng theo ngày có bằng số đầu trang không.
export function thuTheoNgay(D, STC) {
  const by = new Map(); const g = (d) => { if (!by.has(d)) by.set(d, { date: d, dt: 0, thu: 0, cas: [], khoan: [] }); return by.get(d); };
  for (const c of (STC && STC.cas) || []) { const v = N((c.nv || c.nv_raw || {}).revenue); /* tệp 343: số đã đối soát (như ô Doanh thu đầu trang), không lấy số nhân viên gõ lúc chốt ca */ const r = g(c.date); r.dt += v; r.cas.push({ id: c.id, shift: c.shift, dt: v, done: !!c.done }); }
  const them = (d, note, amount, src, ref) => { if (!d) return; const r = g(d); r.thu += N(amount); r.khoan.push({ note: note || '', amount: N(amount), src, ...ref }); };
  for (const m of (D && D.moves) || []) if (!m.excluded && N(m.amount) > 0) them(m.date, m.note, m.amount, 'ca', { report_id: m.report_id, shift: m.shift });
  for (const e of (D && D.entries) || []) if (e.kind === 'thu') them(e.entry_date, e.note, e.amount, 'ngoai', { id: e.id });
  for (const e of (D && D.ext) || []) if (e.kind === 'thu') them(e.date, e.note, e.amount, 'chu', {});
  const rows = [...by.values()].filter((r) => r.dt || r.thu || r.cas.length).sort((a, b) => String(a.date).localeCompare(String(b.date))).map((r) => ({ ...r, tong: r.dt + r.thu }));
  const tong = { dt: rows.reduce((s, r) => s + r.dt, 0), thu: rows.reduce((s, r) => s + r.thu, 0) }; tong.tong = tong.dt + tong.thu;
  const T = (D && D.totals) || {};
  return { rows, tong, khopDt: tong.dt === N(T.revenue), khopThu: tong.thu === N(T.thu) };
}
// Khoản nợ của tháng chia khung: ds = app_fin_tien_xem.no · rows = noLc(STC).
//  khach: mỗi khoản nợ khách một dòng { …nợ, tt: con | da_thu | tru_luong | quan_chiu, ghi: dòng ghi nợ (để Sửa / ×), thu: dòng thu nợ (để Bỏ thu) }
//  noiBo: theo người (Kho tổng, Chủ, người quen, người nhà) — chỉ để biết, không chặn chốt · lc: luân chuyển · khac: dòng không gắn được khoản nợ nào (vẫn hiện, không mất)
export const NO_TT = { con: 'Còn nợ', da_thu: 'Đã thu', tru_luong: 'Đã chuyển trừ lương', quan_chiu: 'Quán chịu', nha: 'Người nhà — không thu', bu_tru: 'Bù trừ Quỹ kho' };
export const NO_GRP = { kho: 'Kho tổng', chu: 'Chủ', khac: 'Người quen / nợ khác', nha: 'Người nhà' };
// 08/12/2026 (anh Tiến): Thu nợ nhiều khoản ở Chốt tháng — mọi khoản còn nợ (khách trước, rồi nợ nội bộ), mỗi khoản thu đủ số, ngoài ca, cùng một ngày.
export function thuNhieu(ds) {
  const con = (ds || []).filter((d) => !d.closed_at && Number(d.id) > 0 && N(d.amount) > 0)
    .map((d) => ({ ...d, amount: N(d.amount), khach: (d.grp || 'khach') === 'khach' }));
  const theoNgay = (a, b) => String(a.date).localeCompare(String(b.date)) || Number(a.id) - Number(b.id);
  return { khach: con.filter((d) => d.khach).sort(theoNgay),
    noiBo: con.filter((d) => !d.khach).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi') || theoNgay(a, b)) };
}
// ngày thu sớm nhất được chọn = ngày ghi nợ muộn nhất trong các khoản đã tích (máy chủ không cho thu trước ngày ghi nợ)
export const thuNhieuTu = (chon) => (chon || []).reduce((m, d) => (String(d.date || '') > m ? String(d.date) : m), '');

export function nhomNo(ds, rows) {
  const byId = new Map((ds || []).map((d) => [Number(d.id), d])); const dn = new Map(); const dc = new Map(); const lc = []; const khac = [];
  for (const r of rows || []) {
    if (r.loai === 'lc_ca' || r.loai === 'lc_ngoai') lc.push(r);
    else if ((r.loai === 'no_ca' || r.loai === 'no_ngoai') && byId.has(Number(r.ref))) dn.set(Number(r.ref), r);
    else if ((r.loai === 'thu_ca' || r.loai === 'thu_ngoai') && byId.has(Number(r.ref))) dc.set(Number(r.ref), r);
    else khac.push(r);
  }
  // 04/12 (anh Tiến duyệt): nợ tiền mặt của ca không có dòng "dn:" — máy chủ tính thẳng vào két thành dòng "Khách mượn – <tên>" (m:…).
  //  Ghép dòng đó với khoản nợ cùng ca, cùng số, cùng tên (mỗi dòng một lần) → dòng ghi no_ca để Sửa / Thành khoản chi / × (máy chủ nhận nợ TM như nợ CK).
  //  Không ghép được thì để nguyên ở "dòng khác" — không đoán khoản nợ.
  const ghiThem = []; const ten = (s) => String(s || '').trim();
  for (const d of ds || []) {
    if (d.kind !== 'muon' || !d.report_id || dn.has(Number(d.id))) continue;
    const i = khac.findIndex((r) => r.loai === 'khac' && String(r.id).startsWith('m:') && Number(r.ca_id) === Number(d.report_id)
      && N(r.amount) === N(d.amount) && ten(r.title) === `Khách mượn – ${ten(d.name)}`);
    if (i < 0) continue;
    const r = khac.splice(i, 1)[0];
    const g = { id: `tm:${d.id}`, loai: 'no_ca', ca_id: Number(d.report_id), date: r.date, pm: 'tm', book: 'chi', amount: N(d.amount), title: `Nợ TM – ${ten(d.name)}`, meta: '', ref: Number(d.id), ...noiCua(r) };
    dn.set(Number(d.id), g); ghiThem.push(g);
  }
  // 08/12/2026 (anh Tiến: "dòng này đang hiện thông tin trùng với những gì ở tab khác") — "dòng khác" bỏ những dòng đã có ở chỗ khác, số tiền không đổi:
  //  • phiếu rút về Quỹ ngoài (withdrawal) + lệch quỹ cuối tháng (lech_thang): đã ở khung Tiền rút về / phép tính
  //  • Fabi ghi khách trả nợ chưa gắn (fabi_no, chỉ ca trước 15/11 khi Fabi còn bật trả nợ): đã tính vào tiền của ca
  //  • tiền ra của khoản nợ kiểu cũ — cho vay cũ (loan) / khoản chi "Thành nợ" cũ (m:, không phải "Khách mượn – …"): có khoản nợ ngoài ca cùng ngày, cùng số ở danh sách trên (mỗi khoản một lần)
  //  Còn lại (thu nợ của khoản tháng trước, dòng không ghép được) vẫn giữ — không mất dòng.
  const KHAC_AN = new Set(['withdrawal', 'lech_thang', 'fabi_no']);
  const choGhep = (ds || []).filter((d) => !d.report_id); const khacAn = [];
  for (let i = khac.length - 1; i >= 0; i--) {
    const r = khac[i]; let bo = KHAC_AN.has(r.src);
    const kieuCu = r.src === 'loan' || String(r.id).startsWith('l:') || (String(r.id).startsWith('m:') && !/^Khách mượn –/.test(ten(r.title)));
    if (!bo && r.loai === 'khac' && r.book === 'chi' && kieuCu) {
      const j = choGhep.findIndex((d) => N(d.amount) === N(r.amount) && String(d.date) === String(r.date));
      if (j >= 0) { choGhep.splice(j, 1); bo = true; }
    }
    if (bo) khacAn.unshift(...khac.splice(i, 1));
  }
  const tt = (d) => (!d.closed_at ? 'con' : d.collect_kind === 'quan_chiu' ? 'quan_chiu' : d.collect_kind === 'tru_luong' ? 'tru_luong' : d.collect_kind === 'gia_dinh' ? 'nha' : d.collect_kind === 'bu_tru' ? 'bu_tru' : 'da_thu');   // tệp 294: bù trừ Quỹ kho — không có tiền vào quán
  const dong = (d) => ({ ...d, amount: N(d.amount), tt: tt(d), ghi: dn.get(Number(d.id)) || null, thu: dc.get(Number(d.id)) || null });
  const laKhach = (d) => (d.grp || 'khach') === 'khach';
  const khach = (ds || []).filter(laKhach).map(dong);
  const con = khach.filter((d) => d.tt === 'con' && !d.cu);
  const nb = new Map();
  for (const d of (ds || []).filter((x) => !laKhach(x)).map(dong)) {
    const k = `${d.grp}|${String(d.name || '').trim().toLowerCase()}`;
    if (!nb.has(k)) nb.set(k, { name: String(d.name || '').trim() || '(không ghi tên)', grp: d.grp, con: 0, tong: 0, items: [] });
    const g = nb.get(k); g.items.push(d); g.tong += d.amount; if (d.tt === 'con') g.con += d.amount;
  }
  const thuTu = { kho: 0, chu: 1, khac: 2, nha: 3 };
  const noiBo = [...nb.values()].sort((a, b) => (thuTu[a.grp] ?? 9) - (thuTu[b.grp] ?? 9) || b.con - a.con || a.name.localeCompare(b.name));
  return { khach, conKhach: { n: con.length, tong: con.reduce((s, d) => s + d.amount, 0) }, noiBo, lc, khac, khacAn, ghiThem };
}
// Khoản nghi ghi trùng (app_fin_month.rut.dups) chia 2 loại: chi ↔ nợ ngoài ca (cũ) · nợ ngoài ca ↔ nợ trong ca (L10, có no_ca)
export function trungNo(dups) {
  const chiNo = []; const noCa = [];
  for (const x of dups || []) (x.no_ca ? noCa : chiNo).push(x);
  return { chiNo, noCa, n: chiNo.length + noCa.length };
}
// Việc chặn Chốt THÁNG thêm ở tệp 282 (L23): ghép lương tiền mặt. tmCon = app_fin_tien_xem.tm_con (null = máy chủ chưa có → không hiện)
export const viecGhepLuong = (tmCon) => (tmCon === null || tmCon === undefined ? null
  : { k: 'ghep_luong', ten: 'Lương tiền mặt có nơi trả', n: N(tmCon), text: N(tmCon) ? `Còn ${N(tmCon)} lượt trả lương tiền mặt chưa có nơi trả (chưa ghép phiếu chi, chưa có Quản lý tổng trả) — chặn Chốt tháng` : 'Mọi lượt trả lương tiền mặt đã có nơi trả' });

// ===== Chốt tháng xếp theo màu (anh Tiến duyệt mẫu 07/12/2026): đỏ cần xử lý · vàng chờ kế toán / Chủ · xanh đã xong · xám để biết =====
const tienChu = (v) => `${String(Math.round(N(v))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;
// danh sách việc một cột: đỏ (việc chặn trước, rồi việc nhắc) · vàng · xanh — giữ thứ tự gốc trong từng loại
export function xepMau(DS) {
  const all = ((DS && DS.nhom) || []).flatMap((g) => g.items || []);
  const dang = all.filter((x) => !x.ok);
  return {
    do: [...dang.filter((x) => x.cls === 'todo'), ...dang.filter((x) => x.cls === 'nhac')],
    vang: dang.filter((x) => x.cls === 'cho'),
    xanh: all.filter((x) => x.ok),
    chanTien: all.filter((x) => x.chan && !x.ok).length,
  };
}
// dòng của khung "Còn thiếu để chốt tháng" (app_fin_missing) ↔ việc tương ứng trong danh sách việc; null = không có việc nào tương ứng
export const MISS_VIEC = { in_progress: 'phieu', ca_left: 'ca', uncat: 'xep', gap: 'lech', no_khach: 'no_khach', thieu_phieu: 'phieu', ca_du: 'lech', rut_cho: 'rut_cho', ext: null };
// dòng Còn thiếu chỉ ẩn khi việc tương ứng đang hiện đỏ / vàng trong danh sách (khỏi trùng); việc đã xong mà máy chủ vẫn chặn → dòng vẫn hiện
export function missHien({ DS, hienDS } = {}) {
  const by = new Map(((DS && DS.nhom) || []).flatMap((g) => g.items || []).map((x) => [x.k, x]));
  return (key) => { if (!hienDS) return true; const k = MISS_VIEC[key]; if (k == null) return true; const it = by.get(k); return !it || !!it.ok; };
}
// màu dải đầu mỗi khung tiền
// 08/12/2026 (anh Tiến): tiền tài khoản rút sau ngày cuối tháng làm phiếu "Chuyển tiền về quỹ" ở CA của ngày chuyển, chọn tháng trước
// (phiếu ngoài ca ở Chốt tháng tính vào ngày cuối tháng → các ngày đầu tháng sau báo lệch ngân hàng).
// conTk: tiền còn trong tài khoản chưa có phiếu rút = số dư ngân hàng cuối tháng − tổng phiếu rút tài khoản (null khi chưa có số dư).
export const conTk = (rut) => (rut && rut.bank_real !== null && rut.bank_real !== undefined ? Number(rut.bank_real) - phieu(rut, 'ck').reduce((s, y) => s + Number(y.amount || 0), 0) : null);
// ckChiSo0: hết tháng rồi (máy chủ: ready = tháng đã qua) → ô rút tài khoản ở Chốt tháng chỉ nhận 0 (không còn tiền để rút)
export const ckChiSo0 = (rut) => !!(rut && rut.ready);
// lechThangTruoc: ngày lệch ngân hàng (lech = sổ − ngân hàng) đúng bằng tiền tháng trước còn trong tài khoản
export const lechThangTruoc = (x, con) => Number(con) > 0 && Number(x && x.lech) === -Number(con);

export function mauKhung({ RT, TC, conKhach, HM, khoXong, conThieu, TN } = {}) {
  const m = (mau, chu) => ({ mau, chu });
  let rut;
  if (!RT || !RT.ready) rut = m('xam', 'Hết tháng mới rút');
  else if (TC) rut = m('xanh', '✓ Đã Chốt tiền');
  else {
    const thieu = ['tm', 'ck'].filter((p) => !phieu(RT, p).length);
    if (thieu.length) rut = m('do', `Cần xử lý · chưa nhập ${thieu.map((p) => (p === 'tm' ? 'tiền mặt' : 'tài khoản')).join(' và ')}`);
    else if (['tm', 'ck'].some((p) => phieu(RT, p).some((x) => x.status !== 'da_nhan'))) rut = m('vang', 'Chờ Chủ nhận tiền');
    else rut = m('xanh', '✓ Đã nhập đủ');
  }
  const ck = conKhach || {};
  const kn = N(ck.n) ? m('do', `Cần xử lý · ${N(ck.n)} khoản · ${tienChu(ck.tong)}`) : m('xanh', '✓ Không còn nợ khách');
  const chiRows = (HM && HM.chi) || []; const th = conThieu || [];
  const nTodo = chiRows.filter((r) => r.todo).reduce((t, r) => t + (N(r.n) || 1), 0); const nNcc = chiRows.filter((r) => r.traNcc).reduce((t, r) => t + (N(r.n) || 1), 0);
  let chi;
  if (nTodo || nNcc || th.length) chi = m('do', `Cần xử lý · ${[nTodo ? `${nTodo} khoản chưa phân nhóm` : '', nNcc ? `${nNcc} khoản trả NCC cần xem lại` : '', th.length ? `thiếu ${th.join(', ')}` : ''].filter(Boolean).join(' · ')}`);
  else if (chiRows.some((r) => r.kho) && !khoXong) chi = m('vang', 'Chờ Chủ xác nhận hàng kho tổng');
  else chi = m('xanh', '✓ Không còn việc');
  const nNgay = ((TN && TN.rows) || []).filter((r) => (r.cas || []).some((c) => c.done === false)).length;
  const thu = nNgay ? m('do', `${nNgay} ngày có ca chưa Hoàn thành ●`) : m('xanh', '✓ Mọi ca đã Hoàn thành');
  return { rut, kn, chi, thu, nb: m('xam', 'Để biết · không chặn'), lc: m('xanh', '✓ Không có việc phải làm') };
}
