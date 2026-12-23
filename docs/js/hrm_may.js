// Máy sửa HRM cho tuần đã Chốt tuần — đối soát HRM tuần phần 3 (anh Tiến chốt 15/12/2026 23:49).
// Chạy trong thẻ Milano đang đăng nhập: tiện ích "Milano — Lấy số liệu HRM" (cong_cu/hrm_chrome) gọi qua milano_page.js như hrm_nap.js,
// nên đổi cách tính không phải cài lại tiện ích. Chốt tháng › Đối soát lương HRM (bang_luong_ngay.js + bln_may.js, 16/12 tối) dùng napTuan để hiện thanh tuần + dòng con "Máy sửa HRM".
// Chốt lương theo ngày (phần việc 7, 19/12): máy chỉ nhận việc của NGÀY ĐÃ CHỐT (máy chủ giao — app_hrm_may_viec), file HRM xét đủ mới theo
// từng ngày (fileCuNgay), bỏ tự lập theo tuần (Chốt ngày đã là Đồng ý); tiền ăn thông ca khác cơ sở chỉ ở ngày chốt bằng nút (ngay_nut);
// việc khoản ngoài ca (kh, Cuối tháng) so với khoản đang có trên web; layLai = tháng cần lấy lại file vì anh bấm Kiểm tra;
// thayMay xong thì so lại các ngày đã chốt của tháng (kiemThang ở bln_kiem.js) — ghi lịch sử, báo đỏ.
//   napTuan(tu, { tcNgay }) → { viec, bo, khop, chuaFile, daChot, ngay, tien }: việc máy làm của tuần (viecTuan), số liệu nạp như Bảng lương theo ngày.
//                            16/12: ngay[d] = dòng bảng lương ngày (khung Máy sửa trên HRM vẽ bảng theo ngày) · tien[tháng] = số HRM theo ngày (L.ngayTien)
//                            · mỗi việc có truoc = số HRM người · ngày · chi nhánh lúc tính (anhHrm) — Đồng ý gửi kèm để sổ giữ lịch sử trước → sau (tệp 314).
//   viecMay({ soLai, may }) → việc cho máy một lượt (tuần sớm nhất còn việc): { tu, lich, gio, phieu, xoaPhieu, thang, bao, layLai }.
//                            gio (17/12, tệp 316) = bù giờ quên chấm công: { id, cs (tên chi nhánh HRM), ngay, ma, ten, ben ('ra' | 'vao'), gio (giờ điền), cu (giờ HRM đang có), caHrm, maSo }.
//                            Bù cả ca thiếu chấm công (22/12, tệp 339): { id, cs, ngay, ma, ten, ben: 'ca', vao, ra, phat (anh chọn phạt quên 40.000đ), caHrm, tg, maSo } —
//                            chỉ đưa khi tiện ích gửi ca = true (0.6.0); tiện ích cũ: không đưa, bao nói cần cài lại tiện ích.
//                            Phần 4 (tệp 317): lich[i].lam = true việc mới / false Hoàn lại (Hoàn lại việc gỡ lịch = THÊM lại, việc thêm lịch = gỡ);
//                            golich = gỡ mọi lịch của người ở chi nhánh ngày đó (đổi quán): { id, them, lam, cs, tu, ngay, ma, ten, hang } — việc mới hang = null
//                            (tiện ích tự đọc các hàng ca), Hoàn lại them = true + hang = các hàng máy đã gỡ (sổ cột go). go = true: tiện ích 0.4.0 biết gỡ lịch;
//                            thiếu (tiện ích cũ) → không đưa việc gỡ lịch, bao nói cần cài lại tiện ích (Ruling R4).
//                            may = mã máy của tiện ích: chỉ một máy giữ lượt (máy khác đang giữ → không việc, bao nói rõ; máy im 30 phút thì máy khác nhận).
//                            Chỉ làm việc của ngày khi file HRM của tháng đã Tính lại lương + lấy SAU khi hết ngày (fileCuNgay; trước 19/12: theo tuần — rà soát I2).
//                            phieu = mỗi (cộng / trừ × chi nhánh) một nhóm kèm dòng sổ (dong), CHƯA dựng file: HRM bắt buộc Email NV (thử thật 16/12)
//                            mà file lương HRM không có email → tiện ích đọc Danh sách nhân viên HRM rồi gọi filePhieuMay({ dong, nv }) → { base64, n, ids }.
//                            Việc chờ mà số liệu đã đổi: không làm (anh xem ở trang ngày). soLai: tiện ích cũ hỏi lại sau lượt — nay không làm gì thêm.
//   batMay({ id, may })    → máy bắt đầu thêm lịch: đếm lần thử (lần sau thấy "có sẵn" = máy đã thêm ở lần trước); 0 = việc không còn chờ (Chủ vừa huỷ) → bỏ qua.
//   ketMay / nkMay         → máy báo kết quả từng việc / ghi nhật ký.  choTinhLai(month) → { duoc, vi }.  thayMay(month) → { thay, kiem } sau khi lấy file mới.
// KHÔNG tính lại luật x2 / trừ / phạt (vùng khoá 2): chỉ đọc phieuHrm / phieuTrangThai / bangLuongNgay qua viecTuan.
import { HRM_CS, phieuHrm, phieuTrangThai } from './bang_cong_hrm_tinh.js?v=2026.12.23.19';
import { bangLuongNgay, tepSo, thongCaChotHrm } from './bang_luong_ngay_tinh.js?v=2026.12.23.19';
import { apDungGhep } from './bln_cuoi.js?v=2026.12.23.19';
import { xlsx } from './excel.js?v=2026.12.23.19';
import { kiemThang } from './bln_kiem.js?v=2026.12.23.19';
import { anhHrm, banViec, catLuot, cungViec, fileCuNgay, fileMay, ganEmail, hangCa, laGo, MAX_VIEC, maSo, ngayTuan, soThay, thangCua, thayTren, viecTuan, viecVoiB } from './hrm_tuan_tinh.js?v=2026.12.23.19';
import { rpc } from './sb.js?v=2026.12.23.19';

