// Sổ thu chi gộp 3 tab Tổng · Thu · Chi (anh Tiến 04/12/2026, thiết kế tai_lieu/superpowers/specs/2026-12-04-so-thu-chi-gop-design.md).
// A: tab Thu / Chi mở sẵn, ai ghi, màu theo loại, lọc Nợ của ai / Chênh lệch, ngay=, tháng nhiều khoản. B: khung Chênh lệch. C: khung Ai còn nợ (+ role=ql&noassign=1). D: thanh nhảy nhanh, Chốt tiền, Chọn mục ›, menu.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: stc_gia.js (dữ liệu stc_fixture.js, tháng 2026-11, LHP).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(400); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const tx = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const inView = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight; };
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const U = '#/quan-ly/so-thu-chi?cn=1&thang=2026-11';
  const setSel = async (k, v) => { const s = $(`select[data-lf="${k}"]`); if (!s) return false; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(700); return true; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const tc = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();   // chữ gốc (nút in hoa bằng CSS)
    const calls = (fn, from = 0) => (window.__LOG || []).slice(from).filter((x) => x[0] === 'rpc' && x[1] === fn).map((x) => x[2] || {});
    const near = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    if (new URLSearchParams(location.search).get('noassign')) {   // ---------- C6. chưa được giao quán ở Bảng phân công: vẫn thấy Ai còn nợ (như trang Công nợ cũ)
      await go(`${U}&tab=tong`, '#stc-no');
      ok(!!$('#stc-no'), 'C6. chưa được giao quán: tab Tổng vẫn có khung Ai còn nợ');
      ok(/chưa được giao/i.test(tx($('#stc-page'))), 'C6. có dòng "chưa được giao quán này"');
      ok(!$('#stc-lech') && !$('.stc-bigs'), 'C6. không có khung tiền khác');
      await go(`${U}&tab=thu`, '.stc-tabs'); ok(/chưa được giao/i.test(tx($('#stc-page'))) && !$('.stc-day'), 'C6. tab Thu: dòng chưa được giao, không có sổ');
      fits('chưa được giao');
      ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
      // C7. đường Công nợ cũ không ghi quán, máy mới (chưa nhớ quán), chỉ xem được công nợ ở quán 2 → tự tìm ra quán 2 (như trang Công nợ cũ)
      try { localStorage.removeItem('tcBranch'); } catch (_) { /* bỏ qua */ }
      window.__CN_ONLY = 2; location.hash = '#/__tam'; await sleep(250); location.hash = '#/quan-ly/cong-no'; await sleep(1800); await wait('#stc-no, #trang-lai, .alert'); await sleep(400);
      ok(!!$('#stc-no .cn-ks, #stc-no h3') && /[?&]cn=2/.test($('.branch-tabs a.on')?.getAttribute('href') || '') , `C7. không ghi quán: tự mở quán xem được công nợ (quán 2) (${$('.branch-tabs a.on')?.getAttribute('href')} · ${tx($('#stc-page')).slice(0, 80)})`);
      window.__CN_ONLY = null;
      // C8. lỗi mạng tạm thời khi tải công nợ → trang báo lỗi có nút Thử lại, không báo nhầm "không xem được công nợ"
      window.__RPC_HOOK = (nm) => { if (nm === 'app_cn_book') throw new Error('Failed to fetch'); };
      location.hash = '#/__tam'; await sleep(250); location.hash = `${U}&tab=tong&t=${Date.now()}`; await sleep(1800); await wait('#trang-lai, #stc-no'); await sleep(300);
      ok(!!$('#trang-lai') && !/không xem được công nợ/i.test(tx(document.body)), `C8. lỗi mạng: có nút Thử lại, không báo nhầm không có quyền (${tx($('#root')).slice(0, 80)})`);
      window.__RPC_HOOK = null; window.__ERR = [];
      out.push({ route: `flow_stc_gop ${role} noassign`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad }); return;
    }
    // ---------- A1. chỉ 3 tab; tab=no cũ về Tổng
    await go(`${U}&tab=chi`, '.stc-tabs');
    ok(JSON.stringify($$('.stc-tabs a').map((a) => a.textContent.trim())) === JSON.stringify(['Tổng', 'Thu', 'Chi']), `A1. thanh tab đúng Tổng · Thu · Chi (${$$('.stc-tabs a').map((a) => a.textContent.trim()).join(' · ')})`);
    if (role === 'chu') {
      await go('#/quan-ly/so-thu-chi?cn=ngoai&thang=2026-11&tab=chi', '.stc-tabs');
      ok(JSON.stringify($$('.stc-tabs a').map((a) => a.textContent.trim())) === JSON.stringify(['Tổng', 'Thu', 'Chi']), 'A1. Quỹ ngoài cũng 3 tab');
    }
    location.hash = `${U}&tab=no`; await sleep(1200); await wait('.stc-tabs');
    ok(/tab=tong/.test(location.hash) && /xem=no/.test(location.hash), `A1. tab=no cũ chuyển sang tab=tong&xem=no (${location.hash})`);
    // ---------- A2. Sổ chi mở sẵn từng khoản, có "ai ghi", Thu gọn
    await go(`${U}&tab=chi`, '.stc-day');
    const days = $$('.stc-day'); const open = $$('.stc-day.open');
    ok(days.length > 0 && open.length === days.length && $$('.stc-it').length > 3, `A2. vào là mở hết ngày (${open.length}/${days.length}) và thấy từng khoản (${$$('.stc-it').length})`);
    ok($$('.stc-it .nt-duoi').some((d) => /(Nhân viên|Quản lý|Chủ) ghi/.test(tx(d))), 'A2. dòng khoản nhân viên / quản lý ghi có chữ "ai ghi" (dòng dưới, tệp 287)');
    const thuGon = $$('.stc-tools button').find((b) => /thu gọn/i.test(tx(b)));
    if (thuGon) { thuGon.click(); await sleep(500); }
    ok(!!thuGon && $$('.stc-day.open').length === 0, 'A2. bấm Thu gọn thì gập hết');
    await go(`${U}&tab=chi`, '.stc-day');
    ok($$('.stc-day.open').length === 0, 'A2. đã Thu gọn thì vào lại vẫn gập (nhớ trong phiên)');
    const moHet = $$('.stc-tools button').find((b) => /mở hết/i.test(tx(b))); if (moHet) { moHet.click(); await sleep(500); }
    ok($$('.stc-day.open').length === $$('.stc-day').length, 'A2. bấm Mở hết thì mở lại');
    // ---------- A3. màu theo loại: Cho nợ cam (k-cho), Thu nợ tím (k-tra), Các khoản chi đỏ (k-chi)
    await go(`${U}&tab=chi&pm=ck`, '.stc-day');
    const choTag = $$('.stc-it .stc-tag').find((t) => /cho nợ/i.test(tx(t)));
    ok(!!choTag && choTag.classList.contains('k-cho'), 'A3. nhãn Cho nợ có lớp k-cho');
    const choAmt = choTag && $('.stc-amt', choTag.closest('.stc-it'));
    ok(!!choAmt && choAmt.classList.contains('k-cho'), 'A3. số tiền Cho nợ cùng màu');
    ok(!!$('.stc-tile .stc-tag.k-cho') && !!$('.stc-tile .stc-tag.k-chi'), 'A3. ô tổng đầu tab Chi tô màu theo loại');
    await go(`${U}&tab=thu&pm=tm`, '.stc-day');
    const traTag = $$('.stc-it .stc-tag').find((t) => /thu nợ/i.test(tx(t)));
    ok(!!traTag && traTag.classList.contains('k-tra'), 'A3. nhãn Thu nợ ở tab Thu có lớp k-tra');
    ok(!!choAmt && !!traTag && getComputedStyle(choTag).color !== getComputedStyle(traTag).color, 'A3. cam (cho nợ) khác tím (thu nợ)');
    // ---------- A4. lọc Nợ của ai / Chênh lệch
    await go(`${U}&tab=chi&pm=ck`, '.stc-day');
    const noSel = $('select[data-lf="no"]');
    const noV = noSel ? [...noSel.options].map((o) => o.value) : [];   // 23/12 anh Tiến: chỉ Khách, Kho tổng + người nợ có tên đã lưu (không tên ghi tay của khoản khách, không nhóm Chủ / Người nhà)
    ok(JSON.stringify(noV) === JSON.stringify(['', 'g:khach', 'g:kho', 'p:Chủ thử']), `A4. ô "Nợ của ai" chỉ có Khách, Kho tổng, người nợ đã lưu (${noV.join(' · ')})`);
    ok(!!$('select[data-lf="cl"]'), 'A4. có ô lọc Chênh lệch');
    await setSel('no', 'g:khach'); await wait('.stc-locrow');
    const rows = $$('.stc-flat .stc-it');
    ok(rows.length >= 2 && rows.filter((r) => /anh dũng/i.test(tx(r))).length === 2 && rows.every((r) => r.querySelector('.stc-tag.k-cho')), `A4. lọc Khách có 2 khoản cho nợ Anh Dũng, chỉ khoản cho nợ (${rows.length})`);
    ok($$('.stc-locrow .stc-chip').some((c) => /khách/i.test(tx(c))), 'A4. dòng Đang lọc có chip Khách ✕');
    await setSel('cl', 'con');
    ok(!$$('.stc-flat .stc-it').length, 'A4. thêm lọc Chênh lệch còn → 0 khoản (giao điều kiện)');
    const clr = $('#stc-lfclr'); if (clr) { clr.click(); await sleep(800); }
    ok(!!$('.stc-day.open') && !/loc=/.test(location.hash), 'A4. Bỏ lọc → về sổ theo ngày mở sẵn');
    // ---------- A5. ngay= cuộn tới ngày
    {   // A8. anh Tiến 04/12: mỗi khoản hiện đủ nội dung ngay trên dòng — ngày · ca · tiền mặt / chuyển khoản · người nợ (+ nhãn ai ghi), không phải bấm mở
      await go(`${U}&tab=chi&pm=ck`, '.stc-day');
      const its = $$('#stc-book .stc-day.open .stc-it:not(.add)').filter((i) => !i.classList.contains('void'));
      const inf = its.map((i) => tx(i.querySelector('.nt-duoi')));   // tệp 287: dòng dưới "Ca Sáng 18/11 / Ngoài ca 18/11 · ai ghi · giờ · loại tiền" (ngày nằm trong nơi)
      ok(its.length > 0 && inf.every((t) => /^(Ca \S+ \d{2}\/\d{2}|Ngoài ca \d{2}\/\d{2}) · /.test(t) && /Chuyển khoản/.test(t)), `A8. sổ theo ngày: mỗi khoản có dòng ngày · ca · chuyển khoản (${inf.slice(0, 2).join(' | ')})`);
      const cho = its.find((i) => i.querySelector('.stc-tag.k-cho') && /anh dũng/i.test(tx(i)));
      ok(!!cho && /người nợ: anh dũng/i.test(tx(cho.querySelector('.nt-duoi'))), `A8. khoản cho nợ ghi người nợ ngay trên dòng (${tx(cho?.querySelector('.nt-duoi'))})`);
      ok(its.some((i) => /(Nhân viên|Quản lý|Chủ) ghi/.test(tx(i.querySelector('.nt-duoi')))), 'A8. vẫn có chữ ai ghi trên dòng');
      await go(`${U}&tab=chi&pm=ck&cot=no`, '.stc-tabs');
      const fh = $$('#stc-book .stc-fr').map((r) => tx(r.querySelector('.nt-duoi')));
      ok(fh.length > 0 && fh.every((t) => /^(Ca \S+ \d{2}\/\d{2}|Ngoài ca \d{2}\/\d{2}) · /.test(t) && /Chuyển khoản/.test(t)), `A8. xem theo loại: dòng đầu mỗi khoản đủ ngày · ca · chuyển khoản (${fh.slice(0, 2).join(' | ')})`);
      fits('dòng hiện đủ nội dung');
    }
    {   // A7. lọc chồng: ô Loại (cot=) + Nợ của ai → dòng Đang lọc có ✕ cho ô Loại; Bỏ hết xoá cả ô Loại; nút ⚙ Lọc đếm cả Nợ của ai
      await go(`${U}&tab=chi&pm=ck&cot=no`, '.stc-tabs'); await setSel('no', 'g:khach');
      const chips = $$('.stc-locrow [data-unloc]').map((b) => b.dataset.unloc);
      ok(chips.includes('cot') && chips.includes('no'), `A7. Đang lọc có ✕ cho ô Loại và Nợ của ai (${chips.join(',')})`);
      ok(/\(\d\)/.test(tc($('.stc-fbtn'))), `A7. nút ⚙ Lọc đếm cả Nợ của ai (${tc($('.stc-fbtn'))})`);
      const all = $('.stc-locrow [data-unloc="all"]'); if (all) { all.click(); await sleep(1200); await wait('.stc-day'); }
      ok(!/[?&]cot=/.test(location.hash) && !/[?&]loc=/.test(location.hash) && !!$('.stc-day') && !$('.stc-locrow'), `A7. Bỏ hết xoá mọi lọc kể cả ô Loại (${location.hash})`);
    }
    await go(`${U}&tab=chi&pm=tm&ngay=2026-11-18`, '.stc-day'); await sleep(600);
    ok(inView($('[data-ngay="2026-11-18"]')), 'A5. ngay=18/11 ở tab Chi cuộn tới đúng ngày');
    await go(`${U}&tab=tong&pm=ck&ngay=2026-11-18`, '.stc-dd'); await sleep(600);
    const dd = $('.stc-dd[data-ngay="2026-11-18"]');
    ok(!!dd && dd.classList.contains('stc-hl') && inView(dd), 'A5. tab Tổng: dòng 18/11 của Tồn quỹ theo ngày được tô và trong khung nhìn');
    fits('tab Tổng');
    // ---------- A6. tháng nhiều khoản
    window.__STC_NHIEU = 300; await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=chi', '.stc-tabs');   // đổi tháng để bỏ bộ nhớ đệm sổ
    const t0 = performance.now();
    await go(`${U}&tab=chi&pm=tm`, '.stc-day');
    const ms = performance.now() - t0;
    ok($$('.stc-it').length > 150 && ms < 4500, `A6. 300 khoản giả vẫn mở sẵn, vẽ xong ${Math.round(ms)} ms`);
    fits('tab Chi nhiều khoản');
    window.__STC_NHIEU = 0; await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=chi', '.stc-tabs');
    await go(`${U}&tab=thu`, '.stc-day'); fits('tab Thu');
    await go(`${U}&tab=chi`, '.stc-day'); fits('tab Chi');
    {   // A9. 23/12 anh Tiến: khoản Khách mượn tiền két (m:) hiện Đã thu · ngày ca / Còn nợ như Nợ CK; trùng tên khác tiền thì ghép theo số tiền
      const mi = (id, who, amt) => ({ id, date: '2026-11-18', ca_id: 182, book: 'chi', pm: 'tm', col: 'no', amount: amt, title: 'Khách mượn – ' + who, meta: 'Khách mượn tiền két (Nợ TM)', src: 'move', checked: true, no_cost: true });
      window.__MUON = { items: [mi('m:182:a#1', 'Bàn 7', 40000), mi('m:182:b#1', 'Bàn 3', 85000), mi('m:182:c#1', 'Khách', 30000), mi('m:182:d#1', 'Khách', 63000)],
        ca_debts: [{ report_id: 182, t: 'moi', id: 710, who: 'Bàn 7', kind: 'muon', amount: 40000, left: 0 }, { report_id: 182, t: 'moi', id: 711, who: 'Khách', kind: 'muon', amount: 30000, left: 0 }, { report_id: 182, t: 'moi', id: 712, who: 'Khách', kind: 'muon', amount: 63000, left: 63000 }],
        debt_paid: { 710: { date: '2026-11-19', shift: 'Sáng', pm: 'tien_mat' }, 711: { date: '2026-11-20', shift: null, pm: 'chuyen_khoan' } } };
      await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=chi', '.stc-tabs');   // đổi tháng để bỏ bộ nhớ đệm sổ
      await go(`${U}&tab=chi&pm=tm&cot=no`, '.stc-tabs'); await sleep(300);
      const byT = (t, amt) => $$('.stc-it').find((i) => tx(i).includes(t) && tx(i).replace(/\D/g, '').includes(String(amt)));
      const a = byT('Bàn 7', 40000), b = byT('Bàn 3', 85000), c = byT('mượn – Khách', 30000), e = byT('mượn – Khách', 63000);
      ok(!!a && /Đã thu · 19\/11 ca Sáng · tiền mặt/i.test(tx(a)), `A9. khách mượn đã trả hiện Đã thu · ngày ca (${tx(a?.querySelector('.stc-pills'))})`);
      ok(!!b && /Còn nợ 85\.000/i.test(tx(b)), `A9. khách mượn chưa trả hiện Còn nợ (${tx(b?.querySelector('.stc-pills'))})`);
      ok(!!c && /Đã thu · 20\/11 · quản lý thu · chuyển khoản/i.test(tx(c)) && !!e && /Còn nợ 63\.000/i.test(tx(e)), `A9. trùng tên "Khách" ghép đúng theo số tiền (${tx(c?.querySelector('.stc-pills'))} | ${tx(e?.querySelector('.stc-pills'))})`);
      fits('nhãn Đã thu / Còn nợ của khách mượn');
      window.__MUON = null; await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=chi', '.stc-tabs');
    }
    // ---------- B. khung Chênh lệch tiền từng ca ở tab Tổng (số như trang Chênh lệch cũ trên cùng dữ liệu: thiếu −120.000 · dư +30.000 · còn 60.000 · chờ Chủ 50.000 · xong 40.000)
    await go(`${U}&tab=tong`, '.stc-todo');
    const L = $('#stc-lech');
    ok(!!L, 'B1. tab Tổng có khung Chênh lệch tiền từng ca');
    const tl = $$('#stc-lech .cl-tile').map((t) => tx(t).replace(/\s+/g, ' '));
    ok(tl.length === 5 && /120\.000/.test(tl[0]) && /30\.000/.test(tl[1]) && /60\.000/.test(tl[2]) && /50\.000/.test(tl[3]) && /40\.000/.test(tl[4]), `B1. 5 ô số khớp trang cũ (${tl.join(' | ')})`);
    ok($$('#stc-lech [data-f="dir"]').some((b) => /dư/i.test(tx(b))) && /dư/i.test(tl[1] || ''), 'B1. có ô Tổng dư và lọc Chỉ dư (chênh lệch thừa)');
    ok(!$$('#stc-lech th').some((th) => /cơ sở/i.test(tx(th))), 'B1. không còn cột Cơ sở (xem một quán)');
    const pr = $('#stc-lech [data-f="st"][aria-pressed="true"]');
    ok(!!pr && /còn/i.test(tx(pr)), 'B1. mặc định lọc "Còn chênh lệch" khi còn dòng chưa xử lý');
    const all = $$('#stc-lech [data-f="st"]').find((b) => /tất cả/i.test(tx(b))); if (all) { all.click(); await sleep(400); }
    ok($$('#stc-lech .cl-r').length === 5, `B1. bấm Tất cả thấy 5 dòng (${$$('#stc-lech .cl-r').length})`);
    const ap = $$('#stc-lech [data-ok]').length;
    ok(role === 'chu' ? ap === 1 : ap === 0, `B2. nút Duyệt chỉ Chủ có (${ap})`);
    // Việc cần làm: Xử lý ↓ cuộn tới đúng dòng
    const lt = $$('.stc-todo [data-golech]');
    ok(lt.length > 0 && lt.every((b) => /xử lý ↓/i.test(tx(b))), `B3. Việc cần làm có nút "Xử lý ↓" (${lt.length})`);
    if (lt[0]) { lt[0].click(); await sleep(900); }
    ok(!!lt[0] && inView($('#stc-lech .cl-r.stc-hl')), 'B3. bấm Xử lý ↓ cuộn tới dòng chênh lệch được tô');
    // Xử lý → hộp phiếu chênh lệch; đóng thì vẫn ở khung (không về đầu trang)
    const xl = $('#stc-lech [data-xl]'); const y0 = scrollY;
    if (xl) { xl.scrollIntoView({ block: 'center' }); await sleep(200); xl.click(); await wait('dialog[open]', 40); }
    const dl = $('dialog[open]'); ok(!!dl, 'B4. bấm Xử lý mở Phiếu chênh lệch');
    if (dl) { const c = $$('button', dl).find((b) => /đóng|huỷ|hủy|✕/i.test(tx(b))); if (c) c.click(); else dl.close(); await sleep(500); }
    ok(scrollY > 100 || y0 < 100, `B4. đóng hộp vẫn đứng ở khung (scrollY ${Math.round(scrollY)})`);
    // đường cũ
    location.hash = '#/quan-ly/chenh-lech?thang=2026-11&cn=1'; await sleep(1500); await wait('#stc-lech'); await sleep(500);
    ok(/so-thu-chi/.test(location.hash) && /tab=tong/.test(location.hash) && /xem=lech/.test(location.hash) && inView($('#stc-lech')), `B5. đường Chênh lệch cũ về khung ở tab Tổng (${location.hash})`);
    location.hash = '#/quan-ly/chenh-lech'; await sleep(1500); await wait('#stc-page');
    ok(/so-thu-chi/.test(location.hash) && !!$('#stc-page'), 'B5. đường Chênh lệch trơn vẫn vào Sổ thu chi');
    if (role === 'chu') { await go('#/quan-ly/so-thu-chi?cn=ngoai&thang=2026-11&tab=tong', '.stc-bigs'); ok(!$('#stc-lech'), 'B6. Quỹ ngoài không có khung Chênh lệch'); }
    if (role === 'chu') {   // B7. nút Xem ở Yêu cầu duyệt (Quán chịu / Ghép ca) → khung mở sẵn lọc Chờ Chủ duyệt, thấy nút Duyệt ngay
      location.hash = '#/quan-ly/chenh-lech?thang=2026-11&cn=1&st=chu'; await sleep(1500); await wait('#stc-lech'); await sleep(400);
      const on = $('#stc-lech [data-f="st"].on, #stc-lech [data-f="st"][aria-pressed="true"]');
      ok(!!on && on.dataset.v === 'chu' && $$('#stc-lech [data-ok]').length === 1, `B7. từ Yêu cầu duyệt: lọc Chờ Chủ duyệt, có nút Duyệt (${on?.dataset.v} · ${$$('#stc-lech [data-ok]').length})`);
    }
    await go(`${U}&tab=tong`, '#stc-lech'); fits('tab Tổng có khung Chênh lệch');
    // ---------- C. khung Ai còn nợ ở tab Tổng (gộp tab Nợ cũ + trang Công nợ). Dữ liệu: ghi 3 khoản nợ thử qua máy chủ giả
    const { rpc } = await import('../js/sb.js');
    const tdy = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const ago = (n) => new Date(Date.parse(tdy) - n * 864e5).toISOString().slice(0, 10);
    const id1 = await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khach', name: 'Bàn 9', phone: '', kind: 'bill', amount: 40000, date: ago(10), note: '' } });
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khac', name: 'Người quen thử', phone: '0901234567', kind: 'muon', amount: 25000, date: ago(2), note: '' } });
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'kho', name: 'Kho tổng', phone: '', kind: 'muon', amount: 300000, date: ago(3), note: '' } });
    await go(`${U}&tab=tong&xem=no`, '#stc-no');
    ok(!!$('#stc-no') && !$('.stc-debts'), 'C1. tab Tổng có khung Ai còn nợ, không còn khung nhỏ trùng');
    ok(near($('#stc-no')), 'C1. xem=no cuộn tới khung Ai còn nợ');
    ok($$('#stc-no button').some((b) => /\+ Ghi nợ/.test(tc(b))) && !!$('#stc-no [data-people]'), 'C1. có + Ghi nợ và 👥 Người nợ');
    const chips = $$('#stc-no .cn-k').map((a) => a.textContent.replace(/\s+/g, ' ').trim());
    ok(['Tất cả', 'Khách', 'Kho tổng', 'Chủ', 'Người nhà / quen'].every((k, i) => (chips[i] || '').startsWith(k)), `C1. chip nhóm (${chips.join(' · ')})`);
    ok(/quá 7 ngày/.test(tx($('#stc-no .cn-latebox'))), 'C1. hộp khách nợ quá 7 ngày');
    const fd = $('#stc-no #cn-find'); const find = async (v) => { fd.value = v; fd.dispatchEvent(new Event('input', { bubbles: true })); await sleep(200); };
    if (fd) await find('0901');
    const vis = $$('#stc-no [data-s]').filter((x) => !x.hidden && x.offsetParent);
    ok(!!fd && vis.length >= 1 && vis.every((x) => /người quen thử/i.test(tx(x))), `C1. tìm theo số điện thoại (${vis.length})`);
    if (fd) await find('');
    const kr = $$('#stc-no .cn-g[data-g="khach"] .cn-r').find((x) => /bàn 9/i.test(tx(x)));
    const tb = kr && $$('button', kr).find((b) => tc(b) === 'Thu nợ');
    ok(!!tb, 'C2. mỗi khoản khách có nút Thu nợ');
    // 17/12: dò nút Quán chịu làm thẳng (.cn-qc, chỉ Chủ) — từ 15/12 quản lý có nút "Đề nghị Quán chịu" (.cn-qcdn, Mở ca đợt 2) nên không dò theo chữ nữa
    const qc = !!kr && $$('button.cn-qc', kr).length > 0;
    ok(role === 'chu' ? qc : !qc, `C2. Quán chịu chỉ Chủ có (${qc})`);
    const n0 = (window.__LOG || []).length;
    if (tb) { tb.scrollIntoView({ block: 'center' }); await sleep(200); tb.click(); await wait('dialog[open] form', 40); }
    const df = $('dialog[open] form'); ok(!!df && /thu nợ/i.test(tx(df)), 'C3. bấm Thu nợ mở hộp');
    if (df) df.requestSubmit();
    await wait(() => calls('app_stc_collect', n0).length, 40); await sleep(1500);
    const cc = calls('app_stc_collect', n0);
    ok(cc.length === 1 && Number(cc[0].p_debt) === Number(id1) && Number(cc[0].p?.amount) === 40000, `C3. Thu nợ gọi app_stc_collect đúng khoản, đủ số (${JSON.stringify(cc).slice(0, 120)})`);
    ok(near($('#stc-no')) && scrollY > 100, `C3. lưu xong vẫn đứng ở khung Ai còn nợ (scrollY ${Math.round(scrollY)})`);
    ok(!$$('#stc-no .cn-g[data-g="khach"] .cn-r:not(.paid)').some((x) => /bàn 9/i.test(tx(x))), 'C3. khoản đã thu không còn ở Còn nợ');
    const ph = $$('#stc-no a.cn-ph').find((a) => /người quen thử/i.test(tx(a)));
    if (ph) { ph.click(); await sleep(1200); await wait('#stc-no .cn-one'); await sleep(300); }
    ok(/[?&]p=/.test(location.hash) && !!$('#stc-no .cn-one') && /người quen thử/i.test(tx($('#stc-no'))), 'C4. bấm tên người nội bộ → trang một người ngay trong khung');
    const bs = $$('#stc-no button, #stc-no a').map(tc);
    ok(bs.some((t) => /thu một lần/i.test(t)) && bs.some((t) => /sửa tên/i.test(t)) && /đã trả/i.test(tx($('#stc-no'))), 'C4. có Thu một lần nhiều khoản, Sửa tên / SĐT / nhóm, Đã trả');
    const back = $$('#stc-no a').find((a) => /tất cả người nợ/i.test(tc(a))); if (back) { back.click(); await sleep(1200); await wait('#stc-no .cn-ks'); }
    ok(!!back && !/[?&]p=/.test(location.hash) && !!$('#stc-no .cn-ks'), 'C4. ‹ Tất cả người nợ về danh sách');
    location.hash = '#/quan-ly/cong-no?cn=1&p=' + encodeURIComponent('khac|người quen thử'); await sleep(1500); await wait('#stc-no .cn-one'); await sleep(300);
    ok(/so-thu-chi/.test(location.hash) && /tab=tong/.test(location.hash) && /[?&]p=/.test(location.hash) && !!$('#stc-no .cn-one'), `C5. đường Công nợ cũ (một người) về khung ở tab Tổng (${location.hash})`);
    location.hash = '#/cai-dat/nguoi-vay'; await sleep(1500); await wait('#stc-no'); await sleep(300);
    ok(/so-thu-chi/.test(location.hash) && !!$('#stc-no') && near($('#stc-no')), `C5. Người vay cũ → khung Ai còn nợ (${location.hash})`);
    await go(`${U}&tab=tong&xem=no`, '#stc-no'); fits('tab Tổng có khung Ai còn nợ');
    {   // C9. xem tháng cũ: số theo sổ ghi đúng tháng đang xem, số của Công nợ ghi rõ tháng hiện tại (không trộn hai tháng dưới cùng chữ "tháng này")
      const cur = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7); const ml = (m) => `tháng ${m.slice(5, 7)}/${m.slice(0, 4)}`;
      await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=tong&xem=no', '#stc-no .cn-paidm');
      const pm = $$('#stc-no .cn-paidm').map(tc);
      ok(pm.length === 2 && pm[0].includes(ml('2026-10')) && !/tháng này/i.test(pm[0]) && pm[1].includes(ml(cur)) && !/tháng này/i.test(pm[1]), `C9. tháng 10: dòng tổng ghi rõ từng tháng (${pm.join(' | ').slice(0, 160)})`);
    }
    // ---------- D. tab Tổng gọn: thanh nhảy nhanh, dòng Chốt tiền, "Chọn mục ›", menu bỏ Công nợ / Chênh lệch tiền
    const bust = () => go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10&tab=tong', '.stc-tabs');   // đổi tháng để bỏ bộ nhớ đệm sổ
    await go(`${U}&tab=tong`, '.stc-jump');
    const jb = $$('.stc-jump [data-jump]').map((b) => b.dataset.jump);
    ok(JSON.stringify(jb) === JSON.stringify(['stc-todo', 'stc-lech', 'stc-no', 'stc-tong']) && jb.every((id) => !!document.getElementById(id)), `D1. thanh nhảy nhanh 4 nút, đủ 4 khung (${jb.join(',')})`);
    const jn = $('.stc-jump [data-jump="stc-no"]'); if (jn) { jn.click(); await sleep(1000); }
    ok(!!jn && inView($('#stc-no')) && scrollY > 100, `D1. bấm Ai còn nợ → cuộn tới khung (scrollY ${Math.round(scrollY)})`);
    ok(!$('.stc-chottien'), 'D2. tháng chưa Chốt tiền: không có dòng báo');
    await go(`${U}&tab=chi`, '.stc-day');
    const nBtn0 = $$('#stc-page button:not([disabled])').length;
    window.__CHOT_TIEN = { by: 'Chủ', at: '01/12 08:00' }; await bust();
    await go(`${U}&tab=tong`, '.stc-chottien');
    ok(/chốt tiền/i.test(tx($('.stc-chottien'))) && /01\/12 08:00/.test(tx($('.stc-chottien'))) && /chỉ chủ sửa/i.test(tx($('.stc-chottien'))), `D2. tháng đã Chốt tiền có dòng báo (${tx($('.stc-chottien')).slice(0, 90)})`);
    await go(`${U}&tab=chi`, '.stc-day');
    const nBtn1 = $$('#stc-page button:not([disabled])').length;
    ok(!!$('.stc-chottien') && nBtn1 === nBtn0, `D2. tab Chi vẫn có dòng báo, không ẩn / khoá nút nào (${nBtn0} → ${nBtn1})`);
    window.__CHOT_TIEN = null; await bust();
    await go(`${U}&tab=tong`, '.stc-todo');
    const ti = $$('.stc-ti[data-kind="cat"]').find((r) => /đổi bình gas/i.test(tx(r)));
    const ta = ti && ti.querySelector('a'); const th = ta ? ta.getAttribute('href') : '';
    if (role === 'ql') ok(!!ta && tc(ta) === 'Mở ca ›' && /#\/ca\/doi-soat\?id=172/.test(th), `D3. quản lý (không được giao Chốt tháng): khoản chưa phân loại của ca → Mở ca › (${tc(ta)} ${th})`);
    else ok(!!ta && tc(ta) === 'Chọn mục ›' && /#\/quan-ly\/chot-thang\?/.test(th) && /cn=1/.test(th) && /thang=2026-11/.test(th) && /xem=xep/.test(th), `D3. khoản chưa phân loại của ca → Chọn mục › sang Chốt tháng › Bảng chi phí (tệp 290) (${tc(ta)} ${th})`);
    const hub = $$('nav.hub-tabs a'); const hubTx = hub.map(tc);   // mục con của nhóm Quản lý ca (thanh đầu trang)
    const menuA = [...hub, ...$$('nav.sidebar a')];
    ok(hubTx.some((t) => /^sổ thu chi$/i.test(t)) && !hubTx.some((t) => /^(công nợ|chênh lệch tiền)$/i.test(t)) && !menuA.some((a) => /quan-ly\/(cong-no|chenh-lech)/.test(a.getAttribute('href') || '')), `D4. nhóm Quản lý ca chỉ còn ${hubTx.join(' · ')} — không còn Công nợ / Chênh lệch tiền`);
    if (role === 'chu') {
      await go('#/quan-ly/so-thu-chi?cn=ngoai&thang=2026-11&tab=chi', '.stc-tabs'); await sleep(300);
      const lk = $$('#stc-page button').filter((b) => /^\+ thêm phiếu$/i.test(tc(b)));
      ok(!lk.length && !$('.stc-jump'), `D5. Quỹ ngoài: không có nút "+ Thêm phiếu" khoá, không có thanh nhảy nhanh (${lk.length})`);
      fits('Quỹ ngoài');
    }
    await go(`${U}&tab=tong`, '.stc-jump'); fits('tab Tổng có thanh nhảy nhanh');
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_stc_gop ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
