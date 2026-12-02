// GIẢ LẬP tệp 267–269 (Chốt tháng: ① rút tiền cuối tháng · ② phép tính · ③ hạng mục). Dữ liệu mẫu do bài thử gán vào window.__RCT.
import { phepTinh } from '../js/chot_thang_tinh.js';
export function makeRct(T, me, CA) {
  const R = window.__RCT = { slips: { tm: null, ck: null }, kho: [], kho_ok: null, ext: [], dups: [], bank_real: null, xu_ly: {}, log: [],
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
  const rut = (b, m) => { const bk = soSach(b, m); const mot = (k) => { const sl = R.slips[k]; return { book: bk[k], actual: sl ? sl.amount : null, gap: sl ? bk[k] - sl.amount : null, slip: sl }; };
    return { tm: mot('tm'), ck: mot('ck'), ready: het(m), date: cuoi(m), bank_real: R.bank_real, dups: R.dups, managers: R.managers, can_close: chu(), xu_ly: khoa(b, m) ? R.xu_ly[b + m] || [] : [] }; };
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
        rut: rut(a.p_branch, a.p_month), kho: R.kho, ext: EX, kho_ok: R.kho_ok ? { ...R.kho_ok, khop: R.kho_ok.total === khoTong() } : null }; }),
    app_fund_withdraw_save: ((cu) => (a) => {
      if (a.p.kind !== 'cuoi_thang') return cu.call(CA, a);
      R.log.push(['app_fund_withdraw_save', a.p.method, a.p.amount, a.p_id]); const k = a.p.method === 'tien_mat' ? 'tm' : 'ck'; const m = a.p.wdate.slice(0, 7);
      if (!(a.p.amount >= 0)) throw new Error('Nhập số tiền rút lớn hơn 0.'); if (a.p.wdate !== cuoi(m)) throw new Error('Phiếu rút cuối tháng phải ghi ngày cuối tháng.');
      if (!het(m)) throw new Error('Hết tháng mới rút cuối tháng được.'); if (khoa(Number(a.p.branch_id), m)) throw new Error('Tháng này đã chốt.');
      const sl = R.slips[k]; if (sl && sl.status === 'da_nhan') throw new Error('Chủ đã xác nhận nhận tiền nên phiếu này không sửa được nữa.');
      if (sl && !a.p_id) throw new Error(`Tháng này đã có phiếu rút cuối tháng ${k === 'tm' ? 'tiền mặt' : 'tài khoản'} — sửa phiếu đó, không tạo thêm.`);
      R.slips[k] = { id: k === 'tm' ? 9001 : 9002, amount: a.p.amount, status: 'cho_nhan', note: a.p.note || '', by: ten(), at: now(), received_by: null, received_at: null }; return R.slips[k].id;
    })(CA.app_fund_withdraw_save),
    app_fund_withdraw_confirm: ((cu) => (a) => {
      const sl = Object.values(R.slips).find((x) => x && x.id === a.p_id); if (!sl) return cu.call(CA, a);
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
      const rt = rut(a.p_branch, a.p_month); const L = a.p_lech || [];
      for (const [k, method, t] of [['tm', 'tien_mat', 'tiền mặt'], ['ck', 'chuyen_khoan', 'tài khoản']]) {
        if (!rt[k].slip) throw new Error(`Chưa nhập số rút cuối tháng của ${t} — nhập ở bước ① Rút tiền cuối tháng (không có tiền để rút thì nhập 0).`);
        if (rt[k].slip.status !== 'da_nhan') throw new Error(`Phiếu rút cuối tháng ${t} còn chờ Chủ bấm Đã nhận tiền.`);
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
