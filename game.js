// ═══════════════════════════════════════════════════════════
//  GRIDIRON BLITZ — Arcade Football Engine v1.0
//  2.5D Canvas-based football game
// ═══════════════════════════════════════════════════════════

'use strict';

// ── CONSTANTS ──────────────────────────────────────────────
const CANVAS_W = 1280;
const CANVAS_H = 720;
const TILE = 32;

// Field layout (canvas units)
const FIELD = {
  x: 60,          // left end zone start
  y: 100,
  w: 1160,         // total field width
  h: 520,
  endzoneW: 100,   // each end zone
  yardW: 10,       // visual pixels per yard
};

// Pixel-art colors
const C = {
  fieldGreen:  '#2D7A3A',
  fieldDark:   '#256D32',
  fieldLines:  '#FFFFFF',
  endzoneHome: '#1B3E8C',
  endzoneAway: '#8C1B1B',
  turf:        '#3A9649',
  dirt:        '#8B6914',
  sky:         '#0A0A20',
  crowd:       '#1A1A2E',
  // player palettes
  white:  '#F0F0F0',
  black:  '#111111',
  skin:   '#D4956A',
  helmet: '#FFD700',
};

// Teams data
const TEAMS = [
  { id:'blizzard', city:'Alaska',    name:'Blizzard',   logo:'❄️',  primary:'#2196F3', secondary:'#FFFFFF', helmet:'#2196F3' },
  { id:'inferno',  city:'Phoenix',   name:'Inferno',    logo:'🔥',  primary:'#FF5722', secondary:'#FFD700', helmet:'#FF5722' },
  { id:'storm',    city:'Seattle',   name:'Storm',      logo:'⚡',  primary:'#1B5E20', secondary:'#B3E5FC', helmet:'#1B5E20' },
  { id:'wolves',   city:'Chicago',   name:'Wolves',     logo:'🐺',  primary:'#4A148C', secondary:'#CE93D8', helmet:'#4A148C' },
  { id:'hawks',    city:'Atlanta',   name:'Hawks',      logo:'🦅',  primary:'#8D1B1B', secondary:'#FFD700', helmet:'#8D1B1B' },
  { id:'titans',   city:'Denver',    name:'Titans',     logo:'⚔️',  primary:'#0D47A1', secondary:'#FF8F00', helmet:'#0D47A1' },
  { id:'vipers',   city:'Miami',     name:'Vipers',     logo:'🐍',  primary:'#004D40', secondary:'#A7FFEB', helmet:'#004D40' },
  { id:'iron',     city:'Pittsburgh','name':'Iron',     logo:'⚙️',  primary:'#212121', secondary:'#FFD700', helmet:'#212121' },
  { id:'comets',   city:'Dallas',    name:'Comets',     logo:'☄️',  primary:'#1565C0', secondary:'#E8EAF6', helmet:'#1565C0' },
  { id:'kings',    city:'LA',        name:'Kings',      logo:'👑',  primary:'#7B1FA2', secondary:'#FFD700', helmet:'#7B1FA2' },
  { id:'bears',    city:'Minnesota', name:'Bears',      logo:'🐻',  primary:'#4E342E', secondary:'#F5F5F5', helmet:'#4E342E' },
  { id:'lightning',city:'Tampa',     name:'Lightning',  logo:'🌩️', primary:'#EF6C00', secondary:'#212121', helmet:'#EF6C00' },
];

// Play book
const PLAYS = {
  offense: [
    { id:'hb_run',    name:'HB DIVE',     icon:'🏃', type:'run',  desc:'Straight up the middle', formation:'I' },
    { id:'sweep',     name:'SWEEP',       icon:'↩️', type:'run',  desc:'Outside run to the edge', formation:'I' },
    { id:'short_pass',name:'SHORT SLANT', icon:'↗️', type:'pass', desc:'Quick slant route inside', formation:'Shotgun' },
    { id:'long_bomb', name:'DEEP BOMB',   icon:'🚀', type:'pass', desc:'Go route down the field', formation:'Shotgun' },
    { id:'screen',    name:'SCREEN',      icon:'🔄', type:'pass', desc:'Dump-off to running back', formation:'Shotgun' },
    { id:'bootleg',   name:'QB BOOTLEG',  icon:'🎭', type:'run',  desc:'QB scramble to the outside', formation:'Pro' },
  ],
  defense: [
    { id:'man_cover', name:'MAN COVER',   icon:'👤', type:'cover', desc:'Man-to-man tight coverage' },
    { id:'zone_drop', name:'ZONE DROP',   icon:'📡', type:'zone',  desc:'Zone coverage underneath' },
    { id:'blitz',     name:'BLITZ',       icon:'⚡', type:'blitz', desc:'Extra pass rush' },
    { id:'prevent',   name:'PREVENT',     icon:'🛡️', type:'zone',  desc:'Deep zone; no big play' },
    { id:'d_run',     name:'RUN STOP',    icon:'🧱', type:'run',   desc:'Stack the box vs the run' },
    { id:'nickel',    name:'NICKEL',      icon:'5️⃣',  type:'cover', desc:'Extra DB vs pass' },
  ],
};

// ── VECTOR HELPER ──────────────────────────────────────────
class Vec2 {
  constructor(x=0,y=0){ this.x=x; this.y=y; }
  add(v){ return new Vec2(this.x+v.x, this.y+v.y); }
  sub(v){ return new Vec2(this.x-v.x, this.y-v.y); }
  scale(s){ return new Vec2(this.x*s, this.y*s); }
  len(){ return Math.hypot(this.x,this.y); }
  norm(){ const l=this.len(); return l?this.scale(1/l):new Vec2(); }
  dist(v){ return this.sub(v).len(); }
  lerp(v,t){ return this.add(v.sub(this).scale(t)); }
  clone(){ return new Vec2(this.x,this.y); }
}

// ── PARTICLE SYSTEM ────────────────────────────────────────
class Particle {
  constructor(x,y,vx,vy,r,color,life,gravity=0){
    this.x=x; this.y=y; this.vx=vx; this.vy=vy;
    this.r=r; this.color=color; this.life=life;
    this.maxLife=life; this.gravity=gravity;
  }
  update(dt){
    this.x+=this.vx*dt; this.y+=this.vy*dt;
    this.vy+=this.gravity*dt;
    this.life-=dt;
  }
  draw(ctx){
    const a=Math.max(0,this.life/this.maxLife);
    ctx.globalAlpha=a;
    ctx.fillStyle=this.color;
    ctx.beginPath();
    ctx.arc(this.x,this.y,this.r,0,Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=1;
  }
  get dead(){ return this.life<=0; }
}

class ParticleSystem {
  constructor(){ this.particles=[]; }
  spawn(x,y,vx,vy,r,color,life,grav=0){
    this.particles.push(new Particle(x,y,vx,vy,r,color,life,grav));
  }
  burst(x,y,count,speed,color,life,grav=0){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2;
      const s=speed*(0.5+Math.random());
      this.spawn(x,y,Math.cos(a)*s,Math.sin(a)*s,2+Math.random()*3,color,life,grav);
    }
  }
  confetti(x,y,count){
    const colors=['#FFD700','#FF5722','#2196F3','#4CAF50','#E91E63','#FFFFFF'];
    for(let i=0;i<count;i++){
      const c=colors[Math.floor(Math.random()*colors.length)];
      const a=Math.random()*Math.PI*2;
      const s=3+Math.random()*6;
      this.spawn(x,y,Math.cos(a)*s,(Math.sin(a)*s)-4,3+Math.random()*4,c,2.5,200);
    }
  }
  update(dt){ this.particles=this.particles.filter(p=>{ p.update(dt); return !p.dead; }); }
  draw(ctx){ this.particles.forEach(p=>p.draw(ctx)); }
}

// ── PLAYER ENTITY ──────────────────────────────────────────
class Player {
  constructor(cfg){
    this.id = cfg.id;
    this.pos = new Vec2(cfg.x, cfg.y);
    this.vel = new Vec2();
    this.team = cfg.team;          // 'home'|'away'
    this.role = cfg.role;          // 'QB'|'WR'|'RB'|'TE'|'OL'|'DE'|'LB'|'CB'|'S'|'K'
    this.number = cfg.number || 0;
    this.speed = cfg.speed || 180;
    this.sprintSpeed = cfg.speed ? cfg.speed*1.45 : 260;
    this.accel = cfg.accel || 600;
    this.colors = cfg.colors;      // {primary, secondary, helmet}
    this.width = 18; this.height = 28;
    this.facing = cfg.facing || 1; // 1=right, -1=left
    this.hasBall = false;
    this.isSprinting = false;
    this.isHuman = cfg.isHuman || false;
    this.animFrame = 0;
    this.animTimer = 0;
    this.state = 'idle';           // idle|run|tackled|diving|celebrating
    this.stateTimer = 0;
    this.route = null;             // AI route waypoints
    this.routeIdx = 0;
    this.aiTarget = null;
    this.stamina = 1.0;
    this.shadowOffset = 8;
    this.catchRadius = 30;
    this.tackleRadius = 20;
  }

  get cx(){ return this.pos.x; }
  get cy(){ return this.pos.y; }

