// Tệp 335 (anh Tiến chốt 22/12/2026) — chốt ca nhầm cơ sở. Chuyện 20/12: nhân viên đổi ca, làm ở quán B nhưng mở phiếu quán A rồi gõ số máy Fabi của B.
// Không chặn theo lịch; chỉ HỎI LẠI khi số dư đầu ca trùng đúng tiền ca trước của MỘT CƠ SỞ KHÁC để lại. Thử:
//   1. người không có tên trong lịch: bước đầu (trước khi nhận chốt) thấy rõ "không có tên trong lịch ca … ở <quán>" + đường chọn cơ sở khác; quản lý không thấy
//   2. số dư đầu đúng quán / gối đầu / số lạ → không hỏi; trùng tiền ca trước của quán khác → hộp "Bạn đang làm ở cơ sở nào?" có tên quán kia
//   3. đóng hộp → đứng lại bước Tiền; "Vẫn chốt <quán này>" → đi tiếp, lần sau không hỏi lại cùng số
//   4. máy chủ lỗi → không hỏi, chốt tiếp như cũ
//   5. "Chuyển sang phiếu <quán kia>" → sang phiếu cùng ngày cùng ca của quán kia, đã nhận chốt, mang theo số / ảnh / thu chi / bàn giao,
//      mở ở bước Nhân viên; phiếu quán nhầm trở về như chưa ai chốt (không số, không người nhận)
// Chạy: role=c1 (nhân viên) và role=ql, index.html + test/phone.html. Số thử, không phải số thật.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (s) => (($(s) || {}).innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 300) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const setv = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const num = (k, v) => setv($(`.cm-num[data-f="${k}"]`), v);
  const r = []; const errs = [];
  const ok = (c, m) => { r.push((c ? 'ĐẠT ' : 'HỎNG ') + m); if (!c) errs.push(m); };
  const W = (m) => { const w = document.documentElement.clientWidth; const sw = document.documentElement.scrollWidth; const dl = $('dialog[open]');
    const wide = dl ? [...dl.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > w + 1).length : 0; ok(sw <= w + 1 && !wide, `${m}: không tràn ngang (${sw}/${w}${wide ? ', hộp tràn ' + wide : ''})`); };
  const stepNow = () => $$('.sc-steps button').findIndex((b) => b.getAttribute('aria-current') === 'step');
  window.confirm = () => true;
  const photo = async () => {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 60; cv.getContext('2d').fillRect(0, 0, 40, 60);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg'));
    const dt = new DataTransfer(); dt.items.add(new File([blob], 'phieu.jpg', { type: 'image/jpeg' }));
    const inp = $('#cm-photo'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); for (let i = 0; i < 60 && !$('.cm-photos figure'); i++) await sleep(100); await sleep(600);
  };
  const open = async (id) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/ca/phieu?id=' + id; await wait('.cm-col'); await sleep(700); $$('dialog[open]').forEach((d) => d.close()); };
  const toTien = async () => {   // mở lại trang có thể đứng ở bước Kiểm tra (đã lưu) → lùi về Tiền; còn ở phần việc → đi tới
    for (let i = 0; i < 3 && stepNow() > 2; i++) { $('#cm-back').click(); await sleep(900); }
    for (let i = 0; i < 4 && !$('.cm-num[data-f="ipos_opening"]'); i++) { $$('[data-t]').forEach((x) => { if (!x.value) setv(x, x.dataset.k === 'time_in' ? '12:30' : '17:30'); }); $('#cm-next').click(); await sleep(900); } };
  const fill = (dau) => {   // Fabi thử: doanh thu 900.000 = CK 600.000 + TM 300.000; đếm = số dư đầu + 300.000
    num('ipos_opening', String(dau)); num('total_revenue', '900000'); num('pos_transfer', '600000'); num('pos_cash', '300000'); num('pos_debt', '0'); num('cash_counted', String(dau + 300000));
    if ($('.cm-num[data-f="pos_diff"]')) num('pos_diff', '0');
    if ($('#cm-close')) setv($('#cm-close'), $('#cm-close').value || (new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) + 'T17:20'));
    setv($('#cm-hot'), '600000'); if ($('#cm-nomoves')) { $('#cm-nomoves').checked = true; $('#cm-nomoves').dispatchEvent(new Event('change', { bubbles: true })); }
  };
  const nextTien = async () => { $('#cm-next').click(); for (let i = 0; i < 40 && !$('#cs-f') && stepNow() === 2; i++) await sleep(100); await sleep(300); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(2000);
    const { rpc, sb } = await import('../js/sb.js'); const { state } = await import('../js/app.js');
    for (const m of ['../js/chot_ca_moi.js', '../js/pages/phieu_ca.js']) await Promise.race([import(m).catch(() => 0), sleep(4000)]);
    const me = state.me; const isQl = !!me.perms?.doi_soat;
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ov = await rpc('app_ca_overview', { p_date: day });
    const sh = [...new Set(ov.map((o) => o.shift))]; const S0 = sh[0], S1 = sh[1];
    const coCa = (b) => ov.some((o) => o.branch_id === b && o.shift === S1);
    const B = [...new Set(ov.map((o) => o.branch_id))].filter(coCa); const A = B[0], K = B[1];
    const code = (b) => (ov.find((o) => o.branch_id === b) || {}).branch_code;
    ok(!!A && !!K, `dữ liệu thử có 2 quán cùng ca ${S1} (${code(A)}, ${code(K)})`);
    // dựng: ca đầu ngày của hai quán đã gửi, để lại 3.096.000 (quán A) và 1.806.000 (quán K) — như 20/12
    for (const [b, tien] of [[A, 3096000], [K, 1806000]]) {
      const id0 = await rpc('app_ca_open', { p_branch: b, p_date: day, p_shift: S0 });
      await sb.from('shift_reports').update({ status: 'hoan_thanh', cash_counted: tien, completed_at: day + ' 12:30', rev_end: day + ' 12:30' }).eq('id', id0);
    }
    const id = await rpc('app_ca_open', { p_branch: A, p_date: day, p_shift: S1 });
    // ---- 1. người không có tên trong lịch: nhắc ngay ở bước đầu
    { const R = await rpc('app_ca_get', { p_id: id }); const others = (R.staff || []).filter((s) => Number(s.employee_id) !== Number(me.employee_id));
      await rpc('app_ca_save', { p_id: id, p: { moves: [], goods: [], handover: [], debts: [], staff: others.map((s) => ({ employee_id: s.employee_id, source: s.source || 'lich', role: s.role || null, worked: true })) } }); }
    await open(id);
    const nl = $('.cm-ngoailich');
    if (isQl) ok(!nl, '1. quản lý không thấy dòng nhắc ngoài lịch ở bước đầu');
    else ok(!!nl && new RegExp(`không có tên trong lịch ca ${S1} ở ${code(A)}`).test(nl.innerText) && !!nl.querySelector('a[href^="#/ca?ngay="]') && !!$('#cm-claim'),
      `1. bước đầu (chưa nhận chốt): "${(nl?.innerText || '(không có)').slice(0, 110)}" + đường chọn cơ sở khác + vẫn có nút Tôi chốt ca này`);
    W('1. bước đầu');
    $('#cm-claim').click(); await wait('.cm-person, #cm-helper, [data-hp]'); await sleep(800); $$('dialog[open]').forEach((d) => d.close());
    ok(!$('.cm-ngoailich'), '1b. đã nhận chốt → dòng nhắc bước đầu không còn');
    if (!isQl) ok(new RegExp(`ở ${code(A)}`).test(txt('.cm-notinca')), `1c. bước Nhân viên: dòng nhắc ghi rõ cơ sở (${txt('.cm-notinca').slice(0, 80)})`);
    if (!$$('.cm-person').length || $$('.cm-person').every((p) => /Nghỉ/.test(p.querySelector('[aria-pressed="true"]')?.innerText || ''))) {
      $('[data-hp="in"]')?.click(); await wait('[data-add-emp]', 100); $('[data-add-emp]')?.click(); await sleep(400); }
    await toTien();
    ok(!!$('.cm-num[data-f="ipos_opening"]'), `tới bước Tiền (bước ${stepNow() + 1})`);
    await photo();
    // ---- 2. không hỏi khi số dư đầu đúng quán / gối đầu / số lạ
    for (const [dau, m] of [[3096000, 'đúng tiền ca trước của quán này'], [1000000, 'tiền gối đầu'], [1234000, 'số lạ']]) {
      fill(dau); await sleep(300); await nextTien();
      ok(!$('#cs-f') && stepNow() === 3, `2. số dư đầu ${dau.toLocaleString('vi-VN')} (${m}) → không hỏi, sang bước Kiểm tra (bước ${stepNow() + 1})`);
      $$('dialog[open]').forEach((d) => d.close()); $('#cm-back').click(); await sleep(900);
    }
    // ---- 4. máy chủ lỗi → không hỏi
    window.__CS_LOI = true; fill(1806000); await sleep(300); await nextTien();
    ok(!$('#cs-f') && stepNow() === 3, `4. máy chủ lỗi → không hỏi, chốt tiếp như cũ (bước ${stepNow() + 1})`);
    window.__CS_LOI = false; $('#cm-back').click(); await sleep(900);
    // trang mở lại (hết nhớ câu trả lời / số đã hỏi)
    await open(id); await toTien();
    // ---- 2b. trùng tiền ca trước của quán khác → hỏi
    fill(1806000); await sleep(300); await nextTien();
    const f = $('#cs-f');
    ok(!!f && /Bạn đang làm ở cơ sở nào/i.test(f.innerText) && new RegExp(`ca ${S0} của ${code(K)}`).test(f.innerText) && new RegExp(`ca ${S0} của ${code(A)} để lại 3.096.000`).test(f.innerText) && f.innerText.includes('1.806.000') && f.innerText.includes('3.096.000'),
      `2b. số dư đầu 1.806.000 = tiền ca ${S0} của ${code(K)} → hộp hỏi: "${(f?.innerText || '(không có)').replace(/\s+/g, ' ').slice(0, 160)}"`);
    ok(!!$(`[data-cs-to="${K}"]`) && new RegExp(`Chuyển sang phiếu ${code(K)}`, 'i').test($(`[data-cs-to="${K}"]`)?.innerText || '') && new RegExp(`Vẫn chốt ${code(A)}`, 'i').test(txt('#cs-giu')), '2c. hai nút: Chuyển sang phiếu quán kia · Vẫn chốt quán này');
    W('2b. hộp hỏi cơ sở');
    // ---- 3. đóng hộp → đứng lại; Vẫn chốt → đi tiếp, không hỏi lại
    $('#cs-f').closest('dialog').close(); await sleep(500);
    ok(stepNow() === 2 && !$('#cs-f'), `3. đóng hộp → vẫn ở bước Tiền (bước ${stepNow() + 1})`);
    await nextTien(); ok(!!$('#cs-f'), '3b. bấm tiếp lần nữa → hỏi lại');
    $('#cs-giu').click(); await sleep(1200);
    ok(stepNow() === 3 && !$('#cs-f'), `3c. "Vẫn chốt ${code(A)}" → sang bước Kiểm tra (bước ${stepNow() + 1})`);
    $('#cm-back').click(); await sleep(900); await nextTien();
    ok(!$('#cs-f') && stepNow() === 3, '3d. cùng số dư đầu, lần sau không hỏi lại');
    $('#cm-back').click(); await sleep(900);
    // ---- 5. chuyển sang phiếu quán kia
    await open(id); await toTien(); fill(1806000); await sleep(300);
    const mv0 = (await rpc('app_ca_get', { p_id: id })).photos?.length || 0;
    await nextTien(); $(`[data-cs-to="${K}"]`)?.click();
    for (let i = 0; i < 60 && location.hash === '#/ca/phieu?id=' + id; i++) await sleep(100);
    await wait('.cm-col'); await sleep(1200); $$('dialog[open]').forEach((d) => d.close());
    const nid = Number((location.hash.match(/id=(\d+)/) || [])[1]);
    const T2 = nid ? await rpc('app_ca_get', { p_id: nid }) : {}; const S2 = await rpc('app_ca_get', { p_id: id });
    const P2 = nid ? await rpc('app_ca_parts', { p_id: nid }) : { parts: [] }; const PS = await rpc('app_ca_parts', { p_id: id });
    ok(nid && nid !== id && T2.branch_id === K && T2.shift === S1 && T2.work_date === day, `5. sang phiếu ca ${S1} của ${code(K)} cùng ngày (phiếu ${nid}, cơ sở ${T2.branch_code})`);
    ok(Number(T2.ipos_opening) === 1806000 && Number(T2.cash_counted) === 2106000 && Number(T2.total_revenue) === 900000 && (T2.photos || []).length === mv0 && mv0 > 0,
      `5b. mang theo số đã nhập + ảnh phiếu Fabi (số dư đầu ${T2.ipos_opening}, đếm ${T2.cash_counted}, doanh thu ${T2.total_revenue}, ảnh ${(T2.photos || []).length}/${mv0})`);
    ok(P2.parts.filter((p) => ['tien', 'nhan_su'].includes(p.part)).every((p) => p.mine) && !$('#cm-claim') && stepNow() === 0,
      `5c. đã nhận chốt phiếu mới, mở ở bước Nhân viên để xem lại người làm (bước ${stepNow() + 1})`);
    ok(new RegExp(code(K)).test(txt('.cm-col h1, h1')), `5d. đầu trang ghi cơ sở mới (${txt('.cm-col h1, h1').slice(0, 40)})`);
    ok(S2.ipos_opening == null && S2.cash_counted == null && S2.total_revenue == null && !(S2.photos || []).length && PS.parts.every((p) => !p.claimed_by),
      `5e. phiếu ${code(A)} trở về như chưa ai chốt (số dư đầu ${S2.ipos_opening}, ảnh ${(S2.photos || []).length}, người nhận ${PS.parts.filter((p) => p.claimed_by).length})`);
    W('5. phiếu mới sau khi chuyển');
  } catch (e) { errs.push('lỗi: ' + e.message); r.push('LỖI ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  out.push({ route: 'chốt ca nhầm cơ sở (tệp 335)', title: r.join(' || '), len: 0, errs: [...errs, ...(window.__ERR || [])] });
};
