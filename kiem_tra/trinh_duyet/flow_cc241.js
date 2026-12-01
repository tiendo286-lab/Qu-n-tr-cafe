// Chốt ca của nhân viên — phần 3 (tệp 241): giữ chiều Thu / Chi, tự lưu nháp, mất mạng, hết phiên, xoá phiếu mở nhầm, ai mở phiếu, ô lương tiền mặt, lệch nhỏ, trần giờ.
// Chạy: script=flow_cc241&confirm=1 với role = c1 | nv | ql | qlt | chu, máy tính và --phone.
import thuNoMat from './flow_tn241.js';
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const den = async (f, n = 80) => { for (let i = 0; i < n && !f(); i++) await sleep(100); return f(); };
  const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel); await sleep(900); };
  const r = [], errs = [], ok = (c, m) => { r.push((c ? 'ĐẠT ' : 'HỎNG ') + m); if (!c) errs.push(m); };
  const nhap = () => $('#cm-nhap')?.innerText || ''; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(2000);
    const { rpc, sb } = await import('../js/sb.js'), { state } = await import('../js/app.js'); const ql = !!state.me.perms.doi_soat, cao = ['chu', 'ql_tong'].includes(state.me.role);
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), lui = (n) => new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10);
    const ov = await rpc('app_ca_overview', { p_date: day }), B = ov[0].branch_id;
    // --- 3.4 danh sách ca
    const nutCa = async (d, i) => { await go(`#/ca?ngay=${d}&cn=${B}`, '.ccn-the'); const b = $$('.ccn-the')[i]; return b; };
    let b = await nutCa(day, 2); const toi = ov.filter((x) => x.branch_id === B)[2];
    if (toi?.start_time) { ok(/Chưa tới giờ/.test(b.innerText), 'ca Tối chưa tới giờ: ' + b.innerText.replace(/\s+/g, ' ')); const al = window.alert; let bao = ''; window.alert = (m) => { bao = m; }; b.click(); await sleep(500); window.alert = al; ok(!/phieu/.test(location.hash) && /Chưa tới giờ ca/.test(bao + ($('#saved-indicator')?.innerText || '')), 'bấm thì báo, không mở'); }
    b = $$('.ccn-the')[0]; ok(/Mở phiếu|Chốt tiếp|Xem phiếu/.test(b.innerText), 'ca Sáng hôm nay mở được');
    b = await nutCa(lui(1), 2); ok(!/Nhờ quản lý|Chưa tới/.test(b.innerText), 'ca Tối hôm qua mở được');
    b = await nutCa(lui(4), 0); if (!b.dataset.id) { ok(/Nhờ quản lý mở/.test(b.innerText) === !ql, 'ca cũ: ' + b.innerText.replace(/\s+/g, ' ')); if (!ql) { const al = window.alert; window.alert = () => {}; b.click(); await sleep(400); window.alert = al; ok(!/phieu/.test(location.hash), 'nhân viên bấm ca cũ: không mở'); } }
    // --- phiếu
    const id = await rpc('app_ca_open', { p_branch: B, p_date: day, p_shift: ov[0].shift });
    const gia = (await rpc('app__test_ca_staff', { p_id: 999999, p_n: 2 })); await sb.from('shift_report_staff').insert(gia.map((e, i) => ({ report_id: id, employee_id: e, source: 'lich', role: '', worked: 1, time_in: '06:45', time_out: '12:30', cash_paid: i ? 50000 : null })));
    const mo = async () => { await go('#/ca/phieu?id=' + id, '.cm-four-steps'); }, buoc = async (i) => { $$('[data-shift-step]')[i].click(); await sleep(900); };
    await go('#/ca/phieu?id=' + id, '#cm-claim'); ok(!$('#cm-nhap'), 'chưa nhận phần: không có dòng nháp'); ok(!!$('#cm-xoa') === cao, 'nút Xoá phiếu mở nhầm đúng vai'); $('#cm-claim').click(); await wait('.cm-person'); await sleep(900);
    ok(!/tự động lưu/.test($('.cm-mobile-head').innerText) && /tự lưu nháp/i.test(nhap()), 'chữ đầu phiếu: ' + nhap());
    ok($$('[data-cash]').length === 1, 'ô lương tiền mặt chỉ hiện cho người đã có số cũ');
    $$('[data-t]').forEach((i) => { if (!i.value) setv(i, i.dataset.k === 'time_in' ? '06:45' : '12:30'); }); $$('[data-gio-ok]').forEach((c) => { if (!c.checked) c.click(); });
    const R0 = await rpc('app_ca_get', { p_id: id }); ok(R0.staff.some((x) => Number(x.cash_paid) === 50000), 'nền: ô cũ 50.000');
    for (let k = 0; k < 4 && !$('#cm-photo'); k++) { $('#cm-next').click(); await sleep(900); }
    ok((await rpc('app_ca_get', { p_id: id })).staff.some((x) => Number(x.cash_paid) === 50000), 'lưu phiếu không làm mất ô lương cũ');
    // --- C1
    $('[data-new-move="1"]').click(); await sleep(300); setv($('[data-mv="0"][data-k="amount"]'), '200000'); setv($('[data-mv="0"][data-k="note"]'), 'bán vỏ'); await buoc(1); await mo(); await buoc(2);
    const lui0 = () => { const a = $('[data-mv="0"][data-k="amount"]'); for (let k = 0; k < 20 && a.value; k++) { a.value = a.value.slice(0, -1); a.dispatchEvent(new Event('input', { bubbles: true })); } return a; };
    const go0 = (v) => { const a = $('[data-mv="0"][data-k="amount"]'); for (const c of v) { a.value += c; a.dispatchEvent(new Event('input', { bubbles: true })); } };
    const tien = async () => (await rpc('app_ca_get', { p_id: id })).moves.map((m) => m.amount), on = () => $$('.sc-row:has([data-mv="0"]) [data-tg="dir"].on').map((x) => x.innerText.trim()).join();
    lui0(); go0('300000'); ok(/Thu/i.test(on()), 'nút vẫn Thu'); await buoc(1); ok((await tien())[0] === 300000, 'mở lại, xoá hết gõ lại: lưu Thu 300.000 (' + await tien() + ')');
    await buoc(2); lui0(); await buoc(1); await mo(); await buoc(2); ok(/Thu/i.test(on()), 'dòng trống số lưu rồi tải lại vẫn Thu (' + on() + ')'); go0('120000'); await buoc(1); ok((await tien())[0] === 120000, 'gõ tiếp: Thu 120.000');
    await buoc(2); $$('.sc-row:has([data-mv="0"]) [data-tg="dir"]').find((x) => /Chi/i.test(x.innerText)).click(); await sleep(300); await buoc(1); await mo(); await buoc(2); lui0(); go0('70000'); await buoc(1); ok((await tien())[0] === -70000, 'đổi sang Chi, xoá gõ lại: Chi 70.000'); await buoc(2);
    // --- 3.2 nháp
    const n0 = window.__nhapLan || 0, may = async () => rpc('app_ca_get', { p_id: id });
    setv($('.cm-num[data-f="total_revenue"]'), '5000000'); setv($('#cm-hot'), '3000000'); setv($('#cm-diff-note'), 'ghi dở'); await sleep(900); ok((window.__nhapLan || 0) === n0, 'đang gõ chưa gửi nháp');
    await den(() => /Đã lưu nháp \d\d:\d\d/.test(nhap()), 60); ok(/Đã lưu nháp \d\d:\d\d/.test(nhap()) && window.__nhapLan === n0 + 1, 'dừng gõ 2 giây: ' + nhap()); let M = await may(); ok(M.total_revenue == null && M.reported_transfer == null, 'nháp không vào số của phiếu');
    await mo(); ok(/Đã mở lại bản nháp/.test(nhap()), 'quay lại: ' + nhap()); await buoc(2).catch(() => {}); ok($('.cm-num[data-f="total_revenue"]').value === '5.000.000' && $('#cm-hot').value === '3.000.000' && $('#cm-diff-note').value === 'ghi dở', 'quay lại thấy đủ số');
    M = await may(); ok(M.total_revenue === 5000000, 'bấm chuyển bước là lưu thật');
    setv($('.cm-num[data-f="pos_cash"]'), '1111'); await go('#/ca?ngay=' + day, '.ccn-the'); await mo(); await sleep(300); ok(/bản nháp/.test(nhap()), 'rời trang ngay (chưa đủ 2 giây) vẫn giữ: ' + nhap()); await buoc(2); ok($('.cm-num[data-f="pos_cash"]').value === '1.111', 'đúng số đã gõ');
    $('#cm-add-debt')?.click(); await sleep(300); const dong = (await may()).debts.length; await den(() => /Đã lưu nháp/.test(nhap()), 60); ok((await may()).debts.length === dong, 'nợ gõ dở không thành nợ thật'); $$('[data-dbx]').pop().click(); await sleep(300);
    // mất mạng
    window.__matMang = true; setv($('.cm-num[data-f="pos_cash"]'), '2222'); await den(() => /Chưa lưu được/.test(nhap()), 60); ok(/giữ ở máy này/.test(nhap()) && $('#cm-nhap').classList.contains('loi'), 'mất mạng: ' + nhap()); const n1 = window.__nhapLan;
    ok(Object.keys(localStorage).some((k) => k.startsWith('caNhap:') && localStorage[k].includes('2222')), 'số giữ ở máy'); window.__matMang = false; window.dispatchEvent(new Event('online')); await den(() => /Đã lưu nháp/.test(nhap()), 40); ok(window.__nhapLan > n1, 'có mạng: tự lưu lại');
    window.__matMang = true; setv($('.cm-num[data-f="pos_cash"]'), '3333'); await den(() => /Chưa lưu được/.test(nhap()), 60); await go('#/ca?ngay=' + day, '.ccn-the'); window.__matMang = false; await mo(); ok(/bản nháp/.test(nhap()), 'mất mạng rồi rời trang, quay lại: ' + nhap()); await buoc(2); ok($('.cm-num[data-f="pos_cash"]').value === '3.333', 'số gõ lúc mất mạng còn');
    // hết phiên
    window.__hetPhien = true; setv($('.cm-num[data-f="pos_cash"]'), '4444'); await wait('#cm-het-phien', 60); ok(!!$('#cm-het-phien') && /giữ ở máy này/.test($('#cm-het-phien').innerText), 'hết phiên: hỏi đăng nhập lại'); $('#cm-dn-sau')?.click(); await sleep(200);
    $$('[data-shift-step]')[1].click(); await sleep(700); ok(!!$('#cm-het-phien') && $('.cm-num[data-f="pos_cash"]').value === '4.444', 'lưu lúc hết phiên: không mất chữ, hỏi đăng nhập'); $$('dialog[open]').forEach((d) => d.close()); window.__hetPhien = false;
    await buoc(1); ok((await may()).pos_cash === 4444, 'đăng nhập lại rồi lưu được'); await buoc(2); ok(!Object.keys(localStorage).some((k) => k.startsWith('caNhap:')), 'lưu thật xong: dọn nháp ở máy');
    // --- giờ kết thúc
    const daNgay = lui(-2) + 'T14:00'; for (const [k, v] of Object.entries({ total_revenue: '500000', pos_cash: '300000', pos_transfer: '200000', pos_debt: '0', ipos_opening: '1000000', cash_counted: '1227000', pos_diff: '73000' })) { const e = $(`.cm-num[data-f="${k}"]`); if (e) setv(e, v); }
    $('[data-sign="-1"]').click(); await sleep(300); setv($('#cm-hot'), '200000'); setv($('#cm-close'), daNgay); await sb.from('shift_report_photos').insert([{ id: 991, report_id: id, path: 'a', kind: 'ipos' }]); await buoc(1); await mo(); await buoc(2);
    $('#cm-next').click(); await sleep(700); ok(/quá giờ hết ca hơn 6 tiếng/.test($('#cm-err').innerText + $('#cm-verdict').innerText), 'giờ kết thúc quá trần: ' + $('#cm-err').innerText); setv($('#cm-close'), day + 'T14:00'); await sleep(300); ok(!/6 tiếng/.test($('#cm-verdict').innerText), 'sửa giờ đúng thì hết báo');
    // --- lệch nhỏ (quản lý tự chốt): 1.000.000 + 300.000 − 70.000 − 50.000 (lương cũ) = 1.180.000
    setv($('.cm-num[data-f="cash_counted"]'), '1177000'); await sleep(400);
    if (ql) { ok(!!$('[data-gap-nho="tien_mat"]') && !$('[data-gap-action="tien_mat"]') && !/đđ/.test($('#cm-gap-choices').innerText), 'lệch nhỏ: ' + ($('#cm-gap-choices').innerText || '(trống)').slice(0, 90)); setv($('.cm-num[data-f="cash_counted"]'), '1100000'); await sleep(400); ok(!!$('[data-gap-action="tien_mat"]') && !/đđ/.test($('#cm-gap-choices').innerText), 'lệch lớn: có chọn cách xử lý'); }
    const w = document.documentElement; ok(w.scrollWidth <= w.clientWidth + 1, `không tràn ngang (${w.clientWidth}/${w.scrollWidth})`);
    // --- soát 01/12 lỗi 1: khách trả thiếu (máy chủ sinh nợ mới), mất câu trả lời, gõ tiếp thành nháp, vẽ lại rồi Lưu → nợ mới phải còn; nợ cố ý xoá trong nháp không hiện lại
    const noMoi = async () => (await may()).debts.filter((x) => x.table_name === 'Bàn thử 241');
    await sb.from('shift_debts').insert([{ id: 99001, branch_id: B, report_id: null, table_name: 'Bàn thử 241', amount: 100000, kind: 'bill', grp: 'khach', family: 0, created_at: lui(3) + ' 10:00:00', closed_at: null }]);
    await buoc(1); await mo(); await buoc(2); $('#cm-pick-debt').click(); await wait('#cp-list [data-paidamt="99001"]'); $('#cp-list [data-paidamt="99001"]').value = '40000'; window.__matTraLoi = true;
    const tra = $('#cp-list [data-paid="99001"]'); tra.value = 'tien_mat'; tra.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900); $('#cp-close')?.click(); await sleep(200);
    ok((await noMoi()).length === 1, 'nền: trả 40.000 / 100.000 sinh nợ mới'); setv($('#cm-diff-note'), 'gõ sau khi mất mạng'); await den(() => /Đã lưu nháp/.test(nhap()), 60);
    await mo(); ok(/bản nháp/.test(nhap()), 'vẽ lại có nháp: ' + nhap()); await buoc(2); await buoc(1); const nm = await noMoi(); ok(nm.length === 1 && Number(nm[0].amount) === 60000, 'vẽ lại có nháp rồi Lưu: nợ mới 60.000 còn (' + nm.length + ')');
    await buoc(2); const soNo = (await may()).debts.length; $$('[data-dbx]').pop()?.click(); await sleep(300); await sleep(3500); await mo(); await buoc(2); await buoc(1); ok(soNo > 0 && (await may()).debts.length === soNo - 1, 'nợ cố ý xoá trong nháp không hiện lại (' + soNo + ')'); await buoc(2);
    { const o2 = []; await thuNoMat({ sleep, out: o2 }); r.push(o2[0].title); errs.push(...o2[0].errs); await mo(); }
    // --- 3.3 xoá phiếu mở nhầm
    if (cao) {
      await buoc(1); $('#cm-xoa').click(); await wait('#xn-f'); ok(/Chỉ xoá được phiếu còn trống/.test($('#xn-f').innerText), 'hỏi lại trước khi xoá'); setv($('#xn-f [name=ly]'), 'x'); $('#xn-f').requestSubmit(); await sleep(600); ok(/Không xoá được/.test($('#xn-err').innerText), 'phiếu có số: ' + $('#xn-err').innerText); $('#xn-thoi').click();
      const x = ov.filter((z) => z.branch_id === B)[1], id2 = await rpc('app_ca_open', { p_branch: B, p_date: lui(1), p_shift: x.shift }); await go('#/ca/phieu?id=' + id2, '#cm-xoa'); $('#cm-xoa').click(); await wait('#xn-f'); setv($('#xn-f [name=ly]'), ' '); $('#xn-f').requestSubmit(); await sleep(300); ok(!!$('#xn-f'), 'lý do trống: không xoá');
      setv($('#xn-f [name=ly]'), 'mở nhầm quán'); $('#xn-f').requestSubmit(); await wait('.ccn-the'); await sleep(500); ok(location.hash.startsWith('#/ca?'), 'xoá xong về danh sách ca'); const id3 = await rpc('app_ca_open', { p_branch: B, p_date: lui(1), p_shift: x.shift }); ok(!!id3, 'mở lại ca được');
    }
  } catch (e) { errs.push('lỗi: ' + e.message); r.push('LỖI ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  out.push({ route: 'chốt ca phần 3', title: r.join(' || '), len: 0, errs: [...errs, ...(window.__ERR || [])] });
};
