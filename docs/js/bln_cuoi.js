// Bảng lương theo ngày — thẻ "Cuối tháng" (anh Tiến 10/12/2026: bỏ trang Đối soát lương HRM cũ, chuyển sang đây; 18/12 chốt lại thành 4 bước — cuoiHtml):
// bước 6 Khoản ngoài ca (tích "Đẩy lên HRM" = máy lập phiếu) · bước 7 Kiểm tra lần cuối · bước 8 Chốt tháng / Mở lại (chỉ Chủ — app_luong_khoa / app_luong_mo,
// tệp 302) · bước 9 anh tự Gửi phiếu lương; file phiếu nhập HRM (chỉ phiếu đã tích "đồng ý lập") còn làm đường dự phòng, gập lại.
// Khoá "Bù vào web" giống trang cũ (bang_cong_hrm_ca_tinh.js): lc:<mã nv>:<yyyymmdd>:<cơ sở×100 + ca×10 + 5>.
import { CA_SO, CS_SO } from './bang_cong_hrm_ca_tinh.js?v=2026.12.19.3';
import { dyK } from './bang_cong_hrm_tinh.js?v=2026.12.19.3';
import { chipKhoan, ngayCuoi, oChu, oKhoan } from './bln_cuoi_tinh.js?v=2026.12.19.3';
import { html } from './ui.js?v=2026.12.19.3';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
export const sach = (X, f) => { const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(f.rows); ws['!cols'] = [12, 30, 24, 14, 12, 16, 16, 14, 12, 60].map((wch) => ({ wch })); X.utils.book_append_sheet(wb, ws, f.sheet); return wb; };
export const taiVe = (blob, ten) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

// Gắn khoá Bù cho mọi dòng "HRM có công, web không ghi đi làm" của tháng (r.buK) và dấu "đã bù" cho dòng web đã bù (r.daBu).
export function ganBu(B, buDs = []) {
  const dung = new Set(buDs.map((b) => String(b.k)));
  const gk = (k) => { const m = /^lc:(\d+):(\d{4})(\d\d)(\d\d):\d+$/.exec(k); return m ? { e: Number(m[1]), d: `${m[2]}-${m[3]}-${m[4]}` } : null; };
  for (const n of Object.values(B?.ngay || {})) for (const r of n.rows) {
    if (r.kieu === 'hrm' && r.bu && r.e && r.hrm?.vao && r.hrm?.ra) {
      let so = (CS_SO[r.cs] || 9) * 100 + (CA_SO[r.ca] || 0) * 10 + 5, k = `lc:${r.e}:${r.d.replace(/-/g, '')}:${so}`;
      while (dung.has(k)) { so += 1000; k = `lc:${r.e}:${r.d.replace(/-/g, '')}:${so}`; }
      dung.add(k); r.buK = k; }
    if (r.kieu === 'lam') { const b = buDs.find((x) => { const g = gk(String(x.k)); return g && g.e === r.e && g.d === r.d && (x.cs || r.cs) === r.cs && (x.ca || r.ca) === r.ca; }); if (b) r.daBu = String(b.k); } }
}

// Phiếu web đã tích "đồng ý lập" trong tháng, chia theo HRM đã có / còn thiếu (kiểm tra sau khi tải lại file).
export const phieuTich = (P, T, xong) => { const a = P.hrm.flatMap((p) => p.items.filter((i) => !i.tm && xong.has(dyK(i.k))).map((i) => ({ ...i, code: p.code, name: p.name, s: T?.get(i.k) })));
  return { tat: a, co: a.filter((i) => i.s?.trang === 'co'), thieu: a.filter((i) => i.s?.trang !== 'co') }; };

