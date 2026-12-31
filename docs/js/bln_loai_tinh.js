// Đối soát lương HRM — thẻ "Theo loại việc" (anh Tiến chốt 30/12/2026; bản thiết kế tai_lieu/superpowers/specs/2026-12-30-loc-theo-loai-viec-design.md).
// Hàm thuần, chạy trên trình duyệt. KHÔNG tính lại luật lương (vùng khoá 2): mỗi ngày CHƯA CHỐT ĐÃ QUA chạy đúng nhomNgay của trang ngày (cách xử lý, nút chọn,
// việc máy của xuLy), rồi chỉ chia dòng vào 8 nhóm theo loại chỗ cần chọn (cho.loai):
//   Ghép mã với HRM · Ca thiếu trên HRM · Ca thiếu / sai trên web · Giờ · Nghỉ & x2 · Phạt & phiếu · Định biên · Trả ngoài.
// Nghỉ & x2 gom dòng nghỉ / làm hộ x2 / có trừ / phạt (dòng đó vẫn nằm ở nhóm việc của nó) + ca Nghỉ hẳn Chủ chưa chọn tiền (ctx.nh — trangNgay đếm n.nh:
// ngày còn ca chưa chọn thì Cần xử lý, máy chủ chặn Chốt ngày; rà soát 31/12). Định biên theo ca × cơ sở (không theo người).
// Hộp "Cho máy sửa cả loạt" lấy đúng các dòng mà "Sửa các dòng đã chọn" (goiSuaSom — tệp 363) của ngày đó mời, chỉ ngày Cần xử lý / Sẵn sàng chốt.
import { maGon } from './bang_cong_hrm_tinh.js?v=2026.12.31.1';
import { CON_MAY, LOI_CAN, dongKhoa, nhomNgay, suaSom, trangNgay, viecNgayTt } from './bln_ngay_tinh.js?v=2026.12.31.1';
export { viecNgayTt };   // rà soát lần 5: chuyển sang bln_ngay_tinh.js (trang ngày dùng chung)

export const NHOM = [['ghep', 'Ghép mã với HRM'], ['ca_hrm', 'Ca thiếu trên HRM'], ['ca_web', 'Ca thiếu / sai trên web'], ['gio', 'Giờ'], ['nghi', 'Nghỉ & x2'],
  ['phat', 'Phạt & phiếu'], ['dinh', 'Định biên'], ['tra', 'Trả ngoài']];
// loại chỗ cần chọn (cho.loai của xuLy) → nhóm; loại khác (phạt hai lần / phạt lệch / phạt ở ca khác / HRM tự phạt, phiếu HRM web không có, máy bỏ qua,
// loại lương sai, chữ lệch lạ) → Phạt & phiếu
const THEO = { ma: 'ghep', them: 'ca_hrm', thieu_cc: 'ca_hrm', khongca: 'ca_web', nghi_cong: 'ca_web', khac_cs: 'ca_web', khac_ca: 'ca_web', bu: 'ca_web',
  gio: 'gio', thieu_ra: 'gio', tm_tien: 'tra', tm_cong: 'tra' };
export const nhomCho = (loai) => THEO[loai] || 'phat';
export const MAY_NHOM = ['ca_hrm', 'nghi', 'phat'];   // nhóm có nút "Cho máy sửa cả loạt" (chỉ Chủ)
export const MAY_TOI_DA = 60;                         // máy chủ nhận tối đa 60 việc máy một lần gửi của một ngày (app_bln_sua_som)
// dòng của ca có người nghỉ / làm hộ x2: web ghi nghỉ, hoặc dòng có khoản trừ / phạt / x2 từ Duyệt theo buổi
export const laNghiX2 = (r) => r?.kieu === 'nghi' || (r?.items || []).some((i) => ['tru', 'phat', 'x2'].includes(i.loai));
// một người = mã gọn (như thẻ Theo nhân viên); không mã thì mã số web
export const nguoiCua = (r) => maGon(r?.code) || `e${Number(r?.e) || 0}`;
// ca Nghỉ hẳn (phần tử app_cv_nghi_han_ds): người như dòng bảng; nhChua = Chủ chưa chọn tiền
export const nguoiNh = (x) => nguoiCua({ code: x?.code, e: x?.employee_id });
const nhCua = (ai) => (x) => ai == null || nguoiNh(x) === ai;
const nhChua = (x) => !!x && !x.nh_chon;
const SAN = ['can_xu_ly', 'san_sang'];
const mucOf = (tt) => { const m = tt instanceof Map ? tt : new Map((tt || []).filter(Boolean).map((x) => [x.d, x])); return (d) => m.get(d) || null; };
const cuaAi = (ai) => (z) => ai == null || z.g === ai;
const laBuGio = (v) => !!v && (v.loai === 'gio' || v.nguon === 'quen') && v.gio?.ben !== 'ca';   // bù giờ vào / ra (quên check in / check out), không phải bù cả ca


