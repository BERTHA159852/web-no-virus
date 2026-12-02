/* ============================================================
   state.js  -  Trạng thái chung của trò chơi.
   Không lưu gì vào trình duyệt: tải lại trang là về lại từ đầu.
   ============================================================ */

const State = {
  lang: 'vi',          // 'vi' hoặc 'en'
  enUnlocked: false,   // đã nhập đúng mã EN trong lần mở trang này chưa
  solved: { mine: false, sudoku: false, nono: false },   // 3 mini game đã giải chưa (giai đoạn 7 dùng để đổi X đỏ thành O xanh)

  // Khóa tương tác: mỗi lần lock() cộng 1, unlock() trừ 1.
  // Còn khóa nào chưa mở thì mọi click đều bị chặn.
  _locks: 0,

  isLocked() {
    return this._locks > 0;
  },

  lock() {
    this._locks++;
    this._syncBlocker();
  },

  unlock() {
    if (this._locks > 0) this._locks--;
    this._syncBlocker();
  },

  _syncBlocker() {
    const blocker = document.getElementById('blocker');
    if (blocker) blocker.hidden = this._locks === 0;
  }
};
