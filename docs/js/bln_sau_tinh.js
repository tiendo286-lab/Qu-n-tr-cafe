// Chốt lương theo ngày (anh Tiến chốt 18/12/2026) — so số HRM SAU khi chốt ngày (mục 8 bản thiết kế). Hàm thuần, chạy trên trình duyệt.
// KHÔNG tính lại luật (vùng khoá 2): chỉ so số HRM bây giờ của từng dòng với số đích lưu lúc chốt.
//   so  = số lúc chốt (bảng bln_ngay_so: dong, hrm, dich, cach, viec, tu_sua_luc…)
//   nay = soChot(dòng của file HRM mới) — cùng khoá dòng `dong`
//   may = sổ máy của ngày (app__hrm_so_j: k, loai, nguon, trang, tien, gio, ten, ca, cs; việc làm lại sau chốt mang `dong`)
//   ls  = lịch sử ngày (bln_ngay_ls: id, luc, loai, dong, ghi, so) — không xoá, không sửa
const num = (x) => Number(x) || 0;
const vnd = (n) => Math.round(num(n)).toLocaleString('vi-VN');
const h2 = (n) => num(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const tienSo = (n) => (Math.round(num(n)) < 0 ? `−${vnd(-num(n))}` : vnd(n));   // "−200.000" · "0" (như bản vẽ anh chỉ)
const dm = (luc) => { const s = String(luc || ''); return `${s.slice(8, 10)}/${s.slice(5, 7)}`; };

export const GIO_KHOP = 0.5;                                     // = GIO_TINH_LECH: giờ lệch dưới ngần này coi là khớp
export const MAY_DANG = ['cho', 'da_lam', 'loi', 'cho_xoa'];      // việc máy chưa xong → dòng lệch là "máy đang sửa", không đỏ
const TEN = { gio: 'giờ', luong: 'lương', cong: 'cộng', tru: 'trừ', phat: 'phạt', tc: 'tiền ăn thông ca' };
const SO6 = ['gio', 'luong', 'cong', 'tru', 'phat', 'tc'], DICH5 = ['gio', 'cong', 'tru', 'phat', 'tc'];
const MOC = ['chot', 'chot_lai', 'so_bu'];                       // dòng lịch sử mở đầu một lần chốt
const CO_SO = ['doi', 'khop_lai', 'so'];                          // dòng lịch sử mang số HRM của một dòng

// số HRM gọn (lưu vào lịch sử): 6 cột, giờ 2 số lẻ, tiền tròn đồng · số đích gọn: 5 cột
export const soGon = (h) => Object.fromEntries(SO6.map((f) => [f, f === 'gio' ? Math.round(num(h?.gio) * 100) / 100 : Math.round(num(h?.[f]))]));
const dichGon = (d) => Object.fromEntries(DICH5.map((f) => [f, f === 'gio' ? Math.round(num(d?.gio) * 100) / 100 : Math.round(num(d?.[f]))]));
const tienCua = (s) => num(s?.luong) + num(s?.cong) - num(s?.tru) - num(s?.phat);   // như tienDong: không tính tiền ăn thông ca
const bang1 = (f, a, b) => (f === 'gio' ? Math.abs(num(a?.gio) - num(b?.gio)) < 0.005 : Math.round(num(a?.[f])) === Math.round(num(b?.[f])));
const giong = (a, b) => SO6.every((f) => bang1(f, a, b));
// các cột HRM bây giờ chưa đúng số đích: giờ lệch từ 0,5 · cộng / trừ / phạt / tiền ăn thông ca lệch từng đồng
const lech = (bay, dich) => DICH5.filter((f) => (f === 'gio' ? Math.abs(bay.gio - dich.gio) >= GIO_KHOP - 1e-9 : bay[f] !== dich[f])).map((f) => TEN[f]);
// việc máy của một dòng: khoá có trong viec lúc chốt, hoặc việc mang khoá dòng (việc làm lại sau chốt)
const viecCua = (may, s) => (may || []).filter((m) => (s?.viec || []).includes(m.k) || (m.dong && m.dong === s?.dong));

// tên ngắn một việc máy cho lịch sử ("máy bù giờ ra 22:00", "máy gỡ lịch lại") · lai = làm lại sau khi HRM đổi
export const tenViec = (m, lai = false) => {
  const k = String(m?.k || '');
  if (m?.loai === 'gio' || m?.nguon === 'quen') return `bù ${lai ? 'lại ' : ''}giờ ${m.gio?.ben === 'vao' ? 'vào' : 'ra'} ${m.gio?.gio || ''}`.trim();
  if (/^gq:/.test(k)) return `gỡ mọi lịch${lai ? ' lại' : ''}`;
  if (/^go:/.test(k)) return `gỡ lịch${lai ? ' lại' : ''}`;
  if (m?.loai === 'lich' || m?.nguon === 'phat') return `thêm lịch${lai ? ' lại' : ''}`;
  return `lập ${lai ? 'lại ' : ''}phiếu ${m?.nguon === 'tc' || /^tc:/.test(k) ? 'thông ca' : m?.loai === 'tru' ? 'trừ' : 'cộng'} ${vnd(m?.tien)}đ`;
};

// ---- so từng dòng: [{ dong, trang: 'khop'|'dang_sua'|'cho_anh'|'doi', truoc, dich, bay, doi: [tên cột] }]
//   khớp số đích → khop · còn việc máy chưa xong → dang_sua · anh nhận tự sửa (tu_sua_luc / cách tu_sua) → cho_anh · còn lại → doi
//   dòng chỉ có bây giờ (không có lúc chốt): truoc = null, đích 0 → có số là doi · dòng lúc chốt không còn trên file: số bây giờ = 0
export function soSauChot({ so = [], nay = [], may = [] } = {}) {
  const bay = new Map((nay || []).map((r) => [r.dong, r])), co = new Set(), out = [];
  for (const s of so || []) {
    co.add(s.dong);
    const b = soGon(bay.get(s.dong)?.hrm), d = dichGon(s.dich), doi = lech(b, d);
    const trang = !doi.length ? 'khop' : viecCua(may, s).some((m) => MAY_DANG.includes(m.trang)) ? 'dang_sua' : s.tu_sua_luc || s.cach === 'tu_sua' ? 'cho_anh' : 'doi';
    out.push({ dong: s.dong, trang, truoc: soGon(s.hrm), dich: d, bay: b, doi });
  }
  for (const r of nay || []) {
    if (co.has(r.dong)) continue;
    const b = soGon(r.hrm), doi = SO6.filter((f) => b[f] !== 0).map((f) => TEN[f]);
    out.push({ dong: r.dong, trang: doi.length ? 'doi' : 'khop', truoc: null, dich: dichGon(null), bay: b, doi });
  }
  return out;
}

// ---- trạng thái ngày sau chốt: có dòng đỏ → doi · dòng máy đang sửa / chờ anh sửa, hoặc sổ còn việc chờ máy → dang_sua · còn lại → khop
export function trangSau(list = [], may = []) {
  if ((list || []).some((x) => x.trang === 'doi')) return 'doi';
  if ((list || []).some((x) => x.trang === 'dang_sua' || x.trang === 'cho_anh') || (may || []).some((m) => m.trang === 'cho' || m.trang === 'cho_xoa')) return 'dang_sua';
  return 'khop';
}

// lịch sử từ lần chốt gần nhất (chốt / chốt lại / lấy số lúc chốt) trở đi
const tuChot = (ls) => {
  const a = [...(ls || [])].sort((x, y) => String(x.luc || '').localeCompare(String(y.luc || '')) || num(x.id) - num(y.id));
  let i = -1; a.forEach((x, j) => { if (MOC.includes(x.loai)) i = j; });
  return { moc: i >= 0 ? a[i] : null, sau: a.slice(i + 1) };
};

// ---- dòng đã đỏ sau lần chốt này mà bây giờ khớp → "✓ Khớp lại" (vẫn giữ lịch sử)
export function khopLai(ls = [], list = []) {
  const doDs = new Set(tuChot(ls).sau.filter((x) => x.loai === 'doi' && x.dong).map((x) => x.dong));
  return (list || []).filter((x) => x.trang === 'khop' && doDs.has(x.dong)).map((x) => x.dong);
}

// ---- "Lịch sử HRM ca này": lúc chốt → mỗi lần đổi (ngày · số mới · đổi gì). Dòng không đổi số thì không có lịch sử.
//      so: số lúc chốt (mảng hoặc một dòng) — để có số lúc chốt của dòng
export function lsDong(ls = [], dong, so = null) {
  const { moc, sau } = tuChot(ls), cua = sau.filter((x) => x.dong === dong && CO_SO.includes(x.loai) && x.so);
  if (!cua.length) return [];
  const s = Array.isArray(so) ? so.find((x) => x.dong === dong) : so?.dong === dong ? so : null, out = [];
  if (moc) out.push({ luc: moc.luc, chu: `${dm(moc.luc)} ${moc.loai === 'chot_lai' ? 'chốt lại' : moc.loai === 'so_bu' ? 'lấy số lúc chốt' : 'chốt'}${s ? `: ${tienSo(tienCua(s.hrm))}` : ''}` });
  for (const x of cua) out.push({ luc: x.luc, chu: `${dm(x.luc)}: ${tienSo(tienCua(x.so))}${x.ghi ? ` · ${x.ghi}` : ''}` });
  return out;
}

// cụm chữ cho một cột đổi của dòng đỏ: so với số ghi gần nhất (ref); số không đổi thì so với số đích
const cumTu = (f, x, ref) => {
  const b = x.bay[f], r = ref[f], d = num(x.dich?.[f]);
  if (f === 'gio') return b !== r ? `đổi giờ ${h2(r)} → ${h2(b)}` : `giờ ${h2(b)}, đúng ra ${h2(d)}`;
  if (f === 'phat') return b > r ? 'phạt lại' : b < r ? 'bỏ phạt' : b > d ? 'còn phạt' : 'chưa phạt';
  if (f === 'cong' || f === 'tru') { const p = `phiếu ${TEN[f]}`; return b > r ? `thêm ${p}` : b < r ? `mất ${p}` : b > d ? `thừa ${p}` : `thiếu ${p}`; }
  if (f === 'luong') return b > r ? 'thêm lương' : 'bớt lương';
  return 'đổi tiền ăn thông ca';
};
const KHOA_TEN = Object.fromEntries(Object.entries(TEN).map(([k, v]) => [v, k]));

// ---- các dòng lịch sử cần ghi sau một lần lấy file: [{ dong, loai: 'doi'|'khop_lai'|'so', so, ghi }]
//   chỉ dòng có số HRM bây giờ khác số ghi gần nhất của chính dòng (số lúc chốt, hoặc dòng lịch sử mới nhất có số) — chạy lại an toàn;
//   thêm (em tự quyết): dòng vừa thành đỏ mà số không đổi (máy làm xong, HRM chưa đúng) cũng ghi MỘT dòng 'doi' để có thông báo.
//   loai: đỏ → doi · về khớp mà lần đỏ / khớp lại gần nhất là đỏ → khop_lai · còn lại → so
//   ghi: đỏ → "HRM <cột đổi>" · việc máy của dòng đã làm / đã thấy (chưa nêu ở dòng lịch sử trước) → "máy <việc>" · về đúng số lúc chốt → "về như lúc chốt"
export function doiSo({ so = [], ls = [], list = [], may = [] } = {}) {
  const { sau } = tuChot(ls), S = new Map((so || []).map((s) => [s.dong, s])), out = [];
  for (const x of list || []) {
    const s = S.get(x.dong) || null, cua = sau.filter((e) => e.dong === x.dong);
    const coSo = cua.filter((e) => CO_SO.includes(e.loai) && e.so), cuoi = coSo[coSo.length - 1] || null;
    const ref = cuoi ? soGon(cuoi.so) : soGon(s?.hrm);
    const khac = !giong(x.bay, ref), doMoi = x.trang === 'doi' && cuoi?.loai !== 'doi';
    if (!khac && !doMoi) continue;
    const daDo = cua.some((e) => e.loai === 'doi'), doTruoc = [...cua].reverse().find((e) => e.loai === 'doi' || e.loai === 'khop_lai')?.loai === 'doi';
    const loai = x.trang === 'doi' ? 'doi' : x.trang === 'khop' && doTruoc ? 'khop_lai' : 'so';
    let ghi;
    if (loai === 'doi') ghi = s ? `HRM ${x.doi.map((t) => cumTu(KHOA_TEN[t], x, ref)).join(', ')}` : 'HRM có dòng mới (lúc chốt không có)';
    else {
      const daGhi = new Set(cua.map((e) => e.ghi).filter(Boolean));
      const ten = [...new Set(viecCua(may, s || { dong: x.dong }).filter((m) => m.trang === 'da_lam' || m.trang === 'da_thay').map((m) => `máy ${tenViec(m, daDo)}`))].filter((t) => !daGhi.has(t));
      ghi = ten.length ? ten.join(' + ') : s && giong(x.bay, soGon(s.hrm)) ? 'về như lúc chốt'
        : `HRM ${SO6.filter((f) => !bang1(f, x.bay, ref)).map((f) => cumTu(f, x, ref)).join(', ')}`;
    }
    out.push({ dong: x.dong, loai, so: x.bay, ghi });
  }
  return out;
}

// ---- dòng lịch sử "Kiểm tra": giờ file HRM · việc đã thấy trên HRM / chưa thấy · ngày thành ✅ hay còn đỏ
const gioFile = (at) => { const s = String(at || ''); return s.length >= 16 ? `${s.slice(11, 16)} ${dm(s)}` : '—'; };
export function kiemTom({ list = [], may = [], fileAt = null } = {}) {
  const v = (may || []).filter((m) => ['cho', 'da_lam', 'da_thay', 'loi'].includes(m.trang)), thay = v.filter((m) => m.trang === 'da_thay');
  const chua = v.filter((m) => m.trang !== 'da_thay').map((m) => [tenViec(m), m.ten, [m.ca, m.cs].filter(Boolean).join(' ')].filter(Boolean).join(' · '));
  const dem = (t) => (list || []).filter((x) => x.trang === t).length;
  const so = { file: fileAt || null, viec: v.length, thay: thay.length, khop: dem('khop'), dang_sua: dem('dang_sua'), cho_anh: dem('cho_anh'), doi: dem('doi') };
  const ket = so.doi ? `còn đỏ ${so.doi} dòng` : trangSau(list, may) === 'khop' ? 'ngày ✅ Khớp'
    : [so.dang_sua && `máy đang sửa ${so.dang_sua} dòng`, so.cho_anh && `chờ anh sửa ${so.cho_anh} dòng`].filter(Boolean).join(' · ') || 'máy đang sửa';
  const ghi = [`File HRM ${gioFile(fileAt)}`, v.length ? `${thay.length}/${v.length} việc đã thấy trên HRM ✓` : '',
    chua.length ? `chưa thấy: ${chua.slice(0, 5).join('; ')}${chua.length > 5 ? ` (+${chua.length - 5})` : ''}` : '', ket].filter(Boolean).join(' · ');
  return { ghi, so };
}
