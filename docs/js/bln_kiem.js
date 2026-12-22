// Chốt lương theo ngày (anh Tiến chốt 18/12/2026; phần việc 7, 19/12) — Kiểm tra sau khi máy lấy file HRM mới của một tháng:
// so số HRM bây giờ của từng ngày ĐANG CHỐT với số lúc chốt (soSauChot / trangSau / doiSo / kiemTom ở bln_sau_tinh.js) rồi ghi kết quả MỘT lần
// (app_bln_kiem_ghi — máy chủ bỏ qua ngày đã ghi file này, thêm lịch sử từng dòng đổi, báo mọi Chủ khi có dòng đỏ mới).
// Chỉ chạy sau khi lấy file (thayMay ở hrm_may.js gọi), KHÔNG chạy lúc mở trang. Không tính lại luật (vùng khoá 2): số HRM từng dòng lấy từ
// bangLuongNgay của tháng (napThang) qua soChot — cùng khoá dòng với lúc chốt.
// deps = { rpc, napThang } do người gọi truyền (tệp này không nạp sb.js / hrm_may.js để chạy được bằng node khi thử).
import { soChot } from './bln_ngay_tinh.js?v=2026.12.22.12';
import { doiSo, kiemTom, soSauChot, trangSau } from './bln_sau_tinh.js?v=2026.12.22.12';

const C0 = (d) => ({ d, duyet: new Set(), boTich: new Set(), viec: [], bo: [], khop: [] });

// Trả { ngay: số ngày máy chủ đã ghi, do: tổng dòng đỏ }. Giờ Kiểm tra = muộn hơn giữa giờ file đang lưu và lần máy lấy file cuối của tháng
// (HRM không đổi thì web không lưu lại file — lần lấy đó vẫn là một lần Kiểm tra, để yêu cầu Kiểm tra của anh được xoá).
// Ngày đang chốt mà chưa có số lúc chốt (phòng hờ — chốt bằng nút luôn có số) thì bỏ qua — không có gì để so.
export async function kiemThang(month, { rpc, napThang } = {}) {
  if (typeof rpc !== 'function' || typeof napThang !== 'function') throw Error('kiemThang cần rpc và napThang.');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month || ''))) throw Error('Tháng không hợp lệ.');
  const T = await rpc('app_bln_thang', { p_month: month });
  const ngays = (T?.ngay || []).filter((x) => x?.chot && String(x.d || '').slice(0, 7) === month).map((x) => x.d);
  if (!ngays.length) return { ngay: 0, do: 0 };
  const N = await napThang(month);
  if (!N?.L || !N?.B) return { ngay: 0, do: 0 };   // chưa có file HRM của tháng
  const fileAt = [String(N.at || ''), String(T?.nk_thang?.[month]?.lay || '')].filter(Boolean).sort().pop() || null;
  if (!fileAt) return { ngay: 0, do: 0 };
  const ket = []; let doN = 0;
  for (const d of ngays) {
    const X = await rpc('app_bln_ngay_doc', { p_ngay: d }), so = X?.so || [], ls = X?.ls || [], may = X?.may || [];
    if (!so.length) continue;
    const list = soSauChot({ so, nay: soChot(N.B.ngay?.[d]?.rows || [], C0(d)), may }), dn = list.filter((x) => x.trang === 'doi').length;
    doN += dn;
    ket.push({ d, trang: trangSau(list, may), do_n: dn, dong: doiSo({ so, ls, list, may }), kiem: kiemTom({ list, may, fileAt }) });
  }
  if (!ket.length) return { ngay: 0, do: 0 };
  return { ngay: Number(await rpc('app_bln_kiem_ghi', { p_month: month, p_file_at: fileAt, p_ket: ket })) || 0, do: doN };
}
