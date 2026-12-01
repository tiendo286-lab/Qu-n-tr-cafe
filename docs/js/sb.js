// Kết nối Supabase. Project URL và Publishable key được phép công khai (đặt trong trang web là bình thường).
// Quyền thật sự được kiểm tra trong cơ sở dữ liệu (RLS + hàm kiểm tra quyền).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { ds2Name } from './ds2.js';
import { hoiTrung } from './hoi_trung.js';

export const SUPABASE_URL = 'https://krndtaskjhjpnqauoqiw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_PCwfHHqV2_5AmzU72B1Gdw_pb2BXBkf';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'milano-lich-lam' },
});

// Lỗi tiếng Anh từ Supabase → tiếng Việt dễ hiểu
export function viError(err) {
  const m = String(err?.message || err || ''); const c = String(err?.code || ''); const st = Number(err?.status) || 0;
  // C46 (tệp 239): lỗi máy chủ / mạng → câu Việt đúng lý do
  if (err instanceof Error && err.vi) return m;   // đã dịch rồi (mã lỗi vẫn giữ kèm)
  const BAN = 'Máy chủ đang bận — đợi vài giây rồi thử lại.';
  if (c === '57014' || /statement timeout/i.test(m)) return 'Máy chủ đang bận nên chưa làm xong kịp. Đợi vài giây rồi thử lại.';
  if (c === '55P03' || /lock timeout|could not obtain lock/i.test(m)) return 'Có người đang lưu cùng lúc. Đợi vài giây rồi thử lại.';
  if (c === '40P01' || c === '40001' || /deadlock detected|could not serialize/i.test(m)) return 'Hai người lưu cùng lúc nên lần này chưa lưu. Thử lại.';
  if (c === '53300' || /^PGRST00\d$/.test(c) || /too many clients|connection pool|schema cache\. Retrying/i.test(m)) return BAN;
  if (c === '23505' || /duplicate key value/i.test(m)) return 'Dữ liệu này đã có rồi (trùng). Tải lại trang để xem.';
  if (c === '22P02' || /invalid input syntax/i.test(m)) return 'Có ô nhập sai kiểu (chữ / số / ngày). Kiểm tra lại rồi lưu.';
  if (c === '22003' || /is out of range/i.test(m)) return 'Số nhập quá lớn. Kiểm tra lại rồi lưu.';
  if (c === 'PGRST202' || /Could not find the function/i.test(m)) return 'Máy chủ chưa có phần này (web vừa cập nhật). Tải lại trang; vẫn lỗi thì báo Chủ.';
  if (st === 429 || /rate limit|too many requests/i.test(m)) return 'Thao tác quá nhiều lần. Đợi vài phút rồi thử lại.';
  if (/Importing a module script failed|dynamically imported module|error loading dynamically/i.test(m)) return 'Chưa tải được trang này (mạng yếu hoặc web vừa có bản mới). Kiểm tra mạng rồi tải lại trang.';
  if (/<(!doctype|html|head|body|h1)\b/i.test(m) || st >= 500 || /Bad gateway|Service unavailable|Gateway time-?out|Project paused|Internal server error|Unexpected token.*JSON|^\{\}$/i.test(m)) return BAN;
  if (/read-only transaction/i.test(m)) return 'Đang xem như người khác — chỉ xem, không lưu được.';   // bước 165: CSDL chỉ đọc khi Chủ đang xem như
  if (/Invalid login credentials/i.test(m)) return 'Mã nhân viên hoặc mật khẩu không đúng.';
  if (/JWT|not authenticated|permission denied/i.test(m)) return 'Phiên đăng nhập đã hết hoặc bạn không có quyền. Hãy tải lại trang.';
  if (/Failed to fetch|NetworkError|Load failed|network connection was lost|Internet connection appears/i.test(m)) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  if (/Password should be at least/i.test(m)) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  if (/same.*password|different from the old/i.test(m)) return 'Mật khẩu mới phải khác mật khẩu cũ.';
  if (/banned/i.test(m)) return 'Tài khoản đang bị khóa. Hãy liên hệ quản lý.';
  return m || 'Có lỗi xảy ra.';
}

// Lỗi đã dịch, kèm mã + trạng thái để nơi gọi biết là lỗi mạng / máy chủ hay hết phiên
function loi(error, status) {
  const e = new Error(viError({ message: error.message, code: error.code, status: error.status || status }));
  e.vi = true; e.code = error.code; e.hint = error.hint; e.status = Number(error.status || status) || 0; return e;
}
// Trang đối soát ca mới (#/ca/doi-soat-moi): hàm sửa tiền đổi sang bản luật mới app_ds2_* (máy chủ tệp 173) — xem ds2.js
export const rpc = (name, args = {}) => hoiTrung((a) => rpc1(name, a), args);
async function rpc1(name, args) {
  const { data, error, status } = await sb.rpc(ds2Name(name, location.hash), args);
  if (error) throw loi(error, status);
  return data;
}

// Đọc bảng; ném lỗi tiếng Việt nếu có. q: (builder) => builder
export async function sel(table, cols = '*', q = (b) => b) {
  const { data, error, status } = await q(sb.from(table).select(cols));
  if (error) throw loi(error, status);
  return data || [];
}

// Đọc hết (vượt giới hạn 1000 dòng/lần của Supabase)
export async function selAll(table, cols = '*', q = (b) => b, page = 1000) {
  let out = [];
  for (let from = 0; ; from += page) {
    const { data, error, status } = await q(sb.from(table).select(cols)).range(from, from + page - 1);
    if (error) throw loi(error, status);
    out = out.concat(data || []);
    if (!data || data.length < page) break;
  }
  return out;
}

// Gọi Edge Function "admin" (cấp mật khẩu, khóa tài khoản...)
export async function adminFn(action, payload = {}) {
  const { data, error } = await sb.functions.invoke('admin', { body: { action, ...payload } });
  if (error) {
    let msg = error.message;
    try { const body = await error.context.json(); msg = body.message || msg; } catch (_) { /* không phải JSON */ }
    if (/Failed to send a request|Function not found|404/i.test(msg)) {
      msg = 'Chưa cài hàm “admin” trên Supabase (Edge Functions). Xem hướng dẫn cài đặt.';
    }
    throw new Error(viError(msg));
  }
  if (data && data.ok === false) throw new Error(data.message);
  return data;
}