  update(dt, game){
    // animation
    this.animTimer+=dt;
    if(this.animTimer>0.1){ this.animTimer=0; this.animFrame=(this.animFrame+1)%4; }

    // state timer
    if(this.stateTimer>0){
      this.stateTimer-=dt;
      if(this.stateTimer<=0){
        if(this.state==='tackled' || this.state==='diving') this.state='idle';
        if(this.state==='celebrating') this.state='idle';
      }
    }

    if(this.state==='tackled' || this.state==='celebrating') return;

    // physics
    const drag = 8;
    this.vel.x += -this.vel.x * drag * dt;
    this.vel.y += -this.vel.y * drag * dt;

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    // clamp to field bounds
    this.pos.x = Math.max(FIELD.x, Math.min(FIELD.x+FIELD.w, this.pos.x));
    this.pos.y = Math.max(FIELD.y, Math.min(FIELD.y+FIELD.h, this.pos.y));

    // update facing
    if(Math.abs(this.vel.x)>10){
      this.facing = this.vel.x>0?1:-1;
    }

    // stamina recovery
    if(!this.isSprinting) this.stamina=Math.min(1,this.stamina+dt*0.3);
  }

  applyForce(dx, dy, sprint){
    if(this.state==='tackled' || this.state==='celebrating') return;
    const spd = sprint && this.stamina>0.1 ? this.sprintSpeed : this.speed;
    const len = Math.hypot(dx,dy);
    if(len>0){
      this.vel.x += (dx/len)*spd*8*0.016;
      this.vel.y += (dy/len)*spd*8*0.016;
      const maxSpd = sprint && this.stamina>0.1 ? this.sprintSpeed : this.speed;
      const curSpd = this.vel.len();
      if(curSpd>maxSpd){
        this.vel.x *= maxSpd/curSpd;
        this.vel.y *= maxSpd/curSpd;
      }
      this.state = 'run';
      if(sprint) this.stamina = Math.max(0, this.stamina-0.002);
    } else {
      if(Math.abs(this.vel.x)<5 && Math.abs(this.vel.y)<5) this.state='idle';
    }
  }

  tackle(tackler){
    if(this.state==='tackled') return;
    this.state='tackled';
    this.stateTimer=0.8;
    this.vel.x=0; this.vel.y=0;
  }

  celebrate(){
    this.state='celebrating';
    this.stateTimer=2.0;
  }

  draw(ctx){
    const x = Math.round(this.pos.x);
    const y = Math.round(this.pos.y);
    const f = this.facing;
    const anim = Math.floor(this.animFrame);

    // shadow
    ctx.save();
    ctx.globalAlpha=0.3;
    ctx.fillStyle='#000';
    ctx.beginPath();
    ctx.ellipse(x, y+2, 10, 5, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=1;
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);

    if(this.state==='tackled'){
      // Fallen sprite
      ctx.scale(f,1);
      this._drawFallen(ctx);
      ctx.restore(); return;
    }

    if(this.state==='celebrating'){
      ctx.scale(f,1);
      this._drawCelebrate(ctx, anim);
      ctx.restore(); return;
    }

    // Running legs animation
    const legOff = this.state==='run' ? Math.sin(this.animFrame*Math.PI*0.5)*4 : 0;

    ctx.scale(f, 1);
    this._drawBody(ctx, legOff, anim);
    ctx.restore();
  }

  _drawBody(ctx, legOff, anim){
    const pc = this.colors.primary;
    const sc = this.colors.secondary;
    const hc = this.colors.helmet;

    // legs
    ctx.fillStyle = pc;
    ctx.fillRect(-4, 8, 4, 12+legOff); // left leg
    ctx.fillRect(1,  8, 4, 12-legOff); // right leg

    // cleats
    ctx.fillStyle='#111';
    ctx.fillRect(-5,19+legOff,6,4);
    ctx.fillRect(0, 19-legOff,6,4);

    // body / jersey
    ctx.fillStyle = pc;
    ctx.fillRect(-6,-4,13,14);
    // stripe
    ctx.fillStyle = sc;
    ctx.fillRect(-6,-1,13,4);

    // number patch
    ctx.fillStyle = sc;
    ctx.font = 'bold 6px monospace';
    ctx.textAlign='center';
    ctx.fillText(this.number,1,5);

    // arms
    ctx.fillStyle = pc;
    const armSwing = this.state==='run' ? Math.sin(this.animFrame*Math.PI*0.5)*3 : 0;
    ctx.fillRect(-9,-2,4,8+armSwing);   // left arm
    ctx.fillRect(6,-2,4,8-armSwing);    // right arm
    // gloves
    ctx.fillStyle='#333';
    ctx.fillRect(-10,5+armSwing,5,5);
    ctx.fillRect(6,5-armSwing,5,5);

    // neck
    ctx.fillStyle = C.skin;
    ctx.fillRect(-2,-8,5,5);

    // helmet
    ctx.fillStyle = hc;
    ctx.beginPath();
    ctx.ellipse(1,-12,8,9,0,0,Math.PI*2);
    ctx.fill();
    // facemask
    ctx.strokeStyle = '#666';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(5,-14); ctx.lineTo(10,-10); ctx.lineTo(10,-5);
    ctx.stroke();
    // visor shine
    ctx.fillStyle='rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(-1,-13,4,3,-0.3,0,Math.PI*2);
    ctx.fill();

    // Ball if carrying
    if(this.hasBall){
      this._drawBallCarried(ctx);
    }
  }

  _drawBallCarried(ctx){
    ctx.save();
    ctx.translate(7, 0);
    ctx.fillStyle='#8B4513';
    ctx.beginPath();
    ctx.ellipse(0,0,7,4.5,0.5,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle='#DEB887';
    ctx.lineWidth=0.8;
    ctx.beginPath();
    ctx.moveTo(-3,-1); ctx.lineTo(3,-1);
    ctx.moveTo(-4,0); ctx.lineTo(4,0);
    ctx.moveTo(-3,1); ctx.lineTo(3,1);
    ctx.stroke();
    ctx.restore();
  }

  _drawFallen(ctx){
    ctx.fillStyle=this.colors.primary;
    ctx.save();
    ctx.rotate(-Math.PI/2);
    ctx.fillRect(-12,-6,24,12);
    ctx.restore();
    ctx.fillStyle=this.colors.helmet;
    ctx.beginPath();
    ctx.ellipse(10,0,9,8,0,0,Math.PI*2);
    ctx.fill();
  }

  _drawCelebrate(ctx, anim){
    const bounce = Math.abs(Math.sin(anim*0.8))*6;
    ctx.translate(0,-bounce);
    this._drawBody(ctx, 0, anim);
    // raised arms
    ctx.fillStyle=this.colors.primary;
    ctx.fillRect(-12,-10,5,8);
    ctx.fillRect(7,-10,5,8);
  }
}

// ── FOOTBALL ENTITY ────────────────────────────────────────
class Football {
  constructor(){
    this.pos = new Vec2(FIELD.x + FIELD.w/2, FIELD.y + FIELD.h/2);
    this.vel = new Vec2();
    this.z = 0;        // height above ground
    this.vz = 0;       // vertical velocity
    this.spin = 0;
    this.inFlight = false;
    this.held = false;
    this.catchable = false;
    this.catchTimer = 0;
    this.trail = [];
    this.trailTimer = 0;
  }

  throw(from, to, power=1.0){
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx,dy);
    const time = 0.6 + dist/500;
    this.pos = from.clone();
    this.vel.x = dx/time;
    this.vel.y = dy/time;
    this.z = 0;
    this.vz = (dist*0.8 + 80)*power;
    this.inFlight = true;
    this.held = false;
    this.catchable = false;
    this.catchTimer = 0.3;
    this.spin = (dx > 0 ? 1 : -1) * 8;
    this.trail = [];
  }

