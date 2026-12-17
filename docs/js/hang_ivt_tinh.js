// Hàng hoá theo phiếu IVT (đợt 1, chỉ xem) — hàm thuần, không đụng DOM, không gọi máy chủ.
// Ghép danh sách lần nhận (app_nh_list) với danh sách thanh toán kho (app_hh_tt) thành MỘT dòng cho mỗi phiếu kho:
// phiếu xuất XNB của kho đi cặp với phiếu nhập NNB cùng số của quán trên IVT.
// Thiết kế: tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md
// Đợt 1 CHƯA có số liệu IVT (ô "IVT nhập kho" luôn xám) và CHƯA đổi luật trả kho: "trả được" theo đúng máy chủ (ly_do trống).

const O = (kieu, chu) => ({ kieu, chu });
const num = (x) => (x == null || x === '' ? null : Number(x));
const q = (x) => (x == null ? '—' : String(Math.round(Number(x) * 1000) / 1000).replace('.', ','));

// Số phiếu nhập của quán trên IVT: cùng số với phiếu xuất, đổi tiền tố XNB → NNB.
export const nnbCua = (xnb) => (/^XNB\d+$/.test(String(xnb || '')) ? 'NNB' + String(xnb).slice(3) : '');

const got = (l) => num(l.qty_checked) ?? num(l.qty_received);   // số quản lý chốt, chưa có thì số nhân viên ghi
const coAnh = (l) => (Array.isArray(l.photos) ? l.photos.length : Number(l.photos || 0)) > 0;   // máy chủ trả số ảnh của món (một con số)

function mon(l, daNhan) {
  const ivt = num(l.qty_invoice); const g = got(l);
  let ghi = 'Khớp'; let kieu = 'ok';
  if (!daNhan) { ghi = 'Chưa nhận'; kieu = 'off'; }
  else if (ivt == null) { ghi = 'Ngoài phiếu'; kieu = 'warn'; }
  else if (g == null || g < ivt) { ghi = `Thiếu ${q(ivt - (g || 0))}`; kieu = 'warn'; }
  else if (g > ivt) { ghi = `Thừa ${q(g - ivt)}`; kieu = 'warn'; }
  else if (g > 0 && !coAnh(l)) { ghi = 'Thiếu ảnh'; kieu = 'warn'; }
  return { id: l.id ?? null, ma: l.code || '', gia: num(l.price), tienMon: num(l.amount), soAnh: Array.isArray(l.photos) ? l.photos.length : Number(l.photos || 0), qlAi: l.checked_by || '', qlLuc: l.checked_at || '', qlGhi: l.check_note || '', ktAi: l.kt_checked_by || '', ktLuc: l.kt_checked_at || '', kt: num(l.kt_qty), ktGhi: l.kt_note || '',
    ten: l.name || '', dv: l.unit || '', ivt, nv: num(l.qty_received), ql: num(l.qty_checked), coAnh: coAnh(l), ghi, kieu };
}

