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

// Rà soát 19/12 (đợt 1): fu = các món đã xử lý của phiếu (app_gh_control.done — gồm cả món kế toán huỷ, kèm lý do).
//  Món thiếu kế toán đóng mà KHÔNG có lần nhận hàng bù (huỷ, hoặc "Đã giao bù" ghép tay bằng dòng hoá đơn khác) và dòng hàng vẫn thiếu
//  → dongTay: trang hiện chữ đỏ ở dòng phiếu, dòng "Hàng thiếu" và hộp Trả kho (trước đây hiện như kho đã giao bù xong).
//  Dòng đã đủ (gõ sai tên rồi ghép tên) thì không tính. Hàng thừa kiểu cũ đã huỷ / đã có hoá đơn bổ sung → hdbs (dòng "Hàng thừa" thôi chờ kho).
function daXuLy(FU, M, daNhan) {
  const conThieu = new Set(M.filter((m) => m.id != null && m.ivt != null && so1(m) < m.ivt - 0.0005).map((m) => Number(m.id)));
  const dongTay = !daNhan ? [] : FU.filter((f) => f.kind === 'bu' && (f.status === 'huy' || (f.status === 'xong' && f.how !== 'nhan_bu')) && conThieu.has(Number(f.line_id)))
    .map((f) => ({ line: Number(f.line_id), ten: f.name || '', dv: f.unit || '', so: num(f.qty), tien: num(f.amount), cach: f.status === 'huy' ? 'huy' : 'ghep',
      ghi: f.note || '', ai: f.resolved_by || '', luc: f.resolved_at || '', doc: f.resolved_doc || '' }));
  const hdbs = FU.filter((f) => f.kind === 'hd_bs' && (f.status === 'huy' || f.status === 'xong') && f.line_id != null)
    .map((f) => ({ line: Number(f.line_id), cach: f.status, ref: f.resolved_ref || '', ghi: f.note || '' }));
  return { dongTay, dongTayTien: dongTay.some((y) => y.tien != null) ? dongTay.reduce((s, y) => s + (y.tien || 0), 0) : null, hdbs };
}

