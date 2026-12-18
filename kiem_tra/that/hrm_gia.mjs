// HRM giả cho buổi thử trên Mac (máy giả kiem_tra/that/may_gia.py — Chốt lương theo ngày, Task 9). Không phải mã web, không đụng HRM thật.
// Nhận file HRM đã đọc (L = docLuongHrm của "Báo cáo lương") và việc máy vừa làm (dòng sổ hrm_sua_so: id, k, loai, nguon, ma, ngay, cs mã web, tien, gc, gio),
// trả file HRM như sau khi máy sửa trên HRM thật rồi bấm Tính lại lương. Không đổi L gốc.
//   apDungViec(L, viec) → L'   việc có hoan: true = máy Hoàn lại việc đó (xoá phiếu / gỡ lịch đã thêm / thêm lại lịch đã gỡ; bù giờ không gỡ được)
//   doiGia(L, { ma, d, cs, phat }) → L'   HRM đổi số sau chốt: đặt mức HRM tự phạt của người · ngày · chi nhánh (0 = bỏ phạt)
// Luật số lấy từ file HRM thật tháng 12 (xem 19/12, 579 dòng ngày · 597 ca):
//   - ca: Thực nhận = Lương + Phụ cấp ca − các khoản Phạt; Lương = giờ × mức lương tính công;
//     giờ = phần giờ vào → ra nằm trong khung ca ("06:45 - 12:30"), làm tròn 2 số lẻ; ca quản lý tính giờ thật vào → ra (546/566 ca khớp).
//   - ngày (ngayTien): phạt = phạt các ca + mức tự phạt ca có lịch không chấm công (phatQuen); cộng / trừ = tổng phiếu;
//     Thực nhận = lương + phụ cấp + cộng − trừ − phạt. HRM không có dòng ca cho ca có lịch mà không chấm công (chỉ có phạt ngày).
import { HRM_CS, maGon } from '../../docs/js/bang_cong_hrm_tinh.js';
import { maSo, PHAT_HRM_CA, timMaSo } from '../../docs/js/hrm_tuan_tinh.js';