function motPhieu(d, t, con) {
  const x = d || {}; const tt = t || null;
  const cu = !!(x.cu_at || (tt && tt.cu));
  const xnb = String(x.doc_no || (tt && tt.doc_no) || '');
  const coPhieu = !!xnb;
  const cs = x.branch_code || (tt && tt.code) || '';
  const L = x.lines || [];
  const daNhan = cu || (!!d && x.state !== 'dang_chuyen');
  const nMon = x.n_lines ?? L.length;
  const coHang = L.filter((l) => (got(l) || 0) > 0);
  const nKhongAnh = cu ? 0 : (x.n_unphoto ?? coHang.filter((l) => !coAnh(l)).length);
  const nThieuDong = L.filter((l) => num(l.qty_invoice) != null && (got(l) ?? 0) < num(l.qty_invoice)).length;
  const nThieu = daNhan && !cu ? Math.max(Number((tt && tt.thieu) || 0), x.recon_at ? 0 : nThieuDong) : 0;
  const thua = (con || []).map((c) => ({ ten: (c.lines || []).map((l) => l.name).filter(Boolean).join(', '), sl: (c.lines || []).reduce((s, l) => s + (got(l) || 0), 0), coPhieu: !!c.doc_no, xnb: c.doc_no || '' }));
  const thuaCho = thua.filter((u) => !u.coPhieu).length;
  const tra = tt ? tt.tra : null;
  const daTra = !!(tra && tra.trang_thai === 'xong');
  const tien = coPhieu ? (num(tt && tt.total) ?? num(x.total)) : null;

  const o = {
    hang: !d ? O('mute', '—') : cu ? O('ok', 'Đã nhận (phiếu cũ)') : !daNhan ? O('off', 'Chưa nhận')
      : nThieu ? O('warn', `Thiếu ${nThieu} món`) : thua.length ? O('warn', `Thừa ${thua.length} món`) : O('ok', `Đủ ${nMon}/${nMon} món`),
    anh: !d ? O('mute', '—') : cu ? O('mute', 'Không cần') : !daNhan ? O('off', `0/${nMon}`)
      : O(nKhongAnh || !coHang.length ? 'warn' : 'ok', `${Math.max(coHang.length - nKhongAnh, 0)}/${coHang.length}`),
    ql: !d ? O('mute', '—') : cu || x.recon_at ? O('ok', cu ? 'Không cần' : 'Đã soát') : daNhan ? O('warn', 'Chờ soát') : O('mute', 'Chưa'),
    kt: !d ? O('mute', '—') : cu || x.kt_at ? O('ok', cu ? 'Không cần' : 'Đã soát') : !x.recon_at ? O('mute', 'Chưa') : O('warn', coPhieu ? 'Chờ soát' : 'Chờ ghép'),
    ivt: O('mute', 'Chưa có số liệu IVT'),
    tra: !tt ? O('mute', '—') : daTra ? O('ok', 'Đã trả') : tra ? O('warn', 'Chờ kế toán nhận tiền') : !coPhieu ? O('mute', 'Chưa có tiền') : tt.tick ? O('ok', 'Đã tích') : O('mute', 'Chưa trả'),
  };

  // Đang chờ ai — xét lần lượt theo đường đi của phiếu (thiết kế mục 5).
  let cho = null;
  if (d && !cu) {
    if (!daNhan) cho = { ai: `Nhân viên ${cs}`.trim(), viec: 'nhận hàng và chụp ảnh' };
    else if (nKhongAnh) cho = { ai: `Nhân viên ${cs}`.trim(), viec: `chụp bù ảnh ${nKhongAnh} món` };
    else if (!x.recon_at) cho = { ai: `Quản lý ${cs}`.trim(), viec: `soát ảnh ${nMon} món` };
    else if (!coPhieu) cho = { ai: 'Kế toán', viec: 'ghép phiếu IVT khi kho làm xong' };
    else if (!x.kt_at) cho = { ai: 'Kế toán', viec: 'soát ảnh' };
    else if (nThieu) cho = { ai: 'Kho tổng', viec: `mang sang ${nThieu} món còn thiếu` };
    else if (thuaCho) cho = { ai: 'Kho tổng', viec: 'làm thêm phiếu IVT cho hàng thừa' };
  }
  if (!cho && tra && !daTra) cho = { ai: 'Kế toán', viec: 'bấm Đã nhận tiền ở Quỹ kho' };
  const traDuoc = !!tt && coPhieu && !tra && !tt.ly_do;
  if (!cho && !daTra && !traDuoc) cho = { ai: tt ? 'Chưa trả được' : 'Chưa rõ', viec: (tt && tt.ly_do) || 'không có trong danh sách thanh toán kho' };

  return {
    id: Number(x.id ?? tt.id), ngay: String(x.work_date || (tt && tt.work_date) || ''), cs, branchId: x.branch_id ?? (tt && tt.branch_id) ?? null,
    goc: d || null,   // dòng gốc của app_nh_list (trang dùng cho khung quản lý soát)
    xnb, nnb: nnbCua(xnb), tien, o, cho, traDuoc, daTra, cu, thua, ghep: x.matched_at ? String(x.matched_at).slice(0, 10) : '',   // ghep: hàng giao trước, kế toán ghép phiếu kho sau
    mon: L.map((l) => mon(l, daNhan)),
    // thông tin từng bước (bấm vào bước để xem): ai làm, lúc nào, ghi chú
    ct: { taoAi: x.created_by || '', taoLuc: x.created_at || '', khAi: x.plan_by || '', khLuc: x.plan_at || '', khGhi: x.plan_note || '', kho: x.kho_name || '', tep: (x.files || []).length, ghi: x.note || '',
      giaoAi: x.deliv_by || '', giaoLuc: x.deliv_at || '', giaoGhi: x.deliv_note || '', nhanAi: x.received_by || '', nhanLuc: x.received_at || '', nhanGhi: x.receive_note || '',
      anh: Array.isArray(x.photos) ? x.photos.map((a) => ({ ai: a.by || '', luc: a.at || '', path: a.path || '', mon: (a.lines || []).map((id) => L.find((l) => l.id === id)).filter(Boolean).map((l) => ({ ten: l.name || '', dv: l.unit || '', ivt: num(l.qty_invoice), nv: num(l.qty_received) })) })) : [], coHdGiao: !!(x.deliv_path || x.bu_path),
      qlAi: x.recon_by || '', qlLuc: x.recon_at || '', lech: Number(x.n_mismatch || 0), ktAi: x.kt_by || '', ktLuc: x.kt_at || '',
      thieuCho: Number((tt && tt.thieu) || 0), buXong: Number(x.n_fu_done || 0), tachSang: x.split_to_doc || (x.split_to ? 'phiếu riêng' : ''),
      lyDo: (tt && tt.ly_do) || '', tick: !!(tt && tt.tick), tra: tra || null },
    nhan: x.received_at ? [{ ai: x.received_by || 'Nhân viên', luc: String(x.received_at) }] : [],
  };
}

