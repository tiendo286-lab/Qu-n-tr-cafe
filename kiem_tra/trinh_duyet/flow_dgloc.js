// Trang Đánh giá nhân viên: bộ lọc Xếp loại + Bộ tiêu chí (29/11) — role chu / ql, máy tính + test/phone.html
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 300) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const r = []; const errs = [];
  const ok = (c, t) => { r.push((c ? 'ĐẠT ' : 'HỎNG ') + t); if (!c) errs.push(t); };
  const rows = () => $$('.dg-row').filter((x) => x.getClientRects().length);
  const pills = () => rows().map((x) => x.querySelector('.dg-pt .pill').innerText.trim().toLowerCase());
  const pick = async (id, v) => { const s = $(id); s.value = v; s.dispatchEvent(new Event('change')); await sleep(900); await wait('#dg-xl'); await sleep(300); };
  const wide = () => { const w = document.documentElement.clientWidth; return $$('#root *').filter((el) => el.offsetParent && el.getBoundingClientRect().right > w + 1).length; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    // chọn sẵn bộ cho vài người để có đủ 3 nhóm: Pha chế, Chạy bàn, Chưa chọn
    const B0 = await rpc('app_dg_board', { p_month: null, p_branch: null });
    const free = B0.employees.filter((e) => !e.set_saved);
    if (free[0]) await rpc('app_dg_set', { p_employee: free[0].id, p_set: 'pc' });
    if (free[1]) await rpc('app_dg_set', { p_employee: free[1].id, p_set: 'cb' });
    // trừ điểm vài người (mỗi tiêu chí tối đa 5 điểm nên trừ ở nhiều tiêu chí) để có đủ 5 xếp loại: 90 Tốt · 75 Khá · 60 Trung bình · 45 Yếu
    for (const [i, n] of [[2, 2], [3, 5], [4, 8], [5, 11]]) for (let j = 0; free[i] && j < n; j++)
      await rpc('app_dg_add', { p_employee: free[i].id, p_date: `${B0.month}-01`, p_criterion: 'PC' + String(j + 1).padStart(3, '0'), p_points: 5, p_note: 'Bài thử lọc', p_set: 'pc', p_report: null, p_photo: null, p_fine: null });
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/danh-gia'; await wait('.dg-row'); await sleep(800);
    const all = rows().length;
    ok($('#dg-xl') && $('#dg-bo'), `có 2 ô lọc Xếp loại + Bộ tiêu chí (${$$('#dg-xl option').length} và ${$$('#dg-bo option').length} lựa chọn)`);
    ok($$('#dg-xl option').length === 6 && $$('#dg-bo option').length === 4, 'đủ lựa chọn: Tất cả + 5 loại · Tất cả + 2 bộ + Chưa chọn bộ');
    const kpi0 = $$('.dg-kpi .card').map((c) => c.innerText.replace(/\s+/g, ' ')).join('|');
    // 1. lọc từng xếp loại: mọi dòng hiện đúng loại, tổng 5 loại = cả danh sách
    let sum = 0; const each = [];
    for (const [k, l] of [['xs', 'xuất sắc'], ['tot', 'tốt'], ['kha', 'khá'], ['tb', 'trung bình'], ['yeu', 'yếu']]) {
      await pick('#dg-xl', k); const p = pills(); sum += p.length; each.push(`${l} ${p.length}`);
      ok(p.length > 0 && p.every((x) => x === l), `lọc ${l}: ${p.length} dòng, đều đúng loại`);
      ok(new RegExp('^' + p.length + ' nhân viên').test(($('h2 + .st-meta') || $$('.st-meta').find((x) => /nhân viên/.test(x.innerText))).innerText.trim()), `dòng đếm ghi ${p.length} nhân viên`);
    }
    ok(sum === all, `5 loại cộng lại ${sum} = cả danh sách ${all} (${each.join(', ')})`);
    ok($$('.dg-kpi .card').map((c) => c.innerText.replace(/\s+/g, ' ')).join('|') === kpi0, 'các ô số tổng không đổi khi lọc');
    ok(/xl=yeu/.test(location.hash) && $('.dg-k[data-xl="yeu"]').classList.contains('on'), 'đường dẫn giữ xl=yeu, ô Yếu được tô');
    await pick('#dg-xl', ''); ok(rows().length === all && !/xl=/.test(location.hash), `về Tất cả → ${rows().length} dòng`);
    // 2. bấm ô số: lọc, bấm lần nữa: bỏ lọc
    $('.dg-k[data-xl="xs"]').click(); await sleep(900); await wait('#dg-xl'); await sleep(300);
    ok($('#dg-xl').value === 'xs' && pills().every((x) => x === 'xuất sắc'), `bấm ô Xuất sắc → lọc ${rows().length} dòng`);
    $('.dg-k[data-xl="xs"]').click(); await sleep(900); await wait('#dg-xl'); await sleep(300);
    ok($('#dg-xl').value === '' && rows().length === all, 'bấm lần nữa → bỏ lọc');
    // 3. bộ tiêu chí
    await pick('#dg-bo', 'pc'); const nPc = rows().length;
    ok(nPc > 0 && rows().every((x) => !x.classList.contains('no-set') && x.querySelector('.dg-set').value === 'pc'), `Pha chế: ${nPc} dòng, đều đã chọn Pha chế`);
    await pick('#dg-bo', 'cb'); const nCb = rows().length;
    ok(nCb > 0 && rows().every((x) => !x.classList.contains('no-set') && x.querySelector('.dg-set').value === 'cb'), `Chạy bàn: ${nCb} dòng, đều đã chọn Chạy bàn`);
    await pick('#dg-bo', 'chua'); const nCh = rows().length;
    ok(rows().every((x) => x.classList.contains('no-set')), `Chưa chọn bộ: ${nCh} dòng, đều chưa chọn (kể cả người có gợi ý)`);
    ok(nPc + nCb + nCh === all, `3 nhóm cộng lại ${nPc + nCb + nCh} = ${all}`);
    // 4. lọc chồng + giữ khi đổi ô khác
    await pick('#dg-bo', 'cb'); await pick('#dg-xl', 'xs');
    ok(/xl=xs/.test(location.hash) && /bo=cb/.test(location.hash) && $('#dg-bo').value === 'cb' && rows().every((x) => x.querySelector('.dg-set').value === 'cb') && pills().every((x) => x === 'xuất sắc'), `Chạy bàn + Xuất sắc: ${rows().length} dòng, giữ cả hai lựa chọn`);
    const m = $('#dg-m'); const [y, mo] = m.value.split('-').map(Number); m.value = mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; m.dispatchEvent(new Event('change')); await sleep(900); await wait('#dg-xl'); await sleep(300);
    ok($('#dg-xl').value === 'xs' && $('#dg-bo').value === 'cb', 'đổi tháng vẫn giữ bộ lọc');
    await pick('#dg-xl', 'yeu'); ok(!rows().length && /Không có nhân viên phù hợp/.test($('#root').innerText), 'Chạy bàn + Yếu không có ai → hiện lời "Không có nhân viên phù hợp"');
    ok(wide() === 0, 'không tràn ngang');
    // 5. đường dẫn có giá trị lạ → coi như không lọc
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/danh-gia?xl=abc&bo=zzz'; await wait('.dg-row'); await sleep(800);
    ok(rows().length === all && $('#dg-xl').value === '' && $('#dg-bo').value === '', 'giá trị lạ trên đường dẫn → hiện tất cả');
  } catch (e) { r.push('LỖI ' + e.stack); errs.push('Bài thử dừng giữa chừng: ' + e.message); }
  out.push({ route: `lọc Đánh giá (${r.filter((x) => /^ĐẠT/.test(x)).length} đạt / ${r.length})`, title: r.join(' || '), len: 0, errs: [...errs, ...window.__ERR] });
};
