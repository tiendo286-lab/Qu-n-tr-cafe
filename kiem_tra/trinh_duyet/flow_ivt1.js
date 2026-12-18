// Hàng hoá theo phiếu IVT — đợt 1, trang chỉ xem #/hang-hoa/ivt (anh Tiến duyệt thiết kế 16/12/2026). role = chu | qlt | kt | ql | nv, máy tính + --phone.
//  Mỗi phiếu kho một dòng (XNB · NNB), 6 ô trạng thái, "Đang chờ ai", bấm ra từng món + ảnh, 4 ô tổng, nhóm tháng trước dồn sang ·
//  bước 5: kế toán tích "Đã nhập kho IVT" (anh Tiến 17/12, bỏ tiện ích Chrome) · ngoài các khung soát / tích không có nút ghi · nhân viên bị đưa về #/hang-hoa · quản lý cơ sở chỉ thấy cơ sở mình · 390px không tràn.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { vnd } = await import('../js/tien.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const ql = me.role === 'ql'; const nv = !me.perms.doi_soat && !me.perms.ke_toan;
    const brs = T.branches.filter((b) => b.status === 'Đang hoạt động'); const b1 = brs[0], b2 = brs[1];
    const code = (b) => b.display_code || b.code;
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'hh_ticks']) T[t] = T[t] || [];
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 500; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 5000;
    const inv = (k, br, d, doc, total, o = {}) => { const x = { id: id0 + k, branch_id: br.id, work_date: d, kind: doc ? 'hoa_don' : 'khong_hd', state: 'da_nhan', doc_no: doc, total, received_at: d + ' 09:00:00', recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    // món: [tên, số phiếu, số nhận, có ảnh]
    const mon = (x, ms) => { const pid = 880000 + x.id; let coAnh = false;
      ms.forEach(([name, qi, qr, anh], k) => { lid += 1; const soat = x.recon_at && qr != null;
        T.delivery_lines.push({ id: lid, invoice_id: x.id, sort: k, name, unit: 'Hộp', qty_invoice: qi, qty_received: qr, qty_checked: soat ? qr : null, checked_at: soat ? x.recon_at : null, kt_checked_at: x.kt_at || null, price: 1000, amount: (qi || 0) * 1000 });
        if (anh) { coAnh = true; T.delivery_photo_lines.push({ photo_id: pid, line_id: lid }); } });
      if (coAnh) T.delivery_receipt_photos.push({ id: pid, invoice_id: x.id, path: 'gh' + x.id + '/thu.jpg', created_at: x.work_date + ' 09:00:00' }); };
    const A = inv(1, b1, '2026-11-03', 'XNB00009001', 2150000, { ivt_at: '2026-11-04 10:00:00', ivt_by: 'Kế toán thử' }); mon(A, [['Sữa thử', 10, 10, 1], ['Đường thử', 4, 4, 1]]);
    const B = inv(2, b2, '2026-11-05', 'XNB00009002', 3400000); mon(B, [['Sữa thử', 10, 8, 1], ['Cà phê thử', 5, 5, 1]]);
    T.delivery_followups.push({ id: id0 + 90, invoice_id: B.id, branch_id: b2.id, kind: 'bu', status: 'cho', name: 'Sữa thử', unit: 'Hộp', qty: 2 });
    const C = inv(3, b1, '2026-11-09', 'XNB00009003', 1800000, { state: 'dang_chuyen', received_at: null, recon_at: null, kt_at: null }); mon(C, [['Trà thử', 4, null, 0]]);
    const D = inv(4, b1, '2026-11-12', 'XNB00009004', 2760000, { recon_at: null, kt_at: null }); mon(D, [['Bột thử', 3, 3, 1], ['Siro thử', 2, 2, 0]]);
    const E = inv(5, b1, '2026-11-14', 'XNB00009005', 4120000, { recon_at: null, kt_at: null, deliv_path: `gh${id0 + 5}/hd_giao.jpg` }); mon(E, [['Cà phê thử', 10, 10, 1]]);   // rà soát 19/12: phiếu bình thường có ảnh hoá đơn giao (máy chủ bắt chụp hoặc ghi "tài xế không mang" trước khi gửi) — thiếu thì kế toán phải tải hoá đơn bù (flow_hh_rs19)
    const G = inv(6, b1, '2026-11-20', null, null, { state: 'cho_hoa_don', kt_at: null }); mon(G, [['Ly thử', 10, 10, 1]]);
    const I = inv(9, b1, '2026-11-18', 'XNB00009009', 1100000); mon(I, [['Bột thử', 2, 2, 1]]);   // kế toán soát xong, chưa tích Đã nhập kho IVT
    const J = inv(10, b1, '2026-11-10', 'XNB00009010', 500000, { cu_at: '2026-11-20 08:00:00', recon_at: null, kt_at: null }); mon(J, [['Siro thử', 2, 2, 0]]);   // phiếu cũ, nhập bù: cũng phải tích (anh Tiến 17/12)
    const H = inv(7, b1, '2026-10-28', 'XNB00008999', 990000); mon(H, [['Sữa thử', 5, 5, 1]]);
    // F: quản lý đã soát xong, thấy Chanh 2,5 (nhân viên ghi 3) — chờ kế toán chọn số cuối (bước 4 thấy 3 số, anh Tiến 17/12)
    const F = inv(8, b1, '2026-11-16', 'XNB00009008', 1500000, { kt_at: null }); mon(F, [['Chanh thử', 3, 3, 1], ['Đường thử', 4, 4, 1]]);
    Object.assign(T.delivery_lines.find((l) => l.invoice_id === F.id && l.name === 'Chanh thử'), { qty_checked: 2.5, check_note: 'cân trong ảnh chỉ 2,5' });
    if (ql) { T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id });
      window.__HH_CS_KHAC = brs.filter((b) => b.id !== b1.id).map((b) => b.id); }   // rà soát 19/12: trang lọc theo cơ sở được giao việc hàng (tệp 301), không theo danh sách trả kho
    const row = (x) => $(`.ivt-row[data-id="${x.id}"]`); const o = (x, k) => txt(row(x)?.querySelector(`.ivt-b[data-b="${k}"] .ivt-bc`));   // chữ dưới vòng tròn của bước k
    const U = '#/hang-hoa/ivt?thang=2026-11';

    if (nv) {   // nhân viên: không có trang này
      location.hash = U; await sleep(2500);
      check(!$('#ivt-page') && /^#\/hang-hoa(\?|$)/.test(location.hash), `Nhân viên gõ địa chỉ → về Nhận hàng (${location.hash})`);
      out.push({ route: 'flow_ivt1', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails }); return;
    }
    await go('#/hang-hoa', '.hh-wrap');
    check(!!$('#ivt-page') && !$('#hh-ivt-link'), 'Mở "Hàng hoá" là trang theo phiếu IVT (không còn đường sang bản thử)');
    await go(U, '#ivt-page');
    const mine = ql ? [A, C, D, E, G] : [A, B, C, D, E, G];
    check(mine.every((x) => row(x)) && (!ql || !row(B)), ql ? 'Quản lý cơ sở: chỉ thấy phiếu cơ sở mình' : 'Đủ 6 phiếu dựng của tháng 11, mỗi phiếu một dòng');
    check(all('.ivt-row').every((r) => all('.ivt-b', r).length === 6), 'Mỗi dòng đủ 6 bước: Lên phiếu · Nhận hàng + ảnh · Quản lý soát · Kế toán soát · Nhập kho IVT · Trả kho');
    check(o(A, 'ivt') === 'Đã nhập 04/11' && o(I, 'ivt') === 'Chờ nhập' && o(E, 'ivt') === 'Chưa' && (ql || o(B, 'ivt') === 'Chờ hàng thiếu'), `Bước Nhập kho IVT theo dấu tích của kế toán (A ${o(A, 'ivt')} · I ${o(I, 'ivt')} · E ${o(E, 'ivt')})`);
    check(/XNB00009001/.test(txt(row(A))) && /NNB00009001/.test(txt(row(A))), 'Dòng ghi cặp phiếu XNB · NNB cùng số');
    check(o(A, 'nhan') === 'Đủ 2/2 món · ảnh 2/2' && o(A, 'ql') === 'Đã soát' && o(A, 'kt') === 'Đã soát' && row(A).querySelector('.ivt-bs').dataset.dang === '6' && !row(A).querySelector('.ivt-cho'), `Phiếu xong: 5 bước đầu ✓, không "Đang chờ" (${o(A, 'nhan')})`);
    { const cb = $(`.ivt-con[data-of="${B.id}"][data-con="thieu"]`);   // dòng con dưới phiếu giao thiếu (anh Tiến 17/12)
      if (!ql) check(!!cb && /Sữa thử 2 Hộp/.test(txt(cb)) && /Đang chờ Kho tổng/.test(txt(cb)) && all('.ivt-cb', cb).length === 4 && cb.previousElementSibling === row(B), `Phiếu giao thiếu: có dòng con "Hàng thiếu" ngay dưới, 4 bước (tệp 322: thêm Kế toán chốt), chờ Kho tổng (${txt(cb).slice(0, 120)})`);
      check(!$(`.ivt-con[data-of="${A.id}"]`) && !$(`.ivt-con[data-of="${E.id}"]`), 'Phiếu đủ hàng: không có dòng con'); }
    if (!ql) check(/^Thiếu 1 món/.test(o(B, 'nhan')) && /Kho tổng/.test(txt(row(B).querySelector('.ivt-ghi, .ivt-cho'))), `Phiếu thiếu hàng: "Thiếu 1 món", chờ Kho tổng (${o(B, 'nhan')})`);
    check(o(C, 'nhan') === 'Chưa nhận' && row(C).querySelector('.ivt-bs').dataset.dang === '2' && /Nhân viên/.test(txt(row(C).querySelector('.ivt-cho'))) && /chưa ai nhận/.test(txt(row(C))), 'Phiếu chưa nhận: đỏ, đang chờ Nhân viên');
    check(/ảnh 1\/2$/.test(o(D, 'nhan')) && row(D).querySelector('.ivt-bs').dataset.dang === '2' && /chụp bù ảnh 1 món/.test(txt(row(D).querySelector('.ivt-cho'))), `Phiếu thiếu ảnh: 1/2, vẫn ở bước 2, chờ chụp bù (${o(D, 'nhan')})`);
    check(o(E, 'ql') === 'Chờ soát' && row(E).querySelector('.ivt-bs').dataset.dang === '3' && /Quản lý/.test(txt(row(E).querySelector('.ivt-cho'))), 'Phiếu chờ quản lý soát');
    check(/Chưa có phiếu IVT/.test(txt(row(G))) && txt(row(G).querySelector('.ivt-tien')) === '—' && o(G, 'kt') === 'Chờ ghép', 'Hàng đi trước: "Chưa có phiếu IVT", tiền "—", kế toán Chờ ghép');
    { const D2 = await rpc('app_hh_tt', { p_month: '2026-11', p_branch: null }); const tong = (D2.rows || []).filter((r) => r.doc_no).reduce((s, r) => s + Number(r.total || 0), 0);
      check(txt($('#ivt-tong [data-k="tong"] b')) === vnd(tong), `Ô Tổng tiền = tổng phiếu có phiếu kho của tháng (${txt($('#ivt-tong [data-k="tong"] b'))} / ${vnd(tong)})`); }
    check(!$('#ivt-don') && !$(`.ivt-row[data-id="${H.id}"]`), 'Phiếu tháng 10 không lẫn vào tháng 11 (anh Tiến 17/12: bỏ nhóm "tháng trước dồn sang")');
    // bấm dòng → chi tiết
    { const r = row(E); r.querySelector('.ivt-b[data-b="nhan"]').click(); await sleep(300);
      const pn = r.querySelector('.ivt-p:not([hidden])'); const v = r.querySelector('a.ivt-viec'); const ms = all('.ivt-m', pn);
      check(r.open && pn && pn.dataset.p === 'nhan' && ms.length === 1 && /Cà phê thử/.test(txt(ms[0])) && /1 ảnh/.test(txt(ms[0])), 'Bấm bước Nhận hàng: hiện khung bước 2, từng món, số phiếu / số nhận, có ảnh');
      check(all('a.ivt-viec', r).length === 1 && (me.perms.doi_soat ? /doi-soat\?ds=/.test(v.getAttribute('href')) : /hang-hoa\?id=/.test(v.getAttribute('href'))), `Một nút việc dẫn sang màn cũ (${v?.getAttribute('href')})`);
      // bước 3: người có quyền đối soát thấy khung quản lý soát ngay tại đây
      r.querySelector('.ivt-b[data-b="ql"]').click(); await sleep(300); const p3 = r.querySelector('.ivt-p:not([hidden])');
      if (me.perms.doi_soat) {
        check(p3?.dataset.p === 'ql' && !!p3.querySelector('.ql-soat') && all('.ql-dung', p3).length === 1 && p3.querySelector('.ql-xong')?.disabled, 'Bước 3: có khung quản lý soát (✓ Đúng / Sai…), nút Xác nhận soát xong khoá khi còn món chưa soát');
        p3.querySelector('.ql-dung').click(); await sleep(900); const p3b = r.querySelector('.ivt-p[data-p="ql"]');
        check(/✓ Đúng/.test(txt(p3b.querySelector('.ql-l'))) && /Đã soát đủ 1 món/.test(txt(p3b.querySelector('.ql-sum'))) && (!p3b.querySelector('.ql-xong').disabled || /Chờ kế toán tải hoá đơn bù/.test(txt(p3b.querySelector('.ql-sum')))), `Bấm ✓ Đúng: món ghi "✓ Đúng", đủ món thì mở nút Xác nhận (hoặc báo chờ hoá đơn bù) (${txt(p3b.querySelector('.ql-sum')).slice(0, 80)})`);
        p3b.querySelector('.ql-bo').click(); await sleep(900);
        check(all('.ql-dung', r.querySelector('.ivt-p[data-p="ql"]')).length === 1, 'Bấm Bỏ: món trở lại chưa soát');
      } else check(p3?.dataset.p === 'ql' && !p3.querySelector('.ql-soat') && !p3.querySelector('button'), 'Không có quyền đối soát: bước 3 chỉ xem, không có nút soát');
      // bước 4: kế toán thấy 3 số (phiếu kho · nhân viên ghi · quản lý thấy) và chọn số cuối
      { const rf = () => row(F); if (!rf().open) rf().querySelector('summary').click(); await sleep(200);   // mỗi lần kế toán chọn số trang tải lại (mở sẵn dòng) → tìm lại dòng
        const p4 = () => rf().querySelector('.ivt-p[data-p="kt"]');
        if (p4().hidden) rf().querySelector('.ivt-b[data-b="kt"]').click(); await sleep(400);
        const ch = () => all('.kt-soat .ql-l', p4()).find((x) => x.dataset.ten === 'Chanh thử');
        const o3 = all('.kt-3 > span', ch()).map((x) => txt(x));
        check(!p4().hidden && !!p4().querySelector('.kt-soat') && o3.length === 4 && /Phiếu kho 3/.test(o3[0]) && /Nhân viên ghi 3/.test(o3[1]) && /Quản lý thấy 2,5/.test(o3[2]) && /Số cuối/.test(o3[3]) && /cân trong ảnh chỉ 2,5/.test(txt(ch())),
          `Bước 4: món quản lý thấy khác hiện đủ 3 số + ghi chú quản lý (${o3.join(' | ')})`);
        check(!!p4().querySelector('.ql-sec.lech') && p4().querySelector('.ql-sec.lech').contains(ch()), 'Bước 4: món quản lý thấy khác nằm ở nhóm "Món cần kế toán quyết"');
        if (me.perms.ke_toan) {
          const bt = all('.kt-chon', ch()).map((x) => txt(x));
          check(bt.some((x) => /Theo nhân viên \(3\)/i.test(x)) && bt.some((x) => /Theo quản lý \(2,5\)/i.test(x)) && !!ch().querySelector('.kt-khac') && p4().querySelector('.kt-xong')?.disabled, `Kế toán: nút Theo nhân viên / Theo quản lý / Số khác…, nút soát xong khoá (${bt.join(', ')})`);
          all('.kt-chon', ch()).find((x) => /quản lý/i.test(txt(x))).click(); await sleep(900);
          check(/Số cuối 2,5/.test(txt(ch())) && /thiếu 0,5/.test(txt(ch())) && !!ch().querySelector('.kt-bo'), `Bấm Theo quản lý: số cuối 2,5, ghi "thiếu 0,5 → kho mang sang" (${txt(ch()).slice(0, 160)})`);
          p4().querySelector('.kt-anh')?.click(); await sleep(900);
          check(!p4().querySelector('.kt-xong').disabled && /Hàng thiếu, kho mang sang sau: Chanh thử 0,5/.test(txt(p4().querySelector('.kt-sum'))) && /CHƯA bấm Nhập kho/.test(txt(p4().querySelector('.kt-sum'))), `Khớp cả ảnh: đủ món, mở nút Kế toán soát xong, báo IVT chờ đủ hàng (${txt(p4().querySelector('.kt-sum')).slice(0, 160)})`);
          ch().querySelector('.kt-bo').click(); await sleep(900);
          check(!!ch().querySelector('.kt-chon') && p4().querySelector('.kt-xong').disabled, 'Bấm Bỏ: món trở lại chưa chọn số cuối');
        } else check(!p4().querySelector('.kt-soat button') && /Chưa soát/.test(txt(ch())), 'Không có quyền kế toán: bước 4 chỉ xem 3 số, không có nút'); }
      { const ra = row(A); ra.querySelector('.ivt-b[data-b="phieu"]').click(); await sleep(300); const p1 = ra.querySelector('.ivt-p[data-p="phieu"]');
        check(!!p1 && !p1.hidden && /Sữa thử/.test(txt(p1)) && /10 Hộp/.test(txt(p1)) && !/\dđ/.test(txt(p1)), `Bước Lên phiếu: chỉ hiện món + số lượng, không hiện tiền (${txt(p1).slice(0, 140)})`); }
      // bước 5: kế toán tích "Đã nhập kho IVT" (ở đây chỉ xem nút; bấm thật ở flow_ivt2)
      { const ri = row(I); ri.querySelector('.ivt-b[data-b="ivt"]').click(); await sleep(300); const p5 = ri.querySelector('.ivt-p[data-p="ivt"]');
        check(!p5.hidden && /NNB00009009/.test(txt(p5)) && /Sang IVT bấm Nhập kho/.test(txt(p5)) && (me.perms.ke_toan ? !!p5.querySelector('.nk-tich') : !p5.querySelector('button') && /Chờ kế toán tích/.test(txt(p5))),
          me.perms.ke_toan ? 'Bước 5: kế toán có nút "✓ Đã nhập kho IVT"' : 'Bước 5: không phải kế toán thì chỉ xem "Chờ kế toán tích"');
        const ra = row(A); ra.querySelector('.ivt-b[data-b="ivt"]').click(); await sleep(300); const p5a = ra.querySelector('.ivt-p[data-p="ivt"]');
        check(/Đã nhập kho IVT/.test(txt(p5a)) && /Kế toán thử/.test(txt(p5a)) && !p5a.querySelector('.nk-tich'), `Phiếu đã tích: ghi ai tích, lúc nào; không còn nút tích (${txt(p5a).slice(0, 120)})`);
        { const rj = row(J); rj.querySelector('.ivt-b[data-b="ivt"]').click(); await sleep(300); const p5j = rj.querySelector('.ivt-p[data-p="ivt"]');
          check(o(J, 'ivt') === 'Chờ nhập' && /NNB00009010/.test(txt(p5j)) && (me.perms.ke_toan ? !!p5j.querySelector('.nk-tich') : !p5j.querySelector('button')), `Phiếu cũ, nhập bù: bước 5 cũng chờ kế toán tích như phiếu thường (${o(J, 'ivt')})`); }
        if (!ql) { const rb = row(B); rb.querySelector('.ivt-b[data-b="ivt"]').click(); await sleep(300); const p5b = rb.querySelector('.ivt-p[data-p="ivt"]');
          check(/chưa bấm Nhập kho trên IVT/.test(txt(p5b)) && !p5b.querySelector('button'), 'Còn thiếu hàng: bước 5 báo chưa bấm Nhập kho, không có nút tích'); } }
      const r2 = row(D); r2.querySelector('.ivt-b[data-b="nhan"]').click(); await sleep(200); check(/Chưa có ảnh/.test(txt(r2.querySelector('.ivt-p[data-p="nhan"]'))), 'Món chưa có ảnh ghi rõ "Chưa có ảnh"'); }
    // lọc
    await go(U + '&xem=vuong', '#ivt-page');
    check(all('#ivt-list .ivt-row').length > 0 && all('#ivt-list .ivt-row').every((r) => r.querySelector('.ivt-cho')) && !row(A), 'Lọc Còn vướng: chỉ dòng có "Đang chờ", không có phiếu đã xong');
    await go(U + '&xem=chonhap', '#ivt-page');
    check(!!row(I) && !!row(J) && !row(A) && !row(E) && /Chờ nhập kho IVT \(\d+\)/.test(txt($('#ivt-xem'))), 'Lọc Chờ nhập kho IVT: chỉ phiếu kế toán soát xong mà chưa tích');
    await go(U + '&xem=tra', '#ivt-page');
    check(!!row(A) && !row(C) && all('#ivt-list .ivt-row').every((r) => !r.querySelector('.ivt-cho')), 'Lọc Trả được: có phiếu đã xong, không có dòng còn vướng');
    if (!ql) { await go(U + `&cn=${b2.id}`, '#ivt-page');
      check(!!row(B) && !row(A) && all('.ivt-row').every((r) => r.dataset.cs === code(b2)), 'Lọc cơ sở: chỉ phiếu của cơ sở đó');
      const D3 = await rpc('app_hh_tt', { p_month: '2026-11', p_branch: b2.id }); const t3 = (D3.rows || []).filter((r) => r.doc_no).reduce((s, r) => s + Number(r.total || 0), 0);
      check(txt($('#ivt-tong [data-k="tong"] b')) === vnd(t3), 'Lọc cơ sở: ô tổng đổi theo'); }
    // tháng trống, lỗi máy chủ
    await go('#/hang-hoa/ivt?thang=2024-01', '#ivt-page');
    check(!!$('#ivt-rong') && txt($('#ivt-tong [data-k="tong"] b')) === vnd(0) && !$('#ivt-list'), 'Tháng không có phiếu: khung "Chưa có phiếu", tổng 0');
    window.__IVT = { loi: 'nh' }; await go(U, '#ivt-page');
    check(!!$('#ivt-loi') && !!$('#ivt-lai') && !$('.ivt-row'), 'Máy chủ lỗi: có lời báo + nút Thử lại, không văng trang');
    window.__IVT = null; $('#ivt-lai')?.click(); await wait('.ivt-row', 80);
    check(!!row(A), 'Bấm Thử lại: danh sách hiện lại');
    // chỉ xem
    check(all('#ivt-page input, #ivt-page textarea, #ivt-page button').filter((x) => !x.closest('.ql-soat, .kt-soat, .ivt-nk, .ivt-molai, .tt-c, #ivt-pay')).length === 0 && all('#ivt-page select').length === 1, 'Ngoài khung soát / nhập kho / mở lại / trả kho: không ô nhập, không nút bấm ghi (chỉ có ô chọn Tháng và các đường dẫn)');
    check(noOverflow(), 'Không tràn ngang');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_ivt1', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