// nh: kết quả app_nh_list; tt: kết quả app_hh_tt. Hai hàm lọc quyền khác nhau nên phiếu có thể chỉ có ở một bên.
export function ghepPhieu(nh, tt) {
  const A = (nh && nh.rows) || []; const B = (tt && tt.rows) || [];
  const ids = new Set(A.map((d) => d.id));
  const tOf = new Map(B.map((t) => [t.id, t]));
  const laCon = (d) => d.split_from && ids.has(d.split_from);          // phiếu con hàng thừa: gộp vào phiếu gốc
  const conOf = (id) => A.filter((d) => d.split_from === id && laCon(d));
  const conIds = new Set(A.filter(laCon).map((d) => d.id));
  const out = A.filter((d) => !laCon(d)).map((d) => motPhieu(d, tOf.get(d.id), conOf(d.id)));
  B.filter((t) => !ids.has(t.id) && !conIds.has(t.id) && !(t.tach && !t.doc_no)).forEach((t) => out.push(motPhieu(null, t, [])));
  return out.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : b.id - a.id));   // ngày mới nhất trước
}

const vuong = (p) => !p.daTra && !p.traDuoc;
const cong = (xs) => ({ so: xs.length, tien: xs.reduce((s, p) => s + (p.tien || 0), 0) });

export const tongHop = (ps) => ({
  tong: cong((ps || []).filter((p) => p.tien != null && !p.ngoaiWeb)), traDuoc: cong((ps || []).filter((p) => p.traDuoc)),
  vuong: cong((ps || []).filter(vuong)), daTra: cong((ps || []).filter((p) => p.daTra)),
});

