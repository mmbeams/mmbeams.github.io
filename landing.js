(() => {
  const mobile=matchMedia('(max-width: 767px)');
  const guideHold=1000,guideDraw=720,guideExit=520;
  const guideEase='cubic-bezier(.42,0,.58,1)';
  document.documentElement.style.setProperty('--guide-draw',guideDraw+'ms');
  document.documentElement.style.setProperty('--guide-exit',guideExit+'ms');
  document.documentElement.style.setProperty('--guide-ease',guideEase);
  document.documentElement.style.setProperty('--guide-hold',guideHold+'ms');
  const shell=document.querySelector('.site-shell');
  const loader=document.querySelector('.loader');
  const entryURL=new URL(location.href);
  let openingActive=!entryURL.searchParams.has('project')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(openingActive) document.body.dataset.opening='text';
  const blockOpeningScroll=event=>{if(openingActive&&!event.ctrlKey){event.preventDefault();event.stopImmediatePropagation();}};
  document.addEventListener('wheel',blockOpeningScroll,{passive:false,capture:true});
  document.addEventListener('touchmove',blockOpeningScroll,{passive:false,capture:true});
  const roll=document.querySelector('.roll');
  const buttons=[...document.querySelectorAll('.rail-button[data-roll]')];
  // Reuse a tiny synthesized film ratchet; no audio download or per-frame work.
  let filmAudio,filmNoise,filmInputUntil=0,filmLastClick=0;
  const unlockFilmAudio=()=>{
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine) return;
    try{
      if(!filmAudio){
        filmAudio=new AudioEngine();
        const syncAudioState=()=>{
          document.documentElement.dataset.filmAudio=filmAudio.state;
        };
        filmAudio.addEventListener('statechange',syncAudioState);syncAudioState();
        // Short tooth engagements form a continuous ratchet as the film moves.
        // Damped modes provide a dry mechanical body; filtered noise adds friction.
        filmNoise=filmAudio.createBuffer(1,Math.ceil(filmAudio.sampleRate*.024),filmAudio.sampleRate);
        const samples=filmNoise.getChannelData(0),rate=filmAudio.sampleRate;
        let friction=0;
        for(let i=0;i<samples.length;i++){
          const t=i/rate;
          friction+=.6*((Math.random()*2-1)-friction);
          const impact=u=>u<0?0:(1-Math.exp(-u/.00025))*(
            .12*Math.sin(2*Math.PI*1250*u)*Math.exp(-u/.003)+
            .10*Math.sin(2*Math.PI*2600*u)*Math.exp(-u/.0018));
          const scrape=friction*.16*(1-Math.exp(-t/.00025))*Math.exp(-t/.0014);
          samples[i]=impact(t)+scrape;
        }
      }
      if(filmAudio.state==='suspended'||filmAudio.state==='interrupted') filmAudio.resume().catch(()=>{});
    }catch{}
  };
  const filmInput=event=>{
    if(openingActive||event.ctrlKey||document.querySelector('.project-detail.is-open')||document.body.classList.contains('about-open')||event.target.closest('.music-panel,.world-clock')) return;
    filmInputUntil=performance.now()+700;
    unlockFilmAudio();
  };
  document.addEventListener('pointerdown',unlockFilmAudio,{passive:true,capture:true});
  document.addEventListener('click',unlockFilmAudio,{passive:true,capture:true});
  document.addEventListener('touchend',unlockFilmAudio,{passive:true,capture:true});
  document.addEventListener('keydown',unlockFilmAudio,{passive:true});
  document.addEventListener('wheel',filmInput,{passive:true,capture:true});
  document.addEventListener('touchmove',filmInput,{passive:true,capture:true});
  const playFilmTick=(level,cutoff)=>{
    if(filmAudio?.state!=='running')return;
    const source=filmAudio.createBufferSource(),filter=filmAudio.createBiquadFilter(),gain=filmAudio.createGain();
    source.buffer=filmNoise;source.playbackRate.value=.96+Math.random()*.08;
    filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=.5;
    gain.gain.value=level;
    source.connect(filter);filter.connect(gain);gain.connect(filmAudio.destination);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start();
  };
  const bindFilmSound=(element,getPosition,isActive)=>{
    let previous=getPosition(),travel=0;
    element.addEventListener('scroll',()=>{
      const position=getPosition(),delta=Math.abs(position-previous);previous=position;
      const now=performance.now();
      if(!isActive()||openingActive||now>filmInputUntil||delta>200){travel=0;return;}
      travel+=delta;
      const soundStep=12;
      if(travel<soundStep||now-filmLastClick<38||filmAudio?.state!=='running') return;
      travel=0;filmLastClick=now;document.documentElement.dataset.filmClicks=String((Number(document.documentElement.dataset.filmClicks)||0)+1);
      playFilmTick(.26,4400);
    },{passive:true});
  };

  document.body.appendChild(document.querySelector('.rail'));
  const intro=document.querySelector('.intro-copy');
  const mobileIntro=intro.cloneNode(true);
  mobileIntro.classList.add('mobile-intro');
  roll.appendChild(mobileIntro);
  const oldSpacer=intro.closest('.film-spacer');
  roll.appendChild(intro);oldSpacer.remove();
  const welcome=document.createElement('article');
  welcome.className='film-frame welcome-frame';welcome.dataset.detailDisabled='true';
  welcome.innerHTML='<div class="frame-image welcome-content"><p>hi, i&#39;m moira :)</p>'+intro.querySelector('.intro-popover').innerHTML+'<p>i explore the intersection of</p><p>ai/human/philosophy/aesthetic</p></div><div class="frame-copy"><h2></h2><p></p><p class="project-category"></p></div>';
  // Keep introduction copy as the About source, outside the Work roll.
  const welcomePreview=document.createElement('div');welcomePreview.className='welcome-preview';document.body.appendChild(welcomePreview);
  let previewTimer;
  const hideWelcomePreview=()=>{welcomePreview.classList.remove('is-open');welcomePreview.inert=true;};
  hideWelcomePreview();
  const previewSites=[{name:'MiniMax',url:'https://design.minimax.io/'},{name:'NYU',url:'https://itp.nyu.edu/ima/'}];
  const bindSitePreview=(link,site)=>{
    const open=()=>{
      clearTimeout(previewTimer);
      if(welcomePreview.dataset.site!==site.name){
        welcomePreview.replaceChildren();welcomePreview.dataset.site=site.name;
        const preview=document.createElement('a');preview.href=site.url;preview.target='_blank';preview.rel='noopener noreferrer';preview.className='welcome-site-screenshot';
        const screenshot=document.createElement('img');screenshot.src='images/previews/'+(site.name==='MiniMax'?'minimax':'nyu')+'.webp';screenshot.alt=site.name+' website preview';
        preview.appendChild(screenshot);welcomePreview.appendChild(preview);
      }
      const rect=link.getBoundingClientRect(),width=Math.min(380,innerWidth-40);
      welcomePreview.style.width=width+'px';welcomePreview.style.left=Math.max(20,Math.min(rect.left,innerWidth-width-20))+'px';
      welcomePreview.style.top=Math.max(20,Math.min(rect.bottom+12,innerHeight-300))+'px';
      welcomePreview.classList.add('is-open');welcomePreview.inert=false;
    };
    link.addEventListener('pointerenter',open);link.addEventListener('focus',open);
    link.addEventListener('pointerleave',()=>{previewTimer=setTimeout(hideWelcomePreview,140);});
    link.addEventListener('blur',event=>{if(!welcomePreview.contains(event.relatedTarget)) hideWelcomePreview();});
  };
  welcome.querySelectorAll('.welcome-content>p span[style]').forEach((span,index)=>{
    const site=previewSites[index];if(!site) return;
    const link=document.createElement('a');link.className='welcome-site';link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';link.style.cssText=span.style.cssText;link.textContent=span.textContent;span.replaceWith(link);
    bindSitePreview(link,site);
  });
  welcomePreview.addEventListener('pointerenter',()=>clearTimeout(previewTimer));
  welcomePreview.addEventListener('pointerleave',hideWelcomePreview);
  document.addEventListener('scroll',event=>{if(!welcomePreview.contains(event.target)) hideWelcomePreview();},true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape') hideWelcomePreview();});


  const cornerLinks=document.createElement('div');cornerLinks.className='home-corners';
  const music=document.createElement('button');music.type='button';music.className='corner-music';music.setAttribute('aria-label','Play music');music.setAttribute('aria-pressed','false');music.setAttribute('aria-expanded','false');
  music.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17V5l11-2v12"/><path d="M9 5l11-2v3L9 8Z" fill="currentColor"/><ellipse cx="6" cy="17" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="17" cy="15" rx="3" ry="2.5" fill="currentColor"/></svg>';
  const backgroundMusic=new Audio();backgroundMusic.preload='none';backgroundMusic.loop=true;backgroundMusic.volume=.25;
  music.removeAttribute('aria-expanded');
  let musicRequested=false,musicRevision=0;
  const syncMusic=()=>{
    music.setAttribute('aria-pressed',String(musicRequested));
    music.setAttribute('aria-label',musicRequested?'Stop music':'Play music');
  };
  music.addEventListener('click',async()=>{
    const revision=++musicRevision;
    musicRequested=!musicRequested;syncMusic();
    if(!musicRequested){backgroundMusic.pause();backgroundMusic.currentTime=0;music.removeAttribute('aria-busy');return;}
    if(!backgroundMusic.getAttribute('src')) backgroundMusic.src='audio/bossa-antigua.mp3';
    music.setAttribute('aria-busy','true');
    try{await backgroundMusic.play();}
    catch(error){if(revision===musicRevision){musicRequested=false;syncMusic();music.title='Unable to play music. Click to retry.';}}
    finally{if(revision===musicRevision) music.removeAttribute('aria-busy');}
  });
  backgroundMusic.addEventListener('error',()=>{musicRequested=false;syncMusic();music.removeAttribute('aria-busy');});

  // Follow the playback clock so buffering and stopping also stop the sway.
  const musicMotionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  let musicSwayFrame=0;
  const stopMusicSway=()=>{
    cancelAnimationFrame(musicSwayFrame);musicSwayFrame=0;
    music.classList.remove('is-playing');
    music.style.setProperty('--music-sway-x','0px');
    music.style.setProperty('--music-sway-y','0px');
    music.style.setProperty('--music-sway-angle','0deg');
  };
  const swayMusic=()=>{
    if(backgroundMusic.paused||backgroundMusic.ended||musicMotionPreference.matches){stopMusicSway();return;}
    music.classList.add('is-playing');
    const phase=backgroundMusic.currentTime*Math.PI*2/2.1;
    music.style.setProperty('--music-sway-x',`${Math.sin(phase)*1.1}px`);
    music.style.setProperty('--music-sway-y',`${-Math.pow(Math.sin(phase),2)*.45}px`);
    music.style.setProperty('--music-sway-angle',`${Math.sin(phase)*5}deg`);
    musicSwayFrame=requestAnimationFrame(swayMusic);
  };
  const startMusicSway=()=>{cancelAnimationFrame(musicSwayFrame);swayMusic();};
  backgroundMusic.addEventListener('playing',startMusicSway);
  ['pause','ended','waiting','error'].forEach(event=>backgroundMusic.addEventListener(event,stopMusicSway));
  musicMotionPreference.addEventListener('change',()=>{if(musicMotionPreference.matches) stopMusicSway();else if(!backgroundMusic.paused) startMusicSway();});


  const linkedin=document.querySelector('.personal-links a[aria-label="LinkedIn"]').cloneNode(true);linkedin.className='corner-linkedin';
  cornerLinks.append(music,linkedin);roll.appendChild(cornerLinks);

  // Each corner owns its trigger and preview; the clock is not inside the name trigger.
  const bindPreview=(wrapper,trigger,panel)=>{
    const show=open=>{wrapper.classList.toggle('is-open',open);trigger.setAttribute('aria-expanded',String(open));panel.setAttribute('aria-hidden',String(!open));panel.inert=!open;};
    show(false);
    wrapper.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch') show(true);});
    wrapper.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch') show(false);});
    trigger.addEventListener('focus',()=>show(true));
    wrapper.addEventListener('focusout',event=>{if(!wrapper.contains(event.relatedTarget)) show(false);});
    trigger.addEventListener('click',event=>{if(trigger.tagName==='BUTTON'||matchMedia('(hover: none)').matches&&!wrapper.classList.contains('is-open')){event.preventDefault();show(!wrapper.classList.contains('is-open'));}});
    document.addEventListener('pointerdown',event=>{if(!wrapper.contains(event.target)) show(false);});
    document.addEventListener('keydown',event=>{if(event.key==='Escape') show(false);});
  };
  const aboutOverlay=document.createElement('section');aboutOverlay.className='about-overlay';aboutOverlay.id='about-overlay';aboutOverlay.setAttribute('aria-label','About Moira');
  const aboutCopy=document.createElement('div');aboutCopy.className='about-overlay-copy';
  welcome.querySelectorAll('.welcome-content > p').forEach(p=>aboutCopy.appendChild(p.cloneNode(true)));
  aboutCopy.querySelectorAll('.welcome-site').forEach((link,index)=>bindSitePreview(link,previewSites[index]));
  aboutOverlay.appendChild(aboutCopy);document.body.appendChild(aboutOverlay);
  const aboutNotes=document.querySelector('.personal-notes');
  aboutNotes.classList.add('about-notes');aboutOverlay.appendChild(aboutNotes);
  document.querySelector('.personal-footer .personal-caption').remove();
  let aboutPinned=false,aboutHideTimer;
  const showAbout=open=>{
    clearTimeout(aboutHideTimer);document.body.classList.toggle('about-open',open);
    aboutOverlay.inert=!open;aboutOverlay.setAttribute('aria-hidden',String(!open));
    document.querySelectorAll('.corner-about').forEach(button=>button.setAttribute('aria-expanded',String(open)));
  };
  const leaveAbout=()=>{if(!aboutPinned) aboutHideTimer=setTimeout(()=>showAbout(false),240);};
  aboutCopy.addEventListener('pointerenter',()=>clearTimeout(aboutHideTimer));
  aboutCopy.addEventListener('pointerleave',leaveAbout);
  aboutNotes.addEventListener('pointerenter',()=>clearTimeout(aboutHideTimer));
  aboutNotes.addEventListener('pointerleave',leaveAbout);
  aboutNotes.addEventListener('focus',()=>showAbout(true));
  aboutOverlay.addEventListener('click',event=>{if(event.target===aboutOverlay){aboutPinned=false;showAbout(false);}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){aboutPinned=false;showAbout(false);}});
  showAbout(false);
  const worldClocks=[];
  [intro,mobileIntro].forEach(container=>{
    const time=container.querySelector('.shanghai-clock');
    const wrapper=document.createElement('div');wrapper.className='clock-corner';
    const trigger=document.createElement('button');trigger.type='button';trigger.className='clock-trigger';trigger.setAttribute('aria-label','World clock');
    trigger.appendChild(time);wrapper.appendChild(trigger);container.appendChild(wrapper);
    const panel=document.createElement('div');panel.className='world-clock corner-preview';
    [['Shanghai','Asia/Shanghai'],['New York','America/New_York'],['San Francisco','America/Los_Angeles']].forEach(([city,zone])=>{
      const row=document.createElement('div');row.className='world-clock-row';
      row.innerHTML='<div><small></small><div class="world-city"></div></div><div class="world-time"></div>';
      row.querySelector('.world-city').textContent=city;panel.appendChild(row);worldClocks.push({row,zone});
    });
    wrapper.appendChild(panel);bindPreview(wrapper,trigger,panel);
    const about=document.createElement('button');about.type='button';about.className='corner-about';about.textContent='About';about.setAttribute('aria-controls','about-overlay');about.setAttribute('aria-expanded','false');
    about.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch') showAbout(true);});
    about.addEventListener('pointerleave',leaveAbout);
    about.addEventListener('click',()=>{aboutPinned=!aboutPinned;showAbout(aboutPinned);});
    about.addEventListener('focus',()=>showAbout(true));
    about.addEventListener('blur',leaveAbout);
    container.appendChild(about);
  });
  const linkedinWrapper=document.createElement('div');linkedinWrapper.className='linkedin-corner';
  linkedin.replaceWith(linkedinWrapper);linkedinWrapper.appendChild(linkedin);
  const socialExtras=document.createElement('div');socialExtras.className='corner-social-extras';
  const spotify=document.createElement('a');spotify.className='corner-social-link';spotify.setAttribute('aria-label','Spotify');spotify.href='https://open.spotify.com/playlist/2O2a0EjOAMLzZirBV7KEEo';spotify.target='_blank';spotify.rel='noopener noreferrer';
  spotify.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="currentColor"/><g fill="none" stroke="var(--paper)" stroke-width="1.35" stroke-linecap="round"><path d="M7 8.7c3.4-.95 6.9-.65 10 .55"/><path d="M7.5 12c2.8-.75 5.8-.5 9 .62"/><path d="M8 15.35c2.15-.45 4.35-.25 6.8 .55"/></g></svg>';
  const gmail=document.querySelector('.personal-links a[aria-label="Email mmbeams.mo@gmail.com"]').cloneNode(true);gmail.className='corner-social-link';
  const instagram=document.createElement('a');instagram.className='corner-social-link';instagram.setAttribute('aria-label','Instagram');instagram.href='https://www.instagram.com/mmfi1ms?jplx=cm82aGQzMWppZjIz';instagram.target='_blank';instagram.rel='noopener noreferrer';
  instagram.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg>';
  socialExtras.append(spotify,instagram,gmail);linkedinWrapper.appendChild(socialExtras);
  const socialCaption=document.createElement('span');socialCaption.className='social-caption';socialCaption.append('product . design . eng @');
  previewSites.forEach((site,index)=>{
    if(index) socialCaption.append(', hci @');
    const link=document.createElement('a');link.className='welcome-site';link.textContent=site.name;link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';link.style.setProperty('--site-color',index?'#AA21FF':'#FF276F');
    bindSitePreview(link,site);socialCaption.appendChild(link);
  });
  linkedinWrapper.appendChild(socialCaption);
  document.querySelector('.personal-links').remove();
  const showSocial=open=>{
    linkedinWrapper.classList.toggle('social-open',open);socialExtras.inert=!open;
    socialExtras.setAttribute('aria-hidden',String(!open));
  };
  showSocial(false);
  linkedinWrapper.addEventListener('pointerover',event=>{if(event.pointerType!=='touch'&&event.target.closest('.corner-linkedin,.corner-social-extras')) showSocial(true);});
  linkedinWrapper.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch') showSocial(false);});
  linkedinWrapper.addEventListener('focusin',event=>{if(!socialCaption.contains(event.target)) showSocial(true);});
  linkedinWrapper.addEventListener('focusout',event=>{if(!linkedinWrapper.contains(event.relatedTarget)) showSocial(false);});
  linkedin.addEventListener('click',event=>{if(matchMedia('(hover: none)').matches&&!linkedinWrapper.classList.contains('social-open')){event.preventDefault();showSocial(true);}});
  document.addEventListener('pointerdown',event=>{if(!linkedinWrapper.contains(event.target)) showSocial(false);});
  document.addEventListener('keydown',event=>{if(event.key==='Escape') showSocial(false);});

  const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const updateClock=()=>{
    const now=new Date();
    const partsFor=zone=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
    const local=partsFor('Asia/Shanghai');
    const stamp=p=>Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
    const day=p=>Date.UTC(+p.year,+p.month-1,+p.day);
    worldClocks.forEach(({row,zone})=>{
      const p=partsFor(zone),difference=Math.round((stamp(p)-stamp(local))/3600000),dayDifference=Math.round((day(p)-day(local))/86400000);
      row.querySelector('small').textContent=(dayDifference<0?'Yesterday':dayDifference>0?'Tomorrow':'Today')+(difference?', '+(difference>0?'+':'')+difference+'HRS':'');
      row.querySelector('.world-time').innerHTML=(+p.hour%12||12)+':'+p.minute+'<span>'+ (+p.hour<12?'AM':'PM')+'</span>';
    });
    document.querySelectorAll('.shanghai-clock').forEach(clock=>{
      if(document.body.dataset.opening==='text'&&clock.textContent.trim()) return;
      clock.textContent=clockFormat.format(now).replace(/:/g,' : ')+' CST';
      clock.dateTime=now.toISOString();
    });
  };
  updateClock();setInterval(updateClock,1000);
  [intro,mobileIntro].forEach(container=>{
    const profile=container.querySelector('.intro-profile');
    const handle=profile.querySelector('button');
    const name=document.createElement('a');name.className='intro-handle';name.textContent=handle.textContent;
    const homeURL=new URL(location.href);homeURL.searchParams.delete('project');homeURL.searchParams.delete('page');homeURL.hash='';name.href=homeURL.href;
    handle.replaceWith(name);
    profile.querySelector('.intro-popover').remove();
  });

  const themeToggle=document.querySelector('.theme-toggle');
  const navLogo=themeToggle.querySelector('.rail-logo');
  const rail=document.querySelector('.rail');
  const collapseNav=()=>{
    rail.classList.remove('is-expanded');
    const detailNav=mobile.matches && rail.classList.contains('has-detail');
    themeToggle.setAttribute('aria-label',detailNav?'Toggle navigation':'Dark mode');
    if(detailNav){themeToggle.setAttribute('aria-expanded','false');themeToggle.removeAttribute('aria-pressed');}
    else {themeToggle.removeAttribute('aria-expanded');themeToggle.setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'));}
  };
  const syncNav=()=>{
    collapseNav();
  };
  mobile.addEventListener('change',syncNav);syncNav();
  let logoReturn;
  themeToggle.addEventListener('pointerleave',()=>themeToggle.classList.remove('is-reset'));
  themeToggle.addEventListener('click',()=>{
    if(mobile.matches && rail.classList.contains('has-detail')){
      const expanded=rail.classList.toggle('is-expanded');
      themeToggle.setAttribute('aria-expanded',String(expanded));
      return;
    }
    const start=getComputedStyle(navLogo).transform;
    if(logoReturn) logoReturn.cancel();
    themeToggle.classList.add('is-reset');
    const dark=document.documentElement.dataset.theme!=='dark';
    document.documentElement.dataset.theme=dark?'dark':'light';
    themeToggle.setAttribute('aria-pressed',String(dark));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      logoReturn=navLogo.animate([
        {transform:start,offset:0},
        {transform:'rotate(-8deg)',offset:.58},
        {transform:'rotate(3deg)',offset:.8},
        {transform:'rotate(0deg)',offset:1}
      ],{duration:460,easing:'ease-out'});
    }
  });
  const cursor=document.createElement('div');
  cursor.className='cursor-square';
  cursor.setAttribute('aria-hidden','true');
  const cursorDate=document.createElement('span');
  cursorDate.className='cursor-date';
  cursor.appendChild(cursorDate);
  document.body.appendChild(cursor);
  // Read a small cached image sample; midtones need white rather than gray inversion.
  const contrastSamples=new WeakMap();
  const imageTone=(image,u,v)=>{
    if(!image?.complete||!image.naturalWidth) return null;
    let sample=contrastSamples.get(image);
    if(!sample||sample.src!==image.currentSrc){
      try{
        const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        context.drawImage(image,0,0,64,64);
        sample={src:image.currentSrc,data:context.getImageData(0,0,64,64).data};contrastSamples.set(image,sample);
      }catch{return null;}
    }
    const offset=(Math.max(0,Math.min(63,Math.floor(v*64)))*64+Math.max(0,Math.min(63,Math.floor(u*64))))*4;
    return (sample.data[offset]*.2126+sample.data[offset+1]*.7152+sample.data[offset+2]*.0722)/255;
  };
  const onMidtone=(x,y)=>{
    if(document.querySelector('.project-detail.is-open')) return false;
    const track=document.querySelector('.film-track[data-roll="work"]');
    if(!track.getClientRects().length) return false;
    const bounds=track.getBoundingClientRect();
    for(const imageBox of track.querySelectorAll('.frame-image:not(.welcome-content)')){
      const rect=imageBox.getBoundingClientRect();
      if(y<rect.top||y>rect.bottom) continue;
      const radius=Math.max(bounds.height*.95,rect.height*1.4);
      const normalized=Math.min(.92,Math.abs(y-bounds.top-bounds.height/2)/radius);
      const width=rect.width*(imageBox.classList.contains('has-sphere')?Math.sqrt(1-normalized*normalized):1);
      const u=(x-(rect.left+rect.width/2-width/2))/width,v=(y-rect.top)/rect.height;
      if(u<0||u>1) continue;
      const images=[...imageBox.querySelectorAll(':scope > img')];
      let tone=0,weight=0;
      for(const image of images){
        const scale=Math.max(rect.width/image.naturalWidth,rect.height/image.naturalHeight);
        const sourceU=(u*rect.width+(image.naturalWidth*scale-rect.width)/2)/(image.naturalWidth*scale);
        const sourceV=(v*rect.height+(image.naturalHeight*scale-rect.height)/2)/(image.naturalHeight*scale);
        const value=imageTone(image,sourceU,sourceV),opacity=parseFloat(getComputedStyle(image).opacity);
        if(value!==null){tone+=value*opacity;weight+=opacity;}
      }
      return weight>0&&tone/weight>.22&&tone/weight<.78;
    }
    return false;
  };
  let pointerX=0,pointerY=0,pointerVisible=false,cursorFrame=0;
  const updateCursor=()=>{
    cursorFrame=0;
    // The cursor square is hidden on touch layouts; avoid image sampling during scroll.
    if(mobile.matches||openingActive||!loader.classList.contains('is-done')) return;
    cursor.classList.toggle('on-midtone',pointerVisible&&onMidtone(pointerX,pointerY));
    const navBounds=rail.getBoundingClientRect();
    rail.classList.toggle('on-midtone',onMidtone(navBounds.left+navBounds.width/2,navBounds.top+navBounds.height/2));
    let nearest=null,nearestDistance=32;
    if(pointerVisible && !document.querySelector('.project-detail.is-open')){
      document.querySelectorAll('.film-track[data-roll="work"] .frame-image').forEach(image=>{
        if(!image.getClientRects().length || image.closest('[data-detail-disabled]')) return;
        const rect=image.getBoundingClientRect();
        if(rect.bottom<0 || rect.top>innerHeight) return;
        const dx=Math.max(rect.left-pointerX,0,pointerX-rect.right);
        const dy=Math.max(rect.top-pointerY,0,pointerY-rect.bottom);
        const distance=Math.hypot(dx,dy);
        if(distance<nearestDistance){nearest=image;nearestDistance=distance;}
      });
    }
    let label=nearest?'→':'',navLabel=false;
    const openDetail=document.querySelector('.project-detail.is-open');
    if(pointerVisible && openDetail){
      const bounds=openDetail.querySelector('.detail-inner').getBoundingClientRect();
      const contentTop=Math.min(bounds.top,openDetail.querySelector('.detail-header').getBoundingClientRect().top);
      if(pointerX<bounds.left || pointerX>bounds.right || pointerY<contentTop) label='BACK';
      if(document.elementFromPoint(pointerX,pointerY)?.closest('.detail-next')) label='NEXT';
      if(document.elementFromPoint(pointerX,pointerY)?.closest('.detail-tab')) label='→';
      if(document.elementFromPoint(pointerX,pointerY)?.closest('.detail-gallery-link')) label='→';
    }
    if(pointerVisible){
      let navDistance=8;
      document.querySelectorAll('.rail .theme-toggle,.rail .rail-button').forEach(control=>{
        const rect=control.getBoundingClientRect();
        const distance=Math.hypot(Math.max(rect.left-pointerX,0,pointerX-rect.right),Math.max(rect.top-pointerY,0,pointerY-rect.bottom));
        if(distance<navDistance){
          navDistance=distance;navLabel=true;
          label=control.classList.contains('theme-toggle')
            ? (document.documentElement.dataset.theme==='dark'?'WHITE':'BLACK')
            : (control.dataset.roll==='work'?'WORK':'LIFE');
        }
      });
    }
    const hovered=pointerVisible?document.elementFromPoint(pointerX,pointerY):null;
    const cornerInteractive=!!hovered?.closest('.intro-handle,.corner-about,.about-notes,.clock-trigger,.corner-music,.corner-linkedin,.corner-social-link[href],.welcome-site,.deck-select:not(:disabled),.record-disc,.record-play,.layout-controls button');
    if(hovered?.closest('.intro-profile')||cornerInteractive) label='';
    cursor.classList.toggle('is-near',!!label||cornerInteractive);
    cursor.classList.toggle('label-below',navLabel);
    cursorDate.textContent=label;
    if(label==='→') cursorDate.innerHTML='<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><path d="M6 6.5H18.5M12.5 .5L18.5 6.5L12.5 12.5" fill="none" stroke="currentColor" stroke-width="1"/></svg>';
    cursorDate.classList.toggle('is-arrow',label==='→');
  };
  const scheduleCursor=()=>{if(!cursorFrame) cursorFrame=requestAnimationFrame(updateCursor);};
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') return;
    pointerX=e.clientX;pointerY=e.clientY;pointerVisible=true;
    cursor.style.left=pointerX+'px';cursor.style.top=pointerY+'px';
    cursor.classList.add('is-visible');
    scheduleCursor();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{
    pointerVisible=false;cursor.classList.remove('is-visible');scheduleCursor();
  });
  document.addEventListener('scroll',scheduleCursor,{capture:true,passive:true});
  window.addEventListener('resize',scheduleCursor,{passive:true});
  document.addEventListener('click',scheduleCursor);
  document.addEventListener('keydown',scheduleCursor);
  document.addEventListener('load',scheduleCursor,true);
  scheduleCursor();
  const petals=[...loader.querySelectorAll('.loader-petal')];
  const svgNode=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
  function writeMeasure(svg,value){
    if(svg.dataset.value===value)return;
    svg.dataset.value=value;
    const label=svg.firstElementChild||svg.appendChild(svgNode('text'));
    label.setAttribute('y','1em');
    label.textContent=value;
    svg.style.width=(value.length*.7)+'em';
    svg.style.height='1.35em';
  }
  const finishLoading=()=>{
    loader.classList.add('is-done');
    shell.classList.add('is-ready');
    if(openingActive) runOpening(shell.dataset.roll);
  };
  let entryRevision=0,cancelEntry=()=>{};
  const runOpening=async(collection='work')=>{
    cancelEntry();
    const revision=++entryRevision;
    openingActive=true;document.body.dataset.opening='text';document.body.dataset.openingPage=collection;
    document.addEventListener('wheel',blockOpeningScroll,{passive:false,capture:true});
    document.addEventListener('touchmove',blockOpeningScroll,{passive:false,capture:true});
    const animations=[];
    let overlay,cornerOverlay,drawing;
    cancelEntry=()=>{drawing?.remove();overlay?.remove();cornerOverlay?.remove();animations.forEach(animation=>animation.cancel());};
    try{
      await document.fonts.ready;
      await new Promise(resolve=>setTimeout(resolve,60));
      if(revision!==entryRevision) return;
      const workTrack=document.querySelector('.film-track[data-roll="work"]');
      const trackBounds=workTrack.getBoundingClientRect();
      const horizontal=collection==='about'?personalHorizontal:workTrack.dataset.layout==='horizontal';
      const axis=horizontal?'left':'top',end=horizontal?'right':'bottom';
      const frames=[...workTrack.querySelectorAll('.film-frame')];
      const bounds=frames.map(frame=>frame.getBoundingClientRect());
      const center=trackBounds[axis]+(trackBounds[end]-trackBounds[axis])/2;
      const anchor=bounds.reduce((best,r,i)=>Math.abs((r[axis]+r[end])/2-center)<Math.abs((bounds[best][axis]+bounds[best][end])/2-center)?i:best,0);
      const offsets=bounds.map(()=>0);
      for(let i=anchor+1;i<bounds.length;i++) offsets[i]=offsets[i-1]+bounds[i-1][end]-bounds[i][axis];
      for(let i=anchor-1;i>=0;i--) offsets[i]=offsets[i+1]+bounds[i+1][axis]-bounds[i][end];
      frames.forEach((frame,i)=>frame.querySelector('.frame-image')?.style.setProperty('--packed',offsets[i]+'px'));
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        drawing=document.createElement('div');
        drawing.className='entry-drawing';
        drawing.setAttribute('aria-hidden','true');
        drawing.innerHTML='<i></i><i></i><i></i><i></i>';
        document.body.appendChild(drawing);
        const logoBounds=document.querySelector('.rail .rail-logo').getBoundingClientRect();
        const rowY=parseFloat(getComputedStyle(drawing.firstElementChild).top);
        drawing.style.setProperty('--side-guide',(logoBounds.right+rowY-logoBounds.bottom)+'px');
        const candidates=collection==='about'?[...personalWindow.children]:frames.filter(frame=>!frame.classList.contains('welcome-frame')).map(frame=>frame.querySelector('.frame-image'));
        const images=mobile.matches?candidates.filter(image=>{
          const rect=image.getBoundingClientRect();
          return horizontal?rect.right>=-innerWidth&&rect.left<=2*innerWidth:rect.bottom>=-innerHeight&&rect.top<=2*innerHeight;
        }):candidates;
        const edges=images.map(()=>[drawing.appendChild(document.createElement('b')),drawing.appendChild(document.createElement('b'))]);
        const labels=images.slice(1).map(()=>drawing.appendChild(svgNode('svg')));
        drawing.classList.toggle('axis-x',horizontal);
        const follow=()=>{
          if(!drawing.isConnected)return;
          const rects=images.map(image=>image.getBoundingClientRect());
          const occupied=new Set();
          labels.forEach((label,i)=>{
            const before=rects[i],after=rects[i+1];
            const gap=after[axis]-before[end];
            const midpoint=before[end]+gap/2;
            const value=Math.max(0,Math.round(gap))+' px';
            writeMeasure(label,value);
            const x=horizontal?midpoint-18:Math.min(before.right+6,innerWidth-52);
            label.style.left=x+'px';
            label.style.top=(horizontal?before.top-10:midpoint)+'px';
          });
          rects.forEach((rect,i)=>{
            [rect[axis],rect[end]].forEach((y,side)=>{
              const line=edges[i][side],pixel=Math.round(y*devicePixelRatio);
              line.style.visibility=occupied.has(pixel)?'hidden':'visible';
              line.style[horizontal?'left':'top']=y+'px';
              occupied.add(pixel);
            });
          });
          requestAnimationFrame(follow);
        };
        follow();
      }
      const content=welcome.querySelector('.welcome-content');
      const box=content.getBoundingClientRect();
      overlay=document.createElement('div');overlay.className='welcome-entry-reels';overlay.setAttribute('aria-hidden','true');
      for(const paragraph of collection==='work'?content.querySelectorAll(':scope > p'):[]){
        if(!paragraph.getClientRects().length) continue;
        // Each line types independently, with a steady forward order and small timing variations.
        const linePace=16+Math.random()*16;
        let revealAt=Math.random()*65;
        const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT);
        while(walker.nextNode()){
          const node=walker.currentNode;let offset=0;
          for(const char of node.textContent){
            const range=document.createRange();range.setStart(node,offset);offset+=char.length;range.setEnd(node,offset);
            if(!char.trim()){revealAt+=linePace*.5;continue;}
            const rect=range.getBoundingClientRect(),height=rect.height+4;
            const slot=document.createElement('span');slot.className='copy-reel-slot';
            slot.style.cssText=`left:${rect.left-box.left}px;top:${rect.top-box.top-2}px;width:${rect.width+1}px;height:${height}px;color:${getComputedStyle(node.parentElement).color}`;
            const strip=document.createElement('span');
            const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
            const scrambled=Array.from({length:4},()=>{
              let letter;
              do{letter=alphabet[Math.floor(Math.random()*alphabet.length)];}while(letter===char);
              return letter;
            });
            [...scrambled,char].forEach(letter=>{
              const cell=document.createElement('span');cell.textContent=letter;cell.style.cssText=`display:block;height:${height}px;line-height:${height}px`;strip.appendChild(cell);
            });
            slot.appendChild(strip);overlay.appendChild(slot);
            animations.push(slot.animate([{opacity:0},{opacity:1}],{duration:65,delay:revealAt,fill:'both'}));
            animations.push(strip.animate([{transform:'translateY(0)'},{transform:`translateY(${-height*4}px)`}],{duration:380,delay:revealAt+150+Math.random()*90,easing:'cubic-bezier(.33,1,.68,1)',fill:'both'}));
            revealAt+=linePace*(.7+Math.random()*.6);
          }
        }
      }
      content.appendChild(overlay);
      const textDuration=animations.length?Math.max(...animations.map(animation=>animation.effect.getComputedTiming().endTime)):1000;
      if(collection==='about'){
        const photos=[...personalWindow.querySelectorAll('img')];
        // Use scroll layout, not transformed bounds left over from the previous entrance.
        const currentIndex=Math.max(0,Math.min(photos.length-1,Math.round(personalWindow[personalAxis()]/personalStep)));
        const gap=parseFloat(getComputedStyle(personalWindow).getPropertyValue('--personal-row-gap'))||0;
        photos.forEach((img,index)=>{
          img.classList.toggle('entry-current',index===currentIndex);
          img.style.setProperty('--entry-offset',`${(currentIndex-index)*gap}px`);
        });
      }
      cornerOverlay=document.createElement('div');cornerOverlay.className='corner-entry-reels';cornerOverlay.setAttribute('aria-hidden','true');
      const entryTargets=[...document.querySelectorAll('.intro-handle,.shanghai-clock,.corner-music,.corner-linkedin,.rail .theme-toggle,.rail .rail-button,.corner-about,.layout-controls button,.social-caption')];
      if(collection==='work') entryTargets.push(...document.querySelectorAll('.fixed-copy h2,.fixed-copy .project-category,.date-marker .year-digit'));
      for(const target of entryTargets){
        const rect=target.getBoundingClientRect();
        if(!rect.width||!rect.height) continue;
        const style=getComputedStyle(target),icon=target.querySelector('svg');
        const isNav=!!target.closest('.rail');
        const parts=[];
        if(icon) parts.push({rect:icon.getBoundingClientRect(),char:null});
        else{
          const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
          while(walker.nextNode()){
            const node=walker.currentNode;let offset=0;
            for(const char of node.textContent){
              const range=document.createRange();range.setStart(node,offset);offset+=char.length;range.setEnd(node,offset);
              const glyph=range.getBoundingClientRect();
              // Digit strips contain offscreen reel cells; animate only the displayed glyph.
              if(char.trim()&&glyph.bottom>rect.top+1&&glyph.top<rect.bottom-1) parts.push({rect:glyph,char});
            }
          }
        }
        parts.forEach((part,index)=>{
          const glyph=part.rect,height=glyph.height;
          const slot=document.createElement('div');
          slot.style.cssText=`position:fixed;left:${glyph.left}px;top:${glyph.top}px;width:${glyph.width}px;height:${height}px;overflow:hidden;font:${style.font};color:${isNav?getComputedStyle(document.documentElement).getPropertyValue('--ink'):style.color};opacity:${style.opacity}`;
          const strip=document.createElement('div');
          for(let step=0;step<5;step++){
            const cell=document.createElement('div');cell.style.cssText=`position:relative;width:${glyph.width}px;height:${height}px;overflow:hidden`;
            if(step===4){
              // Clip an exact copy of the real element: no substitute font, icon size or baseline.
              const final=(icon||target).cloneNode(true);
              final.removeAttribute('id');final.removeAttribute('href');
              const source=icon?glyph:rect;
              final.style.cssText+=`;position:absolute;inset:auto;left:${source.left-glyph.left}px;top:${source.top-glyph.top}px;width:${source.width}px;height:${source.height}px;margin:0;transform:none;visibility:visible;opacity:1;transition:none;pointer-events:none`;
              // Detached headings lose their .frame-copy typography selectors. Preserve the
              // measured font and alignment so the final reel cell matches the live label.
              if(!icon){
                for(const property of ['font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','white-space','word-spacing','font-variant-numeric','box-sizing','padding']){
                  final.style.setProperty(property,style.getPropertyValue(property));
                }
              }
              if(icon&&target.closest('.layout-controls')){final.style.fill='none';final.style.stroke='currentColor';final.style.strokeWidth='1';}
              cell.appendChild(final);
            }else if(icon&&target.closest('.layout-controls')){
              const variant=target.closest('.layout-controls').querySelectorAll('svg')[step%2].cloneNode(true);
              variant.style.cssText=`display:block;width:${glyph.width}px;height:${height}px;fill:none;stroke:currentColor;stroke-width:1`;
              cell.appendChild(variant);
            }else{
              const alphabet=icon?'✦◇○✳△□':/\d/.test(part.char)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
              cell.textContent=alphabet[Math.floor(Math.random()*alphabet.length)];
              cell.style.lineHeight=height+'px';cell.style.textAlign='center';
            }
            strip.appendChild(cell);
          }
          slot.appendChild(strip);cornerOverlay.appendChild(slot);
          // Independent reels run together, rather than stopping in character order.
          const delay=Math.random()*140;
          const duration=textDuration-delay;
          animations.push(strip.animate([{transform:'translateY(0)'},{transform:`translateY(${-height*4}px)`}],{duration,delay,easing:'cubic-bezier(.33,1,.68,1)',fill:'both'}));
        });
      }
      document.body.appendChild(cornerOverlay);
      await Promise.all(animations.map(animation=>animation.finished));
      if(revision!==entryRevision) return;
      overlay.remove();cornerOverlay.remove();document.body.dataset.opening='expand';
      if(drawing){
        const motions=Array.from(collection==='about'?personalWindow.children:workTrack.querySelectorAll('.frame-image'))
          .flatMap(image=>image.getAnimations())
          .filter(animation=>animation.transitionProperty==='transform');
        await Promise.allSettled(motions.map(animation=>animation.finished));
        if(revision!==entryRevision)return;
        drawing.classList.add('is-leaving');
        await Promise.allSettled(drawing.getAnimations({subtree:true}).map(animation=>animation.finished));
      }else{
        await new Promise(resolve=>setTimeout(resolve,750));
      }

    }catch(error){if(error.name!=='AbortError') console.error(error);
    }finally{
      if(revision!==entryRevision) return;
      drawing?.remove();overlay?.remove();cornerOverlay?.remove();animations.forEach(animation=>animation.cancel());
      delete document.body.dataset.opening;delete document.body.dataset.openingPage;openingActive=false;
      scheduleCursor();
      document.removeEventListener('wheel',blockOpeningScroll,true);
      document.removeEventListener('touchmove',blockOpeningScroll,true);
    }
  };
  const placePetals=t=>{
    // One cubic arc, repeated by the four SVG groups at 90-degree intervals.
    // The circles keep their radius; the central square never moves.
    const x=18*t*(1-t);
    const y=-10*t*t*(3-2*t);
    petals.forEach(petal=>{
      petal.setAttribute('cx',x);
      petal.setAttribute('cy',y);
    });
  };
  const fillPetals=progress=>{
    // Shrink the centered stroke inward so the outer radius stays exactly 8.
    const stroke=.75*(1-progress);
    petals.forEach(petal=>{
      petal.setAttribute('r',8-stroke/2);
      petal.setAttribute('stroke-width',stroke);
      petal.setAttribute('fill-opacity',1-Math.pow(1-progress,.25));
    });
    loader.querySelector('.loader-core').setAttribute('opacity',progress===1?1:0);
  };
  const directProject=entryURL.searchParams.get('project');
  const opensProject=directProject&&[...document.querySelectorAll('.film-frame:not([data-detail-disabled]) .frame-copy h2')].some(title=>
    title.textContent.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')===directProject);
  if(opensProject){
    loader.style.display='none';
    finishLoading();
  }else if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    fillPetals(1); placePetals(1);
    setTimeout(finishLoading,250);
  }else{
    const retract=()=>{
      const started=performance.now();
      const logo=loader.querySelector('.loader-logo');
      logo.style.transformOrigin='50% 50%';
      const tick=now=>{
        const elapsed=now-started;
        const progress=Math.min(1,elapsed/200);
        // Retract and shrink in one continuous, accelerating movement.
        const eased=progress*progress;
        placePetals(1-eased);
        logo.style.transform=`scale(${1-eased})`;
        if(progress<1) requestAnimationFrame(tick);
        else finishLoading();
      };
      requestAnimationFrame(tick);
    };
    const started=performance.now();
    const guides=document.createElementNS('http://www.w3.org/2000/svg','g');
    guides.setAttribute('fill','none');
    guides.setAttribute('stroke','#839bc2');
    guides.setAttribute('stroke-width','.75');
    const halfWidth=loader.clientWidth/2;
    const halfHeight=loader.clientHeight/2;
    const diagonal=Math.min(halfWidth,halfHeight);
    guides.innerHTML=`
      <path d="M${-halfWidth} 0H${halfWidth}"/><path d="M0 ${-halfHeight}V${halfHeight}"/>
      <circle r="54"/><circle r="36"/>
      <path d="M${-diagonal} ${-diagonal}L${diagonal} ${diagonal}"/>
      <path d="M${-diagonal} ${diagonal}L${diagonal} ${-diagonal}"/>
      <circle r="18"/><circle r="10"/>
      <path data-measure="Ø 108" d="M-54 66v-6H54v6"/>
      <path data-measure="45°" d="M29 0A29 29 0 0 0 20.506 -20.506"/>
      <path data-measure="R 36" d="M25.456 -25.456l20 -20h17"/>
      <path d="M-56 -2h4v4h-4z M52 -2h4v4h-4z" fill="var(--paper)"/>
    `;
    const group=petals[0].parentNode.parentNode;
    group.prepend(guides);
    const dimensions=document.createElementNS(guides.namespaceURI,'g');
    dimensions.classList.add('logo-measures');
    dimensions.setAttribute('fill',guides.getAttribute('stroke'));
    dimensions.setAttribute('opacity','.9');
    const guideLabels=new Map();
    for(const [value,x,y] of [['Ø 108',-20,65],['45°',34,-21],['R 36',48,-66]]){
      const label=dimensions.appendChild(svgNode('svg'));
      label.setAttribute('x',x);label.setAttribute('y',y);
      writeMeasure(label,value);
      guideLabels.set(guides.querySelector('[data-measure="'+value+'"]'),label);
    }
    group.insertBefore(dimensions,guides.nextSibling);
    for(const shape of [...guides.children,...petals]){
      shape.setAttribute('pathLength','1');
      shape.style.strokeDasharray='1';
    }
    const clamp=value=>Math.max(0,Math.min(1,value));
    const unfold=now=>{
      const elapsed=now-started;
      guides.style.opacity=.9;
      Array.from(guides.children).forEach((shape,i)=>{
        const draw=clamp((elapsed-i*50)/580);
        const erase=clamp((elapsed-1650-i*30)/500);
        shape.style.strokeDashoffset=1-draw-erase;
        const label=guideLabels.get(shape);
        if(label)label.style.clipPath=`inset(0 ${100*(1-draw)}% 0 ${100*erase}%)`;
      });
      petals.forEach((petal,i)=>{
        petal.style.strokeDashoffset=1-clamp((elapsed-480-i*90)/540);
      });
      const fill=clamp((elapsed-1290)/300);
      fillPetals(fill*fill*(3-2*fill));
      const progress=clamp(elapsed/2500);
      placePetals(1);
      if(progress<1) requestAnimationFrame(unfold);
      else setTimeout(retract,250);
    };
    requestAnimationFrame(unfold);
  }

  // Keep the project end date visible while its digits reel during scrolling.
  const year = document.querySelector('.date-marker span');
  year.textContent = '';
  const digits = [...'1226'].map((value,index) => {
    const slot = document.createElement('span');
    slot.className = 'year-digit';
    const strip = document.createElement('span');
    strip.className = 'year-strip';
    const cells = Array.from({length:3}, () => {
      const cell = document.createElement('span');
      strip.appendChild(cell);
      return cell;
    });
    slot.appendChild(strip);
    year.appendChild(slot);
    return {slot, strip, cells, value:Number(value), position:Number(value), finishDelay:0};
  });
  year.setAttribute('aria-label', '12 / 26');
  digits.forEach(digit => digit.slot.setAttribute('aria-hidden', 'true'));
  const reelDuration=380;
  let copyEndTime=0;
  let yearRaf=0,yearFinish=0,yearDuration=reelDuration;
  const renderYear=()=>digits.forEach(digit=>{
    const base=Math.floor(digit.position);
    digit.cells.forEach((cell,index)=>{cell.textContent=((base+index-1)%10+10)%10;});
    digit.strip.style.transform=`translateY(${-100/3*(1+digit.position-base)}%)`;
  });
  const tickYear=now=>{
    const progress=Math.min(1,(now-yearFinish)/yearDuration);
    digits.forEach(digit=>{digit.position=digit.start+(digit.target-digit.start)*(1-Math.pow(1-progress,3));});
    renderYear();
    if(progress<1) yearRaf=requestAnimationFrame(tickYear);
    else {digits.forEach(digit=>{digit.position=digit.value;});renderYear();yearRaf=0;}
  };
  const spinYear=direction=>{
    cancelAnimationFrame(yearRaf);
    yearFinish=performance.now();
    yearDuration=Math.max(1,copyEndTime-yearFinish);
    digits.forEach(digit=>{
      digit.start=digit.position;
      digit.target=direction>0?Math.ceil((digit.position+2-digit.value)/10)*10+digit.value:Math.floor((digit.position-2-digit.value)/10)*10+digit.value;
    });
    yearRaf=requestAnimationFrame(tickYear);
  };
  renderYear();
  let displayedDate = '',displayedDateFrame=null;
  const makeHorizontalReel=(label,from,to,direction,duration=reelDuration)=>{
    const box=label.getBoundingClientRect();
    let textBox=box;
    if(label.firstChild?.nodeType===Node.TEXT_NODE){
      const range=document.createRange();range.selectNodeContents(label.firstChild);
      const measured=range.getBoundingClientRect();if(measured.width) textBox=measured;
    }
    const width=textBox.width;
    const overlay=document.createElement('span');overlay.className='horizontal-reel';overlay.setAttribute('aria-hidden','true');
    overlay.style.left=(textBox.left-box.left)+'px';overlay.style.right='auto';overlay.style.width=width+'px';
    const strip=document.createElement('span');strip.className='horizontal-reel-strip';
    const scramble=()=>[...to].map(c=>{const chars=/\d/.test(c)?'0123456789':/[a-z]/i.test(c)?'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz':null;return chars?chars[Math.floor(Math.random()*chars.length)]:c;}).join('');
    const values=[from||to,scramble(),scramble(),to];if(direction<0) values.reverse();
    values.forEach(value=>{const cell=document.createElement('span');cell.textContent=value;cell.style.width=width+'px';
      if(label.classList.contains('date-line-reel')){cell.textContent='';cell.style.display='flex';[...value].forEach(char=>{const digit=document.createElement('span');digit.textContent=char;digit.style.cssText='width:50%;text-align:center';cell.appendChild(digit);});}
      strip.appendChild(cell);});
    overlay.appendChild(strip);label.appendChild(overlay);
    const distance=width*3;
    const animation=strip.animate(direction>0?[{transform:'translateX(0)'},{transform:`translateX(${-distance}px)`}]:[{transform:`translateX(${-distance}px)`},{transform:'translateX(0)'}],{duration,easing:'cubic-bezier(.33,1,.68,1)',fill:'both'});
    return {animation,overlay};
  };
  let dateLineAnimations=[],dateLineOverlays=[],dateLineRevision=0;
  const clearDateLines=()=>{
    dateLineRevision++;dateLineAnimations.forEach(a=>a.cancel());dateLineAnimations=[];
    dateLineOverlays.forEach(el=>el.remove());dateLineOverlays=[];year.style.opacity='';
  };
  const syncDate = (frame, direction, animate) => {
    const match = (frame.dataset.date || '').match(/(\d{2})\/(\d{4})$/);
    const date = frame.dataset.displayDate || (match ? match[1]+match[2].slice(-2) : '');
    year.style.visibility = date ? 'visible' : 'hidden';
    if (date === displayedDate && frame===displayedDateFrame) return;
    const previousDate=displayedDate;
    clearDateLines();
    displayedDate = date;displayedDateFrame=frame;
    if(!date){cancelAnimationFrame(yearRaf);yearRaf=0;return;}
    year.setAttribute('aria-label', date);
    digits.forEach((digit,index) => { digit.value = Number(date[index]); });
    if(animate&&shell.dataset.layout==='horizontal'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      cancelAnimationFrame(yearRaf);yearRaf=0;digits.forEach(d=>d.position=d.value);renderYear();
      const parent=year.parentElement,origin=parent.getBoundingClientRect(),style=getComputedStyle(year),revision=dateLineRevision;
      for(let row=0;row<2;row++){
        const first=digits[row*2].slot.getBoundingClientRect(),last=digits[row*2+1].slot.getBoundingClientRect();
        const line=document.createElement('span');line.className='date-line-reel';
        line.style.cssText=`position:absolute;left:${first.left-origin.left}px;top:${first.top-origin.top}px;width:${last.right-first.left}px;height:${first.height}px;font:${style.font};line-height:${first.height}px;letter-spacing:${style.letterSpacing};color:var(--ink)`;
        parent.appendChild(line);
        const result=makeHorizontalReel(line,previousDate.slice(row*2,row*2+2),date.slice(row*2,row*2+2),direction,Math.max(1,copyEndTime-performance.now()));
        dateLineAnimations.push(result.animation);dateLineOverlays.push(line);
      }
      year.style.opacity='0';
      Promise.all(dateLineAnimations.map(a=>a.finished)).then(()=>{if(revision===dateLineRevision) clearDateLines();},()=>{});
    }else if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      spinYear(direction);
    } else {
      cancelAnimationFrame(yearRaf); yearRaf = 0; yearFinish = 0;
      digits.forEach(digit => { digit.position = digit.value; });
      renderYear();
    }
  };

  const fixedCopy = document.querySelector('.frame-copy').cloneNode(true);
  fixedCopy.classList.add('fixed-copy');
  fixedCopy.setAttribute('aria-live', 'polite');
  roll.appendChild(fixedCopy);
  let copyKey = '', copyRevision = 0;
  const copyAnimations = [];
  const showCopy = (frame, direction = 1, animate = true) => {
    const key = [frame.dataset.title, frame.dataset.subtitle, frame.dataset.category].join('\n');
    if (key === copyKey) return;
    const previous = [...fixedCopy.children].map(label => label.dataset.text || label.textContent || '');
    fixedCopy.classList.toggle('is-work',frame.closest('.film-track').dataset.roll==='work');
    copyKey = key;
    const revision = ++copyRevision;
    const copyStarted=performance.now();
    copyEndTime=copyStarted+reelDuration;
    copyAnimations.splice(0).forEach(animation => animation.cancel());
    [...fixedCopy.children].forEach((label, line) => {
      const text = [frame.dataset.title, frame.dataset.subtitle, frame.dataset.category][line];
      label.textContent = text;
      label.classList.remove('is-reeling');
      label.dataset.text = text;
      if (!label.getClientRects().length || !animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if(shell.dataset.layout==='horizontal'){
        const result=makeHorizontalReel(label,previous[line],text,direction);
        copyAnimations.push(result.animation);label.classList.add('is-reeling');return;
      }
      const node = label.firstChild;
      if (!node) return;
      const box = label.getBoundingClientRect();
      const overlay = document.createElement('span');
      overlay.className = 'copy-reels';
      overlay.setAttribute('aria-hidden', 'true');
      let offset = 0;
      [...text].forEach((char, index) => {
        const range = document.createRange();
        range.setStart(node, offset); offset += char.length; range.setEnd(node, offset);
        if (!char.trim()) return;
        const rect = range.getBoundingClientRect();
        const height = rect.height + 4;
        const slot = document.createElement('span');
        slot.className = 'copy-reel-slot';
        slot.style.cssText = `left:${rect.left-box.left}px;top:${rect.top-box.top-2}px;width:${rect.width+1}px;height:${height}px`;
        const strip = document.createElement('span');
        const alphabet = /[A-Z]/.test(char) ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : /[a-z]/.test(char) ? 'abcdefghijklmnopqrstuvwxyz' : '0123456789';
        const origin = Math.max(0, alphabet.indexOf(char));
        const from = previous[line][index] || char;
        const letters=[from, ...[3,2,1].map(n => alphabet[(origin-direction*n+alphabet.length)%alphabet.length]), char];
        if(direction<0) letters.reverse();
        letters.forEach(letter => {
          const cell = document.createElement('span');
          cell.textContent = letter;
          cell.style.cssText = `display:block;height:${height}px;line-height:${height}px`;
          strip.appendChild(cell);
        });
        slot.appendChild(strip); overlay.appendChild(slot);
        const distance = height*4;
        copyEndTime=Math.max(copyEndTime,copyStarted+reelDuration+Math.min(index*4,72));
        const animation = strip.animate(
          direction > 0 ? [{transform:`translateY(0)`},{transform:`translateY(${-distance}px)`}] : [{transform:`translateY(${-distance}px)`},{transform:'translateY(0)'}],
          {duration:reelDuration, delay:Math.min(index*4,72), easing:'cubic-bezier(.33,1,.68,1)', fill:'both'}
        );
        copyAnimations.push(animation);
      });
      label.appendChild(overlay);
      label.classList.add('is-reeling');
    });
    Promise.all(copyAnimations.map(animation => animation.finished)).then(() => {
      if (revision !== copyRevision) return;
      [...fixedCopy.children].forEach(label => { label.textContent = label.dataset.text; label.classList.remove('is-reeling'); });
      copyAnimations.length = 0;
    }, () => {});
  };
  const syncCopy = (track, direction = 1, animate = true) => {
    if (!track.getClientRects().length) return;
    const horizontal=track.dataset.layout==='horizontal';
    const bounds=track.getBoundingClientRect();
    const center=horizontal?bounds.left+bounds.width/2:bounds.top+bounds.height/2;
    let nearest, distance = Infinity;
    for (const frame of track.children) {
      if(!frame.getClientRects().length) continue;
      const rect = frame.getBoundingClientRect();
      const delta = Math.abs((horizontal?(rect.left+rect.right)/2:(rect.top+rect.bottom)/2)-center);
      if (delta < distance) { nearest = frame; distance = delta; }
    }
    if (nearest) {
      const empty=nearest.classList.contains('film-spacer')||nearest.classList.contains('welcome-frame');
      year.parentElement.style.visibility=nearest.classList.contains('film-spacer')?'hidden':'';
      fixedCopy.classList.toggle('is-empty',empty);
      fixedCopy.setAttribute('aria-hidden',String(empty));
      if (!empty) showCopy(nearest, direction, animate);
      syncDate(nearest, direction, animate);
    }
  };

  const detail = document.createElement('section');
  detail.className = 'project-detail';
  detail.hidden = true;
  detail.setAttribute('aria-hidden','true');
  detail.innerHTML = `<div class="detail-inner"><div class="detail-header"><div class="detail-switcher"><button class="detail-tab is-active" data-view="gallery">SHOW</button><button class="detail-tab" data-view="case">STORY</button></div><h1 class="detail-title"></h1></div><div class="detail-hero"><div class="detail-placeholder"></div></div><div class="detail-content"><div class="detail-meta detail-meta-left"><p class="detail-date"></p><p class="detail-role"></p></div><div class="detail-meta detail-meta-right"><p class="detail-category"></p><p class="detail-team"></p></div><div class="detail-description">Project details and selected work will be added here.</div></div></div>`;
  document.body.appendChild(detail);
  const detailTitle=detail.querySelector('.detail-title');
  const detailPlaceholder=detail.querySelector('.detail-placeholder');
  const detailDate=detail.querySelector('.detail-date');
  const detailRole=detail.querySelector('.detail-role');
  const detailTeam=detail.querySelector('.detail-team');
  const detailDescription=detail.querySelector('.detail-description');
  const gallerySizes={"images/optimized/wavely-gallery-6-ef0cd13433.webp":[2292,1058],"images/optimized/wavely-gallery-7-a3f1dcf187.webp":[2292,1058],"images/optimized/wavely-gallery-8-454044c809.webp":[2292,1058],"images/optimized/wavely-gallery-9-e40876b3ef.webp":[2292,1058],"images/optimized/wavely-gallery-10-189924ad3c.webp":[2292,1058],"images/optimized/wavely-gallery-11-87bcc50825.webp":[2292,1058],"images/optimized/wavely-gallery-12-39a8a015c2.webp":[2292,1058],"images/optimized/huawei-1-ee692a24a95c.webp":[2560,1440],"images/optimized/huawei-3-c47f46fe.webp":[2560,1707],"images/optimized/huawei-2-0b59ae6a.webp":[2560,1707],"images/optimized/huawei-1-702fc079.webp":[2560,1440],"images/optimized/1-8888da7b.webp":[2560,1676],"images/optimized/2-53be0f70.webp":[2560,1676],"images/optimized/3-cd65d5a9.webp":[1683,1102],"images/optimized/4-a28514e8.webp":[1122,735],"images/optimized/5-57f8a80e.webp":[1134,1134],"images/optimized/6-9b15d6e2.webp":[1134,1134],"images/optimized/7-44a17a77.webp":[1134,1134],"images/optimized/8-ffb2c9fd.webp":[1134,1134],"images/optimized/9-9bef5e60.webp":[2276,930],"images/optimized/10-fb227f86.webp":[2292,930],"images/optimized/11-284b76e0.webp":[2276,1204],"images/optimized/12-36ba4c40.webp":[1134,742],"images/optimized/13-4cee4e52.webp":[1134,742],"images/optimized/1-cb83deb5898a-7db97b1d.webp":[2292,1080],"images/optimized/2-e08b04d0edf4-436e8321.webp":[2292,1058],"images/optimized/3-863ceea04a3e-9a62a7f4.webp":[2292,1058],"images/optimized/4-cffdaad114d5-fa7a4627.webp":[2292,1058],"images/optimized/5-fafb5d637c64-3ace8967.webp":[2292,2134],"images/optimized/6-325625068636-824eb188.webp":[2292,1058],"images/optimized/7-07c68c5369f1-bf187fb0.webp":[2292,1058],"images/optimized/8-8840dcf3baaa-91f4c6ee.webp":[2292,1058],"images/optimized/9-6000761a59fb-54624836.webp":[2292,1058],"images/optimized/10-99b78f7c242d-09ca35e9.webp":[2292,1058],"images/optimized/11-786690442e85-37ba5472.webp":[2292,1058],"images/optimized/12-2fb4758dbc36-3acbd3a8.webp":[2292,1058],"images/optimized/cover-abf13911.webp":[1080,1080],"images/optimized/mmstudio1-00a0153b.webp":[1080,1080],"images/optimized/mmstudio2-f0ac68a7.webp":[1080,1080],"images/optimized/mmstudio3-f9ec8921.webp":[1080,1080],"images/optimized/cover-18062e64.webp":[2560,1440],"images/optimized/1-307f8b97.webp":[2560,1440],"images/optimized/ooh1-dd956628.webp":[2560,1440],"images/optimized/ooh2-83482581.webp":[2560,1440],"images/optimized/ooh3-1cf4a7c6.webp":[2560,1440],"images/optimized/ooh5-dc9a8a60.webp":[2560,1440],"images/optimized/ooh4-6305825c.webp":[2560,1440],"images/optimized/game1-8a7c5fe2.webp":[2560,1440],"images/optimized/game2-77a7e0b8.webp":[2560,1440],"images/optimized/game3-0088352b.webp":[2560,1440],"images/optimized/game4-dc47fadd.webp":[2560,1440],"images/optimized/google1-a82d5950.webp":[2400,2400],"images/optimized/google2-4b346018.webp":[2160,2160],"images/optimized/google3-7da33fe3.webp":[2160,2160],"images/optimized/1-1e76ff02.webp":[2560,1440],"huawei/problem.png":[4000,3403],"huawei/solution1.png":[2880,1920],"images/optimized/solution2-69a129b1.webp":[2560,1707],"images/optimized/solution3-83be4e75.webp":[2560,1707],"images/optimized/motion1-d3b09ba9.webp":[1600,1164],"huawei/motion2.gif":[2090,1520],"huawei/motion3.gif":[2090,1520],"images/optimized/motion4-7e6359f6.webp":[1600,1164],"huawei/element.png":[2844,320],"huawei/element2.png":[1372,256],"huawei/element3.png":[1372,256],"huawei/element4.png":[1372,880],"huawei/element5.png":[1372,880],"huawei/element6.png":[2844,964],"huawei/bg.png":[3080,1468],"images/huawei1.gif":[2090,1520],"images/huawei3.gif":[2090,1520],"images/optimized/1-519872b7.webp":[1920,2560],"letters/cover.jpeg":[4014,5352],"images/optimized/2-54a6f915.webp":[1920,2560],"images/optimized/3-ff85a557.webp":[1920,2560],"images/optimized/live1-bb704f02.webp":[1920,2560],"images/optimized/live2-7059fbef.webp":[1920,2560],"images/optimized/live3-463aa0d7.webp":[1920,2560],"letters/setup.png":[1534,1026],"letters/cover_bg.png":[6160,3566],"images/web/letters1-8d3c7d511c.webp":[4014,5352],"images/web/letters2-89c63a2266.webp":[4160,5546],"images/web/letters3-b51495a9da.webp":[4148,5531],"images/optimized/wavely-gallery-6-00f4accff8.webp":[2292,1058],"images/optimized/wavely-gallery-7-26435a4971.webp":[2292,1058],"images/optimized/wavely-gallery-8-9c3574c9b2.webp":[2292,1058],"images/optimized/wavely-gallery-9-806859e2b2.webp":[2292,1058],"images/optimized/wavely-gallery-10-5e76a3da29.webp":[2292,1058],"images/optimized/wavely-gallery-11-8b54c5032f.webp":[2292,1058],"images/optimized/mmstudio-gallery-1-22bf2879cb.webp":[2160,2160],"images/optimized/mmstudio-gallery-2-a1edb73bd4.webp":[2160,2160],"images/optimized/mmstudio-gallery-3-d3c86cb18f.webp":[2160,2160],"images/optimized/mmstudio-gallery-4-07e3424c25.webp":[2160,2160],"images/optimized/nomi-gallery-1-13b2b3b5c1.webp":[1920,1280]};
  const detailGallery=document.createElement('div');
  detailGallery.className='detail-gallery';
  detail.querySelector('.detail-inner').appendChild(detailGallery);
  let currentProject=null;
  const nextFooter=document.createElement('footer');
  nextFooter.className='detail-next';
  nextFooter.innerHTML='<span class="next-line" aria-hidden="true"></span><button type="button">NEXT</button>';
  detail.appendChild(nextFooter);
  const productCredit=document.createElement('section');
  productCredit.className='product-credit';
  productCredit.hidden=true;
  productCredit.innerHTML=`<h2>TEAM</h2>
    <p><strong>Product (Design + Eng)</strong><br>Tollison Mao, Joanna Cai, Moira Huang, Catherine Xia, Dora Zhang, Ruochen, DiDi</p>
    <p><strong>Design System</strong><br>Tollison Mao, Moira Huang</p>`;
  const storyIntro=document.createElement('section');
  storyIntro.className='minimax-intro';
  storyIntro.hidden=true;
  storyIntro.innerHTML=`<h2>INTRO｜<span lang="zh">当 <span lang="en">AI</span> 做得更多，创作者还需要控制什么？</span><br>As AI Does More, What Should Creators Still Control?</h2>
    <div class="intro-reading"><div class="intro-prose">
    <p>Early on, we built tools for the things the model couldn’t quite get right. If a character’s pose was off, you could adjust it in the director’s workspace. If part of a generated video didn’t work, you could change it in the editor.</p>
    <p>As the model and the agent improved, a reference image and a clear description were often enough. Things that used to mean opening a tool and tweaking its settings could happen in a conversation.</p>
    <p>For a while, that was hard to take. I’d put real care into an interface, only to find a few weeks later that we could simplify it or even remove it. I turned my attention to the agent’s workflow, looking for better ways to organize the creative process. I thought that work might last a little longer.</p>
    <p>Soon the model was doing more of the planning, too. It could find its own way through tasks we’d once had to lay out step by step. With both the tools and the workflows changing, I started asking myself what I wanted to preserve in the first place.</p>
    <p>For a creator, getting a result is rarely the end of the job. A character might not fit the brief. A camera angle might stray from the storyboard. Or there might be nothing obviously wrong with a shot, and it still isn’t the shot they had in mind. They need a way to point to what feels off and have that feedback shape the next take.</p>
    <p>What I’ve come to care about most is whether creators can choose when to step in. They should be able to hand work over to the agent with confidence and still take control wherever they have something specific in mind. How much interface or hands-on work that takes can change as the models get better.</p></div></div>`;
  const reading=storyIntro.querySelector('.intro-reading');
  const prose=storyIntro.querySelector('.intro-prose');
  detailGallery.after(storyIntro,productCredit);
  nextFooter.querySelector('button').addEventListener('click',event=>{
    event.stopPropagation();
    const projects=[...document.querySelectorAll('.film-track[data-roll="work"] .film-frame:not([data-detail-disabled])')].sort((a,b)=>Number(a.dataset.rollOrder)-Number(b.dataset.rollOrder));
    const next=projects[(projects.indexOf(currentProject)+1)%projects.length];
    if(next) openProject(next,true);
  });
  const revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  },{root:detail,threshold:0,rootMargin:'0px 0px -24px 0px'});
  const prepareReveals=()=>{
    revealObserver.disconnect();
    [detailDescription,...detailGallery.children,nextFooter].forEach(element=>{
      element.classList.add('detail-reveal');
      element.classList.remove('is-revealed');
      revealObserver.observe(element);
    });
  };
  const passwordGate=document.createElement('form');
  passwordGate.className='case-password';
  passwordGate.hidden=true;
  passwordGate.innerHTML=`<div class="password-panel"><div id="password-label">Password</div><div class="password-entry" role="group" aria-labelledby="password-label">${Array.from({length:4},(_,i)=>`<input type="password" inputmode="numeric" pattern="[0-9]" maxlength="1" autocomplete="off" required aria-label="Password digit ${i+1}" aria-describedby="password-error">`).join('')}</div><button type="submit">Enter</button><p id="password-error" role="status"></p></div>`;
  productCredit.before(passwordGate);
  const gateObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)passwordGate.classList.remove('boxes-visible');
      else if(entry.intersectionRatio>=.75)passwordGate.classList.add('boxes-visible');
    }
  },{root:detail,rootMargin:"-12% 0px",threshold:[0,.75]});
  const storyGuides=document.createElement('div');
  storyGuides.className='story-guides';storyGuides.setAttribute('aria-hidden','true');
  passwordGate.querySelector('.password-entry').prepend(storyGuides);
  const passwordInputs=[...passwordGate.querySelectorAll('input')];
  const passwordError=passwordGate.querySelector('[role="status"]');
  let storyGuideTimer;
  const setPasswordGate=locked=>{
    clearTimeout(storyGuideTimer);
    storyGuides.hidden=!locked;
    if(locked)storyGuideTimer=setTimeout(()=>{storyGuides.hidden=true;},1600);
    detail.classList.toggle('is-locked',locked);
    passwordGate.hidden=!locked;
    if(locked){
      const boxes=passwordInputs.map(input=>input.getBoundingClientRect());
      storyGuides.replaceChildren();
      for(const axis of ['x','y']){
        const positions=new Set(boxes.flatMap(box=>axis==='x'?[box.left,box.right-1]:[box.top,box.bottom-1]));
        for(const position of positions){
          const line=document.createElement('i');
          line.dataset.axis=axis;
          line.style[axis==='x'?'left':'top']=position+'px';
          storyGuides.append(line);
        }
      }
    }
    passwordError.textContent='';
    passwordInputs.forEach(input=>{input.removeAttribute('aria-invalid');input.value='';});
    if(locked) passwordInputs[0].focus({preventScroll:true});
    if(detailOpen)requestAnimationFrame(syncDetailCorners);
  };
  passwordInputs.forEach((input,index)=>{
    input.addEventListener('input',()=>{
      input.value=input.value.replace(/[^0-9]/g,'').slice(-1);
      passwordError.textContent='';
      passwordInputs.forEach(field=>field.removeAttribute('aria-invalid'));
      if(input.value && index<3){passwordInputs[index+1].focus();passwordInputs[index+1].select();}
    });
    input.addEventListener('keydown',event=>{
      if(event.key==='Backspace' && !input.value && index>0){passwordInputs[index-1].focus();passwordInputs[index-1].select();}
      if(event.key==='ArrowLeft' && index>0){event.preventDefault();passwordInputs[index-1].focus();passwordInputs[index-1].select();}
      if(event.key==='ArrowRight' && index<3){event.preventDefault();passwordInputs[index+1].focus();passwordInputs[index+1].select();}
    });
    input.addEventListener('paste',event=>{
      event.preventDefault();
      const digits=event.clipboardData.getData('text').replace(/[^0-9]/g,'').slice(0,4-index);
      [...digits].forEach((digit,offset)=>{passwordInputs[index+offset].value=digit;});
      passwordInputs[Math.min(3,index+digits.length)].focus();
    });
  });
  passwordGate.addEventListener('submit',event=>{
    event.preventDefault();
    if(passwordInputs.map(input=>input.value).join('')==='1118'){
      setPasswordGate(false);
      reading.classList.remove('needs-password');
      prose.inert=false;
    }
    else {
      passwordError.textContent='Incorrect password';
      passwordInputs.forEach(input=>{input.setAttribute('aria-invalid','true');input.value='';});
      passwordInputs[0].focus();
    }
  });
  document.querySelectorAll('[data-cover]').forEach(frame=>{
    const hover=frame.querySelector('.image-hover');
    if(hover&&!frame.hasAttribute('data-detail-disabled')){
      const idle=frame.querySelector('.image-unhover');
      if(idle&&idle.src===hover.src)idle.src=frame.dataset.cover;
      hover.src=frame.dataset.cover;
    }
  });
  let detailOpen=false, detailTransitionImage=null, detailTransitionTimer=0;
  const syncDetailCorners=()=>{
    if(!detailOpen) return;
    const atBottom=detail.scrollHeight>detail.clientHeight+1&&detail.scrollHeight-detail.clientHeight-detail.scrollTop<=60;
    detail.classList.toggle('at-bottom',atBottom);
    cornerLinks.classList.toggle('is-at-bottom',atBottom);
    cornerLinks.inert=!atBottom;
    if(!atBottom){showSocial(false);hideWelcomePreview();}
  };
  detail.addEventListener('scroll',syncDetailCorners,{passive:true});
  detail.addEventListener('load',syncDetailCorners,true);
  window.addEventListener('resize',syncDetailCorners);

  const clearDetailTransition=()=>{
    clearTimeout(detailTransitionTimer);
    if(detailTransitionImage){ detailTransitionImage.remove(); detailTransitionImage=null; }
    detail.classList.remove('is-opening');
  };
  const setProjectURL=slug=>{
    const url=new URL(location.href);
    url.searchParams.delete('page');
    if(slug) url.searchParams.set('project',slug);else url.searchParams.delete('project');
    if(url.href!==location.href) history.pushState(null,'',url);
  };
  const closeProject=(updateURL=true)=>{
    if(updateURL) setProjectURL(null);
    document.title='moira huang.';
    clearDetailTransition();
    detail.querySelectorAll('video').forEach(video=>video.pause());
    detail.querySelector('.detail-registration')?.remove();
    delete detail.dataset.stage;
    rail.classList.remove('has-detail');
    roll.appendChild(cornerLinks);cornerLinks.classList.remove('detail-corners','is-at-bottom');cornerLinks.inert=false;
    collapseNav();
    detail.classList.remove('is-open'); detail.setAttribute('aria-hidden','true'); detailOpen=false;
    detailTransitionTimer=setTimeout(()=>{detail.hidden=true},420);
  };
  detail.addEventListener('click',event=>{
    if(event.target.closest('.detail-next')) return;
    const bounds=detail.querySelector('.detail-inner').getBoundingClientRect();
    const contentTop=Math.min(bounds.top,detail.querySelector('.detail-header').getBoundingClientRect().top);
    if(detailOpen && (event.clientX<bounds.left || event.clientX>bounds.right || event.clientY<contentTop)) closeProject();
  });
  const openProject=(frame,fromNext=false,updateURL=true)=>{
    if(frame.hasAttribute('data-detail-disabled')) return;
    currentProject=frame;
    if(updateURL) setProjectURL(frame.dataset.projectSlug);
    document.title='moira huang.';
    const image=frame.querySelector('.image-hover')||frame.querySelector('.image-unhover');
    const from=image.getBoundingClientRect();
    if(!from.width||!from.height)fromNext=true;
    clearDetailTransition();
    setPasswordGate(false);
    detail.hidden=false; detailOpen=true; detail.scrollTop=0;
    document.body.appendChild(cornerLinks);cornerLinks.classList.add('detail-corners');cornerLinks.classList.remove('is-at-bottom');cornerLinks.inert=true;
    requestAnimationFrame(syncDetailCorners);
    rail.classList.add('has-detail');collapseNav();
    detailTitle.textContent=frame.dataset.title.replace(/\n/g,' ');
    detail.querySelector('.detail-switcher').hidden=frame.dataset.caseStudy!=='true';
    detailPlaceholder.style.backgroundImage=`url("${frame.dataset.cover || image.getAttribute('src')}")`;
    detailGallery.replaceChildren();
    const thirdImages=new Set((frame.dataset.galleryThirds || "").split(",").map(Number));
    detailGallery.classList.toggle("has-thirds",thirdImages.size>1);
    const pairedImages=new Set((frame.dataset.galleryPairs || "").split(",").map(Number));
    (frame.dataset.gallery || '').split(',').filter(Boolean).forEach((src,index)=>{
      const isVideo=/\.(mp4|webm|mov)(?:\?|$)/i.test(src);
      const picture=document.createElement(isVideo?'video':'img'); picture.src=src;
      const label=`${detailTitle.textContent} — ${index+1}`;
      if(isVideo){
        const cleanVideo=frame.dataset.cleanVideo==='true';
        picture.controls=!cleanVideo;picture.playsInline=true;picture.preload='metadata';picture.setAttribute('aria-label',label);
      }
      else {picture.alt=label;picture.loading='lazy';}
      if(gallerySizes[src]) [picture.width,picture.height]=gallerySizes[src];
      if(pairedImages.has(index+1)) picture.classList.add("gallery-half");
      if(thirdImages.has(index+1)) picture.classList.add("gallery-third");
      if(isVideo && frame.dataset.cleanVideo==='true'){
        const player=document.createElement('div');player.className='clean-player';
        const controls=document.createElement('div');controls.className='clean-controls';
        const toggle=document.createElement('button');toggle.type='button';toggle.textContent='Play';toggle.setAttribute('aria-label','Play video');
        const seek=document.createElement('input');seek.type='range';seek.min='0';seek.max='100';seek.step='.1';seek.value='0';seek.disabled=true;seek.setAttribute('aria-label','Video progress');
        toggle.addEventListener('click',()=>{if(picture.paused) picture.play().catch(()=>{});else picture.pause();});
        const sync=()=>{toggle.textContent=picture.paused?'Play':'Pause';toggle.setAttribute('aria-label',picture.paused?'Play video':'Pause video');};
        picture.addEventListener('play',sync);picture.addEventListener('pause',sync);picture.addEventListener('ended',sync);
        picture.addEventListener('loadedmetadata',()=>{seek.disabled=!Number.isFinite(picture.duration);});
        picture.addEventListener('timeupdate',()=>{if(picture.duration) seek.value=String(picture.currentTime/picture.duration*100);});
        seek.addEventListener('input',()=>{if(Number.isFinite(picture.duration)) picture.currentTime=Number(seek.value)/100*picture.duration;});
        controls.append(toggle,seek);player.append(picture,controls);detailGallery.appendChild(player);
      }else if(!isVideo&&frame.dataset.galleryLink){
        const link=document.createElement('a');link.className='detail-gallery-link';link.href=frame.dataset.galleryLink;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','More about '+detailTitle.textContent+' — opens in a new tab');link.appendChild(picture);detailGallery.appendChild(link);
      }else detailGallery.appendChild(picture);
    });
    detail.querySelectorAll('.detail-tab').forEach(tab=>tab.classList.toggle('is-active',tab.dataset.view==='gallery'));
    const isMiniMax=frame.dataset.projectSlug==='minimax-design';
    productCredit.hidden=!isMiniMax;
    storyIntro.hidden=!isMiniMax;
    if(isMiniMax)reading.append(passwordGate);
    else productCredit.before(passwordGate);
    reading.classList.toggle('needs-password',isMiniMax);
    prose.inert=isMiniMax;
    gateObserver.disconnect();
    passwordGate.classList.toggle('inline-password',isMiniMax);
    passwordGate.classList.remove('boxes-visible');
    passwordGate.hidden=!isMiniMax;
    if(isMiniMax)gateObserver.observe(passwordGate.querySelector('.password-entry'));
    detailDescription.textContent=isMiniMax?`MiniMax Design is a creative tool that brings AI agents and a visual canvas together.

I helped shape how the product would work from the start. I later led the design of the canvas plugins and how they work with the agent. The interface changed a lot over those first few months. Some features were essential when we built them. As the model got better at handling those tasks on its own, we could simplify the interface. We’d planned to build out other features, too, but once we had a clearer sense of who we were building for, we decided to hold off.

This is the story of those changes and a question I kept coming back to along the way:
as AI takes on more of the work, what do creators still need control over?`:frame.dataset.subtitle ? `"${frame.dataset.subtitle}"` : '';
    if(isMiniMax){
      const heading=document.createElement('h2');
      heading.className='gallery-heading';
      heading.innerHTML='GALLERY｜<span lang="zh">不断变化的创作空间</span><br>The Evolving Creative Workspace';
      const body=document.createElement('div');
      body.className='intro-prose';
      for(const paragraph of detailDescription.textContent.split('\n\n')){
        const line=document.createElement('p');
        paragraph.split('\n').forEach((text,index)=>{
          if(index)line.append(document.createElement('br'));
          line.append(text);
        });
        body.append(line);
      }
      detailDescription.replaceChildren(heading,body);
    }
    detailDate.textContent=frame.dataset.date || '';
    detailRole.textContent=frame.dataset.role || '';
    detail.querySelector('.detail-category').textContent=frame.dataset.category || '';
    detailTeam.textContent=frame.dataset.team || '';
    prepareReveals();
    detail.classList.add('is-open','is-opening'); detail.setAttribute('aria-hidden','false');
    detail.querySelector('.detail-registration')?.remove();
    const hero=detail.querySelector('.detail-hero').getBoundingClientRect();
    const marks=document.createElement('div');
    const dimension=document.createElement('span');
    const rules=Array.from({length:4},()=>marks.appendChild(document.createElement('i')));
    const placeMarks=(left,top,width,height)=>{
      rules[0].style.top=top+'px';rules[1].style.top=(top+height)+'px';
      rules[2].style.left=left+'px';rules[3].style.left=(left+width)+'px';
      dimension.style.left=(left+width-6)+'px';dimension.style.top=top+'px';
      dimension.textContent=Math.round(width)+' × '+Math.round(height);
    };
    const retireMarks=async()=>{
      marks.classList.add('is-leaving');
      const finishOnScroll=()=>{
        marks.getAnimations({subtree:true}).forEach(animation=>animation.finish());
      };
      detail.addEventListener('scroll',finishOnScroll,{once:true});
      await Promise.allSettled(marks.getAnimations({subtree:true}).map(a=>a.finished));
      detail.removeEventListener('scroll',finishOnScroll);
      if(!marks.isConnected)return;
      detail.dataset.stage='copy';
      marks.remove();
      clearTimeout(detailTransitionTimer);
      detailTransitionTimer=setTimeout(()=>delete detail.dataset.stage,320);
    };
    delete detail.dataset.stage;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      detail.dataset.stage='cover';
      marks.className='detail-registration entry-drawing';marks.setAttribute('aria-hidden','true');
      marks.append(dimension);detail.append(marks);
      if(fromNext){placeMarks(hero.left,hero.top,hero.width,hero.height);retireMarks();}
    }
    if(fromNext){detail.classList.remove('is-opening');return;}

    // Start at the thumbnail left edge and reveal toward the right while
    // moving into the detail bounds. Keep the central crop at the start.
    const target=detail.querySelector('.detail-hero').getBoundingClientRect();
    const transitionImage=document.createElement('div');
    transitionImage.className='detail-transition-image';
    transitionImage.setAttribute('aria-hidden','true');
    const artwork=document.createElement('div');
    artwork.className='detail-transition-artwork';
    artwork.style.backgroundImage=detailPlaceholder.style.backgroundImage;
    transitionImage.appendChild(artwork);
    Object.assign(transitionImage.style,{
      left:`${target.left}px`,top:`${target.top}px`,
      width:`${target.width}px`,height:`${target.height}px`
    });
    detail.appendChild(transitionImage);
    detailTransitionImage=transitionImage;
    const scale=Math.max(from.height/target.height,from.width/target.width);
    const crop=Math.max(0,(target.width-from.width/scale)/2);
    const cropY=Math.max(0,(target.height-from.height/scale)/2);
    const x=from.left-target.left-crop*scale;
    const y=from.top-target.top-cropY*scale;
    const timing={
      duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:820,
      easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'
    };
    const animation=transitionImage.animate([
      {transform:`translate(${x}px,${y}px) scale(${scale})`,clipPath:`inset(${cropY}px ${crop}px)`},
      {transform:'translate(0,0) scale(1)',clipPath:'inset(0 0px)'}
    ],timing);
    let coverFrame;
    const finishCoverOnScroll=()=>{
      if(!detail.scrollTop||detailTransitionImage!==transitionImage)return;
      cancelAnimationFrame(coverFrame);
      marks.remove();
      delete detail.dataset.stage;
      animation.cancel();
      clearDetailTransition();
    };
    detail.addEventListener('scroll',finishCoverOnScroll,{passive:true});
    animation.finished.then(
      ()=>detail.removeEventListener('scroll',finishCoverOnScroll),
      ()=>detail.removeEventListener('scroll',finishCoverOnScroll)
    );
    const followCover=()=>{
      if(!marks.isConnected)return;
      if(!detailOpen||detailTransitionImage!==transitionImage){marks.remove();return;}
      const p=animation.effect.getComputedTiming().progress??0;
      const remaining=1-p,currentScale=1+(scale-1)*remaining;
      placeMarks(target.left+(x+crop*currentScale)*remaining,target.top+(y+cropY*currentScale)*remaining,(target.width-2*crop*remaining)*currentScale,(target.height-2*cropY*remaining)*currentScale);
      if(p<1)coverFrame=requestAnimationFrame(followCover);
    };
    if(marks.isConnected){
      animation.pause();animation.currentTime=0;
      placeMarks(from.left,from.top,(target.width-2*crop)*scale,from.height);
      const cover=new Image();
      cover.src=frame.dataset.cover||image.currentSrc;
      Promise.all([...marks.getAnimations({subtree:true}).map(motion=>motion.finished),cover.decode().catch(()=>{})]).then(()=>{
        if(!detailOpen||detailTransitionImage!==transitionImage)return;
        animation.play();
        followCover();
      },()=>{});
    }
    animation.finished.then(()=>{
      cancelAnimationFrame(coverFrame);
      if(detailOpen && detailTransitionImage===transitionImage){
        if(marks.isConnected){placeMarks(target.left,target.top,target.width,target.height);retireMarks();}
        clearDetailTransition();
      }
    },()=>{});
  };
  detail.querySelectorAll('.detail-tab').forEach(tab=>tab.addEventListener('click',()=>{
    if(currentProject?.dataset.projectSlug==='minimax-design'){
      const story=tab.dataset.view==='case';

      const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
      if(story)storyIntro.scrollIntoView({block:'start',behavior});
      else detail.scrollTo({top:0,behavior});
      return;
    }
    if(tab.dataset.view==='case'&&currentProject?.dataset.caseStudyUrl){
      window.open(currentProject.dataset.caseStudyUrl,'_blank','noopener,noreferrer');
      return;
    }
    detail.querySelectorAll('.detail-tab').forEach(item=>item.classList.toggle('is-active',item===tab));
    detail.scrollTop=0;
    setPasswordGate(tab.dataset.view==='case');
  }));
  window.addEventListener('keydown',event=>{if(event.key==='Escape'&&detailOpen) closeProject()});

  const personalImage=document.querySelector('.personal-image');
  const personalStage=document.createElement('div');personalStage.className='personal-stage';
  personalImage.replaceWith(personalStage);
  let personalHorizontal=false;
  const personalAxis=()=>personalHorizontal?'scrollLeft':'scrollTop';
  const personalWindow=document.createElement('div');personalWindow.className='personal-window';
  personalWindow.tabIndex=0;personalWindow.setAttribute('role','region');personalWindow.setAttribute('aria-label','Personal photos — scroll to browse');
  const photos=['images/web/1-dd6e3f2a93.webp','images/web/2-efc2f15829.webp','images/web/3-bfde23db67.webp','images/web/4-8346d46492.webp','images/web/5-9293756451.webp','images/web/6-34cc87583b.webp'];
  const filmPhotos=['images/web/1-e2fd739441.webp', 'images/web/2-2e9decbd9b.webp', 'images/web/3-2afffd34f0.webp', 'images/web/4-048d323889.webp', 'images/web/5-d6e31b9e7e.webp', 'images/web/6-d01cc1402d.webp', 'images/web/7-d5fc748b9e.webp', 'images/web/8-90a800d978.webp', 'images/web/9-3e1a9a94f2.webp', 'images/web/10-60b93667c1.webp', 'images/web/11-bd8f9de62b.webp', 'images/web/12-cb1819ac56.webp', 'images/web/13-1718b4c1ba.webp'];
  const renderPersonalPhotos=()=>{
    personalWindow.replaceChildren();
  for(let cycle=0;cycle<3;cycle++) photos.forEach((src,index)=>{
    const photo=document.createElement('img');photo.src=src;photo.alt=`Personal photo ${index+1}`;photo.draggable=false;photo.loading='lazy';photo.decoding='async';
    if(cycle!==1) photo.setAttribute('aria-hidden','true');
    personalWindow.appendChild(photo);
  });
  };
  renderPersonalPhotos();
  personalImage.src='images/web/frame-a3605ce32b.webp';personalImage.alt='Personal photo frame';
  personalStage.append(personalImage);
  const personalTrack=document.querySelector('.about-track');
  personalTrack.appendChild(personalWindow);
  const personalContent=document.querySelector('.personal-content');
  personalContent.dataset.deck='0';
  const deckStages=[personalStage];
  const deckButtons=[];
  for(let index=0;index<4;index++){
    const stage=index===0?personalStage:document.createElement('div');
    if(index){stage.className='personal-deck-stage deck-'+index;personalContent.appendChild(stage);deckStages.push(stage);}
    stage.dataset.deckIndex=index;
    if(index===1){const image=document.createElement('img');image.src='images/web/frame2-c8dd82d22b.webp?v=149';image.className='deck-frame-image';image.alt='Frame 2';stage.appendChild(image);}
    if(index===2){
      for(let card=0;card<5;card++){
        const image=document.createElement('img');image.src='images/web/frame3-e423addff3.webp';image.className='deck-frame-image frame3-card';image.alt='Frame 3 — '+(card+1);image.style.setProperty('--card',card);stage.appendChild(image);
      }
    }
    const button=document.createElement('button');button.type='button';button.className='deck-select';button.setAttribute('aria-label','Open frame '+(index+1));stage.appendChild(button);deckButtons.push(button);
  }
  const recordPlayer=document.createElement('section');recordPlayer.className='record-player';recordPlayer.inert=true;
  recordPlayer.setAttribute('aria-label','Record player');
  recordPlayer.innerHTML=`<div class="record-topline"><span>MOIRA'S ROTATION</span><span>VOL. 01</span></div>
    <div class="record-disc" role="slider" tabindex="0" aria-label="Rotate record" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0">
      <div class="record-label"><span>mmbeams</span><strong>blv</strong><small>SIDE A · 33⅓ RPM</small></div><i class="record-hole"></i>
    </div>
    <div class="record-sleeve"><div class="record-title"><strong>blv</strong><span>selected by mmbeams</span></div>
      <div class="record-controls"><span>DRAG TO SPIN</span><button type="button" class="record-play" aria-label="Play music">PLAY ↗</button></div>
    </div>`;
  deckStages[3].prepend(recordPlayer);deckButtons[3].setAttribute('aria-label','Open record player');
  const disc=recordPlayer.querySelector('.record-disc'),recordPlay=recordPlayer.querySelector('.record-play');
  let recordAngle=0,recordVelocity=0,recordPointer=null,recordLastAngle=0,recordLastTime=0,recordRaf=0,recordTickTime=0;
  const paintRecord=()=>{
    disc.style.setProperty('--record-angle',recordAngle+'deg');
    disc.setAttribute('aria-valuenow',String(Math.round((recordAngle%360+360)%360)));
  };
  const tickRecord=now=>{
    recordRaf=0;
    const dt=Math.min(32,now-(recordTickTime||now));recordTickTime=now;
    const playing=music.getAttribute('aria-pressed')==='true';
    if(recordPointer===null){
      recordAngle+=recordVelocity*dt;
      recordVelocity*=Math.pow(.94,dt/16);
      if(playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches) recordAngle+=dt*.04;
      paintRecord();
    }
    if(shell.dataset.roll==='about'&&personalContent.dataset.deck==='3'&&(playing||Math.abs(recordVelocity)>.002||recordPointer!==null)) recordRaf=requestAnimationFrame(tickRecord);
    else recordTickTime=0;
  };
  const spinRecord=()=>{if(!recordRaf) recordRaf=requestAnimationFrame(tickRecord);};
  const pointerAngle=event=>{const rect=disc.getBoundingClientRect();return Math.atan2(event.clientY-rect.top-rect.height/2,event.clientX-rect.left-rect.width/2)*180/Math.PI;};
  disc.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    event.preventDefault();recordPointer=event.pointerId;recordLastAngle=pointerAngle(event);recordLastTime=performance.now();recordVelocity=0;
    disc.setPointerCapture(event.pointerId);disc.classList.add('is-dragging');
  });
  disc.addEventListener('pointermove',event=>{
    if(event.pointerId!==recordPointer) return;
    const angle=pointerAngle(event),delta=(angle-recordLastAngle+540)%360-180,now=performance.now();
    recordVelocity=Math.max(-1.5,Math.min(1.5,delta/Math.max(8,now-recordLastTime)));
    recordAngle+=delta;recordLastAngle=angle;recordLastTime=now;paintRecord();
  });
  const releaseRecord=()=>{if(recordPointer===null) return;recordPointer=null;disc.classList.remove('is-dragging');spinRecord();};
  disc.addEventListener('pointerup',releaseRecord);disc.addEventListener('pointercancel',releaseRecord);disc.addEventListener('lostpointercapture',releaseRecord);
  disc.addEventListener('wheel',event=>{event.preventDefault();event.stopPropagation();recordAngle+=event.deltaY*.35;recordVelocity=Math.sign(event.deltaY)*.18;paintRecord();spinRecord();},{passive:false});
  disc.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();recordAngle+=event.key==='ArrowRight'?15:-15;paintRecord();}});
  recordPlay.addEventListener('click',()=>music.click());
  const syncRecordPlayback=()=>{
    const playing=music.getAttribute('aria-pressed')==='true';recordPlay.textContent=playing?'PAUSE Ⅱ':'PLAY ↗';recordPlay.setAttribute('aria-label',playing?'Pause music':'Play music');spinRecord();
  };
  new MutationObserver(syncRecordPlayback).observe(music,{attributes:true,attributeFilter:['aria-pressed']});
  new MutationObserver(()=>{if(personalContent.dataset.deck==='3') spinRecord();}).observe(personalContent,{attributes:true,attributeFilter:['data-deck']});
  const personalPhotoMeta=document.createElement('p');personalPhotoMeta.className='personal-photo-meta';personalPhotoMeta.setAttribute('aria-live','polite');
  personalStage.appendChild(personalPhotoMeta);
  const personalNote=document.createElement('p');personalNote.className='personal-photo-note';personalNote.setAttribute('aria-live','polite');personalStage.appendChild(personalNote);
  const photoNotes=['my fav one','me graduate!','i love delores park :)','hackathon is fun. sometimes','ny winter, home, and my product','i love chelsea :)'];
  const photoLabels=['SF 01/24','NY 05/26','SF 02/26','SF 02/26','NY 01/26','NY 03/26'];
  const filmLabels=['miami 03/26','miami 03/26','','hawaii 03/25','hawaii 03/35','tokyo 05/25','tokyo 05/25','fujisawa 07/24','alaska 01/23'];
  let personalStep=0,personalMetaIndex=-1,personalMetaRevision=0;
  const personalMetaAnimations=[];
  const syncPersonalMeta=()=>{
    const index=personalStep?((Math.round(personalWindow[personalAxis()]/personalStep)%photos.length)+photos.length)%photos.length:0;
    if(index===personalMetaIndex) return;
    const direction=personalMetaIndex<0?1:((index-personalMetaIndex+photos.length)%photos.length<=photos.length/2?1:-1);
    personalMetaIndex=index;
    const revision=++personalMetaRevision;
    personalMetaAnimations.splice(0).forEach(animation=>animation.cancel());
    [[personalPhotoMeta,photoLabels[index]||''],[personalNote,photoNotes[index]||'']].forEach(([label,text])=>{
    const previous=label.dataset.text||'';
    label.classList.remove('is-reeling');
    label.textContent=text;label.dataset.text=text;
    if(!text||!previous||openingActive||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if(personalHorizontal){const result=makeHorizontalReel(label,previous,text,direction);personalMetaAnimations.push(result.animation);label.classList.add('is-reeling');return;}
    const node=label.firstChild,box=label.getBoundingClientRect();
    const overlay=document.createElement('span');overlay.className='copy-reels';overlay.setAttribute('aria-hidden','true');
    let offset=0;
    [...text].forEach((char,i)=>{
      const range=document.createRange();range.setStart(node,offset);offset+=char.length;range.setEnd(node,offset);
      if(!char.trim()) return;
      const rect=range.getBoundingClientRect(),height=parseFloat(getComputedStyle(label).fontSize);
      const slot=document.createElement('span');slot.className='copy-reel-slot';
      slot.style.cssText=`left:${rect.left-box.left}px;top:${rect.top-box.top+(rect.height-height)/2}px;width:${rect.width+1}px;height:${height}px`;
      const strip=document.createElement('span');
      const alphabet=/[a-z]/.test(char)?'abcdefghijklmnopqrstuvwxyz':/[A-Z]/.test(char)?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':'0123456789';
      if(char===previous[i]||!/[A-Za-z0-9]/.test(char)){
        slot.textContent=char;slot.style.lineHeight=height+'px';overlay.appendChild(slot);return;
      }
      const origin=Math.max(0,alphabet.indexOf(char));
      const letters=[previous[i]||char,...[3,2,1].map(n=>alphabet[(origin-direction*n+alphabet.length)%alphabet.length]),char];
      if(direction<0) letters.reverse();
      letters.forEach(letter=>{const cell=document.createElement('span');cell.textContent=letter;cell.style.cssText=`display:block;height:${height}px;line-height:${height}px`;strip.appendChild(cell);});
      slot.appendChild(strip);overlay.appendChild(slot);
      const from=direction>0?0:-height*4,to=direction>0?-height*4:0;
      personalMetaAnimations.push(strip.animate([{transform:`translateY(${from}px)`},{transform:`translateY(${to}px)`}],{duration:reelDuration,delay:Math.min(i*4,72),easing:'cubic-bezier(.33,1,.68,1)',fill:'both'}));
    });
    label.appendChild(overlay);label.classList.add('is-reeling');
    });
    Promise.all(personalMetaAnimations.map(animation=>animation.finished)).then(()=>{
      if(revision!==personalMetaRevision) return;
      [personalPhotoMeta,personalNote].forEach(label=>{label.textContent=label.dataset.text;label.classList.remove('is-reeling');});personalMetaAnimations.length=0;
    },()=>{});
  };
  personalWindow.addEventListener('scroll',syncPersonalMeta,{passive:true});
  bindFilmSound(personalWindow,()=>personalWindow[personalAxis()],()=>shell.dataset.roll==='about');
  syncPersonalMeta();
  const spacePersonalStrip=()=>{
    const frame=personalStage.getBoundingClientRect();
    const inset=personalHorizontal?frame.width*374/1106:0;
    const position=personalStep?personalWindow[personalAxis()]/personalStep:0;
    [...personalWindow.children].forEach((img,index)=>{
      img.style.translate=`${-inset*Math.max(0,Math.min(1,position-index))}px 0px`;
    });
  };
  const measurePersonal=()=>{
    const frame=personalStage.getBoundingClientRect();
    if(!frame.width||!frame.height) return;
    const oldStep=personalStep;
    const photoHeight=frame.width*1072/1106;
    const openingTop=frame.top+frame.width*16/1106;
    const photoLeft=frame.left+frame.width*374/1106;
    const photoWidth=frame.width*714/1106;
    const position=oldStep?personalWindow[personalAxis()]/oldStep:photos.length;
    personalWindow.style.left=personalHorizontal?'0px':photoLeft+'px';
    personalWindow.style.top=personalHorizontal?openingTop+'px':'0px';
    personalWindow.style.width=personalHorizontal?'100%':photoWidth+'px';
    personalWindow.style.height=personalHorizontal?photoHeight+'px':'100%';
    personalWindow.style.setProperty('--personal-photo-height',photoHeight+'px');
    personalWindow.style.setProperty('--personal-photo-width',photoWidth+'px');
    personalWindow.style.paddingTop=personalHorizontal?'0px':openingTop+'px';
    personalWindow.style.paddingBottom=personalHorizontal?'0px':Math.max(0,innerHeight-openingTop-photoHeight)+'px';
    personalWindow.style.paddingLeft=personalHorizontal?photoLeft+'px':'0px';
    personalWindow.style.paddingRight=personalHorizontal?Math.max(0,innerWidth-photoLeft-photoWidth)+'px':'0px';
    personalStep=(personalHorizontal?photoWidth:photoHeight)+(parseFloat(getComputedStyle(personalWindow).getPropertyValue('--personal-row-gap'))||8);
    personalWindow[personalAxis()]=position*personalStep;
    spacePersonalStrip();syncPersonalMeta();
  };
  const resetPersonal=()=>{
    cancelAnimationFrame(personalAnimation);clearTimeout(personalTimer);personalSnapping=false;
    personalTrack.classList.remove('is-scrolling');
    measurePersonal();personalWindow[personalAxis()]=photos.length*personalStep;
    [...personalWindow.children].forEach((img,index)=>{
      img.classList.toggle('entry-current',index===photos.length);
      img.style.removeProperty('--entry-offset');
    });
    syncPersonalMeta();
  };
  let personalTimer=0,personalAnimation=0,personalSnapping=false,personalTouch=false;
  const settlePersonal=()=>{
    if(!personalStep||personalTouch||personalSnapping) return;
    normalizePersonalLoop();
    const start=personalWindow[personalAxis()],target=Math.round(start/personalStep)*personalStep;
    const started=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:200;
    personalSnapping=true;
    const tick=now=>{
      const progress=duration?Math.min(1,(now-started)/duration):1;
      personalWindow[personalAxis()]=start+(target-start)*(1-Math.pow(1-progress,3));
      if(progress<1) personalAnimation=requestAnimationFrame(tick);
      else {personalSnapping=false;personalTrack.classList.remove('is-scrolling');}
    };
    personalAnimation=requestAnimationFrame(tick);
  };
  let personalNormalizing=false;
  const normalizePersonalLoop=()=>{
    if(personalNormalizing||personalTouch||personalSnapping||!personalStep) return;
    const cycle=photos.length*personalStep,position=personalWindow[personalAxis()];
    let shift=0;
    if(position<cycle-personalStep/2) shift=cycle;
    else if(position>=2*cycle-personalStep/2) shift=-cycle;
    if(!shift) return;
    personalNormalizing=true;
    personalWindow[personalAxis()]=position+shift;
    personalNormalizing=false;
    spacePersonalStrip();
  };
  personalWindow.addEventListener('scroll',()=>{
    if(!personalStep) return;
    spacePersonalStrip();
    personalTrack.classList.add('is-scrolling');
    if(personalSnapping||personalTouch) return;
    if(!mobile.matches) normalizePersonalLoop();
    clearTimeout(personalTimer);personalTimer=setTimeout(settlePersonal,mobile.matches?180:120);
  },{passive:true});
  personalWindow.addEventListener('touchstart',()=>{personalTouch=true;cancelAnimationFrame(personalAnimation);personalSnapping=false;clearTimeout(personalTimer);},{passive:true});
  for(const event of ['touchend','touchcancel']) personalWindow.addEventListener(event,()=>{personalTouch=false;clearTimeout(personalTimer);personalTimer=setTimeout(settlePersonal,180);},{passive:true});
  // Route page-wide wheel input to the personal film strip exactly once.
  document.addEventListener('wheel',event=>{
    if(shell.dataset.roll!=='about'||detailOpen||event.ctrlKey||event.target.closest('.music-panel,.world-clock')) return;
    event.preventDefault();
    cancelAnimationFrame(personalAnimation);personalSnapping=false;
    clearTimeout(personalTimer);
    personalWindow.scrollBy({[personalHorizontal?'left':'top']:(personalHorizontal&&Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?personalWindow.clientHeight:1),behavior:'instant'});
  },{passive:false});
  deckButtons.forEach(button=>{button.disabled=true;button.hidden=true;});
  new ResizeObserver(measurePersonal).observe(personalStage);
  window.addEventListener('resize',measurePersonal);
  const controllers=new Map();
  document.querySelectorAll('.film-track').forEach(track=>{
    const originals=[...track.querySelectorAll('.film-frame')];
    if(!originals.length){ controllers.set(track,()=>{track.scrollTop=0;resetPersonal();}); return; }
    originals.forEach((frame,index) => {
      frame.dataset.rollOrder=index;
      const copy = frame.querySelector('.frame-copy');
      copy.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      frame.dataset.title = copy.querySelector('h2').textContent;
      frame.dataset.projectSlug=frame.dataset.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      frame.dataset.subtitle = copy.querySelector('p').textContent;
      frame.dataset.category = copy.querySelector('.project-category').textContent;
      copy.classList.add('mobile-copy');
    });
    track.addEventListener('pointerover', event=>{
      const frame=event.target.closest('.film-frame');
      if(frame && track.contains(frame)) frame.classList.add('is-hovered');
    });
    track.addEventListener('pointerout', event=>{
      const frame=event.target.closest('.film-frame');
      if(frame && !frame.contains(event.relatedTarget)) frame.classList.remove('is-hovered');
    });
    let leavingWork=false;
    track.addEventListener('click', async event=>{
      const image=event.target.closest('.frame-image');
      const frame=image?.closest('.film-frame');
      if(frame && track.contains(frame) && !frame.hasAttribute('data-detail-disabled')){
        if(leavingWork)return;
        track.querySelectorAll('.film-frame.is-selected').forEach(item=>item.classList.remove('is-selected'));
        frame.classList.add('is-selected');
        if(reduced.matches){openProject(frame);return;}
        leavingWork=true;
        document.body.classList.add('leaving-work');
        cancelAnimationFrame(animation);cancelAnimationFrame(glide);clearTimeout(timer);
        snapping=false;gliding=false;
        const timing={duration:420,easing:'cubic-bezier(.42,0,.2,1)',fill:'both'};
        const others=[...originals.filter(item=>item!==frame),...document.querySelectorAll('.fixed-copy,.date-marker,.rail,.clock-corner,.corner-about,.home-corners,.layout-controls,.scroll-register,.scroll-edges'),frame.querySelector('.frame-copy')];
        const motions=others.filter(item=>item?.getClientRects().length).map(item=>
          item.animate([{opacity:getComputedStyle(item).opacity},{opacity:0}],timing));
        const rect=image.getBoundingClientRect(),clip=getComputedStyle(image).clipPath;
        if(clip.startsWith('ellipse(')){
          // Move each point on the visible arc to its matching straight edge.
          // Enlarging the entire ellipse loses the corners early in the tween.
          const [rx,ry]=clip.match(/[\d.]+px/g).slice(0,2).map(parseFloat);
          const origin=(clip.split(' at ')[1]||'50% 50%').replace(')','').split(/\s+/);
          const coord=(value,size)=>parseFloat(value)*(value.endsWith('%')?size/100:1);
          const cx=coord(origin[0],rect.width),cy=coord(origin[1],rect.height);
          const outline=flat=>{
            const first=[],second=[];
            for(let i=0;i<=40;i++){
              const along=i/40*(horizontal?rect.width:rect.height);
              const extent=(horizontal?ry:rx)*Math.sqrt(Math.max(0,1-((along-(horizontal?cx:cy))/(horizontal?rx:ry))**2));
              const size=horizontal?rect.height:rect.width,mid=horizontal?cy:cx;
              const low=flat?0:Math.max(0,mid-extent),high=flat?size:Math.min(size,mid+extent);
              first.push(horizontal?`${along}px ${low}px`:`${low}px ${along}px`);
              second.push(horizontal?`${along}px ${high}px`:`${high}px ${along}px`);
            }
            return 'polygon('+first.concat(second.reverse()).join(',')+')';
          };
          motions.push(image.animate([{clipPath:outline(false)},{clipPath:outline(true)}],{...timing,duration:560,easing:'ease-in-out'}));
        }
        try{
          await Promise.allSettled(motions.map(motion=>motion.finished));
          if(shell.dataset.roll==='work'&&!detailOpen&&!openingActive)openProject(frame);
        }finally{
          motions.forEach(motion=>motion.cancel());leavingWork=false;document.body.classList.remove('leaving-work');
        }
      }
    });
    let horizontal=false;
    const position=()=>horizontal?'scrollLeft':'scrollTop';
    const register=document.createElement('div');
    register.className='scroll-register';
    register.setAttribute('aria-hidden','true');
    register.innerHTML='<i></i><b></b><span></span>';
    roll.appendChild(register);
    const edges=document.createElement('div');
    edges.className='scroll-edges';
    edges.setAttribute('aria-hidden','true');
    roll.appendChild(edges);
    const pairs=originals.map(frame=>frame.classList.contains('welcome-frame')?[]:
      [edges.appendChild(document.createElement('i')),edges.appendChild(document.createElement('i'))]);
    const guideImages=originals.map(frame=>frame.querySelector('.frame-image'));
    let registerFrame=0,registerIdle,layoutMoving=false;
    const reducedGuides=matchMedia('(prefers-reduced-motion: reduce)');
    function updateRegister(afterSwitch=false){
      registerFrame=0;
      if(layoutMoving||openingActive||shell.dataset.roll!=='work'||reducedGuides.matches)return;
      edges.classList.toggle('axis-x',horizontal);
      const viewport=roll.getBoundingClientRect();
      const center=horizontal?viewport.width/2:viewport.height/2;
      let distance=Infinity,nearest,indexOnRoll=0;
      const rows=new Set();
      const rects=guideImages.map(image=>image.getBoundingClientRect());
      for(const [index,rect] of rects.entries()){
        pairs[index].forEach((line,side)=>{
          const y=horizontal?(side?rect.right:rect.left)-viewport.left:(side?rect.bottom:rect.top)-viewport.top;
          const row=Math.round(y*devicePixelRatio);
          const show=y>=0&&y<=(horizontal?viewport.width:viewport.height)&&!rows.has(row);
          if(line.hidden===show)line.hidden=!show;
          if(show){rows.add(row);line.style[horizontal?'left':'top']=y+'px';line.style[horizontal?'top':'left']='0px';}
        });
        const offset=horizontal?rect.left-viewport.left+rect.width/2-center:rect.top-viewport.top+rect.height/2-center;
        if(Math.abs(offset)<Math.abs(distance)){distance=offset;nearest=rect;indexOnRoll=index;}
      }
      if(!nearest)return;
      register.dataset.axis=horizontal?'x':'y';
      if(!step)return;
      const circumference=step*originals.length;
      const coordinate=((Math.round(indexOnRoll*step-distance)%circumference)+circumference)%circumference;
      const travel=56*coordinate/circumference-28;
      register.style.setProperty('--register-travel',travel+'px');
      register.lastElementChild.textContent=Math.round(coordinate)+' px';
      register.classList.add('visible');
      edges.classList.add('visible');
      clearTimeout(registerIdle);
      function retire(){
        if(visible()&&(touchActive||gliding||snapping||roll.classList.contains('is-scrolling'))){
          registerIdle=setTimeout(retire,100);
          return;
        }
        register.classList.remove('visible');
        edges.classList.remove('visible');
      }
      registerIdle=setTimeout(retire,afterSwitch===true?guideDraw+guideHold:guideDraw);
    }
    track.addEventListener('scroll',()=>{
      if(!registerFrame)registerFrame=requestAnimationFrame(updateRegister);
    },{passive:true});
    bindFilmSound(track,()=>track[position()],()=>shell.dataset.roll!=='about');
    // Every horizontal slice uses the same viewport-centered sphere.
    const sphereLayers=originals.map(frame=>{
      const image=frame.querySelector('.frame-image');
      // Clip a single continuous bitmap for artwork, including transparent covers.
      // Only the welcome lettering uses the strip deformation.
      if(!frame.classList.contains('welcome-frame')){
        image.classList.add('continuous-cover');
        return {frame,image,layer:image,slices:[]};
      }
      const layer=document.createElement('div');layer.className='sphere-surface';layer.setAttribute('aria-hidden','true');
      const sliceCount=mobile.matches?14:24;
      const sources=[...image.querySelectorAll('img')];
      const slices=Array.from({length:sliceCount},(_,index)=>{
        const slice=document.createElement('div');slice.className='sphere-slice';
        for(const source of sources){
          const copy=source.cloneNode();copy.alt='';copy.loading='lazy';copy.decoding='async';
          slice.appendChild(copy);
        }
        if(frame.classList.contains('welcome-frame')){
          const text=document.createElement('div');text.className='sphere-text';
          for(const paragraph of image.querySelectorAll(':scope > p')) text.appendChild(paragraph.cloneNode(true));
          text.querySelectorAll('a').forEach(link=>{link.tabIndex=-1;});
          slice.appendChild(text);
        }
        layer.appendChild(slice);return slice;
      });
      image.appendChild(layer);return {frame,image,layer,slices};
    });
    const syncLayoutArtwork=()=>{
      sphereLayers.forEach(({frame,image})=>{
        if(!frame.dataset.cover) return;
        image.querySelectorAll('img').forEach(img=>{
          if(!img.dataset.originalSrc) img.dataset.originalSrc=img.getAttribute('src');
          const src=horizontal?frame.dataset.cover:img.dataset.originalSrc;
          if(img.getAttribute('src')!==src) img.src=src;
        });
      });
    };
    let sphereRaf=0;
    const renderSphere=()=>{
      sphereRaf=0;
      if(!track.getClientRects().length) return;
      const frameRects=new Map(sphereLayers.map(({frame,image})=>[frame,image.getBoundingClientRect()]));
      if(horizontal){
        const bounds=track.getBoundingClientRect(),center=bounds.left+bounds.width/2;
        const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
        const pixel=1/(devicePixelRatio||1);
        sphereLayers.forEach(({frame,image,layer,slices})=>{
          const rect=frameRects.get(frame);
          if(rect.right<bounds.left-rect.width*.2||rect.left>bounds.right+rect.width*.2) return;
          const radius=Math.max(bounds.width*.95,rect.width*1.4);
          image.classList.toggle('has-sphere',!reducedMotion);
          layer.style.clipPath=reducedMotion?'none':`ellipse(${radius}px ${rect.height/2}px at ${center-rect.left}px 50%)`;
          if(!slices.length)return;
          const geometryKey=`h:${rect.width}:${rect.height}:${devicePixelRatio}`;
          const resize=layer.dataset.geometry!==geometryKey;if(resize)layer.dataset.geometry=geometryKey;
          slices.forEach((slice,index)=>{
            const left=Math.max(0,Math.floor(rect.width*index/slices.length/pixel)*pixel-pixel);
            const right=Math.min(rect.width,Math.ceil(rect.width*(index+1)/slices.length/pixel)*pixel+pixel);
            if(resize){slice.style.left=left+'px';slice.style.right='auto';slice.style.top='0px';slice.style.width=(right-left)+'px';slice.style.height=rect.height+'px';
            for(const copy of slice.children){copy.style.width=rect.width+'px';copy.style.height=rect.height+'px';copy.style.left=-left+'px';copy.style.top='0px';}}
            const nearest=Math.max(rect.left+left,Math.min(center,rect.left+right));
            const normalized=Math.min(.92,Math.abs(nearest-center)/radius);
            slice.style.transform=`scaleY(${reducedMotion?1:Math.sqrt(1-normalized*normalized)})`;
          });
        });
        return;
      }
      const bounds=track.getBoundingClientRect();
      const center=bounds.top+bounds.height/2;
      const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
      sphereLayers.forEach(({frame,image,layer,slices})=>{
        const rect=frameRects.get(frame);
        const visibilityPadding=rect.height*.12;
        if(rect.bottom<bounds.top-visibilityPadding||rect.top>bounds.bottom+visibilityPadding) return;
        const radius=Math.max(bounds.height*.95,rect.height*1.4);
        image.classList.toggle('has-sphere',!reducedMotion);
        // A continuous ellipse removes the staircase silhouette of the horizontal strips.
        layer.style.clipPath=reducedMotion?'none':`ellipse(${rect.width/2}px ${radius}px at 50% ${center-rect.top}px)`;
        if(!slices.length)return;
        const geometryKey=`v:${rect.width}:${rect.height}:${devicePixelRatio}`;
        const resize=layer.dataset.geometry!==geometryKey;if(resize)layer.dataset.geometry=geometryKey;
        slices.forEach((slice,index)=>{
          // Overlap rasterized edges without rescaling each slice's source image.
          const pixel=1/(window.devicePixelRatio || 1);
          const sliceCount=slices.length;
          const top=Math.max(0,Math.floor(rect.height*index/sliceCount/pixel)*pixel-pixel);
          const bottom=Math.min(rect.height,Math.ceil(rect.height*(index+1)/sliceCount/pixel)*pixel+pixel);
          if(resize){slice.style.left='0px';slice.style.right='0px';slice.style.width='auto';
          slice.style.top=`${top}px`;
          slice.style.height=`${bottom-top}px`;
          for(const copy of slice.children){
            copy.style.width='100%';copy.style.left='0px';
            copy.style.height=`${rect.height}px`;
            copy.style.top=`${-top}px`;
          }
          }
          // Cover the widest point of this overlapped strip; the ellipse trims its edges.
          const nearestY=Math.max(rect.top+top,Math.min(center,rect.top+bottom));
          const y=nearestY-center;
          const normalized=Math.min(.92,Math.abs(y)/radius);
          const width=Math.sqrt(1-normalized*normalized);
          slice.style.transform=`scaleX(${reducedMotion?1:width})`;
        });
      });
    };
    const scheduleSphere=()=>{if(!sphereRaf) sphereRaf=requestAnimationFrame(renderSphere);};
    track.addEventListener('scroll',scheduleSphere,{passive:true});
    new ResizeObserver(scheduleSphere).observe(track);
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',scheduleSphere);
    let yearPosition = track[position()];
    track.addEventListener('scroll', () => {
      if(!mobile.matches) normalizeLoop();
      const delta = track[position()]-yearPosition;
      yearPosition = track[position()];
      syncCopy(track, Math.sign(delta) || 1);
    }, {passive:true});
    let step=0,timer,animation=0,snapping=false,touchActive=false;
    let glide=0,gliding=false,destination=0,glidePosition=0,lastTick=0,lastInput=0;
    // Recycle the actual cards, retaining media and project identity without duplicate galleries.
    let normalizing=false;
    const normalizeLoop=()=>{
      if(normalizing||!step||snapping||touchActive||!visible()) return;
      normalizing=true;
      let shift=0;
      const lower=step*2,upper=step*(originals.length-3);
      while(track[position()]+shift<lower){track.prepend(track.lastElementChild);shift+=step;}
      while(track[position()]+shift>upper){track.appendChild(track.firstElementChild);shift-=step;}
      if(shift){track[position()]+=shift;yearPosition+=shift;glidePosition+=shift;destination+=shift;}
      normalizing=false;
    };
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const visible=()=>track.getClientRects().length>0;
    const interrupt=()=>{
      cancelAnimationFrame(animation);
      cancelAnimationFrame(glide);gliding=false;
      snapping=false;
      clearTimeout(timer);
      timer=setTimeout(settle,180);
    };
    const settle=()=>{
      if(touchActive||!visible()||!step||snapping||gliding) return;
      normalizeLoop();
      if(track[position()]<=1){roll.classList.remove('is-scrolling');return;}
      const bounds=track.getBoundingClientRect();
      const center=horizontal?bounds.left+bounds.width/2:bounds.top+bounds.height/2;
      let delta=Infinity;
      for(const frame of track.children){
        if(!frame.getClientRects().length) continue;
        const rect=frame.getBoundingClientRect();
        const distance=(horizontal?rect.left+rect.width/2:rect.top+rect.height/2)-center;
        if(Math.abs(distance)<Math.abs(delta)) delta=distance;
      }
      if(Math.abs(delta)<1){roll.classList.remove('is-scrolling');return;}
      const start=track[position()];
      const target=start+delta;
      const started=performance.now();
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:(mobile.matches?200:360);
      snapping=true;
      roll.classList.add('is-scrolling');
      const tick=now=>{
        if(!visible()){snapping=false;return;}
        const progress=duration?Math.min(1,(now-started)/duration):1;
        track[position()]=start+delta*(1-Math.pow(1-progress,3));
        if(progress<1) animation=requestAnimationFrame(tick);
        else {
          track[position()]=target;
          snapping=false;
          normalizeLoop();
          roll.classList.remove('is-scrolling');
        }
      };
      animation=requestAnimationFrame(tick);
    };
    for(const event of ['touchstart','pointerdown','keydown']){
      track.addEventListener(event,interrupt,{passive:true});
    }
    track.addEventListener('touchstart',()=>{touchActive=true;},{passive:true});
    for(const event of ['touchend','touchcancel']) track.addEventListener(event,()=>{touchActive=false;clearTimeout(timer);timer=setTimeout(settle,180);},{passive:true});
    const glideTick=now=>{
      if(!visible()){gliding=false;return;}
      const dt=Math.min(40,now-lastTick||16.7);
      lastTick=now;
      // Keep subpixel motion in memory; scrollTop can round and stall easing.
      const remainder=destination-glidePosition;
      glidePosition+=remainder*(1-Math.exp(-dt/75));
      track[position()]=glidePosition;
      normalizeLoop();
      if(now-lastInput>90 && (Math.abs(destination-glidePosition)<1 || now-lastInput>300)){
        track[position()]=destination;
        gliding=false;
        clearTimeout(timer);timer=setTimeout(settle,mobile.matches?50:100);
      }else glide=requestAnimationFrame(glideTick);
    };
    track.addEventListener('wheel',event=>{
      if(event.ctrlKey||reduced.matches||!step||!visible()) return;
      event.preventDefault();
      cancelAnimationFrame(animation);snapping=false;
      clearTimeout(timer);
      if(!gliding) destination=glidePosition=track[position()];
      const unit=event.deltaMode===1?16:event.deltaMode===2?track.clientHeight:1;
      destination=Math.max(0,Math.min((horizontal?track.scrollWidth-track.clientWidth:track.scrollHeight-track.clientHeight),destination+Math.max(-step,Math.min(step,(horizontal&&Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*unit))));
      lastInput=performance.now();
      roll.classList.add('is-scrolling');
      if(!gliding){gliding=true;lastTick=lastInput;glide=requestAnimationFrame(glideTick);}
    },{passive:false});
    const measure=()=>{
      if(!visible()) return;
      const previousStep=step;
      const first=track.firstElementChild;
      step=horizontal?first.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap):first.getBoundingClientRect().height+parseFloat(getComputedStyle(first).marginBottom);
      if(previousStep) track[position()]=track[position()]/previousStep*step;

    };
    const reset=()=>{
      cancelAnimationFrame(animation);snapping=false;
      cancelAnimationFrame(glide);gliding=false;
      track.append(...originals);
      const lead=Math.floor(originals.length/2);
      for(let i=0;i<lead;i++) track.prepend(track.lastElementChild);
      measure();track[position()]=lead*step;yearPosition=track[position()];
      scheduleSphere();
      syncCopy(track, 1, false);
      clearTimeout(timer);
      roll.classList.remove('is-scrolling');
    };
    track.addEventListener('scroll',()=>{
      if(!visible()||!step||snapping||gliding) return;
      roll.classList.add('is-scrolling');
      clearTimeout(timer);timer=setTimeout(settle,180);
    },{passive:true});
    const layoutControls=document.createElement('div');layoutControls.className='layout-controls';layoutControls.setAttribute('role','group');layoutControls.setAttribute('aria-label','Work layout');
    layoutControls.innerHTML='<button type="button" data-layout="vertical" aria-label="Vertical layout" aria-pressed="true"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="8" y="5.6667" width="6" height="10.6667"/></svg></button><button type="button" data-layout="horizontal" aria-label="Horizontal layout" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="5.6667" y="8" width="10.6667" height="6"/></svg></button>';
    roll.appendChild(layoutControls);
    const personalControls=layoutControls.cloneNode(true);personalControls.classList.add('personal-layout-controls');personalControls.setAttribute('aria-label','Personal layout');personalTrack.appendChild(personalControls);
    let personalLayoutAnimations=[],personalRevision=0;
    personalControls.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
      const next=button.dataset.layout==='horizontal';if(next===personalHorizontal||openingActive) return;
      const revision=++personalRevision;
      personalTrack.querySelector('.layout-guides')?.remove();
      personalLayoutAnimations.forEach(a=>a.cancel());personalLayoutAnimations=[];
      personalWindow.style.visibility='';
      const images=[...personalWindow.children],before=images.map(img=>img.getBoundingClientRect());
      cancelAnimationFrame(personalAnimation);clearTimeout(personalTimer);personalSnapping=true;
      const index=personalStep?Math.round(personalWindow[personalAxis()]/personalStep):photos.length;
      personalHorizontal=next;personalWindow.dataset.layout=next?'horizontal':'vertical';
      personalWindow.scrollTop=0;personalWindow.scrollLeft=0;personalStep=0;
      measurePersonal();personalWindow[personalAxis()]=index*personalStep;spacePersonalStrip();
      personalControls.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      if(!reduced.matches){
        personalWindow.style.visibility='hidden';
        const moving=[];
        images.forEach((img,i)=>{
          const old=before[i],now=img.getBoundingClientRect();
          const visible=r=>r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight;
          if(!visible(old)&&!visible(now)) return;
          const preview=img.cloneNode();preview.removeAttribute('loading');preview.setAttribute('aria-hidden','true');
          preview.style.cssText=`position:fixed;left:0;top:0;width:${now.width}px;height:${now.height}px;object-fit:cover;pointer-events:none;z-index:1`;
          personalTrack.appendChild(preview);
          preview.style.transformOrigin='top left';
          const animation=preview.animate([{transform:`translate(${old.left}px,${old.top}px) scale(${old.width/now.width},${old.height/now.height})`},{transform:`translate(${now.left}px,${now.top}px) scale(1)`}],{duration:700,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'});
          personalLayoutAnimations.push(animation);moving.push(animation.finished);
          animation.finished.then(()=>preview.remove(),()=>preview.remove());
        });
        Promise.allSettled(moving).then(()=>{
          if(revision!==personalRevision)return;
          personalWindow.style.visibility='';
          const guides=document.createElement('div');
          guides.className='layout-guides';guides.setAttribute('aria-hidden','true');
          for(const img of images){
            const rect=img.getBoundingClientRect();
            for(const edge of next?[rect.left,rect.right]:[rect.top,rect.bottom]){
              if(edge<0||edge>(next?innerWidth:innerHeight))continue;
              const line=document.createElement('i');
              line.style.cssText=next?`left:${edge}px;top:0;height:100%;width:1px`:`top:${edge}px;left:0;width:100%;height:1px`;
              guides.append(line);
            }
          }
          personalTrack.append(guides);
          const duration=guideDraw+guideHold+guideExit;
          guides.animate([{clipPath:next?'inset(0 0 100%)':'inset(0 100% 0 0)',easing:guideEase},{clipPath:'inset(0)',offset:guideDraw/duration},{clipPath:'inset(0)',offset:(guideDraw+guideHold)/duration,easing:guideEase},{clipPath:next?'inset(100% 0 0)':'inset(0 0 0 100%)'}],{duration}).finished.then(()=>guides.remove());
        });
      }
      personalSnapping=false;syncPersonalMeta();
    }));
    let layoutAnimations=[],layoutRevision=0;
    // Freeze the rendered sphere, including slice geometry and artwork opacity.
    // A flat cover cannot represent either endpoint of this transition.
    const snapshotSphere=image=>{
      const clone=image.cloneNode(true);
      const source=[image,...image.querySelectorAll('*')];
      const target=[clone,...clone.querySelectorAll('*')];
      source.forEach((node,index)=>{
        const style=getComputedStyle(node);
        for(const property of ['position','display','visibility','opacity','width','height','top','right','bottom','left','overflow','clip-path','transform','transform-origin','object-fit','object-position','border-radius']) target[index].style.setProperty(property,style.getPropertyValue(property));
        target[index].style.transition='none';
        target[index].removeAttribute('id');
      });
      clone.setAttribute('aria-hidden','true');
      Object.assign(clone.style,{position:'absolute',top:'0px',right:'auto',bottom:'auto',margin:'0',pointerEvents:'none'});
      return clone;
    };
    layoutControls.querySelectorAll('button').forEach(button=>button.addEventListener('click',async()=>{
      const next=button.dataset.layout==='horizontal';if(next===horizontal||openingActive) return;
      const revision=++layoutRevision;
      // Decode both representations before changing sources or exposing a transition frame.
      const sources=new Set(originals.flatMap(frame=>[frame.dataset.cover,...[...frame.querySelectorAll('.frame-image > img')].map(img=>img.dataset.originalSrc||img.src)]).filter(Boolean));
      await Promise.all([...sources].map(src=>{const img=new Image();img.src=src;return img.decode().catch(()=>{});}));
      if(revision!==layoutRevision) return;
      layoutMoving=true;edges.classList.remove('visible');register.classList.remove('visible');
      layoutAnimations.forEach(a=>a.cancel());layoutAnimations=[];
      track.querySelectorAll('.frame-image').forEach(image=>image.style.removeProperty('opacity'));
      cancelAnimationFrame(animation);cancelAnimationFrame(glide);clearTimeout(timer);snapping=true;gliding=false;
      const bounds=track.getBoundingClientRect(),center=horizontal?bounds.left+bounds.width/2:bounds.top+bounds.height/2;
      const cards=[...track.children];
      const current=cards.reduce((best,frame)=>{const r=frame.getBoundingClientRect(),d=Math.abs((horizontal?r.left+r.width/2:r.top+r.height/2)-center);return d<best.d?{frame,d}:best;},{frame:cards[0],d:Infinity}).frame;
      renderSphere();
      const before=new Map(cards.map(frame=>{
        const image=frame.querySelector('.frame-image');
        return [frame,{rect:image.getBoundingClientRect(),surface:reduced.matches?null:snapshotSphere(image)}];
      }));
      horizontal=next;track.dataset.layout=next?'horizontal':'vertical';shell.dataset.layout=track.dataset.layout;syncLayoutArtwork();
      step=0;track.scrollTop=0;track.scrollLeft=0;measure();
      track[position()]=cards.indexOf(current)*step;yearPosition=track[position()];destination=glidePosition=yearPosition;
      renderSphere();syncCopy(track,1,false);roll.classList.remove('is-scrolling');
      layoutControls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const handoffs=[];
      if(!reduced.matches) cards.forEach(frame=>{
        const image=frame.querySelector('.frame-image'),old=before.get(frame).rect,now=image.getBoundingClientRect();
        if(!old.width||!now.width) return;
        // Reveal the cover through a moving crop, never stretch its horizontal axis.
        const height=now.height,width=Math.max(old.width,now.width,height*16/9);
        const preview=document.createElement('div');preview.className='layout-image-transition';
        preview.style.cssText=`position:fixed;left:0;top:0;width:${width}px;height:${height}px;z-index:8;pointer-events:none;overflow:hidden`;
        const source=before.get(frame).surface,destinationSurface=snapshotSphere(image);
        source.style.left=(width-old.width)/2+'px';
        destinationSurface.style.left=(width-now.width)/2+'px';
        preview.append(destinationSurface,source);
        document.body.appendChild(preview);image.style.opacity='0';
        const fadeOptions={duration:700,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'};
        layoutAnimations.push(source.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],fadeOptions));
        const fromX=old.left+old.width/2-width/2,toX=now.left+now.width/2-width/2;
        const fromInset=Math.max(0,(width-old.width)/2),toInset=Math.max(0,(width-now.width)/2);
        const animation=preview.animate([
          {transform:`translate(${fromX}px,${old.top}px)`,clipPath:`inset(0 ${fromInset}px)`},
          {transform:`translate(${toX}px,${now.top}px)`,clipPath:`inset(0 ${toInset}px)`}
        ],{duration:700,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'});
        layoutAnimations.push(animation);
        handoffs.push(animation.finished.then(async()=>{
          // The final snapshot already matches the live sphere exactly.
          await Promise.all([...image.querySelectorAll(':scope > img')].map(img=>img.decode().catch(()=>{})));
          if(revision!==layoutRevision){preview.remove();return;}
          image.style.removeProperty('opacity');
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          if(revision!==layoutRevision){preview.remove();return;}
          const handoff=preview.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-out',fill:'forwards'});
          layoutAnimations.push(handoff);
          await handoff.finished.then(()=>preview.remove(),()=>preview.remove());
        },()=>preview.remove()));
      });
      snapping=false;
      Promise.allSettled(handoffs).then(()=>{
        if(revision!==layoutRevision)return;
        layoutMoving=false;updateRegister(true);
      });
    }));
    new ResizeObserver(measure).observe(track);
    controllers.set(track,reset);
    reset();
  });
  const selectCollection=(collection,updateURL=true)=>{
    aboutPinned=false;showAbout(false);
    if(detailOpen) closeProject(false);
    collapseNav();
    buttons.forEach(item=>{const active=item.dataset.roll===collection;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));});
    shell.dataset.roll=collection;
    const target=document.querySelector(`.film-track[data-roll="${collection}"]`);
    target.hidden=false;controllers.get(target)();
    document.title='moira huang.';
    if(updateURL){
      const url=new URL(location.href);url.searchParams.delete('project');
      if(collection==='about') url.searchParams.set('page','personal');else url.searchParams.delete('page');
      if(url.href!==location.href) history.pushState(null,'',url);
    }
  };
  buttons.forEach(button=>button.addEventListener('click',()=>{
    selectCollection(button.dataset.roll);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) runOpening(button.dataset.roll);
  }));
  const goHome=()=>selectCollection('work');
  document.querySelectorAll('a.intro-handle').forEach(link=>link.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
    event.preventDefault();goHome();
  }));
  const restoreRoute=()=>{
    const slug=new URL(location.href).searchParams.get('project');
    const frame=[...document.querySelectorAll('.film-frame:not([data-detail-disabled])')].find(frame=>frame.dataset.projectSlug===slug);
    if(frame){
      shell.dataset.roll='work';
      buttons.forEach(button=>{const active=button.dataset.roll==='work';button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
      openProject(frame,true,false);
    }else{
      const url=new URL(location.href);
      if(url.searchParams.get('page')==='film'){
        url.searchParams.delete('page');
        history.replaceState(history.state,'',url);
      }
      selectCollection(url.searchParams.get('page')==='personal'?'about':'work',false);
    }
  };
  window.addEventListener('popstate',restoreRoute);
  restoreRoute();
  installFilmRoll(filmPhotos,filmLabels,()=>playFilmTick(.15,3200));
})();
