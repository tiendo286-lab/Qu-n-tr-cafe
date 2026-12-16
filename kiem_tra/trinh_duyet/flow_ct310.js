// Bài thử 15/12/2026 — Chốt tuần (tệp 310, đối soát chấm công hằng tuần với HRM).
// 16/12 tối (anh Tiến chọn "Sang Đối soát lương HRM"): thẻ Chốt tuần ở Duyệt theo buổi đã bỏ — nút Chốt tuần / Mở lại tuần nằm ở khung
// "Chốt tuần" đầu trang Chốt tháng › Đối soát lương HRM (#bln-tuan); đường cũ ?xem=tuan tự chuyển sang đó.
// Chạy: index.html?auto=1&role=chu&script=flow_ct310  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const xong = () => out.push({ route: 'chốt tuần 310', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...(window.__ERR || []), ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.confirm = () => true; window.__LOG = window.__LOG || [];
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const role = new URLSearchParams(location.search).get('role');
    const di = async (h, xong) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(xong, 250); await sleep(500); };
    const moBln = (q = '') => di(`#/quan-ly/chot-thang/luong-ngay${q}`, () => $('#bln-tuan') || $('#bln-chu') || $('#bln-loi'));
    if (role === 'ql') {
      await moBln(); ok(!$('#bln-tuan') && !$('[data-chot]'), 'q1. quản lý cơ sở không thấy khung Chốt tuần ở Đối soát lương HRM');
      await di('#/quan-ly/duyet-buoi?xem=tuan', () => $('#root .card'));
      ok(!$('#db-tuan') && !$('#bln-tuan') && !$('[data-chot]'), 'q2. đường cũ ?xem=tuan: quản lý cơ sở vẫn không thấy Chốt tuần'); xong(); return; }
    // tuần thứ 3 (2 tuần trước) còn 2 buổi chưa duyệt
    const nay = new Date(Date.now() + 7 * 3600e3), t0 = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth(), nay.getUTCDate()) - ((nay.getUTCDay() + 6) % 7) * 864e5);
    const tuan = (i) => new Date(t0 - i * 7 * 864e5).toISOString().slice(0, 10);
    window.__TUAN_CHUA = { [tuan(2)]: 2 };
    // 0. Duyệt theo buổi không còn thẻ Chốt tuần; đường cũ chuyển sang Đối soát lương HRM
    await di('#/quan-ly/duyet-buoi', () => $('#db-bar [data-xem]'));
    ok($$('#db-bar [data-xem]').length && !$$('#db-bar [data-xem]').some((b) => /Chốt tuần/.test(txt(b))), `0a. Duyệt theo buổi không còn thẻ Chốt tuần (${$$('#db-bar [data-xem]').map(txt).join('|')})`);
    await di('#/quan-ly/duyet-buoi?xem=tuan', () => $('#bln-tuan') || $('#db-page'));
    ok(location.hash.startsWith('#/quan-ly/chot-thang/luong-ngay') && !!$('#bln-tuan'), `0b. đường cũ ?xem=tuan mở Đối soát lương HRM có khung Chốt tuần (${location.hash})`);
    // mở đúng ngày thứ Hai của tuần trước để thấy bảng ngày đổi theo khi chốt / mở lại
    const t1 = tuan(1), the = (i) => $(`#bln-tuan [data-tuan="${tuan(i)}"]`);
    await moBln(`?thang=${t1.slice(0, 7)}&ngay=${t1}`);
    await wait(() => $('#bln-may-chua') || $(`#bln-bang .hm[data-hm="${t1}"]`), 100);
    ok($$('#bln-tuan [data-tuan]').length === 6, `1. khung Chốt tuần đầu trang có 6 tuần (${$$('#bln-tuan [data-tuan]').length})`);
    ok(the(0) && txt(the(0)).includes('Tuần đang chạy') && !$('[data-chot]', the(0)), '3. tuần đang chạy: không có nút chốt');
    ok(the(2) && txt(the(2)).includes('Còn 2 buổi chưa duyệt') && !$('[data-chot]', the(2)), '4. tuần còn buổi chưa duyệt: báo đỏ, không có nút chốt');
    ok(/chưa chốt — máy chưa sửa HRM/.test(txt($('#bln-may-chua'))) && !!$('#bln-may-chua [data-len-tuan]'), `4b. bảng ngày tuần chưa chốt chỉ lên khung Chốt tuần đầu trang (${txt($('#bln-may-chua'))})`);
    const b1 = the(1) && $('[data-chot]', the(1));
    ok(b1 && txt(the(1)).includes('Chưa chốt'), '5. tuần trước: Chưa chốt, có nút Chốt tuần');
    b1?.click(); await wait(() => txt(the(1)).includes('Đã chốt'), 40); await sleep(200);
    ok(txt(the(1)).includes('Đã chốt') && window.__LOG.some((x) => x[1] === 'app_hrm_tuan_chot' && x[2] === t1), '6. bấm Chốt → Đã chốt, gửi đúng tuần');
    await wait(() => $(`#bln-bang .hm[data-hm="${t1}"]`), 60); await sleep(200);
    ok(!!$(`#bln-bang .hm[data-hm="${t1}"]`) && !$('#bln-may-chua'), '6b. chốt xong bảng ngày tự tính lại: hiện thanh tuần Máy sửa trên HRM');
    ok(!$('[data-chot]', the(1)), '7. tuần đã chốt không còn nút Chốt');
    const a = $('a[data-may-den]', the(1));
    ok(a && a.getAttribute('href') === `#/quan-ly/chot-thang/luong-ngay?thang=${t1.slice(0, 7)}&ngay=${t1}`, `7b. tuần đã chốt có đường "Xem việc máy" tới đúng thứ Hai (${a?.getAttribute('href')})`);
    const moLai = $('[data-mo]', the(1));
    if (role === 'qlt') ok(!moLai, '8. Quản lý tổng không thấy Mở lại tuần');
    else {
      ok(!!moLai, '8. Chủ thấy Mở lại tuần');
      moLai?.click(); await wait(() => txt(the(1)).includes('Chưa chốt'), 40); await sleep(200);
      ok(txt(the(1)).includes('Chưa chốt') && !!$('[data-chot]', the(1)) && txt(the(1)).includes('đã mở lại'), '9. Mở lại → Chưa chốt, có lại nút Chốt, ghi đã mở lại');
      await wait(() => $('#bln-may-chua'), 60); await sleep(200);
      ok(!!$('#bln-may-chua') && !$(`#bln-bang .hm[data-hm="${t1}"]`), '9b. mở lại xong bảng ngày tự tính lại: hết thanh tuần');
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `10. không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  } catch (e) { r.push('LỖI ngoại lệ: ' + (e?.message || e)); }
  xong();
};
