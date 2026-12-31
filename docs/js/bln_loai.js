// Đối soát lương HRM — vẽ thẻ "Theo loại việc" (anh Tiến chốt 30/12/2026; bản vẽ 8 nhóm + hộp gửi máy + lọc nhân viên).
// Chỉ vẽ: phép tính ở bln_loai_tinh.js (gom việc của mọi ngày chưa chốt đã qua theo nhóm — dùng nguyên xuLy / goiSuaSom của trang ngày, KHÔNG tính lại luật lương).
// Mỗi dòng có đúng các nút chọn của trang ngày (nutChon / nutHoan — cùng khoá lưu app_bc_hrm_xong); ô tím việc máy chỉ xem (bỏ tích ở trang ngày).
// Trang gọi: pages/bang_luong_ngay.js (thẻ #bln-xem-loai, vùng #blo).
import { GIO_HOI, LOI_CAN, chuLoi, chuThieu, ghiChu, soHrm } from './bln_ngay_tinh.js?v=2026.12.31.1';
import { nhHtml, nutChon, nutHoan } from './bln_ngay.js?v=2026.12.31.1';
import { MAY_NHOM, NHOM, demLoai, dsLoai, gioMayDs, hopLoai, loiDs, nguoiCua, nguoiLoai } from './bln_loai_tinh.js?v=2026.12.31.1';
import { ttSo } from './bln_may.js?v=2026.12.31.1';
import { tenViec } from './bln_sau_tinh.js?v=2026.12.31.1';
import { html } from './ui.js?v=2026.12.31.1';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const thuNgay = (d) => `${THU[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${dm(d)}`;
const TEN = Object.fromEntries(NHOM);

export const LOAI_CSS = `
#bln #blo{margin-top:12px}
#bln .blo-loc{display:flex;gap:8px 10px;align-items:center;flex-wrap:wrap;margin:4px 0 10px}#bln .blo-loc>label{font-weight:700;color:#2b211b}
#bln .blo-loc select{width:340px;max-width:100%;min-width:0}#bln .blo-goi{font-size:12.5px;color:#7a6e64;flex:1 1 260px;min-width:0}
#bln .blo-nhom{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
#bln .blo-nhom button{font:inherit;font-size:13.5px;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid #e0d5c6;background:#fff;color:#4a3a2e;cursor:pointer;white-space:nowrap;max-width:100%}
#bln .blo-nhom button .so{display:inline-block;margin-left:6px;padding:0 8px;border-radius:999px;background:#fde9c8;color:#8a4b00;font-weight:700}
#bln .blo-nhom button .so.het{background:#e1f1e1;color:#1f6b35;font-weight:600}#bln .blo-nhom button .so.mo{background:#ebe5dc;color:#6b5d52;font-weight:600}
#bln .blo-nhom button .truoc{font-size:11.5px;font-weight:700;color:#b45309;margin-left:6px}
#bln .blo-nhom button.on{background:#2b211b;border-color:#2b211b;color:#fff}#bln .blo-nhom button.on .truoc{color:#ffd59a}
#bln .blo-nhom button:disabled{opacity:.6;cursor:default}
#bln .blo-dau{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start;background:#fffdf9;border:1px solid #eadfce;border-radius:14px;padding:12px 16px;margin:0 0 10px}
#bln .blo-dau>div:first-child{flex:1 1 420px;min-width:0}#bln .blo-dau h3{margin:0 0 4px;font-size:17px;color:#2b211b;overflow-wrap:anywhere}#bln .blo-dau .st-meta{overflow-wrap:anywhere}
#bln .blo-may{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right}
#bln .blo-sub{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 8px;font-size:13px}
#bln .blo-sub button{font:inherit;font-size:13px;font-weight:600;padding:4px 12px;border-radius:999px;border:1px solid #e0d5c6;background:#efe8de;color:#4a3a2e;cursor:pointer}
#bln .blo-sub button.on{background:#2b211b;border-color:#2b211b;color:#fff}
#bln section.blo-ngay{margin:14px 0 6px}
#bln .blo-ngay-dau{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;background:#f3ece2;border-radius:10px;padding:7px 12px;margin:0 0 6px;font-size:13px;color:#4a3a2e}
#bln .blo-ngay-dau strong{font-size:15px;color:#2b211b}#bln .blo-ngay-dau a{margin-left:auto;color:#9a5a2b;font-weight:700;text-decoration:none}
#bln .blo-cuon{border:1px solid #eadfce;border-radius:10px;background:#fff}
#bln table.blo-t{border-collapse:collapse;table-layout:fixed;width:100%;min-width:780px;font-size:13px}
#bln .blo-t th,#bln .blo-t td{border-bottom:1px solid #f0e8dc;padding:7px 8px;text-align:left;vertical-align:top;white-space:normal;overflow-wrap:anywhere}
#bln .blo-t th{background:#f6f0e7;font-weight:600;color:#4a3a2e;font-size:12.5px}#bln .blo-t tbody tr:last-child td{border-bottom:0}
#bln .blo-t .so{white-space:nowrap}#bln .blo-t.blo-db{min-width:620px}
#bln .blo-ct{font-size:12px;color:#7a6e64;line-height:1.4;margin-top:2px}
#bln .blo-tim{color:#5b3fa8;font-size:12.5px;line-height:1.4;margin:2px 0}#bln .blo-tim.tat{color:#8a7f74}
#bln .blo-trong{padding:14px 4px;color:#7a6e64}
#bln .blo-phu{margin:18px 0 6px}#bln .blo-phu h4{margin:0 0 4px;font-size:15px;color:#2b211b}
#bln #blo-loi{margin:0 0 12px}#bln .blo-loi-dg{border-top:1px solid #f1c4be;padding:6px 0;font-size:13px;overflow-wrap:anywhere}#bln .blo-loi-dg:first-of-type{border-top:0}
#bln .blo-loi-dg a{color:#9a5a2b;font-weight:700;text-decoration:none}#bln .blo-loi-dg .red{color:#b3261e}
@media (max-width:600px){#bln .blo-may{align-items:flex-start;text-align:left}#bln .blo-loc select{width:100%}#bln .blo-nhom button{white-space:normal;text-align:left}}
dialog:has(#blo-hop-f){max-width:640px}
#blo-hop-f{font-size:14px}#blo-hop-f h3{margin:0;font-size:17px}
#blo-hop-f .blo-hop-ds{max-height:48vh;overflow:auto;border:1px solid #eadfce;border-radius:10px;padding:6px 10px}
#blo-hop-f .blo-hop-ng{margin:8px 0 2px;color:#2b211b}#blo-hop-f .blo-hop-dg{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:1px solid #f3ece2;overflow-wrap:anywhere}
#blo-hop-f .blo-hop-dg input{width:17px;height:17px;flex:0 0 auto;margin-top:2px}
#blo-hop-f .blo-hop-xam{font-size:12.5px;color:#7a6e64;overflow-wrap:anywhere}#blo-hop-f .blo-hop-xam div{margin-top:2px}
#blo-hop-f #blo-hop-dem{font-weight:700;color:#5b3fa8}#blo-hop-f .red{color:#b3261e}
`;

