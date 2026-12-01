// Bài thử 01/12 (tệp 244): Cấp 1 giỏi hơn Cấp 2, người Ngừng làm còn ca, tuần đã công bố, order khi đã xếp, ô tiền phạt, giao lại việc quá hạn.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_lv244 (role=qlt, ql; role=nv&open=1) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(300); return x; };
  const LOG = (n) => window.__LOG.filter((x) => x[1] === n);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const D = await import('../js/data.js'); const role = new URLSearchParams(location.search).get('role');
    if (role === 'nv') {
      const st = D.addDays(D.weekStart(D.vnToday()), 7); let w = T.weeks.find((x) => x.start_date === st); if (!w) T.weeks.push(w = { id: 9244, start_date: st, end_date: D.addDays(st, 6) });
      T.schedule_closures = T.schedule_closures.filter((c) => c.week_id !== w.id);
      await di('#/order', () => /Đang mở/.test(txt($('#root')))); ok(/Đang mở/.test(txt($('#root'))), '1. tuần chưa xếp, order mở: hiện Đang mở');
      T.schedule_closures.push({ week_id: w.id, status: 'ĐANG XẾP' }); await di('#/order', () => /Đã xếp lịch/.test(txt($('#root'))));
      ok(/Đã xếp lịch/.test(txt($('#root'))) && !$$('#root button').some((b) => /^Gửi/.test(txt(b)) && !b.disabled), '2. tuần đã bắt đầu xếp: hiện Đã xếp lịch, không gửi được'); tran('2');
    } else {
      ok(D.RANKS.join('<') === 'Thử việc<Cấp 2<Cấp 1<Quản lý' && D.SENIOR.has('Cấp 1') && !D.SENIOR.has('Cấp 2'), '1. thứ tự cấp và danh sách cấp cao');
      const n = (id) => T.weekly_schedule_entries.filter((x) => x.week_id === id && x.state === 'ĐÃ XẾP' && x.branch_id).length;
      const cl = T.schedule_closures.slice().sort((a, b) => n(b.week_id) - n(a.week_id))[0], wk = T.weeks.find((x) => x.id === cl.week_id), st = wk.start_date; cl.status = 'ĐANG XẾP';
      T.schedule_published = T.schedule_published.filter((x) => x.week_id !== wk.id);
      const W = await import('../js/warnings.js'), RP = await import('../js/reports.js');
      const so = async () => { const w = await W.computeWarnings(wk), p = await RP.loadReport(wk); return { w, p, r: p.warningReport() }; };
      const truoc = await so(); ok(truoc.r.counts.missing_senior > 0 && truoc.w.thieu_cap2.filter((x) => /đang có/.test(x.detail)).length === truoc.r.counts.missing_senior, `2. Cảnh báo và Báo cáo đếm ca thiếu cấp cao bằng nhau (${truoc.r.counts.missing_senior})`);
      // một người Cấp khác Quản lý đang có từ 2 ca: ngừng làm từ ngày của ca thứ hai → ca đầu giữ, ca sau là thiếu
      const em = new Map(T.employees.map((e) => [e.id, e])); const ca = (e) => T.weekly_schedule_entries.filter((x) => x.week_id === wk.id && x.employee_id === e && x.state === 'ĐÃ XẾP' && x.branch_id).sort((a, b) => a.weekday - b.weekday);
      const eid = [...em.keys()].find((id) => { const L = ca(id); return em.get(id).status === 'Đang làm' && L.length >= 2 && L[0].weekday < L[L.length - 1].weekday && !L.some((x) => D.isFT(x.shift)); }), L = ca(eid), e = em.get(eid);
      const ngay = L[L.length - 1].weekday, sau = L.filter((x) => x.weekday >= ngay); e.status = 'Ngừng làm'; e.stopped_at = D.addDays(st, ngay) + ' 09:00:00';
      const s2 = await so(); ok(s2.w.ngung_lam.length === sau.length && s2.r.counts.stopped === sau.length && W.warnTotal(s2.w) >= sau.length, `3. người ngừng làm: ${sau.length} ca từ ngày ngừng thành cảnh báo riêng, ca trước giữ`);
      const x = sau[0], k = `${s2.p.bById.get(x.branch_id).code}|${x.weekday}|${x.shift}`; ok(s2.p.summary().branches.get(k).actual === truoc.p.summary().branches.get(k).actual - 1, '4. Báo cáo / định biên: ca đó bớt một người');
      ok(W.warnMenu(s2.w, false) === W.WRONG_KEYS.reduce((t, q) => t + s2.w[q].length, 0) && W.WRONG_KEYS.includes('ngung_lam'), '5. số đỏ trên menu có đếm');
      if (role === 'chu') {
        await di(`#/quan-ly/canh-bao?tuan=${st}`, '#g-ngung_lam'); ok(txt($('#g-ngung_lam')).includes('Đã ngừng làm') && /Cấp 1/.test(txt($('#g-thieu_cap2'))) && !/Cấp 2\+/.test(txt($('#root'))), '6. trang Cảnh báo: nhóm riêng, chữ Cấp 1+'); tran('6');
        await di(`#/quan-ly/lich-co-so?tuan=${st}&cn=${x.branch_id}`, '#grid .cell'); if (innerWidth <= 760) { $$('.m-day')[x.weekday]?.click(); await sleep(200); }
        const o = $('#grid .cell.ngung'); ok(o && /ĐÃ NGỪNG LÀM/.test(txt(o)) && getComputedStyle(o).backgroundColor === 'rgb(254, 226, 226)', '7. Lịch cơ sở: ô đỏ ghi Đã ngừng làm'); tran('7');
        o?.click(); await sleep(300); ok(/GỠ NGƯỜI ĐÃ NGỪNG LÀM/.test(txt($('#picker'))) && $$('#picker [data-pick]').length > 1, '8. bấm ô đỏ: có Gỡ và danh sách người thay'); $('[data-close-pk]')?.click();
        $('#chot-btn')?.click(); await wait(() => /ngừng làm/.test(txt($('#chot-summary'))), 60); ok(/ca xếp người đã ngừng làm/.test(txt($('#chot-summary'))) && /Cấp 1 hoặc Quản lý/.test(txt($('#chot-summary'))), '9. hộp Chốt tuần liệt kê'); $('#chot-dialog')?.close();
        await di(`#/quan-ly/lich-tong?tuan=${st}`, '#lt-ngung'); const g = $$('#lt-ngung [data-go-ngung]'); ok(g.length === sau.length && $$('#lt-ngung a').length === sau.length && $('#auto-btn'), '10. Lịch tổng: khung đỏ có Gỡ và Thay người; chưa công bố thì còn nút xếp tự động'); tran('10');
        g[0]?.click(); await wait(() => LOG('app_master_cell').length, 40); ok(LOG('app_master_cell')[0]?.[2]?.p_emp === eid && LOG('app_master_cell')[0][2].p_branch === null, '11. Gỡ: gửi đúng người');
        T.schedule_published.push({ week_id: wk.id, employee_id: eid, weekday: 0, shift: 'Sáng', branch_id: x.branch_id }); await di(`#/quan-ly/lich-tong?tuan=${st}`, '#lt-ngung'); ok(!$('#auto-btn') && /đã công bố/.test(txt($('#root'))), '12. tuần đã công bố: không còn nút xếp lại từ đầu');
        await di(`#/quan-ly/bao-cao?tuan=${st}&tab=canh-bao`, '#loai'); ok(/NGƯỜI NGỪNG LÀM/.test(txt($('#root .table'))) && /THIẾU CẤP 1\+/.test(txt($('#root .table'))), '13. Báo cáo › Cảnh báo có dòng Người ngừng làm'); tran('13');
        // ô tiền phạt
        await di('#/cong-viec/phan-cong', '[data-job="24"]'); $$('[data-job="24"]').find((b) => b.getBoundingClientRect().height > 0)?.click(); await wait('#pj-fine', 40); const f = $('#pj-fine');
        ok(f?.value === '50.000' && f.type !== 'number', '14. ô Mức phạt là ô tiền'); f.value = '75.000'; f.dispatchEvent(new Event('input', { bubbles: true })); f.closest('dialog').querySelector('[data-ok]').click(); await wait(() => LOG('app_pc_job_save').length, 40);
        ok(LOG('app_pc_job_save')[0]?.[2]?.p?.fine === 75000, `15. gõ 75.000 thì lưu 75000 (${LOG('app_pc_job_save')[0]?.[2]?.p?.fine})`);
        await sleep(300); $$('[data-job="1"]').find((b) => b.getBoundingClientRect().height > 0)?.click(); await wait('#pv-rows [data-k="fine"]', 40); const f2 = $('#pv-rows [data-k="fine"]'); f2.value = '20.000'; f2.dispatchEvent(new Event('input', { bubbles: true }));
        ok(f2.value === '20.000', '16. hộp việc: ô tiền giữ dấu chấm'); $$('dialog[open]').forEach((d) => d.close()); tran('16');
      }
      // giao lại việc quá hạn
      const C = await import('../js/cv_chung.js'); const pp = [{ id: 5, name: '5 – A', role: 'ql' }, { id: 8, name: '8 – B', role: 'ql' }, { id: 6, name: '6 – C', role: 'ql_tong' }]; let xong = '';
      const kv = (o) => ({ id: 77, content: 'Việc thử', status: 'dang_xu_ly', assignee_id: 5, assignee: '5 – A', reviewer_id: 6, reviewer: '6 – C', giver_id: 8, giver: '8 – B', due: '2026-11-01 10:00:00', fine: 50000, priority: 'binh_thuong', ...o });
      C.gvReassign(kv({}), { people: pp, done: (m) => { xong = m; } }); let d = $$('dialog[open]').slice(-1)[0]; ok($('[data-han]', d).hidden, '17. chưa đổi người: không hỏi hạn');
      const w = $('#g-who', d); w.value = '8'; w.dispatchEvent(new Event('change', { bubbles: true })); ok(!$('[data-han]', d).hidden, '18. đổi người việc quá hạn: hỏi hạn mới');
      const n0 = LOG('app_gv_reassign').length; $('[data-ok]', d).click(); await sleep(200); ok(/hạn mới/.test(txt($('.pc-err', d))) && LOG('app_gv_reassign').length === n0, '19. không chọn hạn: không gửi'); tran('19'); d.close();
      C.gvReassign(kv({ due: '2030-01-01 10:00:00' }), { people: pp, done: () => {} }); d = $$('dialog[open]').slice(-1)[0]; { const q = $('#g-who', d); q.value = '8'; q.dispatchEvent(new Event('change', { bubbles: true })); } ok($('[data-han]', d).hidden, '20. việc chưa quá hạn: không bắt chọn hạn'); d.close();
      const h = document.createElement('div'); const { str } = await import('../js/ui.js'); h.innerHTML = str(C.gvCard(kv({ trong: true }), { ctx: 'all', me: 8, now: '2026-11-28 10:00:00', mgr: false })); ok(/Chưa có người nhận/.test(txt(h)) && !/chờ Chủ xác nhận phạt/.test(txt(h)), '21. thẻ việc của người ngừng làm: Chưa có người nhận');
      ok(/không còn giao cho bạn/.test(C.anhLoi({ message: 'new row violates row-level security policy' }, 'Việc này không còn giao cho bạn')) && /Mạng yếu/.test(C.anhLoi({ message: 'Failed to fetch' }, '')), '22. lỗi gửi ảnh bằng tiếng Việt');
    }
  } catch (e) { r.push('LỖI flow: ' + e.message + ' ' + String(e.stack).slice(0, 300)); }
  const er = (window.__ERR || []).filter((e) => !/404/.test(e)); if (er.length) r.push('LỖI console: ' + er.slice(0, 3).join(' | '));
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'lv244', title: `${r.length - hong.length} đạt, ${hong.length} hỏng · ${r.length < 60 ? r.filter((m) => m.startsWith('ĐẠT')).length : ''}`, errs: hong });
};