export const locPhieu = (ps, tab) => (tab === 'vuong' ? ps.filter(vuong) : tab === 'tra' ? ps.filter((p) => p.traDuoc)
  : tab === 'chonhap' ? ps.filter((p) => p.ivt && p.ivt.tt === 'cho') : tab === 'lech' ? ps.filter((p) => p.lech) : ps);

// ---- Dòng con dưới phiếu (anh Tiến 17/12: "tách thêm 1 hàng bên dưới nếu xảy ra 1 trong 2 trường hợp") ----
// Hàng thiếu: Kho mang sang → Nhận + ảnh → Quản lý xác nhận. Hàng thừa: Kho làm phiếu IVT → Kế toán ghép → Nhập kho IVT → Trả kho.
// Hiện từ lúc nhân viên nhận; số lấy số mới nhất: kế toán chốt → quản lý thấy → nhân viên ghi.
const r3 = (x) => Math.round(Number(x) * 1000) / 1000;
export function dongCon(p) {
  const c = (p && p.ct) || {};
  if (!p || p.cu || p.ngoaiWeb || !c.nhanLuc) return [];
  const so1 = (m) => m.kt ?? m.ql ?? m.nv ?? 0;
  const nguon = c.ktLuc ? 'kế toán đã chốt' : c.qlLuc ? 'theo quản lý soát, chờ kế toán chốt' : 'theo nhân viên ghi, chờ quản lý soát';
  const ds = (xs) => xs.map((x) => `${x.ten} ${String(x.so).replace('.', ',')} ${x.dv}`.trim()).join(', ');
  const len = (tens, xongs) => { const buoc = tens.map((ten, i) => ({ ten, xong: !!xongs[i] })); let dang = buoc.findIndex((b) => !b.xong); if (dang < 0) dang = buoc.length; return { buoc, dang }; };
  const out = [];
  const th = (p.mon || []).filter((m) => m.ivt != null && so1(m) < m.ivt).map((m) => ({ ten: m.ten, dv: m.dv, so: r3(m.ivt - so1(m)) }));
  if (th.length) { const xong = !!c.qlLuc && !c.thieuCho;
    out.push({ k: 'thieu', ten: 'Hàng thiếu', mon: th, nguon, ...len(['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận'], [xong, xong, xong]),
      cho: xong ? null : { ai: 'Kho tổng', viec: `mang sang ${ds(th)}` } }); }
  const tu = (p.mon || []).filter((m) => (m.ivt != null && so1(m) > m.ivt) || (m.ivt == null && p.xnb && so1(m) > 0)).map((m) => ({ ten: m.ten, dv: m.dv, so: r3(so1(m) - (m.ivt || 0)), ngoai: m.ivt == null }));
  if (tu.length) { const ph = (p.thua || []).find((u) => u.coPhieu);
    out.push({ k: 'thua', ten: 'Hàng thừa', mon: tu, nguon, ...len(['Kho làm phiếu IVT', 'Kế toán ghép', 'Nhập kho IVT', 'Trả kho'], [ph, ph, false, false]),
      cho: ph ? { ai: 'Kế toán', viec: `nhập kho IVT phiếu ${ph.xnb} (phần thừa)` } : { ai: 'Kho tổng', viec: `làm thêm phiếu IVT cho ${ds(tu)}` } }); }
  return out;
}

// ---- Đợt 2: ghép trạng thái phiếu trên IVT (tiện ích Chrome đọc về) ----
// ivt = { luc, tu, den, rows: [{ xnb, nnb, tt: 'cho' | 'xong' | 'huy', xuat, nhap, tien, cs }] } hoặc null (chưa có số liệu → giữ nguyên như đợt 1).
// Không đổi luật trả kho (traDuoc giữ theo máy chủ) — chỉ thêm ô IVT, dòng lệch và việc "sang IVT bấm Nhập kho".
const dm = (d) => (d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) : '');
const vndTho = (n) => String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';

