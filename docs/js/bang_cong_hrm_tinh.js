// Bảng công › thẻ "Việc cần làm trên HRM" (anh Tiến chốt 09/12/2026): gom mọi phiếu anh tự lập trên HRM, theo từng người.
// Chỉ bày lại số của Bảng công (app_bang_cong) + app_bc_hrm (tệp 296) — KHÔNG tính lại giờ, x2, trừ, phạt.
//   · x2  : người làm thay được x2 → phiếu cộng tiền (giờ x2 × lương giờ, anh tự nhân trên HRM).
//   · tru : người nghỉ "Nhờ quản lý tìm" → trừ đúng bằng tiền phiếu x2 của người thay; người thay không x2 → trừ 150.000đ (chỉ ghi chữ, web không đổi luật).
//   · phat: phạt bỏ ca. Phiếu ghi cơ sở của ca: x2 ở cơ sở nào thì trừ / phạt lấy từ lương cơ sở đó.
//   · am  : trừ âm tiền (phiếu trừ lương của ca).
//   · tc  : phụ cấp thông ca — một ngày làm ≥ 2 ca ở ≥ 2 chi nhánh (HRM không tự tính).
// Người trả lương tiền mặt / người ngoài và x2 của ca trả tiền mặt → để riêng (không lập trên HRM).
export const TRU_KHONG_X2 = 150000;

const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const tien = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const ten = (s) => String(s || '').replace(/^\S+\s+–\s+/, '');   // "NV12 – Tên" → "Tên"

export function phieuHrm(D, X) {
  const rows = D?.rows || [], covers = D?.covers || [];
  const NN = new Set((X?.ngoai || []).map(Number)), tmCover = new Set((X?.tm_cover || []).map(Number)), xong = new Set(X?.xong || []);
  const by = new Map();
  const nguoi = (id, nhan) => {
    const k = Number(id); if (!by.has(k)) {
      const r = rows.find((x) => Number(x.employee_id) === k);
      by.set(k, { employee_id: k, code: r?.code || String(nhan || '').split(' – ')[0], name: r?.name || ten(nhan), tienMat: !!(r?.pay_cash) || NN.has(k), items: [] });
    }
    return by.get(k);
  };
  const them = (id, nhan, it) => { const p = nguoi(id, nhan); it.xong = xong.has(it.k); p.items.push(it); };
  for (const c of covers) {
    if (!c.approved) continue;
    const noi = { date: c.date, branch: c.branch, shift: c.shift };
    const coX2 = !!(c.x2 && c.helper && c.thay_tinh !== false);
    const truNho = !!(c.absent_id && c.nghi_tinh !== false && c.reason === 'nho_ql');
    if (coX2 && c.helper_id && !c.outsider) {
      const tm = tmCover.has(Number(c.id));
      them(c.helper_id, c.helper, { k: `x2:${c.id}`, loai: 'x2', ...noi, gio: Number(c.hours) || 0, tm,
        text: `Cộng x2 · ${h2(c.hours)} giờ`,
        sub: [c.absent ? `làm thay ${ten(c.absent)}` : 'làm thêm', c.reason_label, truNho ? `${ten(c.absent)} bị trừ bằng tiền phiếu này` : 'quán chịu', tm ? 'ca trả tiền mặt — đã tính ở Trả tiền mặt, không lập trên HRM' : ''].filter(Boolean).join(' · ') });
    }
    if (truNho) {
      them(c.absent_id, c.absent, coX2
        ? { k: `tru:${c.id}`, loai: 'tru', ...noi, text: `Trừ bằng tiền phiếu x2 của ${ten(c.helper)}`, sub: `${ten(c.helper)} x2 ${h2(c.hours)} giờ · Nhờ quản lý tìm · lấy từ lương ${c.branch}` }
        : { k: `tru:${c.id}`, loai: 'tru', ...noi, tien: TRU_KHONG_X2, text: `Trừ ${tien(TRU_KHONG_X2)}đ`, sub: `Nhờ quản lý tìm, người thay không x2${c.helper ? ` (${ten(c.helper)})` : ''} · lấy từ lương ${c.branch}` });
    }
    if (c.absent_id && c.nghi_tinh !== false && Number(c.fine) > 0) {
      them(c.absent_id, c.absent, { k: `phat:${c.id}`, loai: 'phat', ...noi, tien: Number(c.fine), text: `Phạt bỏ ca ${tien(c.fine)}đ`,
        sub: `lấy từ lương ${c.branch}${coX2 ? ` · x2 của ${ten(c.helper)} quán chịu` : ''}` });
    }
  }
  for (const r of rows) {
    const dem = {};
    for (const x of r.am || []) {
      const n = (dem[x.report_id] = (dem[x.report_id] || 0) + 1);
      them(r.employee_id, `${r.code} – ${r.name}`, { k: `am:${r.employee_id}:${x.report_id}:${n}`, loai: 'am', date: x.date, branch: x.branch, shift: x.shift, tien: Number(x.tien) || 0,
        text: `Trừ âm tiền ${tien(x.tien)}đ`, sub: [x.item, `lấy từ lương ${x.branch}`].filter(Boolean).join(' · '), report_id: x.report_id });
    }
  }
  for (const t of X?.thong_ca || []) {
    const ca = t.ca || [], cs = [...new Set(ca.map((x) => x.branch))];
    them(t.employee_id, '', { k: `tc:${t.employee_id}:${String(t.date).replace(/-/g, '')}`, loai: 'tc', date: t.date, branch: cs.join(' + '), branches: cs, shift: ca.map((x) => x.shift).join(' + '),
      text: 'Phụ cấp thông ca (khác chi nhánh)', sub: ca.map((x) => `${x.branch} ca ${x.shift}${x.in ? ` ${x.in}–${x.out || '?'}` : ''}`).join(' · ') });
  }
  const ds = [...by.values()].filter((p) => p.items.length);
  ds.forEach((p) => p.items.sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.k.localeCompare(b.k)));
  ds.sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true }));
  const hrm = ds.filter((p) => !p.tienMat), tm = ds.filter((p) => p.tienMat);
  const viec = hrm.flatMap((p) => p.items.filter((i) => !i.tm));
  return { hrm, tm, tong: viec.length, daXong: viec.filter((i) => i.xong).length, choDuyet: covers.filter((c) => !c.approved).length,
    dem: { x2: viec.filter((i) => i.loai === 'x2').length, tru: viec.filter((i) => i.loai === 'tru').length, phat: viec.filter((i) => i.loai === 'phat').length, am: viec.filter((i) => i.loai === 'am').length, tc: viec.filter((i) => i.loai === 'tc').length } };
}
