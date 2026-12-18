// Tệp 322: hàng giao bù — kế toán chốt số cuối trên trang Hàng hoá (dòng "Hàng thiếu" dưới phiếu gốc). confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  Dựng: phiếu PXBK thiếu Cam 2 Kg → quản lý soát xong, kế toán soát xong → nhân viên nhận bù 2 → quản lý ✓ Đúng.
//  role=kt / chu: dòng Hàng thiếu 4 bước, đang ở "Kế toán chốt", phiếu nằm trong Việc của tôi; bấm ✓ Đúng → xong; Bỏ chốt → chờ lại;
//                 Số khác… không ghi chú bị chặn; chốt 1 có ghi chú → kho còn nợ 1 (về bước Kho mang sang).
//  role=ql: thấy từng lần nhận bù + "Chờ kế toán chốt", không có nút chốt.
// (Nút và nhãn có thể hiện chữ IN HOA bằng CSS nên các phép so chữ ở đó không phân biệt hoa / thường.)
const duAnh = async (id) => { const { DATA } = await import('../test/data.js'); DATA.delivery_receipt_photos ||= []; DATA.delivery_photo_lines ||= [];
  const L = DATA.delivery_lines.filter((l) => l.invoice_id === id && !DATA.delivery_photo_lines.some((x) => x.line_id === l.id)); if (!L.length) return;
  const pid = 99300 + id; if (!DATA.delivery_receipt_photos.some((p) => p.id === pid)) DATA.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/bk.jpg', created_at: '2026-01-01 08:00:00' });
  L.forEach((l) => DATA.delivery_photo_lines.push({ photo_id: pid, line_id: l.id })); };
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const tran = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const kt = !!me.perms.ke_toan; const laKt = /role=kt/.test(location.search);   // Chủ: "Việc của tôi" là việc trả kho, không nhận việc kế toán
    { const { DATA } = await import('../test/data.js');   // quản lý chỉ thấy phiếu cơ sở mình → gán cơ sở 1 (như flow_ivt2)
      DATA.employee_branches = (DATA.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); if (me.employee_id) DATA.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); }
    // dựng (mượn quyền, trả lại ngay)
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXBK', ship_at: day + ' 08:15', total: 90000, lines: [{ code: 'K1', name: 'Cam thử', unit: 'Kg', qty: 5, price: 10000, amount: 50000 }, { code: 'K2', name: 'Sữa thử', unit: 'Hộp', qty: 4, price: 10000, amount: 40000 }] } });
    const d0 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXBK'); const [l1, l2] = d0.lines.map((l) => l.id);
    await rpc('app_gh_deliv', { p_id: d0.id, p_path: 'gh' + d0.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d0.id, p_lines: [{ id: l1, qty: 3 }, { id: l2, qty: 4 }], p_note: 'thiếu cam' });
    await rpc('app_nh_check', { p_line: l1, p_qty: null, p_note: null }); await rpc('app_nh_check', { p_line: l2, p_qty: null, p_note: null });
    await duAnh(d0.id); await rpc('app_gh_recon_done', { p_id: d0.id });
    await rpc('app_ivt_kt_chon', { p_line: l1, p_qty: null, p_note: null, p_bo: false }); await rpc('app_ivt_kt_chon', { p_line: l2, p_qty: null, p_note: null, p_bo: false });
    await rpc('app_gh_kt_done', { p_id: d0.id });
    const owed = ((await rpc('app_gh_bu_inbox', { p_branch: 1 })).owed || []).find((o) => o.invoice_id === d0.id);
    await rpc('app_gh_bu_receive', { p_branch: 1, p_path: 'gb1/bk1.jpg', p_items: [{ followup_id: owed.followup_id, qty: 2 }] });
    const bi = ((await rpc('app_gh_bu_of', { p_invoice: d0.id }))[0].items || [])[0].id;
    await rpc('app_gh_bu_check', { p_item: bi, p_qty: null, p_note: null });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
    const st = (await rpc('app_gh_bu_of', { p_invoice: d0.id }))[0].status;
    check(st === 'cho', `Quản lý ✓ Đúng xong món thiếu vẫn chờ (chưa trừ nợ tới khi kế toán chốt) (${st})`);

    const H = `#/hang-hoa?cn=1&thang=${day.slice(0, 7)}`;
    const conOf = () => $(`.ivt-con[data-con="thieu"][data-of="${d0.id}"]`);
    await go(H, '#ivt-page');
    let c = conOf();
    check(!!c, 'Phiếu PXBK có dòng "Hàng thiếu" bên dưới');
    check(c && all('.ivt-cb', c).length === 4 && /Kế toán chốt/.test(txt(all('.ivt-cb', c)[3])), `Dòng Hàng thiếu có 4 bước, bước cuối "Kế toán chốt" (${c && all('.ivt-cb', c).map(txt).join(' | ')})`);
    check(c && /bước 4\/4/i.test(txt(c)) && /Đang chờ Kế toán: chốt số hàng giao bù/.test(txt(c)), `Đang ở bước 4/4, chờ Kế toán chốt số hàng giao bù (${txt(c).slice(0, 220)})`);
    const it = c && $(`.bu-kt[data-bi="${bi}"]`, c);
    check(!!it && /Cam thử/.test(txt(it)) && /NV ghi 2/i.test(txt(it)) && /QL thấy 2/i.test(txt(it)) && !!$('img[data-path="gb1/bk1.jpg"]', it), `Lần nhận bù hiện ảnh + nhân viên ghi + quản lý thấy (${txt(it)})`);
    check(it && /Kho còn nợ 2/i.test(txt(it)), `Lần nhận bù ghi "Kho còn nợ 2" (${it && txt(it)})`);
    check(tran(), 'Trang Hàng hoá không tràn ngang');
    if (!kt) {
      check(it && !$('.bu-kt-chon, .bu-kt-khac, .bu-kt-bo', it) && /Chờ kế toán chốt/i.test(txt(it)), 'Quản lý: không có nút chốt, ghi "Chờ kế toán chốt"');
      let blocked = false; try { await rpc('app_gh_bu_kt_chon', { p_item: bi, p_qty: null, p_note: null, p_bo: false }); } catch (e) { blocked = true; }
      check(blocked, 'Quản lý gọi chốt thẳng máy chủ: bị chặn');
    } else {
      const toi = all('#ivt-xem a').find((a) => /Việc của tôi/i.test(txt(a)));
      await go(H + '&xem=toi', '#ivt-page');
      if (laKt) check(!!$(`.ivt-row[data-id="${d0.id}"]`), `Phiếu chờ kế toán chốt giao bù nằm trong "Việc của tôi" (${txt(toi)})`);
      const vk = $(`.ivt-row[data-id="${d0.id}"] .ivt-viec`);
      check(!vk || !/hang-hoa\?id=/.test(vk.getAttribute('href') || ''), `Việc chốt giao bù không dẫn sang trang một phiếu cũ (${vk ? vk.getAttribute('href') : 'không có nút'})`);
      await go(H, '#ivt-page'); c = conOf();
      const nut = $(`.bu-kt[data-bi="${bi}"] .bu-kt-chon`, c);
      check(!!nut && /Đúng 2/i.test(txt(nut)) && !!$(`.bu-kt[data-bi="${bi}"] .bu-kt-khac`, c), `Kế toán thấy nút "✓ Đúng 2" và "Số khác…" (${txt(nut)})`);
      nut.click(); await sleep(1800); await wait('#ivt-page', 60); c = conOf();
      check(c && /Đã xong/i.test(txt(c)) && /Kế toán chốt 2/i.test(txt(c)) && !!$('.bu-kt-bo', c), `Chốt xong: dòng Hàng thiếu "Đã xong", ghi "Kế toán chốt 2", có nút Bỏ chốt (${txt(c).slice(0, 220)})`);
      const row = $(`.ivt-row[data-id="${d0.id}"]`);
      check(/Đang chờ Kế toán: sang IVT bấm Nhập kho/i.test(txt(row && row.querySelector('summary'))), `Phiếu sang bước Nhập kho IVT (${txt(row && row.querySelector('summary')).slice(-120)})`);
      window.confirm = () => true;
      $('.bu-kt-bo', c).click(); await sleep(1800); await wait('#ivt-page', 60); c = conOf();
      check(c && /bước 4\/4/i.test(txt(c)) && !!$('.bu-kt-chon', c), 'Bỏ chốt: về bước 4/4, nút chốt hiện lại');
      $(`.bu-kt[data-bi="${bi}"] .bu-kt-khac`, c).click(); await sleep(400);
      let f = all('dialog[open] form').pop();
      check(!!f && /NV ghi/i.test(txt(f)) && /QL thấy/i.test(txt(f)) && /còn nợ/i.test(txt(f)), `Hộp "Số khác…" hiện kho còn nợ + nhân viên ghi + quản lý thấy (${txt(f).slice(0, 160)})`);
      f.q.value = '1'; f.requestSubmit(); await sleep(500);
      check(/ghi chú/i.test(txt(all('dialog[open] .ql-err').pop())), 'Số khác không ghi chú: bị chặn');
      f.nt.value = 'ảnh chỉ thấy 1 ký'; f.requestSubmit(); const khoa = !!f.querySelector('[type=submit]')?.disabled; f.requestSubmit(); await sleep(1800);
      check(khoa, 'Bấm Lưu: nút Lưu khoá trong lúc đang lưu (không gửi hai lần)'); await wait('#ivt-page', 60); c = conOf();
      check(c && /bước 1\/4/i.test(txt(c)) && /Đang chờ Kho tổng: mang sang Cam thử 1 Kg/.test(txt(c)) && /Kế toán chốt 1/i.test(txt(c)), `Chốt 1: kho còn nợ 1 Kg, về bước Kho mang sang (${txt(c).slice(0, 220)})`);
      // lịch sử phiếu gốc
      await go(`#/hang-hoa/doi-soat?xem=${d0.id}`, '#gh-ds, #gh-his');
      $('#gh-his summary')?.click(); await wait('#gh-his .gh-his-r', 40); await sleep(300);
      check(/Kế toán chốt giao bù Cam thử: 1 Kg/.test(txt($('#gh-his'))) && /Kế toán bỏ chốt giao bù Cam thử/.test(txt($('#gh-his'))), `Lịch sử phiếu gốc có dòng kế toán chốt / bỏ chốt giao bù (${txt($('#gh-his')).slice(0, 300)})`);
      check(/Kế toán chốt 1/i.test(txt($('#gh-bu'))) && !$(`#gh-bu [data-bi="${bi}"] .bu-un`), 'Trang phiếu (khung giao bù): ghi "Kế toán chốt 1", không còn nút Bỏ của quản lý');
      check(/đã xác nhận 1\/2/i.test(txt($('#gh-bu .gh-ch'))), `Khung giao bù: "đã xác nhận" theo số kế toán chốt (1/2), không theo số quản lý (${txt($('#gh-bu .gh-ch'))})`);
      check(tran(), 'Trang phiếu không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'bukt', title: seen.join(' · '), errs: fails });
};
