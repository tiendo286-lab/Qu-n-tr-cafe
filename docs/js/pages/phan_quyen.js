import { rpc, sel, selAll } from '../sb.js?v=2026.12.10.33';
import { $, $$, ROLE_LABELS, hhmm, html, norm, showSaved } from '../ui.js?v=2026.12.10.33';
import { bindPwButtons, canTouch, pwButton } from './tai_khoan_chung.js?v=2026.12.10.33';

export const perm = 'phan_quyen';

const PERMISSIONS = [
  ['order_ca', 'Order ca'],
  ['xem_lich_minh', 'Xem lịch của mình'],
  ['xem_tat_ca', 'Xem order và lịch của mọi người'],
  ['xep_lich', 'Xếp lịch, xem tab Cảnh báo'],
  ['chot_tuan', 'Chốt tuần, mở lại tuần'],
  ['sua_order_sau_han', 'Sửa order sau hạn'],
  ['quan_ly_nhan_vien', 'Thêm/sửa nhân viên, email, mật khẩu tạm'],
  ['cai_gio_order', 'Cài giờ mở/hết hạn order'],
  ['sua_danh_muc', 'Sửa định biên, giờ ca, lịch cố định'],
  ['bao_cao', 'Xem báo cáo, xếp lịch tổng, xuất Excel'],
  ['doi_soat', 'Đối soát phiếu chốt ca, tiền mặt cuối ngày'],
  ['mo_lai_phieu_ca', 'Mở lại phiếu chốt ca đã hoàn thành'],
  ['hop_giao_viec', 'Giao việc cho nhân viên, họp'],
  ['phan_cong', 'Xem Bảng phân công và Quá hạn & phạt (chỉ Chủ sửa / xác nhận phạt)'],
  ['soan_tai_lieu', 'Soạn, sửa, đăng nội quy và quy trình'],
  ['dao_tao', 'Đào tạo: tạo phiếu, cập nhật mọi phiếu đào tạo'],
];
const OWNER_ONLY = ['Cấp vai trò, sửa phân quyền', 'Xóa dữ liệu tuần', 'Sao lưu, chuyển dữ liệu (ZIP), khôi phục'];
const NV_ALWAYS = ['order_ca', 'xem_lich_minh'];
const EVERYONE = [['Chốt ca (điền phiếu chốt ca)', 'Luôn có cho mọi người (kể cả Nhân viên)'], ['Nhận việc được giao, gửi báo cáo xử lý', 'Luôn có cho Quản lý tổng và Quản lý'], ['Gửi yêu cầu hỗ trợ', 'Luôn có cho mọi người'], ['Xem mọi yêu cầu hỗ trợ và trả lời', 'Luôn có cho Chủ, Quản lý tổng và Quản lý']];
const NV_EDITABLE = ['xem_tat_ca'];
const EDITABLE_ROLES = ['ql_tong', 'ql', 'nv'];
// Vai trò chọn được cho từng tài khoản (vai trò Kế toán: chỉ tab Kế toán). Muốn nhân viên vẫn làm việc cũ + kế toán: tích cột "Thêm quyền Kế toán" (bước 40)
const ACCOUNT_ROLES = ['ql_tong', 'ql', 'nv', 'ke_toan'];
const ORDER = { chu: 0, ql_tong: 1, ql: 2, nv: 3, ke_toan: 4 };

