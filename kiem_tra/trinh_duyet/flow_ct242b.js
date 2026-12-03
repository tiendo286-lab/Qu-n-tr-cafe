// Tệp 242: chọn "Cho kho tổng mượn" ở Sổ chi và trang ca · link 🔒 "Mở ca … để sửa" ở Sổ thu chi · nút xoá Phiếu chi chuyển khoản ở trang ca. role=chu / qlt / ql
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait(sel, 200); await sleep(700); chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'tràn ngang ' + h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }; const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; };
  const sel = (id) => $$('select[data-catx]').find((s) => s.dataset.catx === id);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500); const { rpc } = await import('../js/sb.js'); const P = window.__P5; const dem = (t) => P.log.filter((x) => x[0] === t).length;
    const D = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' }); const cas = new Map(D.cas.map((c) => [c.id, c]));
    const mon = D.items.find((x) => !x.void && x.ca_id && x.col === 'chi' && x.meta === 'Phiếu ca' && x.pm === 'tm' && String(x.id).startsWith('m:') && !cas.get(x.ca_id)?.done && x.ca_id === 182);
    chk(!!mon, 'không có khoản chi mẫu'); const trang = `#/quan-ly/so-thu-chi?cn=1&thang=2026-11&tab=chi&pm=tm&cot=chi`;
    const e = D.items.find((x) => !x.void && !x.ca_id && x.book === 'chi' && x.col === 'chi' && String(x.id).startsWith('e:')); chk(!!e, 'không có khoản ngoài ca mẫu');
    P.stc = { kho_lhp: true, bank_ca: { [e.id]: { id: 161, shift: 'Sáng', date: '2026-11-16' } } }; P.bankItem = e.id;   // đặt trước khi mở trang (trang nhớ sổ tháng đã tải)
    await go(trang, 'select[data-catx]');
    chk([...(sel(mon.id)?.options || [])].some((o) => o.value === 'kho' && o.textContent === 'Cho kho tổng mượn'), 'thiếu lựa chọn Cho kho tổng mượn ở Sổ chi'); chk(![...(sel(mon.id)?.options || [])].some((o) => /Nguyên liệu \(kho tổng\)/.test(o.textContent)), 'còn nhóm kho tổng');
    if (sel(mon.id)) { set(sel(mon.id), 'kho'); await wait(() => dem('app_kho_ca_muon')); await sleep(900); chk(dem('app_kho_ca_muon') === 1 && sel(mon.id)?.value === 'kho', 'chọn xong không giữ: ' + sel(mon.id)?.value);
      P.daTra = true; const v = [...sel(mon.id).options].find((o) => o.value && !['kho', 'x'].includes(o.value)).value; set(sel(mon.id), v); await sleep(700); const bao = window.__ERR.filter((x) => /huỷ lần trả \/ bù trừ trước/.test(x)); chk(bao.length === 1, 'không hiện câu chặn kho đã trả'); window.__ERR = window.__ERR.filter((x) => !bao.includes(x)); chk(sel(mon.id)?.value === 'kho', 'bị chặn mà ô chọn không về như cũ'); P.daTra = false; chk(dem('app_tc_check') === 0, 'đổi nhóm khi kho đã trả vẫn ghi'); }
    // trang ca
    await go(`#/ca/doi-soat?id=${mon.ca_id}&tab=tien`, '#dsm'); let s = await wait(() => sel(mon.id), 60); if (!s) { await rpc('app_ds2_work_ok', { p_report: mon.ca_id, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] }).catch(() => {}); await go(`#/ca/doi-soat?id=${mon.ca_id}&tab=tien&y=1`, '#dsm'); s = await wait(() => sel(mon.id), 60); }
    chk(!!s && [...s.options].some((o) => o.value === 'kho'), 'trang ca thiếu Cho kho tổng mượn: ' + txt('#dsm').slice(0, 160)); if (s) { chk(s.value === 'kho', 'trang ca không hiện đang cho mượn'); const v = [...s.options].find((o) => o.value && !['kho', 'x'].includes(o.value)).value; set(s, v); await wait(() => dem('app_tc_check')); await sleep(600); chk(dem('app_tc_check') === 1, 'trang ca đổi nhóm không ghi'); const s2 = sel(mon.id); if (s2) { set(s2, 'kho'); await wait(() => dem('app_kho_ca_muon') === 2); await sleep(400); } chk(dem('app_kho_ca_muon') === 2, 'trang ca chọn Cho kho mượn không ghi'); }
    // phiếu chi chuyển khoản ở trang ca — tệp 275: nút "Phiếu chi chuyển khoản" cũ đã bỏ; phiếu hiện thành dòng trong khung "Tiền chuyển khoản đi ra" (#dsm-ckra), Xoá ngay trên dòng
    window.__VQ[mon.ca_id] = { received: 0, thieu: 0, need: false, can: true, months: [], accounts: [], slips: [],
      oldOuts: [{ id: 31, kind: 'chi_phi', amount: 50000, note: 'Trả tiền đá', account: 'TK thử', ve_quy: false, status: null, loan: false },
        { id: 32, kind: 'rut_quy', amount: 70000, note: 'Chủ rút', account: 'TK thử', ve_quy: false, month: '2026-11', status: 'da_nhan', loan: false }] };
    await go(`#/ca/doi-soat?id=${mon.ca_id}&tab=tien&z=2`, '#dsm-ckra');
    const rpcN = (n) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === n);
    chk(!$('.dsm-bo[data-bankout]'), 'trang ca còn nút Phiếu chi chuyển khoản cũ');
    chk(/Trả tiền đá/.test(txt('#dsm-ckra')) && /Chủ rút/.test(txt('#dsm-ckra')), 'khung Tiền chuyển khoản đi ra thiếu phiếu cũ: ' + txt('#dsm-ckra').slice(0, 200));
    const xs = $$('#dsm-ckra [data-ckdel]'); chk(xs.length === 1 && xs[0].dataset.ckdel === '31', 'nút Xoá sai (Chủ đã nhận thì không xoá được)');
    if (xs[0]) { xs[0].click(); await wait(() => dlg()?.querySelector('[name=reason]')); const f = dlg().querySelector('form'); f.requestSubmit(); await sleep(250);
      chk(/Ghi lý do/.test(dlg()?.textContent || '') && rpcN('app_ca_bank_out_delete').length === 0, 'xoá không bắt lý do');
      set(dlg().querySelector('[name=reason]'), 'ghi trùng'); f.requestSubmit(); f.requestSubmit(); await wait(() => !dlg()); await sleep(700);
      const c = rpcN('app_ca_bank_out_delete'); chk(c.length === 1 && c[0][2].p_out === 31 && c[0][2].p_reason === 'ghi trùng', 'xoá sai số lần / lý do: ' + JSON.stringify(c.map((x) => x[2])));
      chk(!/Trả tiền đá/.test(txt('#dsm-ckra')), 'xoá xong còn dòng'); chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'tràn ngang sau xoá'); }
    delete window.__VQ[mon.ca_id];
    // link 🔒 ở Sổ thu chi
    await go(`#/quan-ly/so-thu-chi?cn=1&thang=2026-11&tab=chi&pm=${e.pm}&cot=chi&z=1`, '#stc-book'); const a = await wait(() => $$('#stc-book a').find((q) => /Mở ca Sáng 16\/11 để sửa/.test(q.textContent)), 60); chk(!!a && /🔒/.test(a.parentElement.textContent), 'thiếu link 🔒 Mở ca: ' + txt('#stc-book').slice(0, 200)); chk(!$$('[data-ed]').some((b) => b.dataset.ed === e.id), 'khoản sinh từ ca còn nút Sửa / Xoá');
    if (a) { a.click(); await wait('#dsm, #dsm-gate', 100); chk(/#\/ca\/doi-soat\?id=161/.test(location.hash), 'link không mở đúng ca: ' + location.hash); }
  } catch (e) { fails.push('flow: ' + e.stack); }
  out.push({ route: 'flow_ct242b', title: `${fails.length ? 'HỎNG' : 'ĐẠT'} ${ok}`, len: 0, errs: [...fails, ...window.__ERR] });
};