export function apIvt(ps, ivt) {
  if (!ivt || !Array.isArray(ivt.rows)) return ps || [];
  const M = new Map(ivt.rows.map((r) => [String(r.xnb), r]));
  const co = new Set();
  const out = (ps || []).map((p0) => {
    const p = { ...p0, o: { ...p0.o }, lech: null, ivt: null };
    if (!p.xnb) { p.o.ivt = O('mute', 'Chưa có phiếu IVT'); return p; }
    co.add(p.xnb);
    if ((ivt.tu && p.ngay < ivt.tu) || (ivt.den && p.ngay > ivt.den)) { p.o.ivt = O('mute', 'Ngoài khoảng đã lấy'); return p; }
    const r = M.get(p.xnb);
    if (!r) { p.o.ivt = O('off', 'IVT không có phiếu này'); p.lech = 'Web có phiếu này nhưng IVT không có.'; return p; }
    p.ivt = r; if (r.nnb) p.nnb = r.nnb;
    const webXong = p.o.kt.kieu === 'ok';
    if (r.tt === 'huy') { p.o.ivt = O('off', 'Đã huỷ trên IVT'); p.lech = 'IVT đã huỷ phiếu này nhưng web vẫn còn.'; }
    else if (r.tt === 'xong') {
      if (webXong) p.o.ivt = O('ok', `Hoàn thành ${dm(r.nhap)}`.trim());
      else { p.o.ivt = O('off', 'Đã nhập trước khi soát'); p.lech = `IVT đã bấm Nhập kho${r.nhap ? ' ngày ' + dm(r.nhap) : ''} nhưng web chưa soát xong.`; }
    } else {
      p.o.ivt = O('warn', 'Chờ nhập');
      if (webXong && (!p.cho || p.traDuoc || p.daTra)) p.cho = { ai: 'Kế toán', viec: `web đã soát xong — sang IVT bấm Nhập kho phiếu ${p.nnb}` };
    }
    if (r.tien != null && p.tien != null && Math.round(r.tien) !== Math.round(p.tien)) p.lech = `Lệch tiền: IVT ${vndTho(r.tien)}, web ${vndTho(p.tien)}.` + (p.lech ? ' ' + p.lech : '');
    return p;
  });
  // phiếu IVT có mà web chưa có (bỏ phiếu đã huỷ: không cần làm gì)
  let k = 0;
  ivt.rows.filter((r) => !co.has(String(r.xnb)) && r.tt !== 'huy').forEach((r) => {
    k += 1;
    out.push({ id: -k, ngay: r.xuat || '', cs: r.cs || '', branchId: null, xnb: String(r.xnb), nnb: r.nnb || nnbCua(r.xnb), tien: r.tien ?? null, ngoaiWeb: true, ivt: r,
      o: { hang: O('off', 'Web chưa có phiếu'), anh: O('mute', '—'), ql: O('mute', '—'), kt: O('mute', '—'), ivt: r.tt === 'xong' ? O('off', `Đã nhập ${dm(r.nhap)}`.trim()) : O('warn', 'Chờ nhập'), tra: O('mute', '—') },
      cho: { ai: 'Kế toán', viec: 'tải phiếu kho này lên web' }, lech: 'IVT có phiếu này nhưng web chưa có.', traDuoc: false, daTra: false, cu: false, thua: [], mon: [], nhan: [] });
  });
  return out.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : b.id - a.id));
}

export const tongIvt = (ps, ivt) => {
  const co = (ps || []).filter((p) => p.ivt);
  return { xong: cong(co.filter((p) => p.ivt.tt === 'xong')), cho: cong(co.filter((p) => p.ivt.tt === 'cho')), lech: (ps || []).filter((p) => p.lech).length,
    huy: ((ivt && ivt.rows) || []).filter((r) => r.tt === 'huy').length };
};

