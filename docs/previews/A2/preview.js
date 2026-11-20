const dialog = document.querySelector('#preview-dialog');
const content = {
  inquiry: ['هاب استعلام داده', '<p>در این تجربه، مسئولیت فنی هاب استعلام داده و توسعهٔ سرویس‌های واسط برای تبادل اطلاعات با سازمان‌های مالی در رزومه ثبت شده است.</p><p>تمرکز این بخش از کار، تأمین اطلاعات مورد نیاز موتور اعتبارسنجی و ارتباط میان سرویس‌ها بوده است.</p><p class="editorial-note">خلاصهٔ پیشنهادی از رزومه؛ جزئیات فنی، نام سازمان‌ها و نتایج پس از بررسی و تأیید شما افزوده می‌شوند.</p>'],
  credit: ['موتور اعتبارسنجی', '<p>در رزومه، مشارکت در راه‌اندازی مدل جدید اعتبارسنجی از طریق توسعهٔ میکروسرویس‌ها، سرویس‌های استعلام داده و سرویس محاسبهٔ امتیاز اعتباری آمده است.</p><p>این تجربه در کنار هدایت فنی تیم و هماهنگی با تیم زیرساخت ثبت شده است.</p><p class="editorial-note">این خلاصه برای بررسی شماست. نمودار معماری واقعی یا ادعای عددی در این پیش‌نمایش ارائه نشده است.</p>'],
  office: ['اتوماسیون اداری', '<p>مشارکت در توسعهٔ سامانهٔ اتوماسیون اداری، پیاده‌سازی قابلیت‌های گردش مکاتبات و توسعهٔ APIهای اتوماسیون از تجربه‌های ثبت‌شده در رزومه است.</p><p>بخش یکپارچه‌سازی این کار، ارتباط سامانه‌ها و گردش نامه‌ها را پوشش می‌دهد.</p><p class="editorial-note">خلاصهٔ پیشنهادی از رزومه؛ انتشار نام محصول و شرح کامل پروژه به تأیید شما نیاز دارد.</p>'],
  articles: ['نوشته‌های فنی', '<p>محتوای تأییدشده‌ای برای نمایش در این پیش‌نمایش ارائه نشده است. عنوان یا مقالهٔ ساختگی جای آن قرار نگرفته است.</p><p>این پیوند در A2 تنها جایگاه بخش نوشته‌ها در ناوبری را نشان می‌دهد.</p>'],
  resources: ['منابع توسعه‌دهندگان', '<p>فایل یا منبع قابل انتشار هنوز برای این پیش‌نمایش ارائه نشده است.</p><p>طراحی صفحهٔ منابع پس از تأیید جهت بصری صفحهٔ اصلی بررسی می‌شود.</p>'],
  language: ['زبان پیش‌نمایش', '<p>این نسخه برای بررسی طراحی فارسی و چیدمان راست‌به‌چپ آماده شده است.</p><p>نسخه‌های انگلیسی و ترکی، مطابق تصمیم‌های A1، در دامنهٔ محصول باقی می‌مانند؛ ترجمهٔ تأییدشده در این پیش‌نمایش موجود نیست.</p>'],
  contact: ['گفت‌وگو دربارهٔ همکاری', '<p>این بخش جایگاه دعوت به همکاری را در طراحی نشان می‌دهد.</p><p>مسیر تماس عمومی هنوز تأیید نشده است. اطلاعات تماس خصوصی رزومه در پیش‌نمایش قرار نگرفته و در این مرحله پیامی ارسال نمی‌شود.</p>']
};
let lastTrigger;
document.querySelectorAll('[data-dialog]').forEach(button => button.addEventListener('click', () => {
  const entry = content[button.dataset.dialog];
  document.querySelector('#dialog-title').textContent = entry[0];
  document.querySelector('#dialog-content').innerHTML = entry[1];
  lastTrigger = button;
  dialog.showModal();
}));
document.querySelectorAll('.dialog-close').forEach(button => button.addEventListener('click', () => dialog.close()));
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }
});
dialog.addEventListener('close', () => lastTrigger?.focus());
const themeButton = document.querySelector('.theme-toggle');
themeButton.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', dark ? 'فعال کردن حالت روشن' : 'فعال کردن حالت تیره');
});
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'باز کردن فهرست');
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'بستن فهرست' : 'باز کردن فهرست');
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', event => { if (event.target.closest('a,button')) closeMenu(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { closeMenu(); menuButton.focus(); }
});
const aboutButton = document.querySelector('.about-more');
aboutButton.addEventListener('click', () => {
  const open = aboutButton.getAttribute('aria-expanded') !== 'true';
  aboutButton.setAttribute('aria-expanded', String(open));
  document.querySelector('#about-details').hidden = !open;
  aboutButton.innerHTML = open ? 'بستن توضیحات <span aria-hidden="true">−</span>' : 'بیشتر دربارهٔ من <span aria-hidden="true">＋</span>';
});
