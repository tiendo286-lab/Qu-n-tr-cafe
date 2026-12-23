// Tệp 276 (anh Tiến chốt 03/12 tối): MỘT chỗ ghi tiền chuyển khoản đi ra trong ca, 3 loại (chi phí quán / trả hộ Kho tổng / chuyển về quỹ) ở bước ② Tiền
// + hiện đủ phiếu chi chuyển khoản cũ của ca (cả khi ca đã Hoàn thành) + Chuyển về quỹ làm được khi ca THIẾU chuyển khoản + nút "→ Trừ lương" ở bước ②.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: lct_gia.js (window.__VQ), stc_gia.js.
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
  const txt = (s) => ($(s)?.innerText || '');
  const chon = async (k) => { $('#dsm-ckadd').click(); await wait(() => dlg()?.querySelector('input[name=loai]'));
    dlg().querySelector(`input[name=loai][value=${k}]`).checked = true; dlg().querySelector('form').requestSubmit(); await sleep(400); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    const ID = 182;
    try { await rpc('app__test_ca_staff', { p_id: ID, p_n: 2 }); } catch (_) { /* hook cũ */ }
    await rpc('app_ds2_work_ok', { p_report: ID, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] });
    const MS = [{ month: '2026-11', closed: false, ok: true }, { month: '2026-12', closed: false, ok: true }];
    // 1. ca THIẾU chuyển khoản (không âm) + một phiếu chi cũ: khung đỏ, dòng phiếu cũ hiện, Chuyển về quỹ làm được, mặc định = phần thiếu
    window.__VQ[ID] = { received: 154000, thieu: 800000, need: false, can: true, ca_month: '2026-12', months: MS,
      accounts: [{ id: 41, bank: 'NH thử', account_no: '0001', received: 154000 }], slips: [],
      oldOuts: [{ id: 77, kind: 'chi_phi', amount: 500000, category: 'Nguyên liệu', note: 'trả tiền đá', account: 'NH thử 0001', ve_quy: false, status: null, loan: false }] };
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-ckra');
    const t1 = txt('#dsm-ckra');
    ok(!!$('#dsm-ckra.chua') && /còn thiếu 800\.000/.test(t1), 'ca thiếu chuyển khoản: khung đỏ, ghi phần thiếu: ' + t1.slice(0, 160));
    ok(/Chi phí quán \(phiếu chi cũ\)/.test(t1) && /500\.000/.test(t1) && /trả tiền đá/.test(t1), 'phiếu chi chuyển khoản cũ hiện thành dòng trong ca');
    fits('khung thiếu + phiếu cũ');
    await chon('quy'); let d = await wait(() => dlg()?.querySelector('input[name=month]') && dlg());
    ok(!!d && d.querySelector('[name=amt]').value.replace(/\D/g, '') === '800000' && /còn thiếu 800\.000/.test(d.innerText), 'Chuyển về quỹ: số mặc định = phần thiếu');
    // tệp 308 (anh Tiến 14/12): số phiếu lớn hơn phần thiếu KHÔNG còn bị máy chủ chặn — web hỏi lại; bấm Huỷ thì không gửi, hộp còn mở (sửa bài 23/12, hạng mục 10)
    const hoi = []; const cfCu = window.confirm; window.confirm = (m) => { hoi.push(String(m)); return false; };
    const n0 = calls('app_ca_ve_quy_save').length;
    set(d.querySelector('[name=amt]'), '900.000'); d.querySelector('input[name=month][value="2026-12"]').checked = true; d.querySelector('form').requestSubmit(); await sleep(500);
    window.confirm = cfCu;
    ok(hoi.length === 1 && /lớn hơn phần chuyển khoản còn thiếu/.test(hoi[0]) && /900\.000/.test(hoi[0]) && /800\.000/.test(hoi[0]), 'lớn hơn phần thiếu thì web hỏi lại, nêu đủ hai số: ' + (hoi[0] || '').slice(0, 140));
    ok(calls('app_ca_ve_quy_save').length === n0 && !!dlg()?.querySelector('[name=amt]'), 'bấm Huỷ ở câu hỏi: không gửi máy chủ, hộp còn mở');
    set(dlg().querySelector('[name=amt]'), '800.000'); dlg().querySelector('form').requestSubmit();
    await wait(() => !dlg(), 60); await wait(() => /Chuyển về quỹ · tiền tháng 12\/2026/.test(txt('#dsm-ckra')), 60);
    ok(/Chuyển về quỹ · tiền tháng 12\/2026/.test(txt('#dsm-ckra')) && !!$('#dsm-ckra.xong'), 'lưu xong: dòng Chuyển về quỹ, khung xanh: ' + txt('#dsm-ckra').slice(0, 200));
    // 2. xoá phiếu chi cũ → app_ca_bank_out_delete (đúng mã phiếu, có lý do)
    const del = $$('#dsm-ckra [data-ckdel]').find((b) => b.dataset.ckdel === '77'); ok(!!del, 'phiếu chi cũ có nút Xoá');
    del?.click(); d = await wait(() => dlg()); set(d.querySelector('[name=reason]'), 'ghi trùng'); d.querySelector('form').requestSubmit(); await wait(() => !dlg(), 60); await sleep(500);
    const bd = calls('app_ca_bank_out_delete'); ok(bd.length === 1 && bd[0][2].p_out === 77 && bd[0][2].p_reason === 'ghi trùng', 'xoá phiếu chi cũ gửi đúng: ' + JSON.stringify(bd[0]?.[2]));
    ok(!/phiếu chi cũ/.test(txt('#dsm-ckra')), 'xoá xong dòng phiếu cũ mất');
    // 3. Trả hộ Kho tổng → Nợ Kho tổng của ca (Nợ CK, nhóm kho)
    await chon('kho'); d = await wait(() => dlg()?.querySelector('[name=amt]') && dlg());
    ok(!!d && /trả hộ kho tổng/i.test(d.innerText), 'hộp Trả hộ Kho tổng mở: ' + (d?.innerText || '').slice(0, 80));
    fits('hộp Kho tổng');
    set(d.querySelector('[name=amt]'), '250.000'); set(d.querySelector('[name=note]'), 'trả tiền sữa'); d.querySelector('form').requestSubmit(); await sleep(300);
    ok(calls('app_stc_ca_debt_save').length === 0 && /lý do/i.test(d.innerText), 'thiếu lý do thì không gửi');
    set(d.querySelector('[name=reason]'), 'trả hộ trong ca'); d.querySelector('form').requestSubmit(); await wait(() => !dlg(), 60); await sleep(500);
    const ks = calls('app_stc_ca_debt_save'); const kp = ks[ks.length - 1]?.[2];
    ok(kp && kp.p_report === ID && kp.p.kind === 'ck' && kp.p.grp === 'kho' && kp.p.amount === 250000 && kp.p_reason === 'trả hộ trong ca', 'ghi Nợ Kho tổng đúng: ' + JSON.stringify(kp));
    ok(/Trả hộ Kho tổng → Nợ Kho tổng/.test(txt('#dsm-ckra')) && /250\.000/.test(txt('#dsm-ckra')), 'Nợ Kho tổng hiện thành dòng trong khung');
    // 4. Chi phí của quán → khung thêm khoản chi của ca, mặc định Chuyển khoản
    await chon('chi'); const ap = await wait('.dsm-sec[data-pm="ck"] .stc-addp, .stc-addp');
    ok(!!ap && ap.querySelector('[name=pay]')?.value === 'chuyen_khoan', 'Chi phí quán mở khung thêm khoản chi, hình thức Chuyển khoản: ' + ap?.querySelector('[name=pay]')?.value);
    fits('khung thêm khoản chi');
    ap?.querySelector('[data-x]')?.click(); await sleep(200);
    ok(!$('#dsm [data-bankout]'), 'không còn nút "Phiếu chi chuyển khoản" cũ');
    delete window.__VQ[ID];
    // 5. ca 181 (khoản "Mua đá" nhân viên ghi): ca đã Hoàn thành → khung chỉ xem, không nút; Mở lại → "→ Trừ lương" ngay dưới khoản chi ở bước ②
    const C = 181;
    window.__VQ[C] = { received: 500000, thieu: 0, need: false, can: false, months: MS, accounts: [], slips: [],
      oldOuts: [{ id: 78, kind: 'rut_quy', amount: 300000, note: 'anh rút', account: 'NH thử 0001', ve_quy: false, month: '2026-10', status: 'cho_nhan', loan: false }] };
    await go(`#/ca/doi-soat?id=${C}&tab=tien`, '#dsm');
    if ($('#dsm-ckra')) {
      ok(/Chuyển về quỹ \(phiếu rút cũ\)/.test(txt('#dsm-ckra')) && /300\.000/.test(txt('#dsm-ckra')), 'ca đã Hoàn thành vẫn hiện phiếu rút cũ');
      ok(!$('#dsm-ckadd') && !$('#dsm-ckra [data-ckdel]'), 'ca đã Hoàn thành: không có nút ghi / xoá');
    } else ok(false, 'ca 181: không thấy khung Tiền chuyển khoản đi ra (' + txt('#dsm').slice(0, 120) + ')');
    await rpc('app_stc_ds_undone', { p_report: C });
    await rpc('app_ds2_work_ok', { p_report: C, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] }).catch(() => null);
    await go(`#/ca/doi-soat?id=${C}&tab=tien&t=${Date.now()}`, '#dsm');
    const tk = await wait(() => $$('.dsm-sec [data-toka]').find((b) => /mua đá/i.test(b.closest('.dsm-tl')?.previousElementSibling?.innerText || '')), 40);
    ok(!!tk, 'ca chưa Hoàn thành: "→ Trừ lương" nằm ngay dưới khoản "Mua đá" ở bước ②');
    ok(!tk || !tk.closest('[data-ed]'), 'nút Trừ lương nằm ngoài khung bấm-để-sửa');
    if (tk) {
      tk.click(); d = await wait(() => dlg()?.querySelector('[name=emp_0], [data-tlc]') && dlg(), 40);
      ok(!!d && /trừ lương/i.test(d.innerText), 'bấm mở hộp → Trừ lương: ' + (d?.innerText || '').slice(0, 80));
      fits('hộp Trừ lương');
      d?.querySelector('[data-x]')?.click(); await sleep(200);
    }
    delete window.__VQ[C];
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_ckra ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
