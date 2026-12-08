// Bài thử 30/11 (tệp 227 + 228): giờ công đúng, chặn duyệt khi giờ sai, chuyển quán không phải duyệt, nhiều người thay, trừ cả ca, Duyệt cả buổi, trang Giờ cần sửa.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_qt227  (role=qlt, ql, nv)  và  test/phone.html?...
import { chon } from './chon_buoi.js';   // 30/11: chọn buổi bằng thanh chọn ngày
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 3), bc = (i) => B[i].display_code || B[i].code;
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40); let id = 98000, sid = 980000;
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([e, source, worked, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: typeof e === 'number' ? e : E[e.i].id, source, worked: worked ? 1 : 0, time_in: a || null, time_out: z || null, absent_reason: worked ? null : 'nghỉ' })); return n; };
    const e = (i) => ({ i }), N = (i) => [e(i), 'lich', 0], L = (i, a, z) => [e(i), 'lich', 1, a, z], H = (i, a, z) => [e(i), 'ho_tro', 1, a, z];
    const T = ['17:30', '23:00'], S = ['06:45', '12:30'];
    // TỐI: vòng ba cơ sở (0→1→2→0) + đổi thẳng 1↔2 + người 5 nghỉ thật ở cơ sở 1
    const t0 = mk(0, 'Tối', [L(6, ...T), N(0), H(2, ...T)]), t1 = mk(1, 'Tối', [N(1), N(5), N(3), H(0, ...T), H(4, ...T)]), t2 = mk(2, 'Tối', [N(2), N(4), H(1, ...T), H(3, ...T)]);
    // CHIỀU: người 7 nghỉ, 8 và 9 chia nhau thay; người 21 nghỉ ca này, làm ngoài lịch ca Sáng (gợi ý đổi ca); người 23 làm đủ 3 ca
    const c0 = mk(0, 'Chiều', [N(7), H(8, '12:30', '14:30'), H(9, '14:30', '17:30')]), c1 = mk(1, 'Chiều', [L(10, '12:30', '17:30'), N(21), L(23, '12:30', '17:30')]);
    // SÁNG: người 11 ghi ở hai cơ sở; người 12 nghỉ ở cơ sở 1; người 13 gõ nhầm giờ về ở ca ĐÃ Hoàn thành; người 14 đã duyệt là nghỉ nhưng làm ở cơ sở 1
    const s0 = mk(0, 'Sáng', [L(11, ...S), L(15, ...S), H(21, ...S)]), s1 = mk(1, 'Sáng', [N(12), H(11, ...S), H(14, ...S), L(23, ...S)]), s2 = mk(2, 'Sáng', [L(13, '06:45', '00:30'), N(14)], 'hoan_thanh');
    DATA.shift_report_staff.push({ id: ++sid, report_id: t1, employee_id: E[23].id, source: 'lich', worked: 1, time_in: T[0], time_out: T[1] });
    DATA.shift_covers.push({ id: 97001, report_id: s2, absent_id: E[14].id, helper_id: null, helper_name: null, reason: 'ma_chay', hours: 0, x2: false, fine: 0, deduct_hours: 0 }); DATA.cover_reviews[s2] = { set_at: day, ok_at: day };
    // FULL TIME: người 16 (và chính người đăng nhập nếu là nhân viên) ghi trọn giờ ở cả hai phiếu
    const me = (await rpc('app_me').catch(() => null)) || {}; const ftId = role === 'nv' && me.employee_id ? me.employee_id : E[16].id;
    [c1, t1].forEach((x) => DATA.shift_report_staff.push({ id: ++sid, report_id: x, employee_id: ftId, source: 'lich', worked: 1, time_in: '15:00', time_out: '23:00' }));
    const st = async (x) => (await rpc('app_cv_get', { p_id: x })).state, LOG = (n) => window.__LOG.filter((x) => x[1] === n);

    window.__LICHDOI = [s1];
    if (role === 'nv') {
      location.hash = '#/cua-toi/cong'; await wait('.cg-k', 100); await sleep(500); const t = txt($('#root'));
      const rows = $$('.cg-s').filter((x) => /FULL TIME/i.test(txt(x)));
      ok(rows.length === 2 && rows.some((x) => /2,5 giờ/.test(txt(x))) && rows.some((x) => /5,5 giờ/.test(txt(x))), `n1. Công của tôi: FULL TIME chia 2,5 + 5,5 giờ (${rows.map(txt).join(' | ')})`);
      ok(/cả ca theo lịch/.test(t) && !/đúng số giờ người thay/.test(t), 'n2. lời giải thích trừ cả ca'); tran('n3');
    } else if (role === 'ql') {
      location.hash = '#/quan-ly/gio-can-sua'; await sleep(1200);
      ok(!$('#gs-page') && !$('a[href="#/quan-ly/gio-can-sua"]'), 'q1. quản lý cơ sở: không vào được Giờ cần sửa, không có thẻ');
      location.hash = `#/quan-ly/nghi-lam-thay?tab=cho&ca=${encodeURIComponent(`${day}|Tối`)}`; await sleep(2500);
      ok(!$('.x2p-board') && !$('#x2p-buoi') && !$('[data-st]'), 'q2. quản lý cơ sở: tab cũ đã bỏ, không có Duyệt cả buổi');
    } else {
      const P = '#db-x2'; location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600);
      const pick = (sh) => chon(P, `${day}|${sh}`, sleep);
      const col = (b) => $(`${P} .x2p-col[data-col="${B[b].id}"]`), card = (x) => $(`${P} .x2p-ca[data-id="${x}"]`), btn = () => $(`${P} #x2p-buoi`);
      ok(!$$('.hub-tabs a').some((a) => /Nghỉ & làm thay/i.test(txt(a))) && ['Giờ cần sửa', 'Duyệt theo buổi'].every((n) => $$('.hub-tabs a').some((a) => txt(a).toLowerCase().includes(n.toLowerCase()))), '0. có Duyệt theo buổi + Giờ cần sửa, tab cũ đã bỏ');
      await pick('Tối');
      ok($$(`${P} .x2p-board .cv-a`).length === 1 && card(t1)?.querySelector('.cv-a').dataset.absent === String(E[5].id) && !$(`${P} .cv-e:not([hidden])`), `1. vòng ba cơ sở + đổi thẳng: chỉ còn 1 người phải xử lý (${$$(`${P} .x2p-board .cv-a`).length})`);
      ok($$(`${P} .x2p-pp.c-mv[data-mv]`).length === 10 && /đổi cơ sở → sang/.test(txt(col(0))) && /đổi cơ sở ← từ/.test(txt(col(2))), `2. 10 dòng ghi rõ chuyển quán (${$$(`${P} .x2p-pp.c-mv[data-mv]`).length})`);
      ok([0, 2].every((b) => /Tự xong \(đổi cơ sở\)/i.test(txt($('h3', col(b))))) && await st(t0) === 'khong_can' && await st(t2) === 'khong_can', '3. ca toàn người chuyển quán ghi Tự xong, khỏi duyệt');
      ok(!col(0).querySelector('[data-redo]'), '3b. ca tự xong không có nút Sửa lại');
      // 01/12 (anh Tiến chọn A): buổi một ca chờ thì chỉ có Duyệt ca này; Duyệt cả buổi cần từ 2 ca → thêm một ca chờ ở quán thứ tư cho các ý 4–6
      ok(!btn() && card(t1).querySelector('[data-one]'), '3c. buổi một ca chờ: không có Duyệt cả buổi, có Duyệt ca này');
      const ve4 = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600); await pick('Tối'); };
      B.push(DATA.branches[3]); const t3 = mk(3, 'Tối', [L(30, ...T), N(31)]); await ve4();
      ok(btn()?.disabled && /chưa đủ lý do/.test(txt($(`${P} #x2p-bn`))), '4. Duyệt cả buổi tắt khi còn người chưa có lý do');
      { const x = DATA.shift_report_staff.find((z) => z.report_id === t2 && z.employee_id === E[3].id), g0 = [x.time_in, x.time_out]; x.time_in = '12:47'; x.time_out = '17:30'; location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600); await pick('Tối');
        for (const x of [t1, t3]) card(x).querySelector('[data-rs="ma_chay"]').click(); await sleep(200); let m = null; try { await rpc('app_cv_approve_buoi', { p_date: day, p_shift: 'Tối', p_items: [{ id: t1, items: [{ absent_id: E[5].id, reason: 'ma_chay' }] }] }); } catch (y) { m = y.message; }
        const bn = txt($(`${P} #x2p-bn`)); ok(btn().disabled && /sai giờ/.test(bn) && bn.includes(bc(2)) && /Buổi này còn giờ sai/.test(m || ''), `4b. ca TỰ XONG của buổi còn giờ sai → Duyệt cả buổi tắt, ghi rõ cơ sở, máy chủ cũng chặn (${bn} | ${m})`);
        [x.time_in, x.time_out] = g0; if (DATA.cover_reviews[t1]) { delete DATA.cover_reviews[t1]; DATA.shift_covers = DATA.shift_covers.filter((z) => z.report_id !== t1); }
        location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600); await pick('Tối'); }
      card(t1).querySelector('[data-rs="ma_chay"]').click(); await sleep(200); ok(btn().disabled && /Còn 1 người chưa đủ lý do/.test(txt($(`${P} #x2p-bn`))), '4c. còn một ca chưa đủ thì vẫn tắt');
      card(t3).querySelector('[data-rs="ma_chay"]').click(); await sleep(200);
      ok(btn() && !btn().disabled, '5. chọn lý do xong → Duyệt cả buổi bật'); tran('5b');
      window.__MOLAI = t1; const n0 = LOG('app_cv_approve_buoi').length; btn().click(); await sleep(2000);
      ok(LOG('app_cv_approve_buoi').length === n0 + 1 && await st(t1) === 'da_duyet' && /ca mở lại vì tiền/.test(txt($('#x2p-msg'))), `6. Duyệt cả buổi: một lần gọi, ca đã duyệt, báo ca mở lại vì tiền (${txt($('#x2p-msg')).slice(0, 120)})`);
      ok(await st(t3) === 'da_duyet' && JSON.stringify(LOG('app_cv_approve_buoi').slice(n0)[0][2].p_items.map((x) => x.id).sort()) === JSON.stringify([t1, t3].sort()), '6b. Duyệt cả buổi gửi đủ hai ca');
      window.__MOLAI = null; DATA.shift_reports.find((x) => x.id === t1).recon_status = 'chua'; DATA.shift_reports = DATA.shift_reports.filter((x) => x.id !== t3); DATA.shift_report_staff = DATA.shift_report_staff.filter((x) => x.report_id !== t3); DATA.shift_covers = DATA.shift_covers.filter((x) => x.report_id !== t3);

      await pick('Chiều'); const box = () => card(c0).querySelector(`.cv-a[data-absent="${E[7].id}"]`);
      box().querySelector('[data-rs="nho_ql"]').click(); await sleep(150);
      ok(/Trừ cả ca: 5 giờ/.test(txt(box().querySelector('.x2p-tru'))) && box().querySelector('.x2p-tru').getClientRects().length > 0, '7. Nhờ QL tìm: hiện trừ cả ca 5 giờ');
      const set = (k, v) => { const s = $$('.cv-helper', box())[k]; s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); };
      set(0, E[8].id); box().querySelector('[data-addh]').click(); await sleep(100); set(1, E[8].id); await sleep(100);
      card(c0).querySelector('[data-one]').click(); await sleep(500);
      ok(/hai lần/.test(txt(card(c0).querySelector('.x2p-err:not([hidden])'))) && await st(c0) === 'chua_phan_loai', '8. chọn trùng một người thay hai lần → báo đỏ, chưa lưu');
      set(1, E[9].id); $$('.cv-x', box())[1].click(); await sleep(150);
      ok($$('.cv-e', card(c0)).every((x) => x.hidden && getComputedStyle(x).display === 'none') && $$('.cv-h', box()).map((x) => x.value).join() === '2,3', `9. hai người thay: giờ tự điền, dòng hỗ trợ tự ẩn (${$$('.cv-h', box()).map((x) => x.value).join()})`); tran('9b');
      ok(/Cùng ngày có làm ngoài lịch ca Sáng/.test(txt(card(c1))) && /làm 3 ca trong ngày/.test(txt(col(1))), '10. gợi ý đổi ca + cảnh báo làm 3 ca');
      ok(!card(c0).querySelector('.x2p-err:not([hidden])'), '10b. sửa xong thì dòng đỏ cũ tự mất');
      card(c0).querySelector('[data-one]').click(); await sleep(1800);
      const rows = DATA.shift_covers.filter((x) => x.report_id === c0);
      ok(await st(c0) === 'da_duyet' && rows.length === 2 && rows.map((x) => x.deduct_hours).join() === '5,0' && rows.map((x) => x.x2).join() === 'false,true', `11. duyệt: trừ 5 giờ một lần, x2 đúng người (${JSON.stringify(rows.map((x) => [x.hours, x.x2, x.deduct_hours]))})`);
      $(`${P} [data-redo="${c0}"]`)?.click(); await wait(() => card(c0)?.querySelector('.cv-a'), 40); await sleep(300);
      ok($$('.cv-hr', box()).length === 2 && $$('.cv-helper', box()).map((x) => x.value).join() === `${E[8].id},${E[9].id}`, '12. Sửa lại: hiện đủ hai người thay');
      box().querySelector('[data-delh]').click(); await sleep(150);
      ok($$('.cv-hr', box()).length === 1 && !$(`.cv-e[data-helper="${E[9].id}"]`, card(c0))?.hidden, '13. bỏ người thay thứ hai → dòng hỗ trợ hiện lại'); card(c0).querySelector('[data-undo]').click(); await sleep(500);

      await pick('Sáng');
      ok($$(`${P} .x2p-do`).some((x) => /trùng 5 giờ 45 phút/.test(txt(x))) && card(s1)?.querySelector('[data-one]').disabled && /sai giờ/.test(txt(card(s1).querySelector('.x2p-chan'))), '14. trùng giờ: nhãn đỏ ở dòng tên, nút Duyệt ca này tắt');
      card(s1).querySelector('[data-rs="tu_tim"]').click(); await sleep(150);
      ok(btn().disabled && /sai giờ/.test(txt($(`${P} #x2p-bn`))), '15. còn giờ sai → Duyệt cả buổi vẫn tắt');
      ok(/Giờ sai/i.test(txt($('h3', col(2)))), '15b. cột có người sai giờ ghi Giờ sai, không ghi Tự xong');
      ok(/Lịch đã đổi/.test(txt(col(1))), '16. báo lịch đã đổi'); tran('16b');
      let m = null; try { await rpc('app_cv_approve', { p_id: s1, p_items: [{ absent_id: E[12].id, reason: 'tu_tim', helper_id: E[11].id }], p_note: '' }); } catch (x) { m = x.message; }
      ok(/giờ sai/.test(m || ''), '17. gọi thẳng máy chủ cũng bị chặn');

      // tab cũ vẫn mở được; ca có hai người thay không cho sửa ở tab cũ (lưu ở đó sẽ mất người thứ hai)
      location.hash = `#/quan-ly/nghi-lam-thay?tab=duyet`; await wait('#db-page', 100); await sleep(800);
      ok(/duyet-buoi/.test(location.hash) && $('#db-page'), '17b. đường dẫn tab cũ tự chuyển sang Duyệt theo buổi');
      location.hash = '#/quan-ly/gio-can-sua'; await wait('#gs-page', 100); await sleep(400);
      const row = (g, i) => $(`#${g} .gs-row[data-emp="${E[i].id}"]`);
      ok(row('gs-can', 11) && $$('[data-fix]', row('gs-can', 11)).length === 2 && !row('gs-can', 16) && !row('gs-xong', 16), '18. Giờ cần sửa: người trùng giờ có 2 nút Sửa; FULL TIME không bị liệt kê');
      ok(/có phải 12:30\?/.test(txt(row('gs-xong', 13))), '19. ca đã Hoàn thành nằm phần riêng, gợi ý giờ 12:30'); tran('19b');
      ok(/Đã duyệt là nghỉ/i.test(txt($('#gs-cu'))) && $$('#gs-cu [data-cover]').length === 1, '20. liệt kê dòng đã duyệt là nghỉ nhưng có làm quán khác');
      const dlg = async (g, i, rid) => { $(`[data-fix="${rid}"]`, row(g, i)).click(); await wait('dialog[open] form', 60); await sleep(200); return $('dialog[open] form'); };
      let f = await dlg('gs-xong', 13, s2); const nd = LOG('app_ca_recon_direct').length; f.elements.out.value = '12:30'; f.querySelector('[type=submit]').click(); await sleep(400);
      ok(/lý do/.test(txt($('dialog[open] .gs-derr'))) && LOG('app_ca_recon_direct').length === nd, '21. thiếu lý do → không lưu');
      f.reason.value = 'gõ nhầm'; f.querySelector('[type=submit]').click(); await sleep(1800);
      ok(LOG('app_ca_recon_direct').length === nd + 1 && !row('gs-xong', 13) && DATA.shift_reports.find((x) => x.id === s2).recon_status === 'hoan_thanh' && !$('dialog[open]'), '22. sửa ca đã Hoàn thành: hết đỏ, ca vẫn Hoàn thành');
      f = await dlg('gs-can', 11, s0); f.kieu.value = '0'; f.kieu.dispatchEvent(new Event('change', { bubbles: true })); f.reason.value = 'chuyển quán'; f.querySelector('[type=submit]').click(); await sleep(1800);
      ok(!row('gs-can', 11), '23. "Không làm ca này" ở một cơ sở → hết trùng');
      $(`#gs-cu [data-cq]`)?.click(); await sleep(1500); ok($$('#gs-cu [data-cover]').length === 0 && !DATA.shift_covers.some((x) => x.id === 97001), '24. Đổi thành chuyển quán: dòng rời danh sách');
      location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600); await pick('Sáng');
      ok(!$(`${P} .x2p-do`) && $(`${P} .x2p-pp[data-emp="${E[11].id}"][data-mv="ra"]`) && !card(s1).querySelector('[data-one]').disabled, '25. sửa giờ xong: hết nhãn đỏ, người đó thành chuyển quán, nút Duyệt bật');
      // người chuyển quán chọn làm người thay: ô x2 khoá
      { const b = card(s1).querySelector('.cv-a'), s = b.querySelector('.cv-helper'); s.value = String(E[11].id); s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); ok(s.value === String(E[11].id) && b.querySelector('.cv-x').disabled, '26. người chuyển quán làm người thay: ô x2 khoá'); }

      if (role === 'chu') { location.hash = `#/quan-ly/bao-cao?tab=bang-cong&thang=${day.slice(0, 7)}&the=tong`; await wait('#bc-m', 100); await sleep(500);
      const tr = $$('tr').find((x) => txt(x).includes(`${E[16].code} – `)); ok(tr && txt(tr.querySelector('[data-label="Giờ thực tế"]')) .includes('8') && txt(tr.querySelector('[data-label="Ca"]')).match(/^1\b/), `27. Bảng công: FULL TIME 8 giờ, 1 ca (${txt(tr?.querySelector('[data-label="Ca"]'))} · ${txt(tr?.querySelector('[data-label="Giờ thực tế"]'))})`);
      DATA.shift_report_staff.find((x) => x.report_id === c1 && x.employee_id === E[10].id).time_out = '05:00'; location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/bao-cao?tab=bang-cong&thang=${day.slice(0, 7)}&the=tong`; await wait('#bc-m', 100); await sleep(500);
      ok(/giờ đang đỏ/.test(txt($('#bc-red'))) && $('#bc-red a[href^="#/quan-ly/gio-can-sua"]') && $$('td[data-label="Giờ đang đỏ"] strong').length === 1, '28. Bảng công: băng đỏ + cột Giờ đang đỏ'); tran('28b'); }
    }
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  out.push({ route: 'giờ công + chuyển quán', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
