// Luật chốt tiền đợt 4 (tệp 280, luật 6): kế toán đổi tệp Fabi / số dư ngân hàng / tiền về muộn → khung vàng đầu trang đối soát ca
// (ai, lúc nào, số cũ → mới, "Ca đã tự mở lại", "Dấu Chốt tiền tháng … đã bỏ", việc cần làm), Hoàn thành lại thì chuyển xuống "Lịch sử kế toán đổi số";
// thẻ ca ở Chốt ca có nhãn "Kế toán đổi số". role=chu|qlt|ql (thấy) · kt (trang đối soát bị chặn, không lộ khung) · máy tính + --phone.
// Máy chủ giả: lct_gia.js (window.__DSO[mã ca] = [dòng app_ca_doi_so]).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(500); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js');
    const { DATA } = await import('../test/data.js');
    const ID = 182; const R = DATA.shift_reports.find((r) => r.id === ID);
    if (!R) throw new Error('dữ liệu mẫu không có ca ' + ID);
    const cu = { lech_tm: 0, lech_ck: 0, quy_tm: 1021000, quy_ck: 951000, nh: 951000, dt: 1972000, tm_fabi: 1021000, ck_fabi: 951000, no: 0 };
    const cho = { id: 2, nguon: 'fabi', by: 'Kế toán thử', at: '2026-12-03 22:41:59', cu, moi: { ...cu, lech_tm: -50000, quy_tm: 1071000, tm_fabi: 1071000 },
      da_mo_lai: true, bo_chot_tien: true, thang_bo: '2026-11', ghi_chu: null, xong_at: null };
    const xong = { id: 1, nguon: 'ngan_hang', by: 'Kế toán thử', at: '2026-12-01 09:10:00', cu, moi: { ...cu, lech_ck: 100000, quy_ck: 1051000, nh: 1051000 },
      da_mo_lai: true, bo_chot_tien: false, thang_bo: null, ghi_chu: null, xong_at: '2026-12-01 10:00:00' };
    window.__DSO = { [ID]: [cho, xong] };
    if (role === 'kt') {
      // kế toán: trang đối soát ca chặn cả trang (không có quyền đối soát) → không lộ khung, máy chủ không trả dòng
      await go(`#/ca/doi-soat?id=${ID}`, '#dsm-gate, #dsm'); await sleep(800);
      ok(!$('#dsm-body') && !$('#dsm-dso'), 'kế toán: trang đối soát ca không mở (không có quyền đối soát), không lộ khung Kế toán đổi số: ' + txt('#root').slice(0, 120));
      const L = await rpc('app_ca_doi_so', { p_report: ID }); ok(Array.isArray(L) && L.length === 0, 'kế toán gọi thẳng app_ca_doi_so: không trả dòng');
      fits('kế toán');
    } else {
      // 1. khung vàng đầu trang, trên ba thẻ bước
      await go(`#/ca/doi-soat?id=${ID}`, '#dsm-dso');
      const box = $('#dsm-dso'); const t = txt('#dsm-dso');
      ok(!!box, 'có khung vàng Kế toán đổi số');
      ok(box && box.compareDocumentPosition($('.dsm-tabs')) & Node.DOCUMENT_POSITION_FOLLOWING, 'khung nằm trên ba thẻ bước');
      ok(/Kế toán đổi tệp Fabi của ca này/.test(t), 'ghi nguồn đổi (tệp Fabi): ' + t.slice(0, 80));
      ok(/Kế toán thử · lúc 22:41 03\/12/.test(t), 'ghi ai, lúc nào: ' + t.slice(0, 160));
      ok(/Lệch tiền mặt: 0 → −50\.000/.test(t) && /Tiền mặt vào quỹ: 1\.021\.000 → 1\.071\.000/.test(t) && /Bán tiền mặt \(Fabi\): 1\.021\.000 → 1\.071\.000/.test(t), 'ghi từng số cũ → mới: ' + t);
      ok(!/Chuyển khoản vào quỹ|Ngân hàng nhận/.test(t), 'không ghi số không đổi');
      ok(/Ca đã tự mở lại/.test(t), 'ghi "Ca đã tự mở lại"');
      ok(/Dấu Chốt tiền tháng 11\/2026 đã bỏ/.test(t), 'ghi "Dấu Chốt tiền tháng 11/2026 đã bỏ"');
      ok($$('#dsm-dso .dsm-dso-v li').length === 4 && /Chốt tiền lại tháng 11\/2026/.test(t), 'việc cần làm: 4 việc (có Chốt tiền lại)');
      fits('khung vàng');
      // 2. lịch sử: lần đổi đã Hoàn thành lại nằm cuối trang, không nằm trong khung vàng
      const ls = $('#dsm-dsols');
      ok(!!ls && /Lịch sử kế toán đổi số \(1\)/.test(ls.textContent) && /Hoàn thành lại 10:00 01\/12/.test(ls.textContent) && /Chuyển khoản vào quỹ/.test(ls.textContent), 'lịch sử ca có lần đổi đã xong: ' + (ls ? ls.textContent.replace(/\s+/g, ' ').slice(0, 300) : 'không có #dsm-dsols'));
      ok(!/số dư ngân hàng/.test(t), 'lần đổi đã xong không nằm trong khung vàng');
      // 3. sang bước khác (vẽ lại phần thân) khung vẫn còn
      $('#dsm-recalc')?.click(); await sleep(1200);
      ok(!!$('#dsm-dso'), 'Tính lại: khung vẫn còn');
      // 4. Chốt ca: thẻ ca có nhãn "Kế toán đổi số"
      await go(`#/ca?ngay=${R.work_date}&cn=${R.branch_id}`, '.ccn-3, .cw-t');
      const the = $(`.cw-c[data-id="${ID}"]`);
      ok(!!the && /Kế toán đổi số/.test(the.innerText), 'thẻ ca ở Chốt ca có nhãn Kế toán đổi số: ' + (the ? the.innerText.replace(/\s+/g, ' ').slice(0, 120) : 'không thấy thẻ'));
      ok($$('.cw-kt').length === 1, 'chỉ ca đó có nhãn');
      fits('Chốt ca một quán');
      if (role !== 'ql') {
        await go(`#/ca?ngay=${R.work_date}&cn=tat`, '.cw-t, .ccn-3');
        const o = $(`.cw-t .cw-c[data-id="${ID}"]`);
        ok(!$('.cw-t') || (!!o && /Kế toán đổi số/.test(o.innerText)), 'bảng Tất cả quán: ô ca có nhãn');
        fits('Chốt ca tất cả');
      }
      // 5. ca Hoàn thành lại → khung vàng mất, chuyển vào lịch sử; nhãn Chốt ca mất
      cho.xong_at = '2026-12-03 23:30:00';
      await go(`#/ca/doi-soat?id=${ID}`, '#dsm');
      ok(!$('#dsm-dso'), 'Hoàn thành lại: khung vàng mất');
      ok(/Lịch sử kế toán đổi số \(2\)/.test($('#dsm-dsols')?.textContent || ''), 'Hoàn thành lại: lịch sử có 2 lần');
      await go(`#/ca?ngay=${R.work_date}&cn=${R.branch_id}`, '.ccn-3, .cw-t');
      ok(!$('.cw-kt'), 'Hoàn thành lại: nhãn Chốt ca mất');
      // 6. ca không có lần đổi nào: không khung, không lịch sử
      window.__DSO = {};
      await go(`#/ca/doi-soat?id=${ID}`, '#dsm');
      ok(!$('#dsm-dso') && !$('#dsm-dsols'), 'ca không có lần đổi: không khung, không lịch sử');
      // 7. hai lần đổi chưa xong (ngân hàng + tiền về muộn): hai khối, số âm ghi dấu trừ
      window.__DSO = { [ID]: [{ ...cho, id: 5, xong_at: null, nguon: 'tien_ve_muon', bo_chot_tien: false, thang_bo: null, moi: { ...cu, lech_ck: -120000 } },
        { ...cho, id: 4, xong_at: null, nguon: 'ngan_hang', bo_chot_tien: false, thang_bo: null, da_mo_lai: false, moi: cu, ghi_chu: 'Số đã về như cũ — chỉ cần Hoàn thành lại ca.' }] };
      await go(`#/ca/doi-soat?id=${ID}`, '#dsm-dso');
      const t2 = txt('#dsm-dso');
      ok($$('#dsm-dso .dsm-dso-1').length === 2 && /tiền về muộn/.test(t2) && /Lệch chuyển khoản: 0 → −120\.000/.test(t2), 'hai lần đổi: hai khối, ghi đúng nguồn / số: ' + t2.slice(0, 200));
      ok(/Số đã về như cũ/.test(t2) && $$('#dsm-dso .dsm-dso-v li').length === 6, 'lần đổi về như cũ có ghi chú; không có việc Chốt tiền lại');
      fits('hai lần đổi');
    }
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_lct4 ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
