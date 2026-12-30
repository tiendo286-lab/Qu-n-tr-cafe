// Bài thử chữ Việt của trang LOG (docs/js/log_nhan.js): mọi thao tác máy chủ có ghi sổ đều có chữ Việt. Chạy: jsc -m kiem_tra/log_nhan.mjs
// Thêm hàm máy chủ có app_log('ten_moi', …) thì thêm tên vào đây và vào ACTION.
import { ACTION, actLabel } from '../docs/js/log_nhan.js';

const L = `am_tien_bo_gan am_tien_bo_ghep am_tien_bo_quan_chiu am_tien_bo_thu_khac am_tien_bo_trung_208 am_tien_bo_trung_213 am_tien_duyet_ghep am_tien_ghep
am_tien_quan_chiu am_tien_thu_khac am_tien_tru_luong am_tien_tu_choi_ghep bao_nhan_hang bat_dau_xep_lich bo_dong_nghi_chuyen_quan bo_ghep_phieu_chi
bo_nhan_phan_ca ca_cach_thu cam_ket cam_ket_anh cap_mat_khau_hang_loat cap_mat_khau_tam cap_nhat_order_vao_lich cap_nhat_quy_trinh
chi_luong_gan cho_vay cho_vay_sua cho_vay_xoa khach_no_tru_luong khach_no_tru_luong_huy ca_thieu_phieu kho_quy_so_dau kho_quy_ghi kho_quy_tra kho_quy_nhan kho_quy_bu_tru kho_quy_huy kho_quy_ca_muon chot_thang chot_thang_khoan chot_thang_xoa_khoan chot_tuan
cong_no_nguoi dang_tai_lieu danh_dau_doc_noi_quy danh_gia_bo_tieu_chi danh_gia_giai_trinh danh_gia_mo_thang danh_gia_sua danh_gia_ten_tieu_chi
danh_gia_tra_loi danh_gia_tru danh_gia_xoa danh_gia_khoi_phuc khoi_phuc_lich_tuan sua_dinh_bien sua_gio_ca sua_lich_co_dinh xoa_lich_co_dinh dao_tao_bo_giao_ca dao_tao_bo_sung dao_tao_chon_nguoi_nhan_xet dao_tao_doi_hd_chinh dao_tao_giao_hang_loat
dao_tao_giao_lai dao_tao_lay_lai dao_tao_phan_cong_ca dao_tao_phan_cong_huong_dan dao_tao_remind dao_tao_review dao_tao_xac_nhan_dat dem_lai_ket
di_lam_lai doi_ca_khoi_duyet doi_co_so_giu_trang_thai doi_lich_nho_thay doi_soat_bao_no doi_soat_bao_no_xoa doi_soat_bo_thu_no doi_soat_ca
doi_soat_cuoi_ngay doi_soat_ket_qua doi_soat_luu_phan_tien doi_soat_mo_khoa doi_soat_muon_thanh_rut_tm doi_soat_sua_ban_giao doi_soat_sua_muc doi_soat_sua_thang
doi_soat_sua_thu_no doi_soat_thu_no doi_vai_tro dong_order_som ds2_hoan_thanh duyet_nghi_lam_thay ghep_phieu_chi ghi_nhan_no luong_mo_khoa luong_khoa_lai doi_co_so_di_lam
ghi_nhan_no_xoa gianh_quyen_xep giao_co_so_chot_thang gio_fabi_loi hang_hoa_bo_ghep hang_hoa_chot_thang hang_hoa_doi_soat_xong hang_hoa_hoa_don_bu
hang_hoa_khong_hoa_don hang_hoa_kiem_soat hang_hoa_kt_doi_soat hang_hoa_kt_mo_lai hang_hoa_mo_lai_doi_soat hang_hoa_mo_lai_thang hang_hoa_ngoai_phieu hang_hoa_nhan
hang_hoa_nhan_bu hang_hoa_tach_hang_thua hang_hoa_tra_kho hang_hoa_xoa_nhan_bu hang_hoa_xoa_phieu_nhan hoan_thanh_chot_ca hoan_thanh_doi_soat ke_toan_so_du
ke_toan_sua_tai_khoan ke_toan_them_hoa_don ke_toan_them_tai_khoan ke_toan_tien_ve_cham ke_toan_xoa_hoa_don ke_toan_xoa_tai_khoan khach_no_bo_thu khach_no_gia_dinh
khach_no_sua khach_no_them khach_no_thu khach_no_xoa khieu_nai_lam_thay khoa_tai_khoan khoan_am_sua khoan_am_tinh_trang
khoan_am_xoa khoi_phuc_order kiem_quy_dieu_chinh lech_nho_huy_tu_tao lech_nho_loi lech_nho_tu_tao loai_thu_chi luan_chuyen_quy
luan_chuyen_quy_xoa mo_lai_doi_soat mo_lai_phieu_ca mo_lai_thang mo_lai_tuan mo_phieu_chot_ca ngung_lam nguoi_vay
nhan_ket nhan_lai_phan_ca nhan_phan_ca nhap_du_lieu nhap_excel_nhan_vien nhap_form_order nhap_hang_bao_nhan nhap_hang_ghep_hoa_don
nhap_hang_hoa_don nhap_hang_khong_hoa_don nhap_hang_tai_lai nhap_hang_xoa_hoa_don nhom_mon_fabi nhom_thu_chi_loai no_doi_loai no_sang_gia_dinh
pc_assign_save pc_custom_delete pc_custom_save pc_job_save pc_kt_set pc_penalty_set pc_reassign phan_loai_nghi_lam_thay
phan_quyen phieu_chi_ck phieu_chi_ck_xoa quay_lai_order quy_ngoai_khoan quy_ngoai_xoa quy_tac_cong_viec quyen_cong_them
so_quy_kiem_quy so_quy_ngay so_quy_phieu_rut so_quy_so_du_dau so_quy_xac_nhan_rut so_quy_xoa_phieu_rut stc_bo_sua_so_fabi stc_chot_ca
stc_chot_tien_ca stc_doi_luan_chuyen stc_duyet_sua_so_fabi stc_gan_no stc_ghep_cho_duyet stc_hoan_thanh_ds stc_huy_gan_no stc_huy_lech_mo_ca
stc_huy_xu_ly_lech stc_lech_mo_ca stc_mo_lai_chot stc_mo_lai_hoan_thanh stc_nguoi_no stc_nguoi_no_luu stc_no_ca_thanh_luan_chuyen stc_quan_chiu_cho_duyet
stc_quan_chiu_duyet stc_quan_chiu_tu_choi stc_sua_no_ca stc_sua_so_fabi stc_sua_theo_fabi stc_tra_ve_ca_web stc_treo_dong stc_treo_dung
stc_xep_no stc_xoa_luan_chuyen stc_xoa_no_ca sua_ca sua_cai_dat_order sua_cap_bac sua_chi_nhanh sua_gio_chot
sua_gio_order sua_gio_order_tuan sua_lai_phan_ca sua_nhan_vien sua_order sua_vai_tro tai_file_fabi tao_cuoc_hop
tao_phieu_dao_tao tao_tai_khoan tao_tai_khoan_thu_viec tao_tuan them_ca them_chi_nhanh them_lich_co_dinh them_nhan_vien them_vai_tro
thu_chi_bo_doi_soat thu_chi_bo_thanh_no thu_chi_doi_cho_vay thu_chi_doi_nhom_loat thu_chi_doi_soat thu_chi_khoan thu_chi_sua_khoan_ca thu_chi_thanh_no
thu_chi_xoa_khoan tra_ho_kho_tong tra_no_vay tra_no_vay_sua tra_no_vay_xoa tra_tien_mat_ngoai_le tu_kiem_tien_lech vuot_dinh_bien
tu_xep_bo_chong_gio mat_o_lich_co_dinh huy_viec_giao xem_nhu xep_lich xep_lich_tong xep_lich_tu_dong xoa_ca xoa_co_so xoa_lich_tuan xoa_nhan_vien
xoa_order_tuan xoa_phieu_dao_tao xoa_tai_khoan xoa_tai_lieu xong_phan_ca xu_ly_khieu_nai_lam_thay xuat_du_lieu_zip sao_luu_hong
stc_bo_tich stc_huy_quan_chiu stc_khoi_phuc ke_toan_tien_ve_cham_xoa
hrm_khoan_them hrm_khoan_sua hrm_khoan_xoa`.split(/\s+/).filter(Boolean);
let n = 0; const hong = []; const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
for (const a of L) { const t = ACTION[a]; ok(t && !/_/.test(t) && t[0] === t[0].toUpperCase() && t.length >= 5 && t.length <= 70, `${a}: ${t || 'chưa có chữ'}`); ok(actLabel(a) === t, `${a}: nhãn hiện ra khác bảng`); }
ok(new Set(Object.values(ACTION)).size >= Object.keys(ACTION).length - 4, 'quá nhiều thao tác khác nhau chung một chữ');
ok(actLabel('thao_tac_la_chua_co') === 'thao tac la chua co', 'thao tác lạ: hiện tên mã bỏ gạch dưới như cũ');
ok(ACTION.mo_phieu_chot_ca === 'Mở phiếu chốt ca' && ACTION.hoan_thanh_doi_soat === 'Hoàn thành đối soát' && ACTION.ghep_phieu_chi === 'Ghép phiếu chi trả lương' && ACTION.chot_tuan === 'Chốt tuần', 'chữ cũ giữ nguyên');
print(hong.length ? `HỎNG ${hong.length}/${n}: ${hong.slice(0, 40).join(' | ')}` : `ĐẠT ${n} ý (${L.length} thao tác)`);
