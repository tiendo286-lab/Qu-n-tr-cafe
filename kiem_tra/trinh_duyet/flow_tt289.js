// Thanh toán kho theo từng phiếu (tệp 292, anh Tiến chốt 08/12/2026) — 18/12 (tệp 318 + 319) làm ngay trên trang Hàng hoá (bỏ thẻ Thanh toán kho;
//  chỉ trả phiếu đã tích "Đã nhập kho IVT"; chỉ Chủ có ô tích trong dòng). role = chu | kt | ql, máy tính + --phone.
//  Chủ tích phiếu đủ bước → dòng tổng cộng đúng tiền, chia theo cơ sở · phiếu chưa đủ bước: ô tích mờ + lý do ·
//  Trả kho: hộp không có ô số tiền, ghi "Lấy từ tiền đã thu về của quán" → phiếu "Chờ kế toán nhận tiền", khoá ô tích ·
//  Kế toán xem được, không tích / không trả · quản lý cơ sở chỉ thấy phiếu cơ sở mình · điện thoại không tràn ngang.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const tc = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();   // chữ gốc (nút in hoa bằng kiểu dáng)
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
    const A = inv(1, b1, '2026-11-03', 'TT289-A', 1200000, { cu_at: '2026-12-08 09:00:00', ivt_at: '2026-12-08 09:10:00' });   // tệp 319: chỉ trả phiếu đã tích "Đã nhập kho IVT"
    const B = inv(2, b2, '2026-11-16', 'TT289-B', 800000, { ivt_at: '2026-11-17 09:00:00' });
    const C = inv(3, b1, '2026-11-20', 'TT289-C', 500000, { kt_at: null });
    const D = inv(5, b2, '2026-11-18', 'TT289-D', 300000, {});   // đủ bước, còn món thiếu chờ kho mang → chưa nhập kho IVT được (tệp 318)
    const G = inv(4, b1, '2026-11-24', null, null, { state: 'cho_hoa_don', kt_at: null });   // tệp 293: lần nhận chưa có hoá đơn kho
    T.delivery_invoices.push(A, B, C, D, G);
    { const lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 100;   // D nhận 3 / phiếu 5 Hộp → dòng con Hàng thiếu (kho còn nợ 2)
      T.delivery_lines.push({ id: lid, invoice_id: D.id, sort: lid, name: 'Sữa đặc thử', unit: 'Hộp', qty_invoice: 5, qty_received: 3, qty_checked: 3, checked_at: D.recon_at, kt_checked_at: D.kt_at, price: 60000, amount: 300000 }); }
    T.delivery_followups.push({ id: id0 + 50, invoice_id: D.id, branch_id: b2.id, kind: 'bu', status: 'cho', name: 'Sữa đặc thử', unit: 'Hộp', qty: 2 });
    if (ql) { T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id });
      window.__HH_CS_KHAC = brs.filter((b) => b.id !== b1.id).map((b) => b.id); }   // rà soát 19/12: trang Hàng hoá lọc theo cơ sở được giao việc hàng (tệp 301), không theo danh sách trả kho
    if (!chu) T.hh_ticks.push({ invoice_id: A.id, by_account: 1, at: '2026-12-08 09:30:00' });
    const row = (x) => $(`.ivt-row[data-id="${x.id}"]`); const chk = (x) => row(x)?.querySelector('input.tt-chk');

    await go('#/hang-hoa?tab=tt', '#ivt-page');   // đường cũ thẻ Thanh toán kho → trang Hàng hoá
    { const sel = $('#ivt-thang');
      check(!!$('#ivt-cs a.on') && sel && ![...sel.options].some((o) => !o.value) && !$('.hh-tabs') && !/tab=/.test(location.hash), `Lọc Tháng + Cơ sở ngay trên trang Hàng hoá, không còn thẻ Thanh toán kho (${sel?.value} · ${location.hash})`); }
    await go('#/hang-hoa?thang=2026-11', '#ivt-page');
    { const d = all('.ivt-row[data-id]').map((r) => T.delivery_invoices.find((i) => i.id === Number(r.dataset.id))?.work_date || '');
      check(d.length >= 3 && d.every((x, k) => !k || d[k - 1] >= x) && d.every((x) => x.startsWith('2026-11')), `Phiếu tháng 11 xếp ngày mới nhất trước (${d.join(' ')})`); }
    if (!ql) { await go(`#/hang-hoa?thang=2026-11&cn=${b2.id}`, '#ivt-page');
      check(!!row(B) && !row(A) && all('.ivt-row[data-id]').every((r) => T.delivery_invoices.find((i) => i.id === Number(r.dataset.id))?.branch_id === b2.id), 'Lọc cơ sở: chỉ hiện phiếu của cơ sở đó');
      check(/cn=/.test($('#ivt-xem a').getAttribute('href') || ''), 'Sang lọc khác giữ cơ sở đang chọn');
      await go('#/hang-hoa?thang=2026-11', '#ivt-page'); }
    check(!$('.hh-tabs') && (!chu || !!$('#ivt-pay')), chu ? 'Phần trả kho nằm ngay trên trang Hàng hoá' : 'Trang Hàng hoá (không còn thẻ Thanh toán kho)');
    check(!!row(A) && !!row(C), 'Thấy phiếu cơ sở của mình');
    check(/Phiếu cũ, nhập bù/i.test(txt(row(A))), 'Phiếu 03/11 mang nhãn "Phiếu cũ, nhập bù"');
    check((chu ? chk(C)?.disabled && /Chưa trả được/.test(tc(row(C))) : !chk(C)) && /kế toán/i.test(tc(row(C))), `Phiếu chưa đủ bước: ${chu ? 'ô tích mờ + lý do' : 'không có ô tích'} (${tc(row(C)).slice(0, 160)})`);
    check(!!row(G) && !chk(G) && /Chưa có phiếu IVT/.test(tc(row(G))) && /ghép/i.test(tc(row(G))) && /—/.test(tc(row(G))), `Lần nhận chưa có hoá đơn: không tích được, chờ ghép phiếu (${tc(row(G)).slice(-200)})`);
    if (!ql) check(!!$(`.ivt-con[data-con="thieu"][data-of="${D.id}"]`) && (chu ? chk(D)?.disabled && /Chưa tích Đã nhập kho IVT/.test(tc(row(D))) : !chk(D)), `Phiếu còn hàng thiếu: dòng con Hàng thiếu, chưa nhập kho IVT nên chưa trả được (con: ${all(`.ivt-con[data-of="${D.id}"]`).map((x) => x.dataset.con + '/' + x.className).join(',')} · ${tc(row(D)).slice(0, 140)})`);
    check(!!$('#tt-tong') && $('#tt-tong').innerText.includes(b1.display_code || b1.code), 'Có bảng tổng theo tháng và cơ sở');
    if (ql) {
      check(!row(B), 'Quản lý cơ sở không thấy phiếu cơ sở khác');
      check(!$('#tt-tra') && !$('#tt-bu') && !$('#tt-het') && !$('#tt-bohet') && !all('input.tt-chk').length, 'Quản lý cơ sở không tích, không tích hết, không trả, không bù trừ');
    }
    if (kt) {
      check(!!row(B), 'Kế toán thấy mọi cơ sở');
      check(!all('input.tt-chk').length, 'Kế toán: không có ô tích (chỉ Chủ tích)');
      check(!$('#tt-tra') && !$('#tt-het') && !$('#tt-bohet'), 'Kế toán không có nút Trả kho, Tích hết, Bỏ tích hết');
      check(/Đã tích/i.test(txt(row(A))), `Phiếu Chủ đã tích hiện "Đã tích" (${txt(row(A))})`);
      // bù trừ: phiếu LHP Chủ đã tích ↔ tiền kho đang nợ LHP (Chủ, Kế toán)
      check(!!$('#tt-bu') && $('#tt-bu').disabled && /Kho không nợ/.test(txt($('#tt-bu-ly'))), `Kho chưa nợ LHP: nút Bù trừ khoá (${txt($('#tt-bu-ly'))})`);
      window.__P5.kho.gd.push({ id: 90, loai: 'muon_ck', trang_thai: 'xong', ngay: '2026-12-01', so_tien: 2000000, rows: [] });
      await go('#/hang-hoa?thang=2026-11', '#ivt-page');
      check(!!$('#tt-bu') && !$('#tt-bu').disabled, 'Kế toán có nút Bù trừ khi phiếu đã tích đều của LHP');
      $('#tt-bu').click(); await sleep(500); const db = $('dialog[open]');
      check(db && txt(db).includes(vnd(1200000)) && !db.querySelector('[name=so]'), 'Hộp bù trừ: đúng tổng phiếu, không có ô số tiền');
      db?.querySelector('form')?.requestSubmit(); await sleep(1500);
      await wait('#ivt-page'); check(/Đã bù trừ/i.test(txt(row(A))) && !chk(A), `Xem tháng 11: phiếu "Đã bù trừ" (${txt(row(A)).slice(0, 160)})`);
    }
    if (chu) {
      check(/0 phiếu/.test(txt($('#tt-sum'))), `Chưa tích: dòng tổng 0 phiếu (${txt($('#tt-sum'))})`);
      check(!$('#tt-tra') || $('#tt-tra').disabled, 'Chưa tích thì chưa trả được');
      // 17/12 (anh Tiến): nút "Tích hết" — một lần bấm tích mọi phiếu đủ bước đang hiện; "Bỏ tích hết" bỏ mọi dấu chưa trả
      { const ids = all('input.tt-chk').filter((i) => !i.disabled && !i.checked).map((i) => Number(i.closest('[data-id]').dataset.id));
        const tien = ids.reduce((t, id) => t + Number(T.delivery_invoices.find((x) => x.id === id)?.total || 0), 0);
        check(!!$('#tt-het') && tc($('#tt-het')).includes(`Tích hết ${ids.length} phiếu`) && tc($('#tt-het')).includes(vnd(tien)), `Nút "Tích hết" ghi đúng số phiếu đủ bước và tiền (${tc($('#tt-het'))} / ${ids.length} · ${vnd(tien)})`);
        check(ids.includes(A.id) && ids.includes(B.id) && !ids.includes(C.id) && !ids.includes(D.id) && !ids.includes(G.id), 'Tích hết chỉ lấy phiếu đủ bước + đã nhập kho IVT (bỏ phiếu chưa xong bước, còn thiếu, chưa có hoá đơn)');
        check(!$('#tt-bohet'), 'Chưa tích phiếu nào: không có nút "Bỏ tích hết"');
        $('#tt-het').click(); await sleep(1500);
        const s = txt($('#tt-sum'));
        check(s.includes(`${ids.length} phiếu`) && s.includes(vnd(tien)) && ids.every((id) => T.hh_ticks.some((t) => t.invoice_id === id)) && ids.every((id) => $(`.ivt-row[data-id="${id}"] input.tt-chk`)?.checked), `Bấm Tích hết: ${ids.length} phiếu · ${vnd(tien)}, ô tích đều có dấu (${s})`);
        check(!$('#tt-het') && !!$('#tt-bohet') && tc($('#tt-bohet')).includes(`${ids.length} phiếu`), `Đã tích hết: còn nút "Bỏ tích hết" (${tc($('#tt-bohet'))})`);
        check(noOverflow(), 'Sau Tích hết không tràn ngang');
        chk(A).click(); await sleep(900);   // bỏ một phiếu → nút tích hết hiện lại, chỉ còn 1 phiếu
        check(!!$('#tt-het') && tc($('#tt-het')).includes('Tích thêm 1 phiếu') && tc($('#tt-het')).includes(vnd(A.total)), `Bỏ 1 phiếu: nút thành "Tích thêm 1 phiếu" (${tc($('#tt-het'))})`);
        $('#tt-bohet').click(); await sleep(1500);
        check(/0 phiếu/.test(txt($('#tt-sum'))) && T.hh_ticks.length === 0 && !$('#tt-bohet'), `Bỏ tích hết: về 0 phiếu (${txt($('#tt-sum'))})`); }
      chk(A).click(); await sleep(900); chk(B).click(); await sleep(900);
      const s = txt($('#tt-sum'));
      check(/2 phiếu/.test(s) && s.includes(vnd(2000000)), `Tích 2 phiếu: tổng ${vnd(2000000)} (${s})`);
      check(s.includes(b1.display_code || b1.code) && s.includes(b2.display_code || b2.code), 'Dòng tổng chia theo cơ sở');
      check(T.hh_ticks.length === 2, 'Dấu tích lưu ở máy chủ');
      check($('#tt-bu')?.disabled && /chỉ dùng cho phiếu của/i.test(txt($('#tt-bu-ly'))), `Tích phiếu cơ sở khác: không bù trừ được (${txt($('#tt-bu-ly'))})`);
      $('#tt-tra').click(); await sleep(500); const dl = $('dialog[open]');
      check(!!dl && /Lấy từ tiền đã thu về của quán/.test(txt(dl)), 'Hộp trả ghi "Lấy từ tiền đã thu về của quán"');
      check(dl && !dl.querySelector('[name=so]') && !dl.querySelector('input.money'), 'Hộp trả không có ô nhập số tiền');
      check(dl && txt(dl).includes(vnd(2000000)) && txt(dl).includes('TT289-A') && txt(dl).includes('TT289-B'), 'Hộp trả liệt kê phiếu và tổng');
      dl?.querySelector('form')?.requestSubmit(); await sleep(1800);
      check(/Chờ kế toán nhận tiền/i.test(txt(row(A))) && /Chờ kế toán nhận tiền/i.test(txt(row(B))), `Trả xong: phiếu "Chờ kế toán nhận tiền" (${txt(row(A))})`);
      check(chk(A)?.disabled, 'Phiếu đang trả: ô tích khoá');
      check(/hang-hoa/.test(location.hash) && /Xem ở Quỹ kho/.test(txt($('.alert'))) && !!$('.alert a[href="#/quan-ly/quy-kho"]'), `Trả xong: vẫn ở Hàng hoá, câu báo có đường sang Quỹ kho (${location.hash} · ${txt($('.alert'))})`);   // tệp 294 (anh Tiến 08/12)
      check(/0 phiếu/.test(txt($('#tt-sum'))), 'Dòng tổng về 0 phiếu');
      const k = (window.__P5?.kho?.gd || []).find((g) => g.loai === 'tra_kho' && !g.huy_at);
      check(k && k.so_tien === 2000000 && /lấy từ tiền đã thu về của quán/.test(k.noi_dung || ''), `Quỹ kho có lần trả 2.000.000 chờ nhận (${k?.noi_dung})`);
    }
    if (kt) {   // tệp 292: tải phiếu xuất ngày 03/11 → phiếu cũ, nhập bù (không nhận / không đối soát); kế toán xoá được khi Chủ chưa tích
      const { xlsx } = await import('../js/excel.js'); const X = await xlsx();
      const setFiles = (inp, files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
      const mk = (doc, ngay, kho, rows) => { const aoa = [['Phiếu xuất điều chuyển'], [`Số đơn: ${doc}`], [`Ngày tạo: ${ngay} 15:48`], ['Thời gian xuất', `${ngay} 15:48`], ['Kho nhập', kho],
        ['#', 'Mã hàng', 'Tên hàng', 'Mã đơn vị tính', 'Tên đơn vị tính', 'Số lượng', 'Đơn giá', 'Giảm giá (%)', 'Tiền giảm giá', 'Vat', 'Tiền vat', 'Ghi chú', 'Tổng'], ...rows.map((x, i) => [i + 1, x[0], x[1], 'DV', x[2], x[3], x[4], 0, 0, 0, 0, null, x[3] * x[4]]),
        ['Tổng', null, null, null, null, null, null, null, null, null, null, null, rows.reduce((t, x) => t + x[3] * x[4], 0)]];
        const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(aoa), doc); return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], doc + '.xlsx'); };
      await go('#/hang-hoa/phieu-xuat', '#px-files');
      setFiles($('#px-files'), [mk('TT289-CU', '03/11/2026', 'Kho lạ thử', [['A1', 'Sữa đặc', 'Hộp', 2, 20000]])]); await wait('dialog[open] .px-mr', 200); await sleep(500);
      const sb = $('dialog[open] .px-sb'); if (sb) { sb.value = String(b1.id); sb.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); }
      check(/Phiếu cũ, nhập bù/i.test(txt($('#px-cu'))) && /1 phiếu trước 15\/11/.test(txt($('#px-cu'))), `Hộp tải: báo 1 phiếu trước 15/11 thành phiếu cũ (${txt($('#px-cu'))})`);
      check(/Phiếu cũ, nhập bù/i.test(txt($('dialog[open] .px-mr'))), 'Dòng phiếu trong hộp tải mang nhãn phiếu cũ');
      $('#px-save').click(); await sleep(3000); $('dialog[open] [data-x]')?.click(); await sleep(800);
      const cu = T.delivery_invoices.find((i) => i.doc_no === 'TT289-CU');
      check(cu && cu.cu_at && cu.state === 'da_nhan' && cu.recon_at && cu.kt_at, `Phiếu 03/11 lưu thành phiếu cũ, coi như đã nhận + đối soát (${cu && cu.state})`);
      await go('#/hang-hoa?id=' + cu.id, '#hh-head');
      check(/Phiếu cũ, nhập bù/i.test(txt($('#hh-cu'))), 'Trang phiếu: nhãn "Phiếu cũ, nhập bù"');
      check(/Hàng đã nhận trước khi dùng web, không đối soát/.test(txt($('#hh-head'))) && !$('#hh-head .gh-steps, #hh-head .hh-steps') && all('#hh-head .ivt-b').length === 6 && /Không cần/.test(txt($('#hh-head .ivt-b[data-b="ql"]'))), 'Trang phiếu: dòng "không đối soát" + thanh 6 bước như trang Hàng hoá (18/12), bước quản lý soát "Không cần"');
      check(!/Quản lý đối soát ›|Nhận hàng ›/i.test(txt($('#hh-head'))), 'Phiếu cũ không có nút nhận / đối soát');
      check(!!$('#hh-cu-xoa'), 'Kế toán có nút "Xoá phiếu cũ…" khi Chủ chưa tích');
      await go('#/hang-hoa?id=' + A.id, '#hh-head');
      check($('#hh-head button[disabled]') && /Xoá phiếu cũ/i.test(txt($('#hh-head'))) && !$('#hh-cu-xoa'), 'Phiếu cũ Chủ đã tích: nút xoá bị khoá');
      await go('#/hang-hoa?id=' + cu.id, '#hh-head');
      const ly = await import('../js/ly_do.js').catch(() => null);
      $('#hh-cu-xoa').click(); await sleep(500); const f = $('dialog[open] form');
      if (f) { const i = f.querySelector('input, textarea'); i.value = 'tải nhầm file'; i.dispatchEvent(new Event('input', { bubbles: true })); f.requestSubmit(); await sleep(1500); }
      check(!T.delivery_invoices.some((i) => i.doc_no === 'TT289-CU'), `Kế toán xoá phiếu cũ (có lý do) — phiếu mất (${!!ly})`);
    }
    check(noOverflow(), 'Không tràn ngang');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_tt289', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
