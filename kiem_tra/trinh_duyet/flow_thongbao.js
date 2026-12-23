// 23/12/2026 — trang Thông báo: chỉ đánh dấu đã đọc những tin ĐÃ HIỆN (trước đây mở trang là đánh dấu hết, kể cả tin cũ hơn 100 tin đầu chưa hề hiện);
// nút "Xem tin cũ hơn"; nút "Xem" mở đúng trang dù link trong tin có dấu # thừa. role=chu | nv, máy tính + test/phone.html
export default async ({ sleep, out }) => {
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await sleep(100); } return null; };
  const r = []; const bad = [];
  const ok = (c, m) => { r.push((c ? '✓ ' : '✗ ') + m); if (!c) bad.push(m); };
  const noWide = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, m + ': không tràn ngang');
  const go = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await sleep(1200); };
  const { state } = await import('../js/app.js');
  const { sb } = await import('../js/sb.js');
  const me = state.me.account_id, KHAC = 999;
  const mine = async () => (await sb.from('notifications').select('*').eq('account_id', me)).data;
  const chuaDoc = async (acc = me) => (await sb.from('notifications').select('*').eq('account_id', acc)).data.filter((n) => !n.read_at).length;
  try {
    // dựng 130 tin chưa đọc của tôi (id 1000 … 1129) + 1 tin của người khác
    await sb.from('notifications').delete().eq('account_id', me);
    const rows = [];
    for (let i = 0; i < 130; i++) rows.push({ id: 1000 + i, account_id: me, title: 'Tin thử số ' + (i + 1), body: 'Nội dung ' + (i + 1), link: null, created_at: `2026-11-0${1 + Math.floor(i / 40)} 10:${String(i % 60).padStart(2, '0')}:00`, read_at: null });
    rows[129].link = '#/ca/doi-soat?id=5';            // máy chủ ghi thừa dấu # ở đầu
    rows[128].link = '/quan-ly/doi-soat#td-muon';     // tin cũ có # ở giữa
    rows[127].link = '/lich?tuan=2026-11-02';         // link đúng
    rows.push({ id: 5000, account_id: KHAC, title: 'Tin của người khác', body: '', link: null, created_at: '2026-11-04 10:00:00', read_at: null });
    await sb.from('notifications').insert(rows);

    await go('#/thong-bao');
    await wait(() => $$('.ntf').length >= 100);
    ok($$('.ntf').length === 100, 'lần đầu hiện 100 tin mới nhất: ' + $$('.ntf').length);
    ok($$('.ntf .dot-unread').length === 100, '100 tin vừa hiện có chấm chưa đọc: ' + $$('.ntf .dot-unread').length);
    ok((await chuaDoc()) === 30, '30 tin cũ hơn CHƯA hiện vẫn còn chưa đọc (trước đây bị đánh dấu hết): ' + (await chuaDoc()));
    ok((await mine()).filter((n) => !n.read_at).every((n) => n.id < 1030), 'tin còn chưa đọc đúng là 30 tin cũ nhất');
    ok(state.unread === 30, 'số chuông còn 30: ' + state.unread);
    ok(($('.sb-bell .bell-n')?.textContent || '').trim() === '30', 'chuông trên đầu trang ghi 30: ' + ($('.sb-bell .bell-n')?.textContent || 'trống'));
    ok(/130 chưa đọc/.test($('.page-head .sub')?.textContent || ''), 'đầu trang ghi 130 chưa đọc: ' + ($('.page-head .sub')?.textContent || ''));
    const them = $('#tb-them');
    ok(!!them && /cũ hơn/i.test(them.textContent) && /30/.test(them.textContent), 'có nút Xem tin cũ hơn, ghi còn 30 chưa đọc: ' + (them?.textContent || 'không có'));
    const href = (t) => $$('.ntf').find((e) => e.querySelector('.ttl')?.textContent === t)?.querySelector('.when a')?.getAttribute('href');
    ok(href('Tin thử số 130') === '#/ca/doi-soat?id=5', 'link thừa dấu # ở đầu → mở đúng trang: ' + href('Tin thử số 130'));
    ok(href('Tin thử số 129') === '#/quan-ly/doi-soat', 'link có # ở giữa → bỏ phần đuôi: ' + href('Tin thử số 129'));
    ok(href('Tin thử số 128') === '#/lich?tuan=2026-11-02', 'link đúng giữ nguyên: ' + href('Tin thử số 128'));
    ok((await chuaDoc(KHAC)) === 1, 'tin của người khác không bị đụng');
    noWide('trang Thông báo');

    them?.click();
    await wait(() => $$('.ntf').length >= 130);
    ok($$('.ntf').length === 130, 'bấm Xem tin cũ hơn → hiện đủ 130 tin: ' + $$('.ntf').length);
    await wait(() => state.unread === 0, 30);
    ok((await chuaDoc()) === 0, 'tin đã hiện hết thì hết chưa đọc: ' + (await chuaDoc()));
    ok(state.unread === 0 && !$('.sb-bell .bell-n'), 'chuông hết số');
    ok(!$('#tb-them'), 'hết tin cũ thì không còn nút Xem tin cũ hơn');
    ok($$('.ntf .ttl').map((e) => e.textContent).join('|').startsWith('Tin thử số 130|Tin thử số 129') && $$('.ntf .ttl').pop().textContent === 'Tin thử số 1', 'thứ tự mới trước, cũ sau');
    ok((await chuaDoc(KHAC)) === 1, 'tin của người khác vẫn chưa đọc');
    noWide('sau khi xem thêm');

    // mở lại trang: không còn tin chưa đọc, không gọi lệnh đánh dấu nữa
    window.__LOG.length = 0;
    await go('#/thong-bao'); await wait(() => $$('.ntf').length >= 100);
    ok(!$$('.ntf .dot-unread').length, 'mở lại: không còn chấm chưa đọc');
    ok(!window.__LOG.some((x) => x[0] === 'rpc' && /^app_notifications_read/.test(x[1])), 'không còn tin chưa đọc thì không gọi lệnh đánh dấu');
    ok(!window.__LOG.some((x) => x[0] === 'rpc' && x[1] === 'app_notifications_read'), 'không bao giờ gọi lệnh cũ "đánh dấu hết"');

    // đúng 100 tin: không có nút Xem tin cũ hơn
    await sb.from('notifications').delete().eq('account_id', me).lt('id', 1030);
    await go('#/thong-bao'); await wait(() => $$('.ntf').length >= 100);
    ok($$('.ntf').length === 100 && !$('#tb-them'), 'đúng 100 tin thì không có nút Xem tin cũ hơn');

    // không có tin nào
    await sb.from('notifications').delete().eq('account_id', me);
    await go('#/thong-bao'); await wait(() => /Chưa có thông báo/.test($('#root').textContent));
    ok(/Chưa có thông báo nào/.test($('#root').textContent) && !$('#tb-them'), 'không có tin: ghi Chưa có thông báo nào');
  } catch (e) { bad.push('dừng: ' + (e.stack || e.message)); }
  out.push({ route: 'thongbao', title: `${r.filter((x) => x[0] === '✓').length}/${r.length} đạt`, errs: [...bad, ...(window.__ERR || []).filter((x) => !/favicon/.test(x))] });
};