// nhóm mở khi vào thẻ: nhóm đầu tiên (theo thứ tự nút) còn việc; không có thì Ca thiếu trên HRM
export const nhomDau = (D) => (NHOM.find(([k]) => (k === 'nghi' ? D.nghi : D[k]) > 0) || ['ca_hrm'])[0];

// ---- các ô của một dòng
const gioO = (r) => { const h = r.hrm && !r.hrm.khongCa ? r.hrm : null, thieu = h ? chuThieu(h, r.kieu === 'lam') : '';
  const gh = h ? (thieu && !Number(h.gio) ? thieu.toLowerCase() : h2(h.gio)) : r.tienMat ? h2(r.tienMat.gio) : '—';
  return r.kieu === 'lam' ? `${h2(r.web?.gio)} / ${gh}` : r.kieu === 'nghi' ? `nghỉ / ${gh}` : `— / ${gh}`; };
const tenO = (r) => { const gc = ghiChu(r);
  return html`<span class="bln-nm">${r.code} – ${r.name}</span>${gc.chu ? html`<div class="bln-ghi${gc.do ? ' do' : ''}">${gc.chu}</div>` : ''}${r.maWeb ? html`<div class="bln-ghi">mã web ${r.maWeb}</div>` : ''}`; };
// chi tiết lý do (chữ xám): chữ lệch của bảng ngày (phần trước dấu " — "), việc máy bỏ qua; dòng chỉ có việc máy: phiếu HRM chưa có
const truoc = (t) => String(t ?? '').split(' — ')[0].trim();
const chiTiet = (r, x) => { const ly = new Set(x.cho.map((q) => q.ly)), out = [], them = (t) => { const s = truoc(t); if (s && !ly.has(s) && !out.includes(s)) out.push(s); };
  if (x.cho.some((q) => !['bo', 'bu', 'phieu_hrm', 'tm_tien'].includes(q.loai))) for (const t of (r.chot?.duyet ? r.lechC : r.lech) || []) them(t);
  for (const q of x.cho) if (q.loai === 'bo') { for (const b of q.boDs || []) them(b.vi); for (const s of q.sot || []) them(s.t); }
  if (!x.cho.length && x.nhom === 'a') for (const t of r.lechP || []) them(t);
  return out; };
const lyO = (z) => { const { r, x } = z, da = new Set();
  const cho = x.cho.filter((q) => { const k = `${!q.xong}|${q.ly}`; if (!q.ly || da.has(k)) return false; da.add(k); return true; }), tu = soHrm(r).tu;
  return html`${cho.map((q) => html`<div class="${q.xong ? 'mo' : 'cam'}">${q.ly}</div>`)}${!x.cho.length
    ? html`<div class="${x.ly === '✓ Khớp' ? 'ok' : 'mo'}">${x.nhom !== 'a' ? x.ly : z.conViec ? `Máy làm trên HRM sau khi Chốt ngày${z.loi ? ' · có việc máy lỗi — cách làm ở cột Xử lý' : ''}`
      : z.loi ? 'Việc máy lỗi — máy không tự làm lại (cách làm ở cột Xử lý)'
      : z.khoa ? 'Máy đã nhận việc trước khi Chốt ngày'
      : z.may ? 'Việc máy đã có trong sổ máy — trạng thái ở cột Xử lý' : 'Không giao máy (đã bỏ tích / hoàn lại) — chốt theo số HRM'}</div>` : ''}${x.cho.some((q) => q.tcc) && tu > 0
    ? html`<div class="blo-ct">HRM tự phạt ${vnd(tu)}đ</div>` : ''}${chiTiet(r, x).map((t) => html`<div class="blo-ct">${t}</div>`)}${x.goiY ? html`<div class="bln-goiy">${x.goiY}</div>` : ''}${x.mk
    ? html`<div class="blo-ct">${x.mk}</div>` : ''}`; };
