// Bài thử 15/12 (tệp 309): Mở ca đầu giờ. Ca trước chưa gửi phiếu → trang Mở ca chờ, phiếu chốt ca vẫn vào được;
// ca trước gửi rồi → phiếu chốt ca chuyển sang Mở ca; kiểm từng khách nợ (chỉ nợ khách) → Mở ca → trang "Mở ca thành công";
// thẻ ca ở Chốt ca hiện "Mở ca HH:MM". role = nv / ql / chu, máy tính + điện thoại.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)]; const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const wait = async (f, n = 120) => { for (let i = 0; i < n; i++) { if (typeof f === 'string' ? $(f) : f()) return true; await sleep(100); } return false; };
  const rong = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const toi = async (h, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(sel, 150); await sleep(500); };
  window.alert = () => {}; window.__MOCA = 1;
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA: T } = await import('../test/data.js'); const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ov = (await rpc('app_ca_overview', { p_date: day })).filter((x) => !/full\s*time/i.test(x.shift));
    const br = ov.find((x) => ov.filter((y) => y.branch_id === x.branch_id).length >= 2).branch_id, L = ov.filter((x) => x.branch_id === br);
    const pid = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: L[0].shift }), id = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: L[1].shift });
    const P = T.shift_reports.find((x) => x.id === pid), C = T.shift_reports.find((x) => x.id === id);
    P.status = 'dang_chot'; C.status = 'dang_chot';
    const nd = Math.max(0, ...T.shift_debts.map((x) => x.id)) + 1, hd = Math.max(0, ...T.handover_items.map((x) => x.id)) + 1;
    T.shift_debts.push({ id: nd, branch_id: br, report_id: pid, table_name: 'Bàn 7 thử', amount: 85000, kind: 'bill', grp: 'khach', created_at: day + ' 08:10:00' },
      { id: nd + 1, branch_id: br, report_id: pid, table_name: 'Khách áo xanh thử', amount: 120000, kind: 'bill', grp: 'khach', created_at: day + ' 09:00:00' },
      { id: nd + 2, branch_id: br, report_id: pid, table_name: 'Nợ chủ thử', amount: 50000, kind: 'muon', grp: 'chu', created_at: day + ' 09:30:00' });
    T.handover_items.push({ id: hd, branch_id: br, report_id: pid, content: 'Máy pha rò nước thử', created_by: 1, created_at: day + ' 10:00:00' });

    // 1) ca trước chưa gửi: phiếu chốt ca vẫn mở được, trang Mở ca ở chế độ chờ
    await toi('#/ca/phieu?id=' + id, '.cm-col, #mc'); ok(location.hash.startsWith('#/ca/phieu') && !!$('.cm-col'), 'ca trước chưa gửi: vẫn vào phiếu chốt ca'); ok(!$('.mc-vao'), 'chưa mở ca: phiếu không có dòng Đã mở ca');
    await toi('#/ca/mo?id=' + id, '#mc'); const nut0 = $('#mc .btn.w');
    ok(!!$('#mc-cho') && nut0?.disabled && /Chờ ca/.test(nut0.textContent), `trang Mở ca đang chờ ca trước (${nut0?.textContent || '-'})`); ok(rong(), 'chờ: không tràn ngang');

    // 2) ca trước gửi phiếu → phiếu chốt ca tự chuyển sang Mở ca
    P.status = 'hoan_thanh'; P.completed_at = day + ' 12:40:00';
    await toi('#/ca/phieu?id=' + id, '#mc-no, .cm-col'); ok(location.hash.startsWith('#/ca/mo') && !!$('#mc-no'), `phiếu chốt ca chuyển sang Mở ca (${location.hash})`);
    const V = await rpc('app_ca_mo_xem', { p_report: id }), n = V.no.length;
    ok(V.no.some((d) => d.id === nd) && V.no.some((d) => d.id === nd + 1) && !V.no.some((d) => d.id === nd + 2), 'chỉ hiện nợ khách, không hiện nợ chủ');
    ok($$('[data-no]').length === n && n >= 2, `đủ ${n} dòng khách nợ`); ok($$('.mc-r .c').some((x) => x.textContent.includes('Máy pha rò nước thử')), 'hiện việc tồn đọng');
    const mo = () => $('#mc-mo'); ok(mo().disabled && new RegExp(`còn ${n}`).test(mo().textContent), `nút khoá khi chưa kiểm (${mo().textContent})`);
    const bam = (did, k) => $(`[data-no="${did}"] [data-k="${k}"]`).click();
    bam(nd, 'ngoi'); await sleep(150); bam(nd + 1, 'khong'); await sleep(150);
    ok(/chịu khoản này/.test($(`[data-no="${nd + 1}"]`).textContent), 'chọn Không thấy khách: báo ca nào chịu');
    ok(/ca .* chịu khoản này/i.test($(`[data-no="${nd}"]`).textContent), 'chọn Khách còn ngồi: báo ca này chịu');
    for (const d of V.no) if (![nd, nd + 1].includes(d.id)) { bam(d.id, 'ngoi'); await sleep(50); }
    ok(!mo().disabled && mo().textContent.trim() === 'Mở ca', 'kiểm hết thì nút thành Mở ca'); ok(rong(), 'kiểm khách: không tràn ngang');

    // 3) Mở ca → trang thành công
    mo().click(); await wait('#mc-xong', 60); await sleep(400);
    ok(!!$('#mc-xong') && /Mở ca thành công/.test($('#mc-xong').textContent), 'hiện Mở ca thành công');
    ok(/chụp màn hình này nộp vào HRM/.test($('#mc').textContent), 'nhắc mọi người chụp nộp HRM');
    const tb = $('.tabbar'); ok(!tb || getComputedStyle(tb).display === 'none', 'ẩn thanh dưới để chụp gọn');
    ok($$('#mc-nhan .mc-tag.ngoi').length === n - 1 && $$('#mc-nhan .mc-tag.khong').length === 1, 'nhãn Còn ngồi / Không thấy đúng số');
    const N = (T.ca_no_nhan || []).filter((x) => x.report_id === id);
    ok(N.length === n && N.find((x) => x.debt_id === nd)?.kind === 'ngoi' && N.find((x) => x.debt_id === nd + 1)?.kind === 'khong', 'máy chủ ghi đủ lần kiểm');
    ok((T.ca_mo || []).filter((x) => x.report_id === id).length === 1, 'máy chủ ghi một lần mở ca'); ok(rong(), 'thành công: không tràn ngang');

    // 4) mở xong: vào phiếu chốt ca bình thường, thẻ ca hiện giờ mở
    $('#mc a.btn')?.click(); await wait('.cm-col', 100); await sleep(400);
    ok(location.hash.startsWith('#/ca/phieu') && !!$('.cm-col'), 'Vào phiếu chốt ca sau khi mở'); ok(!document.body.classList.contains('mc-chup'), 'thanh dưới hiện lại');
    // 4b) người đến sau: phiếu chốt ca có dòng "Đã mở ca … Xem trang Mở ca để chụp" → bấm ra lại trang Mở ca thành công
    const vao = $('.mc-vao'); ok(vao && vao.getAttribute('href') === '#/ca/mo?id=' + id && /Đã mở ca lúc \d\d:\d\d/.test(vao.textContent) && /chụp nộp HRM/.test(vao.textContent), `phiếu có dòng dẫn lại trang Mở ca (${vao?.textContent.replace(/\s+/g, ' ').trim() || '-'})`);
    ok(rong(), 'phiếu có dòng Đã mở ca: không tràn ngang');
    vao?.click(); await wait('#mc-xong', 100); await sleep(400);
    ok(location.hash.startsWith('#/ca/mo') && !!$('#mc-xong') && $$('#mc-nhan .mc-tag').length === n, 'bấm dòng Đã mở ca: ra lại trang Mở ca thành công, đủ khách nợ đã kiểm');
    ok((T.ca_mo || []).filter((x) => x.report_id === id).length === 1, 'xem lại không ghi thêm lần mở ca');
    await toi(`#/ca?ngay=${day}&cn=${br}`, '.ccn-3'); const the = $(`.cw-c[data-id="${id}"]`);
    ok(the && /Mở ca \d\d:\d\d/.test(the.textContent) && /1 khoản không thấy khách/.test(the.textContent), `thẻ ca hiện giờ mở ca (${the?.textContent.replace(/\s+/g, ' ').slice(0, 90) || '-'})`);
    ok(rong(), 'Chốt ca: không tràn ngang');
  } catch (e) { r.push('LỖI flow ' + e.message); }
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'mo309', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong });
};
