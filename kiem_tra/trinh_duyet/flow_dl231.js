// Bài thử 30/11 (tệp 231): đổi lịch giữa hai cơ sở rồi nghỉ nhờ người thay — nhánh "Nghỉ, nhờ người làm thay" của nút Đổi cơ sở, gợi ý, nhãn SỬA LỊCH, Buổi cần xem lại.
// Dây chuyền: A (lịch quán 0) nghỉ nhờ B · C (lịch quán 1) về quán 0 làm ngoài lịch · B làm ngoài lịch ở quán 1.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_dl231  (role=qlt, ql)  và  test/phone.html?...
import { dangXem } from './chon_buoi.js';   // 30/11: chọn buổi bằng thanh chọn ngày
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'đổi lịch nhờ người thay', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 3);
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40); let id = 98000, sid = 980000;
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date !== day); DATA.shift_covers = DATA.shift_covers || []; DATA.cover_reviews = DATA.cover_reviews || {};
    const S = ['06:45', '12:30'], C = ['12:30', '17:30'], T = ['17:30', '23:00'];
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([i, source, worked, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: a || null, time_out: z || null, absent_reason: worked ? null : 'nghỉ', cash_paid: null })); return n; };
    const L = (i, t) => [i, 'lich', 1, ...t], N = (i) => [i, 'lich', 0], H = (i, t) => [i, 'ho_tro', 1, ...t];
    // SÁNG: A = 0, C = 1, B = 3 · CHIỀU: A = 6, C = 7, B = 9 (thử nhánh Có đi làm) · TỐI: A = 12, C = 13, B = 15 (ca quán 1 đã duyệt B làm thêm, quán 0 đã Hoàn thành đối soát)
    const s0 = mk(0, 'Sáng', [N(0), H(1, S), L(2, S)]), s1 = mk(1, 'Sáng', [N(1), H(3, S), L(4, S), L(5, S)]);
    const c0 = mk(0, 'Chiều', [N(6), H(7, C), L(8, C)]), c1 = mk(1, 'Chiều', [N(7), H(9, C), L(10, C), H(11, C)]); mk(2, 'Chiều', [N(11), L(17, C)]);   // 11 chuyển quán sang quán 1
    const t0 = mk(0, 'Tối', [N(12), H(13, T), L(14, T)], 'hoan_thanh'), t1 = mk(1, 'Tối', [N(13), H(15, T), L(16, T)]);
    DATA.shift_covers.push({ id: 97001, report_id: t0, absent_id: E[12].id, helper_id: E[13].id, helper_name: null, reason: 'tu_tim', hours: 5.5, x2: false, fine: 0, deduct_hours: 0 }); DATA.cover_reviews[t0] = { set_at: day, ok_at: day };
    // quán 1 ca Tối đã duyệt: C còn dòng Đổi ca cũ, B làm thêm ĐƯỢC X2
    DATA.shift_covers.push({ id: 97002, report_id: t1, absent_id: E[13].id, helper_id: null, helper_name: null, reason: 'doi_ca', hours: 0, x2: false, fine: 0, deduct_hours: 0 }, { id: 97003, report_id: t1, absent_id: null, helper_id: E[15].id, helper_name: null, reason: 'thieu_lich', hours: 5.5, x2: true, fine: 0, deduct_hours: 0 }); DATA.cover_reviews[t1] = { set_at: day, ok_at: day };
    const st = async (x) => (await rpc('app_cv_get', { p_id: x })).state, LOG = (n) => window.__LOG.filter((x) => x[1] === n);
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(700); };
    const buoi = (sh) => mo(`?ca=${encodeURIComponent(`${day}|${sh}`)}`, `${P} .x2p-board`);
    const col = (b) => $(`${P} .x2p-col[data-col="${B[b].id}"]`), row = (b, i) => $(`.x2p-pp[data-emp="${E[i].id}"]`, col(b)), K = () => $(`${P} .dbs`);
    const sua = async (b, i) => { row(b, i).querySelector('[data-st]').click(); await wait(() => K(), 60); await sleep(250); };
    const dien = async (k, v, n = 0) => {   // 30/12 (anh Tiến chốt khung Đổi cơ sở gọn): ô Đổi với ai mở bằng nút, không còn ô Lý do sửa (web tự ghi "Quản lý sửa lịch")
      if (k === 'voi' && !$('[data-k="voi"]', K()) && $('[data-voimo]', K())) { $('[data-voimo]', K()).click(); await sleep(150); }
      if (k === 'why' && !$('[data-k="why"]', K()) && $('[data-w="2"][aria-pressed="true"]', K())) return;
      const x = $$(`[data-k="${k}"]`, K())[n]; if (x.type === 'checkbox') { if (x.checked !== v) x.click(); } else { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } await sleep(120); };
    const bam = async (sel, ms = 150) => { $(sel, K()).click(); await sleep(ms); }, err = () => txt($('.dbs-e:not([hidden])', K())), msg = () => txt($(`${P} #x2p-msg`));
    const eff = async (rid, i) => { const R = await rpc('app_ca_recon', { p_id: rid }).catch(() => null); return ((R?.data?.staff) || DATA.shift_report_staff.filter((x) => x.report_id === rid)).find((x) => Number(x.employee_id) === E[i].id); };
    const cvs = (rid) => DATA.shift_covers.filter((x) => x.report_id === rid);

    if (role === 'ql') {
      await mo('', '#root .card, #root h1'); ok(!$('#db-page'), 'q1. quản lý cơ sở không vào được tab');
      let n = 0; for (const [f, a] of [['app_cv_doi_lich', { p_report_a: s0, p_a: E[0].id, p_report_c: s1, p_c: E[1].id, p_nghi: null, p_reason: 'x' }], ['app_cv_goi_y_doi_lich', { p_month: day.slice(0, 7) }], ['app_cv_doi_lich_ngay', { p_date: day }]]) try { await rpc(f, a); } catch (_) { n++; } ok(n === 3 && !(await eff(s1, 0)), 'q2. ba hàm đổi lịch bị chặn, không đổi gì');
      xong(); return;
    }

    // ---- Buổi cần xem lại (danh sách của tháng)
    await mo('', '#db-dl [data-dlmo]');
    { const d = $('#db-dl'), L = $$('[data-dlmo]', d); ok(d && /Đã duyệt[^0-9]*1/.test(txt(d)) && /Chưa duyệt[^0-9]*2/.test(txt(d)) && L.length === 3, `d1. Buổi cần xem lại: 1 đã duyệt, 2 chưa duyệt (${txt(d).slice(0, 140)})`); tran('d2. danh sách');
      L.find((x) => x.dataset.dlmo === `${day}|Sáng`).click(); await wait(`${P} .x2p-board`, 150); await sleep(700); ok(dangXem(P) === `${day}|Sáng` && row(0, 0), 'd3. bấm Mở → tới đúng buổi'); }

    // ---- khung Sửa: nhánh Nghỉ, nhờ người làm thay
    await buoi('Sáng');
    await sua(0, 0); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`);
    { const o = $$('[data-k="voi"] option', K()).find((x) => x.value === String(E[1].id)); ok(o && /đang làm ở/.test(o.textContent) && $('[data-o="nghi"]', K()).getAttribute('aria-pressed') === 'true', '1. ô "đổi với ai" có người quán kia đang làm ở đây; người đang nghỉ chọn sẵn Vẫn nghỉ (tệp 232)'); }
    ok(!$('[data-ly].on', K()), '1b. chưa chọn người đổi lịch: chưa có lý do thì không chọn sẵn lý do');
    await dien('voi', E[1].id); await sleep(400); ok($$('[data-o]', K()).map(txt).join('|') === '✓ Có đi làm|✗ Vẫn nghỉ', '2. hai nút Có đi làm / Vẫn nghỉ');
    ok(!$('[data-k="why"]', K()) && !LOG('app_cv_doi_lich').length && !LOG('app_cv_doi_co_so').length && !LOG('app_ca_recon_save').length, '3. khung Đổi cơ sở gọn (anh Tiến 30/12): không còn ô Lý do sửa — web tự ghi "Quản lý sửa lịch"; chưa lưu gì');
    await bam('[data-o="nghi"]');
    ok($$('[data-ly]', K()).length === 4 && $('[data-ly="tu_tim"]', K()).matches('.on'), '4. bốn lý do, mặc định Tự tìm người thay');
    { const s = $('[data-k="dh"]', K()), os = $$('option', s); ok(s.value === String(E[3].id) && os[0].value === String(E[3].id) && os.some((x) => x.value === String(E[4].id)) && os.some((x) => x.value === '') && !os.some((x) => x.value === String(E[1].id)), '5. người thay: người đang làm ở quán kia, người ngoài lịch đứng đầu và chọn sẵn'); }
    ok($('[data-k="dx2"]', K()) && !$('[data-k="dx2"]', K()).checked && !$('[data-k="why"]', K()), '6. có ô x2 (chưa tích); không còn ô lý do sửa (web tự ghi "Quản lý sửa lịch")');
    { const t = txt($('[data-kq]', K())); ok([0, 1, 3].every((i) => t.includes(E[i].name)) && /Không trừ/.test(t) && /không x2/.test(t), `7. khung kết quả đủ ba người (${t.slice(0, 90)})`); }
    await bam('[data-ly="bo_ca"]'); ok($('[data-k="dh"]', K()) && $('[data-k="dx2"]', K()) && /Phạt 200\.000/.test(txt($('[data-kq]', K()))), '8. Bỏ ca: vẫn chọn được người nhận ca và x2');
    await bam('[data-ly="nho_ql"]'); ok(/Trừ 5,75 giờ/.test(txt($('[data-kq]', K()))), '9. Nhờ QL tìm: nói rõ trừ cả ca'); await bam('[data-ly="tu_tim"]');
    ok(!/sau khi lưu/.test(txt(K())), `9b. định biên: C đã làm ở đây, A vốn nghỉ → số người không đổi (${(txt(K()).match(/Định biên[^L]*/) || [''])[0].slice(0, 80)})`);
    tran('10. khung');
    ok(!$('[data-k="why"]', K()) && !LOG('app_cv_doi_lich').length, '11. không còn ô Lý do sửa (web tự ghi), chưa gọi máy chủ');
    await dien('why', 'Quản lý sửa lịch'); await dien('dx2', true);
    { const b = $('[data-luu=""]', K()); b.click(); b.click(); await wait(() => !K(), 80); await sleep(900); }
    { const g = LOG('app_cv_doi_lich'), a = g[0]?.[2] || {}; ok(g.length === 1 && a.p_report_a === s0 && a.p_a === E[0].id && a.p_report_c === s1 && a.p_c === E[1].id && a.p_nghi.reason === 'tu_tim' && a.p_nghi.helpers.length === 1 && a.p_nghi.helpers[0].helper_id === E[3].id && a.p_nghi.helpers[0].x2 === true && a.p_reason === 'Quản lý sửa lịch', `12. bấm đúp chỉ gọi máy chủ một lần, đủ tham số (${g.length})`); }
    { const a0 = await eff(s0, 0), c0e = await eff(s0, 1), a1 = await eff(s1, 0), c1e = await eff(s1, 1), k = cvs(s1);
      ok(!a0 && c0e?.source === 'lich' && c0e.worked && a1?.source === 'lich' && !a1.worked && !c1e, '13. hai phiếu đổi đúng: quán này bỏ A, C thành trong lịch; quán kia bỏ C, thêm A nghỉ');
      ok(k.length === 1 && k[0].absent_id === E[0].id && k[0].helper_id === E[3].id && k[0].x2 && k[0].reason === 'tu_tim' && (await st(s1)) === 'cho_duyet' && (await st(s0)) === 'khong_can', '14. quán kia: A nghỉ ← B x2, ca chờ duyệt; quán này không còn ai nghỉ'); }
    ok(/Đã đổi lịch/.test(msg()) && row(1, 0) && txt(col(1)).includes(E[3].name), `15. báo đã đổi lịch, cột quán kia có A (${msg().slice(0, 80)})`); tran('16. sau khi lưu');
    // ---- nhãn SỬA LỊCH + dòng mờ
    { const vai = role === 'qlt' ? 'QLT' : 'CHỦ', nC = $('.x2p-nhan', row(0, 1)), nA = $('.x2p-nhan', row(1, 0)), bo = $(`[data-bo="${E[0].id}"]`, col(0));
      ok(txt(nC) === `${vai} SỬA LỊCH` && txt(nA) === `${vai} SỬA LỊCH` && !nC.matches('.t'), `n1. nhãn tím "${vai} SỬA LỊCH" ở cả hai người (${txt(nC)} | ${txt(nA)})`);
      nC.click(); await sleep(150); { const c = $('.x2p-nct', row(0, 1)); ok(c && !c.hidden && /Quản lý sửa lịch/.test(txt(c)) && txt(c).includes(B[1].display_code || B[1].code), `n2. bấm nhãn thấy trước → sau và lý do (${txt(c).slice(0, 110)})`); }
      ok(bo && /Lịch đã đổi về/.test(txt(bo)), `n3. cột cũ có dòng mờ "Lịch đã đổi về …" (${txt(bo).slice(0, 80)})`); tran('n4. nhãn'); }

    // ---- nhánh Có đi làm: đường cũ, không gọi hàm mới
    await buoi('Chiều'); { const n0 = LOG('app_cv_doi_lich').length;
      { const g = $('[data-dlgy]', col(0))?.closest('.x2p-gy2'); ok(g && [6, 7, 9].every((i) => txt(g).includes(E[i].name)), `g1. hộp gợi ý nêu đủ A, C, B (${txt(g).slice(0, 120)})`);
        $('[data-gyx]', g).click(); await sleep(150); ok(!$('[data-dlgy]', col(0)), 'g2. bấm Không phải → hộp gợi ý ẩn'); }
      await sua(0, 6); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`); await dien('voi', E[7].id); await bam('[data-o="nghi"]', 500); await dien('dh', E[11].id); ok(!$('[data-k="dx2"]', K()) && /đổi cơ sở nên không x2/.test(txt(K())), '16b. người thay là người đổi cơ sở → không có ô x2, nói rõ'); await bam('[data-o="lam"]'); ok($('[data-k="i"]', K()) && !$('[data-k="dh"]', K()), `17. Có đi làm: hiện giờ, không hiện người thay (${$('[data-k="i"]', K())?.value}–${$('[data-k="o"]', K())?.value})`);
      await dien('why', 'hai bạn đổi quán'); await bam('[data-luu=""]', 2500); ok(LOG('app_cv_doi_lich').length === n0 && (await eff(c1, 6))?.worked && (await eff(c0, 7))?.worked, `18. Có đi làm đi đường cũ: A làm ở quán kia, không gọi hàm đổi lịch (${K() ? err() : msg()} · ${LOG('app_cv_doi_lich').length - n0} · ${JSON.stringify([await eff(c1, 6), await eff(c0, 7)]).slice(0, 300)})`); }

    // ---- Lưu và duyệt, ca đã duyệt + đã Hoàn thành đối soát
    await buoi('Tối');
    { const n0 = LOG('app_cv_doi_lich').length; $('[data-dlgy]', col(0)).click(); await wait(() => K(), 60); await sleep(300);
      ok($('[data-w="2"]', K()).getAttribute('aria-pressed') === 'true' && $(`[data-toi="${B[1].id}"]`, K()).matches('.on') && $('[data-k="voi"]', K()).value === String(E[13].id) && $('[data-o="nghi"]', K()).getAttribute('aria-pressed') === 'true'
        && $('[data-k="dh"]', K()).value === String(E[15].id) && $('[data-ly="tu_tim"]', K()).matches('.on') && LOG('app_cv_doi_lich').length === n0 && !(await eff(t1, 12)), 'g3. buổi đã duyệt vẫn có gợi ý; bấm Đúng → khung điền sẵn A, quán, C, nghỉ, B; chưa lưu gì'); }
    await sleep(400); ok($('[data-k="dx2"]', K())?.checked, '18b. người thay đang được x2 → ô x2 tích sẵn, không mất x2 đã duyệt');
    ok($('[data-luu="duyet"]', K()), '19. nhánh nghỉ có nút Lưu và duyệt');
    await bam('[data-luu="duyet"]', 2500);
    ok((await st(t1)) === 'da_duyet' && !cvs(t0).some((x) => x.absent_id === E[12].id) && cvs(t1).some((x) => x.absent_id === E[12].id && x.helper_id === E[15].id) && DATA.shift_reports.find((x) => x.id === t0).recon_status === 'hoan_thanh' && /Đã duyệt/.test(msg()), `20. Lưu và duyệt: quán kia đã duyệt, dòng nghỉ cũ ở quán này mất, ca vẫn Hoàn thành (${msg().slice(0, 80)})`);
    { const k = cvs(t1); ok(k.length === 1 && k[0].x2 === true && k[0].hours === 5.5, `20b. x2 của người thay còn nguyên, dòng Đổi ca cũ của C đã bỏ (${JSON.stringify(k).slice(0, 200)})`); }
    await mo('', `${P}`); await sleep(800); ok(!$('#db-dl [data-dlmo]'), `d4. ghi lại hết thì danh sách Buổi cần xem lại trống (${txt($('#db-dl')).slice(0, 80)})`);
    if (role === 'qlt') { xong(); return; }
    ok(!window.__ERR.length, `21. không có lỗi trang (${window.__ERR.slice(0, 2).join(' | ')})`);
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  xong();
};
