// Kết nối Supabase. Project URL và Publishable key được phép công khai (đặt trong trang web là bình thường).
// Quyền thật sự được kiểm tra trong cơ sở dữ liệu (RLS + hàm kiểm tra quyền).
import '../lib/supabase-js-2.45.4/supabase.js';   // a9.12: thư viện để trong kho (docs/lib) — bản UMD, gắn vào window.supabase
import { ds2Name } from './ds2.js?v=2026.12.23.14';
import { hoiTrung } from './hoi_trung.js?v=2026.12.23.14';
import { CUA, hetPhien } from './het_phien.js?v=2026.12.23.14';

export const SUPABASE_URL = 'https://krndtaskjhjpnqauoqiw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_PCwfHHqV2_5AmzU72B1Gdw_pb2BXBkf';

export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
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
  if (c === '22008' || /date\/time field value out of range/i.test(m)) return 'Ngày nhập không có thật (vd 30/02). Kiểm tra lại rồi lưu.';
  if (c === '22003' || /is out of range|numeric field overflow/i.test(m)) return 'Số nhập quá lớn. Kiểm tra lại rồi lưu.';
  if (c === '23502' || /null value in column/i.test(m)) return 'Còn ô bắt buộc chưa nhập. Kiểm tra lại rồi lưu.';
  if (c === '23503' || /violates foreign key constraint/i.test(m)) return 'Mục này đang được chỗ khác dùng (hoặc mục liên quan đã bị xoá) nên chưa làm được. Tải lại trang để xem.';
  if (c === 'PGRST202' || /Could not find the function/i.test(m)) return 'Máy chủ chưa có phần này (web vừa cập nhật). Tải lại trang; vẫn lỗi thì báo Chủ.';
  if (st === 429 || /rate limit|too many requests/i.test(m)) return 'Thao tác quá nhiều lần. Đợi vài phút rồi thử lại.';
  if (/does not provide an export|Importing binding name/i.test(m)) return 'Web vừa có bản mới. Tải lại trang để dùng tiếp.';
  if (/Importing a module script failed|dynamically imported module|error loading dynamically/i.test(m)) return 'Chưa tải được trang này (mạng yếu hoặc web vừa có bản mới). Kiểm tra mạng rồi tải lại trang.';
  if (/<(!doctype|html|head|body|h1)\b/i.test(m) || st >= 500 || /Bad gateway|Service unavailable|Gateway time-?out|Project paused|Internal server error|Unexpected token.*JSON|^\{\}$/i.test(m)) return BAN;
  if (/read-only transaction/i.test(m)) return 'Đang xem như người khác — chỉ xem, không lưu được.';   // bước 165: CSDL chỉ đọc khi Chủ đang xem như
  if (/Invalid login credentials/i.test(m)) return 'Sai mã hoặc mật khẩu.';
  if (c === 'PT401') return 'Phiên đăng nhập đã hết — hãy đăng nhập lại.';   // tệp 349: phiên đã đăng xuất / bị thu hồi
  if (/JWT|not authenticated|permission denied/i.test(m)) return 'Phiên đăng nhập đã hết hoặc bạn không có quyền. Hãy tải lại trang.';
  if (/Failed to fetch|NetworkError|Load failed|network connection was lost|Internet connection appears/i.test(m)) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  if (/Password should be at least/i.test(m)) return 'Mật khẩu phải có ít nhất 8 ký tự.';
  if (/same.*password|different from the old/i.test(m)) return 'Mật khẩu mới phải khác mật khẩu cũ.';
  if (/banned/i.test(m)) return 'Tài khoản đang bị khóa. Hãy liên hệ quản lý.';
  if (c === 'P0001') return m;   // câu do máy chủ của mình viết: giữ nguyên
  if (/<[a-z!/][^>]*>/i.test(m)) return BAN;
  // a10.3: câu không có chữ Việt nào là câu máy — nói câu chung, câu gốc ghi ở console cho người sửa
  if (m && !/[À-ỹ]/.test(m)) { console.warn('lỗi gốc:', c, st, m); return 'Có lỗi lạ, chưa làm được. Tải lại trang rồi thử lại; vẫn lỗi thì báo Chủ.'; }
  return m || 'Có lỗi xảy ra.';
}

// Lỗi đã dịch, kèm mã + trạng thái để nơi gọi biết là lỗi mạng / máy chủ hay hết phiên
function loi(error, status) {
  const e = new Error(viError({ message: error.message, code: error.code, status: error.status || status }));
  e.vi = true; e.code = error.code; e.hint = error.hint; e.status = Number(error.status || status) || 0;
  if (hetPhien(e)) window.dispatchEvent(new Event('het-phien'));   // a10.6: app.js mở hộp "Phiên đã hết — đăng nhập lại"
  return e;
}
// Trang đối soát ca mới (#/ca/doi-soat-moi): hàm sửa tiền đổi sang bản luật mới app_ds2_* (máy chủ tệp 173) — xem ds2.js
export const rpc = (name, args = {}) => hoiTrung((a) => rpc1(name, a), args);
const cua = () => { if (CUA.chan) throw loi({ message: 'Phiên đăng nhập đã hết. Đăng nhập lại rồi lưu tiếp.', code: 'PGRST301' }, 401); };
async function rpc1(name, args) {
  cua();
  const { data, error, status } = await sb.rpc(ds2Name(name, location.hash), args);
  if (error) throw loi(error, status);
  return data;
}

// Đọc bảng; ném lỗi tiếng Việt nếu có. q: (builder) => builder
export async function sel(table, cols = '*', q = (b) => b) {
  cua();
  const { data, error, status } = await q(sb.from(table).select(cols));
  if (error) throw loi(error, status);
  return data || [];
}

// Bảng không có cột id: khoá chính của bảng
const KHOA_BANG = { employee_branches: ['employee_id', 'branch_id'], employee_roles: ['employee_id', 'role'], employee_contacts: ['employee_id'] };

// Đọc hết (vượt giới hạn 1000 dòng/lần của Supabase)
export async function selAll(table, cols = '*', q = (b) => b, page = 1000) {
  cua();
  let out = [];
  if (KHOA_BANG[table]) {   // bảng nhỏ, một trang là đủ: đọc như cũ để thứ tự hiện ra không đổi; đủ một trang đầy mới đọc lại theo khoá chính
    const { data, error, status } = await q(sb.from(table).select(cols)).range(0, page - 1);
    if (error) throw loi(error, status);
    if (!data || data.length < page) return data || [];
  }
  const khoa = KHOA_BANG[table] || ['id'];   // a5.21: đọc từng trang phải có thứ tự cố định, không thì sót / lặp dòng khi có người lưu giữa hai lượt
  for (let from = 0; ; from += page) {
    const { data, error, status } = await khoa.reduce((b, k) => b.order(k), q(sb.from(table).select(cols))).range(from, from + page - 1);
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
    const st = Number(error.context?.status) || 0;   // a10.3: mất mạng / máy chủ bận không được báo nhầm là "chưa cài"
    if (!st && /Failed to send a request/i.test(msg)) throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    if (st === 429 || st >= 500 && !/[À-ỹ]/.test(msg)) throw new Error(viError({ message: '', status: st }));
    if (st === 404 || /Function not found/i.test(msg)) {
      msg = 'Chưa cài hàm “admin” trên Supabase (Edge Functions). Xem hướng dẫn cài đặt.';
    }
    throw new Error(viError(msg));
  }
  if (data && data.ok === false) throw new Error(data.message);
  return data;
}
