(function () {
  const currentYear = new Date().getFullYear();
  const buttons = document.querySelectorAll('.year-btn');
  const rows = document.querySelectorAll('.event-row');

  function filterYear(year) {
    rows.forEach(row => {
      row.style.display =
        (year === 'all' || row.dataset.year === String(year))
          ? '' : 'none';
    });
    buttons.forEach(btn => {
      btn.classList.toggle('year-btn--active', btn.dataset.year === String(year));
    });
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', () => filterYear(btn.dataset.year));
  });

  filterYear(currentYear);
})();
