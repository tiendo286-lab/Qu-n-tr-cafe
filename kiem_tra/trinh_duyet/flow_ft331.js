// Tệp 331 (anh Tiến 22/12/2026): trang Chốt ca báo đỏ khi quá 1 ngày chưa có file Fabi (máy tải Fabi bị đăng xuất 19–22/12 không ai biết).
// role=chu | qlt | ql (có quyền Đối soát → thấy dòng đỏ) · role=c1 (nhân viên không quyền Kế toán / Đối soát → không thấy). Máy tính + --phone.
// Máy chủ giả: lct_gia.js — window.__FTRE = số trả về của app_fabi_tre (không gán → không trễ).
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const thay = ['chu', 'qlt', 'ql'].includes(role);
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(`${role}: ${m}`);
  const moCa = async () => { location.hash = '#/__tam'; await sleep(300); location.hash = '#/ca'; await wait('.ccn-bar', 150); await sleep(1200); };
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
  try {
    window.__FTRE = null; await moCa();
    ok(!!$('.ccn-bar'), 'mở được trang Chốt ca');
    ok(!$('#ccn-fabi'), 'file Fabi đủ → không có dòng đỏ');
    window.__FTRE = { tu: '2026-12-18', den: '2026-12-21', so_ca: 48, so_ngay: 4, quan: ['HS', 'LHP', 'LL', 'ĐK'], moi_nhat: '2026-12-17' };
    await moCa();
    const el = $('#ccn-fabi'), t = el ? el.innerText.replace(/\s+/g, ' ') : '';
    if (!thay) ok(!el, 'không có quyền Kế toán / Đối soát → không thấy dòng đỏ');
    else {
      ok(!!el && el.classList.contains('error'), 'thiếu file Fabi quá 1 ngày → có dòng đỏ');
      ok(t.includes('Chưa có file Fabi từ ngày 18/12'), `ghi ngày bắt đầu thiếu (${t.slice(0, 60)})`);
      ok(t.includes('48 ca của 4 ngày') && t.includes('(HS, LHP, LL, ĐK)'), 'ghi số ca, số ngày, các quán');
      ok(t.includes('Fabi bị đăng xuất'), 'nói nguyên nhân thường gặp');
      ok(role === 'chu' ? t.includes('Mở tiện ích Đồng bộ C02') : t.includes('Báo Chủ'), 'Chủ được chỉ mở tiện ích; người khác được dặn báo Chủ');
      ok(el.querySelector('a[href="#/ke-toan/fabi"]'), 'có đường sang File ca Fabi');
      ok(el.compareDocumentPosition($('.ccn-bar')) & Node.DOCUMENT_POSITION_FOLLOWING, 'dòng đỏ nằm trên cùng, trước thanh chọn cơ sở / ngày');
      window.__FTRE = { ...window.__FTRE, tu: '2026-12-21', den: '2026-12-21', so_ca: 3, so_ngay: 1, quan: ['LHP'] };
      await moCa();
      const t1 = ($('#ccn-fabi')?.innerText || '').replace(/\s+/g, ' ');
      ok(t1.includes('từ ngày 21/12') && t1.includes('3 ca (LHP)') && !t1.includes('của 1 ngày'), `một ngày thì không ghi "của 1 ngày" (${t1.slice(0, 70)})`);
    }
    ok(!document.querySelector('#root .alert.error:not([hidden]):not(#ccn-fabi)'), 'không có lỗi nào khác');
    if (window.innerWidth <= 400) ok(document.documentElement.scrollWidth <= window.innerWidth + 1, 'điện thoại không tràn ngang');
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e)); }
  out.push({ ft331: { ok: good, fail: bad } });
};
