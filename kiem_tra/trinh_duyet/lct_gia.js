// GIẢ LẬP tệp 272 (luật chốt tiền đợt 1b): phiếu "Chuyển tiền về quỹ" làm trong ca khi ngân hàng của ca nhận âm.
// Bài thử gán window.__VQ[<mã ca>] = { received, accounts, months, need, can } trước khi mở trang đối soát ca; ca không có trong __VQ thì không có khung.
// Lưu phiếu: thêm vào slips, cộng số tiền vào received (như cộng phần chuyển ra của tài khoản); xoá thì trừ lại. Hoàn thành bị chặn khi need và received < 0.
export function makeLct(T, me, CA) {
  const V = window.__VQ = window.__VQ || {};
  const log = window.__VQLOG = [];
  const ten = () => `${me.code} – ${me.name}`;
  const get = (id) => V[id] || null;
  const O = {
    app_ca_ve_quy({ p_report }) {
      const x = get(p_report);
      if (!x) return { report_id: p_report, received: null, need: false, can: false, accounts: [], slips: [], months: [] };
      const kho = Number(x.kho || 0);
      return { report_id: p_report, need: false, can: true, accounts: [], months: [], slips: [], ...x, received: x.received, kho, con: x.received + kho, need: !!x.need && x.received + kho < 0 };
    },
    app_ca_ve_quy_save({ p_report, p }) {
      const x = get(p_report); if (!x) throw new Error('Không tìm thấy ca.');
      log.push(['save', p_report, { ...p }]);
      if (x.done) throw new Error('Ca đã hoàn thành đối soát — bấm Mở lại trước.');
      if (!(p.amount > 0)) throw new Error('Nhập số tiền lớn hơn 0.');
      if (!p.month) throw new Error('Chọn tiền của tháng nào.');
      const m = (x.months || []).find((y) => y.month === p.month); if (!m) throw new Error('Chỉ chọn tiền của tháng của ca hoặc tháng trước.');
      if (m.closed) throw new Error('Tháng này của cơ sở này đã CHỐT — Chủ mở lại tháng trước khi ghi thêm phiếu rút.');
      if (!(x.received + Number(x.kho || 0) < 0)) throw new Error('Ngân hàng ca này không còn phần âm chưa có phiếu — không cần phiếu chuyển tiền về quỹ.');
      x.slips = x.slips || []; const id = 800 + x.slips.length + 1;
      const k = (x.accounts || []).find((a) => a.id === p.account_id) || (x.accounts || [])[0] || {};
      x.slips.push({ out_id: id, withdrawal_id: 9800 + id, amount: p.amount, account: k.bank ? `${k.bank} ${k.account_no}` : '', month: p.month, kind: p.month < String(x.ca_month || p.month) ? 'cuoi_thang' : 'giua_thang',
        status: 'cho_nhan', note: p.note || '', by: ten(), at: '2026-12-03 10:00:00' });
      x.received += p.amount; if (k.id) k.received += p.amount;
      return id;
    },
    app_ca_ve_quy_delete({ p_out, p_reason }) {
      log.push(['delete', p_out, p_reason]);
      const x = Object.values(V).find((y) => (y.slips || []).some((s) => s.out_id === p_out)); if (!x) throw new Error('Không tìm thấy phiếu (có thể đã bị xoá).');
      if (!(p_reason || '').trim()) throw new Error('Ghi lý do xoá phiếu chi.');
      if (x.done) throw new Error('Ca đã hoàn thành đối soát — bấm Mở lại trước.');
      const s = x.slips.find((y) => y.out_id === p_out); x.slips = x.slips.filter((y) => y !== s); x.received -= s.amount;
    },
  };
  // Hoàn thành: ca còn nhận âm mà chưa có phiếu → chặn (như app_stc_ds_done tệp 272)
  const chan = (id) => { const x = get(id); const con = x ? x.received + Number(x.kho || 0) : 0; if (x && x.need && con < 0) throw new Error(`Ngân hàng ca này còn −${Math.abs(con).toLocaleString('vi-VN')} chưa có phiếu (tiền đã chuyển khỏi tài khoản quán). Làm phiếu "Chuyển tiền về quỹ" ở bước ② Tiền — hoặc phiếu chi chuyển khoản nếu đó là khoản chi — rồi mới Hoàn thành.`); };
  for (const n of ['app_ds2_finish', 'app_stc_ds_done']) {
    const cu = CA[n]; if (!cu) continue;
    O[n] = function (a) { chan(a.p_report); const r = cu.call(this, a); const x = get(a.p_report); if (x) x.done = true; return r; };
  }
  // ngân hàng nhận của ca trong sổ tháng (bank_ck) = số received của __VQ (máy chủ dùng chung app__kt_bank_sum)
  if (CA.app_stc_month) { const cu = CA.app_stc_month; O.app_stc_month = function (a) { const r = cu.call(this, a); for (const c of (r && r.cas) || []) { const x = get(c.id); if (x && x.received != null) c.bank_ck = x.received; } return r; }; }
  if (CA.app_ds2_reopen) { const cu = CA.app_ds2_reopen; O.app_ds2_reopen = function (a) { const r = cu.call(this, a); const x = get(a.p_report); if (x) x.done = false; return r; }; }
  return O;
}
