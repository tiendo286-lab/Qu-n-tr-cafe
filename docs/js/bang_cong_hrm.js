// Bảng công › thẻ ① "Việc cần làm trên HRM" (anh Tiến chốt 09/12/2026). Danh sách dựng ở bang_cong_hrm_tinh.js; dấu "đã làm" lưu máy chủ (tệp 296).
// Khung "Xuất file nhập HRM": đọc file Báo cáo lương + file mẫu của HRM NGAY TRÊN MÁY (không gửi lên máy chủ, không lưu lương / email), làm file phiếu cộng / trừ tiền theo mẫu HRM.
// Anh Tiến chốt 09/12: SO CA TRƯỚC (Bước 1, bang_cong_hrm_ca*.js, tệp 297), phiếu cộng / trừ SAU (Bước 2); còn chỗ lệch ca chưa xử lý thì KHOÁ không cho tải file phiếu.
import { soCaDau, soCaDemNguoi, soCaHtml, soCaKhung } from './bang_cong_hrm_ca.js?v=2026.12.09.13';
import { docChamCongHrm, soCaHrm } from './bang_cong_hrm_ca_tinh.js?v=2026.12.09.13';
import { gopKhoan, gopNghi, soNghiHrm } from './bang_cong_hrm_nghi_tinh.js?v=2026.12.09.13';
import { nhoDoc, nhoGhi, nhoXoa } from './bang_cong_hrm_nho.js?v=2026.12.09.13';
import { docLuongHrm, docMauHrm, fileHrm } from './bang_cong_hrm_tinh.js?v=2026.12.09.13';
import { xlsx } from './excel.js?v=2026.12.09.13';
import { rpc } from './sb.js?v=2026.12.09.13';
import { dmy } from './tien.js?v=2026.12.09.13';
import { $, $$, dialog, html, loadScript, str } from './ui.js?v=2026.12.09.13';

const LOAI = { x2: ['Cộng x2', 'ok'], tru: ['Trừ', 'tru'], phat: ['Phạt', 'tru'], am: ['Trừ âm tiền', 'tru'], tc: ['Phụ cấp thông ca', 'info'], tay_c: ['Cộng nhập tay', 'ok'], tay_t: ['Trừ nhập tay', 'tru'] };
const CS_TAY = ['LHP', 'ĐK', 'HS', 'LL', 'LLB'];

const dong = (i, can) => html`<label class="bch-i${i.tm ? ' bch-tm' : ''}" data-k="${i.k}" data-cs="${(i.branches || [i.branch]).join('|')}" data-xong="${i.xong ? 1 : 0}">
    ${i.tm ? html`<span class="bch-o" aria-hidden="true">–</span>` : html`<input type="checkbox" class="check" data-k="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã làm trên HRM">`}
    <span class="bch-t"><span class="bch-l"><span class="pill bch-${LOAI[i.loai][1]}">${LOAI[i.loai][0]}</span> <strong>${i.text}</strong></span>
      <span class="bch-n">${dmy(i.date)} · <b>${i.branch}</b>${i.shift ? ` · ca ${i.shift}` : ''}</span>
      ${i.sub ? html`<span class="st-meta">${i.sub}</span>` : ''}</span></label>`;

const nguoi = (p, can) => { const v = p.items.filter((i) => !i.tm), x = v.filter((i) => i.xong).length;
  return html`<div class="bch-p" data-emp="${p.employee_id}"><div class="bch-ph"><strong>${p.code} – ${p.name}</strong><span class="st-meta" data-dem>${v.length ? `${x}/${v.length} đã làm` : ''}</span></div>${p.items.map((i) => dong(i, can))}</div>`; };

