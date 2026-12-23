// Trang "Chốt ca thành công" (anh Tiến duyệt 23/12/2026): dựng nội dung phiếu đã gửi từ app_ca_get — dùng chung cho trang (HTML) và ảnh tải xuống (canvas),
// để hai bên luôn khớp. Hàm thuần, không import gì (bài thử: node kiem_tra/chot_ca_xong_tinh.mjs).
// Kết quả tiền: R.money (quản lý / Chủ) hoặc R.ket_qua (người trong ca, tệp 356) — số máy chủ tính, web không tự tính lệch.
// Bảng tiền theo đúng công thức moneyTable của pages/phieu_ca.js (dòng "Khác" = phải có − các dòng đã biết).

const num = (x) => (x === null || x === undefined || x === '' ? null : Number(x));
const sum = (xs, f) => (xs || []).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const dd = (d) => (d ? `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}` : '');
const hm = (t) => String(t || '').slice(11, 16);
const gio5 = (t) => String(t || '').slice(0, 5);
const PM = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
const NO_LOAI = { muon: 'Nợ tiền mặt', ck: 'Nợ chuyển khoản', bill: 'Nợ hoá đơn' };
export const KHAC = 'Khác (phiếu chi, nộp quỹ…)';   // cùng nhãn bảng tiền của phiếu đã gửi (pages/phieu_ca.js)
const HANG = {khong: 'Không nhận hàng trong ca', du: 'Nhận đủ', thieu: 'Nhận thiếu' };

const khongDau = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

