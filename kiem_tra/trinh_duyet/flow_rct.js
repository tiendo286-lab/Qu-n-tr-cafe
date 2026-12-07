// Tệp 267–269 (Chốt tháng): ① Rút tiền cuối tháng · ② Doanh thu − phiếu chi − nợ · ③ Thu chi theo hạng mục · hộp Chốt tháng (ai chịu lệch) · chỉ Chủ chốt. role=chu / qlt / ql, máy tính + --phone
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(500); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; }; const hetDlg = () => wait(() => !dlg(), 60);
  const so = (s) => Number(String(s).replace(/[^\d-]/g, '')); const f = (n) => Number(n).toLocaleString('vi-VN');
  const role = new URLSearchParams(location.search).get('role') || 'chu'; const asked = []; let tra = true; window.confirm = (m) => { asked.push(m); return tra; }; let nhac = 'thử'; window.prompt = () => nhac;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const R = window.__RCT; const dem = (t) => R.log.filter((x) => x[0] === t).length;
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`; const veLai = () => wait(() => $('#ct-s-rut') && !$('#ct-s-rut').dataset.cu, 100);
    const danh = () => { if ($('#ct-s-rut')) $('#ct-s-rut').dataset.cu = '1'; };   // đánh dấu khung cũ để biết trang đã vẽ lại
    if (role === 'ql') R.giao(cn);
    R.kho = [{ doc_no: 'PX-THU-01', date: M + '-10', state: 'da_nhan', total: 400000 }, { doc_no: 'PX-THU-02', date: M + '-20', state: 'da_nhan', total: 600000 }]; R.bat_ext = true; R.epChot = true;
    R.dups = [{ debt_id: 1, date: M + '-12', amount: 300000, pm: 'tien_mat', no: 'Kho tổng', chi: 'Mua sữa' }];
    await go(url, '#ct-s-rut');
    const D0 = await rpc('app_fin_month', { p_branch: cn, p_month: M }); const bk = { tm: D0.rut.tm.book, ck: D0.rut.ck.book };
    // ----- khung ① ② ③ hiện đủ, đúng thứ tự, số khớp
    chk($('#ct-s-rut') && $('#ct-s-phep') && $('#ct-s4'), 'thiếu một trong ba khung ① ② ③');
    chk($('#ct-s-rut').compareDocumentPosition($('#ct-s4')) & 4 && $('#ct-s4').compareDocumentPosition($('#ct-s6')) & 4, 'thứ tự khung sai');
    chk(txt('#ct-rut-tm').includes(f(bk.tm)) && txt('#ct-rut-ck').includes(f(bk.ck)), `khung ① không hiện số theo sổ ${bk.tm} / ${bk.ck}: ${txt('#ct-rut-tm')}`);
    chk(!/chưa khớp với "theo sổ"/.test(txt('#ct-s-phep')), 'khung ② báo lệch với khung ①');
    chk(/Chưa nhập đủ số rút/.test(txt('#ct-lq')), 'chưa nhập số mà không báo: ' + txt('#ct-lq'));
    chk(/1 khoản nghi ghi trùng/.test(txt('.ct-dup')), 'không cảnh báo khoản nghi ghi trùng');
    chk(/Doanh thu/.test(txt('#ct-s-phep')) && /Phiếu chi/.test(txt('#ct-s-phep')) && /= Phải rút về/.test(txt('#ct-s-phep')), 'khung ② thiếu dòng');
    { // 07/12: bảng Phải rút về 3 cột Tiền mặt · Tài khoản · Cộng; Rút cuối tháng chưa nhập thì đỏ
      const so = (t) => { const v = Number(String(t).replace(/[^\d]/g, '')); return /[−-]/.test(t) ? -v : v; };
      const hd = $$('#ct-s-phep .ct-pt .ct-pth > *').map((x) => x.textContent.trim()); chk(hd.join('|') === 'Khoản|Tiền mặt|Tài khoản|Cộng', 'bảng Phải rút về không có 4 cột: ' + hd.join('|'));
      const ph = $('#ct-s-phep .ct-pt .ct-ptp'); const v = ph ? [...ph.children].slice(1).map((x) => so(x.textContent)) : [];
      chk(/= Phải rút về/.test(ph?.textContent || '') && v.length === 3 && v[0] + v[1] === v[2], 'dòng = Phải rút về không đủ 3 số / cộng sai: ' + v.join(','));
      chk(/chưa nhập/.test(txt('#ct-s-phep .ct-ptc')) && $('#ct-s-phep .ct-ptc.thieu'), 'dòng Rút cuối tháng chưa nhập không hiện đỏ: ' + txt('#ct-s-phep .ct-ptc'));
      chk($('#ct-lq.cho'), 'ô Lệch quỹ chưa nhập phải có lớp cho');
      chk(document.documentElement.scrollWidth <= innerWidth + 1, 'trang tràn ngang: ' + document.documentElement.scrollWidth); }
    chk(!$('.ct-pos, .pc-sub') || !/ĐỐI CHIẾU: LÃI TẠM TÍNH/.test(document.body.innerText), 'còn khối đối chiếu cũ');
    // ----- ① nhập số rút
    $('.ct-rsave[data-p=tm]').click(); await sleep(300); chk(dem('app_fund_withdraw_save') === 0, 'ô trống mà vẫn lưu');
    set($('#ct-ri-tm'), f(bk.tm - 50000)); danh(); $('.ct-rsave[data-p=tm]').click(); $('.ct-rsave[data-p=tm]').click(); await veLai(); await sleep(300);
    chk(dem('app_fund_withdraw_save') === 1, 'bấm hai lần lưu hai phiếu: ' + dem('app_fund_withdraw_save')); chk(/Thiếu 50\.000/i.test(txt('#ct-rut-tm')), 'không hiện Thiếu 50.000: ' + txt('#ct-rut-tm'));
    // 08/12 (anh Tiến): hết tháng → ô tài khoản ở Chốt tháng chỉ nhận 0; tiền rút muộn làm phiếu "Chuyển tiền về quỹ" ở ca của ngày chuyển
    const n0 = dem('app_fund_withdraw_save'); set($('#ct-ri-ck'), f(bk.ck + 20000)); $('.ct-rsave[data-p=ck]').click(); await sleep(400);
    chk(dem('app_fund_withdraw_save') === n0, 'ô tài khoản sau cuối tháng vẫn lưu số > 0');
    chk(/Chuyển tiền về quỹ/.test(txt('#ct-rut-ck .ct-rhint')) && /chỉ nhập 0/.test(txt('#ct-rut-ck .ct-rhint')), 'không nhắc làm phiếu ở ca: ' + txt('#ct-rut-ck'));
    set($('#ct-ri-ck'), '0'); danh(); $('.ct-rsave[data-p=ck]').click(); await veLai(); await sleep(300);
    chk(R.slips.ck.length === 1 && R.slips.ck[0].amount === 0, 'không lưu được số 0');
    nhac = f(5000); $('.ct-red[data-p=ck]').click(); await sleep(400); nhac = 'thử'; chk(R.slips.ck[0].amount === 0, 'sửa phiếu tài khoản lên số > 0 mà vẫn lưu');
    // phiếu làm ở ca (Chuyển tiền về quỹ, chọn tháng này) → khung vẫn tính lệch; còn tiền trong tài khoản thì hiện
    R.slips.ck = [{ id: 9701, amount: bk.ck + 20000, status: 'cho_nhan', note: '', by: 'QL', at: '2026-12-02 08:00:00', ca: { id: 182, date: '2026-12-02', shift: 'Sáng' } }];
    R.bank_real = bk.ck + 320000; await go(url, '#ct-s-rut');
    chk(/Thừa 20\.000/i.test(txt('#ct-rut-ck')), 'không hiện Thừa 20.000: ' + txt('#ct-rut-ck')); chk(/Thiếu 30\.000/.test(txt('#ct-lq')) && /Tiền mặt thiếu 50\.000/.test(txt('#ct-lq')) && /Tài khoản thừa 20\.000/.test(txt('#ct-lq')), 'dòng Lệch quỹ cuối tháng sai: ' + txt('#ct-lq'));
    chk(/Còn trong tài khoản/.test(txt('#ct-rut-ck .ct-rcon')) && txt('#ct-rut-ck .ct-rcon').includes('300.000'), 'không hiện còn 300.000 trong tài khoản: ' + txt('#ct-rut-ck'));
    R.bank_real = null;
    // tháng sau lệch ngân hàng đúng bằng tiền tháng trước còn trong tài khoản → ghi lý do
    { const dk0 = R.dk; R.bank_real = 300000; const sl0 = R.slips; R.slips = { tm: [], ck: [] };
      R.dk = { ok: false, items: [{ k: 'ngan_hang', ten: 'Tài khoản khớp ngân hàng', ok: false, n: 2, text: 'Tài khoản lệch ngân hàng từ ngày 01', list: [{ date: M + '-01', so: 1000000, bank: 1300000, lech: -300000 }, { date: M + '-02', so: 900000, bank: 1100000, lech: -200000 }] }] };
      await go(url, '#ct-s-rut'); const nh = $('li.ct-vi[data-k=ngan_hang]')?.textContent.replace(/\s+/g, ' ') || '';
      chk(/đúng bằng tiền tài khoản tháng 10\/2026/.test(nh) && (nh.match(/tiền tháng trước chưa rút/g) || []).length === 1, 'lệch ngân hàng không ghi lý do tiền tháng trước chưa rút: ' + nh.slice(0, 300));
      R.dk = dk0; R.bank_real = null; R.slips = sl0; await go(url, '#ct-s-rut'); }
    // ----- ③ hạng mục
    const hm = (re) => $$('.ct-hm').find((x) => re.test(x.querySelector('summary').innerText));
    chk(/100%/.test(txt('.ct-hmr')), 'dòng Doanh thu không ghi 100%'); const kho = hm(/Hàng kho tổng giao cho quán/); chk(kho && /Chưa chốt/i.test(kho.innerText) && kho.innerText.includes('1.000.000'), 'dòng kho tổng sai: ' + (kho?.innerText || 'không có'));
    chk(/tiền nguyên liệu kho tổng chưa xác nhận/.test(txt('#ct-hm-thieu')), 'không nhắc kho tổng chưa xác nhận'); chk($$('.ct-hm .ct-hmp').some((x) => /%/.test(x.textContent)), 'không có cột %');
    const mb = hm(/Mặt bằng/); chk(mb && /Chưa ghi/.test(mb.innerText), 'mục chưa có khoản không ghi "Chưa ghi"');
    if (role === 'chu') {
      // thêm khoản anh trả ngoài vào đúng mục, mục vẫn mở sau khi vẽ lại
      mb.open = true; mb.dispatchEvent(new Event('toggle')); mb.querySelector('.ct-addc').click(); await wait(() => dlg());
      chk(dlg().querySelector('input[name=nguon][value=ngoai]')?.checked, 'Chủ thêm khoản: không mặc định Anh trả ngoài'); chk(dlg().querySelector('[name=cat]').selectedOptions[0].textContent.includes('Mặt bằng'), 'không đặt sẵn mục');
      set(dlg().querySelector('[name=note]'), 'Tiền nhà tháng 11'); set(dlg().querySelector('[name=amt]'), '15000000'); danh(); dlg().querySelector('form').requestSubmit(); dlg().querySelector('form').requestSubmit(); await hetDlg(); await veLai(); await sleep(300);
      chk(dem('app_ext_entry_save') === 1, 'bấm hai lần ghi hai khoản trả ngoài'); const mb2 = hm(/Mặt bằng/); chk(mb2.open, 'mục không giữ trạng thái mở'); chk(/Tiền nhà tháng 11/.test(mb2.innerText) && /anh trả ngoài/.test(mb2.innerText) && mb2.querySelector('summary').innerText.includes('15.000.000'), 'khoản trả ngoài không hiện trong mục: ' + mb2.innerText.slice(0, 200));
      const D1 = await rpc('app_fin_month', { p_branch: cn, p_month: M }); chk(D1.rut.tm.book === bk.tm && D1.rut.ck.book === bk.ck, 'khoản trả ngoài làm đổi số phải rút');
      tran('mục đang mở');
      // tệp 274: chưa Chốt tiền thì nút Chốt tháng khoá; quản lý (ở đây Chủ gọi thay) Chốt tiền rồi mới chốt
      chk($('#ct-close').disabled && /Chờ quản lý Chốt tiền/.test(txt('#ct-cho-tien')), 'chưa Chốt tiền mà nút Chốt tháng không khoá');
      await rpc('app_fin_tien_chot', { p_branch: cn, p_month: M, p_note: null, p_rut: { tm: true, ck: true } }); danh(); await go(url, '#ct-s-rut');
      // chốt bị chặn: thiếu lý do / chưa nhận tiền / chưa xác nhận kho
      $('#ct-close').click(); await wait(() => dlg()); chk(dlg().querySelectorAll('.ct-cl').length === 2, 'hộp chốt không đủ 2 khối lệch'); chk(!dlg().querySelector('.ct-cl[data-p=ck] input[type=radio]'), 'quỹ thừa mà vẫn cho chọn ai chịu');
      dlg().querySelector('form').requestSubmit(); await sleep(300); chk(dem('app_fin_close') === 0 && /Ghi lý do/.test(dlg().innerText), 'thiếu lý do mà vẫn gửi'); tran('hộp chốt');
      set(dlg().querySelector('[name=reason-tm]'), 'đếm thiếu'); set(dlg().querySelector('[name=reason-ck]'), 'khách chuyển dư'); dlg().querySelector('form').requestSubmit(); await sleep(400);
      chk(dem('app_fin_close') === 1 && /chờ Chủ bấm Đã nhận tiền/.test(dlg().innerText), 'chưa nhận tiền mà không báo: ' + dlg().innerText.slice(-200)); dlg().querySelector('[data-x]').click(); await hetDlg();
      for (const k of ['tm', 'ck']) { danh(); $(`.ct-rok[data-p=${k}]`).click(); await veLai(); await sleep(300); }
      chk(R.slips.tm[0].status === 'da_nhan' && R.slips.ck[0].status === 'da_nhan' && !$('.ct-red') && !$('.ct-rdel:not([data-nhan])') && !$('.ct-rok'), 'Đã nhận tiền xong mà chưa khoá số');
      chk($$('#ct-rut-tm .ct-rdel[data-nhan]').length === 1 && !$('#ct-rut-ck .ct-rdel'), 'tệp 282 (L21): Chủ phải có nút xoá phiếu rút đã nhận ngoài ca (ghi lý do); phiếu làm ở ca chỉ xoá ở ca'); chk(asked.some((m) => /Xác nhận đã nhận/.test(m)), 'không hỏi lại khi nhận tiền');
      $('#ct-close').click(); await wait(() => dlg()); set(dlg().querySelector('[name=reason-tm]'), 'đếm thiếu'); set(dlg().querySelector('[name=reason-ck]'), 'khách chuyển dư'); dlg().querySelector('form').requestSubmit(); await sleep(400);
      chk(/Chưa xác nhận tiền nguyên liệu kho tổng/.test(dlg().innerText), 'chưa xác nhận kho mà không chặn'); dlg().querySelector('[data-x]').click(); await hetDlg();
      const k1 = hm(/Hàng kho tổng giao cho quán/); k1.open = true; k1.dispatchEvent(new Event('toggle')); chk(k1.querySelectorAll('.ct-row').length >= 3, 'không liệt kê phiếu xuất kho'); danh(); k1.querySelector('.ct-khook').click(); await veLai(); await sleep(300);
      chk(/Đã xác nhận/i.test(hm(/Hàng kho tổng giao cho quán/).innerText) && !/kho tổng chưa xác nhận/.test(txt('#ct-hm-thieu')), 'xác nhận kho không hiện');
      // chốt: quản lý chịu 30.000, quán chịu 20.000
      $('#ct-close').click(); await wait(() => dlg()); const bx = dlg().querySelector('.ct-cl[data-p=tm]'); chk(bx.querySelector('.ct-clq').hidden, 'chưa chọn Quản lý chịu mà đã hiện danh sách');
      const rq = bx.querySelector('input[value=ql]'); rq.checked = true; rq.dispatchEvent(new Event('change', { bubbles: true })); chk(!bx.querySelector('.ct-clq').hidden && bx.querySelector('.ct-clq').offsetHeight > 0, 'chọn Quản lý chịu không hiện danh sách');
      set(dlg().querySelector('[name=reason-tm]'), 'đếm thiếu'); set(dlg().querySelector('[name=reason-ck]'), 'khách chuyển dư'); dlg().querySelector('form').requestSubmit(); await sleep(300); chk(/gõ số tiền ít nhất một người/.test(dlg().innerText), 'Quản lý chịu mà chưa gõ tiền vẫn gửi');
      set(bx.querySelectorAll('.ct-clp')[0], '60000'); dlg().querySelector('form').requestSubmit(); await sleep(300); chk(/nhiều hơn số thiếu/.test(dlg().innerText), 'quản lý chịu quá số thiếu mà không chặn');
      set(bx.querySelectorAll('.ct-clp')[0], '30000'); await sleep(100); chk(/20\.000/.test(bx.querySelector('.ct-clr').textContent), 'phần quán chịu còn lại sai: ' + bx.querySelector('.ct-clr').textContent); tran('hộp chốt có quản lý');
      const n0 = dem('app_fin_close'); danh(); dlg().querySelector('form').requestSubmit(); dlg().querySelector('form').requestSubmit(); await hetDlg(); await wait(() => $('#ct-reopen'), 100); await sleep(400);
      const goi = R.log.filter((x) => x[0] === 'app_fin_close').pop()[1]; chk(dem('app_fin_close') === n0 + 1, 'bấm hai lần chốt hai lần');
      chk(JSON.stringify(goi) === JSON.stringify([{ method: 'tien_mat', quan_chiu: 20000, reason: 'đếm thiếu', people: [{ employee_id: 901, amount: 30000 }] }, { method: 'chuyen_khoan', quan_chiu: -20000, reason: 'khách chuyển dư', people: [] }]), 'gói lệch gửi sai: ' + JSON.stringify(goi));
      chk($('#ct-reopen') && !$('#ct-close') && !$('#ct-add') && !$('.ct-rsave') && !$('.ct-khook') && !$('.ct-addc') && !$('.ct-xdel'), 'tháng đã chốt mà còn nút sửa'); chk($('.ct-status.done') && getComputedStyle($('.ct-status.done')).backgroundColor !== 'rgb(255, 255, 255)' && $('#ct-s6 .ct-o2[data-ai=chu][data-m=xanh] #ct-reopen'), 'tháng đã chốt: đầu trang không xanh / ô Chủ không xanh');   // 07/12 chk(/ĐÃ XỬ LÝ LỆCH KHI CHỐT/.test(txt('#ct-s-rut')) && /Quản lý thử A chịu 30\.000/.test(txt('#ct-s-rut')) && /quán chịu 20\.000/.test(txt('#ct-s-rut')) && /ghi thu khác/.test(txt('#ct-s-rut')), 'không hiện cách đã xử lý lệch: ' + txt('.ct-xl'));
      tran('tháng đã chốt');
      // mở lại → xoá khoản trả ngoài
      nhac = 'sửa số'; danh(); $('#ct-reopen').click(); await wait('#ct-close', 100); await sleep(300); chk(!!$('#ct-close') && !$('#ct-close').disabled, 'mở lại không trả nút chốt (dấu Chốt tiền phải giữ)');
      const mb3 = hm(/Mặt bằng/); danh(); mb3.querySelector('.ct-xdel').click(); await veLai(); await sleep(300); chk(dem('app_ext_entry_delete') === 1 && /Chưa ghi/.test(hm(/Mặt bằng/).innerText), 'xoá khoản trả ngoài không được');
    } else {
      chk(!$('#ct-close') && /Chỉ Chủ chốt tháng/.test(txt('#ct-chi-chu')), 'không phải Chủ mà có nút chốt'); chk(!$('.ct-rok') && !$('.ct-khook') && !$('.ct-xdel'), 'không phải Chủ mà có nút Đã nhận tiền / Xác nhận kho / Xoá khoản trả ngoài');
      chk(!!$('.ct-rsave'), 'quản lý không nhập được số rút'); $('#ct-add').click(); await wait(() => dlg()); chk(!dlg().querySelector('input[name=nguon]'), 'không phải Chủ mà được chọn Anh trả ngoài'); dlg().querySelector('[data-x]').click(); await hetDlg();
      const e = await rpc('app_fin_close', { p_branch: cn, p_month: M, p_note: '', p_lech: [] }).then(() => '', (x) => x.message); chk(/Chỉ Chủ/.test(e), 'máy chủ giả không chặn người khác chốt: ' + e);
    }
    chk(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (e) { fails.push('vấp: ' + (e.stack || e.message).slice(0, 400)); }
  out.push({ route: `flow_rct ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
