// Giả lập 30/12/2026 (anh Tiến): ca "Nghỉ hẳn" — Chủ chọn tiền ca ở Chốt tháng › Đối soát lương HRM: app_cv_nghi_han_ds / app_cv_nghi_han_chon (+ CA.__nhhChua cho Chốt ngày).
// Duyệt "Nghỉ hẳn" ở Duyệt theo buổi (cv_gia) chỉ cho Ngừng làm, phạt 0, trừ 0; tiền ca đó Chủ chọn sau: Phạt 200.000đ · Trừ cả ca · Không trừ.
// Một phần tử = MỘT ca nghỉ hẳn của một người. FULL TIME nằm ở hai phiếu (anh Tiến chốt 30/12: "Một ca, tính một lần"): giả lập coi hai phiếu liền nhau cùng ngày,
//   cùng cơ sở, cùng người nghỉ hẳn (Sáng + Chiều = FULL TIME CA SÁNG 06:45–15:00 · Chiều + Tối = FULL TIME CA TỐI 15:00–23:00) là một ca (máy chủ thật đọc theo lịch).
// Giờ lịch: ca thường = cả khung ca (Sáng 5,75 · Chiều 5 · Tối 5,5 — như gioLich của cv_gia); FULL TIME = phần khung FULL TIME nằm trong từng phiếu.
// Chọn (như app_cv_nghi_han_chon tệp 366 — đổi luôn lý do để bảng công / phiếu HRM tính như ca thường, nh_chon giữ dấu "nghỉ hẳn"):
//   phat → Bỏ ca (bo_ca), phạt 200.000đ ở phần đầu, trừ 0 · tru → Nhờ QL tìm (nho_ql), mỗi phần trừ đúng giờ lịch của phần đó, phạt 0
//   khong → Đã báo nghỉ (ma_chay) 0 / 0 · null → bỏ chọn: về lý do Nghỉ hẳn (nghi_han) 0 / 0, "chưa chọn".
// Chặn như máy chủ: chỉ Chủ chọn; tháng đã chốt bảng công (window.__LUONG, như cv_gia); ngày đã Chốt ngày (window.__BLN, như bln_gia).
export function makeNhh(T, me) {
  T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
  const SW = { 'Sáng': [405, 750], 'Chiều': [750, 1050], 'Tối': [1050, 1380] }, CA = ['Sáng', 'Chiều', 'Tối'], PHAT = 200000;
  const FT = { 'Sáng|Chiều': ['FULL TIME CA SÁNG', 405, 900], 'Chiều|Tối': ['FULL TIME CA TỐI', 900, 1380] };
  const dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const ngayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
  const emp = (id) => T.employees.find((e) => e.id === id) || { code: '?', name: '?' };
  const bcode = (id) => { const b = (T.branches || []).find((x) => x.id === id) || {}; return b.display_code || b.code || ''; };
  const gio = (sh, f) => { const w = SW[sh]; return (f ? Math.max(0, Math.min(w[1], f[2]) - Math.max(w[0], f[1])) : w[1] - w[0]) / 60; };
  // mọi ca nghỉ hẳn: gom dòng nghỉ hẳn theo người · ngày · cơ sở → mỗi phiếu một phần (người nghỉ có 2 người làm thay = 2 dòng cùng phiếu) → ghép FULL TIME
  const cacCa = () => {
    const by = new Map();
    for (const c of T.shift_covers) { if (!(c.reason === 'nghi_han' || c.nh_chon) || !c.absent_id) continue; const r = T.shift_reports.find((x) => x.id === c.report_id); if (!r || !SW[r.shift]) continue;
      const k = `${c.absent_id}|${r.work_date}|${r.branch_id}`, P = by.get(k) || []; by.set(k, P); const p = P.find((x) => x.r.id === r.id); if (p) p.rows.push(c); else P.push({ r, rows: [c] }); }
    const out = [];
    for (const P of by.values()) { P.sort((a, b) => CA.indexOf(a.r.shift) - CA.indexOf(b.r.shift));
      for (let i = 0; i < P.length; i++) { const f = P[i + 1] && FT[`${P[i].r.shift}|${P[i + 1].r.shift}`], ps = f ? [P[i], P[i + 1]] : [P[i]]; if (f) i += 1;
        ps.forEach((p) => { p.gio = gio(p.r.shift, f); }); out.push(mot(ps, f)); } }
    return out.sort((x, y) => x.date.localeCompare(y.date) || CA.indexOf(x.shift) - CA.indexOf(y.shift) || x.branch.localeCompare(y.branch) || String(x.code).localeCompare(String(y.code), 'vi', { numeric: true }));
  };
  const mot = (ps, f) => { const a = ps[0], c0 = a.rows[0], e = emp(c0.absent_id), all = ps.flatMap((p) => p.rows);
    return { id: c0.id, date: a.r.work_date, shift: a.r.shift, branch_id: a.r.branch_id, branch: bcode(a.r.branch_id), employee_id: c0.absent_id, code: e.code, name: e.name,
      ca: f ? f[0] : a.r.shift, ft: !!f, parts: ps.map((p) => ({ report_id: p.r.id, shift: p.r.shift, gio: p.gio })), gio: ps.reduce((s, p) => s + p.gio, 0),
      nh_chon: all.find((c) => c.nh_chon)?.nh_chon || null, fine: all.reduce((s, c) => s + (Number(c.fine) || 0), 0), deduct_hours: all.reduce((s, c) => s + (Number(c.deduct_hours) || 0), 0),
      da_duyet: ps.every((p) => !!T.cover_reviews[p.r.id]?.ok_at), __ps: ps }; };
  const ra = (x) => { const { __ps: _p, ...y } = x; return JSON.parse(JSON.stringify(y)); };
  return {
    app_cv_nghi_han_ds({ p_from, p_to } = {}) {
      if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng xem ca nghỉ hẳn.');
      if (!ngayOk(p_from) || !ngayOk(p_to)) throw new Error('Ngày không hợp lệ.');
      return cacCa().filter((x) => x.date >= p_from && x.date <= p_to).map(ra);
    },
    app_cv_nghi_han_chon({ p_cover, p_chon } = {}) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ chọn tiền ca nghỉ hẳn.');
      if (p_chon != null && !['phat', 'tru', 'khong'].includes(p_chon)) throw new Error('Chọn Phạt 200.000đ, Trừ cả ca hoặc Không trừ.');
      const x = cacCa().find((y) => y.__ps.some((p) => p.rows.some((c) => String(c.id) === String(p_cover))));
      if (!x) throw new Error('Không tìm thấy ca nghỉ hẳn này — tải lại trang.');
      const m = x.date.slice(0, 7), k = window.__LUONG?.[m];
      if (k?.qua_han && !k.mo) throw new Error(`Tháng ${m.slice(5)}/${m.slice(0, 4)} đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.`);
      if (window.__BLN?.ngay?.[x.date]?.chot) throw new Error(`Ngày ${dm(x.date)} đã chốt lương. Chủ bấm Mở lại ngày ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.`);
      x.__ps.forEach((p, i) => p.rows.forEach((c, j) => { c.reason = { phat: 'bo_ca', tru: 'nho_ql', khong: 'ma_chay' }[p_chon] || 'nghi_han'; c.nh_chon = p_chon || null; c.fine = p_chon === 'phat' && i === 0 && j === 0 ? PHAT : 0; c.deduct_hours = p_chon === 'tru' && j === 0 ? p.gio : 0; }));
      return ra(cacCa().find((y) => y.id === x.id));
    },
    // Chốt ngày (bln_gia): ca nghỉ hẳn của ngày chưa chọn tiền
    __nhhChua: (d) => cacCa().filter((x) => x.date === d && !x.nh_chon).map(ra),
  };
}
