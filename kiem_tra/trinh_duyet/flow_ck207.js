// Tệp 207: cam kết ký tay trên web + trang Cam kết riêng. Sau chuan_bi.sh <thư mục> --dao-tao-gia, index.html và test/phone.html:
//   role=nv            — nhân viên: chưa đọc đủ thì nút Ký khoá; đọc đủ → ký tay → xem bản đã ký; không vào được trang Cam kết
//   role=kt | chu      — trang Cam kết: đếm, lọc, tiến trình đọc, đánh dấu ký giấy, Sửa → Về Chưa ký (hỏi lại trong trang), tìm, đường cũ tự chuyển
//   role=nvkt          — nhân viên kiêm kế toán: tự ký rồi xem ở trang Cam kết (Ký trên web, Xem chữ ký), Về Chưa ký gỡ chữ ký
import { rpc } from '../js/sb.js';
export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'kt';
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const waitFor = async (c) => { for (let i = 0; i < 50; i++) { if (c()) return true; await sleep(100); } return false; };
  const errOf = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message || 'lỗi'; } };
  const shown = (el) => !!el && el.getClientRects().length > 0;   // thấy thật trên màn hình (thuộc tính hidden có thể bị kiểu dáng đè)
  const inView = (d) => { const r = d.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1; };
  const blank = () => { const c = document.createElement('canvas'); c.width = 600; c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 220); x.fillStyle = '#000'; x.fillRect(50, 50, 200, 6); return c.toDataURL('image/png'); };
  const readAll = async () => { for (const d of (await rpc('app_tl_list', { p_kind: 'noi_quy' })).filter((x) => x.published_version > 0)) await rpc('app_tl_read', { p_id: d.id }); };
  const stroke = (c) => { const r = c.getBoundingClientRect(); const ev = (t, dx, dy) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, clientX: r.left + dx, clientY: r.top + dy }));
    ev('pointerdown', 30, 40); ev('pointermove', 90, 90); ev('pointermove', 160, 50); ev('pointerup', 160, 50); };
  let turn = 0; const go = async (h) => { await visit(h + (h.includes('?') ? '&' : '?') + 't=' + (++turn)); await sleep(300); };
  try {
    const me = (await rpc('app_today_me').catch(() => null)) || {};
    const mine = await rpc('app_tl_my_commit').catch(() => null);
    if (role === 'nv') {
      let e = await errOf(() => rpc('app_tl_sign', { p_signature: blank() }));
      ok(/đọc đủ nội quy/.test(e), 'chưa đọc đủ mà gọi ký: máy chủ chặn — ' + (e || 'KHÔNG chặn'));
      e = await errOf(() => rpc('app_tl_signed', { p_employee: (mine?.employee_id || 3) + 1 }));
      ok(/không có quyền xem/.test(e), 'xem bản đã ký của người khác: bị chặn — ' + (e || 'KHÔNG chặn'));
      const blocked = await visit('#/cam-ket');
      ok(/Bạn không có quyền vào trang này/.test(txt(blocked)), 'nhân viên không vào được trang Cam kết');
      await go('#/noi-quy');
      let m = q('#ck-mine');
      ok(!!m && /Cam kết thực hiện nội quy/.test(txt(m)) && /Chưa ký/.test(txt(q('.pill', m))), 'trang Nội quy có khung Cam kết thực hiện nội quy, đang Chưa ký');
      ok(!!q('#ck-ky') && q('#ck-ky').disabled && /Đọc đủ nội quy \(0\/\d+ bài\)/.test(txt(q('.ck-steps', m))) && !q('.ck-steps .y', m), 'chưa đọc đủ: nút Ký cam kết khoá, bước ① chưa xong');
      ok(fits(), 'trang Nội quy không tràn ngang (chưa ký)');
      await readAll(); await go('#/noi-quy'); m = q('#ck-mine');
      ok(!!q('#ck-ky') && !q('#ck-ky').disabled && !!q('.ck-steps .y', m) && /Ký để hoàn tất/.test(txt(m)) && /Quá hạn chưa ký phạt 50\.000đ/.test(txt(m)), 'đọc đủ: bước ① có dấu ✓, nút Ký cam kết mở');
      q('#ck-ky').click();
      const opened = await waitFor(() => !!q('dialog[open].ky-dlg #ky-cv'));
      const d = q('dialog[open].ky-dlg');
      ok(opened && inView(d) && q('#ky-luu', d).disabled && shown(q('#ky-hint', d)), 'hộp ký mở, nằm trọn trong khung; chưa vẽ thì nút Ký khoá');
      ok(qa('li', d).length > 0 && /cam kết thực hiện đúng Nội quy/.test(txt(d)) && getComputedStyle(q('#ky-cv', d)).touchAction === 'none', 'hộp ký có câu cam kết + danh sách bài; ô ký không cuộn trang khi vuốt');
      stroke(q('#ky-cv', d));
      ok(!q('#ky-luu', d).disabled && !shown(q('#ky-hint', d)), 'vẽ một nét: nút Ký mở');
      q('#ky-xoa', d).click();
      ok(q('#ky-luu', d).disabled && shown(q('#ky-hint', d)), 'Xoá, ký lại: nút Ký khoá lại');
      stroke(q('#ky-cv', d)); window.__KY_CALLS = [];
      q('#ky-luu', d).click();
      const signed = await waitFor(() => !!q('#ck-xem-ky'));
      m = q('#ck-mine');
      ok(signed && (window.__KY_CALLS || []).length === 1 && /Đã ký/.test(txt(q('.pill', m))) && /Ký trên web/.test(txt(m)) && !q('#ck-ky'), 'bấm Ký: lưu 1 lần, khung đổi thành Đã ký · Ký trên web — ' + JSON.stringify(window.__KY_CALLS || null));
      q('#ck-xem-ky')?.click();
      const seen = await waitFor(() => !!q('dialog[open].ky-view img.ky-img'));
      const v = q('dialog[open].ky-view');
      ok(seen && inView(v) && String(q('img.ky-img', v).getAttribute('src')).startsWith('data:image/png;base64,') && qa('li', v).length > 0, 'Xem bản đã ký: có hình chữ ký + danh sách bài, nằm trọn trong khung');
      v?.close(); await sleep(150);
      e = await errOf(() => rpc('app_tl_sign', { p_signature: blank() }));
      ok(/đã ký cam kết rồi/.test(e), 'ký lần hai: bị chặn — ' + (e || 'KHÔNG chặn'));
      ok(fits(), 'trang Nội quy không tràn ngang (đã ký)');
    } else {
      if (role === 'nvkt') { await readAll(); await rpc('app_tl_sign', { p_signature: blank() }); }
      await go('#/cam-ket');
      const numOf = (k) => Number((txt(q(`.ckq-seg a[data-loc="${k}"]`)).match(/(\d+)$/) || [])[1]);
      ok(!!q('#ckq') && q('.ckq-seg a.on')?.dataset.loc === 'chua_ky' && qa('.ckq-r').length === numOf('chua_ky') && numOf('chua_ky') > 0, 'trang Cam kết mở ở mục Chưa ký; số trên nút lọc = số thẻ (' + numOf('chua_ky') + ')');
      ok(numOf('chua_ky') + numOf('da_ky') === numOf('tat_ca') && /Đã đọc đủ nội quy \d+\/\d+/.test(txt(q('#ckq-sum'))) && /Đọc đủ, chờ ký \d+/.test(txt(q('#ckq-sum'))), 'dòng tổng có số đọc đủ / chờ ký; Chưa ký + Đã ký = Tất cả');
      const c0 = q('.ckq-r');
      ok(!!q('.ckq-prog', c0) && /Đã đọc \d+\/\d+ bài/.test(txt(q('.ckq-prog', c0))) && /Đọc đủ nội quy/.test(txt(q('.ckq-steps', c0))) && /Hạn \d\d\/\d\d/.test(txt(c0)), 'người chưa ký: có thanh tiến trình đọc, hai bước, hạn');
      ok(!!q('.ckq-u', c0) && /^Chưa đọc:/.test(txt(q('.ckq-u', c0))), 'người chưa đọc đủ: ghi tên bài còn thiếu');
      ok(!q('select', q('#ckq')) && !!q('.ckq-giay', c0) && !!q('.ck-tai', c0), 'không còn ô chọn trạng thái; có nút Đã ký bản giấy + ảnh bản giấy');
      ok(fits(), 'trang Cam kết không tràn ngang (Chưa ký)');
      const id = c0.dataset.id, n0 = numOf('chua_ky');
      q('.ckq-giay', c0).click();
      ok(await waitFor(() => !q(`.ckq-r[data-id="${id}"]`) && numOf('chua_ky') === n0 - 1), 'bấm Đã ký bản giấy: người đó rời mục Chưa ký, số giảm 1');
      await go('#/cam-ket?loc=da_ky');
      let c = q(`.ckq-r[data-id="${id}"]`);
      ok(!!c && /Đã ký/.test(txt(q('.pill', c))) && /Ký giấy/.test(txt(c)) && !q('.ckq-xemky', c) && !q('.ckq-steps', c) && !!q('.ckq-prog', c) && /^Chưa đọc:/.test(txt(q('.ckq-u', c))), 'mục Đã ký: ghi "Ký giấy", không có nút Xem chữ ký; đã ký mà còn bài chưa đọc thì vẫn hiện tiến trình đọc');
      if (role === 'nvkt') {
        const w = q(`.ckq-r[data-id="${me.employee_id || mine?.employee_id}"]`);
        ok(!!w && w.dataset.via === 'web' && /Ký trên web/.test(txt(w)) && !!q('.ckq-xemky', w) && !q('.ck-ph', w), 'người ký trên web: ghi "Ký trên web", có nút Xem chữ ký, không có phần ảnh giấy');
        q('.ckq-xemky', w)?.click();
        const seen = await waitFor(() => !!q('dialog[open].ky-view img.ky-img'));
        ok(seen && inView(q('dialog[open].ky-view')) && String(q('dialog[open].ky-view img.ky-img').getAttribute('src')).startsWith('data:image/png'), 'Xem chữ ký: mở bản đã ký có hình chữ ký');
        q('dialog[open].ky-view')?.close(); await sleep(150);
        c = w;
      }
      const cid = c.dataset.id;
      q('.ckq-sua', c).click();
      ok(!shown(q('.ckq-sua', c)) && shown(q('.ckq-ve', c)) && !shown(q('.ckq-ask', c)), 'bấm Sửa: hiện Về Chưa ký · Thôi, chưa hỏi');
      q('.ckq-ve', c).click();
      ok(shown(q('.ckq-ask', c)) && /về Chưa ký/i.test(txt(q('.ckq-ask', c))) && (role !== 'nvkt' || /Chữ ký trên web sẽ bị gỡ/.test(txt(q('.ckq-ask', c)))), 'bấm Về Chưa ký: hỏi lại ngay trong trang' + (role === 'nvkt' ? ', báo chữ ký sẽ bị gỡ' : ''));
      q('.ckq-no', c).click();
      ok(!shown(q('.ckq-ask', c)) && shown(q('.ckq-sua', c)) && !!q(`.ckq-r[data-id="${cid}"]`), 'Không đổi: đóng câu hỏi, giữ nguyên');
      q('.ckq-sua', c).click(); q('.ckq-ve', c).click(); q('.ckq-yes', c).click();
      ok(await waitFor(() => !q(`.ckq-r[data-id="${cid}"]`)), 'Đổi: người đó rời mục Đã ký');
      if (role === 'nvkt') { const s = await rpc('app_tl_signed', { p_employee: Number(cid) }); ok(s.status === 'chua_ky' && !s.signature && !s.via, 'Về Chưa ký: chữ ký trên web đã bị gỡ'); }
      ok(fits(), 'trang Cam kết không tràn ngang (Đã ký)');
      await go('#/cam-ket?loc=tat_ca');
      const s = q('#ckq-q'); s.value = 'khong-co-ai-ten-nay'; s.dispatchEvent(new Event('input'));
      ok(qa('.ckq-r').every((x) => x.hidden) && /^0 nhân viên/.test(txt(q('#ckq-count'))), 'ô tìm lọc được, đếm lại số nhân viên');
      await go('#/cam-ket?loc=qua_han');
      ok(q('.ckq-seg a.on')?.dataset.loc === 'qua_han' && qa('.ckq-r').length === numOf('qua_han'), 'mục Quá hạn: số thẻ = số trên nút (' + numOf('qua_han') + ')');
      ok(qa('.ckq-r').every((x) => /Phạt 50\.000đ · quá hạn (chưa ký|chưa đọc đủ nội quy)/.test(txt(q('.ckq-fine', x) || x.ownerDocument.createElement('i')))), 'mục Quá hạn: ai cũng ghi Phạt 50.000đ và lý do');
      ok(/Quá hạn, phạt 50\.000đ\/người/.test(txt(q('#ckq-fine-sum'))) && fits(), 'dòng tổng ghi mức phạt, không tràn ngang');
      await go('#/cam-ket?loc=tat_ca');
      ok(qa('.ckq-fine').length === numOf('qua_han'), 'khung Phạt chỉ hiện ở người quá hạn (' + qa('.ckq-fine').length + ')');
      await go('#/cam-ket?loc=thieu_anh');
      ok(q('.ckq-seg a.on')?.dataset.loc === 'thieu_anh' && qa('.ckq-r').length === numOf('thieu_anh') && qa('.ckq-r').every((x) => !!q('.ckq-noph', x) && !!q('.ck-tai', x) && x.dataset.via !== 'web') && fits(), 'mục Thiếu ảnh: chỉ người ký giấy chưa có ảnh (' + numOf('thieu_anh') + '), ai cũng có nút tải ảnh');
      await go('#/cam-ket?loc=tat_ca');
      ok(qa('.ckq-r[data-via="web"]').every((x) => !q('.ck-ph', x)) && qa('.ckq-noph').length === numOf('thieu_anh'), 'ký trên web không đòi ảnh; nhãn Thiếu ảnh chỉ ở người ký giấy');
      await go('#/cam-ket?loc=chua_doc');
      ok(q('.ckq-seg a.on')?.dataset.loc === 'chua_doc' && qa('.ckq-r').length === numOf('chua_doc') && qa('.ckq-r').every((x) => !!q('.ckq-u', x)), 'mục Chưa đọc đủ: số thẻ = số trên nút (' + numOf('chua_doc') + '), ai cũng ghi bài còn thiếu');
      ok(qa('#ckq-docs .pill').length > 0, 'dòng tổng có từng bài nội quy còn mấy người chưa đọc');
      location.hash = '#/theo-doi-noi-quy?loc=chua_ky';
      ok(await waitFor(() => location.hash.startsWith('#/cam-ket') && q('.ckq-seg a.on')?.dataset.loc === 'chua_ky'), 'đường cũ ?loc=chua_ky tự chuyển sang trang Cam kết');
      const menu = qa('a[href="#/cam-ket"]');
      // vai nhân viên kiêm kế toán: menu của họ vốn không vẽ nhóm này
      ok((role === 'nvkt' || menu.some((a) => /Cam kết/.test(txt(a)))) && !q('a[href="#/theo-doi-noi-quy"]'), 'menu có mục Cam kết, không còn mục Theo dõi đọc nội quy');
      ok(fits(), 'trang Cam kết không tràn ngang');
    }
  } catch (e) { bad.push('LỖI CHẠY: ' + (e.stack || e.message)); }
  out.push({ ck207: { ok: good, fail: bad } });
};