// ---- quét tháng: { ngay: [{ d, t (trangNgay), san (Cần xử lý / Sẵn sàng chốt), vi, rows, c (ngữ cảnh ngày), doc (sổ ngày đã nạp), canDoc, docLoi, dong: [Dg], db: [Db],
//      nh: [ca Nghỉ hẳn của ngày — c.nh] }] }
//      Dg = { r, x (xuLy), dong (khoá dòng như số lúc chốt), g (người), nhom: Set nhóm có chỗ cần chọn, mo: Set nhóm còn chỗ CHƯA chọn, nghi, may (có việc máy),
//             buGio: [ô tím bù giờ đang tích mà Chốt ngày máy mới bù], khoa (máy đã nhận việc — Sửa các dòng đã chọn),
//             vt (Map khoá việc của dòng → { tt, v, s, cach? } của viecNgayTt; null = chưa đọc được sổ máy của ngày), conViec (Chốt ngày máy còn việc trên HRM ở dòng này),
//             loi (sổ có việc máy LỖI của dòng mà anh phải làm — Thử lại / sửa trên HRM: cách LOI_CAN, rà soát lần 5; việc lỗi dòng nay không cần thì không tính),
//             conMay = conViec || loi (dòng chưa xong phần máy — rà soát lần 4),
//             bo (dòng sổ máy đã nhận / đã làm mà dòng nay không cần — Chốt ngày huỷ / hoàn lại; không gồm việc cũ cùng khoá khác số đã ghi ở vt 'doi'),
//             loiS (dòng sổ máy làm LỖI của dòng mà vt chưa ghi — viecNgayTt().loi, cả việc dòng nay không cần), cach (Map id dòng sổ → cách của việc lỗi — cachLoi) }
//      · Db = { ca, cs, db (định biên có nút Đồng ý) }
//      · loi (của ngày, rà soát lần 5) = [{ s, cach, z }]: việc lỗi anh phải làm của ngày (LOI_CAN) — z = dòng của việc (theo khoá dòng lúc gửi máy), null = dòng nay
//        không còn trên bảng; khung "Việc máy lỗi" ở đầu thẻ ghi mọi việc này (cả dòng không thuộc nhóm nào)
//      ctx(d) = ngữ cảnh ngày như trang (ctxNgay) · tt = mục ngày máy chủ (Map / mảng) · T = trạng thái mọi ngày (cacTrang) — thiếu thì tự tính ·
//      docs = Map ngày → app_bln_ngay_doc (ngày chưa chốt có việc máy đã gửi trước) · canDoc = ngày có việc máy mà chưa đọc sổ (docLoi = đọc lỗi)
export function quetLoai({ B = null, ctx = null, tt = [], T = null, ds = null, homNay = '', docs = null } = {}) {
  const cx = typeof ctx === 'function' ? ctx : () => ctx || {}, muc = mucOf(tt), tr = new Map((T || []).map((t) => [t.d, t])), ngay = [];
  for (const d of ds?.length ? ds : Object.keys(B?.ngay || {}).sort()) {
    const m = muc(d);
    if (m?.chot || (homNay && String(d) >= String(homNay))) continue;   // chỉ ngày chưa chốt, đã qua
    const rows = B?.ngay?.[d]?.rows || [], c = { d, ...cx(d) };
    const t = tr.get(d) || { d, ...trangNgay({ d, homNay, tt: m || {}, fileMoi: !!m?.file_moi, rows, ctx: c }) };
    const d0 = docs instanceof Map ? docs.get(d) : null, doc = d0 && !d0.loi ? d0 : null, khoa = new Set((doc?.khoa || []).map((x) => String(x.dong)));
    const canDoc = Number(m?.may?.tong) > 0 && !doc;   // ngày có việc trong sổ máy mà chưa đọc được sổ → chưa biết việc nào máy đã nhận
    const VT = canDoc ? null : viecNgayTt({ d, rows, ctx: c, may: doc ? (doc.may || []).map((s) => ({ ...s })) : [] });
    const jobs = new Map((c.V?.viec || []).map((v) => [String(v.k), v])), dem = new Map(), dong = [], db = [];
    const idZ = new Map();   // id dòng sổ của việc lỗi → dòng có việc đó (theo khoá việc / loiS — rà soát lần 6: khoá dòng trong sổ có thể trống / cũ)
    for (const b of nhomNgay(rows, c)) for (const k of b.cs) {
      if (k.db?.xl) db.push({ ca: b.ca, cs: k.cs, db: k.db });
      k.rows.forEach((r, i) => {
        const x = k.xl[i], g0 = dongKhoa(r), n = (dem.get(g0) || 0) + 1, key = n > 1 ? `${g0}#${n}` : g0; dem.set(g0, n);
        const nhom = new Set(), mo = new Set();
        for (const q of x.cho) { const kk = nhomCho(q.loai); nhom.add(kk); if (!q.xong) mo.add(kk); }
        const kh = khoa.has(key), may = x.tich.some((y) => y.bat) || x.goi.length > 0;   // kh: máy đã nhận việc (Sửa các dòng đã chọn / Cho máy sửa cả loạt)
        // từng việc của dòng (ô tím đang tích + việc anh chọn) theo sổ máy: còn việc cho Chốt ngày thì ở "Máy làm…", máy đã nhận / đã làm hết thì "Đã khớp" (rà soát 31/12 lần 3)
        const ks = [...x.tich.filter((y) => y.bat).flatMap((y) => y.ks), ...x.goi.map((v) => v.k)].map(String);
        const vt = VT ? new Map(ks.filter((k) => VT.tt.has(k)).map((k) => [k, VT.tt.get(k)])) : null;
        const bo = VT ? (VT.hoan.get(key) || []).filter((s) => !ks.includes(String(s.k))) : [];
        // việc máy lỗi của dòng mà vt chưa ghi (khoá việc nay không còn ở dòng, việc lỗi cũ đã có việc mới cùng khoá, hoàn lại lỗi) — ô Xử lý ghi riêng từng việc
        const vS = new Set(vt ? [...vt.values()].map((y) => y.s).filter(Boolean) : []), loiS = VT ? (VT.loi.get(key) || []).filter((s) => !vS.has(s)) : [];
        // việc lỗi anh phải làm (rà soát lần 5): bỏ việc lỗi dòng nay không cần (cach 'khong' — Thử lại là máy làm ngược ý anh); việc của ô tích đôi cũng tính (vt)
        const canL = (s) => LOI_CAN.has(VT?.cach.get(String(s?.id)));
        const conViec = vt ? [...vt.values()].some((y) => CON_MAY.has(y.tt)) || VT.hoan.has(key) : may, loi = !!vt && ([...vt.values()].some((y) => y.tt === 'loi' && canL(y.s)) || loiS.some(canL));
        const conK = (kk) => !vt || CON_MAY.has(vt.get(String(kk))?.tt);
        const z = { r, x, dong: key, g: nguoiCua(r), nhom, mo, nghi: laNghiX2(r), may, vt, conViec, loi, conMay: conViec || loi, bo, loiS, cach: VT?.cach || null,
          buGio: x.tich.filter((y) => y.bat && y.ks.some((kk) => laBuGio(jobs.get(String(kk))) && conK(kk))), khoa: kh };
        dong.push(z);
        for (const y of vt ? vt.values() : []) if (y.tt === 'loi' && y.s) idZ.set(String(y.s.id), z);
        for (const s0 of loiS) idZ.set(String(s0.id), z); }); }
    // việc lỗi của ngày → dòng: trước theo việc của dòng (idZ), không có thì theo khoá dòng ghi trong sổ (sổ thời Chốt tuần không có khoá dòng; dòng đổi ca / quán sau lúc
    //   gửi máy → khoá cũ) — trước chỉ theo khoá dòng: khung ghi "dòng này nay không còn trên bảng" dù dòng còn, ô Nhân viên đếm một việc hai lần (rà soát lần 6)
    const byDong = new Map(dong.map((z) => [z.dong, z]));
    const loi = VT ? [...VT.loi.values()].flat().filter((s) => LOI_CAN.has(VT.cach.get(String(s.id))))
      .map((s) => ({ s, cach: VT.cach.get(String(s.id)), z: idZ.get(String(s.id)) || byDong.get(String(s.dong)) || null })) : [];
    ngay.push({ d, t, san: SAN.includes(t.trang), vi: t.vi || '', rows, c, doc, canDoc, docLoi: !!d0?.loi, dong, db, loi,
      nh: (Array.isArray(c.nh) ? c.nh : []).filter(Boolean) });
  }
  return { ngay };
}

