// Tab Nợ của Sổ thu chi + 2 ô Tổng thu / Tổng chi ở tab Tổng (anh Tiến 03/12: "tab thu chi sẽ hiện tổng thu tổng chi và có bộ lọc nợ").
// 04/12: tab Nợ bỏ — việc của nó ở khung Ai còn nợ (#stc-no) của tab Tổng; người nợ lấy từ Công nợ (app_cn_book), từng khoản theo ca ở trang một người.
// Tab Nợ: cho nợ (Sổ chi) + thu nợ (Sổ thu), tiền mặt + chuyển khoản, gộp theo người; còn nợ hiện tại. Quỹ ngoài không có tab Nợ.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: stc_gia.js (dữ liệu stc_fixture.js, tháng 2026-11, LHP).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(400); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const num = (s) => Number(String(s || '').replace(/[^\d]/g, ''));
  const tx = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const U = '#/quan-ly/so-thu-chi?cn=1&thang=2026-11';
  // cộng các ô số của một sổ (cả tiền mặt lẫn chuyển khoản), bỏ ô trong `bo`
  const tiles = async (book, only, bo = []) => { let s = 0;
    for (const pm of ['tm', 'ck']) { await go(`${U}&tab=${book}&pm=${pm}`, '.stc-tile');
      $$('.stc-tile').forEach((t) => { const k = t.dataset.col; if ((only ? k === only : !bo.includes(k))) s += num(tx($('b', t))); }); }
    return s; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const choNo = await tiles('chi', 'no'); const thuNo = await tiles('thu', 'no');
    const thu = await tiles('thu', null, ['lc']); const chi = await tiles('chi', null, ['lc']);
    // người nợ của Công nợ (máy chủ giả: bảng riêng với sổ tháng) — ghi Anh Dũng 90.000 + Kho Tổng để khớp tên trong sổ
    const { rpc } = await import('../js/sb.js');
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khac', name: 'Anh Dũng', phone: '', kind: 'ck', amount: 90000, date: '2026-11-20', note: '' } });
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'kho', name: 'Kho Tổng', phone: '', kind: 'muon', amount: 300000, date: '2026-11-19', note: '' } });
    // 1. tab Nợ cũ → tab Tổng, khung Ai còn nợ; thanh tab không còn "Nợ"
    await go(`${U}&tab=no`, '#stc-no');
    ok(!$$('.stc-tabs a').some((a) => /^nợ$/i.test(a.textContent.trim())) && /tab=tong/.test(location.hash) && !!$('#stc-no'), '1. tab=no cũ về tab Tổng, có khung Ai còn nợ, thanh tab không còn "Nợ"');
    // 2. dòng số khớp hai sổ: cho nợ = ô Cho nợ của Sổ chi (TM + CK), đã thu = ô Thu nợ của Sổ thu (TM + CK)
    const sums = $$('#stc-no .cn-paidm b').map((b) => num(tx(b)));
    ok(sums[0] === choNo && choNo > 0, `2. cho nợ tháng này ${sums[0]} = ô Cho nợ của Sổ chi ${choNo}`);
    ok(sums[1] === thuNo && thuNo > 0, `2. đã thu nợ ${sums[1]} = ô Thu nợ của Sổ thu ${thuNo}`);
    const CB = await rpc('app_cn_book', { p_branch: 1 }); const conB = CB.rows.filter((x) => !x.closed).reduce((t, x) => t + Number(x.amount), 0);
    ok(num(tx($('#stc-no .cn-top .cn-big b'))) === conB, `2. còn nợ hiện tại = tổng còn nợ của Công nợ ${conB} (${num(tx($('#stc-no .cn-top .cn-big b')))})`);
    // 3. người nội bộ mỗi người một dòng; Kho Tổng ✓ không nhắc
    const pr = (w) => $$('#stc-no a.cn-ph').find((a) => tx($('b', a)).toLowerCase() === w);
    ok(!!pr('kho tổng') && /không nhắc/i.test(tx(pr('kho tổng'))), '3. Kho Tổng một dòng, ✓ không nhắc');
    ok(!!pr('anh dũng') && /90\.000/.test(tx(pr('anh dũng'))), '3. Anh Dũng một dòng, còn nợ 90.000');
    // 5. tìm tên (không dấu cũng được)
    const qi = $('#stc-no #cn-find'); const vis = () => $$('#stc-no .cn-p').filter((r) => !r.hidden && r.offsetParent);
    const nAll = vis().length;
    qi.value = 'dung'; qi.dispatchEvent(new Event('input', { bubbles: true })); await sleep(150);
    ok(vis().length === 1 && /anh dũng/i.test(tx(vis()[0])), '5. gõ "dung" chỉ còn Anh Dũng');
    qi.value = ''; qi.dispatchEvent(new Event('input', { bubbles: true })); await sleep(150);
    ok(vis().length === nAll, '5. xoá ô tìm thì hiện lại đủ');
    // 4. bấm tên → trang một người: từng khoản Cho nợ theo ngày, ca + nút Thu nợ
    pr('anh dũng')?.click(); await sleep(800); await wait('#stc-no .cn-one'); await sleep(300);
    const ks = $$('#stc-no .stc-nk');
    ok(ks.length === 2 && ks.every((k) => /cho nợ/i.test(tx(k)) && /ca /i.test(tx(k)) && /chuyển khoản/i.test(tx(k))), `4. mở Anh Dũng: 2 dòng Cho nợ, có ca và "chuyển khoản" (${ks.length})`);
    const tn = $('#stc-no .cn-thuno');
    ok(!!tn, '4. có nút Thu nợ cho khoản còn nợ');
    if (tn) { tn.click(); const d = await wait(() => $('dialog[open]'), 30); ok(!!d && /thu nợ/i.test(tx(d)), '4. bấm Thu nợ mở hộp thu nợ'); d?.close(); await sleep(200); }
    fits('khung Ai còn nợ, đã mở một người');
    // 6. tab Tổng: 2 ô lớn Tổng thu / Tổng chi, gộp tiền mặt + chuyển khoản, không tính luân chuyển
    await go(`${U}&tab=tong`, '.stc-tcs');
    const tc = $$('.stc-tc');
    ok(tc.length === 2 && /tổng thu/i.test(tx(tc[0])) && /tổng chi/i.test(tx(tc[1])), '6. tab Tổng có 2 ô Tổng thu, Tổng chi');
    ok(num(tx($('.v', tc[0]))) === thu, `6. Tổng thu ${num(tx($('.v', tc[0])))} = các ô Sổ thu trừ Luân chuyển (TM + CK) ${thu}`);
    ok(num(tx($('.v', tc[1]))) === chi, `6. Tổng chi ${num(tx($('.v', tc[1])))} = các ô Sổ chi trừ Luân chuyển (TM + CK) ${chi}`);
    fits('tab Tổng');
    tc[1].click(); await sleep(600); await wait('.stc-tile');
    ok(/tab=chi/.test(location.hash) && !!$('.stc-tile'), '6. bấm ô Tổng chi sang Sổ chi');
    // 7. Quỹ ngoài (chỉ Chủ): không có tab Nợ; đường dẫn tab=no tự về Tổng
    if (role === 'chu') {
      await go('#/quan-ly/so-thu-chi?cn=ngoai&thang=2026-11&tab=no', '.stc-bigs');
      ok(!$$('.stc-tabs a').some((a) => /^nợ$/i.test(a.textContent.trim())) && !$('#stc-no') && !!$('.stc-bigs'), '7. Quỹ ngoài không có khung Ai còn nợ, tab=no hiện trang Tổng');
    }
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_tabno ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