// ---- 6 bước theo đúng việc anh Tiến đang làm (chốt 17/12/2026): ① Lên phiếu → ② Nhận hàng + ảnh → ③ Quản lý soát → ④ Kế toán soát → ⑤ Nhập kho IVT → ⑥ Trả kho ----
// Trả về { buoc: [{ k, ten, kieu, chu }], dang } — dang = số thứ tự (0..5) bước đầu tiên chưa xong, 6 = xong hết.
const XAU = { off: 3, warn: 2, mute: 1, ok: 0 };
export function buocCua(p) {
  const o = p.o; const r = p.ivt || null;
  const b1 = !p.xnb ? O('ok', 'Giao chưa có hoá đơn')   // phiếu giao không hoá đơn đã lên trên web: bước 1 coi là xong
    : p.ghep ? O('ok', `Giao trước · ghép phiếu IVT ${dm(p.ghep)}${r && r.po ? ' · phiếu đặt ' + r.po : ''}`)
    : r && r.po ? O('ok', `Phiếu đặt ${r.po}`) : O('ok', r ? 'Kho xuất thẳng' : 'Có phiếu kho');
  // Bước 2 xong khi nhân viên đã nhận và chụp đủ ảnh — kể cả khi giao thiếu / thừa (anh Tiến 17/12: "cho sang bước 3 để quản lý soát luôn");
  // thiếu / thừa vẫn ghi màu cam ở bước 2 cho tới khi xử lý xong.
  const nhan = (() => {
    if (p.ngoaiWeb) return { ...O('off', 'Web chưa có phiếu'), xong: false };
    if (o.hang.kieu === 'off' || o.hang.kieu === 'mute') return { ...o.hang, xong: false };
    const so1 = (m) => m.kt ?? m.ql ?? m.nv ?? 0;   // số cuối: kế toán chọn → quản lý thấy → nhân viên ghi (anh Tiến 17/12: kế toán thấy 3 số, quyết số cuối)
    const th = (p.mon || []).filter((m) => m.ivt != null && so1(m) < m.ivt).length;
    const tu = (p.mon || []).filter((m) => (m.ivt != null && so1(m) > m.ivt) || (m.ivt == null && p.xnb && so1(m) > 0)).length;
    const xu = th && o.hang.kieu === 'ok';
    const cho = (p.ct && p.ct.thieuCho) || 0;
    const chu = [th ? (xu ? `Thiếu ${th} món lúc nhận, đã xử lý` : `Thiếu ${th} món${cho ? ', chờ kho mang sang' : ''}`) : '', tu ? `Thừa ${tu} món` : '', th || tu ? '' : o.hang.chu].filter(Boolean).join(' · ');
    const k = [(th && !xu) || tu ? 'warn' : 'ok', o.hang.kieu, o.anh.kieu].reduce((a, b) => (XAU[b] > XAU[a] ? b : a), 'ok');
    return { ...O(k, `${chu} · ảnh ${o.anh.chu}`), xong: o.anh.kieu === 'ok' };
  })();
  const B = [
    { k: 'phieu', ten: 'Lên phiếu', ...b1 }, { k: 'nhan', ten: 'Nhận hàng + ảnh', ...nhan }, { k: 'ql', ten: 'Quản lý soát', ...o.ql },
    { k: 'kt', ten: 'Kế toán soát', ...o.kt }, { k: 'ivt', ten: 'Nhập kho IVT', ...o.ivt }, { k: 'tra', ten: 'Trả kho', ...o.tra }];
  B[5].kieu = p.daTra ? 'ok' : B[5].kieu === 'ok' ? 'warn' : B[5].kieu;
  if (p.ivt && p.ivt.tt === 'cho' && dongCon(p).some((x) => x.k === 'thieu' && x.cho)) B[4].chu = 'Chờ hàng thiếu';   // kho còn nợ: IVT chờ đủ mới bấm Nhập kho   // đã tích nhưng chưa trả xong: chưa coi là xong bước
  B.forEach((x) => { if (x.xong === undefined) x.xong = x.kieu === 'ok'; });
  let dang = B.findIndex((x) => !x.xong); if (dang < 0) dang = 6;
  return { buoc: B, dang };
}