const ml = (m) => `${m.slice(5)}/${m.slice(0, 4)}`, dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
const thangOk = (m) => { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(m || ''))) throw Error('Tháng không hợp lệ.'); };
export const LOAI_PHIEU = { cong: 'Phiếu cộng tiền khác', tru: 'Phiếu trừ tiền khác' };   // loại phiếu chọn ở khung "Thêm từ Excel" của HRM

// Số liệu một tháng — nạp như trang Bảng lương theo ngày (pages/bang_luong_ngay.js) nhưng KHÔNG bỏ qua lỗi từng phần:
// máy không được đoán khi thiếu số (lệnh nào lỗi → ném lỗi, lượt máy không làm gì). Nhớ theo tháng tới khi quenNho().
const NHO = new Map();
export const quenNho = () => NHO.clear();
export function napThang(month) {
  if (!NHO.has(month)) {
    const p = (async () => {
      const [D, X, H, KT, F, W0, G] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_bc_hrm', { p_month: month }), rpc('app_ca_helpers'),
        rpc('app_bc_hrm_khoan', { p_month: month }), rpc('app_bc_hrm_file', { p_month: month }), rpc('app_bc_luong_ngay', { p_month: month }), rpc('app_bc_ma_ghep')]);
      const W = Array.isArray(W0) ? W0 : [], khoan = Array.isArray(KT) ? KT : [];
      apDungGhep(W, D, Array.isArray(G) ? G : []);   // mã thử việc đã ghép với mã HRM
      const ngoai = [...(H?.outside || []), ...(H?.outside_hidden || [])].map((x) => Number(x.id));
      const L = F?.luong?.data || null, duyet = (X?.xong || []).filter((k) => /^bl[ntcdhv]:/.test(String(k)));
      let P = phieuHrm(D, { ...(X || {}), ngoai, khoan });
      const bang = () => bangLuongNgay({ W, L, D, P, T: phieuTrangThai(P, L).T, thang: month, duyet, thuKhac: {}, tep: tepSo(F?.luong?.at) });
      let B = bang();
      const tc0 = X?.thong_ca || [], tc = thongCaChotHrm(B, W, tc0);
      if (tc !== tc0) { P = phieuHrm(D, { ...(X || {}), thong_ca: tc, ngoai, khoan }); B = bang(); }
      const { T, hrmLe } = phieuTrangThai(P, L);   // không truyền tu (hrm_tuan_tinh.js: T phải tính không có tu)
      return { month, L, P, T, hrmLe, B, daChot: !!(D?.khoa?.qua_han && !D?.khoa?.mo), at: F?.luong?.at || null, khoan };   // at, khoan: phần việc 7 (Kiểm tra, việc kh)
    })();
    NHO.set(month, p); p.catch(() => NHO.delete(month));
  }
  return NHO.get(month);
}

