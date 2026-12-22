// Chạy trong thẻ HRM (hrm.ipos.vn), world MAIN, dùng phiên HRM đang đăng nhập của Chrome. Không đọc, không lưu mã đăng nhập.
// Chỉ bấm trên trang (không gọi thẳng máy chủ HRM). KHÔNG bấm Gửi phiếu lương / Thanh toán / Huỷ gửi / Tính lương tháng 13.
// Phải tự chứa (chrome.scripting.executeScript chỉ chép thân hàm): các hàm nhỏ chép Y HỆT core.mjs (test.mjs kiểm hai bản giống nhau).
// Mỗi lệnh trả về trong khoảng 20 giây để Chrome không tắt phần chạy nền.
// Phần 2 — lấy file (Bảng lương theo công ty):
//   'xuat' {nhan, ky}  → { goc, sau }  : số thông báo xong của kỳ này TRƯỚC khi bấm xuất; sau = giờ VN lúc bấm ("YYYY-MM-DD HH:MM")
//   'cho'  {ky, goc}   → { xong, moi } : HRM đã báo xử lý xong chưa (moi = thông báo mới đã vào danh sách chuông)
//   'url'  {ky, sau}   → { url }       : bấm thông báo của kỳ có giờ từ lúc bấm xuất (chonThongBao — không nhận bản xuất cũ),
//                                        bắt đường tải file HRM định mở (không mở thẻ mới)
// Phần 3 — máy sửa HRM cho tuần đã Chốt tuần (anh Tiến chốt 15/12/2026 23:49):
//   'tinhlai' {nhan, ky} → { bam, vi } : Bảng lương theo công ty, các ô lọc "Tất cả"; đọc đủ mọi dòng, dòng nào cũng "Chưa gửi phiếu lương"
//                                        mới bấm "Tính lại lương" (bam = false kèm lý do khi không được bấm)
//   'cho_tinh' {}        → { xong, pt } : khung "Tiến độ tính lại lương" đã tắt chưa (hỏi ≤ 20 giây một lần)
//   'kiemgui' {nhan}     → { duoc, vi } : CHỈ ĐỌC — như 'tinhlai' nhưng không bấm gì: mọi dòng bảng lương kỳ này "Chưa gửi phiếu lương" chưa
//                                        (máy kiểm trước khi sửa lịch / phiếu của tháng — rà soát I1)
//   'lich' {cs, ngay, ca, caGio, ma, them} → { ok } | { da_co } | { khong_co } : Lịch làm việc › chi nhánh, tuần, hàng ca, cột ngày › "+" ›
//        tích / bỏ tích đúng một người theo mã, giữ nguyên người khác (số người tích ±1) › Cập nhật › mở lại ô kiểm
// Phần 4 (0.4.0, anh Tiến chốt 17/12/2026) — gỡ lịch để HRM bỏ phạt 200.000đ ca web không phạt:
//   'hanglich' {cs, ngay} → { hang: [{ ca, caGio }], khac: [chữ] } : CHỈ ĐỌC — Lịch làm việc › chi nhánh, Tất cả bộ phận, tuần › Lọc ›
//        mọi hàng ca (tên + giờ; hàng không đọc được giờ vào khac). Máy gỡ mọi lịch của một người ở chi nhánh bằng 'lich' them: false từng hàng.
//   'timphieu' {cs, ky: [nhan], ma: [Mxx]} → { co: { Mxx: số phiếu } } : trang Phiếu cộng / trừ tiền, đếm phiếu mang mã sổ ở cuối ghi chú
//   'phieu' {trang, cs, loaiPhieu, base64, ten, n} → { ok } : Thêm mới › Thêm từ Excel › chi nhánh + loại phiếu › nạp file ›
//        chỉ bấm "Thêm phiếu cộng / trừ tiền" khi HRM báo "Hợp lệ (n)" đúng số dòng, không dòng lỗi; khác đi thì đóng không lưu
//   'xoaphieu' {trang, cs, ky, maSo} → { xoa } : xoá các phiếu mang mã sổ (nút Xoá ở cột Thao tác › Đồng ý)
//   'nhanvien' {ma: [mã]} → { nv: { mã: { ma, email, ten } } } : Danh sách nhân viên — đọc đủ mọi dòng (mã · email dưới tên · họ tên),
//        chỉ trả các mã cần lập phiếu (HRM bắt buộc Email NV ở file Thêm từ Excel). Chỉ đọc, không bấm gì ngoài cuộn / chuyển trang.
// Bước 2 (0.3.0, anh Tiến chốt 17/12/2026) — bù giờ quên chấm công:
//   'gio' {cs, ngay, ma, ben, gio, cu, caHrm, ly} → { ok } | { da_co } : Bảng chấm công › chi nhánh, Tất cả bộ phận, tuần › Lọc › chờ bảng đứng yên ›
//        đúng MỘT hàng theo mã › ô ngày: khối quên đúng bên (ben 'ra' = "cu - QCO", 'vao' = "QCI - cu") › Thông tin công (kiểm chi nhánh, ngày, ca,
//        trạng thái quên, giờ đang có) › Sửa công › điền giờ còn thiếu, lý do ly, tích "Phạt quên check-out / check-in" đúng bên › Lưu lại ›
//        nạp lại bảng, kiểm ô = "cu - gio". Không thấy khối quên mà ô đã có đúng giờ (lượt trước lưu rồi đứt) → { da_co }. KHÔNG bấm "Xóa công".
//   0.6.0 (anh Tiến chốt 22/12/2026) — bù CẢ CA thiếu chấm công: 'gio' {cs, ngay, ma, ben: 'ca', vao, ra, phat, caHrm, tg, ly} → { ok } | { da_co } | { thu, vi } :
//        ô có lịch HRM chưa có công › Thông tin công (kiểm chi nhánh, ngày, ca, chưa có giờ vào / ra; đã đúng vào – ra → { da_co }) › đúng MỘT nút
//        Sửa / Thêm / Chấm / Bổ sung công › hộp có hai ô giờ TRỐNG: điền vào – ra theo phiếu ca web, lý do ly, hai ô "Phạt quên check-in / check-out"
//        cùng theo phat › Lưu lại › nạp lại, mở Thông tin công kiểm giờ vào / ra. CHƯA thử trên HRM thật: worker gửi thu: true tới khi anh bật
//        "Cho máy bù cả ca thật" — trả { thu, vi } (vi = các hộp / nút máy thấy và đã điền) để anh xem. KHÔNG bấm "Xóa công".
// thu: true ở 'tinhlai' / 'lich' / 'phieu' / 'gio': đi hết các bước kiểm rồi dừng trước nút lưu, không đổi gì trên HRM (máy chỉ dùng cho bù cả ca, 0.6.0).
export async function hrmPage(lenh, args) {
  const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const cho = async (f, ms, loi) => { for (let t = 0; t < ms; t += 250) { const v = f(); if (v) return v; await ngu(250); } throw Error(loi); };
  const nut = (re) => { for (const q of ['[role=menuitem]', 'button', 'a']) { const x = [...document.querySelectorAll(q)].find((b) => re.test(txt(b)) && b.offsetParent !== null); if (x) return x; } return null; };   // mục menu trước: bấm vào khung li bao ngoài không chạy
  const thongBao = (ky) => [...document.querySelectorAll('.notification-item')].filter((e) => /^Tải xuống lương theo công ty/.test(txt(e)) && txt(e).includes(`kỳ lương ${ky}`));
  const vis = (e) => !!e && (e.offsetParent !== null || e.getClientRects().length > 0);
  performance.setResourceTimingBufferSize?.(10000);   // locLai / yenMang đếm yêu cầu mạng — bộ đệm mặc định 250 dễ đầy

  // ---- chép y hệt core.mjs (test.mjs kiểm) ----
  function khopMa(meta, ma) {
    const a = String(meta ?? '').split('·')[0].trim().toUpperCase(), b = String(ma ?? '').trim().toUpperCase();
    if (!a || !b) return false;
    if (a === b) return true;
    return /^\d+$/.test(a) && /^\d+$/.test(b) && Number(a) === Number(b);
  }
  function thuCot(d) {
    const t = new Date(`${d}T00:00:00Z`), w = t.getUTCDay();
    return `${w === 0 ? 'CN' : 'T' + (w + 1)} - ${d.slice(8, 10)}/${d.slice(5, 7)}`;
  }
  function maGhiChu(s) {
    const m = /·\s*(M\d+)\s*$/.exec(String(s ?? ''));
    return m ? m[1] : null;
  }
  function chuaGui(ds, tong, viec = 'bấm Tính lại lương') {
    const a = (ds || []).map((x) => String(x ?? '').trim()), khac = a.filter((x) => x !== 'Chưa gửi phiếu lương');
    if (!a.length) return { duoc: false, vi: `Bảng lương HRM kỳ này chưa có dòng nào — máy không ${viec}.` };
    if (Number(tong) !== a.length) return { duoc: false, vi: `Mới đọc được ${a.length}/${tong} dòng bảng lương HRM — máy không ${viec}.` };
    if (khac.length) return { duoc: false, vi: `HRM có ${khac.length} dòng "${khac[0] || 'trống'}" — máy không ${viec}.` };
    return { duoc: true, vi: '' };
  }

  function hopLeDu(chu, n) {
    let hop = null, loi = 0;
    for (const x of chu || []) {
      const m = /^(Hợp lệ|Không hợp lệ|Lỗi)\s*\((\d+)\)$/.exec(String(x ?? '').trim());
      if (m && m[1] === 'Hợp lệ') hop = Number(m[2]);
      else if (m) loi += Number(m[2]);
    }
    return Number(n) > 0 && hop === Number(n) && loi === 0;
  }
  function cungHang(chu, ca, caGio) {
    const g = (x) => String(x ?? '').replace(/\s+/g, '').toLowerCase();
    return !!g(ca) && !!g(caGio) && g(chu) === g(ca) + g(caGio);
  }
  function chonNhanVien(ds, ma) {
    const nv = {};
    for (const c of ma || []) {
      const k = (ds || []).filter((x) => khopMa(x.ma, c));
      if (k.length > 1) throw Error(`Danh sách nhân viên HRM có ${k.length} người mã ${c} — máy không đoán.`);
      const email = String(k[0]?.email ?? '').trim();
      if (k.length && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nv[c] = { ma: String(k[0].ma).trim(), email, ten: String(k[0].ten ?? '').trim() };
    }
    return nv;
  }  function gioThongBao(s) {
    const a = [...String(s ?? '').matchAll(/(\d{2})\/(\d{2})\/(\d{4})\s*(\d{2}):(\d{2})/g)].at(-1);
    return a ? `${a[3]}-${a[2]}-${a[1]} ${a[4]}:${a[5]}` : null;
  }
  function chonThongBao(ds, ky, sau) {
    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(sau ?? ''))) return -1;
    const tu = new Date(Date.parse(sau.replace(' ', 'T') + ':00Z') - 120000).toISOString().slice(0, 16).replace('T', ' ');
    return (ds || []).findIndex((t) => /^Tải xuống lương theo công ty/.test(String(t ?? '')) && String(t).includes(`kỳ lương ${ky}`) && (gioThongBao(t) || '') >= tu);
  }
  function oQuen(chu) {
    const m = /^(?:(\d{1,2}):(\d{2})|(QCI))\s*-\s*(?:(\d{1,2}):(\d{2})|(QCO))$/.exec(String(chu ?? '').trim());
    if (!m || (m[3] && m[6])) return null;
    const g = (h, p) => (h == null ? null : Number(h) <= 23 && Number(p) <= 59 ? `${h.padStart(2, '0')}:${p}` : undefined);
    const vao = g(m[1], m[2]), ra = g(m[4], m[5]);
    if (vao === undefined || ra === undefined) return null;
    return { vao, ra, quen: m[3] ? 'vao' : m[6] ? 'ra' : null };
  }
  function tuanNhan(d) {
    const t = Date.parse(`${d}T00:00:00Z`), lui = (new Date(t).getUTCDay() + 6) % 7;
    const dm = (x) => { const s = new Date(x).toISOString(); return `${s.slice(8, 10)}/${s.slice(5, 7)}`; };
    return { dau: dm(t - lui * 864e5), cuoi: dm(t + (6 - lui) * 864e5) };
  }
  function caKhop(chu, caHrm) {
    const g = (x) => String(x ?? '').normalize('NFC').replace(/\s+/g, '').toLowerCase(), a = g(chu), b = g(caHrm);
    return !b || (a.startsWith(b) && (a.length === b.length || a[b.length] === '['));
  }
  function tachHang(chu) {
    const m = /^(.*?\S)\s*(?<!\d)(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})$/.exec(String(chu ?? '').trim());
    return m ? { ca: m[1].trim(), caGio: m[2] } : null;
  }


  // ---- bấm trên trang ----
  // Trang hết nạp dữ liệu: không có yêu cầu mạng nào mới xong trong 1 giây (tối đa 15 giây).
  async function yenMang() {
    performance.setResourceTimingBufferSize?.(10000);
    let n = -1, on = 0;
    for (let t = 0; t < 15000; t += 250) { const k = performance.getEntriesByType('resource').length; if (k === n) { if ((on += 250) >= 1000) return; } else { on = 0; n = k; } await ngu(250); }
  }
  // Ô chọn (vue-multiselect) theo chữ gợi ý; chọn đúng chữ val. Trả true khi có đổi.
  const oChon = (ph, goc) => [...goc.querySelectorAll('.multiselect')].find((m) => vis(m) && m.querySelector(`input[placeholder="${ph}"]`));
  const giaTri = (o) => txt(o.querySelector('.multiselect__single') || o.querySelector('.multiselect__tags'));
  async function chon(ph, val, goc = document) {
    const o = await cho(() => oChon(ph, goc), 15000, `Không thấy ô "${ph}" (HRM đổi giao diện?).`);
    if (giaTri(o) === val) return false;
    (o.querySelector('.multiselect__select') || o).dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); o.focus?.(); await ngu(400);
    const x = await cho(() => [...o.querySelectorAll('.multiselect__option')].find((e) => txt(e) === val), 8000, `HRM không có "${val}" ở ô "${ph}".`);
    x.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); x.click();
    await cho(() => giaTri(o) === val, 4000, `Chưa chọn được "${val}" ở ô "${ph}".`);
    await yenMang();
    return true;
  }
  // Bảng ag-Grid (Bảng lương, trang phiếu): chỉ vẽ dòng đang hiện → cuộn dần để đọc; nhiều trang → bấm ›.
  const luoi = () => [...document.querySelectorAll('.ag-root-wrapper')].find(vis);
  const oCua = (r, i, cot) => r.querySelector(`.ag-body-viewport .ag-row[row-index="${i}"] .ag-cell[col-id="${cot}"]`);
  const dungCs = (r, i, cs) => { const c = txt(oCua(r, i, 'store_id')); if (c && c !== cs) throw Error(`Bảng phiếu HRM chưa lọc đúng chi nhánh (thấy "${c}", cần "${cs}") — máy dừng.`); };
  const trangSo = () => (/(\d+)\s*\/\s*(\d+)/.exec(txt(document.querySelector('.paging-current'))) || [0, 1, 1]).slice(1).map(Number);
  async function yen() {   // bảng đứng yên: tổng, trang, số dòng không đổi trong 1 giây, không đang nạp
    await yenMang();
    let cu = '', on = 0;
    for (let t = 0; t < 15000; t += 250) {
      const r = luoi(), tai = [...document.querySelectorAll('.ag-overlay-loading-wrapper')].some(vis);
      const s = [txt(document.querySelector('.paging-total')), txt(document.querySelector('.paging-current')), r ? r.querySelectorAll('.ag-body-viewport .ag-center-cols-container .ag-row').length : -1].join('|');
      if (r && !tai && s === cu) { if ((on += 250) >= 1000) return r; } else { on = 0; cu = s; }
      await ngu(250);
    }
    throw Error('Bảng HRM nạp quá lâu (hoặc HRM đổi giao diện).');
  }
  async function trang100() {
    const sel = [...document.querySelectorAll('select.per-page-select')].find(vis);
    if (sel && sel.value !== '100' && [...sel.options].some((o) => o.value === '100')) { sel.value = '100'; sel.dispatchEvent(new Event('change', { bubbles: true })); await yen(); }
  }
  async function veDau() {
    if (trangSo()[0] <= 1) return;
    [...document.querySelectorAll('.paging-pages .paging-btn')].find((b) => txt(b) === '«')?.click();
    await cho(() => trangSo()[0] === 1, 8000, 'Không về được trang đầu của bảng HRM.');
  }
  // Mọi dòng của trang đang xem: Map(row-index → f(r, i)); bỏ giá trị rỗng (ô chưa vẽ xong / không khớp).
  async function docTrang(r, f) {
    const vp = r.querySelector('.ag-body-viewport'), m = new Map();
    const lay = () => { for (const row of r.querySelectorAll('.ag-body-viewport .ag-center-cols-container .ag-row[row-index]')) { const i = Number(row.getAttribute('row-index')); if (!m.has(i)) { const v = f(r, i); if (v != null && v !== '') m.set(i, v); } } };
    if (vp) { vp.scrollTop = 0; await ngu(300); }
    lay();
    for (let k = 0; vp && k < 300 && vp.scrollTop + vp.clientHeight < vp.scrollHeight - 2; k++) { vp.scrollTop += Math.max(100, vp.clientHeight - 80); await ngu(300); lay(); }
    if (vp) { vp.scrollTop = 0; await ngu(200); }
    return m;
  }
  // Lần lượt mọi trang (100 dòng / trang) từ trang đầu; f(r) trả khác null thì dừng và trả giá trị đó.
  async function moiTrang(f) {
    await trang100(); await veDau();
    for (let p = 0; p < 50; p++) {
      const r = await yen(), v = await f(r);
      if (v != null) return v;
      const [c, n] = trangSo();
      const b = [...document.querySelectorAll('.paging-pages .paging-btn')].find((x) => txt(x) === '›');
      if (c >= n || !b || b.disabled) return null;
      b.click();
      await cho(() => trangSo()[0] === c + 1, 8000, 'Không sang được trang sau của bảng HRM.');
    }
    return null;
  }
  async function hienDong(r, i) {   // cuộn tới dòng row-index i để bấm nút ở dòng đó
    const vp = r.querySelector('.ag-body-viewport');
    if (vp) { vp.scrollTop = 0; await ngu(300); }
    for (let k = 0; k < 300; k++) {
      const e = r.querySelector(`.ag-body-viewport .ag-pinned-right-cols-container .ag-row[row-index="${i}"]`) || r.querySelector(`.ag-body-viewport .ag-row[row-index="${i}"]`);
      if (e) { e.scrollIntoView({ block: 'center' }); await ngu(400); return; }
      if (!vp || vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2) break;
      vp.scrollTop += Math.max(100, vp.clientHeight - 80); await ngu(300);
    }
    throw Error('Không cuộn tới được dòng phiếu trên bảng HRM.');
  }
  const khungTinh = () => [...document.querySelectorAll('.modal.show, .modal-dialog, [role=dialog]')].find((d) => vis(d) && /Tiến độ tính lại lương/.test(txt(d)));
  const soXong = (ky) => [...document.querySelectorAll('.notification-item')].filter((e) => /^Đã tính toán xong lương/.test(txt(e)) && txt(e).includes(`kỳ lương ${ky}`)).length;
  async function locPhieu(cs) {   // trang Phiếu cộng / trừ tiền: lọc đúng chi nhánh, kiểu xem Tất cả
    await chon('Chọn chi nhánh', cs);
    if (oChon('Chọn kiểu xem', document)) await chon('Chọn kiểu xem', 'Tất cả');
  }
  async function dongExcel(d) {   // đóng khung Thêm từ Excel, không lưu
    if (!document.body.contains(d) || !d.classList.contains('show')) return;
    d.querySelector('.btn-close.modal-close-btn, button[aria-label="Đóng"]')?.click(); await ngu(600);
    [...document.querySelectorAll('button')].find((b) => vis(b) && txt(b) === 'Đóng không lưu')?.click();
    await cho(() => !document.querySelector('.modal.import-wizard-dialog.show'), 5000, '').catch(() => {});
  }
  // Bấm "Lọc" để HRM nạp lại theo các ô lọc (đổi ô lọc / tuần chưa có tác dụng tới khi bấm Lọc — đã xem 16/12):
  // chờ có yêu cầu mạng mới xong rồi trang yên.
  async function locLai() {
    const b = await cho(() => [...document.querySelectorAll('button')].find((x) => vis(x) && !x.disabled && txt(x) === 'Lọc'), 8000, 'Không thấy nút Lọc (HRM đổi giao diện?).');
    const n0 = performance.getEntriesByType('resource').length;
    b.click();
    await cho(() => performance.getEntriesByType('resource').slice(n0).some((e) => ['xmlhttprequest', 'fetch'].includes(e.initiatorType)), 10000, 'Bấm Lọc nhưng HRM không nạp lại dữ liệu.');
    await yenMang(); await ngu(500);
  }
  // Bảng lương theo công ty, kỳ nhan, các ô lọc "Tất cả" → Lọc → trạng thái mọi dòng (đủ mọi trang) + "Tổng N" (chỉ đọc).
  async function docGui(nhan) {
    await chon('Chọn kỳ lương', nhan);
    for (const [ph, val] of [['Chọn chi nhánh gốc', 'Tất cả chi nhánh'], ['Chọn trạng thái', 'Tất cả trạng thái'], ['Chọn bộ phận', 'Tất cả bộ phận']]) await chon(ph, val);
    await locLai();
    const ds = [];
    await moiTrang(async (r) => { ds.push(...(await docTrang(r, (r, i) => txt(oCua(r, i, 'status')))).values()); return null; });
    return { ds, tong: Number((/Tổng\s+(\d+)/.exec(txt(document.querySelector('.paging-total'))) || [])[1]) };
  }
  async function chonNgay(ngay) {   // Lịch làm việc: ô "Tuần nn/yyyy" › lịch › ô ngày (tuần chỉ đổi khi bấm Lọc)
    const o = await cho(() => [...document.querySelectorAll('input.mx-input')].find((i) => vis(i) && /^Tuần/.test(i.value)), 10000, 'Không thấy ô chọn tuần ở Lịch làm việc.');
    o.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); o.click(); o.focus();
    const lich = () => [...document.querySelectorAll('.mx-datepicker-main, .mx-datepicker-popup')].find(vis);
    await cho(lich, 4000, 'Không mở được lịch chọn tuần.');
    for (let k = 0; k < 12 && !lich().querySelector(`td.cell[title="${ngay}"]`); k++) {
      const dang = [...lich().querySelectorAll('td.cell[title]')].map((c) => c.getAttribute('title')).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)).sort();
      const b = lich().querySelector(!dang.length || ngay < dang[0] ? '.mx-btn-icon-left' : '.mx-btn-icon-right');
      if (!b) break;
      b.click(); await ngu(300);
    }
    (await cho(() => lich()?.querySelector(`td.cell[title="${ngay}"]`), 2000, `Không thấy ngày ${ngay} ở lịch chọn tuần.`)).click();
    await ngu(500);
  }
  // Bảng chấm công: nút kỳ (button.period-picker "Tuần 51/2026") › bảng nhỏ: thẻ "Tuần", mũi tên tháng quanh chữ "Tháng 12/2026",
  // nút "Tuần 51/2026 14/12 – 20/12" (đã xem 17/12). Tuần chỉ đổi khi bấm Lọc. Trả số tuần đã bấm ("51/2026").
  async function chonTuan(ngay, dau, cuoi) {
    const nutKy = await cho(() => [...document.querySelectorAll('button.period-picker')].find(vis), 10000, 'Không thấy nút chọn kỳ ở Bảng chấm công (HRM đổi giao diện?).');
    const bang = () => [...document.querySelectorAll('[role=tooltip], .popover, .tooltip')].find((e) => vis(e) && /Tùy chỉnh/.test(txt(e)) && /Kỳ lương/.test(txt(e)));
    if (!bang()) { nutKy.click(); await ngu(400); }
    const b0 = await cho(bang, 4000, 'Bấm nút kỳ nhưng HRM không mở bảng chọn tuần.');
    const the = [...b0.querySelectorAll('button')].find((x) => vis(x) && txt(x) === 'Tuần');
    if (the) { the.click(); await ngu(300); }
    const laTuan = (x) => /^Tuần \d+\/\d{4}/.test(txt(x));
    const nutTuan = () => [...(bang()?.querySelectorAll('button') || [])].find((x) => { const m = /(\d{2}\/\d{2})\s*[–—-]\s*(\d{2}\/\d{2})$/.exec(txt(x)); return vis(x) && laTuan(x) && !!m && m[1] === dau && m[2] === cuoi; });
    for (let k = 0; k < 14 && !nutTuan(); k++) {   // tháng đang xem chưa có tuần cần: mũi tên về phía tháng của ngày đó
      const b = bang(); if (!b) break;
      const th = [...b.querySelectorAll('*')].map(txt).map((t) => /^Tháng (\d{1,2})\/(\d{4})$/.exec(t)).find(Boolean);
      const dang = th ? `${th[2]}-${th[1].padStart(2, '0')}` : null;
      const mui = [...b.querySelectorAll('button')].filter((x) => vis(x) && !laTuan(x) && !/^(Tuần|Tháng|Kỳ lương|Tùy chỉnh)$/.test(txt(x)));
      if (mui.length < 2) throw Error('Không thấy mũi tên tháng ở bảng chọn tuần (HRM đổi giao diện?).');
      (dang && dang < ngay.slice(0, 7) ? mui.at(-1) : mui[0]).click(); await ngu(400);
    }
    const nut = await cho(nutTuan, 2000, `Không thấy tuần ${dau} – ${cuoi} ở bảng chọn tuần của Bảng chấm công.`);
    const so = /^Tuần (\d+\/\d{4})/.exec(txt(nut))[1];
    nut.click(); await ngu(500);
    if (!txt(nutKy).includes(so)) throw Error(`Đã bấm tuần ${so} nhưng nút kỳ vẫn hiện "${txt(nutKy)}".`);
    return so;
  }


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
      const sau = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');   // giờ VN lúc bấm (thông báo HRM ghi giờ VN)
      xuat.click();
      return { goc, sau };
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
      if (!args.sau) throw Error('Thiếu giờ bấm Xuất — máy không chọn thông báo.');
      const it = await cho(() => { const ds = [...document.querySelectorAll('.notification-item')], i = chonThongBao(ds.map(txt), args.ky, args.sau); return i >= 0 ? ds[i] : null; },
        15000, 'Không thấy thông báo tải xuống của lần xuất vừa bấm trong chuông HRM (bản cũ không nhận).');
      const bat = [], goc = window.open;
      window.open = (u) => { bat.push(String(u)); return null; };   // HRM mở file bằng window.open — bắt đường dẫn, không mở thẻ
      try { (it.querySelector('.d-flex') || it).click(); await cho(() => bat.length, 5000, 'Bấm thông báo nhưng HRM không mở file.'); }
      finally { window.open = goc; }
      const url = bat[0];
      if (!/^https:\/\/cdn-hrm\.ipos\.vn\/.+\.xlsx(\?|$)/.test(url)) throw Error('Đường tải file HRM lạ — không tải.');
      return { url };
    }

    if (lenh === 'kiemgui') {
      if (!location.pathname.startsWith('/salary-table/by-company')) throw Error('Sai trang HRM (cần Bảng lương theo công ty).');
      if (khungTinh()) return { duoc: false, vi: 'HRM đang tính lại lương dở — máy chưa sửa lịch / phiếu, lượt sau làm.' };
      const { ds, tong } = await docGui(args.nhan);
      return chuaGui(ds, tong, 'sửa lịch / phiếu');
    }
    if (lenh === 'tinhlai') {
      const { nhan, ky } = args;
      if (!location.pathname.startsWith('/salary-table/by-company')) throw Error('Sai trang HRM (cần Bảng lương theo công ty).');
      if (khungTinh()) return { bam: true, vi: 'HRM đang tính lại lương dở — máy chờ xong.' };
      const { ds, tong } = await docGui(nhan);
      const k = chuaGui(ds, tong);
      if (!k.duoc) return { bam: false, vi: k.vi };
      if (args.thu) return { bam: false, vi: `Thử: đọc ${ds.length} dòng, đủ điều kiện bấm Tính lại lương.` };
      const goc = soXong(ky);
      (await cho(() => [...document.querySelectorAll('button')].find((x) => vis(x) && !x.disabled && txt(x) === 'Tính lại lương'), 8000, 'Không thấy nút Tính lại lương.')).click();
      await cho(() => khungTinh() || soXong(ky) > goc, 10000, 'Bấm Tính lại lương nhưng HRM không hiện khung tiến độ.');
      return { bam: true, vi: '' };
    }
    if (lenh === 'cho_tinh') {
      for (let t = 0; t < 20000; t += 1000) { if (!khungTinh()) { await ngu(1500); if (!khungTinh()) return { xong: true }; } await ngu(1000); }
      const pt = (/(\d+)\s*%/.exec(txt(khungTinh())) || [])[1];
      return { xong: false, pt: pt == null ? null : Number(pt) };
    }

    if (lenh === 'hanglich') {
      const { cs, ngay } = args, cot = thuCot(ngay);
      if (!location.pathname.startsWith('/work-schedule')) throw Error('Sai trang HRM (cần Lịch làm việc).');
      await chon('Chọn chi nhánh', cs);
      if (oChon('Chọn bộ phận', document)) await chon('Chọn bộ phận', 'Tất cả bộ phận');
      await chonNgay(ngay);
      await locLai();
      const bang = () => [...document.querySelectorAll('table.scroll-table')].find(vis);
      await cho(() => !!bang() && [...bang().querySelectorAll('thead th')].some((th) => txt(th) === cot), 10000, `Đã chọn tuần có ngày ${ngay} nhưng Lịch làm việc không hiện cột "${cot}".`);
      const oCs = oChon('Chọn chi nhánh', document);
      if (!oCs || giaTri(oCs) !== cs) throw Error(`Lịch làm việc không còn ở chi nhánh "${cs}".`);
      const hang = [], khac = [], da = new Set();
      for (const r of bang().querySelectorAll('tbody tr')) {
        const chu = txt(r.querySelector('td.sticky-col')); if (!chu) continue;
        const h = tachHang(chu); if (!h) { khac.push(chu); continue; }
        const k = (h.ca + h.caGio).replace(/\s+/g, '').toLowerCase();
        if (da.has(k)) throw Error(`Lịch làm việc có hai hàng "${h.ca} ${h.caGio}" — máy không đoán.`);
        da.add(k); hang.push(h);
      }
      return { hang, khac };
    }

    if (lenh === 'lich') {
      const { cs, ngay, ca, caGio, ma, them } = args, cot = thuCot(ngay);
      if (!location.pathname.startsWith('/work-schedule')) throw Error('Sai trang HRM (cần Lịch làm việc).');
      await chon('Chọn chi nhánh', cs);
      if (oChon('Chọn bộ phận', document)) await chon('Chọn bộ phận', 'Tất cả bộ phận');
      await chonNgay(ngay);
      await locLai();   // luôn bấm Lọc: bảng nạp lại đúng chi nhánh + tuần vừa chọn
      const bang = () => [...document.querySelectorAll('table.scroll-table')].find(vis);
      await cho(() => !!bang() && [...bang().querySelectorAll('thead th')].some((th) => txt(th) === cot), 10000, `Đã chọn tuần có ngày ${ngay} nhưng Lịch làm việc không hiện cột "${cot}".`);
      const oCs = oChon('Chọn chi nhánh', document);
      if (!oCs || giaTri(oCs) !== cs) throw Error(`Lịch làm việc không còn ở chi nhánh "${cs}".`);
      const oLich = () => {
        const b = [...document.querySelectorAll('table.scroll-table')].find(vis); if (!b) return null;
        const ci = [...b.querySelectorAll('thead th')].map(txt).indexOf(cot);
        const hs = [...b.querySelectorAll('tbody tr')].filter((r) => cungHang(txt(r.querySelector('td.sticky-col')), ca, caGio));
        if (hs.length > 1) throw Error(`Lịch làm việc có ${hs.length} hàng "${ca} ${caGio}" — máy không đoán.`);
        return ci > 0 && hs.length === 1 ? hs[0].children[ci] || null : null;
      };
      const tieuDe = (d) => txt(d.querySelector('.modal-header-title, .modal-title'));   // "Xếp lịch cho Ca tối [17:30 - 23:00]", dòng dưới "Thứ 3 - 08/12/2026"
      const khungXep = () => [...document.querySelectorAll('.modal-dialog')].find((d) => vis(d) && /^Xếp lịch cho/.test(tieuDe(d)));
      const dongO = async (d) => {
        [...d.querySelectorAll('.modal-footer button')].find((b) => txt(b) === 'Quay lại')?.click();
        await cho(() => !document.body.contains(d) || !vis(d), 5000, 'Không đóng được khung Xếp lịch.');
        await ngu(300);
      };
      const moO = async () => {
        if (khungXep()) throw Error('Khung Xếp lịch đang mở sẵn — máy không làm.');
        const q = (await cho(oLich, 8000, `Không thấy ô "${ca} ${caGio}" cột "${cot}" ở Lịch làm việc ${cs}.`)).querySelector('.quick-add');
        if (!q) throw Error('Ô lịch không có nút + (HRM đổi giao diện?).');
        q.click();
        const d = await cho(khungXep, 8000, 'Bấm + nhưng HRM không mở khung Xếp lịch.');
        const g = (x) => String(x).replace(/\s+/g, '').toLowerCase();
        const dmy = `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}/${ngay.slice(0, 4)}`;
        if (!g(tieuDe(d)).includes(g(`${ca}[${caGio}]`)) || !txt(d.querySelector('.modal-header')).includes(dmy)) { const x = txt(d.querySelector('.modal-header')); await dongO(d); throw Error(`Khung Xếp lịch mở sai ca / ngày ("${x}", cần ${ca} ${dmy}).`); }
        await cho(() => d.querySelectorAll('.employee-pick-row').length, 8000, 'Khung Xếp lịch không có danh sách nhân viên.');
        await ngu(500);
        return d;
      };
      const hang = (d) => [...d.querySelectorAll('.employee-pick-row')], hop = (r) => r.querySelector('input.form-check-input');
      const tich = (r) => !!hop(r)?.checked, soTich = (d) => hang(d).filter(tich).length;
      const nguoi = (d) => hang(d).filter((r) => khopMa(txt(r.querySelector('.employee-pick-row-meta')), ma));
      let d = await moO();
      const ds = nguoi(d);
      if (ds.length > 1) { await dongO(d); throw Error(`Có ${ds.length} nhân viên khớp mã ${ma} trong khung Xếp lịch — máy không đoán.`); }
      if (!ds.length) { await dongO(d); if (!them) return { khong_co: true }; throw Error(`Không thấy mã ${ma} trong khung Xếp lịch của ${cs} — HRM chưa có người này ở chi nhánh?`); }
      const r0 = ds[0];
      if (args.thu) { const x = { thu: true, co: tich(r0), khoa: r0.classList.contains('is-disabled'), tich: soTich(d), hang: hang(d).length }; await dongO(d); return x; }
      if (tich(r0) === !!them) { await dongO(d); return them ? { da_co: true } : { khong_co: true }; }
      if (r0.classList.contains('is-disabled') || hop(r0)?.disabled) { await dongO(d); throw Error(them ? `HRM khoá hàng mã ${ma} ở ca này — không thêm được.` : `Mã ${ma} đã chấm công ca này trên HRM — không gỡ được.`); }
      const n0 = soTich(d);
      hop(r0).click(); await ngu(500);
      const n1 = soTich(d);
      if (tich(r0) !== !!them || n1 !== n0 + (them ? 1 : -1)) { await dongO(d); throw Error(`Số người tích không đúng (trước ${n0}, sau ${n1}) — không lưu.`); }
      const luu = [...d.querySelectorAll('.modal-footer button')].find((b) => vis(b) && !b.disabled && /^(Cập nhật|Thêm nhân viên vào ca)$/.test(txt(b)));
      if (!luu) { await dongO(d); throw Error('Không thấy nút Cập nhật / Thêm nhân viên vào ca — không lưu.'); }
      luu.click();
      await cho(() => !document.body.contains(d) || !vis(d), 10000, 'Bấm Cập nhật nhưng khung Xếp lịch không đóng — HRM có thể báo lỗi.');
      await yenMang();
      await locLai();   // nạp lại bảng từ HRM rồi mới mở lại ô kiểm
      // Mở lại ô kiểm: đúng người đã thêm / gỡ, số người tích như lúc lưu. Thử thật 16/12: vừa lưu xong, lần mở lại đầu HRM có lúc chưa
      // cập nhật ô (báo sai dù đã lưu đúng; mở lại sau đó thì đúng) → chờ ô đúng tới ~4 giây; chưa đúng thì đóng, nạp lại, mở thêm một lần rồi mới báo lỗi.
      const dung = (x) => !!x && x.ds.length === 1 && tich(x.ds[0]) === !!them && x.n === n1;
      let thay = null;
      for (let lan = 0; lan < 2 && !dung(thay); lan++) {
        if (lan) { await ngu(1000); await locLai(); }
        d = await moO();
        for (let i = 0; i < 8; i++) { thay = { ds: nguoi(d), n: soTich(d) }; if (dung(thay)) break; await ngu(500); }
        await dongO(d);
      }
      if (!dung(thay)) throw Error(`Mở lại ô thấy chưa đúng: ${thay.ds.length} dòng mã ${ma}${thay.ds.length === 1 ? (tich(thay.ds[0]) ? ' (đã tích)' : ' (chưa tích)') : ''}, ${thay.n} người tích, lúc lưu ${n1} — cần ${them ? 'có' : 'không còn'} mã ${ma}.`);
      return { ok: true };
    }

    if (lenh === 'gio') {
      const { cs, ngay, ma, ben, gio, cu, caHrm = '', ly, vao: vaoCa, ra: raCa, phat: phatCa } = args;
      if (!location.pathname.startsWith('/timesheet')) throw Error('Sai trang HRM (cần Bảng chấm công).');
      const hh = /^([01]\d|2[0-3]):[0-5]\d$/;
      if (ben === 'ca') {   // 0.6.0 bù cả ca: vào < ra (ca qua đêm web không đưa), phạt quên do anh chọn (true / false)
        if (!cs || !ma || !/^\d{4}-\d{2}-\d{2}$/.test(String(ngay ?? '')) || !hh.test(String(vaoCa ?? '')) || !hh.test(String(raCa ?? '')) || !(raCa > vaoCa) || typeof phatCa !== 'boolean' || !String(ly ?? '').trim()) throw Error('Việc bù cả ca thiếu số liệu — máy không làm.');
      } else if (!cs || !ma || !/^\d{4}-\d{2}-\d{2}$/.test(String(ngay ?? '')) || !['ra', 'vao'].includes(ben) || !hh.test(String(gio ?? '')) || !hh.test(String(cu ?? '')) || !String(ly ?? '').trim()) throw Error('Việc bù giờ thiếu số liệu — máy không làm.');
      const cot = thuCot(ngay), { dau, cuoi } = tuanNhan(ngay), dmy = `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}/${ngay.slice(0, 4)}`;
      const chuBen = ben === 'ra' ? 'ra' : 'vào', benCo = ben === 'ra' ? 'vao' : 'ra', chuCo = ben === 'ra' ? 'vào' : 'ra', noi = `mã ${ma} ngày ${dmy} ở ${cs}`;
      // Bấm nút: từ chối mọi nút "Xóa / Xoá" (KHÔNG BAO GIỜ bấm "Xóa công").
      const bam = (b) => { if (!b) throw Error('Không thấy nút cần bấm.'); if (/xóa|xoá/i.test(`${txt(b)} ${b.getAttribute('aria-label') || ''}`.normalize('NFC'))) throw Error('Máy suýt bấm nút Xóa — dừng, không đổi gì.'); b.click(); };
      const hopThoai = (re) => [...document.querySelectorAll('.modal.show')].find((m) => vis(m) && re.test(txt(m.querySelector('h5'))));
      const dongHop = async (m) => {   // đóng hộp, không lưu (hỏi "Thay đổi chưa được lưu" → "Đóng không lưu")
        if (!m || !document.body.contains(m) || !vis(m)) return;
        const x = [...m.querySelectorAll('button')].find((b) => vis(b) && ((b.getAttribute('aria-label') || txt(b)) === 'Đóng' || b.classList.contains('btn-close')));
        if (x) bam(x);
        await ngu(500);
        const kd = [...document.querySelectorAll('.modal.show button')].find((b) => vis(b) && txt(b) === 'Đóng không lưu');
        if (kd) { bam(kd); await ngu(500); }
        await cho(() => !document.body.contains(m) || !vis(m), 5000, '').catch(() => {});
      };
      const RE_SUA = /^(Sửa công|Thêm công|Chấm công|Bổ sung công) ngày/;   // bù giờ một bên: "Sửa công ngày …" (HRM thật 17/12); ô chưa có công (0.6.0): chưa thấy tên hộp
      const dongHet = async () => { await dongHop(hopThoai(RE_SUA)); await dongHop(hopThoai(/^Thông tin công$/)); };
      if (hopThoai(/^(Thông tin công|Sửa công ngày|Thêm công ngày|Chấm công ngày|Bổ sung công ngày|Thay đổi chưa được lưu)/)) throw Error('Hộp Thông tin công / Sửa công đang mở sẵn — máy không làm.');
      if ([...document.querySelectorAll('input')].some((i) => vis(i) && i.placeholder === 'Tìm nhân viên' && i.value)) throw Error('Ô Tìm nhân viên đang có chữ — máy không làm.');
      await chon('Chọn chi nhánh', cs);
      if (oChon('Chọn bộ phận', document)) await chon('Chọn bộ phận', 'Tất cả bộ phận');
      await chonTuan(ngay, dau, cuoi);
      await locLai();
      const oCs = oChon('Chọn chi nhánh', document);
      if (!oCs || giaTri(oCs) !== cs) throw Error(`Bảng chấm công không còn ở chi nhánh "${cs}".`);
      // Ô ngày của đúng MỘT hàng mã ma. Bảng nạp dần (28 hàng rồi 70… — đã xem 17/12): chờ số hàng đứng yên 1 giây, chưa thấy mã thì chờ thêm rồi mới báo.
      const bangCc = () => [...document.querySelectorAll('table')].find((t) => vis(t) && [...t.querySelectorAll('thead th')].some((th) => txt(th) === cot));
      const hangNv = () => [...(bangCc()?.querySelectorAll('tbody tr') || [])].filter((r) => r.querySelector('.employee-name-code'));
      const maHang = (r) => txt(r.querySelector('.employee-name-code .text-secondary') || [...r.querySelectorAll('.employee-name-code span')].at(-1));
      const timHang = () => hangNv().filter((r) => khopMa(maHang(r), ma));
      const oNgay = (h) => { const tr = [...(bangCc()?.querySelectorAll('thead tr') || [])].find((r) => [...r.children].some((c) => txt(c) === cot)); return tr ? h.children[[...tr.children].map(txt).indexOf(cot)] || null : null; };
      const docO = async () => {
        await cho(bangCc, 10000, `Đã chọn tuần ${dau} – ${cuoi} nhưng Bảng chấm công không hiện cột "${cot}".`);
        let n = -1, on = 0;
        for (let t = 0; t < 10000; t += 250) { const k = hangNv().length; if (k === n && k > 0) { if ((on += 250) >= 1000) break; } else { on = 0; n = k; } await ngu(250); }
        let hs = [];
        for (let t = 0; t < 6000; t += 500) { hs = timHang(); if (hs.length) break; await ngu(500); }
        if (hs.length !== 1) throw Error(hs.length ? `Bảng chấm công có ${hs.length} hàng mã ${ma} — máy không đoán.` : `Không thấy mã ${ma} ở Bảng chấm công ${cs} tuần ${dau} – ${cuoi} (${hangNv().length} hàng).`);
        const o = oNgay(hs[0]);
        if (!o) throw Error(`Không thấy ô cột "${cot}" ở hàng mã ${ma}.`);
        return o;
      };
      // Các khối giờ trong ô (một ô có thể có nhiều khối: "06:43 - 12:30 12:30 - 18:00"): phần tử trong cùng có chữ đọc được bằng oQuen.
      const khoi = (o) => {
        const m = new Map();
        for (const e of o.querySelectorAll('*')) { const k = oQuen(txt(e)); if (k && ![...e.children].some((c) => oQuen(txt(c)))) { const b = e.closest('.badge') || e; if (!m.has(b)) m.set(b, k); } }
        return [...m].map(([e, k]) => ({ e, k }));
      };
      const docTT = (m) => Object.fromEntries([...m.querySelectorAll('tr')].map((r) => [txt(r.querySelector('th')), txt(r.querySelector('td'))]).filter(([a]) => a && a !== 'Nhân viên'));
      const datGt = (e, v) => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, v);
        e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const dienGio = async (e, v) => {   // ô giờ HH:mm của HRM: mở bộ chọn giờ, đặt giá trị, Enter, rời ô
        e.focus(); e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); await ngu(300);
        datGt(e, v);
        e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })); await ngu(300);
        e.blur(); await ngu(400);
      };
      // ô "Phạt quên check-in / check-out" (công tắc form-switch, mặc định CHƯA tích): HRM thật 17/12 đặt tên ở id (không có name) — tìm theo id, name, rồi theo chữ nhãn
      const phatO = (f, x) => { const id = `addTimekeeping.is_fine_forgot_${x}`, chu = `Phạt quên check-${x === 'checkout' ? 'out' : 'in'}`;
        const nhan = [...f.querySelectorAll('label')].find((l) => txt(l) === chu);
        return f.querySelector(`input[type=checkbox][id="${id}"], input[type=checkbox][name="${id}"]`)
          || (nhan && (nhan.htmlFor ? [...f.querySelectorAll('input[type=checkbox]')].find((i) => i.id === nhan.htmlFor) : nhan.querySelector('input[type=checkbox]'))) || null; };
      const gioTT = (tt, vao) => Object.entries(tt).find(([a]) => (vao ? /^Giờ check-?in/i : /^Giờ check-?out/i).test(a))?.[1] || '';
      const luuHop = async (f, ten) => {   // Lưu lại → chờ hộp đóng; không đóng thì báo chữ lỗi HRM hiện trong hộp
        const luu = [...f.querySelectorAll('button')].find((b) => vis(b) && !b.disabled && txt(b) === 'Lưu lại');
        if (!luu) throw Error('Không thấy nút Lưu lại.');
        bam(luu);
        await cho(() => !document.body.contains(f) || !vis(f), 10000, '').catch(() => {
          const loi = [...f.querySelectorAll('.invalid-feedback, .text-danger, .error')].filter(vis).map(txt).filter(Boolean).join(' / ');
          throw Error(`Bấm Lưu lại nhưng hộp ${ten} không đóng${loi ? ` (HRM báo: ${loi})` : ''} — anh xem Bảng chấm công.`);
        });
      };
      if (ben === 'ca') {
        const coGio = (v) => /\d{1,2}:\d{2}/.test(v || '');
        let o = await docO(), thay = '';
        // bấm vào ô, chờ hộp Thông tin công; HRM mở hộp khác → đóng không lưu, báo đúng tên hộp (để anh / em biết HRM hiện gì)
        const moTT = async (e) => {
          bam(e);
          const r = await cho(() => {
            const m = hopThoai(/^Thông tin công$/), t = m && docTT(m);
            if (t && t['Chi nhánh'] && t['Ngày tính công']) return [m, t];
            const k = [...document.querySelectorAll('.modal.show')].find((x) => vis(x) && !/^Thông tin công$/.test(txt(x.querySelector('h5'))));
            return k ? [k, null] : null;
          }, 8000, `Bấm ô ngày nhưng HRM không mở hộp Thông tin công — ${noi} (ô đang hiện "${txt(o) || 'trống'}").`);
          if (!r[1]) { const ten = txt(r[0].querySelector('h5')) || 'không tên'; await dongHop(r[0]); throw Error(`Bấm ô ngày, HRM mở hộp "${ten}" (không phải Thông tin công) — ${noi}. Máy chưa biết hộp này, không sửa.`); }
          return r;
        };
        const ks = khoi(o);
        if (ks.some((x) => x.k.quen)) throw Error(`Ô ngày đang có khối quên chấm công ("${txt(o)}") — ${noi}. Bù cả ca chỉ làm ô chưa có công; máy không sửa.`);
        if (ks.length > 1) throw Error(`Ô ngày có ${ks.length} khối giờ ("${txt(o)}") — ${noi}. Máy không đoán.`);
        // chỗ bấm: khối giờ duy nhất (ô chưa có công có thể hiện giờ ca của lịch); không có thì chữ trong cùng của ô (ưu tiên chữ trùng ca HRM); không chữ thì cả ô.
        // Bấm nhầm khối khác thì hộp Thông tin công (chi nhánh / ngày / ca) chặn lại.
        const la = [...o.querySelectorAll('*')].filter((e) => vis(e) && txt(e) && ![...e.children].some((c) => txt(c)));
        const [hTT, tt] = await moTT(ks[0]?.e || la.find((e) => caKhop(txt(e), caHrm)) || la[0] || o);
        let tenNut = '', h5 = '';
        try {
          const gv = gioTT(tt, true), gr = gioTT(tt, false);
          const sai = [tt['Chi nhánh'] !== cs && `chi nhánh "${tt['Chi nhánh']}"`, tt['Ngày tính công'] !== dmy && `ngày "${tt['Ngày tính công']}"`,
            !caKhop(tt['Ca làm việc'], caHrm) && `ca "${tt['Ca làm việc'] || ''}" (cần ${caHrm})`].filter(Boolean);
          if (sai.length) throw Error(`Hộp Thông tin công không khớp việc: ${sai.join(', ')} — ${noi}. Máy không sửa.`);
          if (gv.startsWith(vaoCa) && gr.startsWith(raCa)) {   // lượt trước đã lưu rồi đứt trước khi báo web
            await dongHet();
            // chạy thử: KHÔNG đóng việc "có sẵn" (chưa biết hộp Thông tin công của ô chưa có công hiện gì — có thể là giờ lịch) — báo để anh / em xem (rà soát cuối 22/12)
            if (args.thu) return { thu: true, vi: `ô ${dmy} mã ${ma} hiện "${txt(o) || 'trống'}" › Thông tin công ${tt['Ca làm việc'] || ''}, trạng thái "${tt['Trạng thái'] || ''}", giờ vào "${gv}", ra "${gr}" — trùng giờ cần bù, máy chưa bấm gì, chưa đóng việc`.slice(0, 320) };
            return { da_co: true };
          }
          if (coGio(gv) || coGio(gr)) throw Error(`Ô ngày đã có công (vào "${gv}", ra "${gr}") — ${noi}. Bù cả ca chỉ làm ô chưa có công; máy không sửa.`);
          // nút mở hộp sửa: KHÔNG có "Chấm công" (có thể chấm công ngay, không mở hộp — rà soát cuối 22/12)
          const nutCo = [...hTT.querySelectorAll('button')].filter(vis).map(txt).filter(Boolean).join(', ') || 'không';
          const nuts = [...hTT.querySelectorAll('button')].filter((b) => vis(b) && /^(Sửa công|Thêm công|Bổ sung công)$/.test(txt(b)));
          if (nuts.length !== 1) throw Error(`Hộp Thông tin công ${nuts.length ? `có ${nuts.length} nút sửa / thêm công` : 'không có nút Sửa / Thêm công'} (nút đang có: ${nutCo}) — ${noi}. Máy không đoán.`);
          tenNut = txt(nuts[0]);
          // chạy thử chỉ bấm "Sửa công" (đã thấy trên HRM thật 17/12: mở hộp, chưa lưu gì); nút khác → dừng trước khi bấm, báo nút + Thông tin công
          if (args.thu && tenNut !== 'Sửa công') {
            await dongHet();
            return { thu: true, vi: `ô ${dmy} mã ${ma} hiện "${txt(o) || 'trống'}" › Thông tin công ${tt['Ca làm việc'] || ''}, trạng thái "${tt['Trạng thái'] || ''}" › nút "${tenNut}" (nút đang có: ${nutCo}) — chạy thử chưa bấm nút này`.slice(0, 320) };
          }
          bam(nuts[0]);
          const f = await cho(() => hopThoai(RE_SUA), 8000, `Bấm "${tenNut}" nhưng HRM không mở hộp sửa công (hộp đang mở: ${[...document.querySelectorAll('.modal.show')].filter(vis).map((m) => `"${txt(m.querySelector('h5'))}"`).join(', ') || 'không'}).`);
          h5 = txt(f.querySelector('h5'));
          if (!h5.includes(dmy)) throw Error(`Hộp "${h5}" không phải ngày ${dmy}.`);
          await cho(() => [...f.querySelectorAll('input[placeholder="HH:mm"]')].filter(vis).length === 2, 4000, `Hộp "${h5}" không có đủ hai ô giờ (HRM đổi giao diện?).`);
          const [oVao, oRa] = [...f.querySelectorAll('input[placeholder="HH:mm"]')].filter(vis);
          if (oVao.value || oRa.value) throw Error(`Hộp "${h5}" đã có giờ (vào "${oVao.value}", ra "${oRa.value}") — máy chỉ điền ô trống, không sửa.`);
          await dienGio(oVao, vaoCa);
          await dienGio(oRa, raCa);
          if (oVao.value !== vaoCa || oRa.value !== raCa) throw Error(`Điền ${vaoCa} – ${raCa} nhưng hai ô giờ hiện "${oVao.value}" – "${oRa.value}".`);
          const ta = [...f.querySelectorAll('textarea')].find(vis);
          if (!ta) throw Error(`Hộp "${h5}" không có ô lý do (HRM đổi giao diện?).`);
          datGt(ta, ly); await ngu(200);
          if (ta.value !== ly) throw Error('Chưa ghi được lý do sửa công.');
          const pv = phatO(f, 'checkin'), pr = phatO(f, 'checkout');
          if (!pv || !pr) throw Error(`Hộp "${h5}" không có ô tích "Phạt quên check-in / check-out" (HRM đổi giao diện?).`);
          for (const x of [pv, pr]) if (x.checked !== phatCa) { x.click(); await ngu(300); }
          if (pv.checked !== phatCa || pr.checked !== phatCa) throw Error(`Chưa ${phatCa ? 'tích' : 'bỏ tích'} được hai ô "Phạt quên check-in / check-out".`);
          if (args.thu) {
            const vi = `ô ${dmy} mã ${ma} hiện "${txt(o) || 'trống'}" › Thông tin công ${tt['Ca làm việc'] || ''}, trạng thái "${tt['Trạng thái'] || ''}" › nút "${tenNut}" › hộp "${h5}": đã điền ${vaoCa} – ${raCa}, ${phatCa ? 'tích phạt quên vào + ra' : 'không tích phạt'}`;
            await dongHet(); return { thu: true, vi: vi.slice(0, 320) };
          }
          await luuHop(f, `"${h5}"`);
        } catch (e) { await dongHet().catch(() => {}); throw e; }
        await dongHop(hopThoai(/^Thông tin công$/));
        await yenMang();
        // Nạp lại bảng, tìm khối "vào - ra" rồi mở Thông tin công kiểm giờ vào / ra thật (chữ trong ô có thể là giờ ca của lịch, không phải công).
        for (let lan = 0; lan < 2; lan++) {
          if (lan) await ngu(1000);
          await locLai();
          o = await docO();
          for (let i = 0; i < 8; i++) {
            const hs = timHang(), x = hs.length === 1 ? oNgay(hs[0]) : null;   // Vue vẽ lại ô: tìm lại mỗi lần
            if (x) o = x;
            const k = khoi(o).find((y) => y.k.quen === null && y.k.vao === vaoCa && y.k.ra === raCa);
            if (k) {
              const [h2, t2] = await moTT(k.e), gv2 = gioTT(t2, true), gr2 = gioTT(t2, false);
              await dongHop(h2);
              if (gv2.startsWith(vaoCa) && gr2.startsWith(raCa)) return { ok: true };
              thay = `Thông tin công: vào "${gv2}", ra "${gr2}"`; break;
            }
            thay = txt(o); await ngu(500);
          }
        }
        throw Error(`Đã bấm Lưu lại nhưng ô ${noi} chưa thấy công ${vaoCa} - ${raCa} (đang hiện "${thay || 'trống'}") — anh xem Bảng chấm công.`);
      }
      const xong = (k) => !!k && k.quen === null && k[ben] === gio && k[benCo] === cu;   // ô đã bù: "cu - gio"
      let o = await docO();
      const ks = khoi(o), quen = ks.filter((x) => x.k.quen === ben && x.k[benCo] === cu);
      if (!quen.length) {
        if (ks.some((x) => x.k.quen === null && x.k[ben] === gio)) return { da_co: true };   // lượt trước đã lưu rồi đứt trước khi báo web
        throw Error(`Không thấy ô quên chấm ${chuBen} có giờ ${chuCo} ${cu} — ${noi} (ô đang hiện "${txt(o) || 'trống'}"). Máy không sửa.`);
      }
      if (quen.length > 1) throw Error(`Ô ngày có ${quen.length} khối quên chấm ${chuBen} giờ ${chuCo} ${cu} — ${noi}. Máy không đoán.`);
      // Hộp Thông tin công: đúng chi nhánh, ngày, ca HRM, trạng thái quên đúng bên, giờ đang có (không đọc / không trả tên nhân viên).
      bam(quen[0].e);
      const [hTT, tt] = await cho(() => { const m = hopThoai(/^Thông tin công$/), t = m && docTT(m); return t && t['Chi nhánh'] && t['Ngày tính công'] && t['Trạng thái'] ? [m, t] : null; }, 8000, `Bấm ô quên chấm nhưng HRM không mở hộp Thông tin công — ${noi}.`);
      const gioCo = gioTT(tt, ben === 'ra');
      const sai = [tt['Chi nhánh'] !== cs && `chi nhánh "${tt['Chi nhánh']}"`, tt['Ngày tính công'] !== dmy && `ngày "${tt['Ngày tính công']}"`,
        !caKhop(tt['Ca làm việc'], caHrm) && `ca "${tt['Ca làm việc'] || ''}" (cần ${caHrm})`,
        !(ben === 'ra' ? /Quên\s*check-?out/i : /Quên\s*check-?in/i).test(tt['Trạng thái']) && `trạng thái "${tt['Trạng thái']}"`,
        !gioCo.startsWith(cu) && `giờ ${chuCo} "${gioCo}" (cần ${cu})`].filter(Boolean);
      if (sai.length) { await dongHop(hTT); throw Error(`Hộp Thông tin công không khớp việc: ${sai.join(', ')} — ${noi}. Máy không sửa.`); }
      // Sửa công: ô giờ đang có = cu, điền ô còn thiếu = gio, lý do, tích phạt quên đúng bên (giữ phạt 20.000đ), ô phạt kia không tích.
      bam([...hTT.querySelectorAll('button')].find((b) => vis(b) && txt(b) === 'Sửa công'));
      const f = await cho(() => hopThoai(/^Sửa công ngày/), 8000, 'Bấm Sửa công nhưng HRM không mở hộp Sửa công.');
      try {
        if (!txt(f.querySelector('h5')).includes(dmy)) throw Error(`Hộp "${txt(f.querySelector('h5'))}" không phải ngày ${dmy}.`);
        await cho(() => [...f.querySelectorAll('input[placeholder="HH:mm"]')].filter(vis).length === 2, 4000, 'Hộp Sửa công không có đủ hai ô giờ (HRM đổi giao diện?).');
        const [oVao, oRa] = [...f.querySelectorAll('input[placeholder="HH:mm"]')].filter(vis), oCo = ben === 'ra' ? oVao : oRa, oDien = ben === 'ra' ? oRa : oVao;
        if (oCo.value !== cu) throw Error(`Ô giờ ${chuCo} trong hộp Sửa công là "${oCo.value}", cần ${cu}.`);
        await dienGio(oDien, gio);
        if (oDien.value !== gio) throw Error(`Điền giờ ${chuBen} ${gio} nhưng ô hiện "${oDien.value}".`);
        if (oCo.value !== cu) throw Error(`Ô giờ ${chuCo} đổi thành "${oCo.value}" khi điền giờ ${chuBen}.`);
        const ta = [...f.querySelectorAll('textarea')].find(vis);
        if (!ta) throw Error('Hộp Sửa công không có ô lý do (HRM đổi giao diện?).');
        datGt(ta, ly); await ngu(200);
        if (ta.value !== ly) throw Error('Chưa ghi được lý do sửa công.');
        const phat = (x) => phatO(f, x);
        const can = phat(ben === 'ra' ? 'checkout' : 'checkin'), kia = phat(ben === 'ra' ? 'checkin' : 'checkout');
        if (!can || !kia) throw Error('Không thấy ô tích "Phạt quên check-in / check-out" (HRM đổi giao diện?).');
        if (!can.checked) { can.click(); await ngu(300); }
        if (kia.checked) { kia.click(); await ngu(300); }
        if (!can.checked || kia.checked) throw Error(`Chưa tích được đúng ô "Phạt quên check-${ben === 'ra' ? 'out' : 'in'}".`);
        if (args.thu) { const x = { thu: true, o: txt(o), ca: tt['Ca làm việc'], trangThai: tt['Trạng thái'], vao: oVao.value, ra: oRa.value, phat: can.id || can.name, ly: ta.value }; await dongHet(); return x; }
        await luuHop(f, 'Sửa công');
      } catch (e) { await dongHet().catch(() => {}); throw e; }
      await dongHop(hopThoai(/^Thông tin công$/));
      await yenMang();
      // Nạp lại bảng rồi kiểm ô = "cu - gio". Vừa lưu xong HRM có lúc chưa cập nhật ngay (như Lịch làm việc 16/12): chờ ~4 giây, chưa thấy thì nạp lại một lần.
      let thay = '';
      for (let lan = 0; lan < 2; lan++) {
        if (lan) await ngu(1000);
        await locLai();
        o = await docO();
        for (let i = 0; i < 8; i++) {
          const hs = timHang(), x = hs.length === 1 ? oNgay(hs[0]) : null;   // Vue vẽ lại ô: tìm lại mỗi lần
          if (x) o = x;
          if (khoi(o).some((k) => xong(k.k))) return { ok: true };
          thay = txt(o); await ngu(500);
        }
      }
      throw Error(`Đã bấm Lưu lại nhưng ô ${noi} chưa thấy "${ben === 'ra' ? `${cu} - ${gio}` : `${gio} - ${cu}`}" (đang hiện "${thay || 'trống'}") — anh xem Bảng chấm công.`);
    }

    if (lenh === 'nhanvien') {
      if (location.pathname !== '/employee') throw Error('Sai trang HRM (cần Danh sách nhân viên).');
      if ([...document.querySelectorAll('input')].some((i) => vis(i) && i.placeholder === 'Tìm nhân viên' && i.value)) throw Error('Ô Tìm nhân viên đang có chữ — máy không đọc danh sách thiếu.');
      const ds = [];
      await moiTrang(async (r) => {
        ds.push(...(await docTrang(r, (r, i) => { const ma = txt(oCua(r, i, 'code')), o = oCua(r, i, 'name'); return ma && o ? { ma, email: txt(o.querySelector('.text-secondary')), ten: txt(o.querySelector('.d-block')) } : null; })).values());
        return null;
      });
      const tong = Number((/Tổng\s+(\d+)/.exec(txt(document.querySelector('.paging-total'))) || [])[1]);
      if (!ds.length || ds.length !== tong) throw Error(`Mới đọc được ${ds.length}/${tong || '?'} dòng Danh sách nhân viên HRM — máy không lập phiếu.`);
      return { nv: chonNhanVien(ds, args.ma || []) };
    }

    if (['timphieu', 'phieu', 'xoaphieu'].includes(lenh) && !/^\/salary\/(plus|minus)$/.test(location.pathname)) throw Error('Sai trang HRM (cần Phiếu cộng / trừ tiền).');
    if (lenh === 'timphieu') {
      const { cs, ky = [], ma = [] } = args, co = Object.fromEntries(ma.map((m) => [m, 0]));
      await locPhieu(cs);
      for (const k of ky) {
        await chon('Chọn kỳ lương', k);
        await locLai();
        await moiTrang(async (r) => { for (const v of (await docTrang(r, (r, i) => { dungCs(r, i, cs); return maGhiChu(txt(oCua(r, i, 'note'))); })).values()) if (Object.hasOwn(co, v)) co[v]++; return null; });
      }
      return { co };
    }
    if (lenh === 'phieu') {
      const { trang, cs, loaiPhieu, base64, ten, n } = args, nhanThem = `Thêm phiếu ${trang === 'plus' ? 'cộng' : 'trừ'} tiền`;
      if (location.pathname !== `/salary/${trang}`) throw Error('Sai trang phiếu HRM.');
      if (document.querySelector('.modal.import-wizard-dialog.show')) throw Error('Khung Thêm từ Excel đang mở sẵn — máy không làm.');
      await locPhieu(cs);   // khung Thêm từ Excel lấy chi nhánh theo ô lọc của trang
      (await cho(() => [...document.querySelectorAll('.custom-dropdown-button button.dropdown-toggle')].find((b) => vis(b) && /Thêm mới/.test(txt(b))), 10000, 'Không thấy nút Thêm mới.')).click();
      await ngu(400);
      (await cho(() => [...document.querySelectorAll('.dropdown-menu.show button.dropdown-item')].find((b) => txt(b) === 'Thêm từ Excel'), 4000, 'Không thấy mục Thêm từ Excel.')).click();
      const d = await cho(() => document.querySelector('.modal.import-wizard-dialog.show'), 8000, 'Không mở được khung Thêm từ Excel.');
      const chuNut = () => [...d.querySelectorAll('button')].filter(vis).map(txt);
      try {
        await ngu(500);
        await chon('Chọn danh sách chi nhánh', cs, d);
        await chon('Chọn loại phiếu', loaiPhieu, d);   // HRM mặc định "Phiếu thưởng" / "Phiếu phạt" → đổi sang loại "… khác"
        const inp = d.querySelector('input[type=file]');
        if (!inp) throw Error('Khung Thêm từ Excel không có ô chọn file (HRM đổi giao diện?).');
        const dt = new DataTransfer();
        dt.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], ten, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
        await ngu(800);
        (await cho(() => [...d.querySelectorAll('button')].find((b) => vis(b) && !b.disabled && txt(b) === 'Tiếp tục'), 5000, 'Không bấm được Tiếp tục (HRM chưa nhận file?).')).click();
        const dem = () => chuNut().filter((x) => /\(\d+\)$/.test(x)).join(', ') || 'chưa kiểm xong';
        const lyDo = async () => {   // bấm nút "Lỗi (k)" xem cột lý do (không lấy tên / email nhân viên)
          [...d.querySelectorAll('button')].find((x) => vis(x) && /^(Lỗi|Không hợp lệ)\s*\((\d+)\)$/.test(txt(x)) && !/\(0\)$/.test(txt(x)))?.click(); await ngu(600);
          return [...new Set([...d.querySelectorAll('table tbody tr')].filter(vis).map((tr) => txt(tr.lastElementChild)).filter(Boolean))].slice(0, 3).join(' / ');
        };
        await cho(() => hopLeDu(chuNut(), n), 12000, '').catch(async () => { throw Error(`HRM không báo hợp lệ đủ ${n} dòng (${dem()}${(await lyDo()).replace(/^(.)/, ': $1')}) — không lập.`); });
        await ngu(1000);
        if (!hopLeDu(chuNut(), n)) throw Error(`HRM đổi kết quả kiểm (${dem()}) — không lập.`);
        const b = [...d.querySelectorAll('button')].find((x) => vis(x) && !x.disabled && txt(x) === nhanThem);
        if (!b) throw Error(`Không thấy nút "${nhanThem}" (thấy: ${chuNut().join(' · ')}) — không lập.`);
        if (args.thu) { const x = { thu: true, hopLe: dem(), nut: txt(b) }; await dongExcel(d); return x; }
        b.click();
      } catch (e) { await dongExcel(d); throw e; }
      await cho(() => !document.querySelector('.modal.import-wizard-dialog.show'), 15000, `Đã bấm "${nhanThem}" nhưng khung chưa đóng — HRM có thể báo lỗi; anh xem trang phiếu.`);
      await yenMang();
      return { ok: true };
    }
    if (lenh === 'xoaphieu') {
      const { cs, ky, maSo } = args;
      if (!/^M\d+$/.test(String(maSo ?? ''))) throw Error('Mã sổ không hợp lệ.');
      await locPhieu(cs);
      await chon('Chọn kỳ lương', ky);
      await locLai();
      let xoa = 0;
      for (let lan = 0; lan < 6; lan++) {
        const f = await moiTrang(async (r) => { const i = [...(await docTrang(r, (r, i) => { dungCs(r, i, cs); return maGhiChu(txt(oCua(r, i, 'note'))) === maSo || null; })).keys()][0]; return i == null ? null : { r, i }; });
        if (!f) return { xoa };
        await hienDong(f.r, f.i);
        if (maGhiChu(txt(oCua(f.r, f.i, 'note'))) !== maSo) throw Error('Dòng phiếu đổi chỗ trong lúc xoá — máy dừng.');
        const b = f.r.querySelector(`.ag-body-viewport .ag-row[row-index="${f.i}"] button[title="Xoá"], .ag-body-viewport .ag-row[row-index="${f.i}"] button[title="Xóa"]`);
        if (!b) throw Error(`Không thấy nút Xoá ở dòng phiếu ${maSo}.`);
        b.click();
        (await cho(() => [...document.querySelectorAll('.modal.show, .modal-dialog, [role=dialog], .swal2-popup')].filter((x) => vis(x) && /xoá|xóa/i.test(txt(x)))
          .map((x) => [...x.querySelectorAll('button')].find((y) => vis(y) && txt(y) === 'Đồng ý')).find(Boolean), 6000, 'Bấm Xoá nhưng HRM không hỏi Đồng ý.')).click();
        xoa++;
        await ngu(1000); await yen();
      }
      throw Error(`Phiếu ${maSo} vẫn còn trên HRM sau ${xoa} lần xoá.`);
    }
    throw Error('Lệnh HRM không hỗ trợ.');
  } catch (e) { return { pageError: String(e.message || e) }; }
}