function motPhieu(d, t, con, tOf, fu) {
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
  const M = L.map((l) => mon(l, daNhan));
  const XL = daXuLy(Array.isArray(fu) ? fu : [], M, daNhan && !cu);
  // rà soát 19/12: chưa có hoá đơn giao (tài xế không mang) → quản lý soát từng món được nhưng chỉ xác nhận xong khi kế toán tải hoá đơn bù
  const choHdBu = !!d && !cu && daNhan && !x.recon_at && x.has_doc === false;
  const chuaSoat = Number(x.n_unchecked ?? L.filter((l) => !l.checked_at).length) > 0;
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
      : !coHang.length ? O('ok', 'Không có hàng')   // đợt 4 (rà soát mục 15): nhận 0 hết thì không có gì để chụp — trước đây vàng mãi
      : O(nKhongAnh ? 'warn' : 'ok', `${Math.max(coHang.length - nKhongAnh, 0)}/${coHang.length}`),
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
    // rà soát 19/12: quản lý đã xác nhận xong thì nhân viên không thêm ảnh được nữa → số "có hàng mà không ảnh" (thường do sửa số) chỉ kế toán sửa được
    else if (nKhongAnh) cho = x.recon_at ? { ai: 'Kế toán', viec: `chọn lại số cuối ${nKhongAnh} món đang ghi có hàng mà không có ảnh${x.kt_at ? ' (mở lại bước 4)' : ''} — quản lý đã xác nhận nên nhân viên không chụp thêm được` }
      : { ai: `Nhân viên ${cs}`.trim(), viec: `chụp bù ảnh ${nKhongAnh} món` };
    else if (choHdBu && !chuaSoat) cho = { ai: 'Kế toán', viec: 'tải hoá đơn bù (tài xế không mang hoá đơn giao) để quản lý xác nhận soát xong' };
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
  // rà soát 19/12: quản lý chỉ được giao việc hàng (không giao tiền) — máy chủ không gửi dòng trả kho → phần trả kho ẩn, không ghi "Chưa rõ"
  const ttAn = !!d && !tt;
  if (!cho && !daTra && !traDuoc && !ttAn) cho = { ai: tt ? 'Chưa trả được' : 'Chưa rõ', viec: (tt && tt.ly_do) || 'không có trong danh sách thanh toán kho' };
  // "Việc của tôi": việc đang nằm ở tay ai (nv · ql · kt · kho · chu); trả được / đã tích chưa trả → Chủ
  const choAi = traDuoc ? 'chu' : !cho ? null : aiKey(cho.ai);
  // tệp 324 (anh Tiến 18/12 "Sửa cả 4 chỗ"): phiếu còn món kho nợ (chờ Kho tổng) hoặc chờ kế toán soát mà đã có lần nhận bù chờ quản lý xác nhận /
  // chờ kế toán chốt → thêm người đó vào "đang chờ" và "Việc của tôi" của họ (trước đây chỉ hiện ở thẻ giao bù, quản lý phải tự mở phiếu)
  const F = Array.isArray(x.thieu) ? x.thieu : [];
  const cho2 = !d || cu ? [] : [
    F.some((f) => Number(f.cho_ql || 0) > 0) && choAi !== 'ql' ? { ai: `Quản lý ${cs}`.trim(), viec: 'xác nhận hàng kho giao bù' } : null,
    F.some((f) => Number(f.cho_kt || 0) > 0) && choAi !== 'kt' ? { ai: 'Kế toán', viec: 'chốt số hàng giao bù' } : null,
    choHdBu && choAi !== 'kt' ? { ai: 'Kế toán', viec: 'tải hoá đơn bù (tài xế không mang hoá đơn giao)' } : null].filter(Boolean);

  return {
    id: Number(x.id ?? tt.id), ngay: String(x.work_date || (tt && tt.work_date) || ''), cs, branchId: x.branch_id ?? (tt && tt.branch_id) ?? null,
    goc: d || null,   // dòng gốc của app_nh_list (trang dùng cho khung quản lý soát)
    xnb, nnb: nnbCua(xnb), tien, o, cho, choAi, cho2, tach, ivtTuDong: !!x.ivt_tu_dong, traDuoc, daTra, ttAn, cu, thua, choNhap, ghep: x.matched_at ? String(x.matched_at).slice(0, 10) : '',   // ghep: hàng giao trước, kế toán ghép phiếu kho sau
    mon: M, dongTay: XL.dongTay, dongTayTien: XL.dongTayTien,
    // thông tin từng bước (bấm vào bước để xem): ai làm, lúc nào, ghi chú
    ct: { taoAi: x.created_by || '', taoLuc: x.created_at || '', khAi: x.plan_by || '', khLuc: x.plan_at || '', khGhi: x.plan_note || '', kho: x.kho_name || '', tep: (x.files || []).length, ghi: x.note || '',
      giaoAi: x.deliv_by || '', giaoLuc: x.deliv_at || '', giaoGhi: x.deliv_note || '', nhanAi: x.received_by || '', nhanLuc: x.received_at || '', nhanGhi: x.receive_note || '',
      anh: Array.isArray(x.photos) ? x.photos.map((a) => ({ ai: a.by || '', luc: a.at || '', path: a.path || '', mon: (a.lines || []).map((id) => L.find((l) => l.id === id)).filter(Boolean).map((l) => ({ ten: l.name || '', dv: l.unit || '', ivt: num(l.qty_invoice), nv: num(l.qty_received) })) })) : [], coHdGiao: !!(x.deliv_path || x.bu_path),
      qlAi: x.recon_by || '', qlLuc: x.recon_at || '', lech: Number(x.n_mismatch || 0), ktAi: x.kt_by || '', ktLuc: x.kt_at || '',
      thieuCho: Number((tt && tt.thieu) || 0), thieuDs: Array.isArray(x.thieu) ? x.thieu : [], buDa: Array.isArray(x.bu_da) ? x.bu_da : [], buXong: Number(x.n_fu_done || 0), tachSang: x.split_to_doc || (x.split_to ? 'phiếu riêng' : ''),
      ivtAi: x.ivt_by || '', ivtLuc: x.ivt_at || '', hdbs: XL.hdbs,
      lyDo: (tt && tt.ly_do) || '', tick: !!(tt && tt.tick), tra: tra || null },
    nhan: x.received_at ? [{ ai: x.received_by || 'Nhân viên', luc: String(x.received_at) }] : [],
  };
}

