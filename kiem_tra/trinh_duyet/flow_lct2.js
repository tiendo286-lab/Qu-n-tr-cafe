// Luật chốt tiền đợt 2 (tệp 274): Chốt tiền của quản lý ở Chốt tháng — khung điều kiện, màn soát, xác nhận, khoá với quản lý, Mở lại; Chủ chốt tháng phải chờ Chốt tiền.
// Cùng khung ① nhiều phiếu rút / tháng (tệp 273). role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: rct_gia.js (window.__RCT: chot, dk, slips[]).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(500); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const f = (n) => Number(n).toLocaleString('vi-VN');
  const role = new URLSearchParams(location.search).get('role') || 'chu'; let nhac = ''; window.prompt = () => nhac; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const R = window.__RCT; const dem = (t) => R.log.filter((x) => x[0] === t).length;
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    R.kho = []; R.kho_ok = { total: 0, by: 'thử', at: '2026-12-01 10:00:00' };
    // ----- 1. khung "Việc phải xong trước khi Chốt tiền": chưa đạt → nút khoá
    R.dk = { ok: false, items: [{ k: 'phieu', ten: 'Phiếu chốt ca', ok: false, n: 2, text: '1 ca chưa có phiếu (ghi "Quán nghỉ" / lý do nếu không mở) · 1 phiếu đang chốt dở chưa gửi',
        list: [{ id: 190, date: M + '-21', shift: 'Sáng', state: 'chua_gui' }, { date: M + '-22', shift: 'Tối', state: 'thieu' }] },
      { k: 'ca', ten: 'Đối soát ca', ok: false, n: 1, text: '1 ca chưa Hoàn thành đối soát', list: [{ id: 182, date: M + '-20', shift: 'Chiều', state: 'chua_xong' }] },
      { k: 'no_khach', ten: 'Nợ khách', ok: false, n: 1, text: '1 khoản nợ khách chưa thu / chưa trừ lương · 50.000đ', list: [{ id: 5, name: 'Bàn 3', amount: 50000, date: M + '-20' }] },
      { k: 'ngan_hang', ten: 'Tài khoản khớp ngân hàng', ok: false, n: 1, text: 'Tài khoản lệch ngân hàng từ ngày 03/11: sổ thiếu 859.000đ (sổ 17.419.000đ · ngân hàng 18.278.000đ)', list: [{ date: M + '-03', so: 17419000, bank: 18278000, lech: -859000 }] },
      { k: 'xep', ok: true, n: 0, text: 'Mọi khoản thu chi đã xếp hạng mục' }, { k: 'lech', ok: true, n: 0, text: 'Không còn chênh lệch ca chờ xử lý' }, { k: 'het', ok: true, n: 0, text: 'Tháng đã kết thúc' }] };
    await go(url, '#ct-tien');
    chk($$('#ct-tien li.ct-vi[data-chan]').length === 7, 'khung điều kiện không đủ 7 dòng: ' + $$('#ct-tien li.ct-vi[data-chan]').length);
    chk($('#ct-tien li.ct-vi[data-chan].todo[data-k=ngan_hang] a[href*="so-thu-chi"][href*="ngay=2026-11-03"]') && /từ ngày 03\/11: sổ thiếu 859\.000/.test(txt('#ct-tien li.ct-vi[data-chan][data-k=ngan_hang]')), 'dòng lệch ngân hàng không ghi ngày đầu + số lệch / không dẫn tới Sổ thu chi');
    chk($('#ct-tien li.ct-vi[data-chan].todo[data-k=phieu] a[href*="ca/phieu?id=190"]') && /chưa có phiếu/.test(txt('#ct-tien li.ct-vi[data-chan][data-k=phieu]')), 'dòng phiếu chốt dở / thiếu phiếu không hiện đúng');
    chk($('#ct-tien li.ct-vi[data-chan].todo[data-k=no_khach] [data-go="ct-s-kn"]') && $('#ct-s-kn'), 'dòng nợ khách không dẫn tới khung Khách nợ ngay trong trang');   // tệp 282: nợ khách xử lý ở khung Khách nợ của trang Chốt tháng, không sang trang Công nợ nữa
    chk($('#ct-tien li.ct-vi[data-chan].todo[data-k=ca] a[href*="doi-soat?id=182"]'), 'dòng ca chưa xong không dẫn tới ca');
    chk($('#ct-tien-go')?.disabled === true, 'chưa đạt mà nút Chốt tiền không khoá');
    if (role === 'chu') chk($('#ct-close')?.disabled === true && /Chờ quản lý Chốt tiền/.test(txt('#ct-cho-tien')), 'Chủ: chưa Chốt tiền mà nút Chốt tháng không khoá');
    chk($('#ct-tien').compareDocumentPosition($('#ct-s-rut')) & 4, 'khung Chốt tiền không nằm trên khung ①');
    // ----- 2. ① nhiều phiếu rút một tháng
    R.dk = null; await go(url, '#ct-tien-go');
    const bk = (await rpc('app_fin_month', { p_branch: cn, p_month: M })).rut;
    set($('#ct-ri-tm'), f(bk.tm.book - 100000)); $('.ct-rsave[data-p=tm]').click(); await wait(() => $$('#ct-rut-tm .ct-rs').length === 1, 60); await sleep(400);
    set($('#ct-ri-tm'), f(60000)); $('.ct-rsave[data-p=tm]').click(); await wait(() => $$('#ct-rut-tm .ct-rs').length === 2, 60); await sleep(400);
    chk(R.slips.tm.length === 2, 'không thêm được phiếu thứ hai trong tháng: ' + R.slips.tm.length);
    chk(/Tổng thực tế/.test(txt('#ct-rut-tm')) && txt('#ct-rut-tm').includes(f(bk.tm.book - 40000)), 'không hiện tổng các phiếu: ' + txt('#ct-rut-tm'));
    chk(/Thiếu 40\.000/i.test(txt('#ct-rut-tm')), 'lệch theo tổng các phiếu sai: ' + txt('#ct-rut-tm'));
    nhac = '50.000'; $$('#ct-rut-tm .ct-red')[1].click(); await wait(() => R.slips.tm[1].amount === 50000, 60); await sleep(500);
    chk(R.slips.tm[1].amount === 50000 && /Thiếu 50\.000/i.test(txt('#ct-rut-tm')), 'sửa phiếu thứ hai không được: ' + txt('#ct-rut-tm'));
    nhac = 'Ghi nhầm'; $$('#ct-rut-tm .ct-rdel')[1].click(); await wait(() => R.slips.tm.length === 1, 60); await sleep(500);
    chk(R.slips.tm.length === 1 && $$('#ct-rut-tm .ct-rs').length === 1, 'xoá phiếu thứ hai không được');
    R.slips.ck.push({ id: 9601, amount: 1000, status: 'cho_nhan', note: '', by: 'QL', at: '2026-12-02 08:00:00', ca: { id: 182, date: '2026-12-02', shift: 'Sáng' } });   // phiếu làm ở ca
    await go(url, '#ct-tien-go');
    const rs = $('#ct-rut-ck .ct-rs[data-id="9601"]'); chk(rs && rs.querySelector('a[href*="doi-soat?id=182"]') && !rs.querySelector('.ct-red, .ct-rdel'), 'phiếu làm ở ca: phải dẫn tới ca và không sửa / xoá ở đây');
    // ----- 3. màn soát + xác nhận
    $('#ct-tien-go').click(); await wait('#cti', 200); await sleep(600); tran('màn soát');
    chk($('#cti-thu') && $('#cti-chi') && $('#cti-rut'), 'màn soát thiếu khung Thu / Chi / Tiền đưa cuối tháng');
    chk(/Doanh thu/.test(txt('#cti-thu')) && /Tổng chi phí/.test(txt('#cti-chi')) && /Lãi tạm tính/.test(txt('#cti-chi')), 'màn soát thiếu dòng tổng');
    chk($$('#cti-chi .ct-hm').length > 0, 'màn soát không có hạng mục chi');
    const h1 = $$('#cti-chi .ct-hm').find((x) => x.querySelector('.ct-row') || true); if (h1) { h1.open = true; await sleep(200); tran('mở hạng mục'); }
    chk($('#cti-rut-tm') && $('#cti-rut-ck'), 'thiếu tiền mặt / tài khoản ở màn soát');
    const n0 = dem('app_fin_tien_chot');
    $('#cti-form').requestSubmit(); await sleep(300); chk(dem('app_fin_tien_chot') === n0 && /Đã rút hết/.test(txt('#cti-err')), 'chưa tích mà vẫn gửi');
    $('#cti-rut [name=rut_tm]').checked = true; $('#cti-rut [name=rut_ck]').checked = true; $('#cti-form').requestSubmit(); await sleep(300);
    chk(dem('app_fin_tien_chot') === n0 && /đã soát/.test(txt('#cti-err')), 'chưa tích "đã soát" mà vẫn gửi');
    $('#cti-form [name=soat]').checked = true; set($('#cti-form [name=note]'), 'đã soát với sổ'); $('#cti-form').requestSubmit(); $('#cti-form')?.requestSubmit();
    await wait(() => $('#ct-tien.done'), 200); await sleep(600);
    chk(dem('app_fin_tien_chot') === n0 + 1, 'bấm hai lần chốt hai lần: ' + (dem('app_fin_tien_chot') - n0));
    const g = R.log.filter((x) => x[0] === 'app_fin_tien_chot').pop(); chk(g && g[3] && g[3].tm === true && g[3].ck === true, 'gửi thiếu xác nhận rút hết: ' + JSON.stringify(g));
    chk(/đã Chốt tiền tháng 11\/2026/.test(txt('#ct-tien')) && /đã soát với sổ/.test(txt('#ct-tien')), 'không hiện dải đã Chốt tiền: ' + txt('#ct-tien'));
    chk(/Nhật ký Chốt tiền \(1\)/i.test(txt('#ct-tien')), 'không có nhật ký Chốt tiền');
    tran('đã Chốt tiền');
    // ----- 4. sau Chốt tiền: quản lý bị khoá, Chủ vẫn sửa + chốt tháng được
    if (role === 'chu') {
      chk(!!$('#ct-add') && !!$('.ct-rsave') && $('#ct-close') && !$('#ct-close').disabled, 'Chủ: sau Chốt tiền phải còn sửa được và bấm Chốt tháng được');
    } else {
      chk(!$('#ct-add') && !$('.ct-rsave') && !$('.ct-addc') && !$('.ct-red') && $$('.ct-mv').every((x) => x.disabled), 'quản lý: sau Chốt tiền còn nút sửa tiền');
      chk(/khoá với quản lý/.test(txt('#ct-tien')), 'không nói rõ đã khoá với quản lý');
      const e = await rpc('app_fund_withdraw_save', { p_id: null, p: { branch_id: cn, method: 'tien_mat', kind: 'cuoi_thang', wdate: bk.date, amount: 1000, note: '' } }).then(() => '', (x) => x.message);
      chk(/CHỐT TIỀN/.test(e), 'máy chủ (giả) không chặn quản lý thêm phiếu sau Chốt tiền: ' + e);
    }
    const e2 = await rpc('app_fin_tien_chot', { p_branch: cn, p_month: M, p_note: '', p_rut: { tm: true, ck: true } }).then(() => '', (x) => x.message); chk(/đã Chốt tiền rồi/.test(e2), 'chốt lần hai không báo: ' + e2);
    // ----- 5. Mở lại Chốt tiền: lý do bắt buộc
    nhac = '   '; $('#ct-tien-mo').click(); await sleep(400); chk(dem('app_fin_tien_mo') === 0, 'lý do trống mà vẫn mở lại');
    nhac = 'sửa một khoản chi'; $('#ct-tien-mo').click(); await wait(() => $('#ct-tien') && !$('#ct-tien.done'), 100); await sleep(500);
    chk(dem('app_fin_tien_mo') === 1 && !R.chot[cn + M], 'mở lại không được');
    chk(!!$('.ct-rsave') && !!$('#ct-add'), 'mở lại rồi mà chưa sửa được');
    chk(/Nhật ký Chốt tiền \(2\)/i.test(txt('#ct-tien')) && /Mở lại Chốt tiền · .*sửa một khoản chi/i.test(($('#ct-tien')?.textContent || '').replace(/\s+/g, ' ')), 'nhật ký không ghi lần mở lại: ' + txt('#ct-tien'));
    chk(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (e) { fails.push('vấp: ' + (e.stack || e.message).slice(0, 400)); }
  out.push({ route: `flow_lct2 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