// Việc máy làm của tuần `tu` (thứ Hai). Tuần vắt hai tháng: tính từng tháng rồi gộp. Tháng đã Chốt tháng: việc chuyển sang bỏ qua.
// tcNgay = Set ngày được lập phiếu tiền ăn thông ca khác cơ sở (ngày chốt bằng nút — app_hrm_may_viec.ngay_nut); không truyền = không có việc thông ca.
export async function napTuan(tu, { tcNgay = null } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(tu || ''))) throw Error('Tuần không hợp lệ.');
  const o = { viec: [], bo: [], khop: [], chuaFile: [], daChot: [], ngay: {}, tien: {} };
  for (const x of await Promise.all(thangCua(tu).map(napThang))) {
    const r = viecTuan({ P: x.P, T: x.T, hrmLe: x.hrmLe, L: x.L, B: x.B, tu, tcNgay });
    if (!x.L) o.chuaFile.push(x.month);
    o.tien[x.month] = x.L?.ngayTien || null;
    for (const d of ngayTuan(tu)) if (d.slice(0, 7) === x.month) o.ngay[d] = x.B?.ngay?.[d]?.rows || [];
    r.viec = r.viec.map((v) => ({ ...v, truoc: anhHrm(x.L?.ngayTien, v) }));
    if (x.daChot) {
      o.daChot.push(x.month);
      o.bo.push(...r.viec.map(({ k, nguon, e, ma, ten, d, ca, cs }) => ({ k: String(k).replace(/^bu:/, 'tru:'), nguon, e, ma, ten, d, ca, cs, vi: `Tháng ${ml(x.month)} đã Chốt tháng — máy không sửa` })));
    } else o.viec.push(...r.viec);
    o.bo.push(...r.bo); o.khop.push(...r.khop);
  }
  return o;
}

const soD = (s) => ({ ...s, d: s.ngay });   // dòng sổ (ngày ở cột ngay) → dạng việc cho soVoiSo / fileMay / cungViec
const nhomTu = (L) => { const m = new Map(); for (const s of L || []) (m.get(s.tu) || m.set(s.tu, []).get(s.tu)).push(s); return m; };

// Ngày có việc mà file HRM chưa đủ mới cho ngày đó (fileCuNgay) → câu báo.
const choFile = (ds, n) => `Ngày ${ds.map(dm).join(', ')}: chờ file HRM được Tính lại lương sau ngày (máy tự lấy lúc 08:30 — tháng trước chỉ tới ngày 5) — ${n} việc máy chưa làm.`;
// việc khoản ngoài ca (kh:<khoản>, Cuối tháng): còn đúng khoản trên web (người, ngày, quán, cộng / trừ, số tiền) — K = app_bc_hrm_khoan của tháng
const laKh = (s) => String(s?.k ?? '').startsWith('kh:');
const khDung = (s, K) => { const x = (K || []).find((z) => Number(z.id) === Number(String(s.k).split(':')[1]));
  return !!x && Number(x.e) === Number(s.emp) && x.d === s.ngay && x.cs === s.cs && Number(x.tien) === Number(s.tien) && (x.cong ? 'cong' : 'tru') === s.loai; };

// file phiếu (xlsx) → chuỗi base64 cho tiện ích nạp bằng "Thêm từ Excel"
const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
// Nhóm phiếu của lượt: mỗi (cộng / trừ × chi nhánh) một file; dong = dòng sổ của file (chỉ cột file cần), cùng thứ tự ids.
const nhomPhieu = (rows) => fileMay(rows).map((f) => ({ loai: f.loai, trang: f.loai === 'cong' ? 'plus' : 'minus', loaiPhieu: LOAI_PHIEU[f.loai], cs: HRM_CS[f.cs] || f.cs, ten: f.ten, n: f.n, ids: f.ids,
  dong: f.ids.map((id) => { const r = rows.find((x) => Number(x.id) === id); return { id, loai: r.loai, cs: r.cs, ma: r.ma, ten: r.ten || '', d: r.d, tien: Number(r.tien), gc: r.gc || '' }; }) }));
