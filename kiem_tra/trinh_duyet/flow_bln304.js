// Bài thử 10/12 (tệp 304): Chốt tháng › Bảng lương theo ngày (TRANG THỬ, chỉ Chủ) — mỗi ngày chia Ca Sáng / Chiều / Tối, đủ cơ sở, đủ nhân viên;
// trái WEB, phải HRM, cột cuối nói lệch chỗ nào; lịch tháng đỏ / vàng / xanh; chọn file Báo cáo lương; Chỉ hiện dòng lệch; máy chủ cũ.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln304 (role=qlt: xem + làm như Chủ, trừ Chốt tháng; role=ql: không vào được) và test/phone.html?...
// 11/12 (tệp 307): trang này thay trang Đối soát lương HRM cũ — khung Cuối tháng (đồng ý lập, Tải tất cả, Chốt tháng), Bù vào web, Ghép mã thử việc (ý 28).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang cả trang (bảng cuộn trong khung)`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(400); return x; };
  const role = new URLSearchParams(location.search).get('role');
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const me = await rpc('app_me');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7);
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, A, B, K, M] = E, cs = T.branches[0].code;
    // một ca Sáng đã chốt: H đi làm (làm hộ A, x2), A nghỉ nhờ quản lý tìm, B bỏ ca phạt 200.000đ
    const rep = { id: 930401, branch_id: T.branches[0].id, work_date: day, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day };
    T.shift_reports.push(rep);
    [[H, 1], [A, 0], [B, 0]].forEach(([e, w], i) => T.shift_report_staff.push({ id: 930450 + i, report_id: rep.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? '06:45' : null, time_out: w ? '12:30' : null, absent_reason: w ? null : 'nghỉ', cash_paid: null }));
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    const C = (id, o) => T.shift_covers.push({ id, report_id: rep.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...o });
    C(930411, { absent_id: A.id, reason: 'nho_ql', helper_id: H.id, x2: true, deduct_hours: 5.75 });
    C(930413, { absent_id: B.id, reason: 'bo_ca', helper_id: null, fine: 200000 });
    T.cover_reviews[rep.id] = { set_at: '2026-12-01 08:00:00', ok_at: '2026-12-01 08:00:00' };
    const ca = (e, o) => ({ e: e.id, code: e.code, name: e.name, d: day, cs, ca: 'Sáng', in: '06:45', out: '12:30', r: rep.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false, ...o });
    window.__BLN_CA = [ca(H, {}), ca(K, { ca: 'Chiều', in: '12:30', out: '17:30', gio: 5, r: rep.id + 1 }), ca(M, { ca: 'Tối', in: '17:30', out: '23:00', gio: 5.5, r: rep.id + 2, tm: true, cash: 150000 })];
    window.__BCH_FILE = {}; window.__BLN_CU = false; window.__BCH_TC = []; window.__BCH_XONG = {};
    window.__BLN_DB = [['Sáng', 2], ['Chiều', 1], ['Tối', 1]].map(([shift, need]) => ({ date: day, shift, branch: cs, branch_id: T.branches[0].id, need }));   // định biên của ba ca ngày thử
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}`;
    await di(url, '#bln, #bln-chu, .card');
    if (role === 'ql') {
      ok(!$('#bln') && (/chỉ Chủ và Quản lý tổng xem được/.test(txt($('#root'))) || /không có quyền vào trang này/.test(txt($('#root')))), 'K1. Quản lý: không mở được trang Bảng lương theo ngày');
      let chan = false; try { await rpc('app_bc_luong_ngay', { p_month: month }); } catch (_) { chan = true; } ok(chan, 'K2. máy chủ chặn Quản lý');
      await di(`#/quan-ly/chot-thang/hrm?thang=${month}`, '.card, #root h1'); ok(!$('#bch') && !$('#bch-5c'), 'K3. đường trang Đối soát lương HRM cũ không còn mở trang cũ'); tran('K');
      out.push({ route: 'bln304 ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] }); return; }
    const row = (e, c = '') => $$(`#bln-bang tr[data-nv="${e.code}"]`).find((x) => !c || x.closest('table')?.previousElementSibling?.dataset.ca === c || x.closest('.bln-cuon')?.previousElementSibling?.dataset.ca === c);
    const bam = async (d) => { $(`#bln-cal button[data-d="${d}"]`).click(); await sleep(250); };
    // ---- chưa có file HRM
    ok($('#bln') && /Bảng lương theo ngày/.test(txt($('#bln h2'))) && !/trang thử/.test(txt($('#bln h2'))) && $('#bln-f-chua') && $('#bln-fl') && $('#bln-m').value === month, '1. trang mở với Chủ: tiêu đề, nhãn trang thử, nhắc chưa có file HRM, ô chọn file, ô tháng');
    const soNgay = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
    ok($$('#bln-cal button[data-d]').length === soNgay && $(`#bln-cal button[data-d="${day}"]`) && $$('#bln-cal button.k').length === soNgay - 1, '2. lịch tháng đủ ngày; ngày chưa có ca để xám');
    await bam(day);
    ok(new RegExp(`${day.slice(8)}/${day.slice(5, 7)}/${day.slice(0, 4)}`).test(txt($('#bln-ngay'))) && location.hash.includes(`ngay=${day}`) && $(`#bln-cal button[data-d="${day}"]`).classList.contains('cur'), '3. bấm ngày trên lịch: đổi ngày, địa chỉ nhớ ngày, ô ngày được khoanh');
    const ten = $$('#bln-bang .bln-ca').map((x) => txt(x.querySelector('strong')));
    ok(ten.slice(0, 3).join('|') === 'Ca Sáng|Ca Chiều|Ca Tối' && /Tổng cả ngày theo cơ sở/.test(ten.join('|')), '4. một ngày chia Ca Sáng → Ca Chiều → Ca Tối, cuối là tổng theo cơ sở');
    const rH = row(H), rA = row(A), rB = row(B), rK = row(K), rM = row(M);
    ok(rH && rA && rB && rK && rM && $$('#bln-bang tr.cs').every((x) => x.dataset.cs === cs), '5. đủ mọi nhân viên của ca: người đi làm, người nghỉ, người trả ngoài; nằm dưới đúng cơ sở');
    ok(/làm hộ/.test(txt(rH)) && /x2/.test(txt(rH)) && /06:45 – 12:30/.test(txt(rH)) && /5,75/.test(txt(rH)) && /Làm hộ/.test(txt(rH.querySelector('.bln-chu'))), '6. người làm hộ: nhãn làm hộ + x2, giờ vào – ra, số giờ, ghi chú làm hộ ai');
    ok(/nghỉ/.test(txt(rA.querySelector('.bln-tag'))) && /Nhờ quản lý tìm/i.test(txt(rA)) && /nghỉ/.test(txt(rB.querySelector('.bln-tag'))) && /200\.000/.test(txt(rB)), '7. người nghỉ có dòng ở ca nghỉ: lý do, người thay, tiền phạt');
    { const hc = [...rM.querySelectorAll('td.h')].map((x) => txt(x));   // anh Tiến 10/12: phía HRM hiện giờ web + tiền mặt đã trả
      ok(/trả ngoài/.test(txt(rM)) && /150\.000/.test(txt(rM)) && !/không qua HRM/.test(txt(rM)) && /17:30 – 23:00/.test(hc[0] || '') && !!rM.querySelector('[data-tienmat]') && hc[1] === '5,5' && hc[2] === '150.000' && !!rM.querySelector('[data-tmok]'), '8. người trả ngoài: lương = tiền đã trả; phía HRM hiện giờ web + 150.000 có nhãn "tiền mặt", cột cuối "✓ đã trả tiền mặt"');
      const tg = [...rM.closest('table').querySelectorAll('tr.tg')].pop(); ok(!!tg && /gồm 150\.000 tiền mặt/.test(txt(tg)), '8b. dòng Cộng của ca phía HRM có cộng tiền mặt, ghi "gồm 150.000 tiền mặt"'); }
    ok(/chưa có file HRM/.test(txt(rK)) && !$('#bln-bang tr.l') && /0 ngày còn lệch/.test(txt($('#bln-so'))), '9. chưa có file HRM: không báo lệch dòng nào');
    ok(!$('#bln-bang [data-db]') && !$('#bln-cal .bln-db') && !$('#bln-db-ngay') && /1 người đi làm/.test(txt($('#bln-bang tr.cs'))), '9b. chưa có file HRM: chưa so định biên (người đi làm đếm theo HRM)');
    tran('9');
    // ---- chọn file Báo cáo lương có phần tiền
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS } = await import('../js/bang_cong_hrm_tinh.js');
    const tep = (t, sheets) => { const wb = XL.utils.book_new(); for (const [n, rows] of Object.entries(sheets)) XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n); return new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], t); };
    const dat = (sel, ...files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); const i = $(sel); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); };
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`, csH = HRM_CS[cs] || cs;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const caH = (e, d, tenCa, tg, vao, ra, gio, o = {}) => [dmy(d), 'T2', 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, csH, 'Phục vụ', tenCa, 'Ca thường', tg, vao, ra, gio, Math.round(gio * 20000), o.muon || 0, o.qi || 0, o.qo || 0, o.pc || 0, Math.round(gio * 20000)];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const kia = day.slice(8) === '01' ? `${month}-02` : `${month}-01`;   // một ngày khác trong tháng để A, B, K có mặt trong file HRM
    const sheets = (o = {}) => ({ 'Lương theo ca': [dauCa, caH(H, day, 'Ca Sáng', '06:45 - 12:30', o.vaoH || '07:19', '12:31', o.gioH ?? 5.18, { muon: 30000, pc: 25000 }), caH(K, day, 'Ca chiều', '12:30 - 17:30', '12:29', '17:31', 5, { qo: 20000 }),
        caH(A, kia, 'Ca Sáng', '06:45 - 12:30', '06:45', '12:30', 5.75), caH(B, kia, 'Ca Sáng', '06:45 - 12:30', '06:45', '12:30', 5.75)],
      'Lương theo ngày': [dauNg, [dmy(day), 'T2', 'Hrm', '00' + B.code, csH, 0, 0, 0, 0, 0, 200000, 0, -200000]] });
    dat('#bln-fl', tep('Bao-cao-luong.xlsx', sheets())); await wait('#bln-f-ok', 80); await sleep(300);
    const F = (window.__BCH_FILE || {})[month]?.luong;
    ok($('#bln-f-ok') && $('#bln-f-luu') && F && F.data.coTien === true && F.ten === 'Bao-cao-luong.xlsx' && /Bao-cao-luong\.xlsx/.test(txt($('#bln-f-ok'))), '10. chọn file Báo cáo lương: đọc được phần tiền, lưu lên web (trang Đối soát lương HRM dùng chung)');
    const h = () => row(H);
    ok(h().classList.contains('l') && /Giờ tính lương lệch 0,57 giờ/.test(txt(h())) && /vào muộn hơn 34 phút/.test(txt(h())) && /HRM ít hơn 11\.400đ/.test(txt(h())) && /07:19 – 12:31/.test(txt(h())) && /103\.600/.test(txt(h())) && /115\.000/.test(txt(h())), '11. dòng lệch tô đỏ: giờ tính lương lệch, HRM vào muộn bao lâu, lương HRM ít hơn bao nhiêu; hai cột Web | HRM đủ giờ và tiền');
    ok(/HRM phụ cấp ca 25\.000đ/.test(txt(h())) && /HRM phạt theo ca 30\.000đ/.test(txt(h())) && /HRM chưa có phiếu cộng 115\.000đ \(x2\)/.test(txt(h())), '12. phụ cấp ca / phạt đi muộn của HRM chỉ ghi chú; phiếu x2 HRM chưa có ghi màu vàng');
    ok(row(K).dataset.tt === 'khop' && /✓ khớp/.test(txt(row(K))) && /100\.000/.test(txt(row(K))), '13. ca khớp: ghi ✓ khớp');
    // 13a–13e. nút Duyệt cạnh ca lệch giờ / lương, hoàn tác được (anh Tiến 10/12)
    { const nd = () => h().querySelector('button[data-duyet]'), nh = () => h().querySelector('button[data-hoan]'), so0 = txt($('#bln-so'));
      ok(nd() && /Duyệt/.test(txt(nd())) && !nh() && !row(K).querySelector('button[data-duyet]') && !row(A).querySelector('button[data-duyet]'), '13a. ca lệch giờ có nút Duyệt ngay cạnh dòng đỏ; ca khớp / thiếu phiếu không có');
      const kd = nd().dataset.duyet; nd().click(); await wait(() => nh(), 50); await sleep(200);
      ok(nh() && !nd() && !h().classList.contains('l') && h().dataset.tt === 'phieu' && h().dataset.dd === '1' && /Đã duyệt lệch giờ/.test(txt(h())) && /Giờ tính lương lệch 0,57 giờ/.test(txt(h())) && (window.__BCH_XONG[month] || []).includes(kd), '13b. bấm Duyệt: lưu lên máy chủ, dòng hết đỏ (còn vàng vì thiếu phiếu), vẫn ghi lệch bao nhiêu + nút Hoàn tác');
      ok(/1 ngày còn lệch \(2 dòng\)/.test(txt($('#bln-so'))) && /1 ca lệch giờ đã duyệt/.test(txt($('#bln-so'))) && !$(`#bln-cal button[data-d="${day}"]`).classList.contains('l'), '13c. số dòng lệch và lịch tháng đổi theo; ghi số ca đã duyệt');
      await di(`${url}&ngay=${day}`, '#bln'); ok(nh() && !nd() && h().dataset.dd === '1', '13d. mở lại trang: dấu duyệt còn nguyên');
      window.__BCH_LOI = 'máy chủ bận'; nh().click(); await wait('#bln-d-loi', 50); ok($('#bln-d-loi') && /máy chủ bận/.test(txt($('#bln-d-loi'))) && nh() && !nh().disabled, '13e. máy chủ lỗi: báo rõ, dòng giữ nguyên'); window.__BCH_LOI = '';
      nh().click(); await wait(() => nd(), 50); await sleep(200);
      ok(nd() && !nh() && h().classList.contains('l') && !$('#bln-d-loi') && txt($('#bln-so')) === so0 && !(window.__BCH_XONG[month] || []).includes(kd), '13f. Hoàn tác: đỏ lại như cũ, số đếm trở về'); }
    // 13g–13k. nút "Thử việc, không lương" ở ca web có mà HRM chưa có (anh Tiến 10/12) — thêm tạm một ca Tối của A (A có trong file HRM ở ngày khác), xong trả lại như cũ
    { const caA = ca(A, { ca: 'Tối', in: '17:30', out: '23:00', gio: 5.5, r: rep.id + 3 }), kt = `blt:${A.id}:${day.replace(/-/g, '')}:${rep.id + 3}`, so0 = txt($('#bln-so'));
      window.__BLN_CA.push(caA); await di(`${url}&ngay=${day}`, '#bln');
      const a = () => row(A, 'Tối'), nd = () => a().querySelector('button[data-duyet^="blt:"]'), nh = () => a().querySelector('button[data-hoan]'), nv = () => a().querySelector('button[data-nvv]');
      const dcT = () => txt($$('#bln-bang .bln-ca').find((x) => x.dataset.ca === 'Tối')?.nextElementSibling?.querySelector('tr.cs')), db0 = dcT();
      ok(a() && a().classList.contains('l') && /HRM chưa có ca này/.test(txt(a())) && nd() && nd().dataset.duyet === kt && /Thử việc, không lương/.test(txt(nd())) && /^bln:/.test(h().querySelector('button[data-duyet]').dataset.duyet) && /110\.000/.test(txt(a().querySelectorAll('td')[3])), '13g. ca web có mà HRM chưa có: dòng đỏ có nút "Thử việc, không lương" (ca lệch giờ vẫn là nút Duyệt)');
      nd().click(); await wait(() => nh(), 50); await sleep(200);
      ok(nh() && !nd() && !a().classList.contains('l') && a().dataset.tv === '1' && a().dataset.tt === 'khongso' && /Ngày thử việc — không lương/.test(txt(a())) && /thử việc · không lương/.test(txt(a().querySelector('td'))) && txt(a().querySelectorAll('td')[3]) === '0' && !/không so|✓ khớp/.test(txt(a())) && (window.__BCH_XONG[month] || []).includes(kt), '13h. bấm: lưu lên máy chủ, dòng hết đỏ, có nhãn, lương web của ca ghi 0 + nút Hoàn tác');
      ok(/1 ca thử việc không lương/.test(txt($('#bln-so'))) && h().classList.contains('l'), '13i. dòng đầu trang đếm ca thử việc; dòng lệch khác không đổi');
      ok(!/thử việc/.test(db0) && /định biên 1 → đủ/.test(db0) && /\+ 1 trả ngoài \+ 1 thử việc/.test(dcT()) && /định biên 1 → thừa 1/.test(dcT()), '13o. ca đã tích thử việc tính là có mặt khi so định biên: thêm 1 người (đủ → thừa 1), ghi "+ 1 thử việc"');
      await di(`${url}&ngay=${day}`, '#bln'); ok(nh() && !nd() && a().dataset.tv === '1', '13j. mở lại trang: dấu thử việc còn nguyên');
      nh().click(); await wait(() => nd(), 50); await sleep(200);
      ok(nd() && !nh() && a().classList.contains('l') && !a().dataset.tv && /110\.000/.test(txt(a().querySelectorAll('td')[3])) && !(window.__BCH_XONG[month] || []).includes(kt), '13k. Hoàn tác: đỏ lại, lương về như cũ');
      ok(!/thử việc/.test(dcT()) && /định biên 1 → đủ/.test(dcT()), '13p. Hoàn tác: số người so định biên của ca về như cũ');
      // 13q–13s. nút "Nghỉ việc, không lương" cạnh nút Thử việc (anh Tiến 10/12: người nghỉ việc có đi làm, không lương, vẫn tính định biên)
      { const kv = `blv:${A.id}:${day.replace(/-/g, '')}:${rep.id + 3}`;
        ok(nv() && nv().dataset.duyet === kv && /Nghỉ việc, không lương/.test(txt(nv())), '13q. dòng ca web có mà HRM chưa có: có thêm nút "Nghỉ việc, không lương"');
        nv().click(); await wait(() => a().querySelector('[data-nvda]'), 50); await sleep(200);
        ok(!a().classList.contains('l') && a().dataset.tt === 'khongso' && /Nghỉ việc — có đi làm, không lương/.test(txt(a())) && /nghỉ việc · không lương/.test(txt(a().querySelector('td'))) && !/thử việc/.test(txt(a().querySelector('td'))) && txt(a().querySelectorAll('td')[3]) === '0' && !nd() && !nv() && (window.__BCH_XONG[month] || []).includes(kv)
          && /1 ca nghỉ việc không lương/.test(txt($('#bln-so'))) && /\+ 1 nghỉ việc/.test(dcT()) && /định biên 1 → thừa 1/.test(dcT()), '13r. bấm: lưu lên máy chủ, hết đỏ, nhãn nghỉ việc, lương 0, vẫn tính định biên ("+ 1 nghỉ việc"), dòng đầu trang đếm riêng');
        nh().click(); await wait(() => nv(), 50); await sleep(200);
        ok(nv() && nd() && a().classList.contains('l') && !(window.__BCH_XONG[month] || []).includes(kv) && /định biên 1 → đủ/.test(dcT()), '13s. Hoàn tác: đỏ lại, định biên về như cũ'); }
      // 13m–13n. mỗi người tối đa 2 ca thử việc, tính cả tháng liền kề (anh Tiến 10/12)
      { const tr = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 2, 1)).toISOString().slice(0, 7);
        window.__BCH_XONG[tr] = [`blt:${A.id}:${tr.replace('-', '')}28:1`, `blt:${A.id}:${tr.replace('-', '')}29:2`]; await di(`${url}&ngay=${day}`, '#bln');
        ok(nd() && !nh(), '13m. chưa bấm thì nút vẫn hiện (tháng liền kề chỉ đọc khi bấm)'); nd().click(); await wait('#bln-tv-het', 80); await sleep(200);
        ok($('#bln-tv-het') && /đủ 2 ca/.test(txt($('#bln-tv-het'))) && !nd() && !nh() && a().classList.contains('l') && a().querySelector('[data-tvhet]') && /đã tích thử việc đủ 2 ca/.test(txt(a())) && !(window.__BCH_XONG[month] || []).includes(kt), '13n. người đã tích đủ 2 ca thử việc (ở tháng trước): không cho tích thêm, báo rõ, dòng vẫn đỏ và hết nút');
        ok(!!nv(), '13t. hết lượt thử việc thì nút Nghỉ việc vẫn còn (không giới hạn số ca)');
        delete window.__BCH_XONG[tr]; }
      window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caA); await di(`${url}&ngay=${day}`, '#bln'); ok(!row(A, 'Tối') && txt($('#bln-so')) === so0, '13l. bỏ ca thử: trang trở về như trước'); }
    ok(row(B).dataset.tt === 'khop' && /200\.000/.test(txt(row(B).querySelectorAll('td.h')[3] || row(B))) && row(A).dataset.tt === 'phieu' && /HRM chưa có phiếu trừ 115\.000đ/.test(txt(row(A))), '14. bỏ ca: HRM đã tự phạt 200.000đ → khớp; nghỉ nhờ quản lý tìm: thiếu phiếu trừ bằng tiền x2');
    // 14a–14d. định biên: người đi làm đếm theo HRM + người trả ngoài; tên cơ sở to (anh Tiến 10/12)
    { const dc = (c) => $$('#bln-bang .bln-ca').find((x) => x.dataset.ca === c)?.nextElementSibling?.querySelector('tr.cs'), nut = $(`#bln-cal button[data-d="${day}"]`);
      ok(/HRM 1 người đi làm/.test(txt(dc('Sáng'))) && /định biên 2 → thiếu 1/.test(txt(dc('Sáng'))) && dc('Sáng').querySelector('[data-db]').dataset.db === 'thieu' && /web ghi 1/.test(txt(dc('Sáng'))), '14a. ca Sáng: HRM 1 người chấm công, định biên 2 → thiếu 1 (ghi kèm số web)');
      ok(/định biên 1 → đủ/.test(txt(dc('Chiều'))) && /HRM 0 người đi làm \+ 1 trả ngoài/.test(txt(dc('Tối'))) && /định biên 1 → đủ/.test(txt(dc('Tối'))), '14b. ca Chiều đủ; ca Tối: người trả ngoài được tính là có mặt → đủ');
      ok(/thiếu 1/.test(txt(nut.querySelector('.bln-db.thieu'))) && !nut.querySelector('.bln-db.thua') && /thiếu 1 người/.test(txt($('#bln-db-ngay'))) && new RegExp(`${cs} Sáng thiếu 1`).test(txt($('#bln-db-ngay'))), '14c. ô ngày trên lịch và dòng đầu ngày ghi thiếu bao nhiêu người, ở ca nào');
      ok(parseFloat(getComputedStyle(dc('Sáng').querySelector('.bln-cs')).fontSize) >= 16, '14d. tên cơ sở chữ to'); }
    // 14e–14o. nút Chốt (đã sửa trên HRM, chờ tải file — dấu tạm) + Chốt cả ca + Đồng ý thừa (anh Tiến 10/12)
    { const nc = (r) => r.querySelector('button.ch[data-ck^="blc:"]'), nh = (r) => r.querySelector('button[data-hoan^="blc:"]'), dc = (c) => $$('#bln-bang .bln-ca').find((x) => x.dataset.ca === c)?.nextElementSibling?.querySelector('tr.cs'), o = () => $(`#bln-cal button[data-d="${day}"]`);
      const so0 = txt($('#bln-so')), xong0 = [...(window.__BCH_XONG[month] || [])], at0 = window.__BCH_FILE[month].luong.at;
      const hop = () => $('#bln-hop'), chon = async (nut, theo) => { nut.click(); await wait(() => hop(), 50); const t = txt(hop()); hop().querySelector(`button[data-hop="${theo}"]`).click(); await wait(() => !hop(), 50); await sleep(250); return t; };   // bấm Chốt → bảng giờ hai bên → chọn theo web / theo HRM
      ok(nc(row(H)) && nc(row(A)) && !nc(row(K)) && !nc(row(B)) && !nc(row(M)) && dc('Sáng').querySelector('button[data-chotca]')?.dataset.chotca.split(',').length === 2, '14e. dòng đỏ / vàng có nút Chốt, dòng khớp không có; khối có 2 dòng chưa chốt có nút Chốt cả ca');
      const kc = nc(row(H)).dataset.ck; nc(row(H)).click(); await wait(() => hop(), 50);
      ok(hop() && $$('#bln-hop tr[data-hk]').length === 1 && /06:45 – 12:30/.test(txt(hop())) && /07:19 – 12:31/.test(txt(hop())) && /5,75/.test(txt(hop())) && /5,18/.test(txt(hop())) && /115\.000/.test(txt(hop())) && /103\.600/.test(txt(hop())) && /Giờ tính lương lệch 0,57 giờ/.test(txt(hop())) && hop().querySelector('button[data-hop="web"]') && hop().querySelector('button[data-hop="hrm"]') && !nh(row(H)), '14e2. bấm Chốt: mở bảng giờ hai bên (web cạnh HRM: vào – ra, giờ, lương) + hai nút Chốt theo web / Chốt theo HRM; chưa lưu gì');
      hop().querySelector('button[data-hop="huy"]').click(); await wait(() => !hop(), 50); ok(!hop() && nc(row(H)) && !(window.__BCH_XONG[month] || []).includes(kc), '14e3. Huỷ: đóng bảng, không đổi gì');
      await chon(nc(row(H)), 'web');
      ok(nh(row(H)) && !nc(row(H)) && row(H).dataset.tt === 'chot' && !row(H).classList.contains('l') && /Đã chốt theo web/.test(txt(row(H))) && row(H).dataset.chot === 'web' && /Giờ tính lương lệch 0,57 giờ/.test(txt(row(H))) && !row(H).querySelector('button[data-duyet^="bln:"]') && (window.__BCH_XONG[month] || []).includes(kc), '14f. bấm Chốt: lưu lên máy chủ, dòng hết đỏ, ghi "Đã chốt" + nút Hoàn tác, chữ lệch cũ vẫn xem được');
      ok(/1 dòng đã chốt chờ tải file/.test(txt($('#bln-so'))) && !o().classList.contains('l') && o().classList.contains('p') && !dc('Sáng').querySelector('button[data-chotca]') && /1 dòng đã chốt/.test(txt(dc('Sáng'))), '14g. dòng đầu trang đếm dòng đã chốt; ô ngày hết đỏ (còn vàng vì dòng thiếu phiếu chưa chốt)');
      await di(`${url}&ngay=${day}`, '#bln'); ok(nh(row(H)) && row(H).dataset.chot === 'web', '14h. mở lại trang: dấu Chốt còn nguyên');
      nh(row(H)).click(); await wait(() => nc(row(H)), 50); await sleep(200);
      ok(nc(row(H)) && row(H).classList.contains('l') && !row(H).dataset.chot && !(window.__BCH_XONG[month] || []).includes(kc) && txt($('#bln-so')) === so0, '14i. Hoàn tác: đỏ lại như cũ');
      { const t = await chon(dc('Sáng').querySelector('button[data-chotca]'), 'web'); ok(/Chốt 2 dòng/.test(t) && new RegExp(H.code).test(t) && new RegExp(A.code).test(t), '14j0. Chốt cả ca: bảng giờ liệt kê đủ các dòng đỏ / vàng của khối'); }
      ok(nh(row(H)) && nh(row(A)) && row(A).dataset.tt === 'chot' && dc('Sáng').querySelector('[data-chothet]') && /đã chốt hết \(2 dòng\)/.test(txt(dc('Sáng'))) && o().classList.contains('c') && /đã chốt/.test(txt(o())) && /2 dòng đã chốt chờ tải file/.test(txt($('#bln-so'))), '14j. Chốt cả ca: mọi dòng đỏ / vàng của khối thành đã chốt; ô ngày chuyển xanh nhạt "đã chốt"');
      window.__BCH_FILE[month].luong.at = '2026-11-06 10:00:00'; await di(`${url}&ngay=${day}`, '#bln');   // tải file HRM mới = dấu giờ file đổi
      ok(nc(row(H)) && nc(row(A)) && row(H).classList.contains('l') && !row(H).dataset.chot && txt($('#bln-so')) === so0 && nc(row(H)).dataset.ck !== kc, '14k. tải file HRM mới: dấu Chốt cũ tự hết, dòng còn lệch đỏ lại');
      // Chốt theo HRM: HRM đúng, để nguyên — dấu giữ cả khi tải file mới
      { const kh = () => (window.__BCH_XONG[month] || []).find((k) => k.startsWith('blh:')), hh = (r) => r.querySelector('button[data-hoan^="blh:"]');
        await chon(nc(row(H)), 'hrm');
        ok(hh(row(H)) && row(H).dataset.chot === 'hrm' && row(H).dataset.tt === 'chot' && /Đã chốt theo HRM/.test(txt(row(H))) && /HRM đúng, để nguyên/.test(txt(row(H))) && kh() && /1 dòng đã chốt theo HRM/.test(txt($('#bln-so'))) && !/chờ tải file/.test(txt($('#bln-so'))) && /5,75/.test(txt(row(H).querySelectorAll('td')[2])), '14k2. Chốt theo HRM: lưu khoá riêng, dòng ghi "Đã chốt theo HRM", giờ công web KHÔNG đổi');
        window.__BCH_FILE[month].luong.at = '2026-11-07 11:00:00'; await di(`${url}&ngay=${day}`, '#bln');
        ok(hh(row(H)) && row(H).dataset.chot === 'hrm' && nc(row(A)), '14k3. tải file HRM mới: dấu Chốt theo HRM vẫn giữ (dòng khác chưa chốt vẫn có nút)');
        hh(row(H)).click(); await wait(() => nc(row(H)), 50); await sleep(200); ok(nc(row(H)) && row(H).classList.contains('l') && !kh(), '14k4. Hoàn tác Chốt theo HRM: đỏ lại'); }
      window.__BCH_FILE[month].luong.at = at0; window.__BCH_XONG[month] = xong0;
      const db0 = window.__BLN_DB; window.__BLN_DB = db0.map((x) => (x.shift === 'Chiều' ? { ...x, need: 0 } : x)); await di(`${url}&ngay=${day}`, '#bln');   // ca Chiều: định biên 0, có 1 người → thừa 1
      const nt = () => dc('Chiều').querySelector('button[data-tk^="bld:"]'), ht = () => dc('Chiều').querySelector('button[data-hoan^="bld:"]');
      ok(nt() && /Đồng ý thừa/.test(txt(nt())) && dc('Chiều').querySelector('[data-db]').dataset.db === 'thua' && o().querySelector('.bln-db.thua') && /Chiều thừa 1/.test(txt($('#bln-db-ngay'))), '14l. ca thừa người: nhãn thừa + nút "Đồng ý thừa"');
      const kt = nt().dataset.tk; nt().click(); await wait(() => ht(), 50); await sleep(200);
      ok(ht() && !nt() && dc('Chiều').querySelector('[data-db]').dataset.db === 'thua-ok' && /thừa 1 · anh đã đồng ý/.test(txt(dc('Chiều'))) && !o().querySelector('.bln-db.thua') && !/thừa/.test(txt($('#bln-db-ngay'))) && /thiếu 1/.test(txt(o())) && (window.__BCH_XONG[month] || []).includes(kt), '14m. bấm Đồng ý thừa: lưu lên máy chủ, ca đó không báo thừa nữa ở bảng và ở lịch (ca thiếu vẫn báo)');
      ht().click(); await wait(() => nt(), 50); await sleep(200); ok(nt() && o().querySelector('.bln-db.thua'), '14n. Hoàn tác: báo thừa lại');
      // ca thiếu người cũng đồng ý được (anh Tiến 10/12: "cho ca đồng ý thiếu nữa") — ca Sáng đang thiếu 1
      { const ns = () => dc('Sáng').querySelector('button[data-tk^="bld:"]'), hs = () => dc('Sáng').querySelector('button[data-hoan^="bld:"]');
        ok(ns() && /Đồng ý thiếu/.test(txt(ns())) && /:100[1-9]$/.test(ns().dataset.tk) && ns().dataset.tk !== kt && o().querySelector('.bln-db.thieu'), '14n2. ca thiếu người: nhãn thiếu + nút "Đồng ý thiếu" (khoá riêng với khoá thừa)');
        const ks = ns().dataset.tk; ns().click(); await wait(() => hs(), 50); await sleep(200);
        ok(hs() && !ns() && dc('Sáng').querySelector('[data-db]').dataset.db === 'thieu-ok' && /thiếu 1 · anh đã đồng ý/.test(txt(dc('Sáng'))) && !o().querySelector('.bln-db.thieu') && !/thiếu/.test(txt($('#bln-db-ngay'))) && o().querySelector('.bln-db.thua') && (window.__BCH_XONG[month] || []).includes(ks), '14n3. bấm Đồng ý thiếu: lưu lên máy chủ, ca đó không báo thiếu nữa ở bảng và ở lịch (ca thừa chưa đồng ý vẫn báo)');
        hs().click(); await wait(() => ns(), 50); await sleep(200); ok(ns() && o().querySelector('.bln-db.thieu') && /Sáng thiếu 1/.test(txt($('#bln-db-ngay'))), '14n4. Hoàn tác: báo thiếu lại'); }
      window.__BLN_DB = db0; window.__BCH_XONG[month] = xong0; await di(`${url}&ngay=${day}`, '#bln'); ok(txt($('#bln-so')) === so0 && !$('#bln-bang [data-chot]'), '14o. trả lại như trước'); }
    // 14p. Lela Box: web không có phiếu ca, HRM có chấm công → dòng cơ sở đếm người theo HRM, ghi rõ chỉ xem (anh Tiến 10/12)
    { const F = window.__BCH_FILE[month].luong.data, goc = F.ca.find((x) => x.d === day && x.vao), them = { ...goc, cs: 'LELA WORKING BOX', tenCa: 'Ca tối', tg: '17:30 - 23:00', vao: '17:31', ra: '23:00', gio: 5.5 };
      F.ca.push(them); await di(`${url}&ngay=${day}`, '#bln');
      const b = $$('#bln-bang tr.cs').find((x) => x.dataset.cs === 'LLB');
      ok(b && /HRM 1 người đi làm/.test(txt(b)) && /web ghi 0/.test(txt(b)) && b.querySelector('[data-box]') && /chỉ xem, không so/.test(txt(b)) && !/khớp hết/.test(txt(b)) && !b.querySelector('[data-db]') && /chỉ HRM/.test(txt(b.nextElementSibling)) && b.nextElementSibling.dataset.tt === 'khongso', '14p. khối Lela Box: "HRM 1 người đi làm" (không ghi 0 người / khớp hết), không so định biên, dòng vẫn là chỉ xem');
      F.ca.splice(F.ca.indexOf(them), 1); await di(`${url}&ngay=${day}`, '#bln'); ok(!$$('#bln-bang tr.cs').some((x) => x.dataset.cs === 'LLB'), '14q. trả lại như trước'); }
    const o5 = $(`#bln-cal button[data-d="${day}"]`);
    ok(o5.classList.contains('l') && /1 lệch/.test(txt(o5)) && /2 ngày còn lệch \(3 dòng\)/.test(txt($('#bln-so'))) && /2 lệch/.test(txt($(`#bln-cal button[data-d="${kia}"]`))) && /2 dòng thiếu phiếu/.test(txt($('#bln-so'))) && /1 dòng lệch/.test(txt($('#bln-ngay-so'))), '15. lịch tháng: ngày lệch tô đỏ kèm số dòng (ngày kia: 2 ca HRM có mà web không ghi); dòng đầu trang đếm ngày lệch và dòng thiếu phiếu');
    ok(/Web 115\.000đ \| HRM 103\.600đ/.test(txt($('#bln-bang .bln-ca[data-ca="Sáng"]'))) && $$('#bln-tong tr').length === 2 && new RegExp(cs).test(txt($('#bln-tong'))), '16. thanh mỗi ca có tổng lương Web | HRM; bảng tổng cả ngày theo cơ sở');
    tran('16');
    // ---- Chỉ hiện dòng lệch
    $('#bln-chi').click(); await sleep(250);
    ok(row(H) && row(A) && !row(K) && !row(M) && !row(B) && $('#bln-chi').checked && /khớp hết \(đang ẩn dòng khớp\)/.test(txt($('#bln-bang .bln-ca[data-ca="Chiều"]'))), '17. Chỉ hiện dòng lệch: giấu dòng khớp / không so, ca khớp hết gọn thành một thanh');
    $('#bln-chi').click(); await sleep(250); ok(row(K) && row(M), '18. bỏ tích: hiện lại đủ nhân viên');
    // ---- ngày trước / ngày sau
    const ds = $$('#bln-cal button[data-d]').map((x) => x.dataset.d), i0 = ds.indexOf(day);
    if (i0 < ds.length - 1) { $('#bln-sau').click(); await sleep(250); ok(location.hash.includes(`ngay=${ds[i0 + 1]}`) && $('#bln-trong'), '19. Ngày sau: sang ngày kế, ngày không có ca ghi rõ'); $('#bln-truoc').click(); await sleep(250); }
    else { $('#bln-truoc').click(); await sleep(250); ok(location.hash.includes(`ngay=${ds[i0 - 1]}`) && $('#bln-trong'), '19. Ngày trước: lùi một ngày, ngày không có ca ghi rõ'); $('#bln-sau').click(); await sleep(250); }
    ok(location.hash.includes(`ngay=${day}`) && row(H), '20. quay lại đúng ngày');
    // ---- file khớp hết → ngày thành vàng (còn phiếu) ; file sai tháng
    dat('#bln-fl', tep('Bao-cao-moi.xlsx', sheets({ vaoH: '06:44', gioH: 5.75 }))); await wait(() => /Bao-cao-moi/.test(txt($('#bln-f-ok'))), 80); await sleep(300);
    const o6 = $(`#bln-cal button[data-d="${day}"]`);
    ok(row(H).dataset.tt === 'phieu' && o6.classList.contains('p') && /2 phiếu/.test(txt(o6)) && /1 ngày còn lệch \(2 dòng\)/.test(txt($('#bln-so'))), '21. tải lại file đã sửa: ngày đó hết lệch chấm công, chuyển vàng (còn phiếu chưa lập)');
    const [y, m] = month.split('-').map(Number), khac = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-10`;
    dat('#bln-fl', tep('Sai-thang.xlsx', { 'Lương theo ca': [dauCa, caH(H, khac, 'Ca Sáng', '06:45 - 12:30', '06:45', '12:30', 5.75)] })); await wait('#bln-f-lech', 80);
    ok($('#bln-f-lech') && window.__BCH_FILE[month].luong.ten === 'Bao-cao-moi.xlsx', '22. file sai tháng: báo rõ, không thay file đang lưu');
    // ---- mở lại trang: dùng file đã lưu ; máy chủ chưa có tệp 304 ; nút vào từ Đối soát lương HRM
    await di(`${url}&ngay=${day}`, '#bln'); ok($('#bln-f-ok') && row(H) && row(H).dataset.tt === 'phieu', '23. mở lại trang: tự dùng file đã lưu, mở đúng ngày trên địa chỉ');
    // ---- HRM có phiếu ở một ngày mà web không ghi gì cho người đó (lỗi 10/12: trang gãy "Có lỗi lạ" ở ngày như vậy)
    { const d2 = `${month}-${day.slice(8) === '02' ? '03' : '02'}`, F = window.__BCH_FILE[month].luong.data, cu = F.phieu;
      F.phieu = [...(cu || []), { cs: csH, ma: String(H.code), maGoc: String(H.code), nv: 'Hrm', ten: 'Phiếu thử', ghi: '', tru: true, loai: 'Phiếu trừ tiền', ngay: d2, tien: 30000 }];
      await di(`${url}&ngay=${d2}`, '#bln'); await sleep(200); const x = $(`#bln-bang tr[data-nv="${H.code}"]`);
      ok(!!$('#bln-bang') && !!x && /không theo ca/.test(txt(x)) && /web không ghi gì ngày này/.test(txt(x)) && x.nextElementSibling?.matches('tr.phieu.tr') && /Phiếu trừ HRM/.test(txt(x.nextElementSibling)) && /30\.000đ/.test(txt(x.nextElementSibling)), '23b. HRM có phiếu ở ngày web không ghi gì cho người đó: trang vẫn mở, dòng ghi rõ web không có; phiếu hiện ở dòng riêng ngay dưới');
      F.phieu = cu; }
    window.__BCH_FILE[month].luong.data.coTien = false; await di(`${url}&ngay=${day}`, '#bln'); ok($('#bln-f-cu') && /chưa có phần tiền/.test(txt($('#bln-f-cu'))), '24. file lưu từ trước (chưa có phần tiền): nhắc chọn lại file một lần'); window.__BCH_FILE[month].luong.data.coTien = true;
    // ---- 24b. mỗi phiếu cộng / trừ của HRM tách thành một dòng riêng ngay dưới người đó (anh Tiến 10/12)
    { const dauPh = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'];
      const ph = (e, tru, tien, ten, ghi = '') => ['00' + e.code, 'Hrm', tru ? 'Phiếu trừ tiền' : 'Phiếu cộng tiền', ten, 'Ngày cụ thể', csH, dmy(day), tien, ghi];
      dat('#bln-fl', tep('Bao-cao-phieu.xlsx', { ...sheets({ vaoH: '06:44', gioH: 5.75 }), 'Phiếu cộng tiền, trừ tiền': [dauPh, ph(H, false, 115000, 'Làm hộ x2'), ph(H, true, 30000, 'Vỡ cốc', 'cốc thuỷ tinh')] }));
      await wait(() => /Bao-cao-phieu/.test(txt($('#bln-f-ok'))), 80); await sleep(300);
      const pr = $$(`#bln-bang tr.phieu[data-phieu="${H.code}"]`), cg = pr.find((x) => x.classList.contains('cg')), tr = pr.find((x) => x.classList.contains('tr'));
      ok(pr.length === 2 && cg && tr && cg.previousElementSibling === h() && /Phiếu cộng HRM/.test(txt(cg)) && /115\.000đ/.test(txt(cg)) && /Làm hộ x2/.test(txt(cg)) && /khớp cộng x2 của web/.test(txt(cg))
        && /Phiếu trừ HRM/.test(txt(tr)) && /30\.000đ/.test(txt(tr)) && /Vỡ cốc/.test(txt(tr)) && /cốc thuỷ tinh/.test(txt(tr)) && /web không có khoản tương ứng/.test(txt(tr)) && !/HRM: Phiếu/.test(txt(h())),
        '24b. mỗi phiếu HRM một dòng riêng ngay dưới người đó: cộng / trừ, số tiền, tên phiếu, ghi chú, khớp khoản nào của web; không còn lẫn trong ô ghi chú');
      tran('24b'); }
    // ---- 24c. thêm / sửa / xoá phiếu cộng / trừ nhập tay của web ngay trong bảng ca (anh Tiến 10/12)
    { const nut = () => h().querySelector('button[data-ktthem]'), dongKt = () => $$('#bln-bang tr.phieu.web');
      ok(nut() && nut().dataset.ktthem === String(H.id) && /\+ phiếu/.test(txt(nut())) && !dongKt().length, '24c-1. mỗi người có nút + phiếu; chưa có phiếu nhập tay nào');
      nut().click(); await wait('#bln-kt-f', 40);
      const f = $('#bln-kt-f'); f.querySelector('input[name=cong][value="0"]').checked = true; f.tien.value = '45000'; f.tien.dispatchEvent(new Event('input')); f.ly_do.value = 'Làm vỡ ly';
      f.querySelector('[type=submit]').click(); await wait(() => dongKt().length === 1, 60); await sleep(200);
      let k = dongKt()[0];
      ok(k && k.classList.contains('tr') && /Phiếu trừ web/.test(txt(k)) && /45\.000đ/.test(txt(k)) && /Làm vỡ ly/.test(txt(k)) && /HRM chưa có phiếu/.test(txt(k)) && k.querySelector('button[data-ktsua]') && k.querySelector('button[data-ktxoa]')
        && /Đã thêm phiếu/.test(txt($('#bln-fkq'))) && /45\.000/.test(txt(h().children[6])), '24c-2. thêm phiếu trừ: hiện một dòng riêng dưới người đó (số tiền, nội dung, HRM chưa có phiếu, nút Sửa / Xoá), cột Trừ của web cộng thêm');
      k.querySelector('button[data-ktsua]').click(); await wait('#bln-kt-f', 40);
      const f2 = $('#bln-kt-f'); ok(f2.tien.value === '45.000' && f2.ly_do.value === 'Làm vỡ ly' && f2.querySelector('input[name=cong][value="0"]').checked, '24c-3. Sửa: hộp mở sẵn số tiền, nội dung, cộng / trừ');
      f2.tien.value = '60000'; f2.tien.dispatchEvent(new Event('input')); f2.querySelector('[type=submit]').click(); await wait(() => /60\.000đ/.test(txt(dongKt()[0] || document.body)), 60); await sleep(200);
      ok(dongKt().length === 1 && /60\.000đ/.test(txt(dongKt()[0])), '24c-4. sửa số tiền: dòng đổi theo');
      if (window.__DUNG_CHUP) { window.__CHUP = true; await new Promise(() => {}); }   // chỉ dùng khi chụp hình cho anh xem
      const cf = window.confirm; window.confirm = () => true; dongKt()[0].querySelector('button[data-ktxoa]').click(); await wait(() => !dongKt().length, 60); window.confirm = cf; await sleep(200);
      ok(!dongKt().length && /Đã xoá phiếu/.test(txt($('#bln-fkq'))), '24c-5. Xoá: hỏi lại rồi xoá, dòng biến mất');
      tran('24c'); }
    // ---- 27. Theo nhân viên: tổng tháng mỗi người, mở từng ca, hàng lọc, tìm, bấm ngày → bảng ngày (anh Tiến chốt 10/12)
    { await di(`${url}&ngay=${day}`, '#bln'); $('#bln-xem-nv').click(); await wait('#bln-nv', 40); await sleep(150);
      const dongs = () => $$('#bln-nv tr[data-nvg]'), dH = () => dongs().find((x) => txt(x.querySelector('td')).startsWith(`${H.code} – `)), tong = dongs().length;
      ok($('#bln-nv') && !$('#bln-lich') && location.hash.includes('xem=nv') && $('#bln-xem-nv').classList.contains('on') && tong >= 3 && dH() && dH().children.length === 17 && /Phụ cấp ca/.test(txt($('#bln-nv'))) && /Chênh/.test(txt($('#bln-nv'))) && $('#bln-nv tr.tg'), '27a. bấm Theo nhân viên: mỗi người một dòng tổng tháng (17 cột: web, HRM, phụ cấp ca riêng, Chênh, Còn việc), có dòng cộng; địa chỉ nhớ xem=nv');
      ok(/25\.000/.test(txt(dH().children[13])) && /30\.000/.test(txt(dH().children[12])), '27b. dòng tổng của người: phụ cấp ca HRM ở cột riêng, phiếu trừ HRM ở cột Trừ');
      { const dK = () => dongs().find((x) => txt(x.querySelector('td')).startsWith(`${K.code} – `));   // 27j–27m. Quên chấm công (anh Tiến chốt 11/12)
        ok(dK() && /1 lần/.test(txt(dK().children[14])) && /20\.000/.test(txt(dK().children[14])) && /quên chấm công 1 lần \(20\.000đ\)/.test(txt($('#bln-nv-so'))) && !/lần/.test(txt(dH().children[14])) && !$('#bln-nv-quen-cu'), '27j. cột Quên CC: người quên check-out ghi 1 lần · 20.000; dòng tiêu đề ghi tổng số lần quên');
        const x = $('#bln-nv select[data-loc="quen"]'); x.value = 'co'; x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150);
        ok(dongs().length === 1 && dK() && /Quên chấm công/.test(txt($('#bln-nv-so'))), '27k. lọc Quên CC = Có: chỉ còn người có quên chấm công');
        dK().querySelector('td').click(); await wait(() => dK()?.classList.contains('mo'), 40); await sleep(100);
        ok(dK().nextElementSibling?.querySelector('[data-quen="out"]') && /quên ra/.test(txt(dK().nextElementSibling)), '27l. mở người đó: ca bị phạt có nhãn "quên ra" (quên check-out)');
        $('#bln-nv-bo').click(); await sleep(150); dK().querySelector('td').click(); await sleep(150); }
      dH().querySelector('td').click(); await wait(() => dH()?.classList.contains('mo'), 40); await sleep(100);
      const ca1 = dH().nextElementSibling;
      ok(ca1?.classList.contains('nvca') && ca1.querySelector(`a[data-den="${day}"]`), '27c. bấm tên: mở từng ca của người đó ngay bên dưới, có ngày bấm được');
      const chon = async (k, v) => { const x = $(`#bln-nv select[data-loc="${k}"]`); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); };
      await chon('hTru', 'co');
      ok(dongs().length >= 1 && dongs().length < tong && dH() && /đang lọc: Trừ HRM/.test(txt($('#bln-nv-so'))) && $('#bln-nv select[data-loc="hTru"]').classList.contains('dang') && $('#bln-nv-bo'), '27d. lọc Trừ HRM = Có: chỉ còn người có phiếu trừ HRM, dòng tiêu đề ghi đang lọc, có "bỏ lọc"');
      await chon('hTru', 'khong'); ok(!dH() && dongs().length + 1 <= tong, '27e. Trừ HRM = Không có: người có phiếu trừ biến mất');
      await chon('viec', 'chot'); await chon('chenh', 'nhieu'); await chon('pc', 'co'); await chon('wCong', 'co');
      ok(dongs().length === 0 ? !!$('#bln-nv-trong') : true, '27f. lọc ra không còn ai: báo "Không có ai khớp bộ lọc", bảng không vỡ');
      $('#bln-nv-bo').click(); await sleep(150); ok(dongs().length === tong && !$('#bln-nv-bo') && !$('#bln-nv select.dang'), '27g. bỏ lọc: hiện lại đủ người');
      const q = $('#bln-nv-q'); q.value = H.name; q.dispatchEvent(new Event('input', { bubbles: true })); await sleep(150);
      ok(dH() && dongs().every((x) => txt(x.querySelector('td')).includes(H.name)) && document.activeElement !== null && $('#bln-nv-q').value === H.name, '27h. ô tìm theo tên: chỉ còn người khớp, chữ đang gõ giữ nguyên');
      tran('27'); dH().nextElementSibling.querySelector(`a[data-den="${day}"]`).click(); await wait('#bln-bang', 40); await sleep(150);
      ok($('#bln-bang') && !$('#bln-nv') && !location.hash.includes('xem=nv') && location.hash.includes(`ngay=${day}`) && $('#bln-xem-ngay').classList.contains('on'), '27i. bấm ngày ở dòng ca: sang bảng ngày đó (Theo ngày)');
      ok(row(K)?.querySelector('[data-quen="out"]') && !row(H)?.querySelector('[data-quen]') && !$('#bln-f-quen'), '27m. bảng ngày: dòng ca quên check-out có nhãn đỏ, ca khác không có');
      window.__BCH_FILE[month].luong.data.coQuen = false; await di(`${url}&ngay=${day}&xem=nv`, '#bln-nv'); await sleep(150);
      ok($('#bln-nv-quen-cu') && /tải lại file Báo cáo lương/.test(txt($('#bln-nv-quen-cu'))) && $('#bln-f-quen'), '27n. file lưu trước khi tách quên chấm công: nhắc tải lại file một lần');
      window.__BCH_FILE[month].luong.data.coQuen = true; }
    // ---- 28. thay trang Đối soát lương HRM cũ (anh Tiến chốt 11/12, tệp 307)
    { await di(`${url}&ngay=${day}`, '#bln-cuoi'); const xong = () => window.__BCH_XONG[month] || [];
      ok($('#bln-cuoi #bln-xuat') && $('#bln-cuoi #bln-chot') && !$('#bln-x-khoa') && $('#bln-x-nhac') && /dòng đỏ chưa Duyệt \/ Chốt/.test(txt($('#bln-x-nhac'))) && /vẫn tải được/.test(txt($('#bln-x-nhac'))) && $('#bln-x-het') && !$('#bln-x-zip'), '28a. khung Cuối tháng: Xuất file phiếu + Chốt tháng; còn dòng đỏ chỉ nhắc vàng, không chặn (anh Tiến 11/12); chưa tích phiếu nào thì chưa có nút tải');
      const dyA = () => row(A).querySelector('input[data-dy]');
      ok(dyA() && !dyA().checked && /đồng ý lập/.test(txt(dyA().closest('label'))) && !row(K).querySelector('input[data-dy]'), '28b. dòng vàng có ô "đồng ý lập" cạnh phiếu HRM chưa có; dòng khớp không có');
      const kA = dyA().dataset.dy; dyA().click(); await wait(() => dyA()?.checked, 50); await sleep(150);
      ok(dyA().checked && xong().includes(kA) && /1 phiếu đã tích/.test(txt($('#bln-x-so'))) && $('#bln-x-zip') && !$('#bln-x-zip').disabled && $('#bln-x-nhac') && /Tải tất cả/.test(txt($('#bln-x-zip'))) && !$('#bln-cuoi button[data-tai]'), '28c. tích: lưu lên máy chủ, file phiếu có 1 phiếu, chỉ một nút "Tải tất cả" — còn dòng đỏ vẫn bấm được (anh Tiến 11/12), chỉ nhắc vàng');
      // Bù vào web: A, B có ca trên HRM ngày khác (kia) mà web không ghi đi làm — đây cũng là 2 dòng đỏ đang chặn xuất file
      await bam(kia); await sleep(150); const bu = (e) => row(e)?.querySelector('button[data-bu]'), so = (window.__BU?.[month] || []).length;
      ok(bu(A) && /Bù vào web/.test(txt(bu(A))) && new RegExp(`^lc:${A.id}:${kia.replace(/-/g, '')}:\\d+$`).test(bu(A).dataset.bu), '28g. dòng "HRM có công, web không ghi đi làm" có nút Bù vào web (khoá như trang cũ)');
      bu(A).click(); await wait('#bln-bu-loi', 50); ok($('#bln-bu-loi') && /chưa chốt/.test(txt($('#bln-bu-loi'))) && bu(A), '28h. ca web ngày đó chưa chốt: máy chủ chặn, báo rõ, dòng giữ nguyên');
      const rk = { ...rep, id: 930491, work_date: kia }; T.shift_reports.push(rk); bu(A).click(); await wait(() => row(A)?.querySelector('[data-dabu]'), 80); await sleep(200);
      ok(row(A)?.querySelector('[data-dabu]') && row(A).querySelector('button[data-bobu]') && !bu(A) && (window.__BU?.[month] || []).length === so + 1 && $('#bln-bu-ok'), '28i. chốt ca rồi bấm Bù: web ghi người này đi làm ca đó, dòng hiện "đã bù từ HRM" + nút Bỏ bù');
      bu(B).click(); await wait(() => row(B)?.querySelector('[data-dabu]'), 80); await wait(() => !$('#bln-x-nhac'), 50); await sleep(150);
      { let ten = ''; const goc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) ten = this.download; else goc.call(this); };
        ok(!$('#bln-x-khoa') && !$('#bln-x-nhac') && $('#bln-x-zip') && !$('#bln-x-zip').disabled, '28d. hết dòng đỏ: hết dòng nhắc, nút Tải tất cả sáng');
        $('#bln-x-zip').click(); await wait(() => ten, 80); HTMLAnchorElement.prototype.click = goc;
        ok(ten === `Phieu-HRM-${month}.zip`, '28e. bấm Tải tất cả: tải về một file nén Phieu-HRM-<tháng>.zip'); }
      for (const e of [B, A]) { row(e).querySelector('button[data-bobu]').click(); await wait(() => bu(e), 80); await sleep(150); }
      ok(bu(A) && bu(B) && (window.__BU?.[month] || []).length === so && $('#bln-x-nhac') && $('#bln-x-zip') && !$('#bln-x-zip').disabled, '28j. Bỏ bù: về như trước, lại nhắc dòng đỏ nhưng nút Tải tất cả vẫn bấm được');
      T.shift_reports.splice(T.shift_reports.indexOf(rk), 1); await bam(day);
      dyA().click(); await wait(() => !dyA()?.checked, 50); await sleep(150);
      ok(!xong().includes(kA) && $('#bln-x-het'), '28f. bỏ tích: về như trước');
      // 29. thẻ "Phiếu sẽ tải": mọi phiếu HRM chưa có, tích tại chỗ, lọc, tích hết / bỏ hết (anh Tiến 11/12)
      { await di(`${url}&ngay=${day}&xem=phieu`, '#bln-pt'); await sleep(150);
        const dongs = () => $$('#bln-pt tr[data-pt-k]'), oA = () => $(`#bln-pt input[data-dy="${kA}"]`), chon = async (k, v) => { const x = $(`#bln-ptk select[data-pt="${k}"]`); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); };
        const tong = dongs().length;
        ok($('#bln-xem-phieu').classList.contains('on') && location.hash.includes('xem=phieu') && tong >= 1 && oA() && !oA().checked && /Vào file 0 phiếu/.test(txt($('#bln-pt-so'))) && $('#bln-pt-zip').disabled, '29a. thẻ Phiếu sẽ tải: liệt kê mọi phiếu HRM chưa có (cả chưa tích), chưa tích thì chưa có gì để tải');
        oA().click(); await wait(() => xong().includes(kA) && oA()?.checked, 60); await sleep(150);
        ok(xong().includes(kA) && oA().checked && /Vào file 1 phiếu/.test(txt($('#bln-pt-so'))) && !$('#bln-pt-zip').disabled && $('#bln-xem-phieu').classList.contains('on'), '29b. tích ngay trên bảng: lưu lên máy chủ (dùng chung dấu "đồng ý lập"), số phiếu vào file tăng, nút Tải sáng');
        await chon('tt', 'chua'); ok(!oA() && dongs().every((x) => !x.querySelector('input[data-dy]').checked) && /Đang hiện/.test(txt($('#bln-pt-loc'))), '29c. lọc Chưa tích: phiếu đã tích biến mất');
        $('#bln-pt-bo').click(); await sleep(150); ok(dongs().length === tong && !$('#bln-pt-bo'), '29d. bỏ lọc: hiện lại đủ phiếu');
        const coThe = () => $$('#bln-pt tr[data-pt-k]:not(.l) input[data-dy]');
        const bam = async (id, chu) => { $(id).click(); await wait(() => $('#bln-pt-ok') && chu.test(txt($('#bln-pt-ok'))), 100); await sleep(150); };
        await bam('#bln-pt-bohet', /bỏ tích/);
        ok(coThe().length >= 1 && coThe().every((c) => !c.checked && !xong().includes(c.dataset.dy)) && !xong().includes(kA) && $('#bln-pt-zip').disabled, '29e. Bỏ tích phiếu đang hiện: lưu lên máy chủ, ô nào cũng bỏ tích');
        await bam('#bln-pt-tichhet', /Đã tích/);
        ok(coThe().every((c) => c.checked && xong().includes(c.dataset.dy)) && $('#bln-pt-tichhet').disabled && !$('#bln-pt-zip').disabled, '29f. Tích hết phiếu đang hiện: lưu hết lên máy chủ, ô nào cũng tích, nút Tải sáng');
        { let ten = ''; const goc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) ten = this.download; else goc.call(this); };
          $('#bln-pt-zip').click(); await wait(() => ten, 80); HTMLAnchorElement.prototype.click = goc;
          ok(ten === `Phieu-HRM-${month}.zip`, '29h. bấm Tải tất cả ở thẻ Phiếu sẽ tải: tải về file nén Phieu-HRM-<tháng>.zip'); }
        await bam('#bln-pt-bohet', /bỏ tích/); ok(!xong().includes(kA), '29g. bỏ tích lại: về như trước');
        tran('29'); }
      // Ghép mã thử việc: Z có ca web, mã không có trên HRM; trên HRM có mã 777 cùng tên
      const Z = E[5], caZ = ca(Z, { ca: 'Chiều', in: '12:30', out: '17:30', gio: 5, r: rep.id + 1 }); window.__BLN_CA.push(caZ); window.__BCH_FILE[month].luong.data.nv['777'] = { ma: '777', ten: Z.name, email: '', luong: {}, ngay: {} };
      await di(`${url}&ngay=${day}`, '#bln-ghep'); const gz = () => $(`#bln-ghep tr[data-ghep="${Z.id}"]`);
      ok(gz() && gz().querySelector('select').value === '777' && /trùng tên/.test(txt(gz())) && /chưa có ca trên HRM/.test(txt(gz().querySelector('select option[value="777"]'))), '28k. khung Ghép mã thử việc: người có ca web mà mã không có trên HRM, gợi ý sẵn mã HRM trùng tên');
      gz().querySelector('button[data-ghepok]').click(); await wait(() => $(`#bln-ghep [data-ghepda="${Z.id}"]`), 80); await sleep(200);
      ok(window.__GHEP?.[Z.id] === '777' && !gz() && /→ HRM 777/.test(txt($(`#bln-ghep [data-ghepda="${Z.id}"]`))) && $(`#bln-bang [data-maweb="${Z.code}"]`) && row({ code: '777' }), '28l. bấm Ghép: lưu lên máy chủ, dòng của người đó so theo mã HRM 777, có nhãn "mã web …"');
      $(`#bln-ghep button[data-ghepbo="${Z.id}"]`).click(); await wait(() => gz(), 80); await sleep(200);
      ok(!window.__GHEP?.[Z.id] && gz() && !$('#bln-bang [data-maweb]'), '28m. Bỏ ghép: về như trước');
      window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caZ); delete window.__BCH_FILE[month].luong.data.nv['777'];
      // Chốt bảng công tháng: tháng đang chạy thì chưa chốt được; tháng đã chốt — Chủ có Mở lại, Quản lý tổng không; hết nút Bù
      await di(`${url}&ngay=${day}`, '#bln-chot'); ok($('#bln-chot-chua') && !$('#bln-chot-btn') && $$('#bln-chot-kt > div').length === 4, '28n. Chốt tháng: tháng đang chạy chỉ hiện bảng nhắc, chưa có nút Chốt');
      window.__LUONG = { ...(window.__LUONG || {}), [month]: { qua_han: true, mo: false } }; await di(`${url}&ngay=${kia}`, '#bln-chot');
      ok($('#bln-chot-da') && (role === 'chu' ? !!$('#bln-chot-mo') : !$('#bln-chot-mo') && /nhờ Chủ mở lại/.test(txt($('#bln-chot-da')))) && !$('#bln button[data-bu]'), `28o. tháng đã chốt: báo đã chốt, ${role === 'chu' ? 'Chủ có nút Mở lại' : 'Quản lý tổng không có nút Mở lại'}; không còn nút Bù vào web`);
      if (role === 'chu') { $('#bln-chot-mo').click(); await wait('#bln-mo-f', 30); const fm = $('#bln-mo-f'); fm.why.value = 'sửa thử'; fm.requestSubmit(); await wait(() => $('#bln-chot-dangmo'), 80); await sleep(200);
        ok($('#bln-chot-dangmo') && /sửa thử/.test(txt($('#bln-chot-dangmo'))) && window.__LUONG[month].mo === true, '28p. Chủ bấm Mở lại (ghi lý do): tháng mở lại, khung báo đang mở lại kèm lý do'); }
      delete window.__LUONG[month]; tran('28'); }
    // 30. (16/12, anh chốt "làm cả 2 trang") dòng chi tiết HRM ngay dưới số HRM — file mới có cột Số giờ đi muộn / Nguồn / Người sửa / Ngày sửa / Lý do chỉnh sửa (như sheet Lương theo ca)
    { const { docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'), F0 = window.__BCH_FILE[month].luong.data;
      await di(`${url}&ngay=${day}`, '#bln-bang'); ok(!!h() && !$('#bln-bang tr.hctr'), '30. file HRM cũ (không có cột chi tiết): không có dòng chi tiết');
      const them = ['Số giờ đi muộn', 'Nguồn', 'Người sửa', 'Ngày sửa', 'Lý do chỉnh sửa'], S = sheets();
      S['Lương theo ca'] = S['Lương theo ca'].map((x, i) => (!i ? [...x, ...them] : i === 1 ? [...x, '0:34:00', 'Quản lý bổ sung chấm công - Nhân viên quên checkout', 'Quản Lý Thử', dmy(day), 'quên bấm ra'] : [...x, '', 'Nhân viên tự chấm công', null, null, null]));
      window.__BCH_FILE[month].luong.data = docLuongHrm(S); await di(`${url}&ngay=${day}`, '#bln-bang');
      const d = (e) => row(e)?.nextElementSibling, ct = (e) => d(e)?.querySelector('.hct');
      ok(d(H)?.matches(`tr.hctr[data-hct="${H.code}"]`) && !!d(H).querySelector('td.h[colspan="6"] .hct') && /Ca Sáng · lịch 06:45–12:30/.test(txt(ct(H))) && /đi muộn 34 phút/.test(txt(ct(H))) && /30\.000/.test(txt(ct(H))),
        `30a. ngay dưới dòng người: dòng chi tiết HRM trải 6 cột HRM — ca + lịch, đi muộn bao lâu, tiền phạt (${txt(ct(H))})`);
      ok(/đã sửa/.test(txt(ct(H))) && /Quản Lý Thử/.test(txt(ct(H))) && /lý do: quên bấm ra/.test(txt(ct(H))) && !/wifi|lương cơ bản/i.test(txt($('#bln-bang'))), '30b. ca quản lý sửa: nhãn "đã sửa", người sửa, lý do; không ghi lương cơ bản / wifi');
      ok(d(K)?.matches('tr.hctr') && /Ca chiều · lịch 12:30–17:30/.test(txt(ct(K))) && /quên check-out/.test(txt(ct(K))) && /tự chấm công/.test(txt(ct(K))) && !/đã sửa/.test(txt(ct(K))), `30c. ca tự chấm công: không có nhãn đã sửa, có phạt quên check-out (${txt(ct(K))})`);
      ok(!row(A)?.nextElementSibling?.matches('tr.hctr') && !row(M)?.nextElementSibling?.matches('tr.hctr'), '30d. dòng không có ca HRM (nghỉ / trả ngoài): không có dòng chi tiết');
      tran('30'); window.__BCH_FILE[month].luong.data = F0; }
    window.__BLN_CU = true; await di(url, '#bln'); ok($('#bln-loi') && !$('#bln-bang'), '25. máy chủ chưa có tệp 304: báo lỗi rõ, trang không vỡ'); window.__BLN_CU = false; tran('25');
    await di(`#/quan-ly/chot-thang/hrm?thang=${month}`, '#bln');
    ok($('#bln') && !$('#bch') && location.hash.startsWith(`#/quan-ly/chot-thang/luong-ngay?thang=${month}`) && /luong-ngay/.test($$('a').find((a) => txt(a) === 'Đối soát lương HRM')?.getAttribute('href') || ''), '26. đường trang Đối soát lương HRM cũ tự chuyển sang Bảng lương theo ngày (giữ tháng); mục menu "Đối soát lương HRM" trỏ sang trang mới');
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); }
  out.push({ route: 'bln304 ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
