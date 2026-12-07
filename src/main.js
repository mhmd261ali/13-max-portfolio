import './style.css';
import { company } from './config.js';

const root = document.documentElement;
Object.entries(company.colors).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
const logo = () => company.logo ? `<img src="${company.logo}" alt="${company.name}">` : `<span class="monogram">${company.monogram}</span><span>${company.name}</span>`;
document.querySelector('#app').innerHTML = `
  <div class="world" aria-hidden="true"><img class="still" src="/world.svg" alt=""><div id="scene"></div></div>
  <header><a class="brand" href="#" aria-label="الرئيسية">${logo()}</a><a class="header-order" href="#contact">اطلب خدمة توصيل <span class="tiny-mark">↗</span></a></header>
  <main>
    <section class="landing" aria-labelledby="headline"><div class="landing-inner"><p class="eyebrow">من طرقاتنا، إلى بابك.</p><h1 id="headline">اطلب<br>ونحن نكمل <em>المشوار.</em></h1><p class="intro">انت ارتاح بالبيت,<br>واترك التسوق علينا</p><a class="button primary" href="#contact">اطلب الآن <span>+</span></a></div><div class="landing-bottom"><span>جنوب لبنان</span><span>مرّر لترافقنا في المشوار <span class="scroll-line"></span></span></div></section>
    <section class="chapter pickup" aria-label="استلام الطلب"><div class="caption"><p class="eyebrow">المحطة الأولى</p><h2>جبنالك كل غراضك</h2><p>طلبك صار بالطريق.</p></div></section>
    <section class="chapter road" aria-label="في الطريق"><div class="caption"><p class="eyebrow">منعرف كل طريق</p><h2>سرعة. ثقة.<br><em>من منطقتك.</em></h2></div></section>
    <section class="chapter delivery" aria-label="توصيل الطلب"><div class="caption"><p class="eyebrow">للمكان اللي بدّك ياه</p><h2>وصل الطلب<br>لبابك.</h2></div></section>
    <section class="final" id="contact"><div class="final-card"><a class="brand" href="#">${logo()}</a><p class="eyebrow">كل مشوار بيبلّش معك</p><h2>يلا،<br><em>ننطلق.</em></h2><div class="actions"><a class="button primary" data-action="order">اطلب الآن <span>+</span></a><a class="button secondary" data-action="whatsapp">واتساب</a><a class="call" data-action="phone">اتصل بنا</a></div><p id="contact-note" role="status" hidden>نعمل على تحديث معلومات التواصل. يرجى المحاولة لاحقًا.</p></div><footer><span>${company.name} © ${new Date().getFullYear()}</span><span>دراجة واحدة. مشوار واحد.</span><a href="#">العودة للبداية ↑</a></footer></section>
  </main><aside class="progress" aria-label="تقدّم المشوار"><span id="stage">البداية</span><div class="progress-track"><div id="progress-fill"></div></div><span id="percent">00</span></aside><button class="motion-toggle" aria-pressed="false">عرض ثابت</button>`;

const numbers = value => value.replace(/[^\d+]/g, '');
const wa = company.whatsapp ? `https://wa.me/${numbers(company.whatsapp).replace('+','')}?text=${encodeURIComponent(company.message)}` : '';
const destinations = { order: company.orderUrl || wa || (company.phone ? `tel:${numbers(company.phone)}` : ''), whatsapp: wa, phone: company.phone ? `tel:${numbers(company.phone)}` : '' };
document.querySelectorAll('[data-action]').forEach(link => {
  const url = destinations[link.dataset.action];
  link.href = url || '#contact';
  if (!url) link.addEventListener('click', event => { event.preventDefault(); document.querySelector('#contact-note').hidden = false; });
});

let destroyScene;
let sceneRequest = 0;
let forceStill = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const lowPower = navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 4);
const button = document.querySelector('.motion-toggle');
function fallback() { sceneRequest++; destroyScene?.(); destroyScene = undefined; document.body.classList.remove('has-scene'); }
async function start() {
  if (forceStill || reduced.matches || lowPower) return fallback();
  const request = ++sceneRequest;
  try {
    const { createJourney } = await import('./world.js');
    if (request !== sceneRequest || forceStill || reduced.matches || destroyScene) return;
    destroyScene = createJourney(document.querySelector('#scene'), fallback);
    document.body.classList.add('has-scene');
  } catch (error) { console.warn('Using the still delivery experience.', error); fallback(); }
}
button.addEventListener('click', () => {
  forceStill = !forceStill;
  button.setAttribute('aria-pressed', String(forceStill));
  button.textContent = forceStill ? 'استكشف بالأبعاد الثلاثة' : 'عرض ثابت';
  forceStill ? fallback() : start();
});
reduced.addEventListener('change', () => reduced.matches ? fallback() : start());
let scrollQueued = false;
function updateProgress() {
  const p = Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  document.querySelector('#progress-fill').style.transform = `scaleY(${p})`;
  document.querySelector('#percent').textContent = new Intl.NumberFormat('ar-LB', { style: 'percent', maximumFractionDigits: 0 }).format(p);
  document.querySelector('#stage').textContent = p < .15 ? 'البداية' : p < .35 ? 'الاستلام' : p < .65 ? 'بالطريق' : p < .85 ? 'التوصيل' : 'وصلنا';
  document.querySelector('.pickup').classList.toggle('active', p >= .15 && p < .35);
  document.querySelector('.road').classList.toggle('active', p >= .35 && p < .65);
  document.querySelector('.delivery').classList.toggle('active', p >= .65 && p < .85);
  if (!document.body.classList.contains('has-scene')) document.querySelector('.landing-inner').style.transform = '';
  scrollQueued = false;
}
addEventListener('scroll', () => { if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateProgress); } }, { passive: true });
addEventListener('pagehide', fallback);
updateProgress();
start();



