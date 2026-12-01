// Bài thử 30/11 (anh Tiến: "cho phân loại luôn trong bảng này"; máy chủ tệp 222): thẻ Yêu cầu duyệt hiện cả ca CHƯA phân loại,
// sửa được ngay tại cột, nút Duyệt ca này = phân loại + duyệt một lần. Trang Nghỉ & làm thay (thẻ Chờ duyệt) giữ nguyên.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_ccd2  và  test/phone.html?...
import { chon } from './chon_buoi.js';   // 30/11: chọn buổi bằng thanh chọn ngày
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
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
      var mkCa = mk, pickOv = []; for (const o of ov) if (!pickOv.some((x) => x.branch_id === o.branch_id)) pickOv.push(o);
    }
    // A: ca chưa phân loại (1 nghỉ + 1 hỗ trợ) — phải sửa / duyệt được ngay trong thẻ Yêu cầu duyệt
    const idA = await mkCa(pickOv[0], true);
    const idC = await mkCa(pickOv[1], true);   // C: ca chưa phân loại thứ hai — trang Nghỉ & làm thay thẻ Chờ duyệt KHÔNG được hiện (trang cũ giữ nguyên)
    const stA = (await rpc('app_cv_get', { p_id: idA })).state;
    ok(stA === 'chua_phan_loai', `Dựng ca A chưa phân loại (${stA})`);
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/cho-duyet';
    await wait('#cd-x2 .x2p-board', 200); await sleep(500);
    const g = `${day}|${pickOv[0].shift}`; await chon('#cd-x2', g, sleep);
    await wait(`#cd-x2 .x2p-ca[data-id="${idA}"]`, 100);
    const cA = $(`#cd-x2 .x2p-ca[data-id="${idA}"]`);
    const nhan = () => cA?.closest('.x2p-col')?.querySelector('h3 .pill')?.textContent || '';   // 01/12: nhãn của ca nằm ở đầu cột
    ok(!!cA && /chưa phân loại/i.test(nhan()), `1. thẻ Yêu cầu duyệt hiện ca chưa phân loại (${cA ? nhan() : 'không thấy'})`);
    ok(!!cA?.querySelector('.cv-a .cv-reason') && !!cA.querySelector('.x2p-rs [data-rs]'), '2. sửa được ngay: có nút lý do nghỉ, ô người làm thay');
    const bA = cA?.querySelector('[data-one]');
    ok(!!bA && /^duyệt ca này$/i.test(bA.textContent.trim()), `3. nút "${bA?.textContent.trim()}" (phân loại + duyệt một lần)`);
    const col = cA?.closest('.x2p-col');
    ok(/chưa phân loại/i.test(col?.querySelector('h3 .pill')?.textContent || '') && !cA?.querySelector('.x2p-t'), `4. đầu cột ghi "${col?.querySelector('h3 .pill')?.textContent}"`);
    if (cA) {
      { const sl = () => $(`#cd-x2 .x2p-ca[data-id="${idA}"] .cv-a .cv-reason`); const v0 = sl().value;
        let nch = 0; sl().addEventListener('change', () => nch++);
        cA.querySelector('.x2p-rs [data-rs="nho_ql"]').click(); await sleep(300);
        ok(sl().value === 'nho_ql' && nch === 1, `5a. bấm nút lý do trong bảng nhúng → lý do được giữ, bảng không vẽ lại (lý do "${sl().value}", trước "${v0}", bảng vẽ lại: ${!cA.isConnected}) · "${v0}" → sau "${sl().value}" · số lần đổi ${nch} · số ca A trong trang ${document.querySelectorAll(`.x2p-ca[data-id="${idA}"]`).length}`); }
      const n0 = window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === 'app_cv_approve').length;
      const cA2 = $(`#cd-x2 .x2p-ca[data-id="${idA}"]`), bA2 = cA2?.querySelector('[data-one]');
      const xbox = cA2?.querySelector('.cv-a .cv-x'); if (xbox) xbox.checked = true;   // cho người làm thay được x2
      const hid = cA2?.querySelector('.cv-a .cv-helper')?.value, colA = cA2?.closest('.x2p-col');
      const pk = $('.cd-grp[data-grp="phat"] .cd-pick'), pid = pk?.closest('.cd-row').dataset.id; if (pk) pk.click();   // Chủ: tích sẵn một khoản phạt, duyệt ca xong phải còn tích (Quản lý tổng không có nhóm này)
      bA2?.click(); await sleep(1800);   // tìm lại: bấm nút lý do có thể vẽ lại khung
      if (pk) ok($(`.cd-grp[data-grp="phat"] .cd-row[data-id="${pid}"] .cd-pick`)?.checked === true, '5b. duyệt ca ở bảng Nghỉ & làm thay → dấu tích khoản phạt còn nguyên');
      const call = window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === 'app_cv_approve').slice(n0);
      const st = (await rpc('app_cv_get', { p_id: idA })).state;
      ok(call.length === 1 && call[0][2].p_id === idA && (call[0][2].p_items || []).length > 0 && st === 'da_duyet',
        `5. chọn lý do rồi bấm Duyệt ca này → gửi 1 lần kèm phân loại, ca Đã duyệt (gửi ${call.length}, trạng thái ${st}${cA2?.querySelector('.x2p-err')?.textContent ? ', báo: ' + cA2.querySelector('.x2p-err').textContent : ''})`);
      ok(!$(`#cd-x2 .x2p-ca[data-id="${idA}"]`), '6. ca vừa duyệt rời bảng');
      { const bg = (el) => (el ? getComputedStyle(el).backgroundColor : 'không có'); const rx = colA?.querySelector('.x2p-pp.x'), rh = colA?.querySelector(`.x2p-pp[data-emp="${hid}"]`);
        ok(bg(rx) === 'rgb(254, 226, 226)' && bg(rh) === 'rgb(22, 101, 52)' && colA.querySelector('h3 .pill').classList.contains('ok'),
          `6b. duyệt xong: người nghỉ vẫn đỏ (${bg(rx)}), người làm thay được x2 xanh đậm (${bg(rh)}), cột ghi Đã xử lý xong`); }
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `7. không tràn ngang (${W()})`);
    // 30/11 (anh Tiến: "bỏ tab cũ"): đường cũ tự chuyển sang Duyệt theo buổi
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/nghi-lam-thay?tab=duyet'; await wait('#db-page'); await sleep(1000);
    ok(/^#\/quan-ly\/duyet-buoi/.test(location.hash) && !!$('#db-page'), `8. đường dẫn trang cũ tự chuyển sang Duyệt theo buổi (${location.hash})`);
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'phân loại trong Yêu cầu duyệt', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
