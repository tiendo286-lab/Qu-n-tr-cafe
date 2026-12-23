// Trang "Chốt ca thành công" (anh Tiến duyệt 23/12/2026): vẽ cả phiếu thành MỘT ảnh dài (canvas, không thư viện ngoài) để nhân viên lưu gửi HRM.
// Cùng nội dung và thứ tự khung với trang (mô hình từ chot_ca_xong_tinh.js). Điện thoại: bảng chia sẻ (Lưu ảnh / Zalo…); không có thì tải tệp.
import { fmtSo, ketQuaChu, soDong } from './chot_ca_xong_tinh.js?v=2026.12.23.19';

const FONT = "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif";
const W = 390, PAD = 16, CP = 14, IN = W - 2 * PAD - 2 * CP, S = 2;
const C = { ink: '#2b1d14', ink2: '#4a3a2e', muted: '#6e5f55', line: '#e9dfd2', soft: '#f2ebe1', card: '#fffdfa', green: '#2f7d46',
  okBg: '#d6ecce', okInk: '#24502a', wBg: '#ffedd5', wInk: '#9a3412', offBg: '#fbe2df', offInk: '#7f1d1d', infoBg: '#e3eaf1', infoInk: '#2d4a66' };
const f = (w, px) => `${w} ${px}px ${FONT}`;
const hmDm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