// Khoản cộng / trừ NHẬP TAY (tệp 299): K = app_bc_hrm_khoan(tháng) hoặc null (máy chủ chưa có → ẩn cả khối); nguoi = người trong Bảng công để ghi mã – tên
const khoanHtml = (K, nguoi, can) => { const nv = new Map((nguoi || []).map((r) => [Number(r.employee_id), r]));
  return html`<div id="bch-kt" class="stack" style="gap:6px"><div class="toolbar" style="justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">Khoản cộng / trừ nhập tay <span class="st-meta" id="bch-kt-so">(${K.length})</span></h3>
      ${can ? html`<button type="button" class="btn sm" id="bch-kt-them">+ Thêm khoản</button>` : ''}</div>
    <div class="st-meta">Khoản lẻ anh muốn cộng hoặc trừ thêm cho một người, ví dụ tiền mở cửa sớm. Nhập ở đây là tự vào danh sách phiếu và file nhập HRM ở Bước 2.</div>
    ${K.map((k) => { const r = nv.get(Number(k.e)); return html`<div class="bch-f bch-kt-i" data-kt="${k.id}"><span><span class="pill bch-${k.cong ? 'ok' : 'tru'}">${k.cong ? 'Cộng' : 'Trừ'}</span> <strong>${r ? `${r.code} – ${r.name}` : `Nhân viên #${k.e}`}</strong> · ${dmy(k.d)} · ${k.cs} · <strong>${(Number(k.tien) || 0).toLocaleString('vi-VN')}đ</strong> · ${k.ly_do}</span>
      ${can ? html`<span style="display:flex;gap:6px;flex:0 0 auto"><button type="button" class="btn sm secondary" data-kt-sua="${k.id}">Sửa</button><button type="button" class="btn sm secondary" data-kt-xoa="${k.id}">Xoá</button></span>` : ''}</div>`; })}</div>`; };

