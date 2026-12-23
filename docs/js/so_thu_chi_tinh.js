// Sổ thu chi mới (đợt 1) — hàm tính thuần, không đọc DOM, không gọi máy chủ.
// Thiết kế: tai_lieu/superpowers/specs/2026-11-18-so-thu-chi-moi-design.md · Bài thử: kiem_tra/so_thu_chi_tinh_dot1.mjs
// Dữ liệu vào: kết quả app_stc_month (danh sách ca + danh sách khoản chuẩn hoá). Mỗi khoản: book thu|chi, pm tm|ck, col, amount > 0.

export const START = '2026-11-01';
export const FLOAT = 1000000;          // gối đầu két
export const ALERT = 20000000;         // tiền mặt quá mức này thì nhắc chuyển về Quỹ ngoài
export const SHIFT_ORDER = ['Sáng', 'Chiều', 'Tối'];
// bước 163: ô Ca trong "+ Thêm phiếu" — chỉ ca của ngày đang chọn, Sáng → Chiều → Tối; ca chưa thêm được thì ok=false kèm lý do
export function caChoices(cas, date, { locked = false } = {}) {
  if (!date) return [];
  const pos = (s) => { const i = SHIFT_ORDER.indexOf(s); return i < 0 ? 99 : i; };
  return (cas || []).filter((c) => c.date === date).sort((a, b) => pos(a.shift) - pos(b.shift)).map((c) => {
    // bước 171: ca đã bấm Hoàn thành đối soát thì khoá thêm phiếu — phải Mở lại ở bước 6 trước
    const done = !locked && !!c.recon_money_done && !!c.done;
    const why = locked ? 'tháng đã chốt' : !c.recon_money_done ? 'chưa xác nhận Fabi' : done ? 'đã hoàn thành đối soát, Mở lại mới thêm được' : null;
    return { id: c.id, label: `Ca ${c.shift}` + (c.staff ? ` · ${c.staff}` : ''), ok: !why, why, done };
  });
}
// bước 168: điều kiện nút "Xác nhận Fabi" (phần A) — GIỮ ĐÚNG luật cũ của partA, chỉ gom về 1 chỗ để thanh cuối màn hình dùng chung.
// k: chỗ cần xử lý (red = ô đỏ ở ①, kt = chờ kế toán, cash = ô tiền mặt thực nhận)
export function fabiNeeds(ca, checks) {
  const f = ca.fabi || {}; const kt = ca.kt_wait || ca.bank_ck == null; const byCa = ca.cash_mode === 'ca';
  const need = [];
  if ((checks || []).filter((x) => ['mo', 'dt', 'no'].includes(x.k)).some((x) => x.st === 'red')) need.push({ k: 'red', txt: 'còn ô đỏ ở ①' });
  if (kt || !f.has) need.push({ k: 'kt', txt: 'chờ kế toán' });
  if (byCa && ca.ql_counted == null) need.push({ k: 'cash', txt: 'chưa nhập tiền mặt thực nhận' });
  // bước 173: số sửa (máy Fabi ghi sai) đang chờ Chủ duyệt / bị từ chối → máy chủ chặn Xác nhận Fabi
  const fx = Object.values(ca.fixes || {});
  if (fx.some((q) => q?.status === 'cho')) need.push({ k: 'fix', txt: 'số sửa chờ Chủ duyệt' });
  if (fx.some((q) => q?.status === 'tu_choi')) need.push({ k: 'fix', txt: 'Chủ từ chối số sửa' });
  return need;
}
// bước 168: việc còn lại để hoàn thành đối soát 1 ca (thanh "Hoàn thành đối soát ca" cuối màn hình điện thoại / máy tính)
//  chưa xác nhận Fabi → các điều kiện của nút Xác nhận Fabi; đã xác nhận → các dòng chênh lệch chưa xử lý (bấm nhảy tới bảng đó ở phần B)
export function dsTodo(ca, checks, gaps) {
  if (!ca.recon_money_done) return { step: 'fabi', need: fabiNeeds(ca, checks) };
  const pend = (gaps || []).filter((g) => !g.done);
  return { step: pend.length ? 'lech' : 'xong', need: pend.map((g) => ({ k: 'gap', pm: g.pm, book: g.amt > 0 ? 'thu' : 'chi',
    txt: `${g.pm === 'tm' ? 'Tiền mặt' : 'Chuyển khoản'} ${g.amt > 0 ? 'dư' : 'thiếu'} ${fmt(g.amt)}${g.wait ? ' — chờ Chủ duyệt' : ' chưa xử lý'}` })) };
}
// bước 168: Thu nợ chỉ hiện nợ phát sinh TRƯỚC ca ghi thu (nợ ca sáng trả ca chiều cùng ngày vẫn được); phiếu ngoài ca: nợ từ ngày đó trở về trước.
// o = 1 dòng open_debts (date + from "ca Sáng 05/11" hoặc "quản lý ghi"); at = { date, shift } (shift trống = ngoài ca). Máy chủ (tệp 147) chặn lại.
export function debtOrigin(o) { const m = /^ca (\S+) /.exec(String(o?.from || '')); return { date: o?.date || null, shift: o?.shift || (m ? m[1] : null) }; }
export function debtBefore(o, at) {
  const g = debtOrigin(o);
  if (!g.date || !at?.date) return true;   // thiếu ngày thì không ẩn (máy chủ kiểm lại)
  if (at.shift && g.shift) return g.date < at.date || (g.date === at.date && shiftRank(g.shift) < shiftRank(at.shift));
  return g.date <= at.date;   // phiếu ngoài ca, hoặc nợ quản lý ghi (không có ca): ghi trong ngày đó hoặc trước
}
export const COLS = {
  thu: [['dt', 'Doanh thu'], ['no', 'Thu nợ'], ['khac', 'Thu khác'], ['lc', 'Luân chuyển'], ['lech', 'Chênh lệch']],
  chi: [['chi', 'Các khoản chi'], ['no', 'Cho nợ'], ['lc', 'Luân chuyển'], ['lech', 'Chênh lệch']],
};

