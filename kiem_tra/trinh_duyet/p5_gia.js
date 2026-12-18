// GIẢ LẬP tệp 242 (chốt tháng phần 5): Quỹ kho, khách không trả → trừ lương, sửa / xoá nợ ghi nhầm, ca thiếu phiếu, hỏi lại phiếu giống. Dữ liệu mẫu do bài thử gán vào window.__P5.
export function makeP5(T, me, CA) {
  const P = window.__P5 = { thieu: [], ghi: [], du: [], bank: {}, tl: {}, kho: { start: null, dau: [], gd: [], no: [], debts: [], tra: [] }, trung: false, log: [] };
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const now = () => today() + ' 10:00:00';
  const admin = () => ['chu', 'ql_tong'].includes(me.role); const ql = () => admin() || me.role === 'ql';
  const ro = () => (me.role === 'chu' ? 'chu' : me.role === 'ql_tong' ? 'qlt' : me.perms?.ke_toan ? 'kt' : null);
  const ly = (s) => { if (!(s || '').trim()) throw new Error('Ghi lý do.'); };
  const trung = (a) => { if (P.trung && !(a?.p?.xac_nhan || a?.p_xac_nhan)) { const e = new Error('Vừa có phiếu giống lúc 10:05, vẫn ghi?'); e.hint = 'trung_phieu'; throw e; } };
  const debt = (id) => (T.shift_debts || []).find((d) => d.id === id); const rep = (id) => T.shift_reports.find((r) => r.id === id);
  P.qc = {}; P.qctc = {};   // tệp 311
  const moChiu = (d) => { const L = ['Sáng', 'Chiều', 'Tối'], ord = (r) => r.work_date + L.indexOf(r.shift); const n = (T.ca_no_nhan || []).filter((x) => x.debt_id === d.id && x.kind === 'ngoi').sort((x, y) => ord(rep(y.report_id)).localeCompare(ord(rep(x.report_id))))[0]; return n ? n.report_id : d.report_id; };
  // tệp 294 (08/12): tồn = số dư đầu + giao dịch tài khoản kho − kho trả lại LHP (thu nợ Kho tổng); kho nợ LHP = nợ Kho tổng chưa thu (K.debts) + "LHP chuyển vào TK kho" − bù trừ
  const K = P.kho; const ton = () => (K.dau[0]?.so_du || 0) + K.gd.filter((k) => !k.huy_at && k.trang_thai === 'xong').reduce((t, k) => t + (['muon_ck', 'tra_kho', 'thu_khac'].includes(k.loai) ? k.so_tien : ['chi', 'chi_khac', 'tra_lhp'].includes(k.loai) ? -k.so_tien : 0), 0) - (K.tra || []).reduce((t, x) => t + x.so_tien, 0);
  const noLhp = () => (K.debts || []).filter((x) => !x.closed).reduce((t, x) => t + x.so_tien, 0) + K.gd.filter((k) => !k.huy_at).reduce((t, k) => t + (k.loai === 'muon_ck' ? k.so_tien : k.loai === 'bu_tru' ? -k.so_tien : 0), 0);
  const TEN = { muon_ck: 'LHP chuyển vào tài khoản kho', muon_tra_ho: 'LHP trả hộ nhà cung cấp (cũ)', tra_lhp: 'Kho trả lại LHP (cũ)', chi: 'Kho chi trả nhà cung cấp', chi_khac: 'Kho chi khác', thu_khac: 'Kho thu khác', tra_kho: 'Quán trả kho', bu_tru: 'Bù trừ nợ kho' };
  const choXn = () => [...(K.debts || []).filter((x) => !x.xn && !x.closed).map((x) => ({ nguon: 'debt', ref_id: x.id, ngay: x.ngay, code: 'LHP', report_id: x.report_id, shift: x.shift, noi_dung: x.noi_dung, so_tien: x.so_tien, hinh_thuc: x.hinh_thuc })),
    ...K.gd.filter((k) => k.loai === 'chi' && !k.huy_at && !k.xn).map((k) => ({ nguon: 'kho', ref_id: k.id, ngay: k.ngay, code: null, report_id: null, shift: null, noi_dung: k.noi_dung, so_tien: k.so_tien, hinh_thuc: k.hinh_thuc }))].sort((a, b) => (a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : a.ref_id - b.ref_id));
  const them = (k) => { const id = K.gd.length + 1; K.gd.push({ id, trang_thai: 'xong', rows: [], by: 'Người thử', hinh_thuc: 'chuyen_khoan', noi_dung: '', ...k }); return id; };
  const boc = (ten, fn) => { const cu = CA[ten]; return cu ? (a) => fn(cu.call(CA, a), a) : undefined; };
  const chan = (ten) => { const cu = CA[ten]; return cu ? (a) => { trung(a); P.log.push([ten, a]); return cu.call(CA, a); } : undefined; };
  const O = {
    app_fin_missing: boc('app_fin_missing', (r, a) => ({ ...r, rut_cho: window.__RUT254 || [], no_khach: (T.shift_debts || []).filter((d) => d.branch_id === a.p_branch && !d.closed_at && (d.grp || 'khach') === 'khach' && P.no_khach).map((d) => ({ id: d.id, name: d.table_name, amount: d.amount, date: a.p_month + '-10', shift: 'Sáng' })), thieu_phieu: P.thieu, thieu_ghi: P.ghi, ca_du: P.du })),
    app_fin_month: boc('app_fin_month', (r) => ({ ...r, thieu_ghi: P.ghi, bank_ca: P.bank })),
    app_fin_thieu_ghi({ p_ca, p_kind, p_reason }) { P.log.push(['app_fin_thieu_ghi', p_kind, p_ca.length]); const k = (x) => x.date + x.shift; const s = p_ca.map(k);
      if (p_kind === 'bo') { P.thieu.push(...P.ghi.filter((x) => s.includes(k(x)))); P.ghi = P.ghi.filter((x) => !s.includes(k(x))); } else { if (p_kind === 'ly_do') ly(p_reason); P.ghi.push(...p_ca.map((x) => ({ ...x, kind: p_kind, reason: p_reason, by: 'Người thử', at: now() }))); P.thieu = P.thieu.filter((x) => !s.includes(k(x))); } return p_ca.length; },
    app_cn_book: boc('app_cn_book', (r) => ({ ...r, rows: r.rows.map((x) => ({ ...x, can_fix: x.by_ql && !x.closed, can_tl: !x.closed && x.grp === 'khach' && !!x.report_id, tl: P.tl[x.id] || null })) })),
    // tệp 311 (Mở ca đợt 2): ca đang chịu theo lần tích "Khách còn ngồi" lúc mở ca; đề nghị Quán chịu (P.qc[debt] = đề nghị đang chờ, P.qctc[debt] = lời từ chối)
    app_cn_mo_info({ p_branch }) { const L = ['Sáng', 'Chiều', 'Tối'], ord = (r) => r.work_date + L.indexOf(r.shift), nhan = (id) => (T.ca_no_nhan || []).filter((n) => n.debt_id === id).sort((x, y) => ord(rep(x.report_id)).localeCompare(ord(rep(y.report_id))));
      const lb = (id) => { const r = rep(id); return r ? `Ca ${r.shift} ${r.work_date.slice(8, 10)}/${r.work_date.slice(5, 7)}` : 'Quản lý ghi ngoài ca'; };
      return { chu: me.role === 'chu', ds: (T.shift_debts || []).filter((d) => d.branch_id === p_branch && !d.closed_at && (d.grp || 'khach') === 'khach').map((d) => { const N = nhan(d.id), c = moChiu(d);
        return { id: d.id, chiu: lb(c), chiu_khac: c !== d.report_id, nhan: N.map((n) => ({ ca: lb(n.report_id), kind: n.kind })), khong: N.length ? N[N.length - 1].kind === 'khong' : false,
          qc: P.qc[d.id] ? { ...P.qc[d.id], mine: P.qc[d.id].acc === me.account_id } : null, tu_choi: P.qctc[d.id] || null, can_dn: ql() && me.role !== 'chu' }; }) }; },
    app_cn_qc_de_nghi({ p_debt, p_category, p_reason }) { if (me.role === 'chu') throw new Error('Chủ bấm Quán chịu thẳng, không cần đề nghị.'); if (!ql()) throw new Error('Không có quyền.'); ly(p_reason); if (!p_category) throw new Error('Chọn hạng mục chi cho khoản quán chịu.');
      if (P.qc[p_debt]) throw new Error('Khoản này đã có đề nghị Quán chịu đang chờ Chủ duyệt.'); P.log.push(['app_cn_qc_de_nghi', p_debt, p_category, p_reason]);
      P.qc[p_debt] = { by: 'Quản lý thử', acc: me.account_id, reason: p_reason, category_id: p_category, category: (T.fin_categories || []).find((c) => c.id === p_category)?.name || '', at: now() }; delete P.qctc[p_debt]; },
    app_cn_qc_rut({ p_debt }) { const q = P.qc[p_debt]; if (!q) throw new Error('Không còn đề nghị nào đang chờ — tải lại trang.'); if (q.acc !== me.account_id) throw new Error('Chỉ người đề nghị rút được đề nghị này.'); P.log.push(['app_cn_qc_rut', p_debt]); delete P.qc[p_debt]; },
    app_cn_qc_tu_choi({ p_debt, p_note }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ từ chối được.'); if (!(p_note || '').trim()) throw new Error('Ghi lời nhắn cho quản lý (vì sao từ chối).'); P.log.push(['app_cn_qc_tu_choi', p_debt, p_note]); delete P.qc[p_debt]; P.qctc[p_debt] = { note: p_note, at: now() }; },
    app_cn_qc_duyet({ p_debt, p_category }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ duyệt Quán chịu được.'); if (!P.qc[p_debt]) throw new Error('Không còn đề nghị nào đang chờ — tải lại trang.'); P.log.push(['app_cn_qc_duyet', p_debt, p_category]); delete P.qc[p_debt];
      Object.assign(debt(p_debt), { closed_at: now(), collect_kind: 'quan_chiu', close_note: 'Không trả, quán chịu' }); return 1; },
    app_cn_tl_xem({ p_debt }) { if (!ql()) throw new Error('Không có quyền.'); const d = debt(p_debt); const r = rep(moChiu(d)); return { id: d.id, amount: d.amount, shift: r.shift, date: r.work_date, people: [{ id: 901, name: 'Người thử A', role: 'Pha chế', rank: 'Cấp 1', chot: true }, { id: 902, name: 'Người thử B', role: 'Phục vụ', rank: 'Cấp 1', chot: false }] }; },
    app_cn_tl({ p_debt, p_people, p_reason }) { const d = debt(p_debt); if (P.qc[p_debt]) throw new Error('Khoản nợ này đang chờ Chủ duyệt Quán chịu — người đề nghị rút đề nghị, hoặc Chủ bấm Duyệt / Từ chối trước.'); ly(p_reason); if (p_people.reduce((t, x) => t + x.amount, 0) !== d.amount) throw new Error('Tổng trừ lương phải bằng đúng số nợ còn lại.'); P.log.push(['app_cn_tl', p_people.length]); Object.assign(d, { closed_at: now(), collect_kind: 'tru_luong', close_note: 'Không trả, đã trừ lương ca' }); P.tl[d.id] = p_people.map((x) => ({ name: x.employee_id === 901 ? 'Người thử A' : 'Người thử B', ...x })); },
    app_cn_tl_huy({ p_debt, p_reason }) { ly(p_reason); P.log.push(['app_cn_tl_huy']); Object.assign(debt(p_debt), { closed_at: null, collect_kind: null, close_note: null }); delete P.tl[p_debt]; },
    app_cn_debt_fix({ p_id, p_amount, p_reason }) { ly(p_reason); P.log.push(['app_cn_debt_fix', p_amount]); if (p_amount == null) T.shift_debts = T.shift_debts.filter((d) => d.id !== p_id); else debt(p_id).amount = p_amount; },
    app_ca_bank_outs: ((cu) => (a) => { if (P.outs) return { can: admin() || !!me.perms?.ke_toan, can_xoa: ql() || !!me.perms?.ke_toan, locked: true, ck_left: 0, bank_ok: true, accounts: [], categories: [], rows: P.outs.filter((o) => o.report_id === a.p_id) }; return { ...cu.call(CA, a), can_xoa: ql() || !!me.perms?.ke_toan }; })(CA.app_ca_bank_outs),
    app_ca_bank_out_delete: ((cu) => (a) => { if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do xoá phiếu chi.'); P.log.push(['app_ca_bank_out_delete', a.p_reason]); if (P.outs) { P.outs = P.outs.filter((o) => o.id !== a.p_out); return null; } return cu.call(CA, a); })(CA.app_ca_bank_out_delete),
    app_stc_month: boc('app_stc_month', (r) => { const d = { ...r, ...(P.stc || {}) }; if (P.bankItem) d.items = d.items.map((x) => (x.id === P.bankItem ? { ...x, can_edit: false, meta: 'Phiếu chi chuyển khoản · ca Sáng 16/11' } : x)); if (P.khoItem) d.items = d.items.map((x) => (x.id === P.khoItem ? { ...x, can_edit: false, src: 'kho' } : x)); if (P.khoDa) { d.kho_ca = P.khoDa; d.items = d.items.map((x) => (P.khoDa.includes(x.id) ? { ...x, cat: null, no_cost: true, checked: true } : x)); } return d; }),
    app_kho_quy({ p_month }) { const m = p_month || today().slice(0, 7); const r = ro(); if (!r) throw new Error('Bạn không có quyền xem Quỹ kho.');   // tệp 294: quản lý cơ sở không xem
      const no = K.no.map((x) => ({ ...x, con: x.tong - x.da - x.cho })).filter((x) => x.tong - x.da);
      const xnOf = (nguon, x) => (x.xn ? 'da' : 'cho');
      const j = (k) => ({ ...k, nguon: 'kho', ref_id: k.id, ten: TEN[k.loai], ngay: k.nhan_ngay || k.ngay, quy: k.huy_at || k.trang_thai === 'cho_nhan' ? 0 : ['muon_ck', 'tra_kho', 'thu_khac'].includes(k.loai) ? 1 : ['chi', 'chi_khac', 'tra_lhp'].includes(k.loai) ? -1 : 0,
        no: k.huy_at ? 0 : ['muon_ck', 'muon_tra_ho'].includes(k.loai) ? 1 : ['bu_tru', 'tra_lhp'].includes(k.loai) ? -1 : 0, xn: k.loai === 'chi' && !k.huy_at ? xnOf('kho', k) : null,
        can_huy: !k.huy_at && (r === 'chu' || (r === 'kt' && k.loai !== 'tra_kho')) });
      const so = [...K.gd.filter((k) => (k.nhan_ngay || k.ngay).startsWith(m)).map((k) => [k.nhan_ngay || k.ngay, 1, k.id, j(k)]),
        ...(K.debts || []).filter((x) => x.ngay.startsWith(m)).map((x) => [x.ngay, 2, x.id, { id: null, nguon: 'debt', ref_id: x.id, loai: 'tra_ho', ten: 'LHP trả hộ', ngay: x.ngay, so_tien: x.so_tien, noi_dung: x.noi_dung, hinh_thuc: x.hinh_thuc, report_id: x.report_id, shift: x.shift, quy: 0, no: 1, xn: xnOf('debt', x), can_huy: false }]),
        ...(K.tra || []).filter((x) => x.ngay.startsWith(m)).map((x) => [x.ngay, 3, x.debt_id, { id: null, nguon: 'tra', ref_id: x.debt_id, loai: 'tra_lhp', ten: 'Kho trả lại LHP', ngay: x.ngay, so_tien: x.so_tien, noi_dung: 'Thu nợ ở Công nợ · ' + (x.noi_dung || ''), hinh_thuc: x.kind, quy: -1, no: -1, can_huy: false }])]
        .sort((a, b) => (a[0] !== b[0] ? (a[0] < b[0] ? 1 : -1) : a[1] - b[1] || b[2] - a[2])).map((x) => x[3]);
      return { role: r, start: K.start, month: m, today: today(), lhp: { id: 1, code: 'LHP' }, no, no_quan: [], ton: ton(), no_lhp: noLhp(), bu_max: Math.max(0, noLhp()), dau: K.dau.length ? K.dau : null,
        cho_xn: choXn(), cho_nhan: K.gd.filter((k) => k.trang_thai === 'cho_nhan' && !k.huy_at), so }; },
    app_kho_xac_nhan({ p_nguon, p_id, p_bo }) { if (!['chu', 'kt'].includes(ro())) throw new Error('Chỉ Chủ hoặc Kế toán làm được việc này.'); P.log.push(['app_kho_xac_nhan', p_nguon, p_id, !!p_bo]);
      const x = p_nguon === 'debt' ? (K.debts || []).find((y) => y.id === p_id) : K.gd.find((y) => y.id === p_id); if (!x) throw new Error('Không tìm thấy khoản cần xác nhận — tải lại trang.'); x.xn = !p_bo; },
    app_kho_dau({ p_ngay, p_so, p_ly_do }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ.'); if (K.start) ly(p_ly_do); K.start = p_ngay; K.dau.unshift({ ngay: p_ngay, so_du: p_so, ly_do: p_ly_do, by: 'Chủ', at: now() }); },
    app_kho_ghi(a) { trung(a); if (!['chu', 'kt'].includes(ro())) throw new Error('Chỉ Chủ hoặc Kế toán làm được việc này.'); const p = a.p; P.log.push(['app_kho_ghi', p.loai]);
      if (!['chi', 'muon_ck', 'chi_khac', 'thu_khac'].includes(p.loai)) throw new Error('Loại giao dịch không hợp lệ.'); if (p.loai !== 'muon_ck' && !(p.noi_dung || '').trim()) throw new Error('Ghi nội dung.');
      if (['chi', 'chi_khac'].includes(p.loai) && p.so_tien > ton()) throw new Error('Tài khoản kho không đủ.'); return them({ loai: p.loai, ngay: p.ngay, so_tien: p.so_tien, noi_dung: p.noi_dung, hinh_thuc: p.hinh_thuc }); },
    app_kho_tra_thang({ p_ngay }) { if (!ro()) throw new Error('Bạn không có quyền xem Quỹ kho.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(p_ngay || '')) return null;   // tệp 321: tháng của ngày trả đã có lần trả kho chưa (để báo trước)
      const cu = K.gd.filter((k) => k.loai === 'tra_kho' && !k.huy_at && String(k.ngay).slice(0, 7) === p_ngay.slice(0, 7)).map((k) => k.ngay).sort()[0]; return cu || null; },
    app_kho_tra(a) {   // tệp 292 (anh Tiến 08/12): trả đúng các phiếu Chủ đã tích — không có ô số tiền, máy chủ kiểm lại tổng
      if (me.role !== 'chu') throw new Error('Chỉ Chủ ghi trả kho.'); trung(a); const p = a.p || {}; const ids = [...new Set(p.ids || [])]; if (!ids.length) throw new Error('Tích ít nhất một phiếu.');
      const tt = T.__tt; let tot = 0; const g = new Map(); const q = new Map();
      for (const id of ids) { const i = T.delivery_invoices.find((x) => x.id === id); if (!i) throw new Error('Không tìm thấy phiếu.');
        if (tt.ttTra(id)) throw new Error(`Phiếu ${i.doc_no} đã nằm trong lần trả kho khác.`); if (!T.hh_ticks.some((t) => t.invoice_id === id)) throw new Error(`Phiếu ${i.doc_no} chưa tích.`);
        const l = tt.ttLy(i); if (l) throw new Error(`Phiếu ${i.doc_no} chưa đủ bước: ${l}.`); const n = Number(i.total || 0); tot += n;
        const code = (T.branches.find((b) => b.id === i.branch_id) || {}).code; const k = i.branch_id + '|' + String(i.work_date).slice(0, 7);
        const o = g.get(k) || { branch_id: i.branch_id, month: String(i.work_date).slice(0, 7), amount: 0, code }; o.amount += n; g.set(k, o); q.set(code, (q.get(code) || 0) + n); }
      if (Number(p.tong) !== tot) throw new Error('Số vừa thay đổi — tải lại trang.');
      const d = p.ngay || today(); const cu = K.gd.filter((k) => k.loai === 'tra_kho' && !k.huy_at && String(k.ngay).slice(0, 7) === d.slice(0, 7)).sort((a, b) => (a.ngay < b.ngay ? -1 : 1))[0];   // tệp 319: mỗi tháng một lần trả
      if (cu) throw new Error(`Tháng ${d.slice(5, 7)}/${d.slice(0, 4)} đã có một lần trả kho (ngày ${cu.ngay.slice(8, 10)}/${cu.ngay.slice(5, 7)}) — mỗi tháng trả một lần. Muốn trả lại thì Chủ huỷ lần trả cũ ở Quỹ kho rồi tích gộp các phiếu.`);
      P.log.push(['app_kho_tra', ids.length]);
      const quan = [...q].map(([c, n]) => `${c} ${n.toLocaleString('vi-VN')}`).join(' · ');
      const id = them({ loai: 'tra_kho', trang_thai: 'cho_nhan', ngay: p.ngay, so_tien: tot, noi_dung: [String(p.noi_dung || '').trim(), `lấy từ tiền đã thu về của quán: ${quan}`].filter(Boolean).join(' — '), hinh_thuc: p.hinh_thuc, rows: [...g.values()] });
      ids.forEach((iid) => T.kho_quy_phieu.push({ kho_id: id, invoice_id: iid, amount: Number(T.delivery_invoices.find((x) => x.id === iid).total || 0) })); return id; },
    app_kho_nhan({ p_id }) { if (!['kt', 'chu'].includes(ro())) throw new Error('Chỉ Kế toán.'); P.log.push(['app_kho_nhan']); const k = K.gd.find((x) => x.id === p_id); k.trang_thai = 'xong'; k.nhan_ngay = today(); k.nhan = ro() === 'chu' ? 'Chủ thử' : 'Kế toán thử'; k.nhan_vai = ro(); k.rows.forEach((x) => { const n = K.no.find((y) => y.branch_id === x.branch_id && y.month === x.month); if (n) n.da += x.amount; }); },
    app_kho_bu_tru({ p }) {   // tệp 292: bù trừ đúng các phiếu LHP Chủ đã tích, không vượt số kho đang nợ LHP
      if (!['chu', 'kt'].includes(ro())) throw new Error('Chỉ Chủ hoặc Kế toán bù trừ.'); const ids = [...new Set(p.ids || [])]; if (!ids.length) throw new Error('Tích ít nhất một phiếu.');
      const tt = T.__tt; let tot = 0;
      for (const id of ids) { const i = T.delivery_invoices.find((x) => x.id === id); if (!i) throw new Error('Không tìm thấy phiếu.'); if (i.branch_id !== 1) throw new Error('Bù trừ chỉ dùng cho phiếu của LHP.');
        if (tt.ttTra(id)) throw new Error(`Phiếu ${i.doc_no} đã nằm trong lần trả kho khác.`); if (!T.hh_ticks.some((t) => t.invoice_id === id)) throw new Error(`Phiếu ${i.doc_no} chưa tích.`); tot += Number(i.total || 0); }
      if (Number(p.tong) !== tot) throw new Error('Số vừa thay đổi — tải lại trang.'); if (tot > Math.max(0, noLhp())) throw new Error(`Bù trừ nhiều nhất ${Math.max(0, noLhp()).toLocaleString('vi-VN')}.`);
      P.log.push(['app_kho_bu_tru']); const id = them({ loai: 'bu_tru', ngay: p.ngay || today(), so_tien: tot, noi_dung: p.noi_dung || '' });
      ids.forEach((iid) => T.kho_quy_phieu.push({ kho_id: id, invoice_id: iid, amount: Number(T.delivery_invoices.find((x) => x.id === iid).total || 0) })); return id; },
    app_kho_huy({ p_id, p_reason }) { ly(p_reason); P.log.push(['app_kho_huy']); Object.assign(K.gd.find((k) => k.id === p_id), { huy_at: now(), huy: 'Người thử', huy_ly_do: p_reason }); },
    app_tc_check: ((cu) => (a) => { const k = `m:${a.p_report}:${a.p_mkey}`; if ((P.khoDa || []).includes(k)) { if (P.daTra) throw new Error('Kho đã trả 40.000đ — huỷ lần trả / bù trừ trước rồi mới sửa / xoá khoản cho kho mượn này.'); P.khoDa = null; P.log.push(['app_tc_check']); return null; } return cu ? cu.call(CA, a) : null; })(CA.app_tc_check),
    app_cn_debt_save: chan('app_cn_debt_save'), app_fin_entry_save: chan('app_fin_entry_save'),
  };
  return Object.fromEntries(Object.entries(O).filter(([, v]) => v));
}