export async function render({ me } = {}) {
  const [rp, accounts, emps, extra] = await Promise.all([
    sel('role_permissions', 'role, perm, allowed'),
    selAll('accounts', 'id, employee_id, login_name, display_name, system_role, has_password, must_change, locked'),
    selAll('employees', 'id, code, name, rank, status'),
    rpc('app_account_perms').catch(() => []),
  ]);
  const kt = new Set((extra || []).filter((x) => x.perm === 'ke_toan').map((x) => x.account_id));
  const qn = new Set((extra || []).filter((x) => x.perm === 'quan_ly_nhan_vien').map((x) => x.account_id));   // tệp 306
  const allowed = new Map(rp.map((r) => [`${r.role}.${r.perm}`, r.allowed === 1]));
  const empById = new Map(emps.map((e) => [e.id, e]));
  const users = accounts.map((a) => {
    const e = a.employee_id ? empById.get(a.employee_id) : null;
    return { ...a, code: e ? e.code : a.login_name, name: e ? e.name : (a.display_name || 'Chủ'), rank: e?.rank, stopped: !!(e && e.status !== 'Đang làm') || (!e && !a.login_name) };
  }).sort((x, y) => (ORDER[x.system_role] - ORDER[y.system_role]) || (x.stopped - y.stopped) || String(x.name).localeCompare(String(y.name), 'vi'));

  const cell = (role, key, label) => {
    if (role === 'nv' && NV_ALWAYS.includes(key)) return html`<span style="color:var(--muted);font-size:13px">Luôn có</span>`;
    if (role === 'nv' && !NV_EDITABLE.includes(key)) return html`<span style="color:var(--muted)">—</span>`;
    return html`<input type="checkbox" class="check perm-box" data-role="${role}" data-perm="${key}" ${allowed.get(`${role}.${key}`) ? 'checked' : ''} aria-label="${label} – ${ROLE_LABELS[role]}">`;
  };

  return {
    title: 'Phân quyền',
    html: html`
      <div class="page-head"><div><h1>Phân quyền</h1>
        <div class="sub">Chỉ Chủ vào được. Quyền áp dụng theo vai trò; mỗi thay đổi được lưu ngay.</div></div>
        <div id="saved-indicator" class="saved" role="status" hidden></div></div>
      <section class="card flush">
        <div class="card-head"><h2>Quyền theo vai trò</h2></div>
        <div class="table-wrap"><table class="table rt rt-fx" style="--n:4" aria-label="Quyền theo vai trò">
          <thead class="dark"><tr><th scope="col">Chức năng</th><th scope="col" class="center">Chủ</th><th scope="col" class="center">Quản lý tổng</th><th scope="col" class="center">Quản lý</th><th scope="col" class="center">Nhân viên</th></tr></thead>
          <tbody>
            ${PERMISSIONS.map(([key, label]) => html`<tr>
              <th scope="row" style="background:none;font-weight:500;color:var(--ink)">${label}</th>
              <td class="center sc" data-label="Chủ" style="color:var(--muted);font-size:13px">Luôn có</td>
              ${EDITABLE_ROLES.map((role) => html`<td class="center sc" data-label="${ROLE_LABELS[role]}">${cell(role, key, label)}</td>`)}</tr>`)}
            ${EVERYONE.map(([label, note]) => html`<tr class="locked">
              <th scope="row" style="background:var(--subtle);font-weight:500;color:var(--ink)">${label}</th>
              <td class="center" colspan="4" style="color:var(--muted);font-size:13px">${note}</td></tr>`)}
            ${OWNER_ONLY.map((label) => html`<tr class="locked">
              <th scope="row" style="background:var(--subtle);font-weight:500;color:var(--ink)">${label}</th>
              <td class="center sc" data-label="Chủ" style="color:var(--muted);font-size:13px">Luôn có</td>
              <td class="center" colspan="3" style="color:var(--muted);font-size:13px">Chỉ Chủ — không cấp được cho vai trò khác</td></tr>`)}
          </tbody></table></div>
      </section>
      <section class="card flush">
        <div class="card-head"><h2>Người dùng</h2>
          <div class="toolbar">
            <label style="display:flex;align-items:center;gap:6px;font-size:14px"><input type="checkbox" id="show-stopped" class="check"> Hiện cả người ngừng làm</label>
            <input class="input sm" id="user-search" type="search" placeholder="Tìm mã hoặc tên" aria-label="Tìm người dùng" style="width:240px">
          </div></div>
        <div class="table-wrap"><table class="table" aria-label="Người dùng">
          <thead><tr><th>Mã NV</th><th>Tên</th><th>Cấp bậc</th><th>Vai trò hệ thống</th><th title="Giữ vai trò cũ, cộng thêm quyền">Thêm quyền</th><th>Trạng thái</th><th>Mật khẩu</th></tr></thead>
          <tbody>${users.map((u) => html`
            <tr class="user-row ${u.stopped ? 'muted stopped' : ''}" data-search="${norm(u.code + ' ' + u.name)}" ${u.stopped ? 'hidden' : ''}>
              <td style="font-weight:600">${u.code || '—'}</td><td>${u.name}</td><td>${u.rank || '—'}</td>
              <td>${u.system_role === 'chu' ? html`<span style="font-weight:600;color:var(--primary-dark)">Chủ (cố định)</span>` : html`
                <select class="input sm role-select" data-account="${u.id}" aria-label="Vai trò của ${u.name}" style="width:180px">
                  ${ACCOUNT_ROLES.map((r) => html`<option value="${r}" ${r === u.system_role ? 'selected' : ''}>${ROLE_LABELS[r]}</option>`)}</select>`}</td>
              <td>${u.system_role === 'chu' ? html`<span class="st-meta" style="font-size:13px;color:var(--muted)">Có sẵn</span>` : html`<div style="display:flex;flex-direction:column;gap:4px">
                ${u.system_role === 'ke_toan' ? html`<span class="st-meta" style="font-size:13px;color:var(--muted)">Kế toán: có sẵn</span>`
                  : html`<label style="display:inline-flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" class="check kt-box" data-account="${u.id}" ${kt.has(u.id) ? 'checked' : ''} aria-label="Thêm quyền Kế toán cho ${u.name}"> Kế toán</label>`}
                ${allowed.get(`${u.system_role}.quan_ly_nhan_vien`) ? html`<span class="st-meta" style="font-size:13px;color:var(--muted)">Quản lý nhân viên: có sẵn theo vai trò</span>`
                  : html`<label style="display:inline-flex;gap:6px;align-items:center;font-size:14px" title="Thêm / sửa hồ sơ nhân viên, ngừng làm, tài khoản & mật khẩu nhân viên — như Quản lý tổng"><input type="checkbox" class="check qn-box" data-account="${u.id}" ${qn.has(u.id) ? 'checked' : ''} aria-label="Thêm quyền Quản lý nhân viên cho ${u.name}"> Quản lý nhân viên</label>`}</div>`}</td>
              <td>${u.stopped ? html`<span class="pill mute">Ngừng làm</span>` : html`<span class="pill ok">${u.system_role === 'chu' ? 'Đang dùng' : 'Đang làm'}</span>`}</td>
              <td style="white-space:nowrap">${me && canTouch(u, me, u.stopped) ? html`${pwButton(u, `${u.code || ''} – ${u.name}`)}${!u.has_password ? html`<div class="st-meta" style="font-size:12px;color:var(--muted)">Chưa có mật khẩu</div>` : u.must_change ? html`<div class="st-meta" style="font-size:12px;color:var(--muted)">Đang dùng mật khẩu tạm</div>` : ''}`
                : html`<span style="color:var(--muted)">—</span>`}</td></tr>`)}
          </tbody></table></div>
      </section>`,
    mount() {
      bindPwButtons();
      $$('.perm-box').forEach((box) => box.addEventListener('change', async () => {
        try { await rpc('app_set_perm', { p_role: box.dataset.role, p_perm: box.dataset.perm, p_allowed: box.checked }); showSaved('Đã lưu · ' + hhmm()); }
        catch (e) { box.checked = !box.checked; showSaved(e.message, true); }
      }));
      $$('.kt-box').forEach((b) => b.addEventListener('change', async () => {
        try { await rpc('app_set_account_perm', { p_account: Number(b.dataset.account), p_perm: 'ke_toan', p_on: b.checked }); showSaved(b.checked ? 'Đã thêm quyền Kế toán · ' + hhmm() : 'Đã bỏ quyền Kế toán · ' + hhmm()); }
        catch (e) { b.checked = !b.checked; showSaved(e.message, true); }
      }));
      $$('.qn-box').forEach((b) => b.addEventListener('change', async () => {   // tệp 306
        const who = b.closest('tr')?.children[1]?.textContent?.trim() || 'người này';
        if (b.checked && !confirm(`Cấp quyền Quản lý nhân viên cho ${who}?\n\nNgười này sẽ thêm / sửa hồ sơ nhân viên, cho ngừng làm, cấp lại mật khẩu và khoá tài khoản nhân viên — như Quản lý tổng. Vai trò cũ giữ nguyên.`)) { b.checked = false; return; }
        try { await rpc('app_set_account_perm', { p_account: Number(b.dataset.account), p_perm: 'quan_ly_nhan_vien', p_on: b.checked }); showSaved(b.checked ? 'Đã thêm quyền Quản lý nhân viên · ' + hhmm() : 'Đã bỏ quyền Quản lý nhân viên · ' + hhmm()); }
        catch (e) { b.checked = !b.checked; showSaved(e.message, true); }
      }));
      $$('.role-select').forEach((s) => {
        let prev = s.value;
        s.addEventListener('change', async () => {
          // UI-12: hỏi lại trước khi đổi vai trò (quyền của người đó đổi ngay lập tức)
          const who = s.closest('tr')?.children[1]?.textContent?.trim() || 'người này';
          if (!confirm(`Đổi vai trò của ${who} từ ${ROLE_LABELS[prev] || prev} sang ${ROLE_LABELS[s.value] || s.value}?\n\nQuyền của người này đổi ngay lập tức.`)) { s.value = prev; return; }
          try { await rpc('app_set_system_role', { p_account: Number(s.dataset.account), p_role: s.value }); prev = s.value; showSaved('Đã lưu · ' + hhmm()); }
          catch (e) { s.value = prev; showSaved(e.message, true); }
        });
      });
      const stopped = $('#show-stopped'); const search = $('#user-search');
      const apply = () => {
        const q = norm(search.value.trim());
        $$('.user-row').forEach((row) => {
          row.hidden = (row.classList.contains('stopped') && !stopped.checked) || (q && !row.dataset.search.includes(q));
        });
      };
      stopped.addEventListener('change', apply); search.addEventListener('input', apply);
    },
  };
}