// ô Xử lý: ✓ cách đã chọn + Hoàn tác · nút chọn (như trang ngày) · ô tím việc máy chỉ xem · trạng thái TỪNG việc theo sổ máy (z.vt — so đủ số như Chốt ngày,
//      rà soát 31/12 lần 3): Chốt ngày mới làm → "sau khi Chốt ngày"; sổ còn việc cũ khác số → ghi rõ (máy huỷ / hoàn lại trước, hoặc máy sắp làm số cũ — Mở lại dòng);
//      máy đã nhận sớm / đã làm → chữ trạng thái của sổ như trang ngày; máy làm LỖI → chữ lỗi + cách Thử lại (rà soát lần 4 — cả việc lỗi mà dòng nay không còn
//      việc đó: hoàn lại lỗi, bù giờ lỗi máy giữ, việc lỗi cũ đã có việc mới cùng khoá — z.loiS, như mục "Việc máy lỗi" của trang ngày). Việc anh chọn mà ô tím không ghi
//      (Máy bù cả ca, Máy gỡ lịch) ghi riêng khi đã có trong sổ. Việc cũ trong sổ mà dòng nay không cần (z.bo) → "không còn cần: sau khi Chốt ngày máy huỷ / hoàn lại".
//      Dòng máy đã nhận việc (khoá): 🔒 + việc trong sổ của dòng mà nay không còn; chỉ Chủ mở lại dòng được — chỉ dòng CÒN KHOÁ mới có nút Mở lại dòng (Chốt ngày bỏ
//      khoá mọi dòng; Mở lại ngày không khoá lại), dòng khác thì việc cũ chờ Chốt ngày huỷ / hoàn lại (rà soát lần 4).
const xlO = (z, d, o, doc) => { const { x } = z, khoa = o.khoaThang || z.khoa, da = [];
  for (const c of x.cho) if (c.xong && !da.some((b) => b.k === c.xong.k && b.chu === c.xong.chu)) da.push(c.xong);
  const st = (s) => ttSo({ ...s, d: s.ngay }), tk = new Set([...x.tich.flatMap((t) => t.ks), ...x.goi.map((v) => v.k)].map(String)), moDong = o.khoaThang
    ? 'tháng đã Chốt tháng — Chủ Mở lại tháng rồi Mở lại dòng ở trang ngày' : o.chu ? 'Mở ngày → Mở lại dòng' : 'Chủ mở lại dòng ở trang ngày';   // rà soát lần 7: tháng khoá không có nút Mở lại dòng
  const huyHoan = (s) => (s?.trang !== 'cho' ? 'hoàn lại' : s?.som ? 'huỷ hoặc hoàn lại' : 'huỷ');   // việc máy nhận sớm còn chờ: máy có thể làm trước khi Chốt ngày → hoàn lại
  // nút Thử lại việc lỗi chỉ có ở dòng khoá của trang ngày (somXl — khoá dòng của việc là khoá dòng HIỆN TẠI, rà soát lần 7); việc lỗi khác: sau khi Chốt ngày, mục Việc máy lỗi
  const thuSom = (s) => s?.trang === 'loi' && s?.som && z.khoa && String(s?.dong) === String(z.dong);
  // rà soát lần 5: chỉ khuyên Thử lại khi việc còn cần và máy chủ cho làm (cachLoi 'thu'); việc khác ghi anh phải làm gì (chuLoi) — dòng nay không cần thì chữ mờ
  //   Tháng đã Chốt tháng (rà soát lần 6): không Chốt ngày, không Thử lại được tới khi Chủ Mở lại tháng — ghi cách làm theo tháng khoá
  const thuLai = (s) => { const c = z.cach?.get(String(s?.id)) || 'thu';
    if (c !== 'thu' || o.khoaThang) return html`<span class="${LOI_CAN.has(c) ? 'cam' : 'mo'}" data-vtloi="${c}">— ${chuLoi(c, s, { thang: o.khoaThang, chua: !thuSom(s) })}</span>`;
    return html`<span class="cam" data-vtloi="${thuSom(s) ? 'som' : 'chot'}">— ${thuSom(s)
      ? (o.chu ? 'Mở ngày → Thử lại việc lỗi' : 'Chủ bấm Thử lại việc lỗi ở trang ngày') : `sau khi Chốt ngày ${dm(d)}: Chủ bấm Thử lại ở mục "Việc máy lỗi" của trang ngày`}</span>`; };
  const ttV = (y) => (!y || y.tt === 'moi' || y.tt === 'cho' ? ` · sau khi Chốt ngày ${dm(d)}`
    : y.tt === 'doi' ? (y.s?.trang === 'cho' && y.s?.som && z.khoa ? html` — <span class="cam" data-vtdoi="sap">máy đã nhận việc cũ khác số, chưa làm — muốn huỷ: ${moDong}</span>`
      : html` · sau khi Chốt ngày ${dm(d)} <span class="cam" data-vtdoi="chot">(máy ${huyHoan(y.s)} việc cũ khác số trước)</span>`)
    : y.tt === 'loi' ? html` — <span class="bln-so ${st(y.s)[0]}">${st(y.s)[1]}</span> ${thuLai(y.s)}`
    : html` — <span class="bln-so ${st(y.s)[0]}">${st(y.s)[1]}</span>`);
  // ô tích đôi (vd phiếu trừ + gỡ lịch cùng một ô — banViec): ghi trạng thái chính + mọi việc LỖI còn lại của ô (rà soát lần 5: trước bị che khi việc kia 'doi')
  const vTich = (t) => { const L = t.ks.map((k) => z.vt?.get(String(k))).filter(Boolean), y = L.find((q) => q.tt === 'doi') || L.find((q) => q.tt === 'loi') || L.find((q) => q.tt !== 'so') || L[0] || null;
    return { y, them: L.filter((q) => q !== y && q.tt === 'loi') }; };
  const goi = z.vt ? x.goi.map((v) => ({ v, y: z.vt.get(String(v.k)) })).filter(({ y }) => y && ['so', 'doi', 'loi'].includes(y.tt)) : [];
  const bo = z.bo || [], loiS = z.loiS || [], boId = new Set([...bo, ...loiS].map((s) => String(s.id)));   // loiS: việc máy lỗi của dòng mà danh sách việc chưa ghi (rà soát lần 4)
  const cu = z.khoa ? (doc?.may || []).filter((s) => s.som && String(s.dong) === String(z.dong) && !['huy', 'lam_lai'].includes(s.trang) && !tk.has(String(s.k)) && !boId.has(String(s.id))) : [];
  return html`${z.khoa ? html`<div class="tim">🔒 Máy đã nhận việc — dòng khoá</div>` : ''}${goi.map(({ v, y }) => html`<div class="blo-tim">Máy ${tenViec(y.tt === 'doi' ? v : { ...y.s, d: y.s.ngay })}${ttV(y)}</div>`)}${bo.map((s) => html`<div class="blo-tim" data-vthoan="${s.id}">Máy ${tenViec({ ...s, d: s.ngay })} — <span class="bln-so ${st(s)[0]}">${st(s)[1]}</span> <span class="cam">· không còn cần: sau khi Chốt ngày ${dm(d)} máy ${huyHoan(s)}${z.khoa && s.som && s.trang === 'cho' ? ` — muốn huỷ trước khi máy làm: ${moDong}` : ''}</span></div>`)}${loiS.map((s) => html`<div class="blo-tim" data-vtloicu="${s.id}">Máy ${tenViec({ ...s, d: s.ngay })} — <span class="bln-so ${st(s)[0]}">${st(s)[1]}</span> ${thuLai(s)}</div>`)}${cu.map((s) => html`<div class="blo-tim bln-so ${st(s)[0]}">Máy ${tenViec({ ...s, d: s.ngay })} — ${st(s)[1]}</div>`)}${z.khoa
    ? html`<div class="blo-ct">Muốn đổi: ${moDong}</div>` : ''}${da.map((b) => html`<div class="bln-da"><span class="ok">✓ ${b.chu}</span>${khoa ? '' : html` ${nutHoan(b)}`}</div>`)}${x.con && !khoa
    ? html`<div class="bln-rs">${x.nut.map(nutChon)}</div>` : ''}${x.tich.filter((t) => !t.hoan).map((t) => { if (!t.bat) return html`<div class="blo-tim tat">☐ ${t.chu} — đã bỏ tích ở trang ngày</div>`;
      const { y, them } = vTich(t);
      return html`<div class="blo-tim">☑ ${t.chu}${ttV(y)}</div>${them.map((q) => html`<div class="blo-tim" data-vtcap="${q.s.id}">· Máy ${tenViec({ ...q.s, d: q.s.ngay })}${ttV(q)}</div>`)}`; })}`; };
