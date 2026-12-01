// Tệp 242 (C47): máy chủ báo "Vừa có phiếu giống lúc HH:MM, vẫn ghi?" → hỏi người dùng, đồng ý thì gửi lại kèm dấu xác nhận.
export async function hoiTrung(goi, args) {
  try { return await goi(args); } catch (e) {
    if (e?.hint !== 'trung_phieu') throw e;
    if (!window.confirm(e.message)) throw new Error('Chưa ghi — vừa có phiếu giống hệt.');
    return goi(args?.p && typeof args.p === 'object' ? { ...args, p: { ...args.p, xac_nhan: true } } : { ...args, p_xac_nhan: true });
  }
}
// Khoá mọi nút trong hộp khi đang gửi (bấm hai lần chỉ gửi một lệnh)
const DANG = new WeakSet();
export async function khoaNut(box, fn) {
  if (DANG.has(box)) return; DANG.add(box);
  const nut = [...box.querySelectorAll('button')].filter((b) => !b.disabled); nut.forEach((b) => { b.disabled = true; });
  try { return await fn(); } finally { DANG.delete(box); nut.forEach((b) => { b.disabled = false; }); }
}
