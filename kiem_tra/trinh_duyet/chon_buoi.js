// Dùng chung cho bài thử: chọn một buổi trên thanh chọn ngày của bảng Duyệt theo buổi (30/11: thay ô chọn buổi #x2p-g và ô Xem ngày #x2p-d).
// P = khung chứa bảng ('#db-x2' hoặc '#cd-x2'); key = 'YYYY-MM-DD|Ca'. Bấm đúng các nút người dùng bấm, không đặt giá trị ngầm.
const $ = (s) => document.querySelector(s);
export const dangXem = (P) => $(`${P} .cnb`)?.dataset.ca || '';
export async function moLich(P, th, sleep) {   // bật lịch và chuyển tới tháng th
  if (!$(`${P} .cnb-lich`)) $(`${P} [data-cnmo]`)?.click();
  for (let i = 0; i < 40 && !$(`${P} .cnb-lich`); i++) await sleep(50);
  for (let i = 0; i < 36 && $(`${P} .cnb-lich`) && $(`${P} .cnb-lich`).dataset.th !== th; i++) { $($(`${P} .cnb-lich`).dataset.th < th ? `${P} #cnb-thsau` : `${P} #cnb-thtr`).click(); await sleep(30); }
  for (let i = 0; i < 60 && $(`${P} .cnb-lich`)?.dataset.doc === 'dang'; i++) await sleep(50);
  return $(`${P} .cnb-lich`);
}
export async function chon(P, key, sleep) {
  const [d, s] = key.split('|'), cho = async (f) => { for (let i = 0; i < 80 && !f(); i++) await sleep(50); };
  if (!$(`${P} .cnb`)) return false;
  if (dangXem(P).split('|')[0] !== d) { await moLich(P, d.slice(0, 7), sleep); $(`${P} .cnb-lich [data-cnd="${d}"]`)?.click(); await cho(() => dangXem(P).split('|')[0] === d); await sleep(300); }
  if (dangXem(P) !== key) { $(`${P} [data-cnca="${s}"]`)?.click(); await cho(() => dangXem(P) === key); }
  await sleep(700);
  return dangXem(P) === key;
}
