// Đọc dữ liệu dùng chung: tuần, danh mục, giờ order, định biên của tuần, trạng thái lịch.
import { rpc, sel, selAll } from './sb.js?v=2026.12.03.13';

export const OK = 'ĐI LÀM ĐƯỢC', OFF = 'NGHỈ', NONE = 'CHƯA ORDER', ASSIGNED = 'ĐÃ XẾP';
export const CODE = { [OK]: 'ok', [OFF]: 'off', [NONE]: 'none' };
export const FROM_CODE = { ok: OK, off: OFF, none: NONE };
export const LABEL = { [OK]: 'Đi làm được', [OFF]: 'Nghỉ', [NONE]: 'Chưa order' };
export const WEEKDAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
export const WD_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const DOW_LABELS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
// Thứ tự cấp bậc (anh Tiến chốt 01/12/2026: CẤP 1 GIỎI HƠN CẤP 2). Mọi nơi dùng chung hai danh sách này.
export const RANKS = ['Thử việc', 'Cấp 2', 'Cấp 1', 'Quản lý'];
export const SENIOR = new Set(['Cấp 1', 'Quản lý']);   // người cấp cao: mỗi ca cần ít nhất một
export const rankCmp = (a, b) => RANKS.indexOf(b) - RANKS.indexOf(a);   // cao xuống thấp; cấp lạ xuống cuối
// Người Ngừng làm còn ca đã xếp (anh Tiến chốt 01/12/2026): web không tự xoá ca, nhưng ca TỪ NGÀY NGỪNG trở đi tính là thiếu người.
// Không biết ngày ngừng (hồ sơ cũ) thì tính từ hôm nay để không đổi các ca đã qua.
export const ngungTu = (e) => (e && e.status === 'Ngừng làm' ? String(e.stopped_at || '').slice(0, 10) || vnToday() : null);
export const daNgung = (e, start, weekday) => { const t = ngungTu(e); return !!t && addDays(start, weekday) >= t; };
export const ST_XEP = 'ĐANG XẾP', ST_CHOT = 'ĐÃ CHỐT', ST_SUA = 'ĐANG CHỈNH SỬA';
export const SHIFT_COLORS = ['#d9922e', '#4f7f9a', '#8a5a83', '#5f8a4e', '#c0605a'];

