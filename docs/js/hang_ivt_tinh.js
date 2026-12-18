// Hàng hoá theo phiếu IVT (đợt 1, chỉ xem) — hàm thuần, không đụng DOM, không gọi máy chủ.
// Ghép danh sách lần nhận (app_nh_list) với danh sách thanh toán kho (app_hh_tt) thành MỘT dòng cho mỗi phiếu kho:
// phiếu xuất XNB của kho đi cặp với phiếu nhập NNB cùng số của quán trên IVT.
// Thiết kế: tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md
// Đợt 2 + 3 (tệp 318–319): kế toán chọn số cuối (máy chủ ghi vào qty_checked, giữ số quản lý ở ql_qty), kế toán tích "Đã nhập kho IVT",
// chỉ trả phiếu đã nhập kho IVT.

const O = (kieu, chu) => ({ kieu, chu });
const num = (x) => (x == null || x === '' ? null : Number(x));
const q = (x) => (x == null ? '—' : String(Math.round(Number(x) * 1000) / 1000).replace('.', ','));

// Số phiếu nhập của quán trên IVT: cùng số với phiếu xuất, đổi tiền tố XNB → NNB.
export const nnbCua = (xnb) => (/^XNB\d+$/.test(String(xnb || '')) ? 'NNB' + String(xnb).slice(3) : '');
// tệp 324 (rà soát): dòng nhắc quản lý — món thừa trùng món kho đang nợ (bu_co > 0): ghi số thừa thật (đã trừ phần ghi là hàng bù);
// số trùng món kho đang nợ ghi riêng khi khác số thừa (thừa 3 mà kho nợ 2 → "thừa 3 Hộp (2 Hộp trùng món kho đang nợ)")
export const nhacBuCo = (L) => (L || []).filter((l) => num(l.bu_co) > 0).map((l) => {
  const dv = l.unit ? ' ' + l.unit : '';
  const g = (num(l.qty_checked ?? l.qty_received) || 0) - (num(l.bu_link) || 0);
  const th = l.qty_invoice == null ? g : g - num(l.qty_invoice);
  return `${l.name} thừa ${q(th)}${dv}${Math.abs(th - num(l.bu_co)) > 0.0005 ? ` (${q(l.bu_co)}${dv} trùng món kho đang nợ)` : ''}`;
}).join(', ');

const got = (l) => num(l.qty_checked) ?? num(l.qty_received);   // số quản lý chốt, chưa có thì số nhân viên ghi
const coAnh = (l) => (Array.isArray(l.photos) ? l.photos.length : Number(l.photos || 0)) > 0;   // máy chủ trả số ảnh của món (một con số)

