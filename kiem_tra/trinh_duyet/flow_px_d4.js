// Rà soát giao hàng đợt 4 (22/12/2026, mục 27): kế toán tải file Excel phiếu xuất của kho. role = kt | chu, máy tính + --phone. Dữ liệu dựng trong bài.
//  ① ô chữ "0.500" (Kg) đọc là 0,5 — không phải 500
//  ② dòng "Tổng" của file khác cộng các dòng → bấm Lưu thì hỏi lại (Trả kho tính theo dòng Tổng); bấm Không thì chưa lưu
//  ③ kho đã nhớ giao cho một quán, chọn sang quán khác → hỏi lại; bấm Không thì giữ quán cũ
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const setFiles = (inp, files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
  let hoi = []; let traLoi = true; const conf0 = window.confirm; window.confirm = (m) => { hoi.push(String(m)); return traLoi; };
  const dlg = () => $('dialog[open]');
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { xlsx } = await import('../js/excel.js'); const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me');
    if (!me.perms.ke_toan && me.role !== 'chu') { out.push({ route: 'flow_px_d4', title: 'bỏ qua (vai không tải phiếu xuất)', errs: [] }); return; }
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const dmyS = day.split('-').reverse().join('/');
    const X = await xlsx();
    const file = (so, tong, sl) => { const aoa = [['Phiếu xuất điều chuyển'], [`Số đơn: ${so}`], [`Ngày tạo: ${dmyS} 15:48`], ['Người tạo: ketoan@test.vn'], ['Trạng thái: Hoàn thành'],
        ['Kho xuất', 'Kho Tổng (KT0)'], ['Hình thức xuất', 'Bán nội bộ'], ['Thời gian xuất', `${dmyS} 15:48`], ['Kho nhập', 'Milano Coffee - Lê Hồng Phong (KHOD4)'], ['Tham chiếu', 'PO1, NNB1'],
        ['#', 'Mã hàng', 'Tên hàng', 'Mã đơn vị tính', 'Tên đơn vị tính', 'Số lượng', 'Đơn giá', 'Giảm giá (%)', 'Tiền giảm giá', 'Vat', 'Tiền vat', 'Ghi chú', 'Tổng'],
        [1, 'D4A', 'QUẤT D4', 'KG', 'Kg', sl, 40000, 0, 0, 0, 0, null, 20000], [2, 'D4B', 'SỮA D4', 'HOP', 'Hộp', 10, 5000, 0, 0, 0, 0, null, 50000], ['Tổng', null, null, null, null, null, null, null, null, null, null, null, tong]];
      const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(aoa), so);
      return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], so + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); };
    const mo = async (f) => { location.hash = '#/__tam'; await sleep(300); location.hash = '#/hang-hoa/phieu-xuat?cn=1'; await wait('#px-files', 1500); await sleep(300);
      setFiles($('#px-files'), [f]); await wait('dialog[open] .px-mr', 80); await sleep(300); };
    const daLuu = (so) => (T.delivery_invoices || []).find((i) => i.doc_no === so);
    // ① + ② file 1: "0.500" chữ, Tổng 999.000 ≠ 70.000
    await mo(file('XNBD4A', 999000, '0.500'));
    check(/tổng khác/.test(txt(dlg())), `Bảng xem trước báo "tổng khác" (${txt($('.px-mr', dlg())).slice(0, 120)})`);
    hoi = []; traLoi = false; $('#px-save', dlg()).click(); await sleep(1500);
    check(hoi.length === 1 && /Tổng/i.test(hoi[0]) && !daLuu('XNBD4A'), `Tổng khác → bấm Lưu thì hỏi lại; bấm Không thì chưa lưu (${(hoi[0] || 'không hỏi').slice(0, 120)})`);
    hoi = []; traLoi = true; $('#px-save', dlg()).click(); await sleep(2500);
    const A = daLuu('XNBD4A'); const q = A && (T.delivery_lines || []).find((l) => l.invoice_id === A.id && l.code === 'D4A');
    check(!!A && hoi.length === 1, 'Bấm Có → lưu phiếu');
    check(!!q && Number(q.qty_invoice) === 0.5, `Ô chữ "0.500" Kg lưu là 0,5 (đang: ${q && q.qty_invoice})`);
    dlg()?.querySelector('[data-x]')?.click(); await sleep(400);
    // ③ file 2 cùng kho: đã nhớ quán → đổi quán thì hỏi lại
    await mo(file('XNBD4B', 70000, 0.5));
    const s = $('.px-sb', dlg()); const cu = s.value;
    check(!!cu, `Kho đã nhớ → tự chọn quán (${cu})`);
    const khac = [...s.options].map((o) => o.value).find((v) => v && v !== cu);
    hoi = []; traLoi = false; s.value = khac; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(400);
    check(hoi.length === 1 && $('.px-sb', dlg()).value === cu, `Đổi sang quán khác → hỏi lại; bấm Không thì giữ quán cũ (${(hoi[0] || 'không hỏi').slice(0, 120)})`);
    if (window.innerWidth <= 400) check(document.documentElement.scrollWidth <= window.innerWidth + 1, 'Không tràn ngang');
    dlg()?.querySelector('[data-x]')?.click(); await sleep(300);
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.message || e)); }
  window.confirm = conf0;
  out.push({ route: 'flow_px_d4', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails, ok: seen });
};
