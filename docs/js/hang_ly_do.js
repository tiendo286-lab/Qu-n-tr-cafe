// Hàng hoá › Kiểm soát — lý do huỷ món (tệp 330, anh Tiến 19/12/2026 "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy"):
// lý do bắt buộc và phải rõ = ít nhất 3 chữ (cụm cách nhau bởi khoảng trắng, mỗi cụm có chữ cái hoặc chữ số). Cùng luật máy chủ app__hh_ly_do_ro.
export const LY_DO_HUY = 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").';
export const lyDoRo = (s) => String(s ?? '').trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= 3;
// 22/12: chữ dán từ nơi khác có thể mang khoảng trắng lạ (dấu cách không ngắt, tab, xuống dòng) — máy chủ chỉ tách chữ ở dấu cách thường,
// nên gom mọi khoảng trắng thành một dấu cách thường rồi mới kiểm tra và gửi đi.
export const lyDoChuan = (s) => String(s ?? '').replace(/\s+/gu, ' ').trim();
