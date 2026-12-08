// Hàng hoá một trang — đợt 4 (tệp 225, anh Tiến duyệt mẫu 30/11/2026): thẻ Chốt tháng — 08/12 (tệp 292) đổi thành thẻ Thanh toán kho. confirm=1, 2 khung.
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
    if (me.role === 'ql') { const { DATA } = await import('../test/data.js'); DATA.employee_branches = (DATA.employee_branches || []).filter((e) => e.employee_id !== me.employee_id).concat([{ employee_id: me.employee_id, branch_id: 1 }]); }   // quản lý cơ sở 1 (thẻ Thanh toán kho chỉ hiện cơ sở mình)
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCT1', ship_at: '2026-11-20 08:00', total: 500000, lines: [{ code: 'C1', name: 'Cam thử', unit: 'Kg', qty: 10, price: 50000, amount: 500000 }] } });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCT2', ship_at: '2026-11-25 08:00', total: 90000, lines: [{ code: 'C2', name: 'Đường thử', unit: 'Kg', qty: 3, price: 30000, amount: 90000 }] } });
    const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXCT1');
    await rpc('app_gh_deliv', { p_id: d.id, p_path: 'gh' + d.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d.id, p_lines: d.lines.map((l) => ({ id: l.id, qty: 10 })), p_note: null });
    for (const l of d.lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
    await duAnh(d.id); await rpc('app_gh_recon_done', { p_id: d.id });
    for (const l of d.lines) await rpc('app_gh_kt_check', { p_line: l.id });
    await rpc('app_gh_kt_done', { p_id: d.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // 08/12/2026 (tệp 292, anh Tiến chốt): bỏ Chốt tháng hàng hoá — đường cũ ?tab=chot mở thẻ Thanh toán kho (Chủ tích từng phiếu đủ bước rồi trả)
    await go('#/hang-hoa?tab=chot&thang=2026-11', '#tt-wrap');
    check(/Thanh toán kho/i.test(txt($('.hh-tabs'))) && !/Chốt tháng/i.test(txt($('.hh-tabs'))), 'Đường cũ Chốt tháng → thẻ Thanh toán kho, không còn thẻ Chốt tháng');
    const r = (doc) => all('.tt-r[data-id]').find((x) => txt(x).includes(doc)); const c = (doc) => r(doc)?.querySelector('input.tt-chk');
    check(!!r('PXCT2') && c('PXCT2').disabled && /Chưa nhận hàng/i.test(txt(r('PXCT2'))), `Phiếu chưa nhận: ô tích mờ + lý do (${txt(r('PXCT2'))})`);
    check(!!r('PXCT1') && c('PXCT1').disabled === !chu, `Phiếu đủ 4 bước: ${chu ? 'Chủ tích được' : 'chỉ xem'}`);
    check(/590\.000/.test(txt(row('LHP'))), `Bảng tổng: LHP tháng 11 tiền hàng 590.000 (${txt(row('LHP'))})`);
    check(!!$('#tt-tra') === chu, 'Chỉ Chủ có nút Trả kho');
    if (chu) { c('PXCT1').click(); await sleep(1200); check(/1 phiếu/.test(txt($('#tt-sum'))) && /500\.000/.test(txt($('#tt-sum'))), `Tích → dòng tổng 1 phiếu 500.000 (${txt($('#tt-sum'))})`); }
    check(noOverflow(), 'Thẻ Thanh toán kho không tràn ngang');
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'hh4', title: seen.join(' · '), errs: fails });
};
