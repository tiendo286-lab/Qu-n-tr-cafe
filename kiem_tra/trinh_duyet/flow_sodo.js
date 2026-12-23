// 23/12/2026 (tệp 348) — số đỏ khớp với trang nó mở ra: "Hôm nay" = số Việc của tôi ở trang Việc hôm nay; "Việc của tôi" = số Đang mở ở trang Việc của tôi;
// Hàng hoá của quản lý cơ sở chỉ đếm quán được giao. role=nv | ql | qlt | chu, máy tính + test/phone.html
export default async ({ sleep, out }) => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await sleep(100); } return null; };
  const r = [], bad = []; const ok = (c, m) => { r.push((c ? '✓ ' : '✗ ') + m); if (!c) bad.push(m); };
  const role = new URLSearchParams(location.search).get('role');
  const go = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await sleep(1300); };
  const num = (el) => Number((el?.textContent || '').match(/\d+/)?.[0] || 0);
  const { state, can } = await import('../js/app.js');
  const { rpc } = await import('../js/sb.js');
  const that = Date.now; let lech = 0; Date.now = () => that() + lech;   // số đỏ hỏi lại tối đa 1 lần / phút → tua đồng hồ
  const lamMoi = async (h) => { lech += 61000; await go(h); };
  const nvm = role === 'nv';   // màn nhân viên mới hiện số ở "Hôm nay"; màn quản lý chỉ hiện số ở "Công việc" 
  try {
    await wait(() => state.me && $('.sidebar'));
    const dem = await rpc('app_viec_dem');
    ok((nvm ? state.homNay === dem.hom_nay : window.__LOG.filter((x) => x[1] === 'app_viec_dem' && x[2].p_hom_nay !== false).length === 1) && state.tasks === dem.viec, `ngay lần mở đầu đã có số: Hôm nay ${state.homNay}/${dem.hom_nay} · Việc ${state.tasks}/${dem.viec}`);
    await lamMoi('#/hom-nay');
    const nut = $('[data-view="mine"]'); if (nut && nvm) ok(num(nut) === state.homNay, `trang Việc hôm nay ghi "Việc của tôi (${num(nut)})" = số đếm ${state.homNay}`);
    if (nvm) {
      const tab = $$('.tabbar .tb-it').find((a) => a.getAttribute('href') === '#/hom-nay'), mn = $$('.nav a.item').find((a) => a.getAttribute('href') === '#/hom-nay');
      ok(state.homNay > 0, 'bài thử có việc để đếm: ' + state.homNay);
      ok(num($('.tb-n', tab)) === state.homNay, `thanh dưới "Hôm nay" ghi ${num($('.tb-n', tab))}, trang có ${state.homNay}`);
      ok(num($('.badge', mn)) === state.homNay, `menu "Việc hôm nay" ghi ${num($('.badge', mn))}, trang có ${state.homNay}`);
    }
    if (can('nhan_viec')) {
      await lamMoi('#/viec');
      const mo = num($$('.pc-stat').find((x) => /Đang mở/.test(x.textContent))?.querySelector('strong'));
      ok(mo === state.tasks, `trang Việc của tôi "Đang mở ${mo}" = số đếm ${state.tasks}`);
      const t = $$('.hub-tabs a').find((a) => a.getAttribute('href') === '#/viec');
      if (t) ok(num($('.badge', t)) === mo, `thẻ "Việc của tôi" ghi ${num($('.badge', t))}, trang có ${mo}`);
      const nhom = $$('.nav a.item').find((a) => a.getAttribute('href') === '#/viec');
      if (nhom && t) ok(num($('.badge', nhom)) === (state.tasks || 0) + (can('phan_cong') ? state.pen || 0 : 0), `menu "Công việc" ghi ${num($('.badge', nhom))} = việc ${state.tasks} + chờ phạt ${can('phan_cong') ? state.pen : 0} (việc chờ kiểm tra đã nằm trong việc, không cộng hai lần)`);
    }
    // máy chủ lỗi một lượt → giữ số cũ, không về 0
    const cu = [state.homNay, state.tasks];
    window.__RPC_HOOK = (n) => { if (n === 'app_viec_dem') throw new Error('mất mạng'); };
    await lamMoi('#/thong-bao'); window.__RPC_HOOK = null;
    ok(state.homNay === cu[0] && state.tasks === cu[1], `hỏi số bị lỗi → giữ số cũ ${state.homNay} / ${state.tasks}`);
    // Hàng hoá: quản lý cơ sở chỉ đếm quán được giao (+ quán mình làm)
    const G = await rpc('app_gh_inbox', { p_branch: null }), mine = new Set((G.my_branches || []).map(Number));
    const khac = [...new Set((G.rows || []).map((d) => Number(d.branch_id)))].filter((b) => !mine.has(b));
    if (role === 'ql') {
      // bài thử cần hàng ở một quán khác: thêm một phiếu đang chuyển ở quán số 3
      const { sb } = await import('../js/sb.js');
      if (!khac.length) { const goc = (await sb.from('delivery_invoices').select('*')).data[0]; const cs = [1, 2, 3, 4].find((b) => !mine.has(b));
        await sb.from('delivery_invoices').insert([{ ...goc, id: 98765, branch_id: cs, doc_no: 'XN-THU-348', state: 'dang_chuyen', work_date: '2026-11-04', recon_at: null, split_from: null }]); khac.push(cs); }
      const G2 = await rpc('app_gh_inbox', { p_branch: null });
      window.__HH_CS_KHAC = khac; lech += 180000;   // danh sách quán không được giao nhớ 2 phút
      await lamMoi('#/thong-bao');
      const duoc = (G2.rows || []).filter((d) => !khac.includes(Number(d.branch_id)) || mine.has(Number(d.branch_id)));
      ok(khac.length > 0 && duoc.length < G2.rows.length, `bài thử có hàng ở quán không được giao: ${G2.rows.length - duoc.length} lần`);
      ok(state.ghNhan === duoc.filter((d) => d.state === 'dang_chuyen').length && state.ghDs === duoc.filter((d) => d.state !== 'dang_chuyen').length, `số đỏ Hàng hoá: chưa nhận ${state.ghNhan}, chờ soát ${state.ghDs} — chỉ quán được giao (${duoc.length}/${G2.rows.length} lần)`);
      window.__HH_CS_KHAC = undefined;
    } else if (['chu', 'qlt'].includes(role)) ok(state.ghNhan + state.ghDs === (G.rows || []).length, `Chủ / Quản lý tổng vẫn đếm mọi quán: ${state.ghNhan + state.ghDs}/${(G.rows || []).length}`);
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'không tràn ngang');
  } catch (e) { bad.push('LỖI ' + (e.stack || e)); }
  Date.now = that;
  out.push({ route: 'số đỏ khớp trang', title: r.join(' || '), len: 0, errs: [...bad, ...window.__ERR] });
};
