document.documentElement.classList.add('js');
(function(){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // menu
 const nav=document.querySelector('.nav'),m=document.querySelector('.menu');
 if(m)m.addEventListener('click',()=>{const o=nav.classList.toggle('open');m.setAttribute('aria-expanded',o)});
 // url forms: no backend yet, confirm in place
 document.querySelectorAll('form.url').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const v=f.querySelector('input').value.trim();
  const p=document.createElement('p');p.className='sent';p.setAttribute('role','status');
  p.textContent=v?`Thanks. Your read of ${v} lands in your inbox within 2 days.`:'Add your website address first.';
  f.parentNode.querySelectorAll('.sent').forEach(x=>x.remove());f.after(p)}));
 // before/after
 document.querySelectorAll('.ba').forEach(ba=>{const k=ba.querySelector('.knob');let drag=false;
  const set=x=>{const r=ba.getBoundingClientRect();const p=Math.min(95,Math.max(5,(x-r.left)/r.width*100));ba.style.setProperty('--pos',p+'%');k.setAttribute('aria-valuenow',Math.round(p))};
  ba.addEventListener('pointerdown',e=>{drag=true;set(e.clientX);ba.setPointerCapture(e.pointerId)});
  ba.addEventListener('pointermove',e=>drag&&set(e.clientX));ba.addEventListener('pointerup',()=>drag=false);
  k.addEventListener('keydown',e=>{const c=parseFloat(getComputedStyle(ba).getPropertyValue('--pos'))||50;if(e.key==='ArrowLeft'){ba.style.setProperty('--pos',Math.max(5,c-5)+'%')}if(e.key==='ArrowRight'){ba.style.setProperty('--pos',Math.min(95,c+5)+'%')}});
 });
 if(reduce||!window.gsap){document.documentElement.classList.remove('js');return}
 gsap.registerPlugin(ScrollTrigger);
 // one hero entrance per page
 const h=document.querySelectorAll('.hero-in > *');
 gsap.from(h,{y:28,opacity:0,duration:.9,ease:'power3.out',stagger:.08,delay:.1});
 const bg=document.querySelector('.hero-dark .bg');if(bg)gsap.from(bg,{scale:1.06,duration:1.8,ease:'power2.out'});
 // one moment: before/after handle sweeps once when it enters
 const ba=document.querySelector('.ba');if(ba){const o={p:85};gsap.to(o,{p:50,duration:1.4,ease:'power3.inOut',scrollTrigger:{trigger:ba,start:'top 70%',once:true},onUpdate:()=>ba.style.setProperty('--pos',o.p+'%')})}
})();