function mon(l, daNhan) {
  const ivt = num(l.qty_invoice); const g = got(l);
  const bu = num(l.bu_link) || 0;   // tệp 324: phần quản lý đã ghi là hàng giao bù cho lần nhận trước — không tính là hàng thừa
  let ghi = 'Khớp'; let kieu = 'ok';
  if (!daNhan) { ghi = 'Chưa nhận'; kieu = 'off'; }
  else if (ivt == null) { if (bu > 0 && (g || 0) - bu <= 0) ghi = 'Hàng giao bù'; else { ghi = 'Ngoài phiếu'; kieu = 'warn'; } }
  else if (g == null || g < ivt) { ghi = `Thiếu ${q(ivt - (g || 0))}`; kieu = 'warn'; }
  else if (g - bu > ivt) { ghi = `Thừa ${q(g - bu - ivt)}`; kieu = 'warn'; }
  else if (g > 0 && !coAnh(l)) { ghi = 'Thiếu ảnh'; kieu = 'warn'; }
  const ktDoi = num(l.kt_qty) != null;   // tệp 318: kế toán đã chọn số khác → số quản lý thấy nằm ở ql_qty / ql_note
  return { id: l.id ?? null, ma: l.code || '', gia: num(l.price), tienMon: num(l.amount), soAnh: Array.isArray(l.photos) ? l.photos.length : Number(l.photos || 0), qlAi: l.checked_by || '', qlLuc: l.checked_at || '',
    qlGhi: (ktDoi ? l.ql_note : l.check_note) || '', ktAi: l.kt_checked_by || '', ktLuc: l.kt_checked_at || '', kt: num(l.kt_qty), ktGhi: l.kt_note || '',
    ten: l.name || '', dv: l.unit || '', ivt, nv: num(l.qty_received), ql: ktDoi ? num(l.ql_qty) : num(l.qty_checked), coAnh: coAnh(l), ghi, kieu,
    bu, buCo: num(l.bu_co) || 0 };   // tệp 324: bu = đã ghi là hàng giao bù · buCo = số thừa có thể là hàng giao bù (trùng món kho đang nợ, quản lý chưa ghi)
}
// tệp 324: số thừa thật của một món = số cuối (kế toán → quản lý → nhân viên) − số phiếu − phần đã ghi là hàng giao bù; món ngoài phiếu chỉ tính khi phiếu có số IVT
const so1 = (m) => m.kt ?? m.ql ?? m.nv ?? 0;
const thuaMon = (m, coXnb) => (m.ivt != null ? so1(m) - m.ivt - (m.bu || 0) : coXnb ? so1(m) - (m.bu || 0) : 0);
// vai đang giữ việc (nv · ql · kt · kho) theo chữ "ai"
const aiKey = (ai) => (/^Nhân viên/.test(ai) ? 'nv' : /^Quản lý/.test(ai) ? 'ql' : ai === 'Kế toán' ? 'kt' : ai === 'Kho tổng' ? 'kho' : null);

// Món thiếu đang chờ ai (tệp 322): kho còn nợ → Kho tổng; đủ hàng mà còn lần nhận bù chờ quản lý → Quản lý; chờ kế toán chốt số → Kế toán.
// Rà soát 18/12: nhân viên ghi nhiều hơn quản lý thấy mà kế toán chưa chốt → kế toán quyết trước (số kế toán chốt quyết kho còn nợ bao nhiêu),
// kể cả khi theo số quản lý kho còn nợ; bước kế toán chỉ khi thật còn lần chờ kế toán.
// F = thieu[] của app_nh_list (món thiếu còn chờ): got = đã nhận bù (số kế toán → quản lý → nhân viên), cho_ql / cho_kt = số lần nhận bù chờ quản lý / kế toán.
export function thieuCho(F) {
  const L = F || [];
  const conNo = L.filter((f) => !(Number(f.got || 0) >= Number(f.qty || 0) - 0.0005));
  const ktQuyet = L.some((f) => (f.items || []).some((it) => it.ql_at && !it.kt_at && Number(it.nv) > Number(it.ql)));
  if (conNo.length && !ktQuyet) return { b: 0, conNo };
  if (L.some((f) => Number(f.cho_ql || 0) > 0)) return { b: 2, conNo };
  if (ktQuyet || L.some((f) => Number(f.cho_kt || 0) > 0)) return { b: 3, conNo };
  return { b: L.length ? 0 : 4, conNo };
}

