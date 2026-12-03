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
  // tệp 271–272: một tháng nhiều phiếu rút cuối tháng; đã Chốt tiền thì số đã đủ (kể cả rút 0)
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
