// Bài thử 30/12/2026 — ca "Nghỉ hẳn": tiền ca do Chủ chọn ở Chốt tháng › Đối soát lương HRM (trang ngày). Anh Tiến 30/12: duyệt Nghỉ hẳn ở Duyệt theo buổi chỉ cho
// Ngừng làm (phạt 0, trừ 0); Chủ chọn sau: Phạt 200.000đ · Trừ cả ca (N giờ) · Không trừ. FULL TIME nằm ở hai phiếu = MỘT ca, tính một lần ("Một ca, tính một lần").
// Ngày còn ca nghỉ hẳn chưa chọn tiền thì Cần xử lý, nút Chốt ngày tắt (máy chủ cũng chặn). Máy chủ giả: nhh_gia.js (app_cv_nghi_han_ds / _chon) + chặn ở bln_gia.js.
// Dữ liệu (tháng trước): ngày 08 — X nghỉ hẳn LHP Tối (ca thường, 5,5 giờ), Z nghỉ hẳn ĐK Chiều + ĐK Tối (FULL TIME CA TỐI, 2,5 + 5,5 = 8 giờ), duyệt bằng app_cv_approve;
//   ngày 09 — Y nghỉ hẳn HS Sáng mới phân loại, chưa duyệt (máy chủ: ngày còn 1 buổi chưa duyệt).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_nh366 (role=qlt chỉ xem — không nút; role=ql không vào được trang) và test/phone.html?... (khung 390px)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang cả trang (rộng ${innerWidth}, nội dung ${document.documentElement.scrollWidth})`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'nh366 ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(500); return x; };
  const goi = (ten) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === ten).map((x) => x[2]);
  const loi = async (f) => { try { await f(); return ''; } catch (e) { return e?.message || String(e); } };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const D1 = `${month}-08`, D2 = `${month}-09`, cuoi = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
    const url = (d) => `#/quan-ly/chot-thang/luong-ngay?thang=${month}${d ? `&ngay=${d}` : ''}`, CHO = '#bln-ngay[data-d], #bln-loi, #bln-chu';
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [X, Z, Y, W1, W2, W3] = E, br = (c) => T.branches.find((b) => b.code === c);
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    let rid = 946600;
    const rep = (cs, ca, d, staff) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: d, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d }; T.shift_reports.push(x);
      staff.forEach(([e, w, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: !!w, time_in: w ? vao : null, time_out: w ? ra : null, absent_reason: w ? null : 'nghỉ việc', cash_paid: null, role: null, note: null }));
      return x; };
    const XL = rep('LHP', 'Tối', D1, [[X, 0], [W1, 1, '17:30', '23:00']]);
    const cv = (e, p) => T.shift_covers.filter((c) => c.report_id === p.id && c.absent_id === e.id);
    const dsNh = () => rpc('app_cv_nghi_han_ds', { p_from: `${month}-01`, p_to: cuoi });
    if (role === 'ql') {   // Quản lý cơ sở: không vào được trang, máy chủ chặn đọc / chọn
      T.shift_covers.push({ id: XL.id * 10 + 5, report_id: XL.id, absent_id: X.id, reason: 'nghi_han', helper_id: null, helper_name: null, hours: 0, x2: false, fine: 0, deduct_hours: 0 });
      T.cover_reviews[XL.id] = { set_at: `${D1} 23:00:00`, ok_at: `${D1} 23:00:00` };
      await di(url(D1), '#bln, #bln-chu, .card');
      ok(!$('#bln') && !$('#bln-nh') && /chỉ Chủ và Quản lý tổng xem được|không có quyền vào trang này/.test(txt($('#root'))), 'Q1. Quản lý cơ sở: không mở được trang Đối soát lương HRM (không thấy khung Nghỉ hẳn)');
      const e1 = await loi(dsNh); ok(/Chỉ Chủ \/ Quản lý tổng/.test(e1), `Q2. máy chủ chặn Quản lý cơ sở đọc ca nghỉ hẳn (${e1})`);
      const e2 = await loi(() => rpc('app_cv_nghi_han_chon', { p_cover: XL.id * 10 + 5, p_chon: 'phat' }));
      ok(/Chỉ Chủ chọn tiền ca nghỉ hẳn/.test(e2) && cv(X, XL)[0]?.fine === 0 && !cv(X, XL)[0]?.nh_chon, `Q3. máy chủ chặn Quản lý cơ sở chọn tiền, tiền không đổi (${e2})`);
      tran('Q4'); xong(); return; }
    // ---- dữ liệu: duyệt Nghỉ hẳn bằng đúng lệnh của Duyệt theo buổi (Quản lý tổng duyệt ngang Chủ — tệp 220)
    const ZC = rep('ĐK', 'Chiều', D1, [[Z, 0], [W2, 1, '12:30', '17:30']]), ZT = rep('ĐK', 'Tối', D1, [[Z, 0], [W3, 1, '17:30', '23:00']]);
    const YS = rep('HS', 'Sáng', D2, [[Y, 0], [W1, 1, '06:45', '12:30']]);
    const nh = (e) => [{ absent_id: e.id, reason: 'nghi_han', helper_id: null, helper_name: null, x2: false }];
    for (const [p, e] of [[XL, X], [ZC, Z], [ZT, Z]]) await rpc('app_cv_approve', { p_id: p.id, p_items: nh(e), p_note: '' });
    await rpc('app_cv_save', { p_id: YS.id, p_items: nh(Y) });
    window.__BLN = { ngay: { [D2]: { chua_duyet: 1 } }, so: {}, ls: {}, may: {} };   // máy chủ thật: ngày 09 còn 1 buổi chưa duyệt
    ok(X.status === 'Ngừng làm' && Z.status === 'Ngừng làm' && Y.status === 'Đang làm', `A1. duyệt Nghỉ hẳn cho Ngừng làm, ca chưa duyệt thì chưa (${X.status} · ${Z.status} · ${Y.status})`);
    ok([...cv(X, XL), ...cv(Z, ZC), ...cv(Z, ZT)].every((c) => c.reason === 'nghi_han' && !Number(c.fine) && !Number(c.deduct_hours)), 'A2. lúc duyệt: phạt 0, trừ 0 (tiền Chủ chọn sau)');
    let L = await dsNh(); const lx = () => L.find((x) => x.employee_id === X.id), lz = () => L.find((x) => x.employee_id === Z.id), ly = () => L.find((x) => x.employee_id === Y.id);
    ok(L.length === 3 && lx()?.date === D1 && lx()?.ft === false && lx()?.gio === 5.5 && lx()?.parts?.length === 1 && lx()?.branch === 'LHP' && lx()?.da_duyet === true && lx()?.nh_chon == null,
      `A3. app_cv_nghi_han_ds: 3 ca trong tháng; X ca thường LHP Tối 5,5 giờ, chưa chọn (${JSON.stringify(lx())})`);
    ok(lz()?.ft === true && lz()?.gio === 8 && (lz()?.parts || []).map((p) => `${p.shift}:${p.gio}`).join() === 'Chiều:2.5,Tối:5.5' && /FULL TIME CA TỐI/.test(lz()?.ca || '') && lz()?.da_duyet === true && L.filter((x) => x.employee_id === Z.id).length === 1,
      `A4. FULL TIME hai phiếu (ĐK Chiều + Tối) = MỘT ca 8 giờ (${JSON.stringify(lz())})`);
    ok(ly()?.date === D2 && ly()?.da_duyet === false, 'A5. ca mới phân loại, chưa duyệt: da_duyet = false');
    const eChot = () => loi(() => rpc('app_bln_ngay_chot', { p_ngay: D1, p_so: [], p_chon: [], p_moi: [], p_xoa: [], p_bo: [] }));
    const e0 = await eChot(); ok(/^Còn ca nghỉ hẳn chưa chọn tiền/.test(e0), `A6. máy chủ chặn Chốt ngày còn ca nghỉ hẳn chưa chọn tiền (${e0})`);
    // ---- trang: mở không chọn ngày → vào ngày cần xử lý cũ nhất (ngày 08)
    await di(url(''), CHO);
    const o = (d) => $(`.bln-dai [data-d="${d}"]`), dong = (e) => $$('#bln-nh .bln-nh-dong').find((x) => txt(x).includes(`${e.code} – ${e.name}`));
    const nut = (e, k) => dong(e)?.querySelector(`button[data-nhchon="${k}"]`), doiB = (e) => dong(e)?.querySelector('button[data-nhdoi]');
    ok($('#bln-ngay')?.dataset.d === D1, `B1. mở trang không chọn ngày → vào ngày 08 (ngày cần xử lý) (${$('#bln-ngay')?.dataset.d})`);
    ok(!!$('#bln-nh') && $$('#bln-nh .bln-nh-dong').length === 2 && /Nghỉ hẳn — Chủ chọn tiền ca này/.test(txt($('#bln-nh h3'))), `B2. khung "Nghỉ hẳn — Chủ chọn tiền ca này" có 2 ca — FULL TIME gộp một dòng (${$$('#bln-nh .bln-nh-dong').length})`);
    { const tx = txt(dong(X)), tz = txt(dong(Z));
      ok(tx.includes(`${X.code} – ${X.name}`) && /· Ca Tối LHP · nghỉ hẳn \(đã cho Ngừng làm\)/.test(tx), `B3. dòng X: mã – tên · Ca Tối LHP · nghỉ hẳn (đã cho Ngừng làm) (${tx})`);
      ok(/· FULL TIME CA TỐI \(Chiều \+ Tối\) ĐK · nghỉ hẳn/.test(tz), `B4. dòng Z: FULL TIME CA TỐI (Chiều + Tối) ĐK (${tz})`); }
    if (role === 'chu') ok(['phat', 'tru', 'khong'].every((k) => nut(X, k)) && txt(nut(X, 'phat')) === 'Phạt 200.000đ' && txt(nut(X, 'tru')) === 'Trừ cả ca (5,5 giờ)' && txt(nut(X, 'khong')) === 'Không trừ' && txt(nut(Z, 'tru')) === 'Trừ cả ca (8 giờ)',
      `B5. Chủ thấy 3 nút: Phạt 200.000đ · Trừ cả ca (5,5 giờ / FULL TIME 8 giờ) · Không trừ (${txt(dong(X))} | ${txt(dong(Z))})`);
    ok(o(D1)?.dataset.trang === 'can_xu_ly' && /Cần · 2/.test(txt(o(D1))) && $('#bln-ngay')?.dataset.trang === 'can_xu_ly', `B6. ngày 08 Cần xử lý · 2 ở dải ngày và trang ngày (${o(D1)?.dataset.trang} · ${txt(o(D1))})`);
    ok($('#bln-chot')?.disabled === true && /Còn 2 ca nghỉ hẳn chưa chọn tiền/.test(txt($('#bln-chot-w'))) && /Còn 2 ca nghỉ hẳn chưa chọn tiền/.test(txt($('#bln-thanh'))), `B7. nút Chốt ngày tắt, ghi lý do ở thanh ngày và thanh Chốt ngày (${txt($('#bln-chot-w')).slice(0, 120)})`);
    ok(/2 ca nghỉ hẳn chờ Chủ chọn tiền/.test(txt($('#bln-viec-nay'))), `B8. Việc hôm nay: "2 ca nghỉ hẳn chờ Chủ chọn tiền" (${txt($('#bln-viec-nay'))})`);
    tran('B9');
    if (role === 'qlt') {   // Quản lý tổng: chỉ xem
      ok(!$('#bln-nh button') && (txt($('#bln-nh')).match(/Chờ Chủ chọn/g) || []).length === 2, `Q1. Quản lý tổng: không có nút trong khung, 2 dòng "Chờ Chủ chọn" (${txt($('#bln-nh')).slice(-160)})`);
      const e1 = await loi(() => rpc('app_cv_nghi_han_chon', { p_cover: lx().id, p_chon: 'khong' }));
      ok(/Chỉ Chủ chọn tiền ca nghỉ hẳn/.test(e1) && !cv(X, XL)[0]?.nh_chon, `Q2. máy chủ chặn Quản lý tổng chọn tiền (${e1})`);
      const e2 = await eChot(); ok(/^Còn ca nghỉ hẳn chưa chọn tiền/.test(e2), `Q3. Quản lý tổng cũng không Chốt ngày được khi còn ca chưa chọn (${e2})`);
      for (const c of [...cv(Z, ZC), ...cv(Z, ZT)]) Object.assign(c, { reason: 'ma_chay', nh_chon: 'khong', fine: 0, deduct_hours: 0 });   // như Chủ đã chọn Không trừ ở máy khác
      await di(url(D1), CHO);
      ok(/✓ Đã chọn: Không trừ/.test(txt(dong(Z))) && !$('#bln-nh button') && /Chờ Chủ chọn/.test(txt(dong(X))) && /Cần · 1/.test(txt(o(D1))), `Q4. Chủ chọn rồi: Quản lý tổng thấy "✓ Đã chọn", không có nút Đổi; còn 1 ca chờ (${txt(dong(Z))} · ${txt(o(D1))})`);
      tran('Q5'); xong(); return; }
    // ---- Chủ chọn: X Phạt → Đổi / Huỷ → Trừ cả ca → Không trừ
    const bam = async (b, cho) => { if (!b) return false; b.click(); return wait(cho, 120); };
    await bam(nut(X, 'phat'), () => /✓ Đã chọn: Phạt/.test(txt(dong(X))) || $('#bln-nh-loi')); await sleep(200);
    L = await dsNh();
    ok(!!$('#bln-nh-ok') && lx()?.nh_chon === 'phat' && lx()?.fine === 200000 && lx()?.deduct_hours === 0 && cv(X, XL)[0]?.fine === 200000 && cv(X, XL)[0]?.reason === 'bo_ca', `C1. Phạt 200.000đ: máy chủ ghi phạt 200.000đ, trừ 0 (${JSON.stringify({ c: lx()?.nh_chon, f: lx()?.fine, t: lx()?.deduct_hours })} ${txt($('#bln-fkq'))})`);
    ok(/✓ Đã chọn: Phạt 200.000đ/.test(txt(dong(X))) && !nut(X, 'tru') && !!doiB(X), `C2. dòng X: "✓ Đã chọn: Phạt 200.000đ" + nút Đổi (${txt(dong(X))})`);
    ok(o(D1)?.dataset.trang === 'can_xu_ly' && /Cần · 1/.test(txt(o(D1))) && $('#bln-chot')?.disabled === true, `C3. còn ca Z → vẫn Cần xử lý · 1, Chốt ngày tắt (${txt(o(D1))})`);
    await bam(doiB(X), () => nut(X, 'tru'));
    ok(['phat', 'tru', 'khong'].every((k) => nut(X, k)) && nut(X, 'phat')?.getAttribute('aria-pressed') === 'true' && !!dong(X)?.querySelector('button[data-nhhuy]'), 'C4. Đổi: hiện lại 3 nút (nút đang chọn đậm) + Huỷ');
    { const n1 = goi('app_cv_nghi_han_chon').length; await bam(dong(X)?.querySelector('button[data-nhhuy]'), () => /✓ Đã chọn: Phạt/.test(txt(dong(X))));
      ok(goi('app_cv_nghi_han_chon').length === n1 && !nut(X, 'tru') && /✓ Đã chọn: Phạt/.test(txt(dong(X))), 'C5. Huỷ: về như cũ, không gọi máy chủ'); }
    await bam(doiB(X), () => nut(X, 'tru')); await bam(nut(X, 'tru'), () => /✓ Đã chọn: Trừ cả ca/.test(txt(dong(X)))); await sleep(200);
    L = await dsNh();
    ok(lx()?.nh_chon === 'tru' && lx()?.deduct_hours === 5.5 && lx()?.fine === 0 && cv(X, XL)[0]?.deduct_hours === 5.5 && cv(X, XL)[0]?.fine === 0 && cv(X, XL)[0]?.reason === 'nho_ql' && /✓ Đã chọn: Trừ cả ca \(5,5 giờ\)/.test(txt(dong(X))),
      `C6. Đổi → Trừ cả ca: trừ 5,5 giờ (đủ giờ lịch), bỏ phạt (${JSON.stringify({ c: lx()?.nh_chon, f: lx()?.fine, t: lx()?.deduct_hours })} · ${txt(dong(X))})`);
    await bam(doiB(X), () => nut(X, 'khong')); await bam(nut(X, 'khong'), () => /✓ Đã chọn: Không trừ/.test(txt(dong(X)))); await sleep(200);
    L = await dsNh();
    ok(lx()?.nh_chon === 'khong' && lx()?.fine === 0 && lx()?.deduct_hours === 0 && cv(X, XL)[0]?.reason === 'ma_chay' && /✓ Đã chọn: Không trừ/.test(txt(dong(X))), `C7. Đổi → Không trừ: phạt 0, trừ 0 (${JSON.stringify({ c: lx()?.nh_chon, f: lx()?.fine, t: lx()?.deduct_hours })})`);
    // ---- Z FULL TIME: Phạt một lần (chỉ phiếu đầu) → Đổi → Trừ cả ca (2,5 + 5,5)
    const zc = () => cv(Z, ZC)[0], zt = () => cv(Z, ZT)[0];
    await bam(nut(Z, 'phat'), () => /✓ Đã chọn: Phạt/.test(txt(dong(Z)))); await sleep(200);
    L = await dsNh();
    ok(lz()?.fine === 200000 && zc()?.fine === 200000 && zt()?.fine === 0 && lz()?.deduct_hours === 0 && zc()?.nh_chon === 'phat' && zt()?.nh_chon === 'phat',
      `D1. FULL TIME: phạt 200.000đ MỘT lần (phiếu Chiều 200.000 · phiếu Tối 0) (${zc()?.fine} · ${zt()?.fine})`);
    await bam(doiB(Z), () => nut(Z, 'tru')); await bam(nut(Z, 'tru'), () => /✓ Đã chọn: Trừ cả ca/.test(txt(dong(Z)))); await sleep(200);
    L = await dsNh();
    ok(lz()?.deduct_hours === 8 && zc()?.deduct_hours === 2.5 && zt()?.deduct_hours === 5.5 && lz()?.fine === 0 && zc()?.fine === 0 && /✓ Đã chọn: Trừ cả ca \(8 giờ\)/.test(txt(dong(Z))),
      `D2. FULL TIME → Trừ cả ca: trừ đủ 8 giờ (Chiều 2,5 + Tối 5,5), không phạt (${zc()?.deduct_hours} + ${zt()?.deduct_hours})`);
    // ---- chọn hết → Sẵn sàng chốt
    ok(o(D1)?.dataset.trang === 'san_sang' && $('#bln-ngay')?.dataset.trang === 'san_sang' && $('#bln-chot')?.disabled === false && $('#bln-nh')?.classList.contains('xong') && !/ca nghỉ hẳn chờ/.test(txt($('#bln-viec-nay'))),
      `E1. chọn hết: ngày 08 Sẵn sàng chốt, nút Chốt ngày sáng, khung xanh (${o(D1)?.dataset.trang} · ${txt($('#bln-viec-nay'))})`);
    window.__LUONG = { ...(window.__LUONG || {}), [month]: { qua_han: true, mo: false } };
    const eT = await loi(() => rpc('app_cv_nghi_han_chon', { p_cover: lx().id, p_chon: 'phat' })); delete window.__LUONG[month];
    ok(/đã chốt bảng công/.test(eT) && cv(X, XL)[0]?.nh_chon === 'khong', `E2. tháng đã chốt bảng công: máy chủ chặn đổi (${eT})`);
    // ---- ngày 09: ca chưa duyệt xong — không có nút, ngày vẫn Chờ duyệt
    o(D2)?.click(); await wait(() => $('#bln-ngay')?.dataset.d === D2, 60); await sleep(300);
    ok(o(D2)?.dataset.trang === 'cho_duyet' && $$('#bln-nh .bln-nh-dong').length === 1 && /Ca chưa duyệt xong ở Duyệt theo buổi/.test(txt(dong(Y))) && !$('#bln-nh button') && !/Ngừng làm/.test(txt(dong(Y))),
      `E3. ngày 09: ca nghỉ hẳn chưa duyệt — "Ca chưa duyệt xong ở Duyệt theo buổi", không nút, ngày Chờ duyệt (${o(D2)?.dataset.trang} · ${txt(dong(Y))})`);
    // ---- Chốt ngày 08 → khung chỉ xem, máy chủ chặn đổi
    o(D1)?.click(); await wait(() => $('#bln-ngay')?.dataset.d === D1, 60); await sleep(300);
    await bam($('#bln-chot'), () => $('#bln-chot-ok') || $('#bln-chot-loi')); await sleep(500);
    ok(!!$('#bln-chot-ok') && ['khop', 'da_chot'].includes($('#bln-ngay')?.dataset.trang), `F1. Chốt ngày 08 được sau khi chọn hết (${txt($('#bln-fkq'))} · ${$('#bln-ngay')?.dataset.trang})`);
    ok(!!$('#bln-nh') && !$('#bln-nh button') && /✓ Đã chọn: Không trừ/.test(txt(dong(X))) && /✓ Đã chọn: Trừ cả ca \(8 giờ\)/.test(txt(dong(Z))), `F2. ngày đã chốt: khung chỉ xem, không nút Đổi (${txt($('#bln-nh')).slice(-200)})`);
    const eD = await loi(() => rpc('app_cv_nghi_han_chon', { p_cover: lx().id, p_chon: 'phat' })); ok(/đã chốt lương/.test(eD) && cv(X, XL)[0]?.nh_chon === 'khong', `F3. ngày đã chốt: máy chủ chặn đổi (${eD})`);
    tran('F4');
    xong();
  } catch (e) { r.push(`LỖI ngoại lệ: ${e?.stack || e}`); xong(); }
};
