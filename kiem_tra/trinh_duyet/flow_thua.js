// Tệp 211: hàng thừa tự tách thành phiếu nhận chưa có phiếu xuất. role=chu (confirm=1), index.html + test/phone.html. Không dùng dữ liệu thật.
// Phiếu Cam 5 (nhận 6), Sữa 2 (nhận 2) + món ngoài phiếu 2 → quản lý Xác nhận xong → phiếu gốc ghi "đã chuyển", có phiếu tách (2 món, đã đối soát),
// Kiểm soát không có "chờ hoá đơn bổ sung", Phiếu xuất › Cần ghép có dòng "hàng thừa tách từ phiếu …"; mở lại đối soát phiếu gốc thì phiếu tách bị gỡ.
// (Nhãn hiện chữ IN HOA bằng CSS nên các phép so chữ không phân biệt hoa / thường.)
// tệp 255: xác nhận xong phải đủ ảnh từng món nhận được — phần dựng gắn ảnh cho món chưa có
const duAnh = async (id) => { const { DATA } = await import('../test/data.js'); DATA.delivery_receipt_photos ||= []; DATA.delivery_photo_lines ||= [];
  const L = DATA.delivery_lines.filter((l) => l.invoice_id === id && !DATA.delivery_photo_lines.some((x) => x.line_id === l.id)); if (!L.length) return;
  const pid = 99000 + id; if (!DATA.delivery_receipt_photos.some((p) => p.id === pid)) DATA.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/dung255.jpg', created_at: '2026-01-01 08:00:00' });
  L.forEach((l) => DATA.delivery_photo_lines.push({ photo_id: pid, line_id: l.id })); };
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = (l) => check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, l + ' không tràn ngang');
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); me.perms.ke_toan = true;
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXTHUA', ship_at: day + ' 08:15', total: 70000, lines: [{ code: 'H1', name: 'Cam thử', unit: 'Kg', qty: 5, price: 10000, amount: 50000 }, { code: 'H2', name: 'Sữa thử', unit: 'Hộp', qty: 2, price: 10000, amount: 20000 }] } });
    const d0 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXTHUA'); const [l1, l2] = d0.lines.map((l) => l.id); const id = d0.id;
    const [ex] = await rpc('app_gh_extra_add', { p_id: id, p_lines: [{ name: 'Món dư thử', unit: 'Hộp', qty: 2 }] });
    await rpc('app_gh_photo_add', { p_id: id, p_path: 'gh' + id + '/p1.jpg', p_lines: [l1, l2, ex] });
    await rpc('app_gh_deliv', { p_id: id, p_path: 'gh' + id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: id, p_lines: [{ id: l1, qty: 6 }, { id: l2, qty: 2 }, { id: ex, qty: 2 }], p_note: 'Cam thử: phiếu 5, nhận 6 — kho giao dư' });
    for (const l of [l1, l2, ex]) await rpc('app_nh_check', { p_line: l, p_qty: null, p_note: null });

    // ---- quản lý xác nhận xong
    await go('#/hang-hoa/doi-soat?ds=' + id, '#gh-done');
    check(/Hàng thừa — tách thành phiếu nhận chưa có phiếu xuất/i.test(txt($('.ds-sum'))) && !/Chờ hoá đơn bổ sung/i.test(txt($('.ds-sum'))), 'Trước khi xác nhận: báo "Hàng thừa — tách thành phiếu nhận chưa có phiếu xuất", không còn "Chờ hoá đơn bổ sung"');
    $('#gh-done').click(); await sleep(2500);
    // ---- phiếu gốc
    await go('#/hang-hoa/doi-soat?xem=' + id, '#gh-ds .page-head');
    check(!!$('#gh-split-to'), 'Phiếu gốc: có dòng "Hàng thừa của phiếu này đã tách…"');
    check(all('.ds-split-tag').length === 2 && /đã chuyển 1 Kg/i.test(txt($('#gh-ds'))) && /đã chuyển 2 Hộp/i.test(txt($('#gh-ds'))), 'Phiếu gốc: 2 món thừa ghi "→ đã chuyển 1 Kg / 2 Hộp"');
    noOverflow('Phiếu gốc');
    const spId = Number((($('#gh-split-to')?.getAttribute('href') || '').match(/xem=(\d+)/) || [])[1]);
    // ---- phiếu tách
    await go('#/hang-hoa/doi-soat?xem=' + spId, '#gh-ds .page-head');
    const t2 = txt($('#gh-ds'));
    check(!!$('#gh-split-from') && /PXTHUA/.test(txt($('#gh-split-from'))), 'Phiếu tách: ghi "tách từ hàng thừa của phiếu PXTHUA"');
    check(/2 món/.test(t2) && /Cam thử/.test(t2) && /Món dư thử/.test(t2) && /Đã xác nhận đối soát xong/i.test(t2), 'Phiếu tách: 2 món (Cam 1, Món dư 2), đã đối soát sẵn');
    check(!all('#gh-ds .gh-fix, #gh-ds .gh-one, #gh-ds #gh-done').length, 'Phiếu tách: quản lý không phải soát lần hai');
    // ---- Đối soát: phiếu tách không nằm trong Chờ đối soát
    await go('#/hang-hoa/doi-soat', '#hh-list');
    check(!all('.hh-card').some((c) => /ĐỐI SOÁT ›/i.test(txt(c)) && /Chưa có hoá đơn/i.test(txt(c))), 'Chờ đối soát: không có phiếu tách');
    // ---- Kiểm soát: không có "chờ hoá đơn bổ sung"
    await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap');
    check(!all('.ks-row').some((x) => /Cam thử|Món dư thử/.test(txt(x))), 'Kiểm soát: hàng thừa không nằm ở "Chờ hoá đơn bổ sung"');
    // ---- Phiếu xuất: khung Cần ghép
    await go('#/hang-hoa/phieu-xuat?cn=1', '.px-need, .px-wrap, .page-head'); await sleep(600);
    const row = all('.px-nrow').find((x) => /PXTHUA/.test(txt(x)));
    check(!!row && /hàng thừa tách từ phiếu PXTHUA/i.test(txt(row)) && /2 món/.test(txt(row)), 'Phiếu xuất › Cần ghép: có dòng "hàng thừa tách từ phiếu PXTHUA · 2 món"');
    check(!!row?.querySelector('.px-merge'), 'Kế toán có nút "Ghép phiếu xuất"');
    noOverflow('Phiếu xuất');
    // ---- mở lại đối soát phiếu gốc: phiếu tách bị gỡ; xác nhận lại: đúng một phiếu tách
    await rpc('app_gh_recon_reopen', { p_id: id });
    await go('#/hang-hoa/phieu-xuat?cn=1', '.page-head'); await sleep(600);
    check(!all('.px-nrow').some((x) => /PXTHUA/.test(txt(x))), 'Mở lại đối soát phiếu gốc: phiếu tách bị gỡ khỏi Cần ghép');
    await duAnh(id); const r = await rpc('app_gh_recon_done', { p_id: id });
    await go('#/hang-hoa/phieu-xuat?cn=1', '.page-head'); await sleep(600);
    check(r.tach === 2 && all('.px-nrow').filter((x) => /PXTHUA/.test(txt(x))).length === 1, 'Xác nhận lại: đúng MỘT phiếu tách');
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'thua', title: seen.join(' · '), errs: fails });
};