// phần của nhóm Nghỉ & x2: 'chon' = Anh phải chọn (dòng có chỗ cần chọn, cả chỗ đã chọn ✓) · 'may' = Máy làm sau khi Chốt ngày (không còn chỗ chưa chọn, Chốt ngày
//                         máy còn việc trên HRM ở dòng này — theo từng việc so với sổ máy, rà soát 31/12 lần 3; hoặc việc máy LỖI anh phải làm — Thử lại / sửa
//                         trên HRM: rà soát lần 4, lần 5 bỏ việc lỗi dòng nay không cần)
//                         · 'xong' = Đã khớp / không phải làm (không còn chỗ chưa chọn; không có việc máy, hoặc máy đã nhận việc sớm / đã làm hết)
const choMay = (z) => !z.x.con && z.conMay;
const hopSub = (z, sub) => (sub === 'may' ? choMay(z) : sub === 'xong' ? !z.x.con && !choMay(z) : z.x.cho.length > 0);

// ---- số trên các nút nhóm = số dòng còn chỗ chưa chọn (một dòng đếm một lần mỗi nhóm). Ghép = mã web chưa ghép (can = canGhep().can) + dòng "mã chỉ có trên HRM".
//      Nghỉ & x2 = anh phải chọn (dòng + ca Nghỉ hẳn chưa chọn tiền) + máy làm. Định biên = ca × cơ sở chưa Đồng ý (null khi lọc người).
//      gioMay = dòng quên check out / check in máy tự bù (chỉ xem). nhChua / nhTat = ca Nghỉ hẳn chưa chọn tiền / mọi ca Nghỉ hẳn (theo người đang lọc).
export function demLoai(Q, { ai = null, can = [] } = {}) {
  const o = { ghep: 0, ca_hrm: 0, ca_web: 0, gio: 0, nghi: 0, phat: 0, dinh: ai == null ? 0 : null, tra: 0, nghiSub: { chon: 0, may: 0, xong: 0 }, gioMay: 0, nhChua: 0, nhTat: 0 },
    hop = cuaAi(ai), hopNh = nhCua(ai);
  for (const N of Q?.ngay || []) {
    for (const x of N.nh || []) { if (!hopNh(x)) continue; o.nhTat += 1; if (nhChua(x)) { o.nhChua += 1; o.nghiSub.chon += 1; } }
    for (const z of N.dong) { if (!hop(z)) continue;
      for (const k of z.mo) o[k] += 1;
      if (z.nghi) { if (z.x.con > 0) o.nghiSub.chon += 1; else if (choMay(z)) o.nghiSub.may += 1; else o.nghiSub.xong += 1; }
      if (z.buGio.length) o.gioMay += 1; }
    if (ai == null) o.dinh += N.db.filter((y) => !y.db.ok).length; }
  o.ghep += (can || []).filter((c) => ai == null || nguoiCua(c) === ai).length;
  o.nghi = o.nghiSub.chon + o.nghiSub.may;
  return o;
}

