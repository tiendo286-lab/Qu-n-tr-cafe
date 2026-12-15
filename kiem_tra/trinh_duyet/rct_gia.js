// GIẢ LẬP tệp 267–269 (Chốt tháng: ① rút tiền cuối tháng · ② phép tính · ③ hạng mục) + 273–274 (nhiều phiếu rút / tháng, Chốt tiền của quản lý).
// Dữ liệu mẫu do bài thử gán vào window.__RCT. Phiếu rút: R.slips.tm / R.slips.ck là MẢNG. Chốt tiền: R.chot[<quán><tháng>]; điều kiện: R.dk (mặc định đạt hết).
// Lệch quỹ cuối tháng chỉ chốt khi đã Chốt tiền; tháng ≤ 11/2026 có phiếu là có lệch (như máy chủ tệp 274). R.epTien: Chủ chốt tháng không cần Chốt tiền (bài cũ).
import { phepTinh } from '../js/chot_thang_tinh.js';
export function makeRct(T, me, CA) {
  const R = window.__RCT = { slips: { tm: [], ck: [] }, chot: {}, dk: null, tienLog: [], kho: [], kho_ok: null, ext: [], dups: [], bank_real: null, xu_ly: {}, log: [],
    managers: [{ employee_id: 901, name: 'Quản lý thử A', cua_quan: true }, { employee_id: 902, name: 'Quản lý thử B', cua_quan: false }] };
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const now = () => today() + ' 10:00:00';
  const chu = () => me.role === 'chu'; const ten = () => `${me.code} – ${me.name}`;
  const cuoi = (m) => { const [y, mo] = m.split('-').map(Number); return `${m}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0')}`; };
  const het = (m) => m < today().slice(0, 7);
  const khoa = (b, m) => (T.fin_month_closes || []).some((c) => c.branch_id === b && c.month === m);
  const khoTong = () => R.kho.reduce((s, x) => s + x.total, 0);
  const extOf = (b, m) => [...R.ext, ...(T.ext_entries || []).filter((e) => e.alloc_mode === 'mot' && Number(e.alloc_branch) === Number(b) && String(e.entry_date).startsWith(m))
    .map((e) => ({ entry_id: e.id, date: e.entry_date, kind: e.kind, category_id: e.category_id ? Number(e.category_id) : null, note: e.note, total: e.amount, amount: e.amount, mode: 'mot' }))];
  const stc = (b, m) => { try { return CA.app_stc_month({ p_branch: b, p_month: m }); } catch (e) { return null; } };
  const soSach = (b, m) => { const s = stc(b, m); if (!s) return { tm: 0, ck: 0 }; const p = phepTinh(s, null); return { tm: p.phai.tm - p.giua.tm, ck: p.phai.ck - p.giua.ck }; };
  const tienCan = (b) => ['chu', 'ql_tong'].includes(me.role) || (me.role === 'ql' && (T.fin_branch_managers || []).some((x) => x.account_id === me.account_id && Number(x.branch_id) === Number(b)));
  const chotOf = (b, m) => R.chot[b + m] || null;
  const rut = (b, m) => { const bk = soSach(b, m); const coDinh = m <= '2026-11' || !!chotOf(b, m);
    const mot = (k) => { const sl = R.slips[k]; const tong = sl.reduce((s, x) => s + x.amount, 0);
      return { book: bk[k], actual: sl.length ? tong : null, gap: coDinh && (sl.length || chotOf(b, m)) ? bk[k] - tong : null, gap_tam: bk[k] - tong, slips: sl.map((x) => ({ ...x })), slip: sl[0] ? { ...sl[0] } : null }; };
    return { tm: mot('tm'), ck: mot('ck'), ready: het(m), date: cuoi(m), bank_real: R.bank_real, dups: R.dups, managers: R.managers, can_close: chu(), tien_can: tienCan(b), chot: chotOf(b, m), xu_ly: khoa(b, m) ? R.xu_ly[b + m] || [] : [] }; };
  const dkOf = (b, m) => R.dk || { ok: het(m), items: [{ k: 'phieu', ten: 'Phiếu chốt ca', ok: true, n: 0, text: 'Mọi ca của tháng đã có phiếu chốt ca và đã gửi', list: [] }, { k: 'ca', ten: 'Đối soát ca', ok: true, n: 0, text: 'Mọi ca đã gửi đều Hoàn thành đối soát', list: [] },
    { k: 'no_khach', ten: 'Nợ khách', ok: true, n: 0, text: 'Không còn nợ khách của tháng chưa xử lý', list: [] }, { k: 'xep', ten: 'Xếp hạng mục', ok: true, n: 0, text: 'Mọi khoản thu chi đã xếp hạng mục', list: [] },
    { k: 'ngan_hang', ten: 'Tài khoản khớp ngân hàng', ok: true, n: 0, text: 'Tài khoản khớp số dư ngân hàng mọi ngày kế toán đã nhập', list: [] },
    { k: 'lech', ten: 'Chênh lệch ca', ok: true, n: 0, text: 'Không còn chênh lệch ca chờ xử lý' }, { k: 'het', ten: 'Hết tháng', ok: het(m), n: het(m) ? 0 : 1, text: het(m) ? 'Tháng đã kết thúc' : 'Hết tháng mới Chốt tiền được' }] };
  const khoaQL = (b, m) => !chu() && !!chotOf(b, m);
  R.giao = (b) => { T.fin_branch_managers = (T.fin_branch_managers || []).filter((m) => m.account_id !== me.account_id).concat([{ account_id: me.account_id, branch_id: b }]); };   // bài thử: giao cơ sở cho quản lý đang đăng nhập
  const boc = (t, fn) => { const cu = CA[t]; return cu ? (a) => fn(cu.call(CA, a), a) : undefined; };
  const O = {
    app_fin_month: boc('app_fin_month', (r, a) => {   // thêm nhóm "Nguyên liệu kho tổng" + cộng phiếu xuất kho và khoản anh trả ngoài vào tổng, như máy chủ
      const cats = r.categories.some((c) => /kho tổng/i.test(c.name)) ? r.categories : [...r.categories, { id: 99, kind: 'chi', name: 'Nguyên liệu kho tổng', sort_order: 0, active: 1, type_id: 2 }];
      const kid = cats.find((c) => /kho tổng/i.test(c.name)).id; const by = r.by_cat.map((x) => ({ ...x }));
      const cong = (kind, cid, v) => { if (!v) return; const x = by.find((y) => y.kind === kind && (y.category_id ?? null) === (cid ?? null)); if (x) x.amount += v; else by.push({ kind, category_id: cid ?? null, name: cats.find((c) => c.id === cid)?.name || 'Chưa phân nhóm', amount: v }); };
      const EX = extOf(a.p_branch, a.p_month); cong('chi', kid, khoTong()); EX.forEach((e) => cong(e.kind, e.category_id, e.amount));
      const ec = EX.filter((e) => e.kind === 'chi').reduce((s, e) => s + e.amount, 0) + khoTong(); const et = EX.filter((e) => e.kind === 'thu').reduce((s, e) => s + e.amount, 0);
      return { ...r, categories: cats, by_cat: by, totals: { ...r.totals, chi_kho: khoTong(), chi: r.totals.chi + ec, thu: r.totals.thu + et, profit: r.totals.profit - ec + et },
        rut: rut(a.p_branch, a.p_month), kho: R.kho, ext: EX, kho_ok: R.kho_ok ? { ...R.kho_ok, khop: R.kho_ok.total === khoTong() } : null,
        ...(R.fin281 ? { entries: [...(r.entries || []), ...R.fin281.entries], bank_ca: { ...(r.bank_ca || {}), ...R.fin281.bank_ca } } : {}) }; }),   // tệp 281: khoản ngoài ca + phiếu chi CK cũ mẫu
    app_stc_month: boc('app_stc_month', (r) => { if (!r) return r; let o = (R.caCho || []).length ? { ...r, ca_cho: [...(r.ca_cho || []), ...R.caCho] } : r;   // tệp 279: bài thử đặt ca chờ đối soát
      if (R.stc281) o = { ...o, items: [...(o.items || []), ...R.stc281.items], cas: R.stc281.cas || o.cas, open_debts: R.stc281.open_debts || o.open_debts };   // tệp 281: dòng nợ / thu nợ / luân chuyển mẫu
      return o; }),
    // tệp 281: hàm bọc chung sửa thẳng ca đã Hoàn thành ở Chốt tháng — cùng cửa quyền / Chốt tiền / ca chờ / lý do như app_fin_ca_move_save; số ca không đổi (lech giữ)
    app_fin_ca_sua({ p_report, p_op, p, p_reason, p_xem }) {
      const r = T.shift_reports.find((x) => x.id === Number(p_report)) || (R.ca281 || []).find((x) => x.id === Number(p_report)); if (!r) throw new Error('Không tìm thấy phiếu ca.');
      const m = r.work_date.slice(0, 7); const th = `${m.slice(5)}/${m.slice(0, 4)}`;
      if (!chu() && !tienCan(r.branch_id)) throw new Error('Bạn không được sửa thu chi của cơ sở này.');
      if (khoa(r.branch_id, m)) throw new Error(`Tháng ${th} của cơ sở này đã CHỐT — Chủ mở lại chốt tháng (ghi lý do) rồi mới sửa.`);
      if (!chu() && chotOf(r.branch_id, m)) throw new Error(`Tháng ${th} đã Chốt tiền — Mở lại Chốt tiền trước (nút "Mở lại Chốt tiền" ở Chốt tháng, ghi lý do) rồi mới sửa.`);
      if ((R.caCho || []).includes(r.id)) throw new Error(`Ca ${r.shift} chưa Hoàn thành đối soát — sửa ở trang đối soát của ca.`);
      if (!p_xem && !(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');
      const them = (p_op === 'move' && !p.mkey) || ['no_them', 'thu_no', 'lc_them'].includes(p_op);   // tệp 282 (L15)
      if (R.b282 && them && !p_xem && R.trung282 && !p.xac_nhan) { R.log.push(['hoi_trung', 'app_fin_ca_sua', p_op]); throw Object.assign(new Error('Ngày 20/11 đã có khoản giống — cùng số tiền. Nếu là khoản KHÁC thì bấm OK để vẫn ghi; nếu là ghi trùng thì bấm Huỷ.'), { hint: 'trung_phieu' }); }
      R.log.push(['app_fin_ca_sua', r.id, p_op, JSON.parse(JSON.stringify(p)), p_reason, !!p_xem]);
      if (R.b282 && them && !p_xem) { R.caCho = [...(R.caCho || []), r.id]; if (p_op === 'thu_no') { const n = (R.no282 || []).find((x) => x.id === Number(p.debt)); if (n) Object.assign(n, { closed_at: now(), collect_kind: p.kind, closed_report_id: r.id }); } }
      if (R.b282) { const cu2 = { tien_mat: 0, chuyen_khoan: 0 }; const nw2 = { ...cu2 }; if (p_op === 'thu_no') nw2[p.kind] -= Number(p.amount); return { xem: !!p_xem, kq: null, lech_cu: cu2, lech_moi: nw2, bu: [], mo_lai: them }; }
      const cu = { ...((R.lech = R.lech || {})[r.id] || { tien_mat: 0, chuyen_khoan: 0 }) }; const nw = { ...cu };
      if (p_op === 'thu_no') nw[p.kind] -= Number(p.amount);   // khách trả mà tiền thật không đổi → ca thiếu thêm
      if (!p_xem) R.lech[r.id] = nw;
      return { xem: !!p_xem, kq: null, lech_cu: cu, lech_moi: nw, bu: [], mo_lai: them };
    },
    app_fin_ngoai_doi({ p_entry, p_op, p, p_reason }) {
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do đổi.');
      R.log.push(['app_fin_ngoai_doi', Number(p_entry), p_op, JSON.parse(JSON.stringify(p)), p_reason]); return 1;
    },
    app_fund_withdraw_save: ((cu) => (a) => {
      if (a.p.kind !== 'cuoi_thang') return cu.call(CA, a);
      R.log.push(['app_fund_withdraw_save', a.p.method, a.p.amount, a.p_id]); const k = a.p.method === 'tien_mat' ? 'tm' : 'ck'; const m = a.p.wdate.slice(0, 7);
      if (!(a.p.amount >= 0)) throw new Error('Nhập số tiền rút lớn hơn 0.'); if (a.p.wdate !== cuoi(m)) throw new Error('Phiếu rút cuối tháng phải ghi ngày cuối tháng.');
      if (!het(m)) throw new Error('Hết tháng mới rút cuối tháng được.'); if (khoa(Number(a.p.branch_id), m)) throw new Error('Tháng này đã chốt.');
      if (khoaQL(Number(a.p.branch_id), m)) throw new Error(`Tháng ${m.slice(5)}/${m.slice(0, 4)} của cơ sở này đã CHỐT TIỀN nên không sửa được tiền của tháng đó. Quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.`);
      if (a.p_id) {   // sửa một phiếu
        const sl = R.slips[k].find((x) => x.id === a.p_id); if (!sl) throw new Error('Không tìm thấy phiếu rút.');
        if (sl.status === 'da_nhan') throw new Error('Chủ đã xác nhận nhận tiền nên phiếu này không sửa được nữa.');
        Object.assign(sl, { amount: a.p.amount, note: a.p.note || '' }); return sl.id;
      }
      const id = (k === 'tm' ? 9001 : 9501) + R.slips[k].length;   // tệp 273: một tháng nhiều phiếu
      R.slips[k].push({ id, amount: a.p.amount, status: 'cho_nhan', note: a.p.note || '', by: ten(), at: now(), received_by: null, received_at: null, ca: null }); return id;
    })(CA.app_fund_withdraw_save),
    app_fund_withdraw_delete: ((cu) => (a) => {
      const k = ['tm', 'ck'].find((p) => R.slips[p].some((x) => x.id === a.p_id)); if (!k) return cu ? cu.call(CA, a) : null;
      const sl = R.slips[k].find((x) => x.id === a.p_id); R.log.push(['app_fund_withdraw_delete', a.p_id]);
      if (sl.status === 'da_nhan' && !chu()) throw new Error('Chủ đã xác nhận nhận tiền — chỉ Chủ xoá được phiếu rút đã nhận.'); if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do xoá.');
      if (sl.status === 'da_nhan') R.log.push(['xoa_da_nhan', a.p_id, a.p_reason]);
      if (sl.ca) throw new Error('Khoản này sinh từ phiếu chi chuyển khoản của ca. Mở ca để sửa (xoá phiếu chi ở ca rồi ghi lại).');
      R.slips[k] = R.slips[k].filter((x) => x !== sl);
    })(CA.app_fund_withdraw_delete),
    app_fin_tien_xem({ p_branch, p_month }) {
      const dk = dkOf(p_branch, p_month);   // tệp 277: 'xem' = việc để xem, không chặn (R.xem)
      return { dk: { ...dk, xem: dk.xem || R.xem || [] }, chot: chotOf(p_branch, p_month), closed: khoa(p_branch, p_month), can: tienCan(p_branch), log: R.tienLog.filter((l) => l.b === p_branch && l.m === p_month).slice().reverse(),
        ...(R.no282 ? { no: R.no282.map((x) => ({ ...x })), qc: R.no282.filter((x) => x.collect_kind === 'quan_chiu') } : {}), ...(R.tm_con === undefined ? {} : { tm_con: R.tm_con }) };
    },
    // tệp 311 (khung Khách nợ của Chốt tháng hiện đề nghị Quán chịu chờ Chủ duyệt): R.mo311 = { [id nợ]: { qc, tu_choi } } — không gán thì dùng giả lập của trang Công nợ (p5_gia)
    app_cn_mo_info: ((cu) => (a) => (R.mo311 ? { chu: chu(), ds: Object.entries(R.mo311).map(([id, x]) => ({ id: Number(id), chiu: 'Ca thử', chiu_khac: false, nhan: [], khong: false, can_dn: !chu(), tu_choi: null, ...x,
      qc: x.qc ? { ...x.qc, mine: x.qc.acc === me.account_id } : null })) } : cu(a)))(CA.app_cn_mo_info),
    app_cn_qc_duyet: ((cu) => (a) => { if (!R.mo311) return cu(a); R.log.push(['app_cn_qc_duyet', Number(a.p_debt), a.p_category]); if (!chu()) throw new Error('Chỉ Chủ duyệt Quán chịu được.');
      const x = R.mo311[a.p_debt]; if (!x || !x.qc) throw new Error('Không còn đề nghị nào đang chờ — tải lại trang.'); x.qc = null;
      const n = (R.no282 || []).find((y) => y.id === Number(a.p_debt)); if (n) Object.assign(n, { closed_at: now(), collect_kind: 'quan_chiu', close_note: 'Chủ duyệt đề nghị' }); })(CA.app_cn_qc_duyet),
    app_cn_qc_tu_choi: ((cu) => (a) => { if (!R.mo311) return cu(a); R.log.push(['app_cn_qc_tu_choi', Number(a.p_debt), a.p_note]); if (!chu()) throw new Error('Chỉ Chủ từ chối được.');
      if (!(a.p_note || '').trim()) throw new Error('Ghi lời nhắn cho quản lý (vì sao từ chối).'); const x = R.mo311[a.p_debt]; x.qc = null; x.tu_choi = { note: a.p_note, at: now() }; })(CA.app_cn_qc_tu_choi),
    app_cn_qc_rut: ((cu) => (a) => { if (!R.mo311) return cu(a); R.log.push(['app_cn_qc_rut', Number(a.p_debt)]); const x = R.mo311[a.p_debt];
      if (!x || !x.qc) throw new Error('Không còn đề nghị nào đang chờ — tải lại trang.'); if (x.qc.acc !== me.account_id) throw new Error('Chỉ người đề nghị rút được đề nghị này.'); x.qc = null; })(CA.app_cn_qc_rut),
    // tệp 282: Quán chịu nợ khách (chỉ Chủ) · Huỷ · Đã thu ngoài ca · Trừ lương — chỉ cho khoản nợ mẫu R.no282
    app_cn_quan_chiu({ p_debt, p_category, p_reason }) {
      R.log.push(['app_cn_quan_chiu', Number(p_debt), p_category, p_reason]);
      if (!chu()) throw new Error('Chỉ Chủ bấm được Quán chịu.'); if (!(p_reason || '').trim()) throw new Error('Ghi lý do.'); if (!p_category) throw new Error('Chọn hạng mục chi.');
      const n = (R.no282 || []).find((x) => x.id === Number(p_debt)); if (!n || n.closed_at) throw new Error('Khoản nợ này đã thu hoặc đã xử lý.');
      Object.assign(n, { closed_at: now(), collect_kind: 'quan_chiu', close_note: p_reason }); return 7001;
    },
    app_cn_quan_chiu_huy({ p_debt, p_reason }) {
      R.log.push(['app_cn_quan_chiu_huy', Number(p_debt), p_reason]);
      if (!chu()) throw new Error('Chỉ Chủ huỷ được Quán chịu.'); if (!(p_reason || '').trim()) throw new Error('Ghi lý do.');
      const n = (R.no282 || []).find((x) => x.id === Number(p_debt)); if (!n || n.collect_kind !== 'quan_chiu') throw new Error('Khoản này không phải Quán chịu.');
      Object.assign(n, { closed_at: null, collect_kind: null, close_note: null }); return true;
    },
    app_stc_collect: ((cu) => (a) => {
      const n = (R.no282 || []).find((x) => x.id === Number(a.p_debt)); if (!n) return cu ? cu.call(CA, a) : null;
      R.log.push(['app_stc_collect', n.id, JSON.parse(JSON.stringify(a.p)), a.p_reason]);
      if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do.'); if (chotOf(n.branch_id || 1, String(a.p.date).slice(0, 7)) && !chu()) throw new Error('Tháng đã Chốt tiền.');
      Object.assign(n, { closed_at: `${a.p.date} 10:00:00`, collect_kind: a.p.kind }); return n.id;
    })(CA.app_stc_collect),
    app_cn_tl_xem: ((cu) => (a) => {
      const n = (R.no282 || []).find((x) => x.id === Number(a.p_debt)); if (!n) return cu ? cu.call(CA, a) : null;
      return { id: n.id, amount: n.amount, shift: n.shift, date: n.date, people: [{ id: 901, name: 'Người thử A', role: 'Pha chế' }, { id: 902, name: 'Người thử B', role: 'Thu ngân' }] };
    })(CA.app_cn_tl_xem),
    // 04/12 (Chốt tháng sửa nợ tiền mặt): R.cnBook = { rows: [{ id, can_fix }] } — sổ Công nợ; app_cn_debt_fix sửa / xoá khoản ngoài ca của R.no282
    app_cn_book: ((cu) => (a) => (R.cnBook ? JSON.parse(JSON.stringify(R.cnBook)) : (cu ? cu.call(CA, a) : null)))(CA.app_cn_book),
    app_cn_debt_fix: ((cu) => (a) => {
      const n = (R.no282 || []).find((x) => x.id === Number(a.p_id)); if (!n) return cu ? cu.call(CA, a) : null;
      R.log.push(['app_cn_debt_fix', n.id, a.p_amount, a.p_reason]);
      if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do.');
      const tn = (R.noThem || []).find((x) => x.id === n.id);   // tệp 284: khoản chi Thành nợ cũ — xoá đi trước cửa chặn như máy chủ thật (app_tc_move_undebt)
      const b = ((R.cnBook && R.cnBook.rows) || []).find((x) => x.id === n.id); if (!(tn && tn.nguon === 'thanh_no' && a.p_amount === null) && (!b || !b.can_fix)) throw new Error('Khoản này sinh từ chỗ khác nên không sửa ở đây.');
      if (a.p_amount === null) R.no282 = R.no282.filter((x) => x !== n); else n.amount = Number(a.p_amount);
      return null;
    })(CA.app_cn_debt_fix),
    // tệp 284: R.noThem = [{ id, note, by, at, method, nguon, ca_ten, sua, xoa }] — nội dung đầy đủ của khoản nợ; app_ct_vay_cu_sua sửa / xoá phiếu cho vay cũ
    app_ct_no_them: (a) => (R.noThem || []).filter((x) => (a.p_ids || []).map(Number).includes(x.id)).map((x) => ({ ...x })),
    app_ct_vay_cu_sua: (a) => {
      const n = (R.no282 || []).find((x) => x.id === Number(a.p_debt)); const x = (R.noThem || []).find((y) => y.id === Number(a.p_debt));
      R.log.push(['app_ct_vay_cu_sua', Number(a.p_debt), a.p === null ? null : JSON.parse(JSON.stringify(a.p)), a.p_reason]);
      if (!n || !x || !/^vay_/.test(x.nguon || '')) throw new Error('Khoản nợ này không sinh từ phiếu cho vay cũ.');
      if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do.');
      if (a.p === null) { R.no282 = R.no282.filter((y) => y !== n); return { ok: true, xoa: true }; }
      if (x.nguon === 'vay_ca' && ((a.p.amount && Number(a.p.amount) !== n.amount) || a.p.date || a.p.method)) throw new Error('Khoản này ghi từ phiếu ca — chỉ sửa nội dung.');
      if (a.p.amount) n.amount = Number(a.p.amount); if (a.p.date) n.date = a.p.date; if ('note' in a.p) x.note = a.p.note; if (a.p.method) x.method = a.p.method;
      return { ok: true, xoa: false };
    },
    app_cn_tl: ((cu) => (a) => {
      const n = (R.no282 || []).find((x) => x.id === Number(a.p_debt)); if (!n) return cu ? cu.call(CA, a) : null;
      R.log.push(['app_cn_tl', n.id, JSON.parse(JSON.stringify(a.p_people)), a.p_reason]);
      if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do.'); Object.assign(n, { closed_at: now(), collect_kind: 'tru_luong' }); return true;
    })(CA.app_cn_tl),
    // tệp 277: nút "Quán chưa mở cả tháng" — sửa mục 'phieu' của R.dk (ca thiếu phiếu → đã ghi; Bỏ thì trả lại)
    app_fin_chua_mo_thang({ p_branch, p_month, p_reason, p_bo }) {
      R.log.push(['app_fin_chua_mo_thang', p_branch, p_month, p_reason, !!p_bo]);
      if (!['chu', 'ql_tong', 'ql'].includes(me.role) || (me.role === 'ql' && !tienCan(p_branch))) throw new Error('Bạn không được xem / sửa chốt tháng của cơ sở này.');
      if (khoa(p_branch, p_month)) throw new Error('Tháng này đã CHỐT.'); if (chotOf(p_branch, p_month)) throw new Error('Tháng này đã Chốt tiền — bấm "Mở lại Chốt tiền" trước.');
      const it = (R.dk && R.dk.items || []).find((x) => x.k === 'phieu'); if (!it) throw new Error('Không có mục phiếu.');
      const lai = () => { it.ok = it.n === 0; R.dk.ok = R.dk.items.every((x) => x.ok); };
      if (p_bo) { const bo = R.cmBo || []; if (!bo.length) throw new Error('Tháng này chưa ghi "Quán chưa mở cả tháng".');
        it.list = [...it.list, ...bo]; it.n += bo.length; it.thang_ghi = 0; it.chua_mo = true; R.cmBo = []; lai(); return bo.length; }
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do (vd: quán chưa khai trương).'); if (!het(p_month)) throw new Error('Hết tháng mới ghi "Quán chưa mở cả tháng" được.');
      if (!it.chua_mo) throw new Error('Tháng này quán đã có phiếu chốt ca đã gửi — không ghi cả tháng được.');
      const th = it.list.filter((x) => x.state === 'thieu'); if (!th.length) throw new Error('Không còn ca nào thiếu phiếu trong tháng.');
      R.cmBo = th; it.list = it.list.filter((x) => x.state !== 'thieu'); it.n -= th.length; it.thang_ghi = th.length; it.chua_mo = false; lai(); return th.length;
    },
    app_fin_tien_chot({ p_branch, p_month, p_note, p_rut }) {
      R.log.push(['app_fin_tien_chot', p_branch, p_month, p_rut]);
      if (!tienCan(p_branch)) throw new Error('Bạn không được Chốt tiền cơ sở này.');
      if (khoa(p_branch, p_month)) throw new Error('Tháng này Chủ đã chốt.'); if (chotOf(p_branch, p_month)) throw new Error('Tháng này đã Chốt tiền rồi.');
      const dk = dkOf(p_branch, p_month); if (!dk.ok) throw new Error('Chưa Chốt tiền được: ' + dk.items.filter((x) => !x.ok).map((x) => x.text).join(' · ') + '.');
      if (!(p_rut && p_rut.tm === true && p_rut.ck === true)) throw new Error('Xác nhận đã rút hết tiền mặt và tài khoản của tháng (không có tiền để rút vẫn tích).');
      R.chot[p_branch + p_month] = { by: ten(), at: now(), note: p_note || null }; R.tienLog.push({ b: p_branch, m: p_month, action: 'chot', by: ten(), at: now(), reason: p_note || null });
    },
    // tệp 279 (luật 5 + Q1): sửa thẳng khoản thu chi của ca đã Hoàn thành ở Chốt tháng. Lệch của ca: R.lech[ca] = {tien_mat, chuyen_khoan} (dương = dư);
    // ca đã xử lý lệch: R.xl[ca] = {tien_mat: số đã xử lý ròng}; dòng bù: R.bu[ca + item]. Ca chờ đối soát: R.caCho (mảng id). p_xem: không ghi gì.
    app_fin_ca_move_save({ p_report, p_mkey, p, p_reason, p_xem }) {
      const r = T.shift_reports.find((x) => x.id === Number(p_report)); if (!r) throw new Error('Không tìm thấy phiếu ca.');
      const m = r.work_date.slice(0, 7); const th = `${m.slice(5)}/${m.slice(0, 4)}`;
      if (!chu() && !tienCan(r.branch_id)) throw new Error('Bạn không được sửa thu chi của cơ sở này.');
      if (khoa(r.branch_id, m)) throw new Error(`Tháng ${th} của cơ sở này đã CHỐT — Chủ mở lại chốt tháng (ghi lý do) rồi mới sửa.`);
      if (!chu() && chotOf(r.branch_id, m)) throw new Error(`Tháng ${th} đã Chốt tiền — Mở lại Chốt tiền trước (nút "Mở lại Chốt tiền" ở Chốt tháng, ghi lý do) rồi mới sửa.`);
      if ((R.caCho || []).includes(r.id)) throw new Error(`Ca ${r.shift} chưa Hoàn thành đối soát — sửa ở trang đối soát của ca.`);
      if (!p_xem && !(p_reason || '').trim()) throw new Error('Ghi lý do sửa.');
      R.log.push(['app_fin_ca_move_save', r.id, p_mkey, JSON.parse(JSON.stringify(p)), p_reason, !!p_xem]);
      const seen = {}; const mv = p_mkey ? T.shift_report_moves.filter((x) => x.report_id === r.id && x.amount).find((x) => { const h = `${x.kind}|${x.amount}|${x.note}`; seen[h] = (seen[h] || 0) + 1; return h + '#' + seen[h] === p_mkey; }) : null;
      if (p_mkey && !mv) throw new Error('Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.');
      const moi = p.delete ? null : { kind: p.kind || mv?.kind || 'tien_mat', amount: Number(p.amount ?? mv?.amount), note: String(p.note ?? mv?.note ?? '').trim() };
      if (moi && !moi.amount) throw new Error('Nhập số tiền khác 0 (âm là khoản chi).'); if (moi && !moi.note) throw new Error('Ghi nội dung khoản.');
      const cu = { ...((R.lech = R.lech || {})[r.id] || { tien_mat: 0, chuyen_khoan: 0 }) }; const nw = { ...cu };
      if (mv) nw[mv.kind] += mv.amount; if (moi) nw[moi.kind] -= moi.amount;   // khoản chi bớt (số âm nhỏ lại) → ca thiếu thêm, như máy chủ
      const bu = []; const BU = (R.bu = R.bu || {}); const XL = (R.xl = R.xl || {}); const buMoi = {};
      for (const k of ['tien_mat', 'chuyen_khoan']) {
        if (cu[k] === nw[k]) continue; const daXl = !!XL[r.id] && XL[r.id][k] !== undefined; const bo = BU[r.id + k] || 0;
        if (!daXl && !bo) { bu.push({ report_id: r.id, item: k, lech_cu: cu[k], lech_moi: nw[k], bu_cu: 0, bu_moi: 0, xu_ly: false }); continue; }
        const h = ((XL[r.id] || {})[k] || 0) + bo; let nh = h + (Math.abs(cu[k] - h) <= 5000 ? nw[k] - cu[k] : 0); nh = Math.max(Math.min(nh, Math.max(0, nw[k])), Math.min(0, nw[k]));
        const bn = bo + (nh - h); buMoi[k] = bn; bu.push({ report_id: r.id, item: k, lech_cu: cu[k], lech_moi: nw[k], bu_cu: bo, bu_moi: bn, xu_ly: true });
      }
      if (p_xem) return { xem: true, mkey: null, lech_cu: cu, lech_moi: nw, bu };
      if (mv && moi) Object.assign(mv, moi); else if (mv) T.shift_report_moves.splice(T.shift_report_moves.indexOf(mv), 1); else T.shift_report_moves.push({ report_id: r.id, ...moi });
      R.lech[r.id] = nw; Object.entries(buMoi).forEach(([k, v]) => { BU[r.id + k] = v; });
      const s2 = {}; let nk = null; T.shift_report_moves.filter((x) => x.report_id === r.id && x.amount).forEach((x) => { const h = `${x.kind}|${x.amount}|${x.note}`; s2[h] = (s2[h] || 0) + 1; if (moi && x.kind === moi.kind && x.amount === moi.amount && x.note === moi.note) nk = h + '#' + s2[h]; });
      if (nk) { const oc = T.fin_move_cats.find((z) => z.report_id === r.id && z.mkey === p_mkey); T.fin_move_cats = T.fin_move_cats.filter((z) => !(z.report_id === r.id && (z.mkey === p_mkey || z.mkey === nk)))
        .concat([{ report_id: r.id, mkey: nk, category_id: p.category_id ? Number(p.category_id) : oc?.category_id ?? null, excluded: p.category_id ? 0 : oc?.excluded ?? (moi.amount > 0 ? 1 : 0) }]); }
      if (chu() && chotOf(r.branch_id, m)) R.tienLog.push({ b: r.branch_id, m, action: 'chu_sua', by: ten(), at: now(), reason: p_reason });   // Q3: dấu giữ, nhật ký
      return { xem: false, mkey: nk, lech_cu: cu, lech_moi: nw, bu };
    },
    app_fin_tien_mo({ p_branch, p_month, p_reason }) {
      R.log.push(['app_fin_tien_mo', p_branch, p_month]);
      if (!tienCan(p_branch)) throw new Error('Bạn không được mở lại Chốt tiền cơ sở này.'); if (!(p_reason || '').trim()) throw new Error('Ghi lý do mở lại Chốt tiền.');
      if (khoa(p_branch, p_month)) throw new Error('Chủ đã chốt tháng này — Chủ mở lại chốt tháng trước rồi mới mở lại Chốt tiền.');
      if (!chotOf(p_branch, p_month)) throw new Error('Tháng này chưa Chốt tiền.');
      delete R.chot[p_branch + p_month]; R.tienLog.push({ b: p_branch, m: p_month, action: 'mo', by: ten(), at: now(), reason: p_reason.trim() });
    },
    app_fund_withdraw_confirm: ((cu) => (a) => {
      const sl = [...R.slips.tm, ...R.slips.ck].find((x) => x.id === a.p_id); if (!sl) return cu.call(CA, a);
      if (!chu()) throw new Error('Chỉ Chủ xác nhận đã nhận tiền.'); R.log.push(['app_fund_withdraw_confirm', a.p_id]); Object.assign(sl, { status: 'da_nhan', received_by: ten(), received_at: now() });
    })(CA.app_fund_withdraw_confirm),
    app_fin_kho_ok({ p_branch, p_month, p_ok }) {
      if (!chu()) throw new Error('Chỉ Chủ xác nhận tiền nguyên liệu kho tổng.'); if (khoa(p_branch, p_month)) throw new Error('Tháng này đã chốt.'); if (!het(p_month)) throw new Error('Hết tháng mới xác nhận được.');
      R.log.push(['app_fin_kho_ok', p_ok]); R.kho_ok = p_ok ? { total: khoTong(), by: ten(), at: now() } : null;
    },
    app_ext_entry_save: ((cu) => (a) => {
      if (a.p.alloc_mode !== 'mot' || !R.bat_ext) return cu.call(CA, a);
      if (!chu()) throw new Error('Chỉ Chủ ghi được Quỹ ngoài.'); if (!(a.p.amount > 0)) throw new Error('Nhập số tiền lớn hơn 0.'); if (!(a.p.note || '').trim()) throw new Error('Ghi nội dung khoản.');
      if (khoa(Number(a.p.alloc_branch), a.p.entry_date.slice(0, 7))) throw new Error('Tháng này của cơ sở đã chốt.');
      R.log.push(['app_ext_entry_save', a.p.amount]); const id = 7000 + R.ext.length + 1;
      R.ext.push({ entry_id: id, date: a.p.entry_date, kind: a.p.kind, category_id: a.p.category_id ? Number(a.p.category_id) : null, note: a.p.note.trim(), total: a.p.amount, amount: a.p.amount, mode: 'mot' }); return id;
    })(CA.app_ext_entry_save),
    app_ext_entry_delete: ((cu) => (a) => { if (!R.ext.some((x) => x.entry_id === a.p_id)) return cu.call(CA, a); if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do xoá.'); R.log.push(['app_ext_entry_delete', a.p_id]); R.ext = R.ext.filter((x) => x.entry_id !== a.p_id); })(CA.app_ext_entry_delete),
    app_fin_close: ((cu) => (a) => {
      R.log.push(['app_fin_close', a.p_lech]); if (!chu()) throw new Error('Chỉ Chủ được chốt tháng.');
      if (!R.epTien && !chotOf(a.p_branch, a.p_month)) throw new Error('Quản lý chưa Chốt tiền tháng này. Quản lý soát rồi bấm "Chốt tiền" ở Chốt tháng, sau đó Chủ mới chốt tháng.');
      const rt = rut(a.p_branch, a.p_month); const L = a.p_lech || [];
      for (const [k, method, t] of [['tm', 'tien_mat', 'tiền mặt'], ['ck', 'chuyen_khoan', 'tài khoản']]) {
        if (rt[k].gap === null) throw new Error(`Chưa nhập số rút cuối tháng của ${t} — nhập ở bước ① Rút tiền cuối tháng (không có tiền để rút thì nhập 0).`);
        if (rt[k].slips.some((x) => x.status !== 'da_nhan')) throw new Error(`Phiếu rút cuối tháng ${t} còn chờ Chủ bấm Đã nhận tiền.`);
        const gp = rt[k].gap; if (!gp) continue; const x = L.find((l) => l.method === method);
        if (!x) throw new Error(`Quỹ ${t} cuối tháng còn lệch — chọn Quán chịu hay Quản lý chịu rồi mới chốt.`);
        if (!(x.reason || '').trim()) throw new Error(`Ghi lý do ${gp > 0 ? 'thiếu' : 'thừa'} quỹ ${t}.`);
        const ps = (x.people || []).reduce((s, p) => s + p.amount, 0);
        if (gp > 0 && ps + x.quan_chiu !== gp) throw new Error(`Quỹ ${t} thiếu: phần quản lý chịu cộng phần quán chịu phải bằng đúng số thiếu.`);
      }
      if (!(R.kho_ok && R.kho_ok.total === khoTong())) throw new Error('Chưa xác nhận tiền nguyên liệu kho tổng của tháng. Chủ bấm "Xác nhận đã đủ" ở khung Thu chi theo hạng mục; số đổi sau khi xác nhận thì xác nhận lại.');
      // R.epChot: bài thử chỉ kiểm phần lệch quỹ — bỏ qua các cửa chặn cũ (ca chưa đối soát, khoản chưa phân nhóm; flow_ct đã kiểm)
      const r = R.epChot ? (T.fin_month_closes.push({ branch_id: a.p_branch, month: a.p_month, note: a.p_note || null, closed_by: me.account_id, closed_at: now() }), T.fin_close_log.push({ branch_id: a.p_branch, month: a.p_month, action: 'chot', reason: a.p_note || null, by: ten(), at: now() }), null)
        : cu.call(CA, { p_branch: a.p_branch, p_month: a.p_month, p_note: a.p_note });
      R.xu_ly[a.p_branch + a.p_month] = ['tm', 'ck'].map((k) => { const x = L.find((l) => l.method === (k === 'tm' ? 'tien_mat' : 'chuyen_khoan'));
        return { method: k === 'tm' ? 'tien_mat' : 'chuyen_khoan', book: rt[k].book, actual: rt[k].actual, gap: rt[k].gap, quan_chiu: x ? x.quan_chiu : 0, reason: x ? x.reason : null, people: x ? x.people.map((p) => ({ ...p, name: R.managers.find((m) => m.employee_id === p.employee_id)?.name })) : [] }; });
      return r;
    })(CA.app_fin_close),
  };
  return Object.fromEntries(Object.entries(O).filter(([, v]) => v));
}
