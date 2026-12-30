// Tệp 368 (anh Tiến 30/12: "Sửa luôn"): ca FULL TIME — Duyệt lại phần nào thì phần kia theo; ca còn lệch hiện đỏ ngay trên trang Duyệt theo buổi.
// role=chu / qlt: dựng phiếu Chiều + Tối cùng cơ sở, cùng ngày. E (FULL TIME CA TỐI) nghỉ cả hai phần; F về sớm: phiếu Chiều ghi 15:00–23:00, phiếu Tối ghi 15:00–20:15.
//   → duyệt hai phiếu (E Bỏ ca), rồi làm cho phần Tối thành Nhờ QL tìm (như dữ liệu cũ hai lý do)
//   → trang Duyệt theo buổi: khung đỏ "Ca FULL TIME còn lệch" có E (Hai phần khác lý do) và F (Hai phiếu ghi giờ khác nhau, web tính 8 giờ, dư 2,75 giờ)
//   → bấm "Mở Ca Chiều" của E: dưới tên E có dòng đỏ, đầu cột ghi FULL TIME lệch → Sửa lại → Duyệt lại (không đổi gì) → phần Tối theo Bỏ ca,
//     không phạt thêm, E hết khỏi khung đỏ; F vẫn còn; không tràn ngang
// role=ql: không thấy danh sách (máy chủ trả rỗng)
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const tx = (el) => (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const W = () => `rộng ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`;
  const role = new URLSearchParams(location.search).get('role');
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    const { rpc, sb } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ov = await rpc('app_ca_overview', { p_date: day }), emps = await rpc('app_ca_employees');
    const B = [...new Set(ov.map((o) => o.branch_id))].find((b) => ov.some((o) => o.branch_id === b && o.shift === 'Chiều') && ov.some((o) => o.branch_id === b && o.shift === 'Tối'));
    const lay = async () => (await sb.from('shift_covers').select('*')).data || [];
    const coverOf = (L, id, e) => L.filter((c) => c.report_id === id && c.absent_id === e);
    const [E, F] = emps.slice(-2).map((e) => e.id);
    await sb.from('ft_lich').insert([{ e: E, d: day, b: B, ft: 'FULL TIME CA TỐI' }, { e: F, d: day, b: B, ft: 'FULL TIME CA TỐI' }]);
    const mk = async (sh, t0, t1, extra) => {
      const id = await rpc('app_ca_open', { p_branch: B, p_date: day, p_shift: sh });
      for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
      const R = await rpc('app_ca_get', { p_id: id });
      const staff = (R.staff || []).filter((s) => ![E, F].includes(s.employee_id)).map((s) => ({ ...s, worked: true, absent_reason: null, time_in: t0, time_out: t1 }));
      if (!staff.length) { const w = emps.find((e) => ![E, F].includes(e.id)); staff.push({ employee_id: w.id, source: 'lich', worked: true, time_in: t0, time_out: t1 }); }
      staff.push(...extra);
      await rpc('app_ca_save', { p_id: id, p: { rev_start: R.rev_start || `${day} ${t0}`, rev_end: `${day} ${t1}`, reported_transfer: 3000000, total_revenue: 5000000, pos_cash: 2000000, pos_transfer: 3000000,
        cash_counted: 3000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: 0, cups: 50, moves: [], goods: [], handover: [], debts: [], staff } });
      await rpc('app_ca_photo_add', { p_id: id, p_path: 'r/x.jpg', p_kind: 'ipos' });
      for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
      return id;
    };
    const nghi = (e) => ({ employee_id: e, source: 'lich', worked: false, absent_reason: 'Ốm' });
    let C = null, T = null, e0 = '';
    try {
      C = await mk('Chiều', '12:30', '17:30', [nghi(E), { employee_id: F, source: 'lich', worked: true, time_in: '15:00', time_out: '23:00' }]);
      T = await mk('Tối', '17:30', '23:00', [nghi(E), { employee_id: F, source: 'lich', worked: true, time_in: '15:00', time_out: '20:15' }]);
    } catch (e) { e0 = e.message; }
    const st = C && T ? (await Promise.all([C, T].map((id) => rpc('app_ca_get', { p_id: id })))).map((x) => x.status) : [];
    ok(!!B && st.join() === 'hoan_thanh,hoan_thanh', `Dựng phiếu Chiều + Tối cùng cơ sở (${st.join(', ') || e0})`);
    if (role === 'chu' || role === 'qlt') {
      // 1. duyệt hai phiếu (E Bỏ ca) rồi làm phần Tối thành Nhờ QL tìm như dữ liệu cũ
      await rpc('app_cv_approve', { p_id: C, p_items: [{ absent_id: E, reason: 'bo_ca' }], p_note: '' });
      await rpc('app_cv_approve', { p_id: T, p_items: [{ absent_id: E, reason: 'bo_ca' }], p_note: '' });
      let L = await lay(); const tId = coverOf(L, T, E)[0]?.id;
      await sb.from('shift_covers').update({ reason: 'nho_ql', deduct_hours: 5.5, fine: 0 }).eq('id', tId);
      L = await lay();
      ok(coverOf(L, C, E)[0]?.reason === 'bo_ca' && coverOf(L, T, E)[0]?.reason === 'nho_ql', `Dữ liệu cũ hai lý do: Chiều ${coverOf(L, C, E).map((c) => `${c.reason}/${c.fine}`)} · Tối ${coverOf(L, T, E).map((c) => `${c.reason}/${c.deduct_hours}`)}`);
      // 2. trang Duyệt theo buổi: khung đỏ đầu trang
      const moTrang = async (hash) => { location.hash = '#/__tam'; await sleep(200); location.hash = hash; await wait('#db-x2 .x2p-board, #db-x2 .card', 250); await wait('#db-ft details', 60); await sleep(700); };
      await moTrang('#/quan-ly/duyet-buoi');
      const dong = (e) => $(`#db-ft li[data-ftl="${day}|${e}"]`);
      { const bx = $('#db-ft details.ft-lech'), dE = dong(E), dF = dong(F);
        ok(!!bx && bx.open && /Ca FULL TIME còn lệch \(2\)/i.test(tx(bx.querySelector('summary'))), `Khung đỏ đầu trang: "${tx(bx?.querySelector('summary'))}" · ${W()}`);
        ok(!!dE && /Hai phần khác lý do/.test(tx(dE)) && /Chiều: nghỉ — Bỏ ca, phạt 200\.000đ · Tối: nghỉ — Nhờ QL tìm, trừ 5,5 giờ/.test(tx(dE)) && /Duyệt lại — phần kia tự theo/.test(tx(dE))
          && dE.querySelectorAll('[data-ftmo]').length === 2, `Dòng của E: "${tx(dE).slice(0, 240)}"`);
        ok(!!dF && /Hai phiếu ghi giờ khác nhau/.test(tx(dF)) && /Chiều: làm 15:00–23:00 · Tối: làm 15:00–20:15/.test(tx(dF)) && /web đang tính 8 giờ \(dư 2,75 giờ/.test(tx(dF)),
          `Dòng của F (về sớm): "${tx(dF).slice(0, 240)}"`);
        ok(document.documentElement.scrollWidth <= innerWidth + 1, `Khung đỏ không tràn ngang · ${W()}`); }
      // 3. Mở Ca Chiều của E: dòng đỏ dưới tên, đầu cột ghi FULL TIME lệch; Sửa lại → Duyệt lại không đổi gì → phần Tối theo
      dong(E)?.querySelector(`[data-ftmo="${day}|Chiều"]`)?.click();
      await wait(() => location.hash.includes('ca=') && $('#db-x2 .x2p-board'), 250); await sleep(1200);
      { const chip = $(`#db-x2 .x2p-ftl[data-ftl="${E}"]`), col = chip?.closest('.x2p-col');
        ok(!!chip && /Ca FULL TIME lệch: Hai phần khác lý do/.test(tx(chip)) && /FULL TIME lệch/i.test(tx(col?.querySelector('h3 .pill'))),
          `Buổi Chiều: dưới tên E dòng đỏ "${tx(chip).slice(0, 120)}", đầu cột "${tx(col?.querySelector('h3 .pill'))}" · ${W()}`); }
      $(`#db-x2 [data-redo="${C}"]`)?.click(); await wait(() => $(`#db-x2 [data-reok="${C}"]`), 80); await sleep(400);
      const reok = $(`#db-x2 [data-reok="${C}"]`);
      ok(!!reok && !reok.disabled, `Sửa lại phiếu Chiều: nút Duyệt lại ${reok ? (reok.disabled ? 'khoá' : 'mở') : 'không thấy'}`);
      reok?.click(); await sleep(2200); await wait('#db-x2 .x2p-board', 100); await sleep(800);
      L = await lay(); const cE = coverOf(L, C, E), tE = coverOf(L, T, E);
      ok(cE[0]?.reason === 'bo_ca' && Number(cE[0]?.fine) === 200000 && tE[0]?.reason === 'bo_ca' && Number(tE[0]?.fine) === 0 && Number(tE[0]?.deduct_hours) === 0,
        `Duyệt lại phần Chiều (không đổi gì) → phần Tối theo Bỏ ca, không phạt thêm, hết trừ (Chiều ${cE.map((c) => `${c.reason}/${c.fine}`)} · Tối ${tE.map((c) => `${c.reason}/${c.fine}/${c.deduct_hours}`)})`);
      await wait(() => !dong(E) && dong(F), 60);
      ok(!dong(E) && !!dong(F) && /Ca FULL TIME còn lệch \(1\)/i.test(tx($('#db-ft summary'))), `Sau Duyệt lại: E hết khỏi khung đỏ, F còn — "${tx($('#db-ft summary'))}"`);
      ok(!$(`#db-x2 .x2p-ftl[data-ftl="${E}"]`), 'Dưới tên E hết dòng đỏ');
      // 4. Mở Ca Tối của F: dòng đỏ dưới tên F (người có làm cũng hiện riêng, không gộp vào dòng xanh)
      dong(F)?.querySelector(`[data-ftmo="${day}|Tối"]`)?.click();
      await wait(() => location.hash.includes(encodeURIComponent('|Tối')) || location.hash.includes('|Tối'), 100); await wait(() => $(`#db-x2 .x2p-ftl[data-ftl="${F}"]`), 150); await sleep(600);
      { const chip = $(`#db-x2 .x2p-ftl[data-ftl="${F}"]`);
        ok(!!chip && /Hai phiếu ghi giờ khác nhau/.test(tx(chip)) && /web đang tính 8 giờ/.test(tx(chip)), `Buổi Tối: dưới tên F dòng đỏ "${tx(chip).slice(0, 160)}" · ${W()}`); }
      ok(document.documentElement.scrollWidth <= innerWidth + 1, `Không tràn ngang · ${W()}`);
    } else {
      let L = null, eS = ''; try { L = await rpc('app_ft_lech', { p_from: day, p_to: day }); } catch (e) { eS = e.message; }
      ok((Array.isArray(L) && !L.length) || !!eS, `${role}: không thấy danh sách ca FULL TIME lệch (${eS || JSON.stringify(L)})`);
    }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'ca FULL TIME — duyệt lại thì phần kia theo, ca lệch hiện đỏ (tệp 368)', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
