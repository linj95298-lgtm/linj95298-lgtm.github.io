(() => {
  'use strict';
  const data = window.PORTFOLIO || { projects: [] };
  const projects = data.projects || [];
  const main = document.getElementById('main');
  if (!data.contact) document.getElementById('contact-nav').hidden = true;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const path = p => '#project/' + encodeURIComponent(p.slug);
  const img = (src, alt, cls = '', lazy = true) => src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">` : '';
  const video = p => {
    if (!p.video || !p.video.url) return '';
    let url;
    try { url = new URL(p.video.url, window.location.href); } catch { return ''; }
    if (!['http:', 'https:', 'file:'].includes(url.protocol)) return '';
    const label = p.video.label || 'Watch the video';
    let id = '';
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
    else if (['youtube.com', 'www.youtube.com'].includes(url.hostname)) id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.startsWith('/embed/') ? url.pathname.split('/')[2] : '';
    let player = '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(id || '')) player = `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(p.title + ': ' + label)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    else if (/\.mp4$/i.test(url.pathname)) player = `<video controls preload="metadata" aria-label="${esc(p.title + ': ' + label)}"><source src="${esc(p.video.url)}" type="video/mp4"></video>`;
    return `<section class="project-video">${player ? `<div class="video-frame">${player}</div>` : ''}<a class="video-link" href="${esc(p.video.url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></section>`;
  };
  const card = p => `<article class="project-card${p.image ? '' : ' no-image'}"><a href="${path(p)}" aria-label="Explore ${esc(p.title)}">${p.image ? `<div class="project-cover">${img(p.image, p.imageLabel ? `${p.title}: ${p.imageLabel}` : p.title)}</div>${p.imageLabel ? `<span class="image-label">${esc(p.imageLabel)}</span>` : ''}` : ''}<div class="project-info"><h3>${esc(p.title)}</h3>${p.year ? `<time>${esc(p.year)}</time>` : ''}</div>${p.image ? '' : '<span class="card-text-link">View project</span>'}</a></article>`;
  const intro = data.intro || 'I explore how digital media can bring us closer to the living world.';
  let stopFields = [];
  function clearLivingFields() { stopFields.forEach(stop => stop()); stopFields = []; }
  function initLivingField(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const section = canvas.parentElement;
    const isHero = section.classList.contains('hero');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, frame = 0, visible = true, pointer = null, lastFrame = 0;
    // Deterministic, non-repeating motion keeps the field consistent on resize.
    const rand = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const count = isHero ? 100 : 55;
    const spores = Array.from({length: count}, (_,i) => ({
      x: rand(i*7), y: rand(i*7+1), phase: rand(i*7+2)*Math.PI*2,
      radius: .6+rand(i*7+3)*1.5, speed: .5+rand(i*7+4), drift: 8+rand(i*7+5)*32
    }));
    const nodes = Array.from({length: isHero ? 37 : 22}, (_,i) => ({x: .04+rand(i*4+111)*.92, y: .12+rand(i*4+112)*.78, phase: rand(i*4+113)*6.28}));
    const edges = [];
    nodes.forEach((a,i) => {
      const nearest = nodes.map((b,j)=>({j,d:Math.hypot(a.x-b.x,a.y-b.y)})).filter(v=>v.j!==i && v.d<.3).sort((a,b)=>a.d-b.d).slice(0,3);
      nearest.forEach(({j}) => { if (i<j) edges.push([i,j]); });
    });
    function size() {
      const box=section.getBoundingClientRect(); width=box.width; height=box.height;
      const ratio=Math.min(window.devicePixelRatio||1,1.5);
      canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      if (reduce.matches) draw(0);
    }
    function draw(time) {
      if (!canvas.isConnected) { observer.disconnect(); resize.disconnect(); return; }
      if (!reduce.matches && time - lastFrame < 32) { frame=requestAnimationFrame(draw); return; }
      lastFrame=time; ctx.clearRect(0,0,width,height);
      const t=reduce.matches?0:time*.001;
      if (pointer && isHero) { const light=ctx.createRadialGradient(pointer.x,pointer.y,0,pointer.x,pointer.y,150); light.addColorStop(0,'rgba(120,237,193,.12)'); light.addColorStop(1,'rgba(120,237,193,0)'); ctx.fillStyle=light; ctx.fillRect(pointer.x-150,pointer.y-150,300,300); }
      const points=nodes.map((n,i)=>{
        let x=n.x*width+Math.sin(t*.18+n.phase)*5, y=n.y*height+Math.cos(t*.14+n.phase)*5;
        if(pointer){const dx=x-pointer.x,dy=y-pointer.y,d=Math.hypot(dx,dy),shift=Math.max(0,1-d/210)*13;if(d){x+=dx/d*shift;y+=dy/d*shift;}}
        return {x,y};
      });
      edges.forEach(([i,j])=>{
        const a=points[i], b=points[j], bend=Math.sin(nodes[i].phase)*30;
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.quadraticCurveTo((a.x+b.x)/2+bend,(a.y+b.y)/2-bend,b.x,b.y);
        ctx.lineWidth=.85; ctx.strokeStyle=isHero?'rgba(107,221,187,.30)':'rgba(111,188,162,.08)'; ctx.stroke();
      });
      points.forEach((p,i)=>{
        const pulse=.5+.35*(1+Math.sin(t*.8+nodes[i].phase))/2;
        if (isHero && i%3===0) { const halo=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,24); halo.addColorStop(0,`rgba(121,241,206,${pulse*.3})`); halo.addColorStop(1,'rgba(121,241,206,0)'); ctx.fillStyle=halo; ctx.fillRect(p.x-24,p.y-24,48,48); } ctx.beginPath();ctx.arc(p.x,p.y,isHero?1.7:1.15,0,Math.PI*2);ctx.fillStyle=`rgba(184,255,221,${isHero?pulse:.15})`;ctx.fill();
      });
      spores.forEach((p,i)=>{
        const x=((p.x*width+Math.sin(t*.35*p.speed+p.phase)*p.drift+width)%width);
        const y=((p.y*height-t*(5+p.speed*8)+Math.cos(t*.25+p.phase)*p.drift)%height+height)%height;
        const near=pointer && Math.hypot(x-pointer.x,y-pointer.y)<140;
        const glow=(.35+.65*(.5+.5*Math.sin(t*(.7+p.speed*.3)+p.phase)))*(isHero?1:.42);
        const radius=p.radius*(near?1.7:1);
        if (isHero && i%5===0) { const halo=ctx.createRadialGradient(x,y,0,x,y,radius*9); halo.addColorStop(0,`rgba(206,255,198,${glow*.32})`); halo.addColorStop(1,'rgba(165,240,196,0)'); ctx.fillStyle=halo;ctx.fillRect(x-radius*9,y-radius*9,radius*18,radius*18); }
        ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=`rgba(${i%9===0?"255,231,164":"208,247,191"},${near?Math.min(1,glow+.3):glow})`;ctx.fill();
      });
      if(visible && !reduce.matches) frame=requestAnimationFrame(draw);
    }
    function start(){cancelAnimationFrame(frame);if(visible){if(reduce.matches)draw(0);else frame=requestAnimationFrame(draw);}}
    const onMove=e=>{const r=section.getBoundingClientRect();pointer={x:e.clientX-r.left,y:e.clientY-r.top};if(reduce.matches)draw(0);};
    const onLeave=()=>{pointer=null;if(reduce.matches)draw(0);};
    section.addEventListener('pointermove',onMove);section.addEventListener('pointerleave',onLeave);reduce.addEventListener('change',start);
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else cancelAnimationFrame(frame);});
    const resize=new ResizeObserver(size);observer.observe(section);resize.observe(section);size();start();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();section.removeEventListener('pointermove',onMove);section.removeEventListener('pointerleave',onLeave);reduce.removeEventListener('change',start);};
  }
  function initHomeParticles(canvas) {
    const ctx=canvas.getContext('2d'); if(!ctx) return () => {};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let w=0,h=0,frame=0,last=0;
    const rand=n=>{const v=Math.sin(n*91.73+12.4)*43758.5453;return v-Math.floor(v)};
    const dots=Array.from({length:160},(_,i)=>({x:rand(i*5),y:rand(i*5+1),r:.45+rand(i*5+2)*1.8,phase:rand(i*5+3)*6.28,speed:.4+rand(i*5+4)}));
    function size(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.25);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);if(reduce.matches)draw(0)}
    function draw(ms){if(document.hidden)return;if(!reduce.matches&&ms-last<32){frame=requestAnimationFrame(draw);return}last=ms;ctx.clearRect(0,0,w,h);const t=reduce.matches?0:ms*.001;for(const p of dots){const x=(p.x*w+Math.sin(t*.3*p.speed+p.phase)*18+w)%w;const y=((p.y*h-t*(5+p.speed*7))%h+h)%h;const a=.22+.35*(.5+.5*Math.sin(t+p.phase));ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(190,240,207,${a})`;ctx.fill()}if(!reduce.matches)frame=requestAnimationFrame(draw)}
    function start(){cancelAnimationFrame(frame);if(!document.hidden){last=0;frame=requestAnimationFrame(draw)}}
    window.addEventListener('resize',size);document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);size();start();
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',size);document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start)};
  }
  const letterWord = (word, start) => `<span class="title-word">${[...word].map((letter, i) => `<span class="title-letter" style="--letter-index:${start+i}">${esc(letter)}</span>`).join('')}</span>`;
  const home = () => {
    document.title = 'Lynn — Art & Research';
    main.innerHTML = `<canvas class="home-particles" aria-hidden="true"></canvas><section class="hero" id="home"><canvas class="living-field" aria-hidden="true"></canvas><div class="hero-copy"><h1><button class="hero-title" type="button" aria-label="Ways of being together — animate title"><span aria-hidden="true">${letterWord('Ways',0)} ${letterWord('of',4)}<br><em>${letterWord('being',6)} ${letterWord('together',11)}</em></span></button></h1></div></section><section id="work" class="section"><div class="section-head"><div><div class="eyebrow">Selected works</div><h2>Work</h2></div><p class="note">A Multimodal Interaction System</p></div><div class="project-grid">${projects.map(card).join('')}</div></section><section id="about" class="section about"><canvas class="living-field" aria-hidden="true"></canvas><div><div class="eyebrow">A little about me</div><h2>Art as a way<br>of noticing</h2></div><div class="about-copy"><p>${esc(data.about || intro)}</p>${data.aboutDetail ? `<p class="small">${esc(data.aboutDetail)}</p>` : ''}</div></section>${data.contact ? `<section id="contact" class="contact-block"><div><div class="eyebrow">Get in touch</div><h2>Let's connect.</h2></div><a href="mailto:${esc(data.contact)}">${esc(data.contact)}</a></section>` : ''}`;
    const heroTitle = main.querySelector('.hero-title');
    heroTitle.addEventListener('click', () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      heroTitle.classList.remove('is-animating');
      void heroTitle.offsetWidth;
      heroTitle.classList.add('is-animating');
    });
    stopFields = [...main.querySelectorAll('.living-field')].map(initLivingField).filter(Boolean);
    stopFields.push(initHomeParticles(main.querySelector('.home-particles')));
  };
  const detail = p => {
    clearLivingFields();
    document.title = `${p.title} — Lynn`;
    const sections = (p.sections || []).map(s => `<section class="detail-section"><h2>${esc(s.heading)}</h2><p>${esc(s.text)}</p></section>`).join('');
    const gallery = (p.gallery || []).filter(g => g.src).map(g => `<figure>${img(g.src, g.alt || p.title)}${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`).join('');
    const i = projects.indexOf(p), next = projects[(i + 1) % projects.length];
    if (['drumming', 'cocoon', 'history-in-motion'].includes(p.slug)) {
      const paragraphs = (p.text || []).map(text => `<p>${esc(text)}</p>`).join('');
      const images = (p.gallery || []).map(image => `<figure>${img(image.src,image.alt)}<figcaption>${esc(image.caption)}</figcaption></figure>`).join('');
      main.innerHTML = `<article class="detail drumming"><header class="detail-head"><a class="back" href="#work">Back to work</a><div class="eyebrow">${esc(p.year)}</div><h1 class="detail-title">${esc(p.title)}</h1></header><figure class="drumming-hero">${img(p.image,p.title,'',false)}<figcaption>${esc(p.imageLabel)}</figcaption></figure><section class="drumming-body"><dl class="drumming-meta"><div><dt>Medium</dt><dd>${esc(p.medium)}</dd></div><div><dt>Format</dt><dd>${esc(p.format)}</dd></div></dl><div class="drumming-text">${paragraphs}</div><div class="drumming-gallery">${images}</div></section>${next && next !== p ? `<div class="detail-next"><div class="eyebrow">Next project</div><a href="${path(next)}">${esc(next.title)}</a></div>` : ''}</article>`;
      return;
    }
    if (p.slug === 'sheng') {
      const studies = [
        ['assets/sheng-form.webp', 'Form', 'Early models explore fungal shapes.'],
        ['assets/sheng-light.webp', 'Light', 'Light tests reveal translucent forms.'],
        ['assets/sheng-material.webp', 'Living material', 'Moss and plants meet fabricated forms.']
      ].map(([src, title, description]) => `<figure>${img(src, `Sheng: ${title} study`)}<figcaption><strong>${esc(title)}</strong><span>${esc(description)}</span></figcaption></figure>`).join('');
      main.innerHTML = `<article class="detail sheng"><header class="detail-head"><a class="back" href="#work">Back to work</a><div class="eyebrow">2026</div><h1 class="detail-title">Sheng</h1></header><figure class="sheng-hero">${img(p.image, 'Sheng installation', '', false)}<figcaption>Installation image</figcaption></figure><section class="sheng-section"><div class="sheng-label"><h2>Installation</h2></div><div class="sheng-copy"><p>Fabricated fungal forms and living plants create a responsive environment. Proximity and touch activate movement, light, sound and scent.</p><dl class="sheng-facts"><div><dt>Materials</dt><dd>Silicone, resin, plants, sensors, Arduino, mechanical parts, LEDs, sound and scent</dd></div><div><dt>Dimensions</dt><dd>80 × 240 cm; height variable</dd></div><div><dt>Credits</dt><dd>Concept, design and fabrication: Lynn<br>Biological data collection: Mingyue Liu</dd></div></dl><div class="sheng-views">${[1,2,3].map(n => `<figure>${img(`assets/sheng-view-${n}.webp`, `Sheng installation, view ${n}`)}<figcaption>Installation view ${n}</figcaption></figure>`).join('')}</div></div></section><section class="sheng-section"><div class="sheng-label"><h2>Process</h2></div><div class="sheng-copy"><p>Fieldwork in Yunnan informed studies of form, light and living materials. The work asks what is lost when ecological observations become programmed responses.</p><div class="sheng-studies">${studies}</div>${video(p)}</div></section>${next && next !== p ? `<div class="detail-next"><div class="eyebrow">Next project</div><a href="${path(next)}">${esc(next.title)}</a></div>` : ''}</article>`;
      return;
    }
    if (p.slug === 'symbiosis' && Array.isArray(p.artworks) && p.artworks.length) {
      const artworks = p.artworks.map((artwork, index) => `<figure class="series-artwork">${img(artwork.src, artwork.title, '', index !== 0)}<figcaption><h2>${esc(artwork.title)}</h2><div class="series-artwork-meta">${[artwork.year, artwork.medium, artwork.dimensions].filter(Boolean).map(value => `<span>${esc(value)}</span>`).join('')}</div></figcaption></figure>`).join('');
      main.innerHTML = `<article class="detail"><header class="detail-head"><a class="back" href="#work">Back to work</a><h1 class="detail-title">${esc(p.title)}</h1>${p.summary ? `<p class="detail-intro">${esc(p.summary)}</p>` : ''}</header><div class="series-artworks">${artworks}</div>${next && next !== p ? `<div class="detail-next"><div class="eyebrow">Next project</div><a href="${path(next)}">${esc(next.title)}</a></div>` : ''}</article>`;
      return;
    }
    main.innerHTML = `<article class="detail"><header class="detail-head"><a class="back" href="#work">Back to work</a><div class="eyebrow">${esc(p.year || 'Selected work')}</div><h1 class="detail-title">${esc(p.title)}</h1>${p.summary ? `<p class="detail-intro">${esc(p.summary)}</p>` : ''}</header>${p.image ? `<figure class="detail-media">${img(p.image, p.imageLabel ? `${p.title}: ${p.imageLabel}` : p.title, 'detail-hero', false)}${p.imageLabel ? `<figcaption>${esc(p.imageLabel)}</figcaption>` : ''}</figure>` : ''}<div class="detail-body"><aside class="detail-meta">${p.year ? `<strong>Year</strong>${esc(p.year)}` : ''}${p.credits ? `<p><strong>Credits</strong>${esc(p.credits)}</p>` : ''}</aside><div class="detail-content">${sections}${gallery ? `<div class="gallery">${gallery}</div>` : ''}${video(p)}</div></div>${next && next !== p ? `<div class="detail-next"><div class="eyebrow">Next project</div><a href="${path(next)}">${esc(next.title)}</a></div>` : ''}</article>`;
  };
  const render = () => {
    const hash = location.hash;
    if (hash.startsWith('#project/')) {
      const slug = decodeURIComponent(hash.slice(9));
      const project = projects.find(p => p.slug === slug);
      if (project) detail(project); else { clearLivingFields(); main.innerHTML = '<div class="missing"><h1>Project not found.</h1><a href="#work">Return to work</a></div>'; }
      window.scrollTo(0, 0);
    } else {
      const wasDetail = !!main.querySelector('.detail, .missing');
      if (wasDetail || !main.firstElementChild) home();
      if (hash && hash !== '#home') requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
      else if (wasDetail) window.scrollTo(0, 0);
    }
  };
  main.addEventListener('error', event => {
    const image = event.target;
    if (image.tagName !== 'IMG') return;
    const card = image.closest('.project-card');
    if (card) {
      card.classList.add('no-image');
      card.querySelector('.project-cover')?.remove();
      card.querySelector('.image-label')?.remove();
      const link = card.querySelector('a');
      if (link && !link.querySelector('.card-text-link')) link.insertAdjacentHTML('beforeend', '<span class="card-text-link">View project</span>');
    } else if (image.closest('figure')) image.closest('figure').remove();
    else { image.parentElement?.querySelector('.hero-image-label')?.remove(); image.remove(); }
  }, true);
  window.addEventListener('hashchange', render);
  render();
})();
