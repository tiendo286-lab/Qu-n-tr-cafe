// Trang Theo dõi đọc nội quy đã gộp vào trang Cam kết (anh Tiến chốt 29/11/2026): #/cam-ket có tiến trình đọc của từng người,
// mục lọc "Chưa đọc đủ" và dòng từng bài còn mấy người chưa đọc. Tệp này chỉ còn chuyển đường cũ sang trang mới.
export const perm = ['ke_toan', 'quan_ly_nhan_vien'];

export async function render({ params }) {
  location.replace(params.loc === 'chua_ky' ? '#/cam-ket' : '#/cam-ket?loc=chua_doc');
  return { title: 'Cam kết', html: '' };
}
