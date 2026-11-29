export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  try {
    await visit('#/quan-ly/order?tuan=2026-11-02');
    for (let i = 0; i < 60 && !document.querySelector('#order-grid') && !document.querySelector('#root .alert'); i++) await sleep(100);
    const t = document.querySelector('#root').textContent;
    ok(!/is not defined/.test(t), 'trang Order không báo "is not defined"');
    ok(!!document.querySelector('#order-grid') && document.querySelectorAll('#order-grid tbody tr').length > 3, 'bảng order hiện đủ nhân viên');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'không tràn ngang');
  } catch (e) { bad.push('flow: ' + e.message); }
  out.length = 0;
  out.push(`ORDER QL: ${good.length} đạt, ${bad.length} hỏng` + (bad.length ? ' — HỎNG: ' + bad.join(' | ') + ' FAIL' : ''));
};
