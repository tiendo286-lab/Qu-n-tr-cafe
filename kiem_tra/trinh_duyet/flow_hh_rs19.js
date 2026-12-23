// Rà soát phần giao hàng 19/12/2026 — đợt 1 (chỉ hiển thị, không đổi tiền). role = chu | kt | qlt | ql, máy tính + --phone. Dữ liệu dựng trong bài, không dùng dữ liệu thật.
//  ① quản lý chỉ được giao việc hàng (không giao tiền) vẫn thấy phiếu cơ sở mình, không thấy cơ sở khác, không có chữ "Chưa rõ"
//  ② món thiếu kế toán đóng mà không có lần nhận hàng bù (huỷ / ghép tay): chữ đỏ ở dòng phiếu, bước 2 và dòng "Hàng thiếu" (trước đây hiện như đã bù xong)
//  ③ hàng thừa kiểu cũ đã huỷ hoá đơn bổ sung: dòng "Hàng thừa" đã xong, không còn chờ Kho tổng
//  ④ chưa có hoá đơn giao, quản lý soát đủ món: "Đang chờ Kế toán: tải hoá đơn bù"; kế toán có nút sang Kiểm soát
//  ⑤ "Việc của tôi" gom cả tháng khác (phiếu tháng 10 hiện khi đang xem tháng 11), số trên thẻ khớp số dòng
//  ⑥ Chủ: hộp Trả kho báo đỏ phiếu đã tích có món thiếu đóng không có hàng bù · "Bỏ tích" chỉ tháng + cơ sở đang xem, có hỏi lại
//  ⑦ lịch sử phiếu ghi chữ cho các dòng tích nhập kho IVT / bỏ tích / kế toán chọn số / mở lại · trang phiếu cũ: món giao bù đã đóng hiện đúng
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  let hoi = 0; window.confirm = () => { hoi += 1; return true; };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const chu = me.role === 'chu'; const ql = me.role === 'ql'; const kt = !!me.perms.ke_toan && !chu;
    if (!me.perms.doi_soat && !me.perms.ke_toan) { out.push({ route: 'flow_hh_rs19', title: 'bỏ qua (vai không có trang này)', errs: [] }); return; }
    const brs = T.branches.filter((b) => b.status === 'Đang hoạt động'); const b1 = brs[0], b2 = brs[1];
    const code = (b) => b.display_code || b.code;
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'delivery_bu_items', 'delivery_events', 'hh_ticks']) T[t] = T[t] || [];
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 900; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 9000;
    const inv = (k, br, d, doc, total, o = {}) => { const x = { id: id0 + k, branch_id: br.id, work_date: d, kind: doc ? 'hoa_don' : 'khong_hd', state: 'da_nhan', doc_no: doc, total, received_at: d + ' 09:00:00', received_date: d,
      deliv_path: `gh${id0 + k}/hd.jpg`, recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', ivt_at: d + ' 12:00:00', created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    // món: [tên, số phiếu, số nhận, đơn vị, giá] — có ảnh; đã soát theo recon_at, kế toán khớp theo kt_at của phiếu
    const mon = (x, ms) => { const pid = 990000 + x.id; T.delivery_receipt_photos.push({ id: pid, invoice_id: x.id, path: 'gh' + x.id + '/thu.jpg', created_at: x.work_date + ' 09:00:00' });
      return ms.map(([name, qi, qr, unit = 'Gói', price = 1000]) => { lid += 1; const soat = !!x.recon_at;
        const l = { id: lid, invoice_id: x.id, sort: lid, name, unit, qty_invoice: qi, qty_received: qr, qty_checked: soat ? qr : null, checked_at: soat ? x.recon_at : null, kt_checked_at: x.kt_at || null, price, amount: (qi || 0) * price };
        T.delivery_lines.push(l); T.delivery_photo_lines.push({ photo_id: pid, line_id: lid }); return l; }); };
    const fu = (k, x, l, o) => { const f = { id: id0 + k, invoice_id: x.id, branch_id: x.branch_id, line_id: l.id, name: l.name, unit: l.unit, qty: 0, price: l.price, amount: null, created_at: x.work_date + ' 10:00:00',
      resolved_at: x.work_date.slice(0, 8) + '28 11:44:00', resolved_by: me.account_id, ...o }; T.delivery_followups.push(f); return f; };
    // K1: nhận 0/40 hướng dương — kế toán huỷ món chờ giao bù ("đã giao") mà không có lần nhận hàng bù; đã nhập kho IVT
    const K1 = inv(1, b1, '2026-11-06', 'XNB00009101', 505000); const [k1h] = mon(K1, [['Hướng dương thử', 40, 0, 'Gói', 5500], ['Cacao thử', 3, 3, 'Hộp', 95000]]);
    fu(50, K1, k1h, { kind: 'bu', status: 'huy', qty: 40, amount: 220000, note: 'đã giao' });
    // K2: hàng thừa kiểu cũ (món ngoài phiếu) — kế toán đã huỷ hoá đơn bổ sung
    const K2 = inv(2, b1, '2026-11-07', 'XNB00009102', 800000); const [, k2s] = mon(K2, [['Trà thử', 4, 4], ['Sữa đặc thử', null, 2, 'Lon']]);
    fu(51, K2, k2s, { kind: 'hd_bs', status: 'huy', qty: 2, note: 'kho không làm' });
    T.delivery_events.push({ id: 900000 + id0, invoice_id: K2.id, at: '2026-11-07 12:00:00', account_id: me.account_id, kind: 'ivt_nhap', data: {} });
    // K4: phiếu đủ của cơ sở 2 (quản lý chỉ được giao cơ sở 1 không thấy)
    const K4 = inv(4, b2, '2026-11-08', 'XNB00009104', 700000); mon(K4, [['Bột thử', 2, 2]]);
    // K5: tài xế không mang hoá đơn giao, chưa có phiếu kho; quản lý đã soát đủ món → chờ kế toán tải hoá đơn bù
    const K5 = inv(5, b1, '2026-11-09', null, null, { state: 'cho_hoa_don', deliv_path: null, deliv_note: 'tài xế quên', recon_at: null, kt_at: null, ivt_at: null });
    mon(K5, [['Ly thử', null, 10, 'Cái']]).forEach((l) => Object.assign(l, { qty_checked: 10, checked_at: '2026-11-09 10:30:00' }));
    // K6: thiếu 2 cam (kho giao bù đủ, kế toán chốt) + thiếu 2 táo (kế toán bấm "Đã giao bù" ghép tay với dòng hoá đơn của K2, không có lần nhận bù)
    const K6 = inv(6, b1, '2026-11-10', 'XNB00009106', 900000); const [k6c, k6t] = mon(K6, [['Cam thử', 5, 3, 'Kg'], ['Táo thử', 2, 0, 'Gói', 30000]]);
    const fA = fu(60, K6, k6c, { kind: 'bu', status: 'xong', resolved_how: 'nhan_bu', qty: 2, amount: 2000 });
    T.delivery_bu_items.push({ id: id0 + 70, followup_id: fA.id, qty: 2, qty_checked: 2, checked_at: '2026-11-12 09:00:00', checked_by: me.account_id, kt_qty: 2, kt_at: '2026-11-12 10:00:00', kt_by: me.account_id, received_at: '2026-11-12 08:00:00', received_by: me.account_id });
    const fB = fu(61, K6, k6t, { kind: 'bu', status: 'xong', resolved_how: 'ghep', resolved_invoice_id: K2.id, qty: 2, amount: 60000 });
    // K3: phiếu tháng 10 còn việc của đúng vai đang thử (quản lý: soát · kế toán: soát · Chủ: trả kho)
    const K3 = inv(3, b1, '2026-10-20', 'XNB00009103', 600000, chu ? {} : kt ? { kt_at: null, ivt_at: null } : { recon_at: null, kt_at: null, ivt_at: null }); mon(K3, [['Siro thử', 2, 2]]);
    if (ql) {   // quản lý chỉ được giao việc hàng ở cơ sở 1, không giao tiền: máy chủ không gửi dòng trả kho của cơ sở nào
      T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id);
      window.__HH_CS_KHAC = brs.filter((b) => b.id !== b1.id).map((b) => b.id);
      // 23/12 (hạng mục 10): từ tệp 348 số đỏ Hàng hoá ở đầu trang hỏi app_hh_cs_khac ngay lúc mở web, hh_cs.js nhớ câu trả lời 2 phút.
      // Bài đổi câu trả lời của máy chủ giả SAU lúc mở web → đẩy đồng hồ qua 2 phút để trang hỏi lại (máy thật thì câu trả lời có sẵn từ lúc mở web).
      { const n0 = Date.now.bind(Date); Date.now = () => n0() + 121000; }
    }
    if (chu) [K1, K4, K3].forEach((x) => T.hh_ticks.push({ invoice_id: x.id, by_account: me.account_id, at: '2026-11-15 08:00:00' }));
    const row = (x) => $(`.ivt-row[data-id="${x.id}"]`); const sub = (x, k) => $(`.ivt-con[data-of="${x.id}"][data-con="${k}"]`);
    const o = (x, k) => txt(row(x)?.querySelector(`.ivt-b[data-b="${k}"] .ivt-bc`));
    const U = '#/hang-hoa?thang=2026-11';

    await go(U, '#ivt-page');
    // ① quản lý chỉ được giao việc hàng
    if (ql) {
      check(!!row(K1) && !!row(K2) && !!row(K5) && !!row(K6), 'Quản lý chỉ được giao việc hàng (không giao tiền) vẫn thấy phiếu cơ sở mình');
      check(!row(K4), 'Quản lý không thấy phiếu cơ sở không được giao');
      check(!/Chưa rõ/.test(txt($('#ivt-page'))), 'Không có chữ "Chưa rõ" ở phiếu không đọc được phần trả kho');
    } else check(!!row(K1) && !!row(K4), 'Thấy phiếu mọi cơ sở');
    // ② món thiếu kế toán đóng không có hàng bù
    { const pl = row(K1)?.querySelector('.ivt-tay-p'); const c = sub(K1, 'thieu');
      check(!!pl && pl.classList.contains('off') && /1 món thiếu/.test(txt(pl)) && /không có hàng bù/.test(txt(pl)) && /220\.000/.test(txt(pl)), `Dòng phiếu có chữ đỏ "1 món thiếu … không có hàng bù · 220.000" (${txt(pl)})`);
      check(/kế toán đóng 1 món không có hàng bù/.test(o(K1, 'nhan')), `Bước 2 ghi rõ kế toán đóng món không có hàng bù (${o(K1, 'nhan')})`);
      check(!!c && c.classList.contains('thieu') && !c.classList.contains('xong') && /Đóng — không có hàng bù/.test(txt(c)) && !c.querySelector('.ivt-cb.xong') && /Hướng dương thử 40/.test(txt(c)) && /đã giao/.test(txt(c)),
        `Dòng Hàng thiếu: đỏ, "Đóng — không có hàng bù", không bước nào ✓, ghi món + lý do (${txt(c).slice(0, 220)})`); }
    { const pl = row(K6)?.querySelector('.ivt-tay-p'); const c = sub(K6, 'thieu');
      check(!!pl && /1 món thiếu/.test(txt(pl)) && /60\.000/.test(txt(pl)), `Phiếu có một món ghép tay "Đã giao bù": chữ đỏ 1 món (${txt(pl)})`);
      check(!!c && /Táo thử 2/.test(txt(c.querySelector('.ivt-tay'))) && /ghép tay/.test(txt(c.querySelector('.ivt-tay'))) && /XNB00009102/.test(txt(c.querySelector('.ivt-tay'))) && !/Cam thử/.test(txt(c.querySelector('.ivt-tay'))),
        `Dòng Hàng thiếu ghi món ghép tay với hoá đơn khác, món kho đã giao bù thật không bị ghi (${txt(c?.querySelector('.ivt-tay'))})`); }
    check(!row(K2)?.querySelector('.ivt-tay-p') && !row(K4)?.querySelector('.ivt-tay-p'), 'Phiếu không có món thiếu đóng tay: không có chữ đỏ');
    // ③ hàng thừa kiểu cũ đã huỷ hoá đơn bổ sung
    { const c = sub(K2, 'thua');
      check(!!c && c.classList.contains('xong') && /Kế toán huỷ/.test(txt(c)) && /kho không làm/.test(txt(c)) && !c.querySelector('.ivt-ccho'), `Hàng thừa đã huỷ hoá đơn bổ sung: dòng đã xong, không còn chờ Kho tổng (${txt(c).slice(0, 200)})`); }
    // ④ chưa có hoá đơn giao
    { const r = row(K5); const ch = txt(r?.querySelector('.ivt-cho, .ivt-ghi'));
      check(/Kế toán/.test(ch) && /tải hoá đơn bù/.test(ch), `Chưa có hoá đơn giao, quản lý soát đủ: đang chờ Kế toán tải hoá đơn bù (${ch})`);
      if (me.perms.ke_toan) { const v = r?.querySelector('a.ivt-viec');
        check(!!v && /#\/hang-hoa\/kiem-soat/.test(v.getAttribute('href')) && /Tải hoá đơn bù/.test(txt(v)), `Kế toán: nút "Tải hoá đơn bù ›" sang Kiểm soát (${v?.getAttribute('href')} ${txt(v)})`); } }
    check(noOverflow(), 'Không tràn ngang (tháng 11)');
    // ⑤ Việc của tôi gom cả tháng khác
    await go(U + '&xem=toi', '#ivt-page');
    { const r3 = row(K3); const nh = all('#ivt-list .ivt-nhom'); const h10 = nh.find((x) => /tháng 10\/2026/.test(txt(x)));
      check(!!r3 && !!h10 && !!(h10.compareDocumentPosition(r3) & Node.DOCUMENT_POSITION_FOLLOWING), `Việc của tôi (đang xem tháng 11) có phiếu tháng 10 còn việc, dưới nhóm "Phiếu tháng 10/2026" (${nh.map(txt).join(' | ')})`);
      const n = Number((txt(all('#ivt-xem a').find((a) => /Việc của tôi/.test(txt(a)))).match(/\((\d+)\)/) || [])[1]);
      check(n === all('#ivt-list .ivt-row').length, `Số trên thẻ Việc của tôi (${n}) = số phiếu trong danh sách (${all('#ivt-list .ivt-row').length})`); }
    await go(U, '#ivt-page');
    check(!row(K3), 'Thẻ Tất cả vẫn chỉ phiếu tháng đang xem');
    // ⑥ Chủ: Trả kho báo đỏ · Bỏ tích theo tháng + cơ sở
    if (chu) {
      const bo = $('#tt-bohet');
      check(!!bo && /Bỏ tích 2 phiếu tháng 11\/2026/.test(txt(bo)), `Bỏ tích chỉ phiếu tháng đang xem (2 phiếu tháng 11, không tính phiếu tháng 10) (${txt(bo)})`);
      $('#tt-tra')?.click(); await wait('dialog[open] .tt-canh', 60); await sleep(300);
      { const cb = $('dialog[open] .tt-canh');
        check(!!cb && cb.classList.contains('error') && /XNB00009101/.test(txt(cb)) && /Hướng dương thử 40/.test(txt(cb)) && /đã giao/.test(txt(cb)) && !/XNB00009104|XNB00009106/.test(txt(cb)),
          `Hộp Trả kho báo đỏ phiếu đã tích có món thiếu đóng không có hàng bù, chỉ phiếu đó (${txt(cb).slice(0, 220)})`);
        check(!!$('dialog[open] button[type="submit"]') && !$('dialog[open] button[type="submit"]').disabled || !!$('dialog[open] .tt-thang .alert'), 'Báo đỏ chỉ để xem lại, không khoá nút Ghi trả kho');
        all('dialog[open] [data-x]').pop()?.click(); await sleep(300); }
      await go(U + `&cn=${b1.id}`, '#ivt-page');
      const bo1 = $('#tt-bohet');
      check(!!bo1 && new RegExp(`Bỏ tích 1 phiếu tháng 11/2026 · ${code(b1)}`).test(txt(bo1)), `Lọc cơ sở: Bỏ tích chỉ phiếu tháng + cơ sở đang xem (${txt(bo1)})`);
      bo1?.click(); await sleep(1500); await wait('#ivt-page', 60);
      const con = T.hh_ticks.map((t) => t.invoice_id);
      check(hoi >= 1, 'Bấm Bỏ tích có hỏi lại');
      check(!con.includes(K1.id) && con.includes(K4.id) && con.includes(K3.id), `Bỏ tích: chỉ bỏ phiếu tháng 11 của ${code(b1)}, phiếu cơ sở khác / tháng khác vẫn tích`);
    }
    // ⑦ lịch sử + trang phiếu cũ
    { const { hisText } = await import('../js/hang_lich_su.js');
      const h = (kind, data = {}) => hisText({ kind, data });
      check(h('ivt_nhap') === 'Kế toán tích "Đã nhập kho IVT"' && h('ivt_bo') === 'Kế toán bỏ tích "Đã nhập kho IVT"', `Lịch sử: tích / bỏ tích nhập kho IVT ghi bằng chữ (${h('ivt_nhap')} · ${h('ivt_bo')})`);
      const kc = h('kt_chon', { name: 'CAM', unit: 'Kg', tu: 5, sang: 4.5, note: 'ảnh thấy 4,5' });
      check(/Kế toán chọn số cuối CAM: 5 → 4,5 Kg/.test(kc) && /ảnh thấy 4,5/.test(kc), `Lịch sử: kế toán chọn số cuối (${kc})`);
      const ml = ['kt', 'ql', 'nv'].map((b) => h('mo_lai', { buoc: b, ly_do: 'chọn nhầm' }));
      check(/bước 4/.test(ml[0]) && /bước 3/.test(ml[1]) && /bước 2/.test(ml[2]) && ml.every((x) => /lý do: chọn nhầm/.test(x)), `Lịch sử: mở lại theo bước, có lý do (${ml.join(' | ')})`); }
    await go(`#/hang-hoa/doi-soat?xem=${K2.id}`, '#gh-his');
    $('#gh-his summary')?.click(); await wait('#gh-his .gh-his-r', 40); await sleep(300);
    check(/Kế toán tích "Đã nhập kho IVT"/.test(txt($('#gh-his'))) && !/ivt_nhap/.test(txt($('#gh-his'))), `Khung Lịch sử phiếu: dòng nhập kho IVT ghi bằng chữ, không hiện mã (${txt($('#gh-his')).slice(0, 160)})`);
    await go(`#/hang-hoa/doi-soat?xem=${K6.id}`, '#gh-bu');
    { const a = $(`#gh-bu .bu-f[data-fu="${fA.id}"]`); const b = $(`#gh-bu .bu-f[data-fu="${fB.id}"]`);
      check(/đã bù đủ/.test(txt(a)), `Trang phiếu: món kho đã giao bù đủ ghi "đã bù đủ" (${txt(a).slice(0, 120)})`);
      check(/kế toán đã ghép giao bù/.test(txt(b)) && !/chưa giao bù/.test(txt(b)), `Trang phiếu: món kế toán ghép tay ghi "kế toán đã ghép giao bù" (${txt(b).slice(0, 120)})`); }
    check(noOverflow(), 'Không tràn ngang (trang phiếu)');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_hh_rs19', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
