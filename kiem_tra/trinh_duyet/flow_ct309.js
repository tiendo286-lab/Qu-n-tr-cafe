// Bài thử 15/12/2026 — Duyệt theo buổi › Chốt tuần (tệp 309, đối soát chấm công hằng tuần với HRM).
// Chạy: index.html?auto=1&role=chu&script=flow_ct309  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const xong = () => out.push({ route: 'chốt tuần 309', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...(window.__ERR || []), ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.confirm = () => true; window.__LOG = window.__LOG || [];
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const role = new URLSearchParams(location.search).get('role');
    const mo = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi?xem=tuan'; await wait(() => $('#db-tuan') || ($('#root .card') && !$('#db-page')), 250); await sleep(500); };
    if (role === 'ql') { await mo(); ok(!$('#db-tuan') && !$('[data-chot]'), 'q1. quản lý cơ sở không thấy Chốt tuần'); xong(); return; }
    // tuần thứ 3 (2 tuần trước) còn 2 buổi chưa duyệt
    const nay = new Date(Date.now() + 7 * 3600e3), t0 = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth(), nay.getUTCDate()) - ((nay.getUTCDay() + 6) % 7) * 864e5);
    const tuan = (i) => new Date(t0 - i * 7 * 864e5).toISOString().slice(0, 10);
    window.__TUAN_CHUA = { [tuan(2)]: 2 };
    await mo();
    const nut = $$('.db-tab').find((b) => txt(b) === 'Chốt tuần');
    ok(nut && nut.getAttribute('aria-pressed') === 'true', '1. có nút Chốt tuần, đang chọn');
    ok($$('#db-tuan [data-tuan]').length === 6, `2. hiện 6 tuần (${$$('#db-tuan [data-tuan]').length})`);
    const the = (i) => $(`#db-tuan [data-tuan="${tuan(i)}"]`);
    ok(the(0) && txt(the(0)).includes('Tuần đang chạy') && !$('[data-chot]', the(0)), '3. tuần đang chạy: không có nút chốt');
    ok(the(2) && txt(the(2)).includes('Còn 2 buổi chưa duyệt') && !$('[data-chot]', the(2)), '4. tuần còn buổi chưa duyệt: báo đỏ, không có nút chốt');
    const b1 = the(1) && $('[data-chot]', the(1));
    ok(b1 && txt(the(1)).includes('Chưa chốt'), '5. tuần trước: Chưa chốt, có nút Chốt tuần');
    b1?.click(); await wait(() => txt(the(1)).includes('Đã chốt'), 40); await sleep(200);
    ok(txt(the(1)).includes('Đã chốt') && window.__LOG.some((x) => x[1] === 'app_hrm_tuan_chot' && x[2] === tuan(1)), '6. bấm Chốt → Đã chốt, gửi đúng tuần');
    ok(!$('[data-chot]', the(1)), '7. tuần đã chốt không còn nút Chốt');
    const moLai = $('[data-mo]', the(1));
    if (role === 'qlt') ok(!moLai, '8. Quản lý tổng không thấy Mở lại tuần');
    else {
      ok(!!moLai, '8. Chủ thấy Mở lại tuần');
      moLai?.click(); await wait(() => txt(the(1)).includes('Chưa chốt'), 40); await sleep(200);
      ok(txt(the(1)).includes('Chưa chốt') && !!$('[data-chot]', the(1)) && txt(the(1)).includes('đã mở lại'), '9. Mở lại → Chưa chốt, có lại nút Chốt, ghi đã mở lại');
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `10. không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  } catch (e) { r.push('LỖI ngoại lệ: ' + (e?.message || e)); }
  xong();
};
