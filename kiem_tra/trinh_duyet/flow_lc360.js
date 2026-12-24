// Tệp 360 — trang LOG › Tổng quan: khung "Canh việc tự chạy" (anh Tiến chọn 24/12 "Hiện ở trang LOG").
// Bình thường → xanh, có giờ canh gần nhất; lần canh lỗi / quá 26 giờ / việc canh tắt / chưa canh lần nào → đỏ. Không tràn ngang (390px).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_lc360 (và test/phone.html)
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const step = async (name, fn) => { window.__ERR.length = 0; let r = ''; const e0 = []; try { r = await fn((dk, t) => { if (!dk) e0.push('HỎNG: ' + t); }); } catch (e) { e0.push('flow: ' + e.stack); } out.push({ route: name, title: String(r || 'ok').slice(0, 600), len: 0, errs: [...e0, ...window.__ERR] }); };
  const di = async () => { location.hash = '#/trong'; await sleep(200); location.hash = '#/quan-ly/log'; for (let i = 0; i < 150 && !$('#sys-canh'); i++) await sleep(100); await sleep(300); };
  const tran = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const CA = [['', '0', /06\/11\/2026 07:07 — ✓ bình thường/], ['hong', '1', /Lần canh gần nhất bị lỗi/], ['cu', '1', /Đã 43 giờ chưa canh/], ['tat', '1', /Việc canh đang bị tắt/], ['chua', '1', /Chưa canh lần nào/]];
  for (const [k, hong, re] of CA) {
    await step('Canh: ' + (k || 'bình thường'), async (ok) => {
      window.__CANH = k || null; await di(); const b = $('#sys-canh');
      ok(b, 'không có khung canh'); if (!b) return '';
      ok(b.dataset.hong === hong, `màu sai: data-hong=${b.dataset.hong}`); ok(re.test(b.innerText), 'chữ sai: ' + b.innerText);
      ok(b.classList.contains(hong === '1' ? 'error' : 'ok'), 'lớp màu sai'); ok(tran(), 'tràn ngang'); return b.innerText;
    });
  }
  window.__CANH = null;
};
