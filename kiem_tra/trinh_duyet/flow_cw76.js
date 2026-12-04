// Chốt ca: nợ ở thẻ ca, mở phiếu bù, đường dẫn cũ ?ngay= (bài của bước 76, 01/12/2026 viết lại theo trang xem từng ngày; phần đầy đủ ở flow_ccn). role=chu (điện thoại, confirm=1)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (s, r) => ($(s, r)?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 300) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const r = [], ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`); window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { sb } = await import('../js/sb.js'); const dd = (k) => new Date(Date.now() + 7 * 3600e3 - k * 864e5).toISOString().slice(0, 10), d0 = dd(1);
    // bước 79: phiếu có khách nợ chưa trả / đã trả / thu nợ
    await sb.from('shift_reports').insert([{ id: 9701, branch_id: 1, work_date: d0, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', total_revenue: 1000000 },
      { id: 9702, branch_id: 1, work_date: d0, shift: 'Chiều', status: 'hoan_thanh', recon_status: 'chua', total_revenue: 900000 }]);
    await sb.from('shift_debts').insert([{ id: 9711, branch_id: 1, report_id: 9701, table_name: 'Bàn 9', amount: 50000, kind: 'bill' },
      { id: 9712, branch_id: 1, report_id: 9701, table_name: 'Khách thử', amount: 128000, kind: 'muon', closed_at: 'x', closed_report_id: 9702, collect_kind: 'chuyen_khoan' }]);
    const mo = async (h) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait('.ccn-the', 600); await sleep(600); };
    await mo(`#/ca?cn=1&ngay=${d0}`); const the = (s) => $(`.ccn-the[data-s="${s}"]`);
    ok(/Bàn 9 50\.000 · chưa trả/.test(the('Sáng')?.textContent || '') && !!the('Sáng').querySelector('.nl.open') && !!the('Sáng').querySelector('.nl.ok'), `nợ ở thẻ ca Sáng: ${$$('.nl', the('Sáng')).map((b) => b.textContent).join(' | ')}`);
    { const g = the('Sáng').querySelector('.nl-gon'); ok(!!g && /✓ 1 khoản khách đã trả · 128\.000/.test(g.textContent) && !/Khách thử/.test(the('Sáng').textContent) && /Khách thử 128\.000 · đã trả CK/.test(g.title), `thẻ ca: khoản đã trả thu gọn một dòng, rê chuột thấy từng khoản (anh Tiến 04/12): ${g?.textContent} / ${g?.title}`); }
    ok(/Thu .*Khách thử 128\.000 \(CK/.test(the('Chiều')?.textContent || '') && !!the('Chiều').querySelector('.nl.thu'), `ca Chiều ghi thu nợ: ${$$('.nl', the('Chiều')).map((b) => b.textContent).join(' | ')}`);
    ok(/2 khoản/.test(txt('.nd-h')) && /còn 1 chưa trả/.test(txt('.nd-h')) && $$('.nd-r').length === 2, `Khách nợ trong ngày: ${txt('.nd-h')}`);
    { const v = $$('.nd-r').filter((a) => a.checkVisibility()), dt = $('.nd-gon'); ok(v.length === 1 && /Bàn 9/.test(v[0].textContent) && !!dt && !dt.open && /1 khoản khách đã trả · 128\.000/.test(txt('summary', dt)), `Khách nợ trong ngày: chưa trả hiện, đã trả thu gọn (${v.length} dòng thấy, ${txt('summary', dt)})`);
      dt.querySelector('summary').click(); await sleep(200); ok(dt.open && $$('.nd-r').filter((a) => a.checkVisibility()).length === 2 && /Khách thử/.test(txt('.nd-r.ok')), 'bấm "khoản khách đã trả" → mở ra từng khoản'); }
    ok(/TM/.test(the('Sáng').textContent) && /CK/.test(the('Sáng').textContent), 'thẻ ca xong có tiền mặt / chuyển khoản lệch');
    ok(the('Tối').matches('.miss'), 'ca Tối hôm qua thiếu phiếu'); the('Tối').click(); await wait('.cm-card, .pc, .ph-wrap', 300); await sleep(800); ok(/^#\/ca\/phieu\?id=/.test(location.hash), `bấm ca thiếu, đồng ý → mở phiếu bổ sung (${location.hash})`);
    await mo('#/ca?ngay=2026-11-12'); ok($('#ccn-ngay')?.dataset.ngay === '2026-11-12', 'đường dẫn cũ ?ngay= mở đúng ngày');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'không tràn ngang');
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'chốt ca 76', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
