// Bài thử 08/12/2026 (anh Tiến chốt thiết kế lại Quỹ kho, tệp 294): trang Quỹ kho mới — 2 thẻ Tổng quan / Sổ giao dịch, khung "Chờ kế toán",
// nút "Đã lên phiếu nhập hàng", "+ Ghi giao dịch" 4 loại, dòng tự sinh "Kho trả lại LHP" (không Huỷ được).
// Chạy: index.html?auto=1&role=chu|kt|qlt&script=flow_qk294 (và test/phone.html). Máy chủ giả: p5_gia.js (window.__P5.kho).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (f, n = 150) => { const g = typeof f === 'string' ? () => $(f) : f; for (let i = 0; i < n && !g(); i++) await sleep(100); return !!g(); };
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'chu'; const qlt = role === 'qlt';
  const txt = (s) => (typeof s === 'string' ? $(s) : s)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const dlg = () => $('dialog[open]'); const P = window.__P5; const dem = (n) => P.log.filter((x) => x[0] === n).length;
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const wide = () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await sleep(500); await wait(sel); await sleep(500); };
  const t = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const m = t.slice(0, 7); const d = (n) => `${m}-0${n}`;
  await wait(() => $('#root .page-head, #root h1'), 600); await sleep(800);
  try {
    // dữ liệu mẫu: 12 khoản LHP trả hộ chờ xác nhận + 1 đã xác nhận, 1 khoản đã thu (kho trả lại LHP), Kho chi chờ xác nhận, 2 lần quán trả kho
    const debts = Array.from({ length: 13 }, (_, i) => ({ id: 701 + i, ngay: d(2), so_tien: 100000, noi_dung: `NCC sữa ${i + 1}`, hinh_thuc: 'chuyen_khoan', report_id: 161, shift: 'Sáng', branch_id: 1, xn: i === 12 }));
    debts.push({ id: 714, ngay: d(1), so_tien: 500000, noi_dung: 'NCC đá', hinh_thuc: 'tien_mat', report_id: 162, shift: 'Tối', branch_id: 1, xn: true, closed: true });
    Object.assign(P.kho, { start: '2026-11-01', dau: [{ ngay: '2026-11-01', so_du: 5000000, by: 'Chủ', at: '2026-12-08 10:00' }], debts, tra: [{ debt_id: 714, ngay: d(3), so_tien: 500000, kind: 'chuyen_khoan', noi_dung: 'NCC đá' }],
      gd: [{ id: 1, loai: 'chi', trang_thai: 'xong', ngay: d(2), so_tien: 4000000, noi_dung: 'trả NCC cà phê', hinh_thuc: 'chuyen_khoan', rows: [], by: 'Kế toán thử' },
        { id: 2, loai: 'tra_kho', trang_thai: 'cho_nhan', ngay: d(3), so_tien: 300000, noi_dung: 'lấy từ tiền đã thu về của quán: ĐK 300.000', hinh_thuc: 'chuyen_khoan', rows: [{ branch_id: 2, code: 'ĐK', month: '2026-10', amount: 300000 }], by: 'Chủ thử' },
        { id: 3, loai: 'tra_kho', trang_thai: 'xong', ngay: d(1), so_tien: 200000, noi_dung: '', hinh_thuc: 'chuyen_khoan', rows: [{ branch_id: 1, code: 'LHP', month: '2026-10', amount: 200000 }], by: 'Chủ thử' }],
      no: [{ branch_id: 1, code: 'LHP', month: '2026-10', tong: 800000, da: 200000, cho: 0 }, { branch_id: 2, code: 'ĐK', month: '2026-10', tong: 300000, da: 0, cho: 300000 }] });
    await go('#/quan-ly/quy-kho', '.qk-tabs');
    const tabs = $$('.qk-tabs a').map((a) => txt(a));
    ok(tabs.join('|') === 'Tổng quan|Sổ giao dịch' && txt('.qk-tabs a.on') === 'Tổng quan', `hai thẻ, mở sẵn Tổng quan (${tabs.join('|')})`);
    const tq = $('[data-p=tq]'); const so = $('[data-p=so]');
    ok(tq && !tq.hidden && so && so.hidden, 'thẻ Tổng quan hiện, Sổ giao dịch ẩn');
    ok(tq && $$('button', tq).filter((b) => !b.closest('#qk-cho')).length === 0, `Tổng quan không có nút nào ngoài khung Chờ kế toán (${tq && $$('button', tq).filter((b) => !b.closest('#qk-cho')).map((b) => txt(b)).join(', ')})`);
    ok(/chờ kế toán/i.test(txt('#qk-cho h2')) && /\b14\b/.test(txt('#qk-cho h2')), `khung Chờ kế toán đếm 14 khoản (12 trả hộ + 1 Kho chi + 1 lần quán trả) (${txt('#qk-cho h2')})`);
    ok(txt('#qk-ton') === '700.000', `Tồn tài khoản kho = 5.000.000 + 200.000 − 4.000.000 − 500.000 (${txt('#qk-ton')})`);
    ok(txt('#qk-lhp') === '1.300.000', `Kho nợ LHP = 13 khoản trả hộ chưa trả (${txt('#qk-lhp')})`);
    ok(/LHP/.test(txt('#qk-no')) && /ĐK/.test(txt('#qk-no')) && !!$('#qk-no a[href="#/hang-hoa?xem=tra"]'), `Quán còn nợ kho + link sang Hàng hoá › Trả được (18/12: bỏ thẻ Thanh toán kho) (${txt('#qk-no').slice(0, 120)})`);
    const xnRows = () => $$('#qk-cho [data-xr]').filter((r) => !r.hidden && r.offsetParent);
    ok(xnRows().length === 10 && /Xem hết/.test(txt('#qk-cho')), `chờ xác nhận hiện 10 dòng + Xem hết (${xnRows().length})`);
    $('#qk-cho [data-het]')?.click(); await sleep(200);
    ok(xnRows().length === 13, `bấm Xem hết: đủ 13 khoản chờ xác nhận (${xnRows().length})`);
    ok(/trả NCC cà phê/.test(txt('#qk-cho')) && /ĐK tháng 10\/2026: 300\.000/.test(txt('#qk-cho')), 'khung có Kho chi chờ xác nhận và lần quán trả chờ nhận');
    if (qlt) {
      ok($$('#qk-cho button').length === 0 && /Đang chờ kế toán/.test(txt('#qk-cho h2')), `Quản lý tổng: khung chỉ xem, không nút (${$$('#qk-cho button').map((b) => txt(b)).join(', ')})`);
    } else {
      const b = $('#qk-cho [data-xn="debt:701"]');
      ok(b && txt(b) === 'Đã lên phiếu nhập hàng', `nút "Đã lên phiếu nhập hàng" (${txt(b)})`);
      ok(!!$('#qk-cho [data-xn="kho:1"]'), 'Kho chi cũng có nút xác nhận');
      ok(!!$('#qk-cho [data-nhan="2"]') && !!$('#qk-cho [data-huy="2"]') === (role === 'chu'), 'lần quán trả: Đã nhận; Huỷ chỉ Chủ');
      window.__CHAM = { app_kho_xac_nhan: 500 }; b?.click(); b?.click(); await sleep(150); b?.click();
      await wait(() => !$('#qk-cho [data-xn="debt:701"]'), 60); window.__CHAM = null; await sleep(400);
      ok(dem('app_kho_xac_nhan') === 1, `bấm 3 lần chỉ gửi 1 lần (${dem('app_kho_xac_nhan')})`);
      ok(!$('#qk-cho [data-xn="debt:701"]') && /\b13\b/.test(txt('#qk-cho h2')), `khoản vừa xác nhận rời khung (${txt('#qk-cho h2')})`);
    }
    // thẻ Sổ giao dịch
    $$('.qk-tabs a')[1]?.click(); await sleep(300); const so2 = $('[data-p=so]'), tq2 = $('[data-p=tq]');   // trang có thể đã tải lại sau khi xác nhận
    ok(so2 && !so2.hidden && tq2.hidden && txt('.qk-tabs a.on') === 'Sổ giao dịch' && /the=so/.test(location.hash), `bấm Sổ giao dịch: đổi thẻ, địa chỉ nhớ thẻ (${location.hash})`);
    ok(!wide(), 'Sổ: không tràn ngang');
    const tra = $('#qk-so .qk-b[data-loai=tra_lhp]');
    ok(tra && /Kho trả lại LHP/.test(txt(tra)) && !$('[data-huy]', tra), `dòng "Kho trả lại LHP" có, không nút Huỷ (${txt(tra).slice(0, 80)})`);
    ok($$('#qk-so .qk-b[data-loai=tra_ho]').length === 14, `sổ có 14 dòng LHP trả hộ, cả khoản đã trả lại (${$$('#qk-so .qk-b[data-loai=tra_ho]').length})`);
    const tk = $('#qk-so .qk-b[data-id="3"]');
    if (role === 'kt') ok(tk && !$('[data-huy]', tk), 'Kế toán: lần quán trả không có nút Huỷ');
    if (role === 'chu') ok(tk && !!$('[data-huy="3"]', tk), 'Chủ: lần quán trả có nút Huỷ');
    if (qlt) {
      ok(!$('#qk-add') && !$('#qk-so [data-huy]') && !$('#qk-sua'), 'Quản lý tổng: không Ghi giao dịch, không Huỷ, không sửa số dư đầu');
    } else {
      ok(txt('#qk-add') === '+ Ghi giao dịch', `nút "+ Ghi giao dịch" (${txt('#qk-add')})`);
      $('#qk-add').click(); await wait(() => dlg());
      const loai = $$('.qk-pick button', dlg()).map((x) => txt($('b', x)));
      ok(loai.join('|') === 'Kho chi trả nhà cung cấp|LHP chuyển vào tài khoản kho|Kho chi khác|Kho thu khác', `4 loại đúng thứ tự (${loai.join('|')})`);
      $$('.qk-pick button', dlg())[0]?.click(); await sleep(400);
      const f = dlg(); ok(f && /Kho chi trả nhà cung cấp/.test(txt($('h2', f))), 'mở hộp Kho chi trả nhà cung cấp');
      if (f) {
        set($('[name=so]', f), '100.000'); $('form', f).requestSubmit(); await sleep(400);
        ok(/nội dung/i.test(txt($('.qk-err', f))) && dem('app_kho_ghi') === 0, `thiếu nội dung: báo lỗi, không gửi (${txt($('.qk-err', f))})`);
        set($('[name=nd]', f), 'trả NCC sữa đơn 12/12'); $('form', f).requestSubmit(); await wait(() => !dlg(), 50); await sleep(600);
        ok(dem('app_kho_ghi') === 1 && P.kho.gd.some((k) => k.loai === 'chi' && k.noi_dung === 'trả NCC sữa đơn 12/12'), 'đủ nội dung: ghi được');
        ok(!$('[data-p=so]')?.hidden && txt('#qk-ton') === '600.000', `ghi xong vẫn ở Sổ, tồn trừ 100.000 (${txt('#qk-ton')})`);
      }
    }
    // Bỏ xác nhận (bản chốt: Chủ, Kế toán) — dòng đã lên phiếu nhập
    await go('#/quan-ly/quy-kho?the=so', '#qk-so');
    const bo = $('#qk-so [data-boxn="debt:713"]');
    if (qlt) ok(!$('#qk-so [data-boxn]'), 'Quản lý tổng: không có Bỏ xác nhận');
    else {
      ok(bo && txt(bo) === 'Bỏ xác nhận', `dòng đã lên phiếu nhập có nút Bỏ xác nhận (${txt(bo)})`);
      bo?.click(); await sleep(200); bo?.click(); await wait(() => !$('#qk-so [data-boxn="debt:713"]'), 60); await sleep(400);
      ok(P.log.filter((x) => x[0] === 'app_kho_xac_nhan' && x[3] === true && x[2] === 713).length === 1, `Bỏ xác nhận: gửi đúng 1 lần (${P.log.filter((x) => x[0] === 'app_kho_xac_nhan').map((x) => x.join(':')).join(', ')})`);
    }
    if (role === 'chu') {   // Công nợ: nợ Kho tổng đóng bằng bù trừ không hiện "Trả ✓", không cộng vào "Đã thu"
      const data = (await import('./data.js')).DATA; const daThu = () => $$('.cn-paidm').map((e) => txt(e)).find((x) => /Đã thu .*không tính trừ lương/.test(x)) || '';
      await go('#/quan-ly/cong-no?cn=1', '.cn-wrap'); const s0 = daThu();
      (data.shift_debts = data.shift_debts || []).push({ id: 99401, branch_id: 1, report_id: null, table_name: 'Kho tổng', amount: 300000, kind: 'ck', grp: 'kho', created_at: t + ' 08:00:00', closed_at: t + ' 09:00:00', collect_kind: 'bu_tru', close_note: 'Bù trừ Quỹ kho #5' });
      await go('#/quan-ly/cong-no?cn=1', '.cn-wrap'); $$('.cn-g[data-g=kho] details').forEach((x) => { x.open = true; }); await sleep(200);
      const g = txt('.cn-g[data-g=kho]');
      ok(/Bù trừ Quỹ kho/.test(g) && !/✓ Trả/.test(g), `Công nợ: dòng bù trừ ghi "Bù trừ Quỹ kho", không "✓ Trả" (${g.slice(0, 160)})`);
      ok(daThu() === s0, `Công nợ: "Đã thu" không cộng tiền bù trừ (${s0} → ${daThu()})`);
    }
    ok(!wide(), 'không tràn ngang');
  } catch (e) { bad.push('flow: ' + (e.stack || e)); }
  out.push({ flow_qk294: { ok: good, fail: bad } });
};