// Dựng danh sách lệnh vẽ (đo chữ bằng ctx), trả về chiều cao — vẽ thật ở lượt sau khi đã biết chiều cao.
function dung(M, ctx, taiLuc) {
  const ops = []; let y = 18;
  const do_ = (font, s) => { ctx.font = font; return ctx.measureText(s).width; };
  const wrap = (s, font, max) => {
    ctx.font = font; const out = []; let cur = '';
    for (const w of String(s).split(/\s+/).filter(Boolean)) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= max) { cur = t; continue; }
      if (cur) out.push(cur);
      cur = w; while (ctx.measureText(cur).width > max && cur.length > 1) {   // từ quá dài: cắt theo chữ
        let i = cur.length - 1; while (i > 1 && ctx.measureText(cur.slice(0, i)).width > max) i -= 1;
        out.push(cur.slice(0, i)); cur = cur.slice(i);
      }
    }
    if (cur) out.push(cur);
    return out.length ? out : [''];
  };
  const text = (x, yy, s, font, color, align = 'left') => ops.push({ t: 'text', x, y: yy, s, font, color, align });
  const pill = (xr, yy, s, bg, ink) => { const fo = f(600, 12); const w = do_(fo, s) + 16; ops.push({ t: 'rect', x: xr - w, y: yy - 15, w, h: 22, r: 8, fill: bg }); text(xr - 8, yy, s, fo, ink, 'right'); return w; };
  const card = (title, tag, body) => {
    const at = ops.length, y0 = y; y += 12 + 15;
    text(PAD + CP, y, title.toUpperCase(), f(700, 14), C.ink);
    if (tag) pill(W - PAD - CP, y, tag, C.soft, C.ink2);
    y += 10; body(); y += 12;
    ops.splice(at, 0, { t: 'rect', x: PAD, y: y0, w: W - 2 * PAD, h: y - y0, r: 12, fill: C.card, stroke: C.line });
    y += 10;
  };
  let first = true;
  const sep = () => { if (!first) ops.push({ t: 'line', x1: PAD + CP, x2: W - PAD - CP, y }); first = false; };
  // một dòng: chữ trái (xuống dòng được) + chữ phải đậm hoặc thẻ, có thể kèm dòng phụ nhỏ
  const dong = (trai, phai, { phu = '', the = null, dam = true } = {}) => {
    sep(); const fr = f(dam ? 700 : 400, 14); const wr = the ? do_(f(600, 12), the.s) + 16 : phai ? do_(fr, phai) : 0;
    const mx = Math.max(140, IN - (wr ? wr + 12 : 0));   // chữ phải quá dài: chữ trái vẫn đủ chỗ, không vỡ từng chữ
    const L = wrap(trai, f(400, 14), mx); const P = phu ? wrap(phu, f(400, 12.5), mx) : [];
    let yy = y + 6 + 15;
    if (the) pill(W - PAD - CP, yy, the.s, the.bg, the.ink); else if (phai) text(W - PAD - CP, yy, phai, fr, C.ink, 'right');
    L.forEach((s, i) => text(PAD + CP, yy + i * 20, s, f(400, 14), C.ink)); yy += (L.length - 1) * 20;
    P.forEach((s, i) => text(PAD + CP, yy + 18 + i * 17, s, f(400, 12.5), C.muted)); yy += P.length ? 18 + (P.length - 1) * 17 : 0;
    y = yy + 7;
  };
  const trong = (s) => { sep(); const L = wrap(s, f(400, 14), IN); L.forEach((x, i) => text(PAD + CP, y + 21 + i * 20, x, f(400, 14), C.muted)); y += 6 + 15 + (L.length - 1) * 20 + 7; };
  const hop = (tieuDe, rows) => {   // hộp nhỏ trong khung Tiền trong ca
    const at = ops.length, y0 = y; y += 8 + 14; text(PAD + CP + 10, y, tieuDe, f(700, 13.5), C.ink); y += 4;
    rows.forEach((r) => { y += 19; const fo = f(r.dam ? 700 : 400, 13); text(PAD + CP + 10, y, r.k, fo, C.ink); text(W - PAD - CP - 10, y, soDong(r), fo, C.ink, 'right'); });
    y += 10; ops.splice(at, 0, { t: 'rect', x: PAD + CP, y: y0, w: IN, h: y - y0, r: 10, stroke: C.line });
    y += 8;
  };

  // đầu trang
  ops.push({ t: 'ok', x: W / 2, y: y + 29 }); y += 58 + 30;
  text(W / 2, y, 'Chốt ca thành công', f(700, 22), C.ink, 'center'); y += 24;
  const d = M.dau;
  wrap(`${d.quan} · Ca ${d.ca} · ${d.ngay}${d.gio ? ' · ' + d.gio : ''}`, f(400, 14.5), W - 2 * PAD).forEach((s) => { text(W / 2, y, s, f(400, 14.5), C.ink2, 'center'); y += 21; });
  if (d.guiLuc || d.nguoiGui) wrap(`Gửi phiếu lúc ${d.guiLuc || '—'} · người gửi ${d.nguoiGui || '—'}`, f(400, 14.5), W - 2 * PAD).forEach((s) => { text(W / 2, y, s, f(400, 14.5), C.ink2, 'center'); y += 21; });
  y += 8;

  if (M.anTien) {
    const L = wrap('Bạn không có ca ở quán này ngày này nên phần tiền được ẩn.', f(400, 13.5), W - 2 * PAD - 24); const h = 20 + L.length * 19;
    ops.push({ t: 'rect', x: PAD, y, w: W - 2 * PAD, h, r: 12, fill: C.infoBg }); L.forEach((s, i) => text(PAD + 12, y + 24 + i * 19, s, f(400, 13.5), C.infoInk)); y += h + 10;
  } else {
    card('Kết quả tiền', null, () => {
      first = true; const K = M.ketQua || {};
      for (const [lab, x] of [['Tiền mặt', K.tm], ['Chuyển khoản', K.ck]]) {
        if (!K.coSo || !x) { dong(lab, 'Quản lý sẽ đối soát', { dam: false }); continue; }
        const q = ketQuaChu(x.left); dong(lab, '', { the: { s: q.chu, bg: q.ok ? C.okBg : C.wBg, ink: q.ok ? C.okInk : C.wInk } });
      }
      y += 2; text(PAD + CP, y + 13, 'Quản lý sẽ đối soát lại.', f(400, 12.5), C.muted); y += 18;
    });
    card('Tiền trong ca', null, () => {
      y += 4; hop('Tiền mặt', M.tien.tm); hop('Chuyển khoản', M.tien.ck);
      first = true; if (M.tien.tongFabi !== null) dong('Tổng doanh thu Fabi', fmtSo(M.tien.tongFabi));
    });
    card('Thu chi trong ca', String(M.thuChi.length), () => {
      first = true; if (!M.thuChi.length) trong('Không có khoản thu chi nào.');
      M.thuChi.forEach((x) => dong(x.nd, (x.amount > 0 ? '+' : '') + fmtSo(x.amount), { phu: x.pm }));
      if (M.luanChuyen) dong('Luân chuyển tiền mặt → chuyển khoản', (M.luanChuyen > 0 ? '+' : '') + fmtSo(M.luanChuyen));
    });
    const tong = M.noMoi.reduce((s, x) => s + x.amount, 0);
    card('Khách nợ', M.noMoi.length ? `${M.noMoi.length} · ${fmtSo(tong)}` : '0', () => {
      first = true; if (!M.noMoi.length) trong('Không có nợ mới trong ca.');
      M.noMoi.forEach((x) => dong(x.ten, fmtSo(x.amount), { phu: `Nợ mới trong ca · ${x.loai}${x.daTra ? ' · đã trả' : ''}` }));
      M.traNo.forEach((x) => dong(`Khách trả nợ cũ: ${x.ten}`, fmtSo(x.amount), { phu: [x.pm, x.tu ? 'nợ từ ' + x.tu : ''].filter(Boolean).join(' · ') }));
    });
  }
  card('Người làm ca', String(M.nguoi.length), () => {
    first = true; if (!M.nguoi.length) trong('Phiếu chưa có nhân viên.');
    M.nguoi.forEach((x) => (x.nghi ? dong(x.ten, '', { the: { s: 'Nghỉ', bg: C.offBg, ink: C.offInk }, phu: x.nghi === 'nghỉ' ? '' : `Lý do: ${x.nghi}` }) : dong(x.ten, x.gio)));
  });
  card('Bàn giao cho ca sau', String(M.banGiao.length), () => { first = true; if (!M.banGiao.length) trong('Không có việc bàn giao.'); M.banGiao.forEach((s) => dong(s, '', { dam: false })); });
  card('Nhận hàng kho tổng', null, () => { first = true; dong(M.hang, '', { dam: false }); });

  // chân ảnh
  ops.push({ t: 'line', x1: PAD, x2: W - PAD, y: y + 2, dash: true }); y += 20;
  text(PAD, y, `Milano · phiếu chốt ca #${M.soPhieu}`, f(400, 12), C.muted); text(W - PAD, y, `Tải lúc ${hmDm(taiLuc)}`, f(400, 12), C.muted, 'right');
  return { ops, h: y + 18 };
}

