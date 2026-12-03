import { loadMe, state } from '../app.js?v=2026.12.03.11';
import { rpc, sb, viError } from '../sb.js?v=2026.12.03.11';
import { $, go, html } from '../ui.js?v=2026.12.03.11';

const LOGIN_ERROR = 'Sai mã hoặc mật khẩu. Nếu chưa có mật khẩu, hãy liên hệ quản lý.';   // tệp 257: câu chung, không lộ mã nào có tài khoản; sai 5 lần máy chủ bắt chờ 15 phút

export async function render() {
  return {
    title: 'Đăng nhập',
    html: html`
      <form class="card stack" id="login-form">
        <div class="alert error" role="alert" id="login-err" hidden></div>
        <div class="field">
          <label for="ma">Mã nhân viên</label>
          <input class="input" id="ma" name="ma" placeholder="Ví dụ: 88" autocomplete="username" autocapitalize="off" required autofocus>
        </div>
        <div class="field">
          <label for="mat_khau">Mật khẩu</label>
          <input class="input" id="mat_khau" name="mat_khau" type="password" autocomplete="current-password" required>
        </div>
        <button class="btn" type="submit" id="login-btn">Đăng nhập</button>
      </form>
      <div class="foot">Thiết bị này sẽ giữ đăng nhập cho tới khi bạn bấm Đăng xuất.<br>Chưa có mật khẩu hoặc quên mật khẩu? Liên hệ quản lý để được cấp mật khẩu tạm.</div>`,
    mount() {
      const form = $('#login-form');
      const err = $('#login-err');
      const btn = $('#login-btn');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        err.hidden = true;
        btn.disabled = true;
        btn.textContent = 'Đang đăng nhập…';
        try {
          const r = await rpc('app_login_email', { p_login: $('#ma').value.trim() });
          if (r.error) throw new Error(LOGIN_ERROR);
          const { error } = await sb.auth.signInWithPassword({ email: r.email, password: $('#mat_khau').value });
          if (error) throw new Error(/Invalid login credentials/i.test(error.message || '') ? LOGIN_ERROR : viError(error));   // bước 63: sai mã hay sai mật khẩu đều cùng 1 câu
          await rpc('app_touch_login');
          const me = await loadMe();
          if (!me) throw new Error(state.ban || 'Tài khoản không còn hoạt động.');
          let back = null; try { back = sessionStorage.getItem('after_login'); sessionStorage.removeItem('after_login'); } catch (_) { /* bỏ qua */ }
          go(me.must_change ? '/doi-mat-khau' : back && back.startsWith('/') && !back.startsWith('/dang-nhap') ? back : '/');   // UI-24
        } catch (e) {
          err.textContent = viError(e);
          err.hidden = false;
          btn.disabled = false;
          btn.textContent = 'Đăng nhập';
        }
      });
    },
  };
}