  kick(from, to, power=1.0, isKickoff=false){
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx,dy);
    const mult = isKickoff ? 1.6 : 1.2;
    const time = 0.8 + dist/600;
    this.pos = from.clone();
    this.vel.x = (dx/time)*mult;
    this.vel.y = (dy/time)*mult;
    this.z = 0;
    this.vz = (dist + 120)*power*mult;
    this.inFlight = true;
    this.held = false;
    this.spin = 12;
    this.trail = [];
  }

  update(dt){
    if(this.held || !this.inFlight) return;

    this.trailTimer+=dt;
    if(this.trailTimer>0.04){
      this.trail.push({x:this.pos.x, y:this.pos.y-this.z*0.5, a:1});
      if(this.trail.length>12) this.trail.shift();
      this.trailTimer=0;
    }
    this.trail.forEach(t=>t.a=Math.max(0,t.a-dt*2));

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.vz -= 320 * dt;  // gravity
    this.z += this.vz * dt;
    this.spin += (this.spin>0?-1:1)*20*dt;

    if(this.catchTimer>0){ this.catchTimer-=dt; if(this.catchTimer<=0) this.catchable=true; }

    if(this.z<=0){
      this.z=0;
      if(Math.abs(this.vz)>20){
        this.vz*=-0.4;
        this.vel.x*=0.6; this.vel.y*=0.6;
      } else {
        this.vz=0;
        this.vel.x*=0.85; this.vel.y*=0.85;
        if(Math.abs(this.vel.x)<5 && Math.abs(this.vel.y)<5){
          this.vel.x=0; this.vel.y=0;
          this.inFlight=false;
        }
      }
    }
  }

  draw(ctx){
    // trail
    this.trail.forEach(t=>{
      ctx.globalAlpha=t.a*0.4;
      ctx.fillStyle='#DEB887';
      ctx.beginPath();
      ctx.arc(t.x,t.y,3,0,Math.PI*2);
      ctx.fill();
    });
    ctx.globalAlpha=1;

    const drawY = this.pos.y - this.z*0.5;
    const scale = 0.6 + this.z*0.002;

    // shadow
    ctx.save();
    ctx.globalAlpha=Math.max(0.1,0.5-this.z*0.003);
    ctx.fillStyle='#000';
    ctx.beginPath();
    ctx.ellipse(this.pos.x, this.pos.y, 9*scale, 5, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=1;
    ctx.restore();

    // ball
    ctx.save();
    ctx.translate(this.pos.x, drawY);
    ctx.rotate(this.spin*0.1);
    ctx.scale(scale,scale);
    ctx.fillStyle='#8B4513';
    ctx.beginPath();
    ctx.ellipse(0,0,9,6,0.5,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle='#DEB887';
    ctx.lineWidth=1;
    for(let i=-1;i<=1;i++){
      ctx.beginPath();
      ctx.moveTo(-5,i*2); ctx.lineTo(5,i*2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ── SOUND SYSTEM (Web Audio API) ───────────────────────────
class SoundSystem {
  constructor(){
    this.ctx = null;
    this.enabled = false;
    try {
      this.ctx = new (window.AudioContext||window.webkitAudioContext)();
      this.enabled = true;
    } catch(e){}
  }

  _tone(freq,type,dur,vol=0.3,delay=0){
    if(!this.enabled) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.type=type; osc.frequency.value=freq;
      gain.gain.setValueAtTime(vol,this.ctx.currentTime+delay);
      gain.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+delay+dur);
      osc.start(this.ctx.currentTime+delay);
      osc.stop(this.ctx.currentTime+delay+dur);
    } catch(e){}
  }

  whistle(){
    this._tone(2200,'sine',0.3,0.4);
    this._tone(2600,'sine',0.2,0.3,0.2);
  }

  tackle(){
    if(!this.enabled) return;
    try {
      const buf=this.ctx.createBuffer(1,this.ctx.sampleRate*0.15,this.ctx.sampleRate);
      const data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=(Math.random()-0.5)*Math.pow(1-i/data.length,2);
      const src=this.ctx.createBufferSource();
      src.buffer=buf;
      const gain=this.ctx.createGain();
      src.connect(gain); gain.connect(this.ctx.destination);
      gain.gain.value=0.8;
      src.start();
    } catch(e){}
  }

  firstDown(){
    this._tone(440,'square',0.1,0.3);
    this._tone(550,'square',0.1,0.3,0.12);
    this._tone(660,'square',0.15,0.3,0.24);
  }

  touchdown(){
    const notes=[523,659,784,1047];
    notes.forEach((n,i)=>this._tone(n,'sawtooth',0.25,0.4,i*0.1));
  }

  pass(){
    this._tone(800,'triangle',0.08,0.2);
  }

  crowdReact(big=false){
    if(!this.enabled) return;
    try {
      const dur = big ? 1.5 : 0.5;
      const buf=this.ctx.createBuffer(1,this.ctx.sampleRate*dur,this.ctx.sampleRate);
      const data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=(Math.random()-0.5)*0.3*Math.pow(1-i/(data.length),0.5);
      const src=this.ctx.createBufferSource();
      src.buffer=buf;
      const gain=this.ctx.createGain();
      src.connect(gain); gain.connect(this.ctx.destination);
      gain.gain.value=big?0.6:0.25;
      src.start();
    } catch(e){}
  }

  fieldGoal(){
    const notes=[784,988,1175,1568];
    notes.forEach((n,i)=>this._tone(n,'sawtooth',0.3,0.4,i*0.08));
  }
}

// ── RENDERER ───────────────────────────────────────────────
class Renderer {
  constructor(canvas){
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d');
    this.W=CANVAS_W; this.H=CANVAS_H;
    canvas.width=this.W; canvas.height=this.H;
    this._crowdAnim=0;
    this._crowdColors=['#C62828','#1565C0','#2E7D32','#F57F17','#6A1B9A','#00838F'];
  }

  resize(){
    const scaleX = window.innerWidth/this.W;
    const scaleY = window.innerHeight/this.H;
    const scale = Math.min(scaleX,scaleY);
    this.canvas.style.width  = this.W*scale+'px';
    this.canvas.style.height = this.H*scale+'px';
    this.canvas.style.left   = (window.innerWidth  - this.W*scale)/2 + 'px';
    this.canvas.style.top    = (window.innerHeight - this.H*scale)/2 + 'px';
    this.canvas.style.position='absolute';
  }

  get ctx2(){ return this.ctx; }

  clear(){
    this.ctx.fillStyle=C.sky;
    this.ctx.fillRect(0,0,this.W,this.H);
  }

  drawBackground(){
    // Stadium background / stands
    this.ctx.fillStyle='#0E0E24';
    this.ctx.fillRect(0,0,this.W,90);
    this.ctx.fillRect(0,FIELD.y+FIELD.h,this.W,this.H-(FIELD.y+FIELD.h));

    // Side stands
    this.ctx.fillStyle='#0E0E24';
    this.ctx.fillRect(0,FIELD.y,FIELD.x,FIELD.h);
    this.ctx.fillRect(FIELD.x+FIELD.w,FIELD.y,this.W-(FIELD.x+FIELD.w),FIELD.h);

    // Crowd (animated dots)
    this._crowdAnim+=0.016;
    const crowdRows=4;
    for(let row=0;row<crowdRows;row++){
      // top stands
      for(let i=0;i<80;i++){
        const cc=this._crowdColors[(i*3+row)%this._crowdColors.length];
        const wave=Math.sin(i*0.5+this._crowdAnim+row)*2;
        this.ctx.fillStyle=cc;
        this.ctx.fillRect(FIELD.x+i*14.5+7,10+row*16+wave,11,12);
      }
      // bottom stands
      for(let i=0;i<80;i++){
        const cc=this._crowdColors[(i*5+row+3)%this._crowdColors.length];
        const wave=Math.sin(i*0.4+this._crowdAnim*1.2+row*1.5)*2;
        this.ctx.fillStyle=cc;
        this.ctx.fillRect(FIELD.x+i*14.5+7,FIELD.y+FIELD.h+10+row*16+wave,11,12);
      }
    }

    // Stadium lights
    this._drawLight(FIELD.x-20, FIELD.y-30);
    this._drawLight(FIELD.x+FIELD.w+20, FIELD.y-30);
    this._drawLight(FIELD.x+FIELD.w/2-100, FIELD.y-40);
    this._drawLight(FIELD.x+FIELD.w/2+100, FIELD.y-40);
  }

  _drawLight(x,y){
    const grad=this.ctx.createRadialGradient(x,y,2,x,y,80);
    grad.addColorStop(0,'rgba(255,255,200,0.15)');
    grad.addColorStop(1,'rgba(255,255,200,0)');
    this.ctx.fillStyle=grad;
    this.ctx.fillRect(x-80,y-80,160,160);
    this.ctx.fillStyle='#FFF9C4';
    this.ctx.fillRect(x-8,y-4,16,6);
  }

  drawField(game){
    const ctx=this.ctx;
    const F=FIELD;

    // Turf stripes (alternating)
    for(let i=0;i<10;i++){
      ctx.fillStyle = i%2===0 ? C.fieldGreen : C.fieldDark;
      ctx.fillRect(F.x+F.endzoneW+i*(F.w-2*F.endzoneW)/10, F.y,
                   (F.w-2*F.endzoneW)/10, F.h);
    }

    // End zones
    ctx.fillStyle=game.homeTeam.primary;
    ctx.fillRect(F.x, F.y, F.endzoneW, F.h);
    ctx.fillStyle=game.awayTeam.primary;
    ctx.fillRect(F.x+F.w-F.endzoneW, F.y, F.endzoneW, F.h);

    // Endzone text
    ctx.save();
    ctx.translate(F.x+F.endzoneW/2, F.y+F.h/2);
    ctx.rotate(-Math.PI/2);
    ctx.font='bold 16px Orbitron, monospace';
    ctx.fillStyle='rgba(255,255,255,0.7)';
    ctx.textAlign='center';
    ctx.fillText(game.homeTeam.name.toUpperCase(), 0, 6);
    ctx.restore();

    ctx.save();
    ctx.translate(F.x+F.w-F.endzoneW/2, F.y+F.h/2);
    ctx.rotate(Math.PI/2);
    ctx.font='bold 16px Orbitron, monospace';
    ctx.fillStyle='rgba(255,255,255,0.7)';
    ctx.textAlign='center';
    ctx.fillText(game.awayTeam.name.toUpperCase(), 0, 6);
    ctx.restore();

    // Yard lines
    ctx.strokeStyle='rgba(255,255,255,0.7)'; ctx.lineWidth=2;
    const playW = F.w - 2*F.endzoneW;
    for(let i=0;i<=10;i++){
      const x=F.x+F.endzoneW+i*playW/10;
      ctx.beginPath();
      ctx.moveTo(x,F.y); ctx.lineTo(x,F.y+F.h);
      ctx.stroke();
      // numbers
      if(i>0&&i<10){
        const yardNum=i<=5?i*10:(10-i)*10;
        ctx.fillStyle='rgba(255,255,255,0.6)';
        ctx.font='bold 14px Arial';
        ctx.textAlign='center';
        ctx.fillText(yardNum, x, F.y+26);
        ctx.fillText(yardNum, x, F.y+F.h-12);
      }
    }

    // Hash marks
    ctx.strokeStyle='rgba(255,255,255,0.4)'; ctx.lineWidth=1.5;
    const hTop = F.y + F.h*0.35;
    const hBot = F.y + F.h*0.65;
    for(let i=0;i<=50;i++){
      const x=F.x+F.endzoneW+i*playW/50;
      ctx.beginPath(); ctx.moveTo(x,hTop-6); ctx.lineTo(x,hTop+6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x,hBot-6); ctx.lineTo(x,hBot+6); ctx.stroke();
    }

    // Goal posts
    this._drawGoalPost(ctx, F.x+F.endzoneW-10, F.y+F.h/2, -1);
    this._drawGoalPost(ctx, F.x+F.w-F.endzoneW+10, F.y+F.h/2, 1);

    // Scrimmage line
    if(game.phase==='offense'||game.phase==='play'){
      const scrX = this._yardToX(game.ballYard);
      ctx.strokeStyle='rgba(255,255,100,0.8)'; ctx.lineWidth=3;
      ctx.setLineDash([8,4]);
      ctx.beginPath(); ctx.moveTo(scrX,F.y); ctx.lineTo(scrX,F.y+F.h); ctx.stroke();
      ctx.setLineDash([]);

      // First down marker
      const fdYard = game.ballYard + 10 * (game.possession==='home'?1:-1);
      if(fdYard>=0&&fdYard<=100){
        const fdX=this._yardToX(fdYard);
        ctx.strokeStyle='rgba(255,100,50,0.8)'; ctx.lineWidth=3;
        ctx.setLineDash([8,4]);
        ctx.beginPath(); ctx.moveTo(fdX,F.y); ctx.lineTo(fdX,F.y+F.h); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  _drawGoalPost(ctx,x,y,dir){
    ctx.strokeStyle='#FFD700'; ctx.lineWidth=4;
    // upright
    ctx.beginPath(); ctx.moveTo(x,y+20); ctx.lineTo(x,y-90); ctx.stroke();
    // crossbar
    ctx.beginPath(); ctx.moveTo(x,y-50); ctx.lineTo(x+dir*40,y-50); ctx.stroke();
    // arms
    ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(x+dir*40,y-50); ctx.lineTo(x+dir*40,y-90); ctx.stroke();
    // second arm
    const offset=dir*60;
    ctx.beginPath(); ctx.moveTo(x,y-50); ctx.lineTo(x+offset,y-50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+offset,y-50); ctx.lineTo(x+offset,y-90); ctx.stroke();
  }

  _yardToX(yard){
    const playW = FIELD.w - 2*FIELD.endzoneW;
    return FIELD.x + FIELD.endzoneW + (yard/100)*playW;
  }

  drawPlayers(players, ball){
    // Sort by Y for depth
    const sorted = [...players].sort((a,b)=>a.pos.y-b.pos.y);
    sorted.forEach(p=>p.draw(this.ctx));
    // draw ball last if in flight
    if(ball) ball.draw(this.ctx);
  }

  drawRoutes(players){
    players.filter(p=>p.route&&p.team==='home').forEach(p=>{
      if(!p.route || p.route.length===0) return;
      this.ctx.strokeStyle='rgba(100,200,255,0.4)';
      this.ctx.lineWidth=1.5;
      this.ctx.setLineDash([4,4]);
      this.ctx.beginPath();
      this.ctx.moveTo(p.pos.x,p.pos.y);
      p.route.slice(p.routeIdx).forEach(pt=>this.ctx.lineTo(pt.x,pt.y));
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    });
  }

  drawParticles(ps){ ps.draw(this.ctx); }

  drawPassArc(from,to){
    if(!from||!to) return;
    this.ctx.strokeStyle='rgba(255,255,255,0.3)';
    this.ctx.lineWidth=2;
    this.ctx.setLineDash([5,5]);
    this.ctx.beginPath();
    const cx=(from.x+to.x)/2;
    const cy=(from.y+to.y)/2-60;
    this.ctx.moveTo(from.x,from.y);
    this.ctx.quadraticCurveTo(cx,cy,to.x,to.y);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  drawFieldGoalArc(from, targetX, targetY){
    this.ctx.strokeStyle='rgba(255,215,0,0.4)';
    this.ctx.lineWidth=2;
    this.ctx.setLineDash([6,4]);
    const cx=(from.x+targetX)/2;
    const cy=Math.min(from.y,targetY)-120;
    this.ctx.beginPath();
    this.ctx.moveTo(from.x,from.y);
    this.ctx.quadraticCurveTo(cx,cy,targetX,targetY);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }
}

// ── AI CONTROLLER ──────────────────────────────────────────
class AIController {
  constructor(game){ this.game=game; }

  assignRoutes(players, playId, possession){
    const dir = possession==='home' ? 1 : -1;
    players.filter(p=>p.team===possession&&p.role!=='QB'&&p.role!=='K').forEach((p,i)=>{
      switch(playId){
        case 'hb_run':    p.route=this._runRoute(p,dir,'middle'); break;
        case 'sweep':     p.route=this._runRoute(p,dir,i%2===0?'outside_r':'outside_l'); break;
        case 'short_pass':p.route=this._passRoute(p,dir,'slant'); break;
        case 'long_bomb': p.route=this._passRoute(p,dir,'go'); break;
        case 'screen':    p.route=this._passRoute(p,dir,'flat'); break;
        case 'bootleg':   p.route=this._runRoute(p,dir,'bootleg'); break;
        default:          p.route=this._passRoute(p,dir,'curl'); break;
      }
      p.routeIdx=0;
    });
  }

  _runRoute(p,dir,type){
    const x=p.pos.x,y=p.pos.y;
    switch(type){
      case 'middle': return [{x:x+dir*80,y},{x:x+dir*200,y}];
      case 'outside_r': return [{x:x+dir*40,y:y+50},{x:x+dir*200,y:y+50}];
      case 'outside_l': return [{x:x+dir*40,y:y-50},{x:x+dir*200,y:y-50}];
      case 'bootleg': return [{x:x+dir*30,y:y-60},{x:x+dir*160,y:y-60}];
      default: return [{x:x+dir*120,y}];
    }
  }

  _passRoute(p,dir,type){
    const x=p.pos.x,y=p.pos.y;
    switch(type){
      case 'go':    return [{x:x+dir*30,y},{x:x+dir*300,y}];
      case 'slant': return [{x:x+dir*40,y},{x:x+dir*150,y:y+dir*60}];
      case 'curl':  return [{x:x+dir*120,y},{x:x+dir*80,y}];
      case 'flat':  return [{x:x+dir*30,y:y+80},{x:x+dir*80,y:y+80}];
      case 'out':   return [{x:x+dir*100,y},{x:x+dir*100,y:y+90}];
      default:      return [{x:x+dir*150,y}];
    }
  }

  updateOffensivePlayers(players, ball, dt){
    players.filter(p=>!p.isHuman&&p.team==='home').forEach(p=>{
      if(p.state==='tackled'||p.state==='celebrating') return;
      if(p.hasBall){ this._runWithBall(p,dt); return; }
      if(p.route&&p.route.length>0){
        const wp=p.route[p.routeIdx];
        const d=p.pos.dist(new Vec2(wp.x,wp.y));
        if(d<15){ p.routeIdx=Math.min(p.routeIdx+1,p.route.length-1); }
        const dx=wp.x-p.pos.x, dy=wp.y-p.pos.y;
        p.applyForce(dx,dy,false);
      }
    });
  }

  _runWithBall(p,dt){
    // Sprint toward end zone
    const dir=p.team==='home'?1:-1;
    const tx=FIELD.x+FIELD.w;
    const dx=tx-p.pos.x, dy=FIELD.y+FIELD.h/2-p.pos.y;
    p.applyForce(dx,dy,true);
  }

  updateDefensivePlayers(players, ballCarrier, ball, dt, defensePlan){
    const defense=players.filter(p=>!p.isHuman&&p.team==='away');
    defense.forEach((p,i)=>{
      if(p.state==='tackled'||p.state==='celebrating') return;
      if(ballCarrier){
        // Chase ball carrier
        const dx=ballCarrier.pos.x-p.pos.x;
        const dy=ballCarrier.pos.y-p.pos.y;
        const d=Math.hypot(dx,dy);
        const urgent=d<150;
        p.applyForce(dx,dy,urgent);
      } else if(ball&&ball.inFlight){
        // Try to intercept or cover
        const dx=ball.pos.x-p.pos.x;
        const dy=ball.pos.y-p.pos.y;
        p.applyForce(dx,dy,true);
      } else {
        // Zone or man coverage — move to zone positions
        const zoneX = FIELD.x+FIELD.endzoneW+(0.3+i*0.12)*( FIELD.w-2*FIELD.endzoneW);
        const zoneY = FIELD.y+FIELD.h*0.2+(i%3)*( FIELD.h*0.3);
        const dx=zoneX-p.pos.x, dy=zoneY-p.pos.y;
        if(Math.hypot(dx,dy)>20) p.applyForce(dx,dy,false);
      }
    });
  }

  pickBestReceiver(qb, receivers, ball){
    let best=null, bestScore=-Infinity;
    receivers.forEach(r=>{
      if(r===qb||r.role==='K') return;
      const d=qb.pos.dist(r.pos);
      // prefer mid-range, open receivers
      const score = 1/(d+1)*300 + Math.random()*50;
      if(score>bestScore){ bestScore=score; best=r; }
    });
    return best;
  }
}

// ── GAME STATE MACHINE ─────────────────────────────────────
class GameState {
  constructor(){
    this.quarter=1;
    this.gameClock=15*60;      // seconds
    this.playClock=25;
    this.possession='home';
    this.down=1;
    this.toGo=10;
    this.ballYard=25;          // yards from home end zone
    this.homeScore=0;
    this.awayScore=0;
    this.phase='play_select';  // play_select|huddle|snap|play|kickoff|punt|fg|xp|done
    this.selectedPlay=null;
    this.timeouts={home:3,away:3};
    this.stats={
      homeRushYds:0, homePassYds:0, homeTD:0, homeInts:0,
      awayRushYds:0, awayPassYds:0, awayTD:0, awayInts:0,
    };
    this.isTwoMinuteWarning=false;
    this.homeTeam=TEAMS[0];
    this.awayTeam=TEAMS[1];
    this.homeTimeoutsUsed=0;
    this.awayTimeoutsUsed=0;
  }
}

// ── FORMATION BUILDER ──────────────────────────────────────
function buildFormation(game, phase){
  const players=[];
  const F=FIELD;
  const midX=F.x+F.endzoneW+(game.state.ballYard/100)*(F.w-2*F.endzoneW);
  const midY=F.y+F.h/2;
  const homeDir=1; const awayDir=-1;

  let id=0;
  const make=(team,role,x,y,number,isHuman)=>{
    const t=team==='home'?game.homeTeam:game.awayTeam;
    return new Player({
      id:id++, x,y, team, role, number, isHuman,
      colors:{primary:t.primary,secondary:t.secondary,helmet:t.primary},
      facing:team==='home'?1:-1,
    });
  };

  if(phase==='offense'||phase==='play'){
    const s=game.state;
    const pos=s.possession;
    const off=pos==='home';
    const dir=off?homeDir:awayDir;
    const ox=midX+(off?-30:30);

    // Offense
    if(off){
      // QB (human controlled)
      players.push(make('home','QB',ox-60,midY,  7,  true));
      players.push(make('home','RB',ox-120,midY, 28, false));
      players.push(make('home','WR',ox+80,midY-120,81,false));
      players.push(make('home','WR',ox+80,midY+120,85,false));
      players.push(make('home','TE',ox-10,midY-60,88,false));
      // OL
      for(let i=0;i<5;i++) players.push(make('home','OL',ox-30,midY-80+i*40,i+50+60,false));
    } else {
      // Away offense (AI controlled)
      players.push(make('away','QB',ox+60,midY,  7,false));
      players.push(make('away','RB',ox+120,midY, 28,false));
      players.push(make('away','WR',ox-80,midY-120,81,false));
      players.push(make('away','WR',ox-80,midY+120,85,false));
      players.push(make('away','TE',ox+10,midY-60,88,false));
      for(let i=0;i<5;i++) players.push(make('away','OL',ox+30,midY-80+i*40,i+50+60,false));
    }

    // Defense (opposite team)
    const def=off?'away':'home';
    const dx=off?midX+50:midX-50;
    players.push(make(def,'DE',dx,midY-60,  99,false));
    players.push(make(def,'DE',dx,midY+60,  90,false));
    players.push(make(def,'LB',dx+40*awayDir,midY-30,54,false));
    players.push(make(def,'LB',dx+40*awayDir,midY+30,55,false));
    players.push(make(def,'CB',dx+100*awayDir,midY-110,21,false));
    players.push(make(def,'CB',dx+100*awayDir,midY+110,22,false));
    players.push(make(def,'S', dx+150*awayDir,midY-60,32,false));
    players.push(make(def,'S', dx+150*awayDir,midY+60,33,false));
    if(off){
      // DL
      for(let i=0;i<3;i++) players.push(make('away','DE',dx,midY-60+i*60,70+i,false));
    }
  }

  if(phase==='kickoff'){
    // Kicker
    players.push(make('home','K',F.x+F.endzoneW+10,midY,1,true));
    for(let i=0;i<4;i++){
      players.push(make('home','OL',F.x+F.endzoneW+10,midY-80+i*53,10+i,false));
      players.push(make('home','OL',F.x+F.endzoneW+10,midY+27+i*53,15+i,false));
    }
    // Returner
    players.push(make('away','WR',F.x+F.w-F.endzoneW-60,midY,10,false));
    for(let i=0;i<4;i++){
      players.push(make('away','OL',F.x+F.w-F.endzoneW-200,midY-80+i*53,60+i,false));
    }
  }

  return players;
}

// ── MAIN GAME CLASS ────────────────────────────────────────
class Game {
  constructor(){
    this.canvas=document.getElementById('gameCanvas');
    this.renderer=new Renderer(this.canvas);
    this.particles=new ParticleSystem();
    this.sound=new SoundSystem();
    this.ai=new AIController(this);
    this.state=new GameState();
    this.players=[];
    this.ball=new Football();
    this.qb=null;
    this.ballCarrier=null;
    this.targetReceiver=null;
    this.keys={};
    this.prevKeys={};
    this.mousePos={x:0,y:0};
    this.phase='title';
    this.playPhase='idle';  // idle|snap|throw|catch|run|tackle
    this.passAimX=0; this.passAimY=0;
    this.passCharging=false;
    this.passCharge=0;
    this.playClock=25;
    this.playClockTimer=0;
    this.notifTimer=0;
    this.tdTimer=0;
    this.isTDShowing=false;
    this.selectedPlay=null;
    this.prevFromPause=false;
    this.fps=0;
    this.fpsTimer=0;
    this.lastTime=0;
    this.homeTeam=TEAMS[0];
    this.awayTeam=TEAMS[1];
    this.homeScore=0;
    this.awayScore=0;
    this.quarter=1;
    this.gameClock=15*60;
    this.possession='home';
    this.down=1;
    this.toGo=10;
    this.ballYard=25;
    this.gamePhase='play_select';
    this.defensePlay=null;
    this.homeTeamPicked=false;
    this.awayTeamPicked=false;
    this.teamSelectStep=0;
    this.tempHomeTeam=null;
    this.inputScale={x:1,y:1};
    this.stats={
      homeRushYds:0,homePassYds:0,homeTD:0,homeInts:0,
      awayRushYds:0,awayPassYds:0,awayTD:0,awayInts:0,
    };
    this._setupInput();
    this._buildTeamGrid();
    this.renderer.resize();
    window.addEventListener('resize',()=>this.renderer.resize());
    this._updateInputScale();
    requestAnimationFrame(t=>this._loop(t));
  }

  _updateInputScale(){
    const rect=this.canvas.getBoundingClientRect();
    this.inputScale.x=CANVAS_W/rect.width;
    this.inputScale.y=CANVAS_H/rect.height;
  }

  _setupInput(){
    document.addEventListener('keydown',e=>{
      this.keys[e.key]=true;
      if(e.key==='Escape'&&this.phase==='game') this._togglePause();
      if(e.key==='Enter'||e.key===' '){
        if(this.gamePhase==='play_select'){
          // snap with first play if none selected
          if(!this.selectedPlay) this.selectedPlay=PLAYS.offense[0];
          this._startPlay();
        } else if(this.gamePhase==='snap'){
          this._snapBall();
        } else if(this.gamePhase==='play'&&this.passCharging){
          this._throwPass();
        }
        e.preventDefault();
      }
      // 1-6 play hotkeys
      if(this.gamePhase==='play_select'){
        const idx=parseInt(e.key)-1;
        if(idx>=0&&idx<6){
          this.selectedPlay=PLAYS.offense[idx];
          this.highlightPlay(idx);
          this._startPlay();
        }
      }
    });
    document.addEventListener('keyup',e=>{ this.keys[e.key]=false; });
    document.addEventListener('mousemove',e=>{
      this._updateInputScale();
      const rect=this.canvas.getBoundingClientRect();
      this.mousePos.x=(e.clientX-rect.left)*this.inputScale.x;
      this.mousePos.y=(e.clientY-rect.top)*this.inputScale.y;
    });
  }

  // ── SCREEN MANAGEMENT ──
  showScreen(id){
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    const el=document.getElementById(id);
    if(el) el.classList.remove('hidden');
    if(id==='titleScreen') this.phase='title';
    if(id==='teamSelectScreen'){
      this.teamSelectStep=0;
      this.tempHomeTeam=null;
      document.getElementById('selectingLabel').textContent='SELECT HOME TEAM';
      document.querySelectorAll('.team-card').forEach(c=>c.classList.remove('picked'));
    }
  }

  showNotImplMsg(){
    this.showNotif('COMING SOON!');
  }

  _buildTeamGrid(){
    const grid=document.getElementById('teamGrid');
    grid.innerHTML='';
    TEAMS.forEach((t,i)=>{
      const card=document.createElement('div');
      card.className='team-card'; card.dataset.idx=i;
      card.innerHTML=`<div class="team-logo">${t.logo}</div><div class="team-city">${t.city}</div><div class="team-title">${t.name}</div>`;
      card.onclick=()=>this._onTeamPick(i,card);
      grid.appendChild(card);
    });
  }

  _onTeamPick(idx,card){
    document.querySelectorAll('.team-card').forEach(c=>c.classList.remove('picked'));
    card.classList.add('picked');
    if(this.teamSelectStep===0){
      this.tempHomeTeam=TEAMS[idx];
      this.teamSelectStep=1;
      document.getElementById('selectingLabel').textContent='SELECT AWAY TEAM';
    } else {
      this.homeTeam=this.tempHomeTeam;
      this.awayTeam=TEAMS[idx];
    }
  }

  startExhibition(){
    if(!this.homeTeam||!this.awayTeam){ this.showNotif('PICK BOTH TEAMS!'); return; }
    if(this.homeTeam===this.awayTeam){ this.showNotif('PICK DIFFERENT TEAMS!'); return; }
    this._initGame();
    this.showScreen('none');
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    this.phase='game';
    this._updateHUD();
  }

  showPractice(){
    this.homeTeam=TEAMS[0]; this.awayTeam=TEAMS[5];
    this._initGame();
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    this.phase='game';
    this.showNotif('PRACTICE MODE');
    this._updateHUD();
  }

  _initGame(){
    this.homeScore=0; this.awayScore=0;
    this.quarter=1; this.gameClock=15*60;
    this.possession='home'; this.down=1; this.toGo=10;
    this.ballYard=35;
    this.stats={homeRushYds:0,homePassYds:0,homeTD:0,homeInts:0,
                awayRushYds:0,awayPassYds:0,awayTD:0,awayInts:0};
    this.gamePhase='play_select';
    this._setupFormation();
    this._showPlaySelect();
    this._updateHUD();
    this._updateFieldPos();
    document.getElementById('hudHomeName').textContent=this.homeTeam.name.toUpperCase();
    document.getElementById('hudAwayName').textContent=this.awayTeam.name.toUpperCase();
  }

  _setupFormation(){
    this.players=buildFormation(this,'offense');
    this.qb=this.players.find(p=>p.isHuman&&p.role==='QB');
    this.ballCarrier=this.qb;
    if(this.qb) this.qb.hasBall=true;
    this.ball.pos=this.qb?this.qb.pos.clone():new Vec2(FIELD.x+FIELD.w/2,FIELD.y+FIELD.h/2);
    this.ball.inFlight=false;
    this.ball.held=true;
    this.targetReceiver=null;
    this.passCharging=false;
    this.passCharge=0;
    this.playPhase='idle';
  }

  _setupKickoff(){
    this.players=buildFormation(this,'kickoff');
    const kicker=this.players.find(p=>p.role==='K');
    this.qb=kicker;
    this.ballCarrier=kicker;
    if(kicker){ kicker.hasBall=true; }
    this.ball.pos=kicker?kicker.pos.clone():new Vec2(FIELD.x+FIELD.endzoneW+20,FIELD.y+FIELD.h/2);
    this.ball.held=true;
    this.gamePhase='kickoff';
    this._updateHUD();
    this._updateFieldPos();
    this.showNotif('KICKOFF!');
  }

  // ── PLAY SELECT ──
  _showPlaySelect(){
    const plays=PLAYS.offense;
    const grid=document.getElementById('playGrid');
    grid.innerHTML='';
    plays.forEach((play,i)=>{
      const card=document.createElement('div');
      card.className='play-card'; card.id=`play_${i}`;
      card.innerHTML=`<div class="play-icon">${play.icon}</div>
        <div class="play-name">${play.name}</div>
        <div class="play-desc">${play.desc}</div>`;
      card.onclick=()=>{ this.selectedPlay=play; this.highlightPlay(i); setTimeout(()=>this._startPlay(),200); };
      grid.appendChild(card);
    });
    const title=this.possession==='home'?
      `${this.down}${['ST','ND','RD','TH'][Math.min(this.down-1,3)]} & ${this.toGo} — SELECT PLAY`:
      'DEFENSE IS CALLING A PLAY...';
    document.getElementById('playSelectTitle').textContent=title;
    document.getElementById('playSelectScreen').classList.remove('hidden');
    this.gamePhase='play_select';
    this.playClock=25;
  }

  highlightPlay(idx){
    document.querySelectorAll('.play-card').forEach(c=>c.classList.remove('selected'));
    const el=document.getElementById(`play_${idx}`);
    if(el) el.classList.add('selected');
  }

  cancelPlaySelect(){
    // timeout used
    const team=this.possession;
    if(this.stats[team+'TimeoutsUsed']<3){
      this.stats[team+'TimeoutsUsed']=(this.stats[team+'TimeoutsUsed']||0)+1;
      this.showNotif('TIMEOUT CALLED');
    }
  }

  _startPlay(){
    if(!this.selectedPlay) this.selectedPlay=PLAYS.offense[0];
    document.getElementById('playSelectScreen').classList.add('hidden');
    this.gamePhase='snap';
    this._setupFormation();
    this.ai.assignRoutes(this.players, this.selectedPlay.id, this.possession==='home'?'home':'away');
    this.defensePlay=PLAYS.defense[Math.floor(Math.random()*PLAYS.defense.length)];
    this.showNotif(this.selectedPlay.name+' ▶');
    this.playClock=25;
    this.playClockTimer=0;
    setTimeout(()=>{
      if(this.gamePhase==='snap') this.showNotif('PRESS SPACE TO SNAP');
    },600);
  }

  _snapBall(){
    if(this.gamePhase!=='snap') return;
    this.gamePhase='play';
    this.playPhase='snap';
    this.sound.crowdReact(false);
    // start play clock countdown
    this.playClockTimer=40;
  }

  _throwPass(){
    if(!this.qb||this.qb.hasBall===false) return;
    // Find target receiver near mouse or auto-pick best
    const receivers=this.players.filter(p=>p.team===this.possession&&p.role!=='QB'&&p.role!=='K'&&p.role!=='OL');
    let target=this.targetReceiver;
    if(!target||target.state==='tackled'){
      target=this.ai.pickBestReceiver(this.qb,receivers,this.ball);
    }
    if(!target) return;
    this.qb.hasBall=false;
    this.ballCarrier=null;
    this.targetReceiver=target;
    this.ball.throw(this.qb.pos.clone(), target.pos.clone(), 1.0);
    this.sound.pass();
    this.passCharging=false;
    this.passCharge=0;
    // route markers update
    this.showNotif(null);
  }

  _kickFieldGoal(){
    const kicker=this.players.find(p=>p.role==='K'||p.role==='QB');
    if(!kicker) return;
    const goalpostX=this.possession==='home'
      ? FIELD.x+FIELD.w-FIELD.endzoneW+10
      : FIELD.x+FIELD.endzoneW-10;
    const goalpostY=FIELD.y+FIELD.h/2;
    const dist=Math.abs(goalpostX-kicker.pos.x);
    const maxRange=500;
    const success=dist<maxRange&&Math.random()>dist/maxRange*0.9;
    kicker.hasBall=false;
    if(this.ballCarrier===kicker) this.ballCarrier=null;
    this.ball.kick(kicker.pos.clone(),new Vec2(goalpostX,goalpostY-60),1.2);
    this.sound.fieldGoal();
    setTimeout(()=>{
      if(success){
        if(this.possession==='home') this.homeScore+=3; else this.awayScore+=3;
        this.showTD('FIELD GOAL! +3');
        this.sound.crowdReact(true);
        this._updateHUD();
        setTimeout(()=>this._nextPossession(true),2500);
      } else {
        this.showNotif('NO GOOD! TURNOVER ON DOWNS');
        this.sound.tackle();
        setTimeout(()=>this._turnoverOnDowns(),1500);
      }
    },1800);
  }

  // ── MAIN LOOP ──
  _loop(ts){
    requestAnimationFrame(t=>this._loop(t));
    const dt=Math.min((ts-this.lastTime)/1000, 0.05);
    this.lastTime=ts;

    this.fpsTimer+=dt;
    if(this.fpsTimer>1){ this.fps=Math.round(1/dt); this.fpsTimer=0; }

    if(this.phase==='game'){
      this._update(dt);
      this._render();
    } else {
      this.renderer.clear();
      this.renderer.drawBackground();
    }

    this._updateTimers(dt);
  }

  _update(dt){
    if(this.gamePhase==='paused') return;

    // Play clock
    if(this.gamePhase==='play'){
      this.playClockTimer=Math.max(0,this.playClockTimer-dt);
      this.playClock=Math.ceil(this.playClockTimer);
      const pBar=document.getElementById('playClockBar');
      if(pBar) pBar.style.width=(this.playClockTimer/40*100)+'%';
      const pClk=document.getElementById('hudPlayClock');
      if(pClk){
        pClk.textContent=this.playClock;
        pClk.classList.toggle('urgent',this.playClock<=10);
      }
      if(this.playClockTimer<=0) this._endPlay();

      // Game clock
      this.gameClock-=dt*1.5;
      if(this.gameClock<=0){
        this.gameClock=0;
        this._endQuarter();
      }
      this._updateHUDClock();
    }

    // Update ball
    this.ball.update(dt);

    // Update players
    this._handleInput(dt);
    this.players.forEach(p=>p.update(dt,this));
    this.ai.updateOffensivePlayers(this.players,this.ball,dt);
    if(this.gamePhase==='play'||this.gamePhase==='kickoff'){
      this.ai.updateDefensivePlayers(this.players,this.ballCarrier,this.ball,dt,this.defensePlay);
    }

    // Physics checks
    if(this.gamePhase==='play'||this.gamePhase==='kickoff'){
      this._checkCatches(dt);
      this._checkTackles(dt);
      this._checkBoundaries();
      this._checkTouchdown();
    }

    // Pass aim
    if(this.passCharging&&this.qb){
      this.passAimX=this.mousePos.x;
      this.passAimY=this.mousePos.y;
    }

    // Particles
    this.particles.update(dt);
  }

  _handleInput(dt){
    if(!this.qb||this.gamePhase==='play_select'||this.gamePhase==='paused') return;
    const k=this.keys;
    const sprint=k['Shift'];
    let dx=0,dy=0;
    if(k['ArrowLeft']||k['a']||k['A']) dx-=1;
    if(k['ArrowRight']||k['d']||k['D']) dx+=1;
    if(k['ArrowUp']||k['w']||k['W']) dy-=1;
    if(k['ArrowDown']||k['s']||k['S']) dy+=1;

    if(this.gamePhase==='snap'){
      // Can move QB pre-snap
      this.qb.applyForce(dx,dy,sprint);
      if(k[' ']||k['Enter']) this._snapBall();
    } else if(this.gamePhase==='play'){
      if(this.ballCarrier===this.qb){
        // QB has ball — move and optionally throw
        this.qb.applyForce(dx,dy,sprint);
        // Tab cycles target receiver
        if(k['Tab']){
          k['Tab']=false;
          this._cycleReceiver();
        }
        // Space = throw
        if(k[' ']&&!k['_prevSpace']){
          this._throwPass();
        }
        k['_prevSpace']=k[' '];
        // Z = dive
        if(k['z']||k['Z']){
          if(this.qb.state!=='diving'){
            this.qb.state='diving'; this.qb.stateTimer=0.4;
            this.qb.vel.x+=this.qb.facing*120; this.qb.vel.y+=dy*60;
          }
        }
        // X = stiff arm / spin
        if(k['x']||k['X']){
          this.qb.vel.x+=this.qb.facing*80;
          this.particles.burst(this.qb.pos.x,this.qb.pos.y,5,60,'#FFD700',0.4);
        }
      } else if(!this.ball.inFlight){
        // RB running — control switched
        const rb=this.players.find(p=>p.hasBall&&p.team===this.possession);
        if(rb&&rb.isHuman){
          rb.applyForce(dx,dy,sprint);
          if((k['z']||k['Z'])&&rb.state!=='diving'){
            rb.state='diving'; rb.stateTimer=0.4;
            rb.vel.x+=rb.facing*120;
          }
        }
      }
    } else if(this.gamePhase==='kickoff'){
      this.qb.applyForce(dx,dy,sprint);
      if(k[' ']||k['Enter']){
        // Kick it!
        const target=new Vec2(FIELD.x+FIELD.w-FIELD.endzoneW+50, FIELD.y+FIELD.h/2);
        if(this.qb.hasBall){
          this.qb.hasBall=false;
          this.ballCarrier=null;
          this.ball.kick(this.qb.pos.clone(),target,1.4,true);
          this.sound.crowdReact(true);
          this.showNotif('KICKOFF!');
          // find returner
          const returner=this.players.find(p=>p.team==='away'&&p.role==='WR');
          if(returner) this.targetReceiver=returner;
        }
      }
    }
  }

  _cycleReceiver(){
    const recs=this.players.filter(p=>p.team===this.possession&&p.role!=='QB'&&p.role!=='K'&&p.role!=='OL');
    if(!recs.length) return;
    const cur=recs.indexOf(this.targetReceiver);
    this.targetReceiver=recs[(cur+1)%recs.length];
  }

  _checkCatches(dt){
    if(!this.ball.inFlight||!this.ball.catchable) return;
    const allPlayers=this.players;
    allPlayers.forEach(p=>{
      if(p.state==='tackled') return;
      const d=p.pos.dist(this.ball.pos);
      if(d<p.catchRadius){
        // Catch!
        this.ball.inFlight=false;
        this.ball.held=true;
        p.hasBall=true;
        this.ballCarrier=p;
        if(p.team===this.possession){
          // Completion
          const yds=Math.abs(p.pos.x-this._yardToX(this.ballYard))/((FIELD.w-2*FIELD.endzoneW)/100);
          if(p.team==='home') this.stats.homePassYds+=Math.round(yds);
          else this.stats.awayPassYds+=Math.round(yds);
          this.particles.burst(p.pos.x,p.pos.y,12,80,'#4FC3F7',0.6);
          this.sound.crowdReact(false);
          this.showNotif('CAUGHT!');
          // Make this player human-controllable
          p.isHuman=true;
        } else {
          // Interception
          if(this.possession==='home') this.stats.homeInts++;
          else this.stats.awayInts++;
          this.particles.burst(p.pos.x,p.pos.y,20,100,'#F44336',0.8);
          this.sound.crowdReact(true);
          this.showNotif('INTERCEPTION!');
          this._turnover();
        }
      }
    });
  }

  _checkTackles(dt){
    if(!this.ballCarrier||this.ballCarrier.state==='tackled') return;
    const defenders=this.players.filter(p=>p.team!==this.possession);
    defenders.forEach(d=>{
      if(d.state==='tackled') return;
      const dist=d.pos.dist(this.ballCarrier.pos);
      if(dist<d.tackleRadius+10){
        // Tackle!
        const carrier=this.ballCarrier;
        carrier.tackle(d);
        carrier.hasBall=false;
        this.ball.held=false;
        this.ball.inFlight=false;
        this.ball.pos=carrier.pos.clone();
        this.ball.vel.x=0; this.ball.vel.y=0;
        d.state='tackled'; d.stateTimer=0.5;
        this.particles.burst(carrier.pos.x,carrier.pos.y,10,60,'#FF7043',0.5);
        this.sound.tackle();
        this.sound.crowdReact(false);
        // Compute yards gained
        const yardsGained=this._computeYardsGained(carrier.pos.x);
        this.ballCarrier=null;
        this.showNotif(`TACKLE! +${Math.max(0,yardsGained)} YDS`);
        setTimeout(()=>this._afterTackle(yardsGained,carrier.pos.clone()),800);
      }
    });
  }

  _computeYardsGained(playerX){
    const lineX=this._yardToX(this.ballYard);
    const dir=this.possession==='home'?1:-1;
    const pixelGain=(playerX-lineX)*dir;
    return Math.round(pixelGain/((FIELD.w-2*FIELD.endzoneW)/100));
  }

  _afterTackle(yardsGained, pos){
    const yards=Math.max(-15, Math.min(yardsGained,100));
    if(this.possession==='home'){
      this.ballYard=Math.max(1,Math.min(99,this.ballYard+yards));
      this.stats.homeRushYds+=Math.max(0,yards);
    } else {
      this.ballYard=Math.max(1,Math.min(99,this.ballYard-yards));
      this.stats.awayRushYds+=Math.max(0,yards);
    }
    this.toGo-=Math.max(0,yards);
    if(this.toGo<=0){
      // First down
      this.down=1; this.toGo=10;
      this.sound.firstDown();
      this.showNotif('FIRST DOWN!');
      setTimeout(()=>this._nextPlay(),1200);
    } else if(this.down>=4){
      // Turnover on downs (auto-punt for simplicity)
      this.showNotif('4TH DOWN — TURNOVER!');
      setTimeout(()=>this._turnoverOnDowns(),1500);
    } else {
      this.down++;
      setTimeout(()=>this._nextPlay(),1000);
    }
    this._updateHUD();
    this._updateFieldPos();
  }

  _checkBoundaries(){
    if(!this.ballCarrier) return;
    const p=this.ballCarrier;
    if(p.pos.x<FIELD.x||p.pos.x>FIELD.x+FIELD.w||
       p.pos.y<FIELD.y||p.pos.y>FIELD.y+FIELD.h){
      const yardsGained=this._computeYardsGained(p.pos.x);
      p.hasBall=false; p.state='tackled'; p.stateTimer=0.6;
      this.ball.inFlight=false;
      this.ball.pos=p.pos.clone();
      this.ballCarrier=null;
      this.showNotif('OUT OF BOUNDS');
      setTimeout(()=>this._afterTackle(yardsGained,p.pos.clone()),600);
    }
  }

  _checkTouchdown(){
    if(!this.ballCarrier||this.ballCarrier.state==='tackled') return;
    const p=this.ballCarrier;
    const isHome=p.team==='home';
    const isScoring=(isHome&&p.pos.x>FIELD.x+FIELD.w-FIELD.endzoneW)||
                    (!isHome&&p.pos.x<FIELD.x+FIELD.endzoneW);
    if(isScoring){
      p.hasBall=false;
      this.ball.inFlight=false;
      this.ball.pos=p.pos.clone();
      this.ballCarrier=null;
      p.celebrate();
      if(isHome){ this.homeScore+=6; this.stats.homeTD++; }
      else       { this.awayScore+=6; this.stats.awayTD++; }
      this._updateHUD();
      this.showTD('TOUCHDOWN! +6');
      this.sound.touchdown();
      this.sound.crowdReact(true);
      this.particles.confetti(p.pos.x,p.pos.y,80);
      setTimeout(()=>this._afterTouchdown(isHome),3000);
    }

    // Check ball in flight for TD
    if(this.ball.inFlight&&this.ball.catchable){
      const bx=this.ball.pos.x;
      if(bx<FIELD.x||bx>FIELD.x+FIELD.w){
        this.ball.inFlight=false;
        this.showNotif('INCOMPLETE');
        this._afterIncomplete();
      }
    }
  }

  _afterTouchdown(isHome){
    this.hideTD();
    // Extra point attempt (auto-success 95%)
    const xpGood=Math.random()<0.95;
    if(xpGood){
      if(isHome) this.homeScore++; else this.awayScore++;
      this.showNotif('EXTRA POINT GOOD! +1');
      this._updateHUD();
    }
    setTimeout(()=>{
      this.possession=isHome?'away':'home';
      this.down=1; this.toGo=10;
      this.ballYard=35;
      this._setupKickoff();
    },1500);
  }

  _afterIncomplete(){
    this.down++;
    if(this.down>4){ this._turnoverOnDowns(); return; }
    this.showNotif('INCOMPLETE PASS');
    this._updateHUD();
    setTimeout(()=>this._nextPlay(),1000);
  }

  _turnover(){
    const newPoss=this.possession==='home'?'away':'home';
    this.possession=newPoss;
    this.down=1; this.toGo=10;
    this.ballYard=100-this.ballYard;
    this._updateHUD();
    setTimeout(()=>this._nextPlay(),1500);
  }

  _turnoverOnDowns(){
    this.possession=this.possession==='home'?'away':'home';
    this.down=1; this.toGo=10;
    this.ballYard=100-this.ballYard;
    this._updateHUD();
    this._updateFieldPos();
    setTimeout(()=>this._nextPlay(),1200);
  }

  _nextPlay(){
    this.gamePhase='play_select';
    this._showPlaySelect();
    this._updateHUD();
    this._updateFieldPos();
    this.selectedPlay=null;
  }

  _nextPossession(afterFG=false){
    this.possession=this.possession==='home'?'away':'home';
    this.down=1; this.toGo=10;
    this.ballYard=afterFG?35:100-this.ballYard;
    this._updateHUD();
    this._updateFieldPos();
    this._nextPlay();
  }

  _endPlay(){
    if(this.gamePhase!=='play') return;
    this.showNotif('DELAY OF GAME!');
    this.down++;
    if(this.down>4){ this._turnoverOnDowns(); return; }
    setTimeout(()=>this._nextPlay(),800);
  }

  _endQuarter(){
    this.quarter++;
    if(this.quarter>4){
      this._endGame(); return;
    }
    this.gameClock=15*60;
    this.showNotif(`QUARTER ${this.quarter} BEGINS!`);
    this._updateHUD();
    // Halftime flip
    if(this.quarter===3){
      this.possession=this.possession==='home'?'away':'home';
      this.ballYard=35;
    }
    setTimeout(()=>this._nextPlay(),2000);
  }

  _endGame(){
    this.gamePhase='done';
    const winner=this.homeScore>this.awayScore?this.homeTeam.name:
                 this.awayScore>this.homeScore?this.awayTeam.name:'TIE';
    document.getElementById('finalScore').textContent=
      `${this.homeTeam.name} ${this.homeScore} – ${this.awayScore} ${this.awayTeam.name}`;
    document.getElementById('gameOverWinner').textContent=
      winner==='TIE'?'IT\'S A TIE!':`${winner.toUpperCase()} WINS!`;
    document.getElementById('gameOverScreen').classList.remove('hidden');
    this.particles.confetti(CANVAS_W/2,CANVAS_H/2,120);
    this.sound.crowdReact(true);
  }

  restartGame(){
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    this._initGame();
    this.phase='game';
  }

  resetGame(){
    this.homeScore=0; this.awayScore=0; this.quarter=1;
    this.gameClock=15*60; this.phase='title';
    this.players=[];
  }

  // ── HUD UPDATES ──
  _updateHUD(){
    document.getElementById('hudHomeScore').textContent=this.homeScore;
    document.getElementById('hudAwayScore').textContent=this.awayScore;
    document.getElementById('hudQuarter').textContent=
      ['1ST','2ND','3RD','4TH'][Math.min(this.quarter-1,3)]+' QUARTER';
    const downs=['1ST','2ND','3RD','4TH'];
    document.getElementById('hudDown').textContent=
      `${downs[Math.min(this.down-1,3)]} & ${Math.max(0,this.toGo)}`;
  }

  _updateHUDClock(){
    const m=Math.floor(this.gameClock/60);
    const s=Math.floor(this.gameClock%60);
    document.getElementById('hudClock').textContent=
      `${m}:${s.toString().padStart(2,'0')}`;
  }

  _updateFieldPos(){
    const yd=this.ballYard;
    let txt='';
    if(this.possession==='home'){
      txt=yd<=50?`OWN ${yd}`:yd===50?'OWN 50':`OPP ${100-yd}`;
    } else {
      txt=yd>=50?`OPP ${100-yd}`:yd===50?'OWN 50':`OWN ${yd}`;
    }
    const fp=document.getElementById('fieldPos');
    if(fp) fp.textContent=txt;
  }

  _yardToX(yard){
    const playW=FIELD.w-2*FIELD.endzoneW;
    return FIELD.x+FIELD.endzoneW+(yard/100)*playW;
  }

  // ── NOTIFICATIONS ──
  showNotif(msg){
    const el=document.getElementById('notif');
    if(!el) return;
    el.textContent=msg||'';
    if(msg){ el.classList.add('visible'); this.notifTimer=2.5; }
    else { el.classList.remove('visible'); }
  }

  showTD(msg){
    this.isTDShowing=true;
    const ov=document.getElementById('tdOverlay');
    document.getElementById('tdTeamName').textContent=msg||'+6 POINTS';
    if(ov) ov.classList.add('visible');
  }

  hideTD(){
    this.isTDShowing=false;
    const ov=document.getElementById('tdOverlay');
    if(ov) ov.classList.remove('visible');
  }

  _updateTimers(dt){
    if(this.notifTimer>0){
      this.notifTimer-=dt;
      if(this.notifTimer<=0) this.showNotif(null);
    }
  }

  // ── PAUSE ──
  _togglePause(){
    if(this.gamePhase==='paused'){
      this.resume();
    } else {
      this.gamePhase='paused';
      document.getElementById('pauseOverlay').classList.remove('hidden');
    }
  }

  resume(){
    this.gamePhase=this.prevGamePhase||'play';
    document.getElementById('pauseOverlay').classList.add('hidden');
  }

  showStatsFromPause(){
    this.prevFromPause=true;
    this._buildStatsTable();
    document.getElementById('pauseOverlay').classList.add('hidden');
    document.getElementById('statsScreen').classList.remove('hidden');
  }

  returnFromStats(){
    document.getElementById('statsScreen').classList.add('hidden');
    if(this.prevFromPause){
      document.getElementById('pauseOverlay').classList.remove('hidden');
      this.prevFromPause=false;
    }
  }

  _buildStatsTable(){
    const t=document.getElementById('statsTable');
    const s=this.stats;
    t.innerHTML=`<tr><th>STAT</th><th>${this.homeTeam.name.toUpperCase()}</th><th>${this.awayTeam.name.toUpperCase()}</th></tr>
<tr><td>Score</td><td>${this.homeScore}</td><td>${this.awayScore}</td></tr>
<tr><td>Touchdowns</td><td>${s.homeTD}</td><td>${s.awayTD}</td></tr>
<tr><td>Rush Yards</td><td>${s.homeRushYds}</td><td>${s.awayRushYds}</td></tr>
<tr><td>Pass Yards</td><td>${s.homePassYds}</td><td>${s.awayPassYds}</td></tr>
<tr><td>Interceptions</td><td>${s.homeInts}</td><td>${s.awayInts}</td></tr>
<tr><td>Quarter</td><td colspan="2">${this.quarter} of 4</td></tr>`;
  }

  // ── RENDER ──
  _render(){
    const r=this.renderer;
    r.clear();
    r.drawBackground();
    r.drawField(this);

    if(this.phase==='game'){
      // Receiver targeting indicator
      if(this.targetReceiver&&this.ball.inFlight){
        const t=this.targetReceiver;
        this.renderer.ctx.strokeStyle='rgba(100,255,100,0.6)';
        this.renderer.ctx.lineWidth=2;
        this.renderer.ctx.beginPath();
        this.renderer.ctx.arc(t.pos.x,t.pos.y,20+Math.sin(Date.now()*0.005)*4,0,Math.PI*2);
        this.renderer.ctx.stroke();
      }

      // Pass aim arc
      if(this.passCharging&&this.qb){
        r.drawPassArc(this.qb.pos, this.mousePos);
      }

      // Route overlays
      if(this.gamePhase==='snap') r.drawRoutes(this.players);

      r.drawPlayers(this.players, this.ball);
      r.drawParticles(this.particles);

      // Field goal arc preview (4th down and close)
      if(this.gamePhase==='snap'&&this.down===4){
        const kx=this._yardToX(this.ballYard);
        const dist=this.possession==='home'
          ? FIELD.x+FIELD.w-FIELD.endzoneW-kx
          : kx-FIELD.x-FIELD.endzoneW;
        if(dist<300){
          const gx=this.possession==='home'
            ? FIELD.x+FIELD.w-FIELD.endzoneW+10
            : FIELD.x+FIELD.endzoneW-10;
          if(this.qb) r.drawFieldGoalArc(this.qb.pos,gx,FIELD.y+FIELD.h/2-60);
        }
      }
    }
  }
}

// ── INIT ──────────────────────────────────────────────────
const G = new Game();

// Expose practice mode
G.showScreen=function(id){
  if(id==='practiceMode'){
    G.showPractice(); return;
  }
  document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
  const el=document.getElementById(id);
  if(el) el.classList.remove('hidden');
  if(id==='titleScreen'){ G.phase='title'; G.players=[]; }
  if(id==='teamSelectScreen'){
    G.teamSelectStep=0; G.tempHomeTeam=null;
    const lbl=document.getElementById('selectingLabel');
    if(lbl) lbl.textContent='SELECT HOME TEAM';
    document.querySelectorAll('.team-card').forEach(c=>c.classList.remove('picked'));
  }
};

// Pause override
const _origPause=G._togglePause.bind(G);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&G.phase==='game'){
    if(G.gamePhase==='paused'){ G.prevGamePhase=G.prevGamePhase||'play'; }
    else { G.prevGamePhase=G.gamePhase; }
  }
});
