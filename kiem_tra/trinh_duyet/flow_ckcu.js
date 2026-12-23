// Tệp 278 (anh Tiến 03/12 tối: "T muốn có thể xoá và sửa tại bước này như luật đã chốt"): phiếu chi chuyển khoản CŨ của ca — kể cả phiếu đã thành
// Nợ Kho tổng ngoài ca — có Sửa / Xoá ở khung "Tiền chuyển khoản đi ra trong ca" (bước ② Tiền) khi ca chưa Hoàn thành.
// Sửa = hộp 3 loại (Chi phí của quán / Trả hộ Kho tổng / Chuyển về quỹ) điền sẵn → app_ca_bank_out_doi (một lệnh). Nợ đi kèm đã trả → không nút.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: lct_gia.js (window.__VQ, app_ca_bank_out_doi), stc_gia.js.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(400); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; };
  const seen = (el) => !!el && el.getClientRects().length > 0;   // thấy thật (không tin thuộc tính hidden)
  const L = () => window.__LOG.filter((x) => x[0] === 'rpc'); const calls = (n) => L().filter((x) => x[1] === n);
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const txt = (s) => ($(s)?.innerText || '');
  const rowOf = (id) => $(`#dsm-ckra [data-ckfix="${id}"]`)?.closest('.dsm-ckr') || $(`#dsm-ckra [data-ckdel="${id}"]`)?.closest('.dsm-ckr');
  const pick = (d, k) => { const r = d.querySelector(`input[name=loai][value=${k}]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    const ID = 182;
    try { await rpc('app__test_ca_staff', { p_id: ID, p_n: 2 }); } catch (_) { /* hook cũ */ }
    await rpc('app_ds2_work_ok', { p_report: ID, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] });
    const cat = ((await rpc('app_fin_types')).cats || []).find((c) => c.kind === 'chi' && c.active !== false && !/kho tổng/i.test(c.name));
    const MS = [{ month: '2026-11', closed: false, ok: true }, { month: '2026-12', closed: false, ok: true }];
    const AC = [{ id: 41, bank: 'NH thử', account_no: '0001', received: 2000000 }];
    // ca thiếu 83.000 chuyển khoản; 2 phiếu cũ đã thành Nợ Kho tổng ngoài ca (như ca 54 LHP 02/11), 1 phiếu nợ đã trả, 1 phiếu chi phí quán
    window.__VQ[ID] = { received: 2000000, thieu: 83000, need: false, can: true, ca_month: '2026-12', months: MS, accounts: AC, slips: [],
      oldOuts: [
        { id: 3, kind: 'chi_phi', amount: 3080000, category: 'Nguyên liệu (kho tổng)', category_id: 11, note: 'trả hàng kho', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: true, no_tra: false, no_tien: 3080000 },
        { id: 4, kind: 'chi_phi', amount: 1560000, category: 'Nguyên liệu (kho tổng)', category_id: 11, note: 'trả sữa kho', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: true, no_tra: false, no_tien: 1560000 },
        { id: 5, kind: 'chi_phi', amount: 200000, category: 'Nguyên liệu (kho tổng)', category_id: 11, note: 'kho đã trả', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: true, no_tra: true, no_tien: 0 },
        { id: 7, kind: 'chi_phi', amount: 100000, category: 'Nguyên liệu (kho tổng)', category_id: 11, note: 'máy chủ chưa có 278', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: true },
        { id: 6, kind: 'chi_phi', amount: 300000, category: cat?.name || 'Chi khác', category_id: cat?.id ?? null, note: 'sửa máy', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: false }] };
    await go(`#/ca/doi-soat?id=${ID}&tab=tien`, '#dsm-ckra');
    const t1 = txt('#dsm-ckra');
    // 1. nhãn đúng
    ok((t1.match(/Trả hộ Kho tổng \(phiếu chi cũ — đã thành Nợ Kho tổng ngoài ca\)/g) || []).length === 4, '4 phiếu đã thành nợ ghi "Trả hộ Kho tổng (phiếu chi cũ — đã thành Nợ Kho tổng ngoài ca)": ' + t1.slice(0, 200));
    ok(/bấm Sửa → "Trả hộ Kho tổng"/.test(t1), 'có gợi ý bấm Sửa → Trả hộ Kho tổng');
    ok((t1.match(/Chi phí quán \(phiếu chi cũ\)/g) || []).length === 1, 'chỉ phiếu chi phí thật ghi "Chi phí quán (phiếu chi cũ)"');
    // 2. nút: phiếu nợ chưa trả có Sửa + Xoá; nợ đã trả không có
    ok(!!$('#dsm-ckra [data-ckfix="3"]') && !!$('#dsm-ckra [data-ckdel="3"]') && !!$('#dsm-ckra [data-ckfix="6"]'), 'phiếu đã thành nợ (chưa trả) và phiếu chi phí có Sửa + Xoá');
    ok(!$('#dsm-ckra [data-ckfix="5"]') && !$('#dsm-ckra [data-ckdel="5"]') && /khoản nợ đã trả — không sửa ở đây/.test(t1), 'nợ đi kèm đã trả: không nút, ghi rõ lý do');
    ok(!$('#dsm-ckra [data-ckfix="7"]') && !$('#dsm-ckra [data-ckdel="7"]'), 'máy chủ chưa trả no_tra (chưa có tệp 278): phiếu đã thành nợ không có nút (khỏi xoá để lại nợ lẻ)');
    fits('khung phiếu cũ');
    // 3. Sửa phiếu 3 → mặc định Trả hộ Kho tổng, điền sẵn số + nội dung; thiếu lý do không gửi; lưu → app_ca_bank_out_doi
    $('#dsm-ckra [data-ckfix="3"]').click(); let d = await wait(() => dlg()?.querySelector('input[name=loai]') && dlg());
    ok(!!d && d.querySelector('input[name=loai]:checked')?.value === 'kho', 'Sửa phiếu đã thành nợ: mặc định loại Trả hộ Kho tổng');
    ok(d?.querySelector('[name=amt]')?.value.replace(/\D/g, '') === '3080000' && d.querySelector('[name=note]')?.value === 'trả hàng kho', 'điền sẵn số tiền + nội dung');
    ok(!seen(d?.querySelector('[data-for=chi]')) && !seen(d?.querySelector('[data-for=quy]')), 'loại Kho tổng: ẩn Nhóm chi và Tháng');
    fits('hộp Sửa');
    d.querySelector('form').requestSubmit(); await sleep(300);
    ok(calls('app_ca_bank_out_doi').length === 0 && /lý do/i.test(d.querySelector('.dsm-err2')?.innerText || ''), 'thiếu lý do thì không gửi');
    set(d.querySelector('[name=reason]'), 'thành nợ của ca'); d.querySelector('form').requestSubmit();
    await wait(() => !dlg(), 60); await sleep(500);
    let c = calls('app_ca_bank_out_doi'); let a = c[c.length - 1]?.[2];
    ok(a && a.p_out === 3 && a.p.loai === 'kho' && a.p.amount === 3080000 && a.p.note === 'trả hàng kho' && a.p_reason === 'thành nợ của ca', 'gửi đúng: ' + JSON.stringify(a));
    await wait(() => !rowOf(3), 40);
    const t2 = txt('#dsm-ckra');
    ok(!rowOf(3) && /Trả hộ Kho tổng → Nợ Kho tổng/.test(t2) && /3\.080\.000/.test(t2), 'lưu xong: phiếu cũ mất, hiện Nợ Kho tổng của ca 3.080.000: ' + t2.slice(0, 220));
    ok(/còn thiếu 83\.000/.test(t2), 'ca vẫn thiếu đúng 83.000 (không đổi tiền của ca)');
    // 4. Sửa phiếu 4 → Chuyển về quỹ mà máy chủ (giả) từ chối lúc ghi lại: báo lỗi trong hộp, phiếu cũ còn nguyên.
    //    Sửa bài 23/12 (hạng mục 10): trước đây dùng lỗi "số lớn hơn phần thiếu" — tệp 308 (14/12) đã bỏ chặn đó;
    //    nay dùng lỗi còn hiệu lực: tháng vừa bị CHỐT trong lúc hộp Sửa đang mở.
    $('#dsm-ckra [data-ckfix="4"]').click(); d = await wait(() => dlg()?.querySelector('input[name=loai]') && dlg());
    pick(d, 'quy'); await sleep(100);
    ok(seen(d.querySelector('fieldset[data-for=quy]')) && !seen(d.querySelector('[data-for=chi]')), 'đổi sang Chuyển về quỹ: hiện chọn tháng, ẩn nhóm chi');
    window.__VQ[ID].months.find((m) => m.month === '2026-11').closed = true;   // tháng 11 vừa chốt sau khi hộp mở
    d.querySelector('input[name=month][value="2026-11"]').checked = true;
    const nDoi = calls('app_ca_bank_out_doi').length;
    set(d.querySelector('[name=reason]'), 'thử'); d.querySelector('form').requestSubmit(); await sleep(600);
    ok(calls('app_ca_bank_out_doi').length === nDoi + 1 && /đã CHỐT/.test(d.querySelector('.dsm-err2')?.innerText || ''), 'máy chủ từ chối (tháng đã chốt): báo lỗi trong hộp: ' + (d.querySelector('.dsm-err2')?.innerText || '').slice(0, 120));
    d.querySelector('[data-x]').click(); await sleep(300);
    window.__VQ[ID].months.forEach((m) => { m.closed = false; });
    await go(`#/ca/doi-soat?id=${ID}&tab=tien&t=${Date.now()}`, '#dsm-ckra');
    ok(!!rowOf(4), 'lỗi khi ghi lại → phiếu cũ còn nguyên');
    // 5. Sửa phiếu 6 (chi phí quán) → khoản chi chuyển khoản của ca, có nhóm
    $('#dsm-ckra [data-ckfix="6"]').click(); d = await wait(() => dlg()?.querySelector('input[name=loai]') && dlg());
    ok(d.querySelector('input[name=loai]:checked')?.value === 'chi' && seen(d.querySelector('[data-for=chi]')), 'phiếu chi phí: mặc định Chi phí của quán, hiện Nhóm chi');
    ok(!cat || d.querySelector('[name=cat]')?.value === String(cat.id), 'nhóm điền sẵn theo phiếu cũ');
    ok(![...(d.querySelector('[name=cat]')?.options || [])].some((o) => /kho tổng/i.test(o.text)), 'không có nhóm "Nguyên liệu (kho tổng)" để chọn');
    set(d.querySelector('[name=reason]'), 'thành khoản chi của ca'); d.querySelector('form').requestSubmit();
    await wait(() => !dlg(), 60); await sleep(500);
    c = calls('app_ca_bank_out_doi'); a = c[c.length - 1]?.[2];
    ok(a && a.p_out === 6 && a.p.loai === 'chi' && a.p.amount === 300000 && a.p.note === 'sửa máy' && (!cat || a.p.category_id === cat.id), 'gửi đúng loại chi: ' + JSON.stringify(a));
    ok(!rowOf(6) && /sửa máy/i.test(txt('.dsm-sec[data-pm="ck"]')), 'khoản chi "sửa máy" hiện ở phần Chuyển khoản của ca');
    // 6. Xoá phiếu 4 (đã thành nợ): hộp ghi gỡ cả nợ + ca thiếu thêm; gửi app_ca_bank_out_delete
    $('#dsm-ckra [data-ckdel="4"]').click(); d = await wait(() => dlg()?.querySelector('[name=reason]') && dlg());
    ok(/Nợ Kho tổng ngoài ca đi kèm \(1\.560\.000/.test(d.innerText) && /thiếu thêm 1\.560\.000/.test(d.innerText), 'hộp Xoá nói rõ gỡ cả nợ + ca thiếu thêm: ' + d.innerText.slice(0, 200));
    fits('hộp Xoá');
    set(d.querySelector('[name=reason]'), 'không phải tiền ra'); d.querySelector('form').requestSubmit();
    await wait(() => !dlg(), 60); await sleep(500);
    const bd = calls('app_ca_bank_out_delete'); ok(bd.length && bd[bd.length - 1][2].p_out === 4, 'xoá gửi đúng phiếu: ' + JSON.stringify(bd[bd.length - 1]?.[2]));
    await wait(() => !rowOf(4), 40);
    ok(!rowOf(4) && /còn thiếu 1\.643\.000/.test(txt('#dsm-ckra')), 'xoá xong: dòng mất, ca thiếu thêm đúng 1.560.000 (còn thiếu 1.643.000)');
    // 7. gọi thẳng Sửa phiếu nợ đã trả → bị chặn
    let e7 = ''; try { await rpc('app_ca_bank_out_doi', { p_out: 5, p: { loai: 'kho', amount: 200000 }, p_reason: 'x' }); } catch (e) { e7 = e.message || String(e); }
    ok(/đã được trả/.test(e7), 'gọi thẳng Sửa phiếu có nợ đã trả: bị chặn');
    delete window.__VQ[ID];
    // 8. ca đã Hoàn thành: phiếu đã thành nợ chỉ xem
    const C = 181;
    window.__VQ[C] = { received: 500000, thieu: 0, need: false, can: false, months: MS, accounts: [], slips: [],
      oldOuts: [{ id: 9, kind: 'chi_phi', amount: 700000, category: 'Nguyên liệu (kho tổng)', category_id: 11, note: 'kho cũ', account: 'NH thử 0001', account_id: 41, ve_quy: false, status: null, loan: true, no_tra: false, no_tien: 700000 }] };
    await go(`#/ca/doi-soat?id=${C}&tab=tien`, '#dsm');
    if ($('#dsm-ckra')) {
      ok(/đã thành Nợ Kho tổng ngoài ca/.test(txt('#dsm-ckra')) && /700\.000/.test(txt('#dsm-ckra')), 'ca đã Hoàn thành vẫn hiện phiếu đã thành nợ');
      ok(!$('#dsm-ckra [data-ckfix]') && !$('#dsm-ckra [data-ckdel]') && !/bấm Sửa/.test(txt('#dsm-ckra')), 'ca đã Hoàn thành: không Sửa / Xoá, không gợi ý bấm Sửa');
    } else ok(false, 'ca 181: không thấy khung Tiền chuyển khoản đi ra (' + txt('#dsm').slice(0, 120) + ')');
    fits('ca đã Hoàn thành');
    delete window.__VQ[C];
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_ckcu ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