// ---- đường dự phòng (khung ① cũ, nay gập trong thẻ Cuối tháng): file phiếu nhập HRM gồm phiếu đã tích "đồng ý lập". F = fileHrm(...) đã bỏ mọi phiếu
//      máy đang lập / đã lập / lỗi (boFile — R10 mở rộng, phần việc 12). o = { B, F, L, ngayDo: [ngày còn dòng đỏ], tich, nMau }
function xuatHtml(o) {
  const { B, F, L, tich } = o, red = B?.tong.dong || 0;
  const khoa = !L ? 'Chưa có file Báo cáo lương HRM của tháng.' : '';   // 11/12 anh Tiến: còn dòng đỏ vẫn tải được file phiếu ("tải file hrm để thêm phiếu trước, k cần đủ") — chỉ nhắc vàng
  const tong = F ? F.files.reduce((a, f) => a + f.so, 0) : 0;
  return html`<div class="bln-cu" id="bln-xuat"><div class="bln-chu" style="margin-bottom:6px">Chỉ dùng khi máy không lập được phiếu: tải file phiếu đã tích rồi nhập vào HRM bằng tay. Phiếu máy đang lập / đã lập / lỗi không vào file (tránh lập hai lần).</div>
    ${khoa ? html`<div class="alert error" id="bln-x-khoa">${khoa}</div>` : red ? html`<div class="alert warn" id="bln-x-nhac">Còn ${red} dòng đỏ chưa Duyệt / Chốt (ngày ${(o.ngayDo || []).map((d) => Number(d.slice(8))).join(', ')}) — vẫn tải được file phiếu đã tích, nhớ xử lý dòng đỏ sau.</div>` : ''}
    ${!F ? '' : tong ? html`<div class="bln-row" style="justify-content:space-between;align-items:center"><div><strong id="bln-x-so">${tong} phiếu đã tích · ${F.files.length} file</strong>
        <div class="bln-chu" id="bln-x-fs">${F.files.map((f, i) => html`${i ? ' · ' : ''}<span class="bln-xf" data-loai="${f.loai}" data-cs="${f.cs}">${f.loai === 'cong' ? 'cộng' : 'trừ'} ${f.cs} ${f.so}</span>`)}</div></div>
        <button type="button" class="btn sm" id="bln-x-zip" ${khoa ? 'disabled' : ''}>Tải tất cả</button></div>
      <div class="bln-row" style="margin-top:6px"><label class="btn sm secondary" style="cursor:pointer">Danh sách nhân viên HRM (để điền email)${o.nMau ? ` — đã chọn ${o.nMau} file` : ''}<input type="file" id="bln-x-mau" accept=".xlsx,.xls" multiple hidden></label><span class="bln-chu">tải về một file .zip, trong đó mỗi chi nhánh một file phiếu cộng, một file phiếu trừ</span></div>`
      : html`<div class="alert warn" id="bln-x-het">Chưa có phiếu nào để đưa vào file${F.bo.chuaTich ? ' — anh tích ô "đồng ý lập" ở các dòng vàng trước' : ''}.</div>`}
    ${F && (F.bo.chuaTich || F.bo.daCo || F.bo.may) ? html`<div class="bln-chu" id="bln-x-bo">Không đưa vào file: ${[F.bo.chuaTich ? `${F.bo.chuaTich} phiếu chưa tích "đồng ý lập"` : '', F.bo.daCo ? `${F.bo.daCo} phiếu HRM đã có` : '', F.bo.may ? `${F.bo.may} phiếu do máy lập trên HRM` : ''].filter(Boolean).join(' · ')}.</div>` : ''}
    ${F?.thieu.length ? html`<div class="bln-chu vang" id="bln-x-thieu">${F.thieu.length} phiếu đã tích nhưng web chưa tính được tiền — anh tự lập trên HRM (xem chữ vàng ở dòng đó).</div>` : ''}
    ${tich?.tat.length ? html`<div class="${tich.thieu.length ? 'bln-chu' : 'grn'}" id="bln-x-kt">Kiểm tra sau khi tải lại file HRM: HRM đã có <strong>${tich.co.length}/${tich.tat.length}</strong> phiếu đã tích${tich.thieu.length ? ` · còn thiếu ${tich.thieu.length}` : ' — đủ cả'}.</div>` : ''}</div>`;
}

