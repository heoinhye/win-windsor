// js/pages/market.js
(function () {
  const container = document.getElementById('page-market');
  if (!container) return;

  // 칩 필터링 클릭 이벤트
  container.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;

    container.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
  });
})();