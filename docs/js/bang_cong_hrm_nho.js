// File HRM đã đọc được LƯU TRÊN MÁY CHỦ theo tháng (tệp 298) — anh Tiến 09/12: "khi tải lên t muốn kết quả đối soát luôn lưu trên web,
// khi nào làm xong t tải lần nữa … xoá file cũ và dùng file mới cho đến khi đối soát giống nhau toàn bộ". Máy nào mở cũng thấy.
// Lưu phần đã đọc từ file (từng ca, phiếu), không lưu nguyên file Excel. Kết quả đối soát luôn tính lại từ phần đã lưu + ca hiện có trên web.
import { rpc } from './sb.js?v=2026.12.10.28';
// → { luong: { data, ten, n, at, by } | null, cc: {…} | null }; máy chủ chưa có tệp 298 / lỗi mạng thì coi như chưa lưu gì
export const nhoDoc = (month) => rpc('app_bc_hrm_file', { p_month: month }).catch(() => null);
// loai = 'luong' | 'cc'; trả { ten, n, at, by }; lỗi thì ném ra để trang báo "chưa lưu được"
export const nhoGhi = (month, loai, data, ten, n) => rpc('app_bc_hrm_file_save', { p_month: month, p_loai: loai, p_data: data, p_ten: ten, p_n: n });
export const nhoXoa = (month, loai) => rpc('app_bc_hrm_file_save', { p_month: month, p_loai: loai, p_data: null, p_ten: '', p_n: 0 });
