// Bài thử 01/12/2026: Duyệt theo buổi dọn gọn (anh Tiến: "A, sửa cả hai lỗi") — chú thích gập, khung Sửa nhận lựa chọn dưới tên, lưu không làm mất lựa chọn dở, nút ⋯, Duyệt cả buổi dính đáy.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_dbg  (role=qlt, ql)  và  test/phone.html?...
import { chon, dangXem } from './chon_buoi.js';

export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const thay = (e) => !!e && e.getClientRects().length > 0 && e.checkVisibility({ visibilityProperty: true });   // checkVisibility: chữ trong <details> đang gập vẫn có khung
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'duyệt theo buổi gọn', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role'), day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(700); };
    if (role === 'ql') { await mo('', '#root .card, #root h1'); ok(!$('#db-page') && !$('.x2p-ba') && !$('.x2p-ct'), 'q1. quản lý cơ sở không vào được'); xong(); return; }
    const B = DATA.branches.slice(0, 3), E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40), G = { 'Sáng': ['06:45', '12:30'], 'Chiều': ['12:30', '17:30'], 'Tối': ['17:30', '23:00'] };
    let id = 99000, sid = 990000; DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date !== day);
    const mk = (b, shift, ds, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      ds.forEach(([i, source, worked]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: worked ? G[shift][0] : null, time_out: worked ? G[shift][1] : null, absent_reason: worked ? null : 'nghỉ' })); return n; };
    const L = (i) => [i, 'lich', 1], N = (i) => [i, 'lich', 0], H = (i) => [i, 'ho_tro', 1];
    // CHIỀU: quán 0: 0 làm, 1 nghỉ + 3 ngoài lịch (web ghép sẵn) · quán 1: 4 5 làm, 6 7 nghỉ · quán 2: 8 làm, 9 ngoài lịch · TỐI: chỉ quán 0 chờ · SÁNG: quán 1 đã duyệt
    const a0 = mk(0, 'Chiều', [L(0), N(1), H(3)]), a1 = mk(1, 'Chiều', [L(4), L(5), N(6), N(7)]), a2 = mk(2, 'Chiều', [L(8), H(9)]), t0 = mk(0, 'Tối', [L(10), N(11)]), m1 = mk(1, 'Sáng', [L(12), N(13)], 'hoan_thanh');
    DATA.shift_covers.push({ id: 96001, report_id: m1, absent_id: E[13].id, helper_id: E[12].id, helper_name: null, reason: 'tu_tim', hours: 5.75, x2: false, fine: 0, deduct_hours: 0 }); DATA.cover_reviews[m1] = { set_at: day, ok_at: day };
    const buoi = (sh) => mo(`?ca=${encodeURIComponent(`${day}|${sh}`)}`, `${P} .x2p-board`), col = (b, P0 = P) => $(`${P0} .x2p-col[data-col="${B[b].id}"]`), row = (b, i) => $(`.x2p-pp[data-emp="${E[i].id}"]`, col(b)), K = () => $(`${P} .dbs`);
    const oA = (b, i) => $(`.cv-a[data-absent="${E[i].id}"]`, col(b)), oE = (b, i) => $(`.cv-e[data-helper="${E[i].id}"]`, col(b)), ly = (b, i) => $$('[data-rs].on', oA(b, i)).map((x) => x.dataset.rs).join(), bamLy = async (b, i, k) => { $(`[data-rs="${k}"]`, oA(b, i)).click(); await sleep(120); };
    const sua = async (b, i) => { row(b, i).querySelector('[data-st]').click(); await wait(() => K(), 60); await sleep(250); }, bam = async (s, ms = 150) => { $(s, K()).click(); await sleep(ms); }, gan = async (x, v) => { if (x.type === 'checkbox') { if (x.checked !== v) x.click(); } else { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } await sleep(120); }, dien = (k, v, n = 0) => gan($$(`[data-k="${k}"]`, K())[n], v);
    const dong = async () => { await bam('[data-dong]', 200); }, luu = async (m = '') => { $(`[data-luu="${m}"]`, K()).click(); await wait(() => !K(), 100); await sleep(1100); }, LOG = (n) => window.__LOG.filter((x) => x[1] === n), cvs = (x) => DATA.shift_covers.filter((y) => y.report_id === x), hoi = () => $(`${P} .cnb-hoi`);
    const ba = (b, P0 = P) => $('.x2p-ba', col(b, P0)), menu = (b, P0 = P) => $('.x2p-menu', col(b, P0)), khungCuon = () => { const y = document.scrollingElement; return y; };

    // ---- 1. chú thích
    await buoi('Chiều'); const ct = () => $(`${P} .x2p-ct`);
    ok(ct() && !ct().open && /xanh đậm/.test(txt(ct())) && /viền tím/.test(txt(ct())) && !thay($('.x2p-pp.c-x2', ct())), '1. chú thích gập sẵn, đủ nội dung'); ok(/Nhờ quản lý tìm người thì người nghỉ bị trừ cả ca/.test(txt(ct())) && $('a[href="#/quan-ly/gio-can-sua"]', ct()) && !/trừ cả ca/.test(txt($('#db-page .page-head'))), '2. quy định và đường dẫn Giờ cần sửa nằm trong chú thích, đầu trang gọn');
    $('summary', ct()).click(); await sleep(150); ok(ct().open && thay($('.x2p-pp.c-x2', ct())), '3. bấm thì mở'); await chon(P, `${day}|Tối`, sleep); ok(ct().open, '4. mở rồi, đổi ca vẫn mở'); $('summary', ct()).click(); await sleep(150); await chon(P, `${day}|Sáng`, sleep); ok(!ct().open && thay($(`${P} .x2p-kc`)) && /không có ca chờ/.test(txt($(`${P} .x2p-kc`))), '5. "Buổi này không có ca chờ" luôn hiện, không nằm trong phần gập'); tran('5b');

    // ---- 2. nút
    await buoi('Chiều'); ok([0, 1, 2].every((b) => /Chưa phân loại/.test(txt($('h3 .pill', col(b)))) && $$('.pill', col(b)).filter((x) => /Chưa phân loại|Cần xử lý/.test(txt(x))).length === 1), '6. mỗi quán một nhãn, ghi Chưa phân loại'); ok(![0, 1, 2].some((b) => $$('a', col(b)).some((x) => /^Mở ca/.test(txt(x)))) && !$$(`${P} [data-stadd]`).some(thay), '7. không còn Mở ca, Thêm người ở ngoài');
    ok([0, 1, 2].every((b) => ba(b) && !thay(menu(b)) && ba(b).getAttribute('aria-expanded') === 'false'), '8. mỗi quán một nút ⋯, menu đóng sẵn'); { const q = ba(0).getBoundingClientRect(); ok(q.width >= 40 && q.height >= 40, `9. nút ⋯ đủ to (${q.width}×${q.height})`); }
    ba(0).click(); await sleep(120); ok(thay(menu(0)) && ba(0).getAttribute('aria-expanded') === 'true' && /Thêm người vào ca/.test(txt(menu(0))) && $(`a[href="#/ca/doi-soat?id=${a0}"]`, menu(0)), '10. ⋯ mở ra Thêm người vào ca, Mở trang đối soát ca'); tran('10b');
    { const q = $('[data-stadd]', menu(0)).getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); ok(q.height >= 43.5 && menu(0).contains(e), '11. menu không bị che, dòng cao từ 44px'); }
    ba(1).click(); await sleep(120); ok(thay(menu(1)) && !thay(menu(0)), '12. mở quán khác thì quán này đóng'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100); ok(!thay(menu(1)) && document.activeElement === ba(1), '13. Esc đóng'); ba(1).click(); await sleep(80); $('#db-page h1').click(); await sleep(100); ok(!thay(menu(1)), '14. bấm ra ngoài đóng'); ba(1).click(); await sleep(80); ba(1).click(); await sleep(80); ok(!thay(menu(1)), '15. bấm lại đóng');
    ba(2).click(); await sleep(80); $('[data-stadd]', menu(2)).click(); await wait(() => K(), 60); await sleep(250); ok(K() && /Thêm người vào ca/.test(txt($('h4', K()))) && col(2).contains(K()) && !thay(menu(2)), '16. Thêm người mở khung trong đúng quán, menu tự đóng'); tran('16b'); await dong();
    ok($('[data-dcs]', oA(0, 1)).closest('.x2p-rs') && /Đổi cơ sở/.test(txt($('[data-dcs]', oA(0, 1)))) && $('[data-dcs]', oA(0, 1)).matches('.x2p-chip'), '17. Đổi cơ sở là nút nhỏ cùng hàng lý do'); $('[data-dcs]', oA(0, 1)).click(); await wait(() => K(), 60); await sleep(250); ok($('[data-w="2"]', K()).getAttribute('aria-pressed') === 'true', '18. bấm mở khung ở mục Đổi cơ sở'); await dong();
    { const b = $('[data-one]', col(1)), q = b.getBoundingClientRect(), c = col(1).getBoundingClientRect(); ok(/Duyệt ca này/i.test(txt(b)) && q.width >= c.width - 40 && q.height >= 43.5, `19. Duyệt ca này hết chiều ngang (${Math.round(q.width)}/${Math.round(c.width)})`); }

    // ---- 3. Duyệt cả buổi
    const bb = () => $(`${P} .x2p-buoi`); ok(thay(bb()) && /Duyệt cả buổi \(3 ca\)/i.test(txt($('#x2p-buoi')))  && getComputedStyle(bb()).position === 'sticky', '20. buổi ba ca chờ: có Duyệt cả buổi'); khungCuon().scrollTo(0, 0); await sleep(150); { const q = bb().getBoundingClientRect(); ok(q.bottom <= innerHeight + 1 && q.top >= 0, `21. dính đáy màn hình khi đang ở đầu trang (${Math.round(q.top)}–${Math.round(q.bottom)}/${innerHeight})`); }
    ok(bb().getBoundingClientRect().height <= 80, `21b. thanh dính đáy gọn một hàng (${Math.round(bb().getBoundingClientRect().height)}px)`);
    khungCuon().scrollTo(0, 1e6); await sleep(150); { const q = bb().getBoundingClientRect(), k = $('[data-one]', col(2)).getBoundingClientRect(); ok(k.bottom <= q.top + 1, '22. cuộn tới cuối thì không che nút của quán cuối'); } khungCuon().scrollTo(0, 0);
    await chon(P, `${day}|Tối`, sleep); ok(!thay(bb()) && thay($('[data-one]', col(0))), '23. buổi một ca chờ: chỉ có Duyệt ca này'); await chon(P, `${day}|Chiều`, sleep);

    // ---- 4. khung Sửa nhận lựa chọn dưới tên
    const boLy = (b, i) => $$('[data-rs="ma_chay"], .dbs [data-ly="ma_chay"]', col(b)).filter((x) => thay(x) && (x.closest('.dbs') || x.closest('.cv-a') === oA(b, i))).length;
    await sua(0, 1); ok(!thay(oA(0, 1)) && boLy(0, 1) === 1, '24. mở Sửa: ô dưới tên ẩn, chỉ còn một bộ nút lý do'); ok(!$('[data-ly].on', K()) && !$('[data-k="hv"]', K())?.value, '25. chưa bấm gì dưới tên thì khung như cũ (không tự điền người thay web ghép sẵn)'); await dong(); ok(thay(oA(0, 1)) && oA(0, 1).querySelector('.cv-helper').value === String(E[3].id), '26. Đóng: ô dưới tên hiện lại, còn nguyên');
    await bamLy(0, 1, 'nho_ql'); await gan($('.cv-h', oA(0, 1)), 4); await gan($('.cv-x', oA(0, 1)), true); await sua(0, 1); ok($('[data-ly].on', K())?.dataset.ly === 'nho_ql' && $('[data-k="hv"]', K()).value === String(E[3].id) && Number($('[data-k="hg"]', K()).value) === 4 && $('[data-k="hx"]', K()).checked, '27. đã bấm dưới tên: khung điền sẵn lý do, người thay, giờ, x2'); tran('27b');
    await bam('[data-ly="ma_chay"]'); await dong(); ok(ly(0, 1) === 'nho_ql' && Number($('.cv-h', oA(0, 1)).value) === 4 && $('.cv-x', oA(0, 1)).checked && thay(oA(0, 1)), '28. Đóng không lưu: lựa chọn dưới tên còn nguyên, không lấy theo khung');
    await sua(0, 1); row(0, 1).querySelector('[data-st]').click(); await sleep(300); ok(!K() && thay(oA(0, 1)), '29. bấm Sửa lần nữa thì đóng khung, ô hiện lại'); await sua(0, 1); await sua(1, 6); ok($$(`${P} .dbs`).length === 1 && thay(oA(0, 1)) && !thay(oA(1, 6)), '30. mở Sửa người khác: ô của người trước hiện lại'); await dong();
    await gan($('.cv-x', oE(2, 9)), true); await sua(2, 9); ok(!thay(oE(2, 9)) && $('[data-k="x2"]', K())?.checked, '31. người ngoài lịch: x2 đã tích dưới tên sang khung'); await dong();
    // lưu từ khung: gửi đúng những gì đang hiện
    { const n0 = LOG('app_cv_save_one').length; await sua(0, 1); await luu(); const x = LOG('app_cv_save_one').slice(n0)[0]?.[2]; ok(x && x.p_id === a0 && JSON.stringify([x.p_item.absent_id, x.p_item.reason, x.p_item.helper_id, Number(x.p_item.hours), x.p_item.x2]) === JSON.stringify([E[1].id, 'nho_ql', E[3].id, 4, true]), `32. Lưu ở khung gửi đúng lựa chọn dưới tên (${JSON.stringify(x?.p_item)})`); }
    ok(/Chờ duyệt/.test(txt($('h3 .pill', col(0)))) && ly(0, 1) === 'nho_ql' && $('.cv-x', oA(0, 1)).checked, '33. lưu xong: nhãn đổi Chờ duyệt, ô hiện bản đã lưu');

    // ---- 5. lưu ở khung không làm mất lựa chọn dở ở ô khác
    ok($('.cv-x', oE(2, 9)).checked, '34. x2 đang tích dở ở quán khác còn sau khi lưu quán này');
    await bamLy(1, 6, 'bo_ca'); await gan($('.cv-helper', oA(1, 6)), E[4].id); $('[data-addh]', oA(1, 6)).click(); await sleep(120); { const h = $$('.cv-hr', oA(1, 6)); await gan($('.cv-helper', h[1]), 'ngoai'); await gan($('.cv-on', h[1]), 'Khách Hai'); await gan($('.cv-h', h[1]), 2.5); await gan($('.cv-h', h[0]), 3); await gan($('.cv-x', h[0]), true); } await bamLy(1, 7, 'ma_chay');
    const chup = () => JSON.stringify([ly(1, 6), $$('.cv-hr', oA(1, 6)).map((h) => [$('.cv-helper', h).value, $('.cv-on', h).value, Number($('.cv-h', h).value), $('.cv-x', h).checked]), ly(1, 7), $('.cv-x', oE(2, 9)).checked]), A0 = chup();
    const y0 = (khungCuon().scrollTo(0, 120), khungCuon().scrollTop); await sua(0, 0); await dien('i', '12:45'); await dien('why', 'thử'); await luu(); ok(chup() === A0, `35. sửa giờ người quán khác, Lưu: lý do, hai người thay, tên ngoài, giờ, x2 còn nguyên (${chup() === A0 ? 'giống' : chup()})`); ok(document.activeElement?.tagName !== 'SELECT', '35b. điền lại không nhảy con trỏ vào ô chọn'); tran('35c');
    ok($('[data-delh]', oA(1, 6)) && thay($('.cv-on', $$('.cv-hr', oA(1, 6))[1])), '36. dòng người thay thứ hai điền lại đủ nút bỏ, ô tên hiện');
    await sua(1, 4); await dien('o', '17:00'); await dien('why', 'thử'); await luu(); ok(chup() === A0, '37. sửa người cùng ca: lựa chọn dở của người khác trong ca còn nguyên');
    ba(2).click(); await sleep(80); $('[data-stadd]', menu(2)).click(); await wait(() => K(), 60); await sleep(250); { const f = $('[data-pick]', K()); f.elements.emp.value = String(E[21].id); f.elements.emp.dispatchEvent(new Event('change', { bubbles: true })); await dien('why', 'quên ghi'); await luu(); } ok(chup() === A0 && row(2, 21), '38. Thêm người ở quán khác: lựa chọn dở còn nguyên');
    // giờ người thay: web tự điền thì theo giờ MỚI của người đó, gõ tay thì giữ số đã gõ (tiền lương phụ thuộc số này)
    const gioThay = (b, i) => Number($('.cv-h', oA(b, i)).value); await gan($('.cv-helper', oA(1, 7)), E[5].id); ok(gioThay(1, 7) === 5, '38b. chọn người thay: web tự điền giờ của người đó');
    await sua(1, 5); await dien('o', '16:30'); await dien('why', 'thử'); await luu(); ok($('.cv-helper', oA(1, 7)).value === String(E[5].id) && gioThay(1, 7) === 4, `38c. sửa giờ của chính người thay: ô đang dở theo giờ MỚI, không điền lại giờ cũ (${gioThay(1, 7)})`);
    await gan($('.cv-h', oA(1, 7)), 2); await sua(1, 5); await dien('o', '17:30'); await dien('why', 'thử'); await luu(); ok(gioThay(1, 7) === 2, `38d. giờ tự gõ thì giữ (${gioThay(1, 7)})`); ok(Number($$('.cv-h', oA(1, 6))[0].value) === 3 && Number($$('.cv-h', oA(1, 6))[1].value) === 2.5, '38e. giờ tự gõ của người khác còn nguyên'); await gan($('.cv-helper', oA(1, 7)), '');
    $(`${P} [data-cnca="Tối"]`).click(); await sleep(400); ok(hoi() && dangXem(P) === `${day}|Chiều`, '39. sau khi điền lại vẫn tính là chưa lưu (đổi ca thì hỏi)'); $(`${P} [data-cnhoi="o"]`).click(); await sleep(200);
    { const n0 = LOG('app_cv_approve').length; $('[data-one]', col(1)).click(); await wait(() => LOG('app_cv_approve').length > n0, 60); await sleep(1200); const x = LOG('app_cv_approve').slice(n0)[0]?.[2]; ok(x?.p_id === a1 && JSON.stringify(x.p_items.map((z) => [z.absent_id, z.reason, z.helper_id, z.helper_name || null, Number(z.hours) || null, !!z.x2])) === JSON.stringify([[E[6].id, 'bo_ca', E[4].id, null, 3, true], [E[6].id, 'bo_ca', null, 'Khách Hai', 2.5, false], [E[7].id, 'ma_chay', null, null, null, false]]), `40. Duyệt ca này gửi đúng lựa chọn đã điền lại (${JSON.stringify(x?.p_items)})`); }
    ok(/Đã xử lý xong/.test(txt($('h3 .pill', col(1)))) && $('[data-redo]', col(1)) && ba(1), '41. duyệt xong: nhãn Đã xử lý xong, có Sửa lại, ⋯ còn'); ok(thay(bb()) && /\(2 ca\)/.test(txt($('#x2p-buoi'))), '42. còn hai ca: Duyệt cả buổi đếm lại');

    // ---- 6. bản đã lưu đổi thì theo bản đã lưu
    await bamLy(0, 1, 'ma_chay'); await sua(0, 1); ok($('[data-ly].on', K())?.dataset.ly === 'ma_chay', '43. khung nhận lý do mới bấm'); await bam('[data-ly="bo_ca"]'); await luu(); ok(ly(0, 1) === 'bo_ca' && cvs(a0).find((x) => x.absent_id === E[1].id)?.reason === 'bo_ca', `44. lưu lý do khác ở khung: ô dưới tên theo bản đã lưu, không lấy lại lựa chọn cũ (${ly(0, 1)})`);
    $('#cnb-ca2').click(); await sleep(400); if (hoi()) { $(`${P} [data-cnhoi="bo"]`).click(); await sleep(1000); } await chon(P, `${day}|Chiều`, sleep); ok(dangXem(P) === `${day}|Chiều` && ly(0, 1) === 'bo_ca', '45. đổi ca rồi quay lại: ô theo bản đã lưu');
    await gan($('.cv-x', oE(2, 21)), true); $('#cnb-ca2').click(); await sleep(400); ok(hoi(), '46. đang dở thì hỏi'); $(`${P} [data-cnhoi="bo"]`).click(); await sleep(1000); await chon(P, `${day}|Chiều`, sleep); ok(!$('.cv-x', oE(2, 21)).checked, '47. Bỏ và chuyển rồi quay lại: không điền lại');
    // người thay vừa biến mất khỏi ca: bỏ trống, không chọn bừa
    await bamLy(0, 1, 'tu_tim'); await gan($('.cv-helper', oA(0, 1)), E[3].id); await sua(2, 8); await dien('o', '17:00'); await dien('why', 'thử'); await luu(); ok(ly(0, 1) === 'tu_tim' && $('.cv-helper', oA(0, 1)).value === String(E[3].id), '48. lựa chọn dở ở ca đã lưu trước đó cũng được giữ');

    // ---- 7. còn một ca thì ẩn Duyệt cả buổi
    for (const i of [9, 21]) if (oE(2, i)) await gan($('.cv-x', oE(2, i)), false); $('[data-one]', col(2)).click(); await sleep(1800); ok(/Đã xử lý xong/.test(txt($('h3 .pill', col(2)))) && !thay(bb()), '49. còn một ca chờ: Duyệt cả buổi tự ẩn'); ok(ly(0, 1) === 'tu_tim', '50. duyệt quán khác không làm mất lựa chọn dở');
    // sửa lại ca đã duyệt
    $('[data-redo]', col(2)).click(); await wait(() => $(`.x2p-ca[data-id="${a2}"]`), 60); await sleep(300); ok(/Đang sửa lại/.test(txt($('h3 .pill', col(2)))) && $('[data-reok]', col(2)) && $('[data-undo]', col(2)) && ba(2), '51. Sửa lại: nhãn Đang sửa lại, có Duyệt lại, Huỷ'); $('[data-undo]', col(2)).click(); await sleep(800); ok(!$(`.x2p-ca[data-id="${a2}"]`) && $('[data-redo]', col(2)), '52. Huỷ trở về'); ok(ly(0, 1) === 'tu_tim', '53. mở / huỷ Sửa lại không làm mất lựa chọn dở'); tran('53b');
    // lưu hỏng giữa chừng: lựa chọn dở vẫn còn
    { const cu = window.__RPC_HOOK; window.__RPC_HOOK = (n) => { if (n === 'app_ca_recon_save' || n === 'app_ca_recon_direct') throw new Error('mất mạng giả'); return cu?.(n); }; await sua(0, 0); await dien('o', '17:15'); await dien('why', 'thử'); $('[data-luu=""]', K()).click(); await sleep(1200); window.__RPC_HOOK = cu; ok(K() && /mất mạng giả/.test(txt($('.dbs-e', K()))) && ly(0, 1) === 'tu_tim', '54. lưu hỏng: khung còn, báo lỗi, lựa chọn dở còn'); await dong(); }

    // mở trang ở buổi khác rồi mới sang buổi này: lựa chọn dở vẫn được giữ
    await buoi('Tối'); await chon(P, `${day}|Chiều`, sleep); await bamLy(0, 1, 'ma_chay'); await sua(0, 0); await dien('o', '17:20'); await dien('why', 'thử'); await luu(); ok(dangXem(P) === `${day}|Chiều` && ly(0, 1) === 'ma_chay', `54b. mở ở ca Tối rồi sang ca Chiều: lưu ở khung vẫn giữ lựa chọn dở (${ly(0, 1)})`);

    // nút thêm dòng hỏng thì trang không được treo: chặn lệnh bấm, lưu ở khung vẫn xong
    { $('[data-addh]', oA(0, 1)).click(); await sleep(100); await gan($$('.cv-helper', oA(0, 1))[1], 'ngoai'); const chanBam = (e) => { if (e.target.closest?.('[data-addh]')) e.stopImmediatePropagation(); }; document.addEventListener('click', chanBam, true); const t0 = performance.now(); await sua(0, 0); await dien('o', '17:10'); await dien('why', 'thử'); await luu(); document.removeEventListener('click', chanBam, true); ok(!K() && performance.now() - t0 < 15000 && ly(0, 1) === 'ma_chay', '54c. nút thêm dòng không chạy: không treo trang, lưu vẫn xong'); }

    // ---- 8. xem cả ngày + trang Yêu cầu duyệt
    await mo(`?xem=tong&kieu=ngay&ngay=${day}`, '#db-ngay .x2p-col'); { const c = $(`#db-ngay .x2p-col[data-col="${B[0].id}"]`), b = $('.x2p-ba', c); ok(b && !$$('#db-ngay [data-stadd]').some(thay), '55. Tổng quan theo ngày: nút ⋯ ở mỗi quán'); b?.click(); await sleep(100); ok(thay($('.x2p-menu', c)), '56. menu mở được'); tran('56b'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
    location.hash = '#/quan-ly/cho-duyet'; await wait('#cd-x2 .x2p-board', 250); await sleep(800); await chon('#cd-x2', `${day}|Chiều`, sleep); ok($('#cd-x2 .x2p-ct') && ba(0, '#cd-x2') && !$$('#cd-x2 [data-stadd]').some(thay), '57. trang Yêu cầu duyệt dùng chung: chú thích gập, nút ⋯'); ba(0, '#cd-x2')?.click(); await sleep(100); ok(thay(menu(0, '#cd-x2')), '58. menu mở được ở Yêu cầu duyệt'); tran('58b');
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  xong();
};
