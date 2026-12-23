// Tệp 345 (quyền & bảo mật đợt 1, anh Tiến duyệt 23/12/2026): người KHÔNG có ca ở quán đó ngày đó thì máy chủ ẩn phần tiền
// → web ghi một dòng "Bạn không có ca ở quán này ngày này nên phần tiền được ẩn." thay cho các khối tiền trống.
// Chạy: role=nv&ngoaica=1 · role=ql&noassign=1&ngoaica=1 (bị ẩn) — role=nv · role=ql · role=chu (không cờ: web y như cũ). Máy tính + --phone.
// Máy chủ giả (ca_gia.js): &ngoaica=1 → app_ca_overview trả xem_tien = false, app_ca_get trả an_tien, app_ca_debt_week trả [];
// đang giữ phần của phiếu đang chốt thì thấy đủ. window.__CU345 = máy chủ cũ chưa trả ô xem_tien.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 300) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const P = new URLSearchParams(location.search); const role = P.get('role') || 'chu'; const an = !!P.get('ngoaica');
  const CAU = 'Bạn không có ca ở quán này ngày này nên phần tiền được ẩn.';
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(`${role}${an ? ' ngoài ca' : ''}: ${m}`);
  const hien = (el) => !!el && el.getClientRects().length > 0;   // đang hiện trên màn hình (không nằm trong khối ẩn)
  const thuong = (t) => String(t || '').replace(/\s+/g, ' ').toLowerCase();   // tiêu đề của web IN HOA bằng CSS → so chữ thường
  const chu = () => thuong($('#root')?.innerText);
  const bao = () => $$('#root [data-an-tien]');
  const tran = (noi) => { const w = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
    const wide = $$('#root *').filter((el) => el.offsetParent && el.getBoundingClientRect().right > w + 1 && !el.closest('.cw-wrap, .table-wrap')).map((el) => el.tagName + '.' + el.className).slice(0, 3);
    ok(sw <= w + 1 && !wide.length, `${noi}: không tràn ngang (${w}/${sw}${wide.length ? ' ' + wide.join(',') : ''})`); };
  const mo = async (hash, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = hash; await wait(sel, 200); await sleep(1200); };
  const dungCau = (noi) => { const L = bao();
    ok(L.length === 1 && hien(L[0]), `${noi}: có đúng một dòng báo ẩn tiền (${L.length})`);
    ok(L[0]?.innerText.trim() === CAU, `${noi}: câu chữ đúng nguyên văn (${(L[0]?.innerText || '').trim().slice(0, 70)})`);
    ok(!!L[0]?.matches('.alert.info'), `${noi}: kiểu dòng báo alert info`); };
  window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    // ---- dựng: ca đầu của một quán ĐÃ GỬI (có thu chi + một bàn nợ), ca kế ĐANG CHỐT chưa ai nhận (có thu chi + một bàn nợ)
    const ov = await rpc('app_ca_overview', { p_date: day }); const o = ov.find((x) => x.branch_code === 'LHP') || ov[0];
    const ca = ov.filter((x) => x.branch_id === o.branch_id).sort((a, b) => a._o - b._o);
    const A = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: ca[0].shift });
    for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: A, p_part: k, p_force: false });
    const RA = await rpc('app_ca_get', { p_id: A }); const e = (await rpc('app_ca_employees'))[0];
    const staff = (RA.staff || []).length ? RA.staff.map((s) => ({ ...s, worked: true, time_in: '06:45', time_out: '12:39' })) : [{ employee_id: e.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' }];
    await rpc('app_ca_save', { p_id: A, p: { rev_start: day + ' 06:45', rev_end: day + ' 12:39', total_revenue: 7000000, pos_cash: 4512000, pos_transfer: 2400000, reported_transfer: 2400000,
      cash_counted: 5362000, ipos_opening: 1000000, opening_cash: 1000000, pos_debt: 88000, pos_diff: -150000, cups: 50, goods: [], handover: [], staff,
      debts: [{ table_name: 'B7', amount: 88000, note: '' }], moves: [{ kind: 'tien_mat', amount: -150000, note: 'Mua đá' }] } });
    await rpc('app_ca_photo_add', { p_id: A, p_path: 'r' + A + '/ipos/a.jpg', p_kind: 'ipos' });
    for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: A, p_part: k, p_on: true });
    const B = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: ca[1].shift });
    const RB = await rpc('app_ca_get', { p_id: B });
    await rpc('app_ca_save', { p_id: B, p: { goods: [], handover: [], staff: (RB.staff || []).map((s) => ({ employee_id: s.employee_id, source: s.source || 'lich', role: s.role || null, worked: true })),
      debts: [{ table_name: 'B9', amount: 45000, note: '' }], moves: [{ kind: 'tien_mat', amount: -70000, note: 'Mua ống hút' }] } });
    const SA = (await rpc('app_ca_overview', { p_date: day })).find((x) => x.report_id === A);
    ok(SA?.status === 'hoan_thanh', `dựng được ca ${ca[0].shift} đã gửi và ca ${ca[1].shift} đang chốt ở ${o.branch_code}`);

    // ---- (a) / (c) trang Chốt ca, xem một quán
    const caHash = `#/ca?ngay=${day}&cn=${o.branch_id}`;
    await mo(caHash, '.ccn-bar');
    ok($$('.ccn-the').length >= 2 && /Xong|đối soát|kế toán/i.test($$('.ccn-the')[0]?.innerText || '') && !!$$('.ccn-the')[0]?.querySelector('.ccn-nut'), 'Chốt ca: thẻ ca vẫn có trạng thái và nút mở');
    if (an) {
      dungCau('Chốt ca');
      ok(!$('.nd-card') && !chu().includes('khách nợ trong ngày'), 'Chốt ca: không vẽ thẻ "Khách nợ trong ngày"');
      ok(!/b7|88\.000/.test(chu()), 'Chốt ca: không lộ tên bàn nợ, số tiền nợ');
    } else {
      ok(!bao().length, 'Chốt ca: không có dòng báo ẩn tiền');
      const nd = thuong($('.nd-card')?.innerText); ok(nd.includes('khách nợ trong ngày') && nd.includes('b7') && nd.includes('88.000'), 'Chốt ca: thẻ "Khách nợ trong ngày" như cũ (có bàn B7 88.000)');
      window.__CU345 = true; await mo(caHash, '.ccn-bar');   // máy chủ cũ chưa trả ô xem_tien → coi như được xem
      ok(!bao().length && /B7/.test($('.nd-card')?.innerText || ''), 'Chốt ca, máy chủ chưa có ô xem_tien: vẫn như cũ');
      window.__CU345 = false;
    }
    tran('Chốt ca');

    // ---- (b) / (c) phiếu ĐÃ GỬI
    await mo('#/ca/phieu?id=' + A, '#pc-form');
    ok(!!$('#pc-form') && $$('.st-row').length >= 1 && chu().includes('ai làm ca'), 'Phiếu đã gửi: mở được, còn danh sách người làm ca');
    const TIEN = ['#moves', '#debts', '#diff-box', '#total_revenue', '#rev_end', '#cash_counted'];
    if (an) {
      dungCau('Phiếu đã gửi');
      const lo = TIEN.filter((s) => hien($(s)));
      ok(!lo.length, `Phiếu đã gửi: không còn khối tiền trống (${lo.join(', ') || 'ẩn hết'})`);
      const sot = ['chi tiết thu chi', 'nợ phát sinh ca này', 'khách chưa thanh toán', 'tổng doanh thu', 'nhận két đầu ca', 'thời gian doanh thu', 'mua đá', '7.000.000', '88.000'].filter((t) => chu().includes(t));
      ok(!sot.length, `Phiếu đã gửi: không còn chữ / số của phần tiền (${sot.join(', ') || 'sạch'})`);
      const oHien = $$('#root input, #root textarea').filter(hien).map((i) => i.value).filter((v) => /Mua đá|7\.000\.000|88\.000|^B7$/.test(v));
      ok(!oHien.length, `Phiếu đã gửi: không ô nào đang hiện còn số tiền (${oHien.join(', ') || 'sạch'})`);
      ok(!!bao()[0] && $$('.pc-part-h').some((h) => thuong(h.innerText).includes('phần tiền') && (h.compareDocumentPosition(bao()[0]) & Node.DOCUMENT_POSITION_FOLLOWING)), 'Phiếu đã gửi: dòng báo nằm dưới mục Phần tiền');
    } else {
      ok(!bao().length, 'Phiếu đã gửi: không có dòng báo ẩn tiền');
      const thieu = TIEN.filter((s) => !hien($(s)));
      ok(!thieu.length, `Phiếu đã gửi: đủ các khối tiền như cũ (${thieu.join(', ') || 'đủ'})`);
      ok($('#total_revenue')?.value === '7.000.000' && $$('#moves input').some((i) => i.value === 'Mua đá') && $$('#debts input').some((i) => i.value === 'B7'), 'Phiếu đã gửi: doanh thu, thu chi, bàn nợ như cũ');
    }
    ok(!$('#root .alert.error:not([hidden])'), 'Phiếu đã gửi: không có dòng lỗi');
    tran('Phiếu đã gửi');

    // ---- phiếu ĐANG CHỐT chưa ai nhận: người ngoài ca vẫn bấm "Tôi chốt ca này" được, nhận xong thấy lại đủ
    await mo('#/ca/phieu?id=' + B, '.cm-col');
    ok(!!$('#cm-claim') && !$('#cm-claim').disabled && hien($('#cm-claim')), 'Phiếu đang chốt: có nút "Tôi chốt ca này", bấm được');
    if (an) {
      dungCau('Phiếu đang chốt');
      ok(!$('.pc-nhac') && !/88\.000|b7|mua ống hút|70\.000/.test(chu()), 'Phiếu đang chốt: không lộ khách nợ, thu chi');
    } else {
      ok(!bao().length, 'Phiếu đang chốt: không có dòng báo ẩn tiền');
      ok(/88\.000/.test($('.pc-nhac')?.innerText || ''), 'Phiếu đang chốt: dòng nhắc "Khách đang nợ" như cũ');
    }
    tran('Phiếu đang chốt');
    $('#cm-claim').click(); await wait('#cm-next', 100); await sleep(900);
    ok(!!$('#cm-next') && !bao().length, 'Nhận chốt ca xong: vào các bước chốt ca, hết dòng báo');
    const RB2 = await rpc('app_ca_get', { p_id: B });
    ok(!RB2.an_tien && (RB2.moves || []).length === 1 && (RB2.debts || []).length === 1, `Nhận chốt ca xong: máy chủ trả đủ thu chi, khách nợ của phiếu (${(RB2.moves || []).length} thu chi, ${(RB2.debts || []).length} nợ)`);
    $('[data-shift-step="2"]')?.click(); await wait('#cm-open', 100); await sleep(700);
    const tienB = chu() + ' ' + thuong($$('#cm-root input, #cm-root textarea').map((i) => i.value).join(' '));
    ok(tienB.includes('mua ống hút') && tienB.includes('b9'), 'Nhận chốt ca xong: bước Tiền hiện lại khoản thu chi và bàn nợ đã ghi');
    const RB3 = await rpc('app_ca_get', { p_id: B });
    ok((RB3.moves || []).length === 1 && (RB3.debts || []).length === 1, `Lưu khi sang bước: không mất dòng thu chi, khách nợ (${(RB3.moves || []).length} thu chi, ${(RB3.debts || []).length} nợ)`);
    tran('Bước Tiền sau khi nhận');
    if (an) {   // đã là người của một phiếu quán này hôm nay → trang Chốt ca hết dòng báo, thẻ khách nợ hiện lại
      await mo(caHash, '.ccn-bar');
      ok(!bao().length && /B7/.test($('.nd-card')?.innerText || ''), 'Nhận chốt ca xong: trang Chốt ca hết dòng báo, thẻ khách nợ hiện lại');
    }
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e) + ' ' + String(e?.stack || '').split('\n')[1]); }
  (window.__ERR || []).forEach((x) => bad.push('lỗi trang: ' + String(x).slice(0, 300)));
  out.push({ quyen345: { ok: good, fail: bad } });
};
