'use strict';
const $ = (selector) => document.querySelector(selector);
const digits = (n) => n.toLocaleString('fa-IR');
const normalize = (s) => s.normalize('NFKC').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200e\u200f]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const dialog = $('#notice');
const notices = {
  contact: ['گفت‌وگو دربارهٔ همکاری', 'مسیر تماس عمومی هنوز برای انتشار تأیید نشده است. این دکمه محل دعوت به همکاری را در قالب نشان می‌دهد؛ در این پیش‌نمایش اطلاعاتی ارسال نمی‌شود.'],
  language: ['زبان پیش‌نمایش', 'این پیش‌نمایش محتوای فارسی دارد. ترجمه‌های انگلیسی و ترکی پس از آماده‌سازی و تأیید در دسترس قرار می‌گیرند.'],
  resources: ['منابع توسعه‌دهندگان', 'پیش‌نمایش منابع در این تسک ساخته نشده است.']
};
document.querySelectorAll('[data-dialog]').forEach((button) => button.addEventListener('click', () => {
  const [title, body] = notices[button.dataset.dialog];
  $('#notice-title').textContent = title;
  $('#notice-body').textContent = body;
  dialog.showModal();
}));
document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => dialog.close()));
const menu = $('.menu-toggle');
function closeMenu() { $('#navigation').classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'باز کردن فهرست'); }
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; $('#navigation').classList.toggle('is-open', open); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'بستن فهرست' : 'باز کردن فهرست'); });
document.addEventListener('keydown', (event) => { if(event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
const theme = $('.theme-toggle');
theme.addEventListener('click', () => { const dark = document.documentElement.dataset.theme !== 'dark'; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; theme.setAttribute('aria-pressed', String(dark)); theme.setAttribute('aria-label', dark ? 'فعال کردن حالت روشن' : 'فعال کردن حالت تیره'); });
if ($('#copy-code')) $('#copy-code').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#code').textContent); $('#copy-status').textContent = 'کد کپی شد.'; }
  catch { $('#copy-status').textContent = 'کپی خودکار در این مرورگر در دسترس نیست؛ کد را انتخاب و کپی کنید.'; }
});
const articles = [
  { topic:'architecture', label:'معماری نرم‌افزار', title:'مرز ماژول‌ها در یک مونولیت ماژولار کجاست؟', excerpt:'بررسی مسئولیت، مالکیت داده و قراردادهای ارتباطی با یک نمونهٔ کوچک در سی‌شارپ.', time:8, detail:true },
  { topic:'backend', label:'بک‌اند و API', title:'وقتی پاسخ سرویس بیرونی دیر می‌رسد', excerpt:'مهلت انتظار، لغو درخواست و تفاوت خطای گذرا با خطایی که تکرار آن کمکی نمی‌کند.', time:6, abstract:'پیش از افزودن تلاش مجدد، بودجهٔ زمانی درخواست را مشخص کنید. لغو درخواست مصرف‌کننده باید به فراخوانی پایین‌دستی منتقل شود. در عملیات دارای اثر جانبی، تکرار درخواست بدون تضمین تکرارپذیری امن می‌تواند مشکل تازه‌ای بسازد.' },
  { topic:'data', label:'داده و پایگاه داده', title:'پیش از اضافه کردن ایندکس، پرس‌وجو را بخوانیم', excerpt:'از شرط جست‌وجو و ترتیب خروجی شروع کنیم، سپس هزینهٔ خواندن و نوشتن را کنار هم ببینیم.', time:5, abstract:'یک ایندکس تازه ممکن است خواندن را سریع‌تر کند و هم‌زمان هزینهٔ نوشتن و فضای ذخیره‌سازی را افزایش دهد. الگوی پرس‌وجو، انتخاب‌پذیری شرط‌ها و برنامهٔ اجرا باید با دادهٔ نماینده بررسی شوند؛ حدس از روی نام ستون کافی نیست.' },
  { topic:'architecture', label:'معماری نرم‌افزار', title:'قرارداد داخلی چقدر باید از مدل داده فاصله بگیرد؟', excerpt:'چرا برگرداندن موجودیت پایگاه داده همیشه ساده‌ترین مرز برای مصرف‌کننده نیست.', time:7, abstract:'قرارداد باید نیاز مصرف‌کننده را بیان کند. بازگرداندن مدل داخلی، تغییر ساختار ذخیره‌سازی را به بیرون منتقل می‌کند. مدل جدا هم هزینهٔ نگاشت دارد؛ این هزینه را با تعداد مصرف‌کننده‌ها و الگوی تغییر مقایسه کنید.' },
  { topic:'backend', label:'بک‌اند و API', title:'خطا را کجا ثبت کنیم که دوباره‌کاری نشود؟', excerpt:'یک یادداشت دربارهٔ مرز مدیریت خطا، اطلاعات لازم برای عیب‌یابی و حذف دادهٔ حساس.', time:4, abstract:'ثبت یک خطا در هر لایه، الزاماً اطلاعات بیشتری نمی‌دهد. مرز مدیریت خطا را مشخص کنید و اطلاعات زمینه‌ای لازم برای پیگیری را نگه دارید. بدنهٔ درخواست و پاسخ می‌تواند دادهٔ حساس داشته باشد و نباید بدون بررسی در گزارش ثبت شود.' }
];
if ($('#article-list')) {
  let limit = 3;
  const form = $('.filters');
  form.addEventListener('submit', (event) => event.preventDefault());
  function render() {
    const query = normalize($('#search').value);
    let matches = articles.filter(a => ($('#topic').value === 'all' || a.topic === $('#topic').value) && normalize(a.title+' '+a.excerpt+' '+a.label).includes(query));
    if ($('#sort').value === 'short') matches.sort((a,b) => a.time-b.time);
    const visible = matches.slice(0,limit);
    $('#article-list').innerHTML = visible.map(a => `<article class="article-row"><div class="row-meta"><strong>${a.label}</strong><span>${digits(a.time)} دقیقه · زمان نمونه</span><span>تاریخ نمونه: <time datetime="2026-11-20">۲۹ آبان ۱۴۰۵</time></span><span>پیش‌نویس آموزشی</span></div><div><h3>${a.detail ? '<a href="article.html">'+a.title+'</a>' : a.title}</h3><p>${a.excerpt}</p>${a.detail ? '<a class="text-link" href="article.html">خواندن پیش‌نویس</a>' : '<details><summary>خواندن چکیدهٔ پیش‌نویس</summary><p>'+a.abstract+'</p></details>'}</div><span class="row-index" aria-hidden="true">↖</span></article>`).join('');
    $('#result-count').textContent = `${digits(matches.length)} پیش‌نویس`;
    $('#empty').hidden = matches.length !== 0;
    $('#load-more').hidden = matches.length <= limit;
    $('#load-note').textContent = matches.length ? `نمایش ${digits(visible.length)} از ${digits(matches.length)} پیش‌نویس` : '';
  }
  form.addEventListener('input', () => { limit=3; render(); });
  form.addEventListener('change', () => { limit=3; render(); });
  form.addEventListener('reset', () => { limit=3; setTimeout(render,0); });
  $('#reset-empty').addEventListener('click', () => { form.reset(); $('#search').focus(); });
  $('#load-more').addEventListener('click', () => { const oldCount=$('#article-list').children.length; limit+=3; render(); const firstNew=$('#article-list').children[oldCount]; if(firstNew) { firstNew.tabIndex=-1; firstNew.focus(); } });
  render();
}
