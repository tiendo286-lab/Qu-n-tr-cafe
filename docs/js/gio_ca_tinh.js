// Giờ lạ ở phiếu chốt ca (tệp 234, anh Tiến chọn "A" 30/11/2026: báo, nhân viên xác nhận rồi cho gửi) — hàm thuần.
// Luật trùng giờ / ngoài ca / cặp FULL TIME giống máy chủ app__gio_ngay (tệp 227). Bài thử: kiem_tra/gio_ca_tinh.mjs
export const phut = (t) => { const m = /^\s*(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const hm = (t) => String(t).trim().slice(0, 5);
const CA = ['Sáng', 'Chiều', 'Tối'];
const MUC = 60;   // đến sớm / về muộn từ 60 phút so với giờ ca thì hỏi lại (tháng 11: 1 trên 1.031 dòng)
const chuPhut = (p) => [p >= 60 ? `${Math.floor(p / 60)} giờ` : '', p % 60 ? `${p % 60} phút` : ''].filter(Boolean).join(' ');
const laFT = (ca) => /^\s*full\s*time/i.test(ca || '');
// [đến, về] tính bằng phút; thiếu giờ hoặc giờ ngược → null. Ca Tối về sau nửa đêm, tới 02:00, là hợp lệ.
function khoang(gioDen, gioVe, ca) {
  const a = phut(gioDen), b0 = phut(gioVe); if (a == null || b0 == null) return null;
  const b = b0 <= a && ca === 'Tối' && b0 <= 120 && b0 !== a ? b0 + 1440 : b0;
  return b > a ? [a, b] : null;
}
// Một người nằm hai phiếu liền nhau của cùng quán vì làm FULL TIME (không phải trùng giờ)
function capFullTime(x, y, caX, caY, ft, coLich) {
  if (Math.abs(CA.indexOf(caX) - CA.indexOf(caY)) !== 1) return false;
  const den = Math.min(x[0], y[0]), ve = Math.max(x[1], y[1]), chong = Math.min(x[1], y[1]) - Math.max(x[0], y[0]);
  return ft.some((f) => { const a = phut(f.start), b = phut(f.end);
    return Math.abs(den - a) <= 60 && Math.abs(ve - b) <= 60 && chong >= 0 && (coLich || (chong > 0 && [x, y].some((z) => z[0] === a && z[1] === b))); });
}

// s: một người của phiếu { employee_id, worked, time_in, time_out, sched } · ca: { shift, start, end, branch_id } · kh: câu trả lời app_ca_gio_khac { ft, khac } hoặc null
// → danh sách điều lạ [{ k: 'trung' | 'ngoai_ca' | 'dai', chu }]
export function gioLa(s, ca, kh) {
  const x = s.worked ? khoang(s.time_in, s.time_out, ca.shift) : null; if (!x) return [];
  const out = [], coLich = laFT(s.sched?.shift);
  for (const o of kh?.khac || []) {
    const y = Number(o.employee_id) === Number(s.employee_id) ? khoang(o.time_in, o.time_out, o.shift) : null; if (!y) continue;
    const p = Math.min(x[1], y[1]) - Math.max(x[0], y[0]);
    if (p > 0 && !(o.branch_id === ca.branch_id && capFullTime(x, y, ca.shift, o.shift, kh.ft || [], coLich || o.lich_ft))) out.push({ k: 'trung', chu: `Đang ghi làm ở ${o.branch} ca ${o.shift} ${hm(o.time_in)}–${hm(o.time_out)}, trùng ${chuPhut(p)}.` });
  }
  if ((kh?.ft || []).some((f) => Math.abs(x[0] - phut(f.start)) <= 60 && Math.abs(x[1] - phut(f.end)) <= 60)) return out;   // đúng giờ ca FULL TIME của quán, dù không có lịch
  let sa = phut(ca.start), sb = phut(ca.end); if (sa == null || sb == null) return out;
  const f = coLich ? khoang(s.sched.start, s.sched.end, '') : null; if (f) { sa = Math.min(sa, f[0]); sb = Math.max(sb, f[1]); }
  if (Math.min(x[1], sb) - Math.max(x[0], sa) <= 0) out.push({ k: 'ngoai_ca', chu: `Giờ ${hm(s.time_in)}–${hm(s.time_out)} không thuộc ca ${ca.shift} (${hm(ca.start)}–${hm(ca.end)}).` });
  else {
    if (sa - x[0] >= MUC) out.push({ k: 'dai', chu: `Đến ${hm(s.time_in)}, sớm hơn giờ ca ${chuPhut(sa - x[0])}.` });
    if (x[1] - sb >= MUC) out.push({ k: 'dai', chu: `Về ${hm(s.time_out)}, muộn hơn giờ ca ${chuPhut(x[1] - sb)}.` });
  }
  return out;
}
// Dấu nhớ "đã xem lại": đổi giờ hoặc có thêm điều báo thì dấu cũ không còn đúng → phải xem lại. Không có gì lạ → ''.
export const khoaGio = (s, la) => (la.length ? [s.time_in, s.time_out, ...la.map((z) => z.chu)].join('|') : '');
