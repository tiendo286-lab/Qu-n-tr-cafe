import { loadMe, state } from '../app.js?v=2026.12.23.15';
import { rpc, sb, viError } from '../sb.js?v=2026.12.23.15';
import { $, flash, go, html } from '../ui.js?v=2026.12.23.15';

export async function render({ me }) {
  // bước 165 (duyệt mã): đang xem như → đổi mật khẩu sẽ đổi mật khẩu THẬT của Chủ (Supabase Auth không qua chế độ chỉ đọc) → khoá trang
  if (me.view_as) return { title: 'Đổi mật khẩu', html: html`<div class="card stack" style="max-width:460px"><div class="alert warn">Đang xem như ${me.view_as.name} — chỉ xem. Thoát Xem như (dải vàng trên cùng) rồi mới đổi mật khẩu của anh.</div></div>` };
  const form = html`
    ${me.must_change ? html`<div class="alert warn">Bạn đang dùng mật khẩu tạm do quản lý cấp. Hãy đặt mật khẩu riêng trước khi tiếp tục.</div>` : ''}
    <div class="alert error" role="alert" id="pw-err" hidden></div>
    <form class="stack" id="pw-form">
      ${me.must_change ? '' : html`<div class="field"><label for="cu">Mật khẩu hiện tại</label>
        <input class="input" id="cu" type="password" autocomplete="current-password" required></div>`}
      <div class="field"><label for="moi">Mật khẩu mới</label>
        <input class="input" id="moi" type="password" autocomplete="new-password" minlength="8" required>
        <div class="hint">Tối thiểu 8 ký tự.</div></div>
      <div class="field"><label for="lai">Nhập lại mật khẩu mới</label>
        <input class="input" id="lai" type="password" autocomplete="new-password" minlength="8" required></div>
      <button class="btn" type="submit" id="pw-btn">Lưu mật khẩu</button>
    </form>`;
  return {
    title: 'Đổi mật khẩu',
    html: html`<div class="page-head"><h1>Đổi mật khẩu</h1></div><div class="card stack" style="max-width:460px">${form}</div>`,
    mount() {
      const err = $('#pw-err');
      const btn = $('#pw-btn');
      $('#pw-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        err.hidden = true;
        const moi = $('#moi').value;
        try {
          if (moi.length < 8) throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');   // 23/12: từ 8 ký tự (máy chủ cũng đặt 8)
          if (moi !== $('#lai').value) throw new Error('Hai lần nhập mật khẩu không khớp.');
          btn.disabled = true;
          const { data, error: eu } = await sb.auth.getUser();
          if (eu || !data?.user) throw new Error(viError(eu || 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'));
          if (!state.me.must_change) {
            const { error } = await sb.auth.signInWithPassword({ email: data.user.email, password: $('#cu').value });
            if (error) throw new Error(/Invalid login credentials/i.test(error.message || '') ? 'Mật khẩu hiện tại không đúng.' : viError(error));
          }
          const { error } = await sb.auth.updateUser({ password: moi });
          if (error) throw new Error(viError(error));
          await rpc('app_password_changed');
          if (!(await loadMe()) && state.ban) throw new Error('Đã đổi mật khẩu. ' + state.ban);
          flash('Đã đổi mật khẩu.');
          go('/');
        } catch (e) {
          err.textContent = viError(e);
          err.hidden = false;
          btn.disabled = false;
        }
      });
    },
  };
}
