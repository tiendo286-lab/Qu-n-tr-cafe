// a10.6: đang chờ đăng nhập lại (phien_lai.js) → không cho trang gửi gì lên máy chủ, kẻo việc của người trước lưu dưới tên người sau
export const CUA = { chan: false };
// Phiên thật sự hết (máy chủ từ chối thẻ đăng nhập) — còn lại là lỗi tạm thời, phải GIỮ phiên
// PT401 (tệp 349): phiên đã đăng xuất / bị thu hồi — máy chủ từ chối ngay, không đợi mã hết hạn
export const hetPhien = (e) => Number(e?.status) === 401 || /^(PGRST30[1-3]|PT401)$/.test(String(e?.code || '')) || /Invalid Refresh Token|refresh_token_not_found|session_not_found|user_not_found/i.test(String(e?.code || '') + ' ' + String(e?.message || ''));