// ---- danh sách của một nhóm theo ngày (chỉ ngày có dòng): [{ d, t, san, vi, canDoc, docLoi, doc (sổ máy của ngày), dong: [Dg], db: [Db], nh }]. Dòng đã chọn vẫn ở lại (✓ + Hoàn tác).
//      nh = ca Nghỉ hẳn của ngày (chỉ Nghỉ & x2 › Anh phải chọn; ca đã chọn tiền vẫn ở lại "✓ Đã chọn" + Đổi, như trang ngày).
export function dsLoai(Q, k, { ai = null, sub = 'chon' } = {}) {
  const hop = cuaAi(ai), out = [];
  for (const N of Q?.ngay || []) {
    const goc = { d: N.d, t: N.t, san: N.san, vi: N.vi, canDoc: !!N.canDoc, docLoi: !!N.docLoi, doc: N.doc || null };
    if (k === 'dinh') { if (ai == null && N.db.length) out.push({ ...goc, dong: [], db: N.db, nh: [] }); continue; }
    const dong = N.dong.filter((z) => hop(z) && (k === 'nghi' ? z.nghi && hopSub(z, sub) : z.nhom.has(k)));
    const nh = k === 'nghi' && sub === 'chon' ? (N.nh || []).filter(nhCua(ai)) : [];
    if (dong.length || nh.length) out.push({ ...goc, dong, db: [], nh });
  }
  return out;
}

