// WEB THỬ TRÊN MAC — thay docs/js/sb.js khi chạy kiem_tra/that/dung_web.sh.
// Mọi lời gọi đi tới cầu nối cau_bs.py (127.0.0.1, cổng web + 1) → bản sao số thật milano_<tên>. KHÔNG nối máy chủ thật.
// Vai lấy từ ?vai=chu|qlt|ql (nhớ trong máy cho các lần chuyển trang).
import { ds2Name } from './ds2.js';
import { hoiTrung } from './hoi_trung.js';
import { CUA, hetPhien } from './het_phien.js';

const CAU = `${location.protocol}//${location.hostname}:${Number(location.port) + 1}`;
export const SUPABASE_URL = CAU;
export const SUPABASE_KEY = 'web-thu';
const q0 = new URLSearchParams(location.search);
if (q0.get('vai')) localStorage.setItem('thu_vai', q0.get('vai'));
const VAI = localStorage.getItem('thu_vai') || 'chu';

// Lỗi tiếng Anh → tiếng Việt: dùng đúng hàm của sb.js thật (chép nguyên, xem docs/js/sb.js)
export function viError(err) {
  const m = String(err?.message || err || ''); const c = String(err?.code || ''); const st = Number(err?.status) || 0;
  if (err instanceof Error && err.vi) return m;
  const BAN = 'Máy chủ đang bận — đợi vài giây rồi thử lại.';
  if (c === '57014' || /statement timeout/i.test(m)) return 'Máy chủ đang bận nên chưa làm xong kịp. Đợi vài giây rồi thử lại.';
  if (c === '55P03' || /lock timeout|could not obtain lock/i.test(m)) return 'Có người đang lưu cùng lúc. Đợi vài giây rồi thử lại.';
  if (c === '40P01' || c === '40001' || /deadlock detected|could not serialize/i.test(m)) return 'Hai người lưu cùng lúc nên lần này chưa lưu. Thử lại.';
  if (c === '23505' || /duplicate key value/i.test(m)) return 'Dữ liệu này đã có rồi (trùng). Tải lại trang để xem.';
  if (c === '22P02' || /invalid input syntax/i.test(m)) return 'Có ô nhập sai kiểu (chữ / số / ngày). Kiểm tra lại rồi lưu.';
  if (c === '22008' || /date\/time field value out of range/i.test(m)) return 'Ngày nhập không có thật (vd 30/02). Kiểm tra lại rồi lưu.';
  if (c === '22003' || /is out of range|numeric field overflow/i.test(m)) return 'Số nhập quá lớn. Kiểm tra lại rồi lưu.';
  if (c === '23502' || /null value in column/i.test(m)) return 'Còn ô bắt buộc chưa nhập. Kiểm tra lại rồi lưu.';
  if (c === '23503' || /violates foreign key constraint/i.test(m)) return 'Mục này đang được chỗ khác dùng (hoặc mục liên quan đã bị xoá) nên chưa làm được. Tải lại trang để xem.';
  if (c === 'PGRST202' || c === '42883' || /Could not find the function/i.test(m)) return 'Máy chủ chưa có phần này (web vừa cập nhật). Tải lại trang; vẫn lỗi thì báo Chủ.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Không kết nối được cầu nối web thử (kiem_tra/that/dung_web.sh còn chạy không?).';
  if (/JWT|not authenticated|permission denied/i.test(m)) return 'Phiên đăng nhập đã hết hoặc bạn không có quyền. Hãy tải lại trang.';
  if (c === 'P0001') return m;
  if (m && !/[À-ỹ]/.test(m)) { console.warn('lỗi gốc:', c, st, m); return 'Có lỗi lạ, chưa làm được. Tải lại trang rồi thử lại; vẫn lỗi thì báo Chủ.'; }
  return m || 'Có lỗi xảy ra.';
}
function loi(error, status) {
  const e = new Error(viError({ message: error.message, code: error.code, status: error.status || status }));
  e.vi = true; e.code = error.code; e.hint = error.hint; e.status = Number(error.status || status) || 0;
  if (hetPhien(e)) window.dispatchEvent(new Event('het-phien'));
  return e;
}
async function guiCau(duong, body) {
  let r;
  try { r = await fetch(CAU + duong, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, vai: VAI }) }); }
  catch (e) { return { error: { message: String(e?.message || e) }, status: 0 }; }
  const j = await r.json().catch(() => null);
  return r.ok ? { data: j, status: r.status } : { error: j || { message: 'Cầu nối trả lỗi ' + r.status }, status: r.status };
}

