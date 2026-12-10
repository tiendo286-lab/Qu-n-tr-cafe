// Chốt tháng › Đối soát lương HRM (anh Tiến chốt 09/12/2026, THIẾT KẾ LẠI 10/12 — đợt 1): 5 bước trên một trang.
//   ① Tải file HRM (Báo cáo lương + Bảng chấm công, lưu trên web — tệp 298)
//   ② Phiếu trên HRM: phiếu cộng / trừ HRM có mà web không lập + phạt "Không hoàn thành giao việc" (chỉ đọc file)
//   ③ So ca web ↔ HRM (bang_cong_hrm_ca*.js, tệp 297) + nghỉ / x2 + phiếu nằm ngay trên dòng (bang_cong_hrm_viec_tinh.js)
//   ④ Bảng công theo ngày — đợt 2
//   ⑤ 5a xuất file phiếu nhập HRM (CHỈ phiếu đã tích đồng ý ở ③), 5b tải lại file HRM kiểm tra phiếu. Chốt + khoá tháng — đợt 3.
// File HRM đọc NGAY TRÊN MÁY (SheetJS); dấu tích lưu máy chủ (tệp 296, khoá `lc: ngx: x2x: kh:` và khoá đồng ý `d…`); phiếu thêm tay ở tệp 299.
// Còn chỗ lệch ca chưa xử lý (dòng "mở") thì KHOÁ không cho tải file phiếu (anh Tiến chốt 09/12; dòng vàng "chờ file" không khoá).
import { LOAI, soCaHtml, soCaKhung, taiKhung } from './bang_cong_hrm_ca.js?v=2026.12.10.20';
import { docChamCongHrm, soCaHrm } from './bang_cong_hrm_ca_tinh.js?v=2026.12.10.20';
import { gopNghi, soNghiHrm } from './bang_cong_hrm_nghi_tinh.js?v=2026.12.10.20';
import { nhoDoc, nhoGhi, nhoXoa } from './bang_cong_hrm_nho.js?v=2026.12.10.20';
import { docLuongHrm, docMauHrm, dyK, fileHrm, maGon, phieuTrangThai } from './bang_cong_hrm_tinh.js?v=2026.12.10.20';
import { danhDau, hrmTuPhat, nhoKhop } from './bang_cong_hrm_viec_tinh.js?v=2026.12.10.20';
import { xlsx } from './excel.js?v=2026.12.10.20';
import { rpc, selAll } from './sb.js?v=2026.12.10.20';
import { dmy } from './tien.js?v=2026.12.10.20';
import { $, $$, dialog, html, loadScript, str } from './ui.js?v=2026.12.10.20';

const CS_TAY = ['LHP', 'ĐK', 'HS', 'LL', 'LLB'];
const BUOC = [['1', 'Tải file HRM'], ['2', 'Phiếu trên HRM'], ['3', 'So ca'], ['4', 'Bảng công theo ngày'], ['5', 'Xuất phiếu & chốt']];
// 10/12 anh Tiến: mỗi bước một trang riêng — bấm số bước ở trên hoặc nút cuối trang để chuyển
const dieu = (n) => html`<div class="bch-dieu">${n > 1 ? html`<button type="button" class="btn sm secondary" data-den="${n - 1}">‹ Bước ${n - 1}: ${BUOC[n - 2][1]}</button>` : html`<span></span>`}${n < 5 ? html`<button type="button" class="btn sm" data-den="${n + 1}">Bước ${n + 1}: ${BUOC[n][1]} ›</button>` : ''}</div>`;