// ---------------- Ca FULL TIME (LHP): gộp vào ca chính, tính cho mọi ca chồng giờ
export const isFT = (n) => /^\s*full\s*time/i.test(n || '');
export const ftShort = (n) => String(n || '').replace(/^\s*full\s*time\s*(ca\s*)?/i, 'FT ').trim();
export const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export const hm = (t) => { const v = toMin(t); return v == null ? '' : `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
// list = các ca của MỘT cơ sở [{name, start, end}] → { main: ca chính, ft: {tên FT: {parent, covers[]}} }
//  parent = ca chính hiện người FT (cùng giờ bắt đầu hoặc cùng giờ kết thúc); covers = mọi ca chính chồng giờ (tính định biên)
export function ftModel(list) {
  const main = list.filter((s) => !isFT(s.name)); const ft = {};
  for (const f of list.filter((s) => isFT(s.name))) {
    const fs = toMin(f.start), fe = endMin(f.start, f.end);
    const ov = (s) => { const a = toMin(s?.start), b = endMin(s?.start, s?.end); return fs == null || fe == null || a == null || b == null ? 0 : Math.max(0, Math.min(fe, b) - Math.max(fs, a)); };
    let covers = main.filter((s) => ov(s) > 0).map((s) => s.name);
    const word = /sáng/i.test(f.name) ? /sáng/i : /tối/i.test(f.name) ? /tối/i : null;
    if (!covers.length && word) covers = main.filter((s) => word.test(s.name)).map((s) => s.name);
    const parent = (fs != null && main.find((s) => toMin(s.start) === fs)?.name) || (fe != null && main.find((s) => toMin(s.end) === fe)?.name)
      || covers.slice().sort((x, y) => ov(main.find((s) => s.name === y)) - ov(main.find((s) => s.name === x)))[0] || main[0]?.name || null;
    if (parent && !covers.includes(parent)) covers.unshift(parent);
    ft[f.name] = { name: f.name, start: f.start, end: f.end, parent, covers };
  }
  return { main, ft };
}
// Số người có mặt theo từng khoảng giờ trong một ca: người ca chính có mặt cả ca (null), người FULL TIME chỉ phần chồng giờ ({start, end})
// giờ hết ca (phút): nhỏ hơn giờ bắt đầu là qua nửa đêm, cộng 24 giờ
export const endMin = (a, b) => { const x = toMin(a), y = toMin(b); return x != null && y != null && y < x ? y + 1440 : y; };
export function staffSegments(shift, people, need) {
  const s0 = toMin(shift?.start), s1 = endMin(shift?.start, shift?.end);
  if (s0 == null || s1 == null || s1 <= s0) return [];
  const iv = people.map((p) => (p ? [Math.max(s0, toMin(p.start) ?? s0), Math.min(s1, endMin(p.start, p.end) ?? s1)] : [s0, s1]));
  const pts = [...new Set([s0, s1, ...iv.flat()].filter((x) => x >= s0 && x <= s1))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1]; const n = iv.filter(([x, y]) => x < b && y > a).length;
    const last = out[out.length - 1];
    if (last && last.n === n) last.to = b; else out.push({ from: a, to: b, n, diff: n - need });
  }
  return out;
}
const fmtMin = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// ["Thừa 1: 12:30–15:00", "Thiếu 1: 15:00–17:30"] — chỉ các khoảng giờ lệch định biên
export const segText = (segs) => segs.filter((x) => x.diff).map((x) => `${x.diff > 0 ? 'Thừa' : 'Thiếu'} ${Math.abs(x.diff)}: ${fmtMin(x.from)}–${fmtMin(x.to)}`);

// Sắp ca cho order: mỗi ca FULL TIME đứng ngay sau ca chính của nó
export function withFtAfter(list, par) {
  const out = [];
  list.filter((s) => !isFT(s.name)).forEach((m) => { out.push(m); list.filter((f) => isFT(f.name) && par[f.name] === m.name).forEach((f) => out.push(f)); });
  list.filter((f) => isFT(f.name) && !out.includes(f)).forEach((f) => out.push(f));
  return out;
}
// Hai ca của cùng cơ sở có chồng giờ không (dùng để chặn xếp trùng với ca FULL TIME)
export function overlap(a, b) {
  const [a1, a2, b1, b2] = [toMin(a?.start), endMin(a?.start, a?.end), toMin(b?.start), endMin(b?.start, b?.end)];
  if ([a1, a2, b1, b2].some((x) => x == null)) return a?.name === b?.name;
  return Math.min(a2, b2) - Math.max(a1, b1) > 0;
}

// ---------------- Ngày tháng (giờ Việt Nam)
export function vnToday() {
  const d = new Date(Date.now() + 7 * 3600e3);
  return d.toISOString().slice(0, 10);
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  if (isNaN(d)) throw new Error('Ngày không hợp lệ: ' + iso + ' (cần dạng năm-tháng-ngày, vd 2026-12-01).');   // a5.29
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function weekStart(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  const dow = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -dow);
}
export const dm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const dmy = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export const weekLabel = (start) => `${dm(start)} – ${dmy(addDays(start, 6))}`;
export function weekDays(start) {
  return WEEKDAYS.map((name, i) => ({ index: i, name, short: WD_SHORT[i], date: dm(addDays(start, i)), iso: addDays(start, i) }));
}
export function parseWeekParam(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? weekStart(v) : null;
}
// "2026-10-01 20:40:11" → "Hôm nay 20:40" / "01/10 20:40"
export function when(ts) {
  if (!ts) return '';
  const day = ts.slice(0, 10);
  const today = vnToday();
  if (day === today) return `Hôm nay ${ts.slice(11, 16)}`;
  if (day === addDays(today, -1)) return `Hôm qua ${ts.slice(11, 16)}`;
  return `${dm(day)} ${ts.slice(11, 16)}`;
}

// ---------------- Danh mục
export async function catalog() {
  const [branches, shifts, roles, bs] = await Promise.all([
    sel('branches', '*', (b) => b.order('sort_order').order('id')),
    sel('shifts', '*', (b) => b.order('sort_order').order('id')),
    sel('work_roles', '*', (b) => b.order('sort_order').order('id')),
    sel('branch_shifts', '*'),
  ]);
  const bsMap = new Map(bs.map((r) => [`${r.branch_id}|${r.shift_id}`, r]));
  const activeShifts = shifts.filter((s) => s.status === 'Đang sử dụng');
  return {
    branches, shifts, roles, bsMap,
    activeBranches: branches.filter((b) => b.status === 'Đang hoạt động'),
    activeShifts,
    activeRoles: roles.filter((r) => r.status === 'Đang sử dụng'),
    // ca đang bật ở chi nhánh (kèm giờ)
    branchShifts(branchId) {
      return activeShifts.filter((s) => bsMap.get(`${branchId}|${s.id}`)?.enabled === 1)
        .map((s) => ({ ...s, start: bsMap.get(`${branchId}|${s.id}`).start_time, end: bsMap.get(`${branchId}|${s.id}`).end_time }));
    },
    mainShifts: activeShifts.filter((s) => !isFT(s.name)),
    // {tên ca FULL TIME: ca chính} — lấy ở cơ sở đang bật ca FULL TIME đó
    ftParents() {
      const out = {};
      for (const f of activeShifts.filter((s) => isFT(s.name))) {
        const b = branches.find((x) => bsMap.get(`${x.id}|${f.id}`)?.enabled === 1);
        out[f.name] = (b && this.ftOf(b.id).ft[f.name]?.parent) || ftModel([...activeShifts.filter((s) => !isFT(s.name)), f].map((s) => ({ name: s.name }))).ft[f.name]?.parent || null;
      }
      return out;
    },
    ftOf(branchId) { return ftModel(this.branchShifts(branchId).map((s) => ({ name: s.name, start: s.start, end: s.end }))); },
    // Dòng đã xếp → dòng tính định biên: dòng FULL TIME nhân thành từng ca chính chồng giờ (giữ tên FT ở r.ft)
    expandFT(rows) {
      const memo = new Map();
      const of = (b) => { if (!memo.has(b)) memo.set(b, this.ftOf(b)); return memo.get(b); };
      return rows.flatMap((r) => {
        if (!isFT(r.shift)) return [r];
        const f = of(r.branch_id).ft[r.shift];
        return f ? f.covers.map((m) => ({ ...r, shift: m, ft: r.shift })) : [];
      });
    },
    shiftEnabled(branchId, shiftName) {
      const s = activeShifts.find((x) => x.name === shiftName);
      return !!(s && bsMap.get(`${branchId}|${s.id}`)?.enabled === 1);
    },
  };
}

// ---------------- Tuần, giờ order, trạng thái lịch
export async function getWeek(start) {
  const r = await sel('weeks', '*', (b) => b.eq('start_date', start));
  return r[0] || null;
}
export async function orderWindow(weekId) { return rpc('app_order_window', { p_week: weekId }); }

export function remaining(closeIso, nowIso) {
  const secs = Math.floor((new Date(closeIso + ':00Z') - new Date(nowIso + 'Z')) / 1000);
  if (secs <= 0) return '';
  const days = Math.floor(secs / 86400), hours = Math.floor((secs % 86400) / 3600), minutes = Math.floor((secs % 3600) / 60);
  if (days) return `còn ${days} ngày ${hours} giờ`;
  if (hours) return `còn ${hours} giờ ${minutes} phút`;
  return `còn ${minutes} phút`;
}

export async function closure(weekId) {
  const r = await sel('schedule_closures', '*', (b) => b.eq('week_id', weekId));
  if (r[0]) return r[0];
  // Giống bản offline: tuần chưa có dòng trạng thái nhưng đã có ca được xếp = đang xếp
  // (tránh hiện nút "Bắt đầu xếp lịch" – nút đó làm lại lịch từ đầu, mất các ca đã xếp)
  const x = await sel('weekly_schedule_entries', 'id', (b) => b.eq('week_id', weekId).eq('state', ASSIGNED).limit(1));
  return x.length ? { week_id: weekId, status: 'ĐANG XẾP', closed_at: null, staffing_snapshot_json: null, updated_at: null } : null;
}
export async function hasPublished(weekId) {
  const r = await sel('schedule_published', 'week_id', (b) => b.eq('week_id', weekId).limit(1));
  return r.length > 0;
}
export function statusLabel(st, published) {
  if (!st) return 'Đang order';
  if (st === ST_SUA && !published) return 'Đang xếp';
  return { [ST_XEP]: 'Đang xếp', [ST_CHOT]: 'Đã chốt', [ST_SUA]: 'Đang chỉnh sửa' }[st] || st;
}

// Tuần tập trung: tuần tới nếu đã bắt đầu xếp, không thì tuần này (giống bản Python)
export async function focusWeek() {
  // bước 134: hỏi tuần sau + tuần này cùng lúc (trước: lần lượt tới 4 câu); ưu tiên tuần sau như cũ
  const cur = weekStart(vnToday()); const order = [addDays(cur, 7), cur];
  const ws = await sel('weeks', '*', (b) => b.in('start_date', order));
  const cands = order.map((s) => ws.find((w) => w.start_date === s)).filter(Boolean);
  const cls = await Promise.all(cands.map((w) => closure(w.id)));
  const i = cls.findIndex(Boolean);
  return i >= 0 ? cands[i] : null;
}

// Định biên của tuần: {`${b}|${d}|${shift}|${role}`: n}. Tuần đã chốt dùng bản lưu lúc chốt.
export async function requirements(weekId, cl) {
  const c = cl === undefined ? await closure(weekId) : cl;
  if (c && c.staffing_snapshot_json) {
    try {
      const snap = JSON.parse(c.staffing_snapshot_json);
      if (snap && !Array.isArray(snap)) {
        const out = {};
        const entries = Object.entries(snap);
        if (entries.length && Array.isArray(entries[0][1])) {
          // Bản web: {"branch_id": [[weekday, shift, role, n], ...]}
          for (const [b, items] of entries) for (const [d, s, r, n] of items) out[`${b}|${d}|${s}|${r}`] = n;
          return out;
        }
        if (entries.length && typeof entries[0][1] === 'number') {
          // Bản offline: {"LHP|0|Sáng|Pha chế": n} – mã chi nhánh → id
          const brs = await sel('branches', 'id, code, display_code, system_code');
          const byCode = new Map();
          brs.forEach((b) => [b.code, b.display_code, b.system_code].forEach((x) => x && byCode.set(String(x).toLowerCase(), b.id)));
          for (const [k, n] of entries) {
            const [code, d, s, r] = k.split('|');
            const id = byCode.get(String(code).toLowerCase());
            if (id) out[`${id}|${d}|${s}|${r}`] = n;
          }
          return out;
        }
      }
    } catch (_) { /* dùng định biên hiện tại */ }
  }
  const rows = await selAll('staffing_requirements', 'branch_id, weekday, shift, role, required_count');
  return Object.fromEntries(rows.map((r) => [`${r.branch_id}|${r.weekday}|${r.shift}|${r.role}`, r.required_count]));
}

// ---------------- Thông báo đến hạn: từ 13/11/2026 máy chủ tự chạy mỗi phút (bước 59) — trình duyệt không gọi nữa
export async function notifyTick() { /* để trống: giữ tên cho chỗ cũ còn gọi */ }
export async function unreadCount(accountId) {
  const { sb } = await import('./sb.js?v=2026.12.03.13');
  const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('account_id', accountId).is('read_at', null);
  return count || 0;
}
