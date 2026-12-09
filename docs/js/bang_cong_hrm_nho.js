// Nhớ file HRM đã chọn NGAY TRÊN MÁY NÀY (IndexedDB của trình duyệt) — anh Tiến 09/12: "Dùng file cũ t gửi lên k đc à" → chọn "Chỉ nhớ trên máy này".
// Không gửi gì lên máy chủ. Lưu phần đã đọc từ file (theo tháng), không lưu nguyên file. Trình duyệt chặn (ẩn danh…) thì coi như không nhớ, trang vẫn chạy.
const DB = 'milano_bch', ST = 'file';
const mo = () => new Promise((ok, loi) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error); });
// mỗi lần dùng xong là đóng (để xoá cả kho được ngay)
const lam = async (che, f) => { const db = await mo();
  try { return await new Promise((ok, loi) => { const t = db.transaction(ST, che), q = f(t.objectStore(ST)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => loi(t.error); }); } finally { db.close(); } };
export const nhoDoc = (k) => lam('readonly', (s) => s.get(k)).catch(() => null);
export const nhoGhi = (k, v) => lam('readwrite', (s) => s.put(v, k)).then(() => true, () => false);
export const nhoXoa = (k) => lam('readwrite', (s) => s.delete(k)).catch(() => null);
