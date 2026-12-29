function installFilmRoll(photos,labels,playTick){
  const tab=document.querySelector('.film-tab');
  const room=document.createElement('dialog');
  room.className='film-room';room.setAttribute('aria-label','Film roll');
  room.innerHTML='<canvas tabindex="0" aria-label="Move the pointer or drag to unroll photographs"></canvas><div class="film-flat" tabindex="0" hidden></div><i class="film-peel"></i>';
  document.querySelector('.roll').append(room);
  const canvas=room.querySelector('canvas'),flat=room.querySelector('.film-flat');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,scene,closing=false,lastTime=0;
  let ready=false,travel=0,lastTick=0;
  function trackTravel(amount){
    if(!ready)return;
    travel+=Math.abs(amount);
    const now=performance.now();
    if(travel>=.13&&now-lastTick>=70){travel=0;lastTick=now;playTick()}
  }
  let flatPosition=0;
  flat.addEventListener('scroll',()=>{
    trackTravel((flat.scrollLeft-flatPosition)/Math.max(1,flat.clientWidth));
    flatPosition=flat.scrollLeft;
  },{passive:true});
  function tick(now){
    raf=0;if(!room.open||flat.hidden===false)return;
    const dt=Math.min(.04,(now-lastTime)/1000);lastTime=now;
    const before=scene.position();
    const moving=scene.step(dt);
    trackTravel(scene.position()-before);
    scene.draw();
    if(moving)wake();
  }
  function wake(){if(room.open&&!raf&&scene&&flat.hidden)raf=requestAnimationFrame(tick)}
  function move(amount){
    if(!ready)return;
    if(!flat.hidden){flat.scrollBy({left:amount*flat.children[0].offsetWidth,behavior:reduced.matches?'instant':'smooth'});return}
    scene.advance(amount);wake();
  }
  function fallback(){
    canvas.hidden=true;flat.hidden=false;
    if(!flat.children.length)photos.forEach((src,i)=>{
      const frame=document.createElement('figure'),img=new Image();img.src=src;img.alt=labels[i]||'Film photograph '+(i+1);frame.append(img);
      if(labels[i]){const caption=document.createElement('figcaption');caption.textContent=labels[i];frame.append(caption)}
      flat.append(frame);
    });
  }
  const back=document.createElement('button');
  back.className='film-back';back.hidden=true;back.setAttribute('aria-label','Return to homepage');document.body.append(back);
  const fold=room.querySelector('.film-peel');
  let progress=0,revision=0,lift=0,liftAnimation=0;
  function paintFold(){
    const w=room.clientWidth,h=room.clientHeight;
    const leg=Math.min(82,w*.18);
    const cut=90+(w+h-leg-90)*progress;
    const x=Math.max(0,w-cut),y=Math.max(0,cut-w);
    const endY=Math.min(h,cut),endX=w-cut+endY;
    const turn=Math.max(0,Math.min(1,(progress-.78)/.22));
    const curl=turn*turn*(3-2*turn);
    const thickness=24+(leg*.94-24)*curl+Math.min(w,h)*.13*Math.sin(Math.PI*progress)+lift*5*curl;
    room.style.clipPath=`polygon(${w-cut}px 0,100% 0,100% ${cut}px)`;
    const width=Math.hypot(endX-x,endY-y);
    const sag=thickness*.09*curl*(1-.35*lift);
    const leftTip=width*.5*curl+sag;
    const rightTip=width*(1-.5*curl)+sag;
    Object.assign(fold.style,{
      left:x+'px',top:y+'px',width:width+'px',height:thickness+'px',
      clipPath:`path("M 0 ${thickness} Q ${leftTip*.52+sag} ${thickness*.50+sag*1.6} ${leftTip} ${sag} L ${rightTip} ${sag} Q ${(rightTip+width)*.5+sag*.5} ${thickness*.50+sag} ${width} ${thickness} Z")`,
      opacity:'1'
    });
    fold.style.opacity=String(1-.34*curl);
  }
  function liftTip(target){
    cancelAnimationFrame(liftAnimation);
    if(reduced.matches||closing||!room.open)return;
    const from=lift,start=performance.now();
    function step(now){
      const t=Math.min(1,(now-start)/180);
      lift=from+(target-from)*(1-(1-t)**3);
      paintFold();
      if(t<1)liftAnimation=requestAnimationFrame(step);
    }
    liftAnimation=requestAnimationFrame(step);
  }
  back.onpointerenter=()=>liftTip(1);
  back.onpointerleave=()=>liftTip(0);
  back.onfocus=()=>liftTip(1);
  back.onblur=()=>liftTip(0);
  function transition(out){
    const token=++revision,start=performance.now(),from=progress,to=out?0:1;
    cancelAnimationFrame(liftAnimation);
    back.hidden=true;
    return new Promise(resolve=>{
      function paint(now){
        if(token!==revision||!room.open){resolve(false);return}
        const t=reduced.matches?1:Math.min(1,(now-start)/(1100*Math.max(.01,Math.abs(to-from))));
        progress=from+(to-from)*t*t*(3-2*t);
        paintFold();
        if(t<1)requestAnimationFrame(paint);
        else{if(!out)back.hidden=false;resolve(true)}
      }
      paint(start);
    });
  }
  tab.onclick=()=>{
    if(document.body.hasAttribute('data-opening')||!document.querySelector('.loader').classList.contains('is-done'))return;
    if(room.open){close();return}room.show();tab.setAttribute('aria-label','Close film roll');
    if(!scene&&flat.hidden){try{if(reduced.matches)fallback();else scene=createFilmRenderer(canvas,photos,labels,wake)}catch{fallback()}}
    if(scene&&flat.hidden)scene.draw();
    ready=false;travel=0;
    const surface=flat.hidden?canvas:flat;
    surface.inert=true;
    transition(false).then(opened=>{
      if(opened&&room.open&&!closing){ready=true;surface.inert=false;surface.focus({preventScroll:true})}
    },()=>{});

  };
  async function close(){if(closing)return;ready=false;closing=true;const done=await transition(true);closing=false;if(!done)return;room.close();tab.setAttribute('aria-label','Open film roll');tab.focus({preventScroll:true})}
  back.onclick=close;
  room.addEventListener('close',()=>{ready=false;revision++;cancelAnimationFrame(liftAnimation);back.hidden=true;progress=0;lift=0;room.style.clipPath=''});
  document.addEventListener('keydown',e=>{if(room.open&&e.key==='Escape')close()});
  document.querySelectorAll('.rail-button,.layout-controls button').forEach(button=>button.addEventListener('click',()=>{if(room.open){room.close();tab.setAttribute('aria-label','Open film roll')}}));
  room.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}};
  room.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();move(Math.max(-2,Math.min(2,(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:1)/330)))},{passive:false});
  function steer(e){if(ready&&scene){scene.aim(e.clientX,e.clientY);wake()}}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e)};
  canvas.onpointermove=steer;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  window.addEventListener('resize',()=>{if(room.open)paintFold();wake()});
}