function motPhieu(d, t, con, tOf) {
  const x = d || {}; const tt = t || null;
  const cu = !!(x.cu_at || (tt && tt.cu));
  const tach = !!x.split_from;   // phiếu hàng thừa tách ra (tệp 211): số đã chốt ở phiếu gốc, không qua kế toán soát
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
  const thua = (con || []).map((c) => ({ ten: (c.lines || []).map((l) => l.name).filter(Boolean).join(', '), sl: (c.lines || []).reduce((s, l) => s + (got(l) || 0), 0), coPhieu: !!c.doc_no, xnb: c.doc_no || '', nhap: !!c.ivt_at,
    tra: !!(tOf && tOf.get(c.id) && tOf.get(c.id).tra && tOf.get(c.id).tra.trang_thai === 'xong') }));
  const thuaCho = thua.filter((u) => !u.coPhieu).length;
  const tra = tt ? tt.tra : null;
  const daTra = !!(tra && tra.trang_thai === 'xong');
  const tien = coPhieu ? (num(tt && tt.total) ?? num(x.total)) : null;
  // Bước 5 (anh Tiến 17/12): kế toán bấm Nhập kho trên IVT rồi tích "Đã nhập kho IVT" trên web — web không tự đọc IVT
  const daNhapIvt = !!x.ivt_at;
  const choNhap = !!d && coPhieu && !daNhapIvt && (cu || ((!!x.kt_at || tach) && !nThieu));   // phiếu cũ nhập bù cũng phải tích (anh Tiến 17/12)

  const o = {
    hang: !d ? O('mute', '—') : cu ? O('ok', 'Đã nhận (phiếu cũ)') : !daNhan ? O('off', 'Chưa nhận')
      : nThieu ? O('warn', `Thiếu ${nThieu} món`) : thua.length ? O('warn', `Thừa ${thua.length} món`) : O('ok', `Đủ ${nMon}/${nMon} món`),
    anh: !d ? O('mute', '—') : cu ? O('mute', 'Không cần') : !daNhan ? O('off', `0/${nMon}`)
      : O(nKhongAnh || !coHang.length ? 'warn' : 'ok', `${Math.max(coHang.length - nKhongAnh, 0)}/${coHang.length}`),
    ql: !d ? O('mute', '—') : cu || x.recon_at ? O('ok', cu ? 'Không cần' : 'Đã soát') : daNhan ? O('warn', 'Chờ soát') : O('mute', 'Chưa'),
    kt: !d ? O('mute', '—') : cu || tach || x.kt_at ? O('ok', cu || tach ? 'Không cần' : 'Đã soát') : !x.recon_at ? O('mute', 'Chưa') : O('warn', coPhieu ? 'Chờ soát' : 'Chờ ghép'),
    ivt: !d ? O('mute', '—') : daNhapIvt ? O('ok', `Đã nhập ${dm(x.ivt_at)}`) : !coPhieu ? O('mute', 'Chưa có phiếu IVT')
      : cu ? O('warn', 'Chờ nhập') : !x.kt_at && !tach ? O('mute', 'Chưa') : nThieu ? O('warn', 'Chờ hàng thiếu') : O('warn', 'Chờ nhập'),
    tra: !tt ? O('mute', '—') : daTra ? O('ok', tra.loai === 'bu_tru' ? 'Đã bù trừ' : 'Đã trả') : tra ? O('warn', 'Chờ kế toán nhận tiền') : !coPhieu ? O('mute', 'Chưa có tiền') : tt.tick ? O('ok', 'Đã tích') : O('mute', 'Chưa trả'),
  };

  // Đang chờ ai — xét lần lượt theo đường đi của phiếu (thiết kế mục 5).
  let cho = null;
  if (d && !cu) {
    if (!daNhan) cho = { ai: `Nhân viên ${cs}`.trim(), viec: 'nhận hàng và chụp ảnh' };
    else if (nKhongAnh) cho = { ai: `Nhân viên ${cs}`.trim(), viec: `chụp bù ảnh ${nKhongAnh} món` };
    else if (!x.recon_at) cho = { ai: `Quản lý ${cs}`.trim(), viec: `soát ảnh ${nMon} món` };
    else if (!coPhieu) cho = { ai: 'Kế toán', viec: 'ghép phiếu IVT khi kho làm xong' };
    else if (!x.kt_at && !tach) cho = { ai: 'Kế toán', viec: 'soát ảnh' };
    else if (nThieu) { const { b, conNo } = thieuCho(x.thieu);   // tệp 322: hàng bù đã về đủ thì chờ quản lý xác nhận / kế toán chốt
      cho = b === 2 ? { ai: `Quản lý ${cs}`.trim(), viec: 'xác nhận hàng kho giao bù' } : b === 3 ? { ai: 'Kế toán', viec: 'chốt số hàng giao bù' } : { ai: 'Kho tổng', viec: `mang sang ${conNo.length || nThieu} món còn thiếu` }; }   // rà soát: chỉ đếm món kho còn nợ
    else if (!daNhapIvt) cho = { ai: 'Kế toán', viec: `sang IVT bấm Nhập kho phiếu ${nnbCua(xnb)}, rồi tích "Đã nhập kho IVT" trên web` };
    else if (thuaCho) cho = { ai: 'Kho tổng', viec: 'làm thêm phiếu IVT cho hàng thừa' };
  }
  if (d && cu && choNhap) cho = { ai: 'Kế toán', viec: `sang IVT bấm Nhập kho phiếu ${nnbCua(xnb)}, rồi tích "Đã nhập kho IVT" trên web` };
  if (!cho && tra && !daTra) cho = { ai: 'Kế toán', viec: 'bấm Đã nhận tiền ở Quỹ kho' };
  const traDuoc = !!tt && coPhieu && !tra && !tt.ly_do && (!d || daNhapIvt);   // tệp 319: chỉ trả phiếu đã nhập kho IVT
  if (!cho && !daTra && !traDuoc) cho = { ai: tt ? 'Chưa trả được' : 'Chưa rõ', viec: (tt && tt.ly_do) || 'không có trong danh sách thanh toán kho' };
  // "Việc của tôi": việc đang nằm ở tay ai (nv · ql · kt · kho · chu); trả được / đã tích chưa trả → Chủ
  const choAi = traDuoc ? 'chu' : !cho ? null : aiKey(cho.ai);
  // tệp 324 (anh Tiến 18/12 "Sửa cả 4 chỗ"): phiếu còn món kho nợ (chờ Kho tổng) hoặc chờ kế toán soát mà đã có lần nhận bù chờ quản lý xác nhận /
  // chờ kế toán chốt → thêm người đó vào "đang chờ" và "Việc của tôi" của họ (trước đây chỉ hiện ở thẻ giao bù, quản lý phải tự mở phiếu)
  const F = Array.isArray(x.thieu) ? x.thieu : [];
  const cho2 = !d || cu ? [] : [
    F.some((f) => Number(f.cho_ql || 0) > 0) && choAi !== 'ql' ? { ai: `Quản lý ${cs}`.trim(), viec: 'xác nhận hàng kho giao bù' } : null,
    F.some((f) => Number(f.cho_kt || 0) > 0) && choAi !== 'kt' ? { ai: 'Kế toán', viec: 'chốt số hàng giao bù' } : null].filter(Boolean);

  return {
    id: Number(x.id ?? tt.id), ngay: String(x.work_date || (tt && tt.work_date) || ''), cs, branchId: x.branch_id ?? (tt && tt.branch_id) ?? null,
    goc: d || null,   // dòng gốc của app_nh_list (trang dùng cho khung quản lý soát)
    xnb, nnb: nnbCua(xnb), tien, o, cho, choAi, cho2, tach, ivtTuDong: !!x.ivt_tu_dong, traDuoc, daTra, cu, thua, choNhap, ghep: x.matched_at ? String(x.matched_at).slice(0, 10) : '',   // ghep: hàng giao trước, kế toán ghép phiếu kho sau
    mon: L.map((l) => mon(l, daNhan)),
    // thông tin từng bước (bấm vào bước để xem): ai làm, lúc nào, ghi chú
    ct: { taoAi: x.created_by || '', taoLuc: x.created_at || '', khAi: x.plan_by || '', khLuc: x.plan_at || '', khGhi: x.plan_note || '', kho: x.kho_name || '', tep: (x.files || []).length, ghi: x.note || '',
      giaoAi: x.deliv_by || '', giaoLuc: x.deliv_at || '', giaoGhi: x.deliv_note || '', nhanAi: x.received_by || '', nhanLuc: x.received_at || '', nhanGhi: x.receive_note || '',
      anh: Array.isArray(x.photos) ? x.photos.map((a) => ({ ai: a.by || '', luc: a.at || '', path: a.path || '', mon: (a.lines || []).map((id) => L.find((l) => l.id === id)).filter(Boolean).map((l) => ({ ten: l.name || '', dv: l.unit || '', ivt: num(l.qty_invoice), nv: num(l.qty_received) })) })) : [], coHdGiao: !!(x.deliv_path || x.bu_path),
      qlAi: x.recon_by || '', qlLuc: x.recon_at || '', lech: Number(x.n_mismatch || 0), ktAi: x.kt_by || '', ktLuc: x.kt_at || '',
      thieuCho: Number((tt && tt.thieu) || 0), thieuDs: Array.isArray(x.thieu) ? x.thieu : [], buDa: Array.isArray(x.bu_da) ? x.bu_da : [], buXong: Number(x.n_fu_done || 0), tachSang: x.split_to_doc || (x.split_to ? 'phiếu riêng' : ''),
      ivtAi: x.ivt_by || '', ivtLuc: x.ivt_at || '',
      lyDo: (tt && tt.ly_do) || '', tick: !!(tt && tt.tick), tra: tra || null },
    nhan: x.received_at ? [{ ai: x.received_by || 'Nhân viên', luc: String(x.received_at) }] : [],
  };
}

