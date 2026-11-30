// 30/11/2026: giao diện nhân viên cùng kiểu quản lý, thanh dưới 4 nút. role=nv và role=nvkt, confirm=1 (máy tính và test/phone.html)
export default async ({ sleep, out }) => {
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await sleep(100); } return null; };
  const r = []; const bad = [];
  const ok = (c, m) => { r.push((c ? '✓ ' : '✗ ') + m); if (!c) bad.push(m); };
  const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
  const noWide = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, m + ': không tràn ngang');
  const go = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(() => $('#root .nvl .main') || $('#root .content'), 60); await sleep(1500); };
  const phone = innerWidth <= 900; const role = new URLSearchParams(location.search).get('role');
  const { state, render } = await import('../js/app.js');
  try {
    await go('#/hom-nay');
    ok(!!$('.layout.mobile.nvl > .sidebar') && !!$('.nvl > .main'), 'khung kiểu quản lý');
    ok(!$('.appbar') && !$('.m-foot') && !$('.wstrip'), 'không còn đầu trang cũ, chân trang cũ, dải ngày ở Hôm nay');
    ok(/NV3/.test($('.sidebar .who')?.textContent || ''), 'có mã và tên người đăng nhập');
    const menu = $$('.sidebar .nav a.item').map((a) => a.getAttribute('href'));
    const WANT = ['#/hom-nay', '#/lich', '#/order', '#/ca', '#/hang-hoa', '#/cua-toi/cong', '#/cua-toi/khoan-am', '#/cua-toi/danh-gia', '#/cua-toi/dao-tao', '#/noi-quy', '#/quy-trinh', '#/ho-tro'];
    ok(JSON.stringify(menu) === JSON.stringify(WANT), 'menu đúng 12 mục: ' + menu.join(' '));
    ok($$('.sidebar .nav-grp').map((e) => e.textContent.trim()).join('|') === 'Ca làm|Của tôi|Quán', 'menu 3 nhóm');
    ok(!menu.some((h) => /quan-ly|ke-toan|cai-dat|cong-viec/.test(h)), 'không lộ mục quản lý');
    ok(!!$('.sidebar .bottom a[href="#/doi-mat-khau"]') && !!$('.sidebar .bottom [data-logout]'), 'Đổi mật khẩu + Đăng xuất trong menu');
    const bar = $$('.pillbar .tb-it').map((a) => a.getAttribute('href')).join(' ');
    ok(bar === '#/hom-nay #/lich #/order #/ca' && !$('.pillbar .tb-plus'), 'thanh dưới 4 nút: ' + bar);
    ok(shown($('.pillbar')) === phone, phone ? 'điện thoại có thanh dưới' : 'máy tính không có thanh dưới');
    ok($('.pillbar .tb-it.on')?.getAttribute('href') === '#/hom-nay' && $('.sidebar a.item.active')?.getAttribute('href') === '#/hom-nay', 'đang ở Hôm nay được tô');
    if (phone) {
      ok(!$('.navd').open, 'điện thoại: menu đóng sẵn');
      ok(parseFloat(getComputedStyle($('.pillbar .tb-it span')).fontSize) >= 12, 'chữ thanh dưới từ 12px');
      ok($('.sidebar').getBoundingClientRect().height < 100, 'đầu trang điện thoại mỏng (< 100px)');
      $('.navd > summary').click(); await sleep(200); ok($('.navd').open && shown($('.sidebar a.item[href="#/cua-toi/cong"]')), 'bấm MENU mở ra'); noWide('mở menu');
      $('.sidebar a.item[href="#/cua-toi/cong"]').click(); await sleep(1500); ok(location.hash === '#/cua-toi/cong' && !$('.navd').open, 'bấm mục → sang trang, menu tự đóng');
    } else ok($('.nvl > .main').getBoundingClientRect().width > 700, 'máy tính: trang trải rộng');

    for (const h of [...WANT, '#/thong-bao', '#/doi-mat-khau']) {
      await go(h); const n = $$('#root .main h1').length;
      ok(n === 1, `${h}: đúng 1 tiêu đề (${n})`); noWide(h);
      ok(!$('#root .main .alert.error:not([hidden])')?.textContent.trim(), h + ': không báo lỗi');
      if (h === '#/lich') ok($$('.main .wstrip .ws-d').length === 7, 'Lịch có dải 7 ngày'); else ok(!$('.wstrip'), h + ': không có dải ngày');
    }
    await go('#/lich'); $$('.wstrip .ws-d')[2].click(); await sleep(1500); ok(/ngay=2/.test(location.hash) && !!$('.ws-d.sel, .ws-d.today'), 'bấm ngày trong dải → chọn ngày đó');

    // số đỏ trên nút MENU
    const keep = [state.ka, state.ghNhan, state.support, state.ghBu];
    state.ka = 2; state.ghNhan = 1; state.ghBu = 0; state.support = 3; location.hash = '#/order'; await sleep(1500);
    ok($('.navd > summary .badge')?.textContent.trim() === '6', 'nút MENU cộng khoản âm + hàng + hỗ trợ = 6: ' + $('.navd > summary .badge')?.textContent);
    { const bell = $('.sb-bell'), q = bell.getBoundingClientRect(), trung = (x) => { const e = document.elementFromPoint(x, q.top + q.height / 2); return !!e && bell.contains(e); };
      ok(trung(q.left + 6) && trung(q.left + q.width / 2) && trung(q.right - 4), 'chuông không bị nút MENU (có số đỏ) che'); }
    ok($('.gh-banner')?.getAttribute('href') === '#/hang-hoa', 'vẫn có thẻ nhắc nhận hàng, dẫn về trang Nhận hàng hoá mới');
    [state.ka, state.ghNhan, state.support, state.ghBu] = [0, 0, 0, 0]; location.hash = '#/cua-toi/cong'; await sleep(1500);
    ok(!$('.navd > summary .badge'), 'không có gì mới → MENU không có số'); [state.ka, state.ghNhan, state.support, state.ghBu] = keep;

    // không có quyền chốt ca
    const p0 = state.me.perms; state.me.perms = { ...p0, chot_ca: false }; await render(); await sleep(300);
    ok(!$('a[href="#/ca"]') && !$('.sidebar a[href="#/hang-hoa"]') && $$('.pillbar .tb-it').length === 3, 'không có quyền Chốt ca: không có Chốt ca, Nhận hàng'); state.me.perms = p0;
    // phải đổi mật khẩu lần đầu
    state.me.must_change = true; location.hash = '#/doi-mat-khau'; await sleep(300); await render(); await sleep(500);
    ok(!$('.sidebar a.item') && !$('.pillbar') && !!$('.sidebar [data-logout]') && !!$('#pw-form'), 'đổi mật khẩu lần đầu: không menu, không thanh dưới, có Đăng xuất'); state.me.must_change = false;

    // hỗ trợ chi tiết: ô gửi tin không bị che
    await go('#/ho-tro'); $('.ht-item')?.click(); await wait(() => $('.ht-send')); await sleep(800);
    { const a = $('.ht-send').getBoundingClientRect(), b = $('.pillbar'); ok(!shown(b) || a.bottom <= b.getBoundingClientRect().top + 1, 'ô gửi tin hỗ trợ không bị thanh dưới che'); noWide('hỗ trợ chi tiết'); }
    // nội quy: nút Tiếp tục đọc
    await go('#/noi-quy'); { const a = $('.hb-mobile-continue'), b = $('.pillbar'); if (shown(a) && shown(b)) ok(a.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1, 'nút Tiếp tục đọc không bị che'); }

    // phiếu chốt ca
    await go('#/ca'); $$('.cw-c[data-b]').find((e) => /Thiếu phiếu|Chưa mở/i.test(e.textContent))?.click();
    await wait(() => /^#\/ca\/phieu/.test(location.hash)); await sleep(1800);
    ok(/^#\/ca\/phieu/.test(location.hash), 'mở được phiếu chốt ca'); ok(!shown($('.pillbar')), 'phiếu chốt ca: ẩn thanh dưới');
    const me0 = $$('#root .main button').find((b) => /Tôi chốt ca này/i.test(b.textContent)); me0?.click();
    await wait(() => $('.cm-nav')); await sleep(1500);
    const nav = $('.cm-nav'); ok(shown(nav) && nav.getBoundingClientRect().bottom <= innerHeight + 1 && nav.getBoundingClientRect().top < innerHeight - 30, 'hàng nút Quay lại / Lưu & tiếp tục hiện đủ');
    { const b = nav.querySelector('#cm-next, .btn:not([hidden]):last-child').getBoundingClientRect(); const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); ok(!!top && nav.contains(top), 'bấm trúng nút Lưu & tiếp tục (không bị gì che)'); }
    noWide('phiếu chốt ca'); ok(!!$('.sidebar a.item.active[href="#/ca"]'), 'menu tô mục Chốt ca');

    if (role === 'nvkt') {
      await go('#/order'); const b = $('.sidebar .bottom [data-ktmode="1"]'); ok(!!b, 'có nút Sang màn Kế toán trong menu'); if (phone) { $('.navd > summary').click(); await sleep(200); }
      b.click(); await wait(() => $('.layout:not(.nvl) .sidebar')); await sleep(600); ok(!$('.nvl') && !!$('.kt-back'), 'sang màn kế toán');
      $('.kt-back').click(); await wait(() => $('.nvl')); await sleep(600); ok(!!$('.nvl') && location.hash === '#/hom-nay', 'về màn nhân viên');
    } else ok(!$('[data-ktmode]'), 'nhân viên thường không có nút Kế toán');
  } catch (e) { bad.push('dừng: ' + (e.stack || e.message)); }
  out.push({ route: 'gdnv', title: `${r.filter((x) => x[0] === '✓').length}/${r.length} đạt`, errs: [...bad, ...(window.__ERR || []).filter((x) => !/favicon/.test(x))] });
};
