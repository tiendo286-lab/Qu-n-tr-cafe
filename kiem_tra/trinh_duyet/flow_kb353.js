// Bài thử 23/12 (tệp 353 — khoá bảng còn sót): 4 trang cài đặt KHÔNG còn ghi thẳng bảng, mỗi lần lưu là một hàm app_* của máy chủ;
// trình duyệt không còn tự gọi app_log; máy chủ từ chối thì hiện câu báo và trả ô về số cũ.
//   Chi nhánh, ca & vai trò (#/quan-ly/chi-nhanh) · Định biên (#/quan-ly/dinh-bien) · Lịch cố định (#/quan-ly/lich-co-dinh) · Cài đặt Order ca (#/quan-ly/gio-order)
// Chạy: index.html?auto=1&confirm=1&kbwin=1&role=chu&script=flow_kb353 và test/phone.html?...   (kbwin=1: xem kb_gia.js)
//       role=ql / role=nv: không có quyền → không vào được 4 trang, không lệnh ghi nào.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; let hoi = []; window.confirm = (m) => { hoi.push(m); return true; }; window.alert = (m) => hoi.push('ALERT ' + m);
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(300); return x; };
  const RPC = (n) => window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === n), cuoi = (n) => RPC(n).slice(-1)[0]?.[2];
  const GHI = () => window.__LOG.filter((x) => ['insert', 'upsert', 'update', 'delete'].includes(x[0]));   // lệnh ghi thẳng bảng
  const doi = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  const bao = () => txt($('#saved-indicator')), gia = (ten, cau) => { window.__RPC_HOOK = (nm) => { if (nm === ten) throw new Error(cau); }; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const role = new URLSearchParams(location.search).get('role');
    const g0 = GHI().length, l0 = RPC('app_log').length;
    if (role !== 'chu') {   // vai giả lập khác không có quyền 'sua_danh_muc' / 'cai_gio_order'
      for (const h of ['#/quan-ly/chi-nhanh', '#/quan-ly/dinh-bien', '#/quan-ly/lich-co-dinh', '#/quan-ly/gio-order']) {
        await di(h, () => false); await sleep(400);
        ok(!$('.br-row') && !$('.staff-input') && !$('#add-form') && !$('.week-win') && !$('#rule-form'), `0. vai ${role} không vào được ${h}`);
      }
      ok(GHI().length === g0, '0. không có lệnh ghi thẳng bảng nào');
      throw 'bo';
    }
    // ---------- A. Chi nhánh, ca & vai trò
    ok(await di('#/quan-ly/chi-nhanh', '.br-row'), 'A0. mở trang Chi nhánh');
    const row = $('.br-row'), bid = +row.dataset.id, ten = $('[data-f=name]', row), cu = ten.value;
    doi(ten, cu + ' mới'); await sleep(400);
    let a = cuoi('app_save_branch');
    ok(a && a.p_id === bid && a.p_name === cu + ' mới' && a.p_code === $('[data-f=code]', row).value && /hoạt động/.test(a.p_status) && T.branches.find((b) => b.id === bid).name === cu + ' mới' && /Đã lưu/.test(bao()), `A1. sửa tên chi nhánh → một lệnh app_save_branch (${JSON.stringify(a)})`);
    gia('app_save_branch', 'Mã chi nhánh XX đã có.'); doi(ten, cu); await sleep(400); ok(/Mã chi nhánh XX đã có/.test(bao()), `A2. máy chủ từ chối → hiện câu báo (${bao()})`); window.__RPC_HOOK = null;
    doi(ten, cu); await sleep(400); ok(T.branches.find((b) => b.id === bid).name === cu, 'A3. sửa lại tên cũ');
    const n0 = $$('.br-row').length, k0 = RPC('app_save_branch').length, f = $('#add-br'); f.code.value = 'KB3'; f.name.value = 'Thử khoá bảng'; f.requestSubmit();
    await wait(() => $$('.br-row').length === n0 + 1); await sleep(300);
    a = cuoi('app_save_branch'); const moi = T.branches.find((b) => b.code === 'KB3');
    ok(RPC('app_save_branch').length === k0 + 1 && a.p_id === null && a.p_code === 'KB3' && a.p_name === 'Thử khoá bảng' && !!moi, 'A4. thêm chi nhánh → MỘT lệnh app_save_branch (p_id = null)');
    ok(moi && T.branch_shifts.filter((x) => x.branch_id === moi.id).length === T.shifts.length && $$('.br-row').some((x) => +x.dataset.id === moi.id), 'A5. chi nhánh mới có đủ dòng giờ ca, hiện trong bảng');
    const o = moi && $(`.bs-cell[data-b="${moi.id}"]`), gio = o && $('[data-f=start_time]', o), ket = o && $('[data-f=end_time]', o);
    if (o) {
      if (!ket.value) ket.value = '12:00'; doi(gio, '07:15'); await sleep(400); a = cuoi('app_save_branch_shift');
      const d = T.branch_shifts.find((x) => x.branch_id === moi.id && x.shift_id === +o.dataset.s);
      ok(a && a.p_branch === moi.id && a.p_shift === +o.dataset.s && a.p_start === '07:15' && typeof a.p_enabled === 'boolean' && d.start_time === '07:15' && /Đã lưu/.test(bao()), `A6. sửa giờ ca → app_save_branch_shift (${JSON.stringify(a)})`);
      const k1 = RPC('app_save_branch_shift').length; doi(gio, '7h'); await sleep(300); ok(RPC('app_save_branch_shift').length === k1 && /giờ:phút/.test(bao()), 'A7. giờ sai dạng → báo, không gửi');
    } else r.push('LỖI A6. không thấy ô giờ ca của chi nhánh mới');
    tran('A');
    // ---------- B. Định biên
    if (await di('#/quan-ly/dinh-bien', '.staff-input')) {
      const i = $('.staff-input'), v0 = i.value, v1 = String((Number(v0) + 1) % 51), blk = i.closest('.staff-block'), tong = () => txt($(`.total-cell[data-weekday="${i.dataset.weekday}"]`, blk)), t0 = Number(tong());
      doi(i, v1); await sleep(400); a = cuoi('app_staffing_save');
      const d = T.staffing_requirements.find((x) => x.branch_id === a?.p_branch && x.weekday === a?.p_weekday && x.shift === a?.p_shift && x.role === a?.p_role);
      ok(a && Number.isInteger(a.p_branch) && a.p_weekday === +i.dataset.weekday && a.p_shift === i.dataset.shift && a.p_role === i.dataset.role && a.p_count === +v1 && d?.required_count === +v1 && /Đã lưu/.test(bao()), `B1. sửa định biên → app_staffing_save (${JSON.stringify(a)})`);
      ok(Number(tong()) === t0 + (+v1 - +v0), `B2. dòng Tổng tính lại (${t0} → ${tong()})`);
      gia('app_staffing_save', 'Bạn không có quyền thực hiện thao tác này.'); doi(i, String((Number(v1) + 1) % 51)); await sleep(400);
      ok(i.value === v1 && /không có quyền/.test(bao()) && d.required_count === +v1, 'B3. máy chủ từ chối → ô về số cũ, hiện câu báo'); window.__RPC_HOOK = null;
      const k2 = RPC('app_staffing_save').length; doi(i, '99'); await sleep(300); ok(RPC('app_staffing_save').length === k2 && i.value === v1, 'B4. số ngoài 0–50 → không gửi');
      doi(i, v0); await sleep(300); tran('B');
    } else r.push('LỖI B. không mở được trang Định biên');
    // ---------- C. Lịch cố định
    if (await di('#/quan-ly/lich-co-dinh', '#add-form')) {
      const sel = $('#add-emp'), ung = [...sel.options].find((x) => x.value), m0 = (T.fixed_schedule_members || []).length;
      if (ung) {
        const eid = +ung.value, h0 = $$('.rm-emp').length; sel.value = ung.value; $('#add-form').requestSubmit();
        await wait(() => $$('.rm-emp').length === h0 + 1); await sleep(300); a = cuoi('app_fixed_add');
        ok(a && a.p_emp === eid && T.fixed_schedule_members.length === m0 + 1 && T.fixed_schedule_members.some((x) => x.employee_id === eid), 'C1. thêm người vào lịch cố định → app_fixed_add');
      } else r.push('ĐẠT C1. (không còn nhân viên để thêm — bỏ qua)');
      const c = $$('.fixed-cell').find((x) => !x.value && [...x.options].some((y) => y.value));
      if (c) {
        const v = [...c.options].find((y) => y.value).value, [b, vt] = v.split('|'), la = (x) => x.employee_id === +c.dataset.emp && x.weekday === +c.dataset.weekday && x.shift === c.dataset.shift, tg = () => Number(txt($('#total-fixed'))), t0 = tg();
        doi(c, v); await sleep(400); a = cuoi('app_fixed_cell_save');
        ok(a && a.p_emp === +c.dataset.emp && a.p_weekday === +c.dataset.weekday && a.p_shift === c.dataset.shift && a.p_branch === +b && a.p_role === vt && T.fixed_schedule_entries.some((x) => la(x) && x.branch_id === +b && x.role === vt) && c.classList.contains('filled') && tg() === t0 + 1, `C2. chọn một ô → app_fixed_cell_save (${JSON.stringify(a)})`);
        gia('app_fixed_cell_save', 'Chưa lưu: nhân viên này đã có ca khác trùng giờ. Bỏ ô kia trước.'); doi(c, ''); await sleep(400);
        ok(c.value === v && /Chưa lưu/.test(bao()) && T.fixed_schedule_entries.some(la) && tg() === t0 + 1, 'C3. máy chủ từ chối → ô giữ như cũ, hiện câu báo'); window.__RPC_HOOK = null;
        doi(c, ''); await sleep(400); a = cuoi('app_fixed_cell_save');
        ok(a && a.p_branch === null && a.p_role === null && !T.fixed_schedule_entries.some(la) && !c.classList.contains('filled') && tg() === t0, 'C4. để trống ô → app_fixed_cell_save với p_branch = null');
      } else r.push('LỖI C2. không có ô lịch cố định nào chọn được');
      tran('C');
    } else r.push('LỖI C. không mở được trang Lịch cố định');
    // ---------- D. Cài đặt Order ca
    const w = { ...T.weeks[0], id: 9353, start_date: '2099-06-01', end_date: '2099-06-07' }; T.weeks.push(w);
    if (await di('#/quan-ly/gio-order', `.week-win[data-id="${w.id}"]`)) {
      let fm = $(`.week-win[data-id="${w.id}"]`); ok(!$('.reset-win', fm), 'D0. tuần chưa có giờ riêng: không có nút Về mặc định');
      hoi = []; const k3 = RPC('app_order_week_window_save').length; fm.open_at.value = '2099-05-28T08:00'; fm.close_at.value = '2099-05-27T08:00'; fm.requestSubmit(); await sleep(400);
      ok(RPC('app_order_week_window_save').length === k3 && hoi.some((m) => /Giờ hết hạn phải sau giờ mở/.test(m)), 'D1. hết hạn trước giờ mở → báo, không gửi');
      fm.open_at.value = '2099-05-25T08:00'; fm.close_at.value = '2099-05-28T22:00'; fm.requestSubmit();
      await wait(() => $(`.week-win[data-id="${w.id}"] .reset-win`)); await sleep(300); a = cuoi('app_order_week_window_save');
      const d = () => T.week_order_windows.find((x) => x.week_id === w.id);
      ok(a && a.p_week === w.id && a.p_open === '2099-05-25T08:00' && a.p_close === '2099-05-28T22:00' && d()?.open_at === '2099-05-25T08:00', `D2. lưu giờ riêng của tuần → app_order_week_window_save (${JSON.stringify(a)})`);
      const nut = $(`.week-win[data-id="${w.id}"] .reset-win`);
      if (nut) { nut.click(); await wait(() => !$(`.week-win[data-id="${w.id}"] .reset-win`)); await sleep(300); a = cuoi('app_order_week_window_del'); ok(a && a.p_week === w.id && !d(), 'D3. Về mặc định → app_order_week_window_del'); }
      else r.push('LỖI D3. không thấy nút Về mặc định (chạy thiếu &kbwin=1?)');
      tran('D');
      // người có quyền Cài giờ order nhưng không phải Chủ (vd Quản lý tổng) thấy khung "Lặp lại hằng tuần"
      const { state } = await import('../js/app.js'); const vai = state.me.role; state.me.role = 'ql_tong';
      try {
        if (await di('#/quan-ly/gio-order', '#rule-form')) {
          const rf = $('#rule-form'); hoi = []; rf.open_time.value = '09:15'; rf.requestSubmit(); await sleep(600); a = cuoi('app_order_rule_save');
          const st = (k) => T.settings.find((x) => x.key === k)?.value;
          ok(a && a.p_open_dow === +rf.open_dow.value && a.p_open_time === '09:15' && a.p_close_dow === +rf.close_dow.value && /^\d\d:\d\d$/.test(a.p_close_time) && st('order_open_time') === '09:15' && st('order_close_time') === a.p_close_time, `D4. lưu giờ lặp lại hằng tuần → app_order_rule_save (${JSON.stringify(a)})`);
          await wait('#rule-form'); const k4 = RPC('app_order_rule_save').length; hoi = []; $('#rule-form').open_time.value = '25:00'; $('#rule-form').requestSubmit(); await sleep(300);
          ok(RPC('app_order_rule_save').length === k4 && hoi.some((m) => /Giờ không hợp lệ/.test(m)), 'D5. giờ sai dạng → báo, không gửi'); tran('D4');
        } else r.push('LỖI D4. không thấy khung Lặp lại hằng tuần');
      } finally { state.me.role = vai; }
    } else r.push('LỖI D. không mở được trang Cài đặt Order ca');
    T.weeks = T.weeks.filter((x) => x.id !== w.id);
    // ---------- cả 4 trang
    ok(GHI().length === g0, `E1. không còn lệnh ghi thẳng bảng nào (${GHI().slice(g0).map((x) => x[0] + ' ' + x[1]).join(', ') || 'không'})`);
    ok(RPC('app_log').length === l0, 'E2. trình duyệt không tự gọi app_log (máy chủ tự ghi LOG)');
  } catch (e) { if (e !== 'bo') r.push('LỖI flow: ' + e.message + ' ' + String(e.stack).slice(0, 300)); }
  window.__RPC_HOOK = null;
  const er = (window.__ERR || []).filter((e) => !/404/.test(e)); if (er.length) r.push('LỖI console: ' + er.slice(0, 3).join(' | '));
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'kb353', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong, text: r.filter((m) => m.startsWith('ĐẠT')).join(' · ') });
};
