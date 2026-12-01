// a10.6: phiên bị thu hồi / hết hạn lúc đang làm → hộp "Phiên đã hết — đăng nhập lại" phủ kín màn hình, trang và chữ đang gõ giữ nguyên bên dưới.
// Đúng tài khoản cũ: đóng hộp, làm tiếp. Tài khoản khác: bỏ trang (tải lại), không lộ và không gửi gì của người trước.
import { loadMe, state } from './app.js?v=2026.12.02.4';
import { sb, viError } from './sb.js?v=2026.12.02.4';
import { CUA } from './het_phien.js?v=2026.12.02.4';
import { dialog, html } from './ui.js?v=2026.12.02.4';

const SAI = 'Mã nhân viên hoặc mật khẩu không đúng. Nếu chưa có mật khẩu, hãy liên hệ quản lý.';
const KHOA = 'dangXuatLuc';
export const danhDauDangXuat = () => { try { localStorage.setItem(KHOA, String(Date.now())); } catch (_) { /* bỏ qua */ } };
// thẻ khác cùng máy vừa TỰ bấm Đăng xuất → thẻ này cũng ra màn đăng nhập như trước, không mở hộp
export const vuaDangXuat = () => { try { return Date.now() - Number(localStorage.getItem(KHOA) || 0) < 15000; } catch (_) { return false; } };

let cu = null;   // người đang dùng trang: { uid, me, hash }
export const dangCho = () => !!cu;
const boTrang = (hash) => { CUA.chan = true; location.hash = hash; location.reload(); };

export function moHop(veLai) {
  if (cu || !state.me) return;
  cu = { uid: state.uid || null, me: state.me, hash: location.hash }; CUA.chan = true;
  const d = dialog(html`<form class="stack" id="het-phien" style="gap:12px;max-width:380px;margin:10vh auto 0"><h2 style="margin:0">Phiên đã hết — đăng nhập lại</h2>
    <div>Trang và chữ đang gõ vẫn giữ nguyên. Đăng nhập lại bằng chính tài khoản của bạn để làm tiếp.</div>
    <div class="alert error" role="alert" id="hp-loi" hidden></div>
    <div class="field"><label for="hp-ma">Mã nhân viên</label><input class="input" id="hp-ma" value="${cu.me.code || ''}" autocomplete="username" autocapitalize="off" required></div>
    <div class="field"><label for="hp-mk">Mật khẩu</label><input class="input" id="hp-mk" type="password" autocomplete="current-password" required></div>
    <button class="btn" type="submit" id="hp-vao">Đăng nhập lại</button>
    <button class="btn secondary" type="button" id="hp-bo">Bỏ trang này</button></form>`);
  d.style.cssText = 'position:fixed;inset:0;width:100vw;max-width:none;height:100vh;max-height:none;margin:0;border:0;border-radius:0;padding:16px;background:#f6f1ea;box-sizing:border-box';
  d.addEventListener('cancel', (ev) => ev.preventDefault());
  const $ = (s) => d.querySelector(s); let ban = false;
  // phiên mới đã có: đúng người thì làm tiếp, khác người thì bỏ trang
  async function tiep(uid) {
    if (!cu.uid || uid !== cu.uid) { boTrang('#/'); return; }
    CUA.chan = false;
    try { await sb.rpc('app_touch_login'); } catch (_) { /* bỏ qua */ }
    const truoc = cu, me = await loadMe();
    if (!me) { const ly = state.ban; CUA.chan = true; state.me = truoc.me; throw new Error(ly || 'Tài khoản không còn hoạt động.'); }
    if (me.account_id !== truoc.me.account_id || me.role !== truoc.me.role || me.must_change) { boTrang('#/'); return; }
    cu = null; d.close();
    if (location.hash !== truoc.hash) veLai();   // lỡ bấm lùi trong lúc chờ
  }
  $('form').addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (ban) return; ban = true;
    const b = $('#hp-vao'), l = $('#hp-loi'); l.hidden = true; b.disabled = true; b.textContent = 'Đang đăng nhập…';
    try {
      const { data: r, error: e1, status } = await sb.rpc('app_login_email', { p_login: $('#hp-ma').value.trim() });
      if (e1) throw new Error(viError({ message: e1.message, code: e1.code, status }));
      if (r?.error) throw new Error(SAI);
      const { data, error } = await sb.auth.signInWithPassword({ email: r.email, password: $('#hp-mk').value });
      if (error) throw new Error(/Invalid login credentials/i.test(error.message || '') ? SAI : viError(error));
      await tiep(data?.user?.id || data?.session?.user?.id);
    } catch (e) { l.textContent = e.message || String(e); l.hidden = false; }
    ban = false; b.disabled = false; b.textContent = 'Đăng nhập lại';
  });
  $('#hp-bo').addEventListener('click', async () => {
    if (!confirm('Bỏ trang này? Chữ đang gõ chưa lưu sẽ mất.')) return;
    ban = true; try { await sb.auth.signOut({ scope: 'local' }); } catch (_) { /* bỏ qua */ }
    if (cu?.hash.startsWith('#/ca/phieu')) { try { sessionStorage.setItem('after_login', cu.hash.slice(1)); } catch (_) { /* bỏ qua */ } }
    boTrang('#/dang-nhap');
  });
  // đăng nhập lại ở thẻ khác cùng máy
  const { data: nghe } = sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && !ban && cu && s?.user?.id) setTimeout(() => { if (!cu || ban) return; ban = true; tiep(s.user.id).catch(() => {}).finally(() => { ban = false; }); }, 0); }) || {};
  d.addEventListener('close', () => nghe?.subscription?.unsubscribe());
  setTimeout(() => $('#hp-mk')?.focus(), 50);
}