// Dựng file một nhóm khi tiện ích đã đọc Danh sách nhân viên HRM: nv = { mã: { ma, email, ten } }. Mã nào chưa có email hợp lệ → không dựng.
export async function filePhieuMay({ dong = [], nv = {} } = {}) {
  const g = ganEmail(dong, nv);
  if (!g.dong.length) throw Error('Không có dòng phiếu nào.');
  if (g.thieu.length) throw Error(`Danh sách nhân viên HRM không có email của mã ${g.thieu.join(', ')} (HRM bắt buộc Email NV) — máy không lập file phiếu này.`);
  const F = fileMay(g.dong);
  if (F.length !== 1) throw Error('Dòng phiếu không cùng một file (cộng / trừ × chi nhánh) — máy không lập.');
  const X = await xlsx(), f = F[0], wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(f.bang), f.sheet);
  return { base64: b64(X.write(wb, { type: 'array', bookType: 'xlsx' })), n: f.n, ids: f.ids, ten: f.ten };
}
// lam = việc mới (true) / Hoàn lại (false) — tiện ích chỉ đếm lần thử (batMay) cho việc mới; them = thêm (true) / gỡ (false) người khỏi ô lịch
const lichJ = (s, them, lam) => { const h = hangCa(s.ca); return { id: Number(s.id), them, lam, cs: HRM_CS[s.cs] || s.cs, tu: s.tu, ngay: s.ngay, ca: h?.ten || '', caGio: h?.gio || '', ma: s.ma, ten: s.ten || '' }; };
const laGq = (s) => String(s?.k ?? '').startsWith('gq:');
const goJ = (s, lam) => ({ id: Number(s.id), them: !lam, lam, cs: HRM_CS[s.cs] || s.cs, tu: s.tu, ngay: s.ngay, ma: s.ma, ten: s.ten || '', hang: lam ? null : (Array.isArray(s.go) ? s.go : []) });
const laCa = (s) => s?.loai === 'gio' && s?.gio?.ben === 'ca';   // việc bù cả ca (tệp 339)
const gioJ = (s) => (laCa(s)
  ? { id: Number(s.id), cs: HRM_CS[s.cs] || s.cs, ngay: s.ngay, ma: s.ma, ten: s.ten || '', ben: 'ca', vao: s.gio.vao || '', ra: s.gio.ra || '', phat: s.gio.phat === true, caHrm: s.gio.ca_hrm || '', tg: s.gio.tg || '', maSo: maSo(s.id) }
  : { id: Number(s.id), cs: HRM_CS[s.cs] || s.cs, ngay: s.ngay, ma: s.ma, ten: s.ten || '', ben: s.gio?.ben || '', gio: s.gio?.gio || '', cu: s.gio?.cu || '', caHrm: s.gio?.ca_hrm || '', maSo: maSo(s.id) });

