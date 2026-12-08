// Tệp 242 (phần 5): khung Còn thiếu để chốt tháng (nợ khách, ca thiếu phiếu, ca dư) · khoá khoản sinh từ ca · Công nợ: Khách không trả → Trừ lương, sửa số / xoá · hỏi lại phiếu giống · khoá nút · Quỹ kho. role=chu / qlt / ql / kt
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(400); chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${h} ${document.documentElement.scrollWidth}`); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; }; const hetDlg = () => wait(() => !dlg(), 60);
  const quyQuan = () => { const q = dlg().querySelector('input[name=nguon][value=quy]'); if (q) { q.checked = true; q.dispatchEvent(new Event('change', { bubbles: true })); } };   // tệp 267: Chủ thêm khoản mặc định "Anh trả ngoài" — bài này thử khoản lấy từ quỹ quán
  const gui = () => { const f = dlg().querySelector('form'); f.requestSubmit(); f.requestSubmit(); };   // bấm hai lần liền
  const role = new URLSearchParams(location.search).get('role') || 'chu'; const asked = []; let tra = true; window.confirm = (m) => { asked.push(m); return tra; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const P = window.__P5; const dem = (t) => P.log.filter((x) => x[0] === t).length;
    const ngay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const M = ngay.slice(0, 7);
    if (['chu', 'qlt'].includes(role)) {
      const B = await rpc('app_fin_branches'); const cn = B.branches[0].id;
      P.thieu = [{ date: M + '-01', shift: 'Sáng' }, { date: M + '-01', shift: 'Chiều' }, { date: M + '-02', shift: 'Tối' }]; P.du = [{ id: 1, date: M + '-01', shift: 'Tối', item: 'tien_mat', amount: 50000 }]; P.no_khach = true;
      await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: cn, grp: 'khach', name: 'Khách áo xanh', amount: 80000, kind: 'bill', date: ngay } });
      await go(`#/quan-ly/chot-thang?cn=${cn}&thang=${M}`, '#ct-miss');
      chk(/nợ khách hàng chưa thu \/ chưa trừ lương/.test(txt('#ct-miss')) && /Khách áo xanh/.test($('#ct-miss').textContent), 'thiếu dòng nợ khách: ' + txt('#ct-miss').slice(0, 200)); chk(/3 ca dự kiến chưa có phiếu/.test(txt('#ct-miss')), 'thiếu dòng ca thiếu phiếu'); chk(/1 ca dư tiền đang "Để sau"/.test(txt('#ct-miss')), 'thiếu dòng ca dư');
      $('.ct-tp details').open = true; $('[data-tp=nghi]').click(); await sleep(300); chk(dem('app_fin_thieu_ghi') === 0, 'chưa tích ca mà vẫn ghi');
      $$('.ct-tpc')[0].click(); $('[data-tp=nghi]').click(); await wait('#ct-tg'); await sleep(500); chk(/Quán nghỉ/.test($('#ct-tg')?.textContent || '') && /2 ca dự kiến/.test(txt('#ct-miss')), 'ghi Quán nghỉ không hiện: ' + ($('#ct-tg')?.textContent || 'không có'));
      $('.ct-tp details').open = true; $('#ct-tp-all').click(); $('[data-tp=ly_do]').click(); await wait(() => dlg()); dlg().querySelector('form').requestSubmit(); await sleep(200); chk(!!dlg(), 'thiếu lý do mà hộp đóng'); set(dlg().querySelector('[name=ly_do]'), 'mất điện'); dlg().querySelector('form').requestSubmit(); await wait(() => !$('.ct-tp')); await sleep(400); chk(/mất điện/.test($('#ct-tg').textContent), 'lý do không hiện'); chk(!$('.ct-tp'), 'ghi hết mà còn dòng thiếu phiếu');
      $('#ct-tg details').open = true; $$('.ct-tgx')[0].click(); await wait('.ct-tp'); chk(!!$('.ct-tp'), 'Bỏ ghi không trả lại');
      // khoá khoản sinh từ phiếu chi của ca + nhóm kho tổng không còn trong danh sách
      const e1 = await rpc('app_fin_entry_save', { p_id: null, p: { branch_id: cn, entry_date: ngay, kind: 'chi', category_id: (await rpc('app_fin_types')).cats.find((c) => c.kind === 'chi').id, amount: 50000, note: 'Chi từ ca', pay_method: 'chuyen_khoan' } });
      P.bank = { ['e:' + e1]: { id: 7, shift: 'Sáng', date: M + '-01' } }; await go(`#/quan-ly/chot-thang?cn=${cn}&thang=${M}`, '#ct-s4'); document.querySelectorAll('.ct-hm').forEach((x) => { x.open = true; });   /* tệp 267: khoản nằm trong dòng hạng mục, bấm mới mở */ chk(/🔒\s*Mở ca Sáng 01\/\d\d để sửa/.test(txt('.ct-bk')) && $('.ct-bk a').getAttribute('href').includes('id=7'), 'khoản sinh từ ca chưa khoá: ' + txt('.ct-bk')); chk(!$(`.ct-ed[data-id="${e1}"]`) && !$(`.ct-del[data-id="${e1}"]`), 'còn nút Sửa / ×');
      $('#ct-add').click(); await wait(() => dlg()); quyQuan(); chk(![...dlg().querySelectorAll('[name=cat] option')].some((o) => /kho tổng/i.test(o.textContent)), 'còn nhóm kho tổng'); const n0 = dem('app_fin_entry_save'); const opt = [...dlg().querySelectorAll('[name=cat] option')].find((o) => o.value); set(dlg().querySelector('[name=cat]'), opt.value); set(dlg().querySelector('[name=note]'), 'Tiền thử'); set(dlg().querySelector('[name=amt]'), '10000');
      window.__CHAM = { app_fin_entry_save: 400 }; gui(); await hetDlg(); chk(dem('app_fin_entry_save') === n0 + 1, 'bấm hai lần ghi hai khoản'); window.__CHAM = null;
      await wait('#ct-add'); await sleep(500); P.trung = true; asked.length = 0; tra = false; $('#ct-add').click(); await wait(() => dlg()); quyQuan(); set(dlg().querySelector('[name=cat]'), opt.value); set(dlg().querySelector('[name=note]'), 'Tiền thử'); set(dlg().querySelector('[name=amt]'), '10000'); gui(); await sleep(500); chk(asked.length === 1 && /Vừa có phiếu giống lúc 10:05, vẫn ghi\?/.test(asked[0]), 'không hỏi lại: ' + asked.join('|')); chk(dem('app_fin_entry_save') === n0 + 1 && /Chưa ghi/.test(dlg()?.innerText || ''), 'từ chối mà vẫn ghi');
      tra = true; gui(); await hetDlg(); chk(dem('app_fin_entry_save') === n0 + 2, 'đồng ý mà không ghi'); P.trung = false;
    }
    if (['chu', 'qlt', 'ql'].includes(role)) {
      // ca có nợ khách
      const ov = await rpc('app_ca_overview', { p_date: ngay }); const o = ov.find((x) => x.branch_code === 'LLB') || ov[0]; const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: ngay, p_shift: ov[0].shift }); const data = (await import('./data.js')).DATA; const r = data.shift_reports.find((x) => x.id === id); r.status = 'hoan_thanh';
      data.shift_debts = data.shift_debts || []; data.shift_debts.push({ id: 9901, branch_id: o.branch_id, report_id: id, table_name: 'Bàn 5', amount: 90000, kind: 'muon', grp: 'khach', created_at: ngay + ' 08:00:00' }, { id: 9902, branch_id: o.branch_id, report_id: null, table_name: 'Ghi nhầm', amount: 450000, kind: 'bill', grp: 'khach', created_at: ngay + ' 08:00:00' });
      const pg = `#/quan-ly/cong-no?cn=${o.branch_id}&p=${encodeURIComponent('khach|khách')}`; await go(pg, '.cn-sum');
      const nut = (c, i) => $(`.${c}[data-id="${i}"]`); chk(!!nut('cn-tlb', 9901) && !nut('cn-tlb', 9902), 'nút Trừ lương sai chỗ'); chk(!!nut('cn-fix', 9902) && !nut('cn-fix', 9901), 'nút Sửa số sai chỗ');
      if (nut('cn-tlb', 9901)) {
        nut('cn-tlb', 9901).click(); await wait('.cn-tld'); chk(!$$('.cn-tld [data-tlc]').some((c) => c.checked), 'tích sẵn người'); chk(/Pha chế/.test(txt('.cn-tld')), 'không hiện vai trò'); chk(/khách trả thì đưa nhân viên, không cho vào két/.test(txt('.cn-tld')), 'thiếu câu nhắc');
        dlg().querySelector('form').requestSubmit(); await sleep(150); chk(/Tích người/.test(txt('.cn-tld .cn-err')), 'không chặn chưa tích'); $$('.cn-tld [data-tlc]').forEach((c) => c.click()); await sleep(100); chk($$('.cn-tld .stc-tkr .input').map((i) => i.value).join() === '45.000,45.000', 'chia đều sai: ' + $$('.cn-tld .stc-tkr .input').map((i) => i.value)); dlg().querySelector('form').requestSubmit(); await sleep(150); chk(/lý do/.test(txt('.cn-tld .cn-err')), 'không bắt lý do');
        set($$('.cn-tld .stc-tkr .input')[0], '40.000'); set(dlg().querySelector('[name=why]'), 'khách quỵt'); dlg().querySelector('form').requestSubmit(); await sleep(150); chk(/phải đúng/.test(txt('.cn-tld .cn-err')), 'không chặn lệch tổng'); set($$('.cn-tld .stc-tkr .input')[0], '45.000'); window.__CHAM = { app_cn_tl: 300 }; gui(); await hetDlg(); window.__CHAM = null; chk(dem('app_cn_tl') === 1, 'trừ lương hai lần');
        await wait('.cn-tlhuy'); chk(/Khách không trả — đã trừ lương: Người thử A 45.000, Người thử B 45.000/.test(txt('.cn-wrap')) && /đưa nhân viên, không cho vào két/.test(txt('.cn-wrap')), 'dòng đã trừ lương: ' + txt('.cn-wrap').slice(0, 300));
        nut('cn-tlhuy', 9901).click(); await wait(() => dlg()); dlg().querySelector('form').requestSubmit(); await sleep(100); chk(!!dlg(), 'huỷ thiếu lý do'); set(dlg().querySelector('[name=why]'), 'nhầm'); gui(); await hetDlg(); await wait(() => nut('cn-tlb', 9901)); chk(dem('app_cn_tl_huy') === 1 && !!nut('cn-tlb', 9901), 'huỷ chưa mở lại nợ');
        nut('cn-fix', 9902).click(); await wait('.cn-fixd'); set(dlg().querySelector('[name=amount]'), '45.000'); dlg().querySelector('form').requestSubmit(); await sleep(100); chk(/lý do/.test(txt('.cn-fixd .cn-err')), 'sửa số không bắt lý do'); set(dlg().querySelector('[name=why]'), 'thừa số 0'); gui(); await hetDlg(); await sleep(500); chk(data.shift_debts.find((d) => d.id === 9902).amount === 45000 && dem('app_cn_debt_fix') === 1, 'sửa số không đúng');
        await wait(() => nut('cn-fix', 9902)); nut('cn-fix', 9902).click(); await wait('.cn-fixd'); set(dlg().querySelector('[name=why]'), 'ghi trùng'); dlg().querySelector('.cn-xoa').click(); await hetDlg(); await sleep(500); chk(!data.shift_debts.some((d) => d.id === 9902), 'xoá không được');
      }
      await go(`#/quan-ly/cong-no?cn=${o.branch_id}`, '.cn-wrap'); chk(!!nut('cn-tlb', 9901), 'trang chính thiếu nút Trừ lương');
    }
    // Quỹ kho: 08/12 (tệp 294, anh Tiến thiết kế lại) — chuyển sang bài flow_qk294 (trang mới 2 thẻ) và menu_qk (quyền xem)
  } catch (e) { fails.push('flow: ' + e.stack); }
  out.push({ route: `flow_ct242 ${role}`, title: `${fails.length ? 'HỎNG' : 'ĐẠT'} ${ok}`, len: 0, errs: [...fails, ...window.__ERR.filter((x) => !/Hợp lệ/.test(x))] });
};
