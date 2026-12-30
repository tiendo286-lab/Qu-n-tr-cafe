// Giả lập bước 39: nghỉ & làm thay (app_cv_*), thực tế trên lịch, bảng công, công của tôi — chỉ để chạy thử giao diện
export function makeCv(T, me) {
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
  // 1 người "trả lương tiền mặt" để thử
  { const e = T.employees.find((x) => x.status === 'Đang làm' && x.id > 10); if (e) e.pay_cash = true; }
  T.hrm_tuan = T.hrm_tuan || {};
  const tuanTt = (tu) => { const den = new Date(new Date(tu + 'T00:00:00Z').getTime() + 6 * 864e5).toISOString().slice(0, 10), x = T.hrm_tuan[tu] || {};
    const cv = T.shift_covers.filter((c) => { const r = T.shift_reports.find((y) => y.id === c.report_id); return r && r.work_date >= tu && r.work_date <= den; });
    return { tu, den, buoi: new Set(cv.map((c) => c.report_id)).size, chua_duyet: (window.__TUAN_CHUA || {})[tu] || 0, x2: cv.filter((c) => c.x2).length, tru: cv.filter((c) => c.deduct_hours > 0).length, phat: cv.filter((c) => c.reason === 'bo_ca').length,
      dang_chot: !!x.dang_chot, chot_luc: x.chot_luc || null, chot_boi: x.chot_boi || null, mo_lai_luc: x.mo_lai_luc || null, mo_lai_boi: x.mo_lai_boi || null }; };
  // tệp 312: sổ việc máy sửa trên HRM (T.hrm_so), nhật ký máy (T.hrm_nk), cờ "Từ nay tự lập" (T.hrm_tu_lap)
  T.hrm_so = T.hrm_so || []; T.hrm_nk = T.hrm_nk || [];
  const c7 = (tu, n) => new Date(new Date(tu + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  const moThang = (d) => { const k = window.__LUONG?.[String(d).slice(0, 7)]; return !(k?.qua_han && !k.mo); };
  const soTen = (boi, may) => (boi == null ? null : may ? 'Máy (tự lập)' : 'Chủ thử');
  const soJ = (s) => JSON.parse(JSON.stringify({ ...s, dong_y_ten: soTen(s.dong_y_boi, s.dong_y_may), xoa_yc_ten: soTen(s.xoa_yc_boi, false) }));
  // tệp 317: Hoàn lại việc lịch mà máy không cần làm gì trên HRM (có sẵn / gỡ mọi lịch chưa gỡ hàng nào) — như app__hrm_khong_hoan
  const khongHoan = (s) => (['go', 'gq'].includes(s.nguon) && s.co_san ? 'HRM không có lịch lúc gỡ — máy không thêm lại'
    : s.nguon === 'gq' ? 'Máy không có hàng lịch đã gỡ để thêm lại — nếu cần, anh thêm tay ở Lịch làm việc HRM' : 'Lịch có sẵn trên HRM — máy không gỡ');
  const hrmCan = (m = 'Không có quyền.') => { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error(m); };
  // như app__hrm_giu (tệp 312, rà soát I3): một máy giữ lượt sửa HRM; máy im quá 30 phút thì máy khác nhận. null = máy này giữ lượt.
  const giuMay = (p) => { if (!/^[A-Za-z0-9-]{8,64}$/.test(String(p ?? ''))) throw new Error('Tiện ích chưa có mã máy — cập nhật tiện ích "Milano — Lấy số liệu HRM".');
    const g = T.hrm_may_giu, t = Date.now();
    if (!g || g.may === p || t - g.t > 30 * 60e3) { T.hrm_may_giu = { may: p, t }; return null; }
    const v = new Date(g.t + 7 * 3600e3).toISOString(); return `Máy khác đang sửa HRM (hỏi việc lần cuối ${v.slice(11, 16)} ${v.slice(8, 10)}/${v.slice(5, 7)}) — máy này không làm. Chỉ để tiện ích sửa HRM chạy ở một máy.`; };
  // như app__hrm_nk_thang (tệp 312, rà soát I2): mỗi tháng lần Tính lại lương / lấy file HRM gần nhất của máy
  const nkThang = () => { const nk = {}; for (const n of T.hrm_nk) if (n.thang && ['tinh_lai', 'lay_file'].includes(n.loai)) { const x = (nk[n.thang] = nk[n.thang] || { tinh: null, lay: null }), f = n.loai === 'tinh_lai' ? 'tinh' : 'lay'; if (!x[f] || n.luc > x[f]) x[f] = n.luc; } return nk; };
  const soDs = (tu) => { const t = T.hrm_tuan[tu] || {}, th = [tu.slice(0, 7), c7(tu, 6).slice(0, 7)];
    return JSON.parse(JSON.stringify({ tu, so: T.hrm_so.filter((s) => s.tu === tu).sort((a, b) => a.id - b.id).map(soJ), nk: T.hrm_nk.filter((n) => n.tu === tu || th.includes(n.thang)).sort((a, b) => b.id - a.id).slice(0, 20),
      tu_lap: !!T.hrm_tu_lap, la_chu: me.role === 'chu', dang_chot: !!t.dang_chot, chot_luc: t.chot_luc || null, dong_y_luc: t.dong_y_luc || null, dong_y_may: !!t.dong_y_may, dong_y_ten: soTen(t.dong_y_boi, t.dong_y_may), nk_thang: nkThang(),
      thang_dong: [...new Set([0, 1, 2, 3, 4, 5, 6].map((i) => c7(tu, i)).filter((d) => !moThang(d)).map((d) => d.slice(0, 7)))] })); };
  const emp = (id) => T.employees.find((e) => e.id === id) || { code: '?', name: '?' };
  const hrs = (a, b) => { if (!a || !b) return 0; const m = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)); return Math.round((((m(b) - m(a)) + 1440) % 1440) / 60 * 100) / 100; };
  const LBL = { tu_tim: 'Tự tìm người thay', nho_ql: 'Nhờ quản lý tìm người', ma_chay: 'Quản lý đồng ý cho nghỉ (không trừ lương)', thieu_lich: 'Làm hộ do quản lý yêu cầu', bo_ca: 'Bỏ ca (phạt 200.000đ)', doi_ca: 'Đổi ca (lịch chưa sửa)', nghi_han: 'Nghỉ hẳn (nghỉ việc)' };
  // ---- tệp 227 + 228 (giờ đỏ, chuyển quán). Bật bằng window.__QT = true trong bài thử: các bài cũ dựng ca với giờ / người tuỳ ý nên mặc định tắt. ----
  const QT = () => !!window.__QT, SW = { 'Sáng': [405, 750], 'Chiều': [750, 1050], 'Tối': [1050, 1380] };
  const mn = (x) => (x ? Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)) : null), bcode = (id) => { const b = T.branches.find((x) => x.id === id) || {}; return b.display_code || b.code; };
  const sent = (d) => T.shift_reports.filter((r) => r.status === 'hoan_thanh' && String(r.work_date).startsWith(d));
  const gio = (d) => { if (!QT()) return [];
    const L = sent(d).flatMap((r) => (T.__eff(r.id).staff || []).filter((s) => s.worked).map((s) => ({ r, e: s.employee_id, s, a: mn(s.time_in), b: mn(s.time_out) })));
    const ft = (x, y) => x.e === y.e && x.r.work_date === y.r.work_date && x.r.branch_id === y.r.branch_id && x.r.shift !== y.r.shift && [x, y].some((z) => (z.a === 405 && z.b === 900) || (z.a === 900 && z.b === 1380)) && Math.min(x.b, y.b) > Math.max(x.a, y.a) && (Math.max(x.b, y.b) === 900 || Math.max(x.b, y.b) === 1380);
    return L.map((x) => { const loi = []; const hop = x.a !== null && x.b !== null && x.b > x.a; let f = false, g = hrs(x.s.time_in, x.s.time_out);
      if (x.a === null || x.b === null) loi.push({ k: 'thieu_gio' }); else if (!hop) loi.push({ k: 've_den' });
      else L.forEach((y) => { if (y === x || y.e !== x.e || y.r.work_date !== x.r.work_date || y.r.id === x.r.id || !(y.b > y.a)) return; const o = Math.min(x.b, y.b) - Math.max(x.a, y.a); if (o <= 0) return;
        if (ft(x, y)) { f = true; const cut = Math.max(SW[x.r.shift][0], SW[y.r.shift][0]), u = [Math.min(x.a, y.a), Math.max(x.b, y.b)]; g = (SW[x.r.shift][0] < cut ? cut - u[0] : u[1] - cut) / 60; return; }
        loi.push({ k: 'trung', t: `trùng ${[o >= 60 ? `${Math.floor(o / 60)} giờ` : '', o % 60 ? `${o % 60} phút` : ''].filter(Boolean).join(' ')} với ${bcode(y.r.branch_id)} ca ${y.r.shift} (${y.s.time_in}–${y.s.time_out})` }); });
      const w = SW[x.r.shift]; if (hop && !f && w && Math.min(x.b, w[1]) - Math.max(x.a, w[0]) <= 0) loi.push({ k: 'ngoai_ca' });
      return { ...x, loi, f, g, text: loi.map((l) => l.t || ({ thieu_gio: 'thiếu giờ đến / giờ về', ve_den: 'giờ về trước hoặc bằng giờ đến', ngoai_ca: 'giờ không thuộc ca' })[l.k]).join('; ') }; }); };
  const gioDo = (id) => { const r = T.shift_reports.find((x) => x.id === id); return gio(r.work_date).filter((g) => g.r.id === id && g.loi.length); };
  const chan = (id) => { const x = gioDo(id); if (x.length) throw new Error(`Chưa duyệt được vì giờ sai. ${x.map((g) => `${emp(g.e).code} – ${emp(g.e).name}: ${g.text}`).join('. ')}. Sửa giờ xong rồi duyệt.`); };
  const moved = (id) => { if (!QT()) return []; const r = T.shift_reports.find((x) => x.id === id); const sib = sent(r.work_date).filter((q) => q.shift === r.shift && q.id !== id);
    return (T.__eff(id).staff || []).flatMap((s) => { const ra = s.source === 'lich' && !s.worked, vao = s.source === 'ho_tro' && s.worked; if (!ra && !vao) return [];
      const q = sib.find((y) => (T.__eff(y.id).staff || []).some((z) => z.employee_id === s.employee_id && (ra ? z.worked : z.source === 'lich' && !z.worked))); return q ? [{ employee_id: s.employee_id, dir: ra ? 'ra' : 'vao', other: bcode(q.branch_id) }] : []; }); };
  const mvIds = (id) => moved(id).map((m) => m.employee_id);
  const gioChia = (id, s) => { if (!s.worked || !QT()) return hrs(s.time_in, s.time_out); const r = T.shift_reports.find((x) => x.id === id), g = gio(r.work_date).find((x) => x.r.id === id && x.e === s.employee_id); return g ? g.g : hrs(s.time_in, s.time_out); };   // tệp 237: FULL TIME hai phiếu đã chia
  const people = (id) => peopleAll(id).filter((p) => !mvIds(id).includes(p.employee_id));
  const peopleAll = (id) => (T.__eff(id).staff || []).filter((s) => (s.source === 'lich' && !s.worked) || (s.source === 'ho_tro' && s.worked))
    .map((s) => ({ employee_id: s.employee_id, kind: s.worked ? 'ho_tro' : 'nghi', hours: gioChia(id, s), code: emp(s.employee_id).code, name: emp(s.employee_id).name, pay_cash: !!emp(s.employee_id).pay_cash }));
  const state = (id) => {
    if (QT()) { const A = peopleAll(id), mv = mvIds(id), R = T.shift_covers.filter((c) => c.report_id === id), rv = T.cover_reviews[id];
      if (!A.length) return 'khong_can'; const ids = (k, all) => A.filter((p) => p.kind === k && (all || !mv.includes(p.employee_id))).map((p) => p.employee_id);
      const wk2 = (T.__eff(id).staff || []).filter((s) => s.worked).map((s) => s.employee_id), ra = R.filter((c) => c.absent_id).map((c) => c.absent_id), rh2 = R.filter((c) => c.helper_id).map((c) => c.helper_id);
      const hop = ids('nghi').every((x) => ra.includes(x)) && ra.every((x) => ids('nghi', 1).includes(x)) && ids('ho_tro').every((x) => rh2.includes(x)) && rh2.every((x) => ids('ho_tro', 1).includes(x) || wk2.includes(x));
      if (R.length && hop && rv?.ok_at) return 'da_duyet'; if (!ids('nghi').length && !ids('ho_tro').length) return 'khong_can'; if (!R.length) return 'chua_phan_loai';
      if (!hop) return rv?.set_at ? 'lech' : 'chua_phan_loai'; return 'cho_duyet'; }
    const P = people(id); if (!P.length) return 'khong_can';
    const rows = T.shift_covers.filter((c) => c.report_id === id); if (!rows.length) return 'chua_phan_loai';
    const na = P.filter((p) => p.kind === 'nghi').map((p) => p.employee_id).sort().join(); const nh = P.filter((p) => p.kind === 'ho_tro').map((p) => p.employee_id).sort().join();
    // bước 47: người làm thay có thể là người hỗ trợ hoặc người trong lịch có làm
    const wk = (T.__eff(id).staff || []).filter((s) => s.worked).map((s) => s.employee_id); const nhA = P.filter((p) => p.kind === 'ho_tro').map((p) => p.employee_id); const rh = rows.filter((r) => r.helper_id).map((r) => r.helper_id);
    if (na !== rows.filter((r) => r.absent_id).map((r) => r.absent_id).sort().join() || !nhA.every((h) => rh.includes(h)) || !rh.every((h) => nhA.includes(h) || wk.includes(h))) {
      // tệp 186: đang lưu dở từng người (dòng đã có đều đúng người, chưa có dấu đã phân loại) → vẫn chưa phân loại
      const naA = P.filter((p) => p.kind === 'nghi').map((p) => p.employee_id);
      if (rows.every((r) => !r.absent_id || naA.includes(r.absent_id)) && rh.every((h) => nhA.includes(h) || wk.includes(h)) && !T.cover_reviews[id]?.set_at) return 'chua_phan_loai';
      return 'lech';
    }
    void nh;
    return T.cover_reviews[id]?.ok_at ? 'da_duyet' : 'cho_duyet';
  };
  const js = (c) => ({ ...c, reason_label: LBL[c.reason], absent: c.absent_id ? `${emp(c.absent_id).code} – ${emp(c.absent_id).name}` : null,
    helper: c.helper_id ? `${emp(c.helper_id).code} – ${emp(c.helper_id).name}` : c.helper_name, outsider: !c.helper_id && !!c.helper_name });
  // tệp 232: người làm hộ cũ còn phải giữ dòng: người hỗ trợ, hoặc đang được x2 và có làm ở ca
  const conThay = (id, h, x2) => !!h && (people(id).some((p) => p.employee_id === h && p.kind === 'ho_tro') || (!!x2 && (T.__eff(id).staff || []).some((s) => s.employee_id === h && s.worked)));
  const truCu = (id, e) => [...(T.cv_doi_lich || [])].reverse().find((l) => l.c_from_report === id && l.a_emp === e && !l.c_emp)?.tru_cu ?? null;
  const gioLich = (id) => { const w = SW[T.shift_reports.find((x) => x.id === id).shift]; return w ? (w[1] - w[0]) / 60 : 0; };
  const FTW = { 'FULL TIME CA TỐI': [900, 1380], 'FULL TIME CA SÁNG': [405, 900] }, rep_ = (id) => T.shift_reports.find((x) => x.id === id);
  const ftCa = (id, e) => { const r = rep_(id); return r ? (T.ft_lich || []).find((f) => f.e === e && f.d === r.work_date && f.b === r.branch_id && FTW[f.ft]) || null : null; };
  const ftNhom = (id, e) => { const f = ftCa(id, e); if (!f) return null; const w = FTW[f.ft], r = rep_(id);
    const L = T.shift_reports.filter((q) => q.branch_id === r.branch_id && q.work_date === r.work_date && SW[q.shift] && Math.min(SW[q.shift][1], w[1]) - Math.max(SW[q.shift][0], w[0]) > 0).sort((a, b) => SW[a.shift][0] - SW[b.shift][0] || a.id - b.id);
    return L.length >= 2 ? L.map((q) => q.id) : null; };
  const ftWin = (id, e) => { const w = FTW[ftCa(id, e).ft], s = SW[rep_(id).shift]; return [Math.max(w[0], s[0]), Math.min(w[1], s[1])]; };
  const gioLichE = (id, e) => (ftCa(id, e) && SW[rep_(id).shift] ? ((w) => (w[1] - w[0]) / 60)(ftWin(id, e)) : gioLich(id));
  const ftLoi = (id, e) => { const g = ftNhom(id, e); if (!g) return null; const r = rep_(id), [a, b] = ftWin(id, e);
    for (const q of g.filter((x) => x !== id)) { const R = rep_(q); if (R.status !== 'hoan_thanh') continue; const s = (T.__eff(q).staff || []).find((z) => z.employee_id === e && z.worked); if (!s || !s.time_in || !s.time_out) continue;
      const ti = mn(s.time_in); let t2 = mn(s.time_out); if (t2 <= ti) t2 += 1440;
      if (Math.min(b, t2) - Math.max(a, ti) >= 30) return `Ca FULL TIME của ${emp(e).code} – ${emp(e).name}: phiếu Ca ${R.shift} ghi có làm ${s.time_in}–${s.time_out}, phiếu Ca ${r.shift} ghi nghỉ. Sửa nhân sự một trong hai phiếu cho đúng rồi mới duyệt.`; }
    return null; };
  const ftTt = (id, e) => { const g = ftNhom(id, e); if (!g) return null;
    return { employee_id: e, ft: ftCa(id, e).ft, loi: ftLoi(id, e), parts: g.filter((q) => q !== id).map((q) => { const R = rep_(q), s = (T.__eff(q).staff || []).find((z) => z.employee_id === e), k = T.shift_covers.find((c) => c.report_id === q && c.absent_id === e);
      return { report_id: q, shift: R.shift, status: R.status, lam: s ? !!s.worked : null, gio: s && s.worked && s.time_in ? `${s.time_in}–${s.time_out}` : null, reason: k?.reason || null, nh_chon: k?.nh_chon || null,
        fine: k ? Number(k.fine || 0) : 0, deduct_hours: k ? Number(k.deduct_hours || 0) : 0, gio_lich: gioLichE(q, e), duyet: !!T.cover_reviews[q]?.ok_at }; }) }; };
  const ftDongBo = (id, doi) => { const dau = {}; for (const c of T.shift_covers.filter((x) => x.report_id === id && x.absent_id)) if (!dau[c.absent_id]) dau[c.absent_id] = c;
    for (const c of Object.values(dau)) { const g = ftNhom(id, c.absent_id); if (!g) continue;
      if (doi.includes(c.absent_id)) for (const q of g) { if (q === id || rep_(q).status !== 'hoan_thanh' || !people(q).some((p) => p.employee_id === c.absent_id && p.kind === 'nghi')) continue;
        const L = T.shift_covers.filter((k) => k.report_id === q && k.absent_id === c.absent_id);
        if (!L.length) T.shift_covers.push({ id: Date.now() + Math.floor(Math.random() * 1e6), report_id: q, absent_id: c.absent_id, reason: c.reason, helper_id: null, helper_name: null, hours: 0, x2: false, fine: 0,
          deduct_hours: c.reason === 'nho_ql' ? gioLichE(q, c.absent_id) : 0, note: 'Theo phần kia của ca FULL TIME', nh_chon: c.nh_chon || null });
        else L.forEach((k, i) => { if (k.reason === c.reason && (k.nh_chon || null) === (c.nh_chon || null)) return;
          Object.assign(k, { deduct_hours: c.reason !== 'nho_ql' || i ? 0 : k.reason === 'nho_ql' ? k.deduct_hours : gioLichE(q, c.absent_id), fine: c.reason === 'bo_ca' && k.reason === 'bo_ca' && !i ? k.fine : 0,
            x2: !!k.x2 && c.reason !== 'doi_ca', reason: c.reason, nh_chon: c.nh_chon || null }); }); }
      T.shift_covers.filter((k) => g.includes(k.report_id) && k.absent_id === c.absent_id && k.reason === 'bo_ca' && Number(k.fine) > 0)
        .sort((a, b) => (a.report_id === id) - (b.report_id === id) || g.indexOf(a.report_id) - g.indexOf(b.report_id)).slice(1).forEach((k) => { k.fine = 0; }); } };
  const write = (id, items, partial) => {
    const mv = mvIds(id), first = {}; if (QT()) items = items.filter((i) => !(i.absent_id && mv.includes(i.absent_id)) && !(!i.absent_id && mv.includes(i.helper_id)));
    const P = people(id);
    if (items.some((i) => i.x2 && !i.helper_id && !i.helper_name)) throw new Error('Tích x2 thì chọn người được x2.');   // bước 47
    if (items.some((i) => !i.reason)) throw new Error('Chọn lý do cho từng người.');
    { const hs = items.filter((i) => i.helper_id).map((i) => i.helper_id); if (new Set(hs).size !== hs.length) throw new Error('Người làm thay này đã được chọn cho người nghỉ khác trong ca. Mỗi người hỗ trợ chỉ gắn với 1 dòng.'); }
    if (!partial) for (const p of P.filter((x) => x.kind === 'nghi')) if (!items.some((i) => i.absent_id === p.employee_id && i.reason)) throw new Error('Còn người nghỉ chưa chọn lý do.');
    if (!partial) for (const p of P.filter((x) => x.kind === 'ho_tro')) if (!items.some((i) => i.helper_id === p.employee_id)) throw new Error('Còn người hỗ trợ chưa gắn vào dòng nào.');
    const cu = T.shift_covers.filter((c) => c.report_id === id), dau0 = (L, e) => L.find((c) => c.absent_id === e);   // tệp 366
    items = items.map((i) => { const o = i.absent_id ? cu.find((c) => c.absent_id === i.absent_id && c.nh_chon) : null; return o && ['nghi_han', o.reason].includes(i.reason) ? { ...i, reason: o.reason, nh_chon: o.nh_chon } : { ...i, nh_chon: null }; });
    T.shift_covers = T.shift_covers.filter((c) => c.report_id !== id).concat(items.map((i, k) => { const h = Number(i.hours ?? (P.find((p) => p.employee_id === i.helper_id) || {}).hours ?? 0);
      return { id: Date.now() + k, report_id: id, absent_id: i.absent_id || null, reason: i.reason, nh_chon: i.nh_chon || null, helper_id: i.helper_id || null, helper_name: i.helper_id ? null : i.helper_name || null, hours: h, x2: !!i.x2 && i.reason !== 'doi_ca' && !mv.includes(i.helper_id), fine: i.reason === 'bo_ca' && !first[i.absent_id] ? 200000 : 0,
        deduct_hours: ((v) => { first[i.absent_id] = 1; return v; })(i.reason !== 'nho_ql' || (QT() && first[i.absent_id]) ? 0 : truCu(id, i.absent_id) ?? (QT() || ftCa(id, i.absent_id) ? gioLichE(id, i.absent_id) : h)) }; }));
    { const moi = T.shift_covers.filter((c) => c.report_id === id); const doi = [...new Set(moi.filter((c) => c.absent_id).map((c) => c.absent_id))].filter((e) => { const a = dau0(moi, e), b = dau0(cu, e); return !b || b.reason !== a.reason || (b.nh_chon || null) !== (a.nh_chon || null); });
      ftDongBo(id, doi); }
  };
  // 30/12 (anh Tiến, bản thử): "Nghỉ hẳn" — ca được duyệt thì người nghỉ thành Ngừng làm từ ngày của ca (như nút Ngừng làm ở trang Nhân viên). Không phạt, không trừ: Chủ chọn sau ở Đối soát lương HRM.
  const nghiHan = (id) => { const r = T.shift_reports.find((x) => x.id === id); for (const c of T.shift_covers.filter((x) => x.report_id === id && (x.reason === 'nghi_han' || x.nh_chon) && x.absent_id)) { const e = T.employees.find((x) => x.id === c.absent_id); if (e && e.status !== 'Ngừng làm') { e.status = 'Ngừng làm'; e.stopped_at = `${r.work_date} 00:00:00`; } } };
  // tệp 194: ca đã phân loại đủ và mọi dòng là Đổi ca → đã duyệt luôn
  const autoOk = (id) => { const rows = T.shift_covers.filter((c) => c.report_id === id); if (state(id) === 'cho_duyet' && !gioDo(id).length && rows.length && rows.every((c) => c.reason === 'doi_ca')) T.cover_reviews[id] = { ...T.cover_reviews[id], ok_at: now(), ok_note: 'Đổi ca — không cần Chủ duyệt' }; };
  const isOwner = ['chu', 'ql_tong'].includes(me.role); /* tệp 220: Quản lý tổng duyệt ngang Chủ */ const canCls = ['chu', 'ql_tong'].includes(me.role);
  T.account_perms = T.account_perms || [];
  // ---- tệp 229: lịch sử duyệt, định biên tổng, nhãn người sửa
  T.cv_log = T.cv_log || []; const snap = (id) => T.shift_covers.filter((c) => c.report_id === id).map((c) => ({ absent_id: c.absent_id, helper_id: c.helper_id, helper_name: c.helper_name, reason: c.reason, hours: c.hours, x2: !!c.x2, deduct_hours: c.deduct_hours, fine: c.fine || 0 }));
  const ghiLog = (id, kind) => { const cu = [...T.cv_log].reverse().find((l) => l.report_id === id); if (kind === 'sua' && (!cu || JSON.stringify(cu.after) === JSON.stringify(snap(id)))) return; T.cv_log.push({ id: T.cv_log.length + 1, report_id: id, at: now(), by: 'admin – Chủ', by_id: 1, kind: kind === 'duyet' && cu ? 'duyet_lai' : kind, before: cu ? cu.after : null, after: snap(id) }); };
  const chiDuyet = () => { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng xem được.'); if (window.__KO229) throw new Error('Could not find the function'); };
  // tệp 233
  T.cv_tra_tien = T.cv_tra_tien || []; T.cv_tra_tien_bo = T.cv_tra_tien_bo || []; T.tm_qlt = T.tm_qlt || []; let tmId = 0, qltId = 0;
  const tmNeed = () => { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng ghép phiếu chi.'); if (window.__KO233) throw new Error('Could not find the function'); };
  const cong = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, kd = (s) => String(s || '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tmDien = (f, t) => T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date >= f && r.work_date <= t).flatMap((r) => (T.__eff(r.id).staff || []).filter((s) => s.worked).map((s) => ({ r, s, e: emp(s.employee_id) })).filter(({ s, e }) => e.is_outsider || (window.__TMPC && e.pay_cash) || (e.status === 'Ngừng làm' && (s.source || 'lich') !== 'lich' && r.work_date > String(e.stopped_at || '9999').slice(0, 10))));
  const tmChi = (f, t) => [...T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date >= f && r.work_date <= t).flatMap((r) => { const dem = {}; return (T.__eff(r.id).moves || []).map((m) => { const k = `${m.kind}|${m.amount}|${m.note || ''}`; dem[k] = (dem[k] || 0) + 1; return { pay_report_id: r.id, mkey: `${kd(k)}#${dem[k]}`, date: r.work_date, shift: r.shift, ngoai_ca: false, branch_id: r.branch_id, branch: bcode(r.branch_id), kind: m.kind, amount: -m.amount, note: m.note || '', auto: m.auto }; }).filter((m) => m.amount > 0 && !m.auto); }),
    ...(T.fin_entries || []).filter((x) => x.kind === 'chi' && x.entry_date >= f && x.entry_date <= t).map((x) => ({ pay_report_id: 0, mkey: 'so:' + x.id, date: x.entry_date, shift: null, ngoai_ca: true, branch_id: x.branch_id, branch: bcode(x.branch_id), kind: x.pay_method, amount: x.amount, note: x.note || '' }))];
  const tmCon = (x) => (x.pay_report_id === -1 ? T.tm_qlt.some((q) => x.mkey === 'qlt:' + q.id && q.amount === x.pay_amount) : tmChi('0000', '9999').some((m) => m.pay_report_id === x.pay_report_id && m.mkey === x.mkey && m.amount === x.pay_amount));
  // tệp 367: Quản lý tổng trả ngoài
  const tmQlt = (f, t) => T.tm_qlt.map((q) => ({ ...q, dong: T.cv_tra_tien.filter((x) => x.pay_report_id === -1 && x.mkey === 'qlt:' + q.id).map((x) => { const r = T.shift_reports.find((y) => y.id === x.report_id), e = emp(x.employee_id); return { report_id: x.report_id, employee_id: x.employee_id, amount: x.amount, date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: bcode(r.branch_id), code: e.code, name: e.name }; }) })).filter((q) => q.dong.some((d) => d.date >= f && d.date <= t)).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id);
  const tmNguoi = (f, t) => tmDien(f, t).map(({ r, s, e }) => { const L = T.cv_tra_tien.filter((x) => x.report_id === r.id && x.employee_id === e.id).map((x) => ({ ...x, con: tmCon(x) })), tien = L.filter((x) => x.con).reduce((a, x) => a + x.amount, 0), cash = Number(s.cash_paid || 0), hrm = !e.is_outsider && T.cv_tra_tien_bo.some((o) => o.kind === 'hrm' && o.report_id === r.id && o.employee_id === e.id);
    const cv = T.shift_covers.filter((c) => c.report_id === r.id && c.helper_id === e.id), ho = [...new Set(cv.filter((c) => c.absent_id).map((c) => emp(c.absent_id)?.name).filter(Boolean))].join(', ');   // tệp 285
    return { report_id: r.id, date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: bcode(r.branch_id), employee_id: e.id, code: e.code, name: e.name, ngoai: !!e.is_outsider, gio: hrs(s.time_in, s.time_out), tien: tien + cash,
      x2: cv.some((c) => c.x2), x2_gio: cv.filter((c) => c.x2).reduce((a, c) => a + (Number(c.hours) || 0), 0), ho: ho || null, duyet: !!(T.cover_reviews[r.id] || {}).ok_at, st: cash ? 'cu' : hrm ? 'hrm' : L.some((x) => !x.con) ? 'doi' : tien ? 'da' : 'chua',
      phieu: L.map((x) => ({ pay_report_id: x.pay_report_id, mkey: x.mkey, date: x.pay_date, shift: x.pay_shift, branch: x.pay_branch, note: x.pay_note, pay_amount: x.pay_amount, amount: x.amount, con: x.con, by: x.by, at: x.at, dong: T.cv_tra_tien.filter((y) => y.pay_report_id === x.pay_report_id && y.mkey === x.mkey).map((y) => ({ report_id: y.report_id, employee_id: y.employee_id, amount: y.amount })) })) }; }).sort((a, b) => a.date.localeCompare(b.date) || ['Sáng', 'Chiều', 'Tối'].indexOf(a.shift) - ['Sáng', 'Chiều', 'Tối'].indexOf(b.shift));
  const tmPhieu = (f, t, loc) => { const D = tmDien(cong(f, -7), t), tenG = (s) => kd(s).split(/[^a-z0-9]+/).filter(Boolean).pop(), coDien = (x) => D.some((d) => d.r.id === x.report_id && d.e.id === x.employee_id);
    return tmChi(f, t).map((m) => { const L = T.cv_tra_tien.filter((x) => x.pay_report_id === m.pay_report_id && x.mkey === m.mkey), song = (x) => coDien(x) && x.pay_amount === m.amount; return { ...m, luong: /(^|[^a-z])luong([^a-z]|$)/.test(kd(m.note)), da_chia: L.filter(song).reduce((a, x) => a + x.amount, 0), dong: L.map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, amount: x.amount, mat: !song(x) })), khong_phai: T.cv_tra_tien_bo.some((o) => o.kind === 'khong_phai' && o.pay_report_id === m.pay_report_id && o.mkey === m.mkey) }; })
      .filter((m) => !loc || m.luong || m.dong.length || D.some((d) => d.r.work_date <= m.date && d.r.work_date >= cong(m.date, -7) && kd(m.note).split(/[^a-z0-9]+/).includes(tenG(d.e.name)))); };
  const dinhBien = (r) => { const d = (new Date(r.work_date + 'T00:00:00Z').getUTCDay() + 6) % 7, w = SW[r.shift] || [0, 0], hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const L = sent(r.work_date).filter((q) => q.branch_id === r.branch_id).flatMap((q) => (T.__eff(q.id).staff || []).filter((x) => x.worked).map((x) => { const g = Math.min(mn(x.time_out), w[1]) - Math.max(mn(x.time_in), w[0]); return [x.employee_id, x.time_in, x.time_out, q.id === r.id || g * 2 >= w[1] - w[0] ? 2 : g > 0 ? 1 : 0]; })).filter((x) => x[3]).sort((a, b) => a[3] - b[3]), M = [...new Map(L.map((x) => [x[0], x])).values()];
    return { report_id: r.id, need: (T.staffing_requirements || []).filter((x) => x.branch_id === r.branch_id && x.weekday === d && x.shift === r.shift).reduce((n, x) => n + x.required_count, 0), ca_in: hh(w[0]), ca_out: hh(w[1]), co: M.filter((x) => x[3] === 2), phu: M.filter((x) => x[3] === 1) }; };
  // tệp 254: dấu phiên bản của dòng nghỉ / làm thay (như app__cv_ver / app__cv_ver_kiem)
  const cvVer = (id) => { const v = T.cover_reviews[id] || {}; return JSON.stringify(T.shift_covers.filter((c) => c.report_id === id).map((c) => [c.absent_id || null, c.reason, c.helper_id || null, c.helper_name || null, Number(c.hours) || 0, !!c.x2, Number(c.deduct_hours) || 0, Number(c.fine) || 0].join('|')).sort()) + (v.set_at ? 's' : '') + (v.ok_at ? 'o' : ''); };
  const cvKiem = (id, it) => { const L = it == null ? [] : Array.isArray(it) ? it : [it]; const v = L.find((x) => x?._ver)?._ver; if (!v) return it;
    if (v !== cvVer(id)) throw Object.assign(new Error(`Có người vừa sửa lúc 10:15 — tải lại trang rồi sửa tiếp.`), { hint: 'sua_truoc' }); const bo = (x) => { const { _ver, ...y } = x; return y; }; return Array.isArray(it) ? it.map(bo).filter((x) => Object.keys(x).length) : bo(it); };
  return {
    app_account_perms: () => T.account_perms.map((x) => ({ ...x, granted_by: 'Chủ' })),
    app_set_account_perm({ p_account, p_perm, p_on }) {
      if (me.role !== 'chu') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      T.account_perms = T.account_perms.filter((x) => !(x.account_id === p_account && x.perm === p_perm));
      if (p_on) T.account_perms.push({ account_id: p_account, perm: p_perm, granted_at: now() });
    },
    app_cv_get({ p_id }) {
      const r = T.shift_reports.find((x) => x.id === p_id); const rv = T.cover_reviews[p_id] || {};
      const workers = (T.__eff(p_id).staff || []).filter((s) => s.worked && (s.source === 'lich' || mvIds(p_id).includes(s.employee_id))).map((s) => ({ employee_id: s.employee_id, code: emp(s.employee_id).code, name: emp(s.employee_id).name, hours: gioChia(p_id, s) }));
      return { ver: cvVer(p_id), state: state(p_id), can_classify: canCls, is_owner: isOwner, open: true, recon_status: r.recon_status, people: people(p_id), workers, fine: 200000, moved: mvIds(p_id), ft: people(p_id).filter((p) => p.kind === 'nghi').map((p) => ftTt(p_id, p.employee_id)).filter(Boolean),
        gio_lich: QT() || people(p_id).some((p) => p.kind === 'nghi' && ftCa(p_id, p.employee_id)) ? Object.fromEntries(people(p_id).filter((p) => p.kind === 'nghi').map((p) => [p.employee_id, gioLichE(p_id, p.employee_id)])) : {},
        rows: T.shift_covers.filter((c) => c.report_id === p_id).map(js), set_by: rv.set_at ? me.name : null, set_at: rv.set_at || null, ok_by: rv.ok_at ? 'admin – Chủ' : null, ok_at: rv.ok_at || null, ok_note: rv.ok_note || null };
    },
    // tệp 186: lưu riêng 1 người, giữ dòng đã lưu của người khác; đủ người thì như Lưu cả ca
    app_cv_save_one({ p_id, p_item }) {
      if (!canCls) throw new Error('Chỉ Quản lý tổng / Chủ phân loại nghỉ và làm thay.');
      p_item = cvKiem(p_id, p_item); const its = Array.isArray(p_item) ? p_item : [p_item], hs = its.map((i) => i.helper_id).filter(Boolean); p_item = its[0];
      const ab = p_item.absent_id || null, hp = p_item.helper_id || null; if (!ab && !hp) throw new Error('Dữ liệu phân loại không hợp lệ.');
      const keep = T.shift_covers.filter((c) => c.report_id === p_id && !(ab && c.absent_id === ab) && !(!ab && !c.absent_id && c.helper_id === hp) && !(!c.absent_id && hs.includes(c.helper_id)));
      write(p_id, [...keep, ...its], true);
      const P = people(p_id), rows = T.shift_covers.filter((c) => c.report_id === p_id);
      const full = P.every((p) => (p.kind === 'nghi' ? rows.some((c) => c.absent_id === p.employee_id) : rows.some((c) => c.helper_id === p.employee_id)));
      T.cover_reviews[p_id] = full ? { set_at: now() } : {};
      if (full) autoOk(p_id);
      return state(p_id);
    },
    app_cv_save({ p_id, p_items }) { if (!canCls) throw new Error('Chỉ Quản lý tổng / Chủ phân loại nghỉ và làm thay.'); p_items = cvKiem(p_id, p_items); write(p_id, p_items); T.cover_reviews[p_id] = { set_at: now() }; autoOk(p_id); return state(p_id); },
    app_cv_todo() {
      return T.shift_reports.filter((r) => r.status === 'hoan_thanh' && ['chua_phan_loai', 'lech', 'cho_duyet'].includes(state(r.id)))   /* tệp 226: cả ca đã hoàn thành đối soát */.map((r) => {
        const b = T.branches.find((x) => x.id === r.branch_id) || {}; const P = people(r.id); const nm = (k) => P.filter((p) => p.kind === k).map((p) => `${p.code} – ${p.name}`).join(', ') || null;
        return { id: r.id, branch_id: r.branch_id, branch: b.display_code || b.code, date: r.work_date, shift: r.shift, state: state(r.id), absent: nm('nghi'), helper: nm('ho_tro'), x2: null, set_by: null }; }).sort((x, y) => x.date.localeCompare(y.date) || ['Sáng', 'Chiều', 'Tối'].indexOf(x.shift) - ['Sáng', 'Chiều', 'Tối'].indexOf(y.shift));
    },
    // tệp 165: ca đã Chủ duyệt trong tháng + cờ khiếu nại chưa xem
    app_cv_done({ p_month }) {
      if (!/^\d{4}-\d{2}$/.test(p_month || '')) throw new Error('Tháng không hợp lệ.');
      return T.shift_reports.filter((r) => String(r.work_date).startsWith(p_month + '-') && state(r.id) === 'da_duyet').map((r) => {
        const b = T.branches.find((x) => x.id === r.branch_id) || {};
        const cx = T.shift_covers.filter((c) => c.report_id === r.id);
        return { id: r.id, branch_id: r.branch_id, branch: b.display_code || b.code, date: r.work_date, shift: r.shift, ok_at: T.cover_reviews[r.id].ok_at, ok_by: 'admin – Chủ',
          complaint: cx.some((c) => !c.resolved_at && (c.complaint_absent || c.complaint_helper)) }; });
    },
    app_cv_approve({ p_id, p_items, p_note, _noi }) {   // _noi: máy tự duyệt lại (Đổi cơ sở / đổi lịch) — như máy chủ tệp 368 xét người gọi
      if (!isOwner) throw new Error('Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.');
      p_items = cvKiem(p_id, p_items); const s0 = JSON.stringify([T.shift_covers, T.cover_reviews]);   // như máy chủ: lỗi giữa chừng → không lưu gì (cả phần FULL TIME đã ghi sang phiếu kia)
      try { if (p_items) write(p_id, p_items);
        if (!_noi) ftDongBo(p_id, [...new Set(T.shift_covers.filter((c) => c.report_id === p_id && c.absent_id).map((c) => c.absent_id))]);   // tệp 368: duyệt / duyệt lại → phần kia theo
        if (['chua_phan_loai', 'lech'].includes(state(p_id))) throw new Error('Chưa phân loại đủ người nghỉ / người hỗ trợ của ca.');   // như máy chủ
        if (state(p_id) !== 'khong_can') chan(p_id);   // tệp 227
        { const m = [...new Set(T.shift_covers.filter((c) => c.report_id === p_id && c.absent_id).map((c) => c.absent_id))].map((e) => ftLoi(p_id, e)).filter(Boolean); if (m.length) throw new Error(m.join(' ')); }   // tệp 366
      } catch (e) { [T.shift_covers, T.cover_reviews] = JSON.parse(s0); throw e; }
      T.cover_reviews[p_id] = { ...(T.cover_reviews[p_id] || {}), set_at: now(), ok_at: now(), ok_note: p_note || null }; ghiLog(p_id, 'duyet'); nghiHan(p_id);
      return state(p_id);
    },
    app_cv_approve_buoi({ p_date, p_shift, p_items }) {   // tệp 228: một ca lỗi → không ca nào được lưu
      if (!isOwner) throw new Error('Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.');
      { const x = gio(p_date).filter((g) => g.r.shift === p_shift && g.loi.length); if (x.length) throw new Error(`Chưa duyệt ca nào. Buổi này còn giờ sai. ${x.map((g) => `${bcode(g.r.branch_id)}: ${emp(g.e).name} ${g.text}`).join('. ')}`); }
      const s0 = JSON.stringify([T.shift_covers, T.cover_reviews]); const kq = [];
      for (const x of p_items) { const r = T.shift_reports.find((q) => q.id === x.id); try { if (r.work_date !== p_date || r.shift !== p_shift) throw new Error('Ca không thuộc buổi đang duyệt — tải lại trang.');
        write(x.id, x.items); ftDongBo(x.id, [...new Set(T.shift_covers.filter((c) => c.report_id === x.id && c.absent_id).map((c) => c.absent_id))]);   // tệp 368
        if (['chua_phan_loai', 'lech'].includes(state(x.id))) throw new Error('Chưa phân loại đủ người nghỉ / người hỗ trợ của ca.'); chan(x.id);
        { const m = [...new Set(T.shift_covers.filter((c) => c.report_id === x.id && c.absent_id).map((c) => c.absent_id))].map((e) => ftLoi(x.id, e)).filter(Boolean); if (m.length) throw new Error(m.join(' ')); }   // tệp 366
        T.cover_reviews[x.id] = { set_at: now(), ok_at: now() }; ghiLog(x.id, 'duyet'); kq.push({ id: x.id, state: state(x.id) }); if (window.__MOLAI === x.id) r.recon_status = 'mo_lai'; }
      catch (e) { [T.shift_covers, T.cover_reviews] = JSON.parse(s0); throw new Error(`Chưa duyệt ca nào. ${bcode(r.branch_id)} ca ${r.shift}: ${e.message}`); } }
      p_items.forEach((x) => nghiHan(x.id));   // 30/12: cả buổi duyệt xong mới cho Ngừng làm
      return kq;
    },
    app_cv_thang({ p_month }) { chiDuyet(); if (Array.isArray(window.__BLN_DB)) return window.__BLN_DB.filter((x) => String(x.date).startsWith(p_month)).map((x) => ({ ...x }));   // bài thử Bảng lương theo ngày tự đặt định biên
      return sent(p_month).filter((r) => SW[r.shift]).map((r) => ({ id: r.id, date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: bcode(r.branch_id), st: state(r.id), do: r.recon_status === 'hoan_thanh' || T.cover_reviews[r.id]?.ok_at ? 0 : gioDo(r.id).length, ...dinhBien(r) })); },
    app_cv_buoi({ p_date }) { chiDuyet(); const chu = (x) => (!x ? 'không có trong phiếu' : !x.worked ? 'nghỉ' : `có làm ${x.time_in}–${x.time_out}`), kh = (x) => (!x ? '' : !x.worked ? 'nghi' : `${x.time_in}-${x.time_out}`);
      return { db: sent(p_date).filter((r) => SW[r.shift]).map(dinhBien), nhan: sent(p_date).flatMap((r) => { const g = T.shift_report_staff.filter((x) => x.report_id === r.id), n = T.__eff(r.id).staff || [];
        return [...new Set([...g, ...n].map((x) => x.employee_id))].flatMap((e) => { const a = g.find((x) => x.employee_id === e), b = n.find((x) => x.employee_id === e), khac = kh(a) !== kh(b); if (!khac && !(a?.source === 'ho_tro' && b?.worked)) return [];
          return [{ report_id: r.id, employee_id: e, code: emp(e).code, name: emp(e).name, k: !khac ? 'ngoai' : !a ? 'THÊM' : !b ? 'BỎ' : 'SỬA', from: chu(a), to: chu(b), note: b?.note || null, lan: khac ? (window.__LAN || {})[`${r.id}:${e}`] || [{ at: now(), by: 'admin – Chủ', vai: 'CHỦ', why: 'thử', from: chu(a), to: chu(b) }] : [], by: khac ? null : 'NV chốt ca', at: khac ? null : now() }]; }); }) }; },
    app_cv_lich_su({ p_month }) { chiDuyet(); const L = T.cv_log.filter((l) => String((T.shift_reports.find((r) => r.id === l.report_id) || {}).work_date).startsWith(p_month));
      return { open: true, ten: Object.fromEntries(L.flatMap((l) => [...(l.before || []), ...(l.after || [])]).flatMap((c) => [c.absent_id, c.helper_id]).filter(Boolean).map((i) => [i, `${emp(i).code} – ${emp(i).name}`])),
        rows: [...L].reverse().map((l) => { const r = T.shift_reports.find((x) => x.id === l.report_id), cuoi = L.filter((x) => x.report_id === l.report_id).pop() === l; return { ...l, date: r.work_date, shift: r.shift, branch_id: r.branch_id, branch: bcode(r.branch_id), cuoi, hien: cuoi ? state(r.id) : null }; }) }; },
    // tệp 368: ca FULL TIME còn lệch (khác lý do · một phiếu làm một phiếu nghỉ · phạt hai lần · hai phiếu cùng làm mà giờ khác nhau từ 30 phút)
    app_ft_lech({ p_from, p_to }) {
      if (!isOwner) return [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(p_to || '') || p_to < p_from) throw new Error('Khoảng ngày không hợp lệ.');
      const out = [], seen = new Set();
      for (const f of (T.ft_lich || []).filter((x) => x.d >= p_from && x.d <= p_to && FTW[x.ft])) {
        if (seen.has(`${f.d}|${f.b}|${f.e}`)) continue; seen.add(`${f.d}|${f.b}|${f.e}`);
        const r0 = T.shift_reports.find((q) => q.branch_id === f.b && q.work_date === f.d && ftNhom(q.id, f.e)); if (!r0) continue;
        const parts = ftNhom(r0.id, f.e).filter((q) => rep_(q).status === 'hoan_thanh').map((q) => { const R = rep_(q), s = (T.__eff(q).staff || []).find((z) => z.employee_id === f.e);
          const nghi = people(q).some((x) => x.employee_id === f.e && x.kind === 'nghi'), L = T.shift_covers.filter((c) => c.report_id === q && c.absent_id === f.e), k = L[0];
          return { report_id: q, shift: R.shift, nghi, lam: s ? !!s.worked : null, gio: s && s.worked && s.time_in ? `${s.time_in}–${s.time_out}` : null, reason: k?.reason || null, nh_chon: k?.nh_chon || null,
            fine: k ? Number(k.fine || 0) : 0, deduct_hours: k ? Number(k.deduct_hours || 0) : 0, so_phat: L.filter((c) => Number(c.fine) > 0).length, duyet: !!T.cover_reviews[q]?.ok_at, loi: nghi ? ftLoi(q, f.e) : null }; });
        if (parts.length < 2) continue;
        const loai = [], them = {};
        if (parts.some((x) => x.loi)) loai.push('mau_thuan');
        if (new Set(parts.filter((x) => x.nghi && x.reason).map((x) => `${x.reason}|${x.nh_chon || ''}`)).size > 1) loai.push('khac_ly_do');
        if (parts.reduce((t, x) => t + x.so_phat, 0) > 1) loai.push('phat_hai');
        if (!loai.length && parts.length === 2 && parts.every((x) => x.lam && x.gio)) {   // như app__gio_ngay: ghép theo giờ vào sớm nhất – ra muộn nhất, chia ở giờ bắt đầu ca sau
          const [X, Y] = parts, [xa, xb0] = X.gio.split('–').map(mn), [ya, yb0] = Y.gio.split('–').map(mn), xb = xb0 <= xa ? xb0 + 1440 : xb0, yb = yb0 <= ya ? yb0 + 1440 : yb0, cat = SW[Y.shift]?.[0];
          const giao = Math.min(xb, yb) > Math.max(xa, ya) && cat != null, ua = Math.min(xa, ya), ub = Math.max(xb, yb);
          const gx = giao ? (Math.min(cat, ub) - ua) / 60 : (xb - xa) / 60, gy = giao ? (ub - Math.max(cat, ua)) / 60 : (yb - ya) / 60;
          const dx = gx - (giao ? Math.max(0, Math.min(xb, cat) - xa) / 60 : gx), dy = gy - (giao ? Math.max(0, yb - Math.max(ya, cat)) / 60 : gy);
          if (Math.max(dx, dy) >= 0.5) { loai.push('gio_lech'); Object.assign(them, { tinh: gx + gy, du: Math.max(dx, 0) + Math.max(dy, 0) }); X.tinh = gx; X.du = dx; Y.tinh = gy; Y.du = dy; } }
        if (loai.length) out.push({ date: f.d, branch_id: f.b, branch: bcode(f.b), employee_id: f.e, code: emp(f.e).code, name: emp(f.e).name, ft: f.ft, loai, parts, ...them });
      }
      return out.sort((a, b) => a.date.localeCompare(b.date) || a.branch_id - b.branch_id || String(a.code).localeCompare(String(b.code)));
    },
    app_cv_ngay({ p_date }) {
      const st = sent(p_date).flatMap((r) => (T.__eff(r.id).staff || []).map((s) => ({ r, e: s.employee_id, src: s.source, w: !!s.worked })));
      return { gio: gio(p_date).filter((g) => g.loi.length).map((g) => ({ report_id: g.r.id, employee_id: g.e, shift: g.r.shift, text: g.text })),
        moved: sent(p_date).flatMap((r) => moved(r.id).map((m) => ({ report_id: r.id, ...m }))),
        goi_y: QT() ? st.filter((a) => a.src === 'lich' && !a.w).flatMap((a) => st.filter((o) => o.e === a.e && o.r.shift !== a.r.shift && o.src === 'ho_tro' && o.w).map((o) => ({ report_id: a.r.id, employee_id: a.e, shift: o.r.shift, branch: bcode(o.r.branch_id) }))) : [],
        ba_ca: QT() ? [...new Set(st.map((a) => a.e))].filter((e) => new Set(st.filter((a) => a.e === e && a.w).map((a) => a.r.shift)).size >= 3) : [], lich_doi: window.__LICHDOI || [], quan: T.branches.map((b) => ({ id: b.id, name: bcode(b.id) })) };
    },
    app_gio_sua({ p_month }) {
      if (!canCls) throw new Error('Chỉ Chủ / Quản lý tổng xem được giờ cần sửa.');
      const by = {}; gio(p_month).filter((g) => g.loi.length).forEach((g) => { const done = g.r.recon_status === 'hoan_thanh' || !!T.cover_reviews[g.r.id]?.ok_at; const x = by[g.r.work_date + '|' + g.e] ||= { date: g.r.work_date, employee_id: g.e, code: emp(g.e).code, name: emp(g.e).name, done: true, items: [] };
        x.done = x.done && done; x.items.push({ report_id: g.r.id, branch: bcode(g.r.branch_id), shift: g.r.shift, in: g.s.time_in, out: g.s.time_out, hours: g.g, loi: g.loi, text: g.text, done }); });
      return { month: p_month, open: true, rows: Object.values(by).sort((x, y) => x.date.localeCompare(y.date)) };
    },
    app_cv_chuyen_cu({ p_month }) { return T.shift_covers.filter((c) => c.absent_id && c.reason !== 'doi_ca' && T.cover_reviews[c.report_id]?.ok_at).flatMap((c) => { const r = T.shift_reports.find((x) => x.id === c.report_id); const m = r && String(r.work_date).startsWith(p_month) && moved(r.id).find((z) => z.employee_id === c.absent_id && z.dir === 'ra');
      return m ? [{ ...js(c), date: r.work_date, shift: r.shift, branch: bcode(r.branch_id), other: m.other, open: true }] : []; }); },
    app_cv_bo_dong_chuyen({ p_cover }) { if (!isOwner) throw new Error('Chỉ Chủ / Quản lý tổng đổi dòng đã duyệt.'); const c = T.shift_covers.find((x) => x.id === p_cover); if (!c) throw new Error('Không tìm thấy dòng này.');
      if (conThay(c.report_id, c.helper_id, c.x2)) Object.assign(c, { absent_id: null, reason: 'thieu_lich', deduct_hours: 0, fine: 0 }); else T.shift_covers = T.shift_covers.filter((x) => x !== c); ghiLog(c.report_id, 'sua'); },
    // tệp 231: đổi lịch A ⇄ C giữa hai cơ sở rồi ghi A nghỉ ở quán của C (cùng luật và lời từ chối như máy chủ; kiểm hết trước khi ghi)
    app_cv_doi_lich({ p_report_a, p_a, p_report_c, p_c, p_nghi, p_reason }) {
      if (!isOwner) throw new Error('Chỉ Chủ / Quản lý tổng đổi lịch giữa hai cơ sở.'); if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');
      const ra = T.shift_reports.find((x) => x.id === p_report_a), rc = T.shift_reports.find((x) => x.id === p_report_c);
      if (!ra || !rc || ra.status !== 'hoan_thanh' || rc.status !== 'hoan_thanh') throw new Error('Cả hai cơ sở phải chốt ca này xong mới đổi lịch được.');
      if (ra.work_date !== rc.work_date || ra.shift !== rc.shift || ra.branch_id === rc.branch_id) throw new Error('Hai phiếu phải cùng ngày, cùng ca và khác cơ sở — tải lại trang.');
      const sa = T.__eff(p_report_a).staff || [], sc = T.__eff(p_report_c).staff || [], f = (L, e) => L.find((s) => s.employee_id === e), za = f(sa, p_a), zca = f(sa, p_c), zc = f(sc, p_c);
      if (!za || za.source !== 'lich' || za.worked) throw new Error('Người nghỉ phải là người trong lịch của ca và không đi làm (có thể vừa được đổi) — tải lại trang.');
      if (!zc || zc.source !== 'lich' || zc.worked) throw new Error('Người đổi lịch phải có lịch ở cơ sở kia và không làm ở đó — tải lại trang.');
      if (!zca || zca.source !== 'ho_tro' || !zca.worked) throw new Error('Người đổi lịch phải đang làm ngoài lịch ở cơ sở của người nghỉ.');
      if (f(sc, p_a)) throw new Error('Người nghỉ đã có tên ở phiếu cơ sở kia — sửa ở phiếu đó.');
      if ([...sa, ...sc].some((s) => [p_a, p_c].includes(s.employee_id) && Number(s.cash_paid) > 0)) throw new Error('Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.');
      { const k = T.shift_covers.find((c) => c.report_id === p_report_a && c.helper_id === p_c && c.absent_id && c.absent_id !== p_a); if (k) throw new Error(`Người đổi lịch đang ghi làm thay cho ${emp(k.absent_id).code} – ${emp(k.absent_id).name} ở ca này. Sửa dòng nghỉ của người đó trước rồi đổi lịch.`); }
      const rs = p_nghi ? p_nghi.reason : null, hs = (p_nghi?.helpers || []).filter((h) => h.helper_id);
      if (p_nghi && !['tu_tim', 'nho_ql', 'ma_chay', 'bo_ca'].includes(rs)) throw new Error('Chọn lý do nghỉ.');
      if (hs.some((h) => !sc.some((s) => s.employee_id === h.helper_id && s.worked))) throw new Error('Người làm thay phải đang làm ở cơ sở kia trong ca này.');
      const ghi = (r, staff) => (r.recon_status === 'hoan_thanh' ? this.app_ca_recon_direct({ p_id: r.id, p: { staff }, p_reason, p_items: ['nhan_su'] }) : this.app_ca_recon_save({ p_id: r.id, p: { staff }, p_reason }));
      ghi(ra, sa.filter((s) => s.employee_id !== p_a).map((s) => (s.employee_id === p_c ? { ...s, source: 'lich' } : s)));
      ghi(rc, [...sc.filter((s) => s.employee_id !== p_c), { employee_id: p_a, source: 'lich', role: za.role || null, worked: false, time_in: null, time_out: null, absent_reason: LBL[rs] || 'Đổi lịch', note: null, cash_paid: null }]);
      T.shift_covers = T.shift_covers.flatMap((c) => { if (c.report_id !== p_report_a || !(c.absent_id === p_a || (!c.absent_id && c.helper_id === p_c))) return [c];
        return c.absent_id === p_a && ((c.helper_id !== p_c && conThay(p_report_a, c.helper_id, c.x2)) || (!c.helper_id && c.helper_name)) ? [{ ...c, absent_id: null, reason: 'thieu_lich', deduct_hours: 0, fine: 0 }] : []; });
      T.shift_covers = T.shift_covers.flatMap((c) => { if (c.report_id !== p_report_c || c.absent_id !== p_c) return [c];
        return (conThay(p_report_c, c.helper_id, c.x2) && !T.shift_covers.some((k) => k !== c && k.report_id === p_report_c && k.helper_id === c.helper_id)) || (!c.helper_id && c.helper_name) ? [{ ...c, absent_id: null, reason: 'thieu_lich', deduct_hours: 0, fine: 0 }] : []; });
      ghiLog(p_report_a, 'sua');
      if (p_nghi) { const its = hs.length ? hs.map((h) => ({ absent_id: p_a, reason: rs, helper_id: h.helper_id, x2: !!h.x2 })) : [{ absent_id: p_a, reason: rs, helper_id: null, x2: false }];
        if (T.cover_reviews[p_report_c]?.ok_at) this.app_cv_approve({ _noi: true, p_id: p_report_c, p_items: [...T.shift_covers.filter((c) => c.report_id === p_report_c && !(!c.absent_id && hs.some((h) => h.helper_id === c.helper_id))), ...its], p_note: '' });
        else this.app_cv_save_one({ p_id: p_report_c, p_item: its }); }
      (T.cv_doi_lich = T.cv_doi_lich || []).push({ id: (T.cv_doi_lich || []).length + 1, work_date: ra.work_date, shift: ra.shift, a_emp: p_a, a_from_report: p_report_a, c_emp: p_c, c_from_report: p_report_c, by: me.name, vai: me.role === 'chu' ? 'CHỦ' : 'QLT', at: now(), reason: p_reason });
      return { state_a: state(p_report_a), state_c: state(p_report_c), canh: [] };
    },
    // tệp 237: đổi cơ sở, vẫn đi làm — hai phiếu một lần
    app_cv_doi_lam({ p_ca, p_di, p_reason }) { if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa.'); if (window.__CHAN237) throw new Error(window.__CHAN237);
      p_ca.forEach(({ id, _ver }) => T.__reconKiem?.(id, _ver, ['staff']));
      p_ca.forEach(({ id, staff }) => { const r = T.shift_reports.find((x) => x.id === id); if (r.recon_status === 'hoan_thanh') this.app_ca_recon_direct({ p_id: id, p: { staff }, p_reason, p_items: ['nhan_su'] }); else this.app_ca_recon_save({ p_id: id, p: { staff }, p_reason }); });
      if (isOwner) p_di.forEach((z) => { if (T.cover_reviews[z.id]?.ok_at) T.shift_covers.filter((c) => c.report_id === z.id && c.absent_id === z.employee_id).map((c) => c.id).forEach((id) => this.app_cv_bo_dong_chuyen({ p_cover: id })); });
      return { canh: [] }; },
    // tệp 302: Chủ bấm Chốt bảng công tháng (không còn tự khoá sau ngày 5); Mở lại cần lý do. qua_han = đã chốt
    app_luong_mo({ p_month, p_reason }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ mở lại bảng công tháng đã chốt.'); if (!String(p_reason || '').trim()) throw new Error('Ghi lý do mở lại.'); const k = (window.__LUONG ||= {})[p_month]; if (!k?.qua_han || k.mo) throw new Error('Tháng này chưa chốt bảng công nên không cần mở lại.'); window.__LUONG[p_month] = { qua_han: true, mo: true, ly_do: p_reason, boi: me.name, luc: now() }; },
    app_luong_khoa({ p_month }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ chốt bảng công tháng.'); if (p_month >= now().slice(0, 7)) throw new Error('Chỉ chốt được tháng đã qua.'); const k = (window.__LUONG ||= {})[p_month]; if (k?.qua_han && !k.mo) throw new Error('Tháng này đã chốt bảng công rồi — tải lại trang.'); window.__LUONG[p_month] = { qua_han: true, mo: false }; },
    // tệp 232: một người đổi sang quán kia và nghỉ ở đó (cùng luật và lời từ chối như máy chủ; kiểm hết trước khi ghi)
    app_cv_doi_co_so({ p_report_a, p_a, p_report_c, p_nghi, p_reason, p_duyet }) {
      if (!isOwner) throw new Error('Chỉ Chủ / Quản lý tổng đổi cơ sở cho người nghỉ.'); if (!String(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');
      const ra = T.shift_reports.find((x) => x.id === p_report_a), rc = T.shift_reports.find((x) => x.id === p_report_c);
      if (!ra || !rc || ra === rc) throw new Error('Chọn một cơ sở khác.'); if (ra.work_date !== rc.work_date || ra.shift !== rc.shift || ra.branch_id === rc.branch_id) throw new Error('Hai phiếu phải cùng ngày, cùng ca và khác cơ sở — tải lại trang.');
      const sa = T.__eff(p_report_a).staff || [], sc = T.__eff(p_report_c).staff || [], f = (L) => L.find((s) => s.employee_id === p_a), za = f(sa), zc = f(sc);
      if (!za || za.source !== 'lich') throw new Error('Người này phải có trong lịch của ca (có thể vừa được đổi) — tải lại trang.');
      if (zc && (zc.source !== 'ho_tro' || !zc.worked)) throw new Error('Người này đã có trong lịch của phiếu cơ sở kia — sửa ở phiếu đó.');
      if (zc && za.worked) throw new Error('Người này đang ghi làm ở cả hai cơ sở. Sửa giờ ở một bên trước.');
      if (Number(za.cash_paid) > 0 || Number(zc?.cash_paid) > 0) throw new Error('Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.');
      { const k = T.shift_covers.find((c) => [p_report_a, p_report_c].includes(c.report_id) && c.absent_id && c.helper_id === p_a); if (k) throw new Error(`Người này đang ghi làm thay cho ${emp(k.absent_id).code} – ${emp(k.absent_id).name}. Sửa dòng nghỉ của người đó trước.`); }
      const rs = p_nghi ? p_nghi.reason : null, hs = (p_nghi?.helpers || []).filter((h) => h.helper_id);
      if (p_nghi && !['tu_tim', 'nho_ql', 'ma_chay', 'bo_ca'].includes(rs)) throw new Error('Chọn lý do nghỉ.');
      if (hs.some((h) => !sc.some((s) => s.employee_id === h.helper_id && s.employee_id !== p_a && s.worked))) throw new Error('Người làm thay phải đang làm ở cơ sở kia trong ca này.');
      if (window.__CHAN232) throw new Error(window.__CHAN232);
      const cuA = T.shift_covers.filter((c) => c.report_id === p_report_a && c.absent_id === p_a), tru = rs === 'nho_ql' && T.cover_reviews[p_report_a]?.ok_at && cuA.some((c) => c.reason === 'nho_ql') ? cuA.filter((c) => c.reason === 'nho_ql').reduce((t, c) => t + Number(c.deduct_hours || 0), 0) : null;
      const ghi = (r, staff) => (r.recon_status === 'hoan_thanh' ? this.app_ca_recon_direct({ p_id: r.id, p: { staff }, p_reason, p_items: ['nhan_su'] }) : this.app_ca_recon_save({ p_id: r.id, p: { staff }, p_reason }));
      ghi(ra, sa.filter((s) => s.employee_id !== p_a));
      ghi(rc, [...sc.filter((s) => s.employee_id !== p_a), { employee_id: p_a, source: 'lich', role: za.role || null, worked: false, time_in: null, time_out: null, absent_reason: LBL[rs] || 'Nghỉ', note: null, cash_paid: null }]);
      (T.cv_doi_lich = T.cv_doi_lich || []).push({ id: (T.cv_doi_lich || []).length + 1, work_date: ra.work_date, shift: ra.shift, a_emp: p_a, a_name: emp(p_a).name, a_from_report: p_report_a, c_emp: null, c_from_report: p_report_c, tru_cu: tru, thay_cu: cuA.filter((c) => c.helper_id).map((c) => c.helper_id), by: me.name, vai: me.role === 'chu' ? 'CHỦ' : 'QLT', at: now(), reason: p_reason });
      T.shift_covers = T.shift_covers.flatMap((c) => { if (c.report_id === p_report_c && (c.absent_id === p_a || (!c.absent_id && c.helper_id === p_a))) return []; if (c.report_id !== p_report_a || !(c.absent_id === p_a || (!c.absent_id && c.helper_id === p_a))) return [c];
        return c.absent_id === p_a && (conThay(p_report_a, c.helper_id, c.x2) || (!c.helper_id && c.helper_name)) ? [{ ...c, absent_id: null, reason: 'thieu_lich', deduct_hours: 0, fine: 0 }] : []; });
      ghiLog(p_report_a, 'sua');
      if (p_nghi) { const its = hs.length ? hs.map((h) => ({ absent_id: p_a, reason: rs, helper_id: h.helper_id, x2: !!h.x2 })) : [{ absent_id: p_a, reason: rs, helper_id: null, x2: false }];
        if (T.cover_reviews[p_report_c]?.ok_at) this.app_cv_approve({ _noi: true, p_id: p_report_c, p_items: [...T.shift_covers.filter((c) => c.report_id === p_report_c && !(!c.absent_id && hs.some((h) => h.helper_id === c.helper_id))), ...its], p_note: '' });
        else { this.app_cv_save_one({ p_id: p_report_c, p_item: its }); if (p_duyet && state(p_report_c) === 'cho_duyet') this.app_cv_approve({ _noi: true, p_id: p_report_c, p_items: null, p_note: '' }); } }
      return { state_a: state(p_report_a), state_c: state(p_report_c), canh: [] };
    },
    app_cv_goi_y_doi_lich({ p_month }) { chiDuyet(); const S = sent(p_month).flatMap((r) => (T.__eff(r.id).staff || []).map((s) => ({ r, e: s.employee_id, src: s.source || 'lich', w: !!s.worked }))), same = (x, y) => x.r.work_date === y.r.work_date && x.r.shift === y.r.shift;
      const Cs = S.filter((y) => y.src === 'ho_tro' && y.w).flatMap((y) => S.filter((x) => same(x, y) && x.e === y.e && x.r.id !== y.r.id && x.src === 'lich' && !x.w).map((x) => ({ ry: y.r, rx: x.r, e: y.e })))
        .filter((c) => !S.some((d1) => d1.r.id === c.ry.id && d1.src === 'lich' && !d1.w && S.some((d2) => d2.e === d1.e && d2.r.id === c.rx.id && d2.src === 'ho_tro' && d2.w))).sort((a, b) => a.e - b.e);
      const As = (rid) => S.filter((n) => n.r.id === rid && n.src === 'lich' && !n.w && !S.some((l) => same(l, n) && l.e === n.e && l.w)).map((n) => n.e).sort((a, b) => a - b);
      const Bs = (rid) => S.filter((h) => h.r.id === rid && h.src === 'ho_tro' && h.w && !S.some((l) => same(l, h) && l.e === h.e && l.src === 'lich')).map((h) => h.e).sort((a, b) => a - b);
      const o = (e) => ({ id: e, code: emp(e).code, name: emp(e).name }), thu = ['Sáng', 'Chiều', 'Tối'];
      return Cs.flatMap((c) => { const a = As(c.ry.id)[Cs.filter((z) => z.ry.id === c.ry.id).indexOf(c)], b = Bs(c.rx.id).slice(Cs.filter((z) => z.rx.id === c.rx.id).indexOf(c)); if (a == null || !b.length) return [];
        return [{ date: c.ry.work_date, shift: c.ry.shift, report_a: c.ry.id, branch_a: bcode(c.ry.branch_id), report_c: c.rx.id, branch_c: bcode(c.rx.branch_id), a: o(a), c: o(c.e), b: b.map(o), da_duyet: !!(T.cover_reviews[c.ry.id]?.ok_at || T.cover_reviews[c.rx.id]?.ok_at) }]; })
        .sort((x, y) => x.date.localeCompare(y.date) || thu.indexOf(x.shift) - thu.indexOf(y.shift)); },
    app_cv_doi_lich_ngay({ p_date }) { chiDuyet(); const br = (id) => bcode((T.shift_reports.find((r) => r.id === id) || {}).branch_id); return (T.cv_doi_lich || []).filter((l) => l.work_date === p_date).map((l) => ({ ...l, branch_a: br(l.a_from_report), branch_c: br(l.c_from_report) })); },
    app_cv_complain({ p_cover, p_text }) { const c = T.shift_covers.find((x) => x.id === p_cover); if (!String(p_text || '').trim()) throw new Error('Nhập nội dung khiếu nại.'); if (c.absent_id === me.employee_id) c.complaint_absent = p_text; else c.complaint_helper = p_text; c.resolved_at = null; },
    app_cv_resolve({ p_cover, p_x2, p_deduct, p_note, p_fine }) { if (!canCls) throw new Error('Chỉ Quản lý tổng / Chủ xử lý khiếu nại.'); const c = T.shift_covers.find((x) => x.id === p_cover);
      // tệp 258: sửa / bỏ phạt — chỉ 0 hoặc 200.000đ, chỉ dòng Bỏ ca (như máy chủ)
      if (p_fine !== null && p_fine !== undefined && p_fine !== Number(c.fine || 0)) { if (![0, 200000].includes(p_fine)) throw new Error('Tiền phạt chỉ là 0đ hoặc 200.000đ.'); if (!c.absent_id || c.reason !== 'bo_ca') throw new Error('Chỉ dòng "Bỏ ca" mới có phạt.'); c.fine = p_fine; window.__FINE258 = (window.__FINE258 || []).concat([{ id: c.id, fine: p_fine }]); }
      if (p_x2 !== null && p_x2 !== undefined) c.x2 = p_x2; if (p_deduct !== null && p_deduct !== undefined) c.deduct_hours = p_deduct; c.resolved_at = now(); c.resolve_note = p_note || null; },
    // tệp 258: khiếu nại của dòng đã đổi (bài thử đặt sẵn window.__KG258 = [...])
    app_kn258_list({ p_month }) { if (!canCls) return []; return (window.__KG258 || []).filter((g) => String(g.date).startsWith(p_month)); },
    app_kn258_xong({ p_id, p_note }) { if (!canCls) throw new Error('Chỉ Quản lý tổng / Chủ xử lý khiếu nại.'); const g = (window.__KG258 || []).find((x) => x.id === p_id); if (!g) throw new Error('Không tìm thấy.'); Object.assign(g, { resolved_at: now(), resolve_note: p_note || null, resolved_by_name: me.name || 'tôi' }); },
    app_lich_thuc_te({ p_from, p_to, p_branch }) {
      return T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date >= p_from && r.work_date <= p_to && (!p_branch || r.branch_id === p_branch))
        .flatMap((r) => (T.__eff(r.id).staff || []).map((s) => ({ report_id: r.id, date: r.work_date, shift: r.shift, branch_id: r.branch_id, employee_id: s.employee_id, code: emp(s.employee_id).code, name: emp(s.employee_id).name,
          pay_cash: !!emp(s.employee_id).pay_cash, source: s.source, worked: !!s.worked, time_in: s.time_in, time_out: s.time_out, hours: hrs(s.time_in, s.time_out), official: T.__checks(r.id).includes('nhan_su'),
          // như máy chủ thật: lý do theo dòng phân loại; x2 chỉ khi ca đã duyệt và người này là người làm thay được x2
          reason: ((k) => LBL[k] || k)((T.shift_covers.find((c) => c.report_id === r.id && (c.absent_id === s.employee_id || c.helper_id === s.employee_id)) || {}).reason) || null,
          x2: T.cover_reviews?.[r.id]?.ok_at ? (T.shift_covers.find((c) => c.report_id === r.id && c.helper_id === s.employee_id) || {}).x2 ?? null : null })));
    },
    app_bang_cong({ p_month }) {
      const reps = T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date.startsWith(p_month));
      const by = {}, GN = gio(p_month);
      reps.forEach((r) => (T.__eff(r.id).staff || []).forEach((s) => { const e = emp(s.employee_id); const x = by[s.employee_id] ||= { employee_id: e.id, code: e.code, name: e.name, rank: e.rank, status: e.status, pay_cash: !!e.pay_cash, shifts: 0, hours: 0, pending: 0, cash_paid: 0, absent: 0, x2_hours: 0, deduct_hours: 0 };
        const g = GN.find((z) => z.r.id === r.id && z.e === s.employee_id); x.red ||= 0; x.red_hours ||= 0; if (g?.loi.length) { x.red++; x.red_hours += g.g; }
        if (s.worked) { if (!(g?.f && r.shift === 'Chiều')) x.shifts++; x.hours += g ? g.g : hrs(s.time_in, s.time_out); x.cash_paid += Number(s.cash_paid || 0); if (!T.__checks(r.id).includes('nhan_su')) x.pending++; } else if (!moved(r.id).some((m) => m.employee_id === s.employee_id)) x.absent++; }));
      const covers = T.shift_covers.filter((c) => reps.some((r) => r.id === c.report_id)).map((c) => { const r = T.shift_reports.find((x) => x.id === c.report_id); return { ...js(c), date: r.work_date, shift: r.shift, branch: (T.branches || []).find((b) => b.id === r.branch_id)?.code || 'LHP', approved: !!T.cover_reviews[c.report_id]?.ok_at, open: true, ...((L) => ({ nghi_tinh: !c.absent_id || L.some((z) => z.employee_id === c.absent_id && !z.worked), thay_tinh: !c.helper_id || L.some((z) => z.employee_id === c.helper_id && z.worked) }))(T.__eff(c.report_id).staff || []) }; });
      covers.filter((c) => c.approved).forEach((c) => { if (!c.thay_tinh) c.x2 = false; if (!c.nghi_tinh) { c.fine = 0; c.deduct_hours = 0; } if (c.helper_id && c.x2 && by[c.helper_id]) by[c.helper_id].x2_hours += c.hours; if (c.absent_id && by[c.absent_id]) by[c.absent_id].deduct_hours += c.deduct_hours; });
      if (!window.__KO233) { const TM = tmNguoi(p_month + '-01', p_month + '-31'); Object.values(by).forEach((x) => { const L = TM.filter((n) => n.employee_id === x.employee_id && n.st !== 'hrm'), th = L.filter((n) => !n.tien); Object.assign(x, { tm_ca: L.length, tm_hours: L.reduce((a, n) => a + n.gio, 0), tm_paid: isOwner ? L.reduce((a, n) => a + n.tien, 0) : null, tm_thieu_ca: th.length, tm_thieu_hours: th.reduce((a, n) => a + n.gio, 0), tm_x2_hours: covers.filter((c) => c.approved && c.x2 && c.helper_id === x.employee_id && L.some((n) => n.report_id === c.report_id)).reduce((a, c) => a + c.hours, 0) }); }); }
      Object.values(by).forEach((x) => { const L = window.__KO233 ? [] : tmNguoi(p_month + '-01', p_month + '-31').filter((n) => n.employee_id === x.employee_id && n.st !== 'hrm' && n.st !== 'cu'), e = emp(x.employee_id); x.thu_lai = isOwner && !e.is_outsider && !e.pay_cash && e.status === 'Đang làm' ? reps.flatMap((r) => (T.__eff(r.id).staff || []).filter((s) => s.employee_id === x.employee_id && s.worked && Number(s.cash_paid) > 0 && !L.some((n) => n.report_id === r.id)).map((s) => ({ report_id: r.id, date: r.work_date, shift: r.shift, branch: bcode(r.branch_id), tien: Number(s.cash_paid) }))) : []; });   // tệp 237
      return { month: p_month, can_resolve: canCls, is_owner: me.role === 'chu', khoa: window.__LUONG?.[p_month] || { qua_han: false, mo: false }, rows: Object.values(by).map((x) => ({ ...x, tru_am: 0, am: [], ...(window.__TRUAM?.[x.employee_id] || {}) })), covers };
    },
    // ---- tệp 296: thẻ "Việc cần làm trên HRM" — ngày một người làm ≥ 2 ca ở ≥ 2 cơ sở (như app__gio_ngay), dấu "đã làm"
    app_bc_hrm({ p_month }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      const reps = T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date.startsWith(p_month)), g = {};
      reps.forEach((r) => (T.__eff(r.id).staff || []).filter((s) => s.worked).forEach((s) => { (g[s.employee_id + '|' + r.work_date] ||= []).push({ report_id: r.id, shift: r.shift, branch_id: r.branch_id, branch: (T.branches || []).find((b) => b.id === r.branch_id)?.code || String(r.branch_id), in: s.time_in, out: s.time_out }); }));
      const thong_ca = Object.entries(g).filter(([, L]) => new Set(L.map((x) => x.branch_id)).size >= 2).map(([k, L]) => ({ employee_id: Number(k.split('|')[0]), date: k.split('|')[1], ca: L.sort((a, b) => String(a.in).localeCompare(String(b.in))) }));
      if (window.__BCH_CU) throw new Error('Could not find the function public.app_bc_hrm'); return { thong_ca: window.__BCH_TC || thong_ca, tm_cover: window.__BCH_TM || [], xong: [...((window.__BCH_XONG ||= {})[p_month] || [])], can_tick: true };
    },
    // ---- tệp 303: bù ca HRM có mà web không có (thêm người làm thêm vào ca đã chốt, giờ theo HRM) ----
    app_bc_hrm_bu_ds({ p_month }) { if (!['chu', 'ql_tong', 'ql'].includes(me.role)) throw new Error('Bạn không có quyền thực hiện thao tác này.');
      return { can: ['chu', 'ql_tong'].includes(me.role), ds: ((window.__BU ||= {})[p_month] || []).map((b) => ({ ...b, con: (T.__eff(b.r).staff || []).some((s) => Number(s.employee_id) === b.e) })) }; },
    app_bc_hrm_bu({ p_month, p_k, p_emp, p_date, p_cs, p_shift, p_in, p_out }) {
      if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng bù ca từ HRM.');
      if (window.__LUONG?.[p_month]?.qua_han && !window.__LUONG[p_month].mo) throw new Error(`Tháng ${p_month.slice(5)}/${p_month.slice(0, 4)} đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.`);
      if (!new RegExp(`^lc:${p_emp}:${String(p_date).replace(/-/g, '')}:[0-9]{1,6}$`).test(p_k || '')) throw new Error('Dòng HRM không hợp lệ — tải lại trang.');
      if (!p_in || !p_out) throw new Error('HRM thiếu giờ vào / ra của ca này — sửa trên HRM rồi tải lại file.');
      const r = T.shift_reports.find((x) => x.work_date === p_date && x.shift === p_shift && bcode(x.branch_id) === p_cs);
      if (!r || r.status !== 'hoan_thanh') throw new Error(`Ca ${p_shift} ${p_cs} ngày ${p_date.slice(8)}/${p_date.slice(5, 7)} trên web chưa chốt — chốt ca trước rồi mới bù.`);
      const B = ((window.__BU ||= {})[p_month] ||= []); if (B.some((b) => b.k === p_k)) throw new Error('Dòng này đã bù rồi — tải lại trang.');
      const st = (T.__eff(r.id).staff || []).map((x) => ({ ...x })); if (st.some((x) => Number(x.employee_id) === p_emp)) throw new Error(`${emp(p_emp).code} – ${emp(p_emp).name} đã có trong nhân sự ca này (có thể đang ghi nghỉ) — sửa ở Duyệt theo buổi.`);
      st.push({ employee_id: p_emp, source: 'ho_tro', role: null, worked: true, time_in: p_in, time_out: p_out, absent_reason: null, note: 'Bù từ HRM', cash_paid: null });
      if (r.recon_status === 'hoan_thanh') this.app_ca_recon_direct({ p_id: r.id, p: { staff: st }, p_reason: 'Bù từ HRM', p_items: ['nhan_su'] }); else this.app_ca_recon_save({ p_id: r.id, p: { staff: st }, p_reason: 'Bù từ HRM' });
      T.shift_covers.push({ id: 980000 + T.shift_covers.length, report_id: r.id, absent_id: null, helper_id: p_emp, helper_name: null, reason: 'thieu_lich', hours: null, x2: false, fine: 0, deduct_hours: 0 });
      if (Array.isArray(window.__BLN_CA)) window.__BLN_CA.push({ e: p_emp, code: emp(p_emp).code, name: emp(p_emp).name, d: p_date, cs: p_cs, ca: p_shift, in: p_in, out: p_out, r: r.id, gio: hrs(p_in, p_out), ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false, __bu: p_k });   // 11/12: Bảng lương theo ngày đọc app_bc_luong_ngay
      if (Array.isArray(window.__BCH_CA)) window.__BCH_CA.push({ e: p_emp, code: emp(p_emp).code, name: emp(p_emp).name, d: p_date, cs: p_cs, ca: p_shift, in: p_in, out: p_out, r: r.id, tm: false, __bu: p_k });   // ca web của bước so ca có thêm ca vừa bù
      B.push({ k: p_k, r: r.id, e: p_emp, d: p_date, ca: p_shift, cs: p_cs, in: p_in, out: p_out, boi: me.name, luc: now() }); return { report_id: r.id, trang: r.recon_status }; },
    app_bc_hrm_bo_bu({ p_month, p_k }) {
      if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng bỏ bù.');
      const B = (window.__BU ||= {})[p_month] || [], b = B.find((x) => x.k === p_k); if (!b) throw new Error('Không thấy dòng đã bù — tải lại trang.');
      const r = T.shift_reports.find((x) => x.id === b.r), st = (T.__eff(r.id).staff || []).filter((x) => Number(x.employee_id) !== b.e);
      if (r.recon_status === 'hoan_thanh') this.app_ca_recon_direct({ p_id: r.id, p: { staff: st }, p_reason: 'Bỏ bù từ HRM', p_items: ['nhan_su'] }); else this.app_ca_recon_save({ p_id: r.id, p: { staff: st }, p_reason: 'Bỏ bù từ HRM' });
      T.shift_covers = T.shift_covers.filter((c) => !(c.report_id === r.id && c.absent_id == null && c.helper_id === b.e && c.reason === 'thieu_lich')); B.splice(B.indexOf(b), 1); if (Array.isArray(window.__BLN_CA)) window.__BLN_CA = window.__BLN_CA.filter((c) => c.__bu !== p_k); if (Array.isArray(window.__BCH_CA)) window.__BCH_CA = window.__BCH_CA.filter((c) => c.__bu !== p_k); },
    app_bc_hrm_xong({ p_month, p_k, p_xong }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_LOI) throw new Error(window.__BCH_LOI);
      if (!/^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(p_k || '')) throw new Error('Dòng không hợp lệ — tải lại trang.');
      const S = new Set(((window.__BCH_XONG ||= {})[p_month] || [])); if (p_xong) S.add(p_k); else S.delete(p_k); window.__BCH_XONG[p_month] = [...S];
    },
    // ---- tệp 297: ca thực tế của tháng để so với HRM (bài thử tự đặt window.__BCH_CA; __BCH_CA_LOI = máy chủ lỗi)
    // ---- tệp 299: khoản cộng / trừ nhập tay (window.__BCH_KHOAN; __BCH_KHOAN_CU = máy chủ chưa có tệp 299)
    app_bc_hrm_khoan({ p_month }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_KHOAN_CU) throw new Error('Could not find the function public.app_bc_hrm_khoan');
      return JSON.parse(JSON.stringify((window.__BCH_KHOAN ||= []).filter((k) => k.d.startsWith(p_month)).sort((a, b) => a.d.localeCompare(b.d) || a.id - b.id)));
    },
    app_bc_hrm_khoan_save({ p_id, p_emp, p_ngay, p_cs, p_cong, p_tien, p_ly_do }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_KHOAN_LOI) throw new Error(window.__BCH_KHOAN_LOI);
      if (!(p_tien > 0) || p_tien > 50000000) throw new Error('Số tiền phải lớn hơn 0 và không quá 50.000.000đ.'); if (!String(p_ly_do || '').trim()) throw new Error('Ghi lý do.');
      const K = (window.__BCH_KHOAN ||= []), o = { e: p_emp, d: p_ngay, cs: p_cs, cong: !!p_cong, tien: p_tien, ly_do: String(p_ly_do).trim(), by: 'Người thử', at: '2026-11-05 09:30:00' };
      if (p_id == null) { const k = { id: (window.__BCH_KHOAN_ID = (window.__BCH_KHOAN_ID || 900) + 1), ...o }; K.push(k); return k; }
      const k = K.find((x) => x.id === p_id); if (!k) throw new Error('Khoản này không còn — tải lại trang.'); Object.assign(k, o); return k;
    },
    app_bc_hrm_khoan_del({ p_id }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      window.__BCH_KHOAN = (window.__BCH_KHOAN || []).filter((x) => x.id !== p_id);
    },
    // ---- tệp 298: file HRM (đã đọc) lưu trên máy chủ theo tháng — tải file mới thì thay file cũ
    app_bc_hrm_file({ p_month }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_FILE_CU) throw new Error('Could not find the function public.app_bc_hrm_file');
      const f = (window.__BCH_FILE ||= {})[p_month] || {}; return JSON.parse(JSON.stringify({ luong: f.luong || null, cc: f.cc || null }));
    },
    app_bc_hrm_file_save({ p_month, p_loai, p_data, p_ten, p_n }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_FILE_CU) throw new Error('Could not find the function public.app_bc_hrm_file_save');
      if (window.__BCH_FILE_LOI) throw new Error(window.__BCH_FILE_LOI);
      if (!['luong', 'cc'].includes(p_loai)) throw new Error('Loại file không hợp lệ.');
      const F = ((window.__BCH_FILE ||= {})[p_month] ||= {}); if (p_data == null) { delete F[p_loai]; return null; }
      const o = { ten: p_ten || '', n: p_n || 1, at: window.__BCH_AT || '2026-11-05 09:30:00', by: 'Người thử' }; F[p_loai] = { data: JSON.parse(JSON.stringify(p_data)), ...o }; return o;
    },
    // ---- tệp 304: Bảng lương theo ngày (trang thử, chỉ Chủ) — bài thử tự đặt window.__BLN_CA; __BLN_CU = máy chủ chưa có hàm
    app_bc_luong_ngay({ p_month }) {
      if (window.__BLN_CU) throw new Error('Could not find the function public.app_bc_luong_ngay');
      if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng xem bảng lương theo ngày.');   // tệp 307
      return (window.__BLN_CA || []).filter((c) => String(c.d).startsWith(p_month)).map((c) => ({ ...c }));
    },
    // ---- tệp 307: ghép mã thử việc (web mã TV… ↔ mã số trên HRM), nhớ luôn; window.__GHEP_CU = máy chủ chưa có tệp 307
    app_bc_ma_ghep() { if (window.__GHEP_CU) throw new Error('Could not find the function public.app_bc_ma_ghep'); if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Bạn không có quyền thực hiện thao tác này.');
      return Object.entries(window.__GHEP ||= {}).map(([e, ma]) => ({ e: Number(e), code: emp(Number(e)).code, name: emp(Number(e)).name, ma })); },
    app_bc_ma_ghep_luu({ p_emp, p_ma }) { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng ghép mã thử việc.');
      const m = String(p_ma || '').trim().toUpperCase().replace(/^0+(?=.)/, ''); if (!/^[0-9A-Z]{1,20}$/.test(m)) throw new Error('Mã HRM không hợp lệ.');
      if (String(emp(p_emp).code).toUpperCase() === m) throw new Error('Mã HRM trùng mã web của người này — không cần ghép.'); (window.__GHEP ||= {})[p_emp] = m; return { e: p_emp, ma: m }; },
    app_bc_ma_ghep_bo({ p_emp }) { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng bỏ ghép mã.'); const co = !!(window.__GHEP ||= {})[p_emp]; delete window.__GHEP[p_emp]; return { ok: co }; },
    app_bc_hrm_ca({ p_month }) {
      if (me.role === 'nv') throw new Error('Bạn không có quyền thực hiện thao tác này.');
      if (window.__BCH_CA_LOI) throw new Error(window.__BCH_CA_LOI);
      return (window.__BCH_CA || []).filter((c) => String(c.d).startsWith(p_month)).map((c) => ({ ...c }));
    },
    // ---- tệp 233: ghép phiếu chi trả lương tiền mặt (cùng luật và lời từ chối như máy chủ; kiểm hết trước khi ghi)
    app_tm_ngay({ p_date }) { tmNeed(); return tmNguoi(p_date, p_date); },
    app_tm_thang({ p_month }) { tmNeed(); const d = new Date(p_month + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); const t = d.toISOString().slice(0, 10); return { open: !window.__TMKHOA, nguoi: tmNguoi(p_month + '-01', t), phieu: tmPhieu(p_month + '-01', cong(t, 7), true), qlt: tmQlt(p_month + '-01', t) }; },
    app_tm_qlt_luu({ p_id, p_ngay, p_amount, p_anh, p_dong, p_da_thay }) { tmNeed(); if (window.__TMKHOA) throw new Error('Tháng 11/2026 đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.');
      const k = (L) => L.map((x) => `${x.report_id}:${x.employee_id}:${x.amount}`).sort().join('|'), hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_ngay || '')) throw new Error('Chọn ngày chuyển khoản.'); if (p_ngay > hom) throw new Error('Ngày chuyển khoản không được sau hôm nay.'); if (!(p_amount > 0)) throw new Error('Ghi số tiền chuyển khoản.');
      if (!/^qlt\//.test(p_anh || '')) throw new Error('Không thấy ảnh hoá đơn chuyển khoản. Tải lại ảnh rồi lưu.'); if (!(p_dong || []).length) throw new Error('Chọn ít nhất một ca được trả.');
      let q = null; if (p_id != null) { q = T.tm_qlt.find((x) => x.id === p_id); if (!q) throw new Error('Lần chuyển này vừa bị xoá ở máy khác. Tải lại trang.'); if (k(T.cv_tra_tien.filter((x) => x.pay_report_id === -1 && x.mkey === 'qlt:' + q.id)) !== k(p_da_thay || [])) throw new Error('Lần chuyển này vừa được sửa ở máy khác. Tải lại trang rồi sửa.'); }
      let tong = 0; const seen = new Set(), moi = p_dong.map((x) => { const n = tmNguoi('0000', '9999').find((z) => z.report_id === x.report_id && z.employee_id === x.employee_id), e = emp(x.employee_id); if (!(Number.isInteger(x.amount) && x.amount > 0)) throw new Error(`Số tiền trả cho ${e.name} phải lớn hơn 0.`);
        if (!n) throw new Error(`${e.code} – ${e.name} không phải ca trả tiền mặt ở ca này (không làm, hoặc đang tính lương HRM).`); if (n.st === 'hrm') throw new Error(`${e.code} – ${e.name} đang được ghi "tính lương HRM" ở ca này. Bỏ ghi đó trước.`); if (n.date > p_ngay) throw new Error(`Ngày chuyển khoản ${p_ngay} trước ngày làm của ${e.name} (${n.date}). Sửa lại ngày chuyển.`);
        const key = `${x.report_id}:${x.employee_id}`; if (seen.has(key)) throw new Error(`${e.code} – ${e.name} được chọn hai lần cho cùng một ca.`); seen.add(key); tong += x.amount; return x; });
      if (tong !== p_amount) throw new Error(`Phải chia đủ đúng số tiền chuyển (đã chia ${tong} trên ${p_amount}).`);
      if (q) { Object.assign(q, { ngay: p_ngay, amount: p_amount, anh: p_anh, sua_by: me.name, sua_at: now() }); T.cv_tra_tien = T.cv_tra_tien.filter((x) => !(x.pay_report_id === -1 && x.mkey === 'qlt:' + q.id)); } else { q = { id: ++qltId, ngay: p_ngay, amount: p_amount, anh: p_anh, by: me.name, at: now(), sua_by: null, sua_at: null }; T.tm_qlt.push(q); }
      const mk = 'qlt:' + q.id; T.cv_tra_tien = T.cv_tra_tien.filter((x) => !(moi.some((y) => y.report_id === x.report_id && y.employee_id === x.employee_id) && !tmCon(x))).concat(moi.map((x) => ({ id: ++tmId, report_id: x.report_id, employee_id: x.employee_id, pay_report_id: -1, mkey: mk, pay_amount: p_amount, pay_note: 'Quản lý tổng chuyển khoản', pay_date: p_ngay, pay_shift: null, pay_branch: null, amount: x.amount, by: me.name, at: now() })));
      (window.__QLT_LOG ||= []).push({ fn: 'luu', id: q.id, p_dong }); return q.id; },
    app_tm_qlt_xoa({ p_id, p_da_thay }) { tmNeed(); if (window.__TMKHOA) throw new Error('Tháng 11/2026 đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.'); const k = (L) => L.map((x) => `${x.report_id}:${x.employee_id}:${x.amount}`).sort().join('|');
      const q = T.tm_qlt.find((x) => x.id === p_id); if (!q) throw new Error('Lần chuyển này đã bị xoá. Tải lại trang.'); const cu = T.cv_tra_tien.filter((x) => x.pay_report_id === -1 && x.mkey === 'qlt:' + q.id); if (k(cu) !== k(p_da_thay || [])) throw new Error('Lần chuyển này vừa được sửa ở máy khác. Tải lại trang rồi xoá.');
      T.cv_tra_tien = T.cv_tra_tien.filter((x) => !cu.includes(x)); T.tm_qlt = T.tm_qlt.filter((x) => x !== q); (window.__QLT_LOG ||= []).push({ fn: 'xoa', id: q.id }); return q.anh; },
    app_tm_khung({ p_report, p_emp, p_pay_report, p_mkey }) { tmNeed(); void p_emp; const d = p_report ? T.shift_reports.find((r) => r.id === p_report)?.work_date : p_pay_report ? T.shift_reports.find((r) => r.id === p_pay_report)?.work_date : (T.fin_entries || []).find((f) => 'so:' + f.id === p_mkey)?.entry_date;
      if (!d) throw new Error('Không tìm thấy ca hoặc phiếu chi này.');
      return { open: !window.__TMKHOA, nguoi: tmNguoi(cong(d, -7), p_report ? cong(d, 7) : d), phieu: p_report ? tmPhieu(d, cong(d, 7), false) : tmPhieu(d, d, false).filter((p) => p.pay_report_id === p_pay_report && p.mkey === p_mkey) }; },
    app_tm_ghep({ p_pay_report, p_mkey, p_dong, p_da_thay }) { tmNeed(); if (p_pay_report < 0) throw new Error('Lần Quản lý tổng trả ngoài sửa ở khung Quản lý tổng trả ngoài.'); const k = (L) => L.map((x) => `${x.report_id}:${x.employee_id}:${x.amount}`).sort().join('|'), cu = T.cv_tra_tien.filter((x) => x.pay_report_id === p_pay_report && x.mkey === p_mkey);
      if (window.__TMKHOA) throw new Error('Tháng 11/2026 đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.'); if (window.__CHAN233) throw new Error(window.__CHAN233);
      if (k(cu) !== k(p_da_thay || [])) throw new Error('Phiếu này vừa được ghép ở máy khác. Tải lại trang rồi ghép.');
      const m = tmChi('0000', '9999').find((x) => x.pay_report_id === p_pay_report && x.mkey === p_mkey); if (p_dong.length && !m) throw new Error('Phiếu chi này vừa bị sửa hoặc xoá. Tải lại trang rồi chọn lại.');
      let tong = 0; const seen = new Set(), moi = p_dong.map((x) => { const n = tmNguoi('0000', '9999').find((z) => z.report_id === x.report_id && z.employee_id === x.employee_id), e = emp(x.employee_id); if (!(Number.isInteger(x.amount) && x.amount > 0)) throw new Error(`Số tiền trả cho ${e.name} phải lớn hơn 0.`);
        if (!n) throw new Error(`${e.code} – ${e.name} không phải ca trả tiền mặt ở ca này (không làm, hoặc đang tính lương HRM).`); if (n.st === 'hrm') throw new Error(`${e.code} – ${e.name} đang được ghi "tính lương HRM" ở ca này. Bỏ ghi đó trước.`); if (n.date > m.date || n.date < cong(m.date, -7)) throw new Error('Phiếu chi chỉ ghép được ca từ 7 ngày trước tới ngày đó.');
        const key = `${x.report_id}:${x.employee_id}`; if (seen.has(key)) throw new Error(`${e.code} – ${e.name} được chọn hai lần cho cùng một ca.`); seen.add(key); tong += x.amount; return { id: ++tmId, report_id: x.report_id, employee_id: x.employee_id, pay_report_id: p_pay_report, mkey: p_mkey, pay_amount: m.amount, pay_note: m.note, pay_date: m.date, pay_shift: m.shift, pay_branch: m.branch, amount: x.amount, by: me.name, at: now() }; });
      if (moi.length && tong > m.amount) throw new Error(`Chia quá số tiền của phiếu (${tong} trên ${m.amount}).`);
      T.cv_tra_tien = T.cv_tra_tien.filter((x) => !cu.includes(x) && !(moi.some((y) => y.report_id === x.report_id && y.employee_id === x.employee_id) && !tmCon(x))).concat(moi); if (moi.length) T.cv_tra_tien_bo = T.cv_tra_tien_bo.filter((o) => !(o.kind === 'khong_phai' && o.pay_report_id === p_pay_report && o.mkey === p_mkey)); return { dong: moi.length, tong }; },
    app_tm_bo({ p_kind, p_report, p_emp, p_pay_report, p_mkey, p_on }) { tmNeed(); if (window.__TMKHOA) throw new Error('Tháng 11/2026 đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.'); const la = (o) => o.kind === p_kind && (p_kind === 'hrm' ? o.report_id === p_report && o.employee_id === p_emp : o.pay_report_id === p_pay_report && o.mkey === p_mkey);
      if (!p_on) { T.cv_tra_tien_bo = T.cv_tra_tien_bo.filter((o) => !la(o)); return null; }
      if (p_kind === 'hrm' && emp(p_emp).is_outsider) throw new Error('Người ngoài luôn trả tiền mặt, không tính lương HRM.'); if (p_kind === 'hrm' && T.cv_tra_tien.some((x) => x.report_id === p_report && x.employee_id === p_emp)) throw new Error('Ca này đang ghép phiếu chi. Bỏ ghép trước.');
      if (p_kind === 'khong_phai' && T.cv_tra_tien.some((x) => x.pay_report_id === p_pay_report && x.mkey === p_mkey)) throw new Error('Phiếu này đang được ghép. Bỏ ghép trước.'); if (!T.cv_tra_tien_bo.some(la)) T.cv_tra_tien_bo.push({ kind: p_kind, report_id: p_report, employee_id: p_emp, pay_report_id: p_pay_report, mkey: p_mkey }); return null; },
    // ---- tệp 310: Chốt tuần (đối soát HRM). window.__TUAN_CHUA = { 'YYYY-MM-DD': số buổi chưa duyệt } để thử tuần còn buổi chưa duyệt. ----
    app_hrm_tuan_ds() { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng xem chốt tuần.');
      const hn = now().slice(0, 10), d = new Date(hn + 'T00:00:00Z'), t0 = new Date(d - ((d.getUTCDay() + 6) % 7) * 864e5);
      return { tuan: [0, 1, 2, 3, 4, 5].map((i) => tuanTt(new Date(t0 - i * 7 * 864e5).toISOString().slice(0, 10))), la_chu: me.role === 'chu', hom_nay: hn }; },
    app_hrm_tuan_chot({ p_tu }) { if (!['chu', 'ql_tong'].includes(me.role)) throw new Error('Chỉ Chủ / Quản lý tổng chốt tuần.'); const t = tuanTt(p_tu);
      if (t.den >= now().slice(0, 10)) throw new Error('Tuần chưa hết.'); if (t.chua_duyet) throw new Error(`Còn ${t.chua_duyet} buổi chưa duyệt xong trong tuần này.`);
      T.hrm_tuan[p_tu] = { ...(T.hrm_tuan[p_tu] || {}), dang_chot: true, chot_luc: now(), chot_boi: me.name }; (window.__LOG = window.__LOG || []).push(['rpc', 'app_hrm_tuan_chot', p_tu]); return tuanTt(p_tu); },   // như máy chủ: chốt lại giữ cột Đồng ý (tệp 312)
    app_hrm_tuan_mo({ p_tu }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ mở lại tuần đã chốt.'); const x = T.hrm_tuan[p_tu]; if (!x?.dang_chot) throw new Error('Tuần này chưa chốt.');
      Object.assign(x, { dang_chot: false, mo_lai_luc: now(), mo_lai_boi: me.name }); (window.__LOG = window.__LOG || []).push(['rpc', 'app_hrm_tuan_mo', p_tu]); return tuanTt(p_tu); },
    // ---- tệp 312: máy sửa trên HRM — cùng luật + lời từ chối như máy chủ (Đồng ý / Hoàn lại / tự lập chỉ Chủ; Chủ + Quản lý tổng xem và chạy máy). Lệnh gọi đã có trong window.__LOG (sb_gia ghi mọi rpc).
    app_hrm_so_ds({ p_tu }) { hrmCan('Chỉ Chủ / Quản lý tổng xem việc máy sửa trên HRM.'); return soDs(p_tu); },
    app_hrm_so_dong_y({ p_tu, p_moi, p_xoa, p_may, p_lai = null }) {   // tệp 314: p_lai = id việc lỗi anh tích làm lại (null = mọi việc lỗi), mỗi việc mới kèm truoc
      if (me.role !== 'chu') throw new Error('Chỉ Chủ đồng ý cho máy sửa trên HRM.');
      if (p_may && !T.hrm_tu_lap) throw new Error('Chưa bật "Từ nay tự lập không cần hỏi" — chờ Chủ bấm Đồng ý.');
      const t = T.hrm_tuan[p_tu]; if (!t?.dang_chot) throw new Error('Tuần này chưa chốt (hoặc đã mở lại) — chốt tuần rồi mới cho máy sửa.');
      const xo = (p_xoa || []).map(Number), mo = p_moi || [], bay = now(), may = !!p_may;
      const lai = p_lai == null ? null : p_lai.map(Number), laiOk = (s) => lai == null || lai.includes(s.id);
      const dem = mo.length + xo.length + T.hrm_so.filter((s) => s.tu === p_tu && ['loi', 'loi_xoa'].includes(s.trang) && !xo.includes(s.id) && laiOk(s)).length;
      if (dem > 60) throw new Error(`Quá 60 việc một lần (${dem} việc) — anh xem lại tuần này, làm bớt bằng tay.`);
      // tệp 317 (rà soát cuối I3): gỡ mọi lịch đã gỡ một phần rồi lỗi không làm lại — chỉ Hoàn lại (máy chủ thật kiểm sau bước 1, lỗi thì hoàn tác cả lần gọi)
      const goDo = (s) => s.nguon === 'gq' && (s.go || []).length > 0;
      if (lai != null && T.hrm_so.some((s) => s.tu === p_tu && s.trang === 'loi' && lai.includes(s.id) && !xo.includes(s.id) && goDo(s)))
        throw new Error('Việc gỡ mọi lịch này máy đã gỡ một phần rồi lỗi — không làm lại được (số phạt HRM đã đổi). Anh bấm Hoàn lại (máy thêm lại hàng đã gỡ), sau đó máy lập việc mới.');
      for (const id of [...xo].sort((a, b) => a - b)) { const s = T.hrm_so.find((x) => x.id === id); if (!s) continue; if (s.tu !== p_tu) throw new Error(`Việc #${id} không thuộc tuần này.`);
        if (s.trang === 'cho' && s.nguon === 'gq' && (s.go || []).length) throw new Error('Việc gỡ mọi lịch này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh Hoàn lại, kẻo hàng đã gỡ không ai thêm lại.');   // tệp 317
        else if (s.trang === 'cho') Object.assign(s, { trang: 'huy', xoa_yc_luc: bay, xoa_yc_boi: me.account_id });
        else if (s.loai === 'gio') { /* tệp 316: bù giờ đã làm / lỗi không gỡ được trên HRM — giữ nguyên */ }
        else if (['da_lam', 'da_thay', 'loi'].includes(s.trang) && s.loai === 'lich' && (s.co_san || (s.nguon === 'gq' && !(s.go || []).length))) Object.assign(s, { trang: 'da_hoan', xoa_yc_luc: bay, xoa_yc_boi: me.account_id, xoa_luc: bay, loi: khongHoan(s) });
        else if (['da_lam', 'da_thay', 'loi'].includes(s.trang)) Object.assign(s, { trang: 'cho_xoa', loi: null, xoa_yc_luc: bay, xoa_yc_boi: me.account_id }); }
      T.hrm_so.filter((s) => s.tu === p_tu && s.trang === 'loi' && laiOk(s) && !goDo(s)).forEach((s) => Object.assign(s, { trang: 'cho', loi: null, dong_y_luc: bay, dong_y_boi: me.account_id, dong_y_may: may }));
      T.hrm_so.filter((s) => s.tu === p_tu && s.trang === 'loi_xoa' && laiOk(s)).forEach((s) => Object.assign(s, { trang: 'cho_xoa', loi: null }));
      for (const x of mo) {
        const k = String(x.k || ''), { loai, nguon } = x, e = /^\d+$/.test(String(x.e ?? '')) ? Number(x.e) : null, tien = /^\d+$/.test(String(x.tien ?? '')) ? Number(x.tien) : null;
        // tệp 317: gỡ lịch go:<dòng nghỉ> / gq:<người>:<YYYYMMDD>:<quán>; không nhận phiếu cộng chênh (bu) mới
        if (!/^((x2|tru|lich|go):\d+|gio:\d+:\d+|gq:\d+:\d{8}:[^:]+)$/.test(k) || !['cong', 'tru', 'lich', 'gio'].includes(loai) || !['x2', 'tru', 'phat', 'quen', 'go', 'gq'].includes(nguon)
          || k.split(':')[0] !== ({ phat: 'lich', quen: 'gio' }[nguon] || nguon)
          || (nguon === 'x2' && loai !== 'cong') || (nguon === 'tru' && loai !== 'tru') || (nguon === 'phat' && loai !== 'lich')
          || (nguon === 'quen') !== (loai === 'gio') || (['go', 'gq'].includes(nguon) && loai !== 'lich')) throw new Error(`Việc không hợp lệ (${k || '?'}).`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(x.d || '') || x.d < p_tu || x.d > c7(p_tu, 6)) throw new Error(`Việc ${k} có ngày ${x.d || '?'} không thuộc tuần ${p_tu.slice(8)}/${p_tu.slice(5, 7)}.`);
        if (!moThang(x.d)) throw new Error(`Tháng ${x.d.slice(5, 7)}/${x.d.slice(0, 4)} đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.`);
        if (!(tien > 0)) throw new Error(`Việc ${k} chưa có số tiền.`);
        if ((nguon === 'go' && tien !== 200000) || (nguon === 'gq' && tien % 200000)) throw new Error(`Việc không hợp lệ (${k}).`);   // tệp 317
        if (!String(x.ma ?? '').trim()) throw new Error(`Việc ${k} thiếu mã nhân viên HRM.`);
        if (nguon === 'gq' && String(x.ca ?? '') !== '') throw new Error(`Việc không hợp lệ (${k}).`);
        if (['lich', 'gio'].includes(loai) && nguon !== 'gq' && !['Sáng', 'Chiều', 'Tối'].includes(x.ca)) throw new Error(`Việc ${k} không có hàng ca HRM.`);
        let gj = null;
        if (nguon === 'gq') {   // tệp 317 đổi quán: web không ghi người này ở quán đó ngày đó (ca làm / dòng nghỉ), có ghi ở quán khác
          const [, ke, kd, kc] = k.split(':');
          if (e == null || e !== Number(ke) || kd !== x.d.replaceAll('-', '') || kc !== x.cs) throw new Error(`Việc không hợp lệ (${k}).`);
          const qua = (o) => T.shift_reports.filter((r) => r.work_date === x.d && r.status === 'hoan_thanh' && o(bcode(r.branch_id)))
            .some((r) => (T.__eff(r.id).staff || []).some((z) => Number(z.employee_id) === e && z.worked) || T.shift_covers.some((c) => c.report_id === r.id && c.absent_id === e));
          if (qua((b) => b === x.cs) || !qua((b) => b !== x.cs)) throw new Error(`Việc ${k} không khớp ca web (người này có ca / dòng nghỉ ở ${x.cs} ngày đó, hoặc web không ghi ở quán nào) — tải lại trang.`);
        } else if (loai === 'gio') {   // tệp 316: bù giờ — người trong khoá = người việc; giờ hợp lệ; ca web có thật (phiếu Hoàn thành, người đi làm) và giờ việc = giờ phiếu ca
          const g = x.gio, HM = /^([01]\d|2[0-3]):[0-5]\d$/, hh = (v) => { const m = String(v ?? '').match(/^\s*(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
          if (e == null || e !== Number(k.split(':')[2])) throw new Error(`Việc không hợp lệ (${k}).`);
          if (!g || typeof g !== 'object' || Array.isArray(g) || !['ra', 'vao'].includes(g.ben) || !HM.test(g.gio || '') || !HM.test(g.cu || '') || (g.ben === 'ra' ? g.gio <= g.cu : g.gio >= g.cu))
            throw new Error(`Việc ${k} có giờ bù không hợp lệ — tải lại trang.`);
          const r = T.shift_reports.find((z) => z.id === Number(k.split(':')[1]) && z.status === 'hoan_thanh'), st = r && (T.__eff(r.id).staff || []).find((z) => Number(z.employee_id) === e && z.worked);
          if (!st || r.work_date !== x.d || r.shift !== x.ca || bcode(r.branch_id) !== x.cs || hh(g.ben === 'ra' ? st.time_out : st.time_in) !== g.gio) throw new Error(`Việc ${k} không khớp phiếu ca web (giờ / ca / quán đã đổi?) — tải lại trang.`);
          gj = { ben: g.ben, gio: g.gio, cu: g.cu, ca_hrm: String(g.ca_hrm ?? '').slice(0, 100), tg: String(g.tg ?? '').slice(0, 50) };
        } else {
          const c = T.shift_covers.find((z) => z.id === Number(k.split(':')[1])), r = c && T.shift_reports.find((z) => z.id === c.report_id);
          if (!c || !r || r.work_date !== x.d || bcode(r.branch_id) !== x.cs || r.shift !== x.ca || e == null || (nguon === 'x2' && !(c.x2 && c.helper_id === e))
            || (nguon === 'tru' && !(c.reason === 'nho_ql' && c.absent_id === e)) || (nguon === 'phat' && !(Number(c.fine) > 0 && c.absent_id === e))
            || (nguon === 'go' && !(['tu_tim', 'ma_chay', 'doi_ca', 'nho_ql'].includes(c.reason) && !Number(c.fine) && T.cover_reviews[c.report_id]?.ok_at && c.absent_id === e)))   // tệp 317
            throw new Error(`Việc ${k} không khớp dòng nghỉ / làm thay trên web — tải lại trang.`); }
        if (T.hrm_so.some((s) => s.k === k && ['cho', 'da_lam', 'da_thay', 'loi'].includes(s.trang))) continue;   // bấm hai lần / hai thẻ: giữ dòng cũ
        T.hrm_so.push({ id: (T.__hrmSoId = (T.__hrmSoId || 700) + 1), tu: p_tu, k, loai, nguon, emp: e, ma: String(x.ma).trim(), ten: x.ten ?? null, ngay: x.d, ca: x.ca ?? null, cs: x.cs ?? null, tien, gc: x.gc ?? null,
          trang: 'cho', loi: null, co_san: false, dong_y_luc: bay, dong_y_boi: me.account_id, dong_y_may: may, lam_luc: null, thay_luc: null, xoa_yc_luc: null, xoa_yc_boi: null, xoa_luc: null, tao_luc: bay, thu_lan: 0,
          truoc: x.truoc && typeof x.truoc === 'object' && !Array.isArray(x.truoc) && JSON.stringify(x.truoc).length <= 2000 ? JSON.parse(JSON.stringify(x.truoc)) : null, gio: gj, go: null }); }
      Object.assign(t, { dong_y_luc: bay, dong_y_boi: me.account_id, dong_y_may: may }); return soDs(p_tu); },
    app_hrm_so_hoan({ p_id }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ hoàn lại việc máy đã làm trên HRM.'); const s = T.hrm_so.find((x) => x.id === Number(p_id)), bay = now(); if (!s) throw new Error('Không có việc này.');
      if (s.trang === 'cho' && s.nguon === 'gq' && (s.go || []).length) throw new Error('Việc gỡ mọi lịch này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh Hoàn lại, kẻo hàng đã gỡ không ai thêm lại.');   // tệp 317
      else if (s.trang === 'cho') Object.assign(s, { trang: 'huy', xoa_yc_luc: bay, xoa_yc_boi: me.account_id });
      else if (s.loai === 'gio') throw new Error('Giờ máy đã bù trên HRM không hoàn lại được — sai thì anh sửa tay trên HRM (Bảng chấm công › Sửa công).');   // tệp 316
      else if (['da_lam', 'da_thay', 'loi'].includes(s.trang) && s.loai === 'lich' && (s.co_san || (s.nguon === 'gq' && !(s.go || []).length))) Object.assign(s, { trang: 'da_hoan', xoa_yc_luc: bay, xoa_yc_boi: me.account_id, xoa_luc: bay, loi: khongHoan(s) });
      else if (['da_lam', 'da_thay', 'loi'].includes(s.trang)) Object.assign(s, { trang: 'cho_xoa', loi: null, xoa_yc_luc: bay, xoa_yc_boi: me.account_id });
      else throw new Error(`Việc này đang "${s.trang}" — không hoàn lại được.`);
      return soDs(s.tu); },
    app_hrm_tu_lap({ p_bat }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ bật / tắt tự lập.'); T.hrm_tu_lap = !!p_bat; return { tu_lap: T.hrm_tu_lap }; },
    app_hrm_so_thang({ p_month }) { hrmCan('Không có quyền xem.'); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ.');
      const f = p_month + '-01', l = new Date(Date.UTC(+p_month.slice(0, 4), +p_month.slice(5), 0)).toISOString().slice(0, 10);
      return JSON.parse(JSON.stringify({ tuan_chot: Object.keys(T.hrm_tuan).filter((tu) => T.hrm_tuan[tu].dang_chot && tu <= l && c7(tu, 6) >= f).sort(), so: T.hrm_so.filter((s) => s.ngay.startsWith(p_month) && s.trang !== 'huy').sort((a, b) => a.id - b.id).map(soJ) })); },
    app_hrm_may_viec({ p_may } = {}) { hrmCan(); const ban = giuMay(p_may), tl = !!T.hrm_tu_lap, xep = (a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id, ds = (f) => T.hrm_so.filter(f).sort(xep).map(soJ);
      if (ban) return { ban, tu_lap: tl, la_chu: me.role === 'chu', lam: [], xoa: [], cho_thay: [], tuan_tu_lap: [], nk_thang: {} };
      return { tu_lap: tl, la_chu: me.role === 'chu', nk_thang: nkThang(), lam: ds((s) => s.trang === 'cho' && T.hrm_tuan[s.tu]?.dang_chot && moThang(s.ngay)), xoa: ds((s) => s.trang === 'cho_xoa' && moThang(s.ngay)), cho_thay: ds((s) => ['da_lam', 'loi'].includes(s.trang) && moThang(s.ngay)),
        tuan_tu_lap: !tl ? [] : Object.keys(T.hrm_tuan).filter((tu) => T.hrm_tuan[tu].dang_chot && tu >= c7(now().slice(0, 10), -56) && (moThang(tu) || moThang(c7(tu, 6)))).sort()
          .map((tu) => ({ tu, moi: !T.hrm_tuan[tu].dong_y_luc || T.hrm_tuan[tu].dong_y_luc < (T.hrm_tuan[tu].chot_luc || '') })) }; },
    app_hrm_may_bat({ p_id, p_may }) { hrmCan(); if (giuMay(p_may)) throw new Error('Máy khác đang giữ lượt sửa HRM — máy này dừng.');
      const s = T.hrm_so.find((x) => x.id === Number(p_id)); if (!s || s.trang !== 'cho') return 0; s.thu_lan = (s.thu_lan || 0) + 1; return s.thu_lan; },
    app_hrm_may_ket({ p_id, p_ok, p_loi, p_may, p_hang = null }) { hrmCan(); if (giuMay(p_may)) throw new Error('Máy khác đang giữ lượt sửa HRM — máy này dừng.');
      const s = T.hrm_so.find((x) => x.id === Number(p_id)), bay = now(), ly = String(p_loi ?? '').trim().slice(0, 500) || null; if (!s) throw new Error(`Không có việc #${p_id}.`);
      const laGo = s.loai === 'lich' && ['go', 'gq'].includes(s.nguon);   // tệp 317: việc gỡ lịch
      if (s.nguon === 'gq' && ['cho', 'huy'].includes(s.trang) && Array.isArray(p_hang) && p_hang.length <= 20) {   // hàng đã gỡ: GỘP qua các lượt
        const m = new Map();
        for (const h of [...(s.go || []), ...p_hang]) { if (!h || typeof h !== 'object' || Array.isArray(h)) continue; const ca = String(h.ca ?? '').trim().slice(0, 100), caGio = String(h.caGio ?? '').trim().slice(0, 30); if (ca && caGio) m.set(ca + '|' + caGio, { ca, caGio }); }
        s.go = [...m.values()].sort((a, b) => a.ca.localeCompare(b.ca) || a.caGio.localeCompare(b.caGio)); }
      const san = ['lich', 'gio'].includes(s.loai) && ly === 'co_san' && (s.thu_lan || 0) <= 1 && (s.nguon !== 'gq' || !(s.go || []).length);   // "có sẵn" chỉ tin ở lần thử đầu (rà soát I4)
      const HUY_GIO = 'Chủ huỷ đúng lúc máy đang làm — máy đã bù giờ trên HRM (không gỡ được)';
      if (s.trang === 'cho' && p_ok) Object.assign(s, { trang: 'da_lam', lam_luc: bay, co_san: san, loi: san ? (s.loai === 'gio' ? 'HRM đã có giờ này sẵn — máy không sửa' : laGo ? 'HRM không có lịch này — máy không gỡ' : 'HRM đã có lịch sẵn — máy không thêm') : null });
      else if (s.trang === 'huy' && p_ok && s.loai === 'gio') {   // tệp 316: máy đã lưu → đã làm (không gỡ được); đã có dòng mới cùng khoá → giữ huỷ, ghi rõ
        if (!san) Object.assign(s, T.hrm_so.some((o) => o.k === s.k && o.id !== s.id && ['cho', 'da_lam', 'da_thay', 'loi'].includes(o.trang)) ? { lam_luc: bay, loi: HUY_GIO } : { trang: 'da_lam', lam_luc: bay, loi: HUY_GIO }); }
      else if (s.trang === 'huy' && p_ok) { if (!san) Object.assign(s, { trang: 'cho_xoa', lam_luc: bay, loi: laGo ? 'Chủ huỷ đúng lúc máy đang làm — máy đã gỡ lịch trên HRM, sẽ thêm lại' : 'Chủ huỷ đúng lúc máy đang làm — máy đã làm trên HRM, sẽ gỡ' }); }
      else if (s.trang === 'huy' && s.nguon === 'gq' && (s.go || []).length) Object.assign(s, { trang: 'cho_xoa', lam_luc: bay, loi: 'Chủ huỷ đúng lúc máy đang gỡ lịch — máy đã gỡ một phần, sẽ thêm lại' });   // tệp 317
      else if (s.trang === 'huy') { /* việc đã huỷ mà máy làm lỗi: không có gì trên HRM */ }
      else if (s.trang === 'cho') Object.assign(s, { trang: 'loi', lam_luc: bay, loi: ly || 'Lỗi không rõ' });
      else if (s.trang === 'cho_xoa' && p_ok) Object.assign(s, { trang: 'da_hoan', xoa_luc: bay, loi: null });
      else if (s.trang === 'cho_xoa') Object.assign(s, { trang: 'loi_xoa', xoa_luc: bay, loi: ly || 'Lỗi không rõ' });
      else throw new Error(`Việc #${s.id} không còn chờ máy (đang "${s.trang}").`);
      return soJ(s); },
    app_hrm_may_thay({ p_ids }) { hrmCan(); const ids = (p_ids || []).map(Number), bay = now();
      const L = T.hrm_so.filter((s) => ids.includes(s.id) && ['da_lam', 'loi', 'cho'].includes(s.trang)); L.forEach((s) => Object.assign(s, { trang: 'da_thay', thay_luc: bay, lam_luc: s.lam_luc || bay, loi: s.co_san ? s.loi : null })); return L.length; },
    app_hrm_may_nk({ p_loai, p_thang, p_tu, p_ghi }) { hrmCan(); if (!['tinh_lai', 'lay_file', 'loi'].includes(p_loai || '')) throw new Error('Loại nhật ký không hợp lệ.');
      const n = { id: (T.__hrmNkId = (T.__hrmNkId || 50) + 1), luc: now(), loai: p_loai, thang: /^\d{4}-\d{2}$/.test(p_thang || '') ? p_thang : null, tu: /^\d{4}-\d{2}-\d{2}$/.test(p_tu || '') ? p_tu : null, ghi: String(p_ghi ?? '').slice(0, 1000), boi: me.account_id };
      T.hrm_nk.push(n); return n.id; },
    app_cong_mine({ p_month }) {
      const m = p_month || now().slice(0, 7);
      const reps = T.shift_reports.filter((r) => r.status === 'hoan_thanh' && r.work_date.startsWith(m));
      return { month: m,
        shifts: reps.flatMap((r) => (T.__eff(r.id).staff || []).filter((s) => s.employee_id === me.employee_id).map((s) => ({ date: r.work_date, shift: r.shift, branch: 'LHP', worked: !!s.worked, source: s.source, time_in: s.time_in, time_out: s.time_out, ...((g) => ({ hours: g ? g.g : hrs(s.time_in, s.time_out), ft: !!g?.f, ft_phu: !!g?.f && r.shift === 'Chiều', red: g?.text || null }))(gio(r.work_date).find((z) => z.r.id === r.id && z.e === s.employee_id)), moved: moved(r.id).find((z) => z.employee_id === s.employee_id && z.dir === 'ra')?.other || null, official: T.__checks(r.id).includes('nhan_su') }))),
        covers: T.shift_covers.filter((c) => (c.absent_id === me.employee_id || c.helper_id === me.employee_id) && T.cover_reviews[c.report_id]?.ok_at)
          .map((c) => { const r = T.shift_reports.find((x) => x.id === c.report_id); return { ...js(c), date: r.work_date, shift: r.shift, branch: 'LHP', me_absent: c.absent_id === me.employee_id }; }),
        kn_khac: window.__KNK258 || [] };   // tệp 258
    },
  };
}
