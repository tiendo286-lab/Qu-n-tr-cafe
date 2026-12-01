// Hàng hoá một trang — đợt 4 (tệp 225, anh Tiến duyệt mẫu 30/11/2026): thẻ Chốt tháng. confirm=1, 2 khung.
//  Dựng: tháng 01/2026 có 1 lần nhận xong đủ 4 bước (LHP, 500.000đ); tháng 02/2026 có 1 lần nhận chưa nhận.
//  role=kt / chu: tháng 02 → báo còn việc dở, không có nút Chốt; tháng 01 → Chốt (hộp xác nhận ngay trên trang) → Đã chốt; Thanh toán 200.000 → còn nợ 300.000;
//        trả quá số nợ → báo lỗi; chu: Mở lại (thiếu lý do bị chặn, có lý do → Chưa chốt, lịch sử 3 dòng); kt: không có nút Mở lại.
//  role=ql: chỉ xem (không có nút Chốt / Thanh toán).
// tệp 255: xác nhận xong phải đủ ảnh từng món nhận được — phần dựng gắn ảnh cho món chưa có
const duAnh = async (id) => { const { DATA } = await import('../test/data.js'); DATA.delivery_receipt_photos ||= []; DATA.delivery_photo_lines ||= [];
  const L = DATA.delivery_lines.filter((l) => l.invoice_id === id && !DATA.delivery_photo_lines.some((x) => x.line_id === l.id)); if (!L.length) return;
  const pid = 99000 + id; if (!DATA.delivery_receipt_photos.some((p) => p.id === pid)) DATA.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/dung255.jpg', created_at: '2026-01-01 08:00:00' });
  L.forEach((l) => DATA.delivery_photo_lines.push({ photo_id: pid, line_id: l.id })); };
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  const row = (code) => all('#hh-chot ~ section .hh-tbl tbody tr, .hh-tbl tbody tr').find((r) => txt(r.cells[0]) === code);
  const hien = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;   // thấy trên màn hình (không chỉ đọc dấu hidden)
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const me = await rpc('app_me'); const boss = !!me.perms.ke_toan || me.role === 'chu'; const chu = me.role === 'chu';
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCT1', ship_at: '2026-01-10 08:00', total: 500000, lines: [{ code: 'C1', name: 'Cam thử', unit: 'Kg', qty: 10, price: 50000, amount: 500000 }] } });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCT2', ship_at: '2026-02-10 08:00', total: 90000, lines: [{ code: 'C2', name: 'Đường thử', unit: 'Kg', qty: 3, price: 30000, amount: 90000 }] } });
    const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXCT1');
    await rpc('app_gh_deliv', { p_id: d.id, p_path: 'gh' + d.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d.id, p_lines: d.lines.map((l) => ({ id: l.id, qty: 10 })), p_note: null });
    for (const l of d.lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
    await duAnh(d.id); await rpc('app_gh_recon_done', { p_id: d.id });
    for (const l of d.lines) await rpc('app_gh_kt_check', { p_line: l.id });
    await rpc('app_gh_kt_done', { p_id: d.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // tháng 02: còn việc dở
    await go('#/hang-hoa?tab=chot&thang=2026-02', '#hh-chot');
    check(/Chốt tháng/i.test(txt($('.hh-tabs'))), 'Có thẻ Chốt tháng');
    check(/Chưa nhận hàng/.test(txt($('#hh-chk'))) && /PXCT2/.test(txt($('#hh-chk'))), 'Tháng 02: danh sách việc dở có PXCT2 — Chưa nhận hàng');
    check(!$('#hh-lock') && (boss ? /chưa chốt được/i.test(txt($('#hh-block'))) : true), 'Tháng 02: còn việc dở → không có nút Chốt');
    check(noOverflow(), 'Thẻ Chốt tháng không tràn ngang');
    // tháng 01: chốt được
    await go('#/hang-hoa?tab=chot&thang=2026-01', '#hh-chot');
    check(/LHP/.test(txt(row('LHP'))) && /500\.000/.test(txt(row('LHP'))), `Bảng tiền: LHP 500.000 (${txt(row('LHP'))})`);
    if (!boss) {
      check(!$('#hh-lock') && !$('.hh-pay') && /Bạn chỉ xem/.test(txt($('#hh-chot'))), 'Quản lý: chỉ xem, không có nút Chốt / Thanh toán');
    } else {
      check(!hien($('#hh-lock-f')), 'Chưa bấm Chốt: hộp xác nhận không hiện');
      $('#hh-lock').click(); await sleep(300); check(hien($('#hh-lock-f')), 'Bấm Chốt → hộp xác nhận hiện');
      $('#hh-lock-x').click(); await sleep(200); check(!hien($('#hh-lock-f')), 'Bấm Thôi → hộp xác nhận ẩn');
      $('#hh-lock').click(); await sleep(300);
      check(!$('#hh-lock-f').hidden && /500\.000/.test(txt($('#hh-lock-f'))), 'Bấm Chốt → hộp xác nhận ngay trên trang kèm tổng tiền');
      $('#hh-lock-ok').click(); await sleep(1800); await wait('#hh-chot');
      check(/Đã chốt/i.test(txt($('#hh-chot'))) && !!$('.hh-pay'), 'Đã chốt → có nút Thanh toán');
      check(!hien($('#hh-pay-f')), 'Chưa bấm Thanh toán: khung trả tiền không hiện');
      if (chu) check(!hien($('#hh-reopen-f')), 'Chưa bấm Mở lại: khung lý do không hiện');
      all('.hh-pay').find((b) => b.dataset.code === 'LHP').click(); await sleep(300);
      check(hien($('#hh-pay-f')), 'Bấm Thanh toán → khung trả tiền hiện');
      type($('#hh-pay-amt'), '900.000'); $('#hh-pay-ok').click(); await sleep(1500);
      check(/Nhiều hơn số còn nợ/.test(txt($('#hh-chot-err'))), `Trả quá số nợ → báo lỗi (${txt($('#hh-chot-err'))})`);
      type($('#hh-pay-amt'), '200.000'); $('#hh-pay-ok').click(); await sleep(1800); await wait('#hh-chot');
      check(/200\.000/.test(txt(row('LHP'))) && /300\.000/.test(txt(row('LHP'))), `Trả 200.000 → LHP còn nợ 300.000 (${txt(row('LHP'))})`);
      check(noOverflow(), 'Bảng tiền sau thanh toán không tràn ngang');
      if (chu) {
        $('#hh-reopen').click(); await sleep(300); check(hien($('#hh-reopen-f')), 'Bấm Mở lại → khung lý do hiện'); $('#hh-reopen-ok').click(); await sleep(800);
        check(/lý do/.test(txt($('#hh-chot-err'))), 'Mở lại thiếu lý do → bị chặn');
        type($('#hh-reopen-why'), 'kho gửi lại hoá đơn'); $('#hh-reopen-ok').click(); await sleep(1800); await wait('#hh-chot');
        check(/Chưa chốt/i.test(txt($('#hh-chot'))) && all('#hh-log .st-meta').length === 3 && /kho gửi lại hoá đơn/.test(txt($('#hh-log'))), `Mở lại → Chưa chốt, lịch sử 3 dòng (${txt($('#hh-log')).slice(0, 200)})`);
      } else check(!$('#hh-reopen'), 'Kế toán: không có nút Mở lại');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'hh4', title: seen.join(' · '), errs: fails });
};
