// Bài thử 08/12/2026 (anh Tiến: "làm luôn 3 việc nhỏ"): Sổ thu chi — khoản ghi ở Quỹ kho chỉ có đường sang Quỹ kho với người xem được Quỹ kho
// (Chủ, Quản lý tổng, Kế toán); quản lý cơ sở thấy chữ, không có đường dẫn chết. Chạy: role=chu|ql&script=flow_qk295 (máy tính + điện thoại).
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)];
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await sleep(100); } return null; };
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  try {
    await wait(() => $('#root .page-head, #root h1, #root .appbar'), 600); await sleep(1200);
    const { rpc } = await import('../js/sb.js'); const P = window.__P5;
    const D = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' });
    const e = D.items.find((x) => !x.void && !x.ca_id && x.book === 'chi' && x.col === 'chi' && String(x.id).startsWith('e:'));
    ok(!!e, 'có khoản ngoài ca mẫu');
    P.khoItem = e?.id;
    location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/so-thu-chi?cn=1&thang=2026-11&tab=chi&pm=${e?.pm}&cot=chi&z=1`;
    const meta = await wait(() => $$('#stc-book .st-meta').find((q) => /Ghi ở Quỹ kho/.test(q.textContent)), 100); await sleep(400);
    ok(!!meta, `khoản ghi ở Quỹ kho có chữ "Ghi ở Quỹ kho" (${meta?.textContent || 'không thấy'})`);
    const a = meta?.querySelector('a[href="#/quan-ly/quy-kho"]');
    if (role === 'ql') ok(meta && !a, 'quản lý cơ sở: không có đường dẫn sang Quỹ kho (sẽ báo không có quyền)');
    else ok(!!a, 'Chủ: có đường dẫn sang Quỹ kho');
    ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'không tràn ngang');
  } catch (err) { bad.push('flow: ' + (err.stack || err)); }
  out.push({ flow_qk295: { ok: good, fail: bad } });
};
