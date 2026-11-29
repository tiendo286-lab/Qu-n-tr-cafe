// Bài thử chặn bấm trùng ở Phiếu chênh lệch (tệp 208, anh Tiến chốt 29/11): bấm Lưu rồi bấm tiếp ngay → web chỉ gửi máy chủ MỘT lần.
// Chạy: index.html?auto=1&role=chu&script=flow_bt208&tre=300 và test/phone.html?... (tre=300: máy chủ giả trả lời chậm như mạng thật).
// Kết quả: out[].bt208 = { ok, fail }.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const dlg = () => $('dialog[open]');
  const CHI = '#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11&pm=tm';
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1200);
    location.hash = CHI; await sleep(300); await wait('.stc-pay'); await sleep(400); $('.stc-all')?.click(); await sleep(300);
    $('[data-gap="g:183:tm"]').click(); await wait('dialog[open] .stc-gapd', 30); await sleep(200);
    $('[data-act="qc"]', dlg()).click(); await sleep(100);
    const rs = $('[name=reason]', dlg()); rs.value = 'Khách quỵt'; rs.dispatchEvent(new Event('input', { bubbles: true }));
    const want = $('[name=qc_amount]', dlg()).value;
    const sb = $('button[type=submit]', dlg()); const form = $('form', dlg());
    sb.click();
    ok(sb.disabled === true, '1. vừa bấm Lưu thì nút Lưu khoá ngay (đang gửi)');
    form.requestSubmit(); form.requestSubmit();   // bấm / Enter thêm 2 lần khi lần đầu chưa xong
    for (let i = 0; i < 60 && dlg(); i++) await sleep(100);
    ok(!dlg(), '2. gửi xong thì phiếu tự đóng');
    await sleep(600); await wait('.stc-pay'); await sleep(300); $('.stc-all')?.click(); await sleep(300);
    $('[data-gap="g:183:tm"]').click(); await wait('dialog[open] .stc-gapd', 30); await sleep(200);
    const n = (txt($('.stc-gdl', dlg())).match(/quán chịu/g) || []).length;
    ok(n === 1, `3. chỉ ghi MỘT lần Quán chịu ${want} dù bấm 3 lần (thấy ${n})`);
    ok(!txt($('.stc-err', dlg())), '4. không hiện lỗi thừa trên phiếu');
  } catch (e) { (window.__ERR = window.__ERR || []).push('flow_bt208 dừng giữa chừng: ' + (e?.message || e)); bad.push('dừng giữa chừng: ' + (e?.message || e)); }
  out.push({ bt208: { ok: good, fail: bad } });
};