export async function viecMay({ soLai = false, may = '', go = false, ca = false } = {}) {   // eslint-disable-line no-unused-vars -- soLai: tiện ích cũ còn gửi
  quenNho();
  const bao = [], V = await rpc('app_hrm_may_viec', { p_may: String(may ?? '') });
  const rong = (b, layLai = []) => ({ tu: null, lich: [], golich: [], gio: [], phieu: [], xoaPhieu: [], thang: [], bao: b, layLai });
  if (V?.ban) return rong([V.ban]);   // máy khác đang giữ lượt sửa HRM
  const nk = V?.nk_thang || {}, tcNgay = new Set(Array.isArray(V?.ngay_nut) ? V.ngay_nut : []), layLai = Array.isArray(V?.lay_lai) ? V.lay_lai : [];
  const lamT = nhomTu(V?.lam), xoaT = nhomTu(V?.xoa);
  for (const tu of [...new Set([...lamT.keys(), ...xoaT.keys()])].sort()) {
    let lam = (lamT.get(tu) || []).map(soD), xoa = (xoaT.get(tu) || []).map(soD);
    if (!go) { const n = [...lam, ...xoa].filter(laGo).length;   // tiện ích cũ (trước 0.4.0) không biết gỡ lịch: không đưa, nói rõ
      if (n) { bao.push(`Tuần ${dm(tu)}: ${n} việc gỡ lịch cần tiện ích HRM bản 0.4.0 — cài lại tiện ích trên máy ở quán, máy chưa làm.`); lam = lam.filter((s) => !laGo(s)); xoa = xoa.filter((s) => !laGo(s)); } }
    if (!ca) { const n = lam.filter(laCa).length;   // tiện ích cũ (trước 0.6.0) không biết bù cả ca: không đưa, nói rõ (việc vẫn chờ)
      if (n) { bao.push(`Tuần ${dm(tu)}: ${n} việc bù cả ca cần tiện ích HRM bản 0.6.0 — cài lại tiện ích trên máy ở quán, máy chưa làm.`); lam = lam.filter((s) => !laCa(s)); } }
    if (lam.length + xoa.length > MAX_VIEC) { const c = catLuot(lam, xoa); lam = c.lam; xoa = c.xoa;
      bao.push(`Tuần ${dm(tu)}: ${c.lam.length + c.xoa.length + c.con} việc — lượt này máy làm ${MAX_VIEC} việc, còn ${c.con} việc lượt sau.`); }
    // khoản ngoài ca (kh, Cuối tháng): không theo file HRM / viecTuan — so với khoản đang có trên web ở dưới
    const kh = lam.filter(laKh); lam = lam.filter((s) => !laKh(s));
    let dung = [];
    // file HRM chưa đủ mới cho ngày của việc (chưa Tính lại lương sau khi hết ngày) → việc ngày đó chờ; xoá phiếu / gỡ lịch Chủ đã Hoàn lại không theo file: vẫn làm
    const cuN = [...new Set(lam.map((s) => String(s.ngay)))].filter((d) => fileCuNgay(nk, d, [d.slice(0, 7)]).length).sort();
    if (cuN.length) { bao.push(choFile(cuN, lam.filter((s) => cuN.includes(String(s.ngay))).length)); lam = lam.filter((s) => !cuN.includes(String(s.ngay))); }
    if (lam.length) {   // trước khi làm: tính lại tuần — việc chờ không còn đúng số thì không làm (giữ chờ, anh xem ở trang ngày)
      // việc còn đúng = việc máy tự tính + "Máy gỡ lịch" anh chọn ở kiểu B (phần việc 7 — viecTuan không tự lập, kiểu B còn nguyên cùng tiền quỹ phạt thì làm)
      const N = await napTuan(tu, { tcNgay }), thieu = new Set(N.chuaFile), cho = lam.filter((s) => thieu.has(String(s.ngay).slice(0, 7))), con = viecVoiB(N, lam);
      dung = lam.filter((s) => !thieu.has(String(s.ngay).slice(0, 7)) && con.some((v) => v.k === s.k && cungViec(v, s)));
      if (cho.length) bao.push(`Tuần ${dm(tu)}: ${cho.length} việc chờ file HRM tháng ${[...thieu].map(ml).join(', ')} — máy chưa làm.`);
      const doi = lam.length - cho.length - dung.length;
      if (doi) bao.push(`Tuần ${dm(tu)}: ${doi} việc số liệu đã đổi sau khi chốt ngày — máy không làm, anh xem ở trang ngày.`);
      // gỡ lịch ca nhờ quản lý tìm chỉ làm khi phiếu trừ đi cùng đã có trên HRM (rà soát cuối I1): phiếu trừ còn là việc (chưa lập / file chưa thấy) → giữ gỡ lịch tới lượt sau
      const truChua = new Set(N.viec.filter((v) => v.loai === 'tru').map((v) => v.k)), choTru = dung.filter((s) => laGo(s) && truChua.has(banViec(s.k)));
      if (choTru.length) { dung = dung.filter((s) => !choTru.includes(s)); bao.push(`Tuần ${dm(tu)}: ${choTru.length} việc gỡ lịch nhờ quản lý tìm chờ phiếu trừ có trên HRM — máy gỡ ở lượt sau.`); }
    }
    if (kh.length) {
      let sai = 0;
      for (const m of [...new Set(kh.map((s) => String(s.ngay).slice(0, 7)))].sort()) {
        const K = (await napThang(m)).khoan;
        for (const s of kh.filter((x) => String(x.ngay).slice(0, 7) === m)) if (khDung(s, K)) dung.push(s); else sai += 1;
      }
      if (sai) bao.push(`${sai} khoản ngoài ca đã sửa / xoá trên web sau khi đẩy lên HRM — máy không làm, anh xem ở thẻ Cuối tháng.`);
    }
    if (!dung.length && !xoa.length) continue;
    // thêm lịch ca bỏ (phần 3): việc mới thêm, Hoàn lại gỡ · gỡ lịch (phần 4): việc mới gỡ, Hoàn lại thêm lại
    const lich = [...xoa.filter((s) => s.loai === 'lich' && !laGq(s)).map((s) => lichJ(s, laGo(s), false)), ...dung.filter((s) => s.loai === 'lich' && !laGq(s)).map((s) => lichJ(s, !laGo(s), true))];
    const golich = [...xoa.filter(laGq).map((s) => goJ(s, false)), ...dung.filter(laGq).map((s) => goJ(s, true))];
    const xoaPhieu = xoa.filter((s) => s.loai === 'cong' || s.loai === 'tru').map((s) => ({ id: Number(s.id), trang: s.loai === 'cong' ? 'plus' : 'minus', maSo: maSo(s.id), ngay: s.ngay, ma: s.ma, cs: HRM_CS[s.cs] || s.cs }));
    const phieu = nhomPhieu(dung.filter((s) => s.loai === 'cong' || s.loai === 'tru')), gio = dung.filter((s) => s.loai === 'gio').map(gioJ);
    return { tu, lich, golich, gio, phieu, xoaPhieu, thang: [...new Set([...dung, ...xoa].map((s) => String(s.ngay).slice(0, 7)))].sort(), bao, layLai };
  }
  return rong(bao, layLai);
}

