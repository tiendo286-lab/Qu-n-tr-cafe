// Luật chốt tiền đợt 1b (tệp 273): ngân hàng của ca nhận âm → quản lý làm phiếu "Chuyển tiền về quỹ" ở bước ② Tiền, chọn tháng; chưa có phiếu thì chưa Hoàn thành được.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: lct_gia.js (window.__VQ).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(400); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; };
  const L = () => window.__LOG.filter((x) => x[0] === 'rpc'); const calls = (n) => L().filter((x) => x[1] === n);
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    const ID = 182;
    try { await rpc('app__test_ca_staff', { p_id: ID, p_n: 2 }); } catch (_) { /* hook cũ */ }
    await rpc('app_ds2_work_ok', { p_report: ID, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] });
    // 1. ca không nhận âm: không có khung
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm');
    ok(!$('#dsm-vq'), 'ca không nhận âm thì không có khung Chuyển tiền về quỹ');
    // 2. ca nhận âm: khung đỏ + nút, Hoàn thành bị chặn
    window.__VQ[ID] = { received: -131346000, need: true, can: true, ca_month: '2026-12',
      accounts: [{ id: 41, bank: 'NH thử', account_no: '0001', received: -131500000 }, { id: 42, bank: 'NH thử', account_no: '0002', received: 154000 }],
      months: [{ month: '2026-11', closed: false, ok: true }, { month: '2026-12', closed: false, ok: true }], slips: [] };
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-vq');
    const box = $('#dsm-vq'); const sec = box?.closest('.dsm-sec');
    ok(!!box && sec?.dataset.pm === 'ck', 'khung nằm trong phần Chuyển khoản');
    ok(/nhận về −131\.346\.000/.test(box?.innerText || ''), 'khung ghi đúng số âm: ' + (box?.innerText || '').slice(0, 120));
    ok(/Chưa có phiếu thì chưa Hoàn thành được/.test(box?.innerText || ''), 'khung nói rõ chưa Hoàn thành được');
    ok(box?.classList.contains('chua'), 'khung đỏ khi còn âm');
    fits('khung còn âm');
    let e = await rpc('app_ds2_finish', { p_report: ID, p_parts: [], p_ticks: [] }).then(() => '', (x) => x.message);
    ok(/Chuyển tiền về quỹ/.test(e), 'máy chủ (giả) chặn Hoàn thành khi còn âm: ' + e);
    // 3. hộp phiếu: số mặc định = phần âm, bắt chọn tháng, chọn tài khoản tụt nhiều nhất
    $('#dsm-vqadd').click(); await wait(() => dlg());
    let d = dlg(); ok(d && d.querySelector('[name=amt]').value.replace(/\D/g, '') === '131346000', 'số tiền mặc định = phần âm: ' + d?.querySelector('[name=amt]')?.value);
    ok(d.querySelectorAll('input[name=month]').length === 2 && !d.querySelector('input[name=month]:checked'), 'có 2 tháng để chọn, chưa chọn sẵn');
    ok(d.querySelector('[name=acc]')?.value === '41', 'tài khoản mặc định là tài khoản tụt nhiều nhất');
    fits('hộp phiếu');
    const n0 = calls('app_ca_ve_quy_save').length;
    d.querySelector('form').requestSubmit(); await sleep(300);
    ok(calls('app_ca_ve_quy_save').length === n0 && /Chọn tiền của tháng nào/.test(d.innerText), 'chưa chọn tháng thì không gửi');
    set(d.querySelector('[name=amt]'), '132.329.000'); d.querySelector('input[name=month][value="2026-11"]').checked = true; set(d.querySelector('[name=note]'), 'chuyển về Chủ');
    d.querySelector('form').requestSubmit(); d.querySelector('form').requestSubmit();
    await wait(() => !dlg(), 60); await wait(() => $('#dsm-vq.xong'), 60); await sleep(300);
    const sv = calls('app_ca_ve_quy_save');
    ok(sv.length === n0 + 1, 'bấm hai lần chỉ lưu một phiếu: ' + (sv.length - n0));
    const p = sv[sv.length - 1]?.[2]; ok(p && p.p_report === ID && p.p.amount === 132329000 && p.p.month === '2026-11' && p.p.account_id === 41 && p.p.note === 'chuyển về Chủ', 'gửi đúng ca / số / tháng / tài khoản: ' + JSON.stringify(p));
    const b2 = $('#dsm-vq');
    ok(b2 && /Đã có phiếu chuyển tiền về quỹ/.test(b2.innerText) && /983\.000/.test(b2.innerText), 'sau phiếu: ca nhận 983.000: ' + (b2?.innerText || '').slice(0, 160));
    ok(/tiền tháng 11\/2026/.test(b2?.innerText || '') && /chờ Chủ nhận/.test(b2?.innerText || ''), 'dòng phiếu ghi tháng + chờ Chủ nhận');
    ok(!$('#dsm-vqadd'), 'hết âm thì không còn nút làm phiếu');
    fits('đã có phiếu');
    // 4. xoá phiếu: bắt lý do, số về như cũ
    $('[data-vqdel]').click(); await wait(() => dlg()); d = dlg();
    d.querySelector('form').requestSubmit(); await sleep(300); ok(calls('app_ca_ve_quy_delete').length === 0 && /Ghi lý do/.test(d.innerText), 'xoá không lý do thì không gửi');
    set(d.querySelector('[name=reason]'), 'ghi nhầm tháng'); d.querySelector('form').requestSubmit(); await wait(() => !dlg(), 60); await wait(() => $('#dsm-vqadd'), 60); await sleep(300);
    ok(calls('app_ca_ve_quy_delete').length === 1 && calls('app_ca_ve_quy_delete')[0][2].p_reason === 'ghi nhầm tháng', 'xoá gửi đúng lý do');
    ok(/nhận về −131\.346\.000/.test($('#dsm-vq')?.innerText || ''), 'xoá xong số về như cũ');
    // 5. tháng đã chốt: không chọn được
    window.__VQ[ID].months[0].closed = true;
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-vqadd'); $('#dsm-vqadd').click(); await wait(() => dlg()); d = dlg();
    ok(d.querySelector('input[name=month][value="2026-11"]').disabled && /đã chốt/.test(d.textContent), 'tháng đã chốt thì ô chọn bị khoá');
    d.querySelector('[data-x]').click(); await wait(() => !dlg(), 30);
    // 5b. Nợ Kho tổng ghi trong ca (trả hộ Kho tổng) giải thích một phần phần âm: chỉ còn phần còn lại; đủ thì không chặn
    window.__VQ[ID].months[0].closed = false; window.__VQ[ID].kho = 131000000;
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-vq');
    ok(/đã có Nợ Kho tổng 131\.000\.000/.test($('#dsm-vq')?.innerText || '') && /còn −346\.000 chưa có phiếu/.test($('#dsm-vq')?.innerText || ''), 'khung trừ phần Nợ Kho tổng: ' + ($('#dsm-vq')?.innerText || '').slice(0, 200));
    $('#dsm-vqadd').click(); await wait(() => dlg()); d = dlg();
    ok(d.querySelector('[name=amt]').value.replace(/\D/g, '') === '346000', 'số mặc định = phần âm còn lại: ' + d.querySelector('[name=amt]').value);
    d.querySelector('[data-x]').click(); await wait(() => !dlg(), 30);
    e = await rpc('app_ds2_finish', { p_report: ID, p_parts: [], p_ticks: [] }).then(() => '', (x) => x.message);
    ok(/còn −346\.000 chưa có phiếu/.test(e), 'còn phần âm thì vẫn chặn Hoàn thành: ' + e);
    window.__VQ[ID].kho = 131346000;
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm');
    ok(!$('#dsm-vq'), 'Nợ Kho tổng đủ bù phần âm thì không còn khung');
    e = await rpc('app_ds2_finish', { p_report: ID, p_parts: [], p_ticks: [] }).then(() => '', (x) => x.message);
    ok(!/Chuyển tiền về quỹ|chưa có phiếu/.test(e), 'Nợ Kho tổng đủ thì không chặn vì phần âm: ' + e);
    try { await rpc('app_ds2_reopen', { p_report: ID, p_reason: 'thử' }); } catch (_) { /* chưa Hoàn thành */ }
    window.__VQ[ID].kho = 0;
    // 6. không được sửa (ca đã Hoàn thành / không có quyền): chỉ xem
    window.__VQ[ID].can = false; window.__VQ[ID].slips = [{ out_id: 7, amount: 1000, month: '2026-12', status: 'da_nhan', account: 'NH thử 0001' }];
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-vq');
    ok(!$('#dsm-vqadd') && !$('[data-vqdel]'), 'không được sửa thì không có nút làm / xoá phiếu');
    delete window.__VQ[ID];
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_lct1b ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
