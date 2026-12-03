// GIẢ LẬP tệp 273 + 275 (luật chốt tiền): phiếu "Chuyển tiền về quỹ" làm trong ca khi ngân hàng của ca nhận âm HOẶC chuyển khoản của ca thiếu (tệp 275).
// Bài thử gán window.__VQ[<mã ca>] = { received, thieu, accounts, months, need, can, oldOuts } trước khi mở trang đối soát ca; ca không có trong __VQ thì máy chủ trả rỗng.
// Lưu phiếu: thêm vào slips, cộng số tiền vào received (như cộng phần chuyển ra của tài khoản), trừ phần thiếu; xoá thì trả lại. Hoàn thành bị chặn khi need và received < 0.
// oldOuts = phiếu chi chuyển khoản cũ (shift_bank_outs: chi_phi / rut_quy cũ) — hiện ở 'outs'; xoá phiếu chi cũ qua app_ca_bank_out_delete.
export function makeLct(T, me, CA) {
  const V = window.__VQ = window.__VQ || {};
  const log = window.__VQLOG = [];
  const ten = () => `${me.code} – ${me.name}`;
  const get = (id) => V[id] || null;
  const outsOf = (x) => [...(x.oldOuts || []), ...(x.slips || []).map((s) => ({ id: s.out_id, kind: 'rut_quy', amount: s.amount, note: s.note, account: s.account, ve_quy: true, month: s.month, status: s.status, loan: false }))];
  const O = {
    app_ca_ve_quy({ p_report }) {
      const x = get(p_report);
      if (!x) return { report_id: p_report, received: null, need: false, can: false, accounts: [], slips: [], months: [], thieu: 0, outs: [] };
      const kho = Number(x.kho || 0);
      return { report_id: p_report, need: false, can: true, accounts: [], months: [], slips: [], ...x, received: x.received, kho, con: x.received + kho, need: !!x.need && x.received + kho < 0,
        thieu: Number(x.thieu || 0), outs: outsOf(x) };
    },
    app_ca_ve_quy_save({ p_report, p }) {
      const x = get(p_report); if (!x) throw new Error('Không tìm thấy ca.');
      log.push(['save', p_report, { ...p }]);
      if (x.done) throw new Error('Ca đã hoàn thành đối soát — bấm Mở lại trước.');
      if (!(p.amount > 0)) throw new Error('Nhập số tiền lớn hơn 0.');
      if (!p.month) throw new Error('Chọn tiền của tháng nào.');
      const m = (x.months || []).find((y) => y.month === p.month); if (!m) throw new Error('Chỉ chọn tiền của tháng của ca hoặc tháng trước.');
      if (m.closed) throw new Error('Tháng này của cơ sở này đã CHỐT — Chủ mở lại tháng trước khi ghi thêm phiếu rút.');
      const cap = Math.max(-(x.received + Number(x.kho || 0)), Number(x.thieu || 0));   // tệp 275
      if (!(cap > 0)) throw new Error('Chuyển khoản của ca này không thiếu và ngân hàng không nhận âm — không cần phiếu chuyển tiền về quỹ.');
      if (p.amount > cap) throw new Error(`Số tiền phiếu (${p.amount.toLocaleString('vi-VN')}đ) lớn hơn phần chuyển khoản còn thiếu của ca (${cap.toLocaleString('vi-VN')}đ).`);
      x.slips = x.slips || []; const id = 800 + x.slips.length + 1;
      const k = (x.accounts || []).find((a) => a.id === p.account_id) || (x.accounts || [])[0] || {};
      const th = Math.min(Number(x.thieu || 0), p.amount);
      x.slips.push({ out_id: id, withdrawal_id: 9800 + id, amount: p.amount, account: k.bank ? `${k.bank} ${k.account_no}` : '', month: p.month, kind: p.month < String(x.ca_month || p.month) ? 'cuoi_thang' : 'giua_thang',
        status: 'cho_nhan', note: p.note || '', by: ten(), at: '2026-12-03 10:00:00', th });
      x.received += p.amount; x.thieu = Number(x.thieu || 0) - th; if (k.id) k.received += p.amount;
      return id;
    },
    app_ca_ve_quy_delete({ p_out, p_reason }) {
      log.push(['delete', p_out, p_reason]);
      const x = Object.values(V).find((y) => (y.slips || []).some((s) => s.out_id === p_out) || (y.oldOuts || []).some((s) => s.id === p_out && s.kind === 'rut_quy'));
      if (!x) throw new Error('Không tìm thấy phiếu (có thể đã bị xoá).');
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do xoá phiếu chi.');
      if (x.done) throw new Error('Ca đã hoàn thành đối soát — bấm Mở lại trước.');
      const o = (x.oldOuts || []).find((y) => y.id === p_out); if (o) { x.oldOuts = x.oldOuts.filter((y) => y !== o); return; }
      const s = x.slips.find((y) => y.out_id === p_out); x.slips = x.slips.filter((y) => y !== s); x.received -= s.amount; x.thieu = Number(x.thieu || 0) + Number(s.th || 0);
    },
  };
  // phiếu chi chuyển khoản cũ của ca trong __VQ: xoá ở đây; còn lại như máy chủ giả cũ (kt_gia)
  { const cu = CA.app_ca_bank_out_delete;
    O.app_ca_bank_out_delete = function (a) {
      const x = Object.values(V).find((y) => (y.oldOuts || []).some((s) => s.id === a.p_out));
      if (!x) return cu ? cu.call(this, a) : null;
      log.push(['bo_delete', a.p_out, a.p_reason]);
      if (!(a.p_reason || '').trim()) throw new Error('Ghi lý do xoá phiếu chi.');
      x.oldOuts = x.oldOuts.filter((s) => s.id !== a.p_out); return null;
    }; }
  // Hoàn thành: ca còn nhận âm mà chưa có phiếu → chặn (như app_stc_ds_done tệp 273)
  const chan = (id) => { const x = get(id); const con = x ? x.received + Number(x.kho || 0) : 0; if (x && x.need && con < 0) throw new Error(`Ngân hàng ca này còn −${Math.abs(con).toLocaleString('vi-VN')} chưa có phiếu (tiền đã chuyển khỏi tài khoản quán). Làm phiếu "Chuyển tiền về quỹ" ở bước ② Tiền — hoặc phiếu chi chuyển khoản nếu đó là khoản chi — rồi mới Hoàn thành.`); };
  for (const n of ['app_ds2_finish', 'app_stc_ds_done']) {
    const cu = CA[n]; if (!cu) continue;
    O[n] = function (a) { chan(a.p_report); const r = cu.call(this, a); const x = get(a.p_report); if (x) x.done = true; return r; };
  }
  // ngân hàng nhận của ca trong sổ tháng (bank_ck) = số received của __VQ (máy chủ dùng chung app__kt_bank_sum);
  // ca có phiếu chi cũ / phần thiếu → bank_ca trỏ về ca (như app__bank_out_map) để trang hỏi app_ca_ve_quy
  if (CA.app_stc_month) { const cu = CA.app_stc_month; O.app_stc_month = function (a) { const r = cu.call(this, a);
    for (const c of (r && r.cas) || []) { const x = get(c.id); if (!x) continue; if (x.received != null) c.bank_ck = x.received;
      if ((x.oldOuts || []).length || (x.slips || []).length || Number(x.thieu || 0) > 0) r.bank_ca = { ...(r.bank_ca || {}), ['w:gia' + c.id]: { id: c.id, shift: c.shift, date: c.date } }; }
    return r; }; }
  if (CA.app_ds2_reopen) { const cu = CA.app_ds2_reopen; O.app_ds2_reopen = function (a) { const r = cu.call(this, a); const x = get(a.p_report); if (x) x.done = false; return r; }; }
  return O;
}