// ---- thẻ Cuối tháng 4 bước (anh Tiến chốt 18/12/2026, bản thiết kế mục 5 bước 6 – 9 và mục 7; phần việc 12): đầu thẻ "Cuối tháng còn N việc" + dòng Hằng ngày
//      (kèm Mở ngày) + dải 4 ô bước 6 · 7 · 8 · 9, rồi 4 khung bước; khung "Xuất file phiếu nhập HRM" cũ gập lại làm đường dự phòng. Phép tính ở bln_cuoi_tinh.js.
const TEN_B = { 6: 'Khoản ngoài ca', 7: 'Kiểm tra lần cuối', 8: 'Chốt tháng', 9: 'Gửi phiếu lương' };
const CS_KH = ['LHP', 'ĐK', 'HS', 'LL', 'LLB'];
const MAU_CHU = { xanh: 'grn', tim: 'blc-tim', do: 'red', xam: 'mo' };
const dmK = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
// khung thêm / sửa khoản ngay dưới bảng khoản. f = { id (null = thêm), nvChu, cs, d, cong, tien, ly_do, day, loi }
function formHtml(o) {
  const f = o.form, sua = f.id != null, cs = [...new Set([...CS_KH, ...(f.cs ? [f.cs] : [])])];
  return html`<form class="blc-f" id="blc-f" autocomplete="off" novalidate><strong class="blc-fh">${sua ? 'Sửa khoản' : 'Thêm khoản'}</strong>
    <label class="field blc-fnv"><span>Nhân viên</span><input class="input sm" id="blc-nv" list="blc-nv-ds" placeholder="Gõ tên hoặc mã" value="${f.nvChu || ''}" ${sua ? 'disabled' : ''}></label>
    <datalist id="blc-nv-ds">${(o.nguoi || []).map((p) => html`<option value="${p.code} – ${p.name}"></option>`)}</datalist>
    <label class="field"><span>Quán</span><select class="input sm" id="blc-cs"><option value="">— chọn —</option>${cs.map((c) => html`<option value="${c}" ${f.cs === c ? 'selected' : ''}>${c}</option>`)}</select></label>
    <label class="field"><span>Ngày</span><input class="input sm" type="date" id="blc-ngay" value="${f.d || ''}" min="${o.month}-01" max="${ngayCuoi(o.month)}"></label>
    <label class="field"><span>Cộng / Trừ</span><select class="input sm" id="blc-cong"><option value="1" ${f.cong ? 'selected' : ''}>Cộng</option><option value="0" ${f.cong ? '' : 'selected'}>Trừ</option></select></label>
    <label class="field"><span>Số tiền (đồng)</span><input class="input sm" id="blc-tien" inputmode="numeric" value="${f.tien ? vnd(f.tien) : ''}"></label>
    <label class="field blc-fnd"><span>Nội dung ghi vào phiếu trên HRM</span><input class="input sm" id="blc-nd" maxlength="200" value="${f.ly_do || ''}"></label>
    <label class="blc-fday"><input type="checkbox" class="check" id="blc-day" ${f.day ? 'checked' : ''}> Đẩy lên HRM luôn</label>
    <div class="red blc-floi" id="blc-f-loi">${f.loi || ''}</div>
    <div class="blc-fnut"><button type="button" class="btn sm secondary" id="blc-huy">Huỷ</button><button type="submit" class="btn sm" id="blc-luu">${sua ? 'Lưu' : 'Thêm'}</button></div></form>`;
}
// o = { b7 = buoc7(...), bc = buocCuoi(...), khoan (app_bc_hrm_khoan), ng: Map e → { code, name }, nguoi: [{ e, code, name }] (ô tìm nhân viên), form (khung đang mở | null),
//       sua (thêm / sửa / tích khoản được: tháng chưa chốt), khoaThang, moNgay (ngày của link Mở ngày), kiemKq, fileLuc, ml, month, nayThang, kt (khoá tháng), chu, luc,
//       pt (bảng Phiếu sẽ tải) + các trường của xuatHtml }
export function cuoiHtml(o) {
  const { b7, bc, ml, month, kt, chu, sua } = o, daChot = !!(kt?.qua_han && !kt?.mo), khop = !!b7?.khopHet, con = bc?.con || 0;
  const KT = new Map((o.khoan || []).map((k) => [String(k.id), k])), NG = o.ng || new Map();
  const viDong = (t) => { const m = / · Mở ngày (\d\d)\/(\d\d)$/.exec(t); if (!m) return html`<div>${t}</div>`;   // "· Mở ngày DD/MM" thành link sang ngày đó
    return html`<div>${t.slice(0, m.index)} · <a href="#" data-den="${month.slice(0, 4)}-${m[2]}-${m[1]}">Mở ngày ${m[1]}/${m[2]}</a></div>`; };
  const dau = html`<div class="blc-dau"><strong id="blc-con">${o.khoaThang ? `Tháng ${ml} đã Chốt tháng` : con ? `Cuối tháng còn ${con} việc` : `Cuối tháng ${ml}: không còn việc`}</strong>
    <div id="blc-hn" class="${String(bc?.dong || '').startsWith('✓') ? 'grn' : 'bln-chu'}">${bc?.dong || ''}${o.moNgay && !o.khoaThang ? html` · <a href="#" data-den="${o.moNgay}">Mở ngày ${dmK(o.moNgay)}</a>` : ''}</div></div>`;
  const dai = html`<div class="blc-dai" id="blc-dai">${(bc?.buoc || []).map((b) => html`<div class="blc-o" data-buoc="${b.so}" data-mau="${b.mau}"><span class="blc-bs">Bước ${b.so}</span><strong>${TEN_B[b.so]}</strong><span class="blc-bc">${b.chu}</span></div>`)}</div>`;
  // ---- bước 6: khoản ngoài ca
  const ds = b7?.kh || [];
  const dongKh = (k) => { const x = oKhoan(k), kk = KT.get(String(k.id)) || {}, p = NG.get(Number(k.e)) || {};
    return html`<tr data-kh="${k.id}" class="${x.mau === 'do' ? 'l' : ''}">
      <td class="t">${x.khongO ? html`<span class="mo">—</span>` : html`<input type="checkbox" class="check" data-day="${k.id}" ${x.tich ? 'checked' : ''} ${x.khoa || !sua ? 'disabled' : ''} aria-label="Đẩy lên HRM" title="${x.khoa ? 'Đã có trên HRM — không bỏ tích được' : 'Tích: máy lập phiếu trên HRM ở lượt máy kế tiếp'}">`}</td>
      <td class="t" data-cot="nv">${p.code ?? ''} – ${p.name ?? ''}</td><td class="t">${k.cs}</td><td class="t" data-cot="ngay">${dmK(k.d)}</td><td class="t">${kk.ly_do || ''}</td>
      <td>${k.cong ? '+' : '−'}${vnd(k.tien)}</td>
      <td class="t blc-tren"><span class="${MAU_CHU[x.mau] || ''}">${x.chu}</span>${x.lai && sua ? html` <button type="button" class="bln-nut ch" data-blclai="${k.id}">Thử lại</button>` : ''}</td>
      <td class="t">${sua && !x.tren ? html`<button type="button" class="bln-nut ht" data-blcsua="${k.id}">Sửa</button>` : ''}${sua ? html`<button type="button" class="bln-nut" data-blcxoa="${k.id}">Xoá</button>` : ''}</td></tr>`; };
  const b6 = html`<section class="blc-k" id="blc-b6"><div class="blc-kd"><strong>Bước 6 · Khoản ngoài ca</strong><span class="blc-chip" id="blc-chip">${chipKhoan(ds)}</span></div>
    <div class="bln-chu">Hoa hồng, thưởng, phạt thiếu hàng kiểm kê, trừ âm tiền… Tích <strong>Đẩy lên HRM</strong> thì máy lập phiếu cộng / trừ trên HRM ở lượt máy kế tiếp (15 phút một lần), không phải tải file; chưa tích thì khoản chỉ nằm trên web. Khoản đã lên HRM không sửa được — muốn bỏ thì anh tự xoá phiếu trên HRM rồi bấm Xoá ở đây (máy không xoá phiếu trên HRM).</div>
    <div class="bln-cuon"><table class="bln-t blc-t6" id="blc-t6"><tr><th class="t">Đẩy lên HRM</th><th class="t">Nhân viên</th><th class="t">Quán</th><th class="t">Ngày</th><th class="t">Nội dung</th><th>Số tiền</th><th class="t">Trên HRM</th><th class="t"></th></tr>
      ${ds.length ? ds.map(dongKh) : html`<tr><td class="bln-giua" colspan="8" id="blc-trong">Tháng ${ml} chưa có khoản ngoài ca nào.</td></tr>`}</table></div>
    ${o.form ? formHtml(o) : sua ? html`<div style="margin-top:8px"><button type="button" class="btn sm" id="blc-them">+ Thêm khoản</button></div>` : ''}</section>`;
  // ---- bước 7: kiểm tra lần cuối — ô khớp xanh, ô lệch hai dòng đỏ web / HRM, Lela Box chỉ xem giờ HRM
  const o4 = (x, loai) => { if (!x) return html`<span class="mo">—</span>`; const a = oChu(x, loai);
    return x.web == null || a[0] === '—' ? html`<span class="mo">${a[0]}</span>` : a.length === 2 ? html`<div class="red">${a[0]}</div><div class="red">${a[1]}</div>` : html`<span class="grn">${a[0]}</span>`; };
  const O4 = ['gio', 'cong', 'tru', 'phat'];
  const q7 = (q) => html`<tr data-cs="${q.cs}" class="${q.xem ? 'blc-xem' : q.ok ? '' : 'l'}"><td class="t"><strong>${q.cs}</strong>${q.xem ? html`<div class="bln-chu">chỉ xem, không so</div>` : ''}</td><td>${q.nguoi}</td>
    ${O4.map((k) => html`<td data-o="${k}">${o4(q[k], k)}</td>`)}<td class="t" data-o="vi">${q.xem ? '' : q.vi.length ? q.vi.map(viDong) : html`<span class="grn">✓ khớp</span>`}</td></tr>`;
  const c7 = b7?.cong ? html`<tr data-cs="Cộng" class="tg"><td class="t">Cộng (không tính Lela Box)</td><td>${b7.cong.nguoi}</td>${O4.map((k) => html`<td data-o="${k}">${o4(b7.cong[k], k)}</td>`)}<td class="t" data-o="vi">${b7.cong.ok ? html`<span class="grn">✓ khớp hết</span>` : ''}</td></tr>` : '';
  const b7h = html`<section class="blc-k" id="blc-b7"><div class="blc-kd"><strong>Bước 7 · Kiểm tra lần cuối</strong><button type="button" class="btn sm secondary" id="blc-kiem">Kiểm tra</button><span class="bln-chu" id="blc-kiem-kq">${o.kiemKq || ''}</span></div>
    <div class="bln-chu">Từng quán so 4 thứ: giờ chấm công · phiếu cộng · phiếu trừ · phiếu phạt (không so tiền lương từng đồng). Web = các ngày đã chốt + khoản ngoài ca · HRM = file HRM mới nhất${o.fileLuc ? ` (lấy lúc ${o.fileLuc})` : ''}.</div>
    ${b7 ? html`<div class="bln-cuon"><table class="bln-t blc-t7" id="blc-t7"><tr><th class="t">Quán</th><th>Người</th><th>Giờ chấm công</th><th>Phiếu cộng</th><th>Phiếu trừ</th><th>Phiếu phạt</th><th class="t">Vì sao</th></tr>${b7.quan.map(q7)}${c7}</table></div>`
      : html`<div class="alert warn" id="blc-b7-chua">Chưa có số để so (chưa có bảng ca của tháng).</div>`}
    <div class="bln-chu" style="margin-top:6px">Lương theo giờ, phạt đi muộn / về sớm, phụ cấp ca, tiền ăn thông ca cùng cơ sở: HRM tự tính — không so.</div></section>`;
  // ---- bước 8: Chốt tháng (chỉ Chủ) — nút sáng khi bước 7 khớp hết; còn chênh thì mờ nhưng vẫn bấm được (hỏi lại, liệt kê chỗ còn chênh)
  const b8 = html`<section class="blc-k" id="blc-b8"><div class="blc-kd"><strong>Bước 8 · Chốt tháng ${ml}</strong></div>
    ${daChot ? html`<div class="alert ok" id="bln-chot-da"><strong>Đã chốt.</strong> Không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt, khoản ngoài ca của tháng này.
        ${chu ? html`<div style="margin-top:6px"><button type="button" class="btn sm secondary" id="bln-chot-mo">Mở lại</button></div>` : html`<div class="bln-chu">Cần sửa thì nhờ Chủ mở lại.</div>`}</div>`
      : html`${kt?.mo ? html`<div class="alert warn" id="bln-chot-dangmo">Tháng này đã chốt, đang MỞ LẠI: ${kt.boi || ''} mở lúc ${o.luc ? o.luc(kt.luc) : kt.luc || ''}, lý do: ${kt.ly_do}. Sửa xong bấm Chốt tháng.</div>` : ''}
        ${month >= o.nayThang ? html`<div class="bln-chu" id="bln-chot-chua">Hết tháng ${ml} mới chốt được.</div>`
          : chu ? html`<div class="bln-row"><button type="button" class="btn sm${khop ? '' : ' blc-mo'}" id="blc-chot" aria-disabled="${khop ? 'false' : 'true'}">Chốt tháng</button><span class="bln-chu">${khop ? 'Bước 7 khớp hết.' : 'Bước 7 còn chênh — bấm vẫn chốt được, máy hỏi lại trước.'}</span></div>`
            : html`<div class="bln-chu" id="bln-chot-chu">Chỉ Chủ chốt tháng.</div>`}`}</section>`;
  const b9 = html`<section class="blc-k" id="blc-b9"><div class="blc-kd"><strong>Bước 9 · Gửi phiếu lương</strong></div><div class="bln-chu">Anh tự bấm Gửi phiếu lương trên HRM — máy không bao giờ bấm.</div></section>`;
  const xuat = html`<details class="blc-k" id="blc-xuat"><summary><strong>Xuất file phiếu nhập HRM (dự phòng)</strong> <span class="bln-chu">— chỉ khi máy không lập được</span></summary>${xuatHtml(o)}<div id="bln-ptk">${o.pt || ''}</div></details>`;
  return html`<div class="bln-box" id="blc">${dau}${dai}${b6}${b7h}<div class="blc-hai">${b8}${b9}</div>${xuat}</div>`;
}
export const CUOI_CSS = `
#bln .blc-dau{display:flex;flex-direction:column;gap:3px;margin-bottom:10px}#bln #blc-con{font-size:16px}
#bln .blc-dai{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}
#bln .blc-o{border:1px solid #e3dccf;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px;background:#f6f3ee;color:#5c5148;min-width:0}
#bln .blc-o .blc-bs{font-size:11.5px;font-weight:600;letter-spacing:.2px}#bln .blc-o .blc-bc{font-size:12.5px;overflow-wrap:anywhere}
#bln .blc-o[data-mau="tim"]{background:#f1ecfb;border-color:#b9a6e6;color:#4a2f8f}#bln .blc-o[data-mau="cam"]{background:#fff1e0;border-color:#f0b46a;color:#8a4b00}
#bln .blc-o[data-mau="xanh"]{background:#e6f4ea;border-color:#9fd0ae;color:#1e5b31}
#bln .blc-k{border:1px solid var(--line,#e6ded3);border-radius:10px;padding:10px 12px;margin-top:10px}
#bln .blc-kd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}#bln .blc-kd strong{font-size:15px}
#bln .blc-chip{display:inline-block;border-radius:999px;padding:2px 10px;background:#f4ede3;color:#5a4d43;font-size:12.5px;font-weight:600}
#bln table.blc-t6{min-width:860px}#bln table.blc-t7{min-width:900px}
#bln .blc-t6 td,#bln .blc-t7 td{white-space:normal;overflow-wrap:anywhere}
#bln .blc-tim{color:#5b3fa8;font-weight:600}
#bln .blc-hai{display:grid;grid-template-columns:1fr 1fr;gap:10px}#bln .blc-hai .blc-k{margin-top:10px}
#bln button.blc-mo{opacity:.5}
#bln details.blc-k summary{cursor:pointer}#bln details.blc-k #bln-ptk{margin-top:10px}
#bln .blc-f{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-top:10px;padding:10px;border:1px dashed #cdbfae;border-radius:10px;background:#fcfaf6}
#bln .blc-f .blc-fh{flex:0 0 100%}#bln .blc-f .field{display:flex;flex-direction:column;gap:3px;min-width:0;margin:0}#bln .blc-f .field span{font-size:12px;color:#6b5d52}
#bln .blc-fnv{flex:1 1 220px}#bln .blc-fnd{flex:2 1 260px}#bln .blc-fday{display:flex;gap:6px;align-items:center;min-height:36px;font-weight:600}
#bln .blc-floi{flex:0 0 100%}#bln .blc-floi:empty{display:none}#bln .blc-fnut{display:flex;gap:8px;margin-left:auto}
@media (max-width:700px){#bln .blc-dai{grid-template-columns:repeat(2,minmax(0,1fr))}#bln .blc-hai{grid-template-columns:1fr}#bln .blc-f .field,#bln .blc-fnv,#bln .blc-fnd{flex:1 1 100%}}
`;