export function hrmHtml(P, X, ml, them = {}) {
  const nv = new Map(); for (const r of [...(them.nguoi || []), ...P.hrm, ...P.tm]) { const e = Number(r.employee_id); if (!nv.has(e) && r.code) nv.set(e, `${r.code} – ${r.name}`); }
  const ds = [...nv.values()].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  return html`<section class="card stack" id="bch" style="gap:12px">
    <div><h2 style="margin:0">Các bước đối soát lương HRM tháng ${ml}</h2>
      <div class="st-meta">Tải file HRM → xem phiếu HRM đang có → so từng ca, tích việc đã làm, bù ca HRM có web không → xem bảng công từng ngày → xuất file phiếu nhập HRM, tải lại kiểm tra → chốt bảng công tháng.</div></div>
    ${!X ? html`<div class="alert warn" id="bch-cu">Máy chủ chưa cập nhật phần này: chưa có phụ cấp thông ca và chưa tích được.</div>` : ''}
    <nav class="bch-buoc" id="bch-buoc" aria-label="Các bước">${BUOC.map(([n, t]) => html`<a href="#" data-b="${n}"><span class="bch-bso">${n}</span> ${t}</a>`)}</nav>
    <div class="toolbar" style="gap:8px"><input class="input sm" id="bch-nv" type="search" list="bch-nv-ds" placeholder="Lọc nhân viên: gõ mã hoặc tên" autocomplete="off" aria-label="Lọc nhân viên" style="flex:1 1 220px;min-width:0">
      <datalist id="bch-nv-ds">${ds.map((t) => html`<option value="${t}"></option>`)}</datalist></div>
    <section class="bch-s stack" id="bch-s1" style="gap:8px"><h3>① Tải file HRM</h3>${taiKhung(ml)}${dieu(1)}</section>
    <section class="bch-s stack" id="bch-s2" style="gap:8px" hidden><h3>② Phiếu trên HRM</h3>
      <div class="st-meta">Phiếu cộng / trừ đang có trên HRM mà web không lập, và phạt "Không hoàn thành giao việc" — theo từng người, từng ngày. Chỉ để xem.</div><div id="bch-hp"></div>${dieu(2)}</section>
    <section class="bch-s stack" id="bch-s3" style="gap:8px" hidden><h3>③ So ca web ↔ HRM</h3>${soCaKhung()}${dieu(3)}</section>
    <section class="bch-s stack" id="bch-s4" style="gap:8px" hidden><h3>④ Bảng công theo ngày</h3>
      <div class="st-meta">Bảng từng ngày như Duyệt theo buổi — đây là bảng công cuối cùng của tháng. Người bù từ HRM có viền xanh đậm và chữ "Bù từ HRM". Xem từng ngày, thấy đủ người thì tích "Ngày này đã đủ người" (chỉ để nhớ đã xem tới đâu).</div>
      <div class="toolbar" style="gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn sm secondary" id="bch-ng-lui" aria-label="Ngày trước">‹</button>
        <input class="input sm" type="date" id="bch-ngay" aria-label="Ngày" style="flex:0 1 auto"><button type="button" class="btn sm secondary" id="bch-ng-toi" aria-label="Ngày sau">›</button>
        <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" class="check" id="bch-ng-du" disabled> Ngày này đã đủ người</label><span class="st-meta" id="bch-ng-dem"></span></div>
      <div id="bch-ng-bang"><div class="st-meta">Chọn ngày để xem bảng.</div></div>${dieu(4)}</section>
    <section class="bch-s stack" id="bch-s5" style="gap:10px" hidden><h3>⑤ Xuất phiếu nhập HRM &amp; kiểm tra</h3>
      <h4 style="margin:0">5a. Xuất file phiếu nhập HRM</h4>
      <div class="st-meta">Chỉ phiếu anh đã tích ở bước ③ mới vào file; phiếu HRM đã có thì không làm lại. Mỗi chi nhánh một file phiếu cộng, một file phiếu trừ.</div>
      <label class="bch-xb"><strong>File mẫu phiếu cộng / trừ tiền tải từ HRM <span class="st-meta">(không bắt buộc)</span></strong>
        <span class="st-meta">Để web điền email nhân viên giống HRM. Mỗi chi nhánh một file mẫu là đủ, chọn nhiều file một lúc được.</span>
        <input type="file" id="bch-fm" accept=".xlsx,.xls" multiple></label>
      <div id="bch-xkq" class="stack" style="gap:8px"></div>
      ${P.tm.length ? html`<details id="bch-tmh"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">Người trả lương tiền mặt / người ngoài (${P.tm.length}) — không lập trên HRM</summary>
        ${P.tm.map((p) => html`<div class="bch-th" data-emp="${p.employee_id}"><strong>${p.code} – ${p.name}</strong>: ${p.items.map((i) => `${dmy(i.date).slice(0, 5)} ${LOAI[i.loai][0]} ${i.text.replace(/^\S+ /, '')}`).join(' · ')}</div>`)}</details>` : ''}
      <h4 style="margin:0">5b. Tải lại file HRM — kiểm tra phiếu</h4>
      <div class="st-meta">Nhập file phiếu lên HRM xong → xuất lại Báo cáo lương → chọn ở đây. Web đếm phiếu đã tích nào HRM đã có, phiếu nào còn thiếu.</div>
      <input type="file" id="bch-fl3" accept=".xlsx,.xls" aria-label="Tải lại file Báo cáo lương để kiểm tra phiếu">
      <div id="bch-kt5-kq"></div><div id="bch-kt5"></div>
      <h4 style="margin:0">5c. Chốt bảng công tháng</h4>
      <div class="st-meta">Chốt rồi thì không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này (tiền của ca vẫn làm bình thường). Chỉ Chủ chốt / mở lại.</div>
      <div id="bch-5c" class="stack" style="gap:8px"></div>${dieu(5)}</section>
  </section>
  <style>
    .bch-buoc { display: flex; flex-wrap: wrap; gap: 6px; } .bch-buoc a { display: inline-flex; gap: 6px; align-items: center; padding: 6px 12px; min-height: 36px; border-radius: 999px; border: 1px solid var(--line-soft); text-decoration: none; color: inherit; font-size: 13px; }
    .bch-buoc a[data-xong="1"] { background: #dcfce7; border-color: #86efac; color: #166534; font-weight: 600; } .bch-buoc a[data-xong="1"] .bch-bso::after { content: ' ✓'; } .bch-buoc .bch-bsau { opacity: .6; }
    .bch-s { border-top: 2px solid var(--line-soft); padding-top: 10px; } .bch-s > h3 { margin: 0; }
    .bch-buoc a[aria-current="step"] { border: 2px solid var(--primary); font-weight: 700; } .bch-buoc a[aria-current="step"]:not([data-xong="1"]) { background: var(--primary); color: #fff; }
    .bch-dieu { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; border-top: 1px dashed var(--line-soft); padding-top: 10px; margin-top: 4px; } .bch-dieu .btn { max-width: 100%; white-space: normal; }
    dialog.bch-dlg { max-width: 1000px; width: calc(100vw - 16px); padding: 12px; } .bch-pop-dau { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; position: sticky; top: -12px; background: var(--card, #fff); z-index: 5; padding: 6px 0; }
    .bch-p { border: 1px solid var(--line-soft); border-radius: 12px; padding: 8px 10px; margin-bottom: 8px; }
    .bch-p[data-tt="vang"] { border-color: #facc15; background: #fefce8; } .bch-pxong { border-color: #86efac; background: #f0fdf4; } .bch-pxong > summary { color: #166534; } details.bch-p > summary { cursor: pointer; min-height: 40px; align-items: center; list-style: none; } details.bch-p > summary::-webkit-details-marker { display: none; } .bch-gon { font-size: 13px; color: var(--ink-2); white-space: nowrap; } details.bch-p[open] > summary .bch-gon::before { content: 'Thu gọn ▴'; } details.bch-p:not([open]) > summary .bch-gon::before { content: 'Mở ▾'; } details.bch-p:not([open]) > summary { padding-bottom: 0; }
    .bch-ph { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-bottom: 4px; }
    .bch-i { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px dashed var(--line-soft); cursor: pointer; min-width: 0; }
    .bch-i input { margin-top: 2px; flex: 0 0 auto; width: 22px; height: 22px; }
    .bch-i[data-tt="vang"] { background: #fef9c3; } .bch-i[data-tt="xanh"] .bch-c, .bch-i[data-tt="xanh"] .bch-ng { opacity: .6; } .bch-cu { cursor: default; color: #166534; } .bch-p2 { display: block; border: 2px solid #dc2626; border-radius: 8px; padding: 6px 8px; margin-top: 6px; color: #991b1b; background: #fef2f2; } .bch-p2 > span { display: block; } .bch-p2.xong { border-color: var(--line-soft); color: inherit; background: none; } .bch-dabu { background: #f0fdf4; } .bch-dabu .bch-c { opacity: 1 !important; } .bch-kt { display: flex; flex-direction: column; gap: 2px; font-size: 14px; } .bch-kt-ok { color: #166534; } .bch-kt-con { color: #92400e; font-weight: 600; } .bch-okd { width: 22px; text-align: center; font-weight: 700; }
    .bch-vc { font-size: 12px; font-weight: 700; } .bch-pb { display: flex; flex-direction: column; gap: 2px; border: 1px dashed #dc2626; border-radius: 8px; padding: 6px 8px; margin-top: 4px; font-size: 13px; } .bch-pb-c { border-color: #16a34a; }
    .bch-pb[data-trang="co"] { border-style: solid; background: #f0fdf4; } .bch-pt { color: var(--ink-2); } .bch-kbtn { display: flex; gap: 6px; flex-wrap: wrap; padding-top: 4px; }
    .bch-tc { border-top: 1px dashed var(--line-soft); } .bch-tc > summary { cursor: pointer; min-height: 40px; padding: 9px 0; line-height: 1.4; font-size: 14px; } .bch-tca { display: flex; gap: 8px; align-items: center; min-height: 40px; }
    .bch-tl { border: 1px solid var(--line-soft); border-radius: 12px; padding: 8px 10px; } .bch-tl input, .bch-s input[type=file] { max-width: 100%; min-width: 0; }
    .bch-xb { display: flex; flex-direction: column; gap: 4px; min-width: 0; } .bch-xb input { max-width: 100%; min-width: 0; }
    .bch-f { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px dashed var(--line-soft); min-width: 0; }
    .bch-f > span { min-width: 0; overflow-wrap: anywhere; } .bch-th { padding: 4px 0; border-top: 1px dashed var(--line-soft); overflow-wrap: anywhere; }
    .bch-so { display: grid; grid-template-columns: 22px 88px minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr); gap: 4px 12px; align-items: start; }
    .bch-pl .bch-pw { grid-column: 3 / -1; }
    .bch-c { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow-wrap: anywhere; } .bch-ng { font-weight: 700; white-space: nowrap; }
    .bch-nh { font-size: 11px; letter-spacing: .05em; text-transform: uppercase; color: var(--ink-2); font-weight: 700; } .bch-0 > span:last-child { color: var(--ink-2); font-style: italic; }
    .bch-vi { font-size: 13px; } .bch-mt { color: #991b1b; } .bch-x2g { color: #166534; font-weight: 700; } .bch-dq { color: #6b21a8; font-weight: 700; font-size: 13px; }
    .bch-pk { border-top: 1px dashed var(--line-soft); margin-top: 4px; } .bch-pk > summary { cursor: pointer; min-height: 40px; line-height: 40px; color: var(--ink-2); font-size: 13px; } .bch-kr { padding: 8px 0; border-top: 1px dashed var(--line-soft); } #bch-ng-khong .bch-mt { color: inherit; }
    @media (max-width: 640px) { .bch-so { grid-template-columns: 22px minmax(0, 1fr) minmax(0, 1fr); } .bch-so .bch-ng, .bch-so .bch-le, .bch-pl .bch-pw, .bch-cu .bch-c { grid-column: 2 / -1 !important; } .bch-so .bch-w { grid-column: 2; } .bch-so .bch-h { grid-column: 3; } }
    #bch [hidden] { display: none !important; }
    .pill.bch-canh { background: #fef3c7; color: #92400e; }
    .pill.bch-ok { background: #dcfce7; color: #166534; } .pill.bch-tru { background: #fee2e2; color: #991b1b; } .pill.bch-info { background: #dbeafe; color: #1e40af; }
  </style>`;
}

