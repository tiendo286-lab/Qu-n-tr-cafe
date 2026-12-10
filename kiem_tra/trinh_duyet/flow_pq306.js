// Tệp 306 (anh Tiến 10/12/2026): quyền "Quản lý nhân viên" cộng thêm cho từng tài khoản, bật / tắt ở trang Phân quyền › Người dùng.
//   role=chu — mỗi người (trừ Chủ) có ô Quản lý nhân viên (vai trò đã có sẵn quyền thì ghi "có sẵn theo vai trò");
//              tích → hỏi lại → gọi app_set_account_perm(quan_ly_nhan_vien, true); bấm Huỷ ở hộp hỏi → không gọi; ô Kế toán vẫn còn
export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const q = (s, r = document) => r.querySelector(s); const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const waitFor = async (c) => { for (let i = 0; i < 80; i++) { if (c()) return true; await sleep(100); } return false; };
  try {
    await visit('#/quan-ly/phan-quyen?t=' + Date.now()); await waitFor(() => !!q('.user-row'));
    const qn = qa('.qn-box'); const kt = qa('.kt-box');
    ok(qn.length > 0, `có ô "Quản lý nhân viên" ở bảng Người dùng (${qn.length} ô)`);
    ok(kt.length > 0, 'ô Kế toán vẫn còn');
    ok(!qa('.user-row').some((tr) => /Chủ \(cố định\)/.test(tr.textContent) && tr.querySelector('.qn-box')), 'tài khoản Chủ không có ô (có sẵn mọi quyền)');
    const b = qn[0];
    window.confirm = () => false;
    let k0 = window.__LOG.length;
    b.click(); await sleep(400);
    ok(!b.checked && !window.__LOG.slice(k0).some((x) => x[1] === 'app_set_account_perm'), 'bấm Huỷ ở hộp hỏi lại → không cấp');
    window.confirm = () => true;
    k0 = window.__LOG.length;
    b.click(); await sleep(600);
    const c = window.__LOG.slice(k0).find((x) => x[1] === 'app_set_account_perm');
    const p = c && c[2];
    ok(!!p && p.p_perm === 'quan_ly_nhan_vien' && p.p_on === true && p.p_account === Number(b.dataset.account), 'tích + đồng ý → gọi app_set_account_perm(quan_ly_nhan_vien, bật) đúng tài khoản');
    k0 = window.__LOG.length;
    b.click(); await sleep(600);
    const c2 = window.__LOG.slice(k0).find((x) => x[1] === 'app_set_account_perm');
    ok(!!c2 && c2[2].p_on === false && c2[2].p_perm === 'quan_ly_nhan_vien', 'bỏ tích → gọi tắt quyền (không hỏi lại)');
    ok(fits(), 'trang không tràn ngang');
  } catch (e) { bad.push('LỖI CHẠY: ' + (e.stack || e.message)); }
  out.push({ pq306: { ok: good, fail: bad } });
};
