// Giả lập app_today_me (Việc hôm nay, bước 138) — chỉ để chạy thử giao diện.
// Tham số: hnca=0|1|2 (số ca hôm nay của nhân viên, mặc định 1), hnorder=0|1|sent (đợt Order), hnfail=dt (app_dt_work_list báo lỗi).
export function makeHn(T, me) {
  const q = new URLSearchParams(location.search);
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const nCa = me.employee_id ? Number(q.get('hnca') ?? 1) : 0;
  const ord = q.get('hnorder') || '0';
  const ca = [
    { shift: 'Sáng', branch_id: 1, branch: 'LHP', role: 'Pha chế', start: '06:45', end: '12:30', report_id: 11, report_status: 'hoan_thanh', recon_status: 'chua' },
    { shift: 'Tối', branch_id: 1, branch: 'LHP', role: 'Pha chế', start: '17:30', end: '23:00', report_id: null, report_status: null, recon_status: null },
  ];
  // bước 141: việc Nội quy / Cam kết tính từ dữ liệu thử của tl_gia.js (T.docs, T.doc_reads, T.employee_commitments)
  const add12 = (d) => new Date(Date.parse(String(d).slice(0, 10)) + 12 * 864e5).toISOString().slice(0, 10);
  const pub = () => (T.docs || []).filter((d) => d.kind === 'noi_quy' && d.published_version > 0);
  const isRead = (d, emp) => (T.doc_reads || []).some((r) => r.doc_id === d.id && r.employee_id === emp && r.version === d.published_version);
  const ckRow = (emp) => (T.employee_commitments || []).find((c) => c.employee_id === emp) || {};
  const commitOf = (emp) => ((T.employee_commitments || []).find((c) => c.employee_id === emp) || {}).status || 'chua_ky';
  const commitDue = (e) => add12([String(e.start_date || '').slice(0, 10), '2026-11-29'].sort().pop());
  const active = () => (T.employees || []).filter((e) => e.status === 'Đang làm');
  const owner = me.role === 'ke_toan' || (me.role !== 'chu' && !!me.perms.ke_toan);
  const out = {
    app_today_me: () => {
      const emp = me.employee_id; const unread = emp ? pub().filter((d) => !isRead(d, emp)) : [];
      const meE = (T.employees || []).find((e) => e.id === emp) || {};
      const pending = active().filter((e) => commitOf(e.id) !== 'da_ky_nop');
      return { today: now().slice(0, 10), now: now(), has_employee: !!emp, shifts: ca.slice(0, nCa),
        order: emp && ord !== '0' ? { week_id: 99, start_date: '2026-11-23', close_at: '2026-11-19T22:00', close_text: '22:00 Thứ Năm 19/11', submitted: ord === 'sent' } : null,
        rules: unread.length ? { total: pub().length, read: pub().length - unread.length, due: unread.map((d) => add12(d.published_at)).sort()[0], first_unread: unread[0].id } : null,
        commit: emp && commitOf(emp) !== 'da_ky_nop' ? { status: commitOf(emp), due: commitDue(meE) } : null,
        follow: owner ? { photo: active().filter((e) => ckRow(e.id).status === 'da_ky_nop' && ckRow(e.id).via !== 'web' && !ckRow(e.id).photo_path).length, rules: pub().map((d) => ({ doc_id: d.id, title: d.published_title || d.title, version: d.published_version, due: add12(d.published_at),
          unread: active().filter((e) => !isRead(d, e.id)).length })).filter((x) => x.unread),
        commit: { pending: pending.length, overdue: 0, due: pending.map(commitDue).sort()[0] || null } } : null };
    },
    app_tl_follow: () => {
      if (!me.perms.ke_toan && !me.perms.quan_ly_nhan_vien) throw new Error('Bạn không có quyền xem theo dõi nội quy và cam kết.');
      return { today: now().slice(0, 10), can_edit: true,
        docs: pub().map((d) => ({ id: d.id, title: d.published_title || d.title, version: d.published_version, published_at: d.published_at, due: add12(d.published_at) })),
        rows: active().map((e) => ({ employee_id: e.id, code: e.code, name: e.name, rank: e.rank, start_date: e.start_date,
          unread: pub().filter((d) => !isRead(d, e.id)).map((d) => d.id), commit: commitOf(e.id), commit_at: ckRow(e.id).signed_at || ckRow(e.id).updated_at || null, commit_by: null, commit_due: commitDue(e), commit_via: ckRow(e.id).via || null,
          commit_photo: ckRow(e.id).photo_path || null, commit_photo_at: ckRow(e.id).photo_at || null, commit_photo_by: ckRow(e.id).photo_path ? `${me.code} – ${me.name}` : null })) };
    },
    // tệp 189: ảnh bản cam kết đã ký
    app_tl_commit_photo: ({ p_employee, p_path }) => {
      if (!me.perms.ke_toan && !me.perms.quan_ly_nhan_vien) throw new Error('Chỉ Kế toán hoặc người quản lý nhân viên được tải ảnh bản cam kết.');
      if (p_path && !String(p_path).startsWith(p_employee + '/')) throw new Error('Đường dẫn ảnh không đúng nhân viên.');
      let c = (T.employee_commitments || []).find((x) => x.employee_id === p_employee);
      if (!c) { c = { employee_id: p_employee, status: 'chua_ky' }; (T.employee_commitments = T.employee_commitments || []).push(c); }
      const old = c.photo_path || null; c.photo_path = p_path || null; c.photo_at = p_path ? now() : null;
      (window.__CK_CALLS = window.__CK_CALLS || []).push({ p_employee, p_path });
      return old !== (p_path || null) ? old : null;
    },
    // tệp 207: ký tay trên web
    app_tl_my_commit: () => { const emp = me.employee_id; if (!emp) return null; const c = ckRow(emp); const e = (T.employees || []).find((x) => x.id === emp) || {};
      return { status: commitOf(emp), photo_path: c.photo_path || null, photo_at: c.photo_at || null, via: c.via || null, signed_at: c.signed_at || null, at: c.updated_at || null,
        total: pub().length, read: pub().filter((d) => isRead(d, emp)).length, due: commitDue(e), employee_id: emp, code: e.code || me.code, name: e.name || me.name }; },
    app_tl_sign: ({ p_signature }) => {
      const emp = me.employee_id; if (!emp) throw new Error('Tài khoản chưa gắn hồ sơ nhân viên.');
      if (commitOf(emp) === 'da_ky_nop') throw new Error('Bạn đã ký cam kết rồi.');
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(p_signature || '') || p_signature.length < 200 || p_signature.length > 300000) throw new Error('Chữ ký không hợp lệ.');
      if (pub().some((d) => !isRead(d, emp))) throw new Error('Bạn cần đọc đủ nội quy trước khi ký.');
      let c = (T.employee_commitments || []).find((x) => x.employee_id === emp);
      if (!c) { c = { employee_id: emp }; (T.employee_commitments = T.employee_commitments || []).push(c); }
      const e = (T.employees || []).find((x) => x.id === emp) || {};
      Object.assign(c, { status: 'da_ky_nop', via: 'web', signature: p_signature, signed_name: e.name || me.name, signed_at: now(), updated_at: now(),
        signed_docs: pub().map((d) => ({ id: d.id, title: d.published_title || d.title, version: d.published_version })) });
      (window.__KY_CALLS = window.__KY_CALLS || []).push(p_signature.length);
      return { signed_at: c.signed_at };
    },
    app_tl_signed: ({ p_employee }) => {
      if (me.employee_id !== p_employee && !me.perms.ke_toan && !me.perms.quan_ly_nhan_vien) throw new Error('Bạn không có quyền xem bản cam kết này.');
      const c = ckRow(p_employee); const e = (T.employees || []).find((x) => x.id === p_employee) || {};
      return { employee_id: p_employee, code: e.code, name: c.signed_name || e.name, status: c.status || 'chua_ky', via: c.via || null, signed_at: c.signed_at || null, signature: c.signature || null, docs: c.signed_docs || [] };
    },
  };
  // bước 142: app_today_more — việc mình đã báo xong chờ kiểm tra, việc xong hôm nay, đào tạo đã giao (Quản lý / Chủ). hnfail=more → lỗi.
  out.app_today_more = () => {
    if (q.get('hnfail') === 'more') throw new Error('Lỗi thử');
    const d = now().slice(0, 10); const mgr = ['ql', 'chu'].includes(me.role);
    return { today: d,
      review_wait: [{ id: 901, content: 'Sắp lại kệ ly quầy bar', branch_id: 1, code: 'LHP', status: 'cho_duyet', priority: 'binh_thuong', handover: false, src: 'Giao tay',
        assignee_id: me.account_id, assignee: me.name, reviewer_id: me.account_id === 6 ? 5 : 6, reviewer: me.account_id === 6 ? '5 – Quản lý thử' : 'NV01 – QL tổng thử', review_due: d + ' 22:00:00', submitted_at: now() }],
      done_today: [{ kind: 'pc', id: 801, job: 1, title: 'Đối soát Ca Tối LHP', code: 'LHP', at: d + ' 08:40:00', who: me.code + ' – ' + me.name, who_id: me.account_id },
        { kind: 'gv', id: 802, title: 'Rửa bình đá ngoài sân', code: 'ĐK', handover: false, at: d + ' 09:15:00', by: 'NV01 – QL tổng thử', who: me.code + ' – ' + me.name, who_id: me.account_id },
        { kind: 'gv', id: 803, title: 'Thay bóng đèn', code: 'HS', handover: false, at: d + ' 10:05:00', by: me.code + ' – ' + me.name, who: '8 – Quản lý HS', who_id: 8 }],
      followups: mgr ? [{ training_id: 1, employee: 'HV1 – Học viên thử', item_no: 3, item: 'Mời nước khách', stage: 'chua_gioi_thieu', instructor: 'Nhân viên hướng dẫn thử', due: add12(d) },
        { training_id: 1, employee: 'HV1 – Học viên thử', item_no: 5, item: 'Dọn bàn đúng quy trình', stage: 'da_gioi_thieu', instructor: 'Nhân viên hướng dẫn thử', due: add12(d) }] : [] };
  };
  if (q.get('hnfail') === 'dt') out.app_dt_work_list = () => { throw new Error('Lỗi thử'); };
  return out;
}