export function hrmHtml(P, X, ml, them = {}) {
  const can = !!X?.can_tick, cs = [...new Set(P.hrm.flatMap((p) => p.items.flatMap((i) => i.branches || [i.branch])))].filter(Boolean).sort();
  return html`<section class="card stack" id="bch" style="gap:10px">
    <div class="toolbar" style="justify-content:space-between;gap:8px;align-items:flex-start"><div><h2 style="margin:0">Việc cần làm trên HRM tháng ${ml}</h2>
      <div class="st-meta">Bước 1: đối soát chấm công web ↔ HRM để kiểm tra trước. Bước 2 (phiếu cộng / trừ tiền) làm sau cùng.</div></div>
      <strong id="bch-dem" style="white-space:nowrap">${P.daXong}/${P.tong} đã làm</strong></div>
    ${!X ? html`<div class="alert warn" id="bch-cu">Máy chủ chưa cập nhật phần này: chưa có phụ cấp thông ca và chưa tích "đã làm" được.</div>` : ''}
    ${soCaKhung(ml)}
    ${Array.isArray(them.khoan) ? khoanHtml(them.khoan, them.nguoi, can) : ''}
    <details id="bch-b2"><summary><h3 style="display:inline;margin:0">Bước 2 — Phiếu cộng / trừ tiền</h3> <span class="st-meta">làm sau cùng, khi chấm công đã khớp</span></summary><div class="stack" style="gap:10px;padding-top:6px">
    <div class="st-meta">Mỗi dòng là một phiếu cần có trên HRM. Phiếu ghi cơ sở nào thì cộng / trừ vào lương cơ sở đó. Bấm "Xuất file nhập HRM" để web tính sẵn tiền và làm file cho anh nhập một lần.</div>
    <div class="st-meta" id="bch-loai">${P.dem.x2} cộng x2 · ${P.dem.tru} trừ người nghỉ · ${P.dem.phat} phạt bỏ ca · ${P.dem.am} trừ âm tiền · ${P.dem.tc} phụ cấp thông ca${P.dem.tay ? ` · ${P.dem.tay} khoản nhập tay` : ''}</div>
    <details id="bch-x"><summary>Xuất file nhập HRM</summary><div class="stack" style="gap:12px;padding:8px 0 4px">
      <div class="st-meta" id="bch-x1">Web dùng file Báo cáo lương anh đã chọn ở Bước 1 để lấy lương giờ tính tiền x2 và xem phiếu nào HRM đã có (không làm trùng).</div>
      <label class="bch-xb"><strong>File mẫu phiếu cộng / trừ tiền tải từ HRM <span class="st-meta">(không bắt buộc)</span></strong>
        <span class="st-meta">Để web điền email nhân viên giống HRM. Mỗi chi nhánh một file mẫu là đủ, chọn nhiều file một lúc được.</span>
        <input type="file" id="bch-fm" accept=".xlsx,.xls" multiple></label>
      <div id="bch-xkq" class="stack" style="gap:8px"></div></div></details>
    <div class="toolbar bch-loc" style="gap:8px;flex-wrap:wrap"><input class="input sm" id="bch-q" type="search" placeholder="Tìm tên / mã" autocomplete="off" style="flex:1 1 160px;min-width:0">
      <select class="input sm" id="bch-cs" aria-label="Cơ sở" style="flex:0 1 auto"><option value="">Mọi cơ sở</option>${cs.map((c) => html`<option value="${c}">${c}</option>`)}</select>
      <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" class="check" id="bch-chua"> Chỉ hiện chưa làm</label></div>
    <div id="bch-ds">${P.hrm.length ? P.hrm.map((p) => nguoi(p, can)) : html`<div class="st-meta">Tháng này không có phiếu nào cần lập trên HRM.</div>`}</div>
    <div class="st-meta" id="bch-rong" hidden>Không có dòng nào khớp.</div>
    ${P.tm.length ? html`<details id="bch-tmh"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">Người trả lương tiền mặt / người ngoài (${P.tm.length}) — không lập trên HRM</summary>${P.tm.map((p) => nguoi({ ...p, items: p.items.map((i) => ({ ...i, tm: true })) }, false))}</details>` : ''}
    </div></details>
  </section>
  <style>
    .bch-p { border: 1px solid var(--line-soft); border-radius: 12px; padding: 8px 10px; margin-bottom: 8px; }
    .bch-ph { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-bottom: 4px; }
    .bch-i { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px dashed var(--line-soft); cursor: pointer; min-width: 0; }
    .bch-i input { margin-top: 2px; flex: 0 0 auto; width: 22px; height: 22px; }
    .bch-o { width: 22px; text-align: center; color: var(--ink-2); flex: 0 0 auto; }
    .bch-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
    .bch-i[data-xong="1"] .bch-t { opacity: .55; } .bch-i[data-xong="1"] strong { text-decoration: line-through; }
    .bch-tm .bch-t { opacity: .7; } .bch-tm { cursor: default; }
    #bch-x { border: 1px solid var(--line-soft); border-radius: 12px; padding: 0 10px; } #bch-x[open] { padding-bottom: 8px; }
    #bch-x > summary { cursor: pointer; font-weight: 700; min-height: 40px; line-height: 40px; }
    .bch-xb { display: flex; flex-direction: column; gap: 4px; min-width: 0; } .bch-xb input { max-width: 100%; min-width: 0; }
    .bch-f { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px dashed var(--line-soft); min-width: 0; }
    .bch-f > span { min-width: 0; overflow-wrap: anywhere; } .bch-th { padding: 4px 0; border-top: 1px dashed var(--line-soft); overflow-wrap: anywhere; }
    #bch-b2 { border-top: 2px solid var(--line-soft); padding-top: 4px; } #bch-b2 > summary { cursor: pointer; min-height: 44px; line-height: 44px; }
    .bch-so { display: grid; grid-template-columns: 22px 88px minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr); gap: 4px 12px; align-items: start; }
    .bch-c { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow-wrap: anywhere; } .bch-ng { font-weight: 700; white-space: nowrap; }
    .bch-nh { font-size: 11px; letter-spacing: .05em; text-transform: uppercase; color: var(--ink-2); font-weight: 700; } .bch-0 > span:last-child { color: var(--ink-2); font-style: italic; }
    .bch-vi { font-size: 13px; } .bch-mt { color: #991b1b; } .bch-x2g { color: #166534; font-weight: 700; } .bch-dq { color: #6b21a8; font-weight: 700; font-size: 13px; }
    .bch-pk { border-top: 1px dashed var(--line-soft); margin-top: 4px; } .bch-pk > summary { cursor: pointer; min-height: 40px; line-height: 40px; color: var(--ink-2); font-size: 13px; } .bch-kr { padding: 8px 0; border-top: 1px dashed var(--line-soft); } #bch-ng-khong .bch-mt { color: inherit; } .bch-so[data-xong="1"] .bch-c, .bch-so[data-xong="1"] .bch-ng { opacity: .55; }
    @media (max-width: 640px) { .bch-so { grid-template-columns: 22px minmax(0, 1fr) minmax(0, 1fr); } .bch-so .bch-ng, .bch-so .bch-le { grid-column: 2 / -1; } .bch-so .bch-w { grid-column: 2; } .bch-so .bch-h { grid-column: 3; } }
    #bch [hidden] { display: none !important; }
    .pill.bch-canh { background: #fef3c7; color: #92400e; }
    .pill.bch-ok { background: #dcfce7; color: #166534; } .pill.bch-tru { background: #fee2e2; color: #991b1b; } .pill.bch-info { background: #dbeafe; color: #1e40af; }
  </style>`;
}

const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN');
// Đọc mọi trang của một file Excel → { tên trang: mảng dòng }
async function docTrang(file) {
  const X = await xlsx(); let wb;
  try { wb = X.read(await file.arrayBuffer(), { type: 'array', raw: false }); } catch (e) { throw new Error(`Không mở được file "${file.name}": ${e.message}`); }
  return Object.fromEntries(wb.SheetNames.map((n) => [n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, raw: false })]));
}
const sach = (X, f) => { const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(f.rows); ws['!cols'] = [12, 30, 24, 14, 12, 16, 16, 14, 12, 60].map((wch) => ({ wch })); X.utils.book_append_sheet(wb, ws, f.sheet); return wb; };
const taiVe = (blob, ten) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const LOAI_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Kết quả sau khi chọn file: từng file sẽ tải, phiếu bỏ qua, phiếu anh phải tự lập
function xuatHtml(F, nMau, khoa) {
  const tong = F.files.reduce((a, f) => a + f.so, 0), khongMail = F.files.reduce((a, f) => a + f.rows.slice(1).filter((d) => !d[1]).length, 0);
  return html`${khoa ? html`<div class="alert error" id="bch-khoa">${khoa.n ? `Chưa tải được file phiếu: còn ${khoa.n} chỗ lệch ca chưa xử lý ở Bước 1. Sửa trên HRM rồi chọn lại file, hoặc tích "để nguyên" những chỗ anh cố ý giữ.` : `Chưa tải được file phiếu vì chưa so ca được: ${khoa.loi}`}</div>` : ''}
    ${tong ? html`<div><strong id="bch-xt">${tong} phiếu trong ${F.files.length} file</strong> <span class="st-meta">— mỗi chi nhánh một file phiếu cộng, một file phiếu trừ; mỗi phiếu một dòng.</span></div>
      <div id="bch-fs">${F.files.map((f, i) => html`<div class="bch-f" data-loai="${f.loai}" data-cs="${f.cs}"><span><span class="pill bch-${f.loai === 'cong' ? 'ok' : 'tru'}">${f.loai === 'cong' ? 'Phiếu cộng' : 'Phiếu trừ'}</span> <strong>${f.cs}</strong> · ${f.so} phiếu · ${vnd(f.tong)}đ</span>
        <button type="button" class="btn sm secondary" data-tai="${i}" ${khoa ? 'disabled' : ''}>Tải</button></div>`)}</div>
      <div class="toolbar" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="bch-zip" ${khoa ? 'disabled' : ''}>Tải cả ${F.files.length} file (.zip)</button></div>`
    : html`<div class="alert warn" id="bch-het">Không còn phiếu nào cần đưa vào file.</div>`}
    ${F.bo.xong || F.bo.daCo ? html`<div class="st-meta" id="bch-bo">Không đưa vào file: ${[F.bo.daCo ? `${F.bo.daCo} phiếu HRM đã có` : '', F.bo.xong ? `${F.bo.xong} phiếu anh đã tích "đã làm"` : ''].filter(Boolean).join(' · ')}.</div>` : ''}
    ${tong && khongMail ? html`<div class="st-meta" id="bch-mail">${khongMail} phiếu chưa có email${nMau ? ' (người đó không nằm trong các file mẫu anh đã chọn)' : ' (anh chưa chọn file mẫu)'}. Nếu HRM báo thiếu email thì chọn thêm file mẫu của chi nhánh còn thiếu.</div>` : ''}
    ${F.thieu.length ? html`<details id="bch-thieu" open><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">${F.thieu.length} phiếu web chưa làm file được — anh tự lập trên HRM</summary>
      ${F.thieu.map((i) => html`<div class="bch-th" data-k="${i.k}"><strong>${i.code} – ${i.name}</strong> · ${dmy(i.date)} · ${i.branch}${i.shift ? ` · ca ${i.shift}` : ''} · ${i.text} <span class="st-meta">— ${i.vi}</span></div>`)}</details>` : ''}
    ${tong ? html`<div class="st-meta">Cách nhập: trên HRM mở phần phiếu cộng tiền (hoặc trừ tiền) của từng chi nhánh, chọn thêm bằng file Excel rồi chọn file của đúng chi nhánh đó. Lần đầu anh nhập thử một file ít phiếu trước. Nhập xong, xuất lại Báo cáo lương và chọn lại ở Bước 1: phiếu nào HRM đã có web tự bỏ ra.</div>` : ''}`;
}

// them = { nguoi: người trong Bảng công (employee_id, code, name), xong: mọi khoá đã tích của tháng, can: được tích hay không }
export function hrmMount(P, month, ml, onErr, them = {}) {
  let L = null, mau = {}, nMau = 0, F = null, W = null, SC = null, scLoi = '', CC = null;   // CC = các dòng Bảng chấm công (null = chưa chọn)
  let NL = null, NC = null;   // file đang lưu trên máy chủ: { ten, n, at, by }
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
  const can = !!them.can, xongLc = new Set((them.xong || []).filter((k) => /^(lc|ngx|x2x|kt):/.test(String(k))));
  const kq = $('#bch-xkq'), sc = $('#bch-sc-kq');
  const baoSc = (m, id = 'bch-xloi') => { if (sc) sc.innerHTML = str(html`<div class="alert error" id="${id}">${m}</div>`); };
  // Khoá file phiếu: đã chọn file mà chưa so được ca, hoặc còn chỗ lệch ca chưa xử lý (anh Tiến chốt 09/12)
  const khoa = () => (!L ? null : scLoi ? { loi: scLoi } : !SC ? { loi: 'chưa so xong.' } : SC.conLech ? { n: SC.conLech } : null);
  const veXuat = () => { if (!kq) return;
    if (!L) { F = null; kq.innerHTML = str(html`<div class="st-meta" id="bch-cho">${nMau ? `Đã đọc ${nMau} file mẫu (${Object.keys(mau).length} nhân viên). ` : ''}Anh chọn file Báo cáo lương ở Bước 1 trước.</div>`); return; }
    F = fileHrm(P, L, mau); kq.innerHTML = str(xuatHtml(F, nMau, khoa())); };
  // so ca xong thì gộp luôn nghỉ (trừ lương / phạt) và x2 vào khung từng người — anh Tiến 09/12: xem một người là xong, không tách phần riêng
  const tinhSc = () => { SC = null; scLoi = ''; try { SC = gopNghi(soCaHrm(W, L, { thang: month, nguoi: them.nguoi || [], xong: [...xongLc], cc: CC }), soNghiHrm(them.covers || [], them.nguoi || [], L, CC, { tmCover: them.tmCover || [] }), xongLc);
    gopKhoan(SC, them.khoan || [], them.nguoi || [], L, xongLc); SC.coKhoan = Array.isArray(them.khoan); } catch (e) { SC = null; scLoi = e.message; } };
  const locSc = () => {
    const cs = $('#bch-sc-cs')?.value || '', kieu = $('#bch-sc-kieu')?.value || '', chua = $('#bch-sc-chua')?.checked; let con = 0;
    $$('#bch-sc-ds .bch-p').forEach((p) => { let thay = 0;
      p.querySelectorAll('.bch-i').forEach((i) => { const v = (!cs || i.dataset.cs === cs) && (!kieu || i.dataset.kieu === kieu) && (!chua || i.dataset.xong !== '1'); i.hidden = !v; if (v) thay += 1; });
      p.hidden = !thay; con += thay; });
    const r = $('#bch-sc-rong'); if (r) r.hidden = !!con || !$$('#bch-sc-ds .bch-p').length;
  };
  const veSc = () => { if (!sc) return;
    if (scLoi) { baoSc(`Chưa so ca được: ${scLoi}`, 'bch-sc-loi'); return; }
    sc.innerHTML = str(soCaHtml(SC, can));
    $('#bch-sc-cs')?.addEventListener('change', locSc); $('#bch-sc-kieu')?.addEventListener('change', locSc); $('#bch-sc-chua')?.addEventListener('change', locSc); };
  // sau khi tích / bỏ tích "để nguyên": tính lại, sửa tại chỗ (giữ bộ lọc), cập nhật khoá ở Bước 2
  const capNhatSc = () => { tinhSc(); if (scLoi || !$('#bch-sc-dau')) { veSc(); veXuat(); return; }
    $('#bch-sc-dau').innerHTML = str(soCaDau(SC));
    for (const p of SC.lech) { const el = sc.querySelector(`.bch-p[data-emp="${p.e}"]`); if (!el) continue;
      el.querySelector('[data-dem]').textContent = soCaDemNguoi(p.items); const b = el.querySelector('[data-lc-het]'); if (b) b.hidden = !p.items.some((i) => !i.xong);
      for (const i of p.items) { const d = el.querySelector(`.bch-i[data-k="${i.k}"]`); if (d) { d.dataset.xong = i.xong ? '1' : '0'; d.querySelector('input').checked = i.xong; } } }
    locSc(); veXuat(); };
  const loiSc = (m) => { $('#bch-sc-loi2')?.remove(); sc.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-sc-loi2">${m}</div>`)); };
  const tich = async (k, v) => { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: v }); if (v) xongLc.add(k); else xongLc.delete(k); };
  const dungL = async (l) => {
    if (!W) { try { W = await rpc('app_bc_hrm_ca', { p_month: month }); } catch (e) { L = l; scLoi = `máy chủ chưa trả được danh sách ca của web (${e.message})`; veSc(); veXuat(); return; } }
    L = l; tinhSc(); veSc(); veXuat(); };
  $('#bch-fl')?.addEventListener('change', async (ev) => { const f = ev.target.files?.[0]; if (!f) return; L = null; SC = null; scLoi = ''; veXuat();
    if (sc) sc.innerHTML = str(html`<div class="st-meta">Đang đọc file và so ca…</div>`);
    try { const l = docLuongHrm(await docTrang(f));
      if (l.thang.length && !l.thang.includes(month)) { baoSc(`File này là Báo cáo lương tháng ${l.thang.map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.`, 'bch-lech'); return; }
      NL = await luu('luong', l, f.name, 1); veNho();
      await dungL(l);
    } catch (e) { baoSc(e.message); } });
  sc?.addEventListener('change', async (ev) => { const b = ev.target.closest('input[data-lc]'); if (!b) return; const v = b.checked; b.disabled = true;
    try { await tich(b.dataset.lc, v);
      if (b.dataset.lc.startsWith('kt:')) { const o = $(`#bch-ds input[data-k="${b.dataset.lc}"]`), it = P.hrm.flatMap((p) => p.items).find((i) => i.k === b.dataset.lc);   // cùng khoá với dòng phiếu ở Bước 2
        if (o) { o.checked = v; o.closest('.bch-i').dataset.xong = v ? '1' : '0'; } if (it) it.xong = v; dem(); }
    } catch (e) { b.checked = !v; loiSc(e.message); }
    b.disabled = false; capNhatSc(); });
  sc?.addEventListener('click', async (ev) => { const kn = ev.target.closest('button[data-kt-nv]'); if (kn) { ktMo(null, Number(kn.dataset.ktNv)); return; }
    const b = ev.target.closest('button[data-lc-het]'); if (!b) return; b.disabled = true;
    try { for (const i of b.closest('.bch-p').querySelectorAll('input[data-lc]:not(:checked):not([data-lc^="kt:"])')) await tich(i.dataset.lc, true); } catch (e) { loiSc(e.message); }
    b.disabled = false; capNhatSc(); });
  // Bảng chấm công (không bắt buộc, nhiều file): gộp, bỏ dòng trùng; nhầm file / nhầm tháng thì báo và coi như chưa chọn
  $('#bch-fc')?.addEventListener('change', async (ev) => { const fs = [...(ev.target.files || [])], o = $('#bch-cc-kq'); if (!fs.length) return;
    try { const thay = new Set(), ds = [], th = new Set();
      for (const f of fs) { const c = docChamCongHrm(await docTrang(f)); c.thang.forEach((t) => th.add(t));
        for (const r of c.ca) { const k = [r.ma, r.d, r.cs, r.tenCa, r.tg, r.quen, r.vao, r.ra].join('|'); if (!thay.has(k)) { thay.add(k); ds.push(r); } } }
      if (th.size && !th.has(month)) throw new Error(`File này là Bảng chấm công tháng ${[...th].sort().map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.`);
      CC = ds.filter((r) => r.d.startsWith(month));
      NC = await luu('cc', CC, '', fs.length); ccOk(fs.length);
    } catch (e) { CC = null; if (NC) { NC = null; nhoXoa(month, 'cc').catch(() => null); } if (o) o.innerHTML = str(html`<div class="alert error" id="bch-cc-loi">${e.message}</div>`); }
    veNho(); if (L && W) { tinhSc(); veSc(); veXuat(); } });
  // Xoá file đã lưu: máy chủ xoá, trang về như chưa chọn file
  $('#bch-nho')?.addEventListener('click', async (ev) => { const b = ev.target.closest('#bch-nho-xoa'); if (!b) return; b.disabled = true;
    try { await nhoXoa(month, 'luong'); await nhoXoa(month, 'cc'); } catch (e) { b.disabled = false; luuLoi(e.message); return; }
    L = null; CC = null; NL = null; NC = null; SC = null; scLoi = ''; luuLoi('');
    if (sc) sc.innerHTML = ''; const o = $('#bch-cc-kq'); if (o) o.innerHTML = ''; for (const s of ['#bch-fl', '#bch-fc']) { const i = $(s); if (i) i.value = ''; }
    veNho(); veXuat(); });
  // Mở trang: tháng này đã có file lưu trên máy chủ thì dùng luôn (trừ khi anh đã kịp chọn file mới, hoặc đã sang trang khác)
  (async () => { const r = await nhoDoc(month); if (!r || !goc || $('#bch-fl') !== goc || L || CC) return;
    if (Array.isArray(r.cc?.data)) { CC = r.cc.data; NC = r.cc; ccOk(r.cc.n); }
    if (r.luong?.data) { NL = r.luong; if (sc) sc.innerHTML = str(html`<div class="st-meta">Đang so ca…</div>`); veNho(); await dungL(r.luong.data); } else veNho(); })();
  // ---- Khoản cộng / trừ nhập tay (tệp 299): thêm / sửa bằng hộp nhập, xoá hỏi lại; xong thì tải lại trang để vào danh sách phiếu + file
  const ktMo = (k, e0 = null) => { const ds = [...(them.nguoi || [])].sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true })), [y, m] = month.split('-').map(Number), cuoi = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
    const nay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ngay = k?.d || (nay.startsWith(month) ? nay : cuoi);
    const d = dialog(html`<form class="stack" id="bch-kt-f" style="gap:10px"><h2 style="margin:0">${k ? 'Sửa khoản cộng / trừ' : 'Thêm khoản cộng / trừ'}</h2>
      <label class="field"><span>Nhân viên</span><select class="input" name="emp"><option value="">— chọn nhân viên —</option>${ds.map((r) => html`<option value="${r.employee_id}" ${Number(k ? k.e : e0) === Number(r.employee_id) ? 'selected' : ''}>${r.code} – ${r.name}</option>`)}</select></label>
      <div class="toolbar" style="gap:16px"><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="1" ${!k || k.cong ? 'checked' : ''}> Cộng tiền</label><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="0" ${k && !k.cong ? 'checked' : ''}> Trừ tiền</label></div>
      <label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" min="${month}-01" max="${cuoi}" value="${ngay}"></label>
      <label class="field"><span>Tính vào lương cơ sở</span><select class="input" name="cs"><option value="">— chọn cơ sở —</option>${CS_TAY.map((c) => html`<option value="${c}" ${k?.cs === c ? 'selected' : ''}>${c}</option>`)}</select></label>
      <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${k ? vnd(k.tien) : ''}"></label>
      <label class="field"><span>Lý do (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${k?.ly_do || ''}"></label><div data-err></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Hủy</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    const dong = () => { d.close(); d.remove(); }, f = d.querySelector('form'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
    d.querySelector('[data-x]').addEventListener('click', dong);
    f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
    f.addEventListener('submit', async (ev) => { ev.preventDefault(); const b = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), ld = f.ly_do.value.trim();
      if (!f.emp.value) { loi('Chọn nhân viên.'); return; } if (!f.ngay.value || !f.ngay.value.startsWith(month)) { loi(`Chọn ngày trong tháng ${ml}.`); return; } if (!f.cs.value) { loi('Chọn cơ sở.'); return; }
      if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi lý do.'); return; }
      b.disabled = true;
      try { await rpc('app_bc_hrm_khoan_save', { p_id: k ? k.id : null, p_emp: Number(f.emp.value), p_ngay: f.ngay.value, p_cs: f.cs.value, p_cong: f.cong.value === '1', p_tien: tien, p_ly_do: ld }); dong(); them.xongKt?.(k ? 'Đã sửa khoản.' : 'Đã thêm khoản.'); }
      catch (e) { b.disabled = false; loi(e.message); } }); };
  $('#bch-kt')?.addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b) return; const tim = (id) => (them.khoan || []).find((x) => String(x.id) === String(id));
    if (b.id === 'bch-kt-them') ktMo(null);
    else if (b.dataset.ktSua) ktMo(tim(b.dataset.ktSua));
    else if (b.dataset.ktXoa) { const k = tim(b.dataset.ktXoa); if (!k || !window.confirm(`Xoá khoản ${k.cong ? 'cộng' : 'trừ'} ${vnd(k.tien)}đ (${k.ly_do})?`)) return; b.disabled = true;
      try { await rpc('app_bc_hrm_khoan_del', { p_id: k.id }); them.xongKt?.('Đã xoá khoản.'); } catch (e) { b.disabled = false; onErr?.(e.message); } } });
  $('#bch-fm')?.addEventListener('change', async (ev) => { const fs = [...(ev.target.files || [])]; if (!fs.length) return;
    try { const m = {}; for (const f of fs) Object.assign(m, docMauHrm(Object.values(await docTrang(f))[0] || [])); mau = m; nMau = fs.length; veXuat(); }
    catch (e) { mau = {}; nMau = 0; veXuat(); kq.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-mloi">${e.message}</div>`)); } });
  kq?.addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b || !F || khoa()) return; b.disabled = true;
    try { const X = await xlsx();
      if (b.dataset.tai != null) { const f = F.files[Number(b.dataset.tai)]; taiVe(new Blob([X.write(sach(X, f), { type: 'array', bookType: 'xlsx' })], { type: LOAI_XLSX }), f.ten); }
      else if (b.id === 'bch-zip') { await loadScript('lib/jszip-3.10.1/jszip.min.js'); const zip = new window.JSZip();
        for (const f of F.files) zip.file(f.ten, X.write(sach(X, f), { type: 'array', bookType: 'xlsx' }));
        taiVe(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `Phieu-HRM-${month}.zip`); }
    } catch (e) { kq.insertAdjacentHTML('afterbegin', str(html`<div class="alert error" id="bch-xloi2">${e.message}</div>`)); }
    b.disabled = false; });
  veXuat();
  const loc = () => {
    const q = ($('#bch-q')?.value || '').trim().toLowerCase(), cs = $('#bch-cs')?.value || '', chua = $('#bch-chua')?.checked;
    let con = 0;
    $$('#bch-ds .bch-p').forEach((p) => {
      const tenOk = !q || p.querySelector('.bch-ph strong').textContent.toLowerCase().includes(q); let thay = 0;
      p.querySelectorAll('.bch-i').forEach((i) => { const v = tenOk && (!cs || i.dataset.cs.split('|').includes(cs)) && (!chua || i.dataset.xong !== '1'); i.hidden = !v; if (v) thay++; });
      p.hidden = !thay; con += thay;
    });
    const r = $('#bch-rong'); if (r) r.hidden = !!con || !$$('#bch-ds .bch-p').length;
  };
  const dem = () => {
    const v = $$('#bch-ds .bch-i:not(.bch-tm)'), x = v.filter((i) => i.dataset.xong === '1').length; $('#bch-dem').textContent = `${x}/${v.length} đã làm`;
    $$('#bch-ds .bch-p').forEach((p) => { const a = [...p.querySelectorAll('.bch-i:not(.bch-tm)')]; const d = p.querySelector('[data-dem]'); if (d && a.length) d.textContent = `${a.filter((i) => i.dataset.xong === '1').length}/${a.length} đã làm`; });
  };
  $('#bch-q')?.addEventListener('input', loc); $('#bch-cs')?.addEventListener('change', loc); $('#bch-chua')?.addEventListener('change', loc);
  $$('#bch-ds input[data-k]').forEach((b) => b.addEventListener('change', async () => {
    const row = b.closest('.bch-i'), v = b.checked; row.dataset.xong = v ? '1' : '0'; dem(); b.disabled = true;
    try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: b.dataset.k, p_xong: v }); const it = P.hrm.flatMap((p) => p.items).find((i) => i.k === b.dataset.k); if (it) it.xong = v; if (L) veXuat();
      if (b.dataset.k.startsWith('kt:')) { if (v) xongLc.add(b.dataset.k); else xongLc.delete(b.dataset.k); if (SC) capNhatSc(); } }   // khoản nhập tay: dòng trong khung người ở Bước 1 đổi theo
    catch (e) { b.checked = !v; row.dataset.xong = v ? '0' : '1'; dem(); onErr?.(e.message); }
    b.disabled = false; if ($('#bch-chua')?.checked) loc();
  }));
}

// Trang tính "VIEC_HRM" cho nút Tải Excel
export const hrmXls = (P) => ({ name: 'VIEC_HRM', rows: [['MÃ NV', 'TÊN', 'LOẠI', 'NGÀY', 'CƠ SỞ', 'CA', 'NỘI DUNG', 'SỐ TIỀN', 'GHI CHÚ', 'TRẢ TIỀN MẶT', 'ĐÃ LÀM'],
  ...P.hrm.concat(P.tm).flatMap((p) => p.items.map((i) => [p.code, p.name, LOAI[i.loai][0], i.date, i.branch, i.shift || '', i.text, i.tien || '', i.sub || '', p.tienMat || i.tm ? 'Có' : '', i.xong ? 'Đã làm' : '']))] });
