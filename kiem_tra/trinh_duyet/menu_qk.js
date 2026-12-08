// Bài thử 08/12/2026 (anh Tiến): Quỹ kho chuyển từ mục riêng vào thành thẻ của mục Kế toán — địa chỉ #/quan-ly/quy-kho giữ nguyên.
// Chạy: index.html?auto=1&role=chu|qlt|kt|ql&script=menu_qk (và test/phone.html). Kết quả: out[].menu_qk = { ok, fail }.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await sleep(600); await wait(sel, 150); await sleep(700); };
  const tabs = () => $$('.hub-tabs a').map((a) => a.textContent.replace(/\s*\d+\s*$/, '').trim());
  const hub = () => $('.hub-tabs')?.getAttribute('aria-label') || '';
  const wide = () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  const items = () => $$('.sidebar .item, .nav a').map((a) => a.textContent.replace(/\s*\d+\s*$/, '').trim());
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1200);
  try {
    if (role === 'ql') {   // quản lý cơ sở: không có thẻ, mở thẳng địa chỉ thì không vào được trang
      await go('#/ke-toan/fabi', '.hub-tabs');
      ok(!tabs().includes('Quỹ kho'), `ql: thanh Kế toán không có thẻ Quỹ kho (${tabs().join(' | ')})`);
      ok(!items().includes('Quỹ kho'), `ql: menu trái không có Quỹ kho (${items().join(' | ')})`);
      location.hash = '#/quan-ly/quy-kho'; await sleep(1500);
      ok(!$('.qk') || /không có quyền/i.test($('#root')?.textContent || ''), `ql: không vào được trang Quỹ kho (${location.hash} · ${($('#root')?.textContent || '').slice(0, 80)})`);
      ok(!wide(), 'không tràn ngang');
      out.push({ menu_qk: { ok: good, fail: bad } }); return;
    }
    await go('#/quan-ly/quy-kho', '.qk');
    ok(!!$('.qk'), `mở được trang Quỹ kho bằng địa chỉ cũ (${$('#root h1')?.textContent})`);
    ok(hub() === 'Kế toán', `thanh mục con thuộc nhóm Kế toán (${hub() || 'không có thanh'})`);
    ok(tabs().includes('Quỹ kho') && $('.hub-tabs a.on')?.textContent.replace(/\s*\d+\s*$/, '').trim() === 'Quỹ kho', `thẻ Quỹ kho có trong Kế toán và đang chọn (${tabs().join(' | ')})`);
    if (role === 'chu' || role === 'kt') ok(tabs().join(' | ') === 'Chuyển khoản thực nhận | File ca Fabi | Quỹ kho', `thứ tự thẻ (${tabs().join(' | ')})`);
    ok(!items().includes('Quỹ kho'), `menu trái không còn mục Quỹ kho riêng (${items().join(' | ')})`);
    const act = $$('.sidebar .item.active').map((a) => a.textContent.replace(/\s*\d+\s*$/, '').trim());
    if ($('.sidebar')) ok(act.length === 1 && act[0] === 'Kế toán', `menu trái sáng đúng nhóm Kế toán (${act.join(' | ')})`);
    ok(!wide(), 'không tràn ngang');
  } catch (e) { bad.push('flow: ' + (e.stack || e)); }
  out.push({ menu_qk: { ok: good, fail: bad } });
};
