const menu = document.getElementById('menu');
document.querySelector('[data-menu-open]').addEventListener('click', () => menu.showModal());
document.querySelector('[data-menu-close]').addEventListener('click', () => menu.close());
menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); }); // tap outside
matchMedia('(min-width: 64rem)').addEventListener('change', () => menu.close());
