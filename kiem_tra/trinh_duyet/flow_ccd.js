// Bài thử tab "Chờ Chủ duyệt" (#/quan-ly/cho-duyet, anh Tiến chốt 29/11/2026; máy chủ tệp 221 — giả lập ở cd_gia.js).
// Chạy: index.html?auto=1&cd=1&role=<chu|qlt|ql|nv>&script=flow_ccd  và  test/phone.html?... (điện thoại 390px).
//   chu: 8 ô, duyệt / từ chối, bấm trùng, lỗi máy chủ, phạt nhiều khoản, nhóm chỉ Xem, bảng theo ca nhúng
//   qlt: mục menu "Chờ duyệt", chỉ 3 loại       ql / nv: không có mục, mở thẳng bị chặn
// Kết quả: out[].ccd = { ok, fail }.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const until = async (c, n = 80) => { for (let i = 0; i < n; i++) { if (c()) return true; await sleep(100); } return false; };
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const H = '#/quan-ly/cho-duyet';
  const open = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = H; await until(() => $('#cd-page') || /không có quyền/i.test(document.body.innerText)); await sleep(500); };
  const calls = (name) => window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === name);
  const link = () => $(`a[href="${H}"]`);
  const tile = (g) => Number(txt($(`[data-tile="${g}"] b`)));
  const grp = (g) => $(`.cd-grp[data-grp="${g}"]`);
  const dlg = () => $('dialog[open]');
  try {
    await until(() => $('#root .page-head, #root h1, #root .appbar'), 600); await sleep(1500);
    if (role === 'ql' || role === 'nv') {
      ok(!link(), `${role}: menu không có đường vào thẻ Yêu cầu duyệt`);
      ok(!$$('a.item').some((a) => /Yêu cầu duyệt/.test(txt(a))), `${role}: không có mục Yêu cầu duyệt (ql: tệp 232, trang Nghỉ & làm thay đã bỏ)`);
      await open();
      ok(!$('#cd-page') && /không có quyền/i.test(document.body.innerText), `${role}: mở thẳng đường dẫn → báo không có quyền`);
      ok(calls('app_duyet_cho').length === 0, `${role}: không gọi danh sách việc chờ`);
    } else if (role === 'qlt') {
      await until(() => /\d/.test(txt(link()?.querySelector('.badge, .tb-n'))), 80);
      ok(!!link() && /Yêu cầu duyệt/.test(txt(link())), `qlt: mục menu tên "Yêu cầu duyệt" (thấy: ${txt(link())})`);
      await open();
      ok($$('.cd-tile').length === 3 && $$('.cd-tile').map((t) => t.dataset.tile).join() === 'nghi,ghep,kn', `qlt: chỉ 3 ô (${$$('.cd-tile').map((t) => t.dataset.tile).join()})`);
      ok(!grp('phat') && !grp('fabi') && !grp('qc'), 'qlt: không có nhóm phạt / số sửa / Quán chịu');
      ok(txt($('h1')) === 'Yêu cầu duyệt', `qlt: tên trang "${txt($('h1'))}"`);
      ok($$('.hub-tabs a').map((a) => txt(a).replace(/\s*\d+$/, '')).join(' | ') === 'Yêu cầu duyệt | Duyệt theo buổi | Giờ cần sửa', `qlt: mục có 3 thẻ (30/11 anh Tiến: bỏ tab cũ) (${$$('.hub-tabs a').map((a) => txt(a)).join(' | ')})`);
      ok(fits(), `qlt: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
    } else {
      // 1. menu + 8 ô
      await until(() => txt(link()?.querySelector('.badge, .tb-n')) === '332', 80);
      ok(!!link() && /Yêu cầu duyệt/.test(txt(link())) && txt(link().querySelector('.badge, .tb-n')) === '332', `1a. menu có mục Yêu cầu duyệt kèm số 332 (thấy: ${txt(link())})`);
      await open();
      ok($$('.cd-tile').length === 8 && $$('.cd-tile.zero').length === 4, `1b. 8 ô số đếm, 4 ô bằng 0 mờ (${$$('.cd-tile').length} / ${$$('.cd-tile.zero').length})`);
      ok($$('.hub-tabs a').map((a) => txt(a).replace(/\s*\d+$/, '')).join(' | ') === 'Yêu cầu duyệt | Duyệt theo buổi | Giờ cần sửa' && !$('a[href^="#/quan-ly/nghi-lam-thay"]') && txt($('h1')) === 'Yêu cầu duyệt',
        `1f. mục có 3 thẻ, không còn đường nào trên menu tới Nghỉ & làm thay (${$$('.hub-tabs a').map((a) => txt(a)).join(' | ')})`);
      ok(!$$('.hub-tabs a').some((a) => /Chốt ca|Sổ thu chi/.test(txt(a))), '1g. thẻ của mục Quản lý ca không lẫn sang');
      ok(tile('nghi') === 40 && tile('phat') === 286 && tile('fabi') === 4 && tile('qc') === 2 && txt($('#cd-total')) === '332', '1c. số từng ô và tổng 332');
      ok(/Xác nhận đã nhận tiền rút về · Tiền chờ về quá 3 ngày · Ghép ca thừa với ca thiếu · Khiếu nại nghỉ \/ làm thay/.test(txt($('.cd-empty'))), `1d. dòng cuối liệt kê 4 loại đang trống: ${txt($('.cd-empty'))}`);
      ok(fits(), `1e. không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
      // 8. bảng theo ca nhúng
      await until(() => $('#cd-x2 #x2p-list'), 100);
      ok(!!$('#cd-x2 #x2p-list') && !$('#cd-x2 .x2p-pick') && !$('#cd-x2 #x2p-ok'), '8a. nhóm Nghỉ & làm thay là bảng theo ca nhúng, không ô tích / duyệt hàng loạt');
      ok($$('#cd-x2 .x2p-top, #cd-x2 .x2p-ph, #cd-x2 .x2p-kieu').every((e) => e.offsetParent === null), '8b. đầu trang / dãy thẻ / nút đổi kiểu của trang cũ đã ẩn');
      // 9. bấm ô số ở đầu trang: ở lại trang, cuộn tới đúng nhóm (30/11: trước đây ra "Đường dẫn không đúng")
      { const top = (el) => Math.round(el.getBoundingClientRect().top), seen = (el) => { const r = el.getBoundingClientRect(); return r.top >= -2 && r.top <= innerHeight * 0.75; };
        for (const g of ['nghi', 'phat', 'fabi', 'qc']) { scrollTo(0, 0); await sleep(100); const page0 = $('#cd-page'); $(`[data-tile="${g}"]`).click(); await sleep(900);
          const h = grp(g)?.querySelector('h2'); const r = h?.getBoundingClientRect(), hit = r && document.elementFromPoint(r.left + 4, r.top + r.height / 2);
          ok(location.hash === H && $('#cd-page') === page0 && !!h && seen(h) && h.contains(hit), `9a. bấm ô ${g} → ở lại trang, thấy tiêu đề nhóm (${location.hash}, còn trang: ${$('#cd-page') === page0}, cách mép trên: ${h ? top(h) : 'không có'})`);
          if (location.hash !== H) await open(); }
        for (const g of ['rut', 'kn']) { scrollTo(0, 0); await sleep(100); $(`[data-tile="${g}"]`).click(); await sleep(900); const f = $('.cd-empty'), r = f?.getBoundingClientRect();
          ok(location.hash === H && !!r && r.top >= 0 && r.bottom <= innerHeight, `9b. bấm ô ${g} đang bằng 0 → tới dòng "Đang không có việc chờ" (${location.hash}, ${r ? Math.round(r.top) : 'không có'}/${innerHeight})`);
          if (location.hash !== H) await open(); }
        // bảng theo ca chưa tải xong mà đã bấm ô số: bảng hiện ra rồi vẫn đứng ở nhóm vừa bấm, không nhảy về đầu trang
        // bảng cao như thật + tắt tính năng tự giữ chỗ của Chrome (Safari iPhone không chắc có) → phải tự cuộn lại
        const css = document.createElement('style'); css.textContent = '#cd-x2 #x2p-list{min-height:1600px}html,body,main{overflow-anchor:none!important}'; document.head.append(css);
        window.__CHAM = { app_cv_todo: 2500 }; location.hash = '#/__tam'; await sleep(200); location.hash = H; await until(() => $('#cd-page')); await sleep(300);
        const som = !$('#cd-x2 #x2p-list'); $('[data-tile="phat"]').click(); await until(() => $('#cd-x2 #x2p-list'), 100); await sleep(900); window.__CHAM = null;
        const h2 = grp('phat')?.querySelector('h2');
        ok(som && location.hash === H && !!h2 && seen(h2) && scrollY > 0, `9c. bấm ô Phạt lúc bảng theo ca còn đang tải → tải xong vẫn ở nhóm Phạt (bấm sớm: ${som}, cách mép trên ${h2 ? top(h2) : 'không có'}, cuộn ${Math.round(scrollY)})`);
        // người dùng tự cuộn sau khi bấm thì bảng tải xong không kéo về nhóm nữa
        window.__CHAM = { app_cv_todo: 2500 }; location.hash = '#/__tam'; await sleep(200); location.hash = H; await until(() => $('#cd-page')); await sleep(300);
        $('[data-tile="phat"]').click(); await sleep(300); $('#cd-page').dispatchEvent(new WheelEvent('wheel', { bubbles: true })); scrollTo(0, 0); await until(() => $('#cd-x2 #x2p-list'), 100); await sleep(900); window.__CHAM = null;
        ok(scrollY < 50, `9d. tự cuộn đi chỗ khác thì không bị kéo về (cuộn ${Math.round(scrollY)})`);
        css.remove();
        scrollTo(0, 0); await open(); await until(() => $('#cd-x2 #x2p-list'), 100); }
      // 2. Xem tất cả
      ok($$('.cd-row', grp('phat')).length === 3 && txt($('[data-more]', grp('phat'))) === 'Xem tất cả 286 việc', `2a. phạt hiện 3 dòng + nút "${txt($('[data-more]', grp('phat')))}"`);
      $('[data-more]', grp('phat')).click(); await until(() => $$('.cd-row', grp('phat')).length === 286, 100);
      ok($$('.cd-row', grp('phat')).length === 286 && fits(), `2b. mở đủ 286 dòng, không tràn (${$$('.cd-row', grp('phat')).length} dòng · ${document.documentElement.scrollWidth}/${innerWidth})`);
      // 3. duyệt số sửa + bấm trùng
      { const b = $('.cd-row [data-yes]', grp('fabi')); b.click(); b.click(); b.click();
        await until(() => tile('fabi') === 3); await sleep(300);
        ok(calls('app_ds2_fix_decide').length === 1 && calls('app_ds2_fix_decide')[0][2].p_ok === true, `3a. bấm 3 lần chỉ gửi 1 lần Duyệt số sửa (gửi ${calls('app_ds2_fix_decide').length})`);
        ok(tile('fabi') === 3 && $$('.cd-row', grp('fabi')).length === 3 && txt($('#cd-total')) === '331' && txt(link().querySelector('.badge, .tb-n')) === '331', `3b. dòng mất, ô còn 3, tổng và số ở menu còn 331 (menu: ${txt(link().querySelector('.badge, .tb-n'))})`); }
      // 4. từ chối: số sửa hỏi lý do; Quán chịu hỏi xác nhận
      { $('.cd-row [data-no]', grp('fabi')).click(); await until(() => dlg(), 30);
        dlg().querySelector('button[type=submit]').click(); await sleep(300);
        ok(!!dlg() && !dlg().querySelector('.cd-err').hidden && calls('app_ds2_fix_decide').length === 1, '4a. Từ chối số sửa: để trống lý do thì không gửi');
        dlg().querySelector('[name=v]').value = 'số chưa đúng phiếu in'; dlg().querySelector('button[type=submit]').click(); await until(() => tile('fabi') === 2);
        const c = calls('app_ds2_fix_decide'); ok(c.length === 2 && c[1][2].p_ok === false && c[1][2].p_note === 'số chưa đúng phiếu in' && tile('fabi') === 2, '4b. có lý do → gửi 1 lần Từ chối kèm lý do');
        const cf = window.confirm; window.confirm = () => false; $('.cd-row [data-no]', grp('qc')).click(); await sleep(400);
        ok(calls('app_stc_gap_approve').length === 0 && tile('qc') === 2, '4c. Từ chối Quán chịu: không xác nhận thì không gửi');
        window.confirm = () => true; $('.cd-row [data-no]', grp('qc')).click(); await until(() => tile('qc') === 1);
        const q = calls('app_stc_gap_approve'); ok(q.length === 1 && q[0][2].p_kind === 'qc' && q[0][2].p_ok === false && tile('qc') === 1, '4d. xác nhận → gửi 1 lần Từ chối Quán chịu');
        window.confirm = cf; }
      // 5. người khác đã xử lý trong lúc tab đang mở
      { const row = $('.cd-row', grp('fabi')), id = row.dataset.id; window.__CD.fail['fabi:' + id] = 'Yêu cầu này đã được xử lý.';
        $('[data-yes]', row).click(); await until(() => tile('fabi') === 1);
        ok(/Yêu cầu này đã được xử lý\./.test(txt($('#cd-msg'))) && $('#cd-msg').classList.contains('off') && !$(`.cd-row[data-id="${id}"]`) && tile('fabi') === 1,
          `5. máy chủ báo đã xử lý → hiện đúng câu đó, gỡ dòng, tải lại số (${txt($('#cd-msg'))} · lớp ${$('#cd-msg').className} · ô ${tile('fabi')} · dòng còn: ${!!$(`.cd-row[data-id="${id}"]`)})`); }
      // 6. phạt nhiều khoản, một khoản lỗi
      { const rows = $$('.cd-row', grp('phat')).slice(0, 3), ids = rows.map((r) => r.dataset.id); rows.forEach((r) => { r.querySelector('.cd-pick').checked = true; });
        window.__CD.keep = { ['phat:' + ids[1]]: 'Không lưu được khoản này.' };
        $('[data-bulk="phat"]', grp('phat')).click(); await until(() => dlg(), 30);
        ok(/Phạt 3 khoản đã tích/.test(txt(dlg())) && dlg().querySelector('[name=v]').value === '50000', `6a. hộp hỏi số tiền cho 3 khoản, gợi ý 50000 (${txt(dlg().querySelector('h3'))})`);
        dlg().querySelector('[name=v]').value = '20000'; dlg().querySelector('button[type=submit]').click(); await until(() => tile('phat') === 284);
        const p = calls('app_pc_penalty_set');
        ok(p.length === 3 && p.every((x) => x[2].p_status === 'phat' && x[2].p_amount === 20000), `6b. gửi 3 lần phạt 20000 (gửi ${p.length})`);
        ok(/Đã phạt 2, lỗi 1: Không lưu được khoản này\./.test(txt($('#cd-msg'))) && tile('phat') === 284 && !!$(`.cd-row[data-id="${ids[1]}"]`) && !$(`.cd-row[data-id="${ids[0]}"]`),
          `6c. báo "Đã phạt 2, lỗi 1", khoản lỗi còn trong danh sách (${txt($('#cd-msg'))})`);
        window.__CD.keep = {};
        $('[data-bulk="bo"]', grp('phat')).click(); await sleep(300);
        ok(/Chưa tích khoản nào/.test(txt($('#cd-msg'))) && !dlg(), '6d. chưa tích khoản nào thì nhắc, không hỏi gì'); }
      // 7. nhóm chỉ có nút Xem
      { window.__CD.treo1 = true; await open();
        const t = grp('treo'), k = grp('kn');
        ok(!!t && !!k && !$('[data-yes],[data-no]', t) && !$('[data-yes],[data-no]', k), '7a. nhóm Tiền chờ về và Khiếu nại không có nút quyết');
        ok($('a.cd-view', t)?.getAttribute('href') === '#/quan-ly/so-thu-chi?cn=1&thang=2026-11' && $('a.cd-view', k)?.getAttribute('href') === '#/quan-ly/nghi-lam-thay?tab=xong&thang=2026-11', '7b. nút Xem dẫn đúng trang gốc');
        ok($$('.cd-tile.zero').length === 2 && fits(), `7c. còn 2 ô bằng 0, không tràn (${document.documentElement.scrollWidth}/${innerWidth})`); }
      // 10. nút Xem mở đúng THÁNG của việc (30/11: sang tháng mới thì trang gốc mở tháng mới → trống)
      { window.__CD.thang10 = true; await open();
        const di = async (g, chon, thang) => { const a = $('a.cd-view', grp(g)), href = a?.getAttribute('href'); a?.click(); await until(() => $(chon), 80); await sleep(400);
          const t = $(chon); ok(!!t && thang(t), `10. Xem của nhóm ${g} mở đúng tháng 10 (${href} → ${t ? txt(t) || t.value : 'không mở được trang'})`); await open(); };
        await di('phat', '#qh-m', (t) => t.value === '2026-10');
        // 04/12: Chênh lệch tiền gộp vào Sổ thu chi › Tổng — đường cũ #/quan-ly/chenh-lech tự chuyển sang, giữ tháng + lọc Chờ Chủ duyệt
        const sLech = (t) => txt(t) === 'Tháng 10/2026' && /^#\/quan-ly\/so-thu-chi\?/.test(location.hash) && /[?&]xem=lech(&|$)/.test(location.hash) && /[?&]clst=chu(&|$)/.test(location.hash);
        await di('qc', '.stc-month strong', sLech);
        await di('ghep', '.stc-month strong', sLech);
        $('a.cd-view', grp('kn')).click(); await until(() => /duyet-buoi/.test(location.hash), 60); await sleep(300);
        ok(location.hash === '#/quan-ly/duyet-buoi?xem=lichsu&thang=2026-11', `10. Xem của nhóm khiếu nại → Lịch sử đã duyệt đúng tháng (${location.hash})`); }
      // 11. câu báo kết quả luôn nằm trong màn hình, dù đang ở đoạn nào của trang (30/11: trước đây nằm ở đầu trang nên không thấy)
      { const M = () => $('#cd-msg'), R = () => M().getBoundingClientRect(), an = () => getComputedStyle(M()).display === 'none' || R().height === 0;
        const thay = () => { const r = R(); return !an() && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth + 1 && M().contains(document.elementFromPoint(r.left + 14, r.top + r.height / 2)); };
        const o = () => { const r = R(); return `${an() ? 'ẩn' : 'hiện'}, ${Math.round(r.top)}–${Math.round(r.bottom)}/${innerHeight}, ngang ${Math.round(r.left)}–${Math.round(r.right)}/${innerWidth}`; };
        const mau = () => getComputedStyle(M()).backgroundColor, cao = () => document.documentElement.scrollHeight;
        const cf = window.confirm; window.confirm = () => true; await open(); await until(() => $('#cd-x2 #x2p-list'), 100);
        ok(an(), '11a. chưa bấm gì thì không có câu báo');
        grp('qc').scrollIntoView({ block: 'center' }); await sleep(200); $('.cd-row [data-yes]', grp('qc')).click(); await until(() => !an(), 40); await sleep(150);
        ok(thay() && /Đồng ý/.test(txt(M())), `11b. đang ở dưới trang, duyệt xong thấy câu báo ngay trên màn hình (${o()})`);
        const xanh = mau(); await until(() => an(), 80); ok(an(), `11c. báo xong việc thì tự ẩn sau vài giây (${o()})`);
        const row = $('.cd-row', grp('fabi')); window.__CD.keep = { ['fabi:' + row.dataset.id]: 'Máy chủ từ chối thử.' };
        row.scrollIntoView({ block: 'center' }); await sleep(200); $('[data-yes]', row).click(); await until(() => /Máy chủ từ chối thử/.test(txt(M())) && !an(), 40); await sleep(150);
        ok(thay() && /Máy chủ từ chối thử\./.test(txt(M())), `11d. lỗi cũng hiện ngay trên màn hình (${o()})`);
        const nen = (c) => (c.match(/[\d.]+/g) || []).map(Number), dk = nen(mau());
        ok(dk.length >= 3 && (dk[3] ?? 1) > 0.9 && dk[0] > dk[1] + 8 && dk[0] > dk[2] + 8 && mau() !== xanh, `11e. câu lỗi nền đỏ, khác câu báo xong (lỗi ${mau()} · xong ${xanh})`);
        await sleep(6500); ok(!an(), '11f. câu lỗi KHÔNG tự ẩn, chờ người dùng đọc');
        $('#cd-msg [data-dong]')?.click(); await sleep(100); ok(an(), '11g. bấm Đóng thì ẩn hẳn');
        grp('phat').scrollIntoView({ block: 'start' }); await sleep(200); const h0 = cao(); $('[data-bulk="phat"]', grp('phat')).click(); await until(() => !an(), 30); await sleep(150);
        ok(thay() && /Chưa tích khoản nào/.test(txt(M())), `11h. nhắc "Chưa tích khoản nào" thấy ngay (${o()})`);
        ok(cao() === h0 && fits(), `11i. hiện câu báo không xô lệch trang, không tràn ngang (cao ${h0} → ${cao()})`);
        const v = document.createElement('div'); v.id = 'ver-bar'; v.innerHTML = '<span>Web vừa có bản cập nhật mới.</span><button type="button" class="btn sm">Tải lại</button>'; document.body.append(v); await sleep(150);
        const r1 = R(), r2 = v.getBoundingClientRect(); ok(r1.bottom <= r2.top || r2.bottom <= r1.top, `11k. không chồng lên dòng "có bản mới" (${Math.round(r1.top)}–${Math.round(r1.bottom)} và ${Math.round(r2.top)}–${Math.round(r2.bottom)})`); v.remove();
        $('#cd-msg [data-dong]')?.click(); window.__CD.keep = {}; window.confirm = cf; }
      // 12. dấu tích của khoản phạt còn nguyên khi duyệt việc khác (30/11: trước đây trang vẽ lại là mất hết)
      { const tich = () => $$('.cd-pick:checked', grp('phat')).map((c) => c.closest('.cd-row').dataset.id).join(), dong = (id) => $(`.cd-row[data-id="${id}"]`, grp('phat'));
        const cf = window.confirm; window.confirm = () => true; await open(); await until(() => $('#cd-x2 #x2p-list'), 100);
        const pick = (id) => $('.cd-pick', dong(id)).click(), gui = async () => { await until(() => dlg(), 30); dlg().querySelector('button[type=submit]').click(); };
        const [a, b, c] = $$('.cd-row', grp('phat')).map((r) => r.dataset.id);
        pick(a); pick(b); const muon = [a, b].join(); ok(tich() === muon, `12a. tích 2 khoản (${tich()})`);
        const n0 = tile('qc'); $('.cd-row [data-yes]', grp('qc')).click(); await until(() => tile('qc') === n0 - 1, 40); await sleep(200);
        ok(tile('qc') === n0 - 1 && tich() === muon, `12b. duyệt một việc nhóm khác → 2 dấu tích còn nguyên (muốn ${muon}, thấy ${tich()})`);
        const f = $('.cd-row', grp('fabi')); window.__CD.keep = { ['fabi:' + f.dataset.id]: 'Lỗi thử.' };
        const n1 = calls('app_duyet_cho').length; $('[data-yes]', f).click(); await until(() => calls('app_duyet_cho').length > n1, 40); await sleep(300); window.__CD.keep = {};
        ok(tich() === muon, `12c. việc khác bị lỗi, trang tải lại → dấu tích còn nguyên (${tich()})`);
        $('[data-more]', grp('phat')).click(); await sleep(900);
        ok($$('.cd-row', grp('phat')).length > 50 && tich() === muon, `12d. bấm Xem tất cả → dấu tích còn nguyên (${$$('.cd-row', grp('phat')).length} dòng, ${tich()})`);
        // dòng nằm ở đợt vẽ sau (dòng thứ 120) cũng giữ dấu tích
        const xa = $$('.cd-row', grp('phat'))[120].dataset.id; pick(xa); const n9 = tile('ghep'); $('.cd-row [data-yes]', grp('ghep')).click(); await until(() => tile('ghep') === n9 - 1, 40); await sleep(900);
        ok(tich() === [a, b, xa].join(), `12d2. dòng thứ 120 vẫn tích sau khi vẽ lại (${tich()})`); pick(xa);
        // phạt riêng một khoản đang tích: khoản đó mất, khoản kia vẫn tích
        $('[data-yes]', dong(a)).click(); await gui(); await until(() => !dong(a), 40); await sleep(900);
        ok(!dong(a) && tich() === b, `12e. phạt riêng một khoản đã tích → khoản còn lại vẫn tích (${tich()})`);
        pick(b); ok(tich() === '', '12f. bỏ tích được');
        const n2 = tile('fabi'); $('.cd-row [data-yes]', grp('fabi')).click(); await until(() => tile('fabi') === n2 - 1, 40); await sleep(900);
        ok(tich() === '', `12g. đã bỏ tích thì vẽ lại không tự tích lại (${tich()})`);
        // phạt hàng loạt chỉ gửi đúng khoản đang tích; khoản người khác vừa xử lý thì không bị gửi
        pick(b); pick(c); window.__CD.fail['phat:' + c] = 'Yêu cầu này đã được xử lý.';
        $('[data-yes]', dong(c)).click(); await gui(); await until(() => !dong(c), 40); await sleep(900);
        ok(tich() === b, `12h. khoản người khác vừa xử lý biến mất, khoản kia vẫn tích (${tich()})`);
        const n3 = calls('app_pc_penalty_set').length; $('[data-bulk="phat"]', grp('phat')).click(); await gui(); await until(() => !dong(b), 40); await sleep(900);
        const g = calls('app_pc_penalty_set').slice(n3).map((x) => String(x[2].p_id)).join();
        ok(g === b, `12i. phạt hàng loạt chỉ gửi khoản đang tích (muốn ${b}, gửi ${g})`);
        ok(tich() === '', `12k. gửi xong không còn dấu tích sót (${tich()})`);
        // khoản bị máy chủ từ chối khi gửi hàng loạt: bỏ tích như trước, không để sót dấu tích cho lần bấm sau
        const [d1, d2] = $$('.cd-row', grp('phat')).map((r) => r.dataset.id); pick(d1); pick(d2); window.__CD.keep = { ['phat:' + d2]: 'Không lưu được khoản này.' };
        $('[data-bulk="phat"]', grp('phat')).click(); await gui(); await until(() => !dong(d1), 40); await sleep(900); window.__CD.keep = {};
        ok(!!dong(d2) && tich() === '', `12l. khoản bị từ chối còn trong danh sách nhưng không còn tích (${tich()})`);
        // ô "Tích tất cả": cách tích giữ như cũ (ý 4 anh Tiến để kiểm tra sau), chỉ không được hiện sai dấu
        await open(); await until(() => $('#cd-x2 #x2p-list'), 100); const all = () => $('[data-all]', grp('phat')); all().click();
        const n4 = $$('.cd-pick', grp('phat')).length; ok(n4 === 3 && tich().split(',').length === 3 && all().checked, `12m. Tích tất cả vẫn như cũ (tích ${tich().split(',').length} / ${n4} dòng đang hiện)`);
        const e0 = $$('.cd-row', grp('phat'))[0].dataset.id; pick(e0); ok(!all().checked, '12n. bỏ một dòng thì ô Tích tất cả mất dấu');
        pick(e0); ok(all().checked, '12o. tích lại đủ thì ô Tích tất cả có dấu');
        $('[data-more]', grp('phat')).click(); await sleep(900); ok(!all().checked && tich().split(',').length === 3, `12p. Xem tất cả: mới tích 3 dòng thì ô Tích tất cả không có dấu (tích ${tich().split(',').length})`);
        all().click(); await sleep(100); const n5 = $$('.cd-row', grp('phat')).length; ok(tich().split(',').length === n5, `12q. Tích tất cả lúc đã mở hết → đủ ${n5} dòng`);
        all().click(); await sleep(100); ok(tich() === '', '12r. bấm lần nữa thì bỏ hết');
        window.confirm = cf; }
    }
  } catch (e) { (window.__ERR = window.__ERR || []).push('flow_ccd dừng giữa chừng: ' + (e?.message || e)); bad.push('dừng giữa chừng: ' + (e?.stack || e)); }
  out.push({ ccd: { ok: good, fail: bad } });
};
