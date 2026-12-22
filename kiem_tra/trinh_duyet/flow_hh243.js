// Hàng hoá phần 7 (tệp 243, anh Tiến chốt 01/12/2026). confirm=1, role = chu | ql | qlt | kt | nv, máy tính + --phone.
//  Đọc Excel (số lượng chữ / âm, ngày 11/30/2026, tổng lẻ) · nhân viên đổi số → "5 → 2, soát lại" · hai người cùng gửi → báo tải lại ·
//  tháng chưa hết không có nút Chốt · huỷ / sửa lần trả kho, bản cũ gạch ngang · chặn xoá phiếu có hàng thừa đã tính bù, Chủ gỡ phần bù "ma" ·
//  tệp gốc: nhân viên không nhận · lần nhận cũ còn chờ kế toán mở được · link "đã nhận bù" không bật hộp.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
  const hien = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  const loi = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { xlsx } = await import('../js/excel.js'); const N = await import('../js/nhap_hang.js'); const X = await xlsx();
    const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const ql = !!me.perms.doi_soat; const kt = !!me.perms.ke_toan; const chu = me.role === 'chu'; const nv = !ql && !kt;
    await (async () => { if (me.role !== 'ql' || !me.employee_id) return; const { DATA: E } = await import('../test/data.js'); E.employee_branches ||= [];   // tệp 330: quản lý chỉ làm ở quán được giao — bài dựng phiếu ở LHP nên gán quản lý thử cho LHP
      if (!E.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) E.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); })();
    const P0 = { ...me.perms }; const full = () => Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); const back = () => { for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); };

    // ---- đọc Excel
    const file = (rows, ngay, tong) => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['PHIẾU XUẤT'], ['Số đơn', 'PX243'], ['Thời gian xuất', ngay], ['Mã hàng', 'Tên hàng', 'Đơn vị tính', 'Số lượng', 'Đơn giá', 'Tổng'], ...rows, ['Tổng', null, null, null, null, tong]]), 'A');
      return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], 'a.xlsx'); };
    const P = await N.parseXuatExcel(file([['C1', 'Cam', 'Kg', 0.5, 12345, 6172.5]], '30/11/2026 07:00', 6172.5));
    check(P.total === 6173 && P.ship_at === '2026-11-30 07:00' && P.lines[0].qty === 0.5, `Excel: tổng lẻ làm tròn, số lượng lẻ giữ nguyên (${P.total}, ${P.ship_at})`);
    check((await N.parseXuatExcel(file([['C1', 'Cam', 'Kg', 1, 1, 1]], '11/30/2026', 1))).ship_at === null, 'Excel: ngày 11/30/2026 không nhận');
    for (const [q, g] of [['abc', 'chữ'], [null, 'trống'], [-5, 'âm']]) check(/Cam/.test(await loi(N.parseXuatExcel(file([['C1', 'Cam', 'Kg', q, 1000, 5000]], '30/11/2026', 5000)))), `Excel: số lượng ${g} → báo dòng`);
    check(N.gopTrung([{ code: 'C1', name: 'Cam', unit: 'Kg', qty: 6 }, { code: 'c1', name: 'Cam', unit: 'kg', qty: 4 }, { name: 'Cam', unit: 'Thùng', qty: 1 }], ['qty']).map((x) => x.qty).join() === '10,1', 'Gộp dòng trùng cùng mã, cùng đơn vị');

    // ---- dựng: A thiếu 2, B thừa 2 tính bù cho A; Cc đã soát rồi nhân viên đổi số
    full();
    const mk = async (doc, q, got, ngay = day) => { await rpc('app_nh_create', { p: { branch_id: 1, doc_no: doc, ship_at: ngay + ' 08:00', total: 28000 * q, lines: [{ code: 'SD7', name: 'Sữa đặc thử', unit: 'Hộp', qty: q, price: 28000, amount: 28000 * q }] } });
      const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === doc); if (got == null) return d;
      await rpc('app_gh_photo_add', { p_id: d.id, p_path: 'gh' + d.id + '/a.jpg', p_lines: d.lines.map((l) => l.id) }); await rpc('app_gh_deliv', { p_id: d.id, p_path: 'gh' + d.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: d.id, p_lines: d.lines.map((l) => ({ id: l.id, qty: got })), p_note: 'x' });
      for (const l of d.lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null }); return d; };
    const C1 = await mk('PX7C', 5, 5); await rpc('app_gh_receive', { p_id: C1.id, p_lines: C1.lines.map((l) => ({ id: l.id, qty: 2 })), p_note: 'đếm lại' });
    const W = await mk('PX7W', 4, null);   // 18/12 (tệp 320): sửa muộn giữ lần nhận đầu
    const V = await mk('PX7V', 5, null); await rpc('app_kt_invoice_file_add', { p_invoice: V.id, p_path: 'hd' + V.id + '/x.xlsx', p_name: 'x.xlsx', p_mime: '', p_size: 1 }).catch(() => 0);
    (T.delivery_invoice_files = T.delivery_invoice_files || []).push({ id: 9901, invoice_id: V.id, path: 'hd' + V.id + '/x.xlsx', name: 'x.xlsx' });
    const A = await mk('PX7A', 12, 10); await rpc('app_gh_recon_done', { p_id: A.id });
    const F = (await rpc('app_gh_control', { p_branch: 1, p_month: day.slice(0, 7) })).open.find((f) => f.invoice_id === A.id);
    const B = await mk('PX7B', 1, 3); await rpc('app_gh_bu_link_set', { p_line: B.lines[0].id, p_followup: F.id, p_qty: 2 }); await rpc('app_gh_recon_done', { p_id: B.id });
    const old = await mk('PX7O', 1, 1, day); await rpc('app_gh_recon_done', { p_id: old.id });
    const oi = T.delivery_invoices.find((x) => x.id === old.id); Object.assign(oi, { work_date: '2026-01-05', received_date: '2026-01-05', received_at: '2026-01-05 09:00:00' });
    const m = await mk('PX7M', 1, 1, '2026-11-20');   // 08/12 (tệp 292): ngày trước 15/11 thành phiếu cũ — dùng tháng 11 đã hết await rpc('app_gh_recon_done', { p_id: m.id }); await rpc('app_gh_kt_check', { p_line: m.lines[0].id }); await rpc('app_gh_kt_done', { p_id: m.id });
    const nho = me.role; const loiXoa = chu ? await loi(rpc('app_nh_delete', { p_id: B.id })) : '';
    back();

    // ---- C22 tệp gốc
    const iv = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PX7V');
    check(iv && (nv ? iv.files.length === 0 : iv.files.length > 0), `Tệp gốc: ${nv ? 'nhân viên không nhận' : 'người có quyền vẫn nhận'}`);
    // ---- C28
    if (ql) {
      await go('#/hang-hoa/doi-soat?ds=' + C1.id, '#gh-ds .page-head');
      check(/5 → 2, soát lại/i.test(txt($('.ds-doi'))), `Món nhân viên đổi số: ${txt($('.ds-doi'))}`);
      check($('#gh-done')?.disabled && /Còn 1 món chưa đối soát/.test(txt($('.ds-sum'))), 'Chưa soát lại thì nút Xác nhận xong khoá');
      check(noOverflow(), 'Màn đối soát không tràn ngang');
      $('.gh-one')?.click(); await sleep(1200); check(!$('.ds-doi') && !$('#gh-done').disabled, 'Soát lại xong: hết nhãn, bấm Xác nhận được');
      await go('#/hang-hoa/doi-soat?xem=' + A.id, '#gh-ds .page-head'); await sleep(500);
      check(!$('.bu-un') && /mở lại đối soát phiếu hàng thừa/.test(txt($('#gh-bu'))), 'Phần bù từ hàng thừa: chỉ đường tới phiếu nguồn');
    }
    // ---- V3: mở màn nhận, người khác gửi trước
    if (me.perms.chot_ca) {
      full(); await rpc('app_gh_photo_add', { p_id: V.id, p_path: 'gh' + V.id + '/a.jpg', p_lines: V.lines.map((l) => l.id) }); await rpc('app_gh_deliv', { p_id: V.id, p_path: 'gh' + V.id + '/hd.jpg', p_note: null }); back();
      try { localStorage.setItem('nhd:' + V.id, JSON.stringify({ q: { [V.lines[0].id]: 5 }, n: {} })); } catch (_) { /* bỏ qua */ }
      await go('#/hang-hoa/nhan?nhan=' + V.id, '#gh-recv .gh-steps');
      const vi = T.delivery_invoices.find((x) => x.id === V.id); Object.assign(vi, { state: 'da_nhan', received_at: day + ' 07:15:00', received_date: day, received_by: me.account_id });
      $('#gh-send')?.click(); await sleep(1500);
      check(/Có người vừa sửa lúc 07:15 — tải lại trang rồi sửa tiếp/.test(txt(document.body)), 'Người khác gửi trước → báo tải lại, không đè số');
    }
    // ---- 18/12 (tệp 320, anh Tiến chọn "Giữ ngày nhận lần đầu"): sửa muộn giữ ngày / giờ / người nhận lần đầu; dấu báo tải lại = giờ sửa gần nhất
    if (me.perms.chot_ca) {
      full(); await rpc('app_gh_photo_add', { p_id: W.id, p_path: 'gh' + W.id + '/a.jpg', p_lines: W.lines.map((l) => l.id) }); await rpc('app_gh_deliv', { p_id: W.id, p_path: 'gh' + W.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: W.id, p_lines: W.lines.map((l) => ({ id: l.id, qty: 4 })), p_note: null }); back();
      const hq = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
      const wi = T.delivery_invoices.find((x) => x.id === W.id);
      Object.assign(wi, { received_by: 9999, received_date: hq, received_at: hq + ' 20:00:00', sua_at: day + ' 07:30:00', sua_by: 9999, sua_tu: hq + ' 20:00:00' });
      await go('#/hang-hoa/nhan?nhan=' + W.id, '#gh-recv .gh-steps');
      const coNut = !!$('#gh-send'); $('#gh-send')?.click(); await sleep(1500);
      check(coNut, 'Lần nhận đã có người sửa (quản lý chưa soát) vẫn có nút gửi lại');
      check(!/Có người vừa sửa/.test(txt(document.body)) && wi.sua_by === me.account_id && wi.sua_at !== day + ' 07:30:00', `Sửa lại lần nhận đã có người sửa trước: gửi được, không báo tải lại nhầm (${wi.sua_at}, ${txt($('.alert.err, .err'))})`);
      check(wi.received_by === 9999 && wi.received_date === hq && wi.received_at === hq + ' 20:00:00', `Sửa muộn giữ ngày / giờ / người nhận lần đầu (${wi.received_date} ${wi.received_at} ${wi.received_by})`);
      await go('#/hang-hoa/nhan?nhan=' + W.id, '#gh-recv .gh-steps');
      Object.assign(wi, { sua_at: day + ' 07:45:00', sua_by: 9999 });
      $('#gh-send')?.click(); await sleep(1500);
      check(/Có người vừa sửa lúc 07:45 — tải lại trang rồi sửa tiếp/.test(txt(document.body)), 'Người khác sửa sau khi mở trang → báo tải lại theo giờ sửa');
    }
    // ---- C24, C25
    if (!nv) {
      // 08/12/2026 (tệp 292, anh Tiến chốt): bỏ Chốt tháng hàng hoá — trả kho theo phiếu Chủ tích ở thẻ Thanh toán kho; huỷ lần trả ở Quỹ kho (bài flow_tt289, flow_ct242)
      // 18/12 (tệp 318 + 319): bỏ thẻ Thanh toán kho — đường cũ ?tab=chot mở trang Hàng hoá (trả kho ngay trên trang)
      await go('#/hang-hoa?tab=chot&thang=' + day.slice(0, 7), '#ivt-page');
      check(!!$('#ivt-page') && !$('.hh-tabs') && !$('#hh-lock') && !$('.hh-pay'), `Đường cũ Chốt tháng mở trang Hàng hoá, không còn nút Chốt / Thanh toán theo tháng (${location.hash})`);
      check(!!$('#tt-tra') === chu, 'Chỉ Chủ có nút Trả kho');
      // ---- V10
      if (kt) { await go('#/hang-hoa?id=' + old.id, '.hh-wrap'); await sleep(600); check(!/Không tìm thấy/.test(txt($('.hh-wrap'))) && !!$('#hh-kt-done'), 'Lần nhận cũ chờ kế toán mở được'); }
      // ---- ks-bu
      await go('#/hang-hoa/kiem-soat?cn=1', '.ks-row, .ks-empty'); await sleep(500);
      const a = $('a.ks-bu'); if (a) { a.click(); await sleep(1200); check(!$('dialog[open]'), 'Link "đã nhận bù" không bật hộp'); }
    }
    // ---- C26
    if (chu) {
      check(/giao bù cho phiếu PX7A/.test(loiXoa) && /Mở lại đối soát/.test(loiXoa), `Chặn xoá phiếu có hàng thừa đã tính bù (${loiXoa})`);
      T.__choXoa = true; await rpc('app_nh_delete', { p_id: B.id }).catch((e) => fails.push('✗ dựng ma ' + e.message)); T.__choXoa = false;
      await go('#/hang-hoa/doi-soat?xem=' + A.id, '#gh-ds .page-head'); await sleep(500);
      check(!!$('.bu-ma'), 'Phiếu nguồn đã xoá → Chủ có nút Gỡ phần bù'); check(noOverflow(), 'Khung giao bù không tràn ngang');
      $('.bu-ma')?.click(); await sleep(400); const fm = $('dialog[open] form'); fm.rs.value = 'phiếu đã xoá'; fm.requestSubmit(); await sleep(1500);
      check(!$('.bu-ma') && /chưa giao bù/i.test(txt($('#gh-bu'))), `Gỡ xong món nợ mở lại (${txt($('#gh-bu'))})`);
    }
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_hh243', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
