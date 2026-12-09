// Cảnh báo của một tuần (chuyển từ schedule.warnings của bản Python)
import { ASSIGNED, OFF, OK, RANKS, SENIOR, catalog, closure, daNgung, isFT, requirements, segText, staffSegments, weekDays } from './data.js?v=2026.12.09.16';
import { sel, selAll } from './sb.js?v=2026.12.09.16';

export const WARN_GROUPS = [
  ['thieu', 'Ca thiếu người so với định biên', 'Ca thiếu người', '#dc2626'],
  ['thieu_cap2', 'Ca thiếu người Cấp 1 hoặc Quản lý', 'Thiếu Cấp 1+', '#ea580c'],
  ['ngung_lam', 'Người đã ngừng làm còn ca đã xếp', 'Người ngừng làm', '#991b1b'],
  ['da_tat', 'Cơ sở / ca / vai trò đã ngừng còn người đã xếp', 'Nơi đã ngừng', '#7c2d12'],
  ['xep_nghi', 'Đã xếp người order Nghỉ', 'Xếp người Nghỉ', '#b91c1c'],
  ['xep_chua_order', 'Đã xếp người Chưa order', 'Xếp người Chưa order', 'var(--muted)'],
  ['vuot', 'Xếp vượt định biên', 'Vượt định biên', '#ca8a04'],
  ['thong_3_ca', 'Làm thông 3 ca trong ngày', 'Làm thông 3 ca', '#8a5a83'],
];

