// Chạy trong thẻ HRM (hrm.ipos.vn/salary-table/by-company), world MAIN, dùng phiên HRM đang đăng nhập của Chrome.
// Chỉ bấm những nút XUẤT FILE: chọn kỳ lương → Thao tác → "Xuất cho chu kỳ này" → mở thông báo "Tải xuống lương theo công ty".
// KHÔNG bấm Gửi phiếu lương / Thanh toán / Tính lại lương. Không đọc, không lưu mã đăng nhập.
// Phải tự chứa (chrome.scripting.executeScript chỉ chép thân hàm). Mỗi lệnh trả về trong ~20 giây để Chrome không tắt phần chạy nền.
//   'xuat' {nhan, ky}  → { goc }       : số thông báo xong của kỳ này TRƯỚC khi bấm xuất
//   'cho'  {ky, goc}   → { xong, moi } : HRM đã báo xử lý xong chưa (moi = thông báo mới đã vào danh sách chuông)
//   'url'  {ky}        → { url }       : bấm thông báo mới nhất của kỳ, bắt đường tải file HRM định mở (không mở thẻ mới)
export async function hrmPage(lenh, args) {
  const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const cho = async (f, ms, loi) => { for (let t = 0; t < ms; t += 250) { const v = f(); if (v) return v; await ngu(250); } throw Error(loi); };
  const nut = (re) => { for (const q of ['[role=menuitem]', 'button', 'a']) { const x = [...document.querySelectorAll(q)].find((b) => re.test(txt(b)) && b.offsetParent !== null); if (x) return x; } return null; };   // mục menu trước: bấm vào khung li bao ngoài không chạy
  const thongBao = (ky) => [...document.querySelectorAll('.notification-item')].filter((e) => /^Tải xuống lương theo công ty/.test(txt(e)) && txt(e).includes(`kỳ lương ${ky}`));
  try {
    if (!location.href.startsWith('https://hrm.ipos.vn/')) throw Error('Sai trang HRM.');
    if (/login|dang-nhap/i.test(location.pathname) || document.querySelector('input[type=password]')) throw Error('HRM chưa đăng nhập trên Chrome này — đăng nhập HRM rồi thử lại.');
    if (lenh === 'xuat') {
      const { nhan, ky } = args;
      if (!location.pathname.startsWith('/salary-table/by-company')) throw Error('Sai trang HRM (cần Bảng lương theo công ty).');
      const o = await cho(() => [...document.querySelectorAll('.multiselect, [role=combobox]')].find((c) => c.querySelector('input[placeholder="Chọn kỳ lương"]')), 20000, 'Không thấy ô Chọn kỳ lương (HRM đổi giao diện?).');
      const dang = () => txt(o.querySelector('.multiselect__single') || o);
      if (dang() !== nhan) {
        (o.querySelector('.multiselect__select') || o).dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); o.focus?.(); await ngu(400);
        const chon = await cho(() => [...o.querySelectorAll('.multiselect__option, [role=option]')].find((x) => txt(x) === nhan), 8000, `HRM chưa có kỳ lương "${nhan}".`);
        chon.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); chon.click(); await ngu(1500);
        if (dang() !== nhan) throw Error(`Chưa chọn được kỳ lương "${nhan}".`);
      }
      for (let t = 0; t < 10000 && !document.querySelector('.notification-item'); t += 250) await ngu(250);   // chuông nạp chậm: đếm khi danh sách đã có, kẻo thông báo cũ hiện sau bị tưởng là mới
      const goc = thongBao(ky).length;
      (await cho(() => nut(/Thao tác$/), 8000, 'Không thấy nút Thao tác.')).click(); await ngu(500);
      const xuat = await cho(() => nut(/^Xuất cho chu kỳ này$/), 5000, 'Không thấy mục "Xuất cho chu kỳ này".');
      xuat.click();
      return { goc };
    }
    if (lenh === 'cho') {
      const { ky, goc } = args;
      for (let t = 0; t < 20000; t += 500) {
        const moi = thongBao(ky).length > goc;
        const toast = [...document.querySelectorAll('div,a,li')].some((e) => !e.closest('.notification-item') && e.children.length <= 4 && /^Tải xuống lương theo công ty/.test(txt(e)) && txt(e).includes(`kỳ lương ${ky}`) && e.offsetParent !== null);
        if (moi || toast) return { xong: true, moi };
        await ngu(500);
      }
      return { xong: false };
    }
    if (lenh === 'url') {
      const it = await cho(() => thongBao(args.ky)[0], 15000, 'Không thấy thông báo tải xuống của kỳ này trong chuông HRM.');
      const bat = [], goc = window.open;
      window.open = (u) => { bat.push(String(u)); return null; };   // HRM mở file bằng window.open — bắt đường dẫn, không mở thẻ
      try { (it.querySelector('.d-flex') || it).click(); await cho(() => bat.length, 5000, 'Bấm thông báo nhưng HRM không mở file.'); }
      finally { window.open = goc; }
      const url = bat[0];
      if (!/^https:\/\/cdn-hrm\.ipos\.vn\/.+\.xlsx(\?|$)/.test(url)) throw Error('Đường tải file HRM lạ — không tải.');
      return { url };
    }
    throw Error('Lệnh HRM không hỗ trợ.');
  } catch (e) { return { pageError: String(e.message || e) }; }
}