// Số hiện ra: 1.234.567 · âm dùng dấu "−" như bản vẽ; dòng thu / chi có dấu, dòng số dư / tổng không dấu
export const fmtSo = (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? '—'
  : (Number(v) < 0 ? '−' : '') + String(Math.abs(Math.round(Number(v)))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
const KHONG_DAU = ['Đầu ca', 'Bán (Fabi)', 'Phải có', 'Phải nhận', 'Đếm được', 'Hotline báo', 'Ngân hàng nhận'];
export const soDong = (x) => (x.v === null || x.v === undefined ? '—' : !KHONG_DAU.includes(x.k) && Number(x.v) > 0 ? '+' + fmtSo(x.v) : fmtSo(x.v));
export const ketQuaChu = (left) => (Number(left) === 0 ? { chu: '✓ khớp', ok: true } : { chu: `lệch ${Number(left) > 0 ? '+' : ''}${fmtSo(left)}`, ok: false });

// LHP Sáng 23/12 → "LHP_Sang_23-12.png"
export function tenTep(R) {
  const d = String(R.work_date || '');
  return `${khongDau(R.branch_code).replace(/[^A-Za-z0-9]/g, '')}_${khongDau(R.shift).replace(/[^A-Za-z0-9]/g, '')}_${d.slice(8, 10)}-${d.slice(5, 7)}.png`;
}

function bangTien(R, K) {
  const moves = (R.moves || []).filter((m) => !m.auto);
  const thuong = moves.filter((m) => !m.exchange_key);
  const part = (kind, duong) => sum(thuong.filter((m) => m.kind === kind && (duong ? Number(m.amount) > 0 : Number(m.amount) < 0)), (m) => m.amount);
  const lc = sum(moves.filter((m) => m.exchange_key && m.kind === 'chuyen_khoan'), (m) => m.amount);
  const debts = R.debts || [];
  const col = (k) => sum((R.open_debts || []).filter((d) => Number(d.closed_report_id) === Number(R.id) && d.collect_kind === k), (d) => d.amount);
  const sal = sum((R.staff || []).filter((s) => s.worked && Number(s.cash_paid) > 0), (s) => s.cash_paid);
  const cc = num(R.cash_counted);
  const ckReal = K && K.bank_ok ? num(K.bank_received) : num(R.reported_transfer);
  const tmGap = K ? num(K.tm_left) : null, ckGap = K ? num(K.ck_left) : null;
  const tmMust = tmGap === null || cc === null ? null : cc - tmGap;
  const ckMust = ckGap === null || ckReal === null ? null : ckReal - ckGap;
  const tm = [
    { k: 'Đầu ca', v: num(R.opening_cash ?? R.ipos_opening) ?? 0 }, { k: 'Bán (Fabi)', v: num(R.pos_cash) ?? 0 },
    { k: 'Thu nợ', v: col('tien_mat') }, { k: 'Thu', v: part('tien_mat', true) }, { k: 'Chi', v: part('tien_mat', false) },
    { k: 'Cho nợ / mượn', v: -sum(debts.filter((d) => d.kind === 'muon'), (d) => d.amount) },
    { k: 'Luân chuyển', v: -lc }, { k: 'Lương tiền mặt', v: -sal },
  ];
  const ck = [
    { k: 'Bán (Fabi)', v: num(R.pos_transfer) ?? 0 }, { k: 'Thu nợ', v: col('chuyen_khoan') },
    { k: 'Thu', v: part('chuyen_khoan', true) }, { k: 'Chi', v: part('chuyen_khoan', false) },
    { k: 'Nợ chuyển khoản', v: -sum(debts.filter((d) => d.kind === 'ck'), (d) => d.amount) }, { k: 'Luân chuyển', v: lc },
  ];
  const luonHien = ['Đầu ca', 'Bán (Fabi)', 'Thu', 'Chi'];
  const gon = (rows) => rows.filter((x) => luonHien.includes(x.k) || x.v);
  const chot = (rows, must, mustK, real, realK) => {
    const out = gon(rows);
    if (must !== null) {
      const khac = must - sum(rows, (x) => x.v);
      if (khac) out.push({ k: KHAC, v: khac });
      out.push({ k: mustK, v: must });
    }
    out.push({ k: realK, v: real, dam: true });
    return out;
  };
  return {
    tm: chot(tm, tmMust, 'Phải có', cc, 'Đếm được'),
    ck: chot(ck, ckMust, 'Phải nhận', ckReal, K && K.bank_ok ? 'Ngân hàng nhận' : 'Hotline báo'),
    tongFabi: num(R.total_revenue),
  };
}

export function xongModel(R, { gio = null } = {}) {
  const anTien = !!R.an_tien;
  const K = R.money || R.ket_qua || null;
  const dau = {
    quan: R.branch_code || '', ca: R.shift || '', ngay: dd(R.work_date),
    gio: gio && gio.start ? `${gio5(gio.start)}–${gio5(gio.end)}` : '',
    guiLuc: hm(R.completed_at), nguoiGui: R.completed_by_name || '',
  };
  const ketQua = anTien ? null : K
    ? { coSo: true, tm: num(K.tm_left) === null ? null : { left: num(K.tm_left) }, ck: num(K.ck_left) === null ? null : { left: num(K.ck_left) } }
    : { coSo: false, tm: null, ck: null };
  const moves = (R.moves || []).filter((m) => !m.auto);
  const hang = (HANG[R.goods_status] || HANG.khong) + (R.goods_note ? ` · ${R.goods_note}` : '');
  return {
    soPhieu: R.id, dau, anTien, ketQua,
    tien: anTien ? null : bangTien(R, K),
    thuChi: anTien ? [] : moves.filter((m) => !m.exchange_key).map((m) => ({ nd: m.note || '', pm: PM[m.kind] || '', amount: Number(m.amount) || 0 })),
    luanChuyen: anTien ? 0 : sum(moves.filter((m) => m.exchange_key && m.kind === 'chuyen_khoan'), (m) => m.amount),
    noMoi: anTien ? [] : (R.debts || []).map((d) => ({ ten: d.table_name || '(không tên)', amount: Number(d.amount) || 0, loai: NO_LOAI[d.kind] || NO_LOAI.bill, daTra: !!d.closed_at })),
    traNo: anTien ? [] : (R.open_debts || []).filter((d) => Number(d.closed_report_id) === Number(R.id))
      .map((d) => ({ ten: d.table_name || '(không tên)', amount: Number(d.amount) || 0, pm: PM[d.collect_kind] || '', tu: d.from_shift ? `ca ${d.from_shift} ${dd(d.from_date)}` : dd(d.from_date) })),
    nguoi: (R.staff || []).map((s) => ({ ten: s.name || '', gio: s.worked ? `${gio5(s.time_in) || '—'} – ${gio5(s.time_out) || '—'}` : null, nghi: s.worked ? null : (s.absent_reason || 'nghỉ') })),
    banGiao: (R.handover || []).map((h) => h.content || '').filter(Boolean),
    hang,
  };
}
