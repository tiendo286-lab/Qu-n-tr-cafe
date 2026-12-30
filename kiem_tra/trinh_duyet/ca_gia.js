// Giả lập các hàm app_ca_* (Quản lý ca) trong bộ nhớ — chỉ để chạy thử giao diện
export function makeCa(T, me) {
  for (const t of ['shift_reports', 'shift_report_moves', 'shift_report_staff', 'handover_items', 'shift_report_goods', 'shift_report_photos', 'shift_report_checks', 'shift_debts', 'daily_cash_closings']) T[t] = T[t] || [];
  const ITEMS = ['thoi_gian', 'doanh_thu', 'chuyen_khoan', 'tien_mat', 'thu_chi', 'nhan_su', 'ban_giao', 'nhap_hang', 'cong_no'];
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const shifts = () => T.shifts.filter((s) => s.status === 'Đang sử dụng').sort((a, b) => a.sort_order - b.sort_order).map((s) => s.name);
  const nid = (t) => Math.max(0, ...T[t].map((x) => x.id || 0)) + 1;
  const name = (aid) => (aid ? (aid === me.account_id ? `${me.code} – ${me.name}` : 'TK ' + aid) : null);
  const ord = (r) => r.work_date + ':' + shifts().indexOf(r.shift);
  const rep = (id) => { const r = T.shift_reports.find((x) => x.id === id); if (!r) throw new Error('Không tìm thấy phiếu chốt ca.'); return r; };
  // tệp 365: người thử việc — quyền như máy chủ thật (app__need('quan_ly_nhan_vien') rồi Chủ / Quản lý tổng) và các phiếu ĐÃ LÀM của một người (mỗi phiếu một buổi)
  const tvQuyen = () => { if (me.perms && !me.perms.quan_ly_nhan_vien) throw new Error('Bạn không có quyền thực hiện thao tác này.');
    if (![me.role, me.system_role].some((r) => ['chu', 'ql_tong'].includes(r))) throw new Error('Chỉ Chủ / Quản lý tổng.'); };
  const tvBuoi = (eid) => T.shift_reports.filter((r) => r.status !== 'dang_chot' && (eff(r.id).staff || []).some((s) => s.employee_id === eid && s.worked !== false && s.worked !== 0))
    .sort((x, y) => x.work_date.localeCompare(y.work_date) || shifts().indexOf(x.shift) - shifts().indexOf(y.shift) || x.branch_id - y.branch_id);
  // tệp 287: nơi · ai ghi · giờ của khoản nợ (giả như app__no_noi / app__no_thu): nợ của ca → "Ca … dd/mm", nợ quản lý ghi → "Ngoài ca dd/mm"
  const dd287 = (t) => `${String(t || '').slice(8, 10)}/${String(t || '').slice(5, 7)}`;
  const noiGia = (d) => { const f = (id) => (id ? T.shift_reports.find((x) => x.id === id) : null);
    const r = f(d.report_id || d.gap_report); const c = f(d.closed_report_id); const day = r ? r.work_date : String(d.created_at || '').slice(0, 10);
    const o = { noi: r ? `Ca ${r.shift} ${dd287(r.work_date)}` : `Ngoài ca ${dd287(day)}`, noi_ca: r ? r.id : null, ai: r ? 'Nhân viên ghi (Nhân viên thử)' : 'Quản lý ghi (Quản lý thử)', luc: day ? day + ' 10:00' : null, luc_kieu: r ? 'gui_phieu' : 'ghi', sua_luc: null };
    if (d.closed_at) { const pd = c ? c.work_date : String(d.closed_at).slice(0, 10); Object.assign(o, { thu_noi: c ? `Ca ${c.shift} ${dd287(pd)}` : `Ngoài ca ${dd287(pd)}`, thu_noi_ca: c ? c.id : null, thu_ai: 'Quản lý ghi (Quản lý thử)', thu_luc: pd + ' 11:00' }); }
    return o; };
  const needEdit = (id) => { const r = rep(id); if (r.status === 'hoan_thanh') throw new Error('Phiếu đã hoàn thành, không sửa được.'); return r; };
  const gocOf = (r) => `${r.updated_at}#${r.__so || 0}|${r.updated_by || 0}`;   // tệp 241
  const thuLoi = () => { if (window.__matMang) throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); if (window.__hetPhien) throw Object.assign(new Error('Phiên đăng nhập đã hết.'), { status: 401 }); };
  const forced = (r) => {
    const s = shifts(); if (r.shift === s[0]) return r.work_date + ' 06:45';
    const ps = s[s.indexOf(r.shift) - 1];
    const p = T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === ps && x.status === 'hoan_thanh');
    return p ? eff(p.id).rev_end : null;
  };
  const MONEY = ['tien_mat', 'chuyen_khoan', 'thu_chi', 'cong_no'];
  const KT_ITEMS = ['thoi_gian', 'doanh_thu', ...MONEY];
  const RES = {}; const SF = []; let sfSeq = 1; T.__SF = SF;   // Thu chi (fin_gia) đọc phiếu trừ lương
  T.__res = (id) => MONEY.filter((it) => RES[id + '|' + it]);   // chặng 3: khung "Còn thiếu để chốt tháng" (fin_gia) đọc ca nào đã có kết quả tiền
  const LBL = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản', thu_chi: 'Thu chi', cong_no: 'Công nợ' };
  const eff = (id) => RECON[id] || snap(id);
  // bước 120: ghi chú sửa thu chi (giống app__ca_move_notes)
  const mvLines = (ms) => { const out = []; const seenK = new Set(); (ms || []).filter((m) => !m.auto).forEach((m) => {
    if (!m.exchange_key) { out.push({ kind: m.kind, amount: Number(m.amount), note: m.note || '' }); return; }
    if (seenK.has(m.exchange_key)) return; seenK.add(m.exchange_key); out.push({ kind: 'doi_tien', amount: Math.abs(Number(m.amount)), note: m.note || '' }); }); return out; };   // bước 133: 2 chiều — số tiền tuyệt đối
  const same = (a, b) => a.kind === b.kind && a.amount === b.amount && a.note === b.note;
  const cnt = (ms, l) => mvLines(ms).filter((x) => same(x, l)).length;
  const moveNotes = (id) => {
    if (!RECON[id]) return [];
    const o = mvLines(snap(id).moves); const c = mvLines(RECON[id].moves); const used = o.map(() => false); const t = c.map(() => null); const bf = c.map(() => null);
    c.forEach((x, i) => { const j = o.findIndex((y, k) => !used[k] && same(x, y)); if (j >= 0) { used[j] = true; t[i] = 'giu'; } });
    const rules = [(x, y) => x.kind === y.kind && x.note === y.note, (x, y) => x.kind === y.kind && x.amount === y.amount, (x, y) => x.note === y.note && x.amount === y.amount];
    c.forEach((x, i) => { if (t[i]) return; for (const r of rules) { const j = o.findIndex((y, k) => !used[k] && r(x, y)); if (j >= 0) { used[j] = true; t[i] = 'sua'; bf[i] = o[j]; return; } } t[i] = 'them'; });
    const logs = RLOG.filter((l) => l.report_id === id && l.field === 'moves');
    const who = (l) => (l ? { by: l.by, at: l.at, reason: l.reason } : { by: null, at: null, reason: null });
    const res = c.map((x, i) => ({ ...x, type: t[i], before: bf[i], ...(t[i] === 'giu' ? who(null) : who([...logs].reverse().find((l) => cnt(l.after, x) > cnt(l.before, x)))) }));
    o.forEach((y, j) => { if (!used[j]) res.push({ ...y, type: 'xoa', before: null, ...who([...logs].reverse().find((l) => cnt(l.before, y) > cnt(l.after, y))) }); });
    return res;
  };
  const money = (id) => {
    const d = eff(id); const mv = (k) => (d.moves || []).filter((m) => m.kind === k).reduce((a, m) => a + m.amount, 0);
    const debtNew = T.shift_debts.filter((x) => x.report_id === id && (!x.kind || x.kind === 'bill')).reduce((a, x) => a + (x.amount || 0), 0);
    const loan = T.shift_debts.filter((x) => x.report_id === id && x.kind === 'muon').reduce((a, x) => a + (x.amount || 0), 0);   // bước 43
    const ckOut = T.shift_debts.filter((x) => x.report_id === id && x.kind === 'ck').reduce((a, x) => a + (x.amount || 0), 0);   // bước 84
    const col = (k) => T.shift_debts.filter((x) => x.closed_report_id === id && x.collect_kind === k).reduce((a, x) => a + (x.amount || 0), 0);
    const rr0 = rep(id); const cc0 = rr0 && rr0.cash_mode === 'ca' && rr0.ql_counted != null ? rr0.ql_counted : d.cash_counted;   // bước 88: thu theo ca → lệch theo số quản lý đếm
    const tm = cc0 - d.opening_cash - d.pos_cash - mv('tien_mat') - col('tien_mat') + loan;
    const ck = d.reported_transfer - d.pos_transfer - mv('chuyen_khoan') - col('chuyen_khoan') + ckOut;
    const r = rep(id); const sh = shifts(); const ns = sh[sh.indexOf(r.shift) + 1];
    const nx = ns ? T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === ns) : null;
    const nh = nx ? hand(nx.id) : null; const hg = nh ? nh.gap_eff : 0;
    return { sum_gap: d.total_revenue - d.pos_cash - d.pos_transfer - debtNew, debt_new: debtNew, tm_left_self: tm, handover_gap: hg, tm_left: tm + hg, ck_left: ck, ck_left_nv: ck, bank_ok: false, ck_basis: 'nhan_vien', ck_expected: d.pos_transfer + mv('chuyen_khoan') + col('chuyen_khoan') - ckOut,   // bước 119
      next_hand: nh && !['chua_dem', 'cho_ca_truoc'].includes(nh.state) ? { shift: ns, id: nx.id, ...nh } : null };
  };
  const TOL = 5000;
  // Tình trạng nhận két của phiếu ca NHẬN (giống app__ca_hand)
  const hand = (id) => {
    const r = rep(id); const sh = shifts(); if (r.shift === sh[0]) return null;
    const ps = sh[sh.indexOf(r.shift) - 1];
    const prev = T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === ps);
    const cnt = eff(id).opening_cash ?? null; const pc = prev && prev.status === 'hoan_thanh' ? eff(prev.id).cash_counted : null;
    const gap = cnt !== null && pc !== null ? cnt - pc : null;
    const st = cnt === null ? (prev && prev.status !== 'hoan_thanh' ? 'cho_ca_truoc' : 'chua_dem') : !prev ? 'khong_ca_truoc' : pc === null ? 'cho_ca_truoc'
      : Math.abs(gap) <= TOL ? 'khop' : cnt === 1000000 && pc > 1000000 ? 'rut_quy' : r.open_first_count != null && !r.open_recount_at ? 'can_dem_lai' : 'lech';   // bước 45
    const ge = T.employees.find((e) => e.id === r.open_giver_emp);
    return { state: st, prev_id: prev?.id ?? null, prev_shift: ps, prev_status: prev?.status ?? null, prev_cash: pc, counted: cnt, first_count: r.open_first_count ?? null, gap,
      gap_eff: ['lech', 'can_dem_lai'].includes(st) ? gap : 0, rut: st === 'rut_quy' ? pc - cnt : 0, counted_by: name(r.open_counted_by), counted_at: r.open_counted_at || null, blind: !!r.open_counted_at,
      giver_id: r.open_giver_emp || null, giver: ge ? `${ge.code} – ${ge.name}` : null, recount_at: r.open_recount_at || null, ipos_opening: r.ipos_opening ?? null, tol: TOL,
      prev_staff: prev ? T.shift_report_staff.filter((x) => x.report_id === prev.id && x.worked).map((x) => { const e = T.employees.find((y) => y.id === x.employee_id) || {}; return { id: e.id, name: `${e.code} – ${e.name}` }; }) : [] };
  };
  const emp = (id) => T.employees.find((e) => e.id === id) || {};
  const kaJson = (k) => { const r = rep(k.report_id); const b = T.branches.find((x) => x.id === r.branch_id) || {};
    return { ...k, item_label: LBL[k.item], employee: `${emp(k.employee_id).code} – ${emp(k.employee_id).name}`, work_date: r.work_date, shift: r.shift, branch: b.display_code || b.code, branch_id: r.branch_id, created_by: name(k.created_by) }; };
  // tệp 254: dấu phiên bản từng phần của bản đối soát (như app__recon_ver / app__recon_ver_kiem)
  const ver254 = (id) => { const d = RECON[id] || snap(id); return Object.fromEntries(FIELDS.map((k) => [k, JSON.stringify(d[k] ?? null)]).concat([['luc', '2026-11-28 10:15:00']])); };
  const kiem254 = (id, v, ks) => { if (!v) return; const m = ver254(id); if (ks.some((k) => v[k] != null && v[k] !== m[k])) throw Object.assign(new Error(`Có người vừa sửa lúc 10:15 — tải lại trang rồi sửa tiếp.`), { hint: 'sua_truoc' }); };
  T.__reconKiem = kiem254;
  const RECON = {}; const RLOG = []; T.__eff = (id) => eff(id); T.__checks = (id) => T.shift_report_checks.filter((c) => c.report_id === id).map((c) => c.item);
  const PARTS = {}; const partsOf = (id) => (PARTS[id] ||= {});
  const PLBL = { tien: 'TIỀN', nhan_su: 'NHÂN SỰ & BÀN GIAO', nhan_hang: 'NHẬN HÀNG' };
  const need = (id) => ['tien', 'nhan_su'].concat(partsOf(id).nhan_hang?.claimed_by || (T.delivery_invoices || []).some((d) => d.received_report_id === id) ? ['nhan_hang'] : []);
  // tệp 345 (quyền & bảo mật đợt 1): &ngoaica=1 = người xem KHÔNG có lịch, không có tên ở quán nào → máy chủ ẩn phần tiền (như app__xem_tien_quan sai).
  // Đang giữ một phần của phiếu ĐANG CHỐT (đã bấm "Tôi chốt ca này") thì là người của phiếu → thấy đủ, như máy chủ thật.
  // Phiếu đã gửi: máy giả chỉ có một tài khoản nên coi như phiếu của người khác → vẫn ẩn. Không cờ: như cũ (xem_tien = true, không có an_tien).
  const ngoaiCa = () => !!new URLSearchParams(location.search).get('ngoaica');
  const anTien = (r) => ngoaiCa() && !(r.status === 'dang_chot' && Object.values(partsOf(r.id)).some((x) => x && x.claimed_by === me.account_id));
  const xemTien = (b, d) => !ngoaiCa() || T.shift_reports.some((r) => r.branch_id === b && r.work_date === d && !anTien(r));
  const TIEN_AN = ['total_revenue', 'rev_start', 'rev_end', 'pos_cash', 'pos_transfer', 'reported_transfer', 'pos_debt', 'pos_diff', 'ipos_opening', 'cash_counted', 'opening_cash', 'cups'];
  const sumMoves = (rid, k) => T.shift_report_moves.filter((m) => m.report_id === rid && m.kind === k).reduce((a, m) => a + m.amount, 0);

  const FIELDS = ['rev_start', 'rev_end', 'total_revenue', 'pos_cash', 'pos_transfer', 'reported_transfer', 'cash_counted', 'opening_cash', 'cups', 'goods_status', 'goods_note', 'ipos_opening', 'pos_debt', 'pos_diff', 'moves', 'staff', 'goods'];   // bước 119: + 3 ô Fabi
  const snap = (id) => { const r = T.shift_reports.find((x) => x.id === id); return {
    ...Object.fromEntries(FIELDS.slice(0, 14).map((k) => [k, r[k] ?? null])),
    moves: T.shift_report_moves.filter((m) => m.report_id === id).map((m) => ({ kind: m.kind, amount: m.amount, note: m.note || '', ...(m.exchange_key ? {exchange_key:m.exchange_key} : {}) })),
    staff: T.shift_report_staff.filter((x) => x.report_id === id).map((x) => ({ employee_id: x.employee_id, source: x.source, role: x.role || null, worked: !!x.worked, time_in: x.time_in || null, time_out: x.time_out || null, absent_reason: x.absent_reason || null, note: x.note || null, cash_paid: x.cash_paid || null })),
    goods: T.shift_report_goods.filter((g) => g.report_id === id).map((g) => ({ item: g.item, qty: g.qty || '' })) }; };
  // ---- tệp 309: Mở ca đầu giờ (giả như app_ca_mo_xem / app_ca_mo / app_ca_mo_ngay). Chỉ bắt buộc khi window.__MOCA (bài cũ không đổi).
  const MO = () => (T.ca_mo ||= []), NHAN = () => (T.ca_no_nhan ||= []);
  const moTu = () => (window.__MOCA ? '2000-01-01' : '9999-12-31');
  const chainOn = (b) => T.branch_shifts.filter((x) => x.branch_id === b && x.enabled).map((x) => (T.shifts.find((s) => s.id === x.shift_id) || {}).name)
    .filter((n) => n && !/^\s*full\s*time/i.test(n) && shifts().includes(n)).sort((x, y) => shifts().indexOf(x) - shifts().indexOf(y));
  const moTruoc = (r) => { const L = chainOn(r.branch_id); let d = r.work_date, sh = L.filter((n) => shifts().indexOf(n) < shifts().indexOf(r.shift)).pop();
    if (!sh) { const x = new Date(r.work_date + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); d = x.toISOString().slice(0, 10); sh = L[L.length - 1]; }
    if (!sh) return null; const t = T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === d && x.shift === sh);
    return { shift: sh, work_date: d, id: t?.id || null, status: t?.status || null, completed_at: t?.completed_at || null }; };
  const moCho = (t) => !!(t && t.id && t.status !== 'hoan_thanh');
  const moNhan = (id) => (id == null ? 'Quản lý ghi ngoài ca' : (() => { const x = rep(id); return `Ca ${x.shift} ${dd287(x.work_date)}`; })());
  const moChiu = (d) => { const n = NHAN().filter((x) => x.debt_id === d.id && x.kind === 'ngoi').sort((x, y) => ord(rep(y.report_id)).localeCompare(ord(rep(x.report_id))))[0]; return n ? n.report_id : d.report_id ?? null; };
  const moNos = (r) => T.shift_debts.filter((d) => d.branch_id === r.branch_id && (d.grp || 'khach') === 'khach' && !d.closed_at && d.report_id !== r.id && (d.report_id == null || ord(rep(d.report_id)) < ord(r)));
  const moNo = (d, r) => { const o = d.report_id ? rep(d.report_id) : null; const tr = NHAN().filter((x) => x.debt_id === d.id && x.report_id !== r.id).sort((x, y) => ord(rep(y.report_id)).localeCompare(ord(rep(x.report_id))))[0];
    return { id: d.id, table_name: d.table_name, amount: d.amount, kind: d.kind, from_date: o ? o.work_date : String(d.created_at || '').slice(0, 10), from_shift: o?.shift || null,
      chiu_report: moChiu(d), chiu_label: moNhan(moChiu(d)), closed: !!d.closed_at, truoc_kind: tr?.kind || null }; };
  const moXem = (p_report) => {
    const r = rep(p_report), b = T.branches.find((x) => x.id === r.branch_id), t = moTruoc(r), cho = moCho(t), m = MO().find((x) => x.report_id === r.id);
    const bs = T.branch_shifts.find((x) => x.branch_id === r.branch_id && (T.shifts.find((s) => s.id === x.shift_id) || {}).name === r.shift) || {};
    const viec = cho ? [] : T.handover_items.filter((h) => h.branch_id === r.branch_id && h.report_id !== r.id && (m ? m.viec_ids.includes(h.id) : !h.done_at && ord(rep(h.report_id)) < ord(r)))
      .map((h) => ({ id: h.id, content: h.content, from_date: rep(h.report_id).work_date, from_shift: rep(h.report_id).shift, created_by_name: name(h.created_by), done: !!h.done_at }));
    return { report: { id: r.id, branch_id: r.branch_id, branch_code: b.display_code || b.code, work_date: r.work_date, shift: r.shift, start_time: bs.start_time || null, end_time: bs.end_time || null, status: r.status },
      truoc: t, cho, bat_buoc: !m && r.status === 'dang_chot' && r.work_date >= moTu(), viec,
      no: cho || m ? [] : moNos(r).map((d) => moNo(d, r)),
      mo: m ? { opened_by_name: name(m.opened_by), opened_at: m.opened_at, muon: m.muon, truoc_note: m.truoc_note } : null,
      nhan: NHAN().filter((x) => x.report_id === r.id).map((x) => ({ ...moNo(T.shift_debts.find((d) => d.id === x.debt_id), r), nhan: x.kind })) }; };
  const lichVao = (rid, p_branch, p_date, p_shift) => {   // nhân viên theo lịch đã xếp đúng ngày, cơ sở, ca (như app_ca_open)
    const w = T.weeks.find((x) => x.start_date <= p_date && x.end_date >= p_date); if (!w) return;
    const wd = Math.round((new Date(p_date) - new Date(w.start_date)) / 864e5);
    T.weekly_schedule_entries.filter((e) => e.week_id === w.id && e.weekday === wd && e.shift === p_shift && e.branch_id === p_branch && e.state === 'ĐÃ XẾP')
      .forEach((e) => T.shift_report_staff.push({ id: nid('shift_report_staff'), report_id: rid, employee_id: e.employee_id, source: 'lich', role: e.role, worked: 1 }));
  };
  const F = {
    app_ca_mo_xem({ p_report }) { return moXem(p_report); },
    app_ca_mo({ p_report, p_nhan }) {
      const r = rep(p_report); if (MO().some((x) => x.report_id === r.id)) return moXem(r.id);
      if (r.status !== 'dang_chot') throw new Error('Phiếu chốt ca này đã gửi, không mở ca được nữa.');
      const t = moTruoc(r); if (moCho(t)) throw new Error(`Ca ${t.shift} chưa gửi phiếu chốt ca — chờ ca trước gửi rồi mới mở ca.`);
      const ids = moNos(r).map((d) => d.id), got = p_nhan || [];
      if (got.some((x) => !ids.includes(Number(x.debt_id)) || !['ngoi', 'khong'].includes(x.kind))) throw new Error('Danh sách khách nợ đã đổi — tải lại trang rồi kiểm lại.');
      const thieu = ids.filter((i) => !got.some((x) => Number(x.debt_id) === i)).length; if (thieu) throw new Error(`Còn ${thieu} khoản khách nợ chưa kiểm.`);
      got.forEach((x) => NHAN().push({ debt_id: Number(x.debt_id), report_id: r.id, kind: x.kind, by_account: me.account_id, at: now() }));
      MO().push({ report_id: r.id, opened_by: me.account_id, opened_at: now(), muon: false, truoc_note: t && !t.id ? `Ca ${t.shift} ${dd287(t.work_date)} không có phiếu chốt ca` : null,
        viec_ids: T.handover_items.filter((h) => h.branch_id === r.branch_id && h.report_id !== r.id && !h.done_at && ord(rep(h.report_id)) < ord(r)).map((h) => h.id) });
      return moXem(r.id); },
    app_ca_mo_ngay({ p_date, p_branch }) {
      return { tu: moTu(), ds: T.shift_reports.filter((r) => r.work_date === p_date && (!p_branch || r.branch_id === p_branch) && !/^\s*full\s*time/i.test(r.shift)).map((r) => { const m = MO().find((x) => x.report_id === r.id);
        return { report_id: r.id, branch_id: r.branch_id, shift: r.shift, opened_at: m?.opened_at || null, opened_by_name: m ? name(m.opened_by) : null, muon: !!m?.muon,
          n_khong: NHAN().filter((x) => x.report_id === r.id && x.kind === 'khong').length, cho: moCho(moTruoc(r)) }; }) }; },
    app_ca_overview({ p_date }) {
      const out = [];
      for (const b of T.branches.filter((x) => x.status === 'Đang hoạt động').sort((a, c) => a.sort_order - c.sort_order)) {
        for (const bs of T.branch_shifts.filter((x) => x.branch_id === b.id && x.enabled)) {
          const sh = T.shifts.find((s) => s.id === bs.shift_id && s.status === 'Đang sử dụng'); if (!sh) continue;
          const r = T.shift_reports.find((x) => x.branch_id === b.id && x.work_date === p_date && x.shift === sh.name);
          const done = r && r.status === 'hoan_thanh'; const xt = xemTien(b.id, p_date);   // tệp 345: xem_tien sai → 4 ô tiền trống
          out.push({ branch_id: b.id, branch_code: b.display_code || b.code, branch_name: b.name, shift: sh.name, start_time: bs.start_time, end_time: bs.end_time, _o: sh.sort_order, ...(window.__CU345 ? {} : { xem_tien: xt }),   // __CU345: máy chủ cũ chưa trả ô xem_tien
            report_id: r?.id || null, status: r?.status, recon_status: r?.recon_status, created_by: name(r?.created_by), completed_by: name(r?.completed_by), completed_at: r?.completed_at,
            cash_left: done && me.perms.doi_soat ? money(r.id).tm_left : null,
            transfer_left: done && me.perms.doi_soat ? money(r.id).ck_left : null, ck_basis: 'nhan_vien',
            hand_state: r && me.perms.doi_soat ? hand(r.id)?.state ?? null : null, hand_gap: r && me.perms.doi_soat ? hand(r.id)?.gap ?? null : null,
            revenue: done && xt ? eff(r.id).total_revenue : null, cups: done && xt ? eff(r.id).cups : null,
            short_total: r && xt ? MONEY.reduce((a, it) => a + (RES[r.id + '|' + it]?.result === 'thieu' ? RES[r.id + '|' + it].amount : 0), 0) || null : null,
            checks: r ? T.shift_report_checks.filter((c) => c.report_id === r.id).length : 0, has_debt: !!(r && T.shift_debts.some((d) => d.report_id === r.id)) });
        }
      }
      return out.sort((a, c) => 0);
    },
    // tệp 241: nháp phiếu đang chốt, xoá phiếu mở nhầm. window.__matMang / __hetPhien: giả mất mạng / hết phiên
    app_ca_nhap_luu({ p_id, p, p_goc }) {
      thuLoi(); const x = partsOf(p_id).tien; if (!x || x.claimed_by !== me.account_id || x.done_at) return { ok: false, ly_do: 'giu' };
      if (p_goc !== gocOf(rep(p_id))) return { ok: false, ly_do: 'cu' };
      T.ca_nhap = (T.ca_nhap || []).filter((z) => !(z.report_id === p_id && z.account_id === me.account_id)).concat({ report_id: p_id, account_id: me.account_id, data: JSON.parse(JSON.stringify(p)), goc: p_goc }); T.__nhapLan = (T.__nhapLan || 0) + 1; window.__nhapLan = T.__nhapLan; return { ok: true, at: now() };
    },
    app_ca_nhap_doc({ p_id }) {
      const x = partsOf(p_id).tien, r = rep(p_id); if (!x || x.claimed_by !== me.account_id || x.done_at || r.status !== 'dang_chot') return null;
      const n = (T.ca_nhap || []).find((z) => z.report_id === p_id && z.account_id === me.account_id && z.goc === gocOf(r)); return { goc: gocOf(r), nhap: n ? { data: n.data, at: now() } : null };
    },
    app_ca_xoa_nham({ p_id, p_ly_do }) {
      if (!['chu', 'ql_tong'].includes(me.role) && !['chu', 'ql_tong'].includes(me.system_role)) throw new Error('Chỉ Chủ / Quản lý tổng xoá được phiếu mở nhầm.'); if (!String(p_ly_do || '').trim()) throw new Error('Ghi lý do xoá phiếu.');
      const r = rep(p_id); if (r.total_revenue != null || T.shift_report_moves.some((m) => m.report_id === p_id)) throw new Error('Không xoá được: đã có số tiền. Chỉ xoá phiếu đang chốt còn trống.');
      T.shift_reports = T.shift_reports.filter((x) => x.id !== p_id); T.shift_report_staff = T.shift_report_staff.filter((x) => x.report_id !== p_id);
    },
    app_ca_open({ p_branch, p_date, p_shift }) {
      const ex = T.shift_reports.find((x) => x.branch_id === p_branch && x.work_date === p_date && x.shift === p_shift); if (ex) return ex.id;
      const r = { id: nid('shift_reports'), branch_id: p_branch, work_date: p_date, shift: p_shift, status: 'dang_chot', recon_status: 'chua', created_by: me.account_id, created_at: now(), updated_at: now(), updated_by: me.account_id };
      if (p_shift === shifts()[0]) { r.rev_start = p_date + ' 06:45'; r.opening_cash = 1000000; } else r.rev_start = forced(r);
      T.shift_reports.push(r); lichVao(r.id, p_branch, p_date, p_shift);
      return r.id;
    },
    // tệp 335: số dư đầu trùng tiền ca trước của cơ sở khác (chỉ trả tên cơ sở) · chuyển phiếu sang cơ sở đúng (giống máy chủ)
    app_ca_so_du_khac({ p_id, p_amount }) {
      const r = rep(p_id); const sh = shifts(); const a = Number(p_amount);
      if (window.__CS_LOI) throw new Error('Không kết nối được máy chủ.');
      if (!a || a <= 0 || a === 1000000 || r.shift === sh[0]) return [];
      const ps = sh[sh.indexOf(r.shift) - 1];
      const pc = (b) => { const p = T.shift_reports.find((x) => x.branch_id === b && x.work_date === r.work_date && x.shift === ps && x.status === 'hoan_thanh'); return p ? Number(eff(p.id).cash_counted) : null; };
      if (pc(r.branch_id) === a) return [];
      return T.branches.filter((b) => b.id !== r.branch_id && b.status === 'Đang hoạt động' && pc(b.id) === a).map((b) => ({ branch_id: b.id, branch_code: b.display_code || b.code, branch_name: b.name, prev_shift: ps }));
    },
    app_ca_doi_co_so({ p_id, p_branch }) {
      const r = rep(p_id); if (r.status !== 'dang_chot') throw new Error('Phiếu đã gửi, không chuyển được. Nhờ quản lý xử lý.');
      const x = partsOf(p_id).tien; if (!x || x.claimed_by !== me.account_id || x.done_at) throw new Error('Chỉ người đang chốt phiếu này mới chuyển được.');
      if (Number(p_branch) === r.branch_id) throw new Error('Phiếu đang ở cơ sở này rồi.');
      if (T.shift_debts.some((d) => d.report_id === p_id || d.closed_report_id === p_id)) throw new Error('Phiếu này đã ghi khoản nợ hoặc khách trả nợ. Bỏ các khoản đó rồi chuyển, hoặc nhờ quản lý.');
      const tid = F.app_ca_open({ p_branch: Number(p_branch), p_date: r.work_date, p_shift: r.shift }); const t = rep(tid);
      const bt = (() => { const b = T.branches.find((z) => z.id === Number(p_branch)) || {}; return b.display_code || b.code; })();
      if (t.status !== 'dang_chot') throw new Error(`Phiếu ca ${r.shift} ở ${bt} đã gửi. Nhờ quản lý xử lý.`);
      const khac = Object.values(partsOf(tid)).find((z) => z && z.claimed_by && z.claimed_by !== me.account_id);
      if (khac) throw new Error(`${name(khac.claimed_by)} đang chốt ca ${r.shift} ở ${bt}. Hỏi người đó, hoặc nhờ quản lý.`);
      const K = ['total_revenue', 'pos_cash', 'pos_transfer', 'reported_transfer', 'cash_counted', 'ipos_opening', 'pos_debt', 'pos_diff', 'cups'];
      if (K.some((k) => t[k] != null) || T.shift_report_moves.some((m) => m.report_id === tid)) throw new Error(`Phiếu ca ${r.shift} ở ${bt} đã có người nhập số. Nhờ quản lý xử lý.`);
      [...K, 'opening_note', 'diff_note', 'transfer_note', 'rev_end'].forEach((k) => { t[k] = r[k] ?? null; r[k] = null; });
      if (r.shift !== shifts()[0]) { t.opening_cash = r.opening_cash ?? null; r.opening_cash = null; }
      T.shift_report_moves.filter((m) => m.report_id === p_id).forEach((m) => { m.report_id = tid; });
      T.shift_report_photos.filter((p) => p.report_id === p_id && p.kind === 'ipos').forEach((p) => { p.report_id = tid; });
      T.handover_items.filter((h) => h.report_id === p_id && !h.task_id && !h.done_at).forEach((h) => { h.report_id = tid; h.branch_id = Number(p_branch); });
      T.shift_report_staff = T.shift_report_staff.filter((z) => z.report_id !== p_id); lichVao(p_id, r.branch_id, r.work_date, r.shift);
      const ps = partsOf(p_id); ['tien', 'nhan_su', 'nhan_hang'].forEach((k) => { if (ps[k] && ps[k].claimed_by === me.account_id && !ps[k].done_at) delete ps[k]; });
      T.ca_nhap = (T.ca_nhap || []).filter((z) => !(z.report_id === p_id && z.account_id === me.account_id));
      r.updated_at = now(); t.updated_at = now(); r.__so = (r.__so || 0) + 1; t.__so = (t.__so || 0) + 1;
      F.app_ca_part_claim({ p_id: tid, p_part: 'tien', p_force: false }); F.app_ca_part_claim({ p_id: tid, p_part: 'nhan_su', p_force: false });
      (T.__doiCoSo = T.__doiCoSo || []).push({ from: p_id, to: tid });
      return tid;
    },
    app_ca_get({ p_id }) {
      const r = rep(p_id); const b = T.branches.find((x) => x.id === r.branch_id); const s = shifts();
      const ps = s[s.indexOf(r.shift) - 1];
      const prev = ps ? T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === ps) : null;
      const emp = (id) => T.employees.find((e) => e.id === id) || {};
      const before = (o) => ord(o) < ord(r);
      const ds = !!me.perms.doi_soat; const hidePrev = false;   // bước 41: bỏ đếm mù
      let h = hand(r.id); if (h && hidePrev) h = { ...h, prev_cash: null, gap: null, hidden: true };
      const ns = s[s.indexOf(r.shift) + 1]; const nx = ns ? T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === ns) : null;
      const hideOwn = false && nx;   // bước 41
      const o = { ...r, cash_hand: h, tol: TOL, ...(hideOwn ? { cash_counted: null, cash_hidden: true } : {}), branch_code: b.display_code || b.code, branch_name: b.name, first_shift: s[0], second_shift: s[1],
        created_by_name: name(r.created_by), completed_by_name: name(r.completed_by), recon_by_name: name(r.recon_by), updated_by_name: name(r.updated_by),
        prev: ps ? { shift: ps, id: prev?.id, status: prev?.status, cash_counted: hidePrev ? null : prev?.status === 'hoan_thanh' ? eff(prev.id).cash_counted : prev?.cash_counted, rev_end: prev?.status === 'hoan_thanh' ? eff(prev.id).rev_end : prev?.rev_end } : null,
        money_items: MONEY, results: Object.fromEntries(MONEY.filter((it) => RES[r.id + '|' + it]).map((it) => [it, RES[r.id + '|' + it]])),
        shortfalls: SF.filter((k) => k.report_id === r.id && k.status !== 'huy').map((k) => ({ ...k, employee: `${emp(k.employee_id).code} – ${emp(k.employee_id).name}` })),
        money: r.status === 'hoan_thanh' && me.perms.doi_soat ? money(r.id) : null,
        // tệp 356: kết quả khớp / lệch cho người có tên trong ca hoặc người gửi phiếu (trang Chốt ca thành công); window.__CU356 = máy chủ chưa chạy tệp 356
        ...(r.status === 'hoan_thanh' && !window.__CU356 && (r.completed_by === me.account_id || T.shift_report_staff.some((x) => x.report_id === r.id && x.employee_id === me.employee_id))
          ? (({ tm_left, ck_left, bank_ok, bank_received }) => ({ ket_qua: { tm_left, ck_left, bank_ok, bank_received } }))(money(r.id)) : {}),
        moves: T.shift_report_moves.filter((m) => m.report_id === r.id),
        staff: T.shift_report_staff.filter((x) => x.report_id === r.id).map((x) => ({ ...x, code: emp(x.employee_id).code, name: emp(x.employee_id).name, rank: emp(x.employee_id).rank, pay_cash: !!emp(x.employee_id).pay_cash,
          sched: x.source === 'lich' ? ((T.sched_fx || []).find((f) => f.employee_id === x.employee_id) || null) : null })),
        recon_debts: (T.shift_debts || []).filter((d) => d.gap_report === r.id).map((d) => ({ id: d.id, name: d.table_name, phone: d.phone || null, amount: d.amount, item: d.gap_item, closed: !!d.closed_at, collect_kind: d.collect_kind || null, by: 'admin – Chủ' })),
        handover: T.handover_items.filter((h) => h.report_id === r.id).map((h) => ({ ...h, created_by_name: name(h.created_by) })),
        move_notes: r.status === 'hoan_thanh' ? moveNotes(r.id) : null,   // bước 120
        carried: T.handover_items.filter((h) => h.branch_id === r.branch_id && h.report_id !== r.id && before(rep(h.report_id)) && (!h.done_at || h.done_report_id === r.id))
          .map((h) => ({ ...h, from_date: rep(h.report_id).work_date, from_shift: rep(h.report_id).shift, created_by_name: name(h.created_by), done_by_name: name(h.done_by) })),
        goods: T.shift_report_goods.filter((g) => g.report_id === r.id), photos: T.shift_report_photos.filter((p) => p.report_id === r.id && !(hideOwn && p.kind === 'ipos')),
        debts: T.shift_debts.filter((d) => d.report_id === r.id),
        open_debts: T.shift_debts.filter((d) => d.branch_id === r.branch_id && d.report_id !== r.id && (d.report_id == null || before(rep(d.report_id))) && (!d.closed_at || d.closed_report_id === r.id))
          .map((d) => (d.report_id == null ? { ...d, by_ql: true, from_date: (d.created_at || '').slice(0, 10), from_shift: null, closed_by_name: name(d.closed_by) } : { ...d, from_date: rep(d.report_id).work_date, from_shift: rep(d.report_id).shift, closed_by_name: name(d.closed_by) }))
          .map((d) => ({ ...d, ...noiGia(d) })),   // tệp 287: nơi · ai ghi · giờ (như app__no_noi / app__no_thu)
        checks: Object.fromEntries(T.shift_report_checks.filter((c) => c.report_id === r.id).map((c) => [c.item, { by: name(c.checked_by), at: c.checked_at }])),
        check_items: ITEMS, end_at: `${r.work_date} 23:00`, can_xoa_nham: ['chu', 'qlt', 'ql_tong'].includes(me.system_role || me.role) && r.status === 'dang_chot', tm_ids: T.shift_report_staff.filter((x) => x.report_id === r.id && (emp(x.employee_id).pay_cash || emp(x.employee_id).is_outsider || (emp(x.employee_id).status === 'Ngừng làm' && x.source !== 'lich'))).map((x) => x.employee_id), forced_start: forced(r), can_edit: r.status === 'dang_chot', can_recon: !!me.perms.doi_soat && r.status === 'hoan_thanh' && !(me.role !== 'chu' && new URLSearchParams(location.search).get('noassign')), recon_note: me.role !== 'chu' && new URLSearchParams(location.search).get('noassign') && r.status === 'hoan_thanh' ? 'Chỉ quản lý đối soát cơ sở này (Bảng phân công), Quản lý tổng hoặc Chủ kiểm tra / sửa được phiếu này.' : null, can_reopen: !!me.perms.mo_lai_phieu_ca && r.status === 'hoan_thanh' };
      // tệp 345: người ngoài ca (&ngoaica=1) → ẩn cả phần tiền, phiếu đang chốt lẫn đã gửi (như app__ca_get_loc mới)
      return anTien(r) ? { ...o, ket_qua: undefined, an_tien: true, an_bot: true, an_doanh_thu: true, moves: [], move_notes: [], debts: [], open_debts: [], recon_debts: [], results: {},
        ...Object.fromEntries(TIEN_AN.map((k) => [k, null])), staff: o.staff.map((x) => ({ ...x, pay_cash: 0, cash_paid: null, time_in: null, time_out: null })),
        shortfalls: o.shortfalls.filter((k) => Number(k.employee_id) === Number(me.employee_id)) } : o;
    },
    app_ca_save({ p_id, p }) {
      thuLoi(); const r = needEdit(p_id); const f = forced(r); r.__so = (r.__so || 0) + 1; T.ca_nhap = (T.ca_nhap || []).filter((z) => z.report_id !== p_id);
      Object.assign(r, { rev_start: f || p.rev_start, rev_end: p.rev_end, total_revenue: p.total_revenue, pos_cash: p.pos_cash, pos_transfer: p.pos_transfer, reported_transfer: p.reported_transfer,
        cash_counted: p.cash_counted, opening_cash: r.shift === shifts()[0] ? 1000000 : (p.ipos_opening ?? r.opening_cash ?? null), opening_note: p.opening_note || null, ipos_opening: 'ipos_opening' in p ? p.ipos_opening : r.ipos_opening, cups: p.cups, goods_status: p.goods_status || r.goods_status || 'khong', goods_note: p.goods_note, updated_at: now(), updated_by: me.account_id,
        // bước 41
        pos_debt: 'pos_debt' in p ? p.pos_debt : r.pos_debt, pos_diff: 'pos_diff' in p ? p.pos_diff : r.pos_diff, diff_note: 'diff_note' in p ? p.diff_note : r.diff_note, transfer_note: 'transfer_note' in p ? p.transfer_note : r.transfer_note });
      T.shift_report_moves = T.shift_report_moves.filter((m) => m.report_id !== r.id).concat(p.moves.map((m, i) => ({ id: 1000 + Math.random(), report_id: r.id, ...m, sort_order: i })));
      T.shift_report_staff = T.shift_report_staff.filter((m) => m.report_id !== r.id).concat(p.staff.map((m) => ({ id: Math.random(), report_id: r.id, ...m, worked: m.worked ? 1 : 0 })));
      T.shift_report_goods = T.shift_report_goods.filter((m) => m.report_id !== r.id).concat(p.goods.filter((g) => g.item).map((g) => ({ id: Math.random(), report_id: r.id, ...g })));
      const keepH = p.handover.filter((h) => h.id).map((h) => h.id);
      T.handover_items = T.handover_items.filter((h) => h.report_id !== r.id || h.task_id || keepH.includes(h.id));
      const giu = T.handover_items.filter((x) => x.report_id === r.id && x.task_id && ((p.handover_xoa || []).includes(x.id) || p.handover.some((h) => h.id === x.id && h.content.trim() !== x.content))).map((x) => ({ id: x.id, content: x.content, task_id: x.task_id }));   // tệp 244
      const hIds = p.handover.map((h) => { if (!h.content.trim()) return null; if (h.id) { const o = T.handover_items.find((x) => x.id === h.id); if (o && !o.task_id) o.content = h.content.trim(); return h.id; } const id = nid('handover_items'); T.handover_items.push({ id, branch_id: r.branch_id, report_id: r.id, content: h.content.trim(), created_by: me.account_id, created_at: now() }); return id; });
      const keepD = p.debts.filter((d) => d.id).map((d) => d.id);
      T.shift_debts = T.shift_debts.filter((d) => d.report_id !== r.id || d.closed_at || keepD.includes(d.id));
      const dIds = p.debts.map((d) => { if (!d.table_name.trim()) return null; if (d.id) { Object.assign(T.shift_debts.find((x) => x.id === d.id), { table_name: d.table_name, amount: d.amount || 0, note: d.note, grp: d.grp || 'khach', ...(d.kind ? { kind: d.kind } : {}) }); return d.id; } const id = nid('shift_debts'); T.shift_debts.push({ id, branch_id: r.branch_id, report_id: r.id, table_name: d.table_name, amount: d.amount || 0, note: d.note, kind: ['muon', 'ck'].includes(d.kind) ? d.kind : 'bill', grp: ['khach', 'kho', 'khac'].includes(d.grp) ? d.grp : 'khach', created_by: me.account_id, created_at: now() }); return id; });
      return { at: now(), rev_start: r.rev_start, handover_ids: hIds, debt_ids: dIds, handover_giu: giu, goc: gocOf(r) };
    },
    app_ca_debt_kind({ p_debt, p_kind }) {   // bước 89
      const d = T.shift_debts.find((x) => x.id === p_debt); if (!d || d.closed_at) throw new Error('Khoản nợ đã thu.'); if (!['bill', 'muon', 'ck'].includes(p_kind)) throw new Error('Loại nợ không đúng.'); d.kind = p_kind;
    },
    app_ca_cash_mode({ p_id, p_mode, p_counted }) {   // bước 88
      const r = rep(p_id); if (!['ca', 'ngay'].includes(p_mode)) throw new Error('Chọn cách thu.'); if (r.recon_status === 'hoan_thanh') throw new Error('Ca đã hoàn thành đối soát.');
      Object.assign(r, { cash_mode: p_mode, ql_counted: p_mode === 'ca' ? (p_counted ?? null) : null });
    },
    app_ca_complete({ p_id, __only }) {
      const r = needEdit(p_id); const f = forced(r); if (f) r.rev_start = f;
      if (!__only && need(p_id).some((k) => !partsOf(p_id)[k]?.done_at)) throw new Error('Phiếu chốt ca đã chia phần việc: còn phần chưa bấm Xong.');
      if (__only !== 'nhan_su') {
      const miss = [];
      if (r.opening_cash == null) miss.push('Đếm nhận két đầu ca');
      if (r.ipos_opening == null) miss.push('Số dư đầu trên phiếu iPOS');
      if (!r.rev_start || !r.rev_end) miss.push('giờ doanh thu');
      for (const k of ['total_revenue', 'pos_cash', 'pos_transfer', 'reported_transfer', 'cash_counted', 'cups', 'goods_status']) if ((r[k] === null || r[k] === undefined) && !(k === 'cups' && T.__ktState?.(r.id)?.need)) miss.push(k);   // bước 49: cơ sở dùng Fabi lấy số cốc theo file
      if (!T.shift_report_photos.some((p) => p.report_id === r.id && p.kind === 'ipos')) miss.push('Ảnh phiếu chốt ca iPOS');
      if (miss.length) throw new Error('Còn thiếu: ' + miss.join(', ') + '.');
      if (r.rev_end <= r.rev_start) throw new Error('Giờ kết thúc doanh thu phải sau giờ bắt đầu.');
      const debtNew = T.shift_debts.filter((d) => d.report_id === r.id && (!d.kind || d.kind === 'bill')).reduce((a, d) => a + (d.amount || 0), 0);
      if (r.total_revenue !== r.pos_cash + r.pos_transfer + debtNew) throw new Error('Mục 1 (Tổng doanh thu) phải bằng Mục 2 + Mục 3 + Công nợ phát sinh.');
      const h = hand(r.id);
      if (h && h.state === 'can_dem_lai') throw new Error(`Tiền nhận két lệch két cuối ca ${h.prev_shift}. Hãy cùng 1 người ca ${h.prev_shift} đếm lại và nhập số đếm lại trước khi hoàn thành.`);
      if (r.goods_status === 'thieu' && !T.shift_report_goods.some((g) => g.report_id === r.id)) throw new Error('Nhập hàng THIẾU: hãy ghi mặt hàng.');
      if (T.shift_report_moves.some((m) => m.report_id === r.id && (!m.amount || !m.note))) throw new Error('Mỗi dòng thu chi cần số tiền khác 0 và nội dung.');
      // bước 41: kiểm tra theo phiếu Fabi (như app__ca_part_check)
      if (r.pos_debt == null || r.pos_diff == null) throw new Error('Phần TIỀN còn thiếu: Nợ / Tiền chênh lệch (phiếu Fabi).');
      if (r.total_revenue !== r.pos_cash + r.pos_transfer + r.pos_debt) throw new Error('Chuyển khoản + Tiền mặt + Nợ phải bằng Doanh thu NET.');
      if (debtNew !== r.pos_debt) throw new Error('Tổng các bàn nợ phải bằng dòng Nợ trên phiếu Fabi.');
      const cl = (k) => T.shift_debts.filter((d) => d.closed_report_id === r.id && d.collect_kind === k).reduce((a, d) => a + d.amount, 0);
      const clBill = T.shift_debts.filter((d) => d.closed_report_id === r.id && d.collect_kind === 'tien_mat' && (!d.kind || d.kind === 'bill') && String(r.work_date) < '2026-11-15').reduce((a, d) => a + d.amount, 0);   // bước 96: từ 15/11 Fabi không ghi khách trả nợ
      if (r.cash_counted - r.ipos_opening - r.pos_cash - clBill !== r.pos_diff) throw new Error('Tổng tiền − Số dư đầu − Tiền mặt khác Tiền chênh lệch trên phiếu.');
      // bước 84: lệch tiền mặt / chuyển khoản / số dư đầu không bắt ghi lý do — quản lý tự chốt khi đối soát
      if (T.shift_debts.some((d) => d.report_id === r.id && (d.kind === 'muon' || d.kind === 'ck') && !String(d.table_name || '').trim())) throw new Error('Nợ TM / Nợ CK: ghi tên khách.');
      }
      if (__only !== 'tien') for (const s of T.shift_report_staff.filter((x) => x.report_id === r.id)) {
        if (s.worked && (!s.time_in || !s.time_out)) throw new Error('Nhập giờ đến và giờ về của NV ' + s.employee_id + '.');
        if (!s.worked && !s.absent_reason) throw new Error('Ghi lý do nghỉ của NV ' + s.employee_id + '.');
      }
      if (__only) return;
      Object.assign(r, { status: 'hoan_thanh', completed_by: me.account_id, completed_at: now() });
      const AUTO = { tien: ['thoi_gian', 'doanh_thu', 'tien_mat', 'chuyen_khoan', 'thu_chi', 'cong_no'], nhan_su: ['nhan_su', 'ban_giao'], nhan_hang: ['nhap_hang'] };
      const items = [];   // bước 44: bỏ tự đối soát khi quản lý tự gửi (AUTO giữ để tham khảo)
      void AUTO;
      const kt = T.__ktState ? T.__ktState(p_id) : null;
      if ((!kt || kt.ready) && !(T.delivery_invoices || []).some((d) => d.received_report_id === p_id)) items.push('nhap_hang');
      for (const it of new Set(items)) if (!T.shift_report_checks.some((c) => c.report_id === p_id && c.item === it)) T.shift_report_checks.push({ report_id: p_id, item: it, checked_by: me.account_id, checked_at: now() });
    },
    // Bước 32: phần việc của phiếu
    app_ca_parts({ p_id }) {
      const r = rep(p_id); const ps = partsOf(p_id); const nd = need(p_id);
      return { status: r.status, me: me.account_id, can_claim: true, is_ql: !!me.perms.doi_soat, end_at: r.work_date + ' 12:30', remind_at: r.work_date + ' 12:00',
        parts: ['tien', 'nhan_su', 'nhan_hang'].map((k) => { const x = ps[k] || {}; return { part: k, label: PLBL[k], need: nd.includes(k), claimed_by: x.claimed_by || null,
          claimed_name: name(x.claimed_by), claimed_at: x.claimed_at || null, mine: !!x.claimed_by && x.claimed_by === me.account_id, done_at: x.done_at || null,
          done_name: name(x.done_by), done_ql: !!x.done_ql, prev_name: name(x.prev_by) }; }) };
    },
    app_ca_part_claim({ p_id, p_part, p_force }) {
      needEdit(p_id); const ps = partsOf(p_id); const x = ps[p_part] || {};
      if (x.claimed_by && x.claimed_by !== me.account_id && !p_force) throw new Error(`Phần ${PLBL[p_part]} đã có người nhận. Muốn làm thay, bấm "Nhận lại phần này".`);
      if (x.claimed_by !== me.account_id) ps[p_part] = { claimed_by: me.account_id, claimed_at: now(), prev_by: x.claimed_by || null };
      return F.app_ca_parts({ p_id });
    },
    app_ca_part_release({ p_id, p_part }) { needEdit(p_id); delete partsOf(p_id)[p_part]; return F.app_ca_parts({ p_id }); },
    app_ca_part_done({ p_id, p_part, p_on, p_as_staff }) {
      needEdit(p_id); const x = partsOf(p_id)[p_part];
      if (!x || x.claimed_by !== me.account_id) throw new Error('Chỉ người nhận phần bấm Xong được.');
      if (p_on === false) { Object.assign(x, { done_at: null, done_by: null, done_ql: false }); return { completed: false }; }
      if (p_part !== 'nhan_hang') F.app_ca_complete({ p_id, __only: p_part });
      Object.assign(x, { done_at: now(), done_by: me.account_id, done_ql: !!me.perms.doi_soat && !p_as_staff });
      const left = need(p_id).filter((k) => !partsOf(p_id)[k]?.done_at);
      if (!left.length) F.app_ca_complete({ p_id });
      return { completed: !left.length, left: left.map((k) => PLBL[k]) };
    },
    app_ca_submit_unified({ p_id, p_gaps }) {
      for (const g of Object.values(p_gaps || {})) if (g.action === 'chia' && !(g.people || []).length) throw new Error('Tích người phải chịu khoản thiếu, rồi gửi lại.');   // tệp 238
      F.app_ca_part_done({p_id,p_part:'tien',p_on:true});
      const result = F.app_ca_part_done({p_id,p_part:'nhan_su',p_on:true});
      const kt = T.__ktState ? T.__ktState(p_id) : null;
      const self = !!me.perms.doi_soat && (!kt || kt.ready);
      if (result.completed && self) {
        const r = rep(p_id); const m = money(p_id);
        for (const it of ITEMS) if (!T.shift_report_checks.some((c) => c.report_id === p_id && c.item === it)) T.shift_report_checks.push({report_id:p_id,item:it,checked_by:me.account_id,checked_at:now()});
        for (const it of MONEY) { const gap = it === 'tien_mat' ? m.tm_left : it === 'chuyen_khoan' ? m.ck_left : 0; RES[p_id+'|'+it] = {result:gap<0?'thieu':gap>0?'thua':'khop',amount:Math.abs(gap),by:name(me.account_id),at:now()}; }
        Object.assign(r,{self_reconciled:true,recon_status:'hoan_thanh',recon_by:me.account_id,recon_at:now()});
      }
      return {...result,self_reconciled:self};
    },
    app_ca_handover_done({ p_item, p_report, p_done }) { needEdit(p_report); const h = T.handover_items.find((x) => x.id === p_item); Object.assign(h, p_done ? { done_at: now(), done_by: me.account_id, done_report_id: p_report } : { done_at: null, done_by: null, done_report_id: null }); },
    app_ca_loans_open() {
      return T.shift_debts.filter((d) => d.kind === 'muon' && !d.closed_at).map((d) => { const o = rep(d.report_id); const b = T.branches.find((x) => x.id === d.branch_id) || {};
        return { id: d.id, branch_id: d.branch_id, branch: b.display_code || b.code, name: d.table_name, amount: d.amount, note: d.note, date: o.work_date, shift: o.shift, report_id: o.id, days: 0, by: 'Nhân viên thử' }; });
    },
    app_ca_recon_debt({ p_report, p_item, p_name, p_phone, p_amount, p_note }) {
      if (!(p_name || '').trim()) throw new Error('Ghi tên / bàn khách nợ.'); if (!(p_amount > 0)) throw new Error('Nhập số tiền nợ lớn hơn 0.');
      const r = rep(p_report); const id = Math.max(0, ...T.shift_debts.map((x) => x.id)) + 1;
      T.shift_debts.push({ id, branch_id: r.branch_id, report_id: null, table_name: p_name.trim(), phone: p_phone || null, amount: p_amount, note: (p_note || '') + ' · ghi nhận ở đối soát ca ' + r.shift, kind: 'bill', created_at: r.work_date + ' 09:00:00', gap_report: p_report, gap_item: p_item });
      return id;
    },
    app_ca_recon_debt_delete({ p_id }) { T.shift_debts = T.shift_debts.filter((x) => x.id !== p_id); },
    app_ca_debt_collect_part({ p_debt, p_report, p_kind, p_amount, p_note }) {
      const d = T.shift_debts.find((x) => x.id === p_debt); if (!d || d.closed_at) throw new Error('Khoản nợ này đã được thu hoặc không còn.');
      if (!(p_amount > 0)) throw new Error('Nhập số tiền khách trả lớn hơn 0.'); if (p_amount > d.amount) throw new Error('Khách trả nhiều hơn số nợ.');
      needEdit(p_report);
      Object.assign(d, { closed_at: now(), closed_by: me.account_id, closed_report_id: p_report, close_note: p_note || 'Đã thu', collect_kind: p_kind });
      if (p_amount < d.amount) T.shift_debts.push({ id: Math.max(...T.shift_debts.map((x) => x.id)) + 1, branch_id: d.branch_id, report_id: p_report, table_name: d.table_name, phone: d.phone || null,
        amount: d.amount - p_amount, kind: p_kind === 'chuyen_khoan' ? 'ck' : 'muon', grp: d.grp || 'khach', family: d.family || 0, rest_of: d.id, note: 'Còn thiếu khi trả nợ', created_at: now(), closed_at: null });
      if (window.__matTraLoi) { window.__matTraLoi = false; throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }   // đã ghi xong nhưng mất câu trả lời
    },
    app_ca_debt_collect({ p_debt, p_report, p_kind, p_note }) { needEdit(p_report); const d = T.shift_debts.find((x) => x.id === p_debt);
      if (p_kind === null) { if (T.shift_debts.some((x) => x.rest_of === p_debt && x.closed_at)) throw new Error('Phần còn thiếu của khoản này (nợ mới) đã được trả — bỏ trả khoản đó trước.'); T.shift_debts = T.shift_debts.filter((x) => !(x.rest_of === p_debt && !x.closed_at)); } Object.assign(d, p_kind === null ? { closed_at: null, closed_by: null, closed_report_id: null, close_note: null, collect_kind: null } : { closed_at: now(), closed_by: me.account_id, closed_report_id: p_report, close_note: p_note || 'Đã thu', collect_kind: p_kind }); },
    app_ca_photo_add({ p_id, p_path, p_kind }) { needEdit(p_id); const id = nid('shift_report_photos'); T.shift_report_photos.push({ id, report_id: p_id, path: p_path, kind: p_kind || 'hang' }); return id; },
    app_ca_cash_receive({ p_id, p_amount }) {
      const r = needEdit(p_id); const sh = shifts();
      if (r.shift === sh[0]) throw new Error('Ca đầu ngày nhận 1.000.000đ cố định — không cần đếm nhận két.');
      if (r.opening_cash != null) throw new Error('Ca này đã nhập tiền nhận két. Nếu lệch, hãy cùng người ca trước đếm lại.');
      if (p_amount == null || p_amount < 0) throw new Error('Nhập số tiền đếm được trong két.');
      const prev = T.shift_reports.find((x) => x.branch_id === r.branch_id && x.work_date === r.work_date && x.shift === sh[sh.indexOf(r.shift) - 1]);
      if (prev && prev.status !== 'hoan_thanh') throw new Error(`Ca ${prev.shift} chưa bấm HOÀN THÀNH phiếu chốt ca. Người ca ${prev.shift} đếm két, hoàn thành phiếu trước, sau đó bạn mới đếm nhận két.`);
      Object.assign(r, { opening_cash: p_amount, open_first_count: p_amount, open_counted_by: me.account_id, open_counted_at: now() });
      return hand(r.id);
    },
    app_ca_cash_recount({ p_id, p_amount, p_giver }) {
      const r = needEdit(p_id); const h = hand(r.id);
      if (!h || h.state !== 'can_dem_lai') throw new Error('Chỉ đếm lại khi tiền nhận két lệch két cuối ca trước (và chưa đếm lại lần nào).');
      if (p_amount == null || p_amount < 0) throw new Error('Nhập số tiền 2 người cùng đếm lại.');
      if (!p_giver) throw new Error('Chọn người ca trước cùng đếm lại.');
      if (h.prev_staff.length && !h.prev_staff.some((x) => x.id === p_giver)) throw new Error(`Người cùng đếm lại phải là nhân viên làm ca ${h.prev_shift}.`);
      Object.assign(r, { opening_cash: p_amount, open_giver_emp: p_giver, open_recount_at: now() });
      const h2 = hand(r.id); if (h2.state === 'lech') window.__LOG.push(['notify', 'Bàn giao két bị lệch', h2.gap]);
      return h2;
    },
    // bước 121: lưu cả gói phần tiền (1 lý do, lỗi thì hoàn tác hết — giống app_ca_recon_apply)
    app_ca_recon_apply({ p_id, p_changes, p_reason }) {
      const c = p_changes || {};
      const has = (c.fields && Object.keys(c.fields).length) || ['debts', 'paid', 'to_exchange', 'photos'].some((k) => (c[k] || []).length);
      if (!has) return { changed: false };
      const kt = T.__ktState ? T.__ktState(p_id) : null;
      if (kt?.need && !kt.ready) throw new Error('Phiếu chờ kế toán: còn thiếu ' + kt.missing.join(', ') + '.');
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa trước khi lưu.');
      const sT = JSON.stringify(T); const sR = JSON.stringify(RECON); const sRes = JSON.stringify(RES); const nLog = RLOG.length;
      try {
        const M = ['thoi_gian', 'doanh_thu', 'cong_no', 'thu_chi', 'tien_mat', 'chuyen_khoan']; const r = rep(p_id);
        T.shift_report_checks = T.shift_report_checks.filter((x) => !(x.report_id === p_id && M.includes(x.item)));
        M.forEach((it) => { delete RES[p_id + '|' + it]; });
        if (r.recon_status === 'hoan_thanh') r.recon_status = 'mo_lai';
        if (c.fields && Object.keys(c.fields).length) this.app_ca_recon_save({ p_id, p: c.fields, p_reason });
        for (const x of c.debts || []) {
          if (x.op === 'set') { const did = this.app_ca_recon_debt_set({ p_report: p_id, p_debt: x.id, p_kind: x.kind, p_name: x.name, p_amount: x.amount, p_note: x.note, p_reason, p_from: x.from }); if (['khach', 'kho', 'khac'].includes(x.grp)) T.shift_debts.find((d) => d.id === did).grp = x.grp; }
          else if (x.op === 'remove') this.app_ca_recon_debt_remove({ p_report: p_id, p_debt: x.id, p_reason });
          else throw new Error('Thao tác khách nợ không hợp lệ.');
        }
        for (const x of c.paid || []) {
          if (x.op === 'collect') this.app_ca_recon_debt_collect({ p_report: p_id, p_debt: x.debt, p_kind: x.kind, p_amount: x.amount, p_reason });
          else if (x.op === 'update') this.app_ca_recon_debt_update({ p_report: p_id, p_debt: x.debt, p_kind: x.kind, p_amount: x.amount, p_reason });
          else if (x.op === 'uncollect') this.app_ca_recon_debt_uncollect({ p_report: p_id, p_debt: x.debt, p_reason });
          else throw new Error('Thao tác khách trả nợ không hợp lệ.');
        }
        for (const d of c.to_exchange || []) this.app_ca_recon_debt_to_exchange({ p_report: p_id, p_debt: d, p_reason });
        for (const x of c.photos || []) { if (x.op === 'add') this.app_ca_recon_photo_add({ p_id, p_path: x.path, p_reason }); else this.app_ca_recon_photo_del({ p_photo: x.id, p_reason }); }
        return { changed: true };
      } catch (e) {
        const oT = JSON.parse(sT); Object.keys(T).forEach((k) => { delete T[k]; }); Object.assign(T, oT);
        const oR = JSON.parse(sR); Object.keys(RECON).forEach((k) => { delete RECON[k]; }); Object.assign(RECON, oR);
        const oS = JSON.parse(sRes); Object.keys(RES).forEach((k) => { delete RES[k]; }); Object.assign(RES, oS);
        RLOG.length = nLog; throw e;
      }
    },
    // bước 119: Khách mượn → Khách CK rút tiền mặt
    app_ca_recon_debt_to_exchange({ p_report, p_debt, p_reason }) {
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa ở cuối trang trước.');
      const d = T.shift_debts.find((x) => x.id === p_debt && x.report_id === p_report && x.kind === 'muon'); if (!d) throw new Error('Không tìm thấy khoản Khách mượn của ca này.');
      if (!RECON[p_report]) RECON[p_report] = snap(p_report);
      const k = 'k' + Date.now(); const note = 'Khách CK rút tiền mặt – ' + d.table_name;
      RECON[p_report].moves = [...(RECON[p_report].moves || []), { kind: 'tien_mat', amount: -d.amount, note, exchange_key: k }, { kind: 'chuyen_khoan', amount: d.amount, note, exchange_key: k }];
      T.shift_debts = T.shift_debts.filter((x) => x !== d);
      RLOG.push({ report_id: p_report, action: 'sua', field: 'moves', reason: p_reason, by: name(me.account_id), at: now() });
    },
    // bước 119: quản lý sửa Bàn giao + ảnh phiếu Fabi ở bước Kiểm tra
    app_ca_recon_handover_save({ p_id, p_items, p_reason }) {
      const r = rep(p_id); const keep = (p_items || []).filter((h) => h.id).map((h) => h.id);
      const cur = T.handover_items.filter((h) => h.report_id === p_id && !h.task_id);
      const changed = cur.some((h) => !keep.includes(h.id)) || (p_items || []).some((h) => (h.content || '').trim() && (!h.id || (cur.find((x) => x.id === h.id) || {}).content !== h.content.trim()));
      if (!changed) return { ids: keep };
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa bàn giao.');
      T.handover_items = T.handover_items.filter((h) => h.report_id !== p_id || h.task_id || keep.includes(h.id));
      const ids = (p_items || []).filter((h) => (h.content || '').trim()).map((h) => { if (h.id) { T.handover_items.find((x) => x.id === h.id).content = h.content.trim(); return h.id; } const id = nid('handover_items'); T.handover_items.push({ id, branch_id: r.branch_id, report_id: p_id, content: h.content.trim(), created_by: me.account_id, created_at: now() }); return id; });
      RLOG.push({ report_id: p_id, action: 'sua', field: 'handover', reason: p_reason, by: name(me.account_id), at: now() });
      return { ids };
    },
    app_ca_recon_photo_add({ p_id, p_path, p_reason }) { if (!String(p_reason || '').trim()) throw new Error('Ghi lý do thêm ảnh.'); const id = nid('shift_report_photos'); T.shift_report_photos.push({ id, report_id: p_id, path: p_path, kind: 'ipos' }); return id; },
    app_ca_recon_photo_del({ p_photo, p_reason }) {
      const ph = T.shift_report_photos.find((x) => x.id === p_photo); if (!String(p_reason || '').trim()) throw new Error('Ghi lý do xoá ảnh.');
      if (T.shift_report_photos.filter((x) => x.report_id === ph.report_id && x.kind === 'ipos').length <= 1) throw new Error('Phiếu phải còn ít nhất 1 ảnh phiếu Fabi — thêm ảnh đúng trước rồi mới xoá ảnh này.');
      T.shift_report_photos = T.shift_report_photos.filter((x) => x !== ph);
    },
    app_ca_photo_del({ p_photo }) { const ph = T.shift_report_photos.find((x) => x.id === p_photo); needEdit(ph.report_id); T.shift_report_photos = T.shift_report_photos.filter((x) => x !== ph); return ph.path; },
    // bước 56: sửa 1 mục đã đối soát → chỉ mục đó mở lại
    app_ca_item_reopen({ p_id, p_item, p_reason }) {
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');
      const r = rep(p_id); if ((T.__autoLock?.[p_id] || []).includes(p_item) && me.role !== 'chu') throw new Error('Mục này web đã tự đối soát — chỉ Chủ mở lại được.');
      delete RES[p_id + '|' + p_item]; T.shift_report_checks = T.shift_report_checks.filter((c) => !(c.report_id === p_id && c.item === p_item));
      if (T.__autoLock?.[p_id]) T.__autoLock[p_id] = T.__autoLock[p_id].filter((x) => x !== p_item);
      if (r.recon_status === 'hoan_thanh') Object.assign(r, { recon_status: 'mo_lai', recon_by: null, recon_at: null });
      RLOG.push({ report_id: p_id, action: 'mo_lai_muc', field: p_item, reason: p_reason, by: name(me.account_id), at: now() });
    },
    // bước 55: nợ đã thu ở ca nào + đánh dấu Bảng ca
    app_ca_recon_debt_collect({ p_report, p_debt, p_kind, p_amount, p_reason }) {   // bước 94
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do (vd: khách trả nhưng nhân viên không biết).');
      const d = T.shift_debts.find((x) => x.id === p_debt); if (!d || d.closed_at) throw new Error('Khoản nợ này đã được thu hoặc không còn.');
      if (!(p_amount > 0) || p_amount > d.amount) throw new Error('Số tiền không đúng.');
      if (p_amount < d.amount) { T.shift_debts.push({ ...d, id: Math.max(...T.shift_debts.map((x) => x.id)) + 1, amount: d.amount - p_amount, split_from: d.id }); d.amount = p_amount; }
      Object.assign(d, { closed_at: now(), closed_by: me.account_id, closed_report_id: p_report, collect_kind: p_kind, close_note: 'Quản lý ghi khi đối soát: ' + p_reason.trim() });
    },
    // bước 116 (migration 99): quản lý thêm / sửa / xoá Báo nợ khi đối soát
    // bước 133: menu Người nợ = tên nhóm ② / ③ của cơ sở + Kho tổng
    app_ca_debt_people({ p_branch }) {
      const seen = new Map(); T.shift_debts.filter((d) => d.branch_id === p_branch && ['kho', 'chu', 'khac'].includes(d.grp) && (d.table_name || '').trim()).forEach((d) => seen.set(d.table_name.trim().toLowerCase(), { name: d.table_name.trim(), grp: d.grp }));
      seen.delete('kho tổng');
      const rest = [...seen.values()]; if (!rest.length) rest.push({ name: 'Người nhà thử', grp: 'khac' });
      if (!rest.some((x) => x.grp === 'chu')) rest.push({ name: 'Chủ thử', grp: 'chu' });   // chặng 6.4: nhóm Chủ
      return [...rest, { name: 'Kho tổng', grp: 'kho' }];
    },
    app_ca_recon_debt_set({ p_report, p_debt, p_kind, p_name, p_amount, p_note, p_reason, p_from }) {
      const r = rep(p_report); if (r.status !== 'hoan_thanh') throw new Error('Phiếu chưa hoàn thành nên chưa đối soát được.');
      // bước 119: ca đã hoàn thành vẫn sửa được khách nợ (Sửa thẳng)
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa ở cuối trang trước.');
      if (!['bill', 'muon', 'ck'].includes(p_kind)) throw new Error('Chọn TM / CK / HĐ cho khoản nợ.');
      if (!String(p_name || '').trim()) throw new Error('Ghi tên khách / bàn cho khoản nợ.');
      if (!(Number(p_amount) > 0)) throw new Error('Số tiền nợ phải lớn hơn 0.');
      if (!p_debt) {
        const id = Math.max(0, ...T.shift_debts.map((x) => x.id)) + 1;
        T.shift_debts.push({ id, branch_id: r.branch_id, report_id: r.id, table_name: p_name.trim(), amount: Number(p_amount), note: p_note || null, kind: p_kind, created_by: me.account_id, created_at: now() });
        RLOG.push({ report_id: r.id, action: 'bao_no_them', field: null, before: p_from || null, after: { id, kind: p_kind, table_name: p_name.trim(), amount: Number(p_amount) }, reason: p_reason, by: name(me.account_id), at: now() });
        return id;
      }
      const d = T.shift_debts.find((x) => x.id === p_debt && x.report_id === r.id); if (!d) throw new Error('Không tìm thấy khoản nợ của ca này.'); if (d.closed_at) throw new Error('Khoản nợ đã thu — không sửa được.');
      const before = { kind: d.kind || 'bill', table_name: d.table_name, amount: d.amount };
      Object.assign(d, { table_name: p_name.trim(), amount: Number(p_amount), kind: p_kind, note: p_note || null });
      RLOG.push({ report_id: r.id, action: 'bao_no_sua', field: null, before, after: { id: d.id, kind: p_kind, table_name: d.table_name, amount: d.amount }, reason: p_reason, by: name(me.account_id), at: now() });
      return d.id;
    },
    app_ca_recon_debt_remove({ p_report, p_debt, p_reason }) {
      const r = rep(p_report);   // bước 119: ca đã hoàn thành vẫn xoá được (Sửa thẳng)
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa ở cuối trang trước.');
      const d = T.shift_debts.find((x) => x.id === p_debt && x.report_id === r.id); if (!d) throw new Error('Không tìm thấy khoản nợ của ca này.'); if (d.closed_at) throw new Error('Khoản nợ đã thu — không xoá được.');
      T.shift_debts = T.shift_debts.filter((x) => x.id !== d.id);
      RLOG.push({ report_id: r.id, action: 'bao_no_xoa', field: null, before: { id: d.id, kind: d.kind || 'bill', table_name: d.table_name, amount: d.amount }, after: null, reason: p_reason, by: name(me.account_id), at: now() });
    },
    app_ca_recon_debt_uncollect({ p_report, p_debt, p_reason }) {
      if (p_reason !== undefined && !String(p_reason || '').trim()) throw new Error('Ghi lý do sửa hoặc xoá khoản khách trả.');
      const d = T.shift_debts.find((x) => x.id === p_debt); if (!d || d.closed_report_id !== p_report) throw new Error('Khoản khách trả không thuộc ca này.');
      const k = T.shift_debts.findIndex((x) => x.split_from === d.id && !x.closed_at); if (k >= 0) { d.amount += T.shift_debts[k].amount; T.shift_debts.splice(k, 1); }
      Object.assign(d, { closed_at: null, closed_by: null, closed_report_id: null, collect_kind: null, close_note: null });
    },
    app_ca_recon_debt_update({ p_report, p_debt, p_kind, p_amount, p_reason }) {
      if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa khoản khách trả.');
      this.app_ca_recon_debt_uncollect({ p_report, p_debt, p_reason });
      this.app_ca_recon_debt_collect({ p_report, p_debt, p_kind, p_amount, p_reason });
    },
    app_ca_debts_paid({ p_id }) {
      return T.shift_debts.filter((d) => d.report_id === p_id && d.closed_at && d.kind !== 'muon').map((d) => { const c = rep(d.closed_report_id); return { id: d.id, report_id: c.id, shift: c.shift, work_date: c.work_date, status: c.status, kind: d.collect_kind, amount: d.amount }; });
    },
    app_ca_debt_week({ p_branch, p_from, p_to }) {   // bước 79
      const reps = T.shift_reports.filter((r) => r.branch_id === p_branch && r.work_date >= p_from && r.work_date <= p_to && xemTien(r.branch_id, r.work_date));   // tệp 345: người ngoài ca → []
      const rp = (id) => T.shift_reports.find((x) => x.id === id) || {};
      return reps.map((r) => ({ report_id: r.id,
        tao: (T.shift_debts || []).filter((d) => d.report_id === r.id || d.gap_report === r.id).map((d) => ({ ...noiGia(d), name: d.table_name, amount: d.amount, kind: d.kind || 'bill', paid: !!d.closed_at, collect_kind: d.collect_kind || null, paid_date: d.closed_report_id ? rp(d.closed_report_id).work_date : null, paid_shift: d.closed_report_id ? rp(d.closed_report_id).shift : null })),
        thu: (T.shift_debts || []).filter((d) => d.closed_report_id === r.id).map((d) => ({ ...noiGia(d), name: d.table_name, amount: d.amount, kind: d.kind || 'bill', collect_kind: d.collect_kind, from_date: rp(d.report_id).work_date, from_shift: rp(d.report_id).shift })) }))
        .filter((x) => x.tao.length || x.thu.length);
    },
    app_ca_debt_marks({ p_date }) {
      return T.shift_reports.filter((r) => r.work_date === p_date).map((r) => ({ report_id: r.id,
        open_amt: T.shift_debts.filter((d) => d.report_id === r.id && !d.closed_at && d.kind !== 'muon').reduce((a, d) => a + d.amount, 0),
        paid_amt: T.shift_debts.filter((d) => d.closed_report_id === r.id && d.kind !== 'muon').reduce((a, d) => a + d.amount, 0) }));
    },
    app_ca_check({ p_id, p_item, p_on }) {
      const r = rep(p_id); if (r.status !== 'hoan_thanh') throw new Error('Nhân viên chưa hoàn thành phiếu này.');
      if (r.recon_status === 'hoan_thanh') throw new Error('Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.');
      if (MONEY.includes(p_item)) throw new Error('Hạng mục tiền: chọn kết quả KHỚP / THIẾU / THỪA.');
      const kt = T.__ktState ? T.__ktState(p_id) : null;   // bước 44: phần tiền chờ kế toán
      if (kt?.need && !kt.ready && p_on) throw new Error('Phiếu chờ kế toán: còn thiếu ' + kt.missing.join(', ') + '.');
      T.shift_report_checks = T.shift_report_checks.filter((c) => !(c.report_id === p_id && c.item === p_item));
      if (p_on) T.shift_report_checks.push({ report_id: p_id, item: p_item, checked_by: me.account_id, checked_at: now() });
      const n = T.shift_report_checks.filter((c) => c.report_id === p_id).length;
      if (['chua', 'mo_lai'].includes(r.recon_status) && n >= ITEMS.length) { Object.assign(r, { recon_status: 'hoan_thanh', recon_by: me.account_id, recon_at: now() }); RLOG.push({ report_id: p_id, action: 'hoan_thanh_doi_soat', by: name(me.account_id), at: now() }); }
    },
    // chặng 4: chỉ dùng trong bài thử — coi như quản lý đã Xác nhận Fabi ca này (ghi kết quả tiền mặt + chuyển khoản "khớp")
    app__test_set_results({ p_id, p_items }) {
      for (const it of p_items || ['tien_mat', 'chuyen_khoan']) RES[p_id + '|' + it] = { result: 'khop', amount: 0, reason: null, by: me.account_id, at: now(), people: [] };
      return MONEY.filter((it) => RES[p_id + '|' + it]);
    },
    app_ca_result_set({ p_id, p_item, p_result, p_amount, p_reason, p_people }) {
      const r = rep(p_id); if (r.recon_status === 'hoan_thanh') throw new Error('Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.');
      const kt = T.__ktState ? T.__ktState(p_id) : null;   // bước 44: phần tiền chờ kế toán
      if (kt?.need && !kt.ready) throw new Error('Phiếu chờ kế toán: còn thiếu ' + kt.missing.join(', ') + '.');
      const amt = p_result === 'khop' ? 0 : p_amount || 0;
      if (p_result !== 'khop' && amt <= 0) throw new Error('Nhập số tiền (lớn hơn 0).');
      if (p_result !== 'khop' && !(p_reason || '').trim()) throw new Error('Ghi lý do.');
      if (SF.some((k) => k.report_id === p_id && k.item === p_item && ['da_bu', 'tru_luong', 'mien'].includes(k.status))) throw new Error('Khoản âm của hạng mục này đã được xử lý nên không đổi được kết quả.');
      if (p_result === 'thieu') {
        const defer = ['tien_mat', 'chuyen_khoan'].includes(p_item) && !(p_people || []).length;   // bước 71: để tab Âm tiền xử lý
        if (!defer && !(p_people || []).length) throw new Error('Chọn nhân viên chịu khoản thiếu.');
        const tot = (p_people || []).reduce((a, x) => a + x.amount, 0); if (!defer && tot !== amt) throw new Error(`Tổng tiền chia cho nhân viên (${tot}) phải bằng số tiền thiếu (${amt}).`);
      }
      for (let i = SF.length - 1; i >= 0; i--) if (SF[i].report_id === p_id && SF[i].item === p_item && (SF[i].status === 'chua_xu_ly' || SF[i].auto_tru)) SF.splice(i, 1);
      if (p_result === 'thieu') p_people.forEach((x) => SF.push({ id: sfSeq++, report_id: p_id, item: p_item, employee_id: x.employee_id, amount: x.amount, reason: p_reason, status: 'tru_luong', auto_tru: true, status_note: 'Mặc định trừ lương khi đối soát', created_by: me.account_id, created_at: now() }));
      RES[p_id + '|' + p_item] = { result: p_result, amount: amt, reason: p_reason || null, by: name(me.account_id), at: now() };
      T.shift_report_checks = T.shift_report_checks.filter((c) => !(c.report_id === p_id && c.item === p_item)).concat([{ report_id: p_id, item: p_item, checked_by: me.account_id, checked_at: now() }]);
      RLOG.push({ report_id: p_id, action: 'ket_qua', field: p_item, after: { result: p_result, amount: amt, people: p_people || [] }, reason: p_reason || null, by: name(me.account_id), at: now() });
      if (['chua', 'mo_lai'].includes(r.recon_status) && T.shift_report_checks.filter((c) => c.report_id === p_id).length >= ITEMS.length) Object.assign(r, { recon_status: 'hoan_thanh', recon_by: me.account_id, recon_at: now() });
    },
    app_ca_result_clear({ p_id, p_item }) {
      delete RES[p_id + '|' + p_item];
      for (let i = SF.length - 1; i >= 0; i--) if (SF[i].report_id === p_id && SF[i].item === p_item && (SF[i].status === 'chua_xu_ly' || SF[i].auto_tru)) SF.splice(i, 1);
      T.shift_report_checks = T.shift_report_checks.filter((c) => !(c.report_id === p_id && c.item === p_item));
    },
    // bài thử khoản âm nối với ca: dựng một khoản âm cho người đang đăng nhập ở phiếu ca đầu tiên có trong dữ liệu
    app__test_ka_add({ p_amount }) { const r = T.shift_reports[0]; if (!r) throw new Error('Dữ liệu thử không có phiếu ca.');
      SF.push({ id: sfSeq++, report_id: r.id, item: 'tien_mat', employee_id: me.employee_id, amount: p_amount || 25000, reason: 'Thử', status: 'tru_luong', auto_tru: true, created_by: me.account_id, created_at: now() }); return r.id; },
    app_ka_mine: () => SF.filter((k) => k.employee_id === me.employee_id).map(kaJson).reverse(),
    app_ka_seen({ p_id }) { const k = SF.find((x) => x.id === p_id && x.employee_id === me.employee_id); if (k && !k.seen_at) k.seen_at = now(); },
    app_ka_reply({ p_id, p_text }) { if (!(p_text || '').trim()) throw new Error('Nhập nội dung giải trình.'); const k = SF.find((x) => x.id === p_id && x.employee_id === me.employee_id); if (!k) throw new Error('Không tìm thấy khoản âm của bạn.'); Object.assign(k, { reply: p_text.trim(), reply_at: now(), seen_at: k.seen_at || now() }); },
    app_ka_all: ({ p_from, p_to }) => SF.filter((k) => k.status !== 'huy').map(kaJson).filter((k) => (!p_from || k.work_date >= p_from) && (!p_to || k.work_date <= p_to)),
    app_ka_edit({ p_id, p_employee, p_amount, p_status, p_note }) {
      if (p_status === 'da_bu') throw new Error('Nhân viên không nộp bù — chọn Trừ lương hoặc Miễn.');   // tệp 238
      const k = SF.find((x) => x.id === p_id); if (!k || k.status === 'huy') throw new Error('Không tìm thấy phiếu (có thể đã bị xóa).');
      if (p_status === 'mien' && !(p_note || '').trim()) throw new Error('Miễn khoản âm phải ghi lý do.');
      if (!(p_amount > 0)) throw new Error('Số tiền phải lớn hơn 0.');
      Object.assign(k, { employee_id: p_employee, amount: p_amount, status: p_status, auto_tru: false, status_note: (p_note || '').trim() || null, status_by: me.account_id, status_at: now() });
    },
    app_ka_delete({ p_id, p_note }) { const k = SF.find((x) => x.id === p_id); if (k) Object.assign(k, { status: 'huy', auto_tru: false, status_note: (p_note || '').trim() || 'Quản lý xóa phiếu', status_at: now() }); },
    app_ka_set_status({ p_id, p_status, p_note }) { if (p_status === 'mien' && !(p_note || '').trim()) throw new Error('Miễn khoản âm phải ghi lý do.'); Object.assign(SF.find((x) => x.id === p_id), { status: p_status, auto_tru: false, status_note: p_note || null, status_by: me.account_id, status_at: now() }); },
    app_ca_report({ p_from, p_to }) {
      const rs = T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date >= p_from && r.work_date <= p_to);
      return { reports: rs.map((r) => { const d = eff(r.id); const b = T.branches.find((x) => x.id === r.branch_id) || {};
        return { id: r.id, work_date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: b.display_code || b.code, revenue: d.total_revenue, cups: d.cups, pos_cash: d.pos_cash, pos_transfer: d.pos_transfer, debt_new: 0, recon: r.recon_status,
          short: MONEY.reduce((a, it) => a + (RES[r.id + '|' + it]?.result === 'thieu' ? RES[r.id + '|' + it].amount : 0), 0), over: 0 }; }),
        shortfalls: SF.filter((k) => k.status !== 'huy').map(kaJson).filter((k) => k.work_date >= p_from && k.work_date <= p_to),
        shifts: shifts(), branches: T.branches.filter((b) => b.status === 'Đang hoạt động').map((b) => ({ id: b.id, code: b.display_code || b.code, name: b.name })) };
    },
    app_ca_reopen({ p_id }) { const r = rep(p_id); Object.assign(r, { status: 'dang_chot', recon_status: 'chua', completed_at: null, completed_by: null }); T.shift_report_checks = T.shift_report_checks.filter((c) => c.report_id !== p_id); delete RECON[p_id];
      SF.forEach((k) => { if (k.report_id === p_id && (k.status === 'chua_xu_ly' || k.auto_tru)) { k.status = 'huy'; k.auto_tru = false; } }); MONEY.forEach((it) => delete RES[p_id + '|' + it]); RLOG.push({ report_id: p_id, action: 'lam_lai', by: name(me.account_id), at: now() }); },
    // tệp 206: chỉ đọc người làm theo bản đối soát, không đòi kế toán xong, không tạo bản đối soát
    app_ca_recon_work({ p_id }) {
      const r = rep(p_id); if (r.status !== 'hoan_thanh') throw new Error('Nhân viên chưa hoàn thành phiếu này nên chưa có bản đối soát.');
      const d = RECON[p_id]; if (!d || !Array.isArray(d.staff)) return { has: false, ver: ver254(p_id) };
      const employees = Object.fromEntries(d.staff.map((x) => { const e = T.employees.find((y) => y.id === x.employee_id) || {}; return [String(x.employee_id), { code: e.code, name: e.name, rank: e.rank, pay_cash: !!e.pay_cash }]; }));
      return { has: true, ver: ver254(p_id), staff: JSON.parse(JSON.stringify(d.staff)), employees };
    },
    app_ca_recon({ p_id }) {
      const r = rep(p_id); if (r.status !== 'hoan_thanh') throw new Error('Nhân viên chưa hoàn thành phiếu này.');
      const kt = T.__ktState ? T.__ktState(p_id) : null;
      if (kt?.need && !kt.ready) throw new Error('Phiếu chờ kế toán: còn thiếu ' + kt.missing.join(', ') + '.');
      if (!RECON[p_id]) RECON[p_id] = snap(p_id);
      // như app__ca_auto_recon: ca không nhận hàng kho tổng nào → tự đánh dấu Nhập hàng (luật 15/11)
      if (!(T.delivery_invoices || []).some((d) => d.received_report_id === p_id) && !T.shift_report_checks.some((c) => c.report_id === p_id && c.item === 'nhap_hang'))
        T.shift_report_checks.push({ report_id: p_id, item: 'nhap_hang', checked_by: me.account_id, checked_at: now() });
      const ids = new Set([...RECON[p_id].staff, ...snap(p_id).staff].map((x) => x.employee_id));
      const employees = Object.fromEntries([...ids].map((id) => { const e = T.employees.find((x) => x.id === id) || {}; return [String(id), { code: e.code, name: e.name, rank: e.rank, pay_cash: !!e.pay_cash }]; }));
      return { ver: ver254(p_id), data: JSON.parse(JSON.stringify(RECON[p_id])), original: snap(p_id), employees, editable: r.recon_status !== 'hoan_thanh', recon_status: r.recon_status,
        log: RLOG.filter((l) => l.report_id === p_id).slice().reverse() };
    },
    // bước 67: Chủ sửa thẳng — chỉ trường của mục đang sửa
    app_ca_recon_direct({ p_id, p, p_reason, p_items }) {
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');   // bước 119: quản lý cũng Sửa thẳng được
      if (me.role !== 'chu' && (T.__autoLock?.[p_id] || []).some((i) => p_items.includes(i))) throw new Error('Mục này web đã tự đối soát — chỉ Chủ mở khoá được.');
      const F = { thoi_gian: ['rev_start', 'rev_end'], doanh_thu: ['total_revenue', 'pos_cash', 'pos_transfer', 'cups', 'opening_cash', 'ipos_opening', 'pos_debt', 'pos_diff'], tien_mat: ['cash_counted', 'opening_cash', 'pos_cash', 'moves'], chuyen_khoan: ['reported_transfer', 'pos_transfer', 'moves'], thu_chi: ['moves'], cong_no: ['debts'], nhan_su: ['staff'], nhap_hang: ['goods_status', 'goods_note', 'goods'] };
      const ok = new Set(p_items.flatMap((i) => F[i] || [])); const q = Object.fromEntries(Object.entries(p).filter(([k]) => ok.has(k)));
      const r = rep(p_id); const st = r.recon_status; r.recon_status = 'x';
      try { this.app_ca_recon_save({ p_id, p: q, p_reason: 'Chủ sửa thẳng: ' + p_reason }); } finally { r.recon_status = st; }
    },
    app_ca_recon_save({ p_id, p, p_reason }) {
      const r = rep(p_id); if (r.recon_status === 'hoan_thanh') throw new Error('Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.');
      if (!RECON[p_id]) RECON[p_id] = snap(p_id);
      const old = RECON[p_id]; kiem254(p_id, p._ver || (p.staff?.[0]?._ver ? { staff: p.staff[0]._ver } : null), FIELDS.filter((k) => k in p && JSON.stringify(old[k] ?? null) !== JSON.stringify(p[k] ?? null)));
      for (const k of FIELDS) {
        if (!(k in p)) continue;
        let v = p[k];
        if (k === 'staff') v = (v || []).map((x) => ({ employee_id: x.employee_id, source: x.source, role: x.role, worked: !!x.worked, time_in: x.time_in || null, time_out: x.time_out || null, absent_reason: x.absent_reason || null, note: x.note || null, cash_paid: x.cash_paid || null }));
        if (k === 'moves') v = (v || []).map((x) => ({ kind: x.kind, amount: x.amount, note: x.note || '', ...(x.exchange_key ? {exchange_key:x.exchange_key} : {}) }));
        if (k === 'goods') v = (v || []).filter((x) => x.item).map((x) => ({ item: x.item, qty: x.qty || '' }));
        if (JSON.stringify(old[k] ?? null) !== JSON.stringify(v ?? null)) { RLOG.push({ report_id: p_id, action: 'sua', field: k, before: old[k] ?? null, after: v ?? null, reason: p_reason || null, by: name(me.account_id), at: now() }); old[k] = v; }
      }
    },
    app_ca_recon_reopen({ p_id, p_reason }) { const r = rep(p_id); if (r.recon_status !== 'hoan_thanh') throw new Error('Phiếu chưa hoàn thành đối soát.'); r.recon_status = 'mo_lai'; RLOG.push({ report_id: p_id, action: 'mo_lai_doi_soat', reason: p_reason || null, by: name(me.account_id), at: now() }); },
    app_ca_recon_finish({ p_id }) {
      const r = rep(p_id); const n = T.shift_report_checks.filter((c) => c.report_id === p_id).length;
      if (n < ITEMS.length) throw new Error(`Còn ${ITEMS.length - n} hạng mục chưa đối soát.`);
      Object.assign(r, { recon_status: 'hoan_thanh', recon_by: me.account_id, recon_at: now() }); RLOG.push({ report_id: p_id, action: 'hoan_thanh_doi_soat', by: name(me.account_id), at: now() });
    },
    app_ca_day({ p_date }) {
      return T.branches.filter((b) => b.status === 'Đang hoạt động').map((b) => {
        const rs = T.shift_reports.filter((r) => r.branch_id === b.id && r.work_date === p_date).sort((a, c) => shifts().indexOf(a.shift) - shifts().indexOf(c.shift));
        const dn = rs.filter((r) => r.status === 'hoan_thanh'); const c = T.daily_cash_closings.find((x) => x.branch_id === b.id && x.work_date === p_date) || {};
        return { branch_id: b.id, branch_code: b.display_code || b.code, branch_name: b.name, shifts: T.branch_shifts.filter((x) => x.branch_id === b.id && x.enabled).length, done: dn.length,
          opening: rs[0]?.opening_cash ?? null, pos_cash: dn.length ? dn.reduce((a, r) => a + r.pos_cash, 0) : null,
          moves_cash: dn.reduce((a, r) => a + sumMoves(r.id, 'tien_mat'), 0), debt_cash: T.shift_debts.filter((d) => d.collect_kind === 'tien_mat' && dn.some((r) => r.id === d.closed_report_id)).reduce((a, d) => a + d.amount, 0), last_counted: dn.at(-1)?.cash_counted ?? null, last_shift: dn.at(-1)?.shift ?? null,
          has_debt: T.shift_debts.some((d) => rs.some((r) => r.id === d.report_id)), counted: c.counted ?? null, note: c.note ?? null, done_by: name(c.done_by), done_at: c.done_at ?? null };
      });
    },
    app_ca_day_save({ p_branch, p_date, p_counted, p_note }) {
      const total = T.branch_shifts.filter((x) => x.branch_id === p_branch && x.enabled).length;
      const done = T.shift_reports.filter((r) => r.branch_id === p_branch && r.work_date === p_date && r.status === 'hoan_thanh').length;
      if (done < total) throw new Error(`Chưa đủ ${total} phiếu ca hoàn thành.`);
      if (p_counted === null) throw new Error('Nhập số tiền mặt cuối ngày đã kiểm đếm.');
      T.daily_cash_closings = T.daily_cash_closings.filter((x) => !(x.branch_id === p_branch && x.work_date === p_date));
      T.daily_cash_closings.push({ branch_id: p_branch, work_date: p_date, counted: p_counted, note: p_note, done_by: me.account_id, done_at: now() });
    },
    app_ca_gio_khac({ p_id, p_emps }) {   // tệp 235: giờ của những người này ở phiếu ĐÃ GỬI khác cùng ngày (cùng luật máy chủ)
      if (window.__KO235) throw new Error('Could not find the function public.app_ca_gio_khac');
      const r = rep(p_id); if (!me.perms.doi_soat && !Object.values(partsOf(p_id)).some((x) => x?.claimed_by === me.account_id)) throw new Error('Chỉ người đang chốt ca này xem được.');
      const ft = T.branch_shifts.filter((x) => x.branch_id === r.branch_id && x.enabled && /^\s*full\s*time/i.test((T.shifts.find((s) => s.id === x.shift_id) || {}).name || '')).map((x) => ({ start: x.start_time, end: x.end_time }));
      const khac = T.shift_reports.filter((q) => q.work_date === r.work_date && q.id !== r.id && q.status === 'hoan_thanh').flatMap((q) => (eff(q.id).staff || []).filter((s) => s.worked && (p_emps || []).includes(s.employee_id))
        .map((s) => ({ employee_id: s.employee_id, report_id: q.id, shift: q.shift, branch_id: q.branch_id, branch: (T.branches.find((b) => b.id === q.branch_id) || {}).display_code || (T.branches.find((b) => b.id === q.branch_id) || {}).code, time_in: s.time_in, time_out: s.time_out, lich_ft: false })));
      return window.__CHAM235 ? new Promise((xong) => setTimeout(() => xong({ ft, khac }), window.__CHAM235)) : { ft, khac };
    },
    app_ca_helpers() {   // bước 48: nhân viên trong quán (kèm cơ sở) / nhân viên cũ
      const br = (id) => (T.employee_branches || []).filter((x) => x.employee_id === id).map((x) => x.branch_id);
      const js = ({ id, code, name: n, rank, pay_cash }) => ({ id, code, name: n, rank, pay_cash: !!pay_cash, branches: br(id) });
      return { active: T.employees.filter((e) => e.status === 'Đang làm').map(js), former: T.employees.filter((e) => e.status !== 'Đang làm' && !e.is_outsider).map(js),
        outside: T.employees.filter((e) => e.status !== 'Đang làm' && e.is_outsider && !e.outsider_hidden).map(js),
        outside_hidden: T.employees.filter((e) => e.status !== 'Đang làm' && e.is_outsider && e.outsider_hidden).map(js) };   // tệp 203: người ngoài
    },
    app_ca_outsider_add({ p_name, p_phone = null }) {   // tệp 203: tạo nhanh người ngoài; trùng tên → trả hồ sơ cũ
      const nm = String(p_name || '').trim().replace(/\s+/g, ' ');
      if (nm.length < 2 || nm.length > 60) throw new Error('Tên người ngoài từ 2 đến 60 ký tự.');
      if (p_phone && !/^[0-9 +().-]{8,20}$/.test(String(p_phone).trim())) throw new Error('Số điện thoại không hợp lệ.');
      const kd = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, ' ');   // tệp 205: so tên bỏ dấu
      let e = T.employees.find((x) => x.is_outsider && kd(x.name) === kd(nm)); const existed = !!e;
      if (e) e.outsider_hidden = false;   // đã ẩn → hiện lại
      if (!e) {
        let n = 1; const code = () => 'NG' + String(n).padStart(2, '0');
        while (T.employees.some((x) => String(x.code).toLowerCase() === code().toLowerCase())) n++;
        e = { id: Math.max(0, ...T.employees.map((x) => x.id)) + 1, code: code(), name: nm, rank: 'Người ngoài', status: 'Ngừng làm', pay_cash: true, is_outsider: true };
        T.employees.push(e);
      }
      return { id: e.id, code: e.code, name: e.name, rank: e.rank, pay_cash: true, branches: [], existed };
    },
    app_ca_outsider_hide({ p_id, p_hidden }) {   // tệp 205
      const e = T.employees.find((x) => x.id === p_id && x.is_outsider); if (!e) throw new Error('Không tìm thấy người ngoài này.');
      e.outsider_hidden = !!p_hidden;
    },
    app_ca_outsider_rename({ p_id, p_name }) {
      const nm = String(p_name || '').trim().replace(/\s+/g, ' ');
      if (nm.length < 2 || nm.length > 60) throw new Error('Tên người ngoài từ 2 đến 60 ký tự.');
      const e = T.employees.find((x) => x.id === p_id && x.is_outsider); if (!e) throw new Error('Không tìm thấy người ngoài này.');
      if (T.employees.some((x) => x.is_outsider && x.id !== p_id && x.name.toLowerCase() === nm.toLowerCase())) throw new Error(`Đã có người ngoài tên "${nm}".`);
      e.name = nm;
    },
    // 30/12 (anh Tiến): người thử việc chưa có tài khoản — Duyệt theo buổi. Máy chủ thật: tệp 365 (app_tv_ds / app_tv_tao / app_tv_nghi).
    // Quyền như máy chủ thật: app__need('quan_ly_nhan_vien') rồi app__cv_approve_can() (Chủ / Quản lý tổng). Buổi đã làm = phiếu đã gửi (không đang chốt), người làm theo bản đối soát nếu có.
    // app_tv_tao giữ nguyên id (ca cũ vẫn của người này), kiểm như app_save_employee; KHÔNG trả mật khẩu — web gọi adminFn('temp_password') (giả ở sb_gia.js: 'abc12345').
    app_tv_ds() {
      tvQuyen();
      const bn = (id) => { const b = T.branches.find((x) => x.id === id) || {}; return b.display_code || b.code; };
      return T.employees.filter((e) => e.is_outsider && !e.outsider_hidden).map((e) => {
        const buoi = tvBuoi(e.id).map((r) => ({ date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: bn(r.branch_id) }));
        return { id: e.id, code: e.code, name: e.name, phone: (T.employee_contacts || []).find((c) => c.employee_id === e.id)?.phone || null, n: buoi.length, buoi };
      }).filter((x) => x.n > 0);
    },
    app_tv_tao({ p_id, p_code, p_name, p_branch_ids = [], p_phone = null }) {
      tvQuyen();
      const e = T.employees.find((x) => x.id === p_id && x.is_outsider); if (!e) throw new Error('Không tìm thấy người này (có thể đã được tạo tài khoản).');
      const code = String(p_code || '').trim(), nm = String(p_name || '').trim().replace(/\s+/g, ' '), ph = String(p_phone || '').trim() || null; T.accounts = T.accounts || [];
      if (!code || code.length > 20 || !/^[0-9A-Za-zÀ-ỹĐđ_.-]+$/.test(code)) throw new Error('Mã nhân viên chỉ gồm chữ, số và các dấu . _ - (không có khoảng trắng), tối đa 20 ký tự.');
      if (T.employees.some((x) => x.id !== p_id && String(x.code).toLowerCase() === code.toLowerCase())) throw new Error(`Mã ${code} đã có người dùng.`);
      if (T.accounts.some((a) => a.login_name && String(a.login_name).toLowerCase() === code.toLowerCase())) throw new Error(`Mã ${code} trùng mã đăng nhập riêng.`);
      if (!nm || nm.length > 80) throw new Error('Tên không được để trống (tối đa 80 ký tự).');
      if (ph && (!/^[0-9 +().-]{8,20}$/.test(ph) || ph.replace(/\D/g, '').length < 8)) throw new Error('Số điện thoại không hợp lệ.');
      const brs = [...new Set((p_branch_ids || []).map(Number))].filter((b) => T.branches.some((x) => x.id === b)); if (!brs.length) throw new Error('Hãy chọn ít nhất một chi nhánh làm được.');
      const buoi = tvBuoi(p_id), wr = [...(T.work_roles || [])].sort((a, b) => (a.status === 'Đang sử dụng' ? 0 : 1) - (b.status === 'Đang sử dụng' ? 0 : 1) || (a.sort_order || 0) - (b.sort_order || 0) || a.id - b.id);
      const dem = {}; for (const r of buoi) { const v = (eff(r.id).staff || []).find((s) => s.employee_id === p_id)?.role; if (v && wr.some((w) => w.name === v)) dem[v] = (dem[v] || 0) + 1; }
      let roles = Object.keys(dem).sort((a, b) => dem[b] - dem[a] || wr.findIndex((w) => w.name === a) - wr.findIndex((w) => w.name === b)); if (!roles.length && wr[0]) roles = [wr[0].name];
      Object.assign(e, { code, name: nm, rank: 'Thử việc', status: 'Đang làm', pay_cash: false, is_outsider: false, outsider_hidden: false, preferred_role: roles[0] || null,
        start_date: buoi[0]?.work_date || now().slice(0, 10), stopped_at: null, updated_at: now() });
      T.employee_branches = (T.employee_branches || []).filter((x) => x.employee_id !== p_id).concat(brs.map((b) => ({ employee_id: p_id, branch_id: b })));
      T.employee_roles = (T.employee_roles || []).filter((x) => x.employee_id !== p_id).concat(roles.map((v) => ({ employee_id: p_id, role: v })));
      T.employee_contacts = (T.employee_contacts || []).filter((c) => c.employee_id !== p_id).concat([{ ...((T.employee_contacts || []).find((c) => c.employee_id === p_id) || { email: null }), employee_id: p_id, phone: ph }]);
      // tài khoản như trigger employee_account: tài khoản lập sẵn theo mã (chưa gắn người) thì gắn vào, không có thì tạo vai nhân viên chưa có mật khẩu
      let a = T.accounts.find((x) => x.employee_id === p_id) || T.accounts.filter((x) => x.employee_id == null && x.employee_code && String(x.employee_code).toLowerCase() === code.toLowerCase()).sort((x, y) => x.id - y.id)[0];
      if (a) Object.assign(a, { employee_id: p_id, employee_code: code });
      else T.accounts.push(a = { id: Math.max(0, ...T.accounts.map((x) => x.id)) + 1, employee_id: p_id, employee_code: code, login_name: null, display_name: null, system_role: 'nv', has_password: 0, must_change: 1, locked: 0 });
      return { id: p_id, code, name: nm, login: code, account_id: a.id };
    },
    app_tv_nghi({ p_id }) {
      tvQuyen();
      const e = T.employees.find((x) => x.id === p_id && x.is_outsider); if (!e) throw new Error('Không tìm thấy người này.');
      e.outsider_hidden = true;
    },
    app_ca_employees() { return T.employees.filter((e) => e.status === 'Đang làm').map(({ id, code, name: n, rank, pay_cash }) => ({ id, code, name: n, rank, pay_cash: !!pay_cash })); },
  };
  return F;
}

// Storage giả: lưu blob trong bộ nhớ, trả link blob:
export function makeStorage() {
  const files = new Map();
  return {
    from: () => ({
      upload: async (path, blob) => { files.set(path, blob); window.__LOG.push(['upload', path, blob.size]); return { data: { path }, error: null }; },
      createSignedUrl: async (p) => ({ data: { signedUrl: files.has(p) ? URL.createObjectURL(files.get(p)) : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }, error: null }),
      createSignedUrls: async (paths) => ({ data: paths.map((p) => ({ path: p, signedUrl: files.has(p) ? URL.createObjectURL(files.get(p)) : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' })), error: null }),
      remove: async (paths) => { paths.forEach((p) => files.delete(p)); window.__LOG.push(['remove', paths]); return { data: [], error: null }; },
    }),
  };
}
