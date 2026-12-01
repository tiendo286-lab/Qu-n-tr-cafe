// Bài thử 01/12/2026: Chốt ca xem từng ngày (thay bảng tuần bước 76) — thanh chọn ngày, ba thẻ ca, Tất cả, dòng nhắc phiếu chưa chốt, lịch tháng, nửa đêm.
// Chạy: index.html?auto=1&role=chu&script=flow_ccn  (chu, qlt, ql: người đối soát · nv, c1: nhân viên)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  window.__ERR = window.__ERR || []; let hoi = []; window.confirm = (m) => { hoi.push(m); return window.__DONGY !== false; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js'); const { addDays } = await import('../js/data.js');
    const role = new URLSearchParams(location.search).get('role'), mgr = ['chu', 'qlt', 'ql'].includes(role), day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), th = day.slice(0, 7), lui = (n) => addDays(day, -n), coi = (d) => d >= '2026-11-01';
    const BR = (await rpc('app_ca_overview', { p_date: day })), Q = [...new Map(BR.map((x) => [x.branch_id, x.branch_code])).entries()].map(([id, code]) => ({ id, code })), CA = ['Sáng', 'Chiều', 'Tối'];
    // dữ liệu: Q0 đủ phiếu 12 ngày trước, trừ lui(2) Chiều thiếu, lui(3) Tối đang chốt, lui(5) Sáng + Chiều thiếu · Q1 đủ phiếu, đã đối soát hết · Q2 không có phiếu nào (chưa dùng) · Q3 chỉ có phiếu lui(9)
    const qs = new Set(Q.slice(0, 4).map((x) => x.id)); DATA.shift_reports = DATA.shift_reports.filter((x) => !qs.has(x.branch_id)); let id = 97000;
    const mk = (b, d, s, o = {}) => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: Q[b].id, work_date: d, shift: s, status: 'hoan_thanh', recon_status: 'chua', total_revenue: 0, created_by: 1, created_at: d, updated_at: d, ...o }); return n; };
    const M = {}; for (let k = 1; k <= 12; k++) for (const s of CA) { if (!((k === 2 && s === 'Chiều') || (k === 5 && s !== 'Tối'))) M[`0|${k}|${s}`] = mk(0, lui(k), s, k === 3 && s === 'Tối' ? { status: 'dang_chot' } : k >= 6 ? { recon_status: 'hoan_thanh' } : {}); M[`1|${k}|${s}`] = mk(1, lui(k), s, { recon_status: 'hoan_thanh' }); }
    M.q3 = mk(3, lui(9), 'Sáng'); const T0 = mk(0, day, 'Sáng', { status: 'dang_chot' });
    DATA.shift_debts.push({ id: 97901, branch_id: Q[0].id, report_id: M['0|1|Sáng'], table_name: 'Bàn 9', amount: 50000, kind: 'bill' }, { id: 97902, branch_id: Q[0].id, report_id: M['0|2|Sáng'], table_name: 'Bàn 8', amount: 70000, kind: 'bill' });
    const LOG = (n) => window.__LOG.filter((x) => x[1] === n), the = (s) => $(`.ccn-the[data-s="${s}"]`), ngay = () => $('#ccn-ngay')?.dataset.ngay, cnOn = () => txt($('.ccn-bar .branch-tabs a.on')), DO = () => $$('.ccn-do .ca-mo').map(txt);
    const di = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait('.ccn-bar', 150); await sleep(500); }, dm = (d) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`, co = (x, d) => new RegExp(`, ${dm(d)}(/\\d{4})? ·`).test(x);
    const cn = (b) => `cn=${Q[b].id}`; localStorage.removeItem('ccTatCa'); localStorage.setItem('tcBranch', String(Q[0].id));

    // ---- mở trang
    await di('#/ca'); ok($('.ccn-bar') && !$('.cw-wk') && !$('.cw-wt') && !$('.cw-sum'), '1. không còn bảng tuần'); ok(ngay() === day && /Hôm nay/.test(txt($('#ccn-ngay'))) && txt($('#ccn-ngay')).includes(dm(day)), `2. mở hôm nay (${txt($('#ccn-ngay'))})`);
    ok(cnOn() === Q[0].code && $$('.ccn-the').length === 3 && $$('.ccn-the .ccn-t b').map(txt).join() === CA.join(), '3. quán nhớ từ lần trước, ba thẻ Sáng Chiều Tối'); tran('3b');
    ok(/Đang chốt/.test(txt(the('Sáng'))) && /Chốt tiếp/.test(txt(the('Sáng'))) && /Chưa mở/.test(txt(the('Chiều'))) && /Mở phiếu chốt ca/.test(txt(the('Chiều'))) && the('Chiều').matches('.none') && the('Sáng').matches('.warn'), '4. thẻ: đang chốt, chưa mở');
    ok(/\d\d:\d\d–\d\d:\d\d/.test(txt($('.ccn-t small'))), '5. thẻ có giờ ca'); ok(!$('#ccn-sau') && $$('.ccn-bar .ccn-mui.tat').length === 1 && $('#ccn-tr'), '6. ▶ khoá ở hôm nay, ◀ bấm được'); ok(!$('.ccn-ve'), '7. đang ở hôm nay thì không có Về hôm nay');
    { const h = [...$$('.ccn-bar .ccn-mui, #ccn-ngay, .ccn-nut')].map((x) => x.getBoundingClientRect().height); ok(Math.min(...h) >= 39.5 && $('#ccn-ngay').getBoundingClientRect().height >= 43.5, `8. nút đủ cao để bấm (${Math.min(...h)})`); }
    { const n = LOG('app_ca_overview').length; await di('#/ca'); ok(LOG('app_ca_overview').length === n + 1, `9. mỗi lần mở chỉ đọc danh sách ca của một ngày (${LOG('app_ca_overview').length - n})`); }

    // ---- ◀ ▶
    $('#ccn-tr').click(); await wait(() => ngay() === lui(1)); await sleep(400); ok(ngay() === lui(1) && /Hôm qua/.test(txt($('#ccn-ngay'))) && $('.ccn-ve') && $('#ccn-sau') && cnOn() === Q[0].code, `10. ◀ lùi một ngày, giữ quán (${ngay()})`);
    if (mgr) ok($$('.ccn-the.ds-wait, .ccn-the.ds-hold, .ccn-the.ds-kt').length === 3 && $$('.ccn-the .cw-dv').length === 3 && $$('.ccn-the .cw-dt').length === 3 && the('Sáng').dataset.ds === '1', '11. người đối soát: thẻ có Việc · Tiền, màu theo đối soát');
    else ok($$('.ccn-the.ok').length === 3 && !$('.cw-dv') && !$('.cw-con') && /Xem phiếu/.test(txt(the('Sáng'))) && !the('Sáng').dataset.ds, '11. nhân viên: thẻ ghi Xong, nút Xem phiếu, không có phần đối soát');
    ok(/Bàn 9/.test(txt(the('Sáng'))) && /50\.000/.test(txt(the('Sáng'))) && /Khách nợ trong ngày/i.test(txt($('.nd-h'))) && /Bàn 9/.test(txt($('.nd-card'))) && !/Bàn 8/.test(txt($('.nd-card'))), '12. khoản nợ của ca ở thẻ và mục Khách nợ trong ngày (chỉ ngày đang xem)'); { const x = LOG('app_ca_debt_week').pop()[2]; ok(x.p_from === lui(1) && x.p_to === lui(1) && x.p_branch === Q[0].id, '12b. chỉ đọc nợ của đúng ngày, đúng quán'); }
    $('#ccn-tr').click(); await wait(() => ngay() === lui(2)); await sleep(400); ok(the('Chiều').matches('.miss') && /Thiếu phiếu/.test(txt(the('Chiều'))) && (((await import('../js/app.js')).can('doi_soat')) ? /Mở phiếu bổ sung/ : /Nhờ quản lý mở/).test(txt(the('Chiều'))), '13. ngày đã qua thiếu phiếu → đỏ, Mở phiếu bổ sung');
    $('#ccn-sau').click(); await wait(() => ngay() === lui(1)); ok(ngay() === lui(1), '14. ▶ tiến một ngày'); $('.ccn-ve').click(); await wait(() => ngay() === day); ok(ngay() === day, '15. Về hôm nay');

    // ---- dòng nhắc phiếu chưa chốt xong 7 ngày qua
    { const mong = [[2, 'Chiều', 'thiếu phiếu'], [3, 'Tối', 'đang chốt'], [5, 'Sáng', 'thiếu phiếu'], [5, 'Chiều', 'thiếu phiếu']].filter(([k]) => coi(lui(k)));
      ok(DO().length === Math.min(3, mong.length) && mong.slice(0, 3).every(([k, s, t], i) => co(DO()[i], lui(k)) && DO()[i].includes(s) && DO()[i].includes(t)), `16. dòng nhắc: mới nhất trước, tối đa 3 (${DO().join(' | ')})`);
      ok(mong.length <= 3 || /còn 1 phiếu nữa/.test(txt($('.ccn-them'))), `17. nhiều hơn 3 thì ghi còn bao nhiêu (${txt($('.ccn-them'))})`); tran('17b'); }
    { const y = (e) => e.getBoundingClientRect(), d = y($('.ccn-do')); ok(d.top >= y($('.ccn-3')).bottom && d.bottom <= y($('.nd-card')).top && the('Sáng').getBoundingClientRect().top < d.top, '17c. dòng nhắc nằm dưới ba thẻ ca, trên Khách nợ (anh Tiến 01/12)'); }
    await di(`#/ca?ngay=${lui(2)}&${cn(0)}`); ok(!DO().some((x) => co(x, lui(2))) && DO().length >= 1, '18. ngày đang xem không lặp lại ở dòng nhắc');
    await di(`#/ca?${cn(0)}`); $$('.ccn-do .ca-mo').find((x) => /đang chốt/.test(txt(x)))?.click(); await wait(() => /^#\/ca\/phieu/.test(location.hash)); ok(location.hash.includes(`id=${M['0|3|Tối']}`), `19. bấm phiếu đang chốt → mở đúng phiếu (${location.hash})`);
    await di(`#/ca?${cn(0)}`); hoi = []; window.__DONGY = false; const qly = ((await import('../js/app.js')).can('doi_soat')), al20 = window.alert; let bao20 = ''; if (!qly) window.alert = (m) => { bao20 = m; };   /* tệp 241: nhân viên không mở ca cũ, chỉ báo */ $$('.ccn-do .ca-mo').find((x) => /thiếu phiếu/.test(txt(x)))?.click(); await sleep(300); window.alert = al20; ok((qly ? hoi.length === 1 && /phiếu bổ sung/.test(hoi[0]) : hoi.length === 0 && /Nhân viên chỉ mở phiếu mới/.test(bao20)) && /^#\/ca\?/.test(location.hash) && !DATA.shift_reports.some((x) => x.branch_id === Q[0].id && x.work_date === lui(2) && x.shift === 'Chiều'), `20. bấm phiếu thiếu: hỏi trước, không đồng ý thì không mở (${hoi[0]})`); window.__DONGY = true;
    await di(`#/ca?${cn(1)}`); ok(!$('.ccn-do'), '21. quán không thiếu phiếu nào → không có dòng nhắc');

    // ---- quán chưa dùng phiếu (anh chọn a)
    await di(`#/ca?ngay=${lui(3)}&${cn(2)}`); ok($$('.ccn-the.none').length === 3 && !$('.ccn-the.miss') && !$('.ccn-do') && /Chưa mở/.test(txt(the('Sáng'))), '22. quán 7 ngày liền không có phiếu: ghi Chưa mở, không đỏ, không nhắc');
    await di(`#/ca?ngay=${lui(9)}&${cn(3)}`); ok(!coi(lui(9)) || $$('.ccn-the.miss').length === 2, `23. ngày quán có phiếu thì ca còn lại vẫn là thiếu (${$$('.ccn-the.miss').length})`);

    // ---- bấm thẻ
    await di(`#/ca?ngay=${lui(1)}&${cn(0)}`); the('Chiều').click(); await wait(() => /^#\/ca\/(doi-soat|phieu)/.test(location.hash)); ok(mgr ? location.hash.startsWith(`#/ca/doi-soat?id=${M['0|1|Chiều']}&tab=`) : location.hash.startsWith(`#/ca/phieu?id=${M['0|1|Chiều']}`), `24. bấm thẻ ca đã gửi → ${mgr ? 'trang đối soát của ca' : 'phiếu'} (${location.hash})`);
    await di(`#/ca?${cn(0)}`); hoi = []; window.__DONGY = false; the('Chiều').click(); await sleep(300); ok(hoi.length === 1 && !/bổ sung/.test(hoi[0]) && /^#\/ca/.test(location.hash) && !/phieu/.test(location.hash), '25. bấm ca chưa mở của hôm nay: hỏi, không ghi bổ sung'); window.__DONGY = true;
    the('Chiều').click(); await wait(() => /^#\/ca\/phieu/.test(location.hash)); { const n = DATA.shift_reports.find((x) => x.branch_id === Q[0].id && x.work_date === day && x.shift === 'Chiều'); ok(n && location.hash.includes(`id=${n.id}`), '26. đồng ý → mở phiếu của đúng ngày, quán, ca'); await wait('#root .cm-card, #root .pc, #root .ph-wrap', 100); await sleep(800); DATA.shift_reports = DATA.shift_reports.filter((x) => x !== n); }

    // ---- lịch tháng
    await di(`#/ca?${cn(0)}`); { const n0 = LOG('app_ca_lich').length; $('#ccn-ngay').click(); await wait('.ccn-lich[data-doc="xong"]', 60); await sleep(150); const x = LOG('app_ca_lich').slice(n0); ok(x.length === 1 && x[0][2].p_branch === Q[0].id, '27. mở lịch chỉ đọc một lần, đúng quán'); }
    const L = () => $('.ccn-lich'), o = (d) => $(`[data-ccnd="${d}"]`), sangTh = async (d) => { if (!L()) { $('#ccn-ngay').click(); await sleep(150); } for (let i = 0; i < 4 && L().dataset.th !== d.slice(0, 7); i++) { $(L().dataset.th > d.slice(0, 7) ? '#ccn-thtr' : '#ccn-thsau').click(); await sleep(100); } await wait(() => L()?.dataset.doc !== 'dang', 60); await sleep(100); return o(d); };
    ok(L().dataset.th === th && $('#ccn-ngay').getAttribute('aria-expanded') === 'true' && o(day).getAttribute('aria-current') === 'date', '28. lịch mở ở tháng đang xem, đánh dấu ngày đang xem');
    { const K = mgr ? [[2, 'z-miss'], [3, 'z-dang'], [7, 'z-done']] : [[2, 'z-miss'], [3, 'z-dang'], [7, 'z-ok']], kq = []; for (const [k, z] of K) if (coi(lui(k))) { const e = await sangTh(lui(k)); kq.push(e?.matches('.' + z) ? '✓' : `${k}:${e?.className}`); } ok(kq.every((x) => x === '✓'), `29. màu ngày: thiếu phiếu, chưa xong, đã xong (${kq.join(' ')})`); }
    if (coi(lui(2))) { const e = await sangTh(lui(2)); ok(mgr ? /3 ca$/.test(txt(e)) : /thiếu 1$/.test(txt(e)), `30. ô ngày ghi ${mgr ? 'số ca chưa xong' : 'thiếu mấy phiếu'} (${txt(e)})`); }
    if (coi(lui(7))) { const e = await sangTh(lui(7)); ok(/✓$/.test(txt(e)), '31. ngày xong có dấu ✓'); }
    await di(`#/ca?${cn(0)}`); $('#ccn-ngay').click(); await wait('.ccn-lich[data-doc="xong"]', 60); ok($$('[data-ccnd]').filter((x) => x.dataset.ccnd > day).every((x) => !x.hasAttribute('href')) && o(day).hasAttribute('href') && $('#ccn-thsau').disabled, '32. ngày chưa tới, tháng sau không bấm được'); tran('32b'); ok(o(day).getAttribute('href') === `#/ca?ngay=${day}&${cn(0)}`, `32c. ô ngày giữ quán (${o(day).getAttribute('href')})`);
    { const A = o(day); A.scrollIntoView({ block: 'center' }); await sleep(150); const q = A.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); ok(A === e || A.contains(e), '33. lịch không bị che, bấm tới được'); const l = L().getBoundingClientRect(); ok(l.left >= 0 && l.right <= innerWidth + 1, '34. lịch nằm gọn trong màn hình'); window.scrollTo(0, 0); }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(150); ok(!L() && document.activeElement?.id === 'ccn-ngay', '35. Esc đóng lịch'); $('#ccn-ngay').click(); await sleep(150); $('h1').click(); await sleep(150); ok(!L(), '36. bấm ra ngoài đóng lịch');
    { const n = LOG('app_ca_lich').length; $('#ccn-ngay').click(); await sleep(300); ok(LOG('app_ca_lich').length === n && L()?.dataset.doc === 'xong', '37. mở lại không đọc lại'); }
    { const d = lui(1); (await sangTh(d)).click(); await wait(() => ngay() === d); ok(ngay() === d && cnOn() === Q[0].code && !L(), '38. bấm ngày trong lịch → mở ngày đó, giữ quán'); }
    await di(`#/ca?${cn(0)}`); if ($('.ccn-them')) { $('.ccn-them').scrollIntoView({ block: 'end' }); await sleep(100); $('.ccn-them').click(); await sleep(500); const q = $('#ccn-ngay').getBoundingClientRect(); ok(L() && q.top >= 0 && q.bottom <= innerHeight, `39. "còn … phiếu nữa" mở lịch, cuộn tới chỗ nút ngày (${Math.round(q.top)}/${innerHeight})`); window.scrollTo(0, 0); }
    await di(`#/ca?${cn(0)}`); window.__RPC_HOOK = (n) => { if (n === 'app_ca_lich') throw new Error('mất mạng'); }; $('#ccn-ngay').click(); await wait(() => L()?.dataset.doc === 'loi', 60); ok(/Chưa đọc được/.test(txt(L())) && o(day).hasAttribute('href'), '40. đọc lịch lỗi: báo, vẫn chọn ngày được'); window.__RPC_HOOK = null;
    $('#ccn-ngay').click(); await sleep(100); $('#ccn-ngay').click(); await wait('.ccn-lich[data-doc="xong"]', 60); ok(L()?.dataset.doc === 'xong', '41. mở lại thì đọc lại được');
    { const tr = addDays(`${th}-01`, -1).slice(0, 7); if (tr >= '2026-11') { const K = $('#ccn-kh'), n = DATA.shift_reports.filter((x) => x.branch_id === Q[0].id && x.work_date.startsWith(tr) && (x.status !== 'hoan_thanh' || (mgr && x.recon_status !== 'hoan_thanh'))).length; ok(n ? K && txt(K).includes('ca chưa xong') : true, `42. tháng trước còn ca chưa xong có dòng nhắc (${txt(K)})`); if (K) { K.click(); await sleep(300); ok(L().dataset.th === tr, '43. bấm dòng nhắc → sang tháng trước'); } } }
    { for (let i = 0; i < 14 && L() && !$('#ccn-thtr').disabled; i++) { $('#ccn-thtr').click(); await sleep(60); } ok(L()?.dataset.th === '2026-11' && $('#ccn-thtr').disabled, '44. không lùi trước tháng 11/2026'); }

    // ---- đường dẫn
    await di(`#/ca?ngay=${addDays(day, 1)}&${cn(0)}`); ok(ngay() === day, '45. ?ngay= ngày mai → hôm nay'); await di('#/ca?ngay=abc'); ok(ngay() === day && $$('.ccn-the').length === 3, '46. ?ngay= sai dạng → hôm nay, không trắng trang');
    await di(`#/ca?ngay=2026-10-15&${cn(0)}`); ok(ngay() === '2026-11-01' && !$('#ccn-tr'), '47. trước 01/11/2026 → 01/11, ◀ khoá'); await di(`#/ca?tuan=2026-11-02&${cn(0)}`); ok(ngay() === (lui(6) <= '2026-11-08' && day <= '2026-11-08' ? day : '2026-11-02'), `48. ?tuan= cũ → Thứ 2 tuần đó (${ngay()})`);
    await di('#/ca?cn=99999'); ok($$('.ccn-the').length === 3 && cnOn() === Q[0].code, '49. quán không có → quán đã nhớ'); localStorage.setItem('tcBranch', '99999'); await di('#/ca'); ok(cnOn() === Q[0].code, '50. quán đã nhớ không còn → quán đầu');
    $$('.ccn-bar .branch-tabs a').find((a) => txt(a) === Q[1].code).click(); await wait(() => cnOn() === Q[1].code); ok(localStorage.getItem('tcBranch') === String(Q[1].id), '51. đổi quán, nhớ quán chung với trang khác');

    // ---- Tất cả
    const tatA = () => $$('.ccn-bar .branch-tabs a').find((a) => txt(a) === 'Tất cả');
    if (!mgr) { ok(!tatA(), '52. nhân viên không có Tất cả'); await di('#/ca?cn=tat'); ok($$('.ccn-the').length === 3 && !$('.cw-t'), '53. nhân viên gõ đường dẫn Tất cả → vẫn một quán'); localStorage.setItem('ccTatCa', '1'); await di('#/ca'); ok($$('.ccn-the').length === 3 && !$('.cw-t'), '54. nhân viên: nhớ Tất cả cũng không có hiệu lực'); localStorage.removeItem('ccTatCa'); }
    else {
      await di(`#/ca?ngay=${lui(2)}&${cn(0)}`); tatA().click(); await wait('.cw-t'); await sleep(400); ok(ngay() === lui(2) && $$('.cw-t tbody tr').length === Q.length && $$('.cw-t thead th').map(txt).filter(Boolean).join() === CA.join() && !$('.ccn-the'), '52. Tất cả: bảng quán × ca của ngày đang xem');
      const O = (b, s) => $(`.cw-t .cw-c[data-b="${Q[b].id}"][data-s="${s}"]`); ok(O(0, 'Chiều').dataset.z === 'miss' && /Thiếu phiếu/.test(txt(O(0, 'Chiều'))) && O(1, 'Sáng').dataset.z === 'done' && O(1, 'Sáng').matches('.ds-done') && O(2, 'Sáng').dataset.z === 'none', `53. ô: thiếu phiếu, đã đối soát, quán chưa dùng (${[O(0, 'Chiều'), O(1, 'Sáng'), O(2, 'Sáng')].map((x) => x.dataset.z).join()})`);
      { const x = (await rpc('app_ca_lich', { p_from: lui(2), p_to: lui(2) })).find((y) => y.id === M['0|2|Sáng']); const { dsKind } = await import('../js/pages/chot_ca.js'); ok(O(0, 'Sáng').dataset.z === dsKind(x.ds).k, `54. ô chưa đối soát: cùng xếp loại với thẻ (${O(0, 'Sáng').dataset.z})`); }
      ok(/\d+ ca xong · \d+ ca chưa xong · \d+ thiếu phiếu/.test(txt($('.ccn-dem'))), `55. dòng đếm (${txt($('.ccn-dem'))})`); tran('55b'); ok(DO().length >= 1 && DO().every((x) => x.startsWith(Q[0].code)) && !DO().some((x) => x.includes(Q[2].code)), `56. dòng nhắc ghi mã quán, quán chưa dùng không nhắc (${DO().join(' | ')})`); ok($('.ccn-do').getBoundingClientRect().top >= $('.cw-t').getBoundingClientRect().bottom, '56b. Tất cả: dòng nhắc nằm dưới bảng');
      ok(!$('.nd-card') && !$('.cw-con'), '57. Tất cả: không có Khách nợ, không có Làm ca cũ nhất'); { const n = LOG('app_ca_ds_tuan').length; await di(`#/ca?ngay=${lui(2)}&cn=tat`); ok(LOG('app_ca_ds_tuan').length === n, '58. Tất cả không hỏi đối soát từng quán'); }
      O(1, 'Sáng').click(); await wait(() => /^#\/ca\/doi-soat/.test(location.hash)); ok(location.hash.startsWith(`#/ca/doi-soat?id=${M['1|2|Sáng']}&tab=xong`), `59. bấm ô → trang đối soát của ca (${location.hash})`);
      await di(`#/ca?ngay=${lui(3)}&cn=tat`); O(0, 'Tối').click(); await wait(() => /^#\/ca\/phieu/.test(location.hash)); ok(location.hash.includes(`id=${M['0|3|Tối']}`), '60. ô đang chốt → phiếu');
      await di('#/ca'); ok($('.cw-t') && cnOn() === 'Tất cả', '61. nhớ Tất cả'); ok(localStorage.getItem('tcBranch') === String(Q[0].id), '62. Tất cả không làm mất quán đã nhớ của trang khác');
      { const n0 = LOG('app_ca_lich').length; $('#ccn-ngay').click(); await wait('.ccn-lich[data-doc="xong"]', 60); const x = LOG('app_ca_lich').slice(n0); ok(x.length === 1 && x[0][2].p_branch === null && L() && o(day), '63. lịch của Tất cả đọc mọi quán'); tran('63b'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }
      $$('.ccn-bar .branch-tabs a').find((a) => txt(a) === Q[0].code).click(); await wait(() => cnOn() === Q[0].code); await di('#/ca'); ok(cnOn() === Q[0].code, '64. chọn một quán thì thôi Tất cả');
    }

    // ---- máy chủ chưa có hàm mới
    window.__KO236 = true; await di(`#/ca?ngay=${lui(2)}&${cn(0)}`); ok($$('.ccn-the').length === 3 && the('Chiều').matches('.miss') && !$('.ccn-do'), '65. máy chủ chưa có hàm: thẻ vẫn đủ, không dòng nhắc');
    await di(`#/ca?ngay=${lui(3)}&${cn(2)}`); ok(!coi(lui(3)) || $$('.ccn-the.miss').length === 3, '66. chưa đọc được danh sách phiếu thì thiếu vẫn đỏ như cũ'); if (mgr) { await di(`#/ca?ngay=${lui(2)}&cn=tat`); ok($$('.cw-t .cw-c').length === Q.length * 3, '67. Tất cả vẫn hiện'); await di(`#/ca?${cn(0)}`); } window.__KO236 = false;

    // ---- nửa đêm (giả đồng hồ, cùng ngày)
    const that = Date.now, luc = (gio) => { const t = Date.parse(`${day}T${gio}:00+07:00`) - that(); Date.now = () => that() + t; };
    if (day > '2026-11-01') {
      const qua = DATA.shift_reports.find((x) => x.id === M['0|1|Tối']); qua.status = 'dang_chot'; localStorage.setItem('tcBranch', String(Q[0].id)); localStorage.removeItem('ccTatCa');
      luc('00:30'); await di('#/ca'); ok(ngay() === lui(1) && /hôm qua vì còn ca chưa chốt xong/.test(txt($('#ccn-dem'))) && the('Tối').matches('.warn'), `68. 00:30, hôm qua còn ca dở → mở hôm qua (${ngay()})`); tran('68b');
      $('#ccn-dem a').click(); await wait(() => ngay() === day); await sleep(300); ok(ngay() === day && !$('#ccn-dem'), '69. bấm Về hôm nay thì ở lại hôm nay'); await di(`#/ca?ngay=${day}&${cn(0)}`); ok(ngay() === day, '70. có ?ngay= thì theo đường dẫn');
      luc('04:59'); await di('#/ca'); ok(ngay() === lui(1), '71. 04:59 vẫn mở hôm qua'); luc('05:00'); await di('#/ca'); ok(ngay() === day && !$('#ccn-dem'), '72. 05:00 → hôm nay');
      luc('00:30'); qua.status = 'hoan_thanh'; await di('#/ca'); ok(ngay() === day && !$('#ccn-dem'), '73. 00:30, hôm qua xong hết → hôm nay');
      { const i = DATA.shift_reports.indexOf(qua); DATA.shift_reports.splice(i, 1); await di('#/ca'); ok(ngay() === lui(1), '74. 00:30, hôm qua thiếu phiếu ca Tối → mở hôm qua'); DATA.shift_reports.push(qua); }
      await di(`#/ca?${cn(2)}`); ok(ngay() === day, '75. 00:30, quán chưa dùng phiếu → hôm nay'); Date.now = that;
    }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'chốt ca xem ngày', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