const fmt = (v) => Math.round(Math.abs(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(v);
const live = (items) => items.filter((x) => !x.void);
const total = (items) => items.reduce((a, x) => a + Number(x.amount || 0), 0);
const shiftRank = (s) => { const i = SHIFT_ORDER.indexOf(s); return i < 0 ? 99 : i; };

// tệp 240: khoản chi còn phải phân loại — "→ Trừ lương" và "Không tính" (no_cost) coi là đã phân loại (như app__stc_ds_missing)
export const needCat = (x) => x.book === 'chi' && x.col === 'chi' && !x.cat && !x.no_cost;
export const coLyDo = (x) => x.col === 'khac' && !x.cat && !!x.ly_do;   // khoản thu chọn Không tính bằng tay
export const khongTinh = (x) => x.book === 'chi' && x.col === 'chi' && !x.cat && !!x.no_cost;

export function sumItems(items, { book, pm, col, date, caId } = {}) {
  return total(live(items).filter((x) => (!book || x.book === book) && (!pm || x.pm === pm) && (!col || x.col === col)
    && (!date || x.date === date) && (caId === undefined || (x.ca_id ?? null) === caId)));
}

// bước 164 (Sổ thu / Sổ chi gọn): cột cả tháng bằng 0 theo bảng tiền đang xem (cột đang chọn không bao giờ ẩn)
export function zeroCols(items, book, pm, keep = '') {
  return COLS[book].map(([k]) => k).filter((k) => k !== keep && !sumItems(items, { book, pm, col: k }));
}
// ô số ở phần đầu: số tiền, dòng phụ chỉ khi có việc, viền vàng khi có việc chờ, mờ khi bằng 0
export function tileInfo(D, book, pm, k) {
  const its = live(D.items || []); const v = sumItems(its, { book, pm, col: k }); let sub = '', warn = false;
  if (k === 'lech') { const w = its.filter((x) => x.book === book && x.pm === pm && x.col === 'lech' && /Chờ/.test(x.status || '')).length; if (w) { sub = `${w} ca chờ xử lý`; warn = true; } }
  else if (book === 'thu' && k === 'no') { const c = (D.open_debts || []).length; if (c) sub = `+ ${c} khách còn nợ`; }
  else if (book === 'chi' && k === 'chi') {
    const todo = its.filter((x) => x.pm === pm && needCat(x)).length;
    if (todo) { sub = `${todo} khoản cần phân loại`; warn = true; }
    else { const nc = sumItems(its.filter((x) => x.no_cost), { book: 'chi', pm, col: 'chi' }); if (nc) sub = `trong đó ${fmt(nc)} không tính chi phí`; }
  } else if (book === 'chi' && k === 'no') { const c = (D.people || []).filter((p) => Number(p.open) > 0).length; if (c) sub = `${c} người nợ`; }
  return { v, sub, warn, zero: !v && !sub };   // ô còn việc (vd khách còn nợ) không coi là ô 0 → không bị ẩn trên điện thoại
}
// dòng "Đang lọc:" — mỗi điều kiện một nút ✕ (thứ tự q, src, type, cat, st)
export function locChips(f, names = {}) {
  const lab = (opts, v) => ((opts || []).find((o) => o[0] === v) || [v, v])[1];
  const out = [];
  if (f.q) out.push({ k: 'q', label: `Tìm "${f.q}"` });
  if (f.src) out.push({ k: 'src', label: `Nguồn: ${lab(names.src, f.src)}` });
  if (f.type) out.push({ k: 'type', label: `Loại: ${(names.type || {})[f.type] || f.type}` });
  if (f.cat) out.push({ k: 'cat', label: `Nhóm: ${f.cat}` });
  if (f.st) out.push({ k: 'st', label: `Trạng thái: ${lab(names.st, f.st)}` });
  if (f.no) out.push({ k: 'no', label: `Nợ của: ${lab(names.no, f.no)}` });
  if (f.cl) out.push({ k: 'cl', label: `Chênh lệch: ${f.cl === 'con' ? 'còn chưa xử lý' : 'đã xử lý'}` });
  return out;
}

function byColOf(items, book) {
  const o = {}; COLS[book].forEach(([k]) => { o[k] = total(live(items).filter((x) => x.col === k)); }); return o;
}

// Khoản gạch ngang (void) vẫn nằm trong danh sách để hiện, nhưng không cộng vào tổng.
export function dayTree(data, book, pm, col = null) {
  const its = data.items.filter((x) => x.book === book && x.pm === pm && (!col || x.col === col));
  const total = (list) => live(list).reduce((a, x) => a + Number(x.amount || 0), 0);
  const dates = [...new Set([...data.cas.map((c) => c.date), ...its.map((x) => x.date)])].sort().reverse();
  return dates.map((date) => {
    const cas = data.cas.filter((c) => c.date === date).sort((a, b) => shiftRank(a.shift) - shiftRank(b.shift))
      .map((c) => { const ci = its.filter((x) => x.ca_id === c.id); return { caId: c.id, shift: c.shift, staff: c.staff, total: total(ci), byCol: byColOf(ci, book), items: ci }; })
      .filter((c) => !col || c.total > 0);
    const oi = its.filter((x) => x.date === date && (x.ca_id ?? null) === null);
    const outside = { total: total(oi), byCol: byColOf(oi, book), items: oi };
    const all = its.filter((x) => x.date === date);
    return { date, total: total(all), byCol: byColOf(all, book), cas, outside };
  }).filter((d) => (col ? d.total > 0 : d.total > 0 || d.cas.length > 0));
}

// phép tính lệch sau ghép: "30.000 − 20.000 ghép = 10.000" (chưa ghép thì rỗng)
export function gapMath(x) {
  const g = Number(x.gross ?? x.amount), a = Number(x.amount); if (!(g > a)) return '';
  return `${fmt(g)} − ${fmt(g - a)} ghép = ${fmt(a)}`;
}
export function caMoney(items, caId, startTm) {
  const one = (pm, start) => {
    const g = (book, c) => sumItems(items, { book, pm, col: c, caId });
    const gl = (book) => live(items).filter((x) => x.book === book && x.pm === pm && x.col === 'lech' && (x.ca_id ?? null) === caId).reduce((a, x) => a + Number(x.gross ?? x.amount ?? 0), 0);
    const r = { start, dt: g('thu', 'dt'), no: g('thu', 'no'), khac: g('thu', 'khac'), lc: g('thu', 'lc') - g('chi', 'lc'), chi: g('chi', 'chi'), cn: g('chi', 'no'), du: gl('thu'), th: gl('chi') };   // lệch gộp (trước ghép)
    r.must = r.start + r.dt + r.no + r.khac + r.lc - r.chi - r.cn;
    r.real = r.must + r.du - r.th;
    r.gap = r.real - r.must;
    return r;
  };
  return { tm: one('tm', startTm), ck: one('ck', 0) };
}

export function dayChain(data, date) {
  const out = new Map(); let prev = null;
  SHIFT_ORDER.forEach((s) => {
    const c = data.cas.find((x) => x.date === date && x.shift === s); if (!c) return;
    // tệp 343 (anh Tiến 23/12): ca trước Thu theo ngày để lại hơn tiền gối đầu, ca này mở đúng tiền gối đầu → phần dư nộp quỹ khi giao ca, coi là khớp
    const rut = prev && prev.ca.cash_mode !== 'ca' && prev.money.tm.real > FLOAT && c.start_tm != null && Number(c.start_tm) === FLOAT ? prev.money.tm.real - FLOAT : 0;
    const expOpen = !prev ? FLOAT : prev.ca.cash_mode === 'ca' || rut ? FLOAT : prev.money.tm.real;
    // tiền ca tính từ tiền đầu ca thật (bản đối soát); lệch so với số phải là hiện ở ô "Tiền mở ca"
    const money = caMoney(data.items, c.id, c.start_tm != null ? Number(c.start_tm) : expOpen);
    out.set(c.id, { expOpen, money, rut }); prev = { ca: c, money };
  });
  return out;
}

// Lệch tiền mở ca đã chọn ai chịu: phần ca trước / ca này (âm = thiếu). Tệp 154: "Hai ca cùng chịu" chia đôi, ca này chịu phần lẻ.
// Dòng cũ (trước tệp 154) không có prev_amt: ca trước chịu cả khi chọn "Ca trước ghi sai".
export function blameShare(b) {
  if (!b) return { prev: 0, nay: 0 };
  const diff = Number(b.diff || 0);
  const prev = b.prev_amt != null ? Number(b.prev_amt) : b.who === 'truoc' ? diff : 0;
  return { prev, nay: diff - prev };
}
export function blameText(b) {
  const s = blameShare(b);
  return b.who === 'doi' ? `Hai ca cùng chịu: ca trước ${signed(s.prev)} · ca này ${signed(s.nay)}` : `${b.who === 'nay' ? 'Ca này chịu' : 'Ca trước chịu'} ${signed(Number(b.diff))}`;
}

// chặng 4 (22/11): tổng danh sách khách nợ hoá đơn ghi ở ca (khoản nợ HĐ "mới" của ca trong D.ca_debts — số gốc, kể cả khách đã trả sau)
export function billListOf(D, caId) {
  return (D?.ca_debts || []).filter((x) => Number(x.report_id) === Number(caId) && x.t === 'moi' && (x.kind || 'bill') === 'bill')
    .reduce((s, x) => s + Number(x.amount || 0), 0);
}

export function caChecks(ca, link) {
  const f = ca.fabi || {}, nv = ca.nv || {}, has = !!f.has;
  // bước 173: máy Fabi ghi sai → số Chủ đã duyệt thay số máy (phiếu đã được ghi theo số đó); fx = yêu cầu sửa mới nhất của ô
  const fx = ca.fixes || {};
  // tệp 240: Doanh thu đã duyệt thì tổng trên phiếu cũng phải = tiền mặt + chuyển khoản + nợ (ca đã Hoàn thành giữ như cũ)
  const okTong = (n) => !!ca.done || !n || n.tm == null || n.ck == null || Number(nv.revenue ?? 0) === Number(n.tm) + Number(n.ck) + Number(nv.debt ?? 0);
  const okFix = (k, v) => fx[k]?.status === 'duyet' && (k !== 'dt' || okTong(fx[k].new)) && Number(v ?? 0) === Number((k === 'dt' ? fx[k].new?.total : fx[k].new?.val) ?? NaN);
  const moFix = has && okFix('mo', nv.opening);
  const open = has && !moFix ? Number(f.opening ?? 0) : Number(nv.opening ?? 0);
  const exp = link ? link.expOpen : open;
  const cmp = (k, name, a, b, x, y) => ({ k, name, a, b, ...(x === y ? { st: 'ok', txt: '✓ Khớp' } : { st: 'red', txt: `🔴 Lệch ${signed(x - y)}`, fix: 'fabi' }) });
  const mo = { k: 'mo', name: 'Tiền mở ca', a: `NV ghi ${fmt(nv.opening ?? 0)} · Fabi ${has ? fmt(f.opening ?? 0) : 'chưa có'}`, b: `Phải là ${fmt(exp)}`,
    // đợt 4: 2 tầng — NV ghi ↔ Fabi (Sửa theo Fabi), rồi Fabi ↔ phải là (ca nào ghi sai ca đó chịu)
    ...(has && !moFix && Number(nv.opening ?? 0) !== Number(f.opening ?? 0) ? { st: 'red', txt: `🔴 NV ghi khác Fabi ${signed(Number(nv.opening ?? 0) - Number(f.opening ?? 0))}`, fix: 'fabi' }
      : ca.blame ? { st: 'ok', txt: `✓ ${blameText(ca.blame)}`, blame: ca.blame }
      : open === exp ? { st: 'ok', txt: moFix ? `✓ Chủ đã duyệt số ${fmt(open)}` : link && link.rut ? `✓ Đúng — phần dư ${fmt(link.rut)} của ca trước nộp quỹ khi giao ca` : '✓ Đúng' } : { st: 'red', txt: `🔴 ${open > exp ? 'Thừa' : 'Thiếu'} ${fmt(open - exp)} khi giao ca`, fix: 'blame', short: open < exp }), fx: fx.mo || null };
  const approved = (k) => ({ st: 'ok', txt: `✓ Chủ đã duyệt số ${fmt(k === 'dt' ? nv.revenue : nv.debt)}` });
  // chặng 2 (anh Tiến chốt 21/11): tệp Fabi có nhưng KHÔNG có số doanh thu → không coi là 0; ô vẫn chặn tới khi quản lý ghi số theo phiếu máy in
  // ("Sai, sửa số") và Chủ duyệt; không có "Lấy số máy Fabi" (máy chủ tệp 156 cũng chặn)
  const dtEmpty = has && f.revenue == null;
  const dt = { ...(has ? dtEmpty
      ? { k: 'dt', name: 'Doanh thu', a: `NV báo ${fmt(nv.revenue ?? 0)}`, b: 'Fabi không có số doanh thu', st: 'red', empty: true,
          txt: '🔴 Fabi không có số doanh thu — ghi số theo phiếu máy in', ...(okFix('dt', nv.revenue) ? approved('dt') : {}) }
      : { ...cmp('dt', 'Doanh thu', `NV báo ${fmt(nv.revenue ?? 0)}`, `Fabi ${fmt(f.revenue ?? 0)}`, Number(nv.revenue ?? 0), Number(f.revenue ?? 0)), ...(okFix('dt', nv.revenue) ? approved('dt') : {}) }
    : { k: 'dt', name: 'Doanh thu', a: `NV báo ${fmt(nv.revenue ?? 0)}`, b: 'Fabi chưa có', st: 'kt', txt: '⏳ Chờ file Fabi' }), fx: fx.dt || null };
  if (dt.st === 'ok') delete dt.fix;
  const no = { ...(has ? { ...cmp('no', 'Nợ', `NV khai nợ HĐ ${fmt(nv.debt ?? 0)}`, `Fabi ${fmt(f.debt ?? 0)}`, Number(nv.debt ?? 0), Number(f.debt ?? 0)), ...(okFix('no', nv.debt) ? approved('no') : {}) }
    : { k: 'no', name: 'Nợ', a: `NV khai nợ HĐ ${fmt(nv.debt ?? 0)}`, b: 'Fabi chưa có', st: 'kt', txt: '⏳ Chờ file Fabi' }), fx: fx.no || null,
    ...(dtEmpty ? { note: 'Tệp Fabi ca này thiếu số — nợ máy ghi chưa chắc đúng. Nợ thật khác thì bấm "Máy ghi sai? Sửa số".' } : {}) };
  // chặng 4 (anh Tiến chốt 22/11 "Báo đỏ và chặn", máy chủ tệp 162): Nợ bill của ca phải bằng tổng danh sách khách nợ hoá đơn của ca (ca.bill_list).
  // Máy ghi ít hơn danh sách thì không "Lấy số máy Fabi" được (khách nợ thật sẽ bị mất) — gỡ bằng "Sai, sửa số", Chủ duyệt.
  const bl = ca.bill_list;
  if (has && bl != null) {
    const nvD = Number(nv.debt ?? 0), fbD = Number(f.debt ?? 0);
    if (nvD !== Number(bl)) Object.assign(no, { st: 'red', list: true, bl: Number(bl), txt: `🔴 Nợ bill ${fmt(nvD)} khác danh sách khách nợ HĐ ${fmt(bl)}` });
    if (fbD < Number(bl)) delete no.fix;
    else if (no.list && fbD !== nvD) no.fix = 'fabi';
  }
  if (no.st === 'ok') delete no.fix;
  const mm = link ? link.money : caMoney([], ca.id, open);
  const money = (pm, name, a, b) => {
    const r = mm[pm];
    if (pm === 'ck' && (ca.kt_wait || ca.bank_ck == null)) return { k: pm, name, a: 'Ngân hàng: chờ kế toán', b, st: 'kt', txt: '⏳ Chờ kế toán' };
    return { k: pm, name, a, b, ...(r.gap === 0 ? { st: 'ok', txt: '✓ Khớp' } : { st: 'red', txt: `🔴 ${r.gap < 0 ? 'Thiếu' : 'Dư'} ${fmt(r.gap)}` }) };
  };
  return [mo, dt, no,
    money('tm', 'Tiền mặt', `Thực tế ${fmt(mm.tm.real)}`, `Phải có ${fmt(mm.tm.must)}`),
    money('ck', 'Chuyển khoản', `Ngân hàng ${fmt(mm.ck.real)}`, `Phải nhận ${fmt(mm.ck.must)}`)];
}

export function caState(ca, checks) {
  if (ca.recon_money_done) return { k: 'chot', txt: '🔒 Đã chốt', cls: 'p-ok' };
  const reds = checks.filter((c) => c.st === 'red' && ['mo', 'dt', 'no'].includes(c.k));
  if (reds.length) return { k: 'lech', txt: '🔴 ' + reds.map((c) => c.name).join(', '), cls: 'p-off' };
  if (checks.some((c) => c.st === 'kt')) return { k: 'kt', txt: '⏳ Chờ kế toán', cls: 'p-info' };
  return { k: 'cho', txt: '🔵 Chờ chốt', cls: 'p-info' };
}

export function fundSummary(data) {
  const its = live(data.items);
  const dates = [...new Set(its.map((x) => x.date))].sort();
  const side = (pm) => {
    const open = Number(data.opening?.[pm] || 0);
    const thu = sumItems(its, { book: 'thu', pm });
    const toQN = total(its.filter((x) => x.pm === pm && x.to_qn));
    const chi = sumItems(its, { book: 'chi', pm }) - toQN;
    let bal = open;
    const daily = dates.map((date) => {
      const t = sumItems(its, { book: 'thu', pm, date }); const q = total(its.filter((x) => x.pm === pm && x.to_qn && x.date === date));
      const c = sumItems(its, { book: 'chi', pm, date }) - q;
      const d = { date, start: bal, thu: t, chi: c, toQN: q, end: bal + t - c - q }; bal = d.end; return d;
    }).reverse();
    return { f: { open, thu, chi, toQN, ton: open + thu - chi - toQN }, daily };
  };
  const tm = side('tm'), ck = side('ck');
  const qn = its.filter((x) => x.to_qn);
  return { tm: tm.f, ck: ck.f, daily: { tm: tm.daily, ck: ck.daily }, toQN: qn, waitQN: qn.filter((x) => x.recv === 'cho') };
}

export function compareDays(data, summary) {
  const endAt = (pm, date) => { const d = summary.daily[pm].find((x) => x.date <= date); return d ? d.end : summary[pm].open; };
  const out = [];
  (data.compare?.fund_days || []).forEach((row) => ['tm', 'ck'].forEach((pm) => {
    if (row[pm] == null) return;
    const neu = endAt(pm, row.date), old = Number(row[pm]);
    if (neu !== old) out.push({ date: row.date, pm, old, neu, diff: neu - old });
  }));
  return out;
}

// ---------------- Đối soát Fabi + Chốt ca + Khoản treo (bước 151) ----------------
// Trạng thái 1 ca ở tab Đối soát Fabi. fin = {by, at} nếu đã Chốt ca; treoOpen = ca còn khoản treo mở.
// bước 161: gaps = caGaps(items, ca.id). Đã xác nhận Fabi: còn dòng Chênh lệch chưa xử lý → 🟠 Còn lệch, hết → 🟢 Hoàn thành.
export function caStage(ca, checks, fin, treoOpen = false, gaps = []) {
  if (fin) return { k: 'fin', txt: treoOpen ? '🔒 Đã chốt · có khoản treo' : '🔒 Đã chốt ca', cls: 'p-ok' };
  if (ca.recon_money_done) {
    // bước 171: ca chỉ 🟠 / 🟢 sau khi bấm "Hoàn thành đối soát ca" (ca.done); trước đó là 🔵 Đã xác nhận Fabi
    if (!ca.done) return { k: 'xn', txt: '🔵 Đã xác nhận Fabi', cls: 'p-info', note: 'chưa hoàn thành' };
    const pend = gaps.filter((g) => !g.done);
    if (pend.length) return { k: 'con', txt: pend.every((g) => g.wait) ? '🟠 Chờ Chủ duyệt' : '🟠 Còn lệch', cls: 'p-warn', note: gapShort(pend) };
    return { k: 'xong', txt: '🟢 Hoàn thành', cls: 'p-ok', note: gaps.length ? 'lệch ' + gapShort(gaps) : '' };
  }
  const ab = checks.filter((c) => ['mo', 'dt', 'no'].includes(c.k));
  if (ab.some((c) => c.st === 'kt') || ca.kt_wait || !ca.fabi?.has) return { k: 'kt', txt: '⏳ Chờ kế toán', cls: 'p-mute' };
  const fx = Object.values(ca.fixes || {});   // bước 173
  if (fx.some((q) => q?.status === 'cho')) return { k: 'fix', txt: '🟠 Chờ Chủ duyệt số sửa', cls: 'p-warn' };
  if (fx.some((q) => q?.status === 'tu_choi')) return { k: 'fix', txt: '🟠 Chủ từ chối số sửa', cls: 'p-warn' };
  const reds = ab.filter((c) => c.st === 'red');
  if (reds.length) return { k: 'lech', txt: '🔴 ' + reds.map((c) => c.name).join(', '), cls: 'p-off' };
  return { k: 'cho', txt: '🟡 Chờ xác nhận Fabi', cls: 'p-yel' };
}
// bước 161: tiền lệch của ca (mỗi dòng Chênh lệch TM / CK một mục). amt: + dư, − thiếu (trước ghép).
// done theo chữ trạng thái máy chủ: "Đã xử lý" / "Lệch nhỏ ≤ 5.000" là xong; "Chờ …" / "⏳ chờ Chủ duyệt" là chưa.
export function caGaps(items, caId) {
  return live(items).filter((x) => x.col === 'lech' && x.ca_id === caId).map((x) => {
    const st = String(x.status || '');
    return { pm: x.pm, amt: (x.book === 'thu' ? 1 : -1) * Number(x.gross ?? x.amount ?? 0), done: x.status ? !/chờ/i.test(st) : !x.gap,
      wait: /chờ Chủ duyệt/i.test(st), small: /Lệch nhỏ/.test(st), x };
  }).filter((g) => g.amt !== 0).sort((a, b) => (a.pm === b.pm ? 0 : a.pm === 'tm' ? -1 : 1));
}
const kTxt = (v) => (v % 1000 === 0 ? v / 1000 + 'k' : fmt(v));
export const gapShort = (gs) => gs.map((g) => `${g.pm === 'tm' ? 'TM' : 'CK'} ${g.amt > 0 ? '+' : '−'}${kTxt(Math.abs(g.amt))}`).join(' · ');
// Điều kiện Chốt ca (cùng luật với máy chủ app_stc_ca_final) + khoản nào sẽ thành Khoản treo.
export function finalNeeds(ca, items) {
  const need = [], treo = [];
  if (!ca.recon_money_done) need.push('Chưa xác nhận Fabi (phần A)');
  const mine = live(items).filter((x) => (x.ca_id ?? null) === ca.id);
  const todo = mine.filter(needCat).length;
  if (todo) need.push(`Còn ${todo} khoản chi chưa phân loại`);
  const gaps = mine.filter((x) => x.col === 'lech' && x.gap);
  if (gaps.some((x) => (x.gap.qc_wait || []).length || (x.gap.matches || []).some((m) => m.status === 'cho_duyet'))) need.push('Còn khoản chờ Chủ duyệt (quán chịu / ghép)');
  gaps.forEach((x) => {
    const rest = Number(x.gap.remain || 0); if (rest <= 5000) return;
    if (x.gap.kind === 'thieu' && x.pm === 'tm') need.push(`Tiền mặt thiếu ${fmt(rest)} chưa xử lý (trừ tiền / quán chịu / ghép)`);
    else treo.push({ pm: x.pm, kind: x.gap.kind === 'thieu' ? 'tien' : 'thua', amount: rest });
  });
  return { need, treo };
}
// Nhãn khoản treo.
export function treoView(t) {
  if (t.status === 'xong') return { label: 'Đã xử lý' + (t.done_note ? ' · ' + t.done_note : ''), cls: 'ok', over: false };
  if (t.kind === 'thua') return t.thu_khac ? { label: 'Hết tháng chưa ghép → thành Thu khác', cls: 'mute', over: false } : { label: 'Tiền thừa chờ ghép · tới hết tháng', cls: 'ok', over: false };
  const d = Number(t.days_left);
  if (t.over || d < 0) return { label: `Chờ tiền về · quá hạn ${Math.abs(d)} ngày`, cls: 'off', over: true };
  return { label: d ? `Chờ tiền về · còn ${d} ngày` : 'Chờ tiền về · hạn hôm nay', cls: 'info', over: false };
}
// Tách 1 dòng chênh lệch tiền mặt thành từng nguồn: phần lệch tiền mở ca (đã chọn ca chịu) + phần còn lại.
// signedGap: dư dương, thiếu âm. cas: mọi ca của tháng (để tìm ca sau chọn "Ca trước ghi sai").
export function gapParts(ca, cas, pm, signedGap) {
  if (pm !== 'tm') return [];
  const parts = [];
  const nay = ca.blame ? blameShare(ca.blame).nay : 0;
  if (nay) parts.push({ label: ca.blame.who === 'doi' ? 'Lệch tiền mở ca (hai ca cùng chịu — phần ca này)' : 'Lệch tiền mở ca (ca này ghi sai)', amount: nay });
  (cas || []).filter((o) => o.blame && Number(o.blame.prev_report) === Number(ca.id) && blameShare(o.blame).prev)
    .forEach((o) => parts.push({ label: o.blame.who === 'doi' ? `Lệch tiền mở ca của ca ${o.shift} sau (hai ca cùng chịu — phần ca này)` : `Lệch tiền mở ca của ca ${o.shift} sau (ca này ghi sai, để lại khác số)`, amount: blameShare(o.blame).prev }));
  if (!parts.length) return [];
  const rest = signedGap - parts.reduce((a, p) => a + p.amount, 0);
  if (rest) parts.push({ label: 'Lệch đếm két / do sửa thu chi', amount: rest });
  return parts;
}

// ---------------- Bước 152: bộ lọc Sổ thu / Sổ chi ----------------
// Bộ lọc giữ trên đường dẫn: loc=q:<chữ>,src:<nguồn>,type:<loại>,cat:<nhóm>,st:<trạng thái> (giá trị đã mã hoá).
export const LOC_EMPTY = Object.freeze({ q: '', src: '', type: '', cat: '', st: '', no: '', cl: '' });   // no / cl: lọc Nợ của ai · Chênh lệch (3 tab, anh Tiến 04/12)
const LOC_KEYS = Object.keys(LOC_EMPTY);
export function parseLoc(s) {
  const f = { ...LOC_EMPTY };
  String(s || '').split(',').forEach((p) => {
    const i = p.indexOf(':'); if (i < 1) return;
    const k = p.slice(0, i); if (!LOC_KEYS.includes(k)) return;
    try { f[k] = decodeURIComponent(p.slice(i + 1)); } catch (_) { f[k] = p.slice(i + 1); }
  });
  return f;
}
export function locStr(f) {
  return LOC_KEYS.filter((k) => f && f[k]).map((k) => `${k}:${encodeURIComponent(f[k])}`).join(',');
}
// Bỏ dấu tiếng Việt + chữ thường, để tìm "da" ra "Mua đá".
export const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const liveTl = (x) => ((x.gap && x.gap.tl) || []).filter((t) => t.status !== 'huy');
// Lọc khoản của sổ. ctx.fin(caId) → ca đã chốt chưa. Khoản đã xoá chỉ hiện khi lọc "Đã xoá".
export function filterItems(items, f, ctx = {}) {
  const fin = ctx.fin || (() => false);
  const q = fold(f.q).trim();
  return (items || []).filter((x) => {
    if (f.st === 'void' ? !x.void : x.void) return false;
    if (f.src === 'ca' && x.ca_id == null) return false;
    if (f.src === 'tay' && !(x.src === 'entry' && x.ca_id == null)) return false;
    if (f.src === 'bu' && x.src !== 'shortfall') return false;
    if (f.src === 'lech' && x.col !== 'lech') return false;
    if (f.type && String(x.cat_type ?? '') !== String(f.type)) return false;
    if (f.cat && x.cat !== f.cat) return false;
    if (f.st === 'todo' && !needCat(x)) return false;
    if (f.st === 'kt' && !khongTinh(x) && !coLyDo(x)) return false;
    if (f.st === 'cho' && !/Chờ/.test(x.status || '')) return false;
    if (f.st === 'tl' && !(x.col === 'lech' && liveTl(x).length)) return false;
    if (f.st === 'fin' && !(x.ca_id != null && fin(x.ca_id))) return false;
    if (f.st === 'open' && !(x.ca_id != null && !fin(x.ca_id))) return false;
    if (f.no) {   // Nợ của ai: g:<nhóm> | p:<tên>
      if (x.col !== 'no') return false;
      const N = noGroupOf(x, ctx.people);
      if (f.no.startsWith('g:') ? N.g !== f.no.slice(2) : noKey(N.who) !== noKey(f.no.slice(2))) return false;
    }
    if (f.cl && !(x.col === 'lech' && (f.cl === 'con') === /Chờ/.test(x.status || ''))) return false;
    if (q) {
      const hay = fold([x.title, x.cat, x.meta, x.ly_do, ...((x.gap && x.gap.tl) || []).flatMap((t) => [t.name, t.reply])].filter(Boolean).join(' · '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// ---------------- Tab Tổng mẫu B (bước 166) ----------------
const dmShort = (d) => `${String(d || '').slice(8, 10)}/${String(d || '').slice(5, 7)}`;
const byRedDate = (a, b) => (a.red !== b.red ? (a.red ? -1 : 1) : a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
// Việc cần làm: ca chưa xác nhận Fabi (đỏ), lệch chờ xử lý, chi chưa phân loại, Chuyển về Quỹ ngoài chờ Chủ nhận
export function todoItems(D, waitQN = []) {
  const its = (D?.items || []).filter((x) => !x.void);
  const out = [
    ...(D?.cas || []).filter((c) => !c.recon_money_done).map((c) => ({ kind: 'fabi', red: true, date: c.date, text: `Ca ${c.shift} ${dmShort(c.date)} chưa xác nhận Fabi`, amount: null, ref: c })),
    ...(D?.cas || []).filter((c) => c.recon_money_done && !c.done).map((c) => ({ kind: 'xn', red: false, date: c.date, text: `Ca ${c.shift} ${dmShort(c.date)} đã xác nhận Fabi, chưa hoàn thành`, amount: null, ref: c })),   // bước 171
    ...its.filter((x) => x.col === 'lech' && /Chờ/.test(x.status || '')).map((x) => ({ kind: 'lech', red: false, date: x.date, text: `${x.title} · ${dmShort(x.date)}`, sub: x.status, amount: Number(x.amount || 0), ref: x })),
    ...its.filter(needCat).map((x) => ({ kind: 'cat', red: false, date: x.date, text: `Chưa phân loại · ${x.title} · ${dmShort(x.date)}`, amount: Number(x.amount || 0), ref: x })),
    ...(waitQN || []).map((x) => ({ kind: 'qn', red: false, date: x.date, text: `Chuyển về Quỹ ngoài ${dmShort(x.date)} · chờ Chủ nhận`, amount: Number(x.amount || 0), ref: x })),
  ];
  return out.sort(byRedDate);
}
// Ai còn nợ: gom theo người (tên + dấu ✓), người nợ lâu nhất lên đầu; ✓ (không nhắc) tách riêng
export function debtGroups(debts, today) {
  const t0 = new Date(today + 'T00:00:00').getTime();
  const map = new Map();
  (debts || []).filter((d) => Number(d.left) > 0).forEach((d) => {
    const days = Math.max(0, Math.round((t0 - new Date(d.date + 'T00:00:00').getTime()) / 864e5));
    const key = `${String(d.who || '').trim().toLowerCase()}|${d.no_remind ? 1 : 0}`;   // như máy chủ (lower(trim(tên))), hiện tên gặp đầu tiên
    if (!map.has(key)) map.set(key, { who: d.who, no_remind: !!d.no_remind, total: 0, n: 0, maxDays: 0, ks: [] });
    const g = map.get(key); g.total += Number(d.left); g.n += 1; g.maxDays = Math.max(g.maxDays, days); g.ks.push({ ...d, days });
  });
  const gs = [...map.values()]; gs.forEach((g) => g.ks.sort((a, b) => b.days - a.days));
  const order = (a, b) => b.maxDays - a.maxDays || b.total - a.total;
  const main = gs.filter((g) => !g.no_remind).sort(order), fam = gs.filter((g) => g.no_remind).sort(order);
  return { main, fam, total: gs.reduce((s, g) => s + g.total, 0), late: main.filter((g) => g.maxDays > 7).length };
}

// ---- bước 171 (đợt A): Đối soát thu chi 6 bước — mục quản lý phải kiểm tra
// Thiết kế: tai_lieu/superpowers/specs/2026-11-20-doi-soat-thu-chi-6-buoc-design.md (mục 6). Bài thử: kiem_tra/so_thu_chi_tinh_dot12.mjs
export const BIG = 300000;   // khoản chi từ mức này web đánh dấu "Khoản lớn"
export const DS_STEPS = ['Số máy Fabi', 'Tiền thực nhận', 'Khoản thu', 'Khoản chi', 'Chênh lệch', 'Hoàn thành'];
export const TICKS = ['hd', 'anh', 'goi', 'tn', 'sot', 'that', 'lon', 'ld', 'sau_tm', 'sau_ck'];   // mục quản lý tự tích + dấu "Để sau" của lệch
// Trả 5 mảng (bước 1–5). Mỗi mục: k, auto (web tự tích), ok, wait (đang chờ ca sau gửi phiếu). Mục chỉ có mặt khi có việc để kiểm.
//  checks = caChecks(ca, link); gaps = caGaps(items, ca.id); next = { sent, moOk } của ca sau cùng ngày (null = chưa gửi phiếu); last = ca cuối ngày.
export function dsChecks(ca, { checks = [], items = [], gaps = [], next = null, last = true, debts = [] } = {}) {
  const ticks = new Set(ca.ticks || []);
  const a = (k, ok, x = {}) => ({ k, auto: true, ok: !!ok, ...x });
  const m = (k) => ({ k, auto: false, ok: ticks.has(k) });
  const box = (k) => (checks.find((c) => c.k === k) || {}).st === 'ok';
  const mine = live(items).filter((x) => x.ca_id === ca.id);
  const chi = mine.filter((x) => x.book === 'chi' && x.col === 'chi');
  const byCa = ca.cash_mode === 'ca';
  const kt = !!ca.kt_wait || ca.bank_ck == null;
  const gapOk = (pm) => gaps.filter((g) => g.pm === pm).every((g) => g.small || g.done || g.wait) || ticks.has('sau_' + pm);
  const b1 = [a('mo', box('mo')), a('dt', box('dt')), a('no', box('no'))];
  // bước 172: nợ mới của ca còn tiền chưa thu phải được xếp đúng người + nhóm công nợ (khoản đã trả hết thì không cần) — giống app__stc_ds_missing
  const owe = debts.filter((x) => x.t === 'moi' && Number(x.left) > 0);
  // chặng 6.4: nợ khách hàng không cần xếp — chỉ nợ khác (Chủ / Người nhà / Kho tổng) phải phân loại
  const oth = owe.filter((x) => (x.grp || 'khach') !== 'khach');
  if (oth.length) { const left = oth.filter((x) => !x.sorted).length; b1.push(a('phanloai', left === 0, { n: left })); }
  if (Number(ca.fabi?.edited_bills || 0) > 0) b1.push(m('hd'));
  // tệp 240: còn số sửa chờ Chủ duyệt / bị từ chối chưa xử lý
  const fx = Object.values(ca.fixes || {}).filter((q) => q && ['cho', 'tu_choi'].includes(q.status));
  if (fx.length) b1.push(a('suaso', false, { n: fx.length, wait: fx.every((q) => q.status === 'cho') }));
  if (ca.fabi_cho) b1.push(a('fabinhieu', false));   // tệp 240: còn file Fabi chờ kế toán chọn Cộng / Thay
  b1.push(m('anh'));
  // cash: chỉ bắt quản lý nhập khi Thu theo ca (đúng điều kiện Xác nhận Fabi đang có); gối đầu: ca có để két lại (thu theo ca, hoặc ca cuối ngày)
  const b2 = [];
  if (byCa) b2.push(a('cash', ca.ql_counted != null));
  b2.push(a('ck', !kt));
  if (byCa || last) b2.push(m('goi')); else b2.push(a('ket', !!next && next.sent && next.moOk, { wait: !next || !next.sent }));
  b2.push(a('fabi', ca.recon_money_done));
  const b3 = [];
  if (mine.some((x) => x.book === 'thu' && x.col === 'no')) b3.push(m('tn'));
  b3.push(m('sot'));
  const b4 = [a('cat', chi.every((x) => !needCat(x)))];
  if (chi.length) b4.push(m('that'));
  if (chi.some((x) => Number(x.amount || 0) >= BIG)) b4.push(m('lon'));
  const b5 = [a('tm', gapOk('tm')), a('ck5', gapOk('ck'))];
  if (gaps.some((g) => !g.small)) b5.push(m('ld'));
  return [b1, b2, b3, b4, b5];
}
export const dsLeft = (steps) => steps.map((st) => st.filter((x) => !x.ok).length);
// Gom dữ liệu của 1 ca từ sổ tháng (D = kết quả app_stc_month) để đưa vào dsChecks. Giao diện và bộ giả lập bài thử dùng chung.
export function dsCtx(D, ca) {
  const link = dayChain(D, ca.date).get(ca.id);
  const nx = (D.cas || []).filter((o) => o.date === ca.date && shiftRank(o.shift) > shiftRank(ca.shift)).sort((a, b) => shiftRank(a.shift) - shiftRank(b.shift))[0] || null;
  const moOk = (o) => !!o.fabi?.has && (caChecks(o, dayChain(D, o.date).get(o.id)).find((k) => k.k === 'mo') || {}).st === 'ok';
  const debts = (D.ca_debts || []).filter((x) => Number(x.report_id) === Number(ca.id) && x.t === 'moi');   // bước 172: nợ mới của ca (để xét mục phanloai)
  return { link, checks: caChecks(ca, link), items: D.items || [], gaps: caGaps(D.items || [], ca.id), next: nx ? { sent: true, moOk: moOk(nx) } : null, last: !nx, debts };
}

// ---- Tab Nợ (anh Tiến 03/12): cho nợ + thu nợ gộp theo người (tiền mặt + chuyển khoản), kèm còn nợ hiện tại. Bài thử: kiem_tra/no_theo_nguoi.mjs
// items: khoản của sổ tháng (cột 'no' có who do máy chủ gắn); open: D.open_debts (còn nợ, gồm cả nợ hoá đơn, mọi tháng).
export const noKey = (s) => String(s || '').trim().toLowerCase();
const noWho = (x) => {
  if (x.who) return String(x.who).trim();
  const t = String(x.title || '');
  const m = t.match(/^(?:Trả nợ vay|Cho vay):\s*(.+)$/); if (m) return m[1].trim();
  return /^Trả hộ Kho tổng/.test(t) ? 'Kho tổng' : '';
};
export function noTheoNguoi(items, open) {
  const map = new Map();
  const get = (who) => { const k = who ? noKey(who) : ''; if (!map.has(k)) map.set(k, { who: who || 'Chưa gắn người', none: !who, cho: 0, tra: 0, con: 0, no_remind: false, ks: [], debts: [] }); return map.get(k); };
  live(items || []).filter((x) => x.col === 'no').forEach((x) => {
    const g = get(noWho(x)); const a = Number(x.amount || 0);
    if (x.book === 'chi') g.cho += a; else g.tra += a;
    g.ks.push({ ...x, kind: x.book === 'chi' ? 'cho' : 'tra' });
  });
  (open || []).filter((d) => Number(d.left) > 0).forEach((d) => { const g = get(String(d.who || '').trim()); g.con += Number(d.left); g.no_remind = g.no_remind || !!d.no_remind; g.debts.push(d); });
  const list = [...map.values()];
  list.forEach((g) => g.ks.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)));
  list.sort((a, b) => (a.none - b.none) || (b.con - a.con) || ((b.cho + b.tra) - (a.cho + a.tra)));
  const sum = (k) => list.reduce((s, g) => s + g[k], 0);
  return { list, cho: sum('cho'), tra: sum('tra'), con: sum('con') };
}
// Tổng thu / Tổng chi của tháng, gộp tiền mặt + chuyển khoản. Không tính Luân chuyển (chuyển trong quỹ), chi không gồm chuyển về Quỹ ngoài (như fundSummary).
export function tongThuChi(items) {
  const its = live(items || []);
  return { thu: total(its.filter((x) => x.book === 'thu' && x.col !== 'lc')), chi: total(its.filter((x) => x.book === 'chi' && x.col !== 'lc' && !x.to_qn)), lc: total(its.filter((x) => x.book === 'thu' && x.col === 'lc')) };
}

// ---- Sổ thu chi 3 tab (anh Tiến 04/12): nhóm của người nợ trên một khoản cột 'no' + lớp màu theo loại khoản. Bài thử: kiem_tra/so_thu_chi_gop_tinh.mjs
// people: D.people ({ name, grp }); không có tên trong danh sách thì là khách (Trả hộ Kho tổng → kho).
export function noGroupOf(x, people) {
  const who = noWho(x); const k = noKey(who);
  const p = (people || []).find((q) => noKey(q.name) === k);
  return { g: p?.grp || (k === 'kho tổng' ? 'kho' : 'khach'), who };
}
// thu: Doanh thu / Thu khác xanh · Thu nợ tím; chi: Các khoản chi đỏ · Cho nợ cam; Luân chuyển xám; Chênh lệch vàng
export const kindCls = (book, col) => (col === 'lc' ? 'k-lc' : col === 'lech' ? 'k-lech' : col === 'no' ? (book === 'thu' ? 'k-tra' : 'k-cho') : book === 'thu' ? 'k-thu' : 'k-chi');