function createFilmRenderer(canvas,photos,labels,wake){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
  if(!gl)throw Error('WebGL unavailable');
  const program=gl.createProgram();
  function shader(type,code){
    const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`attribute vec3 point;attribute vec2 uv;attribute float material,shade;
    uniform float aspect;varying vec2 v;varying float m,light;
    void main(){v=uv;m=material;light=shade;
      float w=1.-.14*point.z-.09*point.y;
      gl_Position=vec4(point.x/aspect,.84*point.y-.68*point.z-.12,-.32*point.y-.24*point.z,w);
    }`);
  shader(gl.FRAGMENT_SHADER,`precision highp float;
    varying vec2 v;varying float m,light;uniform sampler2D atlas;
    void main(){
      if(m<-.5){
        float r=length(v);
        if(m< -1.5){float a=.27*(1.-smoothstep(.3,1.,r));if(a<.004)discard;gl_FragColor=vec4(.12,.115,.09,a);return;}
        if(r>1.)discard;
        float winding=.5+.5*cos(177.*r+atan(v.y,v.x));
        vec3 stock=mix(vec3(.55,.55,.52),vec3(.77,.77,.73),winding*.55);
        if(r<.28)stock=vec3(.14,.14,.12);
        if(r<.17)stock=vec3(.055,.056,.052);
        gl_FragColor=vec4(stock*light,1.);return;
      }
      vec2 tile=vec2(mod(m,4.),floor(m/4.));
      vec4 c=texture2D(atlas,(tile+clamp(v,.001,.999))/4.);
      if(c.a<.03)discard;
      gl_FragColor=vec4(c.rgb*light,c.a);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,size,offset] of [['point',3,0],['uv',2,3],['material',1,5],['shade',1,6]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset*4);
  }
  const aspectLoc=gl.getUniformLocation(program,'aspect');
  const tile=512,tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tile*4,tile*4,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  photos.forEach((src,i)=>{
    const sheet=document.createElement('canvas');sheet.width=sheet.height=tile;
    const ctx=sheet.getContext('2d');
    function upload(img){
      ctx.clearRect(0,0,tile,tile);
      ctx.fillStyle='rgba(144,145,137,.32)';ctx.fillRect(0,0,tile,tile);
      ctx.save();ctx.translate(tile,0);ctx.rotate(Math.PI/2);
      if(img){const side=Math.min(img.width,img.height);
        ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,46,25,420,420)}
      ctx.fillStyle='#63655e';ctx.font='15px Outfit, sans-serif';ctx.fillText(labels[i]||'',46,471);
      ctx.restore();
      for(let x=9;x<tile;x+=32){ctx.clearRect(x,10,17,13);ctx.clearRect(x,489,17,13)}
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,i%4*tile,Math.floor(i/4)*tile,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
      if(img||i===photos.length-1)gl.generateMipmap(gl.TEXTURE_2D);
      wake();
    }
    upload();const image=new Image();image.onload=()=>upload(image);image.src=src;
  });
  const radius=.32,halfWidth=.235,pitch=2*halfWidth,tau=Math.PI*2;
  const path=[];
  let x,z,heading,distance=0,goalX,goalZ,wheel=0,wheelAngle=0;
  function sample(){return {x,z,heading,s:distance}}
  // Start with a short exposed leader. Subsequent bends are made by the visitor.
  for(let i=0;i<=42;i++){
    const a=-1.15+i*.043,nx=.70*Math.cos(a)-.44,nz=.70*Math.sin(a)+.20;
    if(i)distance+=Math.hypot(nx-x,nz-z);
    x=nx;z=nz;heading=a+Math.PI/2;path.push(sample());
  }
  goalX=x;goalZ=z;
  function headStep(nx,nz){
    const dx=nx-x,dz=nz-z,ds=Math.hypot(dx,dz);
    if(ds<.0001)return;
    const turn=Math.atan2(dz,dx)-heading;
    const maxTurn=ds*Math.max(3.5,3/Math.max(.05,Math.hypot(goalX-x,goalZ-z)));
    heading+=Math.max(-maxTurn,Math.min(maxTurn,Math.atan2(Math.sin(turn),Math.cos(turn))));
    x+=Math.cos(heading)*ds;z+=Math.sin(heading)*ds;distance+=ds;
    if(distance-path[path.length-1].s>.028)path.push(sample());
    while(path.length>2&&distance-path[1].s>pitch*photos.length*3)path.shift();
  }
  function step(dt){
    if(Math.abs(wheel)>.002){
      const amount=Math.sign(wheel)*Math.min(Math.abs(wheel),dt*2.4);
      wheel-=amount;
      const aspect=canvas.clientWidth/canvas.clientHeight;
      wheelAngle+=amount;
      goalX=aspect*.69*Math.cos(wheelAngle);goalZ=.77*Math.sin(wheelAngle);
    }
    const dx=goalX-x,dz=goalZ-z,remaining=Math.hypot(dx,dz);
    if(remaining>.035){
      const d=Math.min(remaining*(1-Math.exp(-dt*9)),dt*2.5);
      const steps=Math.ceil(d/.025);
      for(let j=0;j<steps;j++)headStep(x+dx/remaining*d/steps,z+dz/remaining*d/steps);
    }
    return remaining>.035||Math.abs(wheel)>.002;
  }
  function draw(){
    const ratio=Math.min(devicePixelRatio,2),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(!w||!h)return 0;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.uniform1f(aspectLoc,w/h);
    gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const vertices=[];
    const vertex=(p,u,v,m,shade)=>vertices.push(...p,u,v,m,shade);
    function quad(a,b,c,d,u0,u1,m,l0=1,l1=1){
      vertex(a,u0,0,m,l0);vertex(b,u0,1,m,l0);vertex(c,u1,0,m,l1);
      vertex(c,u1,0,m,l1);vertex(b,u0,1,m,l0);vertex(d,u1,1,m,l1);
    }
    function section(s0,s1,geometry,brightness){
      // Split at frame boundaries so the atlas never interpolates between photos.
      let a=s0;
      while(s1-a>1e-8){
        const frame=Math.floor((a+1e-8)/pitch),b=Math.min(s1,(frame+1)*pitch);
        quad(...geometry(a),...geometry(b),a/pitch-frame,b/pitch-frame,frame%photos.length,brightness(a),brightness(b));a=b;
      }
    }
    const dx=Math.cos(heading),dz=Math.sin(heading),sx=-dz,sz=dx;
    // A soft contact shadow anchors the moving drum to the same ground as the trail.
    for(const [u,v] of [[-1,-1],[-1,1],[1,-1],[1,-1],[-1,1],[1,1]]){
      vertex([x+.10+u*.49,-.018,z+.08+v*.37],u,v,-2,1);
    }
    const nodes=[...path,sample()];
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],b=nodes[i];
      section(a.s,b.s,s=>{
        const f=(s-a.s)/(b.s-a.s),cx=a.x+(b.x-a.x)*f,cz=a.z+(b.z-a.z)*f;
        const angle=a.heading+(b.heading-a.heading)*f;
        const sideX=-Math.sin(angle)*halfWidth,sideZ=Math.cos(angle)*halfWidth;
        const y=.0001*(s-nodes[0].s);
        return [[cx-sideX,y,cz-sideZ],[cx+sideX,y,cz+sideZ]];
      },()=>1);
    }
    const lift=.0001*(distance-nodes[0].s);
    function shell(s){
      const a=(s-distance)/radius,forward=radius*Math.sin(a),y=lift+radius*(1-Math.cos(a));
      return [-1,1].map(side=>[x+dx*forward+sx*side*halfWidth,y,z+dz*forward+sz*side*halfWidth]);
    }
    const shine=s=>.83-.13*Math.cos((s-distance)/radius)+.10*Math.sin((s-distance)/radius);
    for(let i=0;i<72;i++)section(distance+tau*radius*i/72,distance+tau*radius*(i+1)/72,shell,shine);
    for(const side of [-1,1]){
      const cx=x+sx*side*halfWidth,cz=z+sz*side*halfWidth,cy=radius+lift;
      for(let i=0;i<72;i++){
        vertex([cx,cy,cz],0,0,-1,.92);
        for(const j of [i,i+1]){
          const a=j*tau/72,along=radius*Math.cos(a);
          vertex([cx+dx*along,cy+radius*Math.sin(a),cz+dz*along],Math.cos(a-distance/radius),Math.sin(a-distance/radius),-1,.92);
        }
      }
    }
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,6);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.drawArrays(gl.TRIANGLES,6,vertices.length/7-6);
    return Math.floor(distance/pitch);
  }
  return {step,draw,position:()=>distance,advance(amount){
    if(Math.abs(wheel)<.002)wheelAngle=Math.atan2(z/.77,x/(canvas.clientWidth/canvas.clientHeight*.69));
    wheel+=amount*.8;
  },aim(px,py){
    wheel=0;const box=canvas.getBoundingClientRect();
    const ny=1-2*(py-box.top)/box.height;
    goalZ=Math.max(-1.55,Math.min(1.45,(-ny-.12+.84*radius)/(.68-.14*ny)));
    goalX=((px-box.left)/box.width*2-1)*(box.width/box.height)*(1-.14*goalZ-.09*radius);
  }};
}
