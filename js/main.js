(function(){
  var body=document.body;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.getElementById('yr').textContent=new Date().getFullYear();

  // Welcome screen: closes after the typing, or when Skip is clicked
  var welcome=document.getElementById('welcome'),closed=false;
  function enter(){
    if(closed)return;
    closed=true;
    welcome.classList.add('done');
    body.classList.remove('loading');body.classList.add('ready');
    document.dispatchEvent(new Event('welcome:done'));
  }
  welcome.querySelector('.w-skip').addEventListener('click',enter);
  // Type the name one letter at a time
  function split(el){
    [].slice.call(el.childNodes).forEach(function(node){
      if(node.nodeType===1){split(node);return;}
      var parts=document.createDocumentFragment();
      node.textContent.split('').forEach(function(letter){
        var s=document.createElement('span');
        s.className='ch';s.textContent=letter;
        parts.appendChild(s);
      });
      el.replaceChild(parts,node);
    });
  }
  split(welcome.querySelector('.w-name'));
  var letters=welcome.querySelectorAll('.ch'),n=0;
  function typeWelcome(){
    if(closed)return;
    if(n>0)letters[n-1].classList.remove('cursor');
    letters[n].classList.add('on','cursor');
    n++;
    if(n===letters.length){welcome.classList.add('typed');setTimeout(enter,2000);return;} // show the role, then open the site
    setTimeout(typeWelcome,52);
  }
  setTimeout(typeWelcome,200);

  // Phone menu
  var nav=document.getElementById('nav'), btn=nav.querySelector('.menu');
  function menu(state){nav.classList.toggle('open',state);btn.setAttribute('aria-expanded',state);}
  btn.addEventListener('click',function(){menu(!nav.classList.contains('open'));});
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){menu(false);});});
  document.addEventListener('click',function(e){if(!nav.contains(e.target))menu(false);});

  // Active link
  var links=[].slice.call(document.querySelectorAll('#nav nav a'));
  var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'));});
  function onScroll(){
    var y=scrollY+innerHeight*.35,cur=0;
    secs.forEach(function(s,i){if(s&&s.offsetTop<=y)cur=i;});
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)cur=links.length-1;
    links.forEach(function(a,i){a.classList.toggle('active',i===cur);});
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onScroll);
  onScroll();

  // Row arrows
  var row=document.getElementById('workRow');
  document.querySelector('.arrow.left').onclick=function(){row.scrollBy({left:-row.clientWidth*.8,behavior:'smooth'});};
  document.querySelector('.arrow.right').onclick=function(){row.scrollBy({left:row.clientWidth*.8,behavior:'smooth'});};

  // Skill bars animate when seen
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.4});
  document.querySelectorAll('.skill').forEach(function(s){io.observe(s);});

  // Project modal
  var modal=document.getElementById('modal'),last;
  function open(card){
    last=card;
    document.getElementById('mImg').src=card.dataset.img;
    document.getElementById('mImg').alt=card.dataset.title;
    document.getElementById('mTitle').textContent=card.dataset.title;
    document.getElementById('mTag').textContent=card.dataset.tag;
    document.getElementById('mDesc').textContent=card.dataset.desc;
    modal.classList.add('open');modal.setAttribute('aria-hidden','false');body.style.overflow='hidden';
    modal.querySelector('.close').focus();
  }
  function close(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');body.style.overflow='';if(last)last.focus();}
  document.querySelectorAll('.card').forEach(function(c){
    c.addEventListener('click',function(){open(c);});
    c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(c);}});
  });
  modal.querySelector('.close').onclick=close;
  modal.addEventListener('click',function(e){if(e.target===modal)close();});
  document.getElementById('mCta').addEventListener('click',close);
  addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    menu(false);
    if(modal.classList.contains('open'))close();
  });
})();

