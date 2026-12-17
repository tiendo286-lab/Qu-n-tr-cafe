// Mở order lại cho người được chọn (tệp 315, anh Tiến chốt mẫu bản 2 ngày 17/12/2026). index.html và test/phone.html:
//   role=chu — tuần sau đã hết hạn order: có ô tích ở mỗi dòng nhân viên + nút "Mở order cho N người đã tích"; tích 2 người,
//              đổi bộ lọc số vẫn giữ; hộp chỉ hỏi giờ; Mở gọi app_order_mo_rieng đúng 2 mã + giờ; có nhãn "Mở riêng tới …"; Đóng gọi app_order_dong_rieng
//   role=ql  — không có quyền Sửa order sau hạn: không có ô tích, không có nút
//   role=nv  — phan=mo: được mở riêng → có dòng "Bạn được mở lại order tới …", ô bấm được, gửi gọi app_submit_order;
//              phan=khoa (mặc định): hết hạn, không được mở → ô khoá, không có nút gửi
export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const P = new URLSearchParams(location.search);
  const role = P.get('role') || 'chu'; const phan = P.get('phan') || '';
  const q = (s, r = document) => r.querySelector(s); const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const waitFor = async (c) => { for (let i = 0; i < 80; i++) { if (c()) return true; await sleep(100); } return false; };
  const shown = (el) => !!el && el.getClientRects().length > 0;
  const phone = innerWidth < 700;
  localStorage.removeItem('test_open'); localStorage.removeItem('test_morieng'); localStorage.removeItem('test_rieng'); localStorage.removeItem('test_order_cfg');
  try {
    const { sb } = await import('../js/sb.js');
    const { data: ss } = await sb.from('shifts').select('*');
    if (!ss.some((x) => x.status === 'Đang sử dụng')) await sb.from('shifts').insert([{ id: 1, code: 'S', name: 'Sáng', status: 'Đang sử dụng', sort_order: 0 }, { id: 2, code: 'C', name: 'Chiều', status: 'Đang sử dụng', sort_order: 1 }, { id: 3, code: 'T', name: 'Tối', status: 'Đang sử dụng', sort_order: 2 }]);
    const t = new Date(Date.now() + 7 * 3600e3); const dow = (t.getUTCDay() + 6) % 7;
    const next = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - dow + 7)).toISOString().slice(0, 10);
    const { data: ws } = await sb.from('weeks').select('*');
    if (!ws.some((w) => w.start_date === next)) await sb.from('weeks').insert({ id: 900, start_date: next, end_date: next });

    if (role === 'nv') {
      if (phan === 'mo') localStorage.setItem('test_rieng', '1');
      // anh Tiến 17/12 "sửa nốt lỗi hiển thị hạn order": order chung còn mở thì hạn ghi trên trang = hạn thật máy chủ nhận
      if (['chung_muon', 'rieng_muon', 'khoa_rieng'].includes(phan)) {
        localStorage.setItem('test_open', '1');   // order chung đang mở tới 22:00 CN 08/11
        localStorage.setItem('test_rieng', phan === 'rieng_muon' ? '2026-11-08T23:30' : '1');   // mở riêng tới 23:30 hoặc 21:00
      }
      if (phan === 'khoa_rieng') {   // Chủ tắt "trước hạn vẫn sửa lại được" + nhân viên đã gửi → chỉ nhờ mở riêng mới sửa được
        localStorage.setItem('test_order_cfg', JSON.stringify({ require_all: true, edit_after: false }));
        const wk = (await sb.from('weeks').select('*')).data.find((w) => w.start_date === next);
        await sb.from('order_submissions').insert({ week_id: wk.id, employee_id: 3, submitted_at: '2026-11-05 10:00:00', updated_at: '2026-11-05 10:00:00' });
      }
      await visit('#/order?t=' + Date.now()); await waitFor(() => !!q('.day-card'));
      const han = (q('#root').textContent.match(/Hạn order:\s*([0-9:]+)/) || [])[1];
      const editable = qa('.order-row .opt').length >= 42 && qa('.order-row .opt').every((o) => !o.disabled) && !!q('#submit-btn');
      if (phan === 'chung_muon') {
        ok(!q('#od-rieng') && han === '22:00', 'order chung còn mở tới 22:00, mở riêng tới 21:00 → ghi hạn 22:00, không có dòng "mở lại": hạn ' + han);
        ok(editable && !q('#od-locked'), 'các ô bấm được, có nút gửi');
      } else if (phan === 'rieng_muon') {
        ok(!!q('#od-rieng') && /23:30/.test(txt(q('#od-rieng'))) && han === '23:30', 'mở riêng tới 23:30 muộn hơn order chung 22:00 → ghi hạn 23:30 + dòng "mở lại": hạn ' + han);
        ok(editable, 'các ô bấm được, có nút gửi');
      } else if (phan === 'khoa_rieng') {
        ok(!!q('#od-rieng') && han === '21:00' && !q('#od-locked'), 'đã gửi + tắt sửa lại → chỉ nhờ mở riêng mới sửa được → ghi hạn 21:00 + dòng "mở lại", không báo khoá: hạn ' + han);
        ok(editable, 'các ô bấm được, có nút gửi');
      } else if (phan === 'mo') {
        ok(!!q('#od-rieng') && /mở lại order tới 21:00/i.test(txt(q('#od-rieng'))), 'được mở riêng → có dòng "Bạn được mở lại order tới …": ' + txt(q('#od-rieng')));
        ok(qa('.order-row .opt').length >= 42 && qa('.order-row .opt').every((o) => !o.disabled), 'các ô bấm được');
        ok(!!q('#submit-btn'), 'có nút gửi');
        qa('.order-row').forEach((r) => { const o = r.querySelector('.opt[value="ok"]'); o.checked = true; o.dispatchEvent(new Event('change', { bubbles: true })); });
        await sleep(100);
        const k = window.__LOG.length;
        q('#order-form').requestSubmit(); await sleep(800);
        ok(window.__LOG.slice(k).some((x) => x[1] === 'app_submit_order'), 'bấm gửi → gọi app_submit_order');
      } else {
        ok(!q('#od-rieng'), 'không được mở → không có dòng mở lại');
        ok(qa('.order-row .opt').length >= 42 && qa('.order-row .opt').every((o) => o.disabled) && !q('#submit-btn'), 'không được mở → ô khoá, không có nút gửi');
        ok(/hết hạn/i.test(txt(q('#root'))), 'trang ghi đã hết hạn');
      }
      ok(fits(), 'trang không tràn ngang');
    } else {
      await visit('#/quan-ly/order?tuan=' + next + '&t=' + Date.now());
      await waitFor(() => qa('.og-row').length > 3);
      const cks = () => qa('.mr-ck').filter(shown);
      if (role === 'ql') {
        ok(qa('.og-row').length > 3 && !q('.mr-ck') && !q('#mr-open') && !q('#mr-all'), 'không có quyền sửa order → không có ô tích, không có nút mở');
      } else {
        ok(cks().length > 3, 'mỗi dòng nhân viên có ô tích (' + cks().length + ')');
        const btn = q('#mr-open');
        ok(!!btn && shown(btn) && btn.disabled && /0 người/.test(txt(btn)), 'có nút Mở order, mờ khi chưa tích ai: ' + txt(btn));
        const two = cks().slice(0, 2); const ids = two.map((c) => c.dataset.e);
        two.forEach((c) => c.click()); await sleep(100);
        ok(!btn.disabled && /cho 2 người đã tích/i.test(txt(btn)), 'tích 2 người → nút ghi 2 người: ' + txt(btn));
        // đổi bộ lọc cho người đã tích bị ẩn → số vẫn 2
        const f = q('#f-search'); f.value = 'zzzz-không-có'; f.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100);
        ok(/cho 2 người/i.test(txt(btn)), 'lọc ẩn người đã tích → số trên nút vẫn 2');
        f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100);
        ok(cks().filter((c) => c.checked).length === 2, 'bỏ lọc → 2 ô vẫn đang tích');
        btn.click(); await waitFor(() => !!q('#mr-dlg'));
        const d = q('#mr-dlg');
        ok(!!d && /Mở order cho 2 người đã tích/i.test(txt(d)) && !d.querySelector('input[type=checkbox]'), 'hộp chỉ hỏi giờ, không chọn người lần nữa');
        ok(qa('[data-han]', d).length === 3 && q('[data-han="2h"]', d).classList.contains('on') && q('#mr-at', d).hidden, 'có 3 lựa chọn giờ, mặc định thêm 2 giờ');
        ok([d, q('#mr-ok', d), q('#mr-note', d), ...qa('[data-han]', d)].every((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }) && fits(), 'hộp và các nút trong hộp nằm gọn trong màn hình');
        q('[data-han="other"]', d).click(); await sleep(50);
        ok(!q('#mr-at', d).hidden && !!q('#mr-at', d).value, 'Giờ khác → hiện ô chọn ngày giờ');
        q('#mr-at', d).value = '2020-01-01T10:00'; q('#mr-at', d).dispatchEvent(new Event('input', { bubbles: true }));
        const k0 = window.__LOG.length;
        q('#mr-ok', d).click(); await sleep(200);
        ok(!q('#mr-err', d).hidden && !window.__LOG.slice(k0).some((x) => x[1] === 'app_order_mo_rieng'), 'giờ đã qua → báo đỏ, không gọi máy chủ');
        q('[data-han="2h"]', d).click(); await sleep(50);
        const k = window.__LOG.length;
        q('#mr-ok', d).click(); await waitFor(() => window.__LOG.slice(k).some((x) => x[1] === 'app_order_mo_rieng'));
        const c = window.__LOG.slice(k).find((x) => x[1] === 'app_order_mo_rieng');
        const a = c && c[2];
        ok(!!a && a.p_week > 0, 'gọi app_order_mo_rieng');
        ok(!!a && JSON.stringify([...a.p_emps].sort()) === JSON.stringify(ids.map(Number).sort()), 'gửi đúng 2 mã đã tích: ' + JSON.stringify(a && a.p_emps));
        ok(!!a && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(a.p_close) && a.p_close < next + 'T00:00' && a.p_close > new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16), 'giờ đóng sau hiện tại và trước đầu tuần: ' + (a && a.p_close));
        await waitFor(() => qa('.mr-pill').filter(shown).length === 2);
        const pills = qa('.mr-pill').filter(shown);
        ok(pills.length === 2 && pills.every((p) => /mở riêng tới \d\d:\d\d/i.test(txt(p))), 'sau khi mở: 2 nhãn "Mở riêng tới …"');
        ok(fits(), 'trang không tràn ngang sau khi có nhãn');
        // tích sẵn 2 người khác rồi mới bấm Đóng → các ô tích phải còn nguyên (anh Tiến 17/12)
        const keep = cks().filter((c) => !ids.includes(c.dataset.e)).slice(0, 2).map((c) => c.dataset.e);
        keep.forEach((e) => cks().find((c) => c.dataset.e === e).click()); await sleep(100);
        const k2 = window.__LOG.length;
        qa('.mr-close').filter(shown)[0].click();
        await waitFor(() => window.__LOG.slice(k2).some((x) => x[1] === 'app_order_dong_rieng') && qa('.mr-pill').filter(shown).length === 1);
        await sleep(300);
        ok(window.__LOG.slice(k2).some((x) => x[1] === 'app_order_dong_rieng'), 'bấm Đóng → gọi app_order_dong_rieng');
        ok(qa('.mr-pill').filter(shown).length === 1, 'đóng xong còn 1 nhãn');
        ok(keep.every((e) => cks().find((c) => c.dataset.e === e)?.checked) && /cho 2 người đã tích/i.test(txt(q('#mr-open'))), 'bấm Đóng xong 2 ô đang tích vẫn còn, nút vẫn ghi 2 người: ' + txt(q('#mr-open')));
        if (!phone) {
          q('#mr-all').click(); await sleep(100);
          ok(/cho \d+ người/i.test(txt(q('#mr-open'))) && cks().every((x) => x.checked), 'ô trên cùng tích tất cả người đang hiện: ' + txt(q('#mr-open')));
        }
      }
      ok(fits(), 'trang không tràn ngang');
      if (role === 'chu') {   // tuần xa hơn tuần sau: trang order của nhân viên không hiện tuần đó → không có ô tích / nút mở
        const far = new Date(Date.parse(next + 'T00:00:00Z') + 7 * 864e5).toISOString().slice(0, 10);
        const { data: ws2 } = await sb.from('weeks').select('*');
        if (!ws2.some((w) => w.start_date === far)) await sb.from('weeks').insert({ id: 901, start_date: far, end_date: far });
        await visit('#/quan-ly/order?tuan=' + far + '&t=' + Date.now());
        await waitFor(() => qa('.og-row').length > 3 && /Tuần/.test(txt(q('#root .sub'))));
        await sleep(300);
        ok(qa('.og-row').length > 3 && !q('.mr-ck') && !q('#mr-open') && !q('#mr-all'), 'tuần xa hơn tuần sau (' + far + ') → không có ô tích, không có nút mở');
      }
    }
  } catch (e) { bad.push('flow: ' + e.message); }
  ['test_morieng', 'test_rieng', 'test_open', 'test_order_cfg'].forEach((k) => localStorage.removeItem(k));
  out.length = 0;
  out.push(`MỞ ORDER RIÊNG ${role}${phan ? ' ' + phan : ''}${phone ? ' (đt)' : ''}: ${good.length} đạt, ${bad.length} hỏng` + (bad.length ? ' — HỎNG: ' + bad.join(' | ') + ' FAIL' : ''));
};
