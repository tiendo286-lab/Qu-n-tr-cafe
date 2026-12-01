// Bài thử 01/12 (tệp 253): quán chưa có ca chờ / ca đã duyệt trong tháng vẫn hiện đúng tên trong khung Đổi cơ sở (không hiện "Cơ sở 2").
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), r = [], ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const wait = async (f, n = 200) => { for (let i = 0; i < n; i++) { if (f()) return true; await sleep(100); } return false; };
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait(() => $('#root .page-head, #root h1, #root .appbar'), 600); await sleep(1500);
    const { DATA } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 2), E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12);
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.branch_id !== B[1].id && x.work_date !== day);
    let sid = 991000;
    for (const [id, b, L] of [[99101, 0, [[0, 1], [1, 0]]], [99102, 1, [[2, 1], [3, 1]]]]) {
      DATA.shift_reports.push({ id, branch_id: B[b].id, work_date: day, shift: 'Chiều', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day });
      for (const [i, w] of L) DATA.shift_report_staff.push({ id: ++sid, report_id: id, employee_id: E[i].id, source: 'lich', worked: w, time_in: w ? '12:30' : null, time_out: w ? '17:30' : null, absent_reason: w ? null : 'nghỉ', cash_paid: null });
    }
    location.hash = '#/quan-ly/duyet-buoi?ca=' + encodeURIComponent(`${day}|Chiều`);
    await wait(() => $('#db-x2 .x2p-board')); await sleep(700);
    $(`#db-x2 .x2p-pp[data-emp="${E[1].id}"] [data-st]`).click(); await wait(() => $('#db-x2 .dbs')); await sleep(300);
    $('#db-x2 .dbs [data-w="2"]').click(); await sleep(300);
    const t = $(`#db-x2 .dbs [data-toi="${B[1].id}"]`)?.textContent.trim(), ten = B[1].display_code || B[1].code;
    ok(t === ten, `1. nút quán ghi "${t}", cần "${ten}"`);
    ok(!/Cơ sở \d/.test($('#db-x2').textContent), '2. không còn chữ "Cơ sở <số>"');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, '3. không tràn ngang');
  } catch (e) { r.push('LỖI ' + (e.stack || e)); }
  const L = r.filter((x) => x.startsWith('LỖI'));
  out.push({ route: 'tên quán 253', title: L.join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...L] });
};
