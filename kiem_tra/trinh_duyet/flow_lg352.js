// Tệp 352 (rà soát lương 23/12/2026): số "nghỉ" ở Bảng công và cột Nghỉ / Còn chờ ở Duyệt theo buổi › Theo người đọc cùng một nguồn.
// role=chu | qlt: Bảng công ghi "nghỉ N (M chưa duyệt)"; Theo người: lượt nghỉ chưa phân loại vào cột Còn chờ, bấm tên thấy dòng "chưa phân loại".
// Máy chủ giả chưa có hai ô mới (absent_cho, nghi_chua_pl) → bài tự gắn qua window.__TRUAM (máy chủ giả trộn vào từng dòng Bảng công).
export default async ({ sleep, out }) => {
  const q1 = (s, r = document) => r.querySelector(s); const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => ((typeof e === 'string' ? q1(e) : e)?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? q1(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `${m}: không tràn ngang (${document.documentElement.clientWidth}/${document.documentElement.scrollWidth})`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(sel, 300); await sleep(700); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js'); const { str } = await import('../js/ui.js');
    const thang = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7), quan = DATA.branches[0];
    // một phiếu ca đã gửi của tháng này: E1 trong lịch có làm, E2 trong lịch nghỉ (chưa ai phân loại)
    const [E1, E2] = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12);
    DATA.shift_reports.push({ id: 98852, branch_id: quan.id, work_date: thang + '-02', shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: thang });
    DATA.shift_report_staff.push({ id: 988521, report_id: 98852, employee_id: E1.id, source: 'lich', worked: 1, time_in: '06:45', time_out: '12:30', cash_paid: null },
      { id: 988522, report_id: 98852, employee_id: E2.id, source: 'lich', worked: 0, time_in: null, time_out: null, absent_reason: 'ốm', cash_paid: null });
    const khac = DATA.branches.find((b) => b.id !== quan.id);   // quán thứ hai cũng có một ca trong tháng (để có nút lọc quán đó)
    if (khac) { DATA.shift_reports.push({ id: 98853, branch_id: khac.id, work_date: thang + '-02', shift: 'Chiều', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: thang });
      DATA.shift_report_staff.push({ id: 988531, report_id: 98853, employee_id: E1.id, source: 'lich', worked: 1, time_in: '12:30', time_out: '17:30', cash_paid: null }); }
    window.__TRUAM = {};
    const B0 = await rpc('app_bang_cong', { p_month: thang }), r0 = B0.rows.find((x) => x.employee_id === E2.id);
    ok(r0 && Number(r0.absent) >= 1, `1. dựng xong: người nghỉ có trong Bảng công (nghỉ ${r0?.absent})`);
    const tenQuan = quan.display_code || quan.code;
    const moBang = async () => { const { renderBangCong } = await import('../js/bang_cong.js'); const v = await renderBangCong({ thang, the: 'tong' }, ''); const box = q1('#root main') || q1('main') || q1('#root'); box.innerHTML = str(v.html); await sleep(300); return box; };
    const oNghi = (box, e) => qa('[data-nghi]', box).find((x) => x.closest('tr')?.textContent.includes(e.code));
    // --- máy chủ CŨ (chưa có ô mới): chữ như trước, không vỡ
    { const box = await moBang(), o = oNghi(box, E2);
      ok(o && txt(o) === `· nghỉ ${r0.absent}` && !/undefined|NaN/.test(txt(box)), `2. máy chủ chưa có ô mới: Bảng công như cũ (${txt(o)})`); }
    // --- máy chủ MỚI: có absent_cho + nghi_chua_pl
    window.__TRUAM = { [E2.id]: { absent_cho: 1, nghi_chua_pl: [{ report_id: 98852, date: thang + '-02', shift: 'Sáng', branch: tenQuan }] } };
    { const box = await moBang(), o = oNghi(box, E2);
      ok(o && txt(o) === `· nghỉ ${r0.absent} (1 chưa duyệt)`, `3. Bảng công ghi rõ lượt chưa duyệt (${txt(o)})`); tran('3b. Bảng công');
      ok(!oNghi(box, E1), '4. người không nghỉ: không có chữ nghỉ'); }
    // --- Duyệt theo buổi › Theo người
    await go(`#/quan-ly/duyet-buoi?xem=tong&kieu=nguoi&thang=${thang}`, '#dbt-nguoi');
    { const tr = q1(`#dbt-nguoi tr[data-emp="${E2.id}"]`), o = tr ? [...tr.children].map(txt) : [];
      ok(tr && o[1] === '–' && o[10] === '1', `5. Theo người: lượt nghỉ chưa phân loại nằm ở cột Còn chờ, không tính vào Nghỉ (${o.join(' | ')})`);
      ok(/Cột Nghỉ \+ phần nghỉ còn chờ = số "nghỉ" ở Bảng công/.test(txt('#dbt-nguoi')), '6. có dòng giải thích hai số khớp nhau'); tran('6b. Theo người');
      const nghi = Number(o[1] === '–' ? 0 : o[1]); ok(nghi + 1 === Number(r0.absent), `7. Nghỉ (${nghi}) + còn chờ (1) = nghỉ ở Bảng công (${r0.absent})`);
      tr?.querySelector('[data-nv]').click(); await wait('#dbt-nv', 150); await sleep(300);
      ok(/nghỉ, chưa phân loại/.test(txt('#dbt-nv')) && /còn chờ/.test(txt('#dbt-nv')) && !/undefined/.test(txt('#dbt-nv')), `8. bấm tên: thấy dòng "nghỉ, chưa phân loại · còn chờ" (${txt('#dbt-nv .dbt-row')})`); tran('8b. một người');
      const d = q1('#dbt-nv .dbt-row [data-d]'); ok(d && d.dataset.d === thang + '-02', '9. dòng có nút mở đúng ngày'); }
    // lọc cơ sở khác: lượt chưa phân loại của quán này không hiện
    if (khac) { await go(`#/quan-ly/duyet-buoi?xem=tong&kieu=nguoi&thang=${thang}&cs=${khac.id}`, '#dbt-nguoi');
      ok(location.hash.includes(`cs=${khac.id}`) && q1(`[data-cs="${khac.id}"][aria-pressed="true"]`) && !q1(`#dbt-nguoi tr[data-emp="${E2.id}"]`), `10. lọc quán khác: không tính lượt chưa phân loại của quán này (${txt(`#dbt-nguoi tr[data-emp="${E2.id}"]`)})`);
      await go(`#/quan-ly/duyet-buoi?xem=tong&kieu=nguoi&thang=${thang}&cs=${quan.id}`, '#dbt-nguoi');
      ok(q1(`[data-cs="${quan.id}"][aria-pressed="true"]`) && [...(q1(`#dbt-nguoi tr[data-emp="${E2.id}"]`)?.children || [])].map(txt)[10] === '1', '11. lọc đúng quán: có lượt chưa phân loại ở cột Còn chờ'); } else ok(true, '10. (một quán)');
    window.__TRUAM = {};
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  out.push({ route: 'ca nghỉ một nguồn (tệp 352)', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