// nh: kết quả app_nh_list; tt: kết quả app_hh_tt. Hai hàm lọc quyền khác nhau nên phiếu có thể chỉ có ở một bên.
export function ghepPhieu(nh, tt) {
  const A = (nh && nh.rows) || []; const B = (tt && tt.rows) || [];
  const ids = new Set(A.map((d) => d.id));
  const tOf = new Map(B.map((t) => [t.id, t]));
  // phiếu con hàng thừa: chưa ghép phiếu kho thì gộp vào phiếu gốc; đã ghép = một phiếu IVT riêng → dòng riêng (kế toán tích nhập kho, Chủ tích trả)
  const laCon = (d) => d.split_from && ids.has(d.split_from) && !d.doc_no;
  const conOf = (id) => A.filter((d) => d.split_from === id);
  const conIds = new Set(A.filter(laCon).map((d) => d.id));
  const out = A.filter((d) => !laCon(d)).map((d) => motPhieu(d, tOf.get(d.id), conOf(d.id), tOf));
  B.filter((t) => !ids.has(t.id) && !conIds.has(t.id) && !(t.tach && !t.doc_no)).forEach((t) => out.push(motPhieu(null, t, [])));
  return out.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : b.id - a.id));   // ngày mới nhất trước
}

const vuong = (p) => !p.daTra && !p.traDuoc;
const cong = (xs) => ({ so: xs.length, tien: xs.reduce((s, p) => s + (p.tien || 0), 0) });

