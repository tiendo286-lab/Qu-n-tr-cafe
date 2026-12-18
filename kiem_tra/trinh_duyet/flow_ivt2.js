// Hàng hoá theo phiếu IVT — đợt 2 + 3 (tệp 318–319, anh Tiến chốt 17/12/2026 tối). role = chu | qlt | kt | ql | nv, máy tính + --phone.
//  Kế toán chọn số cuối (Theo nhân viên / Bỏ → về số quản lý; dòng con thiếu đổi theo) · soát xong → tích "Đã nhập kho IVT" → Bỏ tích · Mở lại có lý do ·
//  quản lý: Đúng / Xác nhận soát xong gọi hàm thật, Mở lại khi kế toán chưa bắt đầu, có câu báo khi kế toán đã bắt đầu ·
//  nhân viên: lần nhận đã có món quản lý soát → không sửa được, có câu báo · Chủ: ô tích trong dòng, Tích hết, Trả kho, lần trả thứ hai cùng tháng bị chặn, Bù trừ ·
//  QLT xem mọi cơ sở, không tích / trả · thanh "Việc cần làm" theo quyền · lọc "Việc của tôi" · 390px không tràn.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  window.confirm = () => true;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { vnd } = await import('../js/tien.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const chu = me.role === 'chu'; const kt = !!me.perms.ke_toan && !chu; const ql = me.role === 'ql'; const qlt = me.role === 'ql_tong';
    const nv = !me.perms.doi_soat && !me.perms.ke_toan;
    const lhp = T.branches.find((b) => b.id === 1); const b2 = T.branches.find((b) => b.id !== 1 && b.status === 'Đang hoạt động');
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'hh_ticks']) T[t] = T[t] || [];
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 700; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 7000;
    const inv = (k, br, d, doc, total, o = {}) => { const x = { id: id0 + k, branch_id: br.id, work_date: d, kind: 'hoa_don', state: 'da_nhan', doc_no: doc, total, received_at: d + ' 09:00:00', received_date: d, deliv_path: `gh${id0 + k}/hd.jpg`,
      recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    // món: [tên, số phiếu, số nhận] — đã soát theo recon_at của phiếu, có ảnh
    const mon = (x, ms) => { const pid = 990000 + x.id; T.delivery_receipt_photos.push({ id: pid, invoice_id: x.id, path: 'gh' + x.id + '/thu.jpg', created_at: x.work_date + ' 09:00:00' });
      return ms.map(([name, qi, qr]) => { lid += 1; const soat = !!x.recon_at; const l = { id: lid, invoice_id: x.id, sort: lid, name, unit: 'Hộp', qty_invoice: qi, qty_received: qr, qty_checked: soat ? qr : null, checked_at: soat ? x.recon_at : null, kt_checked_at: x.kt_at || null, price: 1000, amount: qi * 1000 };
        T.delivery_lines.push(l); T.delivery_photo_lines.push({ photo_id: pid, line_id: lid }); return l; }); };
    // K1: quản lý thấy Chanh 2,5 (nhân viên ghi 3) → đang thiếu 0,5 chờ kho; chờ kế toán chọn số cuối
    const K1 = inv(1, lhp, '2026-11-16', 'XNB00007701', 7000, { kt_at: null }); const [k1c, k1d] = mon(K1, [['Chanh thử', 3, 3], ['Đường thử', 4, 4]]);
    Object.assign(k1c, { qty_checked: 2.5, check_note: 'cân trong ảnh chỉ 2,5' });
    T.delivery_followups.push({ id: id0 + 91, invoice_id: K1.id, branch_id: lhp.id, line_id: k1c.id, kind: 'bu', status: 'cho', name: 'Chanh thử', unit: 'Hộp', qty: 0.5, created_at: '2026-11-16 10:00:00' });
    // K2: quản lý xong, kế toán đã soát 1 món → quản lý không tự mở lại được
    const K2 = inv(2, lhp, '2026-11-17', 'XNB00007702', 4000, { kt_at: null }); const [k2a] = mon(K2, [['Sữa thử', 2, 2], ['Trà thử', 2, 2]]); k2a.kt_checked_at = '2026-11-17 12:00:00';
    // K3: quản lý xong, kế toán chưa bắt đầu → quản lý tự mở lại được
    const K3 = inv(3, lhp, '2026-11-18', 'XNB00007703', 2000, { kt_at: null }); mon(K3, [['Bột thử', 2, 2]]);
    // E: chờ quản lý soát (đủ ảnh, có hoá đơn giao)
    const E = inv(4, lhp, '2026-11-19', 'XNB00007704', 3000, { recon_at: null, kt_at: null }); mon(E, [['Cà phê thử', 3, 3]]);
    // P1 / P2 / P4: đủ bước + đã nhập kho IVT (P1, P4 của LHP; P2 cơ sở khác) · P3: đủ bước chưa nhập kho IVT
    const P1 = inv(5, lhp, '2026-11-03', 'XNB00007705', 100000, { ivt_at: '2026-11-04 08:00:00', ivt_by: 7 }); mon(P1, [['Siro thử', 100, 100]]);
    const P2 = inv(6, b2, '2026-11-04', 'XNB00007706', 50000, { ivt_at: '2026-11-05 08:00:00', ivt_by: 7 }); mon(P2, [['Siro thử', 50, 50]]);
    const P3 = inv(7, lhp, '2026-11-05', 'XNB00007707', 30000); mon(P3, [['Ly thử', 30, 30]]);
    const P4 = inv(8, lhp, '2026-11-06', 'XNB00007708', 20000, { ivt_at: '2026-11-07 08:00:00', ivt_by: 7 }); mon(P4, [['Ống hút thử', 20, 20]]);
    // S: nhân viên đã báo nhận, quản lý đã soát 1 món (chưa xác nhận xong) · S2: chưa ai soát
    const S = inv(9, lhp, '2026-11-05', 'XNB00007709', 2000, { recon_at: null, kt_at: null }); const [s1] = mon(S, [['Kem thử', 2, 2], ['Bánh thử', 1, 1]]); Object.assign(s1, { qty_checked: 2, checked_at: '2026-11-05 10:00:00' });
    const S2 = inv(10, lhp, '2026-11-05', 'XNB00007710', 2000, { recon_at: null, kt_at: null }); mon(S2, [['Kem thử', 2, 2]]);
    // G: phiếu gốc nhận thừa 2 Cam (đã tách) · H: phiếu tách hàng thừa đã ghép phiếu kho (rà soát 18/12) — không qua kế toán soát, kế toán tích nhập kho ngay trên dòng H
    const G = inv(11, lhp, '2026-11-20', 'XNB00007711', 5000); const [g1] = mon(G, [['Cam thử', 5, 7]]);
    const H = inv(12, lhp, '2026-11-20', 'XNB00007712', 2000, { kt_at: null, split_from: G.id, receive_note: 'Tách từ phiếu XNB00007711: hàng thừa' }); mon(H, [['Cam thử', 2, 2]]);
    Object.assign(g1, { split_qty: 2, split_to: H.id });
    T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); if (me.employee_id) T.employee_branches.push({ employee_id: me.employee_id, branch_id: lhp.id });
    const row = (x) => $(`.ivt-row[data-id="${x.id}"]`); const U = '#/hang-hoa?thang=2026-11';
    const buoc = (x, k) => { const r = row(x); if (!r) return null; if (!r.open) r.querySelector('summary').click(); const pn = r.querySelector(`.ivt-p[data-p="${k}"]`); if (pn.hidden) r.querySelector(`.ivt-b[data-b="${k}"]`).click(); return r.querySelector(`.ivt-p[data-p="${k}"]`); };
    const o = (x, k) => txt(row(x)?.querySelector(`.ivt-b[data-b="${k}"] .ivt-bc`));

    if (nv) {   // ② nhân viên sửa tới khi quản lý soát món đầu (tệp 318)
      await go(`#/hang-hoa/nhan?nhan=${S.id}`, '.gh-wrap'); await sleep(600);
      check(/Quản lý đã bắt đầu soát/.test(txt($('.gh-wrap .alert'))) && !$('.gh-wrap button'), `Lần nhận đã có món quản lý soát: không sửa được, có câu báo (${txt($('.gh-wrap .alert')).slice(0, 90)})`);
      await go(`#/hang-hoa/nhan?nhan=${S2.id}`, '.gh-wrap'); await sleep(600);
      check(!/Quản lý đã bắt đầu soát|chỉ sửa được trong ngày/.test(txt($('.gh-wrap'))) && !!$('.gh-wrap button'), 'Lần nhận chưa ai soát: nhân viên vẫn mở sửa được (bỏ luật "trong ngày nhận")');
      check(noOverflow(), 'Không tràn ngang');
      // 18/12 (anh Tiến "Sửa cả 3 chỗ"): màn nhân viên dùng đúng tên bước của trang Hàng hoá — 4 bước đầu, không còn thanh bước cũ
      // lần nhận quản lý đã soát (danh sách 7 ngày của nhân viên không kèm ảnh / số quản lý): bước 1–3 xong, đang chờ kế toán soát
      const hn = (await rpc('app_gh_inbox', { p_branch: null })).today; const DX = inv(13, lhp, hn, 'XNB00007713', 1000, { recon_at: hn + ' 10:00:00', kt_at: null }); mon(DX, [['Muối thử', 2, 2]]);
      await go(`#/hang-hoa?cn=${lhp.id}`, '.hh-card'); await sleep(400);
      { const c = all('.hh-card').find((x) => /XNB00007713/.test(txt(x))); const bs = c ? all('.ivt-bs .ivt-b', c) : [];
        check(bs.length === 4 && c.querySelector('.ivt-bs').dataset.dang === '4' && all('.ivt-b.xong', c).length === 3 && !$('.hh-card .ivt-bc'),
          `Màn nhân viên, lần nhận quản lý đã soát: bước 1–3 xong, đang ở bước 4 Kế toán soát, không hiện dòng chữ nhỏ (${c ? c.querySelector('.ivt-bs').dataset.dang : 'không thấy thẻ'} · ${all('.ivt-b.xong', c || document.body).length})`); }
      { const c = all('.hh-card').find((x) => /XNB00007709/.test(txt(x))); check(c && /Chờ quản lý soát/i.test(txt(c.querySelector('.hh-h .pill'))) && !/đối soát/i.test(txt(c)), `Màn nhân viên, quản lý đã soát dở: nhãn "Chờ quản lý soát" (${txt(c?.querySelector('.hh-h .pill'))})`); }
      { const c = all('.hh-card').find((x) => /XNB00007710/.test(txt(x))); const bs = c ? all('.ivt-bs .ivt-b', c) : []; const ten = bs.map((b) => txt(b.querySelector('.ivt-bt'))).join('|');
        check(bs.length === 4 && ten === 'Lên phiếu|Nhận hàng + ảnh|Quản lý soát|Kế toán soát' && c.querySelector('.ivt-bs').dataset.dang === '3' && !$('.hh-steps'),
          `Màn nhân viên: thanh 4 bước tên mới, phiếu chờ quản lý soát đứng ở bước 3 (${ten} · ${c?.querySelector('.ivt-bs')?.dataset.dang})`); }
      check(noOverflow(), 'Màn nhân viên (thanh bước mới): không tràn ngang');
      out.push({ route: 'flow_ivt2', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails }); return;
    }
    { const { hisText } = await import('../js/hang_lich_su.js'); const ev = (at) => hisText({ kind: 'soat', at, data: { name: 'Cam thử', nv: 3, ql: 4, unit: 'Kg', note: 'đếm lại thấy 4' } });
      check(ev('2026-12-18 08:00:00') === 'Quản lý thấy khác Cam thử: 3 → 4 Kg — đếm lại thấy 4' && ev('2026-12-17 20:00:00') === 'Quản lý sửa số Cam thử: 3 → 4 Kg — đếm lại thấy 4',
        `Lịch sử: từ 18/12 (tệp 318) ghi "Quản lý thấy khác", dòng cũ trước đó giữ "Quản lý sửa số" (${ev('2026-12-18 08:00:00')} | ${ev('2026-12-17 20:00:00')})`); }
    await go(U, '#ivt-page');
    // ---- thanh "Việc cần làm" theo quyền (lấy đúng các nút của danh sách cũ)
    { const v = $('#ivt-viecs'); const h = (s) => !!v?.querySelector(`a[href^="${s}"]`);
      check(h('#/hang-hoa/phieu-xuat') && /Tải hoá đơn của kho/.test(txt($('#ivt-px'))) === !!me.perms.ke_toan && h('#/hang-hoa/phieu-giao?tao=1') && h('#/hang-hoa/phieu-giao?ds=1') && h('#/hang-hoa/kiem-soat') && h('#/hang-hoa/cu?xem=lech'),
        `Việc cần làm: tải phiếu kho (kế toán) / tra cứu phiếu xuất (quản lý), phiếu giao không hoá đơn, danh sách hàng hoá, kiểm soát, còn hàng lệch (${all('a', v).map((a) => txt(a)).join(' | ')})`);
      check(!/bản thử/i.test(txt($('#ivt-page .page-head'))) && /^Hàng hoá/.test(txt($('#ivt-page h1'))), `Tiêu đề "Hàng hoá", không còn "bản thử" (${txt($('#ivt-page h1'))})`);
      check(!$('#ivt-don'), 'Không còn nhóm "Phiếu tháng trước dồn sang"'); }
    // ---- đường cũ (Review Focus #5): thông báo đã gửi vẫn mở đúng chỗ của trang Hàng hoá mới
    { const path = () => location.hash.split('?')[0]; const prm = () => new URLSearchParams(location.hash.split('?')[1] || ''); const csOf = (b) => b.display_code || b.code;
      await go('#/hang-hoa', '#ivt-page');
      check(path() === '#/hang-hoa' && !!$('#ivt-page') && !$('.hh-tabs'), `Mở "Hàng hoá" là trang mới, không còn 3 thẻ cũ (${location.hash})`);
      await go(`#/hang-hoa?tab=tt&cn=${lhp.id}&thang=2026-11`, '#ivt-page');
      check(path() === '#/hang-hoa' && !prm().has('tab') && prm().get('cn') === String(lhp.id) && prm().get('thang') === '2026-11' && txt($('#ivt-cs a.on')) === csOf(lhp), `Đường cũ thẻ Thanh toán kho → trang mới, giữ cơ sở + tháng (${location.hash})`);
      if (me.perms.doi_soat || me.perms.ke_toan) check(prm().get('xem') === 'tra' && /^Trả được/.test(txt($('#ivt-xem a.on'))), `Đường cũ thẻ Thanh toán kho mở sẵn lọc "Trả được" (${location.hash})`);
      await go('#/hang-hoa/ivt?thang=2026-11&xem=vuong', '#ivt-page');
      check(path() === '#/hang-hoa' && prm().get('xem') === 'vuong' && /^Còn vướng/.test(txt($('#ivt-xem a.on'))), `Đường trang mẫu /hang-hoa/ivt → /hang-hoa, giữ lọc (${location.hash})`);
      await go(`#/hang-hoa/nhan?cn=${lhp.id}`, '#ivt-page');
      check(path() === '#/hang-hoa' && prm().get('xem') === 'vuong' && prm().get('cn') === String(lhp.id), `Đường cũ Nhận hàng (không mở lần nhận) → lọc "Còn vướng", giữ cơ sở (${location.hash})`);
      await go('#/hang-hoa/doi-soat', '#ivt-page');
      check(path() === '#/hang-hoa' && (prm().get('xem') || '') === (me.perms.doi_soat ? 'toi' : ''), `Đường cũ Đối soát hàng → ${me.perms.doi_soat ? '"Việc của tôi"' : '"Tất cả"'} (${location.hash})`);
      await go('#/hang-hoa?xem=cho', '#ivt-page');
      check(path() === '#/hang-hoa' && prm().get('xem') === 'vuong', `Lọc cũ "chờ" → "Còn vướng" (${location.hash})`);
      await go(`#/hang-hoa/doi-soat?ds=${E.id}`, '.gh-wrap');
      check(location.hash.startsWith('#/hang-hoa/doi-soat') && !!$('.gh-wrap') && !$('#ivt-page'), `Đường đối soát một lần nhận (?ds=) vẫn mở màn đối soát (${location.hash})`);
      // 18/12 (anh Tiến "Sửa cả 3 chỗ", thiết kế mục 7 quyền 2): quản lý không chốt số — nút "Sai — tôi thấy là…", kế toán quyết số cuối
      if (me.perms.doi_soat) { const fx = all('.gh-fix');
        check(fx.length && fx.every((b) => /^Sai — tôi thấy là…$/.test(txt(b))) && !/Sửa số…|Sai số…/.test(txt($('.gh-wrap'))), `Màn soát ảnh: nút "Sai — tôi thấy là…", không còn "Sửa số…" (${fx.map((b) => txt(b)).join(' | ')})`);
        fx[0]?.click(); await sleep(300); const f = $('dialog[open] form');
        check(/Sai — tôi thấy là/.test(txt(f?.querySelector('h2'))) && /Số tôi thấy/.test(txt(f)) && /kế toán/i.test(txt(f)) && /Gửi số tôi thấy/.test(txt(f?.querySelector('button[type="submit"], button:not([type])'))) && !/Số đúng|Lưu số đúng/.test(txt(f)),
          `Hộp "Sai — tôi thấy là…": số quản lý thấy, kế toán chọn số cuối (${txt(f).slice(0, 160)})`);
        $('dialog[open]')?.close(); await sleep(200); }
      await go('#/hang-hoa?xem=lech', '.hh-wrap');
      check(path() === '#/hang-hoa/cu' && prm().get('xem') === 'lech' && /Danh sách cũ \(dự phòng\)/.test(txt($('.hh-wrap .page-head'))), `Lọc cũ "Còn hàng lệch" → danh sách cũ dự phòng (${location.hash})`);
      { const cs = all('.hh-card'); check(cs.length && cs.every((c) => c.querySelector('.ivt-bs') && all('.ivt-b', c).length === 6) && !$('.hh-steps'), `Danh sách cũ: mỗi lần nhận dùng thanh 6 bước như trang Hàng hoá (${cs.length} thẻ)`); }
      check(!!$('.hh-tabs') && !/Thanh toán kho/.test(txt($('.hh-tabs'))) && /Nhận hàng/.test(txt($('.hh-tabs'))) && /Tổng báo cáo/.test(txt($('.hh-tabs'))),`Danh sách cũ: còn Nhận hàng + Tổng báo cáo, bỏ Thanh toán kho (${txt($('.hh-tabs'))})`);
      check(all('.hh-tabs a').every((a) => /^#\/hang-hoa\/cu/.test(a.getAttribute('href'))), 'Danh sách cũ: các thẻ ở lại danh sách cũ'); }
    // ---- trang một phiếu + màn đối soát: dòng "Đã nhập kho IVT", mở lại theo bước (tệp 318)
    { await go(`#/hang-hoa?id=${P1.id}`, '.hh-wrap');
      if (kt || chu) check(!!$('#hh-kt') && !$('#hh-kt-reopen') && /bỏ tích/.test(txt($('#hh-kt'))), `Phiếu đã tích Đã nhập kho IVT: trang một phiếu không còn "Mở lại" của kế toán, ghi bỏ tích trước (${txt($('#hh-kt'))})`);
      check(/Đã nhập kho IVT/.test(txt($('#hh-ivt'))) && /04\/11/.test(txt($('#hh-ivt'))) && /· .*(Kế toán thử|TK 7)/.test(txt($('#hh-ivt'))), `Trang một phiếu: dòng "Đã nhập kho IVT ngày · ai tích" (${txt($('#hh-ivt'))})`);
      if (kt || chu) { await go(`#/hang-hoa?id=${P3.id}`, '.hh-wrap'); check(!!$('#hh-kt-reopen'), 'Phiếu kế toán soát xong, chưa tích nhập kho IVT: còn nút "Mở lại"'); }
      // 18/12 (anh Tiến "Sửa cả 3 chỗ"): trang một phiếu dùng đúng thanh 6 bước của trang danh sách — không ghi "Xong" khi chưa nhập kho IVT / chưa trả kho
      { const bar = () => $('#hh-head .ivt-bs'); const ten = () => all('#hh-head .ivt-b .ivt-bt').map((b) => txt(b)).join('|'); const pill = () => txt($('#hh-head .hh-h .pill'));
        await go(`#/hang-hoa?id=${P3.id}`, '#hh-head');
        check(ten() === 'Lên phiếu|Nhận hàng + ảnh|Quản lý soát|Kế toán soát|Nhập kho IVT|Trả kho' && bar()?.dataset.dang === '5' && !$('.hh-steps') && !/^Xong$/.test(pill()) && /Nhập kho IVT/.test(pill()) && /Kế toán/.test(txt($('#hh-cho'))),
          `Trang một phiếu (kế toán soát xong, chưa nhập kho IVT): 6 bước, đứng ở bước 5, không ghi "Xong" (${ten()} · ${bar()?.dataset.dang} · ${pill()} · ${txt($('#hh-cho'))})`);
        check(noOverflow(), 'Trang một phiếu (thanh 6 bước): không tràn ngang');
        await go(`#/hang-hoa?id=${P1.id}`, '#hh-head');
        check(bar()?.dataset.dang === '6' && /Trả kho/.test(pill()), `Trang một phiếu (đã nhập kho IVT, chưa trả): đứng ở bước 6 Trả kho (${bar()?.dataset.dang} · ${pill()})`); }
      await go(`#/hang-hoa?id=${K2.id}`, '.hh-wrap');
      check(!!$('#hh-molai-ql') === (kt || chu), kt || chu ? 'Kế toán / Chủ: trang một phiếu có "Mở lại bước quản lý soát… (ghi lý do)"' : 'Quản lý: trang một phiếu không có nút mở lại bước quản lý của kế toán');
      if (kt || chu) { $('#hh-molai-ql').click(); await sleep(400); const dl = $('dialog[open]');
        dl?.querySelector('form')?.requestSubmit(); await sleep(400);
        check(!!dl?.open && /Ghi lý do/.test(txt(dl)), 'Mở lại không ghi lý do: báo "Ghi lý do", không gửi');
        dl?.querySelector('[data-x]')?.click(); await sleep(300); }
      await go(`#/hang-hoa/doi-soat?xem=${K2.id}`, '.gh-wrap');
      check(!$('#gh-reopen') && (!me.perms.doi_soat || /Kế toán đã bắt đầu soát/.test(txt($('.gh-wrap')))), `Màn đối soát: kế toán đã bắt đầu → không còn nút "Mở lại đối soát"${me.perms.doi_soat ? ', có câu báo' : ''} (${txt($('.gh-wrap .alert')).slice(0, 120)})`);
      if (me.perms.doi_soat) { await go(`#/hang-hoa/doi-soat?xem=${K3.id}`, '.gh-wrap');
        check(!!$('#gh-reopen'), 'Màn đối soát: kế toán chưa bắt đầu → quản lý vẫn có "Mở lại đối soát"'); } }
    // ---- lọc "Việc của tôi"
    await go(U + '&xem=toi', '#ivt-page');
    { const ids = all('#ivt-list .ivt-row').map((r) => Number(r.dataset.id));
      if (kt) check(ids.includes(K1.id) && ids.includes(P3.id) && !ids.includes(E.id) && !ids.includes(P1.id), `Việc của tôi (kế toán): phiếu chờ soát + chờ tích nhập kho IVT, không có phiếu chờ quản lý (${ids.length})`);
      if (ql || qlt) check(ids.includes(E.id) && !ids.includes(K1.id) && !ids.includes(P1.id), `Việc của tôi (quản lý): phiếu chờ quản lý soát (${ids.length})`);
      if (chu) check(ids.includes(P1.id) && ids.includes(P4.id) && !ids.includes(E.id) && !ids.includes(P3.id), `Việc của tôi (Chủ): phiếu trả được (${ids.length})`);
      check(/Việc của tôi \(\d+\)/.test(txt($('#ivt-xem'))) && $('#ivt-xem a.on') && /Việc của tôi/.test(txt($('#ivt-xem a.on'))), 'Nút lọc "Việc của tôi" có số và đang chọn'); }
    await go(U, '#ivt-page');

    if (kt) {   // ④ kế toán chọn số cuối · ⑤ tích Đã nhập kho IVT · mở lại có lý do
      let p4 = buoc(K1, 'kt'); await sleep(400);
      const ch = () => all('.kt-soat .ql-l', buoc(K1, 'kt')).find((x) => x.dataset.ten === 'Chanh thử');
      check(!!$(`.ivt-con[data-of="${K1.id}"][data-con="thieu"]`), 'Trước khi chọn: có dòng con "Hàng thiếu" (theo số quản lý 2,5)');
      all('.kt-chon', ch()).find((x) => /nhân viên/i.test(txt(x))).click(); await wait(`.ivt-row[data-id="${K1.id}"][open]`, 60); await sleep(900);
      check(Number(T.delivery_lines.find((l) => l.id === k1c.id).qty_checked) === 3 && !$(`.ivt-con[data-of="${K1.id}"][data-con="thieu"]`) && /Số cuối 3/.test(txt(ch())),
        `Theo nhân viên: số cuối 3, hết dòng con "Hàng thiếu" (${txt(ch()).slice(0, 120)})`);
      check(/Quản lý thấy 2,5/.test(txt(ch())) && /Nhân viên ghi 3/.test(txt(ch())), 'Sau khi chọn: vẫn thấy đủ số nhân viên ghi · quản lý thấy');
      ch().querySelector('.kt-bo').click(); await sleep(1500);
      check(Number(T.delivery_lines.find((l) => l.id === k1c.id).qty_checked) === 2.5 && !!$(`.ivt-con[data-of="${K1.id}"][data-con="thieu"]`) && !!ch().querySelector('.kt-chon'), 'Bấm Bỏ: về số quản lý 2,5, dòng con "Hàng thiếu" hiện lại');
      all('.kt-chon', ch()).find((x) => /nhân viên/i.test(txt(x))).click(); await sleep(1500);
      const dg = all('.kt-soat .ql-l', buoc(K1, 'kt')).find((x) => x.dataset.ten === 'Đường thử'); dg.querySelector('.kt-chon')?.click(); await sleep(1500);
      p4 = buoc(K1, 'kt'); check(!!p4.querySelector('.kt-xong') && !p4.querySelector('.kt-xong').disabled, 'Đủ món: mở nút Kế toán soát xong');
      p4.querySelector('.kt-xong').click(); await sleep(1600);
      let p5 = buoc(K1, 'ivt'); await sleep(300);
      check(!!K1.kt_at && !!p5.querySelector('.nk-tich'), 'Soát xong → bước 5 có nút "✓ Đã nhập kho IVT"');
      p5.querySelector('.nk-tich').click(); await sleep(1600);
      check(!!K1.ivt_at && /^Đã nhập \d\d\/\d\d/.test(o(K1, 'ivt')) && /Kế toán thử/.test(txt(buoc(K1, 'ivt'))), `Bấm tích: "Đã nhập dd/mm", ghi người tích (${o(K1, 'ivt')})`);
      buoc(K1, 'ivt').querySelector('.nk-bo').click(); await sleep(1600);
      check(!K1.ivt_at && !!buoc(K1, 'ivt').querySelector('.nk-tich'), 'Bỏ tích: về chưa nhập, nút tích hiện lại');
      p4 = buoc(K1, 'kt'); await sleep(200);
      const mo = p4.querySelector('.kt-molai'); check(!!mo, 'Bước 4 đã soát xong: có nút "Mở lại (ghi lý do)"');
      mo?.click(); await sleep(500); let dl = $('dialog[open]'); dl?.querySelector('form')?.requestSubmit(); await sleep(700);
      check(!!$('dialog[open]') && /lý do/i.test(txt($('dialog[open] .ql-err'))) && !!K1.kt_at, 'Không ghi lý do: không gửi, báo cần lý do');
      dl = $('dialog[open]'); const ta = dl?.querySelector('[name=ly]'); if (ta) { ta.value = 'chọn nhầm số'; ta.dispatchEvent(new Event('input', { bubbles: true })); } dl?.querySelector('form')?.requestSubmit(); await sleep(1600);
      check(!K1.kt_at && T.delivery_events.some((e) => e.invoice_id === K1.id && e.kind === 'mo_lai' && e.data.ly_do === 'chọn nhầm số'), 'Ghi lý do: mở lại kế toán soát, lịch sử ghi lý do');
      const p3 = buoc(K3, 'ql'); await sleep(200);
      check(!!p3.querySelector('.kt-molai[data-buoc="ql"]'), 'Bước 3 đã xong: kế toán có nút "Mở lại (ghi lý do)" trả quản lý soát lại');
      // phiếu tách hàng thừa đã ghép phiếu kho (rà soát 18/12): dòng riêng, không qua kế toán soát, kế toán tích nhập kho ngay
      await go(U, '#ivt-page');
      check(!!row(H) && /Hàng thừa/.test(txt(row(H).querySelector('.ivt-l1'))) && /Không cần/.test(o(H, 'kt')), `Phiếu tách đã ghép phiếu kho: dòng riêng, nhãn "Hàng thừa", bước 4 "Không cần" (${o(H, 'kt')})`);
      const h4 = buoc(H, 'kt'); await sleep(200); check(!!h4 && /không cần kế toán soát/i.test(txt(h4)) && !h4.querySelector('.kt-chon, .kt-khac, .kt-molai'), `Bước 4 phiếu tách: báo không cần soát, không có nút (${txt(h4).slice(0, 100)})`);
      check(!buoc(H, 'ql').querySelector('.kt-molai, .ql-molai'), 'Bước 3 phiếu tách: không có nút Mở lại (mở ở phiếu gốc)');
      const h5 = buoc(H, 'ivt'); await sleep(200); check(!!h5?.querySelector('.nk-tich'), `Bước 5 phiếu tách: có nút "✓ Đã nhập kho IVT" (${txt(h5).slice(0, 100)})`);
      h5?.querySelector('.nk-tich')?.click(); await sleep(1600);
      check(!!H.ivt_at, 'Kế toán tích được Đã nhập kho IVT cho phiếu tách');
      check(!row(K2).querySelector('a.ivt-viec'), `Phiếu chờ kế toán soát: không còn nút dẫn sang trang một phiếu cũ — soát ngay ở bước 4 (${txt(row(K2).querySelector('.ivt-viecs'))})`);
      check(!$('#tt-tra') && !$('#tt-het') && all('input.tt-chk').every((x) => x.disabled), 'Kế toán: không có Trả kho / Tích hết, không tích được');
    }
    if (ql || qlt) {   // ③ quản lý: Đúng / Xác nhận soát xong · mở lại theo bước
      let p3 = buoc(E, 'ql'); await sleep(300);
      p3.querySelector('.ql-dung').click(); await sleep(1000); p3 = buoc(E, 'ql');
      check(!p3.querySelector('.ql-xong').disabled, 'Soát đủ món: mở nút Xác nhận soát xong');
      p3.querySelector('.ql-xong').click(); await sleep(1600);
      check(!!E.recon_at && E.recon_by === me.account_id, 'Bấm Xác nhận soát xong: máy chủ ghi đã soát');
      const p3k = buoc(K2, 'ql'); await sleep(200);
      check(!p3k.querySelector('.ql-molai, .kt-molai') && /Kế toán đã bắt đầu soát — nhờ kế toán hoặc Chủ mở lại/.test(txt(p3k)), `Kế toán đã soát món: quản lý không còn nút Mở lại, có câu báo (${txt(p3k).slice(0, 120)})`);
      const p33 = buoc(K3, 'ql'); await sleep(200); const m3 = p33.querySelector('.ql-molai');
      check(!!m3, 'Kế toán chưa bắt đầu: quản lý có nút Mở lại');
      m3?.click(); await sleep(1600);
      check(!K3.recon_at && !!buoc(K3, 'ql').querySelector('.ql-dung, .ql-bo'), 'Quản lý bấm Mở lại: về bước soát');
      check(!buoc(K1, 'kt').querySelector('.kt-chon, .kt-khac, .kt-xong') && !buoc(P3, 'ivt').querySelector('.nk-tich'), 'Quản lý: không có nút bước 4 / 5');
      check(!$('#tt-tra') && !$('#tt-het') && !$('#tt-bohet') && all('input.tt-chk').every((x) => x.disabled), 'Quản lý: không tích, không trả kho');
      if (qlt) check(!!row(P2), 'Quản lý tổng: thấy phiếu mọi cơ sở');
    }
    { window.__TA_LOI = true; await go(U, '#ivt-page'); await sleep(300);   // danh sách phiếu đã tích (mọi tháng) đọc lỗi
      check(!$('#ivt-loi') && !!($('#ivt-list') || $('#ivt-rong')), `Danh sách mọi tháng đọc lỗi: trang vẫn hiện phiếu tháng (${txt($('#ivt-loi')).slice(0, 80)})`);
      if (chu) check(!!$('#ivt-ta-loi') && !!$('#tt-tra')?.disabled, `Chủ: báo chưa đọc được phiếu đã tích, nút Trả kho khoá (${txt($('#ivt-ta-loi'))})`);
      window.__TA_LOI = false; await go(U, '#ivt-page'); }
    if (chu) {   // ⑥ Chủ tích phiếu trong dòng + trả kho, mỗi tháng một lần
      const chk = (x) => row(x)?.querySelector('input.tt-chk');
      check(!!chk(H) && chk(H).disabled && /Chưa tích Đã nhập kho IVT/.test(txt(row(H))), `Phiếu tách hàng thừa: Chủ có ô tích, mờ tới khi kế toán tích nhập kho IVT (${txt(row(H)).slice(0, 100)})`);
      check(!row(K2).querySelector('a.ivt-viec'), 'Chủ: phiếu chờ kế toán soát không còn nút dẫn sang trang cũ');
      check(chk(P1) && !chk(P1).disabled && chk(P3) && chk(P3).disabled && /Chưa tích Đã nhập kho IVT/.test(txt(row(P3))), `Ô tích trong dòng: phiếu đã nhập kho IVT tích được; chưa nhập thì mờ + lý do (${txt(row(P3)).slice(0, 100)})`);
      const het = $('#tt-het'); check(!!het && /Tích hết/.test(txt(het)), `Có nút "Tích hết" (${txt(het)})`);
      het.click(); await sleep(1600);
      check([P1, P2, P4].every((x) => T.hh_ticks.some((t) => t.invoice_id === x.id)) && !T.hh_ticks.some((t) => t.invoice_id === P3.id) && /3 phiếu/.test(txt($('#tt-sum'))) && !!$('#tt-bohet'), `Tích hết: 3 phiếu đủ bước + đã nhập kho IVT (${txt($('#tt-sum')).slice(0, 80)})`);
      chk(P4).click(); await sleep(1400);
      check(!T.hh_ticks.some((t) => t.invoice_id === P4.id) && /2 phiếu/.test(txt($('#tt-sum'))) && txt($('#tt-sum')).includes(vnd(150000)), 'Bỏ tích 1 phiếu ngay trong dòng: còn 2 phiếu, đúng tiền');
      $('#tt-tra').click(); await sleep(500); let dl = $('dialog[open]');
      check(!!dl && /Lấy từ tiền đã thu về của quán/.test(txt(dl)) && !dl.querySelector('[name=so]') && txt(dl).includes(vnd(150000)), 'Hộp Trả kho như cũ: không có ô số tiền, đúng tổng');
      dl?.querySelector('form')?.requestSubmit(); await sleep(1800);
      check(/Chờ kế toán nhận tiền/.test(o(P1, 'tra')) && chk(P1)?.disabled, `Trả xong: phiếu "Chờ kế toán nhận tiền", ô tích khoá (${o(P1, 'tra')})`);
      chk(P4).click(); await sleep(1400); $('#tt-tra').click(); await sleep(1100); dl = $('dialog[open]');
      const nutGhi = dl?.querySelector('button[type=submit]'); const ngayO = dl?.querySelector('[name=ngay]');
      check(/đã có một lần trả kho/.test(txt(dl?.querySelector('.tt-thang'))) && !!nutGhi?.disabled, `Mở hộp Trả kho khi tháng đã trả: báo trước, nút Ghi khoá (${txt(dl?.querySelector('.tt-thang')).slice(0, 90)})`);
      if (ngayO) { ngayO.value = '2026-01-15'; ngayO.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900); }
      check(!txt(dl?.querySelector('.tt-thang')) && nutGhi && !nutGhi.disabled, 'Đổi sang tháng chưa trả: hết báo, nút Ghi mở lại');
      if (ngayO) { ngayO.value = ngayO.max; ngayO.dispatchEvent(new Event('change', { bubbles: true })); await sleep(900); }
      dl?.querySelector('form')?.requestSubmit(); await sleep(1500);
      check(/mỗi tháng trả một lần/.test(txt($('dialog[open] .tt-err'))), `Lần trả thứ hai cùng tháng: máy chủ chặn, hộp ghi rõ (${txt($('dialog[open] .tt-err')).slice(0, 120)})`);
      $('dialog[open] [data-x]')?.click(); await sleep(300);
      window.__P5.kho.gd.push({ id: 991, loai: 'muon_ck', trang_thai: 'xong', ngay: '2026-11-01', so_tien: 500000, rows: [] });
      await go(U, '#ivt-page');
      check(!!$('#tt-bu') && !$('#tt-bu').disabled, 'Phiếu đã tích đều của LHP, kho đang nợ LHP: nút Bù trừ mở');
      $('#tt-bu').click(); await sleep(500); dl = $('dialog[open]'); dl?.querySelector('form')?.requestSubmit(); await sleep(1600);
      check(/Đã bù trừ/.test(o(P4, 'tra')) || /bù trừ/i.test(txt(row(P4))), `Bù trừ như cũ (${o(P4, 'tra')})`);
      check(!!$('#tt-tong'), 'Bảng "Tháng … theo cơ sở" ở cuối trang');
    }
    check(noOverflow(), 'Không tràn ngang');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_ivt2', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