// ---- Ghép mã thử việc (anh Tiến 11/12/2026): web ghi ca bằng mã TV…, trên HRM người đó đã có mã số → ghép một lần, nhớ luôn.
// G = app_bc_ma_ghep(): [{ e, code, name, ma, boi, luc }]. Ghép rồi thì web coi ca của mã TV là ca của mã HRM (so ca, phiếu, file phiếu dùng mã HRM).
const gonMa = (c) => String(c ?? '').trim().replace(/^0+(?=.)/, '').toUpperCase();
const tuTen = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().split(/\s+/).filter((t) => t && t !== 'nvm');   // "nvm" = nhân viên mới (web hay ghi sau tên)
const giongTen = (web, hrm) => { const a = tuTen(web), b = new Set(tuTen(hrm)); return a.length > 0 && a.every((t) => b.has(t)); };   // mọi chữ của tên web đều có trong tên HRM
export function apDungGhep(W, D, G) {
  const m = new Map((G || []).map((g) => [Number(g.e), g.ma]));
  if (!m.size) return;
  for (const w of W || []) if (m.has(Number(w.e))) { w.maWeb = w.code; w.code = m.get(Number(w.e)); }
  for (const r of D?.rows || []) if (m.has(Number(r.employee_id))) { r.maWeb = r.code; r.code = m.get(Number(r.employee_id)); }
  // 19/12 (thử số thật): cả chữ người nghỉ / người làm thay ("TV… – Tên") — bảng ngày gom dòng nghỉ theo mã ở chữ này; còn mã TV thì dòng nghỉ tách khỏi ca HRM của người đó
  const doi = (c, id, f) => { const ma = m.get(Number(c[id])), s = c[f]; if (!ma || !s) return; c[`${f}Web`] = s; const i = String(s).indexOf(' – '); c[f] = i >= 0 ? `${ma}${String(s).slice(i)}` : ma; };
  for (const c of D?.covers || []) { doi(c, 'absent_id', 'absent'); doi(c, 'helper_id', 'helper'); }
}
// Người web có ca trong tháng (không trả ngoài) mà mã không có trong file HRM → cần ghép; mã HRM chưa thuộc ai trên web → để chọn.
export function canGhep(W, L, G) {
  if (!L?.nv) return { can: [], le: [] };
  const daGhep = new Set((G || []).map((g) => Number(g.e))), coWeb = new Set((W || []).map((w) => gonMa(w.code)));
  const by = new Map();
  for (const w of W || []) { if (w.tm || daGhep.has(Number(w.e)) || L.nv[gonMa(w.code)]) continue;
    const x = by.get(w.e) || by.set(w.e, { e: Number(w.e), code: w.code, name: w.name, ngay: new Set() }).get(w.e); x.ngay.add(w.d); }
  const hc = new Map();   // mã HRM có ca trong tháng mà không thuộc ai trên web: số ca, cơ sở
  for (const c of L.ca || []) { const ma = gonMa(c.ma); if (coWeb.has(ma)) continue; const x = hc.get(ma) || hc.set(ma, { ma: c.maGoc || c.ma, ten: c.ten || L.nv[ma]?.ten || '', so: 0, cs: new Set() }).get(ma); x.so += 1; x.cs.add(c.cs); }
  for (const [ma, v] of Object.entries(L.nv)) if (!coWeb.has(ma) && !hc.has(ma)) hc.set(ma, { ma: v.maGoc || ma, ten: v.ten || '', so: 0, cs: new Set() });   // mã có trong file mà tháng này chưa có ca
  const le = [...hc.values()].map((x) => ({ ...x, cs: [...x.cs].join(', ') })).sort((a, b) => String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }));
  const can = [...by.values()].map((x) => ({ ...x, ngay: [...x.ngay].sort(), goiY: (() => { const g = le.filter((h) => giongTen(x.name, h.ten)); return g.length === 1 ? g[0].ma : ''; })() }));
  return { can, le };
}
export function ghepHtml({ W, L, G, ml, sua }) {
  const { can, le } = canGhep(W, L, G);
  if (!can.length && !(G || []).length) return '';
  const ngayVi = (ds) => ds.map((d) => Number(d.slice(8))).join(', ');
  return html`<div class="bln-box" id="bln-ghep"><div class="bln-row" style="justify-content:space-between"><strong>Ghép mã thử việc</strong><span class="bln-chu">Web ghi ca bằng mã thử việc (TV…) mà trên HRM người đó đã có mã số → chọn mã HRM để web coi là một người. Ghép một lần, các tháng sau tự nhớ.</span></div>
    ${can.length ? html`<div class="bln-chu" style="margin:6px 0">${can.length} mã trên web có ca tháng ${ml} nhưng không có trong file HRM. Ai chỉ thử việc không lương (không có trên HRM) thì không cần ghép — bấm <strong>Thử việc, không lương</strong> ở bảng ngày.</div>
      <div class="bln-cuon"><table class="bln-t" id="bln-ghep-t" style="width:auto;min-width:0"><tr><th class="t">Mã trên web</th><th class="t">Ca web tháng ${ml}</th><th class="t">Mã trên HRM</th><th></th></tr>
      ${can.map((x) => html`<tr data-ghep="${x.e}"><td class="t"><strong>${x.code}</strong> – ${x.name}</td><td class="t">${x.ngay.length} ngày (ngày ${ngayVi(x.ngay)})</td>
        <td class="t"><select class="input sm" data-ghepma="${x.e}" ${sua ? '' : 'disabled'}><option value="">— chọn mã HRM —</option>${le.map((h) => html`<option value="${h.ma}" ${h.ma === x.goiY ? 'selected' : ''}>${h.ma} – ${h.ten} (${h.so ? `${h.so} ca HRM · ${h.cs}` : 'chưa có ca trên HRM'})</option>`)}</select>${x.goiY ? html` <span class="bln-tag x2">trùng tên</span>` : ''}</td>
        <td class="t">${sua ? html`<button type="button" class="bln-nut ch" data-ghepok="${x.e}">Ghép</button>` : ''}</td></tr>`)}</table></div>` : ''}
    ${(G || []).length ? html`<div style="margin-top:8px" id="bln-ghep-da"><strong>Đã ghép:</strong> ${(G || []).map((g, i) => html`${i ? ' · ' : ''}<span data-ghepda="${g.e}">${g.code} – ${g.name} → HRM <strong>${g.ma}</strong>${sua ? html` <button type="button" class="bln-nut ht" data-ghepbo="${g.e}">Bỏ ghép</button>` : ''}</span>`)}</div>` : ''}</div>`;
}