export const tongHop = (ps) => ({
  tong: cong((ps || []).filter((p) => p.tien != null)), traDuoc: cong((ps || []).filter((p) => p.traDuoc)),
  vuong: cong((ps || []).filter(vuong)), daTra: cong((ps || []).filter((p) => p.daTra)),
});

const VAI_TOI = { kt: 'kt', ql: 'ql', qlt: 'ql', ql_tong: 'ql', chu: 'chu' };   // "Việc của tôi": vai → phiếu đang chờ ai
export const locPhieu = (ps, tab, vai) => (tab === 'vuong' ? ps.filter(vuong) : tab === 'tra' ? ps.filter((p) => p.traDuoc)
  : tab === 'chonhap' ? ps.filter((p) => p.choNhap)
  : tab === 'toi' ? ps.filter((p) => !!VAI_TOI[vai] && (p.choAi === VAI_TOI[vai] || (p.cho2 || []).some((c) => aiKey(c.ai) === VAI_TOI[vai]))) : ps);   // tệp 324: cả việc thêm (cho2)

// ---- Dòng con dưới phiếu (anh Tiến 17/12: "tách thêm 1 hàng bên dưới nếu xảy ra 1 trong 2 trường hợp") ----
// Hàng thiếu: Kho mang sang → Nhận + ảnh → Quản lý xác nhận → Kế toán chốt (tệp 322). Hàng thừa: Kho làm phiếu IVT → Kế toán ghép → Nhập kho IVT → Trả kho.
// Hiện từ lúc nhân viên nhận; số lấy số mới nhất: kế toán chốt → quản lý thấy → nhân viên ghi.
const r3 = (x) => Math.round(Number(x) * 1000) / 1000;
export function dongCon(p) {
  const c = (p && p.ct) || {};
  if (!p || p.cu || !c.nhanLuc) return [];
  const nguon = c.ktLuc ? 'kế toán đã chốt' : c.qlLuc ? 'theo quản lý soát, chờ kế toán chốt' : 'theo nhân viên ghi, chờ quản lý soát';
  const ds = (xs) => xs.map((x) => `${x.ten} ${String(x.so).replace('.', ',')} ${x.dv}`.trim()).join(', ');
  const len = (tens, xongs) => { const buoc = tens.map((ten, i) => ({ ten, xong: !!xongs[i] })); let dang = buoc.findIndex((b) => !b.xong); if (dang < 0) dang = buoc.length; return { buoc, dang }; };
  const out = [];
  const th = (p.mon || []).filter((m) => m.ivt != null && so1(m) < m.ivt).map((m) => ({ ten: m.ten, dv: m.dv, so: r3(m.ivt - so1(m)) }));
  if (th.length) {   // tệp 318 + 322: bước lấy từ món thiếu còn chờ (thieuCho)
    const F = c.thieuDs || []; const { b, conNo } = thieuCho(F);
    const dang = !c.qlLuc || (!F.length && c.thieuCho) ? 0 : b;
    const mang = conNo.length ? conNo.map((f) => ({ ten: f.name || '', dv: f.unit || '', so: r3(Number(f.qty || 0) - Number(f.got || 0)) })) : th;
    out.push({ k: 'thieu', ten: 'Hàng thiếu', mon: th, nguon, buoc: ['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận', 'Kế toán chốt'].map((ten, i) => ({ ten, xong: i < dang })), dang,
      F, da: c.buDa || [],   // từng lần nhận bù (trang Hàng hoá: kế toán chốt / bỏ chốt)
      cho: dang === 0 ? { ai: 'Kho tổng', viec: `mang sang ${ds(mang)}` } : dang === 2 ? { ai: `Quản lý ${p.cs}`.trim(), viec: 'xác nhận hàng kho giao bù' } : dang === 3 ? { ai: 'Kế toán', viec: 'chốt số hàng giao bù' } : null }); }
  // tệp 324: phần quản lý đã ghi là hàng giao bù (bu_link) không còn là hàng thừa; coThe = phần trùng món kho đang nợ, chưa soát (bu_co)
  const tu = (p.mon || []).map((m) => ({ m, so: r3(thuaMon(m, p.xnb)) })).filter((x) => x.so > 0.0005)
    .map(({ m, so }) => { const ct = r3(Math.min(m.buCo || 0, so)); return { ten: m.ten, dv: m.dv, so, ngoai: m.ivt == null, ...(ct > 0 ? { coThe: ct } : {}) }; });
  if (tu.length) { const ph = (p.thua || []).find((u) => u.coPhieu);
    const coThe = tu.filter((x) => x.coThe > 0).map((x) => ({ ...x, so: x.coThe }));
    out.push({ k: 'thua', ten: 'Hàng thừa', mon: tu, nguon, ...len(['Kho làm phiếu IVT', 'Kế toán ghép', 'Nhập kho IVT', 'Trả kho'], [ph, ph, ph && ph.nhap, ph && ph.tra]),
      cho: coThe.length && !ph ? { ai: `Quản lý ${p.cs}`.trim(), viec: `xem ${ds(coThe)} có phải hàng kho giao bù không (kho đang nợ món này)` }
        : !ph ? { ai: 'Kho tổng', viec: `làm thêm phiếu IVT cho ${ds(tu)}` } : !ph.nhap ? { ai: 'Kế toán', viec: `sang IVT bấm Nhập kho phiếu ${nnbCua(ph.xnb)} (phần thừa), rồi tích trên web` } : null }); }
  return out;
}