// nh: kết quả app_nh_list; tt: kết quả app_hh_tt. Hai hàm lọc quyền khác nhau nên phiếu có thể chỉ có ở một bên.
// fu (không bắt buộc, rà soát 19/12): các món đã xử lý (app_gh_control.done) để biết món thiếu nào kế toán đóng mà không có hàng bù.
export function ghepPhieu(nh, tt, fu) {
  const A = (nh && nh.rows) || []; const B = (tt && tt.rows) || [];
  const ids = new Set(A.map((d) => d.id));
  const tOf = new Map(B.map((t) => [t.id, t]));
  const fuOf = new Map();
  (Array.isArray(fu) ? fu : []).forEach((f) => { if (!f || f.invoice_id == null) return; const k = Number(f.invoice_id); if (!fuOf.has(k)) fuOf.set(k, []); fuOf.get(k).push(f); });
  // phiếu con hàng thừa: chưa ghép phiếu kho thì gộp vào phiếu gốc; đã ghép = một phiếu IVT riêng → dòng riêng (kế toán tích nhập kho, Chủ tích trả)
  const laCon = (d) => d.split_from && ids.has(d.split_from) && !d.doc_no;
  const conOf = (id) => A.filter((d) => d.split_from === id);
  const conIds = new Set(A.filter(laCon).map((d) => d.id));
  const out = A.filter((d) => !laCon(d)).map((d) => motPhieu(d, tOf.get(d.id), conOf(d.id), tOf, fuOf.get(Number(d.id))));
  B.filter((t) => !ids.has(t.id) && !conIds.has(t.id) && !(t.tach && !t.doc_no)).forEach((t) => out.push(motPhieu(null, t, [])));
  return out.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : b.id - a.id));   // ngày mới nhất trước
}

// rà soát 19/12: không thấy dòng trả kho (ttAn) mà đã nhập kho IVT → việc còn lại là của Chủ / kế toán, không tính Còn vướng
const vuong = (p) => !p.daTra && !p.traDuoc && !(p.ttAn && p.ct && p.ct.ivtLuc);
const cong = (xs) => ({ so: xs.length, tien: xs.reduce((s, p) => s + (p.tien || 0), 0) });

export const tongHop = (ps) => ({
  tong: cong((ps || []).filter((p) => p.tien != null)), traDuoc: cong((ps || []).filter((p) => p.traDuoc)),
  vuong: cong((ps || []).filter(vuong)), daTra: cong((ps || []).filter((p) => p.daTra)),
});

const VAI_TOI = { kt: 'kt', ql: 'ql', qlt: 'ql', ql_tong: 'ql', chu: 'chu' };   // "Việc của tôi": vai → phiếu đang chờ ai
export const locPhieu = (ps, tab, vai) => (tab === 'vuong' ? ps.filter(vuong) : tab === 'tra' ? ps.filter((p) => p.traDuoc)
  : tab === 'chonhap' ? ps.filter((p) => p.choNhap)
  : tab === 'toi' ? ps.filter((p) => !!VAI_TOI[vai] && (p.choAi === VAI_TOI[vai] || (p.cho2 || []).some((c) => aiKey(c.ai) === VAI_TOI[vai]))) : ps);   // tệp 324: cả việc thêm (cho2)

// Rà soát 19/12 (đợt 1): "Việc của tôi" gom mọi tháng — các tháng khác tháng đang xem còn việc:
//  open = app_nh_list.open (phiếu còn thiếu bước, mọi tháng); ta = app_hh_tt mọi tháng (phiếu chưa trả xong, chỉ Chủ / kế toán). Tháng mới trước.
export const thangKhac = (thang, open, ta) => [...new Set([...(open || []).map((d) => d && d.work_date),
  ...(ta || []).filter((r) => r && !(r.tra && r.tra.trang_thai === 'xong')).map((r) => r.work_date)]
  .map((w) => String(w || '').slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m) && m !== thang))].sort().reverse();
