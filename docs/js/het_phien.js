// Phiên thật sự hết (máy chủ từ chối thẻ đăng nhập) — còn lại là lỗi tạm thời, phải GIỮ phiên
export const hetPhien = (e) => Number(e?.status) === 401 || /^PGRST30[1-3]$/.test(String(e?.code || '')) || /Invalid Refresh Token|refresh_token_not_found|session_not_found|user_not_found/i.test(String(e?.code || '') + ' ' + String(e?.message || ''));