export async function computeWarnings(week, ctx = {}) {
  const cat = ctx.cat || await catalog();
  const cl = ctx.closure !== undefined ? ctx.closure : await closure(week.id);
  const [req, emps, all] = await Promise.all([
    ctx.req || requirements(week.id, cl),
    ctx.emps || sel('employees', 'id, code, name, rank, status, stopped_at'),
    ctx.rows || selAll('weekly_schedule_entries', '*', (b) => b.eq('week_id', week.id).eq('state', ASSIGNED).not('branch_id', 'is', null)),
  ]);
  const days = weekDays(week.start_date);
  const em = new Map(emps.map((e) => [e.id, e]));
  const ngung = all.filter((r) => daNgung(em.get(r.employee_id), week.start_date, r.weekday));   // không tính vào số người đã xếp
  const rows = ngung.length ? all.filter((r) => !ngung.includes(r)) : all;
  const roleOrder = new Map(cat.roles.map((r, i) => [r.name, i]));
  const byCell = new Map();
  // Người FULL TIME tính cho mọi ca chính chồng giờ
  const counted = cat.expandFT(rows);
  counted.forEach((r) => { const k = `${r.branch_id}|${r.weekday}|${r.shift}`; if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(r); });
  const out = { thieu: [], thieu_cap2: [], ngung_lam: [], da_tat: [], xep_nghi: [], xep_chua_order: [], vuot: [], thong_3_ca: [] };
  for (const b of cat.activeBranches) {
    for (const s of cat.branchShifts(b.id).filter((x) => !isFT(x.name))) {
      for (const d of days) {
        const assigned = byCell.get(`${b.id}|${d.index}|${s.name}`) || [];
        const needR = {};
        for (const [k, n] of Object.entries(req)) {
          const [bb, dd, ss, rr] = k.split('|');
          if (Number(bb) === b.id && Number(dd) === d.index && ss === s.name && n) needR[rr] = n;
        }
        const need = Object.values(needR).reduce((t, n) => t + n, 0);
        const haveR = {};
        assigned.forEach((a) => { haveR[a.role] = (haveR[a.role] || 0) + 1; });
        const order = [...new Set([...Object.keys(needR), ...Object.keys(haveR)])].sort((x, y) => (roleOrder.get(x) ?? 99) - (roleOrder.get(y) ?? 99));
        const ctxW = { branch_id: b.id, weekday: d.index, shift: s.name, label: `${b.code} · ${d.name} ${d.date} · ${s.name}` };
        // có người FULL TIME: ghi rõ thừa / thiếu từ mấy giờ đến mấy giờ
        const fm = assigned.some((a) => a.ft) ? cat.ftOf(b.id).ft : null;
        const segAll = fm ? staffSegments(s, assigned.map((a) => (a.ft ? fm[a.ft] : null)), need) : [];
        const segs = segText(segAll);
        const segTail = segs.length ? ` · ${segs.join(', ')}` : '';
        // có người FT: thiếu / vượt tính theo số người có mặt từng khoảng giờ
        const isShort = segAll.length ? segAll.some((x) => x.diff < 0) : assigned.length < need;
        const isOver = segAll.length ? !isShort && segAll.some((x) => x.diff > 0) : assigned.length > need;
        if (isShort) {
          const parts = order.filter((r) => (needR[r] || 0) > (haveR[r] || 0)).map((r) => `${r} ${haveR[r] || 0}/${needR[r] || 0}`);
          out.thieu.push({ ...ctxW, detail: `Đã xếp ${assigned.length}/${need}${parts.length ? ` (${parts.join(', ')})` : ''}${segTail}` });
        }
        if (isOver) {
          const parts = order.filter((r) => (haveR[r] || 0) > (needR[r] || 0)).map((r) => `${r} ${haveR[r] || 0}/${needR[r] || 0}`);
          out.vuot.push({ ...ctxW, detail: `Đã xếp ${assigned.length}/${need}${parts.length ? ` (${parts.join(', ')})` : ''}${segTail}` });
        }
        if ((need || assigned.length) && !assigned.some((a) => SENIOR.has(em.get(a.employee_id)?.rank))) {
          const rk = {};
          assigned.forEach((a) => { const r = em.get(a.employee_id)?.rank; rk[r] = (rk[r] || 0) + 1; });
          const have = Object.entries(rk).sort((x, y) => RANKS.indexOf(x[0]) - RANKS.indexOf(y[0])).map(([r, n]) => `${n} người ${r}`).join(', ');
          out.thieu_cap2.push({ ...ctxW, detail: `Cấp 1+: 0${have ? ` · đang có ${have}` : ''}` });
        }
      }
    }
  }
  const bcode = new Map(cat.branches.map((b) => [b.id, b.code]));
  const dname = Object.fromEntries(days.map((d) => [d.index, `${d.name} ${d.date}`]));
  for (const r of ngung) {
    const e = em.get(r.employee_id) || { code: '?', name: '?' };
    out.ngung_lam.push({ branch_id: r.branch_id, weekday: r.weekday, shift: r.shift, label: `${e.code} – ${e.name}`,
      detail: `Đã ngừng làm · ${bcode.get(r.branch_id) || '?'} · ${dname[r.weekday]} · ${r.shift} · ${r.role} — gỡ hoặc xếp người khác` });
  }
  const onCa = new Set(cat.activeBranches.flatMap((b) => cat.branchShifts(b.id).map((s) => `${b.id}|${s.name}`))), onVt = new Set(cat.activeRoles.map((r) => r.name));
  for (const r of rows) {
    if (onCa.has(`${r.branch_id}|${r.shift}`) && onVt.has(r.role)) continue;
    const e = em.get(r.employee_id) || { code: '?', name: '?' };
    out.da_tat.push({ branch_id: r.branch_id, weekday: r.weekday, shift: r.shift, label: `${e.code} – ${e.name}`,
      detail: `${bcode.get(r.branch_id) || '?'} · ${dname[r.weekday]} · ${r.shift} · ${r.role} — cơ sở, ca hoặc vai trò này đã ngừng; gỡ ở Lịch tổng hoặc bật lại` });
  }
  const perDay = new Map();
  for (const r of rows) {
    const e = em.get(r.employee_id) || { code: '?', name: '?' };
    const c = { branch_id: r.branch_id, weekday: r.weekday, shift: r.shift, label: `${e.code} – ${e.name}`,
      detail: `${bcode.get(r.branch_id) || '?'} · ${dname[r.weekday]} · ${r.shift} · ${r.role}` };
    if (r.base_status === OFF) out.xep_nghi.push(c);
    else if (r.base_status !== OK) out.xep_chua_order.push(c);
    const k = `${r.employee_id}|${r.weekday}`;
    if (!perDay.has(k)) perDay.set(k, []);
    perDay.get(k).push(r);
  }
  for (const [k, lst] of perDay) {
    // làm thông 3 ca: tính theo ca chính (FULL TIME Sáng = Sáng + Chiều)
    if (new Set(cat.expandFT(lst).map((x) => x.shift)).size < 3) continue;
    const [eid, d] = k.split('|').map(Number);
    const e = em.get(eid) || {};
    out.thong_3_ca.push({ branch_id: lst[0].branch_id, weekday: d, shift: lst[0].shift, label: `${e.code} – ${e.name} · ${dname[d]}`,
      detail: lst.map((x) => `${x.shift} ${bcode.get(x.branch_id) || '?'}`).join(' · ') });
  }
  const counts = new Map();
  rows.forEach((r) => counts.set(r.employee_id, (counts.get(r.employee_id) || 0) + 1));
  out.so_ca = [...counts].map(([k, n]) => ({ code: em.get(k)?.code, name: em.get(k)?.name, rank: em.get(k)?.rank, n }))
    .sort((a, b) => b.n - a.n || String(a.name).localeCompare(String(b.name), 'vi'));
  return out;
}

export const warnTotal = (w) => WARN_GROUPS.reduce((t, [k]) => t + (w[k] || []).length, 0);
// Số đỏ trên menu (anh Tiến chốt 27/11/2026): tuần đang xếp dở chỉ đếm LỖI XẾP SAI (xếp người Nghỉ / Chưa order, vượt định biên, thông 3 ca);
// ô còn thiếu người chưa đếm vì chưa xếp xong. Tuần ĐÃ CHỐT thì đếm đủ như trang Cảnh báo.
export const WRONG_KEYS = ['ngung_lam', 'da_tat', 'xep_nghi', 'xep_chua_order', 'vuot', 'thong_3_ca'];
export const warnMenu = (w, chot) => (chot ? warnTotal(w) : WRONG_KEYS.reduce((t, k) => t + (w[k] || []).length, 0));
