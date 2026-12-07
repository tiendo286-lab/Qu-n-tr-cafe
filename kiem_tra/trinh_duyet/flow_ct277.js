// Tệp 277: danh sách việc ở Chốt tháng theo mẫu anh Tiến duyệt 03/12 — tiến độ chỉ đếm việc chặn quản lý, ba nhóm (Chốt tiền · Tiền nguyên liệu · Việc khác),
// việc mới "Hàng kho tổng" chặn Chốt tiền, việc của kế toán / Chủ có ⏳ (không chặn), bấm vào thấy còn gì + "Xử lý ›", nút "Quán chưa mở cả tháng" + Bỏ ghi.
// role=chu|qlt|ql|kt · máy tính + --phone. Máy chủ giả: rct_gia.js (window.__RCT: dk, xem, chot; app_fin_chua_mo_thang).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(500); tran(h); };
  const role = new URLSearchParams(location.search).get('role') || 'chu'; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const R = window.__RCT; const dem = (t) => R.log.filter((x) => x[0] === t).length;
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'kt') {   // kế toán: không có quyền Chốt tháng — không thấy danh sách, máy chủ (giả) không cho bấm nút
      location.hash = url; await sleep(2500);
      chk(!$('#ct-tien'), 'kế toán thấy khung Chốt tiền');
      const e = await rpc('app_fin_chua_mo_thang', { p_branch: cn, p_month: M, p_reason: 'x', p_bo: false }).then(() => '', (x) => x.message);
      chk(/không được/.test(e), 'kế toán bấm được Quán chưa mở cả tháng: ' + e);
      tran('kế toán');
      out.push({ route: `flow_ct277 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails }); return;
    }
    if (role === 'ql') R.giao(cn);
    R.kho = []; R.kho_ok = null; R.dups = [{ date: M + '-10', pm: 'tien_mat', chi: 'Mua đá', no: 'Bàn 2', amount: 30000 }];
    const it = (k, ten, n, text, list = [], x = {}) => ({ k, ten, ok: n === 0, n, text, list, ...x });
    const thieu = [{ date: M + '-02', shift: 'Sáng', state: 'thieu' }, { date: M + '-02', shift: 'Chiều', state: 'thieu' }];
    R.dk = { ok: false, items: [
      it('phieu', 'Phiếu chốt ca', 3, '2 ca chưa có phiếu (ghi "Quán nghỉ" / lý do nếu không mở) · 1 phiếu đang chốt dở chưa gửi', [{ id: 190, date: M + '-21', shift: 'Sáng', state: 'chua_gui' }, ...thieu], { chua_mo: true, thang_ghi: 0 }),
      it('ca', 'Đối soát ca', 0, 'Mọi ca đã gửi đều Hoàn thành đối soát'), it('no_khach', 'Nợ khách', 0, 'Không còn nợ khách của tháng chưa xử lý'),
      it('xep', 'Xếp hạng mục', 0, 'Mọi khoản thu chi đã xếp hạng mục'), it('lech', 'Chênh lệch ca', 0, 'Không còn chênh lệch ca chờ xử lý'),
      it('ngan_hang', 'Tài khoản khớp ngân hàng', 0, 'Tài khoản khớp số dư ngân hàng mọi ngày kế toán đã nhập'),
      it('kho', 'Hàng kho tổng', 2, '1 lần hàng tới chưa nhận · 1 lần nhận chưa quản lý đối soát', [{ id: 121, date: M + '-28', doc_no: null, buoc: 'chua_nhan' }, { id: 117, date: M + '-29', doc_no: 'XNB-THU-1', buoc: 'chua_doi_soat' }]),
      it('het', 'Hết tháng', 0, 'Tháng đã kết thúc')] };
    R.xem = [{ ...it('kho_kt', 'Kế toán ghép hoá đơn và đối soát hàng', 1, '1 lần nhận hàng chờ kế toán (hoá đơn bù / ghép hoá đơn kho / đối soát)', [{ id: 118, date: M + '-27', doc_no: 'XNB-THU-2', buoc: 'cho_hd_bu' }]), ai: 'kt' },
      { ...it('hh_chot', 'Chốt tháng hàng hoá', 1, 'Chưa chốt tháng hàng hoá'), ai: 'kt' }, { ...it('giao_bu', 'Hàng thiếu chờ kho giao bù', 0, 'Không có hàng thiếu chờ kho giao bù'), ai: 'nhac' }];
    // ----- 1. đầu trang: tiến độ chỉ đếm việc chặn, ba nhóm, việc kho chặn, việc kế toán ⏳
    await go(url, '#ct-tien');
    chk(/Đã xong 6\/8 việc/i.test(txt('#ct-tien-tien')), 'tiến độ không đếm đúng việc chặn: ' + txt('#ct-tien-tien'));
    chk($('#ct-tien [role=progressbar]')?.getAttribute('aria-valuenow') === '6', 'thanh tiến độ sai');
    chk(/05\/12/.test(txt('#ct-han')), 'không có hạn Chốt tiền 05/12: ' + txt('#ct-han'));
    chk($$('#ct-dem > div').length === 3 && /\d+/.test(txt('#ct-dem .ct-dem-do b')) && /\d+/.test(txt('#ct-dem .ct-dem-xanh b')), 'không có 3 ô đếm đỏ / vàng / xanh: ' + txt('#ct-dem'));   // 07/12: danh sách một cột theo màu
    { const L = $$('#ct-tien ul.ct-vdo > li'); const i1 = L.findIndex((x) => x.classList.contains('nhac')); chk(i1 < 0 || L.slice(i1).every((x) => !x.classList.contains('todo')), 'việc chặn không đứng trước việc nhắc: ' + L.map((x) => x.dataset.k).join()); }
    chk($$('#ct-tien details.ct-vxong li.ct-vi').every((x) => x.classList.contains('ok')) && $$('#ct-tien li.ct-vi.ok').every((x) => x.closest('details.ct-vxong')), 'việc đã xong không gập vào dòng xanh');
    chk($$('#ct-tien li.ct-vi[data-chan]').length === 8, 'số việc chặn không đủ 8: ' + $$('#ct-tien li.ct-vi[data-chan]').length);
    const kho = $('#ct-tien ul.ct-vdo li[data-k=kho]');
    chk(kho && kho.classList.contains('todo') && kho.dataset.chan === '1', 'việc Hàng kho tổng không chặn / không nằm trong nhóm đỏ');
    chk(kho && /chưa nhận/.test(kho.innerText) && /chưa quản lý đối soát/.test(kho.innerText), 'việc kho không ghi còn gì');
    chk(kho && kho.querySelector('a[href*="hang-hoa/doi-soat?ds=117"]') && kho.querySelector('a.ct-go-btn[href*="#/hang-hoa?cn=1"]'), 'việc kho không dẫn tới lần nhận / Hàng hoá');
    const kt = $('#ct-tien ul.ct-vvang li[data-k=kho_kt]');
    chk(kt && kt.classList.contains('cho') && /⏳/.test(kt.querySelector('.ct-ic')?.textContent || '') && /Kế toán làm/.test(kt.innerText), 'việc kế toán không có ⏳ / không ghi Kế toán làm');
    chk(kt && (role === 'chu' ? !!kt.querySelector('.ct-go-btn') : !kt.querySelector('.ct-go-btn')), 'nút Xử lý việc kế toán sai vai');
    chk(!$('#ct-tien ul.ct-vdo li[data-k=kho_kt], #ct-tien ul.ct-vdo li[data-k=hh_chot], #ct-tien ul.ct-vdo li[data-k=kho_ok], #ct-tien li[data-chan][data-k=kho_kt], #ct-tien li[data-chan][data-k=kho_ok]'), 'việc của kế toán / Chủ lẫn vào việc chặn');
    chk($('#ct-tien ul.ct-vvang li[data-k=kho_ok].cho') && $('#ct-tien ul.ct-vdo li[data-k=trung].nhac'), 'thiếu việc Chủ xác nhận kho / khoản nghi ghi trùng');
    chk($('#ct-tien-go')?.disabled === true && /Còn 2 việc/.test(txt('.ct-vf')) && ($('#ct-tien').compareDocumentPosition($('.ct-vf')) & 4), 'còn việc chặn mà nút Chốt tiền không khoá');
    chk($('#ct-tien').compareDocumentPosition($('#ct-s-rut')) & 4, 'danh sách việc không nằm trên khung ①');
    chk($('#ct-s6 .ct-o2[data-ai=ql]')?.dataset.m === 'do' && /Quản lý: Chốt tiền/.test(txt('#ct-s6 .ct-o2[data-ai=ql]')) && $('#ct-s6 .ct-o2[data-ai=ql] #ct-tien-go'), 'còn việc chặn mà ô Quản lý: Chốt tiền không đỏ');   // 07/12
    chk($('#ct-s6 .ct-o2[data-ai=chu]')?.dataset.m === 'vang' && /Chủ: Chốt tháng/.test(txt('#ct-s6 .ct-o2[data-ai=chu]')), 'chưa Chốt tiền mà ô Chủ: Chốt tháng không vàng (chờ quản lý)');
    chk(!/Bước 1|Bước 2|Bước của quản lý/.test(txt('#root')), 'còn chữ Bước 1 / Bước 2 (anh dặn 04/12 không chia bước)');
    // bấm vào việc → thấy còn gì
    kho.querySelector('summary').click(); await sleep(300);
    chk(kho.querySelector('details').open && $('#ct-tien li[data-k=kho] .ct-vd')?.offsetHeight > 0 && /Xong khi/.test(kho.innerText), 'bấm việc không mở ra chi tiết');
    tran('mở việc kho');
    // ----- 2. Quán chưa mở cả tháng
    const ph = $('#ct-tien li.ct-vi[data-k=phieu]'); ph.closest('details.ct-vxong')?.setAttribute('open', ''); ph.querySelector('summary').click(); await sleep(300);
    chk($('#ct-chuamo')?.dataset.n === '2' && /cả 2 ca/.test(txt('#ct-tien li[data-k=phieu] .ct-cm')), 'không có nút Quán chưa mở cả tháng');
    tran('mở việc phiếu');
    $('#ct-chuamo').click(); await wait('#ly-do', 50); await sleep(200);
    $('#ly-do').requestSubmit(); await sleep(300);
    chk(dem('app_fin_chua_mo_thang') === 0 && /Ghi lý do/.test(txt('#ly-do .ly-do-err')), 'không lý do mà vẫn ghi');
    $('#ly-do [name=ly_do]').value = 'Quán chưa khai trương'; $('#ly-do').requestSubmit();
    await wait(() => $('#ct-chuamo-bo'), 100); await sleep(500);
    const g = R.log.filter((x) => x[0] === 'app_fin_chua_mo_thang').pop();
    chk(dem('app_fin_chua_mo_thang') === 1 && g[3] === 'Quán chưa khai trương' && g[4] === false, 'ghi Quán chưa mở không gửi đúng: ' + JSON.stringify(g));
    chk(!$('#ct-chuamo') && /Đã ghi "Quán chưa mở cả tháng" cho 2 ca/.test(txt('#ct-tien li[data-k=phieu]')), 'sau khi ghi không hiện đã ghi / còn nút ghi');
    chk(/1 phiếu|Đã xong 6\/8/i.test(txt('#ct-tien')), 'trang không vẽ lại');
    $('#ct-chuamo-bo').click(); await wait(() => $('#ct-chuamo'), 100); await sleep(500);
    chk(dem('app_fin_chua_mo_thang') === 2 && R.log.filter((x) => x[0] === 'app_fin_chua_mo_thang').pop()[4] === true && $('#ct-chuamo'), 'Bỏ ghi cả tháng không được');
    // ----- 3. xong hết việc chặn: việc kế toán / Chủ còn ⏳ vẫn Chốt tiền được
    R.dk.items.forEach((x) => { x.ok = true; x.n = 0; x.list = []; x.chua_mo = false; }); R.dk.ok = true;
    await go(url, '#ct-tien-go');
    chk(/Đã xong hết việc/i.test(txt('#ct-tien-tien')) && $('#ct-tien-go')?.tagName === 'A' && $('#ct-tien ul.ct-vvang li[data-k=kho_kt].cho'), 'việc kế toán còn ⏳ mà nút Chốt tiền vẫn khoá');
    chk($('#ct-s6 .ct-o2[data-ai=ql]')?.dataset.m === 'vang', 'xong hết việc mà ô Quản lý: Chốt tiền không vàng (chờ bấm)');
    // ----- 4. đã Chốt tiền: quản lý chỉ xem
    R.chot[cn + M] = { by: 'thử', at: '2026-12-02 10:00:00', note: null };
    R.dk.items[0] = it('phieu', 'Phiếu chốt ca', 2, '2 ca chưa có phiếu', thieu, { chua_mo: true, thang_ghi: 0 });
    await go(url, '#ct-tien.done');
    chk(!$('#ct-chuamo') && !$('#ct-chuamo-bo'), 'đã Chốt tiền mà còn nút Quán chưa mở cả tháng');
    chk($('#ct-s6 .ct-o2[data-ai=ql]')?.dataset.m === 'xanh' && /thử đã Chốt tiền lúc/.test(txt('#ct-s6 .ct-o2[data-ai=ql]')), 'đã Chốt tiền mà ô Quản lý không xanh / không ghi người + giờ: ' + txt('#ct-s6 .ct-o2[data-ai=ql]'));
    chk(/Đã xong \d+\/\d+ việc chặn Chốt tiền/.test(txt('#ct-tien .ct-tien-ok')), 'khung xanh Chốt tiền thiếu dòng Đã xong n/n việc');
    if (role !== 'chu') chk(!$('#ct-tien .ct-go-btn'), 'quản lý đã Chốt tiền mà còn nút Xử lý');
    const e = await rpc('app_fin_chua_mo_thang', { p_branch: cn, p_month: M, p_reason: 'x', p_bo: false }).then(() => '', (x) => x.message);
    chk(/Chốt tiền/.test(e), 'máy chủ (giả) không chặn sau Chốt tiền: ' + e);
    delete R.chot[cn + M];
    chk(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (e) { fails.push('vấp: ' + (e.stack || e.message).slice(0, 400)); }
  out.push({ route: `flow_ct277 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
