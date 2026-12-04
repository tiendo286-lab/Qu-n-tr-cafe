// Chặng 6.4 (anh Tiến chốt 23/11): 4 nhóm công nợ ① Khách hàng ② Kho tổng ③ Chủ (anh Tiến) ④ Người nhà / người quen; nợ khách không cần tên.
//  A. Công nợ: 4 ô tổng, nợ khách gộp một dòng "Khách" (mở ra từng khoản + ghi chú, Đã thu từng khoản); Ghi nợ khách chỉ ghi chú; nhóm Chủ riêng.
//     Sổ chi › 👥 Người nợ: ô nhóm không có Nợ khách hàng; người chung "Khách" không Sửa được.
//  B. Phiếu chốt ca: mỗi khoản nợ mới chọn Nợ khách / Nợ khác.   C. Bước 1 trang đối soát ca: nợ khách không cần Xếp, có Đổi nhóm; nợ khác phải phân loại.
// Chạy: script=flow_nhom64&phan=A (role chu, máy tính + test/phone.html) · phan=B (role nv) · phan=C (role chu / qlt / ql). confirm=1.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (s, n = 80) => { for (let i = 0; i < n && !$(s); i++) await sleep(100); return $(s); };
  const gone = async (s, n = 60) => { for (let i = 0; i < n && $(s); i++) await sleep(100); return !$(s); };
  const wide = (m) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, m + ': không tràn ngang');
  const calls = (fn, from = 0) => (window.__LOG || []).slice(from).filter((x) => x[0] === 'rpc' && (x[1] === fn || x[1] === fn.replace(/^app_(stc|ca_recon)_/, 'app_ds2_'))).map((x) => x[2]);
  const dlg = () => $$('dialog[open]').pop();
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const PHAN = new URLSearchParams(location.search).get('phan') || 'A';
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
  try {
    const { rpc } = await import('../js/sb.js');
    if (PHAN === 'A') {
      const L = await rpc('app_tc_list', { p_branch: null, p_from: '2000-01-01', p_to: '2000-01-01' });
      const br = (L.branches || [])[0]?.id;
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const people0 = await rpc('app_stc_people', { p_branch: br }).catch(() => []);
      if (!people0.some((p) => p.name === 'Chủ thử')) await rpc('app_stc_person_save', { p_id: null, p: { branch_id: br, name: 'Chủ thử', grp: 'chu' } }).catch(() => {});
      await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: br, grp: 'khach', name: 'bàn 5 áo xanh', amount: 40000, kind: 'bill', date: day } });
      await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: br, grp: 'khach', name: 'bàn 7', amount: 70000, kind: 'muon', date: day } });
      await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: br, grp: 'chu', name: 'Chủ thử', amount: 900000, kind: 'ck', date: day } });
      const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait(sel); await sleep(1000); };
      await go('#/quan-ly/cong-no?cn=' + br, '.cn-g');
      const tiles = $$('.cn-ks .cn-k:not(.tot)').map(txt);   // 04/12: đường dẫn nay có thang= (chứa "g=") — chọn nút nhóm theo lớp
      // 28/11 (web 2026.11.28.8 — anh Tiến duyệt hình mẫu): trang Công nợ bày lại — nút nhóm ghi "Khách" (không còn "Khách hàng"),
      // nợ khách hiện MỖI KHOẢN MỘT DÒNG ngay trên trang chính kèm nút Đã thu; trang từng khoản / lịch sử mở bằng đường dẫn cuối nhóm.
      ok(tiles.length === 4 && /^khách/.test(tiles[0]) && /kho tổng/.test(tiles[1]) && /chủ/.test(tiles[2]) && /người nhà/.test(tiles[3]), 'A1. 4 nút nhóm đúng thứ tự: ' + tiles.join(' | '));
      const khRows = $$('.cn-g[data-g="khach"] .cn-r:not(.paid)');
      const khNames = khRows.map((x) => txt(x.querySelector('.who b')));
      ok(!$('.cn-g[data-g="khach"] .cn-p') && khNames.some((n) => n.includes('bàn 5 áo xanh')) && khNames.some((n) => n.includes('bàn 7')) && khRows.every((x) => !!x.querySelector('.cn-thuno')),
        `A2. nợ khách mỗi khoản một dòng trên trang chính, dòng nào cũng có nút Thu nợ (04/12: Đã thu → Thu nợ) (${khRows.length} dòng: ${khNames.join(', ')})`);
      ok(!!$('.cn-g[data-g="chu"]') && txt($('.cn-g[data-g="chu"]')).includes('chủ thử'), 'A5. nhóm ③ Chủ có khoản của "Chủ thử"');
      wide('A. Công nợ');
      { const r7 = khRows.find((x) => txt(x).includes('bàn 7'));
        r7?.querySelector('.cn-thuno')?.click(); await wait('dialog[open] form [name=amount]'); await sleep(300);
        ok(!!dlg() && txt(dlg()).includes('bàn 7') && $('[name=amount]', dlg())?.value.replace(/\D/g, '') === '70000', 'A2b. Đã thu ngay trên dòng ở trang chính: hộp ghi đúng khoản bàn 7, số 70.000');
        $('[data-x]', dlg())?.click(); await sleep(300); }
      const kh = [$('.cn-g[data-g="khach"] .cn-foot a[href*="p="]')];
      ok(!!kh[0], 'A2c. cuối nhóm nợ khách có đường dẫn "Sửa khoản nợ · xem lịch sử"');
      if (kh[0]) {
        kh[0].click(); await wait('.cn-one'); await sleep(1000);
        const body = txt($('#stc-no'));
        ok(body.includes('bàn 5 áo xanh') && body.includes('bàn 7'), 'A3. dòng Khách mở ra từng khoản kèm ghi chú (bàn 5 áo xanh, bàn 7)');
        ok(!$('.cn-thumany') && !$('.cn-editp') && $$('.cn-thuno').length >= 2, `A3. không có "Thu một lần" / "Sửa tên" chung; mỗi khoản có nút Thu nợ riêng (${$$('.cn-thuno').length})`);
        const b7 = $$('.cn-l').find((l) => txt(l).includes('bàn 7'));
        b7?.querySelector('.cn-thuno')?.click(); await wait('dialog[open] form [name=amount]'); await sleep(300);
        ok(!!dlg() && txt(dlg()).includes('bàn 7') && $('[name=amount]', dlg())?.value.replace(/\D/g, '') === '70000', 'A3. Đã thu từng khoản: hộp ghi đúng khoản bàn 7, số 70.000');
        $('[data-x]', dlg())?.click(); await sleep(300);
        wide('A. trang Khách');
      }
      await go('#/quan-ly/cong-no?cn=' + br, '.cn-g');
      $('.cn-new[data-g="khach"]')?.click(); await wait('dialog[open] form [name=amount]'); await sleep(300);
      const f = dlg();
      ok(!!f && /bàn/.test(txt($('[name=kname]', f)?.closest('label'))) && (!$('select[data-nnsel]', f) || !!$('select[data-nnsel]', f).closest('[hidden]')), 'A4. "+ Ghi nợ khách": không chọn người, chỉ ô ghi chú khách / bàn');
      if (f) { $('[data-x]', f)?.click(); await sleep(300); }
      // Sổ chi › Người nợ
      location.hash = '#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11&t=' + Date.now(); await wait('#stc-book [data-people]'); await sleep(800);
      $('#stc-book [data-people]')?.click(); await wait('dialog[open] [data-prow]', 40); await sleep(300);
      const pd = dlg();
      const kRow = $$('[data-prow]', pd).find((r) => /^khách\b/.test(txt(r)));
      ok(!!kRow && !$('[data-pedit]', kRow), 'A6. người chung "Khách" có trong danh sách, không có nút Sửa');
      $('[data-padd]', pd)?.click(); await wait('dialog[open] [name=pgrp]', 40); await sleep(200);
      const opts = $$('[name=pgrp] option', dlg()).map((o) => o.value);
      ok(opts.join(',') === 'kho,chu,khac', 'A6. thêm người nợ: chỉ chọn nhóm Kho tổng / Chủ / Người nhà (' + opts.join(',') + ')');
      wide('A. thêm người nợ');
    }
    if (PHAN === 'B') {   // phiếu chốt ca (role nv): Nợ khách / Nợ khác
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ov = await rpc('app_ca_overview', { p_date: day }); const o = ov.find((x) => x.branch_code === 'LHP') || ov[0];
      const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
      for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
      const R = await rpc('app_ca_get', { p_id: id }); const e = (await rpc('app_ca_employees'))[0];
      const staff = (R.staff || []).length ? R.staff.map((s) => ({ ...s, worked: true, time_in: '06:45', time_out: '12:39' })) : [{ employee_id: e.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' }];
      await rpc('app_ca_save', { p_id: id, p: { rev_start: day + ' 06:45', rev_end: day + ' 12:39', reported_transfer: 2400000, total_revenue: 6900000, pos_cash: 4500000, pos_transfer: 2400000,
        cash_counted: 5300000, ipos_opening: 1000000, opening_cash: 1000000, pos_debt: 0, pos_diff: -200000, cups: 50, goods: [], handover: [], debts: [], staff, moves: [] } });
      location.hash = '#/ca/phieu?id=' + id; await wait('#cm-next'); await sleep(300); $$('dialog[open]').forEach((d) => d.close());
      $('[data-shift-step="2"]')?.click(); await wait('#cm-add-debt'); await sleep(300);
      $('#cm-add-debt').click(); await sleep(300);
      const row = (i) => $$('.cm-debt')[i];
      const seg = $$('[data-dg="0"]');
      ok(seg.length === 2 && $('[data-dg="0"][data-v="khach"]')?.getAttribute('aria-pressed') === 'true', 'B1. khoản nợ mới có 2 nút Nợ khách / Nợ khác, mặc định Nợ khách');
      ok(!$('[data-dwho="0"]') && /bàn/i.test($('[data-db="0"][data-k="table_name"]')?.placeholder || ''), 'B1. Nợ khách: không chọn người, chỉ ô ghi chú khách / bàn');
      $('[data-dg="0"][data-v="khac"]').click(); await sleep(300);
      const who = $('[data-dwho="0"]');
      ok(!!who && /chưa rõ/i.test(who.options[0]?.textContent || '') && [...who.options].some((x) => /Kho tổng/.test(x.textContent)) && [...who.options].some((x) => x.dataset.grp === 'chu'), 'B2. Nợ khác: ô chọn người (Chưa rõ, Kho tổng, Chủ…)');
      ok(!!$('[data-db="0"][data-k="table_name"]') && /phân loại/i.test(txt(row(0))), 'B2. Nợ khác chưa chọn người: ô ghi chú + "quản lý sẽ phân loại"');
      if (who) { who.value = 'Kho tổng'; who.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); }
      ok(!$('[data-db="0"][data-k="table_name"]') && /② nợ kho tổng/i.test(txt(row(0))), 'B3. chọn Kho tổng → ẩn ô ghi chú tên, ghi "② Nợ kho tổng"');
      type($('[data-db="0"][data-k="amount"]'), '300000'); $('[data-dk="0"][data-v="muon"]')?.click(); await sleep(250);
      $('#cm-add-debt').click(); await sleep(300);
      type($('[data-db="1"][data-k="table_name"]'), 'bàn 5'); type($('[data-db="1"][data-k="amount"]'), '50000'); $('[data-dk="1"][data-v="muon"]')?.click(); await sleep(250);
      $('#cm-add-debt').click(); await sleep(300);
      $('[data-dg="2"][data-v="khac"]')?.click(); await sleep(300);
      type($('[data-db="2"][data-k="table_name"]'), 'anh lấy 100k'); type($('[data-db="2"][data-k="amount"]'), '100000'); $('[data-dk="2"][data-v="muon"]')?.click(); await sleep(250);
      wide('B. phiếu chốt ca');
      await sleep(2500); $('[data-shift-step="1"]')?.click(); await sleep(1500);
      const sv = (await rpc('app_ca_get', { p_id: id })).debts || [];
      const g = (n) => sv.find((d) => d.table_name === n)?.grp;
      ok(g('Kho tổng') === 'kho' && g('bàn 5') === 'khach' && g('anh lấy 100k') === 'khac', `B4. lưu đúng nhóm: Kho tổng=${g('Kho tổng')} · bàn 5=${g('bàn 5')} · anh lấy 100k=${g('anh lấy 100k')}`);
    }
    if (PHAN === 'C') {   // bước 1 trang đối soát ca (role chu / qlt / ql) — VÙNG KHOÁ
      await rpc('app__test_ca_debt_add', { p_report: 182, p_who: 'anh lấy 100k', p_kind: 'muon', p_amount: 100000, p_grp: 'khac' });   // trước khi trang đọc tháng
      const go = async () => { location.hash = '#/__tam'; await sleep(250); location.hash = '#/ca/doi-soat?id=182&tab=tien&b=1&t=' + Date.now(); await wait('.stc-dsp'); await sleep(900); };
      const row = (w) => $$('.stc-cdr[data-t="moi"]').find((r) => txt(r).includes(w));
      await go();
      let r3 = row('bàn 3'); let rk = row('anh lấy 100k');
      ok(!!r3 && /✓ nợ khách hàng/.test(txt(r3)) && !$('[data-dsortok]', r3) && /đổi nhóm/.test(txt($('[data-dsortedit]', r3))), 'C1. nợ khách (Bàn 3): ✓ Nợ khách hàng, không phải Xếp, có nút Đổi nhóm');
      const gopt = rk ? $$('[data-dgrp] option', rk).map((o) => o.value) : [];
      const popt = rk ? $$('[data-dperson] option', rk).map((o) => o.textContent.trim()) : [];
      ok(!!rk && !!$('[data-dsortok]', rk) && gopt.includes('chu') && gopt.includes('kho') && gopt.includes('khac'), 'C2. nợ khác chưa phân loại: ô nhóm (' + gopt.join(',') + ') + người + Xếp');
      ok(popt.includes('Chủ thử') && !popt.some((t) => /^(Bàn 5|Cô Lan Anh|Khách)$/.test(t)), 'C2. ô người chỉ có người có tên (không có tên khách / "Khách"): ' + popt.join(', '));
      ok(/nợ khác của ca đã phân loại/.test(txt($('.stc-dsp'))), 'C3. mục việc "Nợ khác của ca đã phân loại" có trong bước 1');
      wide('C. bước 1');
      if (rk) {
        const ps = $('[data-dperson]', rk); ps.value = 'Chủ thử'; ps.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200);
        ok($('[data-dgrp]', rk).value === 'chu', 'C4. chọn "Chủ thử" → nhóm tự nhảy ③ Chủ');
        const k0 = (window.__LOG || []).length; $('[data-dsortok]', rk).click(); await sleep(1500);
        const c = calls('app_stc_debt_sort', k0)[0];
        ok(c && c.p_grp === 'chu' && Number(c.p_person) === 5, 'C4. Xếp → gửi nhóm chu, người 5: ' + JSON.stringify(c));
        rk = row('chủ thử') || row('anh lấy 100k');
        ok(!!rk && /✓ chủ \(anh tiến\)/.test(txt(rk)), 'C4. sau Xếp: ✓ Chủ (anh Tiến)');
      }
      r3 = row('bàn 3');
      if (r3) {
        $('[data-dsortedit]', r3).click(); await sleep(600); r3 = row('bàn 3');
        const go2 = r3 ? $$('[data-dgrp] option', r3).map((o) => o.value) : [];
        ok(!!r3 && !go2.includes('khach') && go2.includes('chu'), 'C5. Đổi nhóm nợ khách: chọn ②③④ (' + go2.join(',') + ')');
        if (r3) { const ps = $('[data-dperson]', r3); ps.value = 'Chủ thử'; ps.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200);
          const k0 = (window.__LOG || []).length; $('[data-dsortok]', r3).click(); await sleep(1500);
          ok(calls('app_stc_debt_sort', k0)[0]?.p_grp === 'chu', 'C5. Đổi nhóm → Xếp vào Chủ'); }
      }
      const rc = row('chủ thử');
      if (rc) {
        $('[data-dsortedit]', rc).click(); await sleep(600);
        const r2 = row('chủ thử'); const gs = r2 && $('[data-dgrp]', r2);
        if (gs) { gs.value = 'khach'; gs.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); }
        ok(!!gs && $('[data-dperson]', r2).hidden, 'C6. đổi về ① Nợ khách hàng → ẩn ô người');
        const k0 = (window.__LOG || []).length; r2 && $('[data-dsortok]', r2).click(); await sleep(1500);
        const c = calls('app_stc_debt_sort', k0)[0];
        ok(c && c.p_grp === 'khach' && c.p_person == null, 'C6. Xếp về khách hàng không cần người: ' + JSON.stringify(c));
      } else ok(false, 'C6. không thấy dòng của Chủ thử để đổi về khách');
    }
  } catch (e) { bad.push('LỖI CHẠY ' + (e.message || e)); }
  out.push({ route: 'nhóm công nợ ' + PHAN, title: `ĐẠT ${good.length} · LỖI ${bad.length} || ${[...bad.map((x) => 'LỖI ' + x), ...good.map((x) => 'ĐẠT ' + x)].join(' || ')}`, len: 0, errs: [...(window.__ERR || []), ...bad] });
};
