// Giả lập máy chủ cho tab "Chờ Chủ duyệt" (tệp 221): app_duyet_cho / app_duyet_cho_count + các hàm duyệt cho đúng các dòng giả của tab.
// Chỉ bật khi mở web với &cd=1 (các bài thử khác không thấy số / dòng giả). Dòng giả mang id từ 9.000.000 trở lên;
// id khác thì chuyển cho phần giả lập sẵn có (base) để không đè bài thử khác.
// window.__CD: { fail: { '<loại>:<id>': 'câu lỗi' }, treo1: true → thêm 1 dòng treo + 1 dòng kn } — bài thử chỉnh trước khi bấm.
export function makeCd(T, me, base = {}) {
  const on = new URLSearchParams(location.search).get('cd') === '1';
  const B = 9000000; let off = 0; const mk = (n, f) => { off += 1000; const o = off; return Array.from({ length: n }, (_, i) => f(B + o + i + 1, i)); };   /* mỗi loại một dải id riêng */
  const S = T.__cd = T.__cd || {
    nghi: 40,
    phat: mk(286, (id, i) => ({ id, branch: ['LHP', 'ĐK', 'HS', 'LL'][i % 4], date: '2026-11-' + String(1 + (i % 28)).padStart(2, '0'), shift: null, text: 'Việc thử ' + (i + 1) + ' — chưa báo xong', by: 'NV' + (i % 9 + 1) + ' – Nhân viên thử', amount: null, link: '#/cong-viec/qua-han' })),
    fabi: mk(4, (id, i) => ({ id, branch: i ? 'LL' : 'LHP', date: '2026-11-0' + (4 + i), shift: i ? 'Sáng' : 'Chiều', text: 'Doanh thu: máy không có số → 1000000', by: 'QL thử', amount: null, link: '#/ca/doi-soat?id=' + (100 + i) })),
    qc: mk(2, (id, i) => ({ id, branch: i ? 'HS' : 'ĐK', date: '2026-11-1' + (8 + i), shift: 'Tối', text: 'Thiếu Tiền mặt · khách quỵt', by: 'QL thử', amount: 45000 + i * 1000, link: '#/quan-ly/chenh-lech' })),
    rut: [], treo: [], ghep: [], kn: [],
  };
  const W = window.__CD = window.__CD || { fail: {} };
  const chu = me.role === 'chu', ok = ['chu', 'ql_tong'].includes(me.role);
  const extra = () => { if (W.treo1 && !S._t) { S._t = 1;
    S.treo.push({ id: B + 9901, branch: 'LHP', date: '2026-11-10', shift: 'Tối', text: 'Chờ tiền về quá 3 ngày · Chuyển khoản', by: 'QL thử', amount: 30000, link: '#/quan-ly/so-thu-chi?cn=1&thang=2026-11' });
    S.kn.push({ id: B + 9902, branch: 'HS', date: '2026-11-12', shift: 'Sáng', text: 'Khiếu nại: Em làm 6 giờ', by: 'NV2 – Nhân viên thử', amount: null, link: '#/quan-ly/nghi-lam-thay?tab=xong&thang=2026-11' }); } };
  // window.__CD.thang10: việc của tháng trước (nút Xem phải mở đúng tháng của việc, không phải tháng hiện tại)
  const extra10 = () => { if (W.thang10 && !S._t10) { S._t10 = 1; S.phat[0].date = '2026-10-31'; S.qc.unshift({ id: B + 9903, branch: 'ĐK', date: '2026-10-30', shift: 'Tối', text: 'Thiếu Tiền mặt · thử', by: 'QL thử', amount: 45000, link: '#/quan-ly/chenh-lech' });
    S.ghep.push({ id: B + 9904, branch: 'HS', date: '2026-10-29', shift: 'Sáng', text: 'Ghép Tiền mặt: thử', by: 'QL thử', amount: 20000, link: '#/quan-ly/chenh-lech' }); } };
  const keys = () => (chu ? ['phat', 'fabi', 'qc', 'rut', 'treo', 'ghep', 'kn'] : ['ghep', 'kn']);
  const counts = () => { extra(); extra10(); const c = { nghi: W.nghiThat && base.app_cv_todo ? base.app_cv_todo().length : S.nghi };   /* __CD.nghiThat: đếm ca chờ thật như máy chủ */ keys().forEach((k) => { c[k] = S[k].length; }); return c; };
  const mine = (id) => Number(id) > B;
  const take = (k, id, who) => {
    if (who && !who.includes(me.role)) throw new Error('Chỉ Chủ duyệt.');
    const kf = (W.keep || {})[k + ':' + id]; if (kf) throw new Error(kf);   // lỗi thường: dòng vẫn còn
    const f = W.fail[k + ':' + id]; if (f) { delete W.fail[k + ':' + id]; S[k] = S[k].filter((x) => x.id !== Number(id)); throw new Error(f); }   // "người khác đã xử lý": dòng mất, máy chủ báo lỗi
    if (!S[k].some((x) => x.id === Number(id))) throw new Error('Yêu cầu này đã được xử lý.');
    S[k] = S[k].filter((x) => x.id !== Number(id)); return null;
  };
  const pass = (name, a) => { if (base[name]) return base[name](a); throw new Error('Không tìm thấy.'); };
  return {
    app_duyet_cho_count() { if (!on || !ok) return 0; return Object.values(counts()).reduce((t, n) => t + n, 0); },
    app_duyet_cho() {
      if (!ok) throw new Error('Trang này chỉ dành cho Chủ / Quản lý tổng.');
      if (!on) return { role: me.role, counts: chu ? { nghi: 0, phat: 0, fabi: 0, qc: 0, rut: 0, treo: 0, ghep: 0, kn: 0 } : { nghi: 0, ghep: 0, kn: 0 }, items: {} };
      const items = {}; const c = counts(); keys().forEach((k) => { items[k] = S[k].map((x) => ({ ...x })); });
      return { role: me.role, counts: c, items };
    },
    app_pc_penalty_set(a) { if (!mine(a.p_id)) return pass('app_pc_penalty_set', a);
      if (a.p_status === 'phat' && !(Number(a.p_amount) > 0)) throw new Error('Nhập số tiền phạt.');
      if (a.p_status === 'bo' && !String(a.p_reason || '').trim()) throw new Error('Ghi lý do bỏ qua.');
      return take('phat', a.p_id, ['chu']); },
    app_ds2_fix_decide(a) { if (!mine(a.p_req)) return pass('app_ds2_fix_decide', a);
      if (!a.p_ok && !String(a.p_note || '').trim()) throw new Error('Ghi lý do từ chối.');
      return take('fabi', a.p_req, ['chu']); },
    app_stc_gap_approve(a) { if (!mine(a.p_id)) return pass('app_stc_gap_approve', a); return take(a.p_kind === 'match' ? 'ghep' : 'qc', a.p_id, ['chu']); },
    app_gap_match_approve(a) { if (!mine(a.p_id)) return pass('app_gap_match_approve', a); return take('ghep', a.p_id, ['chu', 'ql_tong']); },
    app_fund_withdraw_confirm(a) { if (!mine(a.p_id)) return pass('app_fund_withdraw_confirm', a); return take('rut', a.p_id, ['chu']); },
  };
}