// Đọc bảng (chỉ đọc) — cùng cách gọi như supabase-js: sb.from(bảng).select(...).eq(...)...
const KHONG_GHI = { message: 'Web thử: không ghi bảng trực tiếp (web thật ghi qua hàm app_*).' };
class Q {
  constructor(t) { this.t = t; this.s = { cols: '*', f: [], o: [] }; this.one = false; this.head = false; this.ghi = false; }
  select(cols = '*', opt = {}) { if (!this.ghi) { this.s.cols = cols; this.s.cnt = !!opt.count; this.head = !!opt.head; } return this; }
  eq(c, v) { this.s.f.push(['eq', c, v]); return this; }
  neq(c, v) { this.s.f.push(['neq', c, v]); return this; }
  gt(c, v) { this.s.f.push(['gt', c, v]); return this; }
  gte(c, v) { this.s.f.push(['gte', c, v]); return this; }
  lt(c, v) { this.s.f.push(['lt', c, v]); return this; }
  lte(c, v) { this.s.f.push(['lte', c, v]); return this; }
  like(c, v) { this.s.f.push(['like', c, v]); return this; }
  ilike(c, v) { this.s.f.push(['ilike', c, v]); return this; }
  in(c, vs) { this.s.f.push(['in', c, vs]); return this; }
  is(c, v) { this.s.f.push(['is', c, v]); return this; }
  not(c, op, v) { this.s.f.push([op, c, op === 'in' && typeof v === 'string' ? v.replace(/^\(|\)$/g, '').split(',') : v, true]); return this; }
  match(o) { Object.entries(o).forEach(([k, v]) => this.eq(k, v)); return this; }
  order(c, o = {}) { this.s.o.push([c, o.ascending !== false]); return this; }
  limit(n) { this.s.lim = n; return this; }
  range(a, b) { this.s.rng = [a, b]; return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; return this; }
  insert() { this.ghi = true; return this; }
  update() { this.ghi = true; return this; }
  upsert() { this.ghi = true; return this; }
  delete() { this.ghi = true; return this; }
  async run() {
    if (CUA.chan) return { data: null, error: { message: 'Phiên đăng nhập đã hết.', code: 'PGRST301' }, status: 401 };
    if (this.ghi) return { data: null, error: KHONG_GHI, status: 400 };
    const { data, error, status } = await guiCau('/sel/' + this.t, { spec: this.s });
    if (error) return { data: null, error, status };
    const rows = data?.rows || [];
    return { data: this.head ? null : (this.one ? rows[0] || null : rows), count: data?.count ?? null, error: null, status };
  }
  then(ok, no) { return this.run().then(ok, no); }
}

const authCbs = [];
const PHIEN = { user: { id: 'web-thu', email: 'web-thu@milano.invalid' } };
export const sb = {
  from: (t) => new Q(t),
  rpc: async (name, args = {}) => guiCau('/rpc/' + name, { args }),
  auth: {
    getSession: async () => ({ data: { session: localStorage.getItem('thu_dang_xuat') ? null : PHIEN }, error: null }),
    getUser: async () => ({ data: { user: PHIEN.user }, error: null }),
    signInWithPassword: async () => { localStorage.removeItem('thu_dang_xuat'); return { error: null }; },
    updateUser: async () => ({ error: null }),
    signOut: async () => { localStorage.setItem('thu_dang_xuat', '1'); authCbs.forEach((f) => f('SIGNED_OUT')); return { error: null }; },
    onAuthStateChange(f) { authCbs.push(f); return { data: { subscription: { unsubscribe() {} } } }; },
  },
  storage: { from: () => ({
    upload: async () => ({ data: null, error: KHONG_GHI }), remove: async () => ({ data: null, error: KHONG_GHI }),
    createSignedUrl: async () => ({ data: null, error: { message: 'Web thử: không có kho ảnh.' } }),
    createSignedUrls: async (ps) => ({ data: (ps || []).map(() => ({ signedUrl: '' })), error: null }),
  }) },
  functions: { invoke: async () => ({ data: null, error: { message: 'Web thử: không gọi hàm quản trị tài khoản.' } }) },
};

export const rpc = (name, args = {}) => hoiTrung((a) => rpc1(name, a), args);
const cua = () => { if (CUA.chan) throw loi({ message: 'Phiên đăng nhập đã hết. Đăng nhập lại rồi lưu tiếp.', code: 'PGRST301' }, 401); };
async function rpc1(name, args) {
  cua();
  const { data, error, status } = await sb.rpc(ds2Name(name, location.hash), args);
  if (error) throw loi(error, status);
  return data;
}
export async function sel(table, cols = '*', q = (b) => b) {
  cua();
  const { data, error, status } = await q(sb.from(table).select(cols));
  if (error) throw loi(error, status);
  return data || [];
}
export async function selAll(table, cols = '*', q = (b) => b) { return sel(table, cols, q); }
export async function adminFn() { throw new Error('Web thử: không gọi hàm quản trị tài khoản.'); }
