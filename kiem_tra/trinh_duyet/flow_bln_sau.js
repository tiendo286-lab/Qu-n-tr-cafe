// Bài thử 19/12/2026 — Chốt tháng › Đối soát lương HRM: NGÀY ĐÃ CHỐT (kế hoạch chốt lương theo ngày, phần việc 8 — bản thiết kế mục 8).
// Dựng: ngày D của tháng trước chốt bằng nút Chốt ngày (A nghỉ tự tìm người thay, HRM tự phạt 200.000 → máy gỡ lịch). Sau đó giả: máy gỡ xong, file mới thấy hết phạt;
// rồi HRM phạt A lại và đổi giờ M (2 dòng đỏ); R từng bị phạt rồi về như lúc chốt (dòng xanh, lịch sử 0 → −200.000 → 0).
// Kiểm: khối đỏ "HRM đổi sau chốt", Cho máy sửa lại theo số đã chốt (chỉ Chủ), Anh tự sửa trên HRM + Hoàn tác, Lịch sử sửa HRM, Lịch sử HRM ca này, việc máy lỗi + Thử lại,
// nút Kiểm tra, so lại sau khi chọn file tay, ngày đổi từ Chốt tuần tự lưu số lúc chốt (một lần), Mở lại ngày ở khối đỏ, khung điện thoại không tràn ngang.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_sau (role=qlt: không có nút của Chủ; role=ql: không vào được) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'bln_sau ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(600); return x; };
  const goi = (ten) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === ten).map((x) => x[2]);
  const chan = async (f, a, re) => { try { await (await import('../js/sb.js')).rpc(f, a); return false; } catch (e) { return re.test(e?.message || ''); } };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const ng = (n) => `${month}-${String(n).padStart(2, '0')}`, D = ng(10), D2 = ng(12), dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}`;
    if (role === 'ql') {
      await di(url, '#bln, #bln-chu, .card');
      ok(!$('#bln') && !$('#bln-sauchot'), 'Q1. Quản lý cơ sở: không mở được trang Đối soát lương HRM');
      ok(await chan('app_bln_viec', { p_ngay: D, p_moi: [], p_xoa: [], p_lai: null }, /Chỉ Chủ/), 'Q2. máy chủ chặn Quản lý cơ sở cho máy sửa lại');
      ok(await chan('app_bln_kiem_yc', { p_ngay: D }, /Chỉ Chủ \/ Quản lý tổng/), 'Q3. máy chủ chặn Quản lý cơ sở bấm Kiểm tra');
      ok(await chan('app_bln_dong_tu_sua', { p_ngay: D, p_dong: 'x', p_bat: true }, /Chỉ Chủ \/ Quản lý tổng/), 'Q4. máy chủ chặn Quản lý cơ sở nhận tự sửa');
      tran('Q5'); xong(); return; }
    // ---- dữ liệu: ngày D — LHP Sáng: H đi làm, A nghỉ tự tìm (H thay), R nghỉ tự tìm (ca đã duyệt); LHP Chiều: M đi làm · ngày D2 (đã chốt, chưa có số lúc chốt): Q làm ĐK Sáng
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, A, R, M, Q] = E, br = (c) => T.branches.find((b) => b.code === c);
    let rid = 950100;
    const rep = (d, cs, ca, staff, covers = []) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: d, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d }; T.shift_reports.push(x);
      staff.forEach(([e, w, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? vao : null, time_out: w ? ra : null, absent_reason: w ? null : 'nghỉ', cash_paid: null, role: null, note: null }));
      T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
      covers.forEach((c, i) => T.shift_covers.push({ id: x.id * 10 + 5 + i, report_id: x.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...c }));
      if (covers.length) T.cover_reviews[x.id] = { set_at: `${d} 23:00:00`, ok_at: `${d} 23:00:00` };
      return x; };
    const S1 = rep(D, 'LHP', 'Sáng', [[H, 1, '06:45', '12:30'], [A, 0], [R, 0]], [{ absent_id: A.id, reason: 'tu_tim', helper_id: H.id }, { absent_id: R.id, reason: 'tu_tim', helper_id: null }]);
    const C1 = rep(D, 'LHP', 'Chiều', [[M, 1, '12:30', '17:30']]), Q1 = rep(D2, 'ĐK', 'Sáng', [[Q, 1, '06:45', '12:30']]);
    const kA = `go:${S1.id * 10 + 5}`;
    const ca = (e, rp, vao, ra, gio) => ({ e: e.id, code: e.code, name: e.name, d: rp.work_date, cs: T.branches.find((b) => b.id === rp.branch_id).code, ca: rp.shift, in: vao, out: ra, r: rp.id, gio, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
    window.__BLN_CA = [ca(H, S1, '06:45', '12:30', 5.75), ca(M, C1, '12:30', '17:30', 5), ca(Q, Q1, '06:45', '12:30', 5.75)];
    window.__BCH_TC = []; window.__BCH_XONG = {}; window.__BLN_CU = false; window.__BLN_DB = [];
    // file Báo cáo lương HRM: o.phatA = HRM tự phạt A 200.000 ở LHP ngày D · o.mVao / o.mGio = giờ của M (lúc chốt 12:30, 5 giờ)
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS, docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'); const { docTrang } = await import('../js/bang_cong_hrm.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const TEN = { 'Sáng': ['Ca Sáng', '06:45 - 12:30'], 'Chiều': ['Ca chiều', '12:30 - 17:30'], 'Tối': ['Ca tối', '17:30 - 23:00'] };
    const caH = (e, d, cs, c, vao, ra, gio) => [dmy(d), 'T2', 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, HRM_CS[cs] || cs, 'Phục vụ', TEN[c][0], 'Ca thường', TEN[c][1], vao, ra, gio, Math.round(gio * 20000), 0, 0, 0, 0, Math.round(gio * 20000)];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const phat = (e, d, cs, t = 200000) => [dmy(d), 'T2', 'Hrm', '00' + e.code, HRM_CS[cs] || cs, 0, 0, 0, 0, 0, t, 0, -t];
    const sach = (o = {}) => { const wb = XL.utils.book_new();
      XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauCa, caH(H, D, 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(M, D, 'LHP', 'Chiều', o.mVao || '12:30', '17:30', o.mGio || 5),
        caH(A, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(R, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(Q, D2, 'ĐK', 'Sáng', '06:45', '12:30', 5.75)]), 'Lương theo ca');
      XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauNg, ...(o.phatA ? [phat(A, D, 'LHP')] : [])]), 'Lương theo ngày');
      return wb; };
    const datF = async (o, at) => { const L = docLuongHrm(await docTrang(new File([XL.write(sach(o), { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
      window.__BCH_FILE = { [month]: { luong: { data: L, ten: 'Bao-cao-luong.xlsx', n: 1, at, by: 'Máy' } } }; };
    await datF({ phatA: true }, `${ng(11)} 08:31:00`);
    window.__BLN = { ngay: { [D2]: { chot: { luc: `${ng(13)} 09:00:00`, boi: 'Chủ thử', nguon: 'nut' }, da_chot: true, trang: 'khop' } }, so: {}, ls: {}, may: {} };
    // ---- 0. chốt ngày D bằng nút (như anh làm): chọn hết chỗ cam, A có ô tích Máy gỡ lịch
    await di(`${url}&ngay=${D}`, '#bln-ngay');
    for (let i = 0; i < 20; i++) { const b = $$('#bln-ngay button[data-chon]').find((x) => !x.dataset.link); if (!b) break; b.click(); await sleep(500); }
    const tichA = $$('#bln-ngay input[data-tich]').find((c) => c.dataset.ks.split(',').includes(kA));
    ok(!!tichA && tichA.checked && $('#bln-ngay')?.dataset.trang === 'san_sang' && !$('#bln-sauchot'), `0a. dựng: ngày ${dm(D)} sẵn sàng chốt, A có ô tích Máy gỡ lịch; ngày chưa chốt không có phần sau chốt (${$('#bln-ngay')?.dataset.trang} · ${kA} · ${$$('#bln-ngay input[data-tich]').map((c) => c.dataset.ks + (c.checked ? '✓' : '')).join(' ')} · ${$$('#bln-ngay td.bln-xl').map(txt).join(' | ').slice(0, 400)})`);
    { const n0 = goi('app_bln_ngay_chot').length; $('#bln-chot')?.click(); await wait(() => goi('app_bln_ngay_chot').length > n0 && ['da_chot', 'khop'].includes($('#bln-ngay')?.dataset.trang), 80); await sleep(400); }
    const SO = window.__BLN.so[D] || [], dongOf = (e) => SO.find((s) => Number(s.emp) === e.id)?.dong, [dH, dA, dR, dM] = [H, A, R, M].map(dongOf);
    const jA = (window.__BLN.may[D] || []).find((s) => s.k === kA);
    ok(dH && dA && dR && dM && jA?.dong === dA && jA.trang === 'cho' && !!$('#bln-sauchot') && !!$('#bln-ls'), `0b. chốt xong: số lúc chốt có dòng H, A, R, M; việc gỡ lịch A vào sổ kèm khoá dòng; có phần sau chốt + Lịch sử sửa HRM (${JSON.stringify(jA)})`);
    // ---- giả thời gian trôi: chốt lúc 09:00 ngày 11; máy gỡ lịch A xong; file mới thấy hết phạt; rồi HRM phạt A lại, đổi giờ M; R bị phạt rồi về như cũ
    const C0 = `${ng(11)} 09:00:00`, t0 = Date.parse(C0.replace(' ', 'T') + 'Z'), at = (p) => new Date(t0 + p * 60000).toISOString().slice(0, 19).replace('T', ' ');
    window.__BLN.ngay[D].chot.luc = C0; for (const l of window.__BLN.ls[D]) l.luc = C0;
    Object.assign(jA, { trang: 'da_thay', lam_luc: at(15) });
    const so = (d) => SO.find((s) => s.dong === d), hz = (o = {}) => ({ gio: 0, luong: 0, cong: 0, tru: 0, phat: 0, tc: 0, ...o });
    let li = Math.max(...window.__BLN.ls[D].map((l) => l.id)) + 1000;
    const L = (p, loai, ghi, dong = null, s = null) => ({ id: ++li, luc: at(p), loai, boi_ten: 'Máy', dong, ghi, so: s });
    window.__BLN.ls[D].push(L(4 * 1440, 'doi', 'HRM phạt lại', dA, { ...so(dA).hrm, phat: 200000 }), L(15, 'may', `${at(15).slice(11, 16)} · gỡ lịch · ${A.code} · Sáng LHP · 200.000đ · xong`, dA),
      L(2 * 1440, 'doi', 'HRM phạt lại', dR, hz({ phat: 200000 })), L(1440, 'kiem', `File HRM 08:31 ${dm(at(1440).slice(0, 10))} · 1/1 việc đã thấy trên HRM ✓ · ngày ✅ Khớp`),
      L(1440, 'so', 'máy gỡ lịch', dA, { ...so(dA).hrm, phat: 0 }), L(16, 'may', 'Máy làm xong 1/1 việc'), L(3 * 1440, 'khop_lai', 'về như lúc chốt', dR, hz()),
      L(4 * 1440, 'doi', 'HRM đổi giờ 5 → 2,5', dM, { ...so(dM).hrm, gio: 2.5 }), L(4 * 1440, 'thong_bao', 'Đã báo 1 Chủ: 2 dòng HRM đổi sau chốt'));
    Object.assign(window.__BLN.ngay[D], { trang: 'doi', do_n: 2, kiem_luc: at(4 * 1440) });
    await datF({ phatA: true, mVao: '15:00', mGio: 2.5 }, at(4 * 1440));
    // ---- A1: ngày 🔴 — khối đỏ 2 dòng "lúc chốt → bây giờ"
    await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-doi', 60);
    const sd = (d) => $(`#bln-doi .bln-sau-dong[data-sau="${d}"]`), dongT = (d) => $$('#bln-ngay tr.bln-dong').find((x) => x.dataset.dong === d);
    { const red = $$('#bln-doi .bln-sau-dong[data-trang="doi"]');
      ok($('#bln-ngay')?.dataset.trang === 'doi' && red.length === 2 && sd(dA)?.dataset.trang === 'doi' && sd(dM)?.dataset.trang === 'doi' && /HRM đổi sau chốt \(2\)/.test(txt($('#bln-doi')))
        && /Lúc chốt\s*phạt 0\s*→\s*Bây giờ\s*phạt 200\.000/.test(txt(sd(dA))) && /Lúc chốt\s*giờ 5\s*→\s*Bây giờ\s*giờ 2,5/.test(txt(sd(dM))), `A1. ngày 🔴: khối đỏ "HRM đổi sau chốt (2)", mỗi dòng ghi lúc chốt → bây giờ (${red.map(txt).join(' | ')})`);
      ok(/Đổi sau chốt/.test(txt(dongT(dA)?.querySelector('td.bln-xl'))) && /Đổi sau chốt/.test(txt(dongT(dM)?.querySelector('td.bln-xl'))) && !/Đổi sau chốt/.test(txt(dongT(dH)?.querySelector('td.bln-xl'))),
        'A1b. bảng ngày: ô Xử lý của dòng đỏ ghi "HRM đổi sau chốt", dòng khớp không');
      tran('A1c. khung có khối đỏ'); }
    // ---- A2: Cho máy sửa lại theo số đã chốt (chỉ Chủ, chỉ loại máy sửa được) · Anh tự sửa trên HRM (Chủ + Quản lý tổng) + Hoàn tác
    const nutSua = (d) => sd(d)?.querySelector('button[data-sualai]'), nutTu = (d) => sd(d)?.querySelector('button[data-tusua]');
    if (role === 'chu') {
      ok(!!nutSua(dA) && txt(nutSua(dA)) === 'Cho máy sửa lại theo số đã chốt' && /gỡ lịch lại/.test(txt(sd(dA))) && !nutSua(dM) && !!nutTu(dA) && !!nutTu(dM) && !!sd(dA)?.querySelector('button[data-mongay]'),
        'A2a. Chủ: dòng A (phạt quay lại) có "Cho máy sửa lại theo số đã chốt" (máy gỡ lịch lại); dòng M (đổi giờ) không có; hai dòng có "Anh tự sửa trên HRM" và Mở lại ngày');
      const n0 = goi('app_bln_viec').length; nutSua(dA)?.click();
      await wait(() => goi('app_bln_viec').length > n0 && sd(dA)?.dataset.trang === 'dang_sua', 80);
      const p = goi('app_bln_viec').slice(n0)[0] || {}, v = (p.p_moi || [])[0] || {};
      ok(p.p_ngay === D && (p.p_moi || []).length === 1 && v.k === kA && v.dong === dA && v.nguon === 'go' && v.loai === 'lich' && Number(v.tien) === 200000 && v.d === D && Array.isArray(p.p_xoa) && !p.p_xoa.length && !(p.p_lai || []).length,
        `A2b. bấm: app_bln_viec nhận đúng một việc gỡ lịch lại của A kèm khoá dòng (${JSON.stringify(p)})`);
      ok(sd(dA)?.dataset.trang === 'dang_sua' && /Máy đang sửa lại/.test(txt(sd(dA))) && /HRM đổi sau chốt \(1\)/.test(txt($('#bln-doi'))) && (window.__BLN.may[D] || []).filter((s) => s.k === kA).map((s) => s.trang).join(',') === 'lam_lai,cho',
        `A2c. sau khi bấm: dòng A "Máy đang sửa lại", còn 1 dòng đỏ; sổ: việc cũ thành làm lại, việc mới chờ máy (${(window.__BLN.may[D] || []).map((s) => s.k + ':' + s.trang).join(', ')})`);
    } else {
      ok(!$('#bln-doi button[data-sualai]') && !!nutTu(dA) && !!nutTu(dM) && !$('#bln-doi button[data-mongay]'), 'A2a. Quản lý tổng: không có "Cho máy sửa lại", không có Mở lại ngày; có "Anh tự sửa trên HRM"');
      // A2d (rà soát 31/12 lần 7): Quản lý tổng không có nút Mở lại ngày → chữ ghi rõ Chủ mở (trước: "Nếu web sai thì Mở lại ngày." như bảo họ bấm)
      ok(/Nếu web sai thì Chủ Mở lại ngày/.test(txt($('#bln-doi'))), `A2d. Quản lý tổng: khối đỏ ghi "Nếu web sai thì Chủ Mở lại ngày" (${txt($('#bln-doi .st-meta')).slice(0, 120)})`);
      ok(await chan('app_bln_viec', { p_ngay: D, p_moi: [], p_xoa: [], p_lai: null }, /Chỉ Chủ/), 'A2b. máy chủ chặn Quản lý tổng cho máy sửa lại');
    }
    { const n0 = goi('app_bln_dong_tu_sua').length; nutTu(dM)?.click(); await wait(() => sd(dM)?.dataset.trang === 'cho_anh', 80);
      const p = goi('app_bln_dong_tu_sua').slice(n0)[0] || {};
      ok(p.p_ngay === D && p.p_dong === dM && p.p_bat === true && sd(dM)?.dataset.trang === 'cho_anh' && /Chờ anh sửa trên HRM/.test(txt(sd(dM))) && !!sd(dM)?.querySelector('button[data-tusuabo]') && !nutTu(dM),
        `A2d. Anh tự sửa trên HRM: dòng M thành "Chờ anh sửa trên HRM", có Hoàn tác (${JSON.stringify(p)})`);
      sd(dM)?.querySelector('button[data-tusuabo]')?.click(); await wait(() => sd(dM)?.dataset.trang === 'doi', 80);
      const q = goi('app_bln_dong_tu_sua').slice(n0)[1] || {};
      ok(q.p_dong === dM && q.p_bat === false && sd(dM)?.dataset.trang === 'doi' && !!nutTu(dM), `A2e. Hoàn tác: dòng M lại đỏ, lại có nút (${JSON.stringify(q)})`); }
    // ---- A3: Lịch sử sửa HRM — xếp cũ → mới, có dòng chốt, máy, kiểm tra; không có nút sửa
    { const lis = $$('#bln-ls li[data-luc]'), lucs = lis.map((x) => x.dataset.luc), loais = lis.map((x) => x.dataset.loai);
      ok(lis.length >= 10 && lucs.every((x, i) => !i || lucs[i - 1] <= x) && loais[0] === 'chot' && loais.indexOf('chot') < loais.indexOf('may') && loais.indexOf('may') < loais.indexOf('kiem') && loais.includes('doi') && !$('#bln-ls button, #bln-ls input'),
        `A3. Lịch sử sửa HRM: ${lis.length} dòng xếp theo giờ — chốt → máy → kiểm tra …; không có nút (${loais.join(',')})`);
      ok(/Máy làm xong 1\/1 việc/.test(txt($('#bln-ls'))) && /HRM phạt lại/.test(txt($('#bln-ls'))), 'A3b. Lịch sử có dòng máy làm xong và dòng HRM đổi'); }
    // ---- A5: R đã về như lúc chốt — dòng xanh kèm lịch sử; bảng: "Lịch sử HRM ca này"
    const CHUOI = /chốt: 0 → [^→]*: −200\.000[^→]* → [^→]*: 0\b/;
    ok(sd(dR)?.dataset.trang === 'khop' && sd(dR)?.classList.contains('ve') && /Đã về như lúc chốt/.test(txt(sd(dR))) && CHUOI.test(txt(sd(dR))), `A5a. R: dòng xanh "Đã về như lúc chốt" kèm lịch sử 0 → −200.000 → 0 (${txt(sd(dR))})`);
    // bảng ngày đã chốt theo bản vẽ (22/12): lịch sử HRM của dòng hiện sẵn trong ô Trạng thái; dòng khớp không lịch sử ẩn, bấm Hiện
    // anh Tiến 22/12: "thêm định biên vào ngày đã chốt luôn" — mỗi cơ sở của ca Sáng / Chiều / Tối luôn có ô cơ sở ghi định biên; cơ sở khớp hết (dòng ẩn) còn một dòng gọn
    { const o = () => $$('#bln-ngay .bln-kb td.cs .bln-csx[data-db]'), ten = (x) => `${x.closest('tr')?.dataset.ca}|${x.closest('tr')?.dataset.cs}`;
      const k3 = () => new Set(o().filter((x) => ['Sáng', 'Chiều', 'Tối'].includes(x.closest('tr')?.dataset.ca)).map(ten));
      const gon = $$('#bln-ngay .bln-kb tr.bln-csk');
      ok(k3().size >= 12 && ['Sáng', 'Chiều', 'Tối'].every((c) => ['LHP', 'ĐK', 'HS', 'LL'].every((cs) => k3().has(`${c}|${cs}`))) && o().every((x) => /người · chưa đặt định biên|^Định biên \d+ · có \d+/.test(txt(x.querySelector('.db1'))))
        && gon.length > 0 && gon.every((x) => /khớp hết \(đang ẩn\)|không có ai ca này/.test(txt(x))),
        `A5e. ngày đã chốt (dòng khớp đang ẩn): đủ 12 ô cơ sở ghi định biên, cơ sở khớp hết còn dòng gọn (${k3().size} ô · ${gon.length} dòng gọn: ${gon.slice(0, 3).map(txt).join(' | ')})`); }
    { $('#bln-hienkhop')?.click(); await wait(() => dongT(dH), 40);
      const ls = dongT(dR)?.querySelector('.bln-lsd');
      ok(!!ls && /Lịch sử HRM ca này/.test(txt(ls)) && !!dongT(dH) && !dongT(dH).querySelector('.bln-lsd'), 'A5b. bảng: dòng R có "Lịch sử HRM ca này", dòng không đổi số (H — khớp, hiện khi bấm Hiện) không có');
      const ch = [...(ls?.querySelectorAll('div') || [])].map(txt).join(' → ');
      ok(CHUOI.test(ch), `A5c. lịch sử dòng R: 0 → −200.000 → 0 (${ch})`);
      const th = txt($('#bln-ngay .bln-kb thead'));
      { const gon = $$('#bln-ngay .bln-kb tr.bln-csk'); ok(gon.every((x) => /không có ai ca này/.test(txt(x))) && $$('#bln-ngay .bln-kb td.cs .bln-csx[data-db]').length >= 12,
        `A5f. bấm Hiện: không còn dòng "khớp hết (đang ẩn)", ô cơ sở vẫn ghi định biên (${gon.map(txt).join(' | ')})`); }
      ok(/Lúc chốt \(HRM\)/.test(th) && /Bây giờ \(HRM\)/.test(th) && /Số đã chốt/.test(th) && /Trạng thái/.test(th), `A5d. bảng ngày đã chốt có cột Lúc chốt · Bây giờ · Số đã chốt · Trạng thái như bản vẽ (${th})`); }
    // ---- A9: việc máy lỗi — dòng đỏ ghi lý do; Thử lại (chỉ Chủ) → app_bln_viec(d, [], [], [id]). Rà soát lần 5: chỉ việc ngày đó NAY còn cần, cùng số (gỡ lịch A)
    //      mới có Thử lại; việc dòng nay không cần (phiếu trừ của H) → không Thử lại (máy làm ngược ý anh), ghi "không phải làm gì"
    const vA = (window.__BLN.may[D] || []).find((s) => s.k === kA);
    window.__BLN.may[D].push({ ...vA, id: 969001, trang: 'loi', loi: 'Chưa có mã HRM của người này', lam_luc: null },
      { id: 969002, k: `tru:${S1.id * 10 + 7}`, loai: 'tru', nguon: 'tru', e: H.id, emp: H.id, ma: H.code, ten: 'Hrm', ngay: D, ca: 'Sáng', cs: 'LHP', tien: 50000, gc: '', trang: 'loi', loi: 'Lỗi thử việc không cần', dong: dH });
    await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-mayloi', 40);
    { let d = $('#bln-mayloi [data-loiid="969001"]'); const d2 = $('#bln-mayloi [data-loiid="969002"]');
      ok(!!d && /Chưa có mã HRM của người này/.test(txt(d)) && d.dataset.loicach === 'thu' && /Việc máy lỗi \(2\)/.test(txt($('#bln-mayloi'))), `A9a. việc máy lỗi: dòng đỏ ghi lý do (${txt($('#bln-mayloi'))})`);
      ok(!!d2 && d2.dataset.loicach === 'khong' && !d2.querySelector('button[data-thulai]') && /không cần việc này nữa/.test(txt(d2)) && /không Thử lại/.test(txt(d2)),
        `A9c. việc lỗi dòng nay không cần: không có nút Thử lại, ghi "không phải làm gì" (${txt(d2).slice(0, 200)})`);
      // A9d (lần 5): còn việc lỗi → dòng Kiểm tra ghi số việc lỗi, không ✓ xanh (máy không tự làm lại). Lần 6: chỉ đếm việc anh phải làm (969001); việc dòng nay
      //      không cần (969002) ghi riêng "không phải làm lại" (trước: "2 việc lỗi")
      { const km = $('#bln-kiem-may');
        ok(!!km && /· 1 việc lỗi/.test(txt(km)) && /1 việc lỗi không phải làm lại/.test(txt(km)) && !/2 việc lỗi/.test(txt(km)) && !km.classList.contains('ok') && !/✓/.test(txt(km)),
          `A9d. 1 việc lỗi phải làm + 1 việc lỗi không cần: dòng Kiểm tra ghi "1 việc lỗi … 1 việc lỗi không phải làm lại", không ✓ xanh (${txt(km)} · ${km?.className})`); }
      // A9e (lần 5): máy chủ ghi ngày "khớp" (không còn việc chờ) mà còn việc lỗi → dải ngày ghi "Lỗi", không "Khớp". Lần 6: số theo sổ máy — chỉ việc anh phải làm ("Lỗi · 1")
      { const nD = window.__BLN.ngay[D], tr0 = nD?.trang; if (nD) nD.trang = 'khop';
        await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-mayloi', 40);
        const oD = $(`.bln-dai [data-d="${D}"]`);
        ok(!!nD && oD?.dataset.trang === 'da_chot' && /Lỗi · 1/.test(txt(oD)) && !/Khớp/.test(txt(oD)) && /máy lỗi 1/.test(oD?.getAttribute('title') || ''),
          `A9e. máy chủ ghi ngày khớp mà còn 1 việc lỗi phải làm (+1 không cần): dải ngày ghi "Lỗi · 1", không "Khớp" (${txt(oD)} · ${oD?.getAttribute('title')})`);
        // A9f (lần 6): chỉ còn việc lỗi dòng nay không cần (máy chủ vẫn đếm 1) → không đỏ mãi: dải ngày không "Lỗi", khung Việc máy lỗi ghi "không việc nào anh phải làm",
        //      dòng Kiểm tra xám — trước: ngày đỏ "Lỗi · 1" mãi vì việc đó không gỡ khỏi sổ được
        const s1 = window.__BLN.may[D].find((s) => s.id === 969001), t1 = s1?.trang; if (s1) s1.trang = 'da_lam';
        await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-mayloi', 40);
        { const o2 = $(`.bln-dai [data-d="${D}"]`), ml = $('#bln-mayloi'), km = $('#bln-kiem-may');
          ok(!!s1 && !/Lỗi/.test(txt(o2)) && !/máy lỗi/.test(o2?.getAttribute('title') || '') && !!ml && !ml.classList.contains('do') && /không việc nào anh phải làm/.test(txt(ml))
            && !km?.classList.contains('do') && /1 việc lỗi không phải làm lại/.test(txt(km)) && !ml.querySelector('button[data-thulai]'),
            `A9f. chỉ còn việc lỗi không phải làm: không đỏ ở dải ngày / khung Việc máy lỗi / dòng Kiểm tra (${txt(o2)} · ${o2?.getAttribute('title')} · ${txt(ml).slice(0, 80)} · ${txt(km)})`); }
        if (s1) s1.trang = t1;
        if (nD) nD.trang = tr0; await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-mayloi', 40); d = $('#bln-mayloi [data-loiid="969001"]'); }
      if (role === 'chu') { const n0 = goi('app_bln_viec').length; d?.querySelector('button[data-thulai]')?.click(); await wait(() => goi('app_bln_viec').length > n0 && !$('#bln-mayloi [data-loiid="969001"]'), 60);
        const p = goi('app_bln_viec').slice(n0)[0] || {};
        ok(p.p_ngay === D && Array.isArray(p.p_moi) && !p.p_moi.length && Array.isArray(p.p_xoa) && !p.p_xoa.length && JSON.stringify(p.p_lai) === '[969001]' && !$('#bln-mayloi [data-loiid="969001"]'), `A9b. Chủ bấm Thử lại: app_bln_viec(d, [], [], [id]), việc về chờ máy (${JSON.stringify(p)})`); }
      else ok(!d?.querySelector('button[data-thulai]') && d?.querySelector('[data-loily="thu"]')?.textContent === 'Chủ bấm Thử lại',
        `A9b. Quản lý tổng: không có nút Thử lại, ghi "Chủ bấm Thử lại" (rà soát lần 7 — trước không ghi gì) (${txt(d).slice(0, 160)})`); }
    window.__BLN.may[D] = window.__BLN.may[D].filter((s) => s.id !== 969002);   // dọn: việc không cần
    // ---- A4: Kiểm tra — mờ khi còn việc chờ máy ("Máy đang làm k/N việc"), sáng khi xong; bấm → app_bln_kiem_yc, "Đã gửi — …"
    if (role !== 'chu') jA.trang = 'cho';   // Quản lý tổng không có nút sửa lại: giả máy còn việc
    await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-kiem', 40);
    { const ds = window.__BLN.may[D], cho = ds.filter((s) => ['cho', 'cho_xoa'].includes(s.trang)).length, tong = ds.filter((s) => !['huy', 'lam_lai'].includes(s.trang)).length;
      ok(cho > 0 && !!$('#bln-kiem') && $('#bln-kiem').disabled && txt($('#bln-kiem-w')).includes(`Máy đang làm ${tong - cho}/${tong} việc`), `A4a. còn việc chờ máy: nút Kiểm tra mờ, ghi "Máy đang làm ${tong - cho}/${tong} việc" (${txt($('#bln-kiem-w'))})`);
      for (const s of ds) if (['cho', 'cho_xoa', 'loi', 'loi_xoa'].includes(s.trang)) Object.assign(s, { trang: 'da_lam', lam_luc: at(5 * 1440) }); }
    await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-kiem', 40);
    ok(!!$('#bln-kiem') && !$('#bln-kiem').disabled && /Máy đã làm xong/.test(txt($('#bln-kiem-w'))) && !$('#bln-mayloi'), `A4b. máy làm xong: nút Kiểm tra sáng (${txt($('#bln-kiem-w'))})`);
    { const n0 = goi('app_bln_kiem_yc').length; $('#bln-kiem')?.click();
      await wait(() => goi('app_bln_kiem_yc').length > n0 && /Đã gửi — máy lấy số ở lượt kế tiếp \(15 phút một lần\)/.test(txt($('#bln-kiem-w'))), 60);
      ok(goi('app_bln_kiem_yc').slice(n0)[0]?.p_ngay === D && /Đã gửi — máy lấy số ở lượt kế tiếp \(15 phút một lần\)/.test(txt($('#bln-kiem-w'))) && $('#bln-kiem')?.disabled,
        `A4c. bấm Kiểm tra: gửi yêu cầu, hiện "Đã gửi — máy lấy số ở lượt kế tiếp (15 phút một lần)" (${txt($('#bln-kiem-w'))})`); }
    tran('A4d. khung có nút Kiểm tra');
    // ---- A10: chọn file Báo cáo lương bằng tay → so lại các ngày đã chốt (app_bln_kiem_ghi), báo kết quả
    { window.__BCH_AT = `${nay.toISOString().slice(0, 10)} 10:00:00`;
      const dt = new DataTransfer(); dt.items.add(new File([XL.write(sach({ phatA: true, mVao: '15:00', mGio: 2.5 }), { type: 'array', bookType: 'xlsx' })], 'Bao-cao-tay.xlsx'));
      const n0 = goi('app_bln_kiem_ghi').length, i = $('#bln-fl'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(() => goi('app_bln_kiem_ghi').length > n0 && $('#bln-kiem-kq'), 120); await sleep(300);
      const g = goi('app_bln_kiem_ghi').slice(n0)[0] || {}, kd = (g.p_ket || []).find((x) => x.d === D);
      ok(g.p_month === month && String(g.p_file_at || '').startsWith(window.__BCH_AT.slice(0, 16)) && kd?.trang === 'doi' && Number(kd.do_n) >= 1 && !!$('#bln-f-luu') && /so lại/i.test(txt($('#bln-kiem-kq'))),
        `A10. chọn file tay: lưu file rồi so lại ngày đã chốt — ngày ${dm(D)} còn đỏ (${JSON.stringify({ file: g.p_file_at, d: kd?.d, trang: kd?.trang, do_n: kd?.do_n })} · ${txt($('#bln-kiem-kq'))})`);
      window.__BCH_AT = undefined; }
    // ---- A7: ngày đã chốt mà chưa có số lúc chốt (số thật không có — phòng hờ) → cả hai vai: báo "Chưa có số lúc chốt để so.", web không tự gửi số
    //      (anh Tiến chốt 19/12 "Mở khoá, chốt từng ngày": tuần Chốt tuần cũ mở khoá khi lên bản mới — bỏ nhãn "từ Chốt tuần cũ" và app_bln_ngay_so_bu)
    { await di(`${url}&ngay=${D2}`, '#bln-ngay'); await sleep(900);
      $(`.bln-dai [data-d="${D}"]`)?.click(); await sleep(500); $(`.bln-dai [data-d="${D2}"]`)?.click(); await sleep(900);
      const s = txt($('#bln-sauchot')), th = txt($('#bln-thanh')), g = goi('app_bln_ngay_so_bu');
      ok(!g.length && /Chưa có số lúc chốt để so\./.test(s) && !/Chốt tuần/.test(s + th) && !(window.__BLN.so[D2] || []).length,
        `A7. ngày đã chốt chưa có số lúc chốt: báo chưa có số, không tự gửi số (${g.length} lần gửi · ${s.slice(0, 100)} · ${th.slice(0, 100)})`); }
    // ---- A6: Mở lại ngày ở khối đỏ (chỉ Chủ) → hỏi lý do → app_bln_ngay_mo
    await di(`${url}&ngay=${D}`, '#bln-ngay'); await wait('#bln-doi', 40); tran('A8. khung ngày đỏ (cuối bài)');
    if (role === 'chu') {
      $('#bln-doi button[data-mongay]')?.click(); await wait(() => $('dialog[open] #bln-mongay-f'), 30);
      const f = $('dialog[open] #bln-mongay-f'); ok(!!f, 'A6a. bấm Mở lại ngày ở khối đỏ: hỏi lý do');
      if (f) { f.querySelector('[name=why]').value = 'HRM đổi giờ, sửa web'; f.querySelector('[type=submit]').click(); await wait(() => goi('app_bln_ngay_mo').length && !$('#bln-sauchot'), 60); }
      const m = goi('app_bln_ngay_mo')[0] || {};
      ok(m.p_ngay === D && m.p_ly_do === 'HRM đổi giờ, sửa web' && !$('#bln-sauchot') && !!$('#bln-chot'), `A6b. mở lại có lý do: hết phần sau chốt, có lại nút Chốt ngày (${JSON.stringify(m)})`);
    } else ok(!$('#bln-doi button[data-mongay]') && !$('#bln-mo'), 'A6. Quản lý tổng: không có nút Mở lại ngày');
  } catch (e) { r.push(`LỖI ném: ${e?.message || e} ${String(e?.stack || '').split('\n').slice(0, 3).join(' | ')}`); }
  xong();
};
