// GIẢ LẬP tệp 242 (chốt tháng phần 5): Quỹ kho, khách không trả → trừ lương, sửa / xoá nợ ghi nhầm, ca thiếu phiếu, hỏi lại phiếu giống. Dữ liệu mẫu do bài thử gán vào window.__P5.
export function makeP5(T, me, CA) {
  const P = window.__P5 = { thieu: [], ghi: [], du: [], bank: {}, tl: {}, kho: { start: null, dau: [], gd: [], no: [] }, trung: false, log: [] };
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const now = () => today() + ' 10:00:00';
  const admin = () => ['chu', 'ql_tong'].includes(me.role); const ql = () => admin() || me.role === 'ql';
  const ro = () => (me.role === 'chu' ? 'chu' : me.role === 'ql_tong' ? 'qlt' : me.perms?.ke_toan ? 'kt' : null);
  const ly = (s) => { if (!(s || '').trim()) throw new Error('Ghi lý do.'); };
  const trung = (a) => { if (P.trung && !(a?.p?.xac_nhan || a?.p_xac_nhan)) { const e = new Error('Vừa có phiếu giống lúc 10:05, vẫn ghi?'); e.hint = 'trung_phieu'; throw e; } };
  const debt = (id) => (T.shift_debts || []).find((d) => d.id === id); const rep = (id) => T.shift_reports.find((r) => r.id === id);
  const K = P.kho; const ton = () => (K.dau[0]?.so_du || 0) + K.gd.filter((k) => !k.huy_at && k.trang_thai === 'xong').reduce((t, k) => t + (['muon_ck', 'tra_kho'].includes(k.loai) ? k.so_tien : ['chi', 'tra_lhp'].includes(k.loai) ? -k.so_tien : 0), 0);
  const noLhp = () => K.gd.filter((k) => !k.huy_at).reduce((t, k) => t + (['muon_ck', 'muon_tra_ho'].includes(k.loai) ? k.so_tien : ['tra_lhp', 'bu_tru'].includes(k.loai) ? -k.so_tien : 0), 0);
  const TEN = { muon_ck: 'Cho kho tổng mượn (chuyển vào tài khoản kho)', muon_tra_ho: 'Cho kho tổng mượn (trả hộ nhà cung cấp)', tra_lhp: 'Kho tổng trả tiền mượn', chi: 'Kho tổng chi', tra_kho: 'Quán trả kho tổng', bu_tru: 'Bù trừ nợ kho' };
  const them = (k) => { const id = K.gd.length + 1; K.gd.push({ id, trang_thai: 'xong', rows: [], by: 'Người thử', hinh_thuc: 'chuyen_khoan', noi_dung: '', ...k }); return id; };
  const boc = (ten, fn) => { const cu = CA[ten]; return cu ? (a) => fn(cu.call(CA, a), a) : undefined; };
  const chan = (ten) => { const cu = CA[ten]; return cu ? (a) => { trung(a); P.log.push([ten, a]); return cu.call(CA, a); } : undefined; };
  const O = {
    app_fin_missing: boc('app_fin_missing', (r, a) => ({ ...r, no_khach: (T.shift_debts || []).filter((d) => d.branch_id === a.p_branch && !d.closed_at && (d.grp || 'khach') === 'khach' && P.no_khach).map((d) => ({ id: d.id, name: d.table_name, amount: d.amount, date: a.p_month + '-10', shift: 'Sáng' })), thieu_phieu: P.thieu, thieu_ghi: P.ghi, ca_du: P.du })),
    app_fin_month: boc('app_fin_month', (r) => ({ ...r, thieu_ghi: P.ghi, bank_ca: P.bank })),
    app_fin_thieu_ghi({ p_ca, p_kind, p_reason }) { P.log.push(['app_fin_thieu_ghi', p_kind, p_ca.length]); const k = (x) => x.date + x.shift; const s = p_ca.map(k);
      if (p_kind === 'bo') { P.thieu.push(...P.ghi.filter((x) => s.includes(k(x)))); P.ghi = P.ghi.filter((x) => !s.includes(k(x))); } else { if (p_kind === 'ly_do') ly(p_reason); P.ghi.push(...p_ca.map((x) => ({ ...x, kind: p_kind, reason: p_reason, by: 'Người thử', at: now() }))); P.thieu = P.thieu.filter((x) => !s.includes(k(x))); } return p_ca.length; },
    app_cn_book: boc('app_cn_book', (r) => ({ ...r, rows: r.rows.map((x) => ({ ...x, can_fix: x.by_ql && !x.closed, can_tl: !x.closed && x.grp === 'khach' && !!x.report_id, tl: P.tl[x.id] || null })) })),
    app_cn_tl_xem({ p_debt }) { if (!ql()) throw new Error('Không có quyền.'); const d = debt(p_debt); const r = rep(d.report_id); return { id: d.id, amount: d.amount, shift: r.shift, date: r.work_date, people: [{ id: 901, name: 'Người thử A', role: 'Pha chế', rank: 'Cấp 1', chot: true }, { id: 902, name: 'Người thử B', role: 'Phục vụ', rank: 'Cấp 1', chot: false }] }; },
    app_cn_tl({ p_debt, p_people, p_reason }) { const d = debt(p_debt); ly(p_reason); if (p_people.reduce((t, x) => t + x.amount, 0) !== d.amount) throw new Error('Tổng trừ lương phải bằng đúng số nợ còn lại.'); P.log.push(['app_cn_tl', p_people.length]); Object.assign(d, { closed_at: now(), collect_kind: 'tru_luong', close_note: 'Không trả, đã trừ lương ca' }); P.tl[d.id] = p_people.map((x) => ({ name: x.employee_id === 901 ? 'Người thử A' : 'Người thử B', ...x })); },
    app_cn_tl_huy({ p_debt, p_reason }) { ly(p_reason); P.log.push(['app_cn_tl_huy']); Object.assign(debt(p_debt), { closed_at: null, collect_kind: null, close_note: null }); delete P.tl[p_debt]; },
    app_cn_debt_fix({ p_id, p_amount, p_reason }) { ly(p_reason); P.log.push(['app_cn_debt_fix', p_amount]); if (p_amount == null) T.shift_debts = T.shift_debts.filter((d) => d.id !== p_id); else debt(p_id).amount = p_amount; },
    app_ca_bank_outs: boc('app_ca_bank_outs', (r) => ({ ...r, can_xoa: ql() || !!me.perms?.ke_toan })),
    app_ca_bank_out_delete: (() => { const cu = CA.app_ca_bank_out_delete; return (a) => { if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do xoá phiếu chi.'); P.log.push(['app_ca_bank_out_delete']); return cu.call(CA, a); }; })(),
    app_kho_quy({ p_month }) { const m = p_month || today().slice(0, 7); const r = ro(); if (!r && me.role !== 'ql') throw new Error('Bạn không có quyền xem Quỹ kho.'); const no = K.no.map((x) => ({ ...x, con: x.tong - x.da })).filter((x) => x.con);
      if (!r) return { role: 'ql', start: K.start, month: m, today: today(), lhp: { id: 1, code: 'LHP' }, no: no.filter((x) => x.branch_id === 1) };
      const j = (k) => ({ ...k, ten: TEN[k.loai], quy: k.huy_at || k.trang_thai !== 'xong' ? 0 : ['muon_ck', 'tra_kho'].includes(k.loai) ? k.so_tien : ['chi', 'tra_lhp'].includes(k.loai) ? -k.so_tien : 0, can_huy: !k.huy_at && (r === 'chu' || (r === 'kt' && k.loai !== 'tra_kho') || (r === 'qlt' && !['tra_kho', 'bu_tru'].includes(k.loai))) });
      return { role: r, start: K.start, month: m, today: today(), lhp: { id: 1, code: 'LHP' }, no, ton: ton(), no_lhp: noLhp(), bu_max: Math.max(0, Math.min(noLhp(), no.filter((x) => x.branch_id === 1 && x.chot).reduce((t, x) => t + x.con, 0))), dau: K.dau.length ? K.dau : null, cho: K.gd.filter((k) => k.trang_thai === 'cho_nhan' && !k.huy_at), so: K.gd.filter((k) => k.ngay.startsWith(m)).map(j).reverse() }; },
    app_kho_dau({ p_ngay, p_so, p_ly_do }) { if (me.role !== 'chu') throw new Error('Chỉ Chủ.'); if (K.start) ly(p_ly_do); K.start = p_ngay; K.dau.unshift({ ngay: p_ngay, so_du: p_so, ly_do: p_ly_do, by: 'Chủ', at: now() }); },
    app_kho_ghi(a) { trung(a); P.log.push(['app_kho_ghi', a.p.loai]); if (a.p.loai === 'chi' && a.p.so_tien > ton()) throw new Error('Quỹ kho không đủ.'); return them({ loai: a.p.loai, ngay: a.p.ngay, so_tien: a.p.so_tien, noi_dung: a.p.noi_dung, hinh_thuc: a.p.hinh_thuc }); },
    app_kho_tra(a) { P.log.push(['app_kho_tra', a.p.rows.length]); return them({ loai: 'tra_kho', trang_thai: 'cho_nhan', ngay: a.p.ngay, so_tien: a.p.rows.reduce((t, x) => t + x.amount, 0), noi_dung: a.p.noi_dung, hinh_thuc: a.p.hinh_thuc, rows: a.p.rows.map((x) => ({ ...x, code: K.no.find((n) => n.branch_id === x.branch_id).code })) }); },
    app_kho_nhan({ p_id }) { if (ro() !== 'kt') throw new Error('Chỉ Kế toán.'); P.log.push(['app_kho_nhan']); const k = K.gd.find((x) => x.id === p_id); k.trang_thai = 'xong'; k.nhan = 'Kế toán thử'; k.rows.forEach((x) => { K.no.find((n) => n.branch_id === x.branch_id && n.month === x.month).da += x.amount; }); },
    app_kho_bu_tru({ p }) { P.log.push(['app_kho_bu_tru']); K.no.find((n) => n.branch_id === 1).da += p.so_tien; return them({ loai: 'bu_tru', ngay: today(), so_tien: p.so_tien }); },
    app_kho_huy({ p_id, p_reason }) { ly(p_reason); P.log.push(['app_kho_huy']); Object.assign(K.gd.find((k) => k.id === p_id), { huy_at: now(), huy: 'Người thử', huy_ly_do: p_reason }); },
    app_kho_ca_muon(a) { P.log.push(['app_kho_ca_muon', a.p_mkey]); },
    app_cn_debt_save: chan('app_cn_debt_save'), app_fin_entry_save: chan('app_fin_entry_save'),
  };
  return Object.fromEntries(Object.entries(O).filter(([, v]) => v));
}