// hang (phần 4, tệp 317): các hàng ca máy đã gỡ của việc gỡ mọi lịch ở quán [{ ca, caGio }] — sổ giữ để Hoàn lại thêm lại đúng hàng
export const ketMay = ({ id, ok, loi = null, may = '', hang = null } = {}) => rpc('app_hrm_may_ket', { p_id: Number(id), p_ok: !!ok, p_loi: loi == null ? null : String(loi), p_may: String(may ?? ''),
  ...(Array.isArray(hang) ? { p_hang: hang.slice(0, 20).map((h) => ({ ca: String(h?.ca ?? '').slice(0, 100), caGio: String(h?.caGio ?? '').slice(0, 30) })) } : {}) });
export const batMay = async ({ id, may = '' } = {}) => Number(await rpc('app_hrm_may_bat', { p_id: Number(id), p_may: String(may ?? '') })) || 0;
export const nkMay = ({ loai, thang = null, tu = null, ghi = '' } = {}) => rpc('app_hrm_may_nk', { p_loai: loai, p_thang: thang, p_tu: tu, p_ghi: String(ghi ?? '') });

// Máy chỉ bấm "Tính lại lương" khi tháng chưa Chốt tháng trên web (phần "HRM chưa Gửi phiếu lương" tiện ích tự kiểm trên trang HRM).
export async function choTinhLai(month) {
  thangOk(month);
  const kt = (await rpc('app_bang_cong', { p_month: month }))?.khoa;
  return kt?.qua_han && !kt?.mo ? { duoc: false, vi: `Tháng ${ml(month)} đã Chốt tháng trên web — máy không bấm Tính lại lương.` } : { duoc: true, vi: '' };
}

// Sau khi lấy file HRM mới của tháng: việc "đã làm" / "lỗi" / "chờ" thấy trên HRM (phiếu mang mã sổ; lịch thêm mà HRM đã tự phạt) → "đã thấy trên HRM".
// "chờ" mà HRM đã có = máy làm rồi báo web hỏng (lịch: chỉ khi máy đã thử thêm — thayTren).
// Phần việc 7 (19/12): xong phần trên thì so lại các ngày đã chốt của tháng với file vừa lấy (kiemThang) — ghi lịch sử, báo Chủ khi HRM đổi sau chốt.
// Lỗi phần so lại không làm hỏng phần "đã thấy": ghi nhật ký máy, trả kiem.loi.
export async function thayMay(month) {
  thangOk(month); quenNho();
  const [S, F] = await Promise.all([rpc('app_hrm_so_thang', { p_month: month }), rpc('app_bc_hrm_file', { p_month: month })]);
  const L = F?.luong?.data || null, so = soThay(S?.so).map(soD);
  let thay = 0;
  if (L && so.some((s) => ['da_lam', 'loi', 'cho'].includes(s.trang))) {
    const tus = [...new Set(so.filter((s) => s.loai === 'lich' && !laGo(s)).map((s) => s.tu))];   // gỡ lịch (phần 4) so số phạt trong file, không cần tính lại tuần
    const khop = (await Promise.all(tus.map((tu) => napTuan(tu)))).flatMap((N) => N.khop);
    const ids = thayTren(L, so, khop);
    thay = ids.length ? Number(await rpc('app_hrm_may_thay', { p_ids: ids })) || 0 : 0;
  }
  let kiem;
  try { kiem = await kiemThang(month, { rpc, napThang }); }
  catch (e) { kiem = { loi: e.message || String(e) }; await nkMay({ loai: 'loi', thang: month, ghi: `So lại ngày đã chốt tháng ${ml(month)}: ${kiem.loi}` }).catch(() => {}); }
  return { thay, kiem };
}
