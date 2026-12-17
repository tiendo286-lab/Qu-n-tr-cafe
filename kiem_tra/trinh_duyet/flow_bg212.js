// Tệp 212: kế toán "Bỏ ghép" phiếu xuất ghép nhầm · quản lý "Xoá phiếu nhận nhầm". confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  role=chu (đủ quyền): ghép nhầm → Phiếu xuất › Xem → Bỏ ghép (thiếu lý do bị chặn) → phiếu về Cần ghép, giữ món nhân viên nhận; lịch sử có lý do.
//                        Phiếu nhận nhầm → trang phiếu ở Đối soát → Xoá phiếu nhận nhầm (thiếu lý do bị chặn) → phiếu mất.
//  role=nv: không có nút xoá, gọi thẳng hàm bị chặn.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const hien = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;   // thấy trên màn hình (không chỉ đọc dấu hidden)
  try {
    globalThis.__KHD_CU = true;   // tệp 271: dựng lần nhận không hoá đơn kiểu cũ (dữ liệu cũ trên máy chủ vẫn còn) — giao diện nay bắt tạo phiếu giao trước
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const boss = !!me.perms.doi_soat;
    // phiếu nhận chưa có phiếu xuất (nhân viên ghi 2 món, có ảnh)
    const mk = async (name) => { const id = await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ name, unit: 'Bao', qty: 3 }, { name: name + ' B', unit: 'Cây', qty: 2 }], p_note: null });
      const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.id === id);
      await rpc('app_gh_photo_add', { p_id: id, p_path: 'gh' + id + '/a.jpg', p_lines: d.lines.map((l) => l.id) }); return id; };
    const r2 = await mk('Nhầm thử');
    if (!boss) {
      await go('#/hang-hoa/doi-soat?xem=' + r2, '#gh-ds .page-head');
      check(!$('#gh-rdel'), 'Nhân viên: không có nút Xoá phiếu nhận nhầm');
      let blocked = false; try { await rpc('app_gh_receipt_delete', { p_id: r2, p_reason: 'thử' }); } catch (e) { blocked = true; }
      check(blocked, 'Nhân viên gọi thẳng hàm xoá: bị chặn');
      blocked = false; try { await rpc('app_gh_unmatch', { p_id: r2, p_reason: 'thử' }); } catch (e) { blocked = true; }
      check(blocked, 'Nhân viên gọi thẳng hàm bỏ ghép: bị chặn');
    } else {
      me.perms.ke_toan = true;
      const r1 = await mk('Đá thử');
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXNHAM', ship_at: day + ' 09:00', total: 80000, merge_id: r1, lines: [{ code: 'N1', name: 'Đá thử', unit: 'Bao', qty: 3, price: 10000, amount: 30000 }, { code: 'N2', name: 'Trà thử', unit: 'Gói', qty: 5, price: 10000, amount: 50000 }] } });
      // ---- 30/11: phiếu CHƯA ghép không có khung Bỏ ghép (kế toán từng bấm 10 lần, máy chủ từ chối hết)
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCHUA', ship_at: day + ' 09:30', total: 10000, lines: [{ code: 'N9', name: 'Cam thử', unit: 'Kg', qty: 1, price: 10000, amount: 10000 }] } });
      await go('#/hang-hoa/phieu-xuat?cn=1', '.page-head'); await sleep(600);
      all('[data-id]').find((x) => /PXCHUA/.test(txt(x)))?.querySelector('.px-view')?.click(); await wait('.px-dlg', 40); await sleep(300);
      check(!!$('.px-dlg') && !$('#px-unmatch') && !hien($('#px-unmatch-f')), 'Phiếu chưa ghép: không có nút, không có khung Bỏ ghép');
      $('.px-dlg [data-x]')?.click(); await sleep(300);
      // ---- kế toán bỏ ghép
      await go('#/hang-hoa/phieu-xuat?cn=1', '.page-head'); await sleep(600);
      const card = all('[data-id]').find((x) => /PXNHAM/.test(txt(x)));
      check(!!card, 'Phiếu xuất: thấy phiếu PXNHAM đã ghép');
      card?.querySelector('.px-view')?.click(); await wait('#px-unmatch', 40); await sleep(300);
      check(!!$('#px-unmatch'), 'Hộp Xem phiếu: kế toán có nút "Bỏ ghép…"');
      check(!hien($('#px-unmatch-f')), 'Phiếu đã ghép: khung Bỏ ghép chưa hiện khi chưa bấm nút');
      $('#px-unmatch').click(); await sleep(200);
      check(hien($('#px-unmatch-f')), 'Bấm "Bỏ ghép…" → khung hiện');
      $('#px-unmatch-x').click(); await sleep(200); check(!hien($('#px-unmatch-f')), 'Bấm Thôi → khung ẩn');
      $('#px-unmatch').click(); await sleep(200);
      const f = $('#px-unmatch-f'); f.requestSubmit(); await sleep(400);
      check(/lý do/i.test(txt(f.querySelector('.px-err'))), 'Bỏ ghép không ghi lý do: bị chặn');
      f.rs.value = 'ghép nhầm phiếu của ĐK'; f.requestSubmit();
      check(f.querySelector('[type=submit]').disabled, 'Đang gửi: nút Bỏ ghép khoá (không bấm dồn được)'); await sleep(2200);
      const row = all('.px-nrow').find((x) => x.dataset.id === String(r1));
      check(!!row && /2 món/.test(txt(row)), 'Bỏ ghép xong: lần nhận quay về "Cần ghép phiếu xuất", còn đúng 2 món nhân viên đã nhận');
      check(!all('[data-id]').some((x) => /PXNHAM/.test(txt(x))), 'Không còn phiếu PXNHAM trên trang');
      const H = await rpc('app_gh_history', { p_id: r1 });
      check(H.filter((e) => e.kind === 'bo_ghep').length === 1 && H.find((e) => e.kind === 'bo_ghep').data.reason === 'ghép nhầm phiếu của ĐK', 'Lịch sử: đúng một dòng bỏ ghép, có lý do');
      check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Phiếu xuất không tràn ngang');
      // ---- quản lý xoá phiếu nhận nhầm
      delete me.perms.ke_toan;
      await go('#/hang-hoa/doi-soat?ds=' + r2, '#gh-ds .page-head');
      check(!!$('#gh-rdel'), 'Trang phiếu nhận chưa có phiếu xuất: quản lý có nút "Xoá phiếu nhận nhầm…"');
      $('#gh-rdel').click(); await sleep(300);
      const fm = all('dialog[open] form').pop(); check(/không khôi phục được/i.test(txt(fm)), 'Hộp xoá ghi rõ "không khôi phục được"');
      fm.requestSubmit(); await sleep(400);
      check(/lý do/i.test(txt(fm.querySelector('.gh-err'))), 'Xoá không ghi lý do: bị chặn');
      fm.rs.value = 'nhân viên bấm nhầm'; fm.requestSubmit(); await sleep(2200); await wait('#ivt-page', 60);
      const still = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).some((r) => r.id === r2);
      check(!still && /^#\/hang-hoa(\?|$)/.test(location.hash) && !!$('#ivt-page'), 'Xoá xong: phiếu mất, quay về trang Hàng hoá (18/12: theo phiếu IVT)');
      // phiếu có phiếu xuất: không có nút xoá
      me.perms.ke_toan = true;
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXCO', ship_at: day + ' 10:00', total: 0, lines: [{ code: 'C1', name: 'Có phiếu', unit: 'Hộp', qty: 1, price: 0, amount: 0 }] } });
      const dc = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXCO');
      await rpc('app_gh_deliv', { p_id: dc.id, p_path: null, p_note: 'quên' }); await rpc('app_gh_receive', { p_id: dc.id, p_lines: [{ id: dc.lines[0].id, qty: 1 }], p_note: null });
      await go('#/hang-hoa/doi-soat?ds=' + dc.id, '#gh-ds .page-head');
      check(!$('#gh-rdel'), 'Phiếu có phiếu xuất: không có nút xoá cho quản lý');
      check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Trang phiếu không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'bg212', title: seen.join(' · '), errs: fails });
};
