// Hàng hoá một trang — đợt 1 (anh Tiến duyệt mẫu 30/11/2026). confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  Dựng: PXH1 (cơ sở 1) có hoá đơn, nhận thiếu Cam 2, thừa Trà 1 → quản lý xác nhận xong (thiếu → chờ giao bù, thừa → phiếu con tệp 211);
//        PXH2 đang chuyển (chưa nhận).
//  role=chu / ql / kt: menu Hàng hoá còn 1 mục; thẻ Nhận hàng xếp theo ngày, hàng lệch gộp trong lần nhận gốc (phiếu con không thành thẻ riêng),
//        thanh 4 bước; lọc Còn hàng lệch; trang một lần nhận: Hoá đơn kho có đơn giá + tổng, hàng lệch, lịch sử; thẻ Tổng báo cáo; không tràn ngang.
//  role=nv: trang nhân viên — hàng đang tới + kho còn nợ, nút Nhận hàng; không có giá, không có Tổng báo cáo.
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
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    globalThis.__KHD_CU = true;   // tệp 271: dựng lần nhận không hoá đơn kiểu cũ (dữ liệu cũ trên máy chủ vẫn còn) — giao diện nay bắt tạo phiếu giao trước
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const boss = !!(me.perms.doi_soat || me.perms.ke_toan);
    await (async () => { if (me.role !== 'ql' || !me.employee_id) return; const { DATA: E } = await import('../test/data.js'); E.employee_branches ||= [];   // tệp 330: quản lý chỉ làm ở quán được giao — bài dựng phiếu ở LHP nên gán quản lý thử cho LHP
      if (!E.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) E.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); })();
    // ---- dựng dữ liệu (mượn quyền, trả lại ngay)
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    const L3 = [{ code: 'H1', name: 'Cam thử', unit: 'Kg', qty: 5, price: 30000, amount: 150000 }, { code: 'H2', name: 'Sữa thử', unit: 'Hộp', qty: 4, price: 25000, amount: 100000 },
      { code: 'H3', name: 'Trà thử', unit: 'Kg', qty: 2, price: 180000, amount: 360000 }];
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXH1', ship_at: day + ' 07:30', total: 610000, lines: L3 } });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXH2', ship_at: day + ' 09:00', total: 90000, lines: [{ code: 'H4', name: 'Đường thử', unit: 'Kg', qty: 3, price: 30000, amount: 90000 }] } });
    const d1 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXH1');
    const id = (n) => d1.lines.find((l) => l.name === n).id;
    await rpc('app_gh_deliv', { p_id: d1.id, p_path: 'gh' + d1.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d1.id, p_lines: [{ id: id('Cam thử'), qty: 3 }, { id: id('Sữa thử'), qty: 4 }, { id: id('Trà thử'), qty: 3 }], p_note: 'lệch' });
    for (const n of ['Cam thử', 'Sữa thử', 'Trà thử']) await rpc('app_nh_check', { p_line: id(n), p_qty: null, p_note: null });
    await duAnh(d1.id); await rpc('app_gh_recon_done', { p_id: d1.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // ---- menu
    const items = all('a.item').filter((a) => /hàng hoá|nhận hàng/i.test(txt(a)));
    check(!!$('a[href="#/hang-hoa"]') && !$('a.item[href^="#/hang-hoa/"]') && !$('.sidebar a[href^="#/hang-hoa/giao-bu"], .sidebar a[href^="#/hang-hoa/nhan"]'), `Menu / chân trang chỉ còn lối vào #/hang-hoa (${items.map((a) => a.getAttribute('href')).join(', ')})`);

    if (boss) {
      await go('#/hang-hoa/cu?cn=1&nhanh=thang_nay&loai=giao', '#hh-list');
      check(/Nhận hàng/i.test(txt($('.hh-tabs'))) && /Tổng báo cáo/i.test(txt($('.hh-tabs'))), 'Có 2 thẻ Nhận hàng · Tổng báo cáo');
      check(all('.hh-day').some((x) => /Ngày \d\d\/\d\d\/\d{4}/.test(txt(x))), 'Danh sách có tiêu đề theo ngày');
      const c1 = all('.hh-card').filter((c) => /PXH1/.test(txt(c)));
      check(c1.length === 1, `PXH1 chỉ một thẻ (${c1.length})`);
      const t1 = txt(c1[0]);
      check(/Hàng lệch của lần nhận này/i.test(t1) && /Thiếu Cam thử 2 Kg — kho chưa giao bù/i.test(t1) && /Thừa Trà thử 1 Kg — chờ hoá đơn kho xuất thêm/i.test(t1), `Thẻ PXH1 gộp thiếu + thừa (${t1.slice(0, 300)})`);
      check(all('.ivt-b', c1[0]).length === 6 && /Lên phiếu/.test(t1) && /Trả kho/.test(t1), 'Thanh 6 bước như trang Hàng hoá cho lần nhận có hoá đơn (18/12: đồng bộ, thay thanh 4 bước cũ)');
      check(/≈ 60\.000/.test(t1) && /≈ 180\.000/.test(t1), `Món lệch ghi kèm giá trị ≈ 60.000đ (thiếu) và ≈ 180.000đ (thừa) (${(t1.match(/≈ [\d.]+/g) || []).join(', ')})`);
      check(!all('.hh-card').some((c) => /tách|Chưa có hoá đơn/.test(txt(c)) && /Trà thử/.test(txt(c)) && !/PXH1/.test(txt(c))), 'Phiếu con hàng thừa không thành thẻ riêng');
      const c2 = all('.hh-card').find((c) => /PXH2/.test(txt(c)));
      check(c2 && /Bước 2: Nhận hàng \+ ảnh/i.test(txt(c2.querySelector('.hh-h .pill'))), `PXH2 ở bước 2 Nhận hàng + ảnh (${txt(c2?.querySelector('.hh-h .pill'))})`);
      check(noOverflow(), 'Thẻ Nhận hàng không tràn ngang');
      // lọc Còn hàng lệch
      all('.hh-chips a').find((a) => /Còn hàng lệch/.test(txt(a))).click(); await wait('#hh-list'); await sleep(1500);
      check(all('.hh-card').some((c) => /PXH1/.test(txt(c))) && !all('.hh-card').some((c) => /PXH2/.test(txt(c))), 'Lọc Còn hàng lệch: có PXH1, không có PXH2');
      // lọc theo tình trạng (anh Tiến 30/11)
      const chip = async (t) => { all('.hh-chips a').find((a) => new RegExp('^' + t, 'i').test(txt(a))).click(); await sleep(400); await wait('#hh-list'); await sleep(1500); };
      const has = (n) => all('.hh-card').some((c) => new RegExp(n).test(txt(c)));
      await chip('Chưa nhận'); check(has('PXH2') && !has('PXH1'), 'Lọc Chưa nhận: có PXH2, không có PXH1');
      await chip('Đã nhận'); check(!has('PXH2') && !has('PXH1'), 'Lọc Đã nhận (chờ đối soát): không có PXH1, PXH2');
      await chip('Đã đối soát'); check(has('PXH1') && !has('PXH2'), 'Lọc Đã đối soát: có PXH1, không có PXH2');
      check(/Đã đối soát \(1\)/i.test(txt($('.hh-chips'))) && noOverflow(), `Nút lọc tình trạng có số đếm, không tràn ngang (${txt($('.hh-chips'))})`);
      // trang một lần nhận
      all('.hh-card').find((c) => /PXH1/.test(txt(c))).querySelector('.hh-go').click(); await wait('#hh-hd', 120); await sleep(1500);
      const hd = txt($('#hh-hd')); const page = txt($('.hh-wrap'));
      check(/Hoá đơn kho PXH1/i.test(hd), `Trang lần nhận: khung Hoá đơn kho (${hd.slice(0, 120)})`);
      check(/Đơn giá/i.test(page) && /Tổng hoá đơn/i.test(page) && /610\.000/.test(page), 'Bảng món có Đơn giá, Thành tiền, Tổng hoá đơn 610.000');
      check(/Thiếu Cam thử 2 Kg/i.test(txt($('#hh-lech'))) && /Xem phiếu hàng thừa/i.test(txt($('#hh-lech'))), 'Khung Hàng lệch + link phiếu hàng thừa');
      check(!!$('.hh-wrap #gh-his'), 'Có khung Lịch sử');
      check(/Nhận hàng giao bù/i.test(txt($('#hh-head'))), 'Có nút Nhận hàng giao bù (món thiếu còn nợ)');
      check(noOverflow(), 'Trang lần nhận không tràn ngang');
      // đợt 2 (tệp 223): bước Kế toán đối soát
      if (me.perms.ke_toan) {
        check(/Kế toán đối soát/i.test(txt($('#hh-kt'))) && all('#hh-kt .hh-tick').length === 3, `Kế toán: khối Kế toán đối soát, 3 nút Xem ảnh (${all('#hh-kt .hh-tick').length})`);
        $('#hh-kt-done').click(); await sleep(1500);
        check(/Còn 3 món chưa xem ảnh/.test(txt($('#hh-kt-err'))), `Bấm xong khi chưa khớp → báo còn 3 món (${txt($('#hh-kt-err'))})`);
        for (let k = 0; k < 4; k++) { const b = all('#hh-kt .hh-tick').find((x) => !x.dataset.on); if (!b) break; b.click(); await sleep(1800); await wait('#hh-kt'); }
        check(all('#hh-kt .hh-tick').length === 3 && all('#hh-kt .hh-tick').every((x) => x.dataset.on), 'Khớp đủ 3 món (nút đổi thành ✓ Khớp ảnh)');
        check(noOverflow(), 'Khối Kế toán đối soát không tràn ngang');
        $('#hh-kt-done').click(); await sleep(2200); await wait('#hh-kt');
        check(/Kế toán đã đối soát xong/i.test(txt($('#hh-kt'))) && !!$('#hh-kt-reopen'), 'Xong: hiện "Kế toán đã đối soát xong" + nút Mở lại');
        check(!$('#hh-head .hh-h .pill.ok') && !/^Xong$/i.test(txt($('#hh-head .hh-h .pill'))) && /còn thiếu/i.test(txt($('#hh-cho'))), `Còn món thiếu / thừa → không ghi Xong, ghi đang chờ kho mang hàng thiếu (${txt($('#hh-head .hh-h .pill'))} · ${txt($('#hh-cho'))})`);
        $('#gh-his summary')?.click(); await sleep(1500);
        check(/Kế toán đối soát xong/.test(txt($('#gh-his'))) && /Kế toán khớp ảnh Cam thử/.test(txt($('#gh-his'))), 'Lịch sử có dòng kế toán khớp ảnh + đối soát xong');
      } else check(!$('#hh-kt'), 'Không có quyền Kế toán → không có khối Kế toán đối soát');
      // Tổng báo cáo
      await go('#/hang-hoa/cu?cn=1&tab=bc&nhanh=thang_nay&loai=giao', '.hh-rows');
      const bc = txt($('.hh-wrap'));
      check(/Tình hình nhận hàng/i.test(bc) && /Chờ nhân viên nhận\s*1\b/.test(bc) && new RegExp('Có hoá đơn: chờ kế toán đối soát\\s*' + (me.perms.ke_toan ? 0 : 1) + '\\b').test(bc) && /Món thiếu, kho chưa giao bù\s*1\b/.test(bc) && /Món thừa, chờ hoá đơn kho\s*1\b/.test(bc), `Tổng báo cáo đếm đúng (${bc.slice(bc.search(/Tổng số lần/i), bc.search(/Tổng số lần/i) + 320)})`);
      check(noOverflow(), 'Tổng báo cáo không tràn ngang');
      // anh Tiến 30/11: hàng chờ đối soát lên đầu, cũ nhất trước · số đếm theo cơ sở · xong / quay lại thì về trang Nhận hàng hoá mới
      const { DATA } = await import('../test/data.js'); const ago = (n) => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
      Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
      const mk = async (br, name, n) => { const i = await rpc('app_gh_receipt_save', { p_id: null, p_branch: br, p_lines: [{ code: name, name, unit: 'Kg', qty: 2 }], p_note: null });
        Object.assign(DATA.delivery_invoices.find((x) => x.id === i), { received_at: ago(n) + ' 20:00:00', received_date: ago(n), work_date: ago(n) }); return i; };
      const idA = await mk(1, 'Ổi A', 1), idB = await mk(1, 'Ổi B', 3), idC = await mk(2, 'Ổi C', 2);
      for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
      const tid = (i) => all('#hh-list .hh-card').findIndex((c) => new RegExp('[?&]id=' + i + '(&|$)').test(c.querySelector('.hh-go')?.getAttribute('href') || ''));
      await go('#/hang-hoa/cu?cn=all&nhanh=hom_nay&loai=giao', '#hh-list');
      const bdg = (c) => txt(all('.branch-tabs a').find((x) => new RegExp('^' + c).test(txt(x)))?.querySelector('.badge')); const codes = all('.branch-tabs a').map((x) => txt(x).split(' ')[0]);
      check(txt(all('.branch-tabs a')[0].querySelector('.badge')) === '3' && bdg(codes[1]) === '2' && bdg(codes[2]) === '1', `Số chờ đối soát theo cơ sở: 3 · 2 · 1 (${txt($('.branch-tabs'))})`);
      if (me.perms.doi_soat) {
        check(tid(idB) === 0 && tid(idC) === 1 && tid(idA) === 2, `Chờ đối soát lên đầu, cũ nhất trước, kể cả ngoài khoảng ngày (${tid(idB)}, ${tid(idC)}, ${tid(idA)})`);
        check(/Chờ đối soát · Ngày/i.test(txt($('.hh-day'))) && /chờ 3 ngày/i.test(txt(all('.hh-card')[0])), `Có tiêu đề Chờ đối soát + nhãn chờ 3 ngày (${txt($('.hh-day'))} | ${txt(all('.hh-card')[0]).slice(0, 120)})`);
      } else check(tid(idB) > 0 && !all('.hh-day').some((x) => /Chờ đối soát/i.test(txt(x))), 'Kế toán: danh sách xếp theo ngày như cũ');
      check(noOverflow(), 'Danh sách có nhóm chờ đối soát không tràn ngang');
      all('#hh-list .hh-card')[tid(idB)].querySelector('.hh-go').click(); await wait('#hh-head'); await sleep(1200);
      const toDs = all('#hh-head a.btn').find((x) => /đối soát/i.test(txt(x)));
      if (me.perms.doi_soat) {
        toDs.click(); await wait('#gh-ds .page-head'); await sleep(1200);
        const bk = $('#gh-ds .page-head a'); check(/^#\/hang-hoa\?cn=1$/.test(bk.getAttribute('href')) && /Hàng hoá/.test(txt(bk)), `Nút quay lại về trang mới (${bk.getAttribute('href')} ${txt(bk)})`);
        check(noOverflow(), 'Màn đối soát không tràn ngang');
        // đối soát hết ba lần → về trang Nhận hàng hoá mới
        for (const x of [idA, idB, idC]) { const d0 = DATA.delivery_invoices.find((i) => i.id === x); d0.deliv_path = 'gh' + x + '/hd.jpg'; await duAnh(x); }
        for (const x of [idB, idC, idA]) { await go('#/hang-hoa/doi-soat?ds=' + x, '#gh-ds .page-head'); for (let k = 0; k < 4 && $('.gh-one, .gh-all'); k++) { $('.gh-one, .gh-all').click(); await sleep(700); } $('#gh-done')?.click(); await sleep(2200); }
        check(/^#\/hang-hoa(\?|$)/.test(location.hash) && !!$('#ivt-page'), `Đối soát xong lần cuối → về trang Hàng hoá (theo phiếu IVT, 18/12) (${location.hash})`);
        await go('#/hang-hoa/cu?cn=all&nhanh=hom_nay&loai=giao', '#hh-list'); check(!$('.branch-tabs .badge'), 'Hết hàng chờ đối soát → không còn số đếm');
        // hàng giao bù chờ xác nhận của lần nhận từ tháng trước: vẫn hiện ở đầu danh sách
        const iv = DATA.delivery_invoices.find((i) => i.doc_no === 'PXH1'); Object.assign(iv, { work_date: ago(40), received_date: ago(40), received_at: ago(40) + ' 09:00:00' });
        const fu = DATA.delivery_followups.find((f) => f.invoice_id === iv.id && f.kind === 'bu');
        DATA.delivery_bu_items.push({ id: 9901, followup_id: fu.id, invoice_id: iv.id, branch_id: 1, qty: 1, received_at: day + ' 08:00:00', checked_at: null });
        DATA.delivery_receipt_photos.push({ id: 9902, invoice_id: iv.id, path: 'gh' + iv.id + '/a.jpg', created_at: ago(40) });   // có ảnh đủ món → không còn mục thiếu, chỉ còn lý do giao bù
        DATA.delivery_lines.filter((l) => l.invoice_id === iv.id).forEach((l) => DATA.delivery_photo_lines.push({ photo_id: 9902, line_id: l.id }));
        await go('#/hang-hoa/cu?cn=all&nhanh=hom_nay&loai=giao', '#hh-list');
        check(tid(iv.id) === 0 && /giao bù/i.test(txt(all('.hh-card')[0])) && txt(all('.branch-tabs a')[0].querySelector('.badge')) === '1', `Giao bù chờ xác nhận ngoài khoảng ngày vẫn lên đầu (${tid(iv.id)} · ${txt($('.branch-tabs'))})`);
      } else check(!!toDs === false || /Xem/.test(txt(toDs)) || /Ghép/.test(txt($('#hh-head'))), 'Kế toán không có nút Quản lý đối soát');
      // anh Tiến 30/11 "sửa nốt" (tệp 234): Còn hàng lệch hiện hết mọi ngày, không theo khoảng ngày đang lọc
      Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCU', ship_at: day + ' 07:00', total: 150000, lines: [{ code: 'C9', name: 'Dứa cũ', unit: 'Kg', qty: 5, price: 30000, amount: 150000 }] } });
      const cu = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((x) => x.doc_no === 'PXCU');
      await rpc('app_gh_photo_add', { p_id: cu.id, p_path: 'gh' + cu.id + '/c.jpg', p_lines: cu.lines.map((l) => l.id) });
      await rpc('app_gh_deliv', { p_id: cu.id, p_path: 'gh' + cu.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: cu.id, p_lines: cu.lines.map((l) => ({ id: l.id, qty: 4 })), p_note: 'thiếu' });
      for (const l of cu.lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
      await duAnh(cu.id); await rpc('app_gh_recon_done', { p_id: cu.id });
      for (const i of DATA.delivery_invoices.filter((x) => x.id === cu.id || x.split_from === cu.id)) Object.assign(i, { work_date: ago(130), received_date: ago(130), received_at: ago(130) + ' 09:00:00', recon_at: ago(130) + ' 10:00:00', kt_at: ago(129) + ' 10:00:00' });
      for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
      // anh Tiến 30/11 "đưa sang rồi bỏ": thẻ trang mới có đủ phần của danh sách cũ
      Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
      const mkP = async (doc, name, code, qty, got, dl, n = 0) => { await rpc('app_nh_create', { p: { branch_id: 1, doc_no: doc, ship_at: ago(n) + ' 07:00', total: 0, lines: [{ code, name, unit: 'Kg', qty, price: 0, amount: 0 }, { code: code + 'b', name: name + ' hai', unit: 'Kg', qty: 1, price: 0, amount: 0 }] } });
        const x = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((y) => y.doc_no === doc); if (got === null) return x.id;
        await rpc('app_gh_photo_add', { p_id: x.id, p_path: 'gh' + x.id + '/p.jpg', p_lines: x.lines.map((l) => l.id) });
        await rpc('app_gh_deliv', { p_id: x.id, p_path: dl ? 'gh' + x.id + '/hd.jpg' : null, p_note: dl ? null : 'tài xế quên' });
        await rpc('app_gh_receive', { p_id: x.id, p_lines: x.lines.map((l, i) => ({ id: l.id, qty: i ? 1 : got })), p_note: 'x' }); return x.id; };
      const pA = await mkP('PXA', 'Mận thử', 'MA', 5, 3, true), pB = await mkP('PXB', 'Nho thử', 'NH', 5, 5, false), pC = await mkP('PXC', 'Lê thử', 'LE', 5, null, false, 2);
      const pD = await mkP('PXD', 'Dứa cũ', 'C9', 5, 6, true);   // thừa trùng món kho đang nợ (PXCU thiếu Dứa cũ 1)
      const pE = await mkP('PXE', 'Táo thử', 'TA', 5, 5, true); for (const l of DATA.delivery_lines.filter((x) => x.invoice_id === pE)) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
      await duAnh(pE); await rpc('app_gh_recon_done', { p_id: pE });
      for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
      await go('#/hang-hoa/cu?cn=1&nhanh=7_ngay&loai=giao', '#hh-list');
      const cd = (n) => all('#hh-list .hh-card').find((c) => new RegExp('· ' + n + '\\b').test(txt(c))); const act = (c) => c?.querySelector('.hh-act a.btn, .hh-act button');
      check(/1 khớp/i.test(txt(cd('PXA'))) && /1 lệch/i.test(txt(cd('PXA'))) && /có HĐ giao/i.test(txt(cd('PXA'))) && !!cd('PXA').querySelector('img[data-path]'), `Thẻ chờ đối soát: món khớp / lệch, có HĐ giao, ảnh nhỏ (${txt(cd('PXA')).slice(0, 160)})`);
      check(/2 khớp/i.test(txt(cd('PXB'))) && /thiếu HĐ giao/i.test(txt(cd('PXB'))), 'Thẻ thiếu HĐ giao có nhãn chờ hoá đơn bù');
      check(/quá ngày giao .* chưa nhận/i.test(txt(cd('PXC'))), 'Hàng quá ngày giao chưa nhận có nhãn');
      check(!document.querySelector('.hh-card a a, .hh-go button'), 'Nút không lồng trong link của thẻ');
      if (me.perms.doi_soat) {
        check(act(cd('PXA'))?.getAttribute('href') === '#/hang-hoa/doi-soat?ds=' + pA && /ĐỐI SOÁT/i.test(txt(act(cd('PXA')))), 'Nút ĐỐI SOÁT trên thẻ vào thẳng màn đối soát');
        check(/[?&]id=/.test(act(cd('PXD'))?.getAttribute('href') || '') && /giao bù/i.test(txt(act(cd('PXD')))), `Thừa trùng món kho nợ: nút vào trang lần nhận trước (${txt(act(cd('PXD')))})`);
        await go('#/hang-hoa/doi-soat?ds=' + pD, '#gh-ds .page-head'); check(/Dứa cũ/.test(txt($('#gh-bu-nhac'))) && $('#gh-bu-nhac a').getAttribute('href') === '#/hang-hoa?id=' + pD, 'Màn đối soát nhắc ghi số giao bù'); check(noOverflow(), 'Nhắc giao bù không tràn ngang');
        await go('#/hang-hoa/doi-soat?ds=' + pA, '#gh-ds .page-head'); check(!$('#gh-bu-nhac'), 'Không có món trùng thì không nhắc');
        // Đã đối soát: nút Mở lại + lọc Ngày đối soát
        await go('#/hang-hoa/cu?cn=1&nhanh=hom_nay&loai=ds&xem=ds', '#hh-list');
        check(/Ngày đối soát/.test(txt($('#hh-cu-loc'))) && !$('[data-loc]') && !!cd('PXE') && !cd('PXCU') && all('.hh-day').some((x) => /đối soát/i.test(txt(x))), `Đường dẫn cũ lọc Ngày đối soát vẫn mở đúng (${all('.hh-day').map(txt).join('|')})`);
        check(/đối soát \d\d\/\d\d/i.test(txt(cd('PXE'))) && !!cd('PXE').querySelector('.hh-reopen'), 'Đã đối soát: ghi ai đối soát ngày nào, có nút Mở lại');
        cd('PXE').querySelector('.hh-reopen').click(); await wait('#gh-ds .page-head'); await sleep(1500);
        check(location.hash === '#/hang-hoa/doi-soat?ds=' + pE && !DATA.delivery_invoices.find((x) => x.id === pE).recon_at, `Mở lại đối soát từ thẻ (${location.hash})`);
      } else check(!all('.hh-reopen').length && !all('.hh-act a').some((a) => /ĐỐI SOÁT ›/i.test(txt(a))), 'Kế toán không có nút đối soát / mở lại trên thẻ');
      const rc = (await rpc('app_gh_inbox', { p_branch: null })).can_recv;
      await go('#/hang-hoa/cu?cn=1&nhanh=7_ngay&loai=giao', '#hh-list');
      check(rc === (act(cd('PXC'))?.getAttribute('href') === '#/hang-hoa/nhan?nhan=' + pC), `Nút Nhận hàng trên thẻ chỉ khi có quyền nhận (${rc})`);
      check(!$('a[href*="nhan=moi"]') && !$('.gh-nohd') && rc === !!$('#hh-bu-link'), 'Tệp 271: không còn nút Nhận hàng không có hoá đơn; có quyền nhận: link nhận giao bù');
      await go('#/hang-hoa/cu?cn=all&nhanh=7_ngay&loai=giao', '#hh-list');
      check(!$('#hh-nohd') && !$('a[href*="nhan=moi"]'), 'Xem Tất cả: không còn nút Nhận hàng không có hoá đơn');
      check(noOverflow(), 'Danh sách có nút trên thẻ không tràn ngang');
      // đường dẫn cũ tự sang trang mới
      const to = async (h) => { location.hash = '#/doi-mat-khau'; await sleep(400); location.hash = h; await sleep(600); await wait('#ivt-page'); await sleep(900); return location.hash; };   // 18/12: sang trang Hàng hoá mới, lọc mới
      const m = [await to('#/hang-hoa/doi-soat?cn=1'), await to('#/hang-hoa/doi-soat?tt=dang'), await to('#/hang-hoa/doi-soat?tt=xong&cn=1&loai=ds&nhanh=hom_nay'), await to('#/hang-hoa/nhan?cn=1'), await to('#/quan-ly/giao-hang')];
      const t0 = me.perms.doi_soat ? 'xem=toi' : '';
      check(m.every((h) => /^#\/hang-hoa(\?|$)/.test(h)) && m[0].includes('cn=1') && m[0].includes(t0) && m[1].includes('xem=vuong') && !m[2].includes('xem=') && m[2].includes('loai=ds') && m[3].includes('xem=vuong'), `Đường dẫn danh sách cũ sang trang mới (chờ / đã nhận → Còn vướng, đã đối soát → Tất cả) (${m.join(' , ')})`);
      const hasCu = () => all('#hh-list .hh-card').some((c) => /PXCU/.test(txt(c)));
      await go('#/hang-hoa/cu?cn=all&nhanh=hom_nay&loai=giao', '#hh-list');
      const nL = Number((txt($('.hh-chips')).match(/Còn hàng lệch \((\d+)\)/i) || [])[1]); const nAll = all('#hh-list .hh-card').length;
      check(!hasCu() && new RegExp(`Tất cả \\(${nAll}\\)`, 'i').test(txt($('.hh-chips'))), `Tất cả: vẫn theo khoảng ngày, số đếm khớp danh sách (${txt($('.hh-chips'))} / ${nAll})`);
      all('.hh-chips a').find((a) => /Còn hàng lệch/.test(txt(a))).click(); await sleep(400); await wait('#hh-list'); await sleep(1500);
      check(hasCu() && all('#hh-list .hh-card').length === nL && /mọi ngày/i.test(txt($('#hh-lech-note'))), `Còn hàng lệch: có lần nhận cũ, số đếm khớp danh sách (${nL} / ${all('#hh-list .hh-card').length})`);
      check(noOverflow(), 'Còn hàng lệch không tràn ngang');
      await go('#/hang-hoa/cu?cn=2&nhanh=hom_nay&loai=giao&xem=lech', '#hh-list'); check(!hasCu(), 'Còn hàng lệch lọc đúng cơ sở');
      await go('#/hang-hoa?id=' + cu.id, '#hh-lech'); check(/Dứa cũ/.test(txt($('#hh-lech'))), 'Mở được lần nhận cũ hơn 3 tháng');
      await go('#/hang-hoa/doi-soat?xem=' + cu.id, '#gh-ds .page-head'); check(/PXCU/.test(txt($('#gh-ds .page-head'))), 'Xem đối soát theo ảnh của lần nhận cũ hơn 3 tháng');
      await go('#/hang-hoa/cu?cn=1&tab=bc&nhanh=hom_nay&loai=giao', '.hh-rows'); check(!/PXCU/.test(txt($('.hh-wrap'))), 'Tổng báo cáo không đổi');
      // anh Tiến 01/12 "làm": phiếu con hàng thừa ghép hoá đơn mà lệch số → món lệch phải hiện ở lần nhận gốc + Còn hàng lệch + trang một lần nhận
      Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
      const pT = await mkP('PXT', 'Vải thử', 'VA', 5, 7, true); for (const l of DATA.delivery_lines.filter((x) => x.invoice_id === pT)) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
      await duAnh(pT); await rpc('app_gh_recon_done', { p_id: pT }); const kT = DATA.delivery_invoices.find((x) => x.split_from === pT);
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT2', ship_at: day + ' 10:00', total: 120000, merge_id: kT.id, lines: [{ code: 'VA', name: 'Vải thử', unit: 'Kg', qty: 3, price: 40000, amount: 120000 }] } });
      for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
      const fT = DATA.delivery_followups.find((f) => f.invoice_id === kT.id && f.status === 'cho'); check(fT?.kind === 'bu' && Number(fT.qty) === 1, 'Dựng: thừa 2, hoá đơn ghép ghi 3 → kho nợ 1 trên phiếu con');
      await go('#/hang-hoa/cu?cn=1&nhanh=7_ngay&loai=giao&xem=lech', '#hh-list');
      check(!!cd('PXT') && /Vải thử 1 Kg — kho chưa giao bù/.test(txt(cd('PXT'))) && !cd('PXT2'), `Còn hàng lệch: món lệch của phiếu con hiện ở lần nhận gốc (${txt(cd('PXT')).slice(0, 260)})`);
      check(/bước \d|còn hàng lệch/i.test(txt(cd('PXT').querySelector('.hh-h .pill'))) && !cd('PXT').querySelector('.hh-h .pill.ok'), `Lần nhận gốc không được ghi Xong (${txt(cd('PXT').querySelector('.hh-h .pill'))})`);
      await go('#/hang-hoa?id=' + pT, '#hh-lech'); check(/Vải thử 1 Kg — kho chưa giao bù/.test(txt($('#hh-lech'))) && all('#hh-head a.btn').some((a) => /Nhận hàng giao bù/i.test(txt(a))), `Trang một lần nhận: có món lệch của phiếu con + nút Nhận hàng giao bù (${txt($('#hh-lech')).slice(0, 200)})`);
      if (me.perms.doi_soat) {
        DATA.delivery_bu_items.push({ id: 9911, followup_id: fT.id, invoice_id: kT.id, branch_id: 1, qty: 1, received_at: day + ' 08:00:00', checked_at: null });
        await go('#/hang-hoa/cu?cn=1&nhanh=7_ngay&loai=giao&xem=toi', '#hh-list');
        const b = [...(cd('PXT')?.querySelectorAll('.hh-act a') || [])].find((a) => /XÁC NHẬN GIAO BÙ/i.test(txt(a)));
        check(b?.getAttribute('href') === '#/hang-hoa/doi-soat?xem=' + kT.id, `Giao bù của phiếu con: nút xác nhận mở đúng phiếu con (${b?.getAttribute('href')})`);
        await go('#/hang-hoa?id=' + pT, '#hh-head'); check(all('#hh-head a.btn').some((a) => /Xác nhận hàng giao bù/i.test(txt(a)) && a.getAttribute('href').endsWith('xem=' + kT.id)), 'Trang một lần nhận: nút xác nhận giao bù mở đúng phiếu con');
      }
      // điện thoại: khung lọc gọn
      await go('#/hang-hoa/cu?cn=all', '#hh-list');
      if (window.innerWidth <= 400) {
        const box = $('#hh-locq'); const rowsOf = (sel) => new Set(all(sel).map((a) => Math.round(a.getBoundingClientRect().top / 8))).size;
        const tran = all('#hh-locq a, .hh-tabs a').filter((a) => { const g = document.createRange(); g.selectNodeContents(a); const t = [...g.getClientRects()].filter((x) => x.width); const b0 = a.getBoundingClientRect(); const bd = a.querySelector('.badge'); return !bd && t.some((x) => x.right > b0.right - 1 || x.left < b0.left + 1); });
        check(!tran.length, `Điện thoại: chữ nằm gọn trong nút (${tran.map(txt).join(', ')})`);
        check(box.offsetHeight <= 230, `Điện thoại: khung lọc gọn (cao ${box.offsetHeight}px)`);
        check(rowsOf('.hh-tabs a') === 1 && rowsOf('.hh-wrap .branch-tabs a') === 1, `Điện thoại: thẻ trang và cơ sở mỗi loại một dòng (${rowsOf('.hh-tabs a')}, ${rowsOf('.hh-wrap .branch-tabs a')})`);
      }
      // 08/12 (anh Tiến): chỉ lọc Tháng + Cơ sở, ngày mới nhất trước
      { const sel = $('#hh-thang'); check(!!sel && !!sel.offsetParent && !$('[data-loc]') && !$('#hh-loc-nut'), 'Bộ lọc chỉ còn ô Tháng + nút cơ sở');
        const m = sel.value; const prev = [...sel.options].map((o) => o.value).find((v) => v < m);
        const ds = all('.hh-day:not(.hh-wait)').map((x) => (txt(x).match(/(\d\d)\/(\d\d)\/(\d{4})/) || []).slice(1).reverse().join('-')).filter(Boolean);
        check(ds.every((x, k) => !k || ds[k - 1] >= x), `Ngày mới nhất trước (${ds.join(' ')})`);
        sel.value = prev; sel.dispatchEvent(new Event('change')); await sleep(900); await wait('#hh-list'); await sleep(900);
        check(location.hash.includes('thang=' + prev) && $('#hh-thang').value === prev, `Chọn tháng: mở đúng tháng (${location.hash})`);
        check(/thang=/.test($('#hh-locq .branch-tabs a').getAttribute('href') || ''), 'Đổi cơ sở giữ tháng đang chọn'); }
      check(noOverflow(), 'Khung lọc gọn không tràn ngang');
    } else {
      await go('#/lich', '.main'); await sleep(800);
      const bn = $('.gh-banner'); check(!bn || bn.getAttribute('href') === '#/hang-hoa', `Thẻ nhắc có hàng tới → trang mới (${bn ? bn.getAttribute('href') : 'chưa hiện'})`);
      const r2 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((x) => x.doc_no === 'PXH2');
      await go('#/hang-hoa/nhan?nhan=' + r2.id, '#gh-recv .page-head a'); check($('#gh-recv .page-head a').getAttribute('href') === '#/hang-hoa?cn=1', `Màn nhận hàng: quay lại → trang mới (${$('#gh-recv .page-head a').getAttribute('href')})`);
      location.hash = '#/hang-hoa/nhan?cn=1'; await sleep(600); await wait('#hh-list'); await sleep(900); check(location.hash === '#/hang-hoa?cn=1' && !!$('#hh-loc'), `Nhân viên mở đường dẫn cũ → trang mới (${location.hash})`);
      await go('#/hang-hoa?cn=1', '#hh-list');
      const pg = txt($('.hh-wrap'));
      const c2 = all('.hh-card').find((c) => /PXH2/.test(txt(c)));
      check(c2 && /NHẬN HÀNG/i.test(txt(c2)), 'Nhân viên thấy PXH2 đang chuyển + nút Nhận hàng');
      check(/Kho còn nợ 1 món/i.test(txt($('#hh-owed'))) && /Cam thử/i.test(txt($('#hh-owed'))), 'Nhân viên thấy Kho còn nợ (Cam thử)');
      check(!/Đơn giá|Tổng hoá đơn|≈/.test(pg) && !$('.hh-tabs'), 'Nhân viên không thấy giá, không có thẻ Tổng báo cáo');
      check(noOverflow(), 'Trang nhân viên không tràn ngang');
      check(!$('.gh-nohd') && /báo quản lý tạo phiếu giao/.test(txt($('#hh-nv-khd'))), 'Tệp 271: nhân viên không còn nút tự gõ món, có dòng nhắc báo quản lý tạo phiếu giao');
      // bộ lọc của trang nhân viên (anh Tiến 30/11): tình trạng · hoá đơn · ngày · tìm — dựng thêm 1 chuyến của hôm qua + 1 lần nhận không hoá đơn
      const dm = (x) => x.split('-').reverse().join('/');
      const y = new Date(Date.now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10);
      Object.assign(me.perms, { ke_toan: true, doi_soat: true });
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXH3', ship_at: y + ' 08:00', total: 50000, lines: [{ code: 'H5', name: 'Sữa đặc thử', unit: 'Hộp', qty: 2, price: 25000, amount: 50000 }] } });
      for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
      await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ code: 'H6', name: 'Chanh thử', unit: 'Kg', qty: 3 }], p_note: null });
      // tệp 230: lần nhận hôm qua chưa đối soát (chỉ xem) + PXH1 đã đối soát
      const oId = await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ code: 'H7', name: 'Ổi thử', unit: 'Kg', qty: 6 }], p_note: null });
      const { DATA } = await import('../test/data.js');
      Object.assign(DATA.delivery_invoices.find((i) => i.id === oId), { received_at: y + ' 20:00:00', received_date: y, work_date: y });
      const cards = () => all('#hh-list .hh-card').filter((c) => c.offsetParent !== null).map((c) => /PXH2/.test(txt(c)) ? '2' : /PXH3/.test(txt(c)) ? '3' : /PXH1/.test(txt(c)) ? '1' : c.dataset.ngay === y ? 'O' : /Chưa có hoá đơn/.test(txt(c)) ? 'K' : '').filter(Boolean).sort().join('');
      const dayHeads = () => all('#hh-list .hh-day').filter((c) => c.offsetParent !== null).map(txt).join('|');
      const pickS = async (k, v) => { const e = $(k); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); };
      const tinh = async (v) => { $(`#hh-loc [data-tt="${v}"]`).click(); await sleep(300); };
      await go('#/hang-hoa?cn=1', '#hh-loc');
      check(cards() === '123KO', `Chưa lọc: đủ 5 lần nhận (${cards()})`);
      check(/PXH[23]/.test(txt($('#hh-list .hh-card'))) && /Chưa nhận/i.test(txt($('#hh-list .hh-day'))), `Hàng chưa nhận đứng trên cùng (${dayHeads()})`);
      check(/Tất cả \(5\)/i.test(txt($('#hh-loc'))) && /Chưa nhận \(2\)/i.test(txt($('#hh-loc'))) && /Đã nhận \(2\)/i.test(txt($('#hh-loc'))) && /Quản lý đã soát \(1\)/i.test(txt($('#hh-loc'))) && !/đối soát/i.test(txt($('#hh-loc'))), `Nút lọc có số đếm (${txt($('#hh-loc')).slice(0, 80)})`);
      await tinh('cho'); check(cards() === '23', `Lọc Chưa nhận (${cards()})`);
      await tinh('nhan'); check(cards() === 'KO', `Lọc Đã nhận: cả hôm nay và hôm qua chưa đối soát (${cards()})`);
      const cO = all('#hh-list .hh-card').find((c) => c.dataset.tt === 'nhan' && c.dataset.ngay === y);
      check(/còn sửa được tới khi quản lý soát/i.test(txt(cO)) && !/đối soát/i.test(txt(cO)) && /[?&]nhan=/.test(cO.querySelector('a.btn')?.getAttribute('href') || ''), 'Nhận hôm qua, quản lý chưa soát: vẫn sửa được (tệp 318 — thay luật "chỉ sửa trong ngày nhận")');
      await tinh('ds'); check(cards() === '1', `Lọc Đã đối soát (${cards()})`);
      const c1 = all('#hh-list .hh-card').find((c) => /PXH1/.test(txt(c))); c1.querySelector('summary').click(); await sleep(300); const t1 = txt(c1);
      check(/Cam thử.*Hoá đơn 5.*nhận 3.*Số chốt 3.*Thiếu 2/i.test(t1) && /Trà thử.*Thừa 1/i.test(t1) && /Quản lý đã soát/i.test(txt(c1.querySelector('.hh-h .pill'))) && !/đối soát|Quản lý chốt/i.test(t1), `Đã đối soát: từng món có số + thiếu / thừa (${t1.slice(0, 320)})`);
      check(!c1.querySelector('a.btn') && !/30\.000|180\.000|610\.000|đơn giá/i.test(t1), 'Đã đối soát: chỉ xem, không có giá');
      check(noOverflow(), 'Mở từng món không tràn ngang');
      await tinh(''); await pickS('#hh-loc-hd', 'co'); check(cards() === '123', `Lọc Có hoá đơn (${cards()})`);
      await pickS('#hh-loc-hd', 'khong'); check(cards() === 'KO', `Lọc Không hoá đơn (${cards()})`);
      await pickS('#hh-loc-hd', ''); await pickS('#hh-loc-ngay', y); check(cards() === '3O' && dayHeads().includes(dm(y)) && !dayHeads().includes(dm(day)), `Lọc ngày hôm qua: PXH3 và lần nhận hôm qua, ẩn tiêu đề ngày khác (${cards()} · ${dayHeads()})`);
      await pickS('#hh-loc-ngay', ''); const tim = $('#hh-loc-tim'); tim.value = 'sua dac'; tim.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
      check(cards() === '3', `Tìm tên món không dấu "sua dac" (${cards()})`);
      tim.value = 'pxh2'; tim.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300); check(cards() === '2', `Tìm số phiếu "pxh2" (${cards()})`);
      tim.value = 'khongco'; tim.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
      check(cards() === '' && /Không có lần nhận nào khớp bộ lọc/.test(txt($('#hh-loc-0'))) && !!$('#hh-owed'), 'Không khớp → có dòng báo, khung Kho còn nợ vẫn hiện');
      $('#hh-loc-xoa').click(); await sleep(300); check(cards() === '123KO' && tim.value === '', `Bỏ lọc → về đủ (${cards()})`);
      // quay lại từ màn nhận hàng → bộ lọc giữ nguyên
      await tinh('cho'); await go('#/hang-hoa?cn=1', '#hh-loc'); check(cards() === '23' && $('#hh-loc [data-tt="cho"]').classList.contains('on'), `Mở lại trang cùng cơ sở: giữ lọc Chưa nhận (${cards()})`);
      check(noOverflow(), 'Bộ lọc nhân viên không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'hh1', title: seen.join(' · '), errs: fails });
};
