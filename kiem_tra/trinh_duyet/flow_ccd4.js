// Bài thử 30/11 (anh Tiến: "ngày 1 tôi muốn sửa lại nhưng không hiện thẻ như đã chốt"): buổi / ca ĐÃ DUYỆT vẫn chọn lại được trong bảng và mở lại thẻ để sửa.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_ccd4  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const W = () => `rộng ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`;
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  window.__ERR = window.__ERR || [];
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    const { rpc } = await import('../js/sb.js');
    {
      var day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ov = await rpc('app_ca_overview', { p_date: day });
      const emps = await rpc('app_ca_employees');
      // Phiếu đã gửi: absent=true → người đầu lịch nghỉ + 1 người hỗ trợ; absent=false → chỉ 1 người hỗ trợ làm thêm
      const mk = async (o, absent, more = 0, hid = null, aid = null) => {   // hid / aid: chỉ định người hỗ trợ / người nghỉ (cặp đổi ca)   // more: số người hỗ trợ thêm (ca nhiều người)
        const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
        const R = await rpc('app_ca_get', { p_id: id });
        const staff = (R.staff || []).map((s, i) => ({ ...s, worked: !(absent && i === 0), absent_reason: absent && i === 0 ? 'Ốm' : null, time_in: '06:45', time_out: '12:39' }));
        if (absent && !staff.some((s) => s.source === 'lich' && !s.worked)) { const n = aid ? { id: aid } : emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: n.id, source: 'lich', worked: false, absent_reason: 'Ốm' }); }
        const h = hid ? { id: hid } : emps.find((e) => !staff.some((s) => s.employee_id === e.id));
        staff.push({ employee_id: h.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' });
        for (let i = 0; i < more; i++) { const h2 = emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: h2.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' }); }
        await rpc('app_ca_save', { p_id: id, p: { rev_start: R.rev_start || day + ' 06:45', rev_end: (R.rev_start || '') > day + ' 12:00' ? day + ' 23:30' : day + ' 12:39', reported_transfer: 3000000, total_revenue: 5000000, pos_cash: 2000000, pos_transfer: 3000000,
          cash_counted: 3000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: 0, cups: 50, moves: [], goods: [], handover: [], debts: [], staff } });
        await rpc('app_ca_photo_add', { p_id: id, p_path: 'r/x.jpg', p_kind: 'ipos' });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
        return id;
      };
      var mkCa = mk, ovs = ov;
    }
    const { DATA } = await import('../test/data.js');
    // A: ca đã duyệt + Hoàn thành đối soát, buổi của A KHÔNG còn ca nào chờ. B: ca chờ ở buổi khác.
    const role = new URLSearchParams(location.search).get('role');
    const oA = ovs[0], oB = ovs.find((o) => o.shift !== oA.shift), oD = ovs.find((o) => o.shift === oA.shift && o.branch_id !== oA.branch_id);
    const idA = await mkCa(oA, true), idB = await mkCa(oB, true), idD = oD ? await mkCa(oD, true) : null;
    const C0 = await rpc('app_cv_get', { p_id: idA }), hp = C0.people.find((p) => p.kind === 'ho_tro');
    for (const id of [idA, idD].filter(Boolean)) { const C = await rpc('app_cv_get', { p_id: id }), a = C.people.find((p) => p.kind === 'nghi'), h = C.people.find((p) => p.kind === 'ho_tro');
      DATA.shift_covers.push({ id: 9000 + id, report_id: id, absent_id: a.employee_id, helper_id: h.employee_id, reason: 'tu_tim', hours: 5.9, x2: false, fine: 0, deduct_hours: 0 });
      DATA.cover_reviews[id] = { set_at: day + ' 13:00', ok_at: day + ' 13:05' }; DATA.shift_reports.find((r) => r.id === id).recon_status = 'hoan_thanh'; }
    ok((await rpc('app_cv_get', { p_id: idA })).state === 'da_duyet', 'Dựng: ca A đã duyệt + Hoàn thành đối soát, cả buổi không còn ca chờ');
    const g = `${day}|${oA.shift}`, embedPage = role !== 'ql', P = embedPage ? '#cd-x2' : '#x2p-list';
    location.hash = '#/__tam'; await sleep(200); location.hash = embedPage ? '#/quan-ly/cho-duyet' : '#/quan-ly/nghi-lam-thay?tab=cho';
    await wait(`${P} .x2p-board`, 200); await sleep(500);
    const opt = () => [...($(`${P} #x2p-g`)?.options || [])].find((o) => o.value === g);
    const colOf = (bid) => $(`${P} .x2p-col[data-col="${bid}"]`);
    if (!embedPage) {
      ok(!opt() && !$(`${P} [data-redo]`) && !$(`${P} #x2p-d`), '1. quản lý cơ sở: không có buổi đã duyệt, không có nút Sửa lại, không có ô ngày');
    } else {
      ok(!!opt() && /đã duyệt/i.test(opt().parentElement.label || ''), `1. ô chọn buổi có buổi đã duyệt xong (${opt()?.textContent || 'không có'})`);
      const pick = async (k) => { const s = $(`${P} #x2p-g`); s.value = k; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900); };
      if (opt()) await pick(g);
      const btn = () => colOf(oA.branch_id)?.querySelector(`[data-redo="${idA}"]`);
      ok(!!btn() && !$(`${P} .x2p-ca`), '2. mở buổi đã duyệt: cột đã duyệt có nút Sửa lại, chưa hiện thẻ khi chưa bấm');
      btn()?.click(); await wait(`${P} .x2p-ca[data-id="${idA}"] .cv-a`, 40); await sleep(300);
      const cA = () => $(`${P} .x2p-ca[data-id="${idA}"]`);
      ok(!!cA() && cA().querySelector('[data-rs].on')?.dataset.rs === 'tu_tim' && cA().querySelector('.cv-helper').value === String(hp.employee_id) && !cA().querySelector('.cv-x').checked && cA().querySelector('.x2p-rs').getClientRects().length > 0,
        '3. bấm Sửa lại → hiện thẻ ngay dưới tên: nút lý do, người làm thay, x2 điền sẵn như đã duyệt');
      ok(!!cA()?.querySelector('[data-reok]') && !cA()?.querySelector('[data-p1]') && !cA()?.querySelector('[data-one]'), '4. thẻ có nút Duyệt lại + Huỷ');
      // mở thẻ ca thứ hai cùng buổi: phần đang sửa dở ở ca A không mất
      if (cA()) { cA().querySelector('.cv-x').click(); cA().querySelector('[data-rs="nho_ql"]').click(); }
      if (idD) { $(`${P} [data-redo="${idD}"]`)?.click(); await wait(`${P} .x2p-ca[data-id="${idD}"]`, 40); await sleep(300);
        ok(!!$(`${P} .x2p-ca[data-id="${idD}"]`) && cA()?.querySelector('.cv-x').checked && cA()?.querySelector('[data-rs].on')?.dataset.rs === 'nho_ql', '5. mở thẻ ca khác: chỗ đang sửa dở không mất');
        $(`${P} .x2p-ca[data-id="${idD}"] [data-undo]`)?.click(); await sleep(500);
        ok(!$(`${P} .x2p-ca[data-id="${idD}"]`) && !!cA() && !!$(`${P} [data-redo="${idD}"]`), '6. Huỷ → đóng thẻ, không gửi gì'); }
      const n0 = window.__LOG.filter((x) => x[1] === 'app_cv_approve').length;
      cA()?.querySelector('[data-reok]')?.click(); await sleep(1800);
      const call = window.__LOG.filter((x) => x[1] === 'app_cv_approve').slice(n0), C = await rpc('app_cv_get', { p_id: idA });
      ok(call.length === 1 && call[0][2].p_id === idA && C.state === 'da_duyet' && C.rows[0].x2 && C.rows[0].reason === 'nho_ql' && DATA.shift_reports.find((r) => r.id === idA).recon_status === 'hoan_thanh',
        `7. Duyệt lại → gửi 1 lần, lý do + x2 mới, ca vẫn Đã duyệt + Hoàn thành đối soát (gửi ${call.length})`);
      const bg = (el) => (el ? getComputedStyle(el).backgroundColor : 'không có');
      ok($(`${P} #x2p-g`)?.value === g && !cA() && bg(colOf(oA.branch_id)?.querySelector(`.x2p-pp[data-emp="${hp.employee_id}"]`)) === 'rgb(22, 101, 52)' && !!btn(),
        `8. vẫn đứng ở buổi đó, người làm thay chuyển xanh đậm (${bg(colOf(oA.branch_id)?.querySelector(`.x2p-pp[data-emp="${hp.employee_id}"]`))}), sửa lại được tiếp`);
      // 12–14 (anh Tiến: "đây t muốn chọn … đổi ca"): trong hộp Sửa của người NGHỈ có lựa chọn Đổi ca
      const dlgOf = async (id, eid) => { $(`${P} [data-st="${id}:${eid}"]`)?.click(); await wait('dialog[open] form', 40); await sleep(200); return $('dialog[open] form'); };
      const abA = C0.people.find((p) => p.kind === 'nghi').employee_id;
      let f = await dlgOf(idA, abA); const vis = (x) => !!f?.querySelector(x) && f.querySelector(x).getClientRects().length > 0;
      ok(!!f && !vis('[name=in]') && !vis('[name=out]') && vis('[name=absent]'), '12. hộp Sửa người nghỉ: KHÔNG hiện ô giờ đến / về');
      ok(!!f && [...f.worked.options].some((o) => o.value === 'dc'), '13. hộp Sửa người nghỉ có lựa chọn Đổi ca');
      const nA = window.__LOG.filter((x) => x[1] === 'app_cv_approve').length, nD = window.__LOG.filter((x) => x[1] === 'app_ca_recon_direct').length;
      if (f && [...f.worked.options].some((o) => o.value === 'dc')) { f.worked.value = 'dc'; f.worked.dispatchEvent(new Event('change', { bubbles: true }));
        ok(!vis('[name=in]') && !vis('[name=absent]') && !vis('[name=reason]') && !vis('[name=note]'), '13b. chọn Đổi ca → không phải nhập gì thêm');
        f.querySelector('[type=submit]').click(); await sleep(1800); }
      { const C2 = await rpc('app_cv_get', { p_id: idA }), x = C2.rows.find((y) => y.absent_id === abA) || {};
        ok(window.__LOG.filter((y) => y[1] === 'app_cv_approve').length === nA + 1 && window.__LOG.filter((y) => y[1] === 'app_ca_recon_direct').length === nD && x.reason === 'doi_ca' && !x.x2 && C2.state === 'da_duyet' && DATA.shift_reports.find((r) => r.id === idA).recon_status === 'hoan_thanh' && !$('dialog[open]') && $(`${P} #x2p-g`)?.value === g,
          `14. Lưu Đổi ca ở ca đã duyệt → duyệt lại 1 lần với lý do Đổi ca, không x2, ca vẫn Đã duyệt + Hoàn thành (${x.reason}, ${txt('#x2p-msg')})`); }
      // người ĐANG LÀM thì không có lựa chọn Đổi ca
      f = await dlgOf(idA, hp.employee_id); ok(!!f && ![...f.worked.options].some((o) => o.value === 'dc'), '15. người có làm: không có lựa chọn Đổi ca'); f?.querySelector('[data-x]').click(); await sleep(200);
      { const k = `${day}|${oB.shift}`; await pick(k); const abB = (await rpc('app_cv_get', { p_id: idB })).people.find((p) => p.kind === 'nghi').employee_id;
        f = await dlgOf(idB, abB); const n = window.__LOG.filter((x) => x[1] === 'app_cv_save_one').length;
        if (f && [...f.worked.options].some((o) => o.value === 'dc')) { f.worked.value = 'dc'; f.worked.dispatchEvent(new Event('change', { bubbles: true })); f.querySelector('[type=submit]').click(); await sleep(1800); }
        const C2 = await rpc('app_cv_get', { p_id: idB });
        ok(window.__LOG.filter((x) => x[1] === 'app_cv_save_one').length === n + 1 && C2.rows.some((x) => x.absent_id === abB && x.reason === 'doi_ca') && $(`${P} .x2p-ca[data-id="${idB}"] [data-dc]`)?.classList.contains('on'),
          `16. ca còn chờ: Đổi ca trong hộp chỉ lưu người đó, thẻ hiện Đổi ca đang chọn (${C2.state})`); }
      // duyệt ca chờ cuối cùng của buổi B rồi quay lại buổi B sửa được
      const gB = `${day}|${oB.shift}`; await pick(gB);
      const cB = () => $(`${P} .x2p-ca[data-id="${idB}"]`); cB()?.querySelector('[data-rs="tu_tim"]')?.click(); await sleep(200);
      cB()?.querySelector('[data-one="ok"]')?.click(); await sleep(1800);
      const n1 = (await rpc('app_cv_get', { p_id: idB })).state;
      if ($(`${P} #x2p-g`)?.value !== gB) await pick(gB);
      ok(n1 === 'da_duyet' && $(`${P} #x2p-g`)?.value === gB && !!$(`${P} [data-redo="${idB}"]`), `9. duyệt xong ca cuối của buổi → vẫn chọn lại được buổi đó và có nút Sửa lại (${n1})`);
      const dI = $(`${P} #x2p-d`); if (dI) { const y = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10); dI.value = y; dI.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900);
        ok($(`${P} #x2p-g`)?.value.startsWith(y + '|') && [...$(`${P} #x2p-g`).options].filter((o) => o.value.startsWith(y + '|')).length >= 3, `10. ô ngày: xem được ngày bất kỳ, đủ 3 ca (${$(`${P} #x2p-g`)?.value})`); } else ok(false, '10. thiếu ô ngày');
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `11. không tràn ngang (${W()})`);
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'sửa lại ca đã duyệt', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
