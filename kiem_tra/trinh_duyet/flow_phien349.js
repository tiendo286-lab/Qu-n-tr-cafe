// Tệp 349 (quyền & bảo mật đợt 2, anh Tiến duyệt 23/12/2026) — mật khẩu mới từ 8 ký tự; đăng xuất rồi thì mã phiên cũ hết dùng ngay:
// máy chủ trả HTTP 401, mã PT401 "Phiên đăng nhập đã hết — hãy đăng nhập lại." → web hiện màn đăng nhập lại, không tải lại vòng, không mất nháp trong máy.
// Chạy (index.html và test/phone.html), mỗi dòng một kiểu:
//   role=nv&script=flow_phien349                — Đổi mật khẩu 7 / 8 ký tự; đang ở #/ca thì phiên hết (window.__PHIENHET) → hộp "Phiên đã hết — đăng nhập lại" phủ kín,
//                                                 sai mật khẩu thì hộp còn, đăng nhập đúng người thì làm tiếp ngay trang đang mở
//   role=nv&script=flow_phien349&phienhet=1     — vừa mở web thì phiên hết (từ lệnh thứ hai) → hộp; "Bỏ trang này" → trang đăng nhập, đứng yên; đăng nhập lại vào được
//   role=nv&script=flow_phien349&phienhet=dau   — mở web khi phiên đã chết → thẳng trang đăng nhập, chỉ hỏi máy chủ một lần; tải lại ở #/ca → nhớ chỗ, đăng nhập xong quay lại #/ca
// Bài tự tải lại trang giữa chừng nên kết quả các chặng giữ trong sessionStorage (khoá phien349). Máy chủ giả: sb_gia.js (cờ phienhet).
// Bài này dùng sb.js GIẢ nên không chạm viError / loi() của sb.js thật — phần đó thử ở thu_on_dinh.py (ý phien349).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const K = 'phien349'; const kieu = new URLSearchParams(location.search).get('phienhet') || '';
  const nho = JSON.parse(sessionStorage.getItem(K) || '{"lan":0,"chang":0,"ok":[],"fail":[]}'); nho.lan += 1;
  const luu = () => sessionStorage.setItem(K, JSON.stringify(nho)); luu();
  sessionStorage.setItem('test_giu_login', '1');   // catch.js: tải lại trang thì không tự đăng nhập lại
  const chk = (n, c, g = '') => { (c ? nho.ok : nho.fail).push(c ? n : `${n} — thấy: ${g}`); luu(); };
  const wait = async (f, n = 150) => { for (let i = 0; i < n && !f(); i++) await sleep(100); return !!f(); };
  const tran = (m) => { const w = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth; const d = $('dialog[open]');
    const lo = d ? [...d.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > w + 1).length : 0; chk(`${m}: không tràn ngang`, sw <= w + 1 && !lo, `${sw}/${w}${lo ? ', hộp tràn ' + lo : ''}`); };
  const kin = () => { const b = $('#het-phien')?.closest('dialog')?.getBoundingClientRect(); return !!b && b.left <= 0 && b.top <= 0 && b.width >= innerWidth - 1 && b.height >= innerHeight - 1; };
  const chu = (sel) => ($(sel)?.textContent || '').replace(/\s+/g, ' ').trim();   // textContent: không bị kiểu chữ IN HOA của giao diện đổi
  const lenh = (ten) => window.__LOG.filter((x) => x[0] === 'rpc' && (!ten || x[1] === ten)).length;
  const gui = (f) => f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));   // gửi thẳng: không nhờ trình duyệt chặn hộ (minlength chỉ chặn chữ người gõ tay)
  const NHAP = 'caNhap:thu349', NHAP_V = '{"so":"1234"}';   // một bản nháp phiếu giả trong máy — hết phiên / đăng nhập lại không được xoá
  const choTaiLai = async (m) => { await sleep(10000); chk(m, false, 'trang không tải lại'); };
  window.confirm = () => true;
  try {
    const App = await import('../js/app.js'); const { sb, rpc } = await import('../js/sb.js'); const { hetPhien } = await import('../js/het_phien.js');

    if (!kieu) {
      await wait(() => App.state.me && $('#root .appbar, #root .m-foot, #root .page-head'), 300); await sleep(800);
      // (a) Đổi mật khẩu: 7 ký tự bị chặn ngay ở web, không gọi máy chủ; 8 ký tự thì gọi
      location.hash = '#/doi-mat-khau'; await wait(() => $('#pw-form')); await sleep(200);
      chk('Ô mật khẩu mới + nhập lại: tối thiểu 8', $('#moi')?.minLength === 8 && $('#lai')?.minLength === 8, `${$('#moi')?.minLength} / ${$('#lai')?.minLength}`);
      chk('Dòng nhắc "Tối thiểu 8 ký tự."', /Tối thiểu 8 ký tự/.test(chu('#pw-form')), chu('#pw-form .hint').slice(0, 60));
      tran('Trang Đổi mật khẩu');
      const goi = []; const uu = sb.auth.updateUser, si = sb.auth.signInWithPassword;
      sb.auth.updateUser = async (o) => { goi.push(['updateUser', o?.password]); return uu(o); };
      sb.auth.signInWithPassword = async (o) => { goi.push(['signIn', o?.password]); return si(o); };
      const n0 = lenh();
      $('#cu').value = 'matkhaucu1'; $('#moi').value = 'abcdefg'; $('#lai').value = 'abcdefg'; gui($('#pw-form')); await sleep(500);
      chk('7 ký tự: báo "ít nhất 8 ký tự"', !!$('#pw-err') && !$('#pw-err').hidden && chu('#pw-err') === 'Mật khẩu phải có ít nhất 8 ký tự.', $('#pw-err') && !$('#pw-err').hidden ? chu('#pw-err') : '(không báo gì) ' + location.hash);
      chk('7 ký tự: không gọi máy chủ', goi.length === 0 && lenh() === n0, JSON.stringify(goi) + ' · ' + (lenh() - n0) + ' lệnh');
      if (goi.length) { await wait(() => !location.hash.startsWith('#/doi-mat-khau'), 30); location.hash = '#/doi-mat-khau'; await wait(() => $('#pw-form')); await sleep(200); goi.length = 0; }   // bản cũ lỡ đổi rồi: mở lại trang để thử tiếp
      $('#cu').value = 'matkhaucu1'; $('#moi').value = 'abcdefgh'; $('#lai').value = 'abcdefgh'; gui($('#pw-form'));
      await wait(() => lenh('app_password_changed') > 0, 50); await sleep(400);
      chk('8 ký tự: gửi đổi mật khẩu', goi.some((g) => g[0] === 'updateUser' && g[1] === 'abcdefgh') && lenh('app_password_changed') === 1, JSON.stringify(goi) + ' · ' + chu('#pw-err'));
      sb.auth.updateUser = uu; sb.auth.signInWithPassword = si;

      // Nhận diện lỗi hết phiên theo MÃ (PT401), không phụ thuộc số 401
      chk('hetPhien: mã PT401 là hết phiên', hetPhien({ code: 'PT401' }) === true && hetPhien({ code: 'PT401', status: 0, message: 'x' }) === true, String(hetPhien({ code: 'PT401' })));
      chk('hetPhien: lỗi thường không phải hết phiên', hetPhien({ code: 'P0001', status: 400, message: 'Bạn không có quyền.' }) === false && hetPhien({ code: 'PT402', status: 402 }) === false, '');

      // (b) đang ở #/ca, lệnh kế tiếp bị máy chủ từ chối vì phiên đã đăng xuất → hộp đăng nhập lại
      localStorage.setItem(NHAP, NHAP_V);
      location.hash = '#/ca'; await wait(() => $('.ccn-the, #root .page-head')); await sleep(600);
      const ma = App.state.me.code; window.__PHIENHET = true; const n1 = lenh();
      location.hash = '#/ca?ngay=2026-11-04'; await wait(() => $('#het-phien'), 60); await sleep(300);
      chk('Phiên hết giữa chừng: hiện hộp "Phiên đã hết — đăng nhập lại"', /Phiên đã hết — đăng nhập lại/.test(chu('#het-phien')), location.hash + ' · ' + chu('#root').slice(0, 120));
      chk('Hộp phủ kín màn hình (không lộ trang bên dưới)', kin(), '');
      chk('Hộp điền sẵn mã của người đang dùng', $('#hp-ma')?.value === ma, $('#hp-ma')?.value);
      chk('Vẫn đứng ở #/ca, trang không tải lại', location.hash.startsWith('#/ca') && nho.lan === 1, location.hash + ' · lần tải ' + nho.lan);
      chk('Có gọi máy chủ và bị từ chối', lenh() > n1, '');
      tran('Hộp đăng nhập lại');
      $('#het-phien')?.closest('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true })); await sleep(200);
      chk('Phím Esc không đóng được hộp', !!$('#het-phien'), '');
      $('#hp-mk').value = 'sai'; gui($('#het-phien')); await wait(() => !$('#hp-loi')?.hidden, 40);
      chk('Sai mật khẩu: hộp còn, báo "Sai mã hoặc mật khẩu"', !!$('#het-phien') && /Sai mã hoặc mật khẩu/.test(chu('#hp-loi')), chu('#hp-loi'));
      await wait(() => !$('#hp-vao')?.disabled, 40);
      $('#hp-mk').value = 'dung'; gui($('#het-phien')); await wait(() => !$('#het-phien'), 80); await sleep(400);
      chk('Đăng nhập lại đúng người: hộp đóng', !$('#het-phien'), chu('#hp-loi'));
      chk('Làm tiếp ngay trang đang mở, không tải lại', location.hash.startsWith('#/ca') && nho.lan === 1 && !!App.state.me, location.hash + ' · lần tải ' + nho.lan);
      let me2 = null; try { me2 = await rpc('app_me'); } catch (e) { me2 = e.message; }
      chk('Phiên mới gọi máy chủ được', me2?.code === ma, JSON.stringify(me2).slice(0, 100));
      chk('Bản nháp trong máy còn nguyên', localStorage.getItem(NHAP) === NHAP_V, localStorage.getItem(NHAP));
      await sleep(1200); chk('Không tải lại vòng', nho.lan === 1 && !$('#het-phien'), 'lần tải ' + nho.lan);
    }

    if (kieu === '1' && nho.chang === 0) {
      await wait(() => $('#het-phien'), 150); await sleep(300);
      chk('Vừa mở web thì phiên hết: hiện hộp "Phiên đã hết — đăng nhập lại"', /Phiên đã hết — đăng nhập lại/.test(chu('#het-phien')), location.hash + ' · ' + chu('#root').slice(0, 100));
      chk('Hộp phủ kín màn hình', kin(), ''); tran('Hộp đăng nhập lại lúc mở web');
      chk('Chưa bị đẩy đi đâu, chưa tải lại', !location.hash.startsWith('#/dang-nhap') && nho.lan === 1, location.hash + ' · lần tải ' + nho.lan);
      localStorage.setItem(NHAP, NHAP_V);
      nho.chang = 1; luu(); $('#hp-bo').click();   // Bỏ trang này → đăng xuất riêng máy này → về trang đăng nhập (tải lại một lần)
      await choTaiLai('Bỏ trang này: tải lại về trang đăng nhập');
    } else if (kieu === '1') {
      await wait(() => $('#login-form'), 100); await sleep(1500);
      chk('Bỏ trang này: ra trang đăng nhập', !!$('#login-form') && location.hash === '#/dang-nhap' && !$('#het-phien'), location.hash);
      chk('Đứng yên ở trang đăng nhập: chỉ hỏi máy chủ một lần (app_me), không tải lại vòng', lenh() === 1 && lenh('app_me') === 1 && nho.lan === 2, lenh() + ' lệnh · lần tải ' + nho.lan);
      chk('Bản nháp trong máy còn nguyên', localStorage.getItem(NHAP) === NHAP_V, localStorage.getItem(NHAP));
      tran('Trang đăng nhập');
      $('#ma').value = 'NV3'; $('#mat_khau').value = 'dung'; gui($('#login-form'));
      await wait(() => App.state.me && !location.hash.startsWith('#/dang-nhap'), 100); await sleep(1200);
      chk('Đăng nhập lại: vào được web', !!App.state.me && !location.hash.startsWith('#/dang-nhap') && !$('#login-form'), location.hash + ' · ' + chu('#login-err'));
      chk('Vào rồi không hiện lại hộp hết phiên, không tải lại', !$('#het-phien') && nho.lan === 2, 'lần tải ' + nho.lan);
    }

    if (kieu === 'dau' && nho.chang === 0) {
      await wait(() => $('#login-form'), 150); await sleep(1500);
      chk('Mở web khi phiên đã chết: ra thẳng trang đăng nhập', !!$('#login-form') && location.hash === '#/dang-nhap', location.hash + ' · ' + chu('#root').slice(0, 100));
      chk('Không mở hộp hết phiên chồng lên trang đăng nhập', !$('#het-phien'), '');
      chk('Chỉ hỏi máy chủ đúng một lần rồi đứng yên (không vòng lặp)', lenh() === 1 && lenh('app_me') === 1 && nho.lan === 1, lenh() + ' lệnh · lần tải ' + nho.lan);
      chk('Máy vẫn giữ mã cũ (supabase-js không xoá được thẻ của phiên đã mất) mà không kẹt', localStorage.getItem('fake_login') === '1', localStorage.getItem('fake_login'));
      tran('Trang đăng nhập');
      // Đang mở #/ca (máy còn giữ mã cũ) thì tải lại trang
      localStorage.setItem(NHAP, NHAP_V); try { sessionStorage.removeItem('after_login'); } catch (_) { /* bỏ qua */ }
      nho.chang = 1; luu(); history.replaceState(null, '', '#/ca'); location.reload();
      await choTaiLai('Tải lại trang ở #/ca');
    } else if (kieu === 'dau') {
      await wait(() => $('#login-form'), 150); await sleep(1200);
      chk('Tải lại ở #/ca khi phiên đã chết: ra trang đăng nhập', !!$('#login-form') && location.hash === '#/dang-nhap' && !$('#het-phien'), location.hash);
      chk('Nhớ trang đang mở để quay lại', sessionStorage.getItem('after_login') === '/ca', sessionStorage.getItem('after_login'));
      chk('Chỉ hỏi máy chủ một lần, không tải lại vòng', lenh() === 1 && nho.lan === 2, lenh() + ' lệnh · lần tải ' + nho.lan);
      chk('Bản nháp trong máy còn nguyên', localStorage.getItem(NHAP) === NHAP_V, localStorage.getItem(NHAP));
      $('#ma').value = 'NV3'; $('#mat_khau').value = 'dung'; gui($('#login-form'));
      await wait(() => App.state.me && location.hash === '#/ca', 100); await wait(() => $('.ccn-the, #root .page-head'), 60); await sleep(800);
      chk('Đăng nhập bằng máy còn giữ mã cũ vẫn được (máy chủ không chặn app_login_email), quay lại đúng #/ca', !!App.state.me && location.hash === '#/ca' && lenh('app_login_email') === 1, location.hash + ' · ' + chu('#login-err'));
      chk('Vào rồi không hiện hộp hết phiên, không tải lại', !$('#het-phien') && nho.lan === 2, 'lần tải ' + nho.lan);
      tran('Trang Chốt ca sau khi đăng nhập lại');
    }
  } catch (e) { nho.fail.push('LỖI ' + e.message + ' ' + (e.stack || '').slice(0, 300)); luu(); }
  localStorage.removeItem(NHAP);
  out.push({ ['phien349' + (kieu ? ' phienhet=' + kieu : '')]: { ok: nho.ok, fail: nho.fail } });
};