function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export async function veAnh(M, { taiLuc = new Date() } = {}) {
  try { await document.fonts?.load?.(f(700, 14)); await document.fonts?.load?.(f(400, 14)); await document.fonts?.ready; } catch (_) { /* không có font web thì dùng font máy */ }
  const cv = document.createElement('canvas'); const ctx = cv.getContext('2d');
  const { ops, h } = dung(M, ctx, taiLuc);
  const s = W * S * h * S > 16e6 ? 1 : S;   // iPhone giới hạn ~16,7 triệu điểm ảnh: phiếu rất dài thì vẽ tỉ lệ 1
  cv.width = W * s; cv.height = Math.ceil(h * s);
  ctx.scale(s, s); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h); ctx.textBaseline = 'alphabetic';
  for (const o of ops) {
    if (o.t === 'rect') { rrect(ctx, o.x, o.y, o.w, o.h, o.r); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 1; ctx.stroke(); } }
    else if (o.t === 'line') { ctx.beginPath(); ctx.setLineDash(o.dash ? [4, 3] : []); ctx.strokeStyle = o.dash ? '#d8ccbd' : C.soft; ctx.lineWidth = 1; ctx.moveTo(o.x1, o.y + 0.5); ctx.lineTo(o.x2, o.y + 0.5); ctx.stroke(); ctx.setLineDash([]); }
    else if (o.t === 'text') { ctx.font = o.font; ctx.fillStyle = o.color; ctx.textAlign = o.align; ctx.fillText(o.s, o.x, o.y); }
    else if (o.t === 'ok') {
      ctx.beginPath(); ctx.arc(o.x, o.y, 29, 0, Math.PI * 2); ctx.fillStyle = C.green; ctx.fill();
      ctx.beginPath(); ctx.moveTo(o.x - 9, o.y + 0.5); ctx.lineTo(o.x - 3, o.y + 6.5); ctx.lineTo(o.x + 9, o.y - 6.5);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }
  return new Promise((ok, loi) => cv.toBlob((b) => { cv.width = 0; cv.height = 0; if (b) ok(b); else loi(new Error('Không tạo được ảnh.')); }, 'image/png'));   // trả bộ nhớ canvas (iPhone bấm nhiều lần)
}

// Điện thoại có chia sẻ tệp → bảng chia sẻ; bấm Huỷ → 'huy' (không báo lỗi); còn lại tải tệp về máy.
export async function taiAnh(blob, ten) {
  const file = typeof File === 'function' ? new File([blob], ten, { type: 'image/png' }) : null;
  if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: ten }); return 'share'; }
    catch (e) { if (e && e.name === 'AbortError') return 'huy'; /* chia sẻ lỗi → tải tệp */ }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'tai';
}