const COL = [12, 22, 12, 27, 27];
const dongHtml = (z, d, o, doc) => html`<tr class="blo-dong" data-dong="${z.dong}" data-d="${d}" data-nv="${z.r.code}"${z.khoa ? html` data-khoa="1"` : ''}><td>${z.r.cs} · ${z.r.ca || 'không theo ca'}</td><td>${tenO(z.r)}</td>
  <td class="gio">${gioO(z.r)}</td><td>${lyO(z)}</td><td class="bln-xl">${xlO(z, d, o, doc)}</td></tr>`;
// đầu ngày: thứ ngày · trạng thái (ngày chưa sẵn sàng) · sổ máy chưa đọc (chưa biết dòng nào máy đã nhận việc — rà soát 31/12) · Mở ngày
const ngayDau = (N) => html`<div class="blo-ngay-dau"><strong>${thuNgay(N.d)}</strong>${N.san ? '' : html`<span class="mo">${N.vi}</span>`}${N.canDoc
  ? html`<span class="${N.docLoi ? 'cam' : 'mo'}" data-docmay="${N.docLoi ? 'loi' : 'dang'}">${N.docLoi ? 'Chưa đọc được sổ máy của ngày — dòng máy đã nhận việc chưa hiện khoá; anh tải lại trang' : 'Đang đọc sổ máy của ngày…'}</span>` : ''}<a href="#" data-den="${N.d}">Mở ngày ${dm(N.d)}</a></div>`;
