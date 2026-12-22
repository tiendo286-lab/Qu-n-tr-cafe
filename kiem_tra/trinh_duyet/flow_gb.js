// Tệp 210: nhận hàng giao bù. confirm=1, index.html + test/phone.html. Không dùng dữ liệu thật.
//  role=chu / ql: dựng phiếu thiếu 2 món → đối soát xong → tab Giao bù (kho còn nợ theo phiếu gốc, chụp → tick → lưu, số còn nợ giảm)
//                 → Đối soát có nhãn "Có hàng giao bù chờ xác nhận" → phiếu gốc: ✓ Đúng → đủ thì món đóng; phần đối soát lần đầu không mở lại → Kiểm soát ghi đã nhận giao bù.
// (Nhãn và menu hiện chữ IN HOA bằng CSS nên các phép so chữ ở đó không phân biệt hoa / thường.)
//  role=nv: thấy tab Giao bù (không có quyền đối soát): danh sách + nút nhận; không có nút xác nhận.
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
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const shoot = async () => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 20);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg'));
    const inp = $('#gb-shot'); const dt = new DataTransfer(); dt.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true })); await wait('#gb-pick .gh-pickc', 50); await sleep(400);
  };
  const rowOf = (name) => all('#gb-pick .gh-sel').find((r) => txt(r).includes(name));
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const boss = !!me.perms.doi_soat;
    await (async () => { if (me.role !== 'ql' || !me.employee_id) return; const { DATA: E } = await import('../test/data.js'); E.employee_branches ||= [];   // tệp 330: quản lý chỉ làm ở quán được giao — bài dựng phiếu ở LHP nên gán quản lý thử cho LHP
      if (!E.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) E.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); })();
    // dựng: phiếu thiếu Cam 2 Kg, Sữa 2 Hộp, đã đối soát xong (mượn quyền để dựng, trả lại ngay)
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXGB', ship_at: day + ' 08:15', total: 0, lines: [{ code: 'G1', name: 'Cam thử', unit: 'Kg', qty: 5, price: 0, amount: 0 }, { code: 'G2', name: 'Sữa thử', unit: 'Hộp', qty: 4, price: 0, amount: 0 }] } });
    const d0 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXGB'); const [l1, l2] = d0.lines.map((l) => l.id);
    await rpc('app_gh_deliv', { p_id: d0.id, p_path: 'gh' + d0.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d0.id, p_lines: [{ id: l1, qty: 3 }, { id: l2, qty: 2 }], p_note: 'thiếu' });
    await rpc('app_nh_check', { p_line: l1, p_qty: null, p_note: null }); await rpc('app_nh_check', { p_line: l2, p_qty: null, p_note: null });
    await duAnh(d0.id); await rpc('app_gh_recon_done', { p_id: d0.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // ---- trang Nhận hàng dẫn sang Giao bù
    await go('#/hang-hoa/nhan?cn=1', '#ivt-page');   // 18/12: đường cũ tự sang trang Hàng hoá (theo phiếu IVT)
    check(/Kho còn nợ 2 món/.test(($('#hh-bu-link, #hh-owed')?.textContent || '').replace(/\s+/g, ' ')), `Trang Hàng hoá có dòng "Kho còn nợ 2 món … nhận hàng giao bù" (${$('#hh-bu-link, #hh-owed')?.textContent || 'không có'})`);
    // ---- tab Giao bù
    await go('#/hang-hoa/giao-bu?cn=1', '#gb-page');
    const owedTxt = txt($('#gb-owed'));
    check(/Phiếu PXGB/.test(owedTxt) && /Cam thử/.test(owedTxt) && /còn thiếu 2 Kg/.test(owedTxt) && /Sữa thử/.test(owedTxt), 'Tab Giao bù: kho còn nợ xếp theo phiếu gốc, đủ 2 món');
    // 30/11 (Hàng hoá một trang): menu chỉ còn mục Nhận hàng hoá; giao bù mở từ trang đó (kho còn nợ / trang một lần nhận)
    if (boss) check(!!$('a[href="#/hang-hoa"]') && !all('a.item').some((a) => /giao-bu/.test(a.getAttribute('href') || '')), 'Menu có mục Nhận hàng hoá (không còn mục Giao bù riêng)');
    check(!!$('#gb-shot'), 'Có nút Nhận hàng giao bù');
    await shoot();
    let r = rowOf('Cam thử'); r.querySelector('.gh-c').click(); await sleep(200);
    check(r.querySelector('.gh-q').value === '2', 'Tick món: số tự điền = số còn thiếu (2)');
    { const r0 = document.createRange(); r0.selectNodeContents($('#gb-ps'));   // rà soát 18/12 (anh Tiến xem ví dụ): nút Lưu không xuống 2 dòng trên điện thoại — đếm số dòng chữ trong nút
      const t = [...r0.getClientRects()].map((x) => x.top).sort((a, b) => a - b); const n = t.filter((v, i) => !i || v - t[i - 1] > 5).length;
      check(/1\/4 món/i.test(txt($('#gb-ps'))) && n === 1, `Nút "Lưu ảnh · 1/4 món" nằm một dòng (${n} dòng)`); }
    type(r.querySelector('.gh-q'), '3'); await sleep(200); $('#gb-ps').click(); await sleep(600);
    check(/kho chỉ còn nợ 2/.test(txt($('#gb-pick .gh-err'))), 'Ghi quá số còn nợ: bị chặn');
    type(r.querySelector('.gh-q'), '1.5'); await sleep(200); $('#gb-ps').click(); await sleep(2500);
    await wait('#gb-mine', 60);
    check(/còn thiếu 0,5 Kg/.test(txt($('#gb-owed'))) && /đã nhận bù 1,5\/2/.test(txt($('#gb-owed'))), 'Lưu 1,5: số còn nợ giảm còn 0,5 (' + txt($('#gb-owed')).slice(0, 120) + ')');
    check(/Cam thử/.test(txt($('#gb-mine'))) && !!$('#gb-mine .gb-del'), 'Khung "Đã nhận bù hôm nay" có món vừa nhận + nút Xoá');
    check(/— chờ quản lý xác nhận$/.test(txt($('#gb-mine > b'))), `Chưa ai xác nhận: tiêu đề "Đã nhận bù hôm nay — chờ quản lý xác nhận" (${txt($('#gb-mine > b'))})`);
    await shoot(); r = rowOf('Sữa thử'); r.querySelector('.gh-c').click(); await sleep(200); $('#gb-ps').click(); await sleep(2500);
    check(!/Sữa thử/.test(txt($('#gb-owed'))), 'Nhận đủ Sữa: không còn trong danh sách nợ');
    check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Tab Giao bù không tràn ngang');

    if (!boss) {
      let blocked = false; try { await rpc('app_gh_bu_check', { p_item: 1, p_qty: null, p_note: null }); } catch (e) { blocked = true; }
      check(blocked, 'Nhân viên không xác nhận được giao bù');
      check(!all('a').some((a) => /Xác nhận hàng giao bù/.test(txt(a))), 'Nhân viên không có lối sang xác nhận');
      // rà soát 18/12: quản lý xác nhận 1 trong 2 lần nhận → tiêu đề đếm món còn chờ (mượn quyền quản lý để dựng, trả lại ngay)
      const P1 = { ...me.perms }; me.perms.doi_soat = true;
      const fS = (await rpc('app_gh_bu_of', { p_invoice: d0.id })).find((f) => f.name === 'Sữa thử');
      await rpc('app_gh_bu_check', { p_item: fS.items[0].id, p_qty: null, p_note: null });
      for (const k of Object.keys(me.perms)) if (!(k in P1)) delete me.perms[k]; Object.assign(me.perms, P1);
      await go('#/hang-hoa/giao-bu?cn=1', '#gb-mine');
      const hd = txt($('#gb-mine > b'));
      check(/— còn 1 món chờ quản lý xác nhận$/.test(hd) && all('#gb-mine .pill.ok').length === 1, `Quản lý xác nhận 1/2: tiêu đề "còn 1 món chờ quản lý xác nhận", 1 dấu ✓ (${hd})`);
    } else {
      // ---- Đối soát: phiếu gốc hiện lại
      await go('#/hang-hoa/cu?xem=toi', '#hh-list');   // 18/12: thẻ theo lần nhận ở danh sách cũ dự phòng
      const bc = all('.hh-card').find((c) => /PXGB/.test(txt(c)));
      check(!!bc && /2 món giao bù .*chờ quản lý xác nhận/i.test(txt(bc)), 'Việc của tôi: phiếu gốc có dòng "2 món giao bù — chờ quản lý xác nhận"');
      [...bc.querySelectorAll('.hh-act a')].find((a) => /XÁC NHẬN GIAO BÙ/i.test(txt(a)))?.click(); await wait('#gh-bu', 80); await sleep(900);
      check(!!$('#gh-bu') && all('#gh-bu .bu-it').length === 2, 'Phiếu gốc: khung Hàng giao bù có 2 lần nhận');
      check(!all('#gh-ds .gh-fix, #gh-ds .gh-one, #gh-ds .gh-un, #gh-ds .gh-all').length, 'Phần đối soát lần đầu không có nút sửa (không mở lại)');
      const fu = (name) => all('#gh-bu .bu-f').find((f) => txt(f).includes(name));
      fu('Sữa thử').querySelector('.bu-ok').click(); await sleep(900);
      check(/chờ kế toán chốt/i.test(txt(fu('Sữa thử'))) && !/đã bù đủ/i.test(txt(fu('Sữa thử'))), 'Sữa: ✓ Đúng → "chờ kế toán chốt" (tệp 322: số quản lý chưa trừ nợ)');
      fu('Cam thử').querySelector('.bu-ok').click(); await sleep(900);
      check(/đã xác nhận 1,5\/2/i.test(txt(fu('Cam thử'))), 'Cam bù 1,5/2: xác nhận xong vẫn còn chờ phần thiếu');
      fu('Cam thử').querySelector('.bu-un').click(); await sleep(900);
      check(!!fu('Cam thử').querySelector('.bu-ok'), 'Bỏ xác nhận: nút ✓ Đúng hiện lại');
      check(/^Sai — tôi thấy là…$/i.test(txt(fu('Cam thử').querySelector('.bu-fix'))), `Nút giao bù cùng chữ với màn soát: "Sai — tôi thấy là…" (${txt(fu('Cam thử').querySelector('.bu-fix'))})`);
      fu('Cam thử').querySelector('.bu-fix').click(); await sleep(300);
      let f = all('dialog[open] form').pop();
      check(/Sai — tôi thấy là/i.test(txt(f.querySelector('h2'))) && /Số tôi thấy/.test(txt(f)) && /kế toán/i.test(txt(f)) && /chốt số cuối/.test(txt(f)) && !/dùng luôn/.test(txt(f)) && /Lưu số tôi thấy/i.test(txt(f.querySelector('button[type="submit"]'))) && !/Số đúng|Lưu số đúng/.test(txt(f)), `Hộp giao bù: "Số tôi thấy", kế toán chốt số cuối (tệp 322) (${txt(f).slice(0, 200)})`); f.q.value = '1'; f.requestSubmit(); await sleep(500);
      check(/Ghi chú|ghi chú/.test(txt(all('dialog[open] .gh-err').pop())), 'Sửa số không ghi chú: bị chặn');
      f.nt.value = 'đếm lại còn 1 ký'; f.requestSubmit(); await sleep(900);
      check(/QL thấy 1/i.test(txt(fu('Cam thử'))) && /đếm lại còn 1 ký/.test(txt(fu('Cam thử'))), 'Số khác có ghi chú: hiện "QL thấy 1" + ghi chú');
      check(/✓ Đã xác nhận đối soát xong/.test(txt($('#gh-ds'))), 'Phiếu gốc vẫn là "Đã xác nhận đối soát xong"');
      check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Trang phiếu không tràn ngang');
      // lịch sử
      $('#gh-his summary')?.click(); await wait('#gh-his .gh-his-r', 40); await sleep(300);
      check(/Nhận hàng giao bù Cam thử: 1,5 Kg/.test(txt($('#gh-his'))) && /Quản lý đếm lại giao bù Cam thử: 1,5 → 1 Kg/.test(txt($('#gh-his'))) && !/sửa số/i.test(txt($('#gh-his'))), 'Lịch sử phiếu gốc có dòng nhận bù + quản lý đếm lại giao bù (không còn chữ "sửa số")');
      // tab Giao bù: Cam còn nợ 1
      await go('#/hang-hoa/giao-bu?cn=1', '#gb-page');
      check(/Cam thử/.test(txt($('#gb-owed'))) && /còn thiếu 1 Kg/.test(txt($('#gb-owed'))), 'Sau khi quản lý sửa còn 1: tab Giao bù báo còn thiếu 1 Kg');
      { const hd = txt($('#gb-mine > b'));   // rà soát 18/12 (anh Tiến xem ví dụ): xác nhận hết thì tiêu đề không còn ghi "chờ"
        check(/— quản lý đã xác nhận$/.test(hd) && !/chờ/.test(hd), `Quản lý xác nhận hết: tiêu đề "Đã nhận bù hôm nay — quản lý đã xác nhận" (${hd})`); }
      // Kiểm soát — tệp 322: kế toán chốt số giao bù (trang Hàng hoá) thì món Sữa mới xong
      me.perms.ke_toan = true;
      for (const fz of await rpc('app_gh_bu_of', { p_invoice: d0.id })) for (const x of (fz.items || [])) if (x.checked_at && !x.kt_at) await rpc('app_gh_bu_kt_chon', { p_item: x.id, p_qty: null, p_note: null, p_bo: false });
      await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap');
      const ks = txt($('.ks-wrap'));
      check(/đã nhận hàng giao bù/.test(ks), 'Kiểm soát: món Sữa ghi "đã nhận hàng giao bù"');
      check(/đã nhận bù 1\/2 Kg/.test(ks), 'Kiểm soát: món Cam ghi "đã nhận bù 1/2 Kg"');
      const camRow = all('.ks-row').find((x) => /Cam thử/.test(txt(x)));
      // tệp 337 (anh Tiến 22/12 duyệt): kế toán đã chốt mọi lần nhận bù mà còn thiếu → chỉ còn nút "Huỷ phần còn lại…" (không ghép tay, không Huỷ cả món)
      check(camRow && !camRow.querySelector('button.ks-bu') && ![...camRow.querySelectorAll('.ks-cancel')].some((b) => !/Huỷ phần còn lại/i.test(txt(b))) && (!me.perms.ke_toan || [...camRow.querySelectorAll('.ks-cancel')].some((b) => /Huỷ phần còn lại/i.test(txt(b)))),
        'Kiểm soát: món đã có lần nhận bù không còn nút ghép tay / Huỷ cả món — chỉ còn "Huỷ phần còn lại…" (' + (camRow ? [...camRow.querySelectorAll('button')].map((b) => b.className + ':' + txt(b)).join(' | ') : 'không thấy dòng Cam') + ')');
      check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Kiểm soát không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'gb', title: seen.join(' · '), errs: fails });
};
