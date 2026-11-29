// Tệp 189: ảnh bản cam kết đã ký. Sau chuan_bi.sh <thư mục> --dao-tao-gia, index.html và test/phone.html:
//   role=kt&confirm=1 | chu&confirm=1 — trang Cam kết (#/cam-ket, từ tệp 207): tải ảnh, xem, đổi trạng thái vẫn giữ ảnh, xoá ảnh (confirm=1: đồng ý hộp hỏi lại)
//   role=nvkt      — nhân viên kiêm kế toán: tải ảnh cho chính mình rồi xem ở trang Nội quy ("Bản cam kết của tôi")
//   role=nv        — nhân viên thường: có thẻ Bản cam kết của tôi, không tải được ảnh
import { rpc } from '../js/sb.js';
export default async ({ visit, sleep, out }) => {
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const role = new URLSearchParams(location.search).get('role') || 'kt';
  const q = (s, r = document) => r.querySelector(s);
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const waitFor = async (c) => { for (let i = 0; i < 50; i++) { if (c()) return true; await sleep(100); } return false; };
  const errOf = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message || 'lỗi'; } };
  const png = async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30);
    const b = await new Promise((r) => c.toBlob(r, 'image/png')); return new File([b], 'cam-ket.png', { type: 'image/png' }); };
  const pick = async (input, file) => { const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); };
  const inView = (d) => { const r = d.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1; };
  try {
    if (role === 'nv') {
      const e = await errOf(() => rpc('app_tl_commit_photo', { p_employee: 1, p_path: '1/x.jpg' }));
      ok(/Chỉ Kế toán/.test(e), 'nhân viên thường gọi tải ảnh cam kết: bị chặn — ' + (e || 'KHÔNG chặn'));
      await visit('#/noi-quy'); await sleep(300);
      const m = q('#ck-mine');
      ok(!!m && /Cam kết thực hiện nội quy/i.test(txt(m)) && !q('#ck-mine-xem'), 'trang Nội quy có thẻ Bản cam kết của tôi; chưa có ảnh thì không có nút xem');
      ok(fits(), 'trang Nội quy không tràn ngang');
    } else {
      await visit('#/cam-ket?loc=tat_ca'); await sleep(300);
      const me = (await rpc('app_today_me').catch(() => null))?.employee_id || null;
      let card = role === 'nvkt' && me ? q(`.ckq-r[data-id="${me}"]`) : q('.ckq-r');
      const id = Number(card?.dataset.id);
      ok(!!card && /Ảnh bản giấy đã ký/i.test(txt(card.querySelector('.ck-ph'))) && !!card.querySelector('.ck-tai') && !card.querySelector('.ck-xem'), 'mỗi nhân viên có dòng ảnh: nút ＋ Ảnh bản giấy đã ký, chưa có nút xem');
      window.__CK_CALLS = [];
      await pick(card.querySelector('.ck-file'), await png());
      const up = await waitFor(() => /Có ảnh bản giấy/i.test(txt(q(`.ckq-r[data-id="${id}"] .ck-ph`))));
      card = q(`.ckq-r[data-id="${id}"]`);
      const call = (window.__CK_CALLS || [])[0];
      ok(up && call && call.p_employee === id && String(call.p_path).startsWith(id + '/') && /\.jpg$/.test(call.p_path), 'chọn ảnh → tải lên kho đúng thư mục nhân viên, lưu 1 lần — ' + JSON.stringify(call || null));
      ok(!!card.querySelector('.ck-xem') && !!card.querySelector('.ck-xoa') && /Đổi ảnh/i.test(txt(card.querySelector('.ck-tai'))), 'có ảnh rồi: nút Xem ảnh · Đổi ảnh · Xoá ảnh');
      card.querySelector('.ck-xem').click();
      const opened = await waitFor(() => !!q('dialog[open].ck-view img'));
      const dl = q('dialog[open].ck-view');
      ok(opened && inView(dl) && !!q('img', dl).getAttribute('src'), 'Xem ảnh: mở hộp có ảnh, nằm trọn trong khung');
      dl?.close(); await sleep(200);
      // đổi trạng thái vẫn giữ ảnh; thiếu ảnh vẫn đổi được
      card.querySelector('.ckq-giay').click();
      await waitFor(() => /Đã ký/.test(txt(q(`.ckq-r[data-id="${id}"] .ckq-st .pill`))) && !q(`.ckq-r[data-id="${id}"] .ckq-giay`)); await sleep(200);
      ok(/Có ảnh bản giấy/i.test(txt(q(`.ckq-r[data-id="${id}"] .ck-ph`))), 'đánh dấu Đã ký bản giấy: ảnh vẫn còn');
      if (role === 'nvkt') {
        await visit('#/noi-quy'); await sleep(300);
        ok(/Đã ký/i.test(txt(q('#ck-mine .pill'))) && /Ký bản giấy/i.test(txt(q('#ck-mine'))) && !!q('#ck-mine-xem'), 'nhân viên xem ở trang Nội quy: trạng thái Đã ký (ký bản giấy) + nút Xem ảnh bản đã ký');
        q('#ck-mine-xem')?.click();
        ok(await waitFor(() => !!q('dialog[open].ck-view img')) && inView(q('dialog[open].ck-view')), 'nhân viên mở được ảnh của mình');
        q('dialog[open].ck-view')?.close(); await sleep(150);
        ok(fits(), 'trang Nội quy không tràn ngang');
      } else {
        const other = [...document.querySelectorAll('.ckq-r')].find((c) => Number(c.dataset.id) !== id);
        if (other) { const oid = other.dataset.id; other.querySelector('.ckq-giay').click();
          const done = await waitFor(() => /Đã ký/.test(txt(q(`.ckq-r[data-id="${oid}"] .ckq-st .pill`))) && !q(`.ckq-r[data-id="${oid}"] .ckq-giay`));
          ok(done && !q(`.ckq-r[data-id="${oid}"] .ck-xem`), 'không có ảnh vẫn đánh dấu được Đã ký bản giấy (không bắt buộc)'); }
        q(`.ckq-r[data-id="${id}"] .ck-xoa`).click();   // hộp hỏi lại được bộ chạy tự đồng ý
        ok(await waitFor(() => !q(`.ckq-r[data-id="${id}"] .ck-xem`) && /Ảnh bản giấy đã ký/i.test(txt(q(`.ckq-r[data-id="${id}"] .ck-ph`)))), 'Xoá ảnh → về nút ＋ Ảnh bản giấy đã ký');
        ok(/Đã ký/.test(txt(q(`.ckq-r[data-id="${id}"] .ckq-st .pill`))), 'xoá ảnh không đổi trạng thái cam kết');
        const e = await errOf(() => rpc('app_tl_commit_photo', { p_employee: id, p_path: (id + 1) + '/x.jpg' }));
        ok(/không đúng nhân viên/.test(e), 'ảnh để nhầm thư mục nhân viên khác: bị chặn');
        ok(fits(), 'trang Cam kết không tràn ngang');
      }
    }
  } catch (e) { bad.push('LỖI CHẠY: ' + (e.stack || e.message)); }
  out.push({ ck189: { ok: good, fail: bad } });
};
