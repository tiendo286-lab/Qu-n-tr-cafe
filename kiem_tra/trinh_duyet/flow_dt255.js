// Đào tạo (tệp 255): chỉ Chủ xoá phiếu, bắt lý do, khôi phục; người học là quản lý không có ô nào để chấm phiếu mình.
// Chạy (chuan_bi.sh … --dao-tao-gia): script=flow_dt255, role=chu / ql / ql&hoc=1 / nv, máy tính + --phone.
import { DATA } from './data.js';
export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const $ = (s, r = document) => r.querySelector(s); const all = (s) => [...document.querySelectorAll(s)]; const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const q = new URLSearchParams(location.search); const role = q.get('role') || 'chu'; const wait = async (f, n = 60) => { for (let i = 0; i < n && !f(); i++) await sleep(100); return !!f(); };
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const go = async (h) => { await visit(h + (h.includes('?') ? '&' : '?') + 't=' + Date.now()); await sleep(500); };
  try {
    const t = DATA.trainings[0];
    if (q.get('hoc')) { const { rpc } = await import('../js/sb.js'); const me = await rpc('app_me'); t.employee_id = me.employee_id; ok(!!me.employee_id, 'có người học là chính mình'); }
    await go('#/dao-tao/phieu?id=' + t.id); await wait(() => all('.dt-item').length > 0 || $('.alert.error'));
    ok(fits(), 'phiếu không tràn ngang');
    ok(!!$('#dt-del') === (role === 'chu'), 'nút Xóa phiếu chỉ Chủ có — ' + role);
    if (q.get('hoc')) {
      ok(all('.dt-item').length > 0, 'vẫn xem được phiếu'); ok(all('.info-f:not([disabled])').length === 0, 'không có ô nào sửa được — ' + all('.info-f:not([disabled])').map((x) => x.dataset.f).join());
      ok(all('.dt-item input:not([disabled]), .dt-item select:not([disabled])').length === 0, 'không tự chấm được mục nào');
      ok(all('.day-ok[data-who="hd"]:not([disabled])').length === 0, 'không tự xác nhận phần người hướng dẫn');
    }
    await go('#/cong-viec/dao-tao'); await wait(() => $('#dtg-f'));
    ok(!!$('#dtg-xoa') === (role === 'chu'), 'nút Phiếu đã xóa chỉ Chủ có'); ok(fits(), 'trang Đào tạo không tràn ngang');
    if (role === 'chu') {
      const n = all('details.dtg-card').length;
      $('#dtg-xoa').click(); await wait(() => $('dialog[open]')); ok(/Chưa có phiếu nào bị xóa/.test(txt($('dialog[open]'))), 'chưa xoá: danh sách trống'); $('dialog[open] [data-dong]').click(); await sleep(200);
      await go('#/dao-tao/phieu?id=' + t.id); await wait(() => $('#dt-del')); $('#dt-del').click(); await wait(() => $('#dt-del-f'));
      $('#dt-del-f [type=submit]').click(); await sleep(200); ok(/Ghi lý do/.test(txt($('#dt-del-err'))), 'không lý do: không xoá'); ok(DATA.trainings.some((x) => x.id === t.id), 'phiếu còn nguyên');
      $('#dt-del-f [name=rs]').value = 'ghi nhầm người'; $('#dt-del-f [type=submit]').click(); await wait(() => location.hash.startsWith('#/cong-viec/dao-tao') && $('#dtg-xoa')); await sleep(400);
      ok(all('details.dtg-card').length === n - 1, 'xoá xong: danh sách bớt một phiếu');
      $('#dtg-xoa').click(); await wait(() => $('dialog[open] .dtx')); ok(/ghi nhầm người/.test(txt($('dialog[open] .dtx'))), 'danh sách đã xóa có lý do'); ok(fits(), 'hộp không tràn ngang');
      $('dialog[open] [data-kp]').click(); await wait(() => !$('dialog[open]') && all('details.dtg-card').length === n); ok(all('details.dtg-card').length === n, 'khôi phục: phiếu có lại');
    }
  } catch (e) { bad.push('HỎNG: ' + e.message); }
  out.push({ route: 'flow_dt255', title: `${good.length} đạt: ${good.join(' · ')}`, errs: bad });
};