// ---- dòng có ô tím bù giờ đang tích (quên check out / check in — máy tự bù khi Chốt ngày): [{ d, dg }]
export const gioMayDs = (Q, { ai = null } = {}) => (Q?.ngay || []).flatMap((N) => N.dong.filter((z) => z.buGio.length && cuaAi(ai)(z)).map((dg) => ({ d: N.d, dg })));

// ---- khung "Việc máy lỗi" ở đầu thẻ (rà soát 31/12 lần 5): việc máy lỗi anh phải làm của mọi ngày chưa chốt [{ d, s, cach, z, g }] — cả dòng không thuộc nhóm nào
//      (bù giờ, tiền ăn thông ca) và việc của dòng nay không còn trên bảng (người theo mã / mã số trong sổ máy); theo người đang lọc
export const nguoiSo = (s) => nguoiCua({ code: s?.ma, e: s?.emp });
export const loiDs = (Q, { ai = null } = {}) => (Q?.ngay || []).flatMap((N) => (N.loi || []).map((y) => ({ d: N.d, ...y, g: y.z ? y.z.g : nguoiSo(y.s) })))
  .filter((y) => ai == null || y.g === ai);

// ---- ô Nhân viên: người còn việc [{ g, ma, ten, n }], n = số việc trên các nút nhóm (Nghỉ & x2 chỉ đếm phần máy làm — phần anh chọn đã nằm ở nhóm khác —
//      và ca Nghỉ hẳn chưa chọn tiền),
//      xếp theo mã. giu = người đang lọc: vẫn giữ trong danh sách dù hết việc.
export function nguoiLoai(Q, { can = [], giu = null } = {}) {
  const m = new Map(), them = (g, ma, ten) => m.get(g) || m.set(g, { g, ma: String(ma ?? ''), ten: String(ten ?? ''), n: 0 }).get(g);
  for (const N of Q?.ngay || []) for (const z of N.dong) {
    const k = z.mo.size + (z.nghi && choMay(z) ? 1 : 0) + (z.loi && !(z.nghi && choMay(z)) ? 1 : 0);   // + việc máy lỗi anh phải làm (khung Việc máy lỗi — rà soát lần 5)
    if (k || z.g === giu) them(z.g, z.r.code, z.r.name).n += k; }
  for (const N of Q?.ngay || []) for (const y of N.loi || []) if (!y.z) them(nguoiSo(y.s), y.s.ma, y.s.ten).n += 1;   // việc lỗi của dòng nay không còn trên bảng
  for (const N of Q?.ngay || []) for (const x of N.nh || []) { const g = nguoiNh(x); if (nhChua(x) || g === giu) them(g, x.code, x.name).n += nhChua(x) ? 1 : 0; }
  for (const c of can || []) them(nguoiCua(c), c.code, c.name).n += 1;
  return [...m.values()].filter((p) => p.n > 0 || p.g === giu).sort((a, b) => a.ma.localeCompare(b.ma, 'vi', { numeric: true }) || a.g.localeCompare(b.g));
}