const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN');
// Đọc mọi trang của một file Excel → { tên trang: mảng dòng }
export async function docTrang(file) {
  const X = await xlsx(); let wb;
  try { wb = X.read(await file.arrayBuffer(), { type: 'array', raw: false }); } catch (e) { throw new Error(`Không mở được file "${file.name}": ${e.message}`); }
  return Object.fromEntries(wb.SheetNames.map((n) => [n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, raw: false })]));
}
const sach = (X, f) => { const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(f.rows); ws['!cols'] = [12, 30, 24, 14, 12, 16, 16, 14, 12, 60].map((wch) => ({ wch })); X.utils.book_append_sheet(wb, ws, f.sheet); return wb; };
const taiVe = (blob, ten) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const LOAI_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// 5a: từng file sẽ tải, phiếu không đưa vào, phiếu anh phải tự lập
function xuatHtml(F, nMau, khoa) {
  const tong = F.files.reduce((a, f) => a + f.so, 0), khongMail = F.files.reduce((a, f) => a + f.rows.slice(1).filter((d) => !d[1]).length, 0);
  return html`${khoa ? html`<div class="alert error" id="bch-khoa">${khoa.n ? `Chưa tải được file phiếu: còn ${khoa.n} chỗ lệch ca chưa xử lý ở bước ③. Sửa trên HRM rồi tích ô đầu dòng; dòng "HRM không có ca" không tích được — thêm ca trên HRM rồi tải lại file HRM.` : `Chưa tải được file phiếu vì chưa so ca được: ${khoa.loi}`}</div>` : ''}
    ${tong ? html`<div><strong id="bch-xt">${tong} phiếu trong ${F.files.length} file</strong> <span class="st-meta">— mỗi chi nhánh một file phiếu cộng, một file phiếu trừ; mỗi phiếu một dòng.</span></div>
      <div id="bch-fs">${F.files.map((f, i) => html`<div class="bch-f" data-loai="${f.loai}" data-cs="${f.cs}"><span><span class="pill bch-${f.loai === 'cong' ? 'ok' : 'tru'}">${f.loai === 'cong' ? 'Phiếu cộng' : 'Phiếu trừ'}</span> <strong>${f.cs}</strong> · ${f.so} phiếu · ${vnd(f.tong)}đ</span>
        <button type="button" class="btn sm secondary" data-tai="${i}" ${khoa ? 'disabled' : ''}>Tải</button></div>`)}</div>
      <div class="toolbar" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="bch-zip" ${khoa ? 'disabled' : ''}>Tải cả ${F.files.length} file (.zip)</button></div>`
    : html`<div class="alert warn" id="bch-het">Chưa có phiếu nào để đưa vào file${F.bo.chuaTich ? ' — anh tích đồng ý ở bước ③ trước' : ''}.</div>`}
    ${F.bo.chuaTich || F.bo.daCo ? html`<div class="st-meta" id="bch-bo">Không đưa vào file: ${[F.bo.chuaTich ? `${F.bo.chuaTich} phiếu anh chưa tích ở bước ③` : '', F.bo.daCo ? `${F.bo.daCo} phiếu HRM đã có` : ''].filter(Boolean).join(' · ')}.</div>` : ''}
    ${tong && khongMail ? html`<div class="st-meta" id="bch-mail">${khongMail} phiếu chưa có email${nMau ? ' (người đó không nằm trong các file mẫu anh đã chọn)' : ' (anh chưa chọn file mẫu)'}. Nếu HRM báo thiếu email thì chọn thêm file mẫu của chi nhánh còn thiếu.</div>` : ''}
    ${F.thieu.length ? html`<details id="bch-thieu" open><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">${F.thieu.length} phiếu đã tích nhưng web chưa làm file được — anh tự lập trên HRM</summary>
      ${F.thieu.map((i) => html`<div class="bch-th" data-k="${i.k}"><strong>${i.code} – ${i.name}</strong> · ${dmy(i.date)} · ${i.branch}${i.shift ? ` · ca ${i.shift}` : ''} · ${i.text} <span class="st-meta">— ${i.vi}</span></div>`)}</details>` : ''}
    ${tong ? html`<div class="st-meta">Cách nhập: trên HRM mở phần phiếu cộng tiền (hoặc trừ tiền) của từng chi nhánh, chọn thêm bằng file Excel rồi chọn file của đúng chi nhánh đó. Lần đầu anh nhập thử một file ít phiếu trước. Nhập xong, xuất lại Báo cáo lương và chọn ở 5b để kiểm tra.</div>` : ''}`;
}

// ② Phiếu trên HRM: phiếu HRM không khớp phiếu web + phạt Không hoàn thành giao việc, theo người → ngày
function hpHtml(L, le) {
  if (!L) return html`<div class="st-meta" id="bch-hp-cho">Chọn file Báo cáo lương ở bước ① trước.</div>`;
  const by = new Map(), lay = (ma, maGoc, ten) => { if (!by.has(ma)) by.set(ma, { ma, maGoc, ten: L.nv?.[ma]?.ten || ten || '', ds: [] }); return by.get(ma); };
  for (const x of le) lay(x.ma, x.maGoc || x.ma, x.nv).ds.push({ d: x.ngay, pill: x.tru ? ['Phiếu trừ', 'tru'] : ['Phiếu cộng', 'ok'], ten: x.ten || x.loai || '', tien: x.tien, cs: x.cs, ghi: x.ghi, tru: x.tru });
  for (const x of L.phatGv || []) lay(x.ma, x.maGoc, x.ten).ds.push({ d: x.d, pill: ['Phạt không hoàn thành giao việc', 'tru'], ten: x.tenCa, tien: x.tien, cs: x.cs, ghi: '', tru: true, gv: true });
  const ng = [...by.values()].sort((a, b) => String(a.maGoc).localeCompare(String(b.maGoc), 'vi', { numeric: true })), nGv = (L.phatGv || []).length, tGv = (L.phatGv || []).reduce((a, x) => a + x.tien, 0);
  return html`${L.docPhieu !== 2 ? html`<div class="alert warn" id="bch-hp-cu">File đang lưu được đọc theo cách cũ: chưa có tên phiếu, ghi chú và phạt "Không hoàn thành giao việc". Anh chọn lại file Báo cáo lương ở bước ① để xem đủ.</div>` : ''}
    <div class="st-meta" id="bch-hp-so"><strong>${le.length} phiếu trên HRM mà web không lập</strong>${L.phatGv ? html` · <strong>${nGv} ca phạt Không hoàn thành giao việc${nGv ? ` — ${vnd(tGv)}đ` : ''}</strong>` : ''}.</div>
    ${ng.map((p) => { p.ds.sort((a, b) => String(a.d).localeCompare(String(b.d)));
      return html`<div class="bch-p bch-hpp" data-ma="${p.ma}" data-nv="${`${p.maGoc} – ${p.ten}`.toLowerCase()}"><div class="bch-ph"><strong>${p.maGoc} – ${p.ten}</strong><span class="st-meta">${p.ds.length} phiếu · trừ ${vnd(p.ds.filter((x) => x.tru).reduce((a, x) => a + x.tien, 0))}đ${p.ds.some((x) => !x.tru) ? ` · cộng ${vnd(p.ds.filter((x) => !x.tru).reduce((a, x) => a + x.tien, 0))}đ` : ''}</span></div>
        ${p.ds.map((x) => html`<div class="bch-th${x.gv ? ' bch-gv' : ''}"><strong>${dmy(x.d).slice(0, 5)}</strong> · <span class="pill bch-${x.pill[1]}">${x.pill[0]}</span> ${x.ten ? html`<strong>${x.ten}</strong> · ` : ''}${vnd(x.tien)}đ${x.cs ? ` · ${x.cs}` : ''}${x.ghi ? html` · <span class="st-meta">ghi chú: ${x.ghi}</span>` : ''}</div>`)}</div>`; })}
    ${!ng.length ? html`<div class="st-meta">Không có phiếu nào ngoài phiếu web lập.</div>` : ''}`;
}

