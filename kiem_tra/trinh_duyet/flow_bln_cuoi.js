// Bài thử 19/12/2026 — Chốt tháng › Đối soát lương HRM: thẻ CUỐI THÁNG 4 bước (kế hoạch chốt lương theo ngày, phần việc 12 — bản thiết kế mục 7 "Cuối tháng").
// Dựng: ngày D của tháng trước đã chốt, hai bên khớp (H làm LHP, M làm HS). 5 khoản ngoài ca ngày DK: K1 máy đã lập, HRM có · K2 máy sẽ lập · K3 máy lỗi ·
// K4 chưa tích · K5 dấu tích cũ, không có việc máy (máy không lập → hiện như chưa tích; file dự phòng vẫn xuất).
// Kiểm: Q1 thêm khoản (ô "Đẩy lên HRM luôn" tích sẵn) → lưu rồi giao máy với mã HRM đúng · Q2 khoản đã lên HRM: ô khoá, không Sửa, Xoá hỏi lại
//       · Q3 bước 7: ô lệch hai dòng đỏ web / HRM + cột Vì sao · Q4 Chốt tháng mờ khi lệch, sáng khi khớp (chỉ Chủ) · Q5 file dự phòng chỉ có khoản chưa lên HRM
//       · Q6 không tràn ngang. Thêm: dải 4 bước, dòng Hằng ngày, chip, Thử lại việc lỗi, bỏ tích / tích, Kiểm tra.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_cuoi (role=qlt: không có nút Chốt tháng; role=ql: không vào được) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => { const rong = $$('#root *').filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.bln-cuon')).slice(0, 4).map((x) => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${[...x.classList].join('.')}`).join(' ');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth}${rong ? ' · rộng: ' + rong : ''})`); };
  window.__ERR = window.__ERR || []; const hoi = []; window.confirm = (m) => { hoi.push(String(m)); return true; };
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'bln_cuoi ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(600); return x; };
  const goi = (ten) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === ten).map((x) => x[2]);
  const chan = async (f, a, re) => { try { await (await import('../js/sb.js')).rpc(f, a); return false; } catch (e) { return re.test(e?.message || ''); } };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const soNgay = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate(), cuoi = `${month}-${String(soNgay).padStart(2, '0')}`;
    const ng = (n) => `${month}-${String(n).padStart(2, '0')}`, D = ng(10), DK = ng(28), dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&xem=cuoi`;
    if (role === 'ql') {
      await di(url, '#bln, #bln-chu, .card');
      ok(!$('#blc') && !$('#bln'), 'Q0a. Quản lý cơ sở: không mở được thẻ Cuối tháng');
      ok(await chan('app_bln_khoan_day', { p_id: 1, p_bat: true, p_viec: { ma: '1' } }, /không có quyền/i), 'Q0b. máy chủ chặn Quản lý cơ sở đẩy khoản lên HRM');
      tran('Q6'); xong(); return; }
    // ---- dữ liệu: ngày D (đã chốt bằng nút) — LHP Sáng: H · HS Sáng: M; hai bên khớp. Khoản ngoài ca đặt ngày DK (chưa chốt — khoản không theo ngày, R1)
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, M] = E, br = (c) => T.branches.find((b) => b.code === c);
    let rid = 951100;
    const rep = (d, cs, ca, staff) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: d, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d }; T.shift_reports.push(x);
      staff.forEach(([e, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: 1, time_in: vao, time_out: ra, absent_reason: null, cash_paid: null, role: null, note: null }));
      return x; };
    const S1 = rep(D, 'LHP', 'Sáng', [[H, '06:45', '12:30']]), S2 = rep(D, 'HS', 'Sáng', [[M, '06:45', '12:30']]);
    const ca = (e, rp) => ({ e: e.id, code: e.code, name: e.name, d: rp.work_date, cs: T.branches.find((b) => b.id === rp.branch_id).code, ca: rp.shift, in: '06:45', out: '12:30', r: rp.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
    window.__BLN_CA = [ca(H, S1), ca(M, S2)]; window.__BCH_TC = []; window.__BLN_CU = false; window.__BLN_DB = [];
    const KH = (id, e, cs, cong, tien, ly_do) => ({ id, e: e.id, d: DK, cs, cong, tien, ly_do, by: 'Chủ thử', at: `${ng(20)} 09:00:00` });
    const K1 = KH(951, H, 'LHP', true, 50000, 'thưởng chuyên cần'), K2 = KH(952, M, 'HS', false, 30000, 'làm vỡ cốc'), K3 = KH(953, H, 'LHP', true, 20000, 'hỗ trợ xăng'),
      K4 = KH(954, M, 'HS', true, 15000, 'thưởng doanh số'), K5 = KH(955, H, 'LHP', false, 10000, 'đi trễ họp');
    window.__BCH_KHOAN = [K1, K2, K3, K4, K5]; window.__BCH_KHOAN_ID = 960;
    window.__BCH_XONG = { [month]: ['dkt:951', 'dkt:952', 'dkt:953', 'dkt:955'] };
    const viec = (id, k, e, trang, o = {}) => ({ id, k: `kh:${k.id}`, loai: k.cong ? 'cong' : 'tru', nguon: 'kh', e: e.id, emp: e.id, ma: '00' + e.code, ten: e.name, ngay: k.d, ca: '', cs: k.cs, tien: k.tien, gc: k.ly_do, trang, tao_luc: `${ng(20)} 09:00:00`, ...o });
    window.__BLN = { ngay: { [D]: { chot: { luc: `${ng(11)} 09:00:00`, boi: 'Chủ thử', nguon: 'nut' }, da_chot: true, trang: 'khop' } }, so: {}, ls: {},
      may: { [DK]: [viec(961001, K1, H, 'da_thay', { lam_luc: `${ng(21)} 08:40:00`, thay_luc: `${ng(22)} 08:35:00` }), viec(961002, K2, M, 'cho'), viec(961003, K3, H, 'loi', { lam_luc: null, loi: 'Không thấy nhân viên trên HRM' })] } };
    delete (window.__LUONG || {})[month];
    // file Báo cáo lương HRM: hai ca khớp + phiếu cộng của K1 (máy đã lập)
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS, docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'); const { docTrang } = await import('../js/bang_cong_hrm.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const caH = (e, cs) => [dmy(D), 'T2', 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, HRM_CS[cs] || cs, 'Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:45', '12:30', 5.75, 115000, 0, 0, 0, 0, 115000];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const dauP = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Ngày áp dụng', 'Giá trị', 'Phạm vi', 'Ghi chú'];
    const phieu = (k, e) => ['00' + e.code, 'Hrm', k.cong ? 'Phiếu cộng tiền' : 'Phiếu trừ tiền', k.cong ? 'Thưởng' : 'Trừ', dmy(k.d), k.tien, HRM_CS[k.cs] || k.cs, `${k.ly_do} · M${k.id}`];
    const datF = async (ks, at) => { const wb = XL.utils.book_new();
      XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauCa, caH(H, 'LHP'), caH(M, 'HS')]), 'Lương theo ca');
      XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauNg]), 'Lương theo ngày');
      XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauP, ...ks.map(([k, e]) => phieu(k, e))]), 'Phiếu cộng tiền');
      const L = docLuongHrm(await docTrang(new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
      window.__BCH_FILE = { [month]: { luong: { data: L, ten: 'Bao-cao-luong.xlsx', n: 1, at, by: 'Máy' } } }; };
    await datF([[K1, H]], `${ng(22)} 08:31:00`);
    const dongK = (k) => $(`#blc-b6 tr[data-kh="${k.id ?? k}"]`), tren = (k) => txt(dongK(k)?.querySelector('.blc-tren')), oDay = (k) => $(`#blc-b6 input[data-day="${k.id ?? k}"]`);
    const oB7 = (cs, o) => $(`#blc-b7 tr[data-cs="${cs}"] td[data-o="${o}"]`), dongRed = (td) => (td ? $$('.red', td).map(txt) : []);
    // ================= A. thẻ Cuối tháng: dải 4 bước, dòng Hằng ngày, bảng khoản =================
    await di(url, '#blc');
    ok(!!$('#bln-cuoiw #blc') && $('#bln-xem-cuoi')?.classList.contains('on') && !$('#bln-ngay'), 'A1. địa chỉ &xem=cuoi mở thẻ Cuối tháng (#blc)');
    { const b = $$('#blc-dai [data-buoc]'), mau = Object.fromEntries(b.map((x) => [x.dataset.buoc, x.dataset.mau]));
      ok(b.map((x) => x.dataset.buoc).join() === '6,7,8,9' && mau[6] === 'tim' && mau[7] === 'cam' && mau[8] === 'xam' && mau[9] === 'xam'
        && /Anh tự bấm Gửi phiếu lương trên HRM — máy không bao giờ bấm\./.test(txt($('#blc-dai [data-buoc="9"]'))), `A2. dải 4 ô bước 6 · 7 · 8 · 9: tím · cam · xám · xám, bước 9 anh tự bấm (${b.map((x) => `${x.dataset.buoc}:${x.dataset.mau} ${txt(x)}`).join(' | ')})`); }
    ok(new RegExp(`Hằng ngày \\(bước 1 – 5\\): 1 / ${soNgay} ngày đã chốt · 1 ngày khớp`).test(txt($('#blc-hn'))) && /Cuối tháng còn \d+ việc/.test(txt($('#blc'))), `A3. dòng Hằng ngày + "Cuối tháng còn N việc" (${txt($('#blc-hn'))})`);
    ok(txt($('#blc-chip')) === '5 khoản · cộng 85.000 · trừ 40.000', `A4. chip trên bảng khoản (${txt($('#blc-chip'))})`);
    ok(tren(K1) === `✓ đã có trên HRM · máy lập ${dm(ng(21))}` && oDay(K1)?.checked && oDay(K1)?.disabled && !$('button[data-blcsua="951"]') && !!$('button[data-blcxoa="951"]'),
      `Q2a. khoản đã lên HRM: ô Đẩy lên HRM tích + khoá, không có Sửa, còn Xoá (${tren(K1)})`);
    ok(tren(K2) === 'máy sẽ lập ở lượt kế tiếp' && oDay(K2)?.checked && !oDay(K2)?.disabled && !!$('button[data-blcsua="952"]'), `A5. việc máy đang chờ: "máy sẽ lập ở lượt kế tiếp", ô tích bỏ được, có Sửa (${tren(K2)})`);
    ok(/Máy lỗi khi lập: Không thấy nhân viên trên HRM/.test(tren(K3)) && !!dongK(K3)?.querySelector('.blc-tren .red') && !!$('button[data-blclai="953"]'), `A6. việc máy lỗi: dòng đỏ ghi lý do + nút Thử lại (${tren(K3)})`);
    ok(tren(K4) === 'chưa tích — chỉ nằm trên web' && oDay(K4) && !oDay(K4).checked && tren(K5) === 'chưa tích — chỉ nằm trên web' && !oDay(K5)?.checked,
      `A7. chưa tích (cả dấu tích cũ không có việc máy): "chưa tích — chỉ nằm trên web", ô trống (${tren(K4)} · ${tren(K5)})`);
    ok(['Đẩy lên HRM', 'Nhân viên', 'Quán', 'Ngày', 'Nội dung', 'Số tiền', 'Trên HRM'].every((t) => $$('#blc-b6 th').some((th) => txt(th) === t)) && txt(dongK(K2)?.querySelector('[data-cot="nv"]')) === `${M.code} – ${M.name}`
      && txt(dongK(K2)?.querySelector('[data-cot="ngay"]')) === dm(DK), `A8. cột bảng khoản (${$$('#blc-b6 th').map(txt).join(' | ')})`);
    // ================= Q3. bước 7: ô lệch hai dòng đỏ, cột Vì sao =================
    { const td = oB7('HS', 'tru'), vi = txt($('#blc-b7 tr[data-cs="HS"] td[data-o="vi"]'));
      ok(JSON.stringify(dongRed(td)) === JSON.stringify(['web 1 phiếu · 30.000', 'HRM —']) && vi.includes(`Phiếu trừ: làm vỡ cốc (${M.code} – ${M.name}) chưa có trên HRM — máy sẽ lập (bước 6)`),
        `Q3a. HS · Phiếu trừ lệch: hai dòng đỏ web / HRM; Vì sao ghi khoản máy sẽ lập (${JSON.stringify(dongRed(td))} · ${vi})`);
      ok(txt(oB7('LHP', 'gio')) === '✓ 5,75' && !!oB7('LHP', 'gio')?.querySelector('.grn') && ['Quán', 'Người', 'Giờ chấm công', 'Phiếu cộng', 'Phiếu trừ', 'Phiếu phạt', 'Vì sao'].every((t) => $$('#blc-b7 th').some((th) => txt(th) === t)),
        `Q3b. ô khớp xanh "✓ 5,75"; đủ cột Quán · Người · Giờ · Phiếu cộng · Phiếu trừ · Phiếu phạt · Vì sao (${txt(oB7('LHP', 'gio'))})`);
      ok(!!$('#blc-b7 tr[data-cs="Cộng"]') && /HRM tự tính — không so/.test(txt($('#blc-b7'))) && !!$('#blc-kiem'), 'Q3c. bước 7 có dòng Cộng, chữ nhỏ "HRM tự tính — không so", nút Kiểm tra'); }
    // ================= Q4a. Chốt tháng: mờ khi bước 7 còn lệch (chỉ Chủ) =================
    if (role === 'chu') ok($('#blc-chot') && $('#blc-chot').classList.contains('blc-mo') && $('#blc-chot').getAttribute('aria-disabled') === 'true', `Q4a. bước 7 còn lệch: nút Chốt tháng mờ (${$('#blc-chot')?.className})`);
    else ok(!$('#blc-chot') && !!$('#bln-chot-chu'), 'Q4a. Quản lý tổng: không có nút Chốt tháng, có dòng "Chỉ Chủ chốt tháng"');
    // ================= Q5. file dự phòng: chỉ khoản chưa lên HRM (K5) — K1 đã có, K2 máy sẽ lập, K3 máy lỗi (R10), K4 chưa tích =================
    { const dt = $('#blc-xuat'); if (dt) dt.open = true; await sleep(150);
      let blob = null; const goc = URL.createObjectURL; URL.createObjectURL = (b) => { blob = b; return goc.call(URL, b); };
      $('#bln-x-zip')?.click(); await wait(() => blob, 100); URL.createObjectURL = goc;
      const ghi = [];
      if (blob) { await (await import('../js/ui.js')).loadScript('lib/jszip-3.10.1/jszip.min.js'); const z = await window.JSZip.loadAsync(blob);
        for (const f of Object.keys(z.files)) { const wb = XL.read(await z.file(f).async('arraybuffer'), { type: 'array' }), rows = XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
          for (const x of rows.slice(1)) if (x?.length) ghi.push(`${f.includes('cong') ? 'cộng' : 'trừ'}|${x[8]}|${x[9]}`); } }
      ok(JSON.stringify(ghi) === JSON.stringify(['trừ|10000|đi trễ họp']) && /2 phiếu do máy lập trên HRM/.test(txt($('#bln-x-bo'))),
        `Q5. file dự phòng chỉ có khoản chưa lên HRM, không có khoản máy đang lập / lỗi (${JSON.stringify(ghi)} · ${txt($('#bln-x-bo'))})`); }
    tran('Q6a. thẻ Cuối tháng');
    // ================= Q1. + Thêm khoản: khung ngay dưới bảng, ô Đẩy lên HRM luôn tích sẵn → lưu + giao máy với mã HRM đúng =================
    { $('#blc-them')?.click(); await wait('#blc-f', 30);
      const f = $('#blc-f'), nv = $('#blc-nv');
      ok(!!f && $('#blc-ngay')?.value === cuoi && $('#blc-day')?.checked === true && !!$('#blc-cs') && !!$('#blc-cong') && !!$('#blc-tien') && !!$('#blc-nd'),
        `Q1a. khung thêm khoản: ngày mặc định ngày cuối tháng, ô "Đẩy lên HRM luôn" tích sẵn (${$('#blc-ngay')?.value} · ${$('#blc-day')?.checked})`);
      if (nv) { nv.value = String(M.code); nv.dispatchEvent(new Event('input', { bubbles: true })); nv.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); }
      ok($('#blc-cs')?.value === 'HS', `Q1b. gõ mã nhân viên → tự điền quán người đó chấm công HRM nhiều nhất (${$('#blc-cs')?.value})`);
      const n0 = goi('app_bc_hrm_khoan_save').length; f?.requestSubmit(); await sleep(300);
      ok(goi('app_bc_hrm_khoan_save').length === n0 && /Ghi nội dung|Nhập số tiền/.test(txt($('#blc-f-loi'))), `Q1c. thiếu số tiền / nội dung: báo, không lưu (${txt($('#blc-f-loi'))})`);
      const cg = $('#blc-cong'); if (cg) { cg.value = '1'; cg.dispatchEvent(new Event('change', { bubbles: true })); }
      $('#blc-tien').value = '25000'; $('#blc-tien').dispatchEvent(new Event('input', { bubbles: true })); $('#blc-nd').value = 'thưởng thêm';
      const n1 = goi('app_bln_khoan_day').length; $('#blc-f')?.requestSubmit();
      await wait(() => goi('app_bln_khoan_day').length > n1 && !$('#blc-f'), 80); await sleep(400);
      const sv = goi('app_bc_hrm_khoan_save').slice(-1)[0] || {}, dy = goi('app_bln_khoan_day').slice(-1)[0] || {}, moi = (window.__BCH_KHOAN || []).find((k) => k.ly_do === 'thưởng thêm');
      ok(sv.p_id == null && sv.p_emp === M.id && sv.p_ngay === cuoi && sv.p_cs === 'HS' && sv.p_cong === true && sv.p_tien === 25000 && sv.p_ly_do === 'thưởng thêm',
        `Q1d. lưu khoản: app_bc_hrm_khoan_save đúng người, ngày cuối tháng, quán, cộng, tiền, nội dung (${JSON.stringify(sv)})`);
      ok(!!moi && dy.p_id === moi.id && dy.p_bat === true && dy.p_viec?.ma === '00' + M.code, `Q1e. ô Đẩy lên HRM luôn đang tích → app_bln_khoan_day(id mới, bật, mã HRM ${'00' + M.code}) (${JSON.stringify(dy)})`);
      ok(!!moi && tren(moi) === 'máy sẽ lập ở lượt kế tiếp' && oDay(moi)?.checked && txt($('#blc-chip')) === '6 khoản · cộng 110.000 · trừ 40.000',
        `Q1f. khoản mới hiện ngay: máy sẽ lập ở lượt kế tiếp, chip cộng thêm (${moi ? tren(moi) : 'không thấy'} · ${txt($('#blc-chip'))})`);
      const nTach = goi('app_bc_hrm_xong').filter((a) => /^dkt:/.test(String(a?.p_k || ''))).length;
      ok(nTach === 0, `Q1g. thêm khoản không tự tích dấu cũ qua app_bc_hrm_xong (R6) (${nTach})`); }
    // ---- Thử lại việc lỗi · bỏ tích · tích
    { const n = goi('app_bln_khoan_day').length; $('button[data-blclai="953"]')?.click(); await wait(() => goi('app_bln_khoan_day').length > n && tren(K3) === 'máy sẽ lập ở lượt kế tiếp', 60); await sleep(200);
      const a = goi('app_bln_khoan_day').slice(-1)[0] || {};
      ok(a.p_id === 953 && a.p_bat === true && a.p_viec?.ma === '00' + H.code && tren(K3) === 'máy sẽ lập ở lượt kế tiếp', `B1. Thử lại việc lỗi → app_bln_khoan_day(953, bật), máy sẽ lập lại (${JSON.stringify(a)} · ${tren(K3)})`); }
    { const c = oDay(K2), n = goi('app_bln_khoan_day').length; if (c) { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }
      await wait(() => goi('app_bln_khoan_day').length > n && tren(K2) === 'chưa tích — chỉ nằm trên web', 60); await sleep(200);
      const a = goi('app_bln_khoan_day').slice(-1)[0] || {};
      ok(a.p_id === 952 && a.p_bat === false && tren(K2) === 'chưa tích — chỉ nằm trên web' && !oDay(K2)?.checked, `B2. bỏ tích → app_bln_khoan_day(952, tắt), máy không lập (${JSON.stringify(a)} · ${tren(K2)})`); }
    { const c = oDay(K4), n = goi('app_bln_khoan_day').length; if (c) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }
      await wait(() => goi('app_bln_khoan_day').length > n && tren(K4) === 'máy sẽ lập ở lượt kế tiếp', 60); await sleep(200);
      const a = goi('app_bln_khoan_day').slice(-1)[0] || {};
      ok(a.p_id === 954 && a.p_bat === true && a.p_viec?.ma === '00' + M.code && tren(K4) === 'máy sẽ lập ở lượt kế tiếp', `B3. tích → app_bln_khoan_day(954, bật, mã HRM) (${JSON.stringify(a)} · ${tren(K4)})`); }
    // ---- Kiểm tra (máy không có tiện ích): so lại với file HRM đang lưu
    { $('#blc-kiem')?.click(); await wait(() => /Đã so lại/.test(txt($('#blc-kiem-kq'))), 60); ok(/Đã so lại tháng \d\d\/\d{4} với file HRM lấy lúc/.test(txt($('#blc-kiem-kq'))), `B4. Kiểm tra: so lại với file HRM đang lưu (${txt($('#blc-kiem-kq'))})`); }
    // B4b (rà soát 31/12 lần 9): đọc lại file HRM không được (nhoDoc lỗi trả null) → không báo "Đã so lại…" như đã so với file mới (trước: báo đã so, lại nhận giờ
    //   lấy file mới của nhật ký máy cho file cũ); đọc được lại thì so như B4
    { window.__BCH_FILE_CU = true; $('#blc-kiem')?.click(); await wait(() => /chưa đọc lại được file HRM/.test(txt($('#blc-kiem-kq'))), 60);
      const t1 = txt($('#blc-kiem-kq')); delete window.__BCH_FILE_CU;
      $('#blc-kiem')?.click(); await wait(() => /Đã so lại/.test(txt($('#blc-kiem-kq'))), 60);
      ok(/Chưa so lại được: chưa đọc lại được file HRM/.test(t1) && !/Đã so lại/.test(t1) && /Đã so lại tháng \d\d\/\d{4} với file HRM lấy lúc/.test(txt($('#blc-kiem-kq'))),
        `B4b. đọc lại file HRM không được → "Chưa so lại được: chưa đọc lại được file HRM"; đọc được lại → so lại (${t1} · ${txt($('#blc-kiem-kq'))})`); }
    // B4c (rà soát lần 10 + 11): giờ số HRM còn đúng của trang (ctx.fileAt — #bln-f-ok data-fileat) = tinh_khop của nhật ký máy (lần máy Tính lại lương cuối mà sau
    //   đó lấy file khớp — tệp 370), cả lúc tháng đã Chốt tháng, KHÔNG lấy giờ lưu file / giờ lấy — và chỉ khi file trang đang so đúng là file của nhật ký (file_at =
    //   giờ file đang lưu): tinh_khop null / file_at khác (file tải tay, hai lần đọc lệch nhau) / máy chủ chưa có tệp 370 / không có nhật ký → rỗng (coi như file cũ)
    { const AT = `${ng(22)} 08:31:00`, T1 = `${ng(23)} 08:29:00`, T2 = `${ng(24)} 08:29:00`, LAY = `${ng(25)} 08:31:00`, fa = () => $('#bln-f-ok')?.dataset.fileat;
      window.__LUONG = window.__LUONG || {}; const L0 = window.__LUONG[month];
      const traL = () => { if (L0 === undefined) delete window.__LUONG[month]; else window.__LUONG[month] = L0; };
      const xemF = async (nk, khoa) => { window.__BLN.nk = nk === undefined ? {} : { [month]: nk }; if (khoa) window.__LUONG[month] = { qua_han: true, mo: false }; else traL();
        await di(url, '#blc-kiem'); await wait('#bln-f-ok', 40); return fa(); };
      const fat = window.__BCH_FILE?.[month]?.luong?.at;
      const a = [await xemF({ tinh: T1, lay: LAY, tinh_khop: T1, file_at: AT }), await xemF({ tinh: T1, lay: LAY, tinh_khop: T1, file_at: AT }, true),
        await xemF({ tinh: T1, lay: LAY, tinh_khop: null, file_at: AT }, true), await xemF({ tinh: T1, lay: LAY, tinh_khop: T1, file_at: LAY }),
        await xemF({ tinh: T1, lay: LAY, tinh_khop: T1 }), await xemF({ tinh: T1, lay: LAY }), await xemF(undefined)];
      ok(fat === AT && a.join('|') === [T1, T1, '', '', '', '', ''].join('|'),
        `B4c. giờ số HRM của trang = tinh_khop khi file trang đang so là file của nhật ký (cả lúc tháng đã Chốt tháng) · null / file khác / máy chủ chưa có file_at / máy chủ cũ / không có nhật ký → rỗng (file ${fat} · ${a.map((x) => x || '∅').join(' · ')})`);
      // B4d: Kiểm tra mà đọc lại file HRM lỗi → giữ giờ cũ (không nhận nhật ký mới cho file cũ); đọc được → nhận lần Tính lại mới
      await xemF({ tinh: T1, lay: LAY, tinh_khop: T1, file_at: AT }); window.__BLN.nk = { [month]: { tinh: T2, lay: LAY, tinh_khop: T2, file_at: AT } };
      window.__BCH_FILE_CU = true; $('#blc-kiem')?.click(); await wait(() => /chưa đọc lại được file HRM/.test(txt($('#blc-kiem-kq'))), 60); const b1 = fa(); delete window.__BCH_FILE_CU;
      $('#blc-kiem')?.click(); await wait(() => /Đã so lại/.test(txt($('#blc-kiem-kq'))) && fa() === T2, 60); const b2 = fa();
      ok(b1 === T1 && b2 === T2, `B4d. Kiểm tra mà đọc lại file HRM lỗi → giữ giờ số HRM cũ (${b1}); đọc được → nhận lần Tính lại mới của nhật ký máy (${b2})`);
      // B4e: tiện ích (giả) đang lấy đúng tháng này → Kiểm tra nhận lượt đó; anh sang thẻ Theo ngày; lượt xong "HRM không đổi" mà đọc lại file lỗi → báo ở đầu trang
      //   (KIEM chỉ vẽ ở thẻ Cuối tháng — lần 9 thẻ đang xem không báo gì, việc máy lỗi vẫn đỏ)
      { const S0 = Date.now(), ml = `${month.slice(5)}/${month.slice(0, 4)}`;
        let st = { bridgeVersion: 1, enabled: true, status: 'running', month, started: S0, message: `Tháng ${ml}: đang bấm Xuất trên HRM…`, last: { [month]: { at: 1000, trang: 'giong' } } };
        window.chrome = { runtime: { lastError: null, sendMessage: (id, m, cb) => { setTimeout(() => cb({ state: st }), 20); } } };
        await di(url, '#blc-kiem'); await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && $('#hrm-sync-chay')?.disabled, 80);
        $('#blc-kiem')?.click(); await wait(() => /lấy xong trang tự so lại/.test(txt($('#blc-kiem-kq'))), 40); const k1 = txt($('#blc-kiem-kq'));
        $('#bln-xem-ngay')?.click(); await wait('#bln-ngay', 60);
        window.__BCH_FILE_CU = true; st = { ...st, status: 'success', finished: S0 + 5000, message: 'xong', last: { [month]: { at: S0 + 4000, trang: 'giong' } } };
        await wait('#bln-solai-loi', 120); const t1 = txt($('#bln-solai-loi'));
        ok(/Tiện ích đang lấy số liệu HRM/.test(k1) && !!$('#bln-ngay') && /Chưa so lại được với file HRM \(chưa đọc lại được file HRM\)/.test(t1),
          `B4e. lượt tiện ích xong "HRM không đổi" lúc đang xem thẻ Theo ngày, đọc lại file lỗi → báo ở đầu trang (${k1.slice(0, 70)} · ${t1 || 'không báo'})`);
        delete window.__BCH_FILE_CU; delete window.chrome; }
      // B4f (rà soát lần 11): lần so lại sau được (không lỗi) → câu "Chưa so lại được với file HRM…" cũ ở đầu trang tự mất (trước: còn mãi tới khi tải lại trang,
      //   cạnh kết quả so mới)
      { const co0 = !!$('#bln-solai-loi'); $('#bln-xem-cuoi')?.click(); await wait('#blc-kiem', 60); await sleep(200);
        $('#blc-kiem')?.click(); await wait(() => /[Đđ]ã so lại/.test(txt($('#blc-kiem-kq'))) && !$('#bln-solai-loi'), 60); await sleep(200);
        ok(co0 && !$('#bln-solai-loi') && /[Đđ]ã so lại/.test(txt($('#blc-kiem-kq'))),
          `B4f. lần so lại sau được → câu "Chưa so lại được…" cũ tự mất (${co0 ? 'có câu cũ' : 'không có câu cũ'} · ${$('#bln-solai-loi') ? 'vẫn còn' : 'đã mất'} · ${txt($('#blc-kiem-kq')).slice(0, 90)})`); }
      window.__BLN.nk = {}; traL(); await di(url, '#blc-kiem'); }
    // ================= Q2b. Xoá khoản đã lên HRM: hỏi "Anh đã tự xoá phiếu trên HRM chưa?" =================
    { hoi.length = 0; const n = goi('app_bc_hrm_khoan_del').length; $('button[data-blcxoa="951"]')?.click(); await wait(() => goi('app_bc_hrm_khoan_del').length > n && !dongK(K1), 60); await sleep(200);
      ok(hoi.some((m) => m.includes('Anh đã tự xoá phiếu trên HRM chưa?')) && goi('app_bc_hrm_khoan_del').slice(-1)[0]?.p_id === 951 && !dongK(K1),
        `Q2b. Xoá khoản đã lên HRM: hỏi lại "Anh đã tự xoá phiếu trên HRM chưa?" rồi mới xoá (${hoi.join(' / ')})`); }
    tran('Q6b. sau khi thêm / sửa khoản');
    // ================= Q4b. bước 7 khớp hết → nút Chốt tháng sáng (Chủ bấm được) =================
    window.__BCH_KHOAN = []; window.__BLN.may = {}; window.__BCH_XONG = { [month]: [] }; await datF([], `${ng(23)} 08:31:00`);
    await di(url, '#blc');
    { const mau = Object.fromEntries($$('#blc-dai [data-buoc]').map((x) => [x.dataset.buoc, x.dataset.mau]));
      ok(mau[6] === 'xanh' && mau[7] === 'xanh' && /Sẵn sàng — Chủ bấm Chốt tháng/.test(txt($('#blc-dai [data-buoc="8"]'))), `Q4b. khớp hết: bước 6, 7 xanh, bước 8 "Sẵn sàng — Chủ bấm Chốt tháng" (${$$('#blc-dai [data-buoc]').map((x) => `${x.dataset.buoc}:${x.dataset.mau} ${txt(x)}`).join(' | ')} · ${txt($('#blc-b7'))})`); }
    if (role === 'chu') {
      ok($('#blc-chot') && !$('#blc-chot').classList.contains('blc-mo') && $('#blc-chot').getAttribute('aria-disabled') !== 'true', `Q4c. bước 7 khớp hết: nút Chốt tháng sáng (${$('#blc-chot')?.className})`);
      const n = goi('app_luong_khoa').length; $('#blc-chot')?.click(); await wait(() => goi('app_luong_khoa').length > n && $('#bln-chot-da'), 80); await sleep(400);
      const mau = Object.fromEntries($$('#blc-dai [data-buoc]').map((x) => [x.dataset.buoc, x.dataset.mau]));
      ok(goi('app_luong_khoa').length > n && !!$('#bln-chot-da') && !!$('#bln-chot-mo') && mau[8] === 'xanh' && !$('#blc-chot'), `Q4d. Chủ bấm Chốt tháng → tháng đã chốt, có nút Mở lại, bước 8 xanh (${txt($('#blc-b8'))})`);
      delete window.__LUONG[month];
    } else ok(!$('#blc-chot') && !!$('#bln-chot-chu'), 'Q4c. Quản lý tổng: vẫn không có nút Chốt tháng khi khớp hết');
    tran('Q6c. khớp hết');
  } catch (e) { r.push(`LỖI ném: ${e?.message || e} ${String(e?.stack || '').split('\n').slice(0, 3).join(' | ')}`); }
  xong();
};
