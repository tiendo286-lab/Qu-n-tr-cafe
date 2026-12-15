// Bài thử 15/12 (tệp 311, Mở ca đợt 2) ở khung "Ai còn nợ" (Sổ thu chi › Tổng): ca đang chịu + nhãn "Không thấy khách" + lọc,
// Trừ lương theo ca đang chịu, Quán chịu: quản lý đề nghị / rút, Chủ Duyệt (đổi hạng mục) / Từ chối (ghi lời). role = chu / qlt / ql, máy tính + điện thoại.
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)]; const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const rong = (m) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'tràn ngang ' + m);
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => { const d = $$('dialog[open]'); return d[d.length - 1]; };
  const role = new URLSearchParams(location.search).get('role') || 'chu'; window.confirm = () => true; window.alert = () => {};
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const P = window.__P5; const T = (await import('./data.js')).DATA; const dem = (t) => P.log.filter((x) => x[0] === t);
    const ngay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), dm = `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;
    const ov = await rpc('app_ca_overview', { p_date: ngay }); const o = ov.find((x) => x.branch_code === 'LLB') || ov[0]; const L = ov.filter((x) => x.branch_id === o.branch_id && !/full\s*time/i.test(x.shift));
    const ids = []; for (const x of L.slice(0, 3)) ids.push(await rpc('app_ca_open', { p_branch: o.branch_id, p_date: ngay, p_shift: x.shift }));
    ids.slice(0, 2).forEach((id) => { T.shift_reports.find((x) => x.id === id).status = 'hoan_thanh'; });
    T.shift_debts = T.shift_debts || []; T.shift_debts.push({ id: 9911, branch_id: o.branch_id, report_id: ids[0], table_name: 'Bàn 9 thử', amount: 60000, kind: 'bill', grp: 'khach', created_at: ngay + ' 08:00:00' },
      { id: 9912, branch_id: o.branch_id, report_id: ids[0], table_name: 'Bàn 3 thử', amount: 40000, kind: 'bill', grp: 'khach', created_at: ngay + ' 08:30:00' });
    T.ca_no_nhan = T.ca_no_nhan || []; T.ca_no_nhan.push({ debt_id: 9911, report_id: ids[1], kind: 'ngoi' }, { debt_id: 9911, report_id: ids[2], kind: 'khong' });
    const cat = (await rpc('app_fin_types')).cats.filter((c) => c.kind === 'chi');
    const toi = async () => { location.hash = '#/__tam'; await sleep(250); location.hash = `#/quan-ly/cong-no?cn=${o.branch_id}`; await wait('#stc-no .cn-g', 300); await sleep(500); };
    const dong = (id) => $$('#stc-no .cn-r').find((x) => x.querySelector(`[data-id="${id}"]`)); const nut = (c, id) => $(`#stc-no .${c}[data-id="${id}"]`);
    await toi(); rong('khung nợ');
    // 1) nhãn ca đang chịu + Không thấy khách
    const d1 = dong(9911), d2 = dong(9912);
    chk(d1 && /Không thấy khách/.test(txt(d1)) && new RegExp(`Ca đang chịu: Ca ${L[1].shift} ${dm}`).test(txt(d1)) && /Lúc mở ca:/.test(txt(d1)), 'dòng có lần tích thiếu nhãn: ' + txt(d1).slice(0, 200));
    chk(d2 && !/Không thấy khách|Ca đang chịu/.test(txt(d2)), 'dòng chưa tích không được có nhãn');
    // 2) lọc Không thấy khách
    const hop = $('#stc-no .cn-khongbox'); chk(hop && /1 khoản/.test(txt(hop)), 'thiếu hộp lọc Không thấy khách');
    if (hop) { hop.click(); await sleep(150); chk(dong(9912).offsetParent === null && dong(9911).offsetParent !== null, 'lọc không ẩn dòng khác'); rong('đang lọc'); hop.click(); await sleep(150); chk(dong(9912).offsetParent !== null, 'bỏ lọc không hiện lại'); }
    // 3) Trừ lương: hộp ghi ca đang chịu
    nut('cn-tlb', 9911)?.click(); await wait(() => dlg()); chk(dlg() && new RegExp(`ca ${L[1].shift} ${dm}.*ca đang chịu`).test(txt(dlg())), 'hộp trừ lương không theo ca đang chịu: ' + txt(dlg()).slice(0, 160)); rong('hộp trừ lương'); dlg()?.close(); await sleep(200);
    if (role !== 'chu') {
      // 4) quản lý đề nghị Quán chịu → chờ duyệt (ẩn thu / trừ lương) → rút
      chk(!nut('cn-qcduyet', 9911) && !nut('cn-qc', 9911), 'quản lý thấy nút của Chủ');
      nut('cn-qcdn', 9911)?.click(); await wait(() => dlg()); const f = dlg()?.querySelector('form'); chk(!!f, 'không mở hộp đề nghị');
      if (f) { f.requestSubmit(); await sleep(200); chk(!!dlg() && /Chọn hạng mục/.test(txt(dlg())) && !dem('app_cn_qc_de_nghi').length, 'thiếu hạng mục vẫn gửi'); rong('hộp đề nghị');
        set(f.cat, [...f.cat.options].find((x) => x.value).value); set(f.why, 'khách bỏ đi'); f.requestSubmit(); await wait(() => !dlg(), 60); await wait('#stc-no .cn-chobox', 100); await sleep(300); }
      chk(dem('app_cn_qc_de_nghi').length === 1 && dem('app_cn_qc_de_nghi')[0][3] === 'khách bỏ đi', 'không gửi đề nghị');
      chk(/Chờ Chủ duyệt Quán chịu/.test(txt(dong(9911))) && !nut('cn-thuno', 9911) && !nut('cn-tlb', 9911) && !!nut('cn-qcrut', 9911) && !!$('#stc-no .cn-chobox'), 'đang chờ duyệt mà vẫn hiện nút thu / trừ lương: ' + txt(dong(9911)).slice(0, 200));
      chk(!!nut('cn-thuno', 9912), 'khoản khác mất nút Thu nợ');
      nut('cn-qcrut', 9911)?.click(); await wait(() => !P.qc[9911], 60); await sleep(600); await wait(() => nut('cn-qcdn', 9911), 60);
      chk(!P.qc[9911] && !!nut('cn-qcdn', 9911) && !!nut('cn-thuno', 9911), 'rút đề nghị không trả lại nút');
    } else {
      // 5) Chủ: không đề nghị; Từ chối phải ghi lời; Duyệt đổi được hạng mục
      chk(!nut('cn-qcdn', 9911) && !!nut('cn-qc', 9911), 'Chủ thấy nút đề nghị / mất nút Quán chịu');
      P.qc[9911] = { by: 'Quản lý thử', acc: -1, reason: 'khách bỏ đi', category_id: cat[0].id, category: cat[0].name, at: ngay + ' 14:00:00' }; await toi();
      chk(/Chờ Chủ duyệt Quán chịu/.test(txt(dong(9911))) && !!nut('cn-qcduyet', 9911) && !nut('cn-qcrut', 9911) && !nut('cn-qc', 9911) && !nut('cn-thuno', 9911), 'Chủ: dòng chờ duyệt sai nút');
      nut('cn-qcduyet', 9911)?.click(); await wait(() => dlg()); let f = dlg()?.querySelector('form');
      chk(f && f.cat.value === String(cat[0].id) && /khách bỏ đi/.test(txt(dlg())), 'hộp duyệt không điền sẵn hạng mục / lý do'); rong('hộp duyệt');
      if (f) { dlg().querySelector('[data-tc]').click(); await sleep(250); chk(!!dlg() && /Ghi lời nhắn/.test(txt(dlg())) && !dem('app_cn_qc_tu_choi').length, 'từ chối không ghi lời vẫn gửi');
        set(f.note, 'còn đòi được'); dlg().querySelector('[data-tc]').click(); await wait(() => !dlg(), 60); await sleep(800); }
      chk(dem('app_cn_qc_tu_choi').length === 1 && /Chủ từ chối Quán chịu: còn đòi được/.test(txt(dong(9911))), 'từ chối không hiện lời');
      P.qc[9911] = { by: 'Quản lý thử', acc: -1, reason: 'lần hai', category_id: cat[0].id, category: cat[0].name, at: ngay + ' 15:00:00' }; await toi();
      nut('cn-qcduyet', 9911)?.click(); await wait(() => dlg()); f = dlg()?.querySelector('form'); const c2 = [...(f?.cat.options || [])].filter((x) => x.value && x.value !== String(cat[0].id))[0];
      if (f && c2) { set(f.cat, c2.value); f.requestSubmit(); await wait(() => !dlg(), 60); await sleep(800); }
      chk(!!c2 && dem('app_cn_qc_duyet').length === 1 && String(dem('app_cn_qc_duyet')[0][2]) === c2.value, 'duyệt không gửi hạng mục Chủ chọn');
      chk(T.shift_debts.find((x) => x.id === 9911).collect_kind === 'quan_chiu' && !nut('cn-thuno', 9911), 'duyệt xong khoản nợ chưa đóng');
    }
    rong('cuối');
  } catch (e) { fails.push('lỗi ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  out.length = 0; out.push({ route: 'mo311', title: `${ok} đạt, ${fails.length} hỏng`, errs: fails });
};
