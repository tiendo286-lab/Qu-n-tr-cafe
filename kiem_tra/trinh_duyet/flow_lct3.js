// Luật chốt tiền đợt 3 (tệp 279, luật 5 + Q1): SỬA THẲNG khoản thu chi của ca đã Hoàn thành ở khung ③ Chốt tháng — nút Sửa / × trên từng khoản (ghi rõ ca nào),
// hộp sửa có khung vàng xem trước "Sửa xong, số của ca này đổi…" (gọi máy chủ p_xem, không ghi gì), lý do bắt buộc, dòng bù Q1 (thiếu thêm → Quán chịu, dư thêm → Thu khác),
// sửa ngược → bỏ dòng bù, Xoá khoản; ca chờ đối soát → "Mở ca để sửa"; quản lý đã Chốt tiền → không còn nút, máy chủ chặn "Mở lại Chốt tiền trước"; Chủ vẫn sửa, nhật ký chu_sua.
// role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: rct_gia.js (window.__RCT: lech, xl, bu, caCho, chot).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(500); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => $('dialog[open] #ct-st'); const hetDlg = async () => { for (let i = 0; i < 60 && dlg(); i++) await sleep(100); };
  const role = new URLSearchParams(location.search).get('role') || 'chu'; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const R = window.__RCT; const goi = (xem) => R.log.filter((x) => x[0] === 'app_fin_ca_move_save' && x[5] === xem);
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    R.kho = []; R.kho_ok = null; R.chot = {}; R.caCho = []; R.lech = {}; R.xl = {}; R.bu = {};
    // dữ liệu mẫu: hai ca đã Hoàn thành của tháng, mỗi ca vài khoản thu chi ghi ở phiếu ca
    const { DATA } = await import('../test/data.js'); DATA.shift_report_moves = DATA.shift_report_moves || []; DATA.fin_move_cats = DATA.fin_move_cats || [];
    const caXong = DATA.shift_reports.filter((r) => r.branch_id === cn && r.work_date.startsWith(M) && r.status === 'hoan_thanh').slice(0, 2);
    if (caXong.length < 2) throw new Error('dữ liệu mẫu thiếu ca đã Hoàn thành của tháng');
    caXong.forEach((r, i) => { DATA.shift_report_moves = DATA.shift_report_moves.filter((x) => x.report_id !== r.id);
      DATA.shift_report_moves.push({ id: 97000 + i * 3, report_id: r.id, kind: 'tien_mat', amount: -23000 - i * 17000, note: 'Mua đá thử' + i },
        { id: 97001 + i * 3, report_id: r.id, kind: 'tien_mat', amount: -15000, note: 'Mua chanh thử' + i }); });
    await go(url, '#ct-s4');
    // ----- 1. nút Sửa / × trên từng khoản trong ca, ghi rõ ca nào
    const nut = $$('#ct-s4 .ct-mved');
    chk(nut.length > 0, 'khung ③ không có nút Sửa ở khoản trong ca');
    if (!nut.length) throw new Error('không có khoản trong ca để thử');
    const row0 = nut[0].closest('.ct-row'); const rid = Number(nut[0].dataset.r);
    chk(row0.querySelector('.ct-mvdel') && /Ca \S+ \d\d\/\d\d/.test(row0.textContent), 'khoản trong ca không có × hoặc không ghi ca nào');
    chk(!/sửa số tiền ở Sổ thu chi/.test(row0.textContent), 'còn chữ "sửa số tiền ở Sổ thu chi"');
    const am0 = Number((row0.querySelector('.ct-amt').textContent || '').replace(/[^\d−-]/g, '').replace('−', '-'));
    const isChi = /−|-/.test(row0.querySelector('.ct-amt').textContent);
    // ca đã xử lý xong lệch: thiếu tiền mặt 146.000 đã trừ lương; chuyển khoản khớp
    R.lech[rid] = { tien_mat: -146000, chuyen_khoan: 0 }; R.xl[rid] = { tien_mat: -146000, chuyen_khoan: 0 };
    row0.closest('details').open = true; await sleep(200);
    nut[0].click(); await wait(dlg);
    chk(dlg() && /Sửa khoản của ca/i.test(dlg().innerText) && /không cần mở lại ca/.test(dlg().innerText), 'không mở hộp Sửa khoản của ca');
    await wait(() => /không đổi/.test(txt('#ct-st-xem')), 40);
    chk(/không đổi/.test(txt('#ct-st-xem')), 'xem trước lúc mở hộp sai: ' + txt('#ct-st-xem'));
    tran('hộp sửa');
    // ----- 2. đổi số tiền → khung vàng xem trước (máy chủ p_xem, không ghi gì)
    const abs0 = Math.abs(am0); const moi = abs0 + 10000; const n0 = goi(false).length;
    set(dlg().querySelector('[name=amt]'), moi.toLocaleString('vi-VN'));
    const muc = isChi ? /thiếu 146\.000 → thiếu 136\.000/ : /thiếu 146\.000 → thiếu 156\.000/; const buMuc = isChi ? /Thu khác 10\.000/ : /Quán chịu 10\.000/;
    await wait(() => muc.test(txt('#ct-st-xem')), 40);
    chk(muc.test(txt('#ct-st-xem')) && buMuc.test(txt('#ct-st-xem')) && /giữ nguyên/.test(txt('#ct-st-xem')), 'xem trước không ghi số của ca đổi / dòng bù: ' + txt('#ct-st-xem'));
    chk(goi(true).length >= 2 && goi(false).length === n0 && !R.bu[rid + (row0.innerText.includes('Chuyển khoản') ? 'chuyen_khoan' : 'tien_mat')], 'xem trước đã ghi thật');
    // lý do bắt buộc
    dlg().requestSubmit(); await sleep(400);
    chk(dlg() && /Ghi lý do/.test(txt('#ct-st #ct-err')) && goi(false).length === n0, 'không bắt ghi lý do');
    set(dlg().querySelector('[name=ly_do]'), 'nhân viên ghi nhầm số');
    window.__CHAM = { app_fin_ca_move_save: 300 }; dlg().requestSubmit(); dlg()?.requestSubmit(); await hetDlg(); window.__CHAM = null; await sleep(900);
    chk(!dlg() && goi(false).length === n0 + 1, 'lưu không đóng hộp / bấm hai lần ghi hai lần: ' + (goi(false).length - n0));
    const pm = R.log.filter((x) => x[0] === 'app_fin_ca_move_save' && !x[5]).pop(); const item = pm ? pm[3].kind : 'tien_mat';
    chk(pm && pm[4] === 'nhân viên ghi nhầm số' && Math.abs(pm[3].amount) === moi && (pm[3].amount < 0) === isChi, 'gửi máy chủ sai: ' + JSON.stringify(pm));
    chk(R.bu[rid + item] === (isChi ? 10000 : -10000), 'không ghi dòng bù đúng: ' + R.bu[rid + item]);
    const row1 = $$(`#ct-s4 .ct-mved[data-r="${rid}"]`).map((b) => b.closest('.ct-row')).find((r) => r.querySelector('.ct-amt').textContent.includes(moi.toLocaleString('vi-VN')));
    chk(!!row1, 'trang không hiện số mới sau khi sửa');
    tran('sau khi sửa');
    // ----- 3. sửa ngược → bỏ dòng bù
    if (row1) {
      row1.querySelector('.ct-mved').click(); await wait(dlg);
      set(dlg().querySelector('[name=amt]'), abs0.toLocaleString('vi-VN'));
      await wait(() => /bỏ dòng bù/.test(txt('#ct-st-xem')), 40);
      chk(/bỏ dòng bù đã ghi trước/.test(txt('#ct-st-xem')), 'sửa ngược: xem trước không báo bỏ dòng bù: ' + txt('#ct-st-xem'));
      set(dlg().querySelector('[name=ly_do]'), 'trả lại'); dlg().requestSubmit(); await hetDlg(); await sleep(900);
      chk(!dlg() && R.bu[rid + item] === 0, 'sửa ngược không bỏ dòng bù: ' + R.bu[rid + item]);
    }
    // ----- 4. Xoá khoản (cũng xem trước, lý do bắt buộc)
    const row2 = $$(`#ct-s4 .ct-mvdel[data-r="${rid}"]`).map((b) => b.closest('.ct-row')).find((r) => r.querySelector('.ct-amt').textContent.includes(abs0.toLocaleString('vi-VN')));
    chk(!!row2, 'không thấy khoản sau khi sửa ngược');
    if (row2) {
      const nTruoc = $$('#ct-s4 .ct-mved').length;
      row2.querySelector('.ct-mvdel').click(); await wait(dlg);
      chk(/Xoá khoản của ca/i.test(dlg().innerText) && !dlg().querySelector('[name=amt]'), 'hộp Xoá không đúng');
      await wait(() => /đổi/.test(txt('#ct-st-xem')) && !/Đang tính/.test(txt('#ct-st-xem')), 40);
      chk(/Sửa xong, số của ca này đổi/.test(txt('#ct-st-xem')), 'Xoá: không xem trước: ' + txt('#ct-st-xem'));
      tran('hộp xoá');
      set(dlg().querySelector('[name=ly_do]'), 'ghi trùng'); dlg().requestSubmit(); await hetDlg(); await sleep(900);
      const px = R.log.filter((x) => x[0] === 'app_fin_ca_move_save' && !x[5]).pop();
      chk(!dlg() && px && px[3].delete === true && $$('#ct-s4 .ct-mved').length === nTruoc - 1, 'Xoá khoản không chạy / khoản còn trên trang');
    }
    // ----- 5. ca còn chờ đối soát → "Mở ca để sửa", không có nút Sửa
    const conLai = $$('#ct-s4 .ct-mved');
    if (conLai.length) {
      const rc = Number(conLai[0].dataset.r); R.caCho = [rc]; await go(url, '#ct-s4');
      chk(!$(`#ct-s4 .ct-mved[data-r="${rc}"]`) && $(`#ct-s4 .ct-mvca[href*="doi-soat?id=${rc}"]`), 'ca chờ đối soát vẫn có nút Sửa / thiếu "Mở ca để sửa"');
      const e = await rpc('app_fin_ca_move_save', { p_report: rc, p_mkey: null, p: { kind: 'tien_mat', amount: -1000, note: 'thử' }, p_reason: 'thử', p_xem: false }).then(() => '', (x) => x.message);
      chk(/chưa Hoàn thành đối soát/.test(e), 'máy chủ giả không chặn ca chờ: ' + e);
      R.caCho = [];
    }
    // ----- 6. đã Chốt tiền: quản lý không còn nút, máy chủ chặn; Chủ vẫn sửa, nhật ký chu_sua
    R.chot[cn + M] = { by: 'Quản lý thử', at: '2026-12-02 10:00:00', note: null };
    await go(url, '#ct-s4');
    const b3 = $('#ct-s4 .ct-mved');
    if (role === 'chu') {
      chk(!!b3, 'Chủ: sau Chốt tiền mất nút Sửa');
      if (b3) {
        b3.closest('details').open = true; b3.click(); await wait(dlg);
        const r3 = b3.closest('.ct-row'); const a3 = Math.abs(Number((r3.querySelector('.ct-amt').textContent || '').replace(/[^\d]/g, '')));
        set(dlg().querySelector('[name=amt]'), (a3 + 1000).toLocaleString('vi-VN')); set(dlg().querySelector('[name=ly_do]'), 'Chủ sửa sau Chốt tiền');
        await sleep(700); dlg().requestSubmit(); await hetDlg(); await sleep(900);
        chk(!dlg() && R.chot[cn + M] && R.tienLog.some((l) => l.action === 'chu_sua'), 'Chủ sửa sau Chốt tiền: dấu mất hoặc không ghi nhật ký');
        chk(/Chủ sửa sau khi Chốt tiền/.test($('#ct-tien')?.textContent || ''), 'nhật ký Chốt tiền không ghi "Chủ sửa sau khi Chốt tiền"');
      }
    } else {
      chk(!b3 && !$('#ct-s4 .ct-mvdel'), 'quản lý: sau Chốt tiền còn nút Sửa / × khoản trong ca');
      const mv = $('#ct-s4 .ct-mv'); const rr = mv ? Number(mv.dataset.r) : rid;
      const e = await rpc('app_fin_ca_move_save', { p_report: rr, p_mkey: mv ? mv.dataset.k : null, p: { amount: -1000 }, p_reason: 'thử', p_xem: false }).then(() => '', (x) => x.message);
      chk(/Mở lại Chốt tiền trước/.test(e), 'quản lý sau Chốt tiền: máy chủ không chặn: ' + e);
    }
    tran('sau Chốt tiền');
    R.chot = {};
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  out.push({ route: `flow_lct3 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
