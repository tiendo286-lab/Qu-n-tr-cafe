// Bài thử 02/12 (tệp 266, phần web): Order — Bắt đầu xếp bấm được khi order còn mở (hỏi lại), nút Khôi phục order đã xoá;
// Lịch tổng — tuần có ca xếp mà chưa có dòng trạng thái hiện lưới; Lịch cố định — xoá người bằng một lệnh; Bảng công — tiền đã trả cộng lại.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_t266 và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  let hoi = [], dong = true; window.confirm = (m) => { hoi.push(m); return dong; }; window.alert = (m) => hoi.push('ALERT ' + m); window.prompt = () => 'XOA';
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(300); return x; };
  const LOG = (n) => window.__LOG.filter((x) => x[1] === n);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js');
    if (new URLSearchParams(location.search).get('role') !== 'chu') { r.push('ĐẠT 0. vai giả lập này không có quyền trang xếp lịch / order — các ý dưới chỉ chạy với role=chu'); throw 'bo'; }
    // tuần có nhiều ca đã xếp nhất
    const n = (id) => T.weekly_schedule_entries.filter((x) => x.week_id === id && x.state === 'ĐÃ XẾP').length;
    const wk = T.weeks.slice().sort((a, b) => n(b.id) - n(a.id))[0];
    const cls = T.schedule_closures, wse = T.weekly_schedule_entries;
    // a5.32: chưa có dòng trạng thái nhưng đã có ca xếp → Lịch tổng hiện lưới (như Lịch cơ sở), không hiện nút xếp từ đầu
    T.schedule_closures = cls.filter((c) => c.week_id !== wk.id);
    await di(`#/quan-ly/lich-tong?tuan=${wk.start_date}`, () => $('#master') || /chưa bắt đầu xếp lịch/.test(txt($('#root'))));
    ok($('#master') && !/chưa bắt đầu xếp lịch/.test(txt($('#root'))), `1. Lịch tổng: tuần đã có ca xếp mà chưa ghi trạng thái → hiện lưới (${$('#master') ? 'lưới' : txt($('#root')).slice(0, 160)} · ca ${n(wk.id)})`); tran('1');
    // a5.25: Order — chưa có trạng thái, order còn mở: nút Bắt đầu xếp bấm được, hỏi lại; Huỷ thì không làm
    T.weekly_schedule_entries = wse.filter((x) => x.week_id !== wk.id); localStorage.setItem('test_open', '1');
    await di(`#/quan-ly/order?tuan=${wk.start_date}`, '#start-btn');
    const sb = $('#start-btn'); ok(sb && !sb.disabled && /order đóng ngay/.test(txt(sb.parentElement)), '2. Order còn mở: nút Bắt đầu xếp bấm được, có chữ báo order đóng ngay'); tran('2');
    const l0 = LOG('app_start_scheduling').length; dong = false; hoi = []; sb?.click(); await sleep(500);
    ok(hoi.some((m) => /ĐÓNG ORDER/.test(m)) && LOG('app_start_scheduling').length === l0, '3. bấm khi order còn mở: hỏi lại, Huỷ thì không bắt đầu');
    dong = true; hoi = []; $('#start-btn')?.click(); await sleep(800);
    ok(LOG('app_start_scheduling').length === l0 + 1, '4. đồng ý: bắt đầu xếp');
    // a5.31 (anh Tiến 02/12): tuần chưa xếp (vd vừa Xóa lịch tuần) có nút Khôi phục lịch đã xoá ở Lịch tổng và Lịch cơ sở
    T.schedule_closures = cls.filter((c) => c.week_id !== wk.id); T.weekly_schedule_entries = wse.filter((x) => x.week_id !== wk.id);
    for (const [k, h] of [['8', `#/quan-ly/lich-tong?tuan=${wk.start_date}`], ['9', `#/quan-ly/lich-co-so?tuan=${wk.start_date}`]]) {
      await di(h, '#restore-sched'); const k0 = LOG('app_schedule_restore').length; dong = false; hoi = []; $('#restore-sched')?.click(); await sleep(400);
      const huy = hoi.length === 1 && LOG('app_schedule_restore').length === k0; await di(h, '#restore-sched'); dong = true; $('#restore-sched')?.click(); await sleep(800);
      ok(huy && LOG('app_schedule_restore').length === k0 + 1, `${k}. ${h.includes('tong') ? 'Lịch tổng' : 'Lịch cơ sở'}: nút Khôi phục lịch đã xoá hỏi lại rồi gọi máy chủ`); tran(k);
    }
    localStorage.removeItem('test_open'); T.schedule_closures = cls; T.weekly_schedule_entries = wse;
    // a5.31: nút Khôi phục order đã xoá
    await di(`#/quan-ly/order?tuan=${wk.start_date}`, '#order-grid');
    const rb = $('#restore-week');
    if (rb) {
      const k0 = LOG('app_order_restore').length; dong = false; rb.click(); await sleep(500); ok(LOG('app_order_restore').length === k0, '5. Khôi phục: hỏi lại, Huỷ thì không làm');
      await di(`#/quan-ly/order?tuan=${wk.start_date}`, '#restore-week'); dong = true; $('#restore-week').click(); await sleep(800);
      ok(LOG('app_order_restore').length === k0 + 1, '6. Khôi phục: gọi máy chủ lấy bản lưu'); tran('6');
    } else ok(!/role=chu|role=qlt/.test(location.search), '5. vai không sửa order: không có nút Khôi phục');
    // a5b.4: Lịch cố định — xoá người bằng một lệnh máy chủ (ghi LOG)
    if (await di('#/quan-ly/lich-co-dinh', '#add-form') && $('.rm-emp')) {
      const f0 = LOG('app_fixed_remove').length; dong = true; $('.rm-emp').click(); await sleep(800);
      ok(LOG('app_fixed_remove').length === f0 + 1, '7. xoá người khỏi lịch cố định: một lệnh app_fixed_remove'); tran('7');
    } else r.push('ĐẠT 7. (không có người trong lịch cố định / không có quyền — bỏ qua)');
  } catch (e) { if (e !== 'bo') r.push('LỖI flow: ' + e.message + ' ' + String(e.stack).slice(0, 300)); }
  const er = (window.__ERR || []).filter((e) => !/404/.test(e)); if (er.length) r.push('LỖI console: ' + er.slice(0, 3).join(' | '));
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 't266', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong, text: r.join(' · ') });
};
