// Bài thử 30/11: thanh chọn ngày của Duyệt theo buổi (một dòng ngày + ba nút ca, lịch tháng, hỏi khi đang chọn dở) — thay ô chọn buổi và ô Xem ngày.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_cn  (role=qlt, ql)  và  test/phone.html?...
import { chon, dangXem, moLich } from './chon_buoi.js';

export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'thanh chọn ngày', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__QT = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role'), day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), th = day.slice(0, 7);
    const lui = (n) => new Date(Date.parse(day + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10), thTr = (() => { const x = new Date(th + '-01T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() - 1); return x.toISOString().slice(0, 7); })();
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(700); };
    if (role === 'ql') {
      await mo('', '#root .card, #root h1'); ok(!$('#db-page') && !$('.cnb'), 'q1. quản lý cơ sở không vào được, không có thanh chọn ngày');
      location.hash = '#/quan-ly/cho-duyet'; await sleep(2000); ok(!$('.cnb'), 'q2. quản lý cơ sở: Yêu cầu duyệt không có thanh'); xong(); return;
    }
    const B = DATA.branches.slice(0, 3), E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40);
    const G = { 'Sáng': ['06:45', '12:30'], 'Chiều': ['12:30', '17:30'], 'Tối': ['17:30', '23:00'] };
    let id = 99000, sid = 990000;
    // ca giả: ds = [số người, nguồn, có làm]; sai = giờ về trước giờ đến ở người đầu; duyet = đã duyệt xong
    const mk = (b, d, shift, ds, { sai, duyet } = {}) => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: d, shift, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d });
      ds.forEach(([i, source, worked], k) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: worked ? G[shift][0] : null, time_out: worked ? (sai && !k ? G[shift][0] : G[shift][1]) : null, absent_reason: worked ? null : 'nghỉ' }));
      if (duyet) { const a = ds.find((x) => !x[2]); DATA.shift_covers.push({ id: ++sid, report_id: n, absent_id: E[a[0]].id, helper_id: null, helper_name: null, reason: 'tu_tim', hours: null, x2: false, fine: 0, deduct_hours: 0 }); DATA.cover_reviews[n] = { set_at: d, ok_at: d }; }
      return n; };
    const L = (i) => [i, 'lich', 1], N = (i) => [i, 'lich', 0], cu = new Set([0, 2, 3, 4, 5, 6, 40].map(lui)); DATA.shift_reports = DATA.shift_reports.filter((x) => !cu.has(x.work_date));
    const C0 = mk(0, day, 'Chiều', [L(0), N(1), N(20)]), C1 = mk(1, day, 'Chiều', [L(2), N(3)]), T0 = mk(0, day, 'Tối', [L(4), N(5)]); mk(0, day, 'Sáng', [L(6), N(7)], { duyet: true });
    mk(1, lui(2), 'Tối', [L(8), N(9)]); mk(0, lui(3), 'Sáng', [L(10), N(11)], { duyet: true }); mk(0, lui(4), 'Sáng', [L(12)]); const S5 = mk(0, lui(5), 'Chiều', [L(13), N(14)], { sai: true });
    // người ngoài làm ca Tối + phiếu chi lương: để thử khung Ghép phiếu chi đang gõ dở
    DATA.employees.push({ id: 9301, code: 'KN1', name: 'Khách Một', rank: 'Người ngoài', is_outsider: true, status: 'Đang làm' }); DATA.shift_report_staff.push({ id: ++sid, report_id: T0, employee_id: 9301, source: 'ho_tro', worked: 1, time_in: '17:30', time_out: '23:00' });
    DATA.shift_report_moves = DATA.shift_report_moves || []; DATA.shift_report_moves.push({ id: 93901, report_id: T0, kind: 'tien_mat', amount: -150000, note: 'Lương Khách Một' });
    const cho = await rpc('app_cv_todo'), nCho = (f) => cho.filter(f).length, bar = () => $(`${P} .cnb`), ca = (s) => $(`${P} [data-cnca="${s}"]`), con = () => txt($(`${P} .cnb-con`)), LOG = (n) => window.__LOG.filter((x) => x[1] === n).length;
    const card = (x) => $(`${P} .x2p-ca[data-id="${x}"]`), choNg = [...new Set(cho.map((x) => x.date))].sort();

    // ---- thanh
    const nThang = LOG('app_cv_thang'); await mo('', `${P} .x2p-board`); await chon(P, `${day}|Chiều`, sleep);
    if (lui(5).startsWith(th)) ok(LOG('app_cv_thang') === nThang + 1, `0. mở trang rồi mở lịch: cả hai chỉ đọc tháng một lần (${LOG('app_cv_thang') - nThang})`);
    ok(bar() && !$('#x2p-g') && !$('#x2p-d'), '1. có thanh chọn ngày, không còn ô chọn buổi và ô Xem ngày');
    ok(dangXem(P) === `${day}|Chiều` && ca('Chiều').getAttribute('aria-pressed') === 'true' && $$(`${P} [data-cnca][aria-pressed="true"]`).length === 1, '2. nút ca đang xem được đánh dấu, đúng một nút');
    ok(/Chiều 2$/.test(txt(ca('Chiều'))) && ca('Chiều').matches('.c') && /Tối 1$/.test(txt(ca('Tối'))) && /Sáng ✓$/.test(txt(ca('Sáng'))) && ca('Sáng').matches('.x'), `3. ba nút có số ca chờ / đã xong (${$$(`${P} [data-cnca]`).map(txt).join(' | ')})`);
    ok(con() === `Còn ${cho.length} ca chờ, ở ${choNg.length} ngày`, `4. tổng ca chờ (${con()})`);
    ok(new RegExp(`${Number(day.slice(8))}/${Number(day.slice(5, 7))}`).test(txt($('#cnb-ngay'))), `5. nút ngày ghi ngày đang xem (${txt($('#cnb-ngay'))})`); tran('5b');
    ok(/xanh đậm/.test(txt($(`${P} .x2p-gnav`))) && /viền tím/.test(txt($(`${P} .x2p-gnav`))), '6. chú thích màu còn nguyên');
    { const h = $$(`${P} .cnb button`).map((x) => x.getBoundingClientRect().height); ok(Math.min(...h) >= 43.5, `7. nút trên thanh cao từ 44px (${Math.min(...h)})`); }
    ok(['cnb-ngay', 'cnb-ca0', 'cnb-ca1'].map((x) => getComputedStyle($(`#${x}`)).fontWeight).join() === '700,600,600', '7b. chữ trên nút ngày và nút ca đậm');
    ca('Tối').click(); await sleep(900); ok(dangXem(P) === `${day}|Tối` && card(T0) && !card(C0), '8. bấm Tối → bảng ca Tối');
    ok(document.activeElement?.dataset.cnca === 'Tối', '9. bấm xong con trỏ bàn phím vẫn ở nút ca');
    ca('Sáng').click(); await sleep(900); ok(dangXem(P) === `${day}|Sáng` && $(`${P} [data-redo]`) && /không có ca chờ/.test(txt($(`${P} .x2p-gnav`))), '10. ca đã duyệt xong vẫn mở được, có nút Sửa lại');
    { const n = LOG('app_cv_ngay'); ca('Sáng').click(); await sleep(500); ok(dangXem(P) === `${day}|Sáng` && LOG('app_cv_ngay') === n, '11. bấm đúng ca đang xem thì không vẽ lại'); }

    // ---- lịch tháng
    await chon(P, `${day}|Chiều`, sleep); $('#cnb-ngay').click(); await sleep(400);
    ok($(`${P} .cnb-lich`) && $('#cnb-ngay').getAttribute('aria-expanded') === 'true' && $(`${P} .cnb-lich`).dataset.th === th, '12. bấm ngày → hiện lịch tháng đang xem');
    const oNgay = async (d) => { await moLich(P, d.slice(0, 7), sleep); return $(`${P} [data-cnd="${d}"]`); };
    { const L2 = [[0, 'd|c', nCho((x) => x.date === day)], [2, 'c', 1], [3, 'x', 0], [4, 'k', 0], [5, 'd', 1], [6, 't', 0]]; const kq = []; for (const [n, lop, so] of L2) { const o = await oNgay(lui(n)); kq.push(o && lop.split('|').some((z) => o.matches('.' + z)) && (so ? new RegExp(`${so} ca$`).test(txt(o)) : !/ca$/.test(txt(o))) ? '✓' : `${n}:${o?.className}:${txt(o)}`); }
      ok(kq.every((x) => x === '✓'), `13. màu từng ngày: chờ, đã xong, không ai nghỉ, giờ sai, chưa chốt (${kq.join(' ')})`); }
    { const o = await oNgay(day); ok(o.getAttribute('aria-current') === 'date', '14. ngày đang xem được đánh dấu'); const cuoi = new Date(Date.UTC(+th.slice(0, 4), +th.slice(5, 7), 0)).getUTCDate(), sau = $$(`${P} [data-cnd]`).filter((x) => x.dataset.cnd > day); ok($$(`${P} [data-cnd]`).length === cuoi && sau.every((x) => x.disabled) && !$(`${P} [data-cnd="${day}"]`).disabled && $('#cnb-thsau').disabled, '15. đủ ngày trong tháng, ngày chưa tới và tháng sau không bấm được'); }
    tran('15b'); { const A = $$(`${P} [data-cnd]`).filter((x) => !x.disabled).pop(); A.scrollIntoView({ block: 'center' }); await sleep(150); const q = A.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); ok(A === e || A.contains(e), '16. ngày cuối của lịch không bị che, bấm tới được');
      const l = $(`${P} .cnb-lich`).getBoundingClientRect(); ok(l.left >= 0 && l.right <= innerWidth + 1, `17. lịch nằm gọn trong màn hình (${Math.round(l.left)}–${Math.round(l.right)}/${innerWidth})`);
      const x2 = $(P); ok(x2.scrollHeight <= x2.clientHeight + 1 || getComputedStyle(x2).overflowY === 'visible', '18. lịch không bị khung bảng cắt (không sinh thanh cuộn trong)'); window.scrollTo(0, 0); }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(150); ok(!$(`${P} .cnb-lich`) && document.activeElement?.id === 'cnb-ngay', '19. Esc đóng lịch, con trỏ về nút ngày');
    $('#cnb-ngay').click(); await sleep(150); $('#db-page h1').click(); await sleep(150); ok(!$(`${P} .cnb-lich`), '20. bấm ra ngoài đóng lịch');
    $('#cnb-ngay').click(); await sleep(150); $('#cnb-ngay').click(); await sleep(150); ok(!$(`${P} .cnb-lich`), '21. bấm lại nút ngày đóng lịch');
    { const n0 = LOG('app_cv_thang'); await moLich(P, th, sleep); const n1 = LOG('app_cv_thang'); const xa = new Date(Date.UTC(+th.slice(0, 4), +th.slice(5, 7) - 5, 1)).toISOString().slice(0, 7), g = moLich; await g(P, thTr, sleep); for (let k = 0; k < 9 && $(`${P} .cnb-lich`).dataset.th !== xa; k++) { $(`${P} #cnb-thtr`).click(); await wait(() => $(`${P} .cnb-lich`).dataset.doc !== 'dang', 40); }
      const buoc = (a, b) => (+a.slice(0, 4) - +b.slice(0, 4)) * 12 + +a.slice(5, 7) - +b.slice(5, 7), n2 = LOG('app_cv_thang'); await g(P, th, sleep); await g(P, xa, sleep); await g(P, thTr, sleep); ok(n1 === n0 && n2 >= n0 + buoc(th, xa) - 1 && n2 <= n0 + buoc(th, xa) && LOG('app_cv_thang') === n2, `22. tháng hiện tại dùng số trang đã đọc, tháng khác đọc đúng một lần (${n0} ${n1} ${n2} ${LOG('app_cv_thang')})`); }
    { const kh = cho.filter((x) => x.date.slice(0, 7) !== thTr), b = $(`${P} [data-cnkh="${th}"]`); ok(kh.length && b && txt(b).includes(`${kh.filter((x) => x.date.startsWith(th)).length} ca chờ`), `23. tháng khác còn ca chờ có dòng nhắc (${txt(b)})`); b?.click(); await sleep(200); ok($(`${P} .cnb-lich`)?.dataset.th === th, '24. bấm dòng nhắc → sang tháng đó'); }
    (await oNgay(lui(2))).click(); await sleep(1200); ok(dangXem(P) === `${lui(2)}|Tối` && !$(`${P} .cnb-lich`) && $(`${P} .x2p-ca`), '25. bấm ngày còn chờ → mở thẳng ca chờ của ngày đó, lịch tự đóng');
    (await oNgay(lui(6))).click(); await sleep(1200); ok(dangXem(P) === `${lui(6)}|Tối` && $$(`${P} [data-cnca].t`).length === 3 && !$(`${P} .x2p-ca`), `26. ngày chưa chốt vẫn mở xem được, ba nút viền đứt (${dangXem(P)})`);
    { await moLich(P, lui(6).slice(0, 7), sleep); const x2 = $(P), A = $$(`${P} [data-cnd]`).filter((x) => !x.disabled).pop(); A.scrollIntoView({ block: 'center' }); await sleep(150); const q = A.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      ok((A === e || A.contains(e)) && (getComputedStyle(x2).overflowY === 'visible' || x2.scrollHeight <= x2.clientHeight + 1), `26b. bảng ngắn (ngày chưa chốt) lịch vẫn không bị khung bảng cắt (${x2.scrollHeight}/${x2.clientHeight})`); $('#cnb-ngay').click(); await sleep(150); window.scrollTo(0, 0); }
    // đọc tháng lỗi: báo một dòng, vẫn chọn được ngày
    window.__RPC_HOOK = (n, a) => { if (n === 'app_cv_thang') throw new Error('mất mạng'); };
    await mo(`?thang=${th}`, `${P} .x2p-board`); await moLich(P, th, sleep); ok(/Chưa đọc được/.test(txt($(`${P} .cnb-lich`))) && !$(`${P} [data-cnd="${lui(2)}"]`)?.disabled, '27. đọc tháng lỗi thì báo, lịch vẫn bấm được');
    if (lui(2).startsWith(th)) ok($(`${P} [data-cnd="${lui(2)}"]`).matches('.c'), '28. đọc tháng lỗi vẫn thấy ngày còn chờ');
    await chon(P, `${lui(2)}|Tối`, sleep); ok(dangXem(P) === `${lui(2)}|Tối` && /Tối 1/.test(txt(ca('Tối'))), '29. vẫn mở được buổi'); window.__RPC_HOOK = null;
    { const n = LOG('app_cv_thang'); await moLich(P, th, sleep); ok(LOG('app_cv_thang') > n && !/Chưa đọc được/.test(txt($(`${P} .cnb-lich`))), '30. mở lịch lại thì đọc lại'); $('#cnb-ngay').click(); }

    // ---- ◀ ▶
    await chon(P, `${day}|Tối`, sleep); const tr = choNg.filter((d) => d < day).pop(); ok($('#cnb-toi').disabled && !$('#cnb-lui').disabled, '31. ngày chờ cuối: ▶ mờ');
    $('#cnb-lui').click(); await sleep(1200); ok(dangXem(P).split('|')[0] === tr && $(`${P} .x2p-ca`), `32. ◀ về ngày còn chờ trước (bỏ qua ngày không chờ), vào ca chờ đầu tiên (${dangXem(P)})`);
    await chon(P, `${lui(4)}|Sáng`, sleep); $('#cnb-toi').click(); await sleep(1200); ok(dangXem(P) === `${lui(2)}|Tối`, `33. đang ở ngày không chờ, ▶ tới ngày chờ kế tiếp (${dangXem(P)})`);
    await chon(P, `${choNg[0]}|${cho.find((x) => x.date === choNg[0]).shift}`, sleep); ok($('#cnb-lui').disabled, '34. ngày chờ đầu: ◀ mờ');
    // bấm nhanh hai lần khi máy chủ chậm
    await chon(P, `${day}|Tối`, sleep); $('#cnb-lui').click(); $(`${P} [data-cnca="Chiều"]`)?.click(); await sleep(1500); ok(dangXem(P).split('|')[1] === 'Chiều' && ca('Chiều').getAttribute('aria-pressed') === 'true' && $$(`${P} .x2p-ca`).every((x) => [C0, C1, S5].includes(Number(x.dataset.id))), `35. bấm liền hai nút → hiện buổi bấm sau (${dangXem(P)})`);

    // ---- lọc quán
    await mo(`?cs=${B[1].id}`, `${P} .x2p-board`); ok(con() === `Còn ${nCho((x) => x.branch_id === B[1].id)} ca chờ, ở 2 ngày` || /Còn \d+ ca chờ/.test(con()) && Number(con().match(/\d+/)[0]) === nCho((x) => x.branch_id === B[1].id), `36. chọn quán: tổng chỉ tính quán đó (${con()})`);
    await chon(P, `${day}|Chiều`, sleep); ok(/Chiều 1$/.test(txt(ca('Chiều'))) && ca('Tối').matches('.t') && ca('Sáng').matches('.t'), `37. chọn quán: ba nút chỉ tính quán đó (${$$(`${P} [data-cnca]`).map(txt).join(' | ')})`);
    { const o = await oNgay(lui(3)); ok(o.matches('.t'), '38. chọn quán: lịch chỉ tính quán đó'); $('#cnb-ngay').click(); }

    // ---- hỏi khi đang chọn dở
    await mo(`?ca=${encodeURIComponent(`${day}|Chiều`)}`, `${P} .x2p-board`); const nut = (x, k, i = 0) => $$('.cv-a', card(x))[i].querySelector(`[data-rs="${k}"]`), hoi = () => $(`${P} .cnb-hoi`);
    ca('Tối').click(); await sleep(900); ok(dangXem(P) === `${day}|Tối` && !hoi(), '39. chưa chọn gì → chuyển thẳng, không hỏi'); await chon(P, `${day}|Chiều`, sleep);
    nut(C0, 'tu_tim').click(); await sleep(150); ca('Tối').click(); await sleep(500);
    ok(hoi() && /Ca này đang chọn dở, chưa lưu\./.test(txt(hoi())) && dangXem(P) === `${day}|Chiều` && nut(C0, 'tu_tim').matches('.on'), `40. đang chọn dở bấm ca khác → hỏi, chưa chuyển (${txt(hoi())})`); tran('40b');
    ok(document.activeElement?.dataset.cnhoi === 'o', '41. con trỏ ở nút Ở lại');
    $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(300); ok(!hoi() && dangXem(P) === `${day}|Chiều` && nut(C0, 'tu_tim').matches('.on'), '42. Ở lại → giữ nguyên lựa chọn');
    ca('Chiều').click(); await sleep(400); ok(!hoi() && nut(C0, 'tu_tim').matches('.on'), '43. bấm đúng ca đang xem → không hỏi, không mất lựa chọn');
    $('#cnb-lui').click(); await sleep(400); ok(hoi() && dangXem(P) === `${day}|Chiều`, '44. ◀ cũng hỏi'); $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(200);
    (await oNgay(lui(2)))?.click(); await sleep(400); ok(hoi() && !$(`${P} .cnb-lich`) && dangXem(P) === `${day}|Chiều`, '45. ngày trong lịch cũng hỏi');
    $(`${P} [data-cnhoi="bo"]`)?.click(); await sleep(1200); ok(dangXem(P) === `${lui(2)}|Tối` && !hoi(), '46. Bỏ và chuyển → sang đúng nơi đã bấm');
    await chon(P, `${day}|Chiều`, sleep); ok(!nut(C0, 'tu_tim').matches('.on'), '47. lựa chọn bỏ dở không còn');
    nut(C0, 'tu_tim').click(); await sleep(100); nut(C0, 'tu_tim').click(); await sleep(100); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '48. chọn rồi bỏ chọn về như cũ → không hỏi'); await chon(P, `${day}|Chiều`, sleep);
    { const h = card(C1).querySelector('.cv-helper'); h.value = 'ngoai'; h.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); ca('Tối').click(); await sleep(400); ok(hoi(), '49. đổi người làm thay cũng tính là dở'); $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(150); h.value = ''; h.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '50. trả về không có người thay → không hỏi'); await chon(P, `${day}|Chiều`, sleep); }
    // khung Sửa
    const suaO = async (x) => { $(`${P} [data-st^="${x}:"]`).click(); await wait(`${P} .dbs`, 60); await sleep(300); };
    await suaO(C0); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '51. khung Sửa mở mà chưa gõ gì → không hỏi'); await chon(P, `${day}|Chiều`, sleep);
    await suaO(C0); { const w = $(`${P} .dbs [data-k="why"]`); w.value = 'thử'; w.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100); ca('Tối').click(); await sleep(400); ok(hoi() && $(`${P} .dbs [data-k="why"]`)?.value === 'thử', '52. khung Sửa đã gõ → hỏi, chữ còn nguyên'); $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(150); }
    $(`${P} .dbs [data-dong]`).click(); await sleep(200); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '53. đóng khung Sửa rồi → không hỏi'); await chon(P, `${day}|Chiều`, sleep);
    await suaO(C0); $(`${P} .dbs [data-w="0"], ${P} .dbs [data-w="1"]`).click(); await sleep(200); ca('Tối').click(); await sleep(400); ok(hoi(), '54. bấm chọn trong khung Sửa → hỏi'); $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(150); $(`${P} .dbs [data-dong]`).click(); await sleep(200);

    // khung Ghép phiếu chi
    const moTien = async () => { $(`${P} [data-tm^="${T0}:"]`)?.click(); await wait(`${P} .dbs.tmk`, 60); await sleep(300); };
    await chon(P, `${day}|Tối`, sleep); await moTien(); ok($(`${P} .dbs.tmk [data-so]`), '54a. mở được khung Ghép phiếu chi'); ca('Chiều').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Chiều`, '54b. Ghép phiếu chi mở mà chưa gõ → không hỏi');
    await chon(P, `${day}|Tối`, sleep); await moTien(); { const so = $(`${P} .dbs.tmk [data-so]`); ok(!!so, '54c. đổi buổi rồi quay lại vẫn mở được khung'); if (so) { so.value = '120.000'; so.dispatchEvent(new Event('input', { bubbles: true })); } await sleep(150); ca('Chiều').click(); await sleep(400); ok(hoi() && $(`${P} .dbs.tmk`), '54d. Ghép phiếu chi đã gõ → hỏi'); $(`${P} [data-cnhoi="bo"]`)?.click(); await sleep(1000); ok(dangXem(P) === `${day}|Chiều` && !(DATA.cv_tra_tien || []).some((x) => x.report_id === T0), '54e. Bỏ và chuyển: không ghi gì'); }
    // sửa nhân sự xong: số của tháng cũ đi, mở lịch thì đọc lại
    { await moLich(P, th, sleep); $('#cnb-ngay').click(); await sleep(150); const n = LOG('app_cv_thang'); await suaO(C0); const gan = (k, v) => { const x = $(`${P} .dbs [data-k="${k}"]`); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); };
      gan('i', '12:45'); gan('why', 'thử'); $(`${P} .dbs [data-luu=""]`).click(); await wait(() => !$(`${P} .dbs`), 100); await sleep(900); ok(!hoi() && DATA.shift_reports.some((x) => x.id === C0) && LOG('app_cv_thang') === n, '54g. sửa giờ một người xong, chưa đọc lại tháng khi chưa mở lịch');
      await moLich(P, th, sleep); ok(LOG('app_cv_thang') === n + 1, `54h. mở lịch sau khi sửa → đọc lại tháng đúng một lần (${LOG('app_cv_thang') - n})`); $('#cnb-ngay').click(); await sleep(150); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '54i. lưu ở khung Sửa xong → không hỏi'); await chon(P, `${day}|Chiều`, sleep); }

    // ---- lưu / duyệt: số đổi theo, không còn dở
    nut(C1, 'tu_tim').click(); await sleep(100); ca('Tối').click(); await sleep(400); ok(hoi(), '54k. đang dở bấm ca khác → hỏi, rồi duyệt luôn ca đó'); card(C1).querySelector('[data-one="ok"]').click(); await wait(() => !card(C1), 80); await sleep(500);
    ok(/Chiều 1$/.test(txt(ca('Chiều'))) && con() === `Còn ${cho.length - 1} ca chờ, ở ${choNg.length} ngày`, `55. duyệt một ca → số trên nút và tổng giảm (${txt(ca('Chiều'))} · ${con()})`);
    ok(!hoi() && dangXem(P) === `${day}|Chiều`, '56. còn ca chờ thì vẫn ở buổi này, câu hỏi tự đóng vì không còn gì dở');
    for (const i of [0, 1]) { nut(C0, 'tu_tim', i).click(); await sleep(100); } ca('Tối').click(); await sleep(400); ok(hoi(), '57. ca còn lại đang dở → hỏi'); card(C0).querySelector('[data-one="ok"]').click(); await wait(() => dangXem(P) === `${day}|Tối`, 80); await sleep(700);
    ok(dangXem(P) === `${day}|Tối` && !hoi() && /Chiều ✓$/.test(txt(ca('Chiều'))) && ca('Chiều').matches('.x') && card(T0), `58. duyệt xong cả buổi → tự sang buổi chờ kế tiếp, nút Chiều ✓, câu hỏi tự đóng (${dangXem(P)} ${txt(ca('Chiều'))})`);
    ca('Chiều').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Chiều` && $$(`${P} [data-redo]`).length === 2, '59. xem lại buổi vừa duyệt, không hỏi');
    $(`${P} [data-redo="${C1}"]`).click(); await wait(() => card(C1), 60); await sleep(300); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '60. mở Sửa lại mà chưa đổi gì → không hỏi');
    await chon(P, `${day}|Chiều`, sleep); nut(C1, 'ma_chay').click(); await sleep(100); ca('Tối').click(); await sleep(400); ok(hoi(), '61. Sửa lại đang đổi dở → hỏi'); $(`${P} [data-cnhoi="o"]`)?.click(); await sleep(150); card(C1).querySelector('[data-reok]').click(); await wait(() => !card(C1), 80); await sleep(500); ca('Tối').click(); await sleep(900); ok(!hoi() && dangXem(P) === `${day}|Tối`, '62. Duyệt lại xong → không hỏi');
    { const o = await oNgay(day); ok(o.matches('.c') && /1 ca$/.test(txt(o)), `63. lịch đổi theo sau khi duyệt, không phải tải lại trang (${o?.className} ${txt(o)})`); $('#cnb-ngay').click(); await sleep(150); }

    // ---- trang Yêu cầu duyệt dùng chung bảng
    location.hash = '#/quan-ly/cho-duyet'; await wait('#cd-x2 .x2p-board', 250); await sleep(700);
    ok($('#cd-x2 .cnb') && !$('#cd-x2 #x2p-g') && !$('#cd-x2 #x2p-d'), '64. Yêu cầu duyệt: cũng có thanh mới');
    await moLich('#cd-x2', th, sleep); ok($('#cd-x2 .cnb-lich')?.dataset.doc === 'xong' && $(`#cd-x2 [data-cnd="${day}"]`)?.matches('.c'), '65. Yêu cầu duyệt: lịch tháng đọc được'); tran('65b');
    { const A = $$('#cd-x2 [data-cnd]').filter((x) => !x.disabled).pop(); A.scrollIntoView({ block: 'center' }); await sleep(150); const q = A.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); ok(A === e || A.contains(e), '66. Yêu cầu duyệt: lịch không bị cắt'); }
    $('#cnb-ngay').click(); await sleep(150); ok(await chon('#cd-x2', `${day}|Sáng`, sleep), '67. Yêu cầu duyệt: chọn buổi được'); tran('67b');
    // đường thẳng tới buổi
    await mo(`?ca=${encodeURIComponent(`${lui(3)}|Sáng`)}`, `${P} .x2p-board`); ok(dangXem(P) === `${lui(3)}|Sáng` && $(`${P} .x2p-col`), '68. đường ?ca= vẫn mở đúng buổi');
    // ngày chưa tới: giả đồng hồ về ngày 10 tháng trước để không phụ thuộc hôm nay là ngày mấy
    { const that = Date.now, lech = Date.now() - Date.parse(`${thTr}-10T05:00:00Z`); Date.now = () => that() - lech; await mo('', `${P} .x2p-board`); await moLich(P, thTr, sleep); const O = $$(`${P} [data-cnd]`);
      ok($(`${P} .cnb-lich`)?.dataset.th === thTr && O.filter((x) => x.dataset.cnd > `${thTr}-10`).every((x) => x.disabled) && O.filter((x) => x.dataset.cnd <= `${thTr}-10`).every((x) => !x.disabled) && O.length > 27, '69. ngày chưa tới không bấm được, ngày đã qua bấm được hết'); Date.now = that; }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  xong();
};
