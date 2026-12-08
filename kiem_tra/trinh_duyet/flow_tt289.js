// Thanh toán kho theo từng phiếu (tệp 289, anh Tiến chốt 08/12/2026). role = chu | kt | ql, máy tính + --phone.
//  Chủ tích phiếu đủ bước → dòng tổng cộng đúng tiền, chia theo cơ sở · phiếu chưa đủ bước: ô tích mờ + lý do ·
//  Trả kho: hộp không có ô số tiền, ghi "Lấy từ tiền đã thu về của quán" → phiếu "Chờ kế toán nhận tiền", khoá ô tích ·
//  Kế toán xem được, không tích / không trả · quản lý cơ sở chỉ thấy phiếu cơ sở mình · điện thoại không tràn ngang.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { vnd } = await import('../js/tien.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const chu = me.role === 'chu'; const kt = !!me.perms.ke_toan && !chu; const ql = me.role === 'ql';
    // ---- dựng: A phiếu cũ (03/11, đủ bước) cơ sở 1 · B phiếu mới đủ bước cơ sở 2 · C cơ sở 1 chờ kế toán đối soát
    const brs = T.branches.filter((b) => b.status === 'Đang hoạt động'); const b1 = brs[0], b2 = brs[1];
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 100;
    const inv = (k, br, d, doc, total, o = {}) => ({ id: id0 + k, branch_id: br.id, work_date: d, kind: 'hoa_don', state: 'da_nhan', doc_no: doc, total, received_at: d + ' 09:00:00', recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', created_at: d + ' 08:00:00', ...o });
    const A = inv(1, b1, '2026-11-03', 'TT289-A', 1200000, { cu_at: '2026-12-08 09:00:00' });
    const B = inv(2, b2, '2026-11-16', 'TT289-B', 800000);
    const C = inv(3, b1, '2026-11-20', 'TT289-C', 500000, { kt_at: null });
    T.delivery_invoices.push(A, B, C);
    if (ql) { T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id }); }
    if (!chu) T.hh_ticks.push({ invoice_id: A.id, by_account: 1, at: '2026-12-08 09:30:00' });
    const row = (x) => $(`.tt-r[data-id="${x.id}"]`); const chk = (x) => row(x)?.querySelector('input.tt-chk');

    await go('#/hang-hoa?tab=tt', '#tt-wrap');
    check(/Thanh toán kho/i.test(txt($('.hh-tabs .on'))), `Thẻ "Thanh toán kho" đang chọn (${txt($('.hh-tabs .on'))})`);
    check(!!row(A) && !!row(C), 'Thấy phiếu cơ sở của mình');
    check(/Phiếu cũ, nhập bù/i.test(txt(row(A))), 'Phiếu 03/11 mang nhãn "Phiếu cũ, nhập bù"');
    check(chk(C)?.disabled && /kế toán đối soát/i.test(txt(row(C))), `Phiếu chưa đủ bước: ô tích mờ + lý do (${txt(row(C))})`);
    check(!!$('#tt-tong') && $('#tt-tong').innerText.includes(b1.display_code || b1.code), 'Có bảng tổng theo tháng và cơ sở');
    if (ql) {
      check(!row(B), 'Quản lý cơ sở không thấy phiếu cơ sở khác');
      check(!$('#tt-tra') && all('input.tt-chk').every((i) => i.disabled), 'Quản lý cơ sở không tích, không trả');
    }
    if (kt) {
      check(!!row(B), 'Kế toán thấy mọi cơ sở');
      check(all('input.tt-chk').every((i) => i.disabled), 'Kế toán: ô tích đều mờ');
      check(!$('#tt-tra'), 'Kế toán không có nút Trả kho');
      check(/Đã tích/i.test(txt(row(A))), `Phiếu Chủ đã tích hiện "Đã tích" (${txt(row(A))})`);
    }
    if (chu) {
      check(/0 phiếu/.test(txt($('#tt-sum'))), `Chưa tích: dòng tổng 0 phiếu (${txt($('#tt-sum'))})`);
      check(!$('#tt-tra') || $('#tt-tra').disabled, 'Chưa tích thì chưa trả được');
      chk(A).click(); await sleep(900); chk(B).click(); await sleep(900);
      const s = txt($('#tt-sum'));
      check(/2 phiếu/.test(s) && s.includes(vnd(2000000)), `Tích 2 phiếu: tổng ${vnd(2000000)} (${s})`);
      check(s.includes(b1.display_code || b1.code) && s.includes(b2.display_code || b2.code), 'Dòng tổng chia theo cơ sở');
      check(T.hh_ticks.length === 2, 'Dấu tích lưu ở máy chủ');
      $('#tt-tra').click(); await sleep(500); const dl = $('dialog[open]');
      check(!!dl && /Lấy từ tiền đã thu về của quán/.test(txt(dl)), 'Hộp trả ghi "Lấy từ tiền đã thu về của quán"');
      check(dl && !dl.querySelector('[name=so]') && !dl.querySelector('input.money'), 'Hộp trả không có ô nhập số tiền');
      check(dl && txt(dl).includes(vnd(2000000)) && txt(dl).includes('TT289-A') && txt(dl).includes('TT289-B'), 'Hộp trả liệt kê phiếu và tổng');
      dl?.querySelector('form')?.requestSubmit(); await sleep(1800);
      check(/Chờ kế toán nhận tiền/i.test(txt(row(A))) && /Chờ kế toán nhận tiền/i.test(txt(row(B))), `Trả xong: phiếu "Chờ kế toán nhận tiền" (${txt(row(A))})`);
      check(chk(A)?.disabled, 'Phiếu đang trả: ô tích khoá');
      check(/0 phiếu/.test(txt($('#tt-sum'))), 'Dòng tổng về 0 phiếu');
      const k = (window.__P5?.kho?.gd || []).find((g) => g.loai === 'tra_kho' && !g.huy_at);
      check(k && k.so_tien === 2000000 && /lấy từ tiền đã thu về của quán/.test(k.noi_dung || ''), `Quỹ kho có lần trả 2.000.000 chờ nhận (${k?.noi_dung})`);
    }
    check(noOverflow(), 'Không tràn ngang');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_tt289', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
