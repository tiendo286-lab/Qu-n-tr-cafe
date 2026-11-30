// Bài thử 30/11 (tệp 232): đổi cơ sở giữ nguyên trạng thái — Đổi cơ sở của người nghỉ / đi làm, Nghỉ làm ở quán đến, hỏi lại khi Bỏ khỏi ca, người làm hộ cũ giữ x2, chuyển đi rồi về, chữ "làm hộ do quản lý yêu cầu".
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_dcs232  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'đổi cơ sở giữ trạng thái', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 3), bc = (b) => B[b].display_code || B[b].code;
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40); let id = 96000, sid = 960000, cid = 95000;
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date !== day); DATA.shift_covers = DATA.shift_covers || []; DATA.cover_reviews = DATA.cover_reviews || {};
    const S = ['06:45', '12:30'], C = ['12:30', '17:30'], T = ['17:30', '23:00'];
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([i, source, worked, a, z, ly]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: a || null, time_out: z || null, absent_reason: worked ? null : ly || 'nghỉ', cash_paid: null })); return n; };
    const L = (i, t) => [i, 'lich', 1, ...t], N = (i, ly) => [i, 'lich', 0, null, null, ly], H = (i, t) => [i, 'ho_tro', 1, ...t];
    const cover = (rid, a, h, reason, hours, x2, tru = 0) => DATA.shift_covers.push({ id: ++cid, report_id: rid, absent_id: a == null ? null : E[a].id, helper_id: h == null ? null : E[h].id, helper_name: null, reason, hours, x2, fine: 0, deduct_hours: tru });
    // SÁNG: hai người nghỉ đổi chỗ cho nhau (0 ở quán 0, 3 ở quán 1) · CHIỀU: 6 và 9, 10 đã bị ghi đổi cơ sở sang quán 1 và đi làm; 11 nghỉ đã duyệt hai người làm hộ · TỐI: 12 nghỉ đã duyệt, trừ 2 giờ (số cũ), 13 ngoài lịch + 14 trong lịch làm hộ được x2
    const s0 = mk(0, 'Sáng', [N(0), H(1, S), L(2, S)]), s1 = mk(1, 'Sáng', [N(3), H(4, S), L(5, S)]);
    const c0 = mk(0, 'Chiều', [N(6, `Đổi cơ sở sang ${bc(1)}`), N(9, `Đổi cơ sở sang ${bc(1)}`), N(10, `Đổi cơ sở sang ${bc(1)}`), L(8, C)]), c1 = mk(1, 'Chiều', [H(6, C), H(9, C), H(10, C), H(7, C), L(17, C)]);
    const c2 = mk(2, 'Chiều', [N(11), H(18, C), H(19, C), L(20, C)]); cover(c2, 11, 18, 'nho_ql', 5, true, 5); cover(c2, 11, 19, 'nho_ql', 5, false); DATA.cover_reviews[c2] = { set_at: day, ok_at: day };
    const t0 = mk(0, 'Tối', [N(12), H(13, T), L(14, T), L(21, T)], 'hoan_thanh'), t1 = mk(1, 'Tối', [H(15, T), L(16, T)]);
    cover(t0, 12, 13, 'nho_ql', 5.5, true, 2); cover(t0, 12, 14, 'nho_ql', 5.5, true); DATA.cover_reviews[t0] = { set_at: day, ok_at: day };
    const st = async (x) => (await rpc('app_cv_get', { p_id: x })).state, LOG = (n) => window.__LOG.filter((x) => x[1] === n), GHI = () => window.__LOG.filter((x) => /recon_save|recon_direct|cv_save|cv_approve|doi_co_so|doi_lich$|bo_dong/.test(x[1])).length;
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(700); };
    const buoi = (sh) => mo(`?ca=${encodeURIComponent(`${day}|${sh}`)}`, `${P} .x2p-board`);
    const col = (b) => $(`${P} .x2p-col[data-col="${B[b].id}"]`), row = (b, i) => $(`.x2p-pp[data-emp="${E[i].id}"]`, col(b)), K = () => $(`${P} .dbs`);
    const sua = async (b, i) => { row(b, i).querySelector('[data-st]').click(); await wait(() => K(), 60); await sleep(300); };
    const dien = async (k, v, n = 0) => { const x = $$(`[data-k="${k}"]`, K())[n]; if (x.type === 'checkbox') { if (x.checked !== v) x.click(); } else { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } await sleep(150); };
    const bam = async (sel, ms = 300) => { $(sel, K()).click(); await sleep(ms); }, err = () => txt($('.dbs-e:not([hidden])', K())), msg = () => txt($(`${P} #x2p-msg`)), on = (sel) => $(sel, K())?.getAttribute('aria-pressed') === 'true', kq = () => txt($('[data-kq]', K()));
    const eff = async (rid, i) => { const R = await rpc('app_ca_recon', { p_id: rid }).catch(() => null); return ((R?.data?.staff) || DATA.shift_report_staff.filter((x) => x.report_id === rid)).find((x) => Number(x.employee_id) === E[i].id); };
    const cvs = (rid) => DATA.shift_covers.filter((x) => x.report_id === rid);

    if (role === 'ql') {
      await mo('', '#root .card, #root h1'); ok(!$('#db-page'), 'q1. quản lý cơ sở không vào được tab');
      let n = 0; try { await rpc('app_cv_doi_co_so', { p_report_a: s0, p_a: E[0].id, p_report_c: s1, p_nghi: null, p_reason: 'x', p_duyet: false }); } catch (_) { n++; } ok(n === 1 && !(await eff(s1, 0)), 'q2. hàm đổi cơ sở bị chặn, không đổi gì');
      xong(); return;
    }

    // ---- SÁNG: người đang nghỉ → chọn sẵn Vẫn nghỉ
    await buoi('Sáng'); await sua(0, 0); await bam('[data-w="2"]'); ok(!$('[data-o]', K()), '1. chưa chọn quán thì chưa hỏi nghỉ hay làm'); await bam(`[data-toi="${B[1].id}"]`, 600);
    ok(on('[data-o="nghi"]') && !on('[data-o="lam"]') && $$('[data-o]', K()).map(txt).join('|') === '✓ Có đi làm|✗ Vẫn nghỉ', `2. người đang nghỉ: chọn sẵn Vẫn nghỉ (${$$('[data-o]', K()).map(txt).join('|')})`);
    ok(new RegExp(`Đang nghỉ ở ${bc(0)}\\. Chuyển sang ${bc(1)} giữ nguyên, không cộng giờ`).test(txt(K())), `3. nói rõ giữ nguyên, không cộng giờ (${txt(K()).slice(0, 200)})`);
    ok(!$$('[data-k="voi"] option', K()).some((o) => o.value === String(E[3].id)), '4. ô Đổi với ai không có người đang nghỉ thật');
    ok($$('[data-ly]', K()).length === 4 && !$('[data-ly].on', K()) && !$('[data-luu="duyet"]', K()) && /Chưa chọn lý do/.test(kq()), '5. chưa có lý do: không chọn sẵn, không có Lưu và duyệt');
    ok($('[data-k="dh"]', K()).value === String(E[4].id) && $('[data-k="why"]', K()).value === 'Quản lý sửa lịch' && !$('[data-k="i"]', K()), '6. người làm thay ngoài lịch chọn sẵn, lý do sửa điền sẵn, không có ô giờ'); tran('6b');
    await bam('[data-ly="tu_tim"]'); ok(/Không trừ giờ/.test(kq()) && kq().includes(`nhận ca từ ${E[0].name} ở ${bc(1)}, lương thường`) && $('[data-luu="duyet"]', K()), `7. khung kết quả: ai nghỉ, ai nhận ca, ở quán nào (${kq()})`);
    await bam('[data-o="lam"]'); ok($('[data-k="i"]', K()) && !$('[data-ly]', K()), '8. bấm Có đi làm: hiện ô giờ, không hỏi lý do'); await bam('[data-o="nghi"]', 500); ok($('[data-ly="tu_tim"]', K()).matches('.on'), '8b. quay lại Vẫn nghỉ: lý do vừa chọn còn nguyên');
    await dien('why', ''); await bam('[data-luu=""]'); ok(/Ghi lý do sửa/.test(err()) && !LOG('app_cv_doi_co_so').length, '9. thiếu lý do sửa → chặn, chưa gọi máy chủ'); await dien('why', 'Quản lý sửa lịch');
    { window.__CHAN232 = 'Thử bị từ chối.'; await bam('[data-luu=""]', 900); window.__CHAN232 = ''; ok(K() && /Thử bị từ chối/.test(err()) && (await eff(s0, 0)) && !(await eff(s1, 0)) && !cvs(s1).length, '10. máy chủ từ chối: khung ở lại, báo đỏ, không đổi gì'); }
    { const n0 = LOG('app_cv_doi_co_so').length, b = $('[data-luu=""]', K()); b.click(); b.click(); await wait(() => !K(), 80); await sleep(900); const g = LOG('app_cv_doi_co_so').slice(n0), a = g[0]?.[2] || {};
      ok(g.length === 1 && a.p_report_a === s0 && a.p_a === E[0].id && a.p_report_c === s1 && a.p_nghi.reason === 'tu_tim' && a.p_nghi.helpers[0].helper_id === E[4].id && a.p_duyet === false, `11. bấm đúp chỉ gọi một lần, đủ tham số (${g.length})`); }
    { const x = await eff(s1, 0), k = cvs(s1); ok(!(await eff(s0, 0)) && x?.source === 'lich' && !x.worked && !x.time_in && k.length === 1 && k[0].absent_id === E[0].id && k[0].helper_id === E[4].id && !k[0].x2, '12. rời quán cũ, sang quán mới vẫn nghỉ, không giờ, có người nhận ca'); }
    ok(/Đã đổi lịch từ/.test(msg()) && new RegExp(`Ca ${bc(1)} còn người chưa chọn lý do`).test(msg()), `13. báo đã đổi, ca còn người khác chưa chọn lý do (${msg()})`);
    { const bo = $(`[data-bo="${E[0].id}"]`, col(0)), nh = $('.x2p-nhan', row(1, 0)); ok(bo && new RegExp(`Lịch đã đổi về ${bc(1)}`).test(txt(bo)) && /SỬA LỊCH/.test(txt(nh)), `14. cột cũ có dòng mờ, cột mới có nhãn SỬA LỊCH (${txt(bo)} | ${txt(nh)})`); tran('14b'); }
    // người thứ hai: nhờ QL tìm, x2, Lưu và duyệt
    await sua(1, 3); await bam('[data-w="2"]'); await bam(`[data-toi="${B[0].id}"]`, 600); ok($('[data-k="dh"]', K()).value === String(E[1].id), '15. chọn sẵn người ngoài lịch ở quán đến'); await bam('[data-ly="nho_ql"]'); await dien('dx2', true); await bam('[data-ly="nho_ql"]', 100); await bam('[data-ly="nho_ql"]', 100);
    ok(new RegExp(`Trừ 5,75 giờ ở ${bc(0)}, cả ca`).test(kq()) && kq().includes(`nhận ca từ ${E[3].name} ở ${bc(0)}, x2 5,75 giờ`), `16. nói rõ trừ bao nhiêu, x2 bao nhiêu, ở quán nào (${kq()})`);
    await bam('[data-luu="duyet"]', 2600); { const k = cvs(s0); ok((await st(s0)) === 'da_duyet' && k.length === 1 && k[0].absent_id === E[3].id && k[0].helper_id === E[1].id && k[0].x2 && k[0].deduct_hours === 5.75 && /đã duyệt/.test(msg()), `17. Lưu và duyệt: quán đến duyệt xong, trừ 5,75, x2 (${msg()})`); }
    ok(/trừ 5,75 giờ/.test(txt(row(0, 3))) && !/trừ/.test(txt(row(0, 1))), `17b. dòng người nghỉ ghi rõ trừ bao nhiêu giờ (${txt(row(0, 3))})`);
    ok(txt(row(0, 3)).includes(`${E[1].name} nhận ca, x2`) && txt(row(0, 1)).includes(`x2 · nhận ca từ ${E[3].name} (nhờ QL tìm)`), `18. bảng ghi rõ ai nghỉ, ai nhận ca của ai (${txt(row(0, 3))} | ${txt(row(0, 1))})`);
    ok((await st(s1)) === 'cho_duyet', '19. quán kia chỉ còn chờ duyệt');

    // ---- CHIỀU: đã bị ghi đổi cơ sở và đi làm → Nghỉ làm ngay ở quán đến
    await buoi('Chiều'); ok(row(1, 6).dataset.mv === 'vao', '20. đang là đổi cơ sở sang quán 1'); await sua(1, 6); await bam('[data-w="0"]', 700);
    ok(new RegExp(`Lịch đang ở ${bc(0)}`).test(txt(K())) && $$('[data-ly]', K()).length === 4 && $('[data-k="dh"]', K())?.value === String(E[7].id) && !/bấm Bỏ khỏi ca/.test(txt(K())) && !$('[data-luu="duyet"]', K()), `21. Nghỉ làm ở quán đến: có lý do + người làm thay (${txt(K()).slice(0, 160)})`); tran('21b');
    await bam('[data-ly="tu_tim"]'); await bam('[data-luu=""]', 2400); { const x = await eff(c1, 6), a = LOG('app_cv_doi_co_so').pop()[2]; ok(!(await eff(c0, 6)) && x?.source === 'lich' && !x.worked && !x.time_in && cvs(c1).some((k) => k.absent_id === E[6].id && k.helper_id === E[7].id) && a.p_report_a === c0 && a.p_report_c === c1, `22. hết giờ cộng sai: rời quán cũ, quán đến là nghỉ (${msg()})`); }
    // Bỏ khỏi ca người đã đổi cơ sở: hỏi lại
    await sua(1, 9); { const n0 = GHI(); await bam('[data-bo]'); ok($$('[data-hoi]', K()).length === 3 && new RegExp(`Người này có lịch ở ${bc(0)}`).test(txt(K())) && GHI() === n0, `23. Bỏ khỏi ca: hỏi lại, chưa ghi gì (${txt(K()).slice(0, 120)})`); tran('23b');
      await bam('[data-hoi="thoi"]'); ok(!$('[data-hoi]', K()) && $('[data-bo]', K()) && GHI() === n0, '24. Thôi: về khung cũ, chưa ghi gì');
      await bam('[data-bo]'); await bam('[data-hoi="bo"]', 500); ok(/Ghi lý do sửa/.test(err()) && GHI() === n0, '25. bỏ mà thiếu lý do → chặn'); await dien('why', 'bỏ nhầm'); await bam('[data-hoi="bo"]', 3200); }
    { const x = await eff(c0, 9); ok(!(await eff(c1, 9)) && x && !x.worked && x.absent_reason === 'Nghỉ', `26. bỏ xong: quán cũ là Nghỉ, không còn chữ Đổi cơ sở (${JSON.stringify(x)})`);
      ok(K() && K().previousElementSibling && row(0, 9) && on('[data-w="0"]') && $('.dbs-hd', K()).textContent.includes(E[9].name) && /chọn lý do ở đó/.test(msg()), `27. mở sẵn khung chọn lý do ở quán cũ (${msg()})`); await bam('[data-dong]'); }
    await sua(1, 10); await bam('[data-bo]'); await bam('[data-hoi="nghi"]', 800); ok(!$('[data-hoi]', K()) && on('[data-w="0"]') && $$('[data-ly]', K()).length === 4 && (await eff(c1, 10)).worked, '28. nút Nghỉ làm trong câu hỏi: sang khung lý do, chưa ghi gì'); await bam('[data-dong]');
    // người nghỉ đã duyệt có HAI người làm hộ, đổi cơ sở và có đi làm → bỏ đủ hai dòng, người x2 giữ x2
    await sua(2, 11); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`, 600); ok(/Đang nghỉ, Nhờ QL tìm, trừ 5 giờ ở/.test(txt(K())) && (kq().match(/thành làm hộ do quản lý yêu cầu/g) || []).length === 2, `29. nói rõ hai người làm hộ cũ (${kq()})`);
    { const n0 = LOG('app_cv_bo_dong_chuyen').length; await bam('[data-o="lam"]'); await dien('why', 'có sang làm'); await bam('[data-luu=""]', 3200); ok(LOG('app_cv_bo_dong_chuyen').length === n0 + 2 && !cvs(c2).some((x) => x.absent_id) && cvs(c2).find((x) => x.helper_id === E[18].id)?.x2 && (await eff(c1, 11))?.worked, `30. Có đi làm: bỏ đủ hai dòng nghỉ, người làm hộ giữ x2 (${JSON.stringify(cvs(c2)).slice(0, 200)})`); }

    // ---- TỐI: giữ lý do, đúng giờ trừ đã duyệt; hai người làm hộ cũ giữ x2; ca đã Hoàn thành vẫn Hoàn thành
    await buoi('Tối'); await sua(0, 12); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`, 700);
    ok(/Đang nghỉ, Nhờ QL tìm, trừ 2 giờ ở/.test(txt(K())) && $('[data-ly="nho_ql"]', K()).matches('.on') && /Trừ 2 giờ ở .* \(giữ như đã duyệt\)/.test(kq()), `31. giữ lý do và đúng giờ trừ đã duyệt (${kq()})`);
    ok((kq().match(/giữ x2 5,5 giờ/g) || []).length === 2, '32. nói rõ hai người làm hộ cũ giữ x2');
    await bam('[data-ly="bo_ca"]'); ok(/Phạt 200\.000/.test(kq()) && !/giữ như đã duyệt/.test(kq()), '33. đổi lý do thì tính lại'); await bam('[data-ly="nho_ql"]'); await dien('dh', E[15].id);
    await bam('[data-luu="duyet"]', 2800);
    { const a = cvs(t0), b = cvs(t1); ok(a.length === 2 && a.every((x) => x.x2 && !x.absent_id && x.reason === 'thieu_lich' && !x.deduct_hours) && (await st(t0)) === 'da_duyet' && DATA.shift_reports.find((x) => x.id === t0).recon_status === 'hoan_thanh', `34. hai người làm hộ cũ (một trong lịch) giữ x2, ca cũ vẫn duyệt và Hoàn thành (${JSON.stringify(a).slice(0, 220)})`);
      ok(b.length === 1 && b[0].absent_id === E[12].id && b[0].deduct_hours === 2 && (await st(t1)) === 'da_duyet', `35. quán đến: trừ đúng 2 giờ, đã duyệt (${JSON.stringify(b)})`); }
    { const t13 = txt(row(0, 13)), t14 = txt(row(0, 14)); ok(t13.includes(`x2 · làm hộ · trước nhận ca từ ${E[12].name}`) && t14.includes(`x2 · làm hộ · trước nhận ca từ ${E[12].name}`) && $$('[data-tc]', col(0)).length === 2, `36. bảng ghi "x2 · làm hộ · trước nhận ca từ …" và nhắc chọn lại (${t13} | ${t14})`); tran('36b'); }
    // Sửa lại → Duyệt lại không được làm mất x2 của người trong lịch
    $('[data-redo]', col(0)).click(); await wait(() => $('.x2p-ca', col(0)), 80); await sleep(400); ok($('.cv-e[data-lich] .cv-x', col(0))?.checked && txt($('.cv-e[data-lich]', col(0))).includes(E[14].name), '37. Sửa lại: có ô của người trong lịch đang được x2'); tran('37b');
    $('[data-reok]', col(0)).click(); await sleep(2200); ok(cvs(t0).length === 2 && cvs(t0).every((x) => x.x2) && (await st(t0)) === 'da_duyet', `38. Duyệt lại: x2 của cả hai còn nguyên (${JSON.stringify(cvs(t0)).slice(0, 200)})`);
    // trang đối soát ca dùng khung chung cũng phải vẽ người trong lịch đang được x2
    { const { mountCover } = await import('../js/nghi_thay.js'); const h = document.createElement('div'); document.body.append(h); DATA.shift_reports.find((x) => x.id === t0).recon_status = 'chua'; await mountCover(h, { id: t0, work_date: day, shift: 'Tối' }, { onChange: () => {} }); await sleep(600);
      const e = $('.cv-e[data-lich]', h); ok(e && e.querySelector('.cv-x').checked && txt(e).includes(E[14].name), `39. khung ở trang đối soát ca cũng giữ người trong lịch đang được x2 (${txt(h).slice(0, 160)})`); DATA.shift_reports.find((x) => x.id === t0).recon_status = 'hoan_thanh'; h.remove(); }
    // chuyển về
    await buoi('Tối'); await sua(1, 12); await bam('[data-w="2"]'); await bam(`[data-toi="${B[0].id}"]`, 700); ok(on('[data-o="nghi"]') && $('[data-ly="nho_ql"]', K()).matches('.on') && /Trừ 2 giờ/.test(kq()) && $('[data-k="dh"]', K()).value === '' || $('[data-k="dh"]', K()).value === String(E[13].id), `40. chuyển về: vẫn nghỉ, giữ lý do và giờ trừ (${kq()})`);
    await dien('dh', ''); await bam('[data-luu=""]', 2600); { const a = cvs(t0); ok(a.find((x) => x.absent_id === E[12].id)?.deduct_hours === 2 && a.filter((x) => x.x2).length === 2 && !cvs(t1).some((x) => x.absent_id === E[12].id) && (await st(t0)) === 'da_duyet', `41. chuyển về: lý do, giờ trừ, x2 còn nguyên (${JSON.stringify(a).slice(0, 300)})`); }
    { const bo0 = $(`[data-bo="${E[12].id}"]`, col(0)), x = $$(`[data-bo="${E[12].id}"]`, col(1))[0]; ok(!bo0 && (!x || new RegExp(`Lịch đã đổi về ${bc(0)}`).test(txt(x))), `42. chuyển về: nhãn lấy lần đổi sau cùng (${txt(bo0)} | ${txt(x)})`); }
    // người đang đi làm: chọn sẵn Vẫn đi làm
    await sua(0, 21); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`, 500); ok(on('[data-o="lam"]') && $$('[data-o]', K()).map(txt).join('|') === '✓ Vẫn đi làm|✗ Nghỉ, nhờ người làm thay' && /Đang đi làm 17:30–23:00 ở/.test(txt(K())) && $('[data-k="i"]', K()).value === '17:30' && !$('[data-luu="duyet"]', K()), `43. người đang đi làm: chọn sẵn Vẫn đi làm, giữ giờ (${$$('[data-o]', K()).map(txt).join('|')})`); tran('43b');
    await bam('[data-o="nghi"]', 600); ok(!$('[data-ly].on', K()) && !$('[data-luu="duyet"]', K()), '44. đổi sang nghỉ: chưa có lý do thì không duyệt được'); await bam('[data-o="lam"]'); await dien('why', 'sang giúp'); await bam('[data-luu=""]', 2600);
    ok(!(await eff(t0, 21)).worked && (await eff(t1, 21))?.worked && (await eff(t1, 21)).time_in === '17:30' && row(1, 21).dataset.mv === 'vao', '45. Vẫn đi làm: đường cũ, giữ giờ');
    ok(!/không xếp đủ lịch/.test(txt($(P))), '46. không còn chữ "không xếp đủ lịch"');
    ok(!window.__ERR.length, `47. không có lỗi trang (${window.__ERR.slice(0, 2).join(' | ')})`);
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  xong();
};