// them = { nguoi: người trong Bảng công (employee_id, code, name), covers, tmCover, xong: mọi khoá đã tích của tháng, can: được tích, khoan: phiếu thêm tay (null = máy chủ chưa có tệp 299), xongKt }
export function hrmMount(P, month, ml, onErr, them = {}) {
  let L = null, mau = {}, nMau = 0, F = null, W = null, SC = null, scLoi = '', CC = null, PT = null, tu = null;   // tu = phiếu phạt HRM đã tự phạt; CC = các dòng Bảng chấm công (null = chưa chọn); PT = trạng thái từng phiếu web so với file
  let NL = null, NC = null;   // file đang lưu trên máy chủ: { ten, n, at, by }
  let DS = [];   // mọi nhân viên (cả đã Ngừng làm): người cả tháng không có dòng Bảng công mà HRM có ca vẫn được so, có nút Bù
  let BU = null, T4 = null;   // BU = app_bc_hrm_bu_ds { can, ds } (tệp 303, null = chưa có); T4 = app_cv_thang của tháng (bảng ngày bước ④)
  const kt = them.khoa || null, daChot = !!(kt?.qua_han && !kt?.mo);   // tệp 302: kt = trạng thái chốt bảng công tháng (app_bang_cong.khoa)
  const goc = $('#bch-fl');
  const luc = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(t || ''); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}` : (t || ''); };
  const ai = (o) => `${o.by ? `${o.by} tải lên` : 'tải lên'} lúc ${luc(o.at)}`;
  const veNho = () => { const o = $('#bch-nho'); if (!o) return;
    const a = [NL ? `Báo cáo lương "${NL.ten}" (${ai(NL)})` : '', NC ? `${NC.n} file Bảng chấm công (${ai(NC)})` : ''].filter(Boolean);
    o.innerHTML = a.length ? str(html`<div class="alert warn" id="bch-nho-co">Đang dùng file đã lưu trên web: ${a.join(' · ')}. Sửa trên HRM xong thì xuất file mới và chọn lại — web bỏ file cũ, dùng file mới.
      <div style="margin-top:6px"><button type="button" class="btn sm secondary" id="bch-nho-xoa">Xoá file đã lưu</button></div></div>`) : ''; };
  const luuLoi = (m) => { $('#bch-luu-loi')?.remove(); if (m) $('#bch-nho')?.insertAdjacentHTML('beforebegin', str(html`<div class="alert error" id="bch-luu-loi">Chưa lưu được file lên web (${m}). Bảng dưới vẫn so trên máy này, nhưng mở lại trang sẽ phải chọn lại file — anh thử chọn lại file lần nữa.</div>`)); };
  const luu = async (loai, data, ten, n) => { try { const r = await nhoGhi(month, loai, data, ten, n); luuLoi(''); return r; } catch (e) { luuLoi(e.message); return null; } };
  const ccOk = (n) => { const o = $('#bch-cc-kq'); if (o) o.innerHTML = str(html`<div class="st-meta" id="bch-cc-ok">Đã đọc ${n} file Bảng chấm công: ${CC.length} dòng, trong đó ${CC.filter((r) => r.quen).length} dòng "Quên chấm công".</div>`); };
  const can = !!them.can, xong = new Set((them.xong || []).map(String));
  const kq = $('#bch-xkq'), sc = $('#bch-sc-kq');
  const baoSc = (m, id = 'bch-xloi') => { if (sc) sc.innerHTML = str(html`<div class="alert error" id="${id}">${m}</div>`); };
  // Khoá file phiếu: đã chọn file mà chưa so được ca, hoặc còn chỗ lệch ca chưa xử lý (anh Tiến chốt 09/12)
  const khoa = () => (!L ? null : scLoi ? { loi: scLoi } : !SC ? { loi: 'chưa so xong.' } : SC.conLech ? { n: SC.conLech } : null);
  const veXuat = () => { if (!kq) return;
    if (!L) { F = null; kq.innerHTML = str(html`<div class="st-meta" id="bch-cho">${nMau ? `Đã đọc ${nMau} file mẫu (${Object.keys(mau).length} nhân viên). ` : ''}Anh chọn file Báo cáo lương ở bước ① trước.</div>`); return; }
    F = fileHrm(P, L, mau, xong, tu); kq.innerHTML = str(xuatHtml(F, nMau, khoa())); };
  // 5b: phiếu đã tích — HRM đã có bao nhiêu, còn thiếu phiếu nào; phiếu HRM có mà web không có
  const ve5b = () => { const o = $('#bch-kt5'); if (!o) return; if (!L || !PT) { o.innerHTML = ''; return; }
    const tich = P.hrm.flatMap((p) => p.items.filter((i) => !i.tm && xong.has(dyK(i.k))).map((i) => ({ ...i, code: p.code, name: p.name, s: PT.T.get(i.k) })));
    const co = tich.filter((i) => i.s?.trang === 'co'), thieu = tich.filter((i) => i.s?.trang !== 'co');
    o.innerHTML = str(html`<div class="${tich.length && !thieu.length ? 'alert ok' : 'st-meta'}" id="bch-kt5-so"><strong>Phiếu đã tích: HRM đã có ${co.length}/${tich.length}</strong>${thieu.length ? ` · còn thiếu ${thieu.length}` : tich.length ? ' — đủ cả.' : ''} · ${PT.hrmLe.length} phiếu HRM có mà web không có (xem ở bước ②).</div>
      ${thieu.length ? html`<details id="bch-kt5-thieu"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">${thieu.length} phiếu đã tích mà file HRM chưa có</summary>
        ${thieu.map((i) => html`<div class="bch-th" data-k="${i.k}" data-nv="${`${i.code} – ${i.name}`.toLowerCase()}"><strong>${i.code} – ${i.name}</strong> · ${dmy(i.date).slice(0, 5)} · ${i.branch} · ${i.text}${i.s?.tien ? ` · ${vnd(i.s.tien)}đ` : ''}</div>`)}</details>` : ''}`); };
  const veHp = () => { const o = $('#bch-hp'); if (o) o.innerHTML = str(hpHtml(L, PT?.hrmLe || [])); };
  const veBuoc = () => { const x = { 1: !!L, 2: !!L, 3: !!SC && SC.lech.every((p) => p.tt !== 'mo'), 4: ngDays().every((d) => xong.has(ngKey(d))), 5: daChot };
    $$('#bch-buoc a').forEach((a) => { a.dataset.xong = x[a.dataset.b] ? '1' : '0'; }); };
  // so ca, gộp nghỉ / x2, gắn phiếu và trạng thái từng dòng (bang_cong_hrm_viec_tinh.js)
  const tinhSc = () => { SC = null; scLoi = ''; tu = null; PT = L ? phieuTrangThai(P, L, mau) : null;
    if (!L || !W) return;
    try { SC = gopNghi(soCaHrm(W, L, { thang: month, nguoi: them.nguoi || [], xong: [...xong], cc: CC, ds: DS, cov: them.covers || [] }), soNghiHrm(them.covers || [], them.nguoi || [], L, CC, { tmCover: them.tmCover || [] }), xong);
      tu = hrmTuPhat(SC, xong); PT = phieuTrangThai(P, L, mau, tu);
      danhDau(SC, P, PT.T, xong, [...DS.map((e) => ({ employee_id: e.id, code: e.code, name: e.name })), ...(them.nguoi || [])], BU?.ds || []); SC.coKhoan = Array.isArray(them.khoan); SC.buCan = !!BU?.can && !daChot; } catch (e) { SC = null; scLoi = e.message; } };
  // bộ lọc bước ③ + ô lọc nhân viên chung (lọc cả bước ②)
  const locNv = () => { const q = ($('#bch-nv')?.value || '').trim().toLowerCase(); if (!q) return () => true;
    const ma = /^(\S+) – /.exec(q)?.[1]; return (el) => (el.dataset.nv || '').includes(q) || (!!ma && !!el.dataset.ma && el.dataset.ma === maGon(ma)); };
  const locSc = () => { const okNv = locNv();
    $$('#bch-hp .bch-hpp').forEach((p) => { p.hidden = !okNv(p); });
    $$('#bch-kt5 .bch-th[data-nv]').forEach((p) => { p.hidden = !okNv(p); });
    const cs = $('#bch-sc-cs')?.value || '', kieu = $('#bch-sc-kieu')?.value || '', viec = $('#bch-sc-viec')?.value || '', chua = $('#bch-sc-chua')?.checked; let con = 0;
    $$('#bch-sc-ds .bch-p').forEach((p) => { let thay = 0; const nvOk = okNv(p);
      p.querySelectorAll('.bch-i').forEach((i) => { const v = nvOk && (!cs || i.dataset.cs === cs) && (!kieu || i.dataset.kieu === kieu) && (!viec || i.dataset.viec === viec) && (!chua || i.dataset.tt === 'mo'); i.hidden = !v; if (v) thay += 1; });
      p.querySelectorAll('.bch-tc').forEach((t) => { t.hidden = !t.querySelector('.bch-i:not([hidden])'); });
      p.hidden = !thay; con += thay; });
    const r = $('#bch-sc-rong'); if (r) r.hidden = !!con || !$$('#bch-sc-ds .bch-p').length;
    $$('#bch-sc-tm .bch-ptm').forEach((p) => { let n = 0; const v0 = okNv(p); p.querySelectorAll('.bch-tmca').forEach((x) => { const v = v0 && (!cs || x.dataset.cs === cs); x.hidden = !v; if (v) n += 1; }); p.hidden = !n; });
    const tk = $('#bch-sc-tm'); if (tk) tk.hidden = !$$('#bch-sc-tm .bch-ptm:not([hidden])').length; };
  // khung người anh tự bấm thu gọn / mở: nhớ trong lúc mở trang (vẽ lại sau mỗi lần tích vẫn giữ)
  const GON = new Map(), kd = (d) => (d.dataset.emp ? `p${d.dataset.emp}` : d.dataset.tc ? `tc${d.dataset.tc}` : '');
  sc?.addEventListener('click', (ev) => { const sm = ev.target.closest('#bch-sc-ds details.bch-p > summary'); if (sm) { if (ev.target.closest('button, input, a')) { ev.preventDefault(); return; } const d = sm.parentElement; GON.set(kd(d), !d.open); return; }
    const g = ev.target.closest('#bch-gon-het, #bch-mo-het'); if (!g) return; const mo = g.id === 'bch-mo-het';
    $$('#bch-sc-ds details.bch-p').forEach((d) => { d.open = mo; GON.set(kd(d), mo); }); });
  const veSc = () => { if (!sc) return;
    if (scLoi) { baoSc(`Chưa so ca được: ${scLoi}`, 'bch-sc-loi'); return; }
    if (!SC) return;
    const giu = Object.fromEntries(['#bch-sc-cs', '#bch-sc-kieu', '#bch-sc-viec'].map((id) => [id, $(id)?.value || ''])), chua = $('#bch-sc-chua')?.checked;
    const mo = new Set($$('#bch-sc-ds details.bch-tc[open]').map(kd).filter(Boolean));
    sc.innerHTML = str(soCaHtml(SC, can));
    for (const [id, v] of Object.entries(giu)) { const el = $(id); if (el && [...el.options].some((o) => o.value === v)) el.value = v; }
    if ($('#bch-sc-chua')) $('#bch-sc-chua').checked = !!chua;
    $$('#bch-sc-ds details').forEach((d) => { const k = kd(d); if (GON.has(k)) d.open = GON.get(k); else if (mo.has(k)) d.open = true; });
    for (const id of ['#bch-sc-cs', '#bch-sc-kieu', '#bch-sc-viec', '#bch-sc-chua']) $(id)?.addEventListener('change', locSc);
    locSc(); };
  // ---- ④ Bảng công theo ngày (dùng lại bảng xem cả ngày của Duyệt theo buổi; người bù từ HRM tô viền riêng)
  const [yy, mm] = month.split('-').map(Number), ngCuoi = `${month}-${String(new Date(yy, mm, 0).getDate()).padStart(2, '0')}`;
  const ngKey = (d) => `ngay:${d.replace(/-/g, '')}`, ngDays = () => { const a = []; for (let d = new Date(`${month}-01T00:00:00Z`); d.toISOString().slice(0, 10) <= ngCuoi; d.setUTCDate(d.getUTCDate() + 1)) a.push(d.toISOString().slice(0, 10)); return a; };
  const ve4 = () => { const i = $('#bch-ngay'); if (!i) return; i.min = `${month}-01`; i.max = ngCuoi;
    const ds = ngDays(), da = ds.filter((d) => xong.has(ngKey(d))).length, c = $('#bch-ng-du'), d = i.value;
    if (c) { c.checked = !!d && xong.has(ngKey(d)); c.disabled = !d || !can; }
    const o = $('#bch-ng-dem'); if (o) o.textContent = `Đã xem ${da}/${ds.length} ngày${BU?.ds?.length ? ` · đã bù ${BU.ds.length} ca từ HRM` : ''}`; };
  let ngLan = 0, ngCu = false;   // ngCu: bảng bước ④ cũ (vừa sửa ở khung bật lên của bước ③) → vào bước ④ thì vẽ lại
  const dungBang = async (host, d, moSua, onEdit) => { const [B, S, D] = await Promise.all([import('./pages/duyet_buoi_bang.js?v=2026.12.10.20'), import('./pages/duyet_buoi_sua.js?v=2026.12.10.20'), import('./dinh_bien_tinh.js?v=2026.12.10.20')]);
    if (!T4) T4 = await rpc('app_cv_thang', { p_month: month }).catch(() => null);
    if (!$('#bch-ng-css')) document.head.insertAdjacentHTML('beforeend', `<style id="bch-ng-css">${D.DB_CSS}${S.SUA_CSS}</style>`);
    const quan = [...new Map((T4 || []).map((x) => [x.branch_id, x.branch])).entries()].map(([id, name]) => ({ id, name }));
    return () => B.mountX2Board(host, { tab: 'duyet', all: true, ngay: d, quan, thang: { [month]: T4 }, bu: BU.ds || [], moSua: moSua ? { ...moSua, d } : null, onEdit }); };
  const veNgay = async (d, moSua = null) => {   // moSua = { rid, eid, opt }: mở luôn khung Sửa của người đó (nút Sửa web theo HRM ở bước ③)
 const host = $('#bch-ng-bang'); if (!host) return; ve4(); if (!d) { host.innerHTML = str(html`<div class="st-meta">Chọn ngày để xem bảng.</div>`); return; }
    if (!BU?.can) { host.innerHTML = str(html`<div class="st-meta" id="bch-ng-quyen">Bảng ngày chỉ Chủ / Quản lý tổng xem được (như trang Duyệt theo buổi).</div>`); return; }
    const lan = ++ngLan; host.innerHTML = str(html`<div class="st-meta">Đang tải bảng ngày ${dmy(d)}…</div>`);
    try { const mo = await dungBang(host, d, moSua, async () => { await docBu(); W = null; if (L) await dungL(L, null, false); });
      if (lan !== ngLan) return; ngCu = false; await mo();
    } catch (e) { if (lan === ngLan) host.innerHTML = str(html`<div class="alert error">Chưa tải được bảng ngày: ${e.message || e}</div>`); } };
  const docDs = async () => { DS = await selAll('employees', 'id, code, name, status').then((r) => (r || []).sort((a, b) => (a.status !== 'Đang làm') - (b.status !== 'Đang làm'))).catch(() => []); };   // cả người đã Ngừng làm (đang làm xếp trước)
  const docBu = async () => { BU = await rpc('app_bc_hrm_bu_ds', { p_month: month }).catch(() => null); };
  // ---- 5c Chốt bảng công tháng (tệp 302: chính là khoá lương tháng; bỏ tự khoá sau ngày 5) — bảng kiểm chỉ nhắc, không chặn
  const nayThang = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  const ve5c = () => { const o = $('#bch-5c'); if (!o) return;
    const thua = SC ? SC.lech.flatMap((p) => p.items).filter((i) => i.kieu === 'thua_hrm' && i.tt === 'mo').length : null;
    const buNg = new Set((BU?.ds || []).map((b) => b.e)).size, ds = ngDays(), daXem = ds.filter((d) => xong.has(ngKey(d))).length;
    const tich5 = PT ? P.hrm.flatMap((p) => p.items.filter((i) => !i.tm && xong.has(dyK(i.k)))) : [], thieu5 = PT ? tich5.filter((i) => PT.T.get(i.k)?.trang !== 'co').length : null;
    const choDuyet = (them.covers || []).filter((c) => !c.approved).length;
    const muc = [[thua === 0, thua == null ? 'Chưa so ca với file HRM (bước ①–③).' : thua ? `Còn ${thua} dòng "HRM có, web không" chưa xử lý (bước ③).` : 'Không còn dòng "HRM có, web không" chưa xử lý.'],
      [true, BU ? `Đã bù ${BU.ds.length} ca / ${buNg} người từ HRM vào web.` : 'Máy chủ chưa có phần bù ca từ HRM.'],
      [daXem === ds.length, `Đã xem bảng ngày ${daXem}/${ds.length} ngày (bước ④).`],
      [thieu5 === 0, thieu5 == null ? 'Chưa tải lại file HRM để kiểm tra phiếu (5b).' : thieu5 ? `Còn ${thieu5} phiếu đã tích mà file HRM chưa có (5b).` : `Phiếu đã tích: HRM đã có đủ ${tich5.length}.`],
      [!choDuyet, choDuyet ? `Còn ${choDuyet} dòng nghỉ / làm thay chưa duyệt (Duyệt theo buổi).` : 'Nghỉ / làm thay đã duyệt hết.']];
    const ds5 = html`<div class="bch-kt" id="bch-5c-kt">${muc.map(([ok, t]) => html`<div class="${ok ? 'bch-kt-ok' : 'bch-kt-con'}">${ok ? '✓' : '•'} ${t}</div>`)}</div>`;
    o.innerHTML = str(daChot ? html`<div class="alert ok" id="bch-5c-chot"><strong>Bảng công tháng ${ml} đã chốt.</strong> Không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này.
        ${them.chu ? html`<div style="margin-top:6px"><button type="button" class="btn sm secondary" id="bch-5c-mo">Mở lại</button></div>` : html`<div class="st-meta">Cần sửa thì nhờ Chủ mở lại.</div>`}</div>`
      : html`${kt?.mo ? html`<div class="alert warn" id="bch-5c-dangmo">Tháng này đã chốt, đang MỞ LẠI: ${kt.boi || ''} mở lúc ${luc(kt.luc)}, lý do: ${kt.ly_do}. Sửa xong bấm Chốt lại.</div>` : ''}${ds5}
        ${month >= nayThang ? html`<div class="st-meta" id="bch-5c-chua">Hết tháng ${ml} mới chốt được.</div>`
          : them.chu ? html`<div><button type="button" class="btn" id="bch-5c-chot-btn">${kt?.mo ? 'Chốt lại bảng công tháng' : 'Chốt bảng công tháng'} ${ml}</button></div>` : html`<div class="st-meta" id="bch-5c-chu">Chỉ Chủ chốt bảng công tháng.</div>`}`); };
  $('#bch-5c')?.addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'bch-5c-chot-btn') { const con = [...document.querySelectorAll('#bch-5c-kt .bch-kt-con')].map((x) => x.textContent.trim().replace(/^• /, ''));
      if (!window.confirm(`Chốt bảng công tháng ${ml}?\n\nChốt rồi thì không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này. Cần sửa thì Chủ bấm Mở lại.${con.length ? `\n\nCòn nhắc:\n- ${con.join('\n- ')}` : ''}`)) return;
      b.disabled = true; try { await rpc('app_luong_khoa', { p_month: month }); them.xongKt?.(`Đã chốt bảng công tháng ${ml}.`); } catch (e) { b.disabled = false; onErr?.(e.message); } return; }
    if (b.id === 'bch-5c-mo') { const d = dialog(html`<form class="stack" id="bch-mo-f" style="gap:10px"><h2 style="margin:0">Mở lại bảng công tháng ${ml}</h2><div>Mở rồi thì sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này. Sửa xong bấm Chốt lại ở đây.</div>
        <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div data-err></div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Mở lại</button></div></form>`);
      d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
      d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
        if (!w) { loi('Ghi lý do mở lại.'); return; } s.disabled = true;
        try { await rpc('app_luong_mo', { p_month: month, p_reason: w }); d.close(); d.remove(); them.xongKt?.(`Đã mở lại bảng công tháng ${ml}. Sửa xong nhớ bấm Chốt lại ở bước ⑤.`); } catch (e) { s.disabled = false; loi(e.message); } }); } });
  const veHet = () => { veHp(); veSc(); veXuat(); ve5b(); ve4(); ve5c(); veBuoc(); };
  const loiSc = (m) => { $('#bch-sc-loi2')?.remove(); sc.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-sc-loi2">${m}</div>`)); };
  const tich = async (k, v) => { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: v }); if (v) xong.add(k); else xong.delete(k);
    if (k[0] === 'd') for (const p of P.hrm) for (const i of p.items) if (dyK(i.k) === k) i.dy = v; };   // giữ cột ĐỒNG Ý LẬP của nút Tải Excel đúng
  const tichNhieu = async (ks, v) => { for (const k of ks) if (xong.has(k) !== v) await tich(k, v); };
  const xanhDem = (S) => (S ? S.lech.reduce((a, p) => a + (p.nx || 0), 0) : 0);
  // dùng một file Báo cáo lương (mới chọn hoặc đã lưu). Có lần so trước thì nhớ các dòng đã khớp (khoá kh:) để hiện xanh thay vì biến mất
  const dungL = async (l, o = null, nho = true) => {
    if (!W) { try { W = await rpc('app_bc_hrm_ca', { p_month: month }); } catch (e) { L = l; PT = phieuTrangThai(P, L, mau); scLoi = `máy chủ chưa trả được danh sách ca của web (${e.message})`; veHet(); return; } }
    const scCu = SC, x0 = xanhDem(scCu); L = l; tinhSc();
    const kh = nho ? nhoKhop(scCu, SC, xong) : [];
    if (kh.length) { const ds = [...kh]; await Promise.all(Array.from({ length: Math.min(6, ds.length) }, async () => { while (ds.length) { const k = ds.shift(); try { await tich(k, true); } catch (e) { /* không nhớ được thì dòng chỉ không hiện xanh */ } } })); tinhSc(); }
    veHet();
    if (o && SC) o.innerHTML = str(html`<div class="alert ok" id="${o.id}-ok">Đã dùng file mới: xanh thêm ${Math.max(0, xanhDem(SC) - x0)} dòng · còn ${SC.conLech} chỗ lệch ca · ${SC.conPhieu} dòng phiếu chưa tích.</div>`); };
  const chonLuong = async (f, o = null) => { if (!f) return;
    if (o) o.innerHTML = str(html`<div class="st-meta">Đang đọc file…</div>`);
    if (sc && !SC) sc.innerHTML = str(html`<div class="st-meta">Đang đọc file và so ca…</div>`);
    try { const l = docLuongHrm(await docTrang(f));
      if (l.thang.length && !l.thang.includes(month)) { L = null; SC = null; PT = null; baoSc(`File này là Báo cáo lương tháng ${l.thang.map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.`, 'bch-lech'); if (o) o.innerHTML = ''; veHp(); veXuat(); ve5b(); veBuoc(); return; }
      NL = await luu('luong', l, f.name, 1); veNho();
      await dungL(l, o);
    } catch (e) { L = null; SC = null; PT = null; baoSc(e.message); if (o) o.innerHTML = ''; veHp(); veXuat(); ve5b(); veBuoc(); } };
  $('#bch-fl')?.addEventListener('change', (ev) => chonLuong(ev.target.files?.[0]));
  $('#bch-fl2')?.addEventListener('change', (ev) => chonLuong(ev.target.files?.[0], $('#bch-tl-kq')));
  $('#bch-fl3')?.addEventListener('change', (ev) => chonLuong(ev.target.files?.[0], $('#bch-kt5-kq')));
  // tích ở bước ③: dấu dòng (data-lc) hoặc đồng ý lập phiếu (data-dy, có thể nhiều khoá) — lưu xong vẽ lại cả bước (giữ bộ lọc)
  sc?.addEventListener('change', async (ev) => { const b = ev.target.closest('input[data-lc], input[data-dy]'); if (!b) return; const v = b.checked; b.disabled = true;
    try { if (b.dataset.lc) await tich(b.dataset.lc, v); else await tichNhieu(b.dataset.dy.split(' ').filter(Boolean), v); tinhSc(); veHet(); }
    catch (e) { tinhSc(); veHet(); loiSc(e.message); } });
  // tệp 303: Bù vào web / Bỏ bù — xong thì đọc lại ca web + dấu bù rồi so lại (dòng HRM có web không thành dòng xanh "Đã bù vào web")
  const sauBu = async (m) => { await docBu(); W = null; if (L) await dungL(L, null, false); else veHet(); const o = $('#bch-sc-dau'); if (o) o.insertAdjacentHTML('afterbegin', str(html`<div class="alert ok" id="bch-bu-ok">${m}</div>`)); };
  sc?.addEventListener('click', async (ev) => { const bb = ev.target.closest('button[data-bu], button[data-bobu]'); if (!bb) return; ev.preventDefault();
    const k = bb.dataset.bu || bb.dataset.bobu, p = SC?.lech.find((x) => x.items.some((i) => i.k === k) || (x.cu || []).some((g) => g.bu?.k === k));
    const i = p?.items.find((x) => x.k === k), g = (p?.cu || []).find((x) => x.bu?.k === k), ai = p ? `${p.code} – ${p.name}` : '';
    if (bb.dataset.bu) { if (!i || !window.confirm(`Bù ${ai} vào ca ${i.ca} ${i.cs} ngày ${dmy(i.d)}?\n\nWeb ghi người này đi làm ca này: làm thêm, không x2, giờ theo HRM ${i.hrm.vao}–${i.hrm.ra}. Tiền của ca không đổi. Bấm nhầm thì Bỏ bù.`)) return;
      bb.disabled = true; try { await rpc('app_bc_hrm_bu', { p_month: month, p_k: k, p_emp: Number(p.e), p_date: i.d, p_cs: i.cs, p_shift: i.ca, p_in: i.hrm.vao, p_out: i.hrm.ra }); await sauBu(`Đã bù ${ai} vào ca ${i.ca} ${i.cs} ngày ${dmy(i.d)}.`); }
      catch (e) { bb.disabled = false; loiSc(`Chưa bù được: ${e.message}`); } return; }
    if (!g || !window.confirm(`Bỏ bù ${ai} ở ca ${g.ca} ${g.cs} ngày ${dmy(g.d)}?\n\nWeb bỏ người này khỏi nhân sự ca đó (như trước khi bù).`)) return;
    bb.disabled = true; try { await rpc('app_bc_hrm_bo_bu', { p_month: month, p_k: k }); await sauBu(`Đã bỏ bù ${ai} ở ca ${g.ca} ${g.cs} ngày ${dmy(g.d)}.`); } catch (e) { bb.disabled = false; loiSc(`Chưa bỏ bù được: ${e.message}`); } });
  // 10/12: Giữ phạt của HRM / của web (dòng đỏ phạt hai lần) — hai dấu loại trừ nhau
  sc?.addEventListener('click', async (ev) => { const bb = ev.target.closest('button[data-p2]'); if (!bb) return; ev.preventDefault();
    const [ben, id] = bb.dataset.p2.split(':'), k = `ph${ben === 'hrm' ? 'q' : 'w'}:${id}`, k2 = `ph${ben === 'hrm' ? 'w' : 'q'}:${id}`, bat = !xong.has(k);
    bb.disabled = true; try { if (bat && xong.has(k2)) await tich(k2, false); await tich(k, bat); } catch (e) { loiSc(e.message); } tinhSc(); veHet(); });
  // 10/12: Sửa web theo HRM — sang bước ④ đúng ngày, mở khung Sửa của người đó, điền sẵn giờ (và quán chuyển tới) theo chấm công HRM; anh xem rồi bấm Lưu
  sc?.addEventListener('click', async (ev) => { const bb = ev.target.closest('button[data-suaw]'); if (!bb) return; ev.preventDefault();
    const k = bb.dataset.suaw, p = SC?.lech.find((x) => x.items.some((i) => i.k === k)), i = p?.items.find((x) => x.k === k); if (!i?.web?.r) return;
    if (!T4) T4 = await rpc('app_cv_thang', { p_month: month }).catch(() => null);
    const opt = { i: i.hrm.vao, o: i.hrm.ra, why: 'Sửa theo chấm công HRM' };
    if (i.kieu === 'khac_cs') { const b = (T4 || []).find((x) => x.date === i.d && x.shift === i.web.ca && x.branch === i.hrm.cs);
      if (!b) { loiSc(`Chưa mở được: ca ${i.web.ca} ở ${i.hrm.cs} ngày ${dmy(i.d)} chưa có trên web (chưa chốt ca) — chốt ca đó trước, hoặc tích "Lấy theo HRM".`); return; }
      Object.assign(opt, { w: '2', toi: b.branch_id, kia: 'lam' }); }
    const ten = `${p.code || ''}${p.name ? ` – ${p.name}` : ''}`;
    const dlg = dialog(html`<div class="bch-pop-dau"><strong>Sửa web theo HRM · ${ten} · ${dmy(i.d)} · ca ${i.web.ca}</strong><button type="button" class="btn sm secondary" data-dong>Đóng</button></div>
      <div class="st-meta">Khung Sửa của người này đã mở sẵn, giờ điền theo chấm công HRM. Xem lại rồi bấm Lưu — lưu xong khung tự đóng, bước ③ so lại.</div><div class="bch-pop-bang" style="margin-top:8px"><div class="st-meta">Đang tải ca ngày ${dmy(i.d)}…</div></div>`);
    dlg.classList.add('bch-dlg'); dlg.id = 'bch-pop'; dlg.querySelector('[data-dong]').addEventListener('click', () => dlg.close());
    const host = dlg.querySelector('.bch-pop-bang');
    if (!BU?.can) { host.innerHTML = str(html`<div class="st-meta">Bảng ngày chỉ Chủ / Quản lý tổng sửa được (như trang Duyệt theo buổi).</div>`); return; }
    try { const mo = await dungBang(host, i.d, { rid: i.web.r, eid: Number(p.e), opt }, async () => { ngCu = true; dlg.close(); await docBu(); W = null; if (L) await dungL(L, null, false); else veHet();
        $('#bch-sc-dau')?.insertAdjacentHTML('afterbegin', str(html`<div class="alert ok" id="bch-suaw-ok">Đã sửa web theo chấm công HRM: ${ten} ngày ${dmy(i.d)}.</div>`)); });
      if (dlg.open) await mo(); } catch (e) { host.innerHTML = str(html`<div class="alert error">Chưa tải được bảng ngày: ${e.message || e}</div>`); } });
  // ④: chọn ngày / lùi / tới; tích "Ngày này đã đủ người"
  const doiNgay = (d) => { const i = $('#bch-ngay'); if (!i || !d || d < `${month}-01` || d > ngCuoi) return; i.value = d; veNgay(d); };
  const cong1 = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  $('#bch-ngay')?.addEventListener('change', (ev) => veNgay(ev.target.value));
  $('#bch-ng-lui')?.addEventListener('click', () => doiNgay(cong1($('#bch-ngay').value || `${month}-02`, -1)));
  $('#bch-ng-toi')?.addEventListener('click', () => doiNgay($('#bch-ngay').value ? cong1($('#bch-ngay').value, 1) : `${month}-01`));
  $('#bch-ng-du')?.addEventListener('change', async (ev) => { const d = $('#bch-ngay')?.value, c = ev.target; if (!d) return; c.disabled = true;
    try { await tich(ngKey(d), c.checked); } catch (e) { c.checked = !c.checked; onErr?.(e.message); } c.disabled = false; ve4(); ve5c(); veBuoc(); });
  sc?.addEventListener('click', async (ev) => { const kn = ev.target.closest('button[data-kt-nv]'); if (kn) { ev.preventDefault(); ktMo(null, Number(kn.dataset.ktNv), kn.dataset.ktCong !== '0'); return; }
    const tim = (id) => (them.khoan || []).find((x) => String(x.id) === String(id));
    const ks = ev.target.closest('button[data-kt-sua]'); if (ks) { ev.preventDefault(); const k = tim(ks.dataset.ktSua); if (k) ktMo(k); return; }
    const kx = ev.target.closest('button[data-kt-xoa]'); if (kx) { ev.preventDefault(); const k = tim(kx.dataset.ktXoa); if (!k || !window.confirm(`Xoá phiếu ${k.cong ? 'cộng' : 'trừ'} ${vnd(k.tien)}đ (${k.ly_do})?`)) return; kx.disabled = true;
      try { await rpc('app_bc_hrm_khoan_del', { p_id: k.id }); them.xongKt?.('Đã xoá phiếu.'); } catch (e) { kx.disabled = false; onErr?.(e.message); } return; }
    const b = ev.target.closest('button[data-lc-het]'); if (!b) return; b.disabled = true;
    try { await tichNhieu([...b.closest('.bch-p').querySelectorAll('input[data-lc]:not(:checked):not(:disabled)')].map((i) => i.dataset.lc), true); } catch (e) { loiSc(e.message); }
    tinhSc(); veHet(); });
  $('#bch-nv')?.addEventListener('input', locSc);
  const doiBuoc = (n, cuon = false) => { n = /^[1-5]$/.test(String(n)) ? String(n) : '1';
    $$('#bch > .bch-s').forEach((x) => { x.hidden = x.id !== `bch-s${n}`; });
    $$('#bch-buoc a[data-b]').forEach((a) => { if (a.dataset.b === n) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    try { sessionStorage.setItem(`bch-buoc:${month}`, n); } catch (e) { /* không nhớ được thì thôi */ }
    if (n === '4' && ngCu) { const d = $('#bch-ngay')?.value; if (d) veNgay(d); else ngCu = false; }
    if (cuon) $('#bch-buoc')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#bch-buoc')?.addEventListener('click', (ev) => { const a = ev.target.closest('a[data-b]'); if (!a) return; ev.preventDefault(); doiBuoc(a.dataset.b); });
  $('#bch')?.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-den]'); if (!b) return; ev.preventDefault(); doiBuoc(b.dataset.den, true); });
  doiBuoc((() => { try { return sessionStorage.getItem(`bch-buoc:${month}`); } catch (e) { return null; } })() || '1');
  // Bảng chấm công (không bắt buộc, nhiều file): gộp, bỏ dòng trùng; nhầm file / nhầm tháng thì báo và coi như chưa chọn
  $('#bch-fc')?.addEventListener('change', async (ev) => { const fs = [...(ev.target.files || [])], o = $('#bch-cc-kq'); if (!fs.length) return;
    try { const thay = new Set(), ds = [], th = new Set();
      for (const f of fs) { const c = docChamCongHrm(await docTrang(f)); c.thang.forEach((t) => th.add(t));
        for (const r of c.ca) { const k = [r.ma, r.d, r.cs, r.tenCa, r.tg, r.quen, r.vao, r.ra].join('|'); if (!thay.has(k)) { thay.add(k); ds.push(r); } } }
      if (th.size && !th.has(month)) throw new Error(`File này là Bảng chấm công tháng ${[...th].sort().map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.`);
      CC = ds.filter((r) => r.d.startsWith(month));
      NC = await luu('cc', CC, '', fs.length); ccOk(fs.length);
    } catch (e) { CC = null; if (NC) { NC = null; nhoXoa(month, 'cc').catch(() => null); } if (o) o.innerHTML = str(html`<div class="alert error" id="bch-cc-loi">${e.message}</div>`); }
    veNho(); if (L && W) await dungL(L, null, false); });
  // Xoá file đã lưu: máy chủ xoá, trang về như chưa chọn file
  $('#bch-nho')?.addEventListener('click', async (ev) => { const b = ev.target.closest('#bch-nho-xoa'); if (!b) return; b.disabled = true;
    try { await nhoXoa(month, 'luong'); await nhoXoa(month, 'cc'); } catch (e) { b.disabled = false; luuLoi(e.message); return; }
    L = null; CC = null; NL = null; NC = null; SC = null; PT = null; scLoi = ''; luuLoi('');
    if (sc) sc.innerHTML = ''; const o = $('#bch-cc-kq'); if (o) o.innerHTML = ''; for (const s of ['#bch-fl', '#bch-fc', '#bch-fl2', '#bch-fl3']) { const i = $(s); if (i) i.value = ''; }
    veNho(); veHet(); });
  // Mở trang: tháng này đã có file lưu trên máy chủ thì dùng luôn (trừ khi anh đã kịp chọn file mới, hoặc đã sang trang khác)
  (async () => { const [r] = await Promise.all([nhoDoc(month), docBu(), docDs()]); veHet(); if (!r || !goc || $('#bch-fl') !== goc || L || CC) return;
    if (Array.isArray(r.cc?.data)) { CC = r.cc.data; NC = r.cc; ccOk(r.cc.n); }
    if (r.luong?.data) { NL = r.luong; if (sc) sc.innerHTML = str(html`<div class="st-meta">Đang so ca…</div>`); veNho(); await dungL(r.luong.data); } else veNho(); })();
  // ---- Phiếu cộng / trừ thêm (tệp 299): mở từ khung người ở bước ③; thêm mới thì tự tích đồng ý (anh thêm là muốn lập); xong tải lại trang
  const ktMo = (k, e0 = null, cong0 = true) => { const ds = [...(them.nguoi || [])].sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true })), [y, m] = month.split('-').map(Number), cuoi = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
    const nay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ngay = k?.d || (nay.startsWith(month) ? nay : cuoi), cong = k ? k.cong : cong0;
    const d = dialog(html`<form class="stack" id="bch-kt-f" style="gap:10px"><h2 style="margin:0">${k ? 'Sửa phiếu cộng / trừ' : cong ? 'Thêm phiếu cộng' : 'Thêm phiếu trừ'}</h2>
      <label class="field"><span>Nhân viên</span><select class="input" name="emp"><option value="">— chọn nhân viên —</option>${ds.map((r) => html`<option value="${r.employee_id}" ${Number(k ? k.e : e0) === Number(r.employee_id) ? 'selected' : ''}>${r.code} – ${r.name}</option>`)}</select></label>
      <div class="toolbar" style="gap:16px"><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="1" ${cong ? 'checked' : ''}> Cộng tiền</label><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="0" ${!cong ? 'checked' : ''}> Trừ tiền</label></div>
      <label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" min="${month}-01" max="${cuoi}" value="${ngay}"></label>
      <label class="field"><span>Tính vào lương cơ sở</span><select class="input" name="cs"><option value="">— chọn cơ sở —</option>${CS_TAY.map((c) => html`<option value="${c}" ${k?.cs === c ? 'selected' : ''}>${c}</option>`)}</select></label>
      <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${k ? vnd(k.tien) : ''}"></label>
      <label class="field"><span>Nội dung (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${k?.ly_do || ''}"></label><div data-err></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    const dong = () => { d.close(); d.remove(); }, f = d.querySelector('form'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
    d.querySelector('[data-x]').addEventListener('click', dong);
    f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
    f.addEventListener('submit', async (ev) => { ev.preventDefault(); const b = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), ld = f.ly_do.value.trim();
      if (!f.emp.value) { loi('Chọn nhân viên.'); return; } if (!f.ngay.value || !f.ngay.value.startsWith(month)) { loi(`Chọn ngày trong tháng ${ml}.`); return; } if (!f.cs.value) { loi('Chọn cơ sở.'); return; }
      if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi nội dung.'); return; }
      b.disabled = true;
      try { const r = await rpc('app_bc_hrm_khoan_save', { p_id: k ? k.id : null, p_emp: Number(f.emp.value), p_ngay: f.ngay.value, p_cs: f.cs.value, p_cong: f.cong.value === '1', p_tien: tien, p_ly_do: ld });
        if (!k && r?.id != null) await tich(dyK(`kt:${r.id}`), true).catch(() => null);
        dong(); them.xongKt?.(k ? 'Đã sửa phiếu.' : 'Đã thêm phiếu — đã tích, sẽ vào file nhập HRM.'); }
      catch (e) { b.disabled = false; loi(e.message); } }); };
  $('#bch-fm')?.addEventListener('change', async (ev) => { const fs = [...(ev.target.files || [])]; if (!fs.length) return;
    try { const m = {}; for (const f of fs) Object.assign(m, docMauHrm(Object.values(await docTrang(f))[0] || [])); mau = m; nMau = fs.length; tinhSc(); veHet(); }
    catch (e) { mau = {}; nMau = 0; tinhSc(); veHet(); kq.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-mloi">${e.message}</div>`)); } });
  kq?.addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b || !F || khoa()) return; b.disabled = true;
    try { const X = await xlsx();
      if (b.dataset.tai != null) { const f = F.files[Number(b.dataset.tai)]; taiVe(new Blob([X.write(sach(X, f), { type: 'array', bookType: 'xlsx' })], { type: LOAI_XLSX }), f.ten); }
      else if (b.id === 'bch-zip') { await loadScript('lib/jszip-3.10.1/jszip.min.js'); const zip = new window.JSZip();
        for (const f of F.files) zip.file(f.ten, X.write(sach(X, f), { type: 'array', bookType: 'xlsx' }));
        taiVe(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `Phieu-HRM-${month}.zip`); }
    } catch (e) { kq.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-xloi2">${e.message}</div>`)); }
    b.disabled = false; });
  veHet();
}

// Trang tính "VIEC_HRM" cho nút Tải Excel
export const hrmXls = (P) => ({ name: 'VIEC_HRM', rows: [['MÃ NV', 'TÊN', 'LOẠI', 'NGÀY', 'CƠ SỞ', 'CA', 'NỘI DUNG', 'SỐ TIỀN', 'GHI CHÚ', 'TRẢ TIỀN MẶT', 'ĐỒNG Ý LẬP'],
  ...P.hrm.concat(P.tm).flatMap((p) => p.items.map((i) => [p.code, p.name, LOAI[i.loai][0], i.date, i.branch, i.shift || '', i.text, i.tien || '', i.sub || '', p.tienMat || i.tm ? 'Có' : '', i.dy ? 'Có' : '']))] });