// một ngày của nhóm: khung Nghỉ hẳn của ngày (nhóm Nghỉ & x2 › Anh phải chọn — đúng khung + nút của trang ngày) + bảng dòng
const bangDong = (N, o) => html`<section class="blo-ngay" data-d="${N.d}">${ngayDau(N)}${N.nh?.length ? nhHtml({ ctx: { nh: N.nh }, tt: {}, khoaThang: o.khoaThang, chu: o.chu, nhDoi: o.nhDoi, nhId: `blo-nh-${N.d}`, gon: true }) : ''}${N.dong.length
  ? html`<div class="bln-cuon blo-cuon"><table class="blo-t"><colgroup>${COL.map((w) => html`<col style="width:${w}%">`)}</colgroup>
  <thead><tr><th>Cơ sở · ca</th><th>Nhân viên</th><th>Giờ web / HRM</th><th>Lý do</th><th>Xử lý</th></tr></thead><tbody>${N.dong.map((z) => dongHtml(z, N.d, o, N.doc))}</tbody></table></div>` : ''}</section>`;
// định biên: Ca · cơ sở | Định biên | Có mặt (HRM · trả ngoài · thử việc · nghỉ việc · chờ file) | Lệch | Xử lý
const dbDong = (N, y, o) => { const x = y.db, lech = x.st === 'thieu' ? `thiếu ${-x.diff}` : `thừa ${x.diff}`;
  const phan = [`HRM ${x.hrm}`, x.tm ? `trả ngoài ${x.tm}` : '', x.tv ? `thử việc ${x.tv}` : '', x.nv ? `nghỉ việc ${x.nv}` : '', x.ch ? `chờ file ${x.ch}` : ''].filter(Boolean).join(' · ');
  return html`<tr class="blo-dong" data-db="${N.d}|${y.ca}|${y.cs}" data-d="${N.d}"><td>${y.ca} · ${y.cs}</td><td class="so">${x.need}</td><td>${x.have} <span class="mo">(${phan})</span></td>
    <td class="${x.ok ? 'mo' : x.st === 'thieu' ? 'do' : 'cam'}">${lech}</td><td class="bln-xl">${x.ok ? html`<span class="ok">${x.xl.chon?.chu || '✓ Đã đồng ý'}</span>${o.khoaThang ? '' : html` ${nutHoan({ k: x.k })}`}`
    : o.khoaThang ? '' : html`<div class="bln-rs">${x.xl.nut.map(nutChon)}</div>`}</td></tr>`; };
const bangDb = (N, o) => html`<section class="blo-ngay" data-d="${N.d}">${ngayDau(N)}<div class="bln-cuon blo-cuon"><table class="blo-t blo-db"><colgroup>${[18, 13, 33, 14, 22].map((w) => html`<col style="width:${w}%">`)}</colgroup>
  <thead><tr><th>Ca · cơ sở</th><th>Định biên</th><th>Có mặt</th><th>Lệch</th><th>Xử lý</th></tr></thead><tbody>${N.db.map((y) => dbDong(N, y, o))}</tbody></table></div></section>`;
// Giờ: quên check out / check in máy tự bù khi Chốt ngày — bảng chỉ xem
const vaoRa = (r) => { const h = r.hrm && !r.hrm.khongCa ? r.hrm : null; if (!h) return '—'; return `${h.vao ? `vào ${h.vao}` : 'thiếu vào'} · ${h.ra ? `ra ${h.ra}` : 'thiếu ra'}`; };
const gioMayHtml = (G) => (!G.length ? '' : html`<div class="blo-phu" id="blo-giomay"><h4>Quên check out / check in · ${G.length} dòng · máy tự bù khi Chốt ngày (chỉ xem)</h4>
  <div class="bln-cuon blo-cuon"><table class="blo-t"><colgroup>${[10, 14, 24, 20, 32].map((w) => html`<col style="width:${w}%">`)}</colgroup><thead><tr><th>Ngày</th><th>Cơ sở · ca</th><th>Nhân viên</th><th>Giờ chấm HRM</th><th>Máy sẽ làm</th></tr></thead>
  <tbody>${G.map(({ d, dg }) => html`<tr data-d="${d}" data-dong="${dg.dong}"><td class="so"><a href="#" data-den="${d}">${dm(d)}</a></td><td>${dg.r.cs} · ${dg.r.ca || 'không theo ca'}</td><td>${dg.r.code} – ${dg.r.name}</td><td>${vaoRa(dg.r)}</td>
    <td class="blo-tim">${dg.buGio.map((t) => t.chu).join(' · ')}</td></tr>`)}</tbody></table></div></div>`);
// Ghép: khung ghép mã thử việc (dùng lại của trang) + mã HRM có ca chưa thuộc ai (chỉ xem)
const leHtml = (le, ml) => { const co = (le || []).filter((h) => Number(h.so) > 0); if (!co.length) return '';
  return html`<div class="blo-phu" id="blo-le"><h4>Mã trên HRM có ca tháng ${ml} mà chưa thuộc ai trên web · ${co.length} mã</h4><div class="st-meta">Để anh dễ nhận ra người cần ghép. Chỉ xem.</div>
    <div class="bln-cuon blo-cuon"><table class="blo-t blo-db"><thead><tr><th>Mã HRM</th><th>Tên trên HRM</th><th>Số ca HRM</th><th>Cơ sở</th></tr></thead>
    <tbody>${co.map((h) => html`<tr><td>${h.ma}</td><td>${h.ten}</td><td class="so">${h.so} ca</td><td>${h.cs}</td></tr>`)}</tbody></table></div></div>`; };

