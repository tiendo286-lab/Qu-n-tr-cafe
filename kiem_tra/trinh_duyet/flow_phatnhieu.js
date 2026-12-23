// 23/12/2026 (tệp 348) — Quá hạn & phạt: tích nhiều khoản rồi Phạt / Bỏ qua một lần. role=chu (có ô tích) | qlt (chỉ xem, không có), máy tính + test/phone.html
export default async ({ sleep, out }) => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await sleep(100); } return null; };
  const r = [], bad = []; const ok = (c, m) => { r.push((c ? '✓ ' : '✗ ') + m); if (!c) bad.push(m); };
  const role = new URLSearchParams(location.search).get('role');
  const dlg = () => $('dialog[open]'), txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const calls = (n) => window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === n);
  const noWide = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, m + ': không tràn ngang');
  const tich = async (el, on) => { if (el.checked !== on) el.click(); await sleep(60); };
  const go = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dem = (re) => Number(($$('.pc-chip').find((b) => re.test(b.textContent))?.textContent || '').match(/\((\d+)\)/)?.[1] ?? -1);
  const alerts = []; window.alert = (m) => alerts.push(String(m)); window.confirm = () => true;
  try {
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/cong-viec/qua-han'; await wait(() => $('.qh-row')); await sleep(300);
    const n0 = dem(/Chờ xác nhận/), cks = () => $$('[data-ck]');
    if (role !== 'chu') {
      ok(n0 > 0 && !cks().length && !$('#qh-all') && !$('#qh-bar') && !$('[data-phat]'), `Quản lý tổng chỉ xem: ${n0} khoản chờ, không có ô tích, không có nút`);
      noWide('trang'); throw 'xong';
    }
    ok(n0 >= 5 && cks().length === n0, `mỗi khoản chờ một ô tích: ${cks().length}/${n0}`);
    ok($('#qh-all') && !$('#qh-all').checked && $('#qh-bar') && $('#qh-bar').hidden, 'có ô Chọn tất cả; chưa tích gì thì thanh Phạt / Bỏ qua ẩn');
    const id = (i) => Number(cks()[i].dataset.ck), a = id(0), b = id(1), c = id(2);
    await tich($(`[data-ck="${a}"]`), true); await tich($(`[data-ck="${b}"]`), true);
    ok(!$('#qh-bar').hidden && /2 khoản/.test(txt($('#qh-bar'))), 'tích 2 → hiện thanh: ' + txt($('#qh-bar')));
    ok($('#qh-all').indeterminate, 'ô Chọn tất cả ở trạng thái "một phần"');
    const box = $('#qh-bar').getBoundingClientRect(); ok(box.top >= 0 && box.bottom <= innerHeight + 1, 'thanh nằm trong màn hình khi danh sách dài');
    // sửa tiền một dòng → tổng đổi theo
    go($(`[data-amt="${a}"]`), '30.000'); go($(`[data-amt="${b}"]`), '20000'); await sleep(80);
    ok(/50\.000/.test(txt($('#qh-bar'))), 'sửa tiền 30.000 + 20.000 → thanh ghi tổng 50.000: ' + txt($('#qh-bar')));
    // đổi lọc / gõ tìm / đổi thẻ → bỏ chọn, không giữ khoản đang khuất
    const q = $('#qh-q'); q.value = 'zzz'; q.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100); $('#qh-clr').click(); await sleep(100);
    ok(!cks().some((x) => x.checked) && $('#qh-bar').hidden, 'gõ tìm rồi bỏ lọc → không còn khoản nào bị chọn ngầm');
    ok($(`[data-amt="${a}"]`).value === '30.000', 'số tiền đã sửa vẫn còn sau khi lọc: ' + $(`[data-amt="${a}"]`).value);
    // chọn tất cả
    $('#qh-all').click(); await sleep(80); ok(cks().every((x) => x.checked) && new RegExp(n0 + ' khoản').test(txt($('#qh-bar'))), 'Chọn tất cả → ' + txt($('#qh-bar')));
    $('#qh-all').click(); await sleep(80); ok(!cks().some((x) => x.checked) && $('#qh-bar').hidden, 'bấm lại → bỏ chọn hết');
    // thiếu số tiền → không gửi
    await tich($(`[data-ck="${a}"]`), true); await tich($(`[data-ck="${b}"]`), true); go($(`[data-amt="${b}"]`), ''); $('#qh-phatn').click(); await sleep(150);
    ok(!dlg() && alerts.length === 1 && /số tiền/i.test(alerts[0]) && !calls('app_pc_penalty_set_many').length, 'một khoản chưa ghi tiền → báo, không gửi: ' + (alerts[0] || 'không báo'));
    go($(`[data-amt="${b}"]`), '6000000'); $('#qh-phatn').click(); await sleep(150); ok(!dlg() && alerts.length === 2 && /5\.000\.000/.test(alerts[1]), 'quá 5.000.000đ → báo: ' + (alerts[1] || 'không báo'));
    // phạt 2 khoản, có hộp hỏi lại
    go($(`[data-amt="${b}"]`), '20.000'); $('#qh-phatn').click(); await wait(dlg, 20);
    ok(dlg() && /2 khoản/i.test(txt(dlg())) && /50\.000/.test(txt(dlg())), 'hộp hỏi lại ghi số khoản và tổng tiền: ' + txt(dlg()).slice(0, 160)); noWide('hộp phạt');
    $('[data-close]', dlg()).click(); await sleep(100); ok(!dlg() && !calls('app_pc_penalty_set_many').length && cks().filter((x) => x.checked).length === 2, 'bấm Đóng → không gửi, vẫn giữ 2 khoản đang chọn');
    $('#qh-phatn').click(); await wait(dlg, 20); const nutOk = $('[data-ok]', dlg()); nutOk.click(); nutOk.click(); await sleep(900);
    const g1 = calls('app_pc_penalty_set_many');
    ok(g1.length === 1 && g1[0][2].p_status === 'phat' && JSON.stringify(g1[0][2].p_items) === JSON.stringify([{ id: a, amount: 30000 }, { id: b, amount: 20000 }]), 'bấm đúp vẫn gửi MỘT lần, đúng khoản đúng tiền: ' + JSON.stringify(g1.map((x) => x[2])));
    ok(!dlg() && dem(/Chờ xác nhận/) === n0 - 2 && dem(/Đã phạt/) >= 2 && !$(`[data-ck="${a}"]`) && $('#qh-bar').hidden, `phạt xong: chờ ${n0} → ${dem(/Chờ xác nhận/)}, đã phạt ${dem(/Đã phạt/)}, thanh ẩn`);
    ok(/2 khoản/.test(txt($('#pc-toast'))), 'báo kết quả: ' + txt($('#pc-toast')));
    // bỏ qua nhiều khoản: bắt lý do
    const d = id(1); await tich($(`[data-ck="${c}"]`), true); await tich($(`[data-ck="${d}"]`), true); $('#qh-bon').click(); await wait(dlg, 20);
    $('[data-ok]', dlg()).click(); await sleep(150); ok(dlg() && calls('app_pc_penalty_set_many').length === 1 && /lý do/i.test(alerts[2] || ''), 'bỏ qua mà chưa ghi lý do → giữ hộp, không gửi');
    $('#qh-why', dlg()).value = 'kế toán chậm file'; $('[data-ok]', dlg()).click(); await sleep(900);
    const g2 = calls('app_pc_penalty_set_many')[1];
    ok(g2 && g2[2].p_status === 'bo' && g2[2].p_reason === 'kế toán chậm file' && g2[2].p_items.map((x) => x.id).join() === [c, d].join(), 'bỏ qua 2 khoản với một lý do: ' + JSON.stringify(g2?.[2]));
    ok(dem(/Chờ xác nhận/) === n0 - 4, `còn chờ ${dem(/Chờ xác nhận/)} = ${n0} − 4`);
    // máy chủ từ chối (người khác vừa quyết) → báo, tải lại, không mất trang
    const e = id(0); await tich($(`[data-ck="${e}"]`), true); window.__RPC_HOOK = (n) => { if (n === 'app_pc_penalty_set_many') throw new Error('Khoản này đã được quyết lúc 10:00'); };
    $('#qh-phatn').click(); await wait(dlg, 20); $('[data-ok]', dlg()).click(); await sleep(900); window.__RPC_HOOK = null;
    ok(/đã được quyết/.test(alerts[alerts.length - 1] || '') && $('.qh-row') && $(`[data-ck="${e}"]`), 'máy chủ từ chối → báo đúng câu, khoản vẫn chờ: ' + alerts[alerts.length - 1]);
    // thẻ Đã phạt không có ô tích; nút từng khoản vẫn dùng được
    $$('.pc-chip').find((x) => /Đã phạt/.test(x.textContent)).click(); await sleep(150); ok(!cks().length && !$('#qh-all') && $('[data-undo]'), 'thẻ Đã phạt: không ô tích, vẫn có Huỷ');
    $$('.pc-chip').find((x) => /Chờ xác nhận/.test(x.textContent)).click(); await sleep(150);
    const n1 = dem(/Chờ xác nhận/); $('[data-phat]').click(); await sleep(900); ok(calls('app_pc_penalty_set').length === 1 && dem(/Chờ xác nhận/) === n1 - 1, 'phạt từng khoản như cũ vẫn chạy');
    noWide('trang');
  } catch (e) { if (e !== 'xong') bad.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'phạt nhiều khoản', title: r.join(' || '), len: 0, errs: [...bad, ...window.__ERR] });
};