const dm = (d) => (d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) : '');

// ---- 6 bước theo đúng việc anh Tiến đang làm (chốt 17/12/2026): ① Lên phiếu → ② Nhận hàng + ảnh → ③ Quản lý soát → ④ Kế toán soát → ⑤ Nhập kho IVT → ⑥ Trả kho ----
// Trả về { buoc: [{ k, ten, kieu, chu }], dang } — dang = số thứ tự (0..5) bước đầu tiên chưa xong, 6 = xong hết.
const XAU = { off: 3, warn: 2, mute: 1, ok: 0 };
export function buocCua(p) {
  const o = p.o;
  const b1 = !p.xnb ? O('ok', 'Giao chưa có hoá đơn')   // phiếu giao không hoá đơn đã lên trên web: bước 1 coi là xong
    : p.ghep ? O('ok', `Giao trước · ghép phiếu IVT ${dm(p.ghep)}`) : O('ok', 'Có phiếu kho');
  // Bước 2 xong khi nhân viên đã nhận và chụp đủ ảnh — kể cả khi giao thiếu / thừa (anh Tiến 17/12: "cho sang bước 3 để quản lý soát luôn");
  // thiếu / thừa vẫn ghi màu cam ở bước 2 cho tới khi xử lý xong.
  const nhan = (() => {
    if (p.cu) return { ...O('ok', 'Hàng nhận trước khi dùng web'), xong: true };   // phiếu cũ nhập bù: không nhận / chụp trên web
    if (o.hang.kieu === 'off' || o.hang.kieu === 'mute') return { ...o.hang, xong: false };
    // số cuối (so1): kế toán chọn → quản lý thấy → nhân viên ghi (anh Tiến 17/12: kế toán thấy 3 số, quyết số cuối)
    const th = (p.mon || []).filter((m) => m.ivt != null && so1(m) < m.ivt).length;
    const tuM = (p.mon || []).filter((m) => thuaMon(m, p.xnb) > 0.0005);   // tệp 324: trừ phần đã ghi là hàng giao bù
    const tu = tuM.length;
    const coThe = tuM.some((m) => (m.buCo || 0) > 0);
    const xu = th && o.hang.kieu === 'ok';
    const cho = (p.ct && p.ct.thieuCho) || 0;
    const choAi = cho ? ({ 2: ', chờ quản lý xác nhận hàng bù', 3: ', chờ kế toán chốt hàng bù' }[thieuCho((p.ct && p.ct.thieuDs) || []).b] || ', chờ kho mang sang') : '';   // tệp 322: kho đã mang đủ thì ghi đúng người đang chờ
    const chu = [th ? (xu ? `Thiếu ${th} món lúc nhận, đã xử lý` : `Thiếu ${th} món${choAi}`) : '', tu ? `Thừa ${tu} món${coThe ? ' — có thể là hàng giao bù' : ''}` : '', th || tu ? '' : o.hang.chu].filter(Boolean).join(' · ');
    const k = [(th && !xu) || tu ? 'warn' : 'ok', o.hang.kieu, o.anh.kieu].reduce((a, b) => (XAU[b] > XAU[a] ? b : a), 'ok');
    return { ...O(k, `${chu} · ảnh ${o.anh.chu}`), xong: o.anh.kieu === 'ok' };
  })();
  const B = [
    { k: 'phieu', ten: 'Lên phiếu', ...b1 }, { k: 'nhan', ten: 'Nhận hàng + ảnh', ...nhan }, { k: 'ql', ten: 'Quản lý soát', ...o.ql },
    { k: 'kt', ten: 'Kế toán soát', ...o.kt }, { k: 'ivt', ten: 'Nhập kho IVT', ...o.ivt }, { k: 'tra', ten: 'Trả kho', ...o.tra }];
  B[5].kieu = p.daTra ? 'ok' : B[5].kieu === 'ok' ? 'warn' : B[5].kieu;   // đã tích nhưng chưa trả xong: chưa coi là xong bước
  B.forEach((x) => { if (x.xong === undefined) x.xong = x.kieu === 'ok'; });
  let dang = B.findIndex((x) => !x.xong); if (dang < 0) dang = 6;
  return { buoc: B, dang };
}
