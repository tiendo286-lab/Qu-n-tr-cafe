// Tệp 239 — ẩn nút khoản của chính mình / cấp trên (C3), màn "Máy chủ đang bận — Thử lại" (C46), lỗi đăng xuất riêng máy.
// Chạy: role=chu|qlt|ql|nv&confirm=1&script=flow_q239 (index.html và test/phone.html)
export default async ({ sleep, out }) => {
  const ok = [], fail = []; const chk = (n, c, g) => (c ? ok : fail).push(c ? n : `${n} — thấy: ${g}`);
  const wait = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await sleep(100); return !!f(); };
  try {
    await wait(() => document.querySelector('#root .page-head, #root h1, #root .appbar'), 600); await sleep(1200);
    const App = await import('../js/app.js'); const { sb } = await import('../js/sb.js'); const K = await import('../js/khoa_minh.js'); const { markCard } = await import('../js/danh_gia.js'); const { str } = await import('../js/ui.js');
    const me = App.state.me; const chu = me.role === 'chu';
    const card = (emp) => str(markCard({ id: 1, employee_id: emp, criterion: 'a', criterion_name: 'A', points: 1, date: '2026-11-20', note: 'x', status: 'tru', open: true, fine: 50000, month: '2026-11' }, { acts: true }));
    K.napKhoaMinh({ ...me, employee_id: 901 }); await sleep(200);
    chk('Khoản của mình: ' + (chu ? 'Chủ vẫn có nút' : 'không có nút Sửa / Xoá / Hoàn'), /dg-del/.test(card(901)) === chu && /dg-refund/.test(card(901)) === chu, card(901).slice(0, 200));
    chk('Khoản của người khác: còn nút', /dg-del/.test(card(902)) && /dg-refund/.test(card(902)), '');
    chk('khoaMinh(null) không khoá', K.khoaMinh(null) === false, '');
    // tệp 286 (anh Tiến chốt 07/12): phiếu TRỪ LƯƠNG của chính mình thì quản lý tự sửa / xoá được; phạt / điểm của mình vẫn khoá
    chk('Trừ lương của mình: mở (tệp 286)', K.khoaTlMinh(901) === false, String(K.khoaTlMinh(901)));
    chk('Phạt / điểm của mình: ' + (chu ? 'Chủ mở' : 'vẫn khoá'), K.khoaMinh(901) === !chu, String(K.khoaMinh(901)));
    chk('khoaTlMinh(null) không khoá', K.khoaTlMinh(null) === false, '');
    // đăng xuất chỉ máy này
    let sc = null; const so = sb.auth.signOut; sb.auth.signOut = async (o) => { sc = o; return { error: null }; };
    // máy chủ bận: giữ phiên, hiện Thử lại, bấm thì vào lại
    const gs = sb.auth.getSession; sb.auth.getSession = async () => ({ data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 } });
    await App.loadMe(); await App.render();
    chk('Hiện "Máy chủ đang bận — Thử lại"', /Máy chủ đang bận — Thử lại/i.test(document.querySelector('#may-chu-ban')?.innerText || ''), document.getElementById('root').innerText.slice(0, 120));
    chk('Không gọi đăng xuất', sc === null, JSON.stringify(sc));
    chk('Không tràn ngang', document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, document.documentElement.scrollWidth);
    sb.auth.getSession = gs; document.querySelector('#thu-lai')?.click();
    chk('Bấm Thử lại → vào lại web', await wait(() => !document.querySelector('#may-chu-ban') && App.state.me, 150), '');
    await App.logout(); chk('Đăng xuất chỉ máy này', sc?.scope === 'local', JSON.stringify(sc)); sb.auth.signOut = so;
  } catch (e) { fail.push('LỖI ' + e.message + ' ' + (e.stack || '').slice(0, 200)); }
  out.push({ q239: { ok, fail } });
};
