// Giả lập các hàm app_nh_* (Nhập hàng kho tổng, bước 31) trong bộ nhớ — chỉ để chạy thử giao diện
export function makeNh(T, me) {
  for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_invoice_files', 'nh_kho_map', 'delivery_followups']) T[t] = T[t] || [];
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const today = () => now().slice(0, 10);
  const nid = (t) => Math.max(0, ...T[t].map((x) => x.id || 0)) + 1;
  const can = (p) => !!me.perms?.[p];
  const money = () => can('ke_toan') || can('doi_soat');
  const name = (aid) => (aid === me.account_id ? `${me.code} – ${me.name}` : aid ? 'TK ' + aid : null);
  const lines = (id) => T.delivery_lines.filter((l) => l.invoice_id === id).sort((a, b) => a.sort - b.sort || a.id - b.id);
  const photosOf = (id) => T.delivery_receipt_photos.filter((p) => p.invoice_id === id);
  const tags = (lid) => T.delivery_photo_lines.filter((x) => x.line_id === lid).length;
  const eq = (a, b) => (a ?? null) === (b ?? null) || (a !== null && b !== null && a !== undefined && b !== undefined && Math.abs(a - b) < 0.0005);
  // tệp 271
  T.hh_items = T.hh_items || [];
  const nm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const dsCan = () => can('ke_toan') || ['chu', 'ql_tong'].includes(me.role);
  T.hh_khd_ids = T.hh_khd_ids || [];   // tệp 288 / 289
  T.delivery_nv_nhap = T.delivery_nv_nhap || [];   // tệp 338: nháp số nhân viên đếm
  const khdNeed = (br) => { if (me.role === 'ql' && can('doi_soat') && T.hh_khd_ids.includes(me.account_id)) return; planNeed(br); };
  const planNeed = (br) => { if (dsCan()) return; if (!can('doi_soat')) throw new Error('Chỉ Chủ, Quản lý tổng, Quản lý quán hoặc Kế toán làm được.');
    if (me.role === 'ql' && !(T.employee_branches || []).some((e) => e.employee_id === me.employee_id && e.branch_id === br)) throw new Error('Phiếu này của cơ sở khác — chỉ quản lý cơ sở đó, Quản lý tổng hoặc Chủ làm được.'); };
  // tệp 355: quy đổi đơn vị 7 mã (giống bảng nh_quy_doi trên máy chủ)
  const QD = { NVL001: ['Cây', 'Bao', 10], NVL002: ['Cây', 'Bao', 10], NVL003: ['Cây', 'Bao', 10], NVL004: ['Cây', 'Bao', 10], NVL049: ['Can', 'ML', 2500], NVL050: ['Chai', 'ML', 1000], NVL051: ['Chai', 'ML', 2000] };
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const qdHs = (code, tu, den) => { if (lc(tu) === lc(den)) return 1; const q = QD[String(code || '').trim().toUpperCase()]; if (!q) return null;
    if (lc(tu) === lc(q[0]) && lc(den) === lc(q[1])) return q[2]; if (lc(tu) === lc(q[1]) && lc(den) === lc(q[0])) return 1 / q[2]; return null; };
  const qdDv = (code, unit) => { const q = QD[String(code || '').trim().toUpperCase()]; if (!q) return null;
    if (lc(unit) === lc(q[0])) return [{ unit: q[0], hs: 1 }, { unit: q[1], hs: 1 / q[2] }]; if (lc(unit) === lc(q[1])) return [{ unit: q[1], hs: 1 }, { unit: q[0], hs: q[2] }]; return null; };
  const qdChon = (code, base, want, name) => { const w = String(want ?? '').trim(); if (!w || lc(w) === lc(base)) return base; const q = QD[String(code || '').trim().toUpperCase()];
    const c = q && (lc(w) === lc(q[0]) ? q[0] : lc(w) === lc(q[1]) ? q[1] : null); if (!c || qdHs(code, c, base) == null) throw new Error(`Món "${name || code}" không dùng được đơn vị "${w}".`); return c; };
  const hhItems = () => {
    if (!dsCan() && !can('doi_soat')) throw new Error('Bạn không có quyền.');
    const auto = new Map();
    T.delivery_lines.filter((l) => l.qty_invoice != null && String(l.code || '').trim()).sort((a, b) => a.id - b.id).forEach((l) => { const k = String(l.code).trim().toUpperCase(); const o = auto.get(k) || { key: k, n: new Set() };
      Object.assign(o, { code: l.code, name: l.name, unit: l.unit }); o.n.add(l.invoice_id); auto.set(k, o); });
    const A = [...auto.values()].map((o) => ({ key: o.key, code: o.code, name: o.name, unit: o.unit, n: o.n.size, tay: false, new: false }));
    const H = T.hh_items.filter((h) => h.tay && !A.some((a) => a.key === h.key || nm(a.name) === nm(h.name))).map((h) => ({ key: h.key, code: h.code, name: h.name, unit: h.unit, n: 0, tay: true, new: true }));
    return { can_edit: dsCan(), items: [...A, ...H].map((x) => ({ ...x, units: qdDv(x.code, x.unit), off: !!(T.hh_items.find((h) => h.key === x.key) || {}).off })).sort((a, b) => a.name.localeCompare(b.name, 'vi')) };
  };
  const json = (i, m = money()) => {
    const L = lines(i.id); const off = i.state !== 'dang_chuyen';
    const qty = (l) => l.qty_checked ?? l.qty_received;
    const eff = (l) => (qty(l) || 0) - (l.split_qty || 0) - linkEff(i, l);   // tệp 211: trừ phần hàng thừa đã tách sang phiếu khác · tệp 324: trừ phần đã ghi là hàng giao bù (phần sẽ được tính)
    const nMis = L.filter((l) => off && (l.split_qty == null ? !eq(l.qty_invoice, qty(l) == null ? null : qty(l) - linkEff(i, l)) : l.qty_invoice != null && !eq(l.qty_invoice, eff(l))) && !(l.qty_invoice == null && !eff(l))).length;
    const nUnph = L.filter((l) => off && (qty(l) || 0) > 0 && !tags(l.id)).length;
    const nUnchk = off ? L.filter((l) => !l.checked_at).length : 0;
    const miss = [];
    if (i.state === 'dang_chuyen' && i.work_date < today()) miss.push('Chưa báo nhận hàng');
    if (i.state === 'cho_hoa_don') miss.push('Thiếu hóa đơn');
    if (nUnph) miss.push(`Thiếu ảnh ${nUnph} món`);
    if (nUnchk) miss.push(`Chưa đối soát ${nUnchk} món`);
    const b = T.branches.find((x) => x.id === i.branch_id);
    return { ...i, branch_code: b?.display_code || b?.code, total: m ? i.total : null, result: i.state === 'dang_chuyen' ? null : i.state === 'cho_hoa_don' ? 'cho_hoa_don' : nMis ? 'lech' : 'du',
      created_by: name(i.created_by), received_by: name(i.received_by), received_by_id: i.received_by, recon_by: name(i.recon_by), plan_by: name(i.plan_by), truoc_by: name(i.truoc_by), truoc_recv_by: name(i.truoc_recv_by), kt_at: i.kt_at || null, kt_by: name(i.kt_by),
      received_shift: T.shift_reports.find((r) => r.id === i.received_report_id)?.shift,
      staff_edit: ['da_nhan', 'cho_hoa_don'].includes(i.state) && !i.recon_at && !L.some((l) => l.checked_at),   // tệp 318: sửa tới khi quản lý soát món đầu
      lines: L.map((l) => ({ ...l, price: m ? l.price : null, amount: m ? l.amount : null, qty: qty(l), checked_by: name(l.checked_by), photos: tags(l.id), kt_checked_at: l.kt_checked_at || null, kt_checked_by: name(l.kt_checked_by),
        bu_link: linkEff(i, l), bu_co: buCo(i, l) })),   // tệp 324
      photos: photosOf(i.id).map((p) => ({ id: p.id, path: p.path, by: name(p.created_by), at: p.created_at, lines: T.delivery_photo_lines.filter((x) => x.photo_id === p.id).map((x) => x.line_id) })),
      n_lines: L.length, n_mismatch: nMis, n_unphoto: nUnph, n_unchecked: nUnchk, missing: miss, complete: i.state === 'da_nhan' && !nUnph && !nUnchk,
      files: m ? T.delivery_invoice_files.filter((f) => f.invoice_id === i.id) : [],   // tệp 243
      has_doc: !!(i.deliv_path || i.bu_path), n_extra: i.doc_no ? L.filter((l) => l.qty_invoice == null && eff(l) > 0).length : 0,
      split_from: i.split_from || null, split_from_doc: (T.delivery_invoices.find((o) => o.id === i.split_from) || {}).doc_no || null,
      split_to: (T.delivery_invoices.find((o) => o.split_from === i.id) || {}).id || null, split_to_doc: (T.delivery_invoices.find((o) => o.split_from === i.id) || {}).doc_no || null,
      n_fu_done: T.delivery_followups.filter((f) => f.invoice_id === i.id && f.status !== 'cho').length,
      cu_at: i.cu_at || null,
      // tệp 318: bước ⑤ + kế toán đã bắt đầu soát + món thiếu chờ kho mang
      ivt_at: i.ivt_at || null, ivt_by: typeof i.ivt_by === 'number' ? name(i.ivt_by) : i.ivt_by || null, ivt_tu_dong: !!i.ivt_at && !i.ivt_by, kt_bat_dau: !!i.kt_at || L.some((l) => l.kt_checked_at),
      thieu: T.delivery_followups.filter((f) => f.invoice_id === i.id && f.kind === 'bu' && f.status === 'cho').sort((a, b) => a.id - b.id).map((f) => ({ id: f.id, name: f.name, unit: f.unit, qty: f.qty, got: buGot(f.id), cho_ql: buItems(f.id).filter((x) => !x.checked_at).length,
        cho_kt: buItems(f.id).filter((x) => x.checked_at && !x.kt_at).length, items: buItemsJson(f.id) })),   // tệp 322
      bu_da: T.delivery_followups.filter((f) => f.invoice_id === i.id && f.kind === 'bu' && f.status === 'xong' && f.resolved_how === 'nhan_bu').sort((a, b) => a.id - b.id).map((f) => ({ id: f.id, name: f.name, unit: f.unit, qty: f.qty, items: buItemsJson(f.id) })),
      ...(m ? { tt_tick: (T.hh_ticks || []).some((t) => t.invoice_id === i.id), tt_tra: ttTra(i.id) } : {}) };   // tệp 292
  };
  const staffCan = (i, r) => {
    if (i.branch_id !== r.branch_id) throw new Error('Hàng này của cơ sở khác.');
    if (i.state === 'dang_chuyen') { if (i.work_date > r.work_date) throw new Error('Chưa tới ngày giao.'); return; }
    if (i.received_report_id !== r.id) throw new Error('Hàng này đã được báo nhận ở ca khác.');
    if (i.recon_at) throw new Error('Quản lý đã đối soát hàng này nên không sửa được nữa.');
    if (i.received_date !== today()) throw new Error('Chỉ sửa được báo cáo nhận hàng trong ngày nhận.');
  };
  // bước 104: đối soát xong → món thiếu "chờ giao bù", món thừa "chờ hoá đơn bổ sung"; bỏ đối soát → xoá mục còn chờ
  // tệp 224: hàng thừa tính là giao bù của lần nhận trước
  const linkQty = (lid) => (T.delivery_bu_links || []).filter((k) => k.line_id === lid).reduce((a, k) => a + Number(k.qty), 0);
  const followups = (inv) => {
    const i = T.delivery_invoices.find((x) => x.id === inv);
    if (!i.recon_at) { T.delivery_followups = T.delivery_followups.filter((f) => !(f.invoice_id === inv && f.status === 'cho')); return; }
    if (!i.doc_no) return;
    let thua = false;
    lines(inv).filter((l) => !l.bu_followup_id).forEach((l) => {
      const q = (l.qty_checked ?? l.qty_received ?? 0) - linkQty(l.id);   // tệp 224
      if (T.delivery_followups.some((f) => f.line_id === l.id && f.status !== 'huy')) return;
      if (l.split_qty != null) return;
      if (!i.split_from && (l.qty_invoice == null ? q > 0 : q > l.qty_invoice + 0.0005)) { thua = true; return; }   // tệp 211: hàng thừa → tách phiếu
      if (l.qty_invoice == null) { if (q > 0) T.delivery_followups.push({ id: nid('delivery_followups'), branch_id: i.branch_id, invoice_id: i.id, line_id: l.id, kind: 'hd_bs', name: l.name, unit: l.unit, qty: q, price: null, amount: null, status: 'cho', created_at: now() }); return; }
      if (eq(q, l.qty_invoice)) return;
      const qty = Math.abs(l.qty_invoice - q);
      T.delivery_followups.push({ id: nid('delivery_followups'), branch_id: i.branch_id, invoice_id: i.id, line_id: l.id, kind: q < l.qty_invoice ? 'bu' : 'hd_bs', name: l.name, unit: l.unit, qty, price: l.price, amount: Math.round(qty * (l.price || 0)), status: 'cho', created_at: now() });
    });
    if (thua) split(inv);
  };
  // tệp 211: tách phần thừa của một lần giao đã Xác nhận xong sang MỘT phiếu nhận chưa có phiếu xuất (đã đối soát sẵn, dùng lại ảnh)
  const split = (inv) => {
    const i = T.delivery_invoices.find((x) => x.id === inv); if (!i || !i.recon_at || !i.doc_no || i.split_from) return null;
    let sp = T.delivery_invoices.find((x) => x.split_from === inv); const mon = [];
    lines(inv).filter((l) => l.split_qty == null && !l.bu_followup_id).forEach((l) => {
      const q = (l.qty_checked ?? l.qty_received ?? 0) - linkQty(l.id); const s = l.qty_invoice == null ? q : q - l.qty_invoice; if (!(s > 0.0005)) return;   // tệp 224: trừ phần tính là giao bù
      if (T.delivery_followups.some((f) => f.line_id === l.id && f.status !== 'huy')) return;
      if (!sp) { sp = { id: nid('delivery_invoices'), branch_id: i.branch_id, work_date: i.received_date || i.work_date, created_by: i.recon_by, created_at: now(), kind: 'khong_hd', state: 'cho_hoa_don', received_by: i.received_by, received_at: i.received_at,
        received_date: i.received_date || i.work_date, received_report_id: null, receive_note: `Tách từ phiếu ${i.doc_no}: hàng thừa`, deliv_path: i.deliv_path || null, deliv_note: i.deliv_note || null, recon_by: i.recon_by, recon_at: i.recon_at, split_from: inv, doc_no: null, total: null };
        T.delivery_invoices.push(sp); }
      const nl = addLine(sp.id, l, lines(sp.id).length + 1, { qty_received: s, qty_checked: s, checked_by: l.checked_by, checked_at: l.checked_at || now() });
      Object.assign(l, { split_qty: s, split_to: sp.id });
      T.delivery_photo_lines.filter((x) => x.line_id === l.id).forEach((x) => { const ph = T.delivery_receipt_photos.find((p) => p.id === x.photo_id); if (!ph) return;
        let cp = T.delivery_receipt_photos.find((p) => p.invoice_id === sp.id && p.path === ph.path); if (!cp) { cp = { id: nid('delivery_receipt_photos'), invoice_id: sp.id, path: ph.path, created_by: ph.created_by, created_at: ph.created_at }; T.delivery_receipt_photos.push(cp); }
        T.delivery_photo_lines.push({ photo_id: cp.id, line_id: nl }); });
      mon.push(`${l.name} ${s}${l.unit ? ' ' + l.unit : ''}`);
    });
    if (sp && mon.length) { ev(inv, 'tach', { sang: sp.id, mon: mon.join(', ') }); ev(sp.id, 'tach_tu', { tu: i.doc_no, goc: inv, mon: mon.join(', ') }); }
    return sp ? sp.id : null;
  };
  const afterCheck = (inv) => {
    const i = T.delivery_invoices.find((x) => x.id === inv);
    // bước 106: không tự xong — quản lý bấm Xác nhận xong (app_gh_recon_done)
    if (i.recon_at && lines(inv).some((l) => !l.checked_at)) { i.recon_at = null; i.recon_by = null; T.shift_report_checks = (T.shift_report_checks || []).filter((c) => !(c.report_id === i.received_report_id && c.item === 'nhap_hang')); followups(inv); }
    return;
    const rid = i.received_report_id;
    if (rid && !T.delivery_invoices.filter((d) => d.received_report_id === rid).some((d) => lines(d.id).some((l) => !l.checked_at))) {
      T.shift_report_checks = T.shift_report_checks || [];
      if (!T.shift_report_checks.some((c) => c.report_id === rid && c.item === 'nhap_hang')) T.shift_report_checks.push({ report_id: rid, item: 'nhap_hang', checked_by: me.account_id, checked_at: now() });
    }
  };
  const ghCan = (i) => {
    if (!i) throw new Error('Không tìm thấy lần giao hàng.');
    if (!buBranchOk(i.branch_id)) throw new Error('Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).');   // tệp 243
    if (i.recon_at) throw new Error('Quản lý đã đối soát hàng này nên không sửa được nữa.');
    if (i.state === 'dang_chuyen') { if (i.work_date > today()) throw new Error('Chưa tới ngày giao.'); return; }
    if (!can('doi_soat') && !can('ke_toan') && lines(i.id).some((l) => l.checked_at)) throw new Error('Quản lý đã bắt đầu soát lần nhận này — muốn sửa thì nhờ quản lý Bỏ soát, hoặc kế toán / Chủ mở lại.');   // tệp 318
  };
  const days = (a) => Math.round((Date.parse(today()) - Date.parse(String(a).slice(0, 10))) / 864e5);
  // tệp 210: giao bù
  for (const t of ['delivery_bu_photos', 'delivery_bu_items', 'delivery_bu_links', 'hh_month_closes', 'hh_month_payments', 'hh_month_log']) T[t] = T[t] || [];
  const buItems = (fid) => T.delivery_bu_items.filter((x) => x.followup_id === fid);
  const buGot = (fid) => buItems(fid).reduce((a, x) => a + Number(x.kt_qty ?? x.qty_checked ?? x.qty), 0);   // tệp 322: số kế toán chốt → quản lý thấy → nhân viên ghi
  const buItemsJson = (fid) => buItems(fid).map((x) => ({ id: x.id, nv: x.qty, ql: x.qty_checked ?? null, ql_note: x.check_note || null, ql_by: name(x.checked_by), ql_at: x.checked_at || null,
    kt: x.kt_qty ?? null, kt_note: x.kt_note || null, kt_by: name(x.kt_by), kt_at: x.kt_at || null, by: name(x.received_by), at: x.received_at || null,
    path: (T.delivery_bu_photos.find((p) => p.id === x.photo_id) || {}).path || null, tu_thua: !!x.src_line_id }));
  const BU_KT = 'Kế toán đã chốt lần giao bù này — nhờ kế toán bỏ chốt trước';
  // tệp 330: như app__hh_cs_ok — quản lý (ql) chỉ ở cơ sở được giao (máy giả: employee_branches); Chủ, Quản lý tổng, kế toán mọi cơ sở
  const csOk = (br) => br == null || me.role !== 'ql' || (T.employee_branches || []).some((e) => e.employee_id === me.employee_id && e.branch_id === br);
  // tệp 356 (như app__gh_xem_ok): Đối soát / Kế toán → csOk; nhân viên → quán có ca ngày đó (máy giả: window.__QM_CA = danh sách cơ sở có ca; chưa đặt thì như cũ — mọi quán)
  // như app__hh_cs_ok thật (Bảng phân công): quản lý cơ sở — bài đặt window.__HH_CS_KHAC (giống app_hh_cs_khac) thì theo đó, không thì theo employee_branches như csOk
  const hhOk = (br) => br == null || me.role !== 'ql' || (Array.isArray(window.__HH_CS_KHAC) ? !window.__HH_CS_KHAC.map(Number).includes(Number(br)) : csOk(br));
  const xemOk = (br) => (can('doi_soat') || can('ke_toan')) ? hhOk(br) : !Array.isArray(window.__QM_CA) || window.__QM_CA.includes(br);
  const CS_KHAC = 'Phiếu này của cơ sở khác — chỉ quản lý được giao việc hàng hoá hoặc Đối soát ca ở cơ sở đó (Bảng phân công), Quản lý tổng hoặc Chủ làm được.';
  const buBranchOk = (br) => ((can('doi_soat') || can('ke_toan')) && csOk(br)) || (() => { const mine = (T.employee_branches || []).filter((e) => e.employee_id === me.employee_id).map((e) => e.branch_id); return !mine.length || mine.includes(br); })();
  const buHas = (fid) => buItems(fid).length > 0;
  const BU_HAS = 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   // tệp 323
  // tệp 330 (rà soát giao hàng đợt 2) — như máy chủ: khoá Kiểm soát (app__gh_fu_khoa), lý do huỷ rõ (app__hh_ly_do_ro), "Đã giao bù" bấm tay chỉ hàng dư ngoài hoá đơn (app__gh_bu_tay_loi)
  const fuKhoa = (inv) => { const i = inv && T.delivery_invoices.find((d) => d.id === inv); if (!i) return null; const so = i.doc_no || '#' + i.id;
    return ttTra(i.id) ? `Phiếu ${so} đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.` : (T.hh_ticks || []).some((t) => t.invoice_id === i.id) ? `Chủ đã tích phiếu ${so} để trả kho — Chủ bỏ tích trước.`
      : i.ivt_at ? `Kế toán đã tích "Đã nhập kho IVT" cho phiếu ${so} — kế toán bỏ tích trước.` : null; };
  const LY_DO = 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").';
  const lyDoRo = (x) => String(x ?? '').replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, '').split(/[ \t\n\r\f\v]+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= 3;   // như máy chủ: chỉ tách ở khoảng trắng thường (dấu cách không ngắt NBSP không tách)
  const soVn = (n) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
  const guDu = (l) => (l.qty_checked ?? l.qty_received ?? 0) - (l.qty_invoice ?? 0) - (l.split_qty ?? 0) - linkQty(l.id);   // như app__gh_du
  const buTayLoi = (f, l) => { const i = l && T.delivery_invoices.find((d) => d.id === l.invoice_id);
    if (!l || !i || i.branch_id !== f.branch_id || i.id === f.invoice_id) return 'Chọn dòng hàng nhận dư ở một lần nhận khác của cùng cơ sở.';
    if (i.doc_no) return `Chỉ chọn được hàng nhận dư ngoài hoá đơn (phiếu hàng thừa tách ra hoặc lần nhận không hoá đơn) — dòng ${l.name} đã có trên phiếu xuất ${i.doc_no}.`;
    if (!i.recon_at || !l.checked_at) return `Lần nhận có dòng ${l.name} chưa đối soát xong — quản lý đối soát xong rồi mới chọn làm hàng giao bù.`;
    if (l.bu_followup_id) return 'Dòng này đã được dùng cho món giao bù khác.';
    if (T.delivery_followups.some((x) => x.line_id === l.id && x.status !== 'huy')) return `Dòng ${l.name} đang có món chờ xử lý riêng ở Kiểm soát.`;
    if (!buSame(f, l)) return `Dòng ${l.name} không cùng món với món thiếu ${f.name} — chọn đúng món.`;
    const du = guDu(l); if (du < f.qty - 0.0005) return `Dòng ${l.name} chỉ còn dư ${soVn(Math.max(du, 0))}${l.unit ? ' ' + l.unit : ''} — không đủ ${soVn(f.qty)}${f.unit ? ' ' + f.unit : ''} còn thiếu.`;
    return null; };
  const buSame = (f, l) => { const fl = T.delivery_lines.find((x) => x.id === f.line_id) || {}; return fl.code && l.code ? fl.code === l.code : String(f.name).trim().toLowerCase() === String(l.name).trim().toLowerCase(); };
  const thuaOf = (l) => Math.max(0, (l.qty_checked ?? l.qty_received ?? 0) - (l.qty_invoice ?? 0));
  // tệp 324: số thừa CÓ THỂ là hàng giao bù (trùng món kho đang nợ của cơ sở, chưa ghi) — chỉ khi lần nhận có phiếu xuất, chưa đối soát xong
  const buCo = (i, l) => {
    if (!i.doc_no || i.split_from || i.recon_at || l.bu_followup_id || !(thuaOf(l) > 0)) return 0;
    const left = T.delivery_followups.filter((f) => f.kind === 'bu' && f.status === 'cho' && f.branch_id === i.branch_id && f.invoice_id !== i.id && buSame(f, l)).reduce((a, f) => a + Math.max(buLeft(f.id, l.id), 0), 0);
    return Math.max(Math.min(thuaOf(l), left) - linkEff(i, l), 0);
  };
  // tệp 324 (rà soát): phần hàng bù SẼ được tính lúc Xác nhận xong (giống trigger app__gh_bu_link_apply) — chưa đối soát: không quá số thừa,
  // mỗi lần ghi không quá số kho còn nợ (nhân viên đã ghi nhận bù riêng / quản lý hạ số thì phần ghi tự nhỏ lại); đã đối soát: đúng số đã trừ
  const linkEff = (i, l) => {
    const K = T.delivery_bu_links.filter((k) => k.line_id === l.id);
    if (i.recon_at) return K.reduce((a, k) => a + Number(k.qty), 0);
    const s = K.reduce((a, k) => { const f = T.delivery_followups.find((x) => x.id === k.followup_id); return a + Math.min(Number(k.qty), f && f.status === 'cho' ? Math.max(f.qty - buGot(f.id), 0) : 0); }, 0);
    return Math.min(thuaOf(l), s);
  };
  const buLeft = (fid, exceptLine) => { const f = T.delivery_followups.find((x) => x.id === fid); return f.qty - buGot(fid) - T.delivery_bu_links.filter((k) => k.followup_id === fid && !k.bu_item_id && k.line_id !== exceptLine).reduce((a, k) => a + Number(k.qty), 0); };
  const buApply = (i) => {
    T.delivery_bu_links.filter((k) => !k.bu_item_id && lines(i.id).some((l) => l.id === k.line_id)).forEach((k) => {
      const l = T.delivery_lines.find((x) => x.id === k.line_id); const f = T.delivery_followups.find((x) => x.id === k.followup_id);
      const cap = thuaOf(l) - T.delivery_bu_links.filter((z) => z.line_id === l.id && z.bu_item_id).reduce((a, z) => a + Number(z.qty), 0);
      const t = Math.min(Number(k.qty), cap, f.status === 'cho' ? f.qty - buGot(f.id) : 0);
      if (!(t > 0.0005)) { T.delivery_bu_links = T.delivery_bu_links.filter((z) => z !== k); return; }
      const ph = T.delivery_receipt_photos.find((p) => T.delivery_photo_lines.some((x) => x.photo_id === p.id && x.line_id === l.id));
      const pid = nid('delivery_bu_photos'); T.delivery_bu_photos.push({ id: pid, branch_id: i.branch_id, path: ph ? ph.path : (i.deliv_path || 'gh' + i.id + '/khong-anh'), created_by: i.recon_by, created_at: now() });
      const bid = nid('delivery_bu_items');
      T.delivery_bu_items.push({ id: bid, photo_id: pid, followup_id: f.id, invoice_id: f.invoice_id, line_id: f.line_id, qty: t, received_by: i.received_by, received_at: i.received_at || now(), received_date: i.received_date || today(),
        qty_checked: t, check_note: 'Tính từ hàng thừa của lần nhận ' + (i.doc_no || '#' + i.id), checked_by: i.recon_by, checked_at: now(), src_line_id: l.id });
      Object.assign(k, { qty: t, bu_item_id: bid }); buSync(f.id);
      const a = T.delivery_invoices.find((x) => x.id === f.invoice_id) || {};
      ev(f.invoice_id, 'bu_trong', { name: f.name, unit: f.unit, sl: t, doc: i.doc_no, ngay: i.received_date || i.work_date });
      ev(i.id, 'bu_tinh', { name: l.name, unit: l.unit, sl: t, goc: a.doc_no, ngay: a.received_date || a.work_date });
    });
  };
  const buChot = (i) => {   // tệp 322: phần bù tính từ hàng thừa của phiếu này đã được kế toán chốt → không gỡ được
    const chot = T.delivery_bu_links.map((k) => k.bu_item_id && lines(i.id).some((l) => l.id === k.line_id) && T.delivery_bu_items.find((x) => x.id === k.bu_item_id)).find((x) => x && x.kt_at);
    if (chot) throw new Error('Kế toán đã chốt số hàng giao bù tính từ hàng thừa của phiếu này — kế toán bỏ chốt trước (trang Hàng hoá, dòng Hàng thiếu).');
  };
  const buUnapply = (i) => {
    buChot(i);
    T.delivery_bu_links.filter((k) => k.bu_item_id && lines(i.id).some((l) => l.id === k.line_id)).forEach((k) => {
      const it = T.delivery_bu_items.find((x) => x.id === k.bu_item_id); T.delivery_bu_items = T.delivery_bu_items.filter((x) => x !== it);
      if (it && !T.delivery_bu_items.some((x) => x.photo_id === it.photo_id)) T.delivery_bu_photos = T.delivery_bu_photos.filter((p) => p.id !== it.photo_id);
      k.bu_item_id = null; buSync(k.followup_id);
      const f = T.delivery_followups.find((x) => x.id === k.followup_id); ev(f.invoice_id, 'bu_trong_huy', { name: f.name, unit: f.unit, sl: k.qty, doc: i.doc_no });
    });
  };
  const buSync = (fid) => { const f = T.delivery_followups.find((x) => x.id === fid); if (!f || f.kind !== 'bu') return false;
    const okq = buItems(fid).filter((x) => x.kt_at).reduce((a, x) => a + Number(x.kt_qty), 0);   // tệp 322
    if (f.status === 'cho' && okq >= f.qty - 0.0005) { Object.assign(f, { status: 'xong', resolved_how: 'nhan_bu', resolved_at: now(), resolved_by: me.account_id }); return true; }
    if (f.status === 'xong' && f.resolved_how === 'nhan_bu' && okq < f.qty - 0.0005) Object.assign(f, { status: 'cho', resolved_how: null, resolved_at: null, resolved_by: null });
    return f.status === 'xong' && f.resolved_how === 'nhan_bu'; };
  const fuJson = (f) => { const its = buItems(f.id); const last = its[its.length - 1];
    return { ...fuJson0(f), how: f.resolved_how || null, bu_got: buGot(f.id), bu_wait: its.filter((x) => !x.checked_at).length, bu_kt_wait: its.filter((x) => x.checked_at && !x.kt_at).length, bu_at: last ? last.received_at : null, bu_by: last ? name(last.received_by) : null }; };
  const fuJson0 = (f) => { const m = money(); const inv = T.delivery_invoices.find((d) => d.id === f.invoice_id) || {};
    return { ...f, price: m ? f.price : null, amount: m ? f.amount : null, resolved_amount: m ? f.resolved_amount : null, resolved_by: name(f.resolved_by),
      resolved_doc: T.delivery_invoices.find((d) => d.id === f.resolved_invoice_id)?.doc_no || null, doc_no: inv.doc_no || null, work_date: inv.work_date || null, days: days(f.created_at),
      received_date: inv.received_date || (inv.received_at || '').slice(0, 10) || null, recon_date: (inv.recon_at || f.created_at || '').slice(0, 10) || null,
      extra: T.delivery_lines.find((l) => l.id === f.line_id)?.qty_invoice == null, khoa: fuKhoa(f.invoice_id) || fuKhoa(f.resolved_invoice_id) || null }; };   // tệp 330: 'khoa'
  const monthTotal = (br, mo) => {
    const inv = T.delivery_invoices.filter((i) => (!br || i.branch_id === br) && i.doc_no && String(i.work_date).startsWith(mo));
    const bu = T.delivery_lines.filter((l) => l.bu_followup_id && inv.some((i) => i.id === l.invoice_id)).reduce((t, l) => t + (l.amount || 0), 0);
    const bs = T.delivery_followups.filter((f) => f.kind === 'hd_bs' && f.status === 'xong' && (!br || f.branch_id === br) && f.resolved_month === mo).reduce((t, f) => t + (f.resolved_amount || 0), 0);
    // tệp 351: một số tiền hàng tháng = tổng phiếu kho; kèm từng dòng "giao bù có tiền" / "hoá đơn bổ sung ghi tay" để web nhắc. window.__HH351 = false → giả máy chủ cũ (trước tệp 351).
    if (window.__HH351 !== false) { const tong = inv.reduce((t, i) => t + (i.total || 0), 0); const iv = (id) => T.delivery_invoices.find((i) => i.id === id) || {}; const fu = (id) => T.delivery_followups.find((f) => f.id === id) || {};
      return { invoices: tong, n_invoices: inv.length, bu, hd_bs: bs, payable: tong, mot_so: true,
        bu_ds: T.delivery_lines.filter((l) => l.bu_followup_id && l.amount && inv.some((i) => i.id === l.invoice_id)).map((l) => ({ doc_no: iv(l.invoice_id).doc_no, work_date: iv(l.invoice_id).work_date, name: l.name, unit: l.unit, qty: l.qty_invoice, amount: l.amount, goc_doc: iv(fu(l.bu_followup_id).invoice_id).doc_no || null, goc_date: iv(fu(l.bu_followup_id).invoice_id).work_date || null })),
        hd_bs_ds: T.delivery_followups.filter((f) => f.kind === 'hd_bs' && f.status === 'xong' && f.resolved_amount && (!br || f.branch_id === br) && f.resolved_month === mo).map((f) => ({ ref: f.resolved_ref, name: f.name, unit: f.unit, qty: f.qty, amount: f.resolved_amount, goc_doc: iv(f.invoice_id).doc_no || null, goc_date: iv(f.invoice_id).work_date || null })) }; }
    return { invoices: inv.reduce((t, i) => t + (i.total || 0), 0), n_invoices: inv.length, bu, hd_bs: bs, payable: inv.reduce((t, i) => t + (i.total || 0), 0) - bu + bs };
  };
  const started = (id) => T.delivery_receipt_photos.some((p) => p.invoice_id === id) || (() => { const i = T.delivery_invoices.find((x) => x.id === id); return !!(i && (i.deliv_path || i.deliv_note)); })()
    || T.delivery_lines.some((l) => l.invoice_id === id && (l.qty_invoice == null || l.qty_received != null));
  // tệp 209: lịch sử phiếu. Máy chủ ghi bằng trigger; giả lập chụp bảng trước / sau mỗi lần gọi hàm rồi so, cùng luật với trigger.
  T.delivery_events = T.delivery_events || [];
  const ev = (inv, kind, data = {}) => { if (T.delivery_invoices.some((i) => i.id === inv)) T.delivery_events.push({ id: T.delivery_events.length + 1, invoice_id: inv, at: now(), account_id: me.account_id, kind, data }); };
  const snap = () => Object.fromEntries(['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_followups'].map((t) => [t, new Map(T[t].map((x) => [x.id, { ...x }]))]));
  const diffEv = (S) => {
    for (const n of T.delivery_invoices) { const o = S.delivery_invoices.get(n.id);
      if (!o) { ev(n.id, 'tao', { loai: n.kind, doc_no: n.doc_no || null }); continue; }
      if (!o.doc_no && n.doc_no) ev(n.id, 'ghep', { doc_no: n.doc_no }); else if (o.doc_no && !n.doc_no) { if (T.__skipEv === 'bo_ghep') T.__skipEv = null; else ev(n.id, 'bo_ghep', { doc_no: o.doc_no }); } else if ((o.doc_no || null) !== (n.doc_no || null)) ev(n.id, 'tai_lai', { cu: o.doc_no, moi: n.doc_no });
      if (o.state === 'dang_chuyen' && n.state !== 'dang_chuyen') ev(n.id, 'nhan');
      else if (o.state === 'da_nhan' && n.state === 'da_nhan' && ((o.received_at || null) !== (n.received_at || null) || (o.receive_note || null) !== (n.receive_note || null))) ev(n.id, 'gui_lai');
      if ((o.deliv_path || null) !== (n.deliv_path || null) || (o.deliv_note || null) !== (n.deliv_note || null)) ev(n.id, 'hd_giao', { co_anh: !!n.deliv_path, note: n.deliv_note || null });
      if ((o.bu_path || null) !== (n.bu_path || null)) ev(n.id, 'hd_bu', { name: n.bu_name || null });
      if (!o.recon_at && n.recon_at) ev(n.id, 'ds_xong'); else if (o.recon_at && !n.recon_at) ev(n.id, 'ds_mo_lai');
    }
    const cur = new Map(T.delivery_lines.map((l) => [l.id, l]));
    for (const [id, o] of S.delivery_lines) if (!cur.has(id) && o.qty_invoice == null) ev(o.invoice_id, 'xoa_mon', { name: o.name, unit: o.unit, sl: o.qty_received });
    for (const n of T.delivery_lines) { const o = S.delivery_lines.get(n.id);
      if (!o) { if (n.qty_invoice == null) ev(n.invoice_id, 'them_mon', { name: n.name, unit: n.unit, sl: n.qty_received }); continue; }
      if (!eq(o.qty_received, n.qty_received)) {
        if (o.qty_received != null) ev(n.invoice_id, 'sl', { name: n.name, unit: n.unit, cu: o.qty_received, moi: n.qty_received });
        else if (n.qty_invoice != null && !eq(n.qty_received, n.qty_invoice)) ev(n.invoice_id, 'nhan_lech', { name: n.name, unit: n.unit, phieu: n.qty_invoice, nhan: n.qty_received });
      }
      if (!o.checked_at && n.checked_at) ev(n.invoice_id, 'soat', { name: n.name, unit: n.unit, nv: n.qty_received, ql: n.qty_checked, note: n.check_note || null });
      else if (o.checked_at && !n.checked_at) ev(n.invoice_id, 'bo_soat', { name: n.name });
      else if (n.checked_at && !eq(o.qty_checked, n.qty_checked)) ev(n.invoice_id, 'soat', { name: n.name, unit: n.unit, nv: n.qty_received, ql: n.qty_checked, note: n.check_note || null });
    }
    const curP = new Set(T.delivery_receipt_photos.map((p) => p.id));
    for (const [id, o] of S.delivery_receipt_photos) if (!curP.has(id)) ev(o.invoice_id, 'xoa_anh');
    for (const n of T.delivery_receipt_photos) if (!S.delivery_receipt_photos.has(n.id)) ev(n.invoice_id, 'them_anh');
    for (const n of T.delivery_followups) { const o = S.delivery_followups.get(n.id);
      if (!o) { if (n.tach_tu == null) ev(n.invoice_id, 'fu_tao', { loai: n.kind, name: n.name, unit: n.unit, sl: n.qty }); continue; }   // tệp 337: dòng huỷ phần còn lại không ghi "chờ giao bù"
      if (o.status !== n.status) ev(n.invoice_id, n.status === 'xong' ? 'fu_xong' : n.status === 'huy' ? 'fu_huy' : 'fu_hoan_tac',   // tệp 330: huỷ / hoàn tác lưu số, đơn vị, tiền (như trigger app__gh_ev_fu)
        n.status === 'huy' ? { loai: n.kind, name: n.name, unit: n.unit, sl: n.qty, tien: n.amount ?? null, note: n.note || null }
          : n.status === 'cho' ? { loai: n.kind, name: n.name, unit: n.unit, sl: n.qty, tien: (o.status === 'xong' ? o.resolved_amount : n.amount) ?? null, tu: o.status }
          : { loai: n.kind, name: n.name, ref: n.resolved_ref || null, tien: n.resolved_amount ?? null, note: n.note || null });
    }
    T.delivery_events = T.delivery_events.filter((e) => T.delivery_invoices.some((i) => i.id === e.invoice_id));
  };
  const hhMonth = (p_month) => {
      const kt = can('ke_toan'); const chu = me.role === 'chu';
      const inM = (i) => String(i.work_date).slice(0, 7) === p_month;
      const left = (i) => (i.state === 'dang_chuyen' ? 'Chưa nhận hàng' : !i.recon_at ? 'Chưa quản lý đối soát' : !i.doc_no ? (i.split_from ? 'Hàng thừa chưa có hoá đơn kho' : 'Chưa ghép hoá đơn kho') : !i.split_from && !i.kt_at ? 'Chưa kế toán đối soát' : null);
      const c = T.hh_month_closes.find((x) => x.month === p_month);
      const rows = T.branches.filter((b) => b.status === 'Đang hoạt động').map((b) => {
        const S = (f) => T.delivery_invoices.filter((i) => i.branch_id === b.id && inM(i) && i.doc_no && f(i)).reduce((a, i) => a + Number(i.total || 0), 0);
        const hd = S((i) => !i.split_from); const th = S((i) => !!i.split_from);
        const paid = T.hh_month_payments.filter((p) => p.branch_id === b.id && p.month === p_month && !p.huy_at).reduce((a, p) => a + p.amount, 0);
        return { branch_id: b.id, code: b.display_code || b.code, hd, th, tot: hd + th, paid, owe: hd + th - paid }; });
      return { month: p_month, locked: !!c, locked_at: c ? c.locked_at : null, locked_by: c ? name(c.locked_by) : null, rows,
        not_done: T.delivery_invoices.filter((i) => inM(i) && left(i)).map((i) => ({ id: i.id, code: (T.branches.find((b) => b.id === i.branch_id) || {}).code, date: i.work_date, doc_no: i.doc_no, step: left(i), split_from: i.split_from || null })),
        wait_bu: T.delivery_followups.filter((f) => f.kind === 'bu' && f.status === 'cho').length,
        log: T.hh_month_log.filter((g) => g.month === p_month).slice().reverse().map((g) => ({ ...g, code: g.branch_id ? (T.branches.find((b) => b.id === g.branch_id) || {}).code : null, by: name(g.created_by), at: g.created_at })),
        pays: T.hh_month_payments.filter((p) => p.month === p_month).slice().reverse().map((p) => ({ ...p, code: (T.branches.find((b) => b.id === p.branch_id) || {}).code, by: name(p.created_by), at: p.created_at, huy_by: name(p.huy_by),
          sua_thanh: (T.hh_month_payments.find((n) => n.thay_cho === p.id) || {}).amount ?? null })), da_qua: p_month < today().slice(0, 7),
        can_lock: kt || chu, can_pay: kt || chu, can_reopen: chu };
    };
  // tệp 292: dấu tích + lần trả theo phiếu (lần trả nằm ở Quỹ kho giả lập window.__P5.kho.gd)
  T.hh_ticks = T.hh_ticks || []; T.kho_quy_phieu = T.kho_quy_phieu || [];
  const ttTra = (id) => { const gd = window.__P5?.kho?.gd || [];
    for (const l of T.kho_quy_phieu.filter((x) => x.invoice_id === id)) { const k = gd.find((g) => g.id === l.kho_id); if (k && !k.huy_at) return { kho_id: k.id, loai: k.loai, trang_thai: k.trang_thai, ngay: k.ngay, nhan_ngay: k.nhan_ngay || null }; }
    return null; };
  const ttLy = (i) => (!i.doc_no ? (i.state === 'dang_chuyen' ? 'Hàng đang tới, chưa có hoá đơn kho' : 'Chờ kế toán ghép hoá đơn kho') : !(Number(i.total) > 0) ? 'Phiếu chưa có tổng tiền' : i.state === 'dang_chuyen' ? 'Chưa nhận hàng' : !i.recon_at ? 'Chưa quản lý đối soát' : !i.split_from && !i.kt_at ? 'Chưa kế toán đối soát' : !i.ivt_at ? 'Chưa tích Đã nhập kho IVT' : null);   // tệp 319
  T.__tt = { ttTra, ttLy };
  const withEvents = (api) => { for (const k of Object.keys(api)) { const fn = api[k]; if (typeof fn !== 'function' || k === 'app_gh_history') continue;
    api[k] = (...a) => { const S = snap(); const r = fn(...a); soatLai(S); diffEv(S); return r; }; } return api; };
  // tệp 243 — như trigger gh_soat_lai: nhân viên đổi số món đã soát → bỏ dấu soát, nhớ số cũ; số đổi → mất dấu khớp của kế toán
  const soatLai = (S) => T.delivery_lines.forEach((n) => { const o = S.delivery_lines.get(n.id); if (!o || T.__gop) return;
    if (!eq(o.qty_received, n.qty_received) && o.checked_at && n.checked_at === o.checked_at) Object.assign(n, { doi_tu: o.qty_received, qty_checked: null, check_note: null, checked_by: null, checked_at: null });
    else if (!o.checked_at && n.checked_at) n.doi_tu = null;
    if (o.kt_checked_at && !T.__ktSet.has(n.id) && !eq(o.qty_checked ?? o.qty_received, n.qty_checked ?? n.qty_received)) Object.assign(n, { kt_checked_at: null, kt_checked_by: null }); }) || T.__ktSet.clear();
  T.__ktSet = new Set();   // tệp 318: món kế toán vừa chọn số cuối trong lượt gọi này — giữ dấu soát
  const finKhoa = (br, d) => { if ((T.fin_month_closes || []).some((c) => c.branch_id === br && c.month === String(d).slice(0, 7))) throw new Error(`Tháng ${String(d).slice(5, 7)}/${String(d).slice(0, 4)} của cơ sở này đã chốt sổ tài chính — báo Chủ mở lại tháng (trang Chốt tháng) rồi mới sửa phiếu kho.`); };
  const seenOk = (i, p_lines, p_seen) => { if (p_seen === undefined || p_seen === null) return;
    const tk = i.sua_at || i.received_at || '';   // tệp 320: dấu = giờ sửa gần nhất, chưa ai sửa thì giờ nhận; chính mình gửi lại (sua_by + sua_tu) không tự chặn
    if (tk !== p_seen && !(i.sua_by === me.account_id && i.sua_tu === p_seen)) throw new Error(`Có người vừa sửa lúc ${tk.slice(11, 16) || 'vừa xong'} — tải lại trang rồi sửa tiếp (${name(i.sua_by || i.received_by) || 'người khác'}).`);
    const x = p_lines && lines(i.id).find((l) => !p_lines.some((y) => y.id === l.id)); if (x) throw new Error(`Có người vừa thêm món "${x.name}" vào lần nhận này — tải lại trang rồi gửi.`); };
  const buMa = (x) => !!x.src_line_id && !T.delivery_bu_links.some((k) => k.bu_item_id === x.id);
  // xoá một phiếu khỏi bộ nhớ (dòng món, dòng ảnh, món chờ) — không đụng tệp ảnh
  const dropInv = (id) => { const ph = T.delivery_receipt_photos.filter((p) => p.invoice_id === id).map((p) => p.id);
    T.delivery_photo_lines = T.delivery_photo_lines.filter((x) => !ph.includes(x.photo_id)); T.delivery_receipt_photos = T.delivery_receipt_photos.filter((p) => p.invoice_id !== id);
    T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== id); T.delivery_followups = T.delivery_followups.filter((f) => f.invoice_id !== id); T.delivery_invoices = T.delivery_invoices.filter((x) => x.id !== id); };
  const addLine = (inv, x, k, extra = {}) => { const id = nid('delivery_lines'); T.delivery_lines.push({ id, invoice_id: inv, sort: k, code: x.code || null, name: x.name, unit: x.unit || null, qty_invoice: null, price: null, amount: null, qty_received: null, qty_checked: null, ...extra }); return id; };
  // tệp 330: như app__gh_bu_giu — lần nhận (và phiếu hàng thừa tách ra) còn dính hàng giao bù mà mở lại / bỏ ghép sẽ làm mất → câu lỗi
  const buGiu = (inv, viec) => {
    const k = T.delivery_bu_links.filter((z) => { const f = T.delivery_followups.find((x) => x.id === z.followup_id); return f && f.invoice_id === inv; }).sort((a, b) => a.id - b.id)[0];
    if (k) { const f = T.delivery_followups.find((x) => x.id === k.followup_id); const d = T.delivery_invoices.find((x) => x.id === (T.delivery_lines.find((l) => l.id === k.line_id) || {}).invoice_id) || {};
      return `Món thiếu ${f.name} của phiếu này đang được tính là hàng giao bù ở lần nhận ${d.doc_no || 'ngày ' + String(d.received_date || d.work_date || '').slice(5, 10).split('-').reverse().join('/')} — quản lý bỏ "tính là giao bù" ở lần nhận đó trước rồi mới ${viec}.`; }
    const ids = T.delivery_invoices.filter((x) => x.id === inv || x.split_from === inv).map((x) => x.id);
    const l = T.delivery_lines.filter((x) => ids.includes(x.invoice_id) && x.bu_followup_id).sort((a, b) => a.id - b.id)[0];
    if (l) { const f = T.delivery_followups.find((x) => x.id === l.bu_followup_id) || {}; const d = T.delivery_invoices.find((x) => x.id === f.invoice_id) || {};
      return `Dòng ${l.name} của lần nhận này đang là hàng giao bù cho món thiếu ${f.name} của phiếu ${d.doc_no || '#' + d.id} — kế toán Hoàn tác ở Kiểm soát trước rồi mới ${viec}.`; }
    return null;
  };
  // ---------------------------------------------------------------- tệp 318: quyền theo bước, kế toán chọn số cuối, Đã nhập kho IVT
  const moLaiQl = (i) => {   // như app__gh_mo_lai_ql: mở lại lượt quản lý; số kế toán đã chọn trả về số quản lý
    const p_id = i.id;
    if (!i.recon_at) throw new Error('Lần giao này chưa xác nhận đối soát xong.'); if (i.doc_no) finKhoa(i.branch_id, i.work_date);
    if (i.split_from) throw new Error('Đây là phiếu tách từ hàng thừa — muốn sửa thì mở lại đối soát phiếu gốc.');
    if (T.delivery_bu_items.some((x) => x.invoice_id === p_id && x.kt_at)) throw new Error('Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước rồi mới mở lại.');   // tệp 323
    if (T.delivery_bu_items.some((x) => x.invoice_id === p_id)) throw new Error('Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước rồi mới mở lại.');
    { const m = buGiu(p_id, 'mở lại'); if (m) throw new Error(m); }   // tệp 330
    if (T.delivery_followups.some((f) => f.invoice_id === p_id && f.status !== 'cho')) throw new Error('Kế toán đã xử lý món lệch của lần giao này — kế toán Hoàn tác ở tab Kiểm soát trước rồi mới mở lại.');
    const sp = T.delivery_invoices.find((x) => x.split_from === p_id);
    if (sp && sp.doc_no) throw new Error(`Hàng thừa của phiếu này đã được kế toán ghép phiếu xuất ${sp.doc_no} — kế toán Bỏ ghép trước rồi mới mở lại.`);
    buChot(i);   // rà soát tệp 322: chặn trước khi đổi gì (máy chủ giả không hoàn tác được)
    if (sp) dropInv(sp.id);
    lines(p_id).forEach((l) => { l.split_qty = null; l.split_to = null;
      if (l.kt_qty != null) Object.assign(l, { qty_checked: l.ql_qty, check_note: l.ql_note ?? null, kt_qty: null, ql_qty: null, ql_note: null });
      Object.assign(l, { kt_checked_at: null, kt_checked_by: null, kt_note: null }); });
    Object.assign(i, { recon_at: null, recon_by: null }); buUnapply(i); T.delivery_followups = T.delivery_followups.filter((f) => !(f.invoice_id === p_id && f.status === 'cho'));
  };
  const doiSo = (i, l, q, note, tra) => {   // như app__ivt_doi_so: đổi số chính thức của một món rồi tính lại thiếu / thừa
    if (T.delivery_bu_items.some((x) => x.invoice_id === i.id && x.kt_at)) throw new Error('Phiếu này đã có hàng giao bù kế toán đã chốt — không đổi số được. Kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước.');   // tệp 323
    if (T.delivery_bu_items.some((x) => x.invoice_id === i.id)) throw new Error('Phiếu này đã có hàng giao bù — không đổi số được. Xoá / bỏ xác nhận phần giao bù trước.');
    if (T.delivery_followups.some((f) => f.invoice_id === i.id && f.status !== 'cho')) throw new Error('Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác ở đó trước rồi mới đổi số.');
    const sp = T.delivery_invoices.find((x) => x.split_from === i.id);
    if (sp && sp.doc_no) throw new Error(`Hàng thừa của phiếu này đã ghép phiếu xuất ${sp.doc_no} — Bỏ ghép trước rồi mới đổi số.`);
    if (sp) dropInv(sp.id);
    lines(i.id).forEach((x) => { x.split_qty = null; x.split_to = null; });
    T.delivery_followups = T.delivery_followups.filter((f) => !(f.invoice_id === i.id && f.status === 'cho'));
    if (tra) Object.assign(l, { qty_checked: q, check_note: note ?? null, kt_qty: null, ql_qty: null, ql_note: null });
    else Object.assign(l, { ql_qty: l.kt_qty == null ? l.qty_checked : l.ql_qty, ql_note: l.kt_qty == null ? l.check_note ?? null : l.ql_note, qty_checked: q, check_note: note, kt_qty: q });
    followups(i.id);
  };
  const ktChon = ({ p_line, p_qty, p_note, p_bo }) => {   // như app_ivt_kt_chon
    if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
    const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) throw new Error('Không tìm thấy món hàng.');
    const i = T.delivery_invoices.find((x) => x.id === l.invoice_id);
    if (!i.recon_at) throw new Error('Quản lý chưa đối soát xong lần nhận này.'); if (!i.doc_no) throw new Error('Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.');
    if (i.kt_at) throw new Error('Kế toán đã đối soát xong lần nhận này — bấm Mở lại trước khi sửa.'); if (i.split_from) throw new Error('Phiếu hàng thừa không cần kế toán đối soát.');
    const q = p_qty == null || p_qty === '' ? null : Number(p_qty); if (q != null && !(q >= 0)) throw new Error('Số lượng không được âm.');
    const nt = String(p_note || '').trim() || null; const cur = Number(l.qty_checked ?? l.qty_received ?? 0);
    if (p_bo) { if (l.kt_qty != null) doiSo(i, l, l.ql_qty, l.ql_note, true); Object.assign(l, { kt_checked_at: null, kt_checked_by: null, kt_note: null }); ev(i.id, 'kt_bo_soat', { name: l.name }); }
    else if (q == null || eq(q, cur)) { Object.assign(l, { kt_checked_at: now(), kt_checked_by: me.account_id, kt_note: nt ?? l.kt_note ?? null }); T.__ktSet.add(l.id); ev(i.id, 'kt_soat', { name: l.name, unit: l.unit, sl: cur }); }
    else {
      if (l.kt_qty != null && eq(q, l.ql_qty)) doiSo(i, l, l.ql_qty, l.ql_note, true);
      else { if (!nt) throw new Error('Số cuối khác số hiện tại — ghi chú lý do.'); doiSo(i, l, q, 'Kế toán chốt: ' + nt, false); }
      Object.assign(l, { kt_checked_at: now(), kt_checked_by: me.account_id, kt_note: nt }); T.__ktSet.add(l.id); ev(i.id, 'kt_chon', { name: l.name, unit: l.unit, tu: cur, sang: q, note: nt });
    }
    return { ok: true, left: lines(i.id).filter((x) => !x.kt_checked_at && (x.qty_invoice != null || (x.qty_checked ?? x.qty_received ?? 0) > 0)).length,
      thieu: T.delivery_followups.filter((f) => f.invoice_id === i.id && f.kind === 'bu' && f.status === 'cho').length, tach: T.delivery_invoices.some((x) => x.split_from === i.id) };
  };
  return withEvents({
    app_gh_bu_inbox({ p_branch }) {
      if (!can('chot_ca') && !can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      const brc = (id) => { const b = T.branches.find((x) => x.id === id) || {}; return b.display_code || b.code; };
      const owed = T.delivery_followups.filter((f) => f.kind === 'bu' && f.status === 'cho' && f.qty - buGot(f.id) > 0.0005 && (!p_branch || f.branch_id === p_branch) && buBranchOk(f.branch_id))
        .map((f) => { const d = T.delivery_invoices.find((i) => i.id === f.invoice_id) || {}; return { followup_id: f.id, invoice_id: d.id, doc_no: d.doc_no || null, received_date: d.received_date || (d.received_at || '').slice(0, 10) || null,
          branch_id: f.branch_id, branch_code: brc(f.branch_id), name: f.name, unit: f.unit, qty: f.qty, got: buGot(f.id), left: f.qty - buGot(f.id), days: Math.round((Date.parse(today()) - Date.parse(String(f.created_at).slice(0, 10))) / 864e5),
          units: qdDv((T.delivery_lines.find((y) => y.id === f.line_id) || {}).code, f.unit) }; })
        .sort((a, b) => String(a.received_date).localeCompare(String(b.received_date)) || a.invoice_id - b.invoice_id || a.followup_id - b.followup_id);
      const mine = T.delivery_bu_photos.filter((p) => String(p.created_at).slice(0, 10) === today() && (!p_branch || p.branch_id === p_branch) && buBranchOk(p.branch_id) && T.delivery_bu_items.some((x) => x.photo_id === p.id))
        .map((p) => ({ photo_id: p.id, path: p.path, at: p.created_at, branch_id: p.branch_id, by: name(p.created_by), items: T.delivery_bu_items.filter((x) => x.photo_id === p.id).map((x) => { const f = T.delivery_followups.find((y) => y.id === x.followup_id) || {};
          return { id: x.id, followup_id: x.followup_id, name: f.name, unit: f.unit, qty: x.qty, doc_no: (T.delivery_invoices.find((i) => i.id === x.invoice_id) || {}).doc_no || null, checked: !!x.checked_at }; }) }));
      return { owed, mine, my_branches: (T.employee_branches || []).filter((e) => e.employee_id === me.employee_id).map((e) => e.branch_id), today: today(), can_recv: can('chot_ca'), can_recon: can('doi_soat') };
    },
    app_gh_bu_receive({ p_branch, p_path, p_items }) {
      if (!can('chot_ca')) throw new Error('Bạn không có quyền.');
      if (!T.branches.some((b) => b.id === p_branch)) throw new Error('Chọn cơ sở nhận hàng.');
      if (!buBranchOk(p_branch)) throw new Error('Bạn không làm ở cơ sở này.');
      if (!new RegExp('^gb' + p_branch + '/[^/]+$').test(p_path || '')) throw new Error('Đường dẫn ảnh không hợp lệ.');
      const its = p_items || []; if (!its.length) throw new Error('Tick ít nhất 1 món giao bù có trong ảnh.');
      if (its.length > 4) throw new Error('Mỗi ảnh tối đa 4 món — chụp ảnh khác cho các món còn lại.');
      if (new Set(its.map((x) => x.followup_id)).size !== its.length) throw new Error('Một món chỉ ghi một lần trong mỗi ảnh.');
      const rows = its.map((x) => { const f = T.delivery_followups.find((y) => y.id === x.followup_id);
        if (!f || f.kind !== 'bu' || f.status !== 'cho') throw new Error('Món này không còn chờ giao bù — tải lại trang.');
        if (f.branch_id !== p_branch) throw new Error(`Món "${f.name}" là của cơ sở khác.`);
        if (!(x.qty > 0)) throw new Error(`Nhập số nhận được cho "${f.name}".`);
        if (x.unit) { const h = qdHs((T.delivery_lines.find((y) => y.id === f.line_id) || {}).code, x.unit, f.unit); if (h == null) throw new Error(`"${f.name}": không đổi được ${x.unit} sang ${f.unit || ''} — chọn lại đơn vị.`); x = { ...x, qty: Math.round(x.qty * h * 1e4) / 1e4 }; }
        if (x.qty > f.qty - buGot(f.id) + 0.0005) throw new Error(`"${f.name}": kho chỉ còn nợ ${f.qty - buGot(f.id)} — không nhận quá số còn nợ (kho giao dư thì ghi món ngoài phiếu ở chuyến hàng mới).`);
        return { f, qty: x.qty }; });
      const pid = nid('delivery_bu_photos'); T.delivery_bu_photos.push({ id: pid, branch_id: p_branch, path: p_path, created_by: me.account_id, created_at: now() });
      rows.forEach(({ f, qty }) => { T.delivery_bu_items.push({ id: nid('delivery_bu_items'), photo_id: pid, followup_id: f.id, invoice_id: f.invoice_id, line_id: f.line_id, qty, received_by: me.account_id, received_at: now(), received_date: today(), qty_checked: null, check_note: null, checked_by: null, checked_at: null });
        ev(f.invoice_id, 'bu_nhan', { name: f.name, unit: f.unit, sl: qty }); });
      return pid;
    },
    app_gh_bu_del({ p_photo }) {
      if (!can('chot_ca') && !can('doi_soat')) throw new Error('Bạn không có quyền.');
      const p = T.delivery_bu_photos.find((x) => x.id === p_photo); if (!p) return null;
      const its = T.delivery_bu_items.filter((x) => x.photo_id === p_photo);
      if (its.some((x) => x.kt_at)) throw new Error('Kế toán đã chốt số hàng giao bù này — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bấm Bỏ, rồi mới xoá.');   // tệp 323
      if (its.some((x) => x.checked_at)) throw new Error('Quản lý đã xác nhận hàng giao bù này — quản lý bấm Bỏ trước rồi mới xoá.');
      if (String(p.created_at).slice(0, 10) !== today() && !can('doi_soat')) throw new Error('Chỉ xoá được lần nhận giao bù trong ngày nhận.');
      its.forEach((x) => { const f = T.delivery_followups.find((y) => y.id === x.followup_id) || {}; ev(x.invoice_id, 'bu_xoa', { name: f.name, unit: f.unit, sl: x.qty }); });
      T.delivery_bu_items = T.delivery_bu_items.filter((x) => x.photo_id !== p_photo); T.delivery_bu_photos = T.delivery_bu_photos.filter((x) => x !== p); return p.path;
    },
    app_gh_bu_check({ p_item, p_qty, p_note }) {
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const it = T.delivery_bu_items.find((x) => x.id === p_item); if (!it) throw new Error('Không tìm thấy lần nhận giao bù.');
      const f = T.delivery_followups.find((x) => x.id === it.followup_id);
      if (it.kt_at) throw new Error(BU_KT + ' rồi quản lý mới sửa được.');
      if (f.status === 'huy' || (f.status === 'xong' && f.resolved_how !== 'nhan_bu')) throw new Error('Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.');
      if (p_qty != null && p_qty < 0) throw new Error('Số lượng không được âm.');
      const q = p_qty ?? it.qty; const nt = (p_note || '').trim() || null;
      if (!eq(q, it.qty) && !nt) throw new Error('Số khác với nhân viên báo — ghi chú lý do.');
      const others = buItems(f.id).filter((x) => x.id !== it.id).reduce((a, x) => a + Number(x.kt_qty ?? x.qty_checked ?? x.qty), 0);
      if (q > f.qty - others + 0.0005) throw new Error(`Kho chỉ còn nợ ${f.qty - others} — không ghi quá số còn nợ.`);
      Object.assign(it, { qty_checked: q, check_note: nt, checked_by: me.account_id, checked_at: now() });
      ev(it.invoice_id, 'bu_soat', { name: f.name, unit: f.unit, nv: it.qty, ql: q, note: nt });
      return { qty: q, closed: buSync(f.id) };
    },
    app_gh_bu_uncheck({ p_item }) {
      if ((T.delivery_bu_items.find((x) => x.id === p_item) || {}).src_line_id) throw new Error('Hàng bù này được tính từ hàng thừa của lần nhận khác — mở lại đối soát lần nhận đó để sửa.');
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const it = T.delivery_bu_items.find((x) => x.id === p_item); if (!it) return; const f = T.delivery_followups.find((x) => x.id === it.followup_id);
      if (it.kt_at) throw new Error(BU_KT + ' rồi quản lý mới bỏ xác nhận được.');
      if (f.status === 'huy' || (f.status === 'xong' && f.resolved_how !== 'nhan_bu')) throw new Error('Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.');
      Object.assign(it, { qty_checked: null, check_note: null, checked_by: null, checked_at: null }); ev(it.invoice_id, 'bu_bo_soat', { name: f.name }); buSync(f.id);
    },
    app_gh_bu_kt_chon({ p_item, p_qty, p_note, p_bo }) {   // tệp 322: kế toán chốt / bỏ chốt từng lần nhận bù
      if (!can('ke_toan')) throw new Error('Bạn không có quyền thực hiện thao tác này.');
      const it = T.delivery_bu_items.find((x) => x.id === p_item); if (!it) throw new Error('Không tìm thấy lần nhận giao bù — tải lại trang.');
      const f = T.delivery_followups.find((x) => x.id === it.followup_id); const i = T.delivery_invoices.find((x) => x.id === it.invoice_id) || {};
      if (f.status === 'huy' || (f.status === 'xong' && f.resolved_how !== 'nhan_bu')) throw new Error('Món này kế toán đã xử lý ở Kiểm soát — Hoàn tác ở đó trước.');
      if (p_bo) {
        if (!it.kt_at) return { ok: true, closed: false };
        if (i.ivt_at) throw new Error(`Đã tích "Đã nhập kho IVT" cho phiếu ${i.doc_no || '#' + i.id} — bỏ tích trước rồi mới bỏ chốt giao bù.`);
        const sl = it.kt_qty; Object.assign(it, { kt_qty: null, kt_note: null, kt_by: null, kt_at: null }); buSync(f.id);
        ev(it.invoice_id, 'bu_kt_bo', { name: f.name, unit: f.unit, sl }); return { ok: true, closed: false };
      }
      if (!it.checked_at) throw new Error('Quản lý chưa xác nhận lần giao bù này — quản lý xác nhận trước rồi kế toán chốt.');
      if (it.kt_at) throw new Error('Kế toán đã chốt lần giao bù này — muốn đổi thì bấm Bỏ chốt trước.');
      if (p_qty != null && p_qty < 0) throw new Error('Số lượng không được âm.');
      const q = p_qty ?? it.qty_checked; const nt = (p_note || '').trim() || null;
      if (it.src_line_id && !eq(q, it.qty_checked)) throw new Error('Hàng bù này tính từ hàng thừa của lần nhận khác — chỉ chốt đúng số đó; muốn đổi thì mở lại đối soát lần nhận kia.');
      if (!eq(q, it.qty_checked) && !nt) throw new Error('Số chốt khác số quản lý thấy — ghi chú lý do.');
      const others = buItems(f.id).filter((x) => x.id !== it.id).reduce((a, x) => a + Number(x.kt_qty ?? x.qty_checked ?? x.qty), 0);
      if (q > f.qty - others + 0.0005) throw new Error(`Kho chỉ còn nợ ${f.qty - others} — không chốt quá số còn nợ.`);
      Object.assign(it, { kt_qty: q, kt_note: nt, kt_by: me.account_id, kt_at: now() });
      const closed = buSync(f.id);
      ev(it.invoice_id, 'bu_kt', { name: f.name, unit: f.unit, nv: it.qty, ql: it.qty_checked, kt: q, note: nt });
      return { ok: true, kt_qty: q, closed };
    },
    app_gh_bu_of({ p_invoice }) {
      if (!can('chot_ca') && !can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      { const i = T.delivery_invoices.find((x) => x.id === p_invoice); if (i && !xemOk(i.branch_id)) throw new Error('Bạn chỉ xem được hàng của cơ sở mình.'); }   // tệp 356
      return T.delivery_followups.filter((f) => f.invoice_id === p_invoice && f.kind === 'bu').map((f) => ({ followup_id: f.id, line_id: f.line_id, name: f.name, unit: f.unit, qty: f.qty, status: f.status, how: f.resolved_how || null, got: buGot(f.id),
        items: buItems(f.id).map((x) => ({ id: x.id, ma: buMa(x), can_ma: buMa(x) && me.role === 'chu', tu_thua: !!x.src_line_id, src: (T.delivery_lines.find((l) => l.id === x.src_line_id) || {}).invoice_id || null, qty: x.qty, qty_checked: x.qty_checked, check_note: x.check_note, checked_at: x.checked_at, checked_by: name(x.checked_by), received_by: name(x.received_by), received_at: x.received_at,
          kt_qty: x.kt_qty ?? null, kt_note: x.kt_note || null, kt_by: name(x.kt_by), kt_at: x.kt_at || null,
          path: (T.delivery_bu_photos.find((p) => p.id === x.photo_id) || {}).path })) }));
    },
    app_gh_bu_go_ma({ p_item, p_reason }) {   // tệp 243
      if (me.role !== 'chu') throw new Error('Chỉ Chủ được gỡ phần bù của phiếu đã xoá.'); if (!(p_reason || '').trim()) throw new Error('Ghi lý do gỡ.');
      const it = T.delivery_bu_items.find((x) => x.id === p_item); if (!it) throw new Error('Không tìm thấy lần nhận giao bù.');
      if (!buMa(it)) throw new Error('Phần bù này vẫn còn phiếu nguồn — mở lại đối soát phiếu đó để bỏ.');
      if (it.kt_at) throw new Error('Kế toán đã chốt số hàng giao bù này — kế toán bỏ chốt trước (trang Hàng hoá, dòng Hàng thiếu).');
      T.delivery_bu_items = T.delivery_bu_items.filter((x) => x !== it); buSync(it.followup_id); return { ok: true };
    },
    app_gh_bu_pending() {
      if (!can('doi_soat')) return [];
      return T.delivery_invoices.filter((i) => T.delivery_bu_items.some((x) => x.invoice_id === i.id && !x.checked_at))
        .map((i) => { const w = T.delivery_bu_items.filter((x) => x.invoice_id === i.id && !x.checked_at); return { ...json(i), bu_wait: w.length, bu_at: w.map((x) => x.received_at).sort()[0] }; });
    },
    // tệp 212: kế toán bỏ ghép · quản lý xoá phiếu nhận nhầm
    app_gh_unmatch({ p_id, p_reason }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy phiếu.');
      if (!i.matched_at || !i.doc_no) throw new Error('Phiếu này không phải phiếu nhận được ghép phiếu xuất — không có gì để bỏ ghép.');
      const rs = (p_reason || '').trim(); if (!rs) throw new Error('Ghi lý do bỏ ghép.');
      if (T.delivery_bu_items.some((x) => x.invoice_id === p_id && x.kt_at)) throw new Error('Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước.');   // tệp 323: xét giao bù trước
      if (T.delivery_bu_items.some((x) => x.invoice_id === p_id)) throw new Error('Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước.');
      { const m = buGiu(p_id, 'bỏ ghép'); if (m) throw new Error(m); }   // tệp 330
      if (T.delivery_followups.some((f) => f.invoice_id === p_id && f.status !== 'cho')) throw new Error('Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác trước rồi mới bỏ ghép.');
      const sp = T.delivery_invoices.find((x) => x.split_from === p_id);
      if (sp && sp.doc_no) throw new Error(`Hàng thừa của phiếu này đã tách và ghép phiếu xuất ${sp.doc_no} — bỏ ghép phiếu đó trước.`);
      if (sp) dropInv(sp.id);
      T.delivery_followups = T.delivery_followups.filter((f) => !(f.invoice_id === p_id && f.status === 'cho'));
      T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== p_id || (l.qty_received || 0) > 0 || tags(l.id) > 0);
      lines(p_id).forEach((l) => Object.assign(l, { qty_invoice: null, price: null, amount: null, split_qty: null, split_to: null }));
      const paths = T.delivery_invoice_files.filter((f) => f.invoice_id === p_id).map((f) => f.path); T.delivery_invoice_files = T.delivery_invoice_files.filter((f) => f.invoice_id !== p_id);
      ev(p_id, 'bo_ghep', { doc_no: i.doc_no, reason: rs });
      Object.assign(i, { kind: 'khong_hd', state: 'cho_hoa_don', doc_no: null, total: null, ship_at: null, kho_code: null, kho_name: null, ref: null, src_creator: null, matched_by: null, matched_at: null });
      T.__skipEv = 'bo_ghep';
      return paths;
    },
    app_gh_receipt_delete({ p_id, p_reason }) {
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) return [];
      if (i.split_from) throw new Error('Đây là phiếu tách từ hàng thừa — muốn gỡ thì mở lại đối soát phiếu gốc.');
      if (i.state !== 'cho_hoa_don' || i.doc_no) throw new Error('Chỉ xoá được phiếu nhận CHƯA có phiếu xuất. Phiếu đã ghép thì kế toán Bỏ ghép trước; phiếu có phiếu xuất thì chỉ Chủ xoá được.');
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do xoá.');
      const paths = [...new Set([...T.delivery_receipt_photos.filter((p) => p.invoice_id === p_id).map((p) => p.path), i.deliv_path, i.bu_path].filter(Boolean))]
        .filter((pth) => !T.delivery_receipt_photos.some((o) => o.path === pth && o.invoice_id !== p_id) && !T.delivery_invoices.some((o) => o.id !== p_id && (o.deliv_path === pth || o.bu_path === pth)));
      (window.__LOG = window.__LOG || []).push(['hang_hoa_xoa_phieu_nhan', p_id, p_reason.trim()]);
      dropInv(p_id); return paths;
    },
    app_gh_history({ p_id }) { if (!can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      { const i = T.delivery_invoices.find((x) => x.id === p_id); if (i && !hhOk(i.branch_id)) throw new Error(CS_KHAC); }   // tệp 356
      return T.delivery_events.filter((e) => e.invoice_id === p_id).map((e) => ({ at: e.at, by: name(e.account_id), kind: e.kind, data: e.data })); },
    app_nh_kho_map: () => Object.fromEntries(T.nh_kho_map.map((m) => [m.kho_code, m.branch_id])),
    app_nh_create({ p }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const tg0 = T.delivery_invoices.find((x) => x.id === p.merge_id); if (tg0) finKhoa(tg0.branch_id, tg0.work_date); else finKhoa(p.branch_id, p.ship_at);   // tệp 243
      if (!p.branch_id) throw new Error('Chọn cơ sở nhận hàng.'); if (!p.doc_no) throw new Error('File không có Số đơn.');
      if (T.delivery_invoices.some((i) => (i.doc_no || '').toUpperCase() === p.doc_no.toUpperCase())) throw new Error(`Hóa đơn ${p.doc_no} đã tải lên rồi.`);
      if (p.kho_code) { T.nh_kho_map = T.nh_kho_map.filter((m) => m.kho_code !== p.kho_code).concat([{ kho_code: p.kho_code, branch_id: p.branch_id }]); }
      const meta = { doc_no: p.doc_no, total: p.total, ship_at: p.ship_at, kho_code: p.kho_code, kho_name: p.kho_name, ref: p.ref, src_creator: p.src_creator };
      if (!p.merge_id) {
        const id = nid('delivery_invoices');
        T.delivery_invoices.push({ id, branch_id: p.branch_id, work_date: p.ship_at.slice(0, 10), note: p.note || null, kind: 'hoa_don', state: 'dang_chuyen', created_by: me.account_id, created_at: now(), ...meta });
        p.lines.forEach((x, k) => addLine(id, x, k + 1, { qty_invoice: x.qty, price: x.price, amount: x.amount }));
        if (String(p.ship_at).slice(0, 10) < '2026-11-15') {   // tệp 292: phiếu cũ, nhập bù — coi như đã nhận + đối soát, không sinh hàng lệch
          const i = T.delivery_invoices.find((x) => x.id === id); const t = now();
          Object.assign(i, { state: 'da_nhan', received_at: t, received_by: me.account_id, recon_at: t, recon_by: me.account_id, kt_at: t, kt_by: me.account_id, cu_at: t, cu_by: me.account_id, deliv_note: 'Phiếu cũ — hàng nhận trước khi dùng web' });
          lines(id).forEach((l) => Object.assign(l, { qty_received: l.qty_invoice, qty_checked: l.qty_invoice, checked_at: t, checked_by: me.account_id, kt_checked_at: t, kt_checked_by: me.account_id }));
        }
        return id;
      }
      const tg = T.delivery_invoices.find((i) => i.id === p.merge_id);
      if (!tg || tg.state !== 'cho_hoa_don') throw new Error('Phiếu nhận hàng cần ghép không còn ở trạng thái Chờ hóa đơn.');
      (Array.isArray(p.pairs) ? p.pairs : []).forEach((x) => {   // tệp 261: món nhân viên gõ sai tên → đổi đúng tên món trên phiếu trước khi so
        const l = lines(tg.id).find((y) => y.id === x.line_id && y.qty_invoice == null); if (!(x.name || '').trim()) throw new Error('Chưa chọn món trên phiếu xuất để ghép.');
        if (!l) throw new Error('Món cần đổi tên không còn trong lần nhận này — tải lại trang rồi ghép lại.');
        ev(tg.id, 'ghep_ten', { tu: l.name, tu_unit: l.unit, sang: x.name, unit: x.unit, sl: l.qty_checked ?? l.qty_received, luc: 'ghep' }); Object.assign(l, { code: x.code || null, name: x.name, unit: x.unit || l.unit }); });
      (window.__PAIRS = window.__PAIRS || []).push(p.pairs);
      p.lines.forEach((x, k) => {
        const hit = lines(tg.id).find((l) => l.qty_invoice == null && ((x.code && (l.code || '').toUpperCase() === x.code.toUpperCase()) || l.name.toUpperCase() === x.name.toUpperCase()));
        if (hit) Object.assign(hit, { code: x.code || hit.code, name: x.name, unit: x.unit || hit.unit, qty_invoice: x.qty, price: x.price, amount: x.amount, sort: k + 1 });
        else addLine(tg.id, x, k + 1, { qty_invoice: x.qty, price: x.price, amount: x.amount, qty_received: 0 });
      });
      Object.assign(tg, meta, { kind: 'hoa_don', state: 'da_nhan', matched_at: now(), matched_by: me.account_id });
      if (tg.recon_at) followups(tg.id);   // như trigger nh_doc_trg (tệp 92): lần nhận đã đối soát xong, nay mới có phiếu xuất → tính món lệch
      return tg.id;
    },
    app_nh_delete({ p_id }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ được xóa phiếu xuất.'); const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) return [];   // bước 108: Chủ xóa được cả phiếu đã nhận
      if (i.doc_no) finKhoa(i.branch_id, i.work_date);   // tệp 243
      const bz = T.delivery_bu_items.find((x) => lines(p_id).some((l) => l.id === x.src_line_id)); if (bz && !T.__choXoa) throw new Error(`Hàng thừa của phiếu này đã tính là hàng giao bù cho phiếu ${(T.delivery_invoices.find((x) => x.id === bz.invoice_id) || {}).doc_no}. Vào phiếu này bấm "Mở lại đối soát" để bỏ phần bù trước rồi mới xoá.`);
      const ids = lines(p_id).map((l) => l.id); T.delivery_bu_links = T.delivery_bu_links.filter((k) => !ids.includes(k.line_id)); if (bz) T.delivery_lines = T.delivery_lines.filter((l) => !ids.includes(l.id));
      T.delivery_lines.filter((l) => l.split_to === p_id).forEach((l) => { l.split_qty = null; l.split_to = null; });   // tệp 211: xoá phiếu tách → món thừa ở phiếu gốc hiện lại
      T.delivery_invoices = T.delivery_invoices.filter((x) => x !== i); return []; },
    app_nh_replace({ p_id, p }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy phiếu xuất.');
      if (i.state !== 'dang_chuyen') throw new Error('Hàng đã được báo nhận — không thay phiếu được.'); if (started(p_id)) throw new Error('Nhân viên đang nhận hàng theo phiếu này — không thay phiếu được.');
      if (!p.doc_no) throw new Error('File không có Số đơn.'); if (T.delivery_invoices.some((x) => x.id !== p_id && (x.doc_no || '').toUpperCase() === p.doc_no.toUpperCase())) throw new Error(`Phiếu ${p.doc_no} đã có (lần tải khác).`);
      T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== p_id); T.delivery_invoice_files = T.delivery_invoice_files.filter((f) => f.invoice_id !== p_id);
      Object.assign(i, { doc_no: p.doc_no, total: p.total, ship_at: p.ship_at, work_date: p.ship_at.slice(0, 10), kho_code: p.kho_code, kho_name: p.kho_name });
      p.lines.forEach((x, k) => addLine(p_id, x, k + 1, { qty_invoice: x.qty, price: x.price, amount: x.amount })); return [];
    },
    app_nh_list({ p_month, p_branch, p_from, p_to, p_kind }) {
      if (window.__IVT && window.__IVT.loi === 'nh') throw new Error('giả lỗi đọc danh sách');   // flow_ivt1
      if (!can('ke_toan') && !can('doi_soat')) throw new Error('Bạn không có quyền xem nhập hàng.');
      const all = T.delivery_invoices.filter((i) => !p_branch || i.branch_id === p_branch).map((i) => json(i));
      // bước 167 (tệp 146): khoảng ngày theo loại ngày
      const dk = (i) => (p_kind === 'nhan' ? i.received_date || (i.received_at || '').slice(0, 10) || null : p_kind === 'ds' ? (i.recon_at || '').slice(0, 10) || null : i.work_date);
      if (p_from && p_to && (Date.parse(p_to) - Date.parse(p_from)) / 864e5 > 400) throw new Error('Chọn khoảng ngày tối đa 400 ngày.');   // như app__nh_loc_check (tệp 146)
      if (p_from || p_to) { if (!/^\d{4}-\d{2}-\d{2}$/.test(p_from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(p_to || '') || p_to < p_from) throw new Error('Khoảng ngày không hợp lệ.'); if (p_kind && !['giao', 'nhan', 'ds'].includes(p_kind)) throw new Error('Loại ngày không hợp lệ.'); }
      const rng = !!(p_from && p_to); p_month = p_month || (rng ? p_to.slice(0, 7) : p_month);
      return { rows: all.filter((i) => (rng ? dk(i) && dk(i) >= p_from && dk(i) <= p_to : i.work_date.startsWith(p_month))).sort((a, b) => ((rng ? dk(a) < dk(b) : a.work_date < b.work_date) ? 1 : -1)), open: all.filter((i) => i.missing.length),
        by_branch: T.branches.filter((b) => b.status === 'Đang hoạt động').map((b) => ({ branch_id: b.id, code: b.display_code || b.code, total: T.delivery_invoices.filter((i) => i.branch_id === b.id && i.doc_no && i.work_date.startsWith(p_month)).reduce((s, i) => s + (i.total || 0), 0),
          count: T.delivery_invoices.filter((i) => i.branch_id === b.id && i.work_date.startsWith(p_month)).length })), money: money(), kt: can('ke_toan') };
    },
    app_nh_for_report({ p_report }) {
      const r = T.shift_reports.find((x) => x.id === p_report);
      return { rows: T.delivery_invoices.filter((i) => i.branch_id === r.branch_id && ((i.state === 'dang_chuyen' && i.work_date <= r.work_date) || i.received_report_id === r.id)).map((i) => json(i)),
        catalog: [...new Map(T.delivery_lines.filter((l) => l.qty_invoice != null).map((l) => [l.name.toUpperCase(), { code: l.code, name: l.name, unit: l.unit }])).values()], today: today() };
    },
    app_nh_receive({ p_id, p_report, p_lines, p_note }) {
      const i = T.delivery_invoices.find((x) => x.id === p_id); const r = T.shift_reports.find((x) => x.id === p_report); staffCan(i, r);
      if (lines(p_id).some((l) => !p_lines.some((y) => y.id === l.id && y.qty !== null && y.qty !== undefined))) throw new Error('Nhập số thực nhận cho tất cả các món (bấm "Đủ" nếu nhận đủ).');
      p_lines.forEach((y) => { const l = T.delivery_lines.find((x) => x.id === y.id); if (l) l.qty_received = y.qty; });
      const first = i.state === 'dang_chuyen';
      Object.assign(i, { state: 'da_nhan', received_by: me.account_id, received_at: now(), received_date: today(), received_report_id: p_report, receive_note: p_note || null });
      return { mismatch: lines(p_id).filter((l) => !eq(l.qty_invoice, l.qty_received)).length, first };
    },
    app_nh_receipt_save({ p_id, p_report, p_lines, p_note }) {
      const r = T.shift_reports.find((x) => x.id === p_report);
      if (!p_lines.length) throw new Error('Ghi ít nhất 1 món hàng đã nhận.');
      let id = p_id;
      if (!id) { id = nid('delivery_invoices'); T.delivery_invoices.push({ id, branch_id: r.branch_id, work_date: r.work_date, created_by: me.account_id, created_at: now(), kind: 'khong_hd', state: 'cho_hoa_don', received_by: me.account_id, received_at: now(), received_date: today(), received_report_id: p_report, receive_note: p_note || null }); }
      else { const i = T.delivery_invoices.find((x) => x.id === id); staffCan(i, r); i.receive_note = p_note || null; }
      const keep = p_lines.map((x, k) => { const l = x.id && T.delivery_lines.find((y) => y.id === x.id && y.invoice_id === id); if (l) { Object.assign(l, { sort: k + 1, code: x.code, name: x.name, unit: x.unit, qty_received: x.qty }); return l.id; } return addLine(id, x, k + 1, { qty_received: x.qty }); });
      T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== id || keep.includes(l.id));
      return id;
    },
    app_nh_photo_add({ p_id, p_report, p_path, p_lines }) {
      const i = T.delivery_invoices.find((x) => x.id === p_id); const r = T.shift_reports.find((x) => x.id === p_report); staffCan(i, r);
      const id = nid('delivery_receipt_photos'); T.delivery_receipt_photos.push({ id, invoice_id: p_id, path: p_path, created_by: me.account_id, created_at: now() });
      (p_lines || []).forEach((l) => T.delivery_photo_lines.push({ photo_id: id, line_id: l })); return id;
    },
    app_nh_photo_tag({ p_photo, p_lines }) { T.delivery_photo_lines = T.delivery_photo_lines.filter((x) => x.photo_id !== p_photo).concat((p_lines || []).map((l) => ({ photo_id: p_photo, line_id: l }))); },
    app_nh_photo_del({ p_photo }) { const p = T.delivery_receipt_photos.find((x) => x.id === p_photo); T.delivery_receipt_photos = T.delivery_receipt_photos.filter((x) => x !== p); T.delivery_photo_lines = T.delivery_photo_lines.filter((x) => x.photo_id !== p_photo); return p?.path || null; },
    app_nh_check({ p_line, p_qty, p_note }) {
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.'); const l = T.delivery_lines.find((x) => x.id === p_line);
      if (T.delivery_invoices.find((x) => x.id === l.invoice_id)?.recon_at) throw new Error('Đã xác nhận đối soát xong — bấm "Mở lại đối soát" trước khi sửa.');
      const q = p_qty ?? l.qty_received ?? 0; if (!eq(q, l.qty_received ?? 0) && !(p_note || '').trim()) throw new Error('Số khác với nhân viên báo — ghi chú lý do.');
      Object.assign(l, { qty_checked: q, check_note: p_note || null, checked_by: me.account_id, checked_at: now() }); afterCheck(l.invoice_id); return { qty: q, changed: !eq(q, l.qty_received ?? 0) };
    },
    app_nh_uncheck({ p_line }) { if (!can('doi_soat')) throw new Error('Bạn không có quyền.'); const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) return;
      if (!csOk((T.delivery_invoices.find((x) => x.id === l.invoice_id) || {}).branch_id)) throw new Error(CS_KHAC);   // tệp 330
      if (T.delivery_invoices.find((x) => x.id === l.invoice_id)?.recon_at) throw new Error('Đã xác nhận đối soát xong — bấm "Mở lại đối soát" trước khi sửa.'); Object.assign(l, { qty_checked: null, check_note: null, checked_by: null, checked_at: null }); afterCheck(l.invoice_id); },
    app_nh_tick: () => 0,
    // ---------------------------------------------------------------- bước 104: Hàng hoá (không gắn phiếu ca)
    app_gh_inbox({ p_branch }) {
      if (!can('chot_ca') && !can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      return { rows: T.delivery_invoices.filter((i) => (!p_branch || i.branch_id === p_branch) && xemOk(i.branch_id) && !i.recon_at && ((i.state === 'dang_chuyen' && i.work_date <= today()) || ['da_nhan', 'cho_hoa_don'].includes(i.state))).sort((a, b) => (a.work_date < b.work_date ? -1 : a.work_date > b.work_date ? 1 : a.id - b.id)).map((i) => json(i)),
        catalog: [...new Map(T.delivery_lines.filter((l) => l.qty_invoice != null).map((l) => [l.name.toUpperCase(), { code: l.code, name: l.name, unit: l.unit }])).values()],
        my_branches: (T.employee_branches || []).filter((e) => e.employee_id === me.employee_id).map((e) => e.branch_id), today: today(), can_recv: can('chot_ca'), can_recon: can('doi_soat') };
    },
    app_gh_receive({ p_id, p_lines, p_note, p_seen }) {
      if (!can('chot_ca')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); ghCan(i);
      seenOk(i, p_lines, p_seen);
      if (i.state === 'cho_hoa_don' && !i.plan_at) throw new Error('Phiếu nhận không hoá đơn: dùng nút Lưu phiếu nhận.');   // tệp 271: phiếu giao tạo trước nhận như có hoá đơn
      if (!i.deliv_path && !i.deliv_note) throw new Error('Chụp hoá đơn giao (hoặc bấm "Tài xế không mang hoá đơn giao") trước khi gửi.');
      if (lines(p_id).some((l) => !p_lines.some((y) => y.id === l.id && y.qty !== null && y.qty !== undefined))) throw new Error('Nhập số thực nhận cho tất cả các món.');
      p_lines.forEach((y) => { const l = T.delivery_lines.find((x) => x.id === y.id); if (l) l.qty_received = y.qty; });
      const tk = i.sua_at || i.received_at || '';   // tệp 320: sửa muộn giữ người / giờ / ngày nhận lần đầu, ghi giờ sửa
      Object.assign(i, { state: i.kind === 'khong_hd' ? 'cho_hoa_don' : 'da_nhan', received_report_id: null, receive_note: p_note || null, sua_by: me.account_id, sua_tu: tk },
        i.received_at ? { sua_at: now() } : { received_by: me.account_id, received_at: now(), received_date: today(), sua_at: null });
      return { mismatch: lines(p_id).filter((l) => !eq(l.qty_invoice ?? l.qty_plan, l.qty_received) && !((l.qty_invoice ?? l.qty_plan) == null && !l.qty_received)).length };
    },
    app_gh_extra_add({ p_id, p_lines }) {
      if (!can('chot_ca')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); ghCan(i);
      if (i.state === 'cho_hoa_don' && !i.plan_at) throw new Error('Phiếu nhận chưa có phiếu xuất: ghi món như thường.');
      if (!(p_lines || []).length) throw new Error('Ghi ít nhất 1 món.');
      // tệp 336 (như máy chủ): không trùng món đã có trên phiếu (tên không phân biệt hoa thường / khoảng trắng, hoặc cùng mã), ĐVT không có chữ số — kiểm hết rồi mới thêm (máy chủ hoàn tác cả lần)
      const nmz = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' '); const co = lines(p_id).map((l) => ({ n: nmz(l.name), c: String(l.code || '').toUpperCase() }));
      p_lines.forEach((x) => { if (!(x.name || '').trim() || !(x.qty > 0)) throw new Error('Món ngoài phiếu cần tên và số lượng.'); const c = String(x.code || '').trim().toUpperCase();
        if (co.some((y) => y.n === nmz(x.name) || (c && y.c === c))) throw new Error(`Món "${x.name.trim()}" đã có trong phiếu — tick món đó và ghi tổng số thực nhận, không thêm ngoài phiếu.`);
        if (/\d/.test(x.unit || '')) throw new Error('ĐVT chỉ ghi chữ (vd: Kg, Hộp, Chai) — số lượng ghi ở ô bên cạnh.'); co.push({ n: nmz(x.name), c }); });
      let k = Math.max(0, ...lines(p_id).map((l) => l.sort || 0));
      return p_lines.map((x) => { k += 1; return addLine(p_id, x, k, { qty_received: x.qty }); });
    },
    app_gh_extra_del({ p_line }) {
      const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) return; const i = T.delivery_invoices.find((x) => x.id === l.invoice_id); ghCan(i);
      if (i.state === 'cho_hoa_don' || l.qty_invoice != null) throw new Error('Chỉ xoá được món ngoài phiếu.');
      T.delivery_photo_lines = T.delivery_photo_lines.filter((x) => x.line_id !== p_line); T.delivery_lines = T.delivery_lines.filter((x) => x !== l);
    },
    app_gh_deliv({ p_id, p_path, p_note }) {
      const i = T.delivery_invoices.find((x) => x.id === p_id); ghCan(i); const old = i.deliv_path || null;
      if (p_path) { if (!new RegExp('^gh' + p_id + '/[^/]+$').test(p_path)) throw new Error('Đường dẫn ảnh không hợp lệ.'); Object.assign(i, { deliv_path: p_path, deliv_note: null }); }
      else { if (!(p_note || '').trim()) throw new Error('Ghi chú vì sao không có hoá đơn giao.'); Object.assign(i, { deliv_path: null, deliv_note: p_note.trim() }); }
      Object.assign(i, { deliv_by: me.account_id, deliv_at: now() });
      return old !== p_path ? old : null;
    },
    app_gh_bu_file({ p_id, p_path, p_name }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!new RegExp('^hd' + p_id + '/').test(p_path || '')) throw new Error('Đường dẫn tệp không hợp lệ.');
      const old = i.bu_path || null; Object.assign(i, { bu_path: p_path, bu_name: p_name, bu_by: me.account_id, bu_at: now() }); return old;
    },
    // tệp 223: bước Kế toán đối soát (khớp ảnh từng món → xong; mở lại); đã xong thì khoá phiếu
    app_gh_kt_check({ p_line }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) throw new Error('Không tìm thấy món hàng.');
      const i = T.delivery_invoices.find((x) => x.id === l.invoice_id);
      if (!i.recon_at) throw new Error('Quản lý chưa đối soát xong lần nhận này.'); if (!i.doc_no) throw new Error('Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.');
      if (i.kt_at) throw new Error('Kế toán đã đối soát xong lần nhận này — bấm Mở lại trước khi sửa.'); if (i.split_from) throw new Error('Phiếu hàng thừa không cần kế toán đối soát.');
      Object.assign(l, { kt_checked_at: now(), kt_checked_by: me.account_id }); ev(i.id, 'kt_soat', { name: l.name, unit: l.unit, sl: l.qty_checked ?? l.qty_received });
      return { ok: true, left: lines(i.id).filter((x) => !x.kt_checked_at && (x.qty_invoice != null || (x.qty_checked ?? x.qty_received ?? 0) > 0)).length };
    },
    app_gh_kt_uncheck({ p_line }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) throw new Error('Không tìm thấy món hàng.');
      if (!l.kt_checked_at && l.kt_qty == null) return { ok: true };
      return ktChon({ p_line, p_qty: null, p_note: null, p_bo: true });   // tệp 318: trả số quản lý nếu kế toán đã đổi
    },
    app_gh_kt_done({ p_id }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy lần nhận.');
      if (i.kt_at) throw new Error('Kế toán đã đối soát xong lần nhận này.'); if (i.split_from) throw new Error('Phiếu hàng thừa không cần kế toán đối soát.');
      if (!i.recon_at) throw new Error('Quản lý chưa đối soát xong lần nhận này.'); if (!i.doc_no) throw new Error('Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.');
      const n = lines(p_id).filter((x) => !x.kt_checked_at && (x.qty_invoice != null || (x.qty_checked ?? x.qty_received ?? 0) > 0)).length;
      if (n) throw new Error(`Còn ${n} món chưa xem ảnh. Bấm "Xem ảnh" từng món cho khớp.`);
      Object.assign(i, { kt_at: now(), kt_by: me.account_id }); ev(p_id, 'kt_xong'); return { ok: true };
    },
    app_gh_ghep_ten({ p_line, p_target }) {   // tệp 261 (giản lược: cùng điều kiện chính + gộp + gỡ khỏi phiếu hàng thừa); tệp 272: thêm Chủ / QLT / Quản lý quán (quán mình)
      if (!me.account_id) throw new Error('Chưa đăng nhập.');
      const l = T.delivery_lines.find((x) => x.id === p_line); const t = T.delivery_lines.find((x) => x.id === p_target);
      if (!l || !t || l.invoice_id !== t.invoice_id) throw new Error('Hai món không cùng một lần nhận — tải lại trang rồi chọn lại.');
      const i = T.delivery_invoices.find((x) => x.id === l.invoice_id); planNeed(i.branch_id);
      if (i.split_from) throw new Error('Đây là phiếu hàng thừa — vào lần nhận gốc để gộp tên món.');
      if (l.qty_invoice != null) throw new Error('Chỉ gộp được món nhân viên ghi mà phiếu xuất không có.');
      if (!(Number(t.qty_invoice) > 0)) throw new Error('Chọn một món có trên phiếu xuất của kho.');
      if (i.kt_at) throw new Error('Kế toán đã đối soát xong lần nhận này — bấm Mở lại ở khung Kế toán đối soát trước rồi gộp.');
      // như máy chủ (tệp 261 + 330): món dính hàng giao bù / món thiếu đã có bù hoặc đã xử lý / kế toán đã chọn số / hàng thừa đã xử lý → không gộp
      if (l.bu_followup_id || t.bu_followup_id || T.delivery_bu_links.some((b) => b.line_id === l.id || b.line_id === t.id) || T.delivery_bu_items.some((b) => b.src_line_id === l.id))
        throw new Error('Món này đang dính hàng giao bù — bỏ phần giao bù trước rồi mới gộp tên.');
      const fu2 = T.delivery_followups.filter((f) => f.line_id === l.id || f.line_id === t.id);
      if (fu2.some((f) => T.delivery_bu_items.some((b) => b.followup_id === f.id) || T.delivery_bu_links.some((b) => b.followup_id === f.id)))
        throw new Error(`Món thiếu ${t.name} đã có hàng giao bù (đã nhận, hoặc đang được tính từ lần nhận khác) — bỏ phần giao bù trước rồi mới gộp tên.`);
      if (fu2.some((f) => f.status !== 'cho')) throw new Error('Món này kế toán đã xử lý ở Kiểm soát — Hoàn tác ở Kiểm soát trước rồi mới gộp tên.');
      if ([l.kt_qty, t.kt_qty, l.ql_qty, t.ql_qty].some((v) => v != null))
        throw new Error(`Kế toán đã chọn số cho món ${t.kt_qty != null || t.ql_qty != null ? t.name : l.name} — kế toán bỏ chọn số trước rồi mới gộp tên.`);
      if (l.split_to) { const k0 = T.delivery_invoices.find((x) => x.id === l.split_to); const kl0 = k0 && !k0.doc_no && lines(k0.id).find((x) => x.name === l.name && (x.unit || null) === (l.unit || null));
        if (kl0 && (T.delivery_bu_links.some((b) => b.line_id === kl0.id) || T.delivery_bu_items.some((b) => b.src_line_id === kl0.id)
          || T.delivery_followups.some((f) => f.line_id === kl0.id && f.status !== 'huy') || kl0.bu_followup_id))
          throw new Error('Hàng thừa của món này đã được xử lý (giao bù / Kiểm soát) — hoàn tác phần đó trước rồi mới gộp tên.'); }
      const g = (x) => Number(x.qty_checked ?? x.qty_received ?? 0); const q = g(t) + g(l);
      if (i.recon_at && q > Number(t.qty_invoice)) throw new Error(`Gộp vào thì ${t.name} nhận ${q} — nhiều hơn phiếu xuất (${t.qty_invoice}). Chưa gộp được: báo quản lý kiểm lại số.`);
      let bo = false;
      if (l.split_to) { const k = T.delivery_invoices.find((x) => x.id === l.split_to);
        if (k && k.doc_no) throw new Error(`Hàng thừa của món này đã ghép phiếu xuất ${k.doc_no} — Bỏ ghép phiếu đó trước rồi mới gộp tên.`);
        if (k) { const kl = lines(k.id).find((x) => x.name === l.name && (x.unit || null) === (l.unit || null)); if (kl) T.delivery_lines = T.delivery_lines.filter((x) => x !== kl);
          if (!lines(k.id).length) { dropInv(k.id); bo = true; } } }
      const du = !!(t.checked_at && l.checked_at);
      Object.assign(t, { qty_received: Number(t.qty_received || 0) + Number(l.qty_received || 0), qty_checked: du ? q : null, checked_at: du ? t.checked_at : null, kt_checked_at: null, kt_checked_by: null });
      T.delivery_photo_lines.filter((x) => x.line_id === l.id).forEach((x) => { x.line_id = t.id; });
      T.delivery_lines = T.delivery_lines.filter((x) => x !== l);
      T.delivery_followups = T.delivery_followups.filter((f) => !(f.line_id === t.id && f.status === 'cho'));
      if (i.recon_at && q < Number(t.qty_invoice)) T.delivery_followups.push({ id: nid('delivery_followups'), branch_id: i.branch_id, invoice_id: i.id, line_id: t.id, kind: 'bu', name: t.name, unit: t.unit, qty: Number(t.qty_invoice) - q, price: t.price, amount: null, status: 'cho', created_at: now() });
      ev(i.id, 'ghep_ten', { tu: l.name, tu_unit: l.unit, sang: t.name, unit: t.unit, sl: g(l), luc: 'sau', bo_phieu_thua: bo });
      return { ok: true, bo_phieu_thua: bo, con_thieu: Math.max(Number(t.qty_invoice) - q, 0) };
    },
    app_gh_chon_lai({ p_line, p_key }) {   // tệp 272: lần nhận không hoá đơn kiểu cũ — chọn lại món đúng từ danh sách, số + ảnh giữ nguyên
      const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) throw new Error('Không thấy món này — tải lại trang rồi chọn lại.');
      const i = T.delivery_invoices.find((x) => x.id === l.invoice_id); planNeed(i.branch_id);
      if (i.split_from) throw new Error('Đây là phiếu hàng thừa — vào lần nhận gốc để gộp tên món.');
      if (i.doc_no) throw new Error('Lần nhận này đã ghép phiếu xuất của kho — dùng khung "Món gõ sai tên?" để gộp vào món trên phiếu.');
      if (i.kind !== 'khong_hd' || i.plan_at) throw new Error('Chỉ chọn lại món cho lần nhận không hoá đơn nhân viên tự gõ tên.');
      if (i.state !== 'cho_hoa_don') throw new Error('Lần nhận này chưa nhận xong — chưa chọn lại được.');
      if (l.qty_invoice != null) throw new Error('Món này đã có trên hoá đơn kho.');
      if (i.kt_at) throw new Error('Kế toán đã đối soát xong lần nhận này — bấm Mở lại ở khung Kế toán đối soát trước rồi chọn lại.');
      const x = hhItems().items.find((y) => y.key === p_key);
      if (!x || x.off) throw new Error('Không thấy món này trong Danh sách hàng hoá (hoặc đã ngừng dùng).');
      const ma = x.code || null; const dv = x.unit || l.unit;
      if ((l.code || null) === ma && l.name === x.name && (l.unit || null) === (dv || null)) throw new Error('Món này đã đúng tên trong danh sách.');
      if (lines(i.id).some((o) => o.id !== l.id && ((ma && String(o.code || '').toUpperCase() === ma.toUpperCase()) || String(o.name).toUpperCase() === x.name.toUpperCase()))) throw new Error(`Lần nhận này đã có món ${x.name} — không chọn trùng hai dòng thành một món. Báo anh Tiến nếu cần gộp số.`);
      ev(i.id, 'ghep_ten', { tu: l.name, tu_unit: l.unit, sang: x.name, unit: dv, sl: Number(l.qty_checked ?? l.qty_received ?? 0), luc: 'chon_lai' });
      Object.assign(l, { code: ma, name: x.name, unit: dv, kt_checked_at: null, kt_checked_by: null });
      return { ok: true, name: x.name, unit: dv };
    },
    app_gh_kt_reopen({ p_id }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.kt_at) throw new Error('Lần nhận này kế toán chưa đối soát xong.');
      if (i.ivt_at) throw new Error('Kế toán đã tích "Đã nhập kho IVT" cho phiếu này — bỏ tích trước rồi mới mở lại.');   // tệp 318
      if (T.hh_month_closes.some((c) => c.month === String(i.work_date).slice(0, 7))) throw new Error(`Tháng ${String(i.work_date).slice(0, 7)} hàng hoá đã chốt — Chủ mở lại tháng trước khi sửa.`);   // tệp 225
      Object.assign(i, { kt_at: null, kt_by: null }); ev(p_id, 'kt_mo_lai'); return { ok: true };
    },
    app_ivt_kt_chon: (a) => ktChon(a),
    app_ivt_nhap({ p_id, p_bo }) {   // tệp 318: kế toán tích / bỏ tích "Đã nhập kho IVT"
      if (!can('ke_toan')) throw new Error('Chỉ kế toán tích "Đã nhập kho IVT".');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy phiếu.');
      if (ttTra(p_id)) throw new Error('Phiếu đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.');
      if (T.hh_ticks.some((t) => t.invoice_id === p_id)) throw new Error('Chủ đã tích phiếu này để trả kho — Chủ bỏ tích trước.');
      if (p_bo) { if (i.ivt_at) { Object.assign(i, { ivt_at: null, ivt_by: null }); ev(p_id, 'ivt_bo'); } }
      else if (!i.ivt_at) {
        if (!i.doc_no) throw new Error('Phiếu chưa có phiếu kho — tải / ghép phiếu kho trước.');
        if (!i.kt_at && !i.cu_at && !i.split_from) throw new Error('Kế toán chưa soát xong phiếu này.');
        const n = T.delivery_followups.filter((f) => f.invoice_id === p_id && f.kind === 'bu' && f.status === 'cho').length;
        if (n) throw new Error(`Còn ${n} món thiếu chờ kho mang — đủ hàng mới nhập kho IVT.`);
        Object.assign(i, { ivt_at: now(), ivt_by: me.account_id }); ev(p_id, 'ivt_nhap');
      }
      return { ok: true, ivt_at: i.ivt_at || null };
    },
    app_hh_mo_lai({ p_id, p_buoc, p_reason }) {   // tệp 318: mở lại theo bước; kế toán đã bắt đầu thì chỉ kế toán / Chủ, có lý do
      if (!me.account_id) throw new Error('Bạn chưa đăng nhập.');
      if (!['kt', 'ql', 'nv'].includes(p_buoc || '')) throw new Error('Bước không hợp lệ.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy lần nhận.');
      if (i.split_from) throw new Error('Đây là phiếu tách từ hàng thừa — mở lại ở phiếu gốc.');
      const ly = String(p_reason || '').trim() || null; const kt = can('ke_toan');
      if (p_buoc === 'kt' || i.kt_at || lines(p_id).some((l) => l.kt_checked_at)) {
        if (!kt) throw new Error('Kế toán đã bắt đầu soát — chỉ kế toán hoặc Chủ mở lại được.'); if (!ly) throw new Error('Ghi lý do mở lại.');
      } else if (!kt) planNeed(i.branch_id);
      if (p_buoc === 'kt' && !i.kt_at) throw new Error('Kế toán chưa soát xong lần nhận này.');
      if (i.ivt_at) throw new Error('Kế toán đã tích "Đã nhập kho IVT" cho phiếu này — bỏ tích trước rồi mới mở lại.');
      if (i.kt_at) { finKhoa(i.branch_id, i.work_date); Object.assign(i, { kt_at: null, kt_by: null }); }
      if (p_buoc !== 'kt') {
        if (i.recon_at) moLaiQl(i);
        if (p_buoc === 'nv') lines(p_id).filter((l) => l.checked_at).forEach((l) => Object.assign(l, { qty_checked: null, check_note: null, checked_by: null, checked_at: null }));
      }
      ev(p_id, 'mo_lai', { buoc: p_buoc, ly_do: ly }); return { ok: true };
    },
    app_gh_staff_done({ p_branch }) {   // tệp 230: nhân viên xem lại lần nhận đã đối soát 7 ngày, không có giá / tệp / ảnh
      if (!can('chot_ca') && !can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      if (!p_branch || !buBranchOk(p_branch)) throw new Error('Bạn chỉ xem được hàng của cơ sở mình.');
      const d0 = new Date(Date.parse(today()) - 6 * 864e5).toISOString().slice(0, 10);
      return T.delivery_invoices.filter((i) => i.branch_id === p_branch && i.recon_at && !i.split_from && String(i.recon_at).slice(0, 10) >= d0)
        .sort((a, b) => String(b.recon_at).localeCompare(String(a.recon_at)) || b.id - a.id).map((i) => json(i, false)).map((d) => ({ id: d.id, branch_id: d.branch_id, branch_code: d.branch_code, doc_no: d.doc_no || null, matched_at: d.matched_at || null,
          state: d.state, work_date: d.work_date, ship_at: d.ship_at, received_at: d.received_at, received_by: d.received_by, recon_at: d.recon_at, recon_by: d.recon_by, kt_at: d.kt_at, n_lines: d.n_lines,
          lines: d.lines.map((l) => ({ id: l.id, code: l.code, name: l.name, unit: l.unit, qty_invoice: l.qty_invoice, qty_received: l.qty_received, qty: l.qty, bu: linkQty(l.id) })) }));
    },
    app_gh_lech_open({ p_branch }) {   // tệp 234: lần nhận còn hàng lệch, mọi ngày
      if (!can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      return T.delivery_invoices.filter((i) => (p_branch == null || i.branch_id === p_branch) && (T.delivery_followups.some((f) => f.invoice_id === i.id && f.status === 'cho')
        || (i.split_from && !i.doc_no) || T.delivery_invoices.some((k) => k.split_from === i.id && !k.doc_no))).map((i) => json(i));
    },
    app_gh_kt_todo({ p_branch }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      return T.delivery_invoices.filter((i) => (p_branch == null || i.branch_id === p_branch) && i.recon_at && !i.split_from && !i.kt_at).map((i) => json(i, true));
    },
    // tệp 292 (anh Tiến 08/12): thanh toán kho theo từng phiếu — Chủ tích phiếu đủ bước, trả đúng tổng các phiếu đã tích
    app_hh_tt({ p_month, p_branch }) {
      if (p_month == null && window.__TA_LOI) throw new Error('Mất mạng (thử)');   // bài flow_ivt2: danh sách mọi tháng đọc lỗi
      const kho = ['chu', 'ql_tong'].includes(me.role) || can('ke_toan');
      if (!kho && !can('doi_soat')) throw new Error('Bạn không có quyền xem.');
      const mine = (br) => kho || (T.employee_branches || []).some((e) => e.employee_id === me.employee_id && e.branch_id === br);
      const code = (br) => { const b = T.branches.find((x) => x.id === br) || {}; return b.display_code || b.code; };
      const R0 = T.delivery_invoices.filter((i) => (p_branch == null || i.branch_id === p_branch) && mine(i.branch_id));   // tệp 293: cả lần nhận chưa có hoá đơn
      const R = T.delivery_invoices.filter((i) => i.doc_no && (p_branch == null || i.branch_id === p_branch) && mine(i.branch_id));
      const rows = R0.filter((i) => (p_month ? String(i.work_date).slice(0, 7) === p_month : ttTra(i.id)?.trang_thai !== 'xong'))
        .sort((a, b) => String(a.work_date).localeCompare(String(b.work_date)) || a.id - b.id)
        .map((i) => ({ id: i.id, branch_id: i.branch_id, code: code(i.branch_id), work_date: i.work_date, doc_no: i.doc_no, total: i.total == null ? null : Number(i.total), cu: !!i.cu_at, tach: !!i.split_from, ly_do: ttLy(i), thieu: T.delivery_followups.filter((f) => f.invoice_id === i.id && f.kind === 'bu' && f.status === 'cho').length, tick: T.hh_ticks.some((t) => t.invoice_id === i.id), tra: ttTra(i.id) }));
      const g = new Map(); R.forEach((i) => { const k = i.branch_id + '|' + String(i.work_date).slice(0, 7); const o = g.get(k) || { branch_id: i.branch_id, code: code(i.branch_id), month: String(i.work_date).slice(0, 7), tien: 0, da: 0, cho: 0 };
        const t = ttTra(i.id); o.tien += Number(i.total || 0); if (t?.trang_thai === 'xong') o.da += Number(i.total || 0); else if (t) o.cho += Number(i.total || 0); g.set(k, o); });
      const tong = [...g.values()].map((o) => ({ ...o, con: o.tien - o.da - o.cho })).filter((o) => (p_month ? o.month === p_month : o.tien - o.da !== 0)).sort((a, b) => a.month.localeCompare(b.month) || a.branch_id - b.branch_id);
      const P5 = window.__P5?.kho; const noLhp = P5 ? P5.gd.filter((k) => !k.huy_at).reduce((t, k) => t + (['muon_ck', 'muon_tra_ho'].includes(k.loai) ? k.so_tien : ['tra_lhp', 'bu_tru'].includes(k.loai) ? -k.so_tien : 0), 0) : 0;
      return { can_tick: me.role === 'chu', can_bu: me.role === 'chu' || can('ke_toan'), today: today(), lhp: { id: 1, code: code(1) }, no_lhp: me.role === 'chu' || can('ke_toan') ? noLhp : null, rows, tong };
    },
    app_hh_cu_xoa({ p_id, p_reason }) {   // tệp 292: kế toán xoá phiếu cũ khi Chủ chưa tích / chưa trả
      if (!can('ke_toan')) throw new Error('Chỉ kế toán xoá phiếu cũ.'); if (!String(p_reason || '').trim()) throw new Error('Ghi lý do xoá.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.cu_at) throw new Error('Chỉ xoá được phiếu cũ, nhập bù.');
      if (ttTra(p_id)) throw new Error(`Phiếu ${i.doc_no} đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.`);
      if (T.hh_ticks.some((t) => t.invoice_id === p_id)) throw new Error(`Chủ đã tích phiếu ${i.doc_no} để trả kho — Chủ bỏ tích trước.`);
      T.delivery_invoices = T.delivery_invoices.filter((x) => x.id !== p_id); T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== p_id); return { ok: true };
    },
    app_hh_tick({ p_ids, p_on }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ tích phiếu để trả kho.');
      for (const id of p_ids) { const i = T.delivery_invoices.find((x) => x.id === id); if (!i) throw new Error('Không tìm thấy phiếu.');
        if (ttTra(id)) throw new Error(`Phiếu ${i.doc_no} đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.`);
        if (p_on) { const l = ttLy(i); if (l) throw new Error(`Phiếu ${i.doc_no} chưa tích được: ${l}.`); if (!T.hh_ticks.some((t) => t.invoice_id === id)) T.hh_ticks.push({ invoice_id: id, by_account: me.account_id, at: now() }); }
        else T.hh_ticks = T.hh_ticks.filter((t) => t.invoice_id !== id); }
      return { ok: true };
    },
    // tệp 225: Chốt tháng tiền hàng kho tổng (giả lập gọn: tổng hoá đơn theo ngày giao, việc dở, thanh toán, mở lại)
    app_hh_month({ p_month }) {
      if (!can('ke_toan') && me.role !== 'chu' && !can('doi_soat')) throw new Error('Bạn không có quyền.');
      const r = hhMonth(p_month); if (can('ke_toan') || me.role === 'chu') return r;   // tệp 356: quản lý cơ sở chỉ quán được giao
      return { ...r, rows: (r.rows || []).filter((x) => hhOk(x.branch_id)) };
    },
    app_hh_month_lock({ p_month }) {
      if (!can('ke_toan') && me.role !== 'chu') throw new Error('Chỉ Chủ hoặc Kế toán được chốt tháng hàng hoá.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ.'); if (p_month >= today().slice(0, 7)) throw new Error('Chỉ chốt được tháng đã kết thúc.');   // tệp 243
      if (T.hh_month_closes.some((c) => c.month === p_month)) throw new Error(`Tháng ${p_month} đã chốt rồi.`);
      const M = hhMonth(p_month);
      if (M.not_done.length) throw new Error(`Còn ${M.not_done.length} lần nhận của tháng chưa xong các bước (ảnh hưởng tiền) — xử lý xong rồi mới chốt.`);
      T.hh_month_closes.push({ month: p_month, locked_at: now(), locked_by: me.account_id });
      T.hh_month_log.push({ id: T.hh_month_log.length + 1, month: p_month, kind: 'chot', amount: M.rows.reduce((a, r) => a + r.tot, 0), created_by: me.account_id, created_at: now() }); return { ok: true };
    },
    app_hh_month_pay({ p_month, p_branch, p_amount, p_how }) {
      if (!can('ke_toan') && me.role !== 'chu') throw new Error('Chỉ Chủ hoặc Kế toán được ghi thanh toán.');
      if (!T.hh_month_closes.some((c) => c.month === p_month)) throw new Error('Chốt tháng trước rồi mới ghi thanh toán.');
      if (!(p_amount > 0)) throw new Error('Nhập số tiền lớn hơn 0.');
      const r = hhMonth(p_month).rows.find((x) => x.branch_id === p_branch); if (!r) throw new Error('Chọn cơ sở.');
      if (p_amount > r.owe) throw new Error(`Nhiều hơn số còn nợ (${r.owe.toLocaleString('vi-VN')} đ).`);
      T.hh_month_payments.push({ id: T.hh_month_payments.length + 1, month: p_month, branch_id: p_branch, amount: p_amount, how: p_how || null, created_by: me.account_id, created_at: now() });
      T.hh_month_log.push({ id: T.hh_month_log.length + 1, month: p_month, kind: 'tra', branch_id: p_branch, amount: p_amount, note: p_how || null, created_by: me.account_id, created_at: now() }); return { ok: true, owe: r.owe - p_amount };
    },
    app_hh_month_pay_fix({ p_id, p_amount, p_how, p_reason }) {   // tệp 243: huỷ / sửa lần trả kho
      if (!can('ke_toan') && me.role !== 'chu') throw new Error('Chỉ Chủ hoặc Kế toán được huỷ / sửa lần trả kho.'); const rs = (p_reason || '').trim(); if (!rs) throw new Error('Ghi lý do huỷ / sửa.');
      const p = T.hh_month_payments.find((x) => x.id === p_id); if (!p) throw new Error('Không tìm thấy lần trả kho.'); if (p.huy_at) throw new Error('Lần trả này đã huỷ / sửa rồi — tải lại trang.');
      if (p_amount != null) { if (!(p_amount > 0)) throw new Error('Nhập số tiền lớn hơn 0.'); if (!T.hh_month_closes.some((c) => c.month === p.month)) throw new Error('Tháng đang mở lại — chốt tháng rồi mới sửa số đã trả (hoặc huỷ lần trả này).');
        const r = hhMonth(p.month).rows.find((x) => x.branch_id === p.branch_id); if (p_amount > r.owe + p.amount) throw new Error(`Nhiều hơn số còn nợ (${(r.owe + p.amount).toLocaleString('vi-VN')}đ).`); }
      Object.assign(p, { huy_at: now(), huy_by: me.account_id, huy_ly_do: rs });
      if (p_amount != null) T.hh_month_payments.push({ ...p, id: T.hh_month_payments.length + 1, amount: p_amount, how: p_how || null, thay_cho: p.id, huy_at: null, huy_by: null, huy_ly_do: null, created_at: now() });
      T.hh_month_log.push({ id: T.hh_month_log.length + 1, month: p.month, kind: p_amount == null ? 'huy_tra' : 'sua_tra', branch_id: p.branch_id, amount: p_amount ?? p.amount, note: rs, created_by: me.account_id, created_at: now() }); return { ok: true };
    },
    app_hh_month_reopen({ p_month, p_reason }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ được mở lại tháng hàng hoá đã chốt.');
      if (!String(p_reason || '').trim()) throw new Error('Cần ghi lý do mở lại.');
      if (!T.hh_month_closes.some((c) => c.month === p_month)) throw new Error('Tháng này chưa chốt.');
      T.hh_month_closes = T.hh_month_closes.filter((c) => c.month !== p_month);
      T.hh_month_log.push({ id: T.hh_month_log.length + 1, month: p_month, kind: 'mo_lai', note: String(p_reason).trim(), created_by: me.account_id, created_at: now() }); return { ok: true };
    },
    app_gh_bu_cands({ p_inv }) {
      if (!can('doi_soat') && !can('ke_toan')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_inv); if (i && !hhOk(i.branch_id)) throw new Error(CS_KHAC);   // tệp 356
      if (!i || i.split_from) return [];
      return lines(p_inv).filter((l) => !l.bu_followup_id && (thuaOf(l) > 0 || T.delivery_bu_links.some((k) => k.line_id === l.id))).map((l) => ({
        line_id: l.id, sort: l.sort, name: l.name, unit: l.unit, thua: thuaOf(l), linked: linkQty(l.id),
        cands: T.delivery_followups.filter((f) => f.kind === 'bu' && f.branch_id === i.branch_id && f.invoice_id !== i.id && buSame(f, l)
          && (T.delivery_bu_links.some((k) => k.line_id === l.id && k.followup_id === f.id) || (f.status === 'cho' && buLeft(f.id, l.id) > 0))).map((f) => {
          const d = T.delivery_invoices.find((x) => x.id === f.invoice_id) || {}; const k = T.delivery_bu_links.find((z) => z.line_id === l.id && z.followup_id === f.id);
          return { followup_id: f.id, invoice_id: d.id, doc_no: d.doc_no, received_date: d.received_date || d.work_date, left: buLeft(f.id, l.id), qty_here: k ? k.qty : null, applied: !!(k && k.bu_item_id) }; }),
      })).filter((x) => x.cands.length);
    },
    app_gh_bu_link_set({ p_line, p_followup, p_qty }) {
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const l = T.delivery_lines.find((x) => x.id === p_line); if (!l) throw new Error('Không tìm thấy món hàng.');
      const i = T.delivery_invoices.find((x) => x.id === l.invoice_id);
      if (i.state === 'dang_chuyen') throw new Error('Nhân viên chưa báo nhận hàng này.'); if (i.recon_at) throw new Error('Lần nhận này đã đối soát xong — mở lại đối soát trước khi sửa.');
      const f = T.delivery_followups.find((x) => x.id === p_followup); if (!f || f.kind !== 'bu') throw new Error('Không tìm thấy món kho còn nợ.');
      if (f.branch_id !== i.branch_id || f.invoice_id === i.id || !buSame(f, l)) throw new Error('Món kho còn nợ này không khớp món thừa.');
      const q = Number(p_qty); if (!(q >= 0)) throw new Error('Số tính là giao bù không được âm.');
      if (q === 0) { T.delivery_bu_links = T.delivery_bu_links.filter((k) => !(k.line_id === p_line && k.followup_id === p_followup)); ev(i.id, 'bu_tinh_dat', { name: l.name, unit: l.unit, sl: 0 }); return { ok: true, qty: 0 }; }
      if (f.status !== 'cho') throw new Error('Món kho còn nợ này đã đóng.');
      const other = T.delivery_bu_links.filter((k) => k.line_id === p_line && k.followup_id !== p_followup).reduce((a, k) => a + Number(k.qty), 0);
      const mx = Math.min(thuaOf(l) - other, buLeft(f.id, l.id));
      if (q > mx + 0.0005) throw new Error(`Số tính là giao bù tối đa ${Math.max(mx, 0)} (không quá số thừa và số kho còn nợ).`);
      const k = T.delivery_bu_links.find((z) => z.line_id === p_line && z.followup_id === p_followup);
      if (k) Object.assign(k, { qty: q }); else T.delivery_bu_links.push({ id: nid('delivery_bu_links'), line_id: p_line, followup_id: p_followup, qty: q, bu_item_id: null, created_by: me.account_id, created_at: now() });
      ev(i.id, 'bu_tinh_dat', { name: l.name, unit: l.unit, sl: q, goc: (T.delivery_invoices.find((x) => x.id === f.invoice_id) || {}).doc_no }); return { ok: true, qty: q };
    },
    app_gh_recon_done({ p_id }) {
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id);
      if (i.state === 'dang_chuyen') throw new Error('Nhân viên chưa báo nhận hàng này.'); if (i.recon_at) throw new Error('Lần giao này đã xác nhận đối soát xong.');
      const n = lines(p_id).filter((l) => !l.checked_at).length; if (n) throw new Error(`Còn ${n} món chưa đối soát.`);
      const ka = lines(p_id).filter((l) => Number(l.qty_checked ?? l.qty_received ?? 0) > 0 && !T.delivery_photo_lines.some((x) => x.line_id === l.id)).length; if (ka) throw new Error(`Còn ${ka} món nhận được chưa có ảnh — chụp thêm ảnh rồi mới xác nhận xong.`);   // tệp 255
      if (!i.deliv_path && !i.bu_path) throw new Error('Chưa có hoá đơn giao — chờ kế toán tải hoá đơn bù rồi mới xác nhận xong.');
      Object.assign(i, { recon_at: now(), recon_by: me.account_id }); buApply(i); followups(p_id);
      const F = T.delivery_followups.filter((f) => f.invoice_id === p_id && f.status === 'cho');
      return { bu: F.filter((f) => f.kind === 'bu').length, hd_bs: F.filter((f) => f.kind === 'hd_bs').length, tach: lines(p_id).filter((l) => l.split_qty != null).length, tach_id: (T.delivery_invoices.find((x) => x.split_from === p_id) || {}).id || null };
    },
    app_gh_recon_reopen({ p_id }) {   // tệp 318: thêm p_reason (không bắt buộc); kế toán đã bắt đầu soát thì quản lý không tự mở lại
      if (!can('doi_soat')) throw new Error('Bạn không có quyền.');
      const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.recon_at) throw new Error('Lần giao này chưa xác nhận đối soát xong.');
      if (i.kt_at || lines(p_id).some((l) => l.kt_checked_at)) throw new Error('Kế toán đã bắt đầu soát lần nhận này — nhờ kế toán hoặc Chủ mở lại (ghi lý do).');
      moLaiQl(i);
    },
    app_gh_receipt_save({ p_id, p_branch, p_lines, p_note, p_seen }) {
      if (!can('chot_ca')) throw new Error('Bạn không có quyền.');
      if (!p_lines.length) throw new Error('Ghi ít nhất 1 món hàng đã nhận.');
      if (p_lines.some((x) => !(x.qty > 0))) throw new Error('Nhập số lượng nhận cho từng món.');
      let id = p_id;
      if (!id && !globalThis.__KHD_CU) throw new Error('Hàng không có hoá đơn: báo quản lý tạo "Phiếu giao không hoá đơn" trước, rồi nhận theo phiếu.');   // tệp 271 (bài thử cũ bật __KHD_CU để dựng dữ liệu kiểu cũ)
      if (id && T.delivery_invoices.find((x) => x.id === id)?.plan_at) throw new Error('Phiếu giao tạo trước: nhận theo phiếu.');
      if (!id) { if (!T.branches.some((b) => b.id === p_branch)) throw new Error('Chọn cơ sở nhận hàng.'); id = nid('delivery_invoices'); T.delivery_invoices.push({ id, branch_id: p_branch, work_date: today(), created_by: me.account_id, created_at: now(), kind: 'khong_hd', state: 'cho_hoa_don', received_by: me.account_id, received_at: now(), received_date: today(), received_report_id: null, receive_note: p_note || null }); }
      else { const i = T.delivery_invoices.find((x) => x.id === id); ghCan(i); seenOk(i, null, p_seen); Object.assign(i, { sua_tu: i.sua_at || i.received_at || '', sua_at: now(), sua_by: me.account_id }); if (i.state !== 'cho_hoa_don') throw new Error('Phiếu này đã được ghép hoá đơn.'); i.receive_note = p_note || null; }
      const keep = p_lines.map((x, k) => { const l = x.id && T.delivery_lines.find((y) => y.id === x.id && y.invoice_id === id); if (l) { Object.assign(l, { sort: k + 1, code: x.code, name: x.name, unit: x.unit, qty_received: x.qty }); return l.id; } return addLine(id, x, k + 1, { qty_received: x.qty }); });
      T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== id || keep.includes(l.id));
      return id;
    },
    // tệp 338 — nháp số đếm trên máy chủ (như máy chủ: đọc không báo lỗi, lưu cùng điều kiện lưu ảnh)
    app_gh_nhap_get({ p_id }) { if (!can('chot_ca') && !can('doi_soat')) throw new Error('Bạn không có quyền.'); const i = T.delivery_invoices.find((x) => x.id === p_id);
      if (!i || i.recon_at || !buBranchOk(i.branch_id)) return null; const r = T.delivery_nv_nhap.find((x) => x.invoice_id === p_id); return r ? { nhap: JSON.parse(JSON.stringify(r.nhap)), by: r.by, at: r.at } : null; },
    app_gh_nhap_save({ p_id, p_nhap }) { if (!can('chot_ca') && !can('doi_soat')) throw new Error('Bạn không có quyền.'); const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy lần giao hàng.');
      if (p_nhap == null) { T.delivery_nv_nhap = T.delivery_nv_nhap.filter((x) => x.invoice_id !== p_id); return null; }
      ghCan(i); if (typeof p_nhap !== 'object' || Array.isArray(p_nhap)) throw new Error('Bản nháp không hợp lệ.');
      T.delivery_nv_nhap = T.delivery_nv_nhap.filter((x) => x.invoice_id !== p_id); T.delivery_nv_nhap.push({ invoice_id: p_id, nhap: JSON.parse(JSON.stringify(p_nhap)), by: name(me.account_id), by_account: me.account_id, at: now() }); return null; },
    app_gh_photo_add({ p_id, p_path, p_lines }) {
      const i = T.delivery_invoices.find((x) => x.id === p_id); ghCan(i);
      if (!new RegExp('^gh' + p_id + '/[^/]+$').test(p_path || '')) throw new Error('Đường dẫn ảnh không hợp lệ.');
      if (new Set(p_lines || []).size > 4) throw new Error('Mỗi ảnh tối đa 4 món — chụp ảnh khác cho các món còn lại.');   // bước 132 (như máy chủ)
      const id = nid('delivery_receipt_photos'); T.delivery_receipt_photos.push({ id, invoice_id: p_id, path: p_path, created_by: me.account_id, created_at: now() });
      (p_lines || []).forEach((l) => T.delivery_photo_lines.push({ photo_id: id, line_id: l })); return id;
    },
    app_gh_photo_del({ p_photo }) { const p = T.delivery_receipt_photos.find((x) => x.id === p_photo); if (!p) return null; ghCan(T.delivery_invoices.find((x) => x.id === p.invoice_id));
      T.delivery_receipt_photos = T.delivery_receipt_photos.filter((x) => x !== p); T.delivery_photo_lines = T.delivery_photo_lines.filter((x) => x.photo_id !== p_photo); return p.path; },
    app_gh_control({ p_branch, p_month, p_from, p_to, p_kind }) {
      if (!can('ke_toan') && !can('doi_soat')) throw new Error('Bạn không có quyền.');
      if (p_branch && !hhOk(p_branch)) throw new Error(CS_KHAC);   // tệp 356
      const F = T.delivery_followups.filter((f) => (p_branch ? f.branch_id === p_branch : hhOk(f.branch_id)));
      const nb = T.delivery_invoices.filter((i) => (p_branch ? i.branch_id === p_branch : hhOk(i.branch_id)) && !i.recon_at && i.state !== 'dang_chuyen' && !i.deliv_path && !i.bu_path)
        .map((i) => ({ id: i.id, branch_id: i.branch_id, doc_no: i.doc_no || null, kind: i.kind, work_date: i.work_date, received_at: i.received_at, received_by: name(i.received_by), deliv_note: i.deliv_note || null }));
      const rng = !!(p_from && p_to);   // bước 167 (tệp 146): khoảng ngày chỉ lọc "Đã xử lý"; tiền tháng theo p_month
      if (rng && (Date.parse(p_to) - Date.parse(p_from)) / 864e5 > 400) throw new Error('Chọn khoảng ngày tối đa 400 ngày.');   // như app__nh_loc_check (tệp 146)
      const fd = (f) => { const j = fuJson(f); return p_kind === 'nhan' ? j.received_date : p_kind === 'ds' ? j.recon_date : j.work_date; };
      return { need_bu: nb.map((x) => ({ ...x, received_date: (x.received_at || '').slice(0, 10) || null })), open: F.filter((f) => f.status === 'cho').map(fuJson),
        done: F.filter((f) => f.status !== 'cho' && (rng ? fd(f) && fd(f) >= p_from && fd(f) <= p_to : String(f.resolved_at || f.created_at).startsWith(p_month))).map(fuJson),
        money: money() ? monthTotal(p_branch, p_month) : null, kt: can('ke_toan'), today: today() };
    },
    app_gh_bu_lines({ p_followup }) {   // tệp 330: chỉ hàng nhận dư ngoài hoá đơn (phiếu hàng thừa tách ra / lần nhận không hoá đơn đã đối soát), cùng món, đủ số; 45 ngày từ ngày phiếu thiếu
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const f = T.delivery_followups.find((x) => x.id === p_followup); if (!f) return [];
      const w = (T.delivery_invoices.find((d) => d.id === f.invoice_id) || {}).work_date || String(f.created_at).slice(0, 10);
      const end = new Date(Date.parse(w) + 45 * 864e5).toISOString().slice(0, 10);
      return T.delivery_lines.map((l) => ({ l, i: T.delivery_invoices.find((d) => d.id === l.invoice_id) }))
        .filter(({ l, i }) => i && i.branch_id === f.branch_id && i.id !== f.invoice_id && !i.doc_no && i.recon_at && i.work_date >= w && i.work_date <= end && !buTayLoi(f, l))
        .sort((a, b) => String(a.i.work_date).localeCompare(String(b.i.work_date)) || a.i.id - b.i.id || a.l.sort - b.l.sort)
        .map(({ l, i }) => ({ line_id: l.id, invoice_id: i.id, doc_no: null, split: !!i.split_from, work_date: i.received_date || i.work_date, name: l.name, unit: l.unit, qty: l.qty_checked ?? l.qty_received, du: guDu(l), amount: l.amount ?? null, same: true }));
    },
    app_gh_fu_resolve({ p_id, p_line, p_ref, p_amount, p_note }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const f = T.delivery_followups.find((x) => x.id === p_id); if (!f || f.status !== 'cho') throw new Error('Mục này đã xử lý rồi.');
      const k0 = fuKhoa(f.invoice_id); if (k0) throw new Error(k0);   // tệp 330
      if (f.kind === 'bu' && buHas(f.id)) throw new Error(BU_HAS);
      if (f.kind === 'bu') { const l = T.delivery_lines.find((x) => x.id === p_line); const i = l && T.delivery_invoices.find((d) => d.id === l.invoice_id);
        const k1 = i && fuKhoa(i.id); if (k1) throw new Error(k1); const m = buTayLoi(f, l); if (m) throw new Error(m);   // tệp 330: chỉ hàng dư ngoài hoá đơn, cùng món, đủ số
        l.bu_followup_id = f.id; Object.assign(f, { status: 'xong', resolved_invoice_id: i.id, resolved_line_id: l.id, resolved_amount: l.amount ?? null, resolved_month: i.work_date.slice(0, 7) });
      } else { if (!(p_ref || '').trim()) throw new Error('Ghi số hoá đơn bổ sung.'); if (p_amount == null || p_amount < 0) throw new Error('Nhập số tiền hoá đơn bổ sung.');
        Object.assign(f, { status: 'xong', resolved_ref: p_ref.trim(), resolved_amount: p_amount, resolved_month: today().slice(0, 7) }); }
      Object.assign(f, { resolved_at: now(), resolved_by: me.account_id, note: (p_note || '').trim() || null });
    },
    app_gh_fu_cancel({ p_id, p_reason }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const f = T.delivery_followups.find((x) => x.id === p_id); if (!f || f.status !== 'cho') throw new Error('Mục này đã xử lý rồi.');
      const k = fuKhoa(f.invoice_id); if (k) throw new Error(k);   // tệp 330
      if (f.kind === 'bu' && buHas(f.id)) {   // tệp 337: giao bù một phần, mọi lần nhận bù kế toán đã chốt → huỷ PHẦN CÒN LẠI (tách dòng "Đã huỷ", món gốc còn số đã nhận)
        const its = buItems(f.id); const g = its.reduce((a, x) => a + Number(x.kt_qty || 0), 0);
        if (its.some((x) => !x.kt_at) || !(g > 0) || g >= Number(f.qty) - 0.0005) throw new Error(BU_HAS);
        if (!lyDoRo(p_reason)) throw new Error('Ghi lý do huỷ phần còn lại rõ ràng, ít nhất 3 chữ (vd: "kho trừ tiền phần còn lại").');
        const con = Number(f.qty) - g; const nid = Math.max(0, ...T.delivery_followups.map((x) => x.id)) + 1;
        T.delivery_followups.push({ ...f, id: nid, qty: con, amount: Math.round(con * (f.price || 0)), status: 'huy', note: p_reason.trim(), resolved_how: null, resolved_at: now(), resolved_by: me.account_id, tach_tu: f.id });
        Object.assign(f, { qty: g, amount: Math.round(g * (f.price || 0)) }); buSync(f.id);
        ev(f.invoice_id, 'bu_huy_con', { name: f.name, unit: f.unit, sl: con, da: g, goc: g + con, ly_do: p_reason.trim() }); return;
      }
      if (buHas(f.id)) throw new Error(BU_HAS);
      if (!lyDoRo(p_reason)) throw new Error(LY_DO);   // tệp 330: hỏi lý do sau cùng
      Object.assign(f, { status: 'huy', note: p_reason.trim(), resolved_at: now(), resolved_by: me.account_id });
    },
    app_gh_fu_undo({ p_id }) {
      if (!can('ke_toan')) throw new Error('Bạn không có quyền.');
      const f = T.delivery_followups.find((x) => x.id === p_id); if (!f || f.status === 'cho') return;
      const k = fuKhoa(f.invoice_id) || fuKhoa(f.resolved_invoice_id); if (k) throw new Error(k);   // tệp 330: cả phiếu chứa dòng hàng bù
      if (f.tach_tu != null) { const g = T.delivery_followups.find((x) => x.id === f.tach_tu); if (!g) throw new Error('Không tìm thấy món thiếu gốc — tải lại trang.');   // tệp 337: gộp lại
        Object.assign(g, { qty: Number(g.qty) + Number(f.qty), amount: Math.round((Number(g.qty) + Number(f.qty)) * (g.price || 0)) });
        T.delivery_followups = T.delivery_followups.filter((x) => x !== f); buSync(g.id); ev(f.invoice_id, 'bu_huy_con_bo', { name: f.name, unit: f.unit, sl: f.qty }); return; }
      if (f.resolved_how === 'nhan_bu') throw new Error('Món này đóng bằng hàng giao bù kế toán đã chốt — kế toán bấm Bỏ chốt ở trang Hàng hoá (dòng "Hàng thiếu" của phiếu gốc) để mở lại.');   // tệp 323
      T.delivery_lines.filter((l) => l.bu_followup_id === f.id).forEach((l) => { l.bu_followup_id = null; });
      Object.assign(f, { status: 'cho', resolved_invoice_id: null, resolved_line_id: null, resolved_ref: null, resolved_amount: null, resolved_month: null, resolved_at: null, resolved_by: null });
    },
    // ---------------------------------------------------------------- tệp 271: danh sách hàng hoá · phiếu giao không hoá đơn · mang trước một phần
    app_hh_items() { return hhItems(); },
    app_hh_cs_khac() { return me.role === 'ql' ? (window.__HH_CS_KHAC || []) : []; },   // tệp 301: cơ sở không được giao việc hàng (máy chủ thật tính theo Bảng phân công)
    app_hh_khd_people() { if (me.role !== 'chu') return null;
      const L = (T.hh_khd_people || [{ account_id: 902, name: '12 – QL Một', branches: ['LL'] }, { account_id: 903, name: '14 – QL Hai', branches: ['ĐK', 'HS'] }, { account_id: 904, name: '2 – QL Ba', branches: [] }]);
      return L.map((p) => ({ ...p, on: T.hh_khd_ids.includes(p.account_id) })); },
    app_hh_khd_people_set({ p_account, p_on }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ bật / tắt được.');
      T.hh_khd_ids = T.hh_khd_ids.filter((x) => x !== p_account); if (p_on) T.hh_khd_ids.push(p_account); },
    app_hh_item_off({ p_key, p_off }) { if (!dsCan()) throw new Error('Chỉ Chủ, Quản lý tổng hoặc Kế toán sửa danh sách hàng hoá.'); const it = hhItems().items.find((x) => x.key === p_key); if (!it) throw new Error('Không thấy món này trong danh sách.');
      const h = T.hh_items.find((x) => x.key === p_key); if (h) h.off = !!p_off; else T.hh_items.push({ key: p_key, code: it.code, name: it.name, unit: it.unit, tay: false, off: !!p_off }); },
    app_hh_item_add({ p_name, p_code, p_unit }) { if (!dsCan()) throw new Error('Chỉ Chủ, Quản lý tổng hoặc Kế toán thêm món.'); const n = String(p_name || '').trim().toUpperCase(); const c = String(p_code || '').trim().toUpperCase() || null; const u = String(p_unit || '').trim();
      if (!n) throw new Error('Ghi tên món.'); if (!u) throw new Error('Ghi đơn vị (vd: Chai, Hộp, Kg).');
      if (hhItems().items.some((x) => nm(x.name) === nm(n) || (c && String(x.code || '').toUpperCase() === c))) throw new Error('Món này đã có trong danh sách.');
      const k = c || 'TAY:' + nm(n); T.hh_items.push({ key: k, code: c, name: n, unit: u, tay: true, off: false, at: now() }); return k; },
    app_hh_khd_get({ p_id }) { const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.plan_at) return null; khdNeed(i.branch_id); return json(i); },   // tệp 338
    app_hh_khd_save({ p_id, p }) {
      let i = null; if (p_id) { i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.plan_at) throw new Error('Không tìm thấy phiếu giao này.');
        if (i.state !== 'dang_chuyen' || photosOf(p_id).length) throw new Error('Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không sửa được nữa.'); }
      const br = i ? i.branch_id : Number(p.branch_id); if (!T.branches.some((b) => b.id === br)) throw new Error('Chọn cơ sở nhận hàng.'); khdNeed(br);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.work_date || '')) throw new Error('Chọn ngày kho giao.'); if (p.work_date < today()) throw new Error('Ngày kho giao không được trước hôm nay.');
      if (!(p.lines || []).length) throw new Error('Chọn ít nhất 1 món.');
      const cat = hhItems().items; const seen = new Set();
      const L = p.lines.map((x) => { let it; let kk;
        if (x.line_id) {   // tệp 338: món đã có trên phiếu — giữ tên / mã / ĐVT (kể cả Ngừng dùng)
          const ol = p_id && T.delivery_lines.find((l) => l.id === x.line_id && l.invoice_id === p_id); if (!ol) throw new Error(`Món "${x.name || x.line_id}" không còn trong phiếu này — tải lại trang rồi sửa lại.`);
          it = { code: ol.code, name: ol.name, unit: ol.unit }; kk = (cat.find((y) => (ol.code && y.code && String(y.code).toUpperCase() === String(ol.code).toUpperCase()) || nm(y.name) === nm(ol.name)) || {}).key || 'L' + ol.id;
        } else { it = cat.find((y) => y.key === x.key); if (!it) throw new Error(`Món "${x.key}" không có trong danh sách hàng hoá.`); if (it.off) throw new Error(`Món "${it.name}" đã ngừng dùng.`); kk = x.key; }
        if (seen.has(kk)) throw new Error(`Món "${it.name}" chọn hai lần — gộp số lượng vào một dòng.`); seen.add(kk); if (!(Number(x.qty) > 0)) throw new Error(`Ghi số lượng cho món "${it.name}".`); return { it: { ...it, unit: qdChon(it.code, it.unit, x.unit, it.name) }, qty: Number(x.qty) }; });
      let id = p_id;
      if (!id) { id = nid('delivery_invoices'); T.delivery_invoices.push({ id, branch_id: br, work_date: p.work_date, created_by: me.account_id, created_at: now(), kind: 'khong_hd', state: 'dang_chuyen', plan_by: me.account_id, plan_at: now(), plan_note: (p.note || '').trim() || null, doc_no: null, total: null }); }
      else { Object.assign(i, { work_date: p.work_date, plan_note: (p.note || '').trim() || null }); T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== id); }
      L.forEach((x, k) => addLine(id, { code: x.it.code, name: x.it.name, unit: x.it.unit }, k + 1, { qty_plan: x.qty }));
      return id;
    },
    app_hh_khd_cancel({ p_id, p_reason }) { const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i || !i.plan_at) throw new Error('Không tìm thấy phiếu giao này.'); khdNeed(i.branch_id);
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do huỷ phiếu.'); if (i.state !== 'dang_chuyen' || photosOf(p_id).length) throw new Error('Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không huỷ được.');
      T.delivery_lines = T.delivery_lines.filter((l) => l.invoice_id !== p_id); T.delivery_invoices = T.delivery_invoices.filter((x) => x !== i); },
    app_hh_truoc_set({ p_id, p_lines }) { const i = T.delivery_invoices.find((x) => x.id === p_id); if (!i) throw new Error('Không tìm thấy lần giao hàng.'); planNeed(i.branch_id);
      if (i.kind !== 'hoa_don' || !i.doc_no) throw new Error('Chỉ chọn mang trước cho hàng đã có hoá đơn kho.'); if (i.state !== 'dang_chuyen') throw new Error('Nhân viên đã nhận hàng này rồi.');
      if (i.truoc_recv_at) throw new Error('Nhân viên đã nhận phần mang trước nên không đổi được nữa.');
      (p_lines || []).forEach((x) => { const l = T.delivery_lines.find((y) => y.id === x.id && y.invoice_id === p_id); if (!l) throw new Error('Món không thuộc lần giao này.'); const q = Number(x.qty || 0);
        if (q < 0) throw new Error('Số mang trước không được âm.'); if (q > Number(l.qty_invoice || 0)) throw new Error(`Món "${l.name}": mang trước nhiều hơn số trên hoá đơn (${l.qty_invoice}).`); l.qty_truoc = q || null; });
      const n = lines(p_id).filter((l) => l.qty_truoc > 0).length; Object.assign(i, { truoc_by: n ? me.account_id : null, truoc_at: n ? now() : null }); },
    app_hh_truoc_nhan({ p_id, p_lines, p_note }) { if (!can('chot_ca')) throw new Error('Bạn không có quyền.'); const i = T.delivery_invoices.find((x) => x.id === p_id); ghCan(i);
      if (i.state !== 'dang_chuyen' || !i.truoc_at) throw new Error('Lần giao này không có phần mang trước.'); if (i.truoc_recv_at) throw new Error('Phần mang trước đã nhận rồi — chờ bên giao mang phần còn lại.');
      if (lines(p_id).some((l) => l.qty_truoc > 0 && !(p_lines || []).some((y) => y.id === l.id && y.qty != null))) throw new Error('Nhập số đếm được cho tất cả các món mang trước.');
      p_lines.forEach((y) => { const l = T.delivery_lines.find((x) => x.id === y.id && x.invoice_id === p_id && x.qty_truoc > 0); if (l) l.qty_truoc_nhan = y.qty; });
      Object.assign(i, { truoc_recv_by: me.account_id, truoc_recv_at: now(), receive_note: p_note || null }); },
    app_ext_kho: ({ p_month }) => ({ total: T.delivery_invoices.filter((i) => i.doc_no && i.work_date.startsWith(p_month)).reduce((s, i) => s + (i.total || 0), 0), paid: 0, by_branch: [] }),
  });
}
