// Tệp 261: nhân viên gõ sai tên món ("cốt xả" thay vì NƯỚC CỐT SẢ). confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  role=chu / kt: (1) Phiếu xuất › Ghép phiếu xuất: món "ngoài phiếu" có ô chọn "Là … (gõ sai tên)", dòng nhắc; chọn → ghép xong món khớp, không còn món ngoài phiếu.
//                 (2) Trang một lần nhận đã tách hàng thừa: khung "Món gõ sai tên?" → chưa chọn thì báo; Gộp từng món → hết món thừa, phiếu hàng thừa bỏ; lịch sử có dòng gộp.
//                 (3) Kế toán đã đối soát xong: nút Gộp khoá + nhắc Mở lại.
//  role=nv: không có khung "Món gõ sai tên?", gọi thẳng hàm bị chặn. role=ql (tệp 272, anh Tiến 03/12): quản lý quán mình có khung và gộp được.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push(l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const hien = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  try {
    globalThis.__KHD_CU = true;   // tệp 271: dựng lần nhận không hoá đơn kiểu cũ (dữ liệu cũ trên máy chủ vẫn còn) — giao diện nay bắt tạo phiếu giao trước
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { xlsx } = await import('../js/excel.js'); const X = await xlsx();
    const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const kt = !!me.perms.ke_toan;
    { const { DATA: T0 } = await import('../test/data.js'); T0.employee_branches = T0.employee_branches || []; if (me.employee_id && !T0.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) T0.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); }   // quản lý quán của cơ sở 1
    const P0 = { ...me.perms }; const full = () => Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); const back = () => { for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); };
    const LINES = [{ code: 'C1', name: 'Cam thử', unit: 'Kg', qty: 3, price: 30000, amount: 90000 }, { code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 2, price: 30000, amount: 60000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 2, price: 20000, amount: 40000 }];
    const file = (doc) => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['PHIẾU XUẤT'], ['Số đơn', doc], ['Thời gian xuất', day.split('-').reverse().join('/') + ' 07:00'], ['Mã hàng', 'Tên hàng', 'Đơn vị tính', 'Số lượng', 'Đơn giá', 'Tổng'],
      ...LINES.map((l) => [l.code, l.name, l.unit, l.qty, l.price, l.amount]), ['Tổng', null, null, null, null, 190000]]), 'A'); return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], doc + '.xlsx'); };
    // lần nhận không hoá đơn: Cam 3 Kg, "cốt xả" 2 hộp, "sữa tươi" 2 hộp (có ảnh + hoá đơn giao)
    const nhan = async () => { const id = await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ name: 'Cam thử', unit: 'Kg', qty: 3 }, { name: 'cốt xả', unit: 'hộp', qty: 2 }, { name: 'sữa tươi', unit: 'hộp', qty: 2 }], p_note: null });
      const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.id === id);
      await rpc('app_gh_photo_add', { p_id: id, p_path: 'gh' + id + '/a.jpg', p_lines: d.lines.map((l) => l.id) }); await rpc('app_gh_deliv', { p_id: id, p_path: 'gh' + id + '/hd.jpg', p_note: null }); return id; };
    const ls = (id) => T.delivery_lines.filter((l) => l.invoice_id === id);
    const soat = async (id) => { for (const l of ls(id)) if (!l.checked_at) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null }); await rpc('app_gh_recon_done', { p_id: id }); };

    if (!kt) {
      full(); const r = await nhan(); await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT261N', ship_at: day + ' 07:00', total: 190000, lines: LINES, merge_id: r } }); await soat(r); back();
      await go('#/hang-hoa?id=' + r, '#hh-head');
      const a = ls(r).find((l) => l.name === 'cốt xả'); const b = ls(r).find((l) => l.name === 'NƯỚC CỐT SẢ');
      if (me.perms.doi_soat) {   // tệp 272: quản lý quán (quán mình) gộp được
        check(!!$('#hh-ten'), 'Quản lý quán: có khung "Món gõ sai tên?" (tệp 272)');
        let ok = true; try { await rpc('app_gh_ghep_ten', { p_line: a.id, p_target: b.id }); } catch (e) { ok = false; }
        check(ok && !ls(r).some((l) => l.name === 'cốt xả'), 'Quản lý quán gộp "cốt xả" vào NƯỚC CỐT SẢ được');
      } else {
        check(!$('#hh-ten') && !!$('#root .page-head'), 'Nhân viên: không có khung "Món gõ sai tên?"');
        let chan = false; try { await rpc('app_gh_ghep_ten', { p_line: a.id, p_target: b.id }); } catch (e) { chan = true; }
        check(chan, 'Gọi thẳng hàm gộp tên: bị chặn');
      }
      check(ngang(), 'Trang lần nhận không tràn ngang');
    } else {
      // ---- (1) ghép phiếu xuất: chọn món đúng ngay lúc ghép
      full(); const r1 = await nhan(); back();
      const orig = HTMLInputElement.prototype.click; let picked = null;
      HTMLInputElement.prototype.click = function () { if (this.type === 'file' && picked) { const dt = new DataTransfer(); dt.items.add(picked); this.files = dt.files; this.dispatchEvent(new Event('change')); return; } return orig.call(this); };
      await go('#/hang-hoa/phieu-xuat?cn=1', '.page-head'); await sleep(600);
      const row = all('.px-nrow').find((x) => x.dataset.id === String(r1));
      check(!!row?.querySelector('.px-merge'), 'Phiếu xuất: lần nhận chờ ghép có nút Ghép phiếu xuất');
      picked = file('PXT261A'); row?.querySelector('.px-merge')?.click(); await wait('.px-dlg .px-pair', 60); await sleep(300);
      const sels = all('.px-dlg .px-pair');
      check(sels.length === 2, `Hộp ghép: 2 món "ngoài phiếu" có ô chọn món đúng (${sels.length})`);
      check(hien($('.px-pair-note')) && /gõ sai tên/i.test(txt($('.px-pair-note'))), 'Hộp ghép: có dòng nhắc chọn món đúng khi gõ sai tên');
      check(sels[0] && [...sels[0].options].some((o) => /NƯỚC CỐT SẢ/.test(o.textContent)) && /hàng thừa/i.test(sels[0].options[0].textContent), 'Ô chọn: mặc định "Không có trên phiếu (hàng thừa)", có NƯỚC CỐT SẢ');
      const dlgBox = $('.px-dlg'); check(!!dlgBox && dlgBox.scrollWidth <= dlgBox.clientWidth + 1 && ngang(), 'Hộp ghép không tràn ngang');
      const pick = (s, re) => { const o = [...s.options].find((x) => re.test(x.textContent)); s.value = o ? o.value : ''; };
      const sOf = (re) => sels.find((s) => re.test(txt(s.closest('tr'))));
      pick(sOf(/cốt xả/), /NƯỚC CỐT SẢ/); pick(sOf(/sữa tươi/), /SỮA TƯƠI/);
      $('form.px-dlg').requestSubmit(); await sleep(2000);
      HTMLInputElement.prototype.click = orig;
      const p1 = (window.__PAIRS || []).slice(-1)[0] || [];
      check(p1.length === 2 && p1.some((x) => x.name === 'NƯỚC CỐT SẢ' && x.code === 'S1' && x.unit === 'Chai'), `Gửi máy chủ 2 cặp tên đúng (${JSON.stringify(p1)})`);
      const L1 = ls(r1);
      check(L1.length === 3 && L1.every((l) => l.qty_invoice != null), `Ghép xong: 3 món đều khớp phiếu, không còn món ngoài phiếu (${L1.map((l) => l.name + ' ' + l.qty_invoice + '/' + l.qty_received).join(', ')})`);
      // ---- (2) phát hiện muộn: đã tách hàng thừa → gộp ở trang lần nhận
      full(); const r2 = await nhan(); await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT261B', ship_at: day + ' 07:00', total: 190000, lines: LINES, merge_id: r2 } }); await soat(r2); back();
      const kid0 = T.delivery_invoices.find((i) => i.split_from === r2);
      check(!!kid0 && ls(kid0.id).length === 2, 'Dựng: ghép không chọn → tách phiếu hàng thừa 2 món (như lỗi thật)');
      await go('#/hang-hoa?id=' + r2, '#hh-head'); await wait('#hh-ten', 30);
      check(hien($('#hh-ten')) && all('#hh-ten .hh-ten-r').length === 2, 'Trang lần nhận: khung "Món gõ sai tên?" có 2 món');
      check(/Thừa/i.test(txt($('#hh-lech'))), 'Trước khi gộp: khung hàng lệch còn Thừa');
      const btn1 = all('#hh-ten .hh-ten-r').find((x) => /cốt xả/.test(txt(x)))?.querySelector('.hh-ten-ok');
      btn1?.click(); await sleep(400);
      check(hien($('#hh-ten-err')) && /chọn/i.test(txt($('#hh-ten-err'))), 'Bấm Gộp khi chưa chọn: báo chọn món');
      const sel1 = all('#hh-ten .hh-ten-r').find((x) => /cốt xả/.test(txt(x)))?.querySelector('select');
      check(!!sel1 && [...sel1.options].some((o) => /NƯỚC CỐT SẢ/.test(o.textContent)) && ![...sel1.options].some((o) => /Cam thử/.test(o.textContent)), 'Ô chọn chỉ có món trên hoá đơn còn thiếu (không có Cam đã đủ)');
      pick(sel1, /NƯỚC CỐT SẢ/); btn1.click(); await sleep(1800); await wait('#hh-head', 30);
      check(all('#hh-ten .hh-ten-r').length === 1, 'Gộp xong món thứ nhất: khung còn 1 món');
      const sel2 = $('#hh-ten select'); pick(sel2, /SỮA TƯƠI/); $('#hh-ten .hh-ten-ok').click(); await sleep(1800); await wait('#hh-head', 30);
      check(!$('#hh-ten'), 'Gộp xong món thứ hai: khung "Món gõ sai tên?" biến mất');
      check(!T.delivery_invoices.some((i) => i.split_from === r2), 'Phiếu hàng thừa đã bỏ');
      check(!/Thừa/i.test(txt($('#hh-lech'))), 'Khung hàng lệch không còn Thừa');
      const L2 = ls(r2); check(L2.length === 3 && L2.every((l) => l.qty_invoice != null && Number(l.qty_received) === Number(l.qty_invoice)), 'Lần nhận: 3 món đều nhận đủ theo hoá đơn');
      const H = await rpc('app_gh_history', { p_id: r2 }); check(H.filter((e) => e.kind === 'ghep_ten').length === 2, 'Lịch sử phiếu: 2 dòng gộp tên');
      check(ngang(), 'Trang lần nhận không tràn ngang');
      // ---- (3) kế toán đã đối soát xong → khoá, nhắc Mở lại
      full(); const r3 = await nhan(); await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT261C', ship_at: day + ' 07:00', total: 190000, lines: LINES, merge_id: r3 } }); await soat(r3); back();
      Object.assign(T.delivery_invoices.find((i) => i.id === r3), { kt_at: day + ' 10:00:00', kt_by: me.account_id });
      await go('#/hang-hoa?id=' + r3, '#hh-head'); await wait('#hh-ten', 30);
      check(hien($('#hh-ten')) && all('#hh-ten .hh-ten-ok').every((b) => b.disabled) && /Mở lại/.test(txt($('#hh-ten'))), 'Kế toán đã xong: nút Gộp khoá, nhắc bấm Mở lại');
      check(ngang(), 'Trang lần nhận (đã xong) không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e && e.stack || e)); }
  out.push({ route: 'ten261', title: seen.join(' · '), errs: fails });
};