// Skills: percentages count up, and a soft light follows the pointer
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting)return;
      io.unobserve(e.target);
      var out=e.target.querySelector('span'),end=parseInt(out.textContent,10),t0=null;
      function tick(t){
        if(t0===null)t0=t;
        var p=Math.min((t-t0)/1400,1);
        out.textContent=Math.round(end*(1-Math.pow(1-p,3)))+'%';
        if(p<1)requestAnimationFrame(tick);
      }
      if(!reduce)requestAnimationFrame(tick);
    });
  },{threshold:.4});
  document.querySelectorAll('.skill').forEach(function(s){
    io.observe(s);
    s.addEventListener('pointermove',function(e){
      var r=s.getBoundingClientRect();
      s.style.setProperty('--x',(e.clientX-r.left)+'px');
      s.style.setProperty('--y',(e.clientY-r.top)+'px');
    });
  });
})();

// Soft shade that trails the mouse (not used on touch screens)
(function(){
  if(!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
  var shade=document.createElement('div');
  shade.className='cursor-shade';
  shade.setAttribute('aria-hidden','true');
  document.body.appendChild(shade);
  var ease=matchMedia('(prefers-reduced-motion: reduce)').matches?1:.15;
  var x=0,y=0,tx=0,ty=0,running=false;
  function move(){
    x+=(tx-x)*ease;y+=(ty-y)*ease;
    shade.style.transform='translate('+x+'px,'+y+'px)';
    running=Math.abs(tx-x)+Math.abs(ty-y)>.5;
    if(running)requestAnimationFrame(move);
  }
  addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse')return;
    tx=e.clientX;ty=e.clientY;
    if(!shade.classList.contains('on')){x=tx;y=ty;shade.classList.add('on');}
    if(!running){running=true;requestAnimationFrame(move);}
  });
  document.documentElement.addEventListener('mouseleave',function(){shade.classList.remove('on');});
})();

// My Work: cards rise into view one after another
(function(){
  var io=new IntersectionObserver(function(entries){
    var n=0;
    entries.forEach(function(e){
      if(!e.isIntersecting)return;
      e.target.style.setProperty('--d',(n++*.1)+'s');
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  },{threshold:.2});
  document.querySelectorAll('#work .card').forEach(function(c){io.observe(c);});
})();

// Clients: turn the reviews into a looping track (edit reviews only once, in the HTML)
(function(){
  var box=document.querySelector('#clients .reviews');
  var cards=[].slice.call(box.children);
  var track=document.createElement('div');
  track.className='rev-track';
  for(var g=0;g<2;g++){
    var group=document.createElement('div');
    group.className='rev-group';
    for(var r=0;r<2;r++){
      cards.forEach(function(card){
        var copy=card.cloneNode(true);
        if(g||r)copy.setAttribute('aria-hidden','true');
        group.appendChild(copy);
      });
    }
    track.appendChild(group);
  }
  box.innerHTML='';
  box.appendChild(track);
  box.classList.add('moving');
})();

// Home: type each skill, erase it, then type the next one
(function(){
  var out=document.getElementById('typed');
  var words=['Data Cleaning','Data Analysis','Dashboard','KPI'];
  var word=0,len=0,erasing=false;
  function type(){
    len+=erasing?-1:1;
    out.textContent=words[word].slice(0,len);
    var wait=erasing?45:90;
    if(!erasing&&len===words[word].length){erasing=true;wait=1400;}
    else if(erasing&&len===0){erasing=false;word=(word+1)%words.length;wait=350;}
    setTimeout(type,wait);
  }
  document.addEventListener('welcome:done',type); // starts when the welcome screen closes
})();


// Contact: items glide in when the section is reached
(function(){
  var box=document.querySelector('.cx');
  box.querySelectorAll('.cx-intro>*,.cx-links a').forEach(function(el,i){
    el.style.setProperty('--d',(i*.1)+'s');
  });
  box.classList.add('wait');
  new IntersectionObserver(function(entries,observer){
    if(entries[0].isIntersecting){box.classList.remove('wait');observer.disconnect();}
  },{threshold:.2}).observe(box);
})();


// About: qualifications and experience slide in
(function(){
  var box=document.querySelector('.qx');
  if(!box)return;
  box.querySelectorAll('li').forEach(function(li,i){
    li.style.setProperty('--d',(i*.12)+'s');
  });
  box.classList.add('wait');
  new IntersectionObserver(function(entries,observer){
    if(entries[0].isIntersecting){box.classList.remove('wait');observer.disconnect();}
  },{threshold:.15}).observe(box);
})();


