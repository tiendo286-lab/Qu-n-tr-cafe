// Tệp 324 (anh Tiến 18/12 tối "Sửa cả 4 chỗ"): hàng kho giao bù về cùng chuyến hàng mới. confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  Dựng: phiếu cũ PXHA thiếu Sữa thử 2 Hộp + Đường thử 1 Kg (quản lý + kế toán soát xong) → nhân viên nhận bù Đường 1 (chờ quản lý xác nhận);
//        chuyến mới PXHB: Sữa thử phiếu 12, nhân viên đếm 14 (dư 2 — chính là hàng bù), chưa soát.
//  1. Trước soát: dòng "Hàng thừa" của PXHB chờ Quản lý xem có phải hàng giao bù (không giục Kho tổng làm phiếu); bước ② nhắc; khung quản lý soát có "Ghi số giao bù ›".
//  2. Việc của tôi: quản lý thấy phiếu cũ PXHA (hàng bù Đường chờ xác nhận) dù phiếu còn chờ kho mang Sữa; nút "Xác nhận hàng giao bù ›" mở đúng khung xác nhận.
//     Kế toán: chưa thấy (chưa tới lượt); quản lý xác nhận xong thì kế toán thấy (chốt số hàng giao bù).
//  3. Trang Hàng giao bù: món Sữa thử kho còn nợ có dòng nhắc "có thể chính là hàng bù — đừng ghi lại ở đây" (cả trong ô chọn món sau khi chụp).
//  4. Quản lý ghi 2 là hàng giao bù: hết dòng Hàng thừa; trang soát ghi "Là hàng giao bù của lần nhận trước", không ghi "Hàng thừa — tách"; trang giao bù ghi "quản lý đã ghi 2".
//  4b. (rà soát 324) Nhân viên vẫn ghi nhận bù Sữa 2 ở trang giao bù (trùng) → máy chủ sẽ không tính phần quản lý ghi: hiện lại Hàng thừa,
//      khung ghi số ở trang lần nhận báo "chỉ tính 0"; xoá lần ghi trùng thì trở lại như cũ.
//  5. Soát xong: không tách phiếu hàng thừa, không "món lệch đã sang Kiểm soát"; khung kế toán ghi "đủ như phiếu kho (2 Hộp là hàng giao bù …)".
//  Phiếu cũ còn nợ Cam thử 1 Kg — chuyến mới có Cam thử đủ (không dư) → trang giao bù KHÔNG nhắc ở Cam thử.
// (Nút và nhãn có thể hiện chữ IN HOA bằng CSS nên các phép so chữ ở đó không phân biệt hoa / thường.)
const duAnh = async (id) => { const { DATA } = await import('../test/data.js'); DATA.delivery_receipt_photos ||= []; DATA.delivery_photo_lines ||= [];
  const L = DATA.delivery_lines.filter((l) => l.invoice_id === id && !DATA.delivery_photo_lines.some((x) => x.line_id === l.id)); if (!L.length) return;
  const pid = 99400 + id; if (!DATA.delivery_receipt_photos.some((p) => p.id === pid)) DATA.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/hb.jpg', created_at: '2026-01-01 08:00:00' });
  L.forEach((l) => DATA.delivery_photo_lines.push({ photo_id: pid, line_id: l.id })); };
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const tc = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();   // cả phần đang ẩn (khung bước chưa mở)
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const tran = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const P0 = { ...me.perms };
    const ql = !!me.perms.doi_soat; const kt = !!me.perms.ke_toan; const nv = !!me.perms.chot_ca && !ql && !kt;   // Chủ: perms là Proxy (mọi quyền) — chép bằng {...} ra rỗng nên đọc thẳng
    const laKt = /role=kt/.test(location.search); const laQl = /role=qlt?(&|$)/.test(location.search);
    { const { DATA } = await import('../test/data.js');   // quản lý / nhân viên chỉ thấy cơ sở mình → gán cơ sở 1 (như flow_bukt)
      DATA.employee_branches = (DATA.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); if (me.employee_id) DATA.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); }
    const muon = async (fn) => { Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); try { return await fn(); } finally { for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); } };
    const inbox = async () => (await rpc('app_gh_inbox', { p_branch: null })).rows || [];
    // ---- dựng (mượn quyền, trả lại ngay)
    const { dA, dB, fSua, lb1, lb2, iDuong } = await muon(async () => {
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXHA', ship_at: day + ' 07:00', total: 0, lines: [{ code: 'HS1', name: 'Sữa thử', unit: 'Hộp', qty: 12, price: 0, amount: 0 }, { code: 'HD1', name: 'Đường thử', unit: 'Kg', qty: 6, price: 0, amount: 0 }, { code: 'HC1', name: 'Cam thử', unit: 'Kg', qty: 4, price: 0, amount: 0 }] } });
      const a = (await inbox()).find((r) => r.doc_no === 'PXHA'); const [a1, a2, a3] = a.lines.map((l) => l.id);
      await rpc('app_gh_deliv', { p_id: a.id, p_path: 'gh' + a.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: a.id, p_lines: [{ id: a1, qty: 10 }, { id: a2, qty: 5 }, { id: a3, qty: 3 }], p_note: 'thiếu' });
      for (const x of [a1, a2, a3]) await rpc('app_nh_check', { p_line: x, p_qty: null, p_note: null });
      await duAnh(a.id); await rpc('app_gh_recon_done', { p_id: a.id });
      for (const x of [a1, a2, a3]) await rpc('app_ivt_kt_chon', { p_line: x, p_qty: null, p_note: null, p_bo: false });
      await rpc('app_gh_kt_done', { p_id: a.id });
      const owed = ((await rpc('app_gh_bu_inbox', { p_branch: 1 })).owed || []).filter((o) => o.invoice_id === a.id);
      const fs = owed.find((o) => o.name === 'Sữa thử'); const fd = owed.find((o) => o.name === 'Đường thử');
      await rpc('app_gh_bu_receive', { p_branch: 1, p_path: 'gb1/hb1.jpg', p_items: [{ followup_id: fd.followup_id, qty: 1 }] });
      const it = (((await rpc('app_gh_bu_of', { p_invoice: a.id })).find((f) => f.name === 'Đường thử') || {}).items || [])[0];
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXHB', ship_at: day + ' 09:00', total: 0, lines: [{ code: 'HS1', name: 'Sữa thử', unit: 'Hộp', qty: 12, price: 0, amount: 0 }, { code: 'HC1', name: 'Cam thử', unit: 'Kg', qty: 3, price: 0, amount: 0 }] } });
      const b = (await inbox()).find((r) => r.doc_no === 'PXHB'); const [b1, b2] = b.lines.map((l) => l.id);
      await rpc('app_gh_deliv', { p_id: b.id, p_path: 'gh' + b.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: b.id, p_lines: [{ id: b1, qty: 14 }, { id: b2, qty: 3 }], p_note: 'sữa dư 2' });
      await duAnh(b.id);
      return { dA: a, dB: b, fSua: fs, lb1: b1, lb2: b2, iDuong: it && it.id };
    });
    const H = `#/hang-hoa?cn=1&thang=${day.slice(0, 7)}`;
    const GBP = '#/hang-hoa/giao-bu?cn=1';
    const thuaB = () => $(`.ivt-con[data-con="thua"][data-of="${dB.id}"]`);
    const rowB = () => $(`.ivt-row[data-id="${dB.id}"]`);
    const duSua = () => { const r = all('#gb-owed .gh-li').find((x) => /Sữa thử/.test(txt(x))); return r && $('.gb-du', r); };

    // ---- 1. trước soát: có thể là hàng giao bù
    if (!nv) {
      await go(H, '#ivt-page');
      const c = thuaB();
      check(!!c && /Đang chờ Quản lý/.test(txt(c)) && /có phải hàng kho giao bù/.test(txt(c)) && !/Kho tổng/.test(txt(c)), `Dòng Hàng thừa của chuyến mới chờ Quản lý xem có phải hàng giao bù, không giục Kho tổng (${txt(c).slice(0, 220)})`);
      check(!!c && /Sữa thử 2 Hộp \(có thể là hàng giao bù\)/.test(txt(c)), `Món thừa ghi "(có thể là hàng giao bù)" (${txt(c).slice(0, 160)})`);
      check(/có thể là hàng giao bù/.test(tc($('.ivt-p[data-p="nhan"] .ivt-pt', rowB()))), `Bước ② nhắc có thể là hàng giao bù (${tc($('.ivt-p[data-p="nhan"] .ivt-pt', rowB()))})`);
      if (ql) {
        const n = $('.ql-soat .ql-gb-nhac', rowB());
        check(!!n && /Sữa thử thừa 2 Hộp/.test(tc(n)) && new RegExp(`id=${dB.id}`).test($('a', n)?.getAttribute('href') || ''), `Khung quản lý soát nhắc "Ghi số giao bù ›" sang trang lần nhận (${tc(n).slice(0, 160)})`);
        check(!!n && /không phải thì cứ soát bình thường/.test(tc(n)) && !/ghi 0/.test(tc(n)), `Nhắc không bảo "ghi 0" (ghi 0 thì nhắc vẫn còn) — không phải hàng bù thì cứ soát (${tc(n).slice(0, 260)})`);
        const tg = $('.ql-soat .ql-gb-tag', rowB());
        check(!!tg && /có thể là hàng giao bù/i.test(tc(tg)), `Danh sách món lệch của khung soát: Sữa thử có nhãn "có thể là hàng giao bù" (${tc(tg)})`);
      }
      check(tran(), 'Trang Hàng hoá không tràn ngang');
    }
    // ---- 2. Việc của tôi
    if (laQl || laKt) {
      await go(H + '&xem=toi', '#ivt-page');
      const rA = $(`.ivt-row[data-id="${dA.id}"]`);
      if (laQl) {
        check(!!rA, 'Quản lý: phiếu cũ còn món kho nợ, có hàng bù chờ xác nhận → nằm trong Việc của tôi');
        check(!!rA && /Đang chờ Kho tổng: .*· Quản lý.*: xác nhận hàng kho giao bù/i.test(txt($('summary', rA))), `Dòng phiếu ghi cả Kho tổng lẫn Quản lý đang chờ (${txt(rA && $('summary', rA)).slice(-160)})`);
        const v = rA && $('.ivt-viec', rA);
        check(!!v && /Xác nhận hàng giao bù/i.test(tc(v)) && new RegExp(`doi-soat\\?xem=${dA.id}`).test(v.getAttribute('href') || ''), `Nút "Xác nhận hàng giao bù ›" mở trang phiếu cũ (${v ? tc(v) + ' ' + v.getAttribute('href') : 'không có nút'})`);
        if (v) { await go(v.getAttribute('href'), '#gh-ds'); await wait('#gh-bu', 40);
          check(!!$(`#gh-bu [data-bi="${iDuong}"] .bu-ok`), 'Bấm nút: tới khung "Hàng giao bù của phiếu này", có nút ✓ Đúng cho lần nhận bù Đường'); }
      } else {
        check(!rA, 'Kế toán: phiếu cũ chưa vào Việc của tôi (hàng bù còn chờ quản lý xác nhận)');
        await muon(() => rpc('app_gh_bu_check', { p_item: iDuong, p_qty: null, p_note: null }));
        await go(H + '&xem=toi', '#ivt-page'); const r2 = $(`.ivt-row[data-id="${dA.id}"]`);
        check(!!r2 && /Kế toán: chốt số hàng giao bù/i.test(txt($('summary', r2))), `Quản lý xác nhận xong → kế toán thấy phiếu trong Việc của tôi (chốt số hàng giao bù) (${txt(r2 && $('summary', r2)).slice(-140)})`);
        check(!r2 || !$('.ivt-viec', r2) || !/hang-hoa\?id=/.test($('.ivt-viec', r2).getAttribute('href') || ''), 'Việc chốt hàng bù không dẫn sang trang một phiếu cũ');
      }
    }
    // ---- 3. trang Hàng giao bù: nhắc đừng ghi lại
    await go(GBP, '#gb-page');
    let du = duSua();
    check(!!du && /PXHB/.test(txt(du)) && /2 Hộp dư trùng món này/.test(txt(du)) && /đừng ghi lại/.test(txt(du)), `Trang Hàng giao bù: món Sữa thử có dòng nhắc chuyến mới dư 2 — đừng ghi lại (${txt(du)})`);
    check(!!du && /kho mang bù riêng thì vẫn ghi/.test(txt(du)), `Dòng nhắc nói rõ: kho mang bù riêng thì vẫn ghi (${txt(du)})`);
    const rCam = all('#gb-owed .gh-li').find((x) => /Cam thử/.test(txt(x)));
    check(!!rCam && !$('.gb-du', rCam), `Món kho còn nợ có trong chuyến mới nhưng không dư (Cam thử) → không có dòng nhắc (${rCam ? txt(rCam) : 'không thấy dòng Cam thử'})`);
    if ($('#gb-shot')) {
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30; cv.getContext('2d').fillRect(0, 0, 20, 20);
      const bl = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg'));
      const inp = $('#gb-shot'); const dt = new DataTransfer(); dt.items.add(new File([bl], 'a.jpg', { type: 'image/jpeg' })); inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true })); await wait('#gb-pick .gh-pickc', 50); await sleep(400);
      const r = all('#gb-pick .gh-sel').find((x) => /Sữa thử/.test(txt(x)));
      check(!!r && /đừng ghi lại/.test(txt($('.gb-du', r))), `Ô chọn món sau khi chụp cũng nhắc ở Sữa thử (${txt(r && $('.gb-du', r))})`);
      $('#gb-pc')?.click(); await sleep(200);
    }
    check(tran(), 'Trang Hàng giao bù không tràn ngang');

    // ---- 4. quản lý ghi 2 là hàng giao bù
    await muon(() => rpc('app_gh_bu_link_set', { p_line: lb1, p_followup: fSua.followup_id, p_qty: 2 }));
    await go(GBP, '#gb-page'); du = duSua();
    check(!!du && /quản lý đã ghi 2 Hộp là hàng bù/.test(txt(du)), `Sau khi quản lý ghi: trang giao bù ghi "quản lý đã ghi 2 Hộp là hàng bù" (${txt(du)})`);
    if (!nv) {
      await go(H, '#ivt-page');
      check(!thuaB(), `Ghi 2 là hàng giao bù → không còn dòng Hàng thừa (${txt(thuaB()).slice(0, 160)})`);
      check(!/Thừa/.test(tc($('.ivt-p[data-p="nhan"] .ivt-pt', rowB()))), `Bước ② không còn ghi "Thừa" (${tc($('.ivt-p[data-p="nhan"] .ivt-pt', rowB()))})`);
      check(/Hàng giao bù của lần nhận trước/.test(tc($('.ivt-p[data-p="nhan"] [data-hop="gb"]', rowB()))), 'Bước ②: khung "Hàng giao bù của lần nhận trước"');
      if (ql) {
        const s = $('.ql-soat', rowB());
        check(!!s && !$('.ql-gb-nhac', s) && /Sữa thử 2 Hộp/.test(tc($('.ql-gb-tom', s))) && !/Hàng thừa/.test(tc($('.ql-sum', s))), `Khung quản lý soát: hết nhắc, ghi "Là hàng giao bù của lần nhận trước: Sữa thử 2 Hộp", không còn "Hàng thừa" (${tc(s && $('.ql-sum', s))})`);
        check(/2 Hộp là hàng giao bù/i.test(tc(s && $('.ql-gb-tag', s))), `Danh sách món lệch: Sữa thử có nhãn "→ 2 Hộp là hàng giao bù" (${tc(s && $('.ql-gb-tag', s))})`);
        await go(`#/hang-hoa/doi-soat?ds=${dB.id}`, '#gh-ds');
        check(/Sữa thử 2 Hộp/.test(txt($('#gh-gb-tom'))) && !/Hàng thừa/.test(txt($('.ds-sum'))), `Trang soát: phần tóm tắt ghi "Là hàng giao bù…: Sữa thử 2 Hộp", không còn "Hàng thừa — tách" (${txt($('.ds-sum'))})`);
        check(/2 Hộp là hàng giao bù/i.test(txt($('.ds-gb-tag'))), `Trang soát: dòng Sữa thử có nhãn "→ 2 Hộp là hàng giao bù của lần nhận trước" (${txt($('.ds-gb-tag'))})`);
        check(tran(), 'Trang soát không tràn ngang');
      }
    }
    // ---- 4b. nhân viên vẫn ghi nhận bù Sữa 2 (trùng với phần quản lý đã ghi) → máy chủ sẽ không tính phần quản lý ghi
    const ph2 = await muon(() => rpc('app_gh_bu_receive', { p_branch: 1, p_path: 'gb1/hb2.jpg', p_items: [{ followup_id: fSua.followup_id, qty: 2 }] }));
    if (!nv) {
      await go(H, '#ivt-page');
      check(!!thuaB() && /Kho tổng/.test(txt(thuaB())) && /Sữa thử 2 Hộp/.test(txt(thuaB())), `Nhân viên ghi trùng hàng bù → hiện lại dòng Hàng thừa Sữa thử 2 Hộp chờ Kho tổng (${txt(thuaB()).slice(0, 200)})`);
      if (ql) {
        check(/Hàng thừa/.test(tc($('.ql-soat .ql-sum', rowB()))) && !$('.ql-soat .ql-gb-tom', rowB()), `Khung quản lý soát: lại ghi là Hàng thừa, không ghi "Là hàng giao bù" (${tc($('.ql-soat .ql-sum', rowB()))})`);
        await go(`#/hang-hoa?id=${dB.id}`, '#hh-bu');
        check(/Đã ghi 2/.test(txt($('#hh-bu'))) && /chỉ tính 0/.test(txt($('#hh-bu'))), `Trang lần nhận: khung ghi số báo "Đã ghi 2 — … chỉ tính 0 là giao bù" (${txt($('#hh-bu')).slice(0, 300)})`);
        check(tran(), 'Trang lần nhận không tràn ngang');
      }
    }
    await muon(() => rpc('app_gh_bu_del', { p_photo: ph2 }));
    if (!nv) { await go(H, '#ivt-page'); check(!thuaB(), 'Xoá lần ghi trùng → trở lại: không còn dòng Hàng thừa'); }
    // ---- 5. soát xong: không tách, không "món lệch"
    const kq = await muon(async () => { for (const l of (await inbox()).find((r) => r.id === dB.id).lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
      const r = await rpc('app_gh_recon_done', { p_id: dB.id });
      for (const id of [lb1, lb2]) await rpc('app_ivt_kt_chon', { p_line: id, p_qty: null, p_note: null, p_bo: false }); return r; });
    check(!!kq && kq.tach === 0 && !kq.tach_id && kq.hd_bs === 0, `Xác nhận xong: máy chủ không tách món nào, không chờ hoá đơn bổ sung (${JSON.stringify(kq)})`);
    if (!nv) {
      await go(`#/hang-hoa/doi-soat?xem=${dB.id}`, '#gh-ds');
      check(!!$('#gh-ds .alert.ok') && !/món lệch đã sang Kiểm soát/.test(txt($('#gh-ds .alert.ok'))) && !$('#gh-split-to'), `Soát xong: không tách phiếu hàng thừa, không ghi "món lệch đã sang Kiểm soát" (${txt($('#gh-ds .alert.ok'))})`);
      await go(H, '#ivt-page');
      check(!thuaB(), 'Danh sách: không có dòng Hàng thừa cho chuyến mới');
      const k = $('.ivt-p[data-p="kt"]', rowB());
      check(!!k && /đủ như phiếu kho \(2 Hộp là hàng giao bù của lần nhận trước\)/.test(tc(k)), `Khung kế toán: Sữa thử "đủ như phiếu kho (2 Hộp là hàng giao bù …)" (${tc(k && $('.kt-kq', k))})`);
      check(!!k && /Sữa thử 2 Hộp/.test(tc($('.kt-gb-tom', k))) && !/Hàng thừa, kho làm thêm phiếu IVT/.test(tc($('.kt-sum', k))), `Khung kế toán: ghi Sữa thử 2 Hộp là hàng giao bù, không ghi là hàng thừa (${tc(k && $('.kt-sum', k))})`);
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'hb324', title: `${seen.length} ý đạt · ` + seen.join(' · '), errs: fails });
};
