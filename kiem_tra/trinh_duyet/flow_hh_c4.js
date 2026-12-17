// Chặng 4 (anh Tiến chốt 22/11): danh sách Hàng hoá › Đối soát chỉ dành cho người có quyền Đối soát. Người khác (nhân viên, kế toán)
// gõ thẳng địa chỉ #/hang-hoa/doi-soat thì về Nhận hàng. Chạy role=nv | kt | ql | chu (index.html và test/phone.html).
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
  try {
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/hang-hoa/doi-soat?cn=1'; await sleep(2500);
    const h = location.hash; const ds = role === 'ql' || role === 'chu';
    // 30/11 (anh Tiến: "đưa sang rồi bỏ"): danh sách Đối soát cũ đã bỏ — ai cũng về trang Nhận hàng hoá; chỉ người có quyền Đối soát mới có nút / mục đối soát
    // 18/12: quản lý / kế toán / Chủ sang trang Hàng hoá theo phiếu IVT (#ivt-page), nhân viên vẫn màn nhận hàng của mình
    ok(h.startsWith('#/hang-hoa?') && h.includes('cn=1') && (role === 'nv' ? !!$('#hh-list') : !!$('#ivt-page')), `${role}: đường cũ → trang Hàng hoá, giữ cơ sở (${h})`);
    ok(ds === h.includes('xem=toi'), `${role}: có quyền Đối soát thì mở Việc của tôi`);
    if (!ds) ok(![...document.querySelectorAll('.hh-act a, .hh-reopen')].some((a) => /ĐỐI SOÁT|MỞ LẠI/i.test(a.innerText)) && !/Bạn không có quyền/.test($('#root')?.innerText || ''), `${role}: không có nút đối soát, không báo lỗi quyền`);
    ok(!document.querySelector('#root .alert.error:not([hidden])'), `${role}: không báo lỗi`);
    if (window.innerWidth <= 400) ok(document.documentElement.scrollWidth <= window.innerWidth + 1, `${role}: không tràn ngang`);
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e)); }
  out.push({ hh_c4: { ok: good, fail: bad } });
};