// ---- hộp "Cho máy sửa cả loạt" của nhóm k (Ca thiếu trên HRM · Nghỉ & x2 · Phạt & phiếu): dòng goiSuaSom của ngày Cần xử lý / Sẵn sàng chốt thuộc nhóm (+ người đang lọc).
//      Trả { ngay: [{ d, ds: [{ dong, r, viec, khoa, chu }] }], n: số dòng mời, xam: [{ d, r, ly }] (ngày chưa sẵn sàng · máy không bù · chưa đọc sổ máy), chua: số dòng
//      còn chỗ chưa chọn của ngày sẵn sàng (không liệt kê — anh chọn ở danh sách rồi mở lại hộp) }. Dòng máy đã nhận việc (khoá) không mời lại; dòng mà sổ còn việc
//      cũ cùng khoá khác nội dung (suaSom().xung — Chốt ngày rồi Mở lại ngày, anh đổi cách chọn) không mời, ghi xám có lý do (rà soát 31/12).
export const HOP_KHOA_CHON = 'Dòng khoá (máy đã nhận việc) có chỗ mới cần chọn — Chủ bấm Mở lại dòng ở trang ngày rồi chọn';
export function hopLoai(Q, k, { ai = null } = {}) {
  const hop = cuaAi(ai), o = { ngay: [], n: 0, xam: [], chua: 0 };
  if (!MAY_NHOM.includes(k)) return o;
  for (const N of Q?.ngay || []) {
    const cua = new Map(N.dong.filter((z) => hop(z) && (k === 'nghi' ? z.nghi : z.nhom.has(k))).map((z) => [z.dong, z]));
    if (!cua.size) continue;
    // dòng còn chỗ chưa chọn: máy bỏ qua (mk) / dòng khoá (nút chọn bị khoá tới khi Mở lại dòng — rà soát 31/12 lần 3) → xám có lý do; còn lại anh chọn ở danh sách
    if (N.san) for (const z of cua.values()) if (z.x.con > 0) { if (z.x.mk) o.xam.push({ d: N.d, r: z.r, ly: z.x.mk }); else if (z.khoa) o.xam.push({ d: N.d, r: z.r, ly: HOP_KHOA_CHON }); else o.chua += 1; }
    // đúng các dòng "Sửa các dòng đã chọn" của trang ngày mời (cả dòng khoá có việc mới — rà soát 31/12 lần 3); xung = sổ còn việc cũ cùng khoá, khác nội dung
    const S = suaSom({ d: N.d, rows: N.rows, ctx: N.c, doc: N.doc }), cuaMo = (y) => cua.has(y.dong);
    const moi = S.ds.filter(cuaMo), xung = S.xung.filter(cuaMo);
    const ly = !N.san ? N.vi : N.canDoc ? 'Chưa đọc được sổ máy của ngày — anh tải lại trang' : '';
    if (ly) { for (const y of [...moi, ...xung]) o.xam.push({ d: N.d, r: y.r, ly }); continue; }
    for (const y of xung) o.xam.push({ d: N.d, r: y.r, ly: y.ly });
    if (!moi.length) continue;
    o.ngay.push({ d: N.d, ds: moi }); o.n += moi.length;
  }
  return o;
}

// ---- ngày có tổng việc máy đã tích quá 60 (máy chủ không nhận) — chon = [{ d, viec }]
export const quaTai = (chon) => { const m = new Map(); for (const x of chon || []) m.set(x.d, (m.get(x.d) || 0) + (x.viec || []).length);
  return [...m].filter(([, n]) => n > MAY_TOI_DA).map(([d]) => d); };

// ---- dấu số liệu của các dòng (khoá dòng · việc máy · khoá chọn · chữ cách đã chọn + ô tím) — so lúc mở hộp với lúc gửi: khác thì dừng ngày đó
//      (người khác vừa sửa — kể cả đổi cách chọn không sinh việc máy, vd Giữ phạt HRM → Anh tự sửa trên HRM; file HRM mới). Rà soát 31/12.
const ben = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? `[${v.map(ben).join(',')}]` : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${ben(v[k])}`).join(',')}}`)
  : JSON.stringify(v ?? null));
export const soSanh = (ds) => (ds || []).map((x) => ben({ dong: String(x.dong ?? ''), viec: (x.viec || []).map(ben).sort(), khoa: [...(x.khoa || [])].map(String).sort(),
  chu: String(x.chu ?? '') })).sort().join('\n');