// ---- Thẻ "Phiếu sẽ tải" (anh Tiến 11/12/2026: "nên cho t trang xem toàn bộ phiếu sẽ tải" → chọn "Xem + tích tại chỗ"):
// mọi phiếu web mà HRM CHƯA có (đã tích và chưa tích), tích / bỏ tích ngay trên bảng, lọc theo loại / chi nhánh / trạng thái.
// P = phieuHrm(...), T = phieuTrangThai(P, L, mau, tu).T, xong = Set dấu đã tích (dyK). Phiếu HRM đã có y hệt (trang 'co') không hiện, chỉ đếm.
export const LOAI_PHIEU = { x2: 'Cộng x2', tc: 'Phụ cấp thông ca', tay_c: 'Cộng nhập tay', tru: 'Trừ nghỉ', phat: 'Phạt bỏ ca', am: 'Trừ âm tiền', tay_t: 'Trừ nhập tay' };
export function dsPhieu(P, T, xong) {
  const ds = []; let daCo = 0;
  for (const p of P?.hrm || []) for (const i of p.items) {
    const s = T?.get(i.k); if (!s) continue;
    if (s.trang === 'co') { daCo += 1; continue; }
    const dy = dyK(i.k);
    ds.push({ k: i.k, dy, code: p.code, name: p.name, d: i.date, cs: i.branch, loai: i.loai, cong: !!s.laCong, tien: s.tien, gc: s.gc, vi: s.vi, thieu: s.trang === 'thieu', tich: xong.has(dy) }); }
  const xep = (a, b) => String(a.d).localeCompare(String(b.d)) || String(a.cs).localeCompare(String(b.cs)) || String(a.code).localeCompare(String(b.code), 'vi', { numeric: true });
  return { ds: ds.sort(xep), daCo };
}
// L = { loai, cs, tt: 'tich' | 'chua' | 'thieu', q }
export function locPhieu(ds, L = {}) {
  const q = String(L.q || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
  return ds.filter((x) => (!L.loai || x.loai === L.loai) && (!L.cs || x.cs === L.cs)
    && (!L.tt || (L.tt === 'tich' ? x.tich && !x.thieu : L.tt === 'chua' ? !x.tich && !x.thieu : x.thieu))
    && (!q || `${x.code} ${x.name}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().includes(q)));
}
// tổng: phiếu VÀO FILE = đã tích và tính được tiền
export const tongPhieu = (ds) => ds.reduce((a, x) => { if (x.tich && !x.thieu) { a.vao += 1; if (x.cong) a.cong += x.tien || 0; else a.tru += x.tien || 0; } if (x.tich) a.tich += 1; return a; }, { vao: 0, tich: 0, cong: 0, tru: 0 });
export function phieuTaiHtml({ ds, daCo, L = {}, ml, coFile }) {
  const loc = locPhieu(ds, L), t = tongPhieu(ds), tl = tongPhieu(loc), dangLoc = !!(L.loai || L.cs || L.tt || L.q);
  const csCo = [...new Set(ds.map((x) => x.cs))].sort(), loaiCo = Object.keys(LOAI_PHIEU).filter((k) => ds.some((x) => x.loai === k));
  const sel = (k, opts, ten) => html`<select class="input sm" data-pt="${k}" aria-label="${ten}">${opts.map(([v, c]) => html`<option value="${v}" ${(L[k] || '') === v ? 'selected' : ''}>${c}</option>`)}</select>`;
  const coTheTich = loc.filter((x) => !x.thieu), chuaTich = coTheTich.filter((x) => !x.tich).length, daTich = coTheTich.filter((x) => x.tich).length;
  return html`<div class="bln-ca" data-xem="phieu"><strong>Phiếu sẽ tải — tháng ${ml}</strong><span id="bln-pt-so">Vào file <strong>${t.vao}</strong> phiếu · cộng ${vnd(t.cong)}đ · trừ ${vnd(t.tru)}đ · đã tích ${t.tich}/${ds.length}${daCo ? ` · HRM đã có ${daCo} phiếu (không cần tải)` : ''}</span></div>
    ${!coFile ? html`<div class="alert warn" id="bln-pt-chua">Chưa có file Báo cáo lương HRM của tháng — chưa biết phiếu nào HRM đã có, chưa tải được file phiếu.</div>` : ''}
    <div class="bln-row" style="margin:8px 0;gap:6px;flex-wrap:wrap">
      ${sel('loai', [['', 'Mọi loại'], ...loaiCo.map((k) => [k, LOAI_PHIEU[k]])], 'Lọc loại phiếu')}
      ${sel('cs', [['', 'Mọi chi nhánh'], ...csCo.map((c) => [c, c])], 'Lọc chi nhánh')}
      ${sel('tt', [['', 'Đã tích + chưa tích'], ['tich', 'Đã tích'], ['chua', 'Chưa tích'], ['thieu', 'Chưa tính được tiền']], 'Lọc trạng thái')}
      <input class="input sm" id="bln-pt-q" placeholder="Tìm tên / mã" autocomplete="off" value="${L.q || ''}" style="max-width:180px">
      ${dangLoc ? html`<a href="#" id="bln-pt-bo">bỏ lọc</a>` : ''}</div>
    <div class="bln-row" style="margin-bottom:8px;gap:6px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn sm secondary" id="bln-pt-tichhet" ${chuaTich ? '' : 'disabled'}>Tích hết ${chuaTich} phiếu đang hiện</button>
      <button type="button" class="btn sm secondary" id="bln-pt-bohet" ${daTich ? '' : 'disabled'}>Bỏ tích ${daTich} phiếu đang hiện</button>
      <button type="button" class="btn sm" id="bln-pt-zip" ${coFile && t.vao ? '' : 'disabled'}>Tải tất cả (${t.vao} phiếu)</button>
      <span class="bln-chu" id="bln-pt-kq"></span></div>
    ${dangLoc ? html`<div class="bln-chu" id="bln-pt-loc">Đang hiện ${loc.length}/${ds.length} phiếu · trong đó vào file ${tl.vao} (cộng ${vnd(tl.cong)}đ · trừ ${vnd(tl.tru)}đ)</div>` : ''}
    <div class="bln-cuon"><table class="bln-t" id="bln-pt" style="min-width:860px">
      <tr><th class="t" style="width:44px">Tích</th><th class="t">Ngày</th><th class="t">Chi nhánh</th><th class="t">Nhân viên</th><th class="t">Loại</th><th>Cộng</th><th>Trừ</th><th class="t">Ghi chú trên phiếu</th></tr>
      ${loc.length ? loc.map((x) => html`<tr class="${x.thieu ? 'l' : x.tich ? '' : 'p'}" data-pt-k="${x.k}"><td class="t"><input type="checkbox" class="check" data-dy="${x.dy}" ${x.tich ? 'checked' : ''} aria-label="Đồng ý lập phiếu này"></td>
        <td class="t"><a href="#" data-den="${x.d}">${x.d.slice(8)}/${x.d.slice(5, 7)}</a></td><td class="t">${x.cs}</td><td class="t">${x.code} – ${x.name}</td><td class="t">${LOAI_PHIEU[x.loai] || x.loai}</td>
        <td>${x.cong ? (x.tien ? vnd(x.tien) : '?') : ''}</td><td>${x.cong ? '' : (x.tien ? vnd(x.tien) : '?')}</td>
        <td class="t bln-chu" style="white-space:normal">${x.gc}${x.thieu ? html`<div class="red">Chưa vào file: ${x.vi} — anh tự lập trên HRM</div>` : ''}</td></tr>`)
        : html`<tr><td class="bln-giua" colspan="8" id="bln-pt-trong">${ds.length ? 'Không có phiếu nào khớp bộ lọc.' : 'Không có phiếu nào HRM chưa có.'}</td></tr>`}</table></div>
    <div class="bln-chu" style="margin-top:6px">Chỉ phiếu đã tích và tính được tiền mới vào file (mỗi chi nhánh một file phiếu cộng, một file phiếu trừ). Dòng vàng = chưa tích · dòng đỏ = web chưa tính được tiền. Bấm ngày để sang bảng ngày đó.</div>`;
}
