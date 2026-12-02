// Tệp 257 (a7.9 + a7.10): đăng nhập sai 5 lần thì chờ 15 phút; câu báo chung "Sai mã hoặc mật khẩu", không lộ mã nào có tài khoản.
// Chạy (chưa đăng nhập): index.html?auto=1&login=0&script=flow_dn257 và test/phone.html?... Kết quả: out[].dn257 = { ok, fail }.
// Máy chủ giả (sb_gia.js): mật khẩu 'sai' = sai; app_login_email đếm theo mã trong localStorage fake_fail_<mã>; app_touch_login xoá đếm.
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const wait = async (f, n = 100) => { for (let i = 0; i < n && !f(); i++) await sleep(100); return !!f(); };
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const errTxt = () => (!$('#login-err') || $('#login-err').hidden ? '' : $('#login-err').textContent.trim());
  const thu = async (ma, mk) => {
    $('#ma').value = ma; $('#mat_khau').value = mk; $('#login-err').hidden = true;
    $('#login-form').requestSubmit();
    await wait(() => !location.hash.startsWith('#/dang-nhap') || (!$('#login-btn')?.disabled && errTxt()));
    await sleep(150); return errTxt();
  };
  try {
    localStorage.removeItem('fake_login'); Object.keys(localStorage).filter((k) => k.startsWith('fake_fail_')).forEach((k) => localStorage.removeItem(k));
    if (!location.hash.startsWith('#/dang-nhap')) location.hash = '#/dang-nhap';
    ok(await wait(() => $('#login-form'), 100), '1. có trang đăng nhập');
    const cau = [];
    for (let i = 1; i <= 5; i++) cau.push(await thu('E5', 'sai'));
    ok(cau.every((c) => c === cau[0]) && /^Sai mã hoặc mật khẩu/.test(cau[0]), '2. sai 5 lần: cùng một câu chung "Sai mã hoặc mật khẩu" → ' + cau[0]);
    ok(location.hash.startsWith('#/dang-nhap'), '3. vẫn ở trang đăng nhập');
    const c6 = await thu('E5', 'dung');
    ok(/sai quá 5 lần/.test(c6) && /15 phút/.test(c6) && location.hash.startsWith('#/dang-nhap'), '4. lần 6 dù đúng mật khẩu: chờ 15 phút → ' + c6);
    const ckhac = await thu('KHONGCO', 'sai');
    ok(ckhac === cau[0], '5. mã không có tài khoản: cùng câu như mã thật (không lộ) → ' + ckhac);
    for (let i = 0; i < 5; i++) await thu('KHONGCO', 'sai');
    ok((await thu('KHONGCO', 'sai')) === c6, '6. mã không có cũng bị chờ cùng câu');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `7. không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
    const f = JSON.parse(localStorage.getItem('fake_fail_e5')); f.at -= 16 * 60000; localStorage.setItem('fake_fail_e5', JSON.stringify(f));   // 16 phút sau
    const k0 = window.__LOG.length;
    await thu('E5', 'dung');
    ok(!location.hash.startsWith('#/dang-nhap'), '8. sau 15 phút đăng nhập đúng: vào được → ' + location.hash);
    ok(window.__LOG.slice(k0).some((x) => x[1] === 'app_touch_login') && !localStorage.getItem('fake_fail_e5'), '9. vào được thì xoá đếm của mã mình');
    ok(!!localStorage.getItem('fake_fail_khongco'), '10. đếm của mã khác vẫn giữ');
  } catch (e) { bad.push('lỗi bài thử: ' + e.message); }
  out.push({ dn257: { ok: good, fail: bad } });
};