const GIAI = {
  ghep: 'Web ghi ca bằng mã thử việc (TV…) mà trên HRM người đó đã có mã số → chọn mã HRM rồi bấm Ghép. Ghép một lần, các tháng sau tự nhớ. Nên làm trước: ca của mã chưa ghép đang nằm ở nhóm "Ca thiếu trên HRM" — ghép xong là tự hết. Ai chỉ thử việc không lương (không có trên HRM) thì không cần ghép — bấm "Thử việc, không lương" ở nhóm Ca thiếu trên HRM. Dòng "mã chỉ có trên HRM": Ghép mã, hoặc HRM sai thì anh tự sửa trên HRM.',
  ca_hrm: 'Web ghi đi làm mà HRM không có ca — gồm cả quên chấm công (HRM có lịch, không chấm, tự phạt 200.000đ). Mỗi dòng chọn: máy bù cả ca · thử việc · nghỉ việc · anh tự thêm trên HRM.',
  ca_web: 'HRM có công mà web không ghi đi làm · web ghi nghỉ mà HRM vẫn có công · chấm ở cơ sở / ca khác. Máy không sửa nhóm này — anh chọn trên web hoặc tự sửa trên HRM.',
  gio: `Giờ tính lương web và HRM lệch từ ${GIO_HOI} giờ trở lên (lệch ít hơn mà đủ giờ vào / ra thì tự theo HRM), hoặc thiếu giờ vào / ra mà máy không bù được. Quên check out / check in máy tự bù khi Chốt ngày — chỉ hiện ở dưới để anh xem, không phải bấm.`,
  nghi: 'Mỗi dòng là một người của ca có người nghỉ / làm hộ x2 — lý do nghỉ, ai làm thay, x2 ghi dưới tên. Luật nghỉ, x2, trừ, phạt vẫn chốt ở Duyệt theo buổi — nhóm này chỉ soát với HRM và bấm cách xử lý như trang ngày. Dòng ở đây cũng nằm ở nhóm việc của nó; bấm ở chỗ nào cũng lưu chung. Ca Nghỉ hẳn (duyệt ở Duyệt theo buổi — người đó đã Ngừng làm, chưa phạt, chưa trừ): Chủ chọn tiền cả ca ở phần Anh phải chọn — Phạt 200.000đ · Trừ cả ca (đủ giờ lịch của ca) · Không trừ, như trang ngày; còn ca chưa chọn thì chưa Chốt ngày được.',
  phat: 'HRM tự phạt · phạt lệch · phạt hai lần · phạt ở ca khác · phiếu HRM có mà web không có · việc máy bỏ qua.',
  dinh: 'Ca thừa hoặc thiếu người so với định biên (đếm người theo HRM + trả ngoài + thử việc + nghỉ việc + ca chờ file). Anh xem rồi bấm Đồng ý từng ca.',
  tra: 'Ca trả lương tiền mặt ngoài HRM mà chưa có nơi trả, hoặc trả ngoài mà HRM cũng có công. Ghép phiếu chi / quản lý tổng trả ngoài làm ở Duyệt theo buổi › Trả tiền mặt.',
};
const SUB = [['chon', 'Anh phải chọn'], ['may', 'Máy làm sau khi Chốt ngày'], ['xong', 'Đã khớp / không phải làm']];

// ---- khung "Việc máy lỗi" ở đầu thẻ (rà soát 31/12 lần 5): mọi việc máy lỗi anh phải làm của các ngày chưa chốt (loiDs — cả dòng không thuộc nhóm nào, việc của dòng
//      nay không còn trên bảng), theo người đang lọc. Máy không tự làm lại: mỗi việc ghi anh làm gì — Thử lại (ở trang ngày) hoặc sửa trên HRM; bấm ngày để mở trang ngày.
const hoa = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const somKhoa = (y) => y.s.trang === 'loi' && y.s.som && y.z?.khoa && String(y.s.dong) === String(y.z.dong);   // như somXl của trang ngày (rà soát lần 7)
const loiLam = (y, chu, khoaThang = false) => (y.cach !== 'thu' || khoaThang ? hoa(chuLoi(y.cach, y.s, { thang: khoaThang, chua: !somKhoa(y) }))
  : somKhoa(y) ? (chu ? 'Mở ngày → bấm "Thử lại việc lỗi" ở dòng khoá' : 'Chủ bấm "Thử lại việc lỗi" ở dòng khoá của trang ngày')
  : `Sau khi Chốt ngày ${dm(y.d)}: Chủ bấm Thử lại ở mục "Việc máy lỗi" của trang ngày`);
const loiKhung = (L, chu, khoaThang = false) => (!L.length ? '' : html`<div class="bln-khoi do" id="blo-loi"><h3>Việc máy lỗi (${L.length}) — máy không tự làm lại</h3>
  <div class="st-meta">Các ngày chưa chốt. Mỗi việc ghi anh cần làm gì; bấm ngày để mở trang ngày.</div>${L.map((y) => html`<div class="blo-loi-dg" data-loiid="${y.s.id}" data-loicach="${y.cach}" data-d="${y.d}">
    <div><a href="#" data-den="${y.d}">${dm(y.d)}</a> · <strong>${y.z ? `${y.z.r.code} – ${y.z.r.name}` : `${y.s.ma || '?'}${y.s.ten ? ` – ${y.s.ten}` : ''}`}</strong>${[y.s.cs, y.s.ca ? `Ca ${y.s.ca}` : ''].filter(Boolean).map((t) => ` · ${t}`).join('')}
      · Máy ${tenViec({ ...y.s, d: y.s.ngay })}${y.z ? '' : html` <span class="mo">(dòng này nay không còn trên bảng)</span>`}</div>
    <div class="red">${y.s.trang === 'loi_xoa' ? 'Hoàn lại lỗi' : 'Lỗi'}: ${y.s.loi || 'không rõ'}</div><div class="cam">${loiLam(y, chu, khoaThang)}</div></div>`)}</div>`);

