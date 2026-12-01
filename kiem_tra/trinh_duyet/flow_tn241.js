// Thu nợ bị mất câu trả lời ở phiếu chốt ca: nợ mới phải còn, không thu hai lần, chữ đang gõ còn. Chạy riêng (script=flow_tn241&confirm=1&role=c1) hoặc từ flow_cc241.
// Giả lỗi: window.__matTraLoi = máy chủ đã ghi nhưng mất câu trả lời; __RPC_HOOK = chặn lệnh trước khi tới máy chủ.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 150) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const r = [], errs = [], ok = (c, m) => { r.push((c ? 'ĐẠT ' : 'HỎNG ') + m); if (!c) errs.push(m); };
  const cf = window.confirm, hook0 = window.__RPC_HOOK; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(1500);
    const { rpc, sb } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10), ov = await rpc('app_ca_overview', { p_date: day }), B = ov[0].branch_id;
    const id = await rpc('app_ca_open', { p_branch: B, p_date: day, p_shift: ov[0].shift }), may = () => rpc('app_ca_get', { p_id: id });
    for (const p of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: p, p_force: true });
    await rpc('app_ca_save', { p_id: id, p: { staff: [], moves: [], debts: [], handover: [], goods: [] } });
    const mo = async () => { sessionStorage.setItem('cm:' + id, JSON.stringify({ viecDone: true, step: 2 })); location.hash = '#/__tam'; await sleep(300); location.hash = '#/ca/phieu?id=' + id; await wait('[data-shift-step]'); await sleep(700); $$('[data-shift-step]')[2].click(); await wait('#cm-pick-debt'); await sleep(500); };
    const buoc = async (i) => { $$('[data-shift-step]')[i].click(); await sleep(900); };
    let so = 99100; const ten = () => 'Bàn tn' + so;
    const no = async () => { so += 50; await sb.from('shift_debts').insert([{ id: so, branch_id: B, report_id: null, table_name: ten(), amount: 100000, kind: 'bill', grp: 'khach', family: 0, created_at: day + ' 01:00:00', closed_at: null }]); await mo(); };
    const chon = async (nut, v = '40000') => { nut.click(); await wait(`#cp-list [data-paidamt="${so}"]`); $(`#cp-list [data-paidamt="${so}"]`).value = v; const t = $(`#cp-list [data-paid="${so}"]`); t.value = 'tien_mat'; t.dispatchEvent(new Event('change', { bubbles: true })); await sleep(1200); $('#cp-close')?.click(); await sleep(200); };
    const kq = async () => { const R = await may(), n = R.debts.filter((x) => x.table_name === ten()), c = (R.open_debts || []).find((x) => x.id === so); return { n: n.map((x) => Number(x.amount)).join(), thu: c?.closed_report_id === id, mv: R.moves.map((m) => m.amount).join() }; };
    const ghiChu = (t) => setv($('#cm-diff-note'), t);
    const themThu = async (v) => { $('[data-new-move="1"]').click(); await sleep(300); const i = $$('[data-mv][data-k="amount"]').length - 1; setv($(`[data-mv="${i}"][data-k="amount"]`), v); setv($(`[data-mv="${i}"][data-k="note"]`), 'thu tn'); await sleep(200); return i; };
    const xoaMv = async () => { while ($('[data-mx]')) { $('[data-mx]').click(); await sleep(200); } };
    let k;
    // (a) Đổi thành Thu nợ, mất câu trả lời
    await no(); let i = await themThu('40000'); window.__matTraLoi = true; await chon($(`[data-tothu="${i}"]`)); window.__matTraLoi = false; await buoc(1); k = await kq();
    ok(k.n === '60000' && k.thu && !k.mv, '(a) Đổi thành Thu nợ mất trả lời: nợ mới còn, khoản Thu đã thành Thu nợ ' + JSON.stringify(k));
    // (b) + Thu nợ, mất câu trả lời, bấm Lưu ngay
    await no(); await xoaMv(); ghiChu('chữ đang gõ b'); window.__matTraLoi = true; await chon($('#cm-pick-debt')); window.__matTraLoi = false; ok($('#cm-diff-note')?.value === 'chữ đang gõ b', '(b) chữ đang gõ còn'); await buoc(1); k = await kq();
    ok(k.n === '60000' && k.thu, '(b) mất trả lời rồi Lưu ngay: nợ mới còn ' + JSON.stringify(k));
    // (c) như (b) nhưng để web tự lưu nháp rồi Lưu
    await no(); window.__matTraLoi = true; await chon($('#cm-pick-debt')); window.__matTraLoi = false; ghiChu('chữ c'); await sleep(3500); await buoc(1); k = await kq();
    ok(k.n === '60000' && k.thu, '(c) mất trả lời, tự lưu nháp, Lưu: nợ mới còn ' + JSON.stringify(k));
    if (!new URLSearchParams(location.search).get('goc')) {
      // (d) đọc lại không được: khoá; Thử lại được thì mở
      await no(); let luu = 0; window.__RPC_HOOK = (n) => { if (n === 'app_ca_save') luu++; if (n === 'app_ca_get' && luu > 0) throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); };
      window.__matTraLoi = true; await chon($('#cm-pick-debt')); const l0 = luu; ok(!!$('#cm-thulai') && /chưa biết/i.test($('#cm-khoa').innerText), '(d) báo và có nút Thử lại: ' + ($('#cm-khoa')?.innerText || '')); ok($('#cm-next').disabled && $('#cm-back').disabled, '(d) khoá Lưu / Gửi');
      ghiChu('gõ lúc khoá'); await buoc(1); ok(luu === l0, '(d) đang khoá thì không lưu'); $('#cm-thulai').click(); await sleep(700); ok(!!$('#cm-thulai'), '(d) Thử lại vẫn lỗi: còn khoá');
      const w = document.documentElement; ok(w.scrollWidth <= w.clientWidth + 1, '(d) không tràn ngang'); window.__RPC_HOOK = hook0; $('#cm-thulai').click(); await sleep(900); ok(!$('#cm-thulai') && !$('#cm-next').disabled && $('#cm-diff-note').value === 'gõ lúc khoá', '(d) Thử lại được: mở khoá, chữ gõ còn'); await buoc(1); k = await kq(); ok(k.n === '60000' && k.thu, '(d) Lưu: nợ mới còn ' + JSON.stringify(k));
      // (e) mất mạng trước khi tới máy chủ: chưa thu, thử lại chỉ ghi một lần
      await no(); i = await themThu('40000'); window.__RPC_HOOK = (n) => { if (n === 'app_ca_debt_collect_part') throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }; await chon($(`[data-tothu="${i}"]`)); window.__RPC_HOOK = hook0; k = await kq();
      ok(!k.n && !k.thu && k.mv === '40000', '(e) chưa tới máy chủ: chưa thu, khoản Thu giữ nguyên ' + JSON.stringify(k)); await chon($(`[data-tothu="${i}"]`)); await buoc(1); k = await kq(); ok(k.n === '60000' && k.thu && !k.mv, '(e) làm lại: thu đúng một lần ' + JSON.stringify(k));
      // (f) tới máy chủ muộn: lúc đọc lại chưa thấy, sau đó máy chủ mới ghi → Lưu kế tiếp không xoá
      await no(); window.__RPC_HOOK = (n) => { if (n === 'app_ca_debt_collect_part') throw new Error('Không kết nối được máy chủ.'); }; await chon($('#cm-pick-debt')); window.__RPC_HOOK = hook0; await rpc('app_ca_debt_collect_part', { p_debt: so, p_report: id, p_kind: 'tien_mat', p_amount: 40000, p_note: null }); await buoc(1); k = await kq(); ok(k.n === '60000' && k.thu, '(f) máy chủ ghi muộn: nợ mới còn ' + JSON.stringify(k));
      // (g) máy chủ từ chối rõ ràng: như cũ, không khoá
      await no(); window.__RPC_HOOK = (n) => { if (n === 'app_ca_debt_collect_part') throw Object.assign(new Error('Khoản nợ này đã được thu hoặc không còn.'), { code: 'P0001', status: 400 }); }; await chon($('#cm-pick-debt')); window.__RPC_HOOK = hook0; ok(!$('#cm-thulai') && !$('#cm-next').disabled && !(await kq()).thu, '(g) từ chối rõ: không khoá');
      // (h) nợ mới do khách trả thiếu, người dùng cố ý xoá thì không hiện lại
      await no(); window.__matTraLoi = true; await chon($('#cm-pick-debt')); window.__matTraLoi = false; const c0 = (await may()).debts.length; $$('[data-dbx]').pop().click(); await sleep(300); await buoc(1); const c1 = (await may()).debts.length; await mo(); await buoc(1); ok(c1 === c0 - 1 && (await may()).debts.length === c1, `(h) cố ý xoá thì không hiện lại (${c0} → ${c1})`);
      // (i) bỏ trả, mất câu trả lời
      await no(); await chon($('#cm-pick-debt')); ok((await kq()).thu, '(i) nền: thu bình thường'); window.__RPC_HOOK = (n, a) => { if (n === 'app_ca_debt_collect' && a.p_kind === null) { window.__RPC_HOOK = hook0; setTimeout(() => {}, 0); throw new Error('Không kết nối được máy chủ.'); } }; await wait(`[data-unpay="${so}"]`, 30); $(`[data-unpay="${so}"]`).click(); await sleep(1200); window.__RPC_HOOK = hook0; await buoc(1); k = await kq(); ok(k.n === '60000' && k.thu, '(i) bỏ trả chưa tới máy chủ: giữ nguyên ' + JSON.stringify(k));
    }
  } catch (e) { errs.push('lỗi: ' + e.message); r.push('LỖI ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  window.confirm = cf; window.__RPC_HOOK = hook0; window.__matTraLoi = false;
  out.push({ route: 'thu nợ mất câu trả lời', title: r.join(' || '), len: 0, errs: [...errs, ...(window.__ERR || [])] });
};
