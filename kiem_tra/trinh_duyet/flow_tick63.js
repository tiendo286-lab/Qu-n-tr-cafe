// Chặng 6.3b (anh Tiến chọn 23/11): "Xoá lần trả" ở dòng khách trả nợ cũ trong ca, trang đối soát ca — bắt ghi lý do, xoá xong dòng Trả biến mất.
// 29/11 (anh Tiến chốt): BỎ các ý về nút "✓ Đã xem — tích hết N mục & sang bước sau" — nút đó chỉ có ở phần tiền 5 bước của trang cũ; trang mới thay bằng nút Hoàn thành gộp (flow_dsm3).
// role=chu|qlt|ql (được đối soát), role=nv (không có quyền đối soát: không có nút Xoá lần trả). index.html và test/phone.html, confirm=1.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const wait = async (s, n = 80) => { for (let i = 0; i < n && !$(s); i++) await sleep(100); return $(s); };
  const until = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { if (f()) return true; } catch (_) { /* chờ */ } await sleep(100); } return false; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(500); };
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const stepNo = () => Number($('.stc-step')?.dataset.step);
  const manualLeft = () => $$('.stc-chk button.stc-ci[data-tick]:not(.ok)').length;
  const redLeft = () => $$('.stc-chk .stc-ci.auto:not(.ok)').length;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    if (role === 'nv') {
      await go('#/ca/doi-soat?id=182&tab=tien&b=1', '#root h1');
      ok(!$('[data-traxoa]'), `${role}: không có nút Xoá lần trả`);
    } else {
      // máy chủ giả (trước khi trang đọc dữ liệu tháng, vì trang giữ dữ liệu 60 giây): coi ca 183 như đã Xác nhận Fabi để mở bước 3–5
      const { rpc } = await import('../js/sb.js');
      const ids = [];
      for (const id of [183]) { try { await rpc('app__test_ds_open', { p_id: id }); ids.push(id); } catch (_) { /* không có ca */ } }
      ok(ids.length > 0, `ca thử đã Xác nhận Fabi: ${ids.join(', ') || 'không có'}`);
      // Chặng 6.3b: "Xoá lần trả" ở khung Khách trả nợ cũ trong ca (ca 182 chưa Xác nhận Fabi) — bắt lý do, xoá xong dòng Trả biến mất
      await go('#/ca/doi-soat?id=182&tab=tien&b=1', '.stc-dsp');
      const tx = $('[data-traxoa]');
      ok(!!tx, `bước 1 có nút "Xoá lần trả" ở dòng khách trả nợ cũ: ${tx?.closest('.stc-cdr')?.innerText.replace(/\s+/g, ' ').slice(0, 80) || '-'}`);
      if (tx) {
        const id = tx.dataset.traxoa; tx.click(); await wait('form.stc-dlg'); await sleep(200);
        const f = $('form.stc-dlg'); f.requestSubmit(); await sleep(500);
        ok(/lý do/i.test($('form.stc-dlg .stc-err')?.innerText || ''), `chưa ghi lý do thì chặn: ${$('form.stc-dlg .stc-err')?.innerText.trim() || '-'}`);
        $('form.stc-dlg [name=reason]').value = 'Khách CK rút TM, không phải trả nợ'; $('form.stc-dlg').requestSubmit();
        await until(() => !$(`[data-traxoa="${id}"]`) && !$('form.stc-dlg'), 100); await sleep(500);
        ok(!$(`[data-traxoa="${id}"]`), 'xoá xong: dòng Trả biến mất');
      }
      ok(fits(), `không tràn ngang (${document.documentElement.clientWidth}/${document.documentElement.scrollWidth})`);
    }
  } catch (e) { bad.push('LỖI ' + e.message); }
  out.push({ route: 'xoá lần trả trong ca', title: `ĐẠT ${good.length} · LỖI ${bad.length} || ${[...bad.map((x) => 'LỖI ' + x), ...good.map((x) => 'ĐẠT ' + x)].join(' || ')}`, len: 0, errs: [...window.__ERR, ...bad] });
};