// ---- thẻ "Theo loại việc". o = { Q (quetLoai), k (nhóm đang xem), ai (người đang lọc | null), sub (phần của Nghỉ & x2), ghep: { html (khung ghép mã của trang),
//      can (canGhep().can), le (canGhep().le), loc (khung ghép đã lọc theo người đang lọc) }, chu (Chủ), khoaThang (tháng đã Chốt tháng — chỉ xem), ml ('12/2026'), nhDoi (Set id ca Nghỉ hẳn Chủ đang bấm Đổi) }
export function loaiHtml(o) {
  const { Q, k, ai = null, sub = 'chon', ghep = {}, chu = false, khoaThang = false, ml = '' } = o, can = ghep.can || [];
  const D = demLoai(Q, { ai, can }), P = nguoiLoai(Q, { can, giu: ai }), p = ai == null ? null : P.find((x) => x.g === ai) || { g: ai, ma: ai, ten: '', n: 0 };
  const soNut = (kk) => (kk === 'nghi' ? D.nghi : D[kk]);
  const nutNhom = NHOM.map(([kk, ten]) => { const n = soNut(kk), on = kk === k;
    if (kk === 'dinh' && ai != null) return html`<button type="button" data-loai="dinh" disabled title="Định biên tính theo ca, không theo người">${ten} <span class="so mo">— không theo người</span></button>`;
    return html`<button type="button" data-loai="${kk}" class="${on ? 'on' : ''}" aria-pressed="${on}">${ten} <span class="so${n ? '' : ' het'}">${n ? n : '0 — xong'}</span>${kk === 'ghep' && n ? html`<span class="truoc">· nên làm trước</span>` : ''}</button>`; });
  const loc = html`<div class="blo-loc"><label for="blo-ai">Nhân viên</label><select class="input sm" id="blo-ai"><option value="">Tất cả nhân viên</option>${P.map((x) => html`<option value="${x.g}" ${x.g === ai ? 'selected' : ''}>${x.ma || x.g}${x.ten ? ` – ${x.ten}` : ''} (${x.n} việc)</option>`)}</select>${ai != null
    ? html`<button type="button" class="btn sm secondary" id="blo-bo">Bỏ lọc</button>` : ''}<span class="blo-goi">Chọn một người: số trên các nút nhóm và danh sách chỉ còn việc của người đó.</span></div>`;
  // đầu nhóm
  const L = dsLoai(Q, k, { ai, sub }), nDong = L.reduce((a, N) => a + N.dong.length, 0), mo = L.reduce((a, N) => a + N.dong.filter((z) => z.mo.has(k)).length, 0);
  const ai2 = p ? ` · ${p.ma || p.g}${p.ten ? ` – ${p.ten}` : ''}` : '';
  // lc = khung ghép đang lọc theo người (trang để khung đủ khi lọc một mã CHỈ CÓ TRÊN HRM: ghép mã đó là chọn người web của nó — rà soát 31/12 lần 3)
  const lc = !!ghep.loc, canAi = lc ? can.filter((c) => nguoiCua(c) === ai) : can;
  let tieu;
  if (k === 'dinh') { const nOk = L.reduce((a, N) => a + N.db.filter((y) => y.db.ok).length, 0); tieu = `${TEN.dinh} · ${D.dinh ?? 0} ca chưa đồng ý${nOk ? ` · ${nOk} đã đồng ý` : ''} · ${L.length} ngày`; }
  else if (k === 'nghi') { const tat = D.nghiSub.chon - D.nhChua + D.nghiSub.may + D.nghiSub.xong;
    tieu = `${TEN.nghi}${ai2} · ${tat} dòng ở các ngày chưa chốt${D.nhTat ? ` · ${D.nhTat} ca nghỉ hẳn${D.nhChua ? ` (${D.nhChua} chưa chọn tiền)` : ''}` : ''} · ${D.nghi} còn việc`; }
  else if (k === 'ghep') tieu = `${TEN.ghep}${ai2} · ${canAi.length} mã web chưa ghép${mo ? ` · ${mo} dòng mã chỉ có trên HRM` : ''}`;
  else tieu = `${TEN[k] || k}${ai2} · ${mo} dòng còn phải chọn${nDong - mo ? ` · ${nDong - mo} đã chọn` : ''} · ${L.length} ngày`;
  const khac = p ? NHOM.filter(([kk]) => kk !== k && kk !== 'dinh' && soNut(kk) > 0).map(([kk, t]) => `${t} ${soNut(kk)}`) : [];
  const H = chu && MAY_NHOM.includes(k) ? hopLoai(Q, k, { ai }) : null;
  const may = H ? html`<div class="blo-may"><button type="button" class="btn sm tim-btn" id="blo-may" ${H.n && !khoaThang ? '' : 'disabled'}>Cho máy sửa cả loạt (${H.n})</button>
    <span class="st-meta">Chỉ Chủ · ${H.n ? `${H.n} dòng máy làm được ngay` : 'chưa có dòng chọn xong mà máy làm được ngay'}</span></div>` : '';
  const dau = html`<div class="blo-dau" id="blo-dau" data-k="${k}"><div><h3>${tieu}</h3><div class="st-meta">${GIAI[k] || ''}${k === 'tra' ? html` <a href="#/quan-ly/duyet-buoi?xem=tien" id="blo-tra-lk">Sang Duyệt theo buổi › Trả tiền mặt</a>` : ''}</div>${p
    ? html`<div class="st-meta" id="blo-dang-loc">Đang lọc một người.${khac.length ? ` Việc khác của người này: ${khac.join(' · ')}.` : ''} Nhóm Định biên tính theo ca nên mờ khi lọc người.</div>` : ''}${khoaThang
    ? html`<div class="st-meta">Tháng đã Chốt tháng — chỉ xem.</div>` : ''}</div>${may}</div>`;
  const subNut = k === 'nghi' ? html`<div class="blo-sub" id="blo-sub">Hiện: ${SUB.map(([s, t]) => html`<button type="button" data-sub="${s}" class="${s === sub ? 'on' : ''}" aria-pressed="${s === sub}">${t} ${D.nghiSub[s]}</button>`)}</div>` : '';
  const ko = { khoaThang, chu, nhDoi: o.nhDoi };
  const ds = k === 'dinh' ? L.map((N) => bangDb(N, ko)) : L.map((N) => bangDong(N, ko));
  const trong = !L.length ? html`<div class="blo-trong" id="blo-trong">${k === 'dinh' && ai != null ? 'Định biên tính theo ca — bỏ lọc nhân viên để xem.'
    : k === 'nghi' ? (p ? 'Người này không có dòng nào ở phần này.' : 'Không có dòng nào ở phần này.') : p ? 'Người này không có việc ở nhóm này.' : 'Không còn việc ở nhóm này.'}</div>` : '';
  const phu = k === 'gio' ? gioMayHtml(gioMayDs(Q, { ai })) : '';
  // Ghép: khung ghép của trang (đã lọc theo người — ghep.html) · mã HRM chưa thuộc ai (để nhận ra người cần ghép: chỉ khi còn mã web phải ghép) · dòng mã chỉ có trên HRM
  const gh = k === 'ghep' ? html`${ghep.html || (canAi.length || lc ? '' : html`<div class="st-meta" id="blo-ghep-het">Không còn mã web nào phải ghép.</div>`)}${!lc || canAi.length ? leHtml(ghep.le, ml) : ''}${L.length
    ? html`<div class="blo-phu"><h4>Mã chỉ có trên HRM — web không có người này</h4></div>` : ''}` : '';
  return html`<div id="blo" data-k="${k}" data-ai="${ai ?? ''}">${loc}${loiKhung(loiDs(Q, { ai }), chu, khoaThang)}<div class="blo-nhom" id="blo-nhom" role="tablist">${nutNhom}</div>${dau}${subNut}${gh}${ds}${k === 'ghep' && (!p || canAi.length || ghep.html) ? '' : trong}${phu}</div>`;
}

