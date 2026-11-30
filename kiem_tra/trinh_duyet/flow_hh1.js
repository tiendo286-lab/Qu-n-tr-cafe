// Hàng hoá một trang — đợt 1 (anh Tiến duyệt mẫu 30/11/2026). confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  Dựng: PXH1 (cơ sở 1) có hoá đơn, nhận thiếu Cam 2, thừa Trà 1 → quản lý xác nhận xong (thiếu → chờ giao bù, thừa → phiếu con tệp 211);
//        PXH2 đang chuyển (chưa nhận).
//  role=chu / ql / kt: menu Hàng hoá còn 1 mục; thẻ Nhận hàng xếp theo ngày, hàng lệch gộp trong lần nhận gốc (phiếu con không thành thẻ riêng),
//        thanh 4 bước; lọc Còn hàng lệch; trang một lần nhận: Hoá đơn kho có đơn giá + tổng, hàng lệch, lịch sử; thẻ Tổng báo cáo; không tràn ngang.
//  role=nv: trang nhân viên — hàng đang tới + kho còn nợ, nút Nhận hàng; không có giá, không có Tổng báo cáo.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const boss = !!(me.perms.doi_soat || me.perms.ke_toan);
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
    await rpc('app_gh_recon_done', { p_id: d1.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // ---- menu
    const items = all('a.item').filter((a) => /hàng hoá|nhận hàng/i.test(txt(a)));
    check(!!$('a[href="#/hang-hoa"]') && !$('a.item[href^="#/hang-hoa/"]') && !$('.sidebar a[href^="#/hang-hoa/giao-bu"], .sidebar a[href^="#/hang-hoa/nhan"]'), `Menu / chân trang chỉ còn lối vào #/hang-hoa (${items.map((a) => a.getAttribute('href')).join(', ')})`);

    if (boss) {
      await go('#/hang-hoa?cn=1&nhanh=thang_nay&loai=giao', '#hh-list');
      check(/Nhận hàng/i.test(txt($('.hh-tabs'))) && /Tổng báo cáo/i.test(txt($('.hh-tabs'))), 'Có 2 thẻ Nhận hàng · Tổng báo cáo');
      check(all('.hh-day').some((x) => /Ngày \d\d\/\d\d\/\d{4}/.test(txt(x))), 'Danh sách có tiêu đề theo ngày');
      const c1 = all('.hh-card').filter((c) => /PXH1/.test(txt(c)));
      check(c1.length === 1, `PXH1 chỉ một thẻ (${c1.length})`);
      const t1 = txt(c1[0]);
      check(/Hàng lệch của lần nhận này/i.test(t1) && /Thiếu Cam thử 2 Kg — kho chưa giao bù/i.test(t1) && /Thừa Trà thử 1 Kg — chờ hoá đơn kho xuất thêm/i.test(t1), `Thẻ PXH1 gộp thiếu + thừa (${t1.slice(0, 300)})`);
      check(/① Hoá đơn kho/.test(t1) && /④ Kế toán đối soát/.test(t1), 'Thanh 4 bước cho lần nhận có hoá đơn');
      check(/≈ 60\.000/.test(t1) && /≈ 180\.000/.test(t1), `Món lệch ghi kèm giá trị ≈ 60.000đ (thiếu) và ≈ 180.000đ (thừa) (${(t1.match(/≈ [\d.]+/g) || []).join(', ')})`);
      check(!all('.hh-card').some((c) => /tách|Chưa có hoá đơn/.test(txt(c)) && /Trà thử/.test(txt(c)) && !/PXH1/.test(txt(c))), 'Phiếu con hàng thừa không thành thẻ riêng');
      const c2 = all('.hh-card').find((c) => /PXH2/.test(txt(c)));
      check(c2 && /Chờ nhân viên nhận/i.test(txt(c2)), 'PXH2 ở bước Chờ nhân viên nhận');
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
      all('.hh-card').find((c) => /PXH1/.test(txt(c))).click(); await wait('#hh-hd', 120); await sleep(1500);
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
        check(/Còn hàng lệch/i.test(txt($('#hh-head'))), 'Còn món thiếu / thừa → trạng thái Còn hàng lệch');
        $('#gh-his summary')?.click(); await sleep(1500);
        check(/Kế toán đối soát xong/.test(txt($('#gh-his'))) && /Kế toán khớp ảnh Cam thử/.test(txt($('#gh-his'))), 'Lịch sử có dòng kế toán khớp ảnh + đối soát xong');
      } else check(!$('#hh-kt'), 'Không có quyền Kế toán → không có khối Kế toán đối soát');
      // Tổng báo cáo
      await go('#/hang-hoa?cn=1&tab=bc&nhanh=thang_nay&loai=giao', '.hh-rows');
      const bc = txt($('.hh-wrap'));
      check(/Tình hình nhận hàng/i.test(bc) && /Chờ nhân viên nhận\s*1\b/.test(bc) && new RegExp('Có hoá đơn: chờ kế toán đối soát\\s*' + (me.perms.ke_toan ? 0 : 1) + '\\b').test(bc) && /Món thiếu, kho chưa giao bù\s*1\b/.test(bc) && /Món thừa, chờ hoá đơn kho\s*1\b/.test(bc), `Tổng báo cáo đếm đúng (${bc.slice(bc.search(/Tổng số lần/i), bc.search(/Tổng số lần/i) + 320)})`);
      check(noOverflow(), 'Tổng báo cáo không tràn ngang');
    } else {
      await go('#/hang-hoa?cn=1', '#hh-list');
      const pg = txt($('.hh-wrap'));
      const c2 = all('.hh-card').find((c) => /PXH2/.test(txt(c)));
      check(c2 && /NHẬN HÀNG/i.test(txt(c2)), 'Nhân viên thấy PXH2 đang chuyển + nút Nhận hàng');
      check(/Kho còn nợ 1 món/i.test(txt($('#hh-owed'))) && /Cam thử/i.test(txt($('#hh-owed'))), 'Nhân viên thấy Kho còn nợ (Cam thử)');
      check(!/Đơn giá|Tổng hoá đơn|≈/.test(pg) && !$('.hh-tabs'), 'Nhân viên không thấy giá, không có thẻ Tổng báo cáo');
      check(noOverflow(), 'Trang nhân viên không tràn ngang');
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
      check(/Tất cả \(5\)/i.test(txt($('#hh-loc'))) && /Chưa nhận \(2\)/i.test(txt($('#hh-loc'))) && /Đã nhận \(2\)/i.test(txt($('#hh-loc'))) && /Đã đối soát \(1\)/i.test(txt($('#hh-loc'))), `Nút lọc có số đếm (${txt($('#hh-loc')).slice(0, 80)})`);
      await tinh('cho'); check(cards() === '23', `Lọc Chưa nhận (${cards()})`);
      await tinh('nhan'); check(cards() === 'KO', `Lọc Đã nhận: cả hôm nay và hôm qua chưa đối soát (${cards()})`);
      const cO = all('#hh-list .hh-card').find((c) => c.dataset.tt === 'nhan' && c.dataset.ngay === y);
      check(/Chờ quản lý đối soát/i.test(txt(cO)) && !cO.querySelector('a.btn'), 'Nhận hôm qua: chỉ xem, không có nút sửa');
      cO.querySelector('summary').click(); await sleep(300); check(/Ổi thử/.test(txt(cO)) && /nhận 6 Kg/i.test(txt(cO)), `Nhận hôm qua: xem được từng món (${txt(cO).slice(0, 200)})`);
      await tinh('ds'); check(cards() === '1', `Lọc Đã đối soát (${cards()})`);
      const c1 = all('#hh-list .hh-card').find((c) => /PXH1/.test(txt(c))); c1.querySelector('summary').click(); await sleep(300); const t1 = txt(c1);
      check(/Cam thử.*Hoá đơn 5.*nhận 3.*Quản lý chốt 3.*Thiếu 2/i.test(t1) && /Trà thử.*Thừa 1/i.test(t1), `Đã đối soát: từng món có số + thiếu / thừa (${t1.slice(0, 320)})`);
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
