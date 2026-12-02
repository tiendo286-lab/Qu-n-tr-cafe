// Bài thử 02/12 (tệp 256): ca qua nửa đêm, báo cáo / cảnh báo nơi đã tắt, hỏi trước khi đóng cơ sở · tắt ca · mất lịch cố định · đóng order sớm, nút Huỷ việc, lỗi chồng giờ hiện rõ.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_vl256 (role=qlt) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; let hoi = [], dong = true; window.confirm = (m) => { hoi.push(m); return dong; }; window.alert = (m) => hoi.push('ALERT ' + m);
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(300); return x; };
  const LOG = (n) => window.__LOG.filter((x) => x[1] === n), doi = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const D = await import('../js/data.js'), DB = await import('../js/dinh_bien_tinh.js'), role = new URLSearchParams(location.search).get('role');
    // ca qua nửa đêm
    const toi = { name: 'Tối', start: '17:30', end: '00:30' }, ft = { name: 'FULL TIME Tối', start: '20:00', end: '00:30' };
    ok(D.overlap(toi, ft) && D.overlap(ft, { name: 'Tối', start: '17:30', end: '23:00' }) && !D.overlap({ name: 'A', start: '06:30', end: '12:30' }, { name: 'B', start: '12:30', end: '18:00' }), '1. chồng giờ ca qua nửa đêm');
    const sg = D.staffSegments(toi, [null, { start: '17:30', end: '22:00' }], 2); ok(sg.length === 2 && D.segText(sg)[0] === 'Thiếu 1: 22:00–00:30', `2. thiếu 22:00–00:30 (${D.segText(sg)})`);
    ok(D.ftModel([toi, ft]).ft['FULL TIME Tối'].covers[0] === 'Tối', '3. FULL TIME gắn đúng ca Tối');
    const t = DB.tinhDB({ need: 2, ca_in: '17:30', ca_out: '00:30', co: [['a', '17:30', '00:30'], ['b', '17:30', '22:00']], phu: [] }); ok(t.st === 'lech' && DB.segTxt(t) === 'Thiếu 1: 22:00–00:30', `4. định biên ca qua nửa đêm (${DB.segTxt(t)})`);
    const t2 = DB.tinhDB({ need: 1, ca_in: '17:30', ca_out: '23:00', co: [['a', '17:30', '00:10']], phu: [] }); ok(t2.st === 'du' && !t2.segs.length, '5. ca thường không đổi');
    // báo cáo, cảnh báo nơi đã tắt
    const n = (id) => T.weekly_schedule_entries.filter((x) => x.week_id === id && x.state === 'ĐÃ XẾP' && x.branch_id).length;
    const cl = T.schedule_closures.slice().sort((a, b) => n(b.week_id) - n(a.week_id))[0], wk = T.weeks.find((x) => x.id === cl.week_id), R = await import('../js/reports.js'), W = await import('../js/warnings.js');
    const b = T.branches.find((x) => x.status === 'Đang hoạt động'), rep = async () => R.loadReport(wk);
    const r0 = await rep(); ok(r0.on(b.id, r0.cat.mainShifts[0].name) && !r0.on(-1, 'x'), '6. nơi đang dùng vẫn tính');
    const r1 = await rep(); r1.cat = { ...r1.cat, activeBranches: r1.cat.activeBranches.filter((x) => x.id !== b.id) }; const so = (x) => [...x.summary().branches].filter(([k]) => k.startsWith(b.code + '|'));
    r1.assigned = []; r1.counted = []; ok(so(r1).every(([, x]) => !R.isShort(x) && !x.required) && !r1.staffingRows().some((x) => x.branch_code === b.code), '7. cơ sở đã tắt: không báo thiếu, không vào bảng định biên');
    const w0 = await W.computeWarnings(wk), w1 = await W.computeWarnings(wk, { cat: r1.cat }); ok(w1.da_tat.length > w0.da_tat.length && w1.da_tat.some((x) => x.branch_id === b.id), `8. cơ sở đã tắt còn người xếp: cảnh báo (${w0.da_tat.length} → ${w1.da_tat.length})`);
    if (role === 'chu') {   // vai giả lập khác không có quyền các trang này
    await di('#/quan-ly/canh-bao?tuan=' + wk.start_date, '.warn-grid'); ok(/đã ngừng còn người đã xếp/.test(txt($('#root'))), '9. trang Cảnh báo có nhóm Nơi đã ngừng'); tran('9');
      // đóng cơ sở / tắt ca
      window.__CONLICH = { lich: 5, co_dinh: 3 }; await di('#/quan-ly/chi-nhanh', '.br-row'); const row = $$('.br-row').find((x) => +x.dataset.id === b.id), st = $('[data-f=status]', row);
      dong = false; hoi = []; doi(st, 'Ngừng hoạt động'); await sleep(400); ok(hoi.length === 1 && /còn 5 ca đã xếp.*3 ô lịch cố định/.test(hoi[0]) && st.value === 'Đang hoạt động' && b.status === 'Đang hoạt động', '10. đóng cơ sở còn lịch: hỏi, bấm Huỷ thì giữ nguyên');
      const ck = $('.bs-cell [data-f=enabled]:checked'); hoi = []; ck.click(); await sleep(400); ok(hoi.length === 1 && ck.checked, '11. tắt ca ở cơ sở còn lịch: hỏi, Huỷ thì giữ');
      window.__CONLICH = null; hoi = []; dong = true; const ten = $('.sh-cell [data-f=name]'), cu = ten.value; window.__RPC_HOOK = (nm) => { if (nm === 'app_save_shift') throw new Error('Ca Sáng đã có phiếu chốt ca nên không đổi tên được'); }; doi(ten, 'Tên lạ'); await sleep(400);
      ok(ten.value === cu && /đã có phiếu chốt ca/.test(txt($('#saved-indicator'))), '12. đổi tên ca có phiếu: báo, trả tên cũ'); window.__RPC_HOOK = null; tran('12');
      // hồ sơ: mất lịch cố định
      const e = T.employees.find((x) => x.status === 'Đang làm'); await di(`#/quan-ly/nhan-vien?id=${e.id}`, '#emp-form');
      if ($('#emp-form')) {
        let lan = 0; window.__RPC_HOOK = (nm, a) => { if (nm === 'app_save_employee') { lan++; if (!a.p.xoa_co_dinh) throw Object.assign(new Error('Bỏ cơ sở / vai trò này thì mất 4 ô lịch cố định. Vẫn lưu?'), { hint: 'xoa_co_dinh', vi: true }); } };
        hoi = []; dong = false; $('#emp-form [type=submit]').click(); await sleep(500); ok(lan === 1 && hoi.length === 1 && /4 ô lịch cố định/.test(hoi[0]) && !$('#emp-form [type=submit]').disabled, '13. mất ô lịch cố định: hỏi nêu số ô, Huỷ thì không lưu');
        hoi = []; dong = true; $('#emp-form [type=submit]').click(); await sleep(600); ok(lan === 3 && LOG('app_save_employee').slice(-1)[0][2].p.xoa_co_dinh === true, '14. đồng ý: gửi lại kèm xác nhận'); window.__RPC_HOOK = null;
      } else r.push('LỖI 13. không mở được trang sửa nhân viên');
    // đóng order sớm ở Lịch tổng
    // tệp 263 (a5.32): tuần đã có ca xếp mà chưa có dòng trạng thái nay hiện lưới như Lịch cơ sở → tuần thử 'chưa bắt đầu' phải bỏ cả ca đã xếp
    localStorage.setItem('test_open', '1'); const cls = T.schedule_closures, wse = T.weekly_schedule_entries; T.schedule_closures = cls.filter((c) => c.week_id !== wk.id); T.weekly_schedule_entries = wse.filter((x) => x.week_id !== wk.id); dong = false; hoi = [];
    await di(`#/quan-ly/lich-tong?tuan=${wk.start_date}`, '#auto-btn'); const l0 = LOG('app_master_auto').length; $('#auto-btn')?.click(); await sleep(500);
    ok(hoi.some((m) => /ĐÓNG ORDER/.test(m)) && LOG('app_master_auto').length === l0, '15. Lịch tổng: order đang mở thì hỏi, Huỷ thì không xếp'); localStorage.removeItem('test_open'); hoi = []; tran('15'); await sleep(1000);
    $('#auto-btn')?.click(); await sleep(500); ok(!hoi.some((m) => /ĐÓNG ORDER/.test(m)) && LOG('app_master_auto').length === l0 + 1, '16. order đã đóng: không hỏi'); T.schedule_closures = cls; T.weekly_schedule_entries = wse;
    }
    // huỷ việc
    const C = await import('../js/cv_chung.js'), { str } = await import('../js/ui.js'); const k = (o) => ({ id: 77, content: 'Việc thử', status: 'da_giao', assignee_id: 5, assignee: '5 – A', reviewer_id: 8, reviewer: '8 – B', giver_id: 8, giver: '8 – B', due: '2030-11-01 10:00:00', src: 'x', ...o });
    const card = (o, me) => { const h = document.createElement('div'); h.innerHTML = str(C.gvCard(k(o), { ctx: 'all', me, now: '2026-11-28 10:00:00', mgr: false })); return !!$('[data-a="gv-cancel"]', h); };
    ok(card({}, 8) && card({ status: 'cho_duyet' }, 8) && !card({}, 5) && !card({ giver_id: 8, assignee_id: 8 }, 8) && !card({ status: 'hoan_thanh' }, 8), '17. nút Huỷ việc chỉ ở người giao, không ở việc tự làm / đã xong');
    let xong = ''; dong = true; C.gvCancel(k({}), { done: (m) => { xong = m; } }); const d = $$('dialog[open]').slice(-1)[0], c0 = LOG('app_gv_cancel').length; $('[data-ok]', d).click(); await sleep(200);
    ok(/Ghi lý do/.test(txt($('.pc-err', d))) && LOG('app_gv_cancel').length === c0, '18. huỷ không lý do: không gửi'); ok(d.getBoundingClientRect().right <= innerWidth + 1, '19. hộp Huỷ việc vừa màn hình');
    window.__RPC_HOOK = (nm) => { if (nm === 'app_gv_cancel') throw new Error('Chỉ người giao việc'); }; $('#g-cw', d).value = 'giao nhầm'; $('[data-ok]', d).click(); await sleep(400);
    ok(LOG('app_gv_cancel').slice(-1)[0]?.[2]?.p_reason === 'giao nhầm' && /Chỉ người giao/.test(txt($('.pc-err', d))) && !xong, '20. gửi lý do; máy chủ từ chối thì hiện câu báo'); window.__RPC_HOOK = null; d.close();
    const { calc } = await import('../js/pages/phieu_ca.js'); const v = { total_revenue: 10, pos_cash: 5, pos_transfer: 5, reported_transfer: 5, cash_counted: 15, opening_cash: 10, moves: [], staff: [] };
    ok(calc(v).tmLeft === 0 && calc({ ...v, an_bot: true }).tmLeft === null, '21. phiếu ẩn bớt: không hiện chênh lệch tính thiếu khoản lương');
    const L = await import('../js/log_nhan.js'); ok(['tu_xep_bo_chong_gio', 'mat_o_lich_co_dinh', 'huy_viec_giao'].every((x) => L.ACTION[x]), '22. LOG đủ chữ Việt');
  } catch (e) { r.push('LỖI flow: ' + e.message + ' ' + String(e.stack).slice(0, 300)); }
  const er = (window.__ERR || []).filter((e) => !/404/.test(e)); if (er.length) r.push('LỖI console: ' + er.slice(0, 3).join(' | '));
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'vl256', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong, text: r.filter((m) => m.startsWith('ĐẠT')).join(' · ') });
};
