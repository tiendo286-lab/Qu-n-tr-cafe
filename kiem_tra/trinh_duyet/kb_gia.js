// Giả lập 8 hàm của tệp 353 (khoá bảng còn sót): 4 trang cài đặt không còn ghi thẳng bảng mà gọi hàm app_*.
// Cùng thứ tự kiểm và câu báo như máy chủ; ghi vào các bảng giả T như lệnh ghi thẳng trước đây (để trang vẽ lại thấy số mới).
// Quyền: 'sua_danh_muc' (chi nhánh, giờ ca, định biên, lịch cố định) · 'cai_gio_order' (giờ order).
export function makeKb(T, me) {
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const need = (p) => { if (!me.perms[p]) throw new Error('Bạn không có quyền thực hiện thao tác này.'); };
  const GIO = /^([01]\d|2[0-3]):[0-5]\d$/, NGAY = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  const tab = (t) => (T[t] ||= []);
  const moi = (t) => Math.max(0, ...tab(t).map((x) => x.id || 0)) + 1;
  const api = {
    app_save_branch({ p_id, p_code, p_name, p_status }) {
      need('sua_danh_muc');
      const cd = String(p_code ?? '').trim(), nm = String(p_name ?? '').trim();
      if (!cd || !nm) throw new Error('Mã và tên chi nhánh không được để trống.');
      if (cd.length > 10 || nm.length > 80) throw new Error('Mã chi nhánh tối đa 10 ký tự, tên tối đa 80 ký tự.');
      if (tab('branches').some((b) => b.id !== p_id && String(b.code).toLowerCase() === cd.toLowerCase())) throw new Error(`Mã chi nhánh ${cd} đã có.`);
      if (p_id != null) {
        if (!['Đang hoạt động', 'Ngừng hoạt động'].includes(p_status)) throw new Error('Trạng thái không hợp lệ.');
        const b = tab('branches').find((x) => x.id === p_id); if (!b) throw new Error('Không tìm thấy chi nhánh.');
        Object.assign(b, { code: cd, name: nm, status: p_status, display_code: cd }); return p_id;
      }
      const dau = tab('branches').slice().sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)[0];
      const id = moi('branches');
      tab('branches').push({ id, code: cd, name: nm, sort_order: Math.max(0, ...tab('branches').map((b) => b.sort_order || 0)) + 1, system_code: cd, display_code: cd, status: 'Đang hoạt động' });
      for (const s of tab('shifts')) {
        const x = dau && tab('branch_shifts').find((r) => r.branch_id === dau.id && r.shift_id === s.id);
        tab('branch_shifts').push({ branch_id: id, shift_id: s.id, enabled: x?.enabled || 0, start_time: x?.start_time || null, end_time: x?.end_time || null, sort_order: s.sort_order, updated_at: now() });
      }
      return id;
    },
    app_save_branch_shift({ p_branch, p_shift, p_enabled, p_start, p_end }) {
      need('sua_danh_muc');
      const st = String(p_start ?? '').trim() || null, en = String(p_end ?? '').trim() || null, bat = !!p_enabled;
      if (!tab('branches').some((b) => b.id === p_branch)) throw new Error('Không tìm thấy chi nhánh.');
      const s = tab('shifts').find((x) => x.id === p_shift); if (!s) throw new Error('Không tìm thấy ca.');
      if ((bat || st) && !GIO.test(st || '')) throw new Error('Giờ bắt đầu phải có dạng giờ:phút, ví dụ 06:30.');
      if ((bat || en) && !GIO.test(en || '')) throw new Error('Giờ kết thúc phải có dạng giờ:phút, ví dụ 12:00.');
      const r = { branch_id: p_branch, shift_id: p_shift, enabled: bat ? 1 : 0, start_time: st, end_time: en, sort_order: s.sort_order || 0, updated_at: now() };
      const ex = tab('branch_shifts').find((x) => x.branch_id === p_branch && x.shift_id === p_shift);
      if (ex) Object.assign(ex, r); else tab('branch_shifts').push(r);
      return null;
    },
    app_staffing_save({ p_branch, p_weekday, p_shift, p_role, p_count }) {
      need('sua_danh_muc');
      if (!Number.isInteger(p_count) || p_count < 0 || p_count > 50) throw new Error('Số người phải từ 0 đến 50.');
      if (!Number.isInteger(p_weekday) || p_weekday < 0 || p_weekday > 6) throw new Error('Thứ trong tuần không hợp lệ.');
      if (!tab('branches').some((b) => b.id === p_branch)) throw new Error('Không tìm thấy chi nhánh.');
      if (!tab('shifts').some((s) => s.name === p_shift)) throw new Error('Không tìm thấy ca.');
      if (!tab('work_roles').some((r) => r.name === p_role)) throw new Error('Không tìm thấy vai trò.');
      const ex = tab('staffing_requirements').find((x) => x.branch_id === p_branch && x.weekday === p_weekday && x.shift === p_shift && x.role === p_role);
      if (ex) Object.assign(ex, { required_count: p_count, updated_at: now() });
      else tab('staffing_requirements').push({ id: moi('staffing_requirements'), branch_id: p_branch, weekday: p_weekday, shift: p_shift, role: p_role, required_count: p_count, updated_at: now() });
      return null;
    },
    app_order_rule_save({ p_open_dow, p_open_time, p_close_dow, p_close_time }) {
      need('cai_gio_order');
      const ot = String(p_open_time ?? '').trim(), ct = String(p_close_time ?? '').trim(), dow = (x) => Number.isInteger(x) && x >= 0 && x <= 6;
      if (!dow(p_open_dow) || !dow(p_close_dow) || !GIO.test(ot) || !GIO.test(ct)) throw new Error('Giờ không hợp lệ. Nhập dạng giờ:phút, ví dụ 08:00.');
      if (p_close_dow < p_open_dow || (p_close_dow === p_open_dow && ct <= ot)) throw new Error('Giờ hết hạn phải sau giờ mở.');
      for (const [key, value] of [['order_open_dow', String(p_open_dow)], ['order_open_time', ot], ['order_close_dow', String(p_close_dow)], ['order_close_time', ct]]) {
        const ex = tab('settings').find((x) => x.key === key); if (ex) ex.value = value; else tab('settings').push({ key, value });
      }
      return null;
    },
    app_order_week_window_save({ p_week, p_open, p_close }) {
      need('cai_gio_order');
      const o = String(p_open ?? '').trim().slice(0, 16), c = String(p_close ?? '').trim().slice(0, 16);
      if (!tab('weeks').some((w) => w.id === p_week)) throw new Error('Không tìm thấy tuần.');
      if (!NGAY.test(o) || !NGAY.test(c) || Number.isNaN(Date.parse(o)) || Number.isNaN(Date.parse(c))) throw new Error('Giờ không hợp lệ.');
      if (c <= o) throw new Error('Giờ hết hạn phải sau giờ mở.');
      const ex = tab('week_order_windows').find((x) => x.week_id === p_week), r = { week_id: p_week, open_at: o, close_at: c, updated_at: now() };
      if (ex) Object.assign(ex, r); else tab('week_order_windows').push(r);
      return null;
    },
    app_order_week_window_del({ p_week }) {
      need('cai_gio_order');
      T.week_order_windows = tab('week_order_windows').filter((x) => x.week_id !== p_week);
      return null;
    },
    app_fixed_cell_save({ p_emp, p_weekday, p_shift, p_branch, p_role }) {
      need('sua_danh_muc');
      if (!Number.isInteger(p_weekday) || p_weekday < 0 || p_weekday > 6 || !p_shift) throw new Error('Ô lịch không hợp lệ.');
      const la = (x) => x.employee_id === p_emp && x.weekday === p_weekday && x.shift === p_shift;
      if (p_branch == null) { T.fixed_schedule_entries = tab('fixed_schedule_entries').filter((x) => !la(x)); return null; }
      if (!tab('employees').some((e) => e.id === p_emp)) throw new Error('Không tìm thấy nhân viên.');
      if (!tab('branches').some((b) => b.id === p_branch)) throw new Error('Không tìm thấy chi nhánh.');
      if (!String(p_role ?? '').trim()) throw new Error('Chưa chọn vị trí.');
      const ex = tab('fixed_schedule_entries').find(la);
      if (ex) Object.assign(ex, { branch_id: p_branch, role: p_role, updated_at: now() });
      else tab('fixed_schedule_entries').push({ id: moi('fixed_schedule_entries'), employee_id: p_emp, weekday: p_weekday, shift: p_shift, branch_id: p_branch, role: p_role, updated_at: now() });
      return null;
    },
    app_fixed_add({ p_emp }) {
      need('sua_danh_muc');
      if (!tab('employees').some((e) => e.id === p_emp)) throw new Error('Không tìm thấy nhân viên.');
      const ex = tab('fixed_schedule_members').find((x) => x.employee_id === p_emp);
      if (ex) ex.added_at = now(); else tab('fixed_schedule_members').push({ employee_id: p_emp, added_at: now() });
      return null;
    },
    app_notifications_unread_count() { return tab('notifications').filter((n) => n.account_id === me.account_id && !n.read_at).length; },   // soạn sẵn, web chưa gọi
  };
  // Chỉ khi địa chỉ có &kbwin=1 (bài flow_kb353): app_order_window đọc giờ riêng của tuần từ bảng giả, để nút "Về mặc định" hiện ra.
  // Không có tham số này thì sb_gia.js trả giờ cố định như cũ — các bài khác không đổi.
  if (new URLSearchParams(location.search).get('kbwin')) api.app_order_window = ({ p_week, p_week_id }) => {
    const id = p_week ?? p_week_id; if (!tab('weeks').some((w) => w.id === id)) return null;
    const x = tab('week_order_windows').find((r) => r.week_id === id), o = x?.open_at || '2026-10-26T08:00', c = x?.close_at || '2026-10-29T22:00';
    return { open: o, close: c, custom: !!x, state: 'da_dong', now: '2026-11-06T10:00:00', open_text: o.replace('T', ' '), close_text: c.replace('T', ' ') };
  };
  return api;
}
