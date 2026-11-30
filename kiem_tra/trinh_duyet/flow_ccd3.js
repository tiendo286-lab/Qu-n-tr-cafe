// Bài thử 30/11 (anh Tiến: "quản lý tổng và chủ sửa được nhân viên ở tab này, toàn bộ nhân viên kể cả là đã đối soát"; máy chủ tệp 226):
// ca đã Hoàn thành đối soát → Sửa nhân sự ngay trong bảng (Sửa thẳng, ca vẫn Hoàn thành); thêm người → ca hiện lại để phân loại + duyệt.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_ccd3  (và role=qlt)  và  test/phone.html?...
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
    // A: ca đã duyệt nghỉ & làm thay rồi HOÀN THÀNH đối soát; B: ca chờ ở cùng buổi (để buổi hiện trong bảng)
    const oA = ovs[0], oB = ovs.find((o) => o.shift === oA.shift && o.branch_id !== oA.branch_id);
    const idA = await mkCa(oA, true), idB = oB ? await mkCa(oB, true) : null;
    { const C = await rpc('app_cv_get', { p_id: idA }); const ab = C.people.find((p) => p.kind === 'nghi'), hp = C.people.find((p) => p.kind === 'ho_tro');
      await rpc('app_cv_approve', { p_id: idA, p_items: [{ absent_id: ab.employee_id, reason: 'nho_ql', helper_id: hp.employee_id, hours: hp.hours, x2: true }], p_note: '' }); }
    DATA.shift_reports.find((r) => r.id === idA).recon_status = 'hoan_thanh';
    ok(!!idB && (await rpc('app_cv_get', { p_id: idA })).state === 'da_duyet', `Dựng: ca A đã duyệt + Hoàn thành đối soát, ca B chờ cùng buổi (${idB ? 'có' : 'không có'} B)`);
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/cho-duyet';
    await wait('#cd-x2 .x2p-board', 200); await sleep(500);
    const g = `${day}|${oA.shift}`, sel = $('#cd-x2 #x2p-g');
    if (sel && sel.value !== g) { sel.value = g; sel.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900); }
    const colA = () => $(`#cd-x2 .x2p-col[data-col="${oA.branch_id}"]`);
    await wait(() => colA()?.querySelector(`[data-st^="${idA}:"]`), 60);
    ok(!!colA() && !colA().querySelector('.x2p-ca') && /đã xử lý xong/i.test(colA().querySelector('h3 .pill')?.textContent || ''), `1. cột của ca đã đối soát: "${colA()?.querySelector('h3 .pill')?.textContent}"`);
    // 2. bấm Sửa ở một người của ca đã đối soát → mở khung Sửa ngay dưới tên (30/11: bảng mới thay hộp thoại)
    const K = () => $('#cd-x2 .dbs'), gan = (k, v) => { const x = K().querySelector(`[data-k="${k}"]`); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); };
    const stBtn = colA()?.querySelector(`.x2p-pp.v [data-st^="${idA}:"], .x2p-pp [data-st^="${idA}:"]`);
    stBtn?.click(); await wait(() => K(), 60); await sleep(200);
    ok(!!K() && /sửa thẳng/i.test(K().innerText) && !$('dialog[open]'), `2. Sửa người của ca đã đối soát → mở khung Sửa, ghi rõ "sửa thẳng" (${K() ? 'có khung' : txt('#x2p-msg') || 'không có khung'})`);
    if (K()) {
      if (K().querySelector('[data-k="o"]')) gan('o', '12:00'); else gan('abs', 'sửa thử'); gan('why', 'sửa giờ về thử'); const n0 = window.__LOG.filter((x) => x[1] === 'app_ca_recon_direct').length;
      K().querySelector('[data-luu=""]').click(); await sleep(1800);
      const c = window.__LOG.filter((x) => x[1] === 'app_ca_recon_direct').slice(n0);
      ok(c.length === 1 && c[0][2].p_id === idA && JSON.stringify(c[0][2].p_items) === '["nhan_su"]' && !K() && DATA.shift_reports.find((r) => r.id === idA).recon_status === 'hoan_thanh',
        `3. Lưu → gửi 1 lần Sửa thẳng mục Nhân sự, ca vẫn Hoàn thành (gửi ${c.length}, ${txt('#x2p-msg')})`);
    }
    // 4. Thêm người vào ca đã đối soát → phát sinh người làm thêm → ca hiện lại trong bảng để phân loại + duyệt
    colA()?.querySelector('[data-stadd]')?.click(); await wait(() => K(), 60); await sleep(250);
    if (K()) {
      const pick = K().querySelector('[name=emp]'), opt = pick && [...pick.options].find((o) => o.value && !o.disabled); if (opt) { pick.value = opt.value; pick.dispatchEvent(new Event('change', { bubbles: true })); }
      gan('i', '07:00'); gan('o', '11:00'); gan('why', 'thêm người thử'); K().querySelector('[data-luu=""]').click(); await sleep(2000);
    }
    await wait(() => $(`#cd-x2 .x2p-ca[data-id="${idA}"]`), 40);
    const cA = $(`#cd-x2 .x2p-ca[data-id="${idA}"]`);
    ok(!!cA && !!cA.querySelector('.cv-e, .cv-a') && /duyệt ca này/i.test(cA.querySelector('[data-one]')?.textContent || ''),
      `4. thêm người vào ca đã đối soát → ca hiện lại trong bảng, phân loại + Duyệt ca này được (${cA ? cA.querySelector('.x2p-t')?.innerText.replace(/\s+/g, ' ') : 'không thấy · ' + txt('#x2p-msg')})`);
    if (cA) {
      cA.querySelector('[data-one]').click(); await sleep(1800);
      const st = (await rpc('app_cv_get', { p_id: idA })).state;
      ok(st === 'da_duyet' && DATA.shift_reports.find((r) => r.id === idA).recon_status === 'hoan_thanh', `5. duyệt lại xong: ${st}, ca vẫn Hoàn thành đối soát${$(`#cd-x2 .x2p-ca[data-id="${idA}"] .x2p-err`)?.textContent ? ' · báo: ' + $(`#cd-x2 .x2p-ca[data-id="${idA}"] .x2p-err`).textContent : ''} · ${txt('#x2p-msg')}`);
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `6. không tràn ngang (${W()})`);
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'sửa nhân sự ca đã đối soát', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
