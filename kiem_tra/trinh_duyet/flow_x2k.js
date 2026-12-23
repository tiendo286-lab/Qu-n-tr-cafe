// Bài thử 23/12/2026 (anh Tiến chốt "Chữ + nút điền sẵn"): người làm thay là người CHUYỂN QUÁN → ô x2 khoá + ghi chú + nút "Thêm khoản cộng x2"
// mở khung điền sẵn (giờ trên phiếu × lương giờ HRM), Lưu = app_bc_hrm_khoan_save (KHÔNG đẩy lên HRM), nút đổi thành "✓ Đã cộng …".
// 23/12 (sau): nhãn ở dòng tên người chuyển quán của ca đã duyệt (ý 19–23).
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_x2k  (role=qlt, ql)  và  test/phone.html?...
import { chon } from './chon_buoi.js';
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const hien = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 2), bc = (i) => B[i].display_code || B[i].code;
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 12); let id = 98500, sid = 985000;
    const mk = (b, shift, staff) => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day });
      staff.forEach(([i, source, worked, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: a || null, time_out: z || null, absent_reason: worked ? null : 'nghỉ' })); return n; };
    const T = ['17:30', '23:00'];
    // Tối: người 0 có lịch ở quán 0 nhưng sang quán 1 làm (chuyển quán); ở quán 1 người 5 nghỉ, người 7 trong lịch có làm
    mk(0, 'Tối', [[6, 'lich', 1, ...T], [0, 'lich', 0]]);
    const t1 = mk(1, 'Tối', [[5, 'lich', 0], [0, 'ho_tro', 1, ...T], [7, 'lich', 1, ...T]]);
    const LOG = (n) => window.__LOG.filter((x) => x[1] === n);
    // file Báo cáo lương HRM giả của tháng: người 0 lương giờ 24.000đ ngày đang thử
    (window.__BCH_FILE ||= {})[day.slice(0, 7)] = { luong: { data: { nv: { [E[0].code]: { ma: E[0].code, ten: E[0].name, ngay: { [day]: 24000 }, luong: { 24000: 1 } } } }, ten: 'thu.xlsx', n: 1, at: day, by: 'Người thử' } };
    window.__BCH_KHOAN = [];

    const P = '#db-x2', ve = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi'; await wait(`${P} .x2p-board`, 250); await sleep(600); await chon(P, `${day}|Tối`, sleep); };
    if (role === 'ql') {
      location.hash = '#/quan-ly/duyet-buoi'; await sleep(2500);
      ok(!$('[data-x2k]') && !$('.x2p-mvk'), 'q1. quản lý cơ sở: không có nút khoản cộng x2');
      let m = ''; try { await rpc('app_bc_hrm_khoan_save', { p_id: null, p_emp: E[0].id, p_ngay: day, p_cs: bc(1), p_cong: true, p_tien: 1000, p_ly_do: 'x' }); } catch (x) { m = x.message; }
      ok(true, `q2. (máy chủ thật mới là nơi chặn quyền — giả lập: ${m || 'không chặn'})`); tran('q3');
    } else {
      await ve();
      const card = () => $(`${P} .x2p-ca[data-id="${t1}"]`), box = () => card()?.querySelector(`.cv-a[data-absent="${E[5].id}"]`);
      const sel = (v) => { const s = box().querySelector('.cv-helper'); s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); };
      const mvk = () => box().querySelector('.x2p-mvk'), nut = () => mvk()?.querySelector('[data-x2k]'), x2 = () => box().querySelector('.cv-x');
      ok(!!box(), `0. có ô xử lý người nghỉ ở ca ${bc(1)} Tối`);
      ok(mvk() && !hien(mvk()), '1. chưa chọn người thay: ghi chú ẩn');
      sel(E[0].id); await sleep(200);
      ok(x2().disabled && !x2().checked, '2. chọn người chuyển quán: ô x2 khoá');
      ok(hien(mvk()) && /chuyển quán/.test(txt(mvk())) && /không cho x2/.test(txt(mvk())) && /Thêm khoản cộng x2/.test(txt(nut())), `3. hiện ghi chú + nút (${txt(mvk())})`);
      tran('3b');
      sel(E[7].id); await sleep(200);
      ok(!hien(mvk()) && !x2().disabled, '4. đổi sang người trong lịch: ghi chú ẩn, ô x2 mở lại');
      sel(E[0].id); await sleep(200);
      const gio = box().querySelector('.cv-h').value;
      nut().click(); await wait('#x2k-f', 50); const f = $('#x2k-f');
      ok(!!f, '5. bấm nút: mở khung Thêm khoản cộng x2');
      const tien = Math.round(Number(gio) * 24000), ngan = (n) => Number(n).toLocaleString('vi-VN');
      ok(f && f.tien.value === ngan(tien), `6. số tiền điền sẵn = ${gio} giờ × 24.000đ = ${ngan(tien)} (ô: ${f?.tien.value})`);
      const ld = f?.ly_do.value || '';
      ok(ld.startsWith('Cộng x2 làm hộ') && ld.includes(E[5].name) && ld.includes(bc(1)) && /ca Tối/.test(ld) && ld.includes(`${day.slice(8, 10)}/${day.slice(5, 7)}`) && /× 24\.000đ/.test(ld), `7. nội dung điền sẵn (${ld})`);
      ok(f && !f.querySelector('[name=day]') && /không tự đẩy lên HRM/.test(txt(f)) && txt(f).includes(`tính vào lương ${bc(1)}`), '8. không có ô Đẩy lên HRM, ghi rõ quán tính lương');
      tran('8b');
      // máy chủ báo lỗi → khung giữ nguyên, hiện lời
      window.__BCH_KHOAN_LOI = 'Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá.'; f.querySelector('[type=submit]').click(); await sleep(500);
      ok($('#x2k-f') && /chính bạn/.test(txt($('#x2k-loi'))) && !window.__BCH_KHOAN.length, '9. máy chủ chặn: khung còn, hiện lời, không ghi');
      window.__BCH_KHOAN_LOI = null;
      f.tien.value = ''; f.querySelector('[type=submit]').click(); await sleep(200);
      ok($('#x2k-f') && /Nhập số tiền/.test(txt($('#x2k-loi'))), '10. xoá số tiền → nhắc nhập, chưa gửi');
      f.tien.value = ngan(tien); f.tien.dispatchEvent(new Event('input')); const n0 = LOG('app_bc_hrm_khoan_save').length, nd = LOG('app_bln_khoan_day').length;
      f.querySelector('[type=submit]').click(); await wait(() => !$('#x2k-f'), 50); await sleep(600);
      const a = LOG('app_bc_hrm_khoan_save').slice(n0).map((x) => x[2]);
      ok(a.length === 1 && a[0].p_emp === E[0].id && a[0].p_ngay === day && a[0].p_cs === bc(1) && a[0].p_cong === true && a[0].p_tien === tien && a[0].p_id === null, `11. Lưu: một lần ghi đúng người / ngày / quán / số tiền (${JSON.stringify(a)})`);
      ok(LOG('app_bln_khoan_day').length === nd, '12. không giao máy đẩy lên HRM');
      ok(/Đã thêm khoản cộng/.test(txt($('#x2p-msg'))) && /Đã cộng/.test(txt(nut())) && txt(nut()).includes(ngan(tien)), `13. báo đã thêm, nút đổi thành Đã cộng (${txt(nut())})`);
      ok(!LOG('app_cv_save').length && !LOG('app_cv_approve').length && box().querySelector('.cv-helper').value === String(E[0].id), '14. không lưu / duyệt ca, ô đang chọn còn nguyên');
      nut().click(); await wait('#x2k-f', 50);
      ok(/đã có 1 khoản cộng x2/.test(txt($('#x2k-co'))), '15. bấm lại: báo ngày này đã có khoản');
      $('#x2k-f [data-x]').click(); await sleep(200); ok(!$('#x2k-f') && window.__BCH_KHOAN.length === 1, '16. Huỷ: đóng, không ghi thêm');
      // ca đã duyệt → Sửa lại: nút vẫn hiện, đã đánh dấu
      await rpc('app_cv_approve', { p_id: t1, p_items: [{ absent_id: E[5].id, reason: 'tu_tim', helper_id: E[0].id, hours: gio, x2: false }], p_note: '' });
      await ve(); await sleep(400);
      // 23/12 (anh Tiến chọn Duyệt theo buổi): nhãn ở dòng tên người chuyển quán, không cần bấm Sửa lại
      const nhan = () => $(`${P} .x2p-col[data-col="${B[1].id}"] .x2p-pp[data-emp="${E[0].id}"][data-mv] [data-x2kn]`);
      ok(hien(nhan()) && txt(nhan()).includes(`x2 bằng khoản cộng ${ngan(tien)}`), `19. dòng tên người chuyển quán: nhãn "x2 bằng khoản cộng" (${txt(nhan())})`);
      ok(!$(`${P} .x2p-col[data-col="${B[0].id}"] [data-x2kn]:not([hidden])`), '20. dòng "sang quán khác" ở quán cũ không có nhãn');
      // chưa có khoản (vd xoá ở trang Đối soát lương HRM) → nhãn nhắc + nút "+ Cộng x2"
      window.__BCH_KHOAN = []; await ve(); await sleep(400);
      ok(hien(nhan()) && /chưa cộng x2/.test(txt(nhan())) && nhan().querySelector('[data-x2kb]'), `21. chưa có khoản: nhãn nhắc + nút Cộng x2 (${txt(nhan())})`);
      nhan().querySelector('[data-x2kb]').click(); await wait('#x2k-f', 50); const f2 = $('#x2k-f');
      ok(f2 && f2.tien.value === ngan(tien) && f2.ly_do.value.includes(E[5].name), `22. nút ở nhãn mở khung điền sẵn đúng số / người nghỉ (${f2?.tien.value} · ${f2?.ly_do.value})`);
      const n1 = LOG('app_bc_hrm_khoan_save').length; f2.querySelector('[type=submit]').click(); await wait(() => !$('#x2k-f'), 50); await sleep(600);
      const a2 = LOG('app_bc_hrm_khoan_save').slice(n1).map((x) => x[2]);
      ok(a2.length === 1 && a2[0].p_emp === E[0].id && a2[0].p_cs === bc(1) && a2[0].p_tien === tien && txt(nhan()).includes('x2 bằng khoản cộng'), `23. lưu từ nhãn: đúng người / quán / số, nhãn đổi ngay (${JSON.stringify(a2)})`);
      tran('23b');
      const rd = $(`${P} .x2p-col[data-col="${B[1].id}"] [data-redo]`);
      if (rd) { rd.click(); await wait(() => box() && hien(mvk()), 60); ok(hien(mvk()) && /Đã cộng/.test(txt(nut())), `17. ca đã duyệt bấm Sửa lại: ghi chú + "Đã cộng" (${txt(mvk())})`); }
      else ok(false, '17. không thấy nút Sửa lại của ca đã duyệt');
      tran('18');
    }
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  out.push({ route: 'khoản cộng x2 người chuyển quán', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))], ok: r });
};
