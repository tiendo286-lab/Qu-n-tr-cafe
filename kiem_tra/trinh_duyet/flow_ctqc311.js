// Tệp 311 — khung Khách nợ của Chốt tháng hiện đề nghị Quán chịu chờ Chủ duyệt (anh Tiến 15/12/2026). role=chu | qlt | ql · máy tính + --phone.
// Kiểm: dòng đếm "N đề nghị Quán chịu chờ Chủ duyệt"; dòng khoản đang chờ ghi hạng mục · lý do · ai đề nghị, ẩn Đã thu / Trừ lương / Quán chịu;
// Chủ có Duyệt / Từ chối (hạng mục điền sẵn, Từ chối phải ghi lời); người đề nghị có Rút đề nghị; khoản bị từ chối hiện lời của Chủ.
// Máy chủ giả: rct_gia.js (window.__RCT: no282, mo311, log).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const txt = (el) => ((typeof el === 'string' ? $(el) : el)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(900); tran(h); };
  const dlg = () => [...document.querySelectorAll('dialog[open]')].pop() || null;
  const hetDlg = async () => { for (let i = 0; i < 60 && dlg(); i++) await sleep(100); };
  const role = new URLSearchParams(location.search).get('role') || 'chu'; const laChu = role === 'chu';
  window.confirm = () => true;
  const R = window.__RCT;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const goi = (ten) => R.log.filter((x) => x[0] === ten);
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    Object.assign(R, { kho: [], kho_ok: null, chot: {}, caCho: [], lech: {}, xl: {}, bu: {}, dk: null, dups: [], b282: true, trung282: false, log: [] }); R.slips = { tm: [], ck: [] };
    const { DATA } = await import('../test/data.js');
    const c0 = DATA.shift_reports.find((r) => r.branch_id === cn && r.work_date.startsWith(M) && r.status === 'hoan_thanh');
    if (!c0) throw new Error('dữ liệu mẫu thiếu ca đã Hoàn thành của tháng');
    const chiCat = (DATA.fin_categories || []).find((c) => c.kind === 'chi' && c.active !== 0 && !/kho tổng/i.test(c.name));
    const no = (id, name, amount, o = {}) => ({ id, name, amount, grp: 'khach', date: c0.work_date, shift: c0.shift, report_id: c0.id, kind: 'muon', fund_out: 0, closed_at: null, collect_kind: null, close_note: null, cu: false, ...o });
    R.no282 = [no(701, 'Bàn thử 5', 60000), no(703, 'Khách thử C', 70000), no(708, 'Khách thử E', 25000)];
    // đề nghị do "Quản lý thử" (tài khoản 5 = role ql của bài thử) gửi
    R.mo311 = { 701: { qc: { by: 'Quản lý thử', acc: 5, reason: 'khách bỏ đi không liên lạc được', category_id: chiCat?.id ?? null, category: chiCat?.name || '', at: `${c0.work_date} 21:10:00` } },
      703: { tu_choi: { note: 'còn đòi được, gọi lại khách', at: `${c0.work_date} 22:00:00` } }, 708: {} };
    await go(url, '#ct-s-kn');
    const kn = (id) => $(`#ct-s-kn [data-nid="${id}"]`);
    await wait(() => !$('#ctn-cho')?.hidden, 60);

    // ----- 1. dòng đếm đầu khung + dòng khoản đang chờ
    chk(!$('#ctn-cho').hidden && /1 đề nghị Quán chịu/.test(txt('#ctn-cho')) && /60\.000/.test(txt('#ctn-cho')), 'đầu khung Khách nợ không đếm đề nghị chờ Chủ duyệt: ' + txt('#ctn-cho'));
    const m701 = kn(701)?.querySelector('.ctn-mo');
    chk(m701 && !m701.hidden && /Chờ Chủ duyệt Quán chịu/i.test(txt(m701)) && /khách bỏ đi/.test(txt(m701)) && /Quản lý thử đề nghị/.test(txt(m701)) && (!chiCat || txt(m701).includes(chiCat.name)), 'dòng khoản đang chờ thiếu chữ chờ duyệt / lý do / người đề nghị / hạng mục: ' + txt(m701));
    chk(!kn(701).querySelector('.ctn-thu, .ctn-tl, .ctn-qc'), 'khoản đang chờ duyệt vẫn còn nút Đã thu / Trừ lương / Quán chịu');
    chk(!!kn(708).querySelector('.ctn-thu') && !!kn(708).querySelector('.ctn-tl') && kn(708).querySelector('.ctn-mo').hidden, 'khoản không có đề nghị bị đổi nút / hiện chữ thừa');
    const m703 = kn(703)?.querySelector('.ctn-mo');
    chk(m703 && !m703.hidden && /Chủ từ chối Quán chịu/i.test(txt(m703)) && /gọi lại khách/.test(txt(m703)) && !!kn(703).querySelector('.ctn-thu'), 'khoản bị từ chối không hiện lời của Chủ / mất nút Đã thu: ' + txt(m703));
    chk(!!kn(701).querySelector('.ctn-qcduyet') === laChu, laChu ? 'Chủ thiếu nút Duyệt / Từ chối' : 'quản lý không được có nút Duyệt / Từ chối');
    chk(!!kn(701).querySelector('.ctn-qcrut') === (role === 'ql'), role === 'ql' ? 'người đề nghị thiếu nút Rút đề nghị' : 'người khác không được Rút đề nghị');
    tran('khung Khách nợ');

    // ----- 2. Chủ: Từ chối phải ghi lời; Duyệt gửi đúng hạng mục điền sẵn
    if (laChu) {
      kn(701).querySelector('.ctn-qcduyet').click(); const f = (await wait(() => dlg()?.querySelector('[name=cat]'), 60))?.form;
      chk(f && (!chiCat || f.cat.value === String(chiCat.id)) && /khách bỏ đi/.test(txt(dlg())), 'hộp Duyệt không điền sẵn hạng mục / không ghi lý do của quản lý');
      if (f) {
        dlg().querySelector('[data-tc]').click(); await sleep(300);
        chk(/Ghi lời nhắn/.test(txt(dlg())) && !goi('app_cn_qc_tu_choi').length, 'Từ chối không ghi lời mà vẫn gửi');
        f.requestSubmit(); await hetDlg(); await sleep(900);
        const g = goi('app_cn_qc_duyet').pop(); chk(g && g[1] === 701 && (!chiCat || Number(g[2]) === chiCat.id), 'Duyệt gửi sai: ' + JSON.stringify(g));
        await wait(() => !kn(701)?.classList.contains('con'), 40);
        chk(kn(701) && !kn(701).classList.contains('con') && $('#ctn-cho').hidden, 'duyệt xong khoản vẫn còn nợ / vẫn đếm chờ duyệt');
      }
    }
    // ----- 3. Người đề nghị rút đề nghị → khoản trở lại có Đã thu
    if (role === 'ql') {
      kn(701).querySelector('.ctn-qcrut').click(); await sleep(1200);
      chk(goi('app_cn_qc_rut').some((x) => x[1] === 701), 'Rút đề nghị không gửi');
      await wait(() => kn(701)?.querySelector('.ctn-thu'), 40);
      chk(!!kn(701)?.querySelector('.ctn-thu') && $('#ctn-cho').hidden, 'rút xong khoản không trở lại nút Đã thu / vẫn đếm chờ duyệt');
    }
    tran('sau thao tác');
    chk(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | '));
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  if (R) Object.assign(R, { b282: false, no282: null, mo311: null, dk: null, chot: {}, caCho: [] });
  out.push({ route: `flow_ctqc311 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
