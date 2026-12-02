// Bước 173 (đợt C): máy Fabi ghi sai — "Sai, sửa số" ở bước 1, chờ Chủ duyệt, Chủ duyệt / từ chối. Chạy role chu / qlt / ql, index.html và test/phone.html.
//  Ca 182 (chưa xác nhận Fabi): ô Nợ bill đỏ (máy ghi 150.000, phiếu = danh sách khách nợ hoá đơn 120.000).
//  Chặng 4 (anh Tiến chốt 22/11 "Báo đỏ và chặn", tệp 162): số duyệt phải bằng danh sách khách nợ → thử bằng 120.000; duyệt số khác danh sách thì vẫn đỏ.
// 22/11 (Đưa Đối soát Fabi về lại Chốt ca, anh Tiến duyệt): đường cũ ?tab=doi-soat&ds=&b=&t= tự chuyển sang trang đối soát ca (tab ② Phần tiền, giữ b= / t=); chỉ đổi cách tải lại sổ tháng.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (s, n = 60) => { for (let i = 0; i < n && !$(s); i++) await sleep(100); return $(s); };
  const gone = async (s, n = 60) => { for (let i = 0; i < n && $(s); i++) await sleep(100); return !$(s); };
  const wide = (m) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, m + ': không tràn ngang');
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const calls = (fn, from = 0) => (window.__LOG || []).slice(from).filter((x) => x[0] === 'rpc' && (x[1] === fn || x[1] === fn.replace(/^app_(stc|ca_recon)_/, 'app_ds2_'))).map((x) => x[2]);
  const role = new URLSearchParams(location.search).get('role');
  const DS = '#/quan-ly/so-thu-chi?tab=doi-soat&cn=1&thang=2026-11';
  const cu = (h) => { const q = new URLSearchParams(String(h).split('?')[1] || ''); const b = q.get('b') || '';   // đợt 4: mở thẳng trang cũ dự phòng
    return q.get('ds') ? '#/ca/doi-soat?id=' + q.get('ds') + '&tab=' + (b === '6' ? 'xong' : 'tien') + (b && b !== '6' ? '&b=' + b : '') + (q.get('t') ? '&t=' + q.get('t') : '') : h; };
  // trang giữ sổ tháng 60 giây → mở tháng khác trước để lấy dữ liệu mới (sau khi bộ thử tự sửa dữ liệu giả)
  const open = async (b = 1) => { location.hash = '#/quan-ly/so-thu-chi?tab=tong&cn=1&thang=2026-10&t=' + Date.now(); await sleep(300); for (let i = 0; i < 80 && !document.querySelector('.stc-tabs'); i++) await sleep(100);   // 22/11: tab Đối soát Fabi đã bỏ → mở tab Tổng tháng 10 để tải lại số tháng 11
    location.hash = cu(DS + '&ds=182&b=' + b + '&t=' + Date.now()); await sleep(400); await wait('.stc-dsp'); await sleep(500); };
  const box = () => $('.stc-dsp .stc-c4[data-k="no"]');
  const dlg = () => $('dialog[open]');
  const redraw = async () => { await sleep(900); await wait('.stc-dsp'); await sleep(350); };
  const sb = (await import('/js/sb.js')).sb;
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1200);
  try {
    await open();
    ok(box()?.classList.contains('red') && !!box()?.querySelector('[data-dsfix="no"]'), 'ô Nợ bill đỏ có nút "Sai, sửa số"');
    box().querySelector('[data-dsfix="no"]').click(); await wait('dialog[open] [name=fval]', 40); await sleep(200);
    ok(!!$('[name=fval]', dlg()) && !!$('[name=reason]', dlg()), 'hộp Sửa số: ô số đúng + lý do');
    wide('hộp sửa số');
    let k0 = (window.__LOG || []).length;
    ok(/120\.000/.test($('[name=fval]', dlg()).value) && txt(dlg()).includes('danh sách khách nợ hoá đơn của ca'), 'hộp Sửa số điền sẵn tổng danh sách 120.000 + nhắc'); type($('[name=fval]', dlg()), '120.000'); $('button[type=submit]', dlg()).click(); await sleep(600);
    ok(calls('app_stc_fix_request', k0).length === 0 && !!dlg(), 'chưa ghi lý do → chưa gửi');
    type($('[name=reason]', dlg()), 'Máy không ghi nợ bàn 4'); $('button[type=submit]', dlg()).click(); await gone('dialog[open] [name=fval]', 40); await redraw();
    const c1 = calls('app_stc_fix_request', k0);
    ok(c1.length === 1 && Number(c1[0].p_report) === 182 && c1[0].p_field === 'no' && Number(c1[0].p?.val) === 120000 && c1[0].p_reason === 'Máy không ghi nợ bàn 4', 'gửi đúng ca, ô, số, lý do');
    if (role === 'chu') {
      ok(box()?.classList.contains('ok') && txt(box()).includes('chủ đã duyệt') && !!box().querySelector('[data-dsfixcancel]'), 'Chủ gửi → duyệt ngay: ô xanh "Chủ đã duyệt", có nút Bỏ số đã duyệt');
      k0 = (window.__LOG || []).length; box().querySelector('[data-dsfixcancel]').click(); await redraw();
      ok(calls('app_stc_fix_cancel', k0).length === 1 && box()?.classList.contains('red'), 'Chủ bỏ số đã duyệt → ô về đỏ');
      // quản lý đã gửi (tạo bằng lối riêng của bộ thử) → Chủ thấy Duyệt / Từ chối
      await sb.rpc('app__thu_fix_cho', { p_report: 182, p_field: 'no', p: { val: 120000 } }); await open();
      ok(txt(box()).includes('chờ chủ duyệt') && !!box().querySelector('[data-dsfixok]') && !!box().querySelector('[data-dsfixno]'), 'Chủ thấy số sửa chờ duyệt + nút Duyệt / Từ chối');
      box().querySelector('[data-dsfixno]').click(); await wait('dialog[open] [name=fnote]', 40); await sleep(200);
      k0 = (window.__LOG || []).length; type($('[name=fnote]', dlg()), 'Xem lại camera'); $('button[type=submit]', dlg()).click(); await gone('dialog[open] [name=fnote]', 40); await redraw();
      const c2 = calls('app_stc_fix_decide', k0);
      ok(c2.length === 1 && c2[0].p_ok === false && c2[0].p_note === 'Xem lại camera', 'Từ chối → gửi đúng, kèm lý do');
      ok(txt(box()).includes('chủ từ chối') && !!box().querySelector('[data-dsfix="no"]') && !!box().querySelector('[data-dsfixfabi]'), 'bị từ chối: ô ghi "Chủ từ chối", có Sửa lại số + Bỏ sửa, lấy số máy Fabi');
      await sb.rpc('app__thu_fix_cho', { p_report: 182, p_field: 'no', p: { val: 120000 } }); await open();
      k0 = (window.__LOG || []).length; box().querySelector('[data-dsfixok]').click(); await redraw();
      ok(calls('app_stc_fix_decide', k0)[0]?.p_ok === true && box()?.classList.contains('ok'), 'Duyệt → ô xanh');
      // chặng 4: Chủ duyệt số KHÁC danh sách khách nợ (77.000 ≠ 120.000) → ô vẫn đỏ, ghi rõ danh sách, cho gửi lại
      box().querySelector('[data-dsfixcancel]').click(); await redraw();
      await sb.rpc('app__thu_fix_cho', { p_report: 182, p_field: 'no', p: { val: 77000 } }); await open();
      box().querySelector('[data-dsfixok]').click(); await redraw();
      ok(box()?.classList.contains('red') && txt(box()).includes('danh sách khách nợ') && !!box().querySelector('[data-dsfix="no"]'), 'duyệt 77.000 ≠ danh sách 120.000 → ô vẫn đỏ, ghi danh sách, có Sửa lại số');
    } else {
      // tệp 261 (anh Tiến 02/12, a6b.9): quản lý sửa thẳng, có hiệu lực ngay, web báo Chủ kiểm tra
      ok(box()?.classList.contains('ok') && txt(box()).includes('đã sửa số') && txt(box()).includes('đã báo chủ kiểm tra') && !box().querySelector('[data-dsfixok]') && !!box().querySelector('[data-dsfixcancel]'), 'quản lý: sửa thẳng → ô xanh "Đã sửa số · đã báo Chủ kiểm tra", có Bỏ số đã sửa, không có nút Duyệt');
      ok(!!box().querySelector('[data-dsfix="no"]'), 'quản lý sửa lại được số của mình');
      // (nút Xác nhận Fabi khoá khi số sửa chờ Chủ duyệt): bỏ 28/11 cùng trang đối soát cũ — trang mới ẩn khung Xác nhận Fabi; ô Nợ còn "chờ Chủ duyệt" thì bước ② chưa xong (kiểm ở dòng trên).
      k0 = (window.__LOG || []).length; box().querySelector('[data-dsfixcancel]').click(); await redraw();
      ok(calls('app_stc_fix_cancel', k0).length === 1 && box()?.classList.contains('red') && !!box()?.querySelector('[data-dsfix="no"]'), 'Bỏ số đã sửa → về ô đỏ có "Sai, sửa số"');
    }
    wide('ô bước 1 sau khi sửa số');
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e)); }
  out.push({ ds173: { ok: good, fail: bad } });
};