// "Bỏ tích": chỉ phiếu đã tích của tháng + cơ sở đang xem (rà soát 19/12, đợt 1 anh Tiến duyệt — trước đây bỏ cả mọi tháng, mọi cơ sở, không hỏi)
export const daXem = (da, thang, cn) => (da || []).filter((r) => String(r.work_date || '').slice(0, 7) === thang && (cn == null || Number(r.branch_id) === Number(cn)));
// Hộp Trả kho: phiếu đã tích có món thiếu kế toán đóng mà không có lần nhận hàng bù (ps = các phiếu đã ghép, mọi tháng đã tải)
export function canhTraKho(da, ps) {
  const by = new Map((ps || []).map((p) => [Number(p.id), p]));
  const ds = (da || []).map((r) => by.get(Number(r.id))).filter((p) => p && (p.dongTay || []).length).map((p) => ({ id: p.id, cs: p.cs, ngay: p.ngay, xnb: p.xnb,
    mon: p.dongTay.map((y) => `${y.ten} ${q(y.so)}${y.dv ? ' ' + y.dv : ''}`).join(', '), tien: p.dongTayTien,
    ghi: [...new Set(p.dongTay.map((y) => (y.cach === 'ghep' ? `ghép tay với dòng hoá đơn ${y.doc || 'khác'}` : y.ghi ? `huỷ: ${y.ghi}` : 'huỷ')))].join('; ') }));
  return { so: ds.length, tien: ds.reduce((s, y) => s + (y.tien || 0), 0), ds };
}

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
    // rà soát 19/12: mọi món còn thiếu đều bị kế toán đóng mà không có lần nhận hàng bù → không có bước nào xong, không chờ ai (trang ghi chữ đỏ)
    const tay = p.dongTay || []; const tayIds = new Set(tay.map((y) => y.line));
    const huyHet = !!tay.length && !F.length && (p.mon || []).filter((m) => m.ivt != null && so1(m) < m.ivt).every((m) => tayIds.has(Number(m.id)));
    out.push({ k: 'thieu', ten: 'Hàng thiếu', mon: th, nguon, buoc: ['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận', 'Kế toán chốt'].map((ten, i) => ({ ten, xong: !huyHet && i < dang })), dang: huyHet ? -1 : dang,
      F, da: c.buDa || [],   // từng lần nhận bù (trang Hàng hoá: kế toán chốt / bỏ chốt)
      cho: huyHet ? null : dang === 0 ? { ai: 'Kho tổng', viec: `mang sang ${ds(mang)}` } : dang === 2 ? { ai: `Quản lý ${p.cs}`.trim(), viec: 'xác nhận hàng kho giao bù' } : dang === 3 ? { ai: 'Kế toán', viec: 'chốt số hàng giao bù' } : null,
      ...(tay.length ? { tay, tayTien: p.dongTayTien ?? null, huyHet } : {}) }); }
  // tệp 324: phần quản lý đã ghi là hàng giao bù (bu_link) không còn là hàng thừa; coThe = phần trùng món kho đang nợ, chưa soát (bu_co)
  // rà soát 19/12: món thừa kiểu cũ đã có kết quả hoá đơn bổ sung (kế toán huỷ / đã có hoá đơn) → không còn chờ kho làm thêm phiếu IVT
  const hd = new Map((c.hdbs || []).map((h) => [h.line, h]));
  const tuM = (p.mon || []).map((m) => ({ m, so: r3(thuaMon(m, p.xnb)) })).filter((x) => x.so > 0.0005);
  const tuXong = tuM.filter(({ m }) => m.id != null && hd.has(Number(m.id)));
  const ghiHd = tuXong.map(({ m }) => { const h = hd.get(Number(m.id));
    return h.cach === 'huy' ? `${m.ten}: Kế toán huỷ hoá đơn bổ sung${h.ghi && h.ghi.trim() !== '.' ? ' — ' + h.ghi : ''}` : `${m.ten}: đã có hoá đơn bổ sung${h.ref ? ' số ' + h.ref : ''}`; }).join(' · ');
  const tu = tuM.filter((x) => !tuXong.includes(x))
    .map(({ m, so }) => { const ct = r3(Math.min(m.buCo || 0, so)); return { ten: m.ten, dv: m.dv, so, ngoai: m.ivt == null, ...(ct > 0 ? { coThe: ct } : {}) }; });
  if (!tu.length && tuXong.length) {
    const huyHd = tuXong.every(({ m }) => hd.get(Number(m.id)).cach === 'huy'); const coHd = tuXong.every(({ m }) => hd.get(Number(m.id)).cach === 'xong');
    out.push({ k: 'thua', ten: 'Hàng thừa', mon: tuXong.map(({ m, so }) => ({ ten: m.ten, dv: m.dv, so, ngoai: m.ivt == null })), nguon,
      ...len([huyHd ? 'Kế toán huỷ — không làm hoá đơn bổ sung' : coHd ? 'Đã có hoá đơn bổ sung' : 'Kế toán đã xử lý'], [true]), cho: null, ghi: ghiHd });
  }
  if (tu.length) { const ph = (p.thua || []).find((u) => u.coPhieu);
    const coThe = tu.filter((x) => x.coThe > 0).map((x) => ({ ...x, so: x.coThe }));
    out.push({ k: 'thua', ten: 'Hàng thừa', mon: tu, nguon, ...len(['Kho làm phiếu IVT', 'Kế toán ghép', 'Nhập kho IVT', 'Trả kho'], [ph, ph, ph && ph.nhap, ph && ph.tra]),
      cho: coThe.length && !ph ? { ai: `Quản lý ${p.cs}`.trim(), viec: `xem ${ds(coThe)} có phải hàng kho giao bù không (kho đang nợ món này)` }
        : !ph ? { ai: 'Kho tổng', viec: `làm thêm phiếu IVT cho ${ds(tu)}` } : !ph.nhap ? { ai: 'Kế toán', viec: `sang IVT bấm Nhập kho phiếu ${nnbCua(ph.xnb)} (phần thừa), rồi tích trên web` } : null,
      ...(ghiHd ? { ghi: ghiHd } : {}) }); }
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
    const nTay = (p.dongTay || []).length;   // rà soát 19/12: món thiếu kế toán đóng mà không có lần nhận hàng bù — không ghi "đã xử lý"
    const chu = [th ? (xu ? (nTay ? `Thiếu ${th} món lúc nhận — kế toán đóng ${nTay} món không có hàng bù` : `Thiếu ${th} món lúc nhận, đã xử lý`) : `Thiếu ${th} món${choAi}`) : '', tu ? `Thừa ${tu} món${coThe ? ' — có thể là hàng giao bù' : ''}` : '', th || tu ? '' : o.hang.chu].filter(Boolean).join(' · ');
    const k = [(th && !xu) || tu || nTay ? 'warn' : 'ok', o.hang.kieu, o.anh.kieu].reduce((a, b) => (XAU[b] > XAU[a] ? b : a), 'ok');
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

