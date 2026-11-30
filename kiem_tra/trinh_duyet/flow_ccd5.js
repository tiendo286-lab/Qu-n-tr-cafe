// Bài thử 01/12 (anh Tiến: "làm nốt" — ý 6): số ở ô Nghỉ & làm thay, tổng và chấm số ở menu đi theo bảng theo ca khi ca THÊM vào bảng
// (sửa nhân sự làm một ca đã duyệt quay lại chờ duyệt) chứ không chỉ khi bớt. Chỉ kiểm con số hiển thị.
// Chạy: index.html?auto=1&cd=1&confirm=1&role=chu&script=flow_ccd5  (và role=qlt — có lúc tổng bằng 0)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const role = new URLSearchParams(location.search).get('role') || 'chu', H = '#/quan-ly/cho-duyet';
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    const { rpc } = await import('../js/sb.js');
    const { DATA } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ovs = await rpc('app_ca_overview', { p_date: day }), emps = await rpc('app_ca_employees');
    const mkCa = async (o) => {   // phiếu đã gửi: người đầu lịch nghỉ + 1 người hỗ trợ
      const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
      for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
      const R = await rpc('app_ca_get', { p_id: id });
      const staff = (R.staff || []).map((s, i) => ({ ...s, worked: i !== 0, absent_reason: i === 0 ? 'Ốm' : null, time_in: '06:45', time_out: '12:39' }));
      if (!staff.some((s) => s.source === 'lich' && !s.worked)) { const n = emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: n.id, source: 'lich', worked: false, absent_reason: 'Ốm' }); }
      const h = emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: h.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' });
      await rpc('app_ca_save', { p_id: id, p: { rev_start: R.rev_start || day + ' 06:45', rev_end: (R.rev_start || '') > day + ' 12:00' ? day + ' 23:30' : day + ' 12:39', reported_transfer: 3000000, total_revenue: 5000000, pos_cash: 2000000, pos_transfer: 3000000,
        cash_counted: 3000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: 0, cups: 50, moves: [], goods: [], handover: [], debts: [], staff } });
      await rpc('app_ca_photo_add', { p_id: id, p_path: 'r/x.jpg', p_kind: 'ipos' });
      for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
      return id;
    };
    window.__CD.nghiThat = true;   // ô Nghỉ & làm thay của máy chủ giả = số ca chờ thật
    const oA = ovs[0], oB = ovs.find((o) => o.shift === oA.shift && o.branch_id !== oA.branch_id);
    const idA = await mkCa(oA), idB = await mkCa(oB);
    { const C = await rpc('app_cv_get', { p_id: idA }), ab = C.people.find((p) => p.kind === 'nghi'), hp = C.people.find((p) => p.kind === 'ho_tro');
      await rpc('app_cv_approve', { p_id: idA, p_items: [{ absent_id: ab.employee_id, reason: 'nho_ql', helper_id: hp.employee_id, hours: hp.hours, x2: true }], p_note: '' }); }
    DATA.shift_reports.find((r) => r.id === idA).recon_status = 'hoan_thanh';
    const tile = () => Number(txt($('[data-tile="nghi"] b'))), tong = () => Number(txt($('#cd-total'))), nhan = () => txt($('#cd-nghi-n'));
    const cham = () => all(`a[href="${H}"]`).map((a) => $('.badge, .tb-n', a)), hien = (b) => !!b && getComputedStyle(b).display !== 'none';
    const chamNoi = () => cham().map((b) => (hien(b) ? txt(b) : '–')).join(' | ');
    const khop = async (n, m) => { const sv = (await rpc('app_duyet_cho')).counts, t = Object.values(sv).reduce((x, y) => x + y, 0), cs = cham();
      ok(sv.nghi === n && tile() === n && nhan() === `${n} chờ` && tong() === t && cs.length >= 2 && cs.every((b) => (t ? hien(b) && txt(b) === String(t) : !hien(b))),
        `${m}: máy chủ ${sv.nghi}, ô ${tile()}, nhãn "${nhan()}", tổng ${tong()}/${t}, chấm ${chamNoi()}`); };
    const mo = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = H; await wait('#cd-x2 #x2p-list', 200); await sleep(700);
      const g = `${day}|${oA.shift}`, d = $('#cd-x2 #x2p-d'), sel = $('#cd-x2 #x2p-g');
      if (sel && sel.value !== g) { if ([...sel.options].some((o) => o.value === g)) { sel.value = g; sel.dispatchEvent(new Event('change', { bubbles: true })); } else if (d) { d.value = day; d.dispatchEvent(new Event('change', { bubbles: true })); } await sleep(900); } };
    const card = (id) => $(`#cd-x2 .x2p-ca[data-id="${id}"]`), K = () => $('#cd-x2 .dbs'), col = () => $(`#cd-x2 .x2p-col[data-col="${oA.branch_id}"]`);
    const gan = (k, v) => { const x = K().querySelector(`[data-k="${k}"]`); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); };
    const duyet = async (id) => { const c = card(id); all('.cv-a', c).forEach((a) => { if (!$('.cv-reason', a).value) $('.x2p-rs [data-rs="nho_ql"]', a)?.click(); }); await sleep(300); $('[data-one]', card(id)).click(); await wait(() => !card(id), 40); await sleep(500); };
    const them = async () => { $('[data-stadd]', col()).click(); await wait(() => K(), 60); await sleep(250); const p = K().querySelector('[name=emp]'), o = [...p.options].find((x) => x.value && !x.disabled); p.value = o.value; p.dispatchEvent(new Event('change', { bubbles: true }));
      gan('i', '07:00'); gan('o', '11:00'); gan('why', 'thêm người thử'); K().querySelector('[data-luu=""]').click(); await wait(() => card(idA), 60); await sleep(700); };

    await mo(); await khop(1, '1. mở trang: một ca chờ');
    await them(); ok(!!card(idA), '2a. thêm người vào ca đã duyệt → ca hiện lại trong bảng'); await khop(2, '2b. ca quay lại chờ duyệt → số TĂNG');
    await duyet(idB); await khop(1, '3. duyệt một ca → số giảm');
    await duyet(idA); await khop(0, '4. duyệt nốt → về 0');
    await mo(); await khop(0, '5. mở lại trang lúc không còn ca chờ');
    if (role === 'qlt') ok(tong() === 0 && cham().every((b) => !hien(b)), `5b. Quản lý tổng hết việc: menu không có chấm (${chamNoi()})`);
    await them(); await khop(1, '6. đang 0 mà có ca quay lại chờ duyệt → số và chấm ở menu hiện lên');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `7. không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  } catch (e) { (window.__ERR = window.__ERR || []).push('flow_ccd5 dừng giữa chừng: ' + (e?.message || e)); bad.push('dừng giữa chừng: ' + (e?.stack || e)); }
  out.push({ ccd5: { ok: good, fail: bad } });
};