const tenCs = (cs) => HRM_CS[cs] || String(cs ?? '').trim();   // mã web (LHP…) hoặc tên chi nhánh HRM
const khoa = (ma, d, cs) => `${maGon(ma)}|${d}|${tenCs(cs).toLowerCase()}`;
const thuong = (t) => String(t ?? '').trim().toLowerCase();
const phut = (t) => { const m = String(t ?? '').match(/^\s*(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const TRUONG = ['gio', 'luong', 'pc', 'cong', 'phat', 'tru', 'thuc'];   // cùng thứ tự docLuongHrm
const tron = (x) => Math.round(x * 100) / 100;

// Giờ tính lương HRM của một ca theo giờ vào / ra (luật ở đầu tệp). Thiếu giờ → 0.
function gioHrm({ vao, ra, tg = '', tenCa = '' }) {
  const v = phut(vao); let r = phut(ra);
  if (v == null || r == null) return 0;
  if (r < v) r += 1440;   // ra sau nửa đêm
  let a = v, b = r;
  const m = String(tg ?? '').match(/^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (m && !/quản lý/i.test(String(tenCa ?? '').normalize('NFC'))) {
    const s = Number(m[1]) * 60 + Number(m[2]); let e = Number(m[3]) * 60 + Number(m[4]);
    if (e <= s) e += 1440;
    a = Math.max(v, s); b = Math.min(r, e);
  }
  return tron(Math.max(0, b - a) / 60);
}
// cộng dồn vào số ngày — tạo dòng khi chưa có, bỏ dòng về 0 hết (docLuongHrm chỉ giữ dòng có số)
function themNgay(A, k, o) {
  A.ngayTien ||= {};
  const x = A.ngayTien[k] || Object.fromEntries(TRUONG.map((t) => [t, 0]));
  for (const [t, v] of Object.entries(o)) x[t] = tron((Number(x[t]) || 0) + v);
  if (Object.values(x).some((v) => v)) A.ngayTien[k] = x; else delete A.ngayTien[k];
}
// đặt mức HRM tự phạt (ca có lịch không chấm công) của người · ngày · chi nhánh; số ngày theo
function datPhat(A, k, tien) {
  A.phatQuen ||= {};
  const cu = Number(A.phatQuen[k]) || 0, moi = Math.max(0, Number(tien) || 0);
  if (moi > 0) A.phatQuen[k] = moi; else delete A.phatQuen[k];
  if (moi !== cu) themNgay(A, k, { phat: moi - cu, thuc: cu - moi });
}
// phiếu như HRM ghi sau khi máy nạp file phiếu (fileMay): ghi chú "<gc> · M<id>", phạm vi = tên chi nhánh HRM
function themPhieu(A, s) {
  const tru = s.loai === 'tru', tien = Number(s.tien) || 0, d = s.d || s.ngay;
  A.phieu.push({ ma: maGon(s.ma), maGoc: String(s.ma ?? '').trim(), tru, ngay: d, tien, cs: tenCs(s.cs), loai: tru ? 'Phiếu trừ tiền khác' : 'Phiếu cộng tiền khác',
    ten: '', ghi: `${s.gc || ''} · ${maSo(s.id)}`.trim(), nv: A.nv?.[maGon(s.ma)]?.ten || s.ten || '' });
  themNgay(A, khoa(s.ma, d, s.cs), tru ? { tru: tien, thuc: -tien } : { cong: tien, thuc: tien });
}
function boPhieu(A, s) {
  const i = A.phieu.findIndex((x) => timMaSo(x.ghi) === Number(s.id));
  if (i < 0) return;
  const [x] = A.phieu.splice(i, 1);
  themNgay(A, khoa(x.ma, x.ngay, x.cs), x.tru ? { tru: -x.tien, thuc: x.tien } : { cong: -x.tien, thuc: -x.tien });
}
// bù giờ (nguồn quen): điền giờ còn thiếu vào đúng ca HRM (người · ngày · chi nhánh · tên ca), tính lại giờ + lương; phạt quên chấm 20.000 giữ nguyên
function buGio(A, s) {
  const g = s.gio || {}, ben = g.ben === 'vao' ? 'vao' : 'ra', d = s.d || s.ngay, gio = String(g.gio ?? '').trim().slice(0, 5);
  const h = (A.ca || []).find((x) => x.ma === maGon(s.ma) && x.d === d && thuong(x.cs) === tenCs(s.cs).toLowerCase() && thuong(x.tenCa) === thuong(g.ca_hrm));
  if (!h || phut(gio) == null) return;
  const cuG = Number(h.gio) || 0, cuL = Number(h.luong) || 0;
  h[ben] = gio;
  h.gio = gioHrm(h);
  if (Number(h.muc) > 0) h.luong = Math.round(h.gio * h.muc);
  h.thuc = (Number(h.luong) || 0) + (Number(h.pc) || 0) - (Number(h.phat) || 0);
  themNgay(A, khoa(s.ma, d, s.cs), { gio: h.gio - cuG, luong: (Number(h.luong) || 0) - cuL, thuc: (Number(h.luong) || 0) - cuL });
}

export function apDungViec(L, viec = []) {
  const A = structuredClone(L);
  A.phieu ||= [];
  for (const s of viec || []) {
    const k = khoa(s.ma, s.d || s.ngay, s.cs), cu = Number(A.phatQuen?.[k]) || 0, hoan = !!s.hoan;
    if (s.loai === 'cong' || s.loai === 'tru') { if (hoan) boPhieu(A, s); else themPhieu(A, s); }
    else if (s.loai === 'lich' && (s.nguon === 'go' || s.nguon === 'gq')) { const t = Number(s.tien) || PHAT_HRM_CA; datPhat(A, k, hoan ? cu + t : cu - t); }   // gỡ lịch: bỏ phạt của việc (gq: cả quỹ phạt)
    else if (s.loai === 'lich') datPhat(A, k, hoan ? cu - PHAT_HRM_CA : cu + PHAT_HRM_CA);   // thêm lịch ca bỏ: HRM tự phạt một ca
    else if (s.loai === 'gio' && !hoan) buGio(A, s);
  }
  return A;
}

export function doiGia(L, { ma, d, cs, phat } = {}) {
  const A = structuredClone(L);
  datPhat(A, khoa(ma, d, cs), phat);
  return A;
}
