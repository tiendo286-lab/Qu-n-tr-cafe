// Bài thử 30/12 (tệp 365): Duyệt theo buổi — khung tím "Người thử việc chưa có tài khoản".
// Chạy: index.html?auto=1&role=chu&script=flow_tv365  (role=qlt, ql)  và  test/phone.html?...
// role=chu / qlt: dựng 3 người ngoài (gõ tên lúc chốt ca) làm hỗ trợ ở 2 phiếu đã gửi → khung hiện đủ người, mỗi người "1 buổi".
//   A: Tạo tài khoản (mã trống / mã trùng bị chặn) → dòng xanh có tên đăng nhập + mật khẩu tạm do hàm admin cấp, A rời khung, thành nhân viên Thử việc Đang làm,
//      giữ nguyên id (ca cũ vẫn của A), có tài khoản vai nhân viên. C: hàm admin cấp mật khẩu hỏng → vẫn báo đã tạo, chỉ chỗ Cấp mật khẩu tạm. B: Đã nghỉ việc → ẩn.
//   Quản lý tổng chưa có quyền Quản lý nhân viên: không có khung, máy chủ chặn (máy thật: Quản lý tổng có quyền này trong Phân quyền → bài cấp quyền rồi thử tiếp).
// role=ql: trang không mở cho quản lý cơ sở, máy chủ chặn cả ba hàm app_tv_*.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const W = () => `rộng ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`;
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${W()})`);
  const role = new URLSearchParams(location.search).get('role');
  const loiCua = async (f) => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  const KQ = 'Bạn không có quyền thực hiện thao tác này.';
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    const { rpc, sb } = await import('../js/sb.js');
    const mo = async (sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(sel, 250); await sleep(700); };
    const bang = async (t, f = (q) => q) => (await f(sb.from(t).select('*'))).data || [];
    if (role === 'ql') {
      const X = await rpc('app_ca_outsider_add', { p_name: 'Người thử Q' });
      await mo('#root h1, #root .card'); await sleep(500);
      ok(!$('#db-tv') && !$$('[data-tao], [data-nghi]').length && /không có quyền/i.test(txt($('#root'))), `ql: trang Duyệt theo buổi không mở, không có khung người thử việc · ${W()}`);
      const l1 = await loiCua(() => rpc('app_tv_ds')), l2 = await loiCua(() => rpc('app_tv_tao', { p_id: X.id, p_code: 'TV365Q', p_name: 'Người thử Q', p_branch_ids: [1], p_phone: null })), l3 = await loiCua(() => rpc('app_tv_nghi', { p_id: X.id }));
      ok(l1 === KQ && l2 === KQ && l3 === KQ, `ql: máy chủ chặn app_tv_ds / app_tv_tao / app_tv_nghi (${[l1, l2, l3].join(' | ')})`);
      tran('ql');
    } else {
      // ---- dựng: 3 người ngoài, 2 phiếu đã gửi (A ở phiếu 1; B, C ở phiếu 2)
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ov = await rpc('app_ca_overview', { p_date: day }); const pick = []; for (const o of ov) if (!pick.some((x) => x.branch_id === o.branch_id)) pick.push(o);
      const A = await rpc('app_ca_outsider_add', { p_name: 'Người thử A' }), B = await rpc('app_ca_outsider_add', { p_name: 'Người thử B' }), C = await rpc('app_ca_outsider_add', { p_name: 'Người thử C (thử việc)' });
      const mk = async (o, them) => {   // như flow_x2p: mở phiếu, nhận 2 phần, lưu người làm + người ngoài làm hỗ trợ, ảnh, xong 2 phần
        const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
        const R = await rpc('app_ca_get', { p_id: id });
        const staff = (R.staff || []).map((s) => ({ ...s, worked: true, absent_reason: null, time_in: '06:45', time_out: '12:39' }))
          .concat(them.map((x) => ({ employee_id: x.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' })));
        await rpc('app_ca_save', { p_id: id, p: { rev_start: R.rev_start || day + ' 06:45', rev_end: (R.rev_start || '') > day + ' 12:00' ? day + ' 23:30' : day + ' 12:39', reported_transfer: 3000000, total_revenue: 5000000, pos_cash: 2000000, pos_transfer: 3000000,
          cash_counted: 3000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: 0, cups: 50, moves: [], goods: [], handover: [], debts: [], staff } });
        await rpc('app_ca_photo_add', { p_id: id, p_path: 'r/x.jpg', p_kind: 'ipos' });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
        return id;
      };
      const ca1 = await mk(pick[0], [A]), ca2 = await mk(pick[1], [B, C]);
      const st = [(await rpc('app_ca_get', { p_id: ca1 })).status, (await rpc('app_ca_get', { p_id: ca2 })).status];
      ok(A.code !== B.code && st.every((x) => x !== 'dang_chot'), `Dựng 3 người ngoài (${A.code}, ${B.code}, ${C.code}) làm hỗ trợ ở 2 phiếu đã gửi (${st.join(', ')})`);
      const me = await rpc('app_me');
      if (role === 'qlt' && !me.perms?.quan_ly_nhan_vien) {
        await mo('#db-x2 .x2p-board, #db-x2 .alert, #db-x2 .card'); await sleep(800);
        const l1 = await loiCua(() => rpc('app_tv_ds'));
        ok(!$$('#db-tv [data-tv]').length && !txt($('#db-tv')) && l1 === KQ, `qlt chưa có quyền Quản lý nhân viên: không có khung, không báo lỗi; máy chủ chặn (${l1})`);
        me.perms.quan_ly_nhan_vien = true;   // như máy chủ thật: Phân quyền cho Quản lý tổng có Quản lý nhân viên
      }
      const dong = (p) => $(`#db-tv [data-tv="${p.id}"]`);
      await mo(`#db-tv [data-tv="${A.id}"]`);
      ok(!!dong(A) && !!dong(B) && !!dong(C) && /Người thử việc chưa có tài khoản/.test($('#db-tv h3')?.textContent || ''), `${role}: khung tím có A, B, C (${$$('#db-tv [data-tv]').length} người) · ${W()}`);
      const bA = txt(dong(A)?.querySelector('.tv-b')), cs1 = pick[0].branch_code || '';
      ok(/Đã làm 1 buổi/.test(bA) && txt(dong(A)?.querySelector('.tv-n')) === '1 buổi' && bA.includes(`Ca ${pick[0].shift}`) && (!cs1 || bA.includes(cs1)) && /Đã làm 1 buổi/.test(txt(dong(B))) && /Đã làm 1 buổi/.test(txt(dong(C))), `A, B, C mỗi người "1 buổi", A ghi đúng buổi: ${bA}`);
      ok(!!dong(A)?.querySelector(`[data-tao="${A.id}"]`) && !!dong(A)?.querySelector(`[data-nghi="${A.id}"]`), 'Mỗi người có nút Tạo tài khoản cho người này + Đã nghỉ việc');
      tran(`${role}: khung người thử việc`);

      // ---- A: tạo tài khoản
      dong(A).querySelector(`[data-tao="${A.id}"]`).click(); await wait(`#db-tv form[data-f="${A.id}"]`, 50); await sleep(200);
      let f = $(`#db-tv form[data-f="${A.id}"]`), loiF = () => txt(f?.querySelector('.dbs-e:not([hidden])'));
      const gui = async (ms = 900) => { f.requestSubmit ? f.requestSubmit() : f.querySelector('[type=submit]').click(); await sleep(ms); };
      ok(!!f && f.elements.name.value === 'Người thử A' && f.querySelector(`[name=cs][value="${pick[0].branch_id}"]`)?.checked && document.activeElement === f.elements.code, `Bấm Tạo tài khoản: khung mở, tên điền sẵn, cơ sở đã làm tích sẵn, con trỏ ở ô Mã`);
      tran(`${role}: khung tạo tài khoản đang mở`);
      f.elements.code.value = '   '; await gui(300); ok(loiF() === 'Ghi mã nhân viên.' && !!dong(A), `Mã chỉ có dấu cách: báo "${loiF()}", chưa gửi`);   // ô trống hẳn: trình duyệt tự chặn (required)
      const maCu = (await rpc('app_ca_employees')).find((e) => e.id !== A.id && /^[0-9A-Za-z_.-]+$/.test(e.code))?.code;
      f.elements.code.value = String(maCu); await gui(); f = $(`#db-tv form[data-f="${A.id}"]`);
      ok(!!f && loiF() === `Mã ${maCu} đã có người dùng.` && !!dong(A) && !$('#db-tv .tv-ok'), `Mã đã có người dùng: máy chủ chặn, khung còn mở — ${loiF()}`);
      const nFn = window.__LOG.filter((x) => x[0] === 'fn').length;
      f.elements.code.value = 'TV365A'; await gui(1500);
      const okA = $('#db-tv .tv-ok'), fnA = window.__LOG.filter((x) => x[0] === 'fn').slice(nFn);
      ok(!!okA && !okA.classList.contains('tv-mk') && /Đã tạo tài khoản cho TV365A – Người thử A/.test(txt(okA)) && /Tên đăng nhập TV365A · mật khẩu tạm abc12345/.test(txt(okA)), `Tạo xong: dòng xanh — ${txt(okA)}`);
      ok(fnA.length === 1 && fnA[0][1].action === 'temp_password' && Number.isInteger(fnA[0][1].account_id), `Web gọi hàm admin cấp mật khẩu tạm đúng một lần (${JSON.stringify(fnA.map((x) => x[1].action + ':' + x[1].account_id))})`);
      ok(!dong(A) && !!dong(B) && !!dong(C), 'A rời khung, B và C còn');
      { const e = (await bang('employees', (q) => q.eq('id', A.id)))[0] || {}, tk = await bang('accounts', (q) => q.eq('employee_id', A.id)), ce = (await rpc('app_ca_employees')).find((x) => x.id === A.id);
        const h = await rpc('app_ca_helpers'), cs = (await bang('employee_branches', (q) => q.eq('employee_id', A.id))).map((x) => x.branch_id);
        ok(e.code === 'TV365A' && e.rank === 'Thử việc' && e.status === 'Đang làm' && e.pay_cash === false && e.is_outsider === false && e.start_date === day && !!ce && h.active.some((x) => x.id === A.id) && !h.outside.some((x) => x.id === A.id),
          `A thành nhân viên Thử việc Đang làm, giữ id ${A.id} (mã ${e.code}, vào làm ${e.start_date}, ở danh sách nhân viên trong quán)`);
        ok(tk.length === 1 && tk[0].system_role === 'nv' && tk[0].id === fnA[0]?.[1].account_id && cs.includes(pick[0].branch_id), `A có một tài khoản vai nhân viên (id ${tk[0]?.id}), cơ sở ${cs.join(',')}`); }
      tran(`${role}: sau khi tạo tài khoản`);

      // ---- C: hàm admin cấp mật khẩu hỏng → vẫn báo đã tạo tài khoản, chỉ chỗ cấp lại
      const goc = sb.functions.invoke; sb.functions.invoke = async () => { throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); };
      try {
        dong(C).querySelector(`[data-tao="${C.id}"]`).click(); await wait(`#db-tv form[data-f="${C.id}"]`, 50); await sleep(200);
        f = $(`#db-tv form[data-f="${C.id}"]`); ok(f?.elements.name.value === 'Người thử C', `Tên điền sẵn bỏ chữ "(thử việc)": ${f?.elements.name.value}`);
        f.elements.code.value = 'TV365C'; await gui(1500);
      } finally { sb.functions.invoke = goc; }
      const okC = $('#db-tv .tv-ok');
      ok(!!okC && okC.classList.contains('tv-mk') && /Đã tạo tài khoản cho TV365C – Người thử C/.test(txt(okC)) && /Chưa cấp được mật khẩu tạm: Không kết nối được máy chủ/.test(txt(okC)) && /Nhân viên › Tài khoản của người này, bấm Cấp mật khẩu tạm/.test(txt(okC)) && !/abc12345/.test(txt(okC)) && !dong(C),
        `Cấp mật khẩu hỏng: vẫn báo đã tạo, chỉ chỗ cấp lại — ${txt(okC)}`);
      ok((await rpc('app_ca_employees')).some((x) => x.id === C.id && x.code === 'TV365C'), 'C vẫn là nhân viên Đang làm (tài khoản đã tạo)');
      tran(`${role}: báo cấp mật khẩu hỏng`);

      // ---- B: Đã nghỉ việc → ẩn khỏi khung và khỏi danh sách chọn người lúc chốt ca
      dong(B).querySelector(`[data-nghi="${B.id}"]`).click(); await wait(() => !dong(B), 60); await sleep(1200);
      const h = await rpc('app_ca_helpers');
      ok(!dong(B) && h.outside_hidden.some((x) => x.id === B.id) && !h.outside.some((x) => x.id === B.id) && !(await rpc('app_tv_ds')).some((x) => x.id === B.id), `Đã nghỉ việc: B ẩn khỏi khung và khỏi danh sách chọn người (${$$('#db-tv [data-tv]').length} người còn lại)`);
      tran(`${role}: cuối bài`);
    }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'tệp 365: người thử việc chưa có tài khoản', title: `ĐẠT ${r.filter((x) => x.startsWith('ĐẠT')).length} · LỖI ${r.filter((x) => x.startsWith('LỖI')).length} || ${r.join(' || ')}`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
