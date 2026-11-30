// Bài thử 30/11 (tệp 234, anh Tiến chọn "A"): giờ lạ ở phiếu chốt ca — trùng giờ với phiếu khác đã gửi, giờ ngoài ca, đến sớm / về muộn từ 60 phút: báo, xác nhận rồi cho gửi.
// Chạy: index.html?auto=1&confirm=1&role=nv&script=flow_gio234  (role=chu: quản lý tự chốt)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'giờ lạ ở phiếu chốt ca', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(2000);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    for (const m of ['../js/chot_ca_moi.js', '../js/pages/phieu_ca.js']) await Promise.race([import(m).catch(() => 0), sleep(4000)]);
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), LOG = (n) => window.__LOG.filter((x) => x[1] === n);
    const ov = await rpc('app_ca_overview', { p_date: day }), B0 = ov[0].branch_id, B1 = DATA.branches.find((b) => b.id !== B0 && DATA.branch_shifts.some((x) => x.branch_id === b.id)), bc = B1.display_code || B1.code;
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date !== day);
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12 && e.id !== DATA.accounts?.find?.((a) => a.role === 'nv')?.employee_id).slice(0, 4); let nid = 97000;
    // phiếu ĐÃ GỬI ở quán khác cùng ca Chiều: E[1] làm 12:30–17:30
    const mk = (b, shift, staff, status = 'hoan_thanh') => { const id = ++nid; DATA.shift_reports.push({ id, branch_id: b, work_date: day, shift, status, recon_status: 'chua', created_by: 1, updated_at: day }); staff.forEach(([e, a, z, w = 1]) => DATA.shift_report_staff.push({ id: ++nid, report_id: id, employee_id: e.id, source: 'ho_tro', worked: w, time_in: a, time_out: z })); return id; };
    mk(B1.id, 'Chiều', [[E[1], '12:30', '17:30'], [E[2], '12:30', '17:30', 0]]);
    const id = await rpc('app_ca_open', { p_branch: B0, p_date: day, p_shift: 'Chiều' });
    DATA.shift_report_staff = DATA.shift_report_staff.filter((x) => x.report_id !== id); DATA.shift_report_staff.push({ id: ++nid, report_id: id, employee_id: E[0].id, source: 'lich', role: '', worked: 1 }, { id: ++nid, report_id: id, employee_id: E[1].id, source: 'ho_tro', role: '', worked: 1, time_in: '12:30', time_out: '17:30' }, { id: ++nid, report_id: id, employee_id: E[2].id, source: 'ho_tro', role: '', worked: 1, time_in: '12:30', time_out: '17:30' });
    const moPhieu = async () => { location.hash = '#/__tam'; await sleep(250); location.hash = '#/ca/phieu?id=' + id; await wait('#cm-claim, .cm-person', 200); await sleep(900); $$('dialog[open]').forEach((d) => d.close()); };
    const P = (e) => $$('.cm-person').find((x) => txt($('strong', x)).startsWith(e.code + ' ')), box = (e) => $('[data-gio-box]', P(e)), tick = (e) => $('[data-gio-ok]', P(e));
    const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const gio = async (e, a, z) => { const [i, o] = $$('[data-t]', P(e)); if (a != null) setv(i, a); if (z != null) setv(o, z); await sleep(250); };
    const err = () => txt($('#cm-err')), step = () => $$('.sc-steps button').findIndex((b) => b.getAttribute('aria-current') === 'step'), next = async () => { $('#cm-next').click(); await sleep(1100); }, lui = async () => { $('[data-shift-step="0"]').click(); await sleep(900); };
    const bat = async (e, v = true) => { const c = tick(e); c.checked = v; c.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); };

    await moPhieu(); $('#cm-claim').click(); await wait('.cm-person', 150); await sleep(1300); $$('dialog[open]').forEach((d) => d.close());
    // ---- trùng giờ với phiếu quán khác đã gửi
    ok(txt(box(E[1])).includes(`Đang ghi làm ở ${bc} ca Chiều 12:30–17:30, trùng 5 giờ.`) && tick(E[1]) && !tick(E[1]).checked && /Đúng giờ này, đã xem lại/.test(txt(box(E[1]))), `1. mở phiếu: báo trùng giờ ngay dưới ô giờ, có ô tích xác nhận (${txt(box(E[1]))})`);
    ok(box(E[0]) && !txt(box(E[0])) && !txt(box(E[2])), '2. người giờ thường, và người ở phiếu kia ghi là NGHỈ: không báo'); tran('2b');
    { const c = LOG('app_ca_gio_khac').pop()?.[2]; ok(c?.p_id === id && [E[0].id, E[1].id, E[2].id].every((x) => c.p_emps.includes(x)) && c.p_emps.length === 3, `3. chỉ hỏi máy chủ giờ của người trong phiếu (${JSON.stringify(c)})`); }
    await next(); ok(step() === 0 && err().includes(`Bước Nhân viên: xem lại giờ của ${E[1].name}`) && /trùng 5 giờ/.test(err()) && /Đúng giờ này/.test(err()), `4. chưa xác nhận: không sang bước sau (${err()})`); tran('4b');
    await bat(E[1]); ok(!err(), `5. tích xác nhận: câu báo tự mất (${err()})`); await next(); ok(step() === 1, `6. xác nhận rồi: sang được bước Bàn giao (bước ${step() + 1} · ${err()})`);
    await lui(); ok(tick(E[1])?.checked && txt(box(E[1])).includes('trùng 5 giờ'), '7. quay lại bước Nhân viên: dấu xác nhận còn, lời báo còn');
    // ---- đổi giờ thì phải xem lại
    await gio(E[1], '13:00', null); ok(!tick(E[1]).checked && /trùng 4 giờ 30 phút/.test(txt(box(E[1]))), `8. đổi giờ: dấu cũ tự bỏ, số trùng tính lại (${txt(box(E[1]))})`); await next(); ok(step() === 0 && /xem lại giờ/.test(err()), '9. đổi giờ chưa xác nhận lại: không sang');
    await gio(E[1], '12:30', null); ok(tick(E[1]).checked, '10. trả về đúng giờ đã xác nhận: không phải xác nhận lại'); await gio(E[1], '17:30', '17:31'); ok(!txt(box(E[1])).includes('trùng'), `11. sửa hết trùng: lời báo trùng mất (${txt(box(E[1]))})`); await gio(E[1], '12:30', '17:30');
    // ---- ngoài ca, dài bất thường
    await gio(E[0], '18:00', '22:00'); ok(/Giờ 18:00–22:00 không thuộc ca Chiều \(\d\d:\d\d–\d\d:\d\d\)/.test(txt(box(E[0]))) && tick(E[0]), `12. giờ ngoài ca (${txt(box(E[0]))})`); await next(); ok(step() === 0 && err().includes(E[0].name), '13. chưa xác nhận: không sang'); { const day2 = $('.sc-block'); day2.style.paddingBottom = '1400px'; scrollTo(0, document.body.scrollHeight); await sleep(150); await next(); await sleep(500); const c = tick(E[0]).getBoundingClientRect(), d = $('.cm-nav').getBoundingClientRect(); ok(c.top >= 0 && c.bottom <= innerHeight && !(c.bottom > d.top && c.top < d.bottom), `13b. màn hình cuộn tới ô tích chưa xác nhận, không bị thanh nút che (ô tích ${Math.round(c.top)}–${Math.round(c.bottom)}, thanh nút ${Math.round(d.top)}, màn hình ${innerHeight})`); day2.style.paddingBottom = ''; }
    await gio(E[0], '12:30', '23:00'); ok(/Về 23:00, muộn hơn giờ ca/.test(txt(box(E[0]))) && !/không thuộc ca/.test(txt(box(E[0]))), `14. về muộn bất thường (${txt(box(E[0]))})`); await gio(E[0], '10:00', '17:30'); ok(/Đến 10:00, sớm hơn giờ ca/.test(txt(box(E[0]))), `15. đến sớm bất thường (${txt(box(E[0]))})`); tran('15b');
    await gio(E[0], '12:30', '00:30'); ok(!txt(box(E[0])), '16. giờ ngược: để câu chặn cũ lo, không báo thêm'); await next(); ok(step() === 0 && /phải sau giờ đến/.test(err()), `17. giờ ngược vẫn chặn như cũ (${err()})`);
    await gio(E[0], '12:30', '17:30'); ok(!txt(box(E[0])), '18. giờ thường trở lại: hết báo');
    // ---- nghỉ, bỏ người
    { const nghi = $('[data-v="0"]', P(E[1])); nghi.click(); await sleep(400); ok(!box(E[1]) && !tick(E[1]), '19. chuyển sang Nghỉ: không còn khung báo'); $('[data-reason]', P(E[1])).value = 'ốm'; $('[data-reason]', P(E[1])).dispatchEvent(new Event('input', { bubbles: true })); await sleep(200); $('[data-v="1"]', P(E[1])).click(); await sleep(400); ok(/trùng 5 giờ/.test(txt(box(E[1]))), '20. chuyển lại Có làm: báo lại'); }
    // ---- gõ giờ không làm mất con trỏ
    { const i = $$('[data-t]', P(E[0]))[1]; i.focus(); setv(i, '19:00'); await sleep(250); ok(document.activeElement === i && i.isConnected && /muộn hơn giờ ca/.test(txt(box(E[0]))), '21. đang gõ giờ: lời báo hiện mà ô giờ không bị vẽ lại, con trỏ còn nguyên'); await gio(E[0], null, '17:30'); }
    // ---- phiếu quán kia gửi SAU khi mình đã mở: bấm đi tiếp thì hỏi lại máy chủ
    await bat(E[1]); mk(B1.id, 'Tối', [[E[0], '17:00', '23:00']]); { const n0 = LOG('app_ca_gio_khac').length; await next(); ok(LOG('app_ca_gio_khac').length === n0 + 1 && step() === 0 && /Đang ghi làm ở .* ca Tối 17:00–23:00, trùng 30 phút/.test(txt(box(E[0]))) && err().includes(E[0].name), `22. phiếu kia vừa gửi: bấm đi tiếp thì thấy, phải xác nhận (${txt(box(E[0]))})`); }
    await bat(E[0]); await next(); ok(step() === 1, `23. xác nhận cả hai người: đi tiếp (${err()})`);
    // ---- mở lại trang: dấu xác nhận còn (cùng máy)
    await moPhieu(); await lui(); ok(tick(E[0])?.checked && tick(E[1])?.checked, `24. tải lại trang: dấu xác nhận còn (${tick(E[0])?.checked} ${tick(E[1])?.checked})`);
    // ---- nhảy bước bằng thanh trên: vẫn không qua được Kiểm tra
    await bat(E[0], false); $('[data-shift-step="2"]').click(); await sleep(900); ok(step() === 2, '25. nhảy thẳng sang bước Tiền được'); await next(); ok(step() === 2 && err().includes(`Bước Nhân viên: xem lại giờ của ${E[0].name}`), `26. nhưng chưa xác nhận giờ thì không qua được bước Tiền (${err()})`); tran('26b');
    await lui(); await bat(E[0]);
    // ---- thêm người làm hộ: hỏi luôn giờ của người mới
    mk(B1.id, 'Sáng', [[E[3], '06:45', '13:30']]); { const n0 = LOG('app_ca_gio_khac').length; $('[data-hp="in"]').click(); await wait(() => $('[data-add-emp]'), 60); const b = $(`[data-add-emp="${E[3].id}"]`); ok(!!b, '27. có người để thêm'); b.click(); await wait(() => LOG('app_ca_gio_khac').length > n0, 40); await sleep(400); ok(LOG('app_ca_gio_khac').pop()[2].p_emps.includes(E[3].id), '28. thêm người làm hộ: hỏi giờ của người đó'); await gio(E[3], '12:30', '17:30'); ok(/ca Sáng 06:45–13:30, trùng 1 giờ/.test(txt(box(E[3]))), `29. người mới thêm bị trùng: báo (${txt(box(E[3]))})`); $('[data-rm]', P(E[3])).click(); await sleep(400); }
    // ---- lưu xuống máy chủ không có gì lạ
    await next(); { const s = LOG('app_ca_save').pop()[2].p.staff; ok(step() === 1 && s.length === 3 && s.every((x) => Object.keys(x).join() === 'employee_id,source,role,worked,time_in,time_out,absent_reason,note,cash_paid'), `30. nội dung lưu không đổi: không thêm trường nào (${Object.keys(s[0]).join()})`); }
    // ---- máy chủ chưa có hàm / mạng lỗi: vẫn chốt ca được, vẫn báo giờ ngoài ca
    await lui(); window.__KO234 = true; await moPhieu(); await lui(); ok(!txt(box(E[1])).includes('trùng'), '31. máy chủ chưa có hàm: không báo trùng'); await gio(E[0], '18:00', '22:00'); ok(/không thuộc ca/.test(txt(box(E[0]))), '32. vẫn báo giờ ngoài ca'); await gio(E[0], '12:30', '17:30'); await next(); ok(step() === 1, `33. vẫn đi tiếp được (${err()})`); window.__KO234 = false;
    // ---- máy chủ chậm: không treo
    await lui(); window.__CHAM234 = 9000; { const t = Date.now(); $('#cm-next').click(); await wait(() => step() === 1 || err(), 70); ok(Date.now() - t < 6500 && step() === 1, `34. máy chủ trả lời chậm: không đợi quá lâu, vẫn đi tiếp (${Date.now() - t} ms, bước ${step() + 1})`); } window.__CHAM234 = 0;
    ok(!window.__ERR.length, `35. không có lỗi trang (${window.__ERR.slice(0, 2).join(' | ')})`);
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  xong();
};