// Tiền hàng tháng — MỘT số (rà soát 23/12/2026, tệp 351; luật 16/12 "phiếu IVT làm chuẩn", trả kho theo từng phiếu):
// phải trả kho = tổng phiếu kho IVT của tháng, đúng số Trả kho / Quỹ kho / Chốt tháng đang dùng.
// M = app_gh_control.money. Hai khoản trước đây đem trừ / cộng nay chỉ là lời nhắc đối chiếu IVT, không đổi số:
//   bu    = dòng kế toán ghi "hàng giao bù" nhưng nằm trên phiếu kho có tính tiền (kho đang tính tiền món đó hai lần);
//   hd_bs = hoá đơn bổ sung kế toán ghi tay, chưa có phiếu kho nào mang số tiền đó.
// Không đọc M.payable: máy chủ cũ (trước tệp 351) còn trả số đã trừ / cộng.
export function tienThang(M) {
  if (!M) return null;
  const tong = Number(M.invoices) || 0; const bu = Number(M.bu) || 0; const bs = Number(M.hd_bs) || 0;
  const dong = (ds) => (Array.isArray(ds) ? ds : []).filter((x) => x && Number(x.amount));
  return { tong, n: Number(M.n_invoices) || 0, phaiTra: tong, bu, bs, buDs: dong(M.bu_ds), bsDs: dong(M.hd_bs_ds), nhac: bu !== 0 || bs !== 0 };
}
