// Hàng hoá một trang — đợt 3 (tệp 224, anh Tiến duyệt mẫu 30/11/2026): hàng thừa tính là giao bù của lần nhận trước. confirm=1, 2 khung.
//  Dựng: PXA3 nhận Sữa đặc 10/12 → quản lý xong (kho còn nợ 2). PXB3 hoá đơn Sữa đặc 14, nhân viên đếm 16 (chưa đối soát). PXC3 đang chuyển.
//  role=chu / ql: trang lần nhận PXB3 có khung "Có thể là hàng giao bù" (thừa 2, kho đang nợ 2); ghi 3 → báo tối đa 2; ghi 2 → Lưu;
//        quản lý đối soát xong → PXB3: "Giao bù … là hàng giao bù của lần nhận …", không còn thừa Sữa đặc; PXA3: món nợ "đã nhận bù đủ"; không tràn ngang.
//  role=nv: màn nhận hàng PXC3 có dòng nhắc "Kho đang nợ … Sữa đặc".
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
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const ql = !!me.perms.doi_soat;
    await (async () => { if (me.role !== 'ql' || !me.employee_id) return; const { DATA: E } = await import('../test/data.js'); E.employee_branches ||= [];   // tệp 330: quản lý chỉ làm ở quán được giao — bài dựng phiếu ở LHP nên gán quản lý thử cho LHP
      if (!E.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) E.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); })();
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    const SD = (q) => [{ code: 'SD3', name: 'Sữa đặc thử', unit: 'Hộp', qty: q, price: 28000, amount: 28000 * q }];
    const mk = async (doc, q, got) => {
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: doc, ship_at: day + ' 08:00', total: 28000 * q, lines: SD(q) } });
      const d = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === doc);
      if (got == null) return d;
      await rpc('app_gh_photo_add', { p_id: d.id, p_path: 'gh' + d.id + '/a.jpg', p_lines: d.lines.map((l) => l.id) }).catch(() => null);
      await rpc('app_gh_deliv', { p_id: d.id, p_path: 'gh' + d.id + '/hd.jpg', p_note: null });
      await rpc('app_gh_receive', { p_id: d.id, p_lines: d.lines.map((l) => ({ id: l.id, qty: got })), p_note: 'lệch' });
      for (const l of d.lines) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null });
      return d;
    };
    const A = await mk('PXA3', 12, 10); await duAnh(A.id); await rpc('app_gh_recon_done', { p_id: A.id });
    const B = ql ? await mk('PXB3', 14, 16) : null;
    const Cc = await mk('PXC3', 6, null);
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    if (ql) {
      await go('#/hang-hoa?id=' + B.id, '#hh-bu');
      const bu = txt($('#hh-bu'));
      check(/Sữa đặc thử thừa 2 Hộp — có thể là hàng giao bù/i.test(bu) && /Kho đang nợ 2 Hộp từ lần nhận/i.test(bu) && /PXA3/.test(bu), `Khung Có thể là hàng giao bù (${bu.slice(0, 200)})`);
      const inp = $('#hh-bu input'); check(inp && inp.value === '2', `Ô Số tính là giao bù điền sẵn 2 (${inp?.value})`);
      check(noOverflow(), 'Trang lần nhận (có khung giao bù) không tràn ngang');
      type(inp, '3'); $('.hh-bu-save').click(); await sleep(1500);
      check(/tối đa 2/.test(txt($('#hh-bu-err'))), `Ghi 3 → báo tối đa 2 (${txt($('#hh-bu-err'))})`);
      type($('#hh-bu input'), '2'); $('.hh-bu-save').click(); await sleep(1800); await wait('#hh-bu');
      check(/Đã ghi 2/i.test(txt($('#hh-bu'))), `Ghi 2 → "Đã ghi 2 — áp dụng khi quản lý đối soát xong" (${txt($('#hh-bu')).slice(0, 220)})`);
      await duAnh(B.id); await rpc('app_gh_recon_done', { p_id: B.id });   // quản lý đối soát xong (màn đối soát theo ảnh)
      await go('#/hang-hoa?id=' + B.id, '#hh-head');
      const lb = txt($('#hh-lech'));
      check(/Giao bù Sữa đặc thử 2 Hộp — là hàng giao bù của lần nhận/i.test(lb) && !/Thừa Sữa đặc/i.test(lb), `PXB3: hàng lệch ghi Giao bù, không còn Thừa Sữa đặc (${lb.slice(0, 200)})`);
      check(/Đã tính 2 là giao bù/i.test(txt($('#hh-bu'))) && !$('#hh-bu input'), 'Sau đối soát: khung giao bù chỉ xem, ghi "Đã tính 2 là giao bù"');
      await go('#/hang-hoa?id=' + A.id, '#hh-lech');
      // tệp 322: phần bù tính từ hàng thừa cũng chờ kế toán chốt — kho đã bù đủ nhưng món nợ chưa đóng
      check(/kho đã bù 2, còn nợ 0/i.test(txt($('#hh-lech'))) && !/đã nhận bù đủ/i.test(txt($('#hh-lech'))), `PXA3: kho đã bù 2, chờ kế toán chốt (${txt($('#hh-lech')).slice(0, 160)})`);
      { const P1 = { ...me.perms }; me.perms.ke_toan = true;
        for (const fz of await rpc('app_gh_bu_of', { p_invoice: A.id })) for (const x of (fz.items || [])) if (x.checked_at && !x.kt_at) await rpc('app_gh_bu_kt_chon', { p_item: x.id, p_qty: null, p_note: null, p_bo: false });
        for (const k of Object.keys(me.perms)) if (!(k in P1)) delete me.perms[k]; Object.assign(me.perms, P1); }
      await go('#/hang-hoa?id=' + A.id, '#hh-lech');
      check(/Thiếu Sữa đặc thử 2 Hộp — đã nhận bù đủ/i.test(txt($('#hh-lech'))), `PXA3: kế toán chốt xong → món nợ đã nhận bù đủ (${txt($('#hh-lech')).slice(0, 160)})`);
      { const { DATA } = await import('../test/data.js'); const bInv = () => DATA.delivery_invoices.find((x) => x.id === B.id);
        const truoc = JSON.stringify([bInv().recon_at, DATA.delivery_lines.filter((l) => l.invoice_id === B.id).map((l) => [l.qty_checked, l.kt_checked_at, l.split_qty])]);
        let e = ''; try { await rpc('app_gh_recon_reopen', { p_id: B.id, p_reason: 'thử mở lại' }); } catch (er) { e = er.message; }
        const sau = JSON.stringify([bInv().recon_at, DATA.delivery_lines.filter((l) => l.invoice_id === B.id).map((l) => [l.qty_checked, l.kt_checked_at, l.split_qty])]);
        check(/Kế toán đã chốt/.test(e) && truoc === sau, `Mở lại PXB3 khi kế toán đã chốt phần bù: bị chặn, phiếu giữ nguyên (${e.slice(0, 90)} · ${truoc === sau ? 'giữ nguyên' : truoc + ' → ' + sau})`); }
      $('#gh-his summary')?.click(); await sleep(1500);
      check(/Nhận bù Sữa đặc thử 2/.test(txt($('#gh-his'))), 'Lịch sử PXA3 có dòng nhận bù trong lần nhận PXB3');
    } else {
      await go('#/hang-hoa/nhan?nhan=' + Cc.id, '#gh-recv .gh-prog');
      const o = txt($('#gh-owed'));
      check(/Kho đang nợ 1 món/i.test(o) && /Sữa đặc thử 2 Hộp/.test(o) && /có thể là hàng bù/.test(o), `Nhân viên: dòng nhắc kho đang nợ (${o.slice(0, 200)})`);
      check(noOverflow(), 'Màn nhận hàng không tràn ngang');
    }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'hh3', title: seen.join(' · '), errs: fails });
};