// ---- hộp "Cho máy sửa cả loạt" (anh Tiến 30/12: KHÔNG tích sẵn — anh tích từng dòng). H = hopLoai; ô tích value = "chỉ số ngày|chỉ số dòng"
export function hopHtml(H, { k, ten = '' } = {}) {
  return html`<form class="stack" id="blo-hop-f" data-k="${k}" style="gap:10px"><h3>Cho máy sửa cả loạt · ${ten || TEN[k] || k}</h3>
    <div class="st-meta">Không tích sẵn — anh tích từng dòng muốn máy sửa. Máy sửa HRM cho các dòng đã tích ở lượt máy kế tiếp (15 phút một lần), lần lượt từng ngày. Dòng đã gửi khoá lại — muốn đổi thì Mở ngày → Mở lại dòng.</div>
    <div class="st-meta">Dòng không tích = chưa gửi bây giờ: ô tím ở trang ngày vẫn tích, máy vẫn làm lúc Chốt ngày. Muốn máy không làm thì bỏ tích ở trang ngày (bỏ tích thì ngày chốt theo số HRM phần đó).</div>
    <div class="blo-hop-ds">${H.ngay.map((N, i) => html`<div class="blo-hop-ng"><strong>${dm(N.d)}</strong> <span class="st-meta">· ${N.ds.length} dòng</span></div>${N.ds.map((y, j) => html`<label class="blo-hop-dg">
      <input type="checkbox" name="blo-dg" value="${i}|${j}" data-d="${N.d}"><span><strong>${y.r.code} – ${y.r.name}</strong> · ${y.r.cs}${y.r.ca ? ` · Ca ${y.r.ca}` : ''}<br><span class="st-meta">${y.chu || `${y.viec.length} việc máy`}</span></span></label>`)}`)}</div>
    ${H.xam.length ? html`<div class="blo-hop-xam" id="blo-hop-xam"><strong>Không gửi được (xám)</strong>${H.xam.map((x) => html`<div>${x.r.code} – ${x.r.name} · ${x.r.cs} · ${dm(x.d)} — ${x.ly}</div>`)}</div>` : ''}
    ${H.chua ? html`<div class="st-meta" id="blo-hop-chua">${H.chua} dòng còn chỗ chưa chọn — chọn ở danh sách rồi mở lại hộp.</div>` : ''}
    <div id="blo-hop-dem">Đã tích 0 / ${H.n} dòng · 0 ngày</div><div class="red" id="blo-hop-loi"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button type="submit" class="btn sm" id="blo-gui" disabled>Gửi máy (0)</button></div></form>`;
}
