// Tệp 366 (anh Tiến 30/12: "Một ca, tính một lần"): ca FULL TIME nằm trên hai phiếu (Chiều + Tối) → Duyệt theo buổi coi như một ca.
// role=chu / qlt: dựng phiếu Chiều + Tối cùng cơ sở, cùng ngày. E (FULL TIME CA TỐI) nghỉ cả hai phần; F: phiếu Chiều ghi "có làm 15:00–23:00", phiếu Tối ghi "nghỉ".
//   → buổi Chiều: E có dòng FULL TIME nêu phần Tối; chọn Bỏ ca + Duyệt ca này → phần Tối tự ghi Bỏ ca, phạt 200.000đ đúng một lần
//   → buổi Tối: E tự chọn sẵn Bỏ ca, "Khi duyệt ca này" ghi phạt đã tính ở phần Chiều; F báo đỏ, nút Duyệt khoá, máy chủ cũng chặn;
//     sửa giờ F ở phiếu Chiều thành 15:00–17:30 (về sớm thật) → hết đỏ, duyệt được; tổng phạt của E vẫn 200.000đ
// role=ql: Duyệt theo buổi chỉ Chủ / Quản lý tổng — quản lý cơ sở không duyệt được ca FULL TIME bằng máy chủ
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
      T = await mk('Tối', '17:30', '23:00', [nghi(E), nghi(F)]);
    } catch (e) { e0 = e.message; }
    const st = C && T ? (await Promise.all([C, T].map((id) => rpc('app_ca_get', { p_id: id })))).map((x) => x.status) : [];
    ok(!!B && st.join() === 'hoan_thanh,hoan_thanh', `Dựng phiếu Chiều + Tối cùng cơ sở (${st.join(', ') || e0})`);
    if (role === 'chu' || role === 'qlt') {
      const g = await rpc('app_cv_get', { p_id: C }), fE = (g.ft || []).find((f) => f.employee_id === E);
      ok(!!fE && fE.ft === 'FULL TIME CA TỐI' && fE.parts.length === 1 && fE.parts[0].report_id === T && fE.parts[0].lam === false && !fE.loi && Number(g.gio_lich?.[E]) === 2.5,
        `Máy chủ: E là ca FULL TIME, phần kia = phiếu Tối, giờ lịch phần Chiều ${g.gio_lich?.[E]} giờ`);
      const mo = async (sh) => { location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${day}|${sh}`)}`; await wait('#db-x2 .x2p-board', 250); await sleep(900); };
      const ca = (id) => $(`#db-x2 .x2p-ca[data-id="${id}"]`), box = (id, e) => ca(id)?.querySelector(`.cv-a[data-absent="${e}"]`);
      // 1. buổi Chiều: E nghỉ — dòng FULL TIME nêu phần Tối, chọn Bỏ ca, Duyệt ca này
      await mo('Chiều');
      { const b = box(C, E), f = b?.querySelector('.x2p-ft');
        ok(!!f && !f.classList.contains('bad') && /FULL TIME CA TỐI/.test(tx(f)) && /phần Tối: nghỉ, chưa chọn lý do/.test(tx(f)) && /áp luôn cho phần Tối/.test(tx(f)), `Buổi Chiều: dưới tên E có dòng ca FULL TIME — "${tx(f).slice(0, 160)}" · ${W()}`);
        b.querySelector('[data-rs="bo_ca"]').click(); await sleep(300);
        const kq = tx(ca(C).querySelector('.x2p-kq'));
        ok(/một lần cho cả ca FULL TIME/.test(kq) && /phần Tối của ca FULL TIME tự đổi theo/.test(kq), `"Khi duyệt ca này" nói rõ phạt một lần + phần Tối tự theo — "${kq.slice(0, 220)}"`);
        ca(C).querySelector('[data-one]').click(); await sleep(1800); }
      let L = await lay(), cE = coverOf(L, C, E), tE = coverOf(L, T, E);
      ok((await rpc('app_cv_get', { p_id: C })).state === 'da_duyet' && cE.length === 1 && cE[0].reason === 'bo_ca' && Number(cE[0].fine) === 200000,
        `Duyệt phiếu Chiều: E Bỏ ca, phạt ${cE.map((c) => c.fine).join('/')}`);
      ok(tE.length === 1 && tE[0].reason === 'bo_ca' && Number(tE[0].fine) === 0 && /phần kia của ca FULL TIME/.test(tE[0].note || ''), `Phiếu Tối tự ghi E Bỏ ca, không phạt thêm (phạt ${tE.map((c) => c.fine).join('/')}, ghi chú "${tE[0]?.note || ''}")`);
      // 2. buổi Tối: E chọn sẵn Bỏ ca, phạt đã tính ở phần Chiều; F hai phiếu ghi lệch → đỏ, khoá duyệt
      await mo('Tối');
      { const b = box(T, E), f = b?.querySelector('.x2p-ft'), kq = tx(ca(T)?.querySelector('.x2p-kq'));
        ok(!!b?.querySelector('[data-rs="bo_ca"].on') && b.querySelector('.cv-reason').value === 'bo_ca' && /phần Chiều: nghỉ — Bỏ ca, phạt 200\.000đ \(đã duyệt\)/i.test(tx(f)),
          `Buổi Tối: E chọn sẵn Bỏ ca theo phần Chiều — "${tx(f).slice(0, 160)}"`);
        ok(/phạt 200\.000đ đã tính ở phần Chiều, không phạt thêm/.test(kq), `"Khi duyệt ca này" ở phiếu Tối: phạt đã tính ở phần Chiều — "${kq.slice(0, 200)}"`);
        const fF = box(T, F)?.querySelector('.x2p-ft.bad'), btn = ca(T)?.querySelector('[data-one]'), chan = ca(T)?.querySelector('.x2p-chan.ft');
        ok(!!fF && /phiếu Ca Chiều ghi có làm 15:00–23:00, phiếu Ca Tối ghi nghỉ/.test(tx(fF)) && !!btn?.disabled && !!chan, `F hai phiếu ghi lệch: báo đỏ "${tx(fF).slice(0, 150)}", nút Duyệt khoá · ${W()}`);
        let eS = ''; try { await rpc('app_cv_approve', { p_id: T, p_items: [{ absent_id: E, reason: 'bo_ca' }, { absent_id: F, reason: 'bo_ca' }], p_note: '' }); } catch (e) { eS = e.message; }
        ok(/Ca FULL TIME của .*phiếu Ca Chiều ghi có làm/.test(eS) && (await rpc('app_cv_get', { p_id: T })).state !== 'da_duyet', `Máy chủ cũng chặn duyệt: "${eS.slice(0, 120)}"`); }
      // 3. sửa giờ F ở phiếu Chiều (về sớm thật 17:30) → hết đỏ, duyệt được
      await sb.from('shift_report_staff').update({ time_out: '17:30' }).eq('report_id', C).eq('employee_id', F);
      await mo('Tối');
      { const bF = box(T, F), f = bF?.querySelector('.x2p-ft'), btn = ca(T)?.querySelector('[data-one]');
        ok(!!f && !f.classList.contains('bad') && /phần Chiều: có làm 15:00–17:30/.test(tx(f)) && !btn?.disabled && !ca(T)?.querySelector('.x2p-chan.ft'), `Sửa giờ F ở phiếu Chiều → hết đỏ: "${tx(f).slice(0, 120)}"`);
        bF.querySelector('[data-rs="bo_ca"]').click(); await sleep(300); ca(T).querySelector('[data-one]').click(); await sleep(1800); }
      L = await lay(); const phatE = [C, T].flatMap((id) => coverOf(L, id, E)).reduce((t, c) => t + Number(c.fine || 0), 0), fT = coverOf(L, T, F), stT = (await rpc('app_cv_get', { p_id: T })).state;
      ok(stT === 'da_duyet' && phatE === 200000 && fT.length === 1 && Number(fT[0].fine) === 200000 && !coverOf(L, C, F).length,
        `Duyệt phiếu Tối (${stT}${ca(T)?.querySelector('.x2p-err')?.textContent ? ' · ' + tx(ca(T).querySelector('.x2p-err')) : ''}): E cả ca FULL TIME bị phạt ${phatE.toLocaleString('vi-VN')}đ (${[C, T].flatMap((id) => coverOf(L, id, E)).map((c) => `${c.report_id === C ? 'Chiều' : 'Tối'} ${c.reason}/${c.fine}`).join(', ')}); F bỏ phần Tối phạt ${fT.map((c) => c.fine).join('/')} · F ở Chiều ${coverOf(L, C, F).length} dòng`);
      // 4. đổi lý do E ở phần Tối (đã duyệt) → phần Chiều tự theo, hết phạt
      const caX = ca, boxX = box;   // bảng của buổi: cột ca đã duyệt có nút "Sửa lại" → thẻ mở lại, nút "Duyệt lại"
      await mo('Tối'); $(`#db-x2 [data-redo="${T}"]`)?.click(); await wait(() => boxX(T, E), 80); await sleep(400);
      if (boxX(T, E)) { const b = boxX(T, E); b.querySelector('[data-rs="ma_chay"]').click(); await sleep(300); const bt = caX(T).querySelector(`[data-reok="${T}"]`); bt?.click(); await sleep(2000);
        L = await lay(); const c2 = coverOf(L, C, E), t2 = coverOf(L, T, E); if (t2[0]?.reason !== 'ma_chay') r.push(`(sau Duyệt lại: nút ${bt ? (bt.disabled ? 'khoá' : 'mở') : 'không thấy'} · ${tx(caX(T)?.querySelector('.x2p-err'))} · ${tx($('#x2p-msg'))} · ${tx(caX(T)?.querySelector('.x2p-thieu'))})`);
        ok(t2[0]?.reason === 'ma_chay' && c2[0]?.reason === 'ma_chay' && [...c2, ...t2].every((c) => Number(c.fine || 0) === 0), `Đổi lý do E ở phần Tối thành Đã báo nghỉ → phần Chiều tự theo, hết phạt (${[...c2, ...t2].map((c) => `${c.reason}/${c.fine}`).join(', ')})`); }
      else ok(false, `Ca Tối đã duyệt: bấm Sửa lại trên bảng không mở được khung lý do của E (nút Sửa lại: ${$(`#db-x2 [data-redo="${T}"]`) ? 'có' : 'không thấy'})`);
      ok(document.documentElement.scrollWidth <= innerWidth + 1, `Không tràn ngang · ${W()}`);
    } else {
      let eS = ''; try { await rpc('app_cv_approve', { p_id: T, p_items: [{ absent_id: E, reason: 'bo_ca' }], p_note: '' }); } catch (e) { eS = e.message; }
      ok(!!eS && (await rpc('app_cv_get', { p_id: T })).state !== 'da_duyet', `${role}: không duyệt được ca FULL TIME (${eS.slice(0, 100)})`);
    }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'ca FULL TIME — một ca, tính một lần (tệp 366)', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
