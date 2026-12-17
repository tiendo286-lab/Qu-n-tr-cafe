// Chốt tháng (role=chu, confirm=1): tạo phiếu ca tháng trước → tổng hợp → chi tiết cơ sở → phân nhóm khoản ở phiếu ca → thêm chi phí
// → chốt (bị chặn khi chưa đối soát) → đối soát xong → chốt → khóa → mở lại (Chủ) → cài đặt + giao cơ sở
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)];
  const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const log = (route, title, errs = []) => out.push({ route, title: String(title).slice(0, 700), len: 0, errs });
  const step = async (name, fn) => { window.__ERR.length = 0; let r = ''; try { r = await fn(); } catch (e) { window.__ERR.push('flow: ' + e.stack); } log(name, r || '', [...window.__ERR, ...$$('#root .alert.error').map((a) => 'page: ' + a.textContent.trim())]); };
  const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const { rpc } = await import('../js/sb.js');
  const go = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait('.ct-bar', 600); await sleep(600); };
  await wait('#root .page-head, #root h1', 600); await sleep(2500);
  const t = new Date(Date.now() + 7 * 3600e3); let pm = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 15)).toISOString().slice(0, 10); const M = pm.slice(0, 7);
  let id; let br; let shift; let branchCode;
  await step('Tạo phiếu ca tháng trước (đã hoàn thành, chưa đối soát)', async () => {
    // 17/12: dữ liệu giả về sau đã có phiếu HOÀN THÀNH ở ô ca đầu ngày 15 → lấy ô ca sáng còn trống (ưu tiên ngày 15, cùng tháng trước)
    let o = null;
    for (const d of [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 14, 13, 12, 11, 10]) {
      const x = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, d)).toISOString().slice(0, 10);
      const ov = await rpc('app_ca_overview', { p_date: x }); o = ov.find((r) => !r.report_id && r.shift === ov[0].shift);
      if (o) { pm = x; break; }
    }
    if (!o) throw new Error('không tìm được ô ca sáng còn trống trong tháng trước');
    br = o.branch_id; shift = o.shift; branchCode = o.branch_code;
    id = await rpc('app_ca_open', { p_branch: br, p_date: pm, p_shift: shift });
    await rpc('app_ca_save', { p_id: id, p: { rev_end: pm + ' 12:30', total_revenue: 3000000, pos_cash: 1800000, pos_transfer: 1200000, reported_transfer: 1200000, cash_counted: 2750000, opening_cash: 1000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: -50000, diff_note: 'Mua đá trong ca', cups: 100, goods_status: 'khong', goods_note: null,
      moves: [{ kind: 'tien_mat', amount: -50000, note: 'Mua đá' }, { kind: 'tien_mat', amount: 20000, note: 'Khách gửi thêm' }], staff: [], handover: [], goods: [], debts: [] } });
    await rpc('app_ca_photo_add', { p_id: id, p_path: 'r' + id + '/ipos.jpg', p_kind: 'ipos' });
    for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false }); for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
    // Kế toán đã nhập đủ dữ liệu nhưng quản lý chưa đối soát: đúng tình huống cần thử ở Chốt tháng.
    const acc = await rpc('app_kt_account_save', { p_id: null, p_branch: br, p_bank: 'BIDV', p_no: '1234567890', p_holder: 'QUAN THU', p_label: null, p_active: true });
    await rpc('app_kt_bank_save_accounts', { p_report: id, p_rows: [{ account_id: acc, opening: 1000, closing: 1201000, transfers_out: 0, note: null }] });
    const [y, mo, d] = pm.split('-');
    const store = { LHP: 'Milano Coffee - Lê Hồng Phong', 'ĐK': 'Milano Coffee - Đông Khê', HS: 'Milano Coffee - Hồ Sen', LL: 'Lela Cafe', LLB: 'Lela Cafe' }[branchCode] || 'Milano Coffee - Lê Hồng Phong';
    await rpc('app_fabi_upload', { p_rows: [{ ma_ca: 'CT-' + pm, store, open: `${d}/${mo}/${y} 06:45`, close: `${d}/${mo}/${y} 12:30`, dau: 1000000, cuoi: 2800000, net: 3000000, hd: 100, tong: 2750000,
      pay: [{ name: 'CHUYỂN KHOẢN', amount: 1200000 }, { name: 'Tiền mặt', amount: 1800000 }], tra_no: [], sua: [] }] });
    return `phiếu ${id} ngày ${pm}`;
  });
  await step('Tổng hợp tất cả cơ sở', async () => { await go(`#/quan-ly/chot-thang?thang=${M}&cn=all`); return txt('.ct-month') + ' · ' + txt('.branch-tabs') + ' || ' + $$('.table tbody tr').slice(0, 2).map((r) => r.innerText.replace(/\s+/g, ' ')).join(' / '); });
  const must = (ok, msg) => { if (!ok) throw new Error('KHÔNG ĐẠT: ' + msg); };
  const overflow = (root) => { const W = document.documentElement.clientWidth; return [...root.querySelectorAll('*')].filter((el) => el.offsetParent && el.getBoundingClientRect().right > W + 0.5).map((el) => el.tagName + '.' + String(el.className).slice(0, 30)).slice(0, 5).join(', '); };
  await step('Khung "Còn thiếu để chốt tháng" ở trang Tất cả (chặng 3)', async () => {
    const box = $('#ct-miss'); must(box, 'không có khung Còn thiếu ở trang Tất cả');
    const li = [...box.querySelectorAll('.ct-ml > li')].find((x) => x.innerText.includes(branchCode)); must(li, 'khung không có dòng cơ sở ' + branchCode);
    must(li.innerText.includes('ca chưa hoàn thành đối soát'), 'dòng cơ sở không báo ca chưa hoàn thành đối soát: ' + li.innerText);
    must(li.querySelector(`a[href*="cn=${br}"]`), 'tên cơ sở không dẫn tới trang chi tiết');
    { const L = [...box.querySelectorAll('.ct-ml > li[data-m]')].map((x) => x.dataset.m); const T = { do: 0, vang: 1, xanh: 2 };   // 07/12: quán xếp theo màu
      must(L.length >= 1 && L.every((m, i) => !i || T[L[i - 1]] <= T[m]), 'dòng quán không xếp đỏ → vàng → xanh: ' + L.join());
      must(li.dataset.m === 'do', 'quán còn ca chưa đối soát mà dòng không đỏ');
      must($$('.ct-ov tbody tr[class*="ct-r-"]').length >= 1 && $('#ct-dem .ct-dem-do b') && $('#ct-dem .ct-dem-xanh b'), 'bảng / ô đếm trang Tổng hợp chưa có màu'); }
    return txt('#ct-miss');
  });
  await step('Chi tiết cơ sở: số liệu + cảnh báo', async () => {
    await go(`#/quan-ly/chot-thang?thang=${M}&cn=${br}`);
    return txt('.ct-kpis') + ' || ' + txt('.ct-status') + ' || khoản ở phiếu ca: ' + $$('.ct-mv').length + ' · ' + txt('.ct-grid .ct-sec');
  });
  await step('Khung Còn thiếu ở trang cơ sở: ca chưa xác nhận Fabi dẫn tới đúng ca, khoản chưa chọn nhóm dẫn tới mục 4', async () => {
    const box = $('#ct-miss'); must(box && !box.classList.contains('ok'), 'không có khung Còn thiếu (hoặc báo đủ điều kiện sai)');
    must(!$('.ct-status .alert.warn'), 'còn dòng cảnh báo cũ trùng với khung');
    const bt = box.innerText.toLowerCase();   // tiêu đề / dòng xổ xuống in hoa theo kiểu chung của web
    must(bt.includes('ca chưa hoàn thành đối soát') && bt.includes('chưa xác nhận fabi'), 'khung không chia nhóm "chưa xác nhận Fabi": ' + box.innerText);
    $$('#ct-miss details').forEach((d) => { d.open = true; }); await sleep(200);
    // Đối soát về Chốt ca (thiết kế 22/11): ô ca "chưa xác nhận Fabi" mở trang đối soát của ca, tab ② Phần tiền (trước: Sổ thu chi › Đối soát Fabi)
    const chip = $(`#ct-miss a.ct-chip[href^="#/ca/doi-soat?id=${id}&"]`); must(chip && chip.getAttribute('href').includes('tab=tien'), 'không có ô ca dẫn tới trang đối soát của ca (tab ② Phần tiền) đúng ca');
    must(box.innerText.includes('chưa chọn nhóm'), 'khung không báo khoản thu chi chưa chọn nhóm');
    const tr = overflow(box); must(!tr, 'khung tràn ngang: ' + tr);
    $('#ct-miss .ct-go[data-go="ct-s4"]').click(); await sleep(900);   // tệp 290: bỏ khung Khoản không tính — khoản chưa nhóm ở Bảng chi phí / Bảng thu
    must(!$('#ct-s-khong'), 'còn khung Khoản không tính (tệp 290 đã bỏ)');
    const top = $('#ct-s4').getBoundingClientRect().top; must(top > -10 && top < 260, 'bấm "mục 4 bên dưới" không cuộn tới mục 4 (top ' + Math.round(top) + ')');
    window.scrollTo(0, 0);
    return txt('#ct-miss') + ` · ô ca: ${chip.getAttribute('href')} · mục 4 top ${Math.round(top)}`;
  });
  await step('Phân nhóm khoản "Mua đá" → Vật dụng, "Khách gửi thêm" → Thu khác', async () => {
    // 17/12: từ tệp 290 khoản chưa nhóm nằm ở dòng "Chưa phân nhóm" của Bảng chi phí — các dòng hạng mục gập sẵn → mở ra như người dùng rồi mới chọn
    const g = $('details.ct-hm[data-hm="chi:0"]'); must(g, 'không thấy dòng "Chưa phân nhóm" ở Bảng chi phí');
    if (!g.open) { g.querySelector('summary').click(); await sleep(300); }
    const s = [...g.querySelectorAll('.ct-mv')].find((x) => x.closest('.ct-row').innerText.includes('Mua đá')); must(s, 'không thấy ô chọn nhóm của khoản "Mua đá" trong dòng Chưa phân nhóm');
    setv(s, [...s.options].find((o) => o.text === 'Vật dụng').value);
    await sleep(800); await wait('.ct-bar'); await sleep(400);
    // 17/12: từ tệp 290 khoản THU chưa nhóm cũng chặn Chốt tháng → xếp "Khách gửi thêm" vào Thu khác ở dòng Chưa phân nhóm của Bảng thu
    const gt = $('details.ct-hm[data-hm="thu:0"]'); must(gt, 'không thấy dòng "Chưa phân nhóm" ở Bảng thu');
    if (!gt.open) { gt.querySelector('summary').click(); await sleep(300); }
    const st = [...gt.querySelectorAll('.ct-mv')].find((x) => x.closest('.ct-row').innerText.includes('Khách gửi thêm')); must(st, 'không thấy ô chọn nhóm của khoản "Khách gửi thêm"');
    setv(st, [...st.options].find((o) => o.text === 'Thu khác').value);
    await sleep(800); await wait('.ct-bar'); await sleep(400);
    return txt('.ct-status') + ' · ' + txt('.ct-cats');
  });
  await step('Thêm chi phí Mặt bằng 10.000.000 (chuyển khoản)', async () => {
    $('#ct-add').click(); await sleep(200); const f = $('dialog[open] form');
    setv(f.cat, [...f.cat.options].find((o) => o.text === 'Mặt bằng').value); setv(f.note, 'Tiền nhà'); setv(f.amt, '10.000.000'); f.querySelector('input[value=chuyen_khoan]').click();
    f.requestSubmit(); await sleep(800); await wait('.ct-bar'); await sleep(400);
    return txt('.ct-kpis') + ' · ' + $$('.ct-list')[1]?.innerText.replace(/\s+/g, ' ');
  });
  await step('Chốt khi còn ca chưa đối soát → bị chặn', async () => {
    // 17/12: chưa Chốt tiền thì nút Chốt tháng khoá sẵn (luật chốt tiền tệp 274) — trước đây bấm rồi đọc lời báo, nay kiểm nút khoá / không mở hộp chốt
    const b = $('#ct-close'); must(b, 'không thấy nút Chốt tháng');
    if (!b.disabled) { b.click(); await sleep(600); must(!$('dialog[open] #ct-chot'), 'còn ca chưa đối soát mà vẫn mở hộp Chốt tháng'); return txt('#saved-indicator, .saved') || 'KHÔNG BÁO'; }
    return 'nút Chốt tháng khoá · ' + txt('#ct-cho-tien');
  });
  await step('Đối soát xong ca → Chốt tháng → khóa', async () => {
    for (const it of ['tien_mat', 'chuyen_khoan', 'thu_chi', 'cong_no']) await rpc('app_ca_result_set', { p_id: id, p_item: it, p_result: 'khop', p_amount: null, p_reason: null, p_people: null });
    // chặng 3: đủ 9 mục (thêm Nhập hàng — trước đây thiếu nên ca không hoàn thành đối soát, tháng không chốt được; khung Còn thiếu chỉ ra đúng chỗ)
    for (const it of ['thoi_gian', 'doanh_thu', 'nhan_su', 'ban_giao', 'nhap_hang']) await rpc('app_ca_check', { p_id: id, p_item: it, p_on: true });
    // 17/12: luật chốt tiền (tệp 274) — phải "Chốt tiền" tháng trước rồi Chủ mới bấm được Chốt tháng (trước đó nút khoá, bấm không có gì); Chủ Chốt tiền được — làm thẳng như flow_rct
    await rpc('app_fin_tien_chot', { p_branch: br, p_month: M, p_note: null, p_rut: { tm: true, ck: true } });
    await go(`#/quan-ly/chot-thang?thang=${M}&cn=${br}`);
    // 17/12: luật quỹ kho (08/12) — Chủ bấm "Xác nhận đã đủ" tiền nguyên liệu kho tổng (khung Thu chi theo hạng mục) rồi mới chốt được
    const kh = $('.ct-khook[data-ok="1"]'); must(kh, 'không có nút "Xác nhận đã đủ" tiền nguyên liệu kho tổng — khung: ' + txt('#ct-miss'));
    kh.click(); await sleep(800); await wait('.ct-bar'); await sleep(400);
    $('#ct-close').click(); await sleep(800);
    // 17/12: bấm Chốt tháng giờ mở hộp xác nhận (luật chốt tiền: lệch quỹ cuối tháng → chọn ai chịu + lý do bắt buộc) — ghi lý do rồi bấm Chốt tháng trong hộp
    const fc = $('dialog[open] #ct-chot'); must(fc, 'bấm Chốt tháng không mở hộp xác nhận — báo: ' + txt('#saved-indicator'));
    fc.querySelectorAll('input[name^="reason-"]').forEach((i) => setv(i, 'Bài thử: lệch do dữ liệu giả')); fc.requestSubmit(); await sleep(1200);
    must(!$('dialog[open] #ct-chot'), 'bấm Chốt tháng trong hộp mà hộp không đóng — báo: ' + txt('dialog[open] #ct-err') + ' | hộp: ' + txt('dialog[open] #ct-chot').slice(0, 300));
    await wait('.ct-bar'); await sleep(500);
    let blocked = ''; try { await rpc('app_fin_entry_save', { p_id: null, p: { branch_id: br, entry_date: pm, kind: 'chi', amount: 1000, note: 'x' } }); blocked = 'KHÔNG KHÓA'; } catch (e) { blocked = e.message; }
    must(!$('#ct-miss'), 'tháng đã chốt mà vẫn hiện khung Còn thiếu — trạng thái: ' + txt('.ct-status') + ' | báo: ' + txt('#saved-indicator') + ' | khung: ' + txt('#ct-miss'));
    return `${txt('.ct-status')} · nút thêm: ${!!$('#ct-add')} · ô nhóm khóa: ${$$('.ct-mv').every((s) => s.disabled)} · thêm khoản: ${blocked}`;
  });
  await step('Mở lại tháng (Chủ, có lý do)', async () => {
    $('#ct-reopen').click(); await sleep(800); await wait('.ct-bar'); await sleep(500);
    must($('#ct-miss.ok'), 'mở lại tháng đã đủ điều kiện mà khung không báo "Không còn việc nào chặn": ' + txt('#ct-miss'));
    return txt('.ct-status') + ' · ' + txt('#ct-miss') + ' · ' + txt('details:last-of-type');
  });
  await step('Cài đặt: nhóm chi/thu + giao cơ sở cho quản lý', async () => {
    $('#ct-set').click(); await sleep(800); const d = $('dialog[open]');
    const a = `${d.querySelectorAll('.ct-cat').length} nhóm · quản lý: ${d.querySelectorAll('.ct-mgr').length}`;
    d.querySelector('#ct-nn').value = 'Phí ngân hàng'; d.querySelector('#ct-na').click(); await sleep(800); await wait('.ct-bar'); await sleep(300);
    $('#ct-set').click(); await sleep(800); const d2 = $('dialog[open]'); const cb = d2.querySelector('.ct-mgr input'); cb.checked = true; d2.querySelector('#ct-save').click(); await sleep(800);
    return `${a} → thêm nhóm: ${(await rpc('app_fin_month', { p_branch: br, p_month: M })).categories.map((c) => c.name).slice(-1)} · giao: ${JSON.stringify(await rpc('app_fin_managers'))}`;
  });
  await step('Khung 390px không tràn ngang', async () => {
    const W = document.documentElement.clientWidth; const chk = () => $$('#root *').filter((el) => el.offsetParent && el.getBoundingClientRect().right > W + 0.5).map((el) => el.tagName + '.' + String(el.className).slice(0, 30)).slice(0, 6).join(', ') || 'không';
    const a = chk(); const sa = document.documentElement.scrollWidth; await go(`#/quan-ly/chot-thang?thang=${M}&cn=all`); const b = chk(); const sb2 = document.documentElement.scrollWidth;
    location.hash = '#/quan-ly/doi-soat?xem=ngay'; await wait('.bc-grid', 300); await sleep(500); const c = document.documentElement.scrollWidth;
    return `rộng ${W} · trang chi tiết ${sa} / tổng hợp ${sb2} / (so sánh) Đối soát ${c} · chi tiết tràn: ${a} · tổng hợp tràn: ${b}`;
  });
};
