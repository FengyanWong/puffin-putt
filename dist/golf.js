(function (scope) {
  'use strict';

  // World coordinates are in a 640 by 640 square. Every boundary is also
  // drawn directly from its collision geometry in the SVG renderer.
  const holes = [
    {
      name:'Gull Point', par:2, tee:[164,476], cup:[467,173], feather:[318,322],
      coast:[[53,405],[142,315],[214,315],[214,244],[371,87],[532,87],[573,128],[573,264],[375,462],[308,462],[240,552],[108,552],[53,497]],
      tip:'Tap the flag to aim. The farther you aim, the harder the putt.'
    },
    {
      name:'Kelp Corner', par:2, tee:[135,495], cup:[477,158], feather:[147,159],
      coast:[[58,126],[114,70],[506,70],[569,133],[569,234],[517,286],[252,286],[252,510],[193,569],[113,569],[58,514]],
      tip:'Aim for the bend, then line up with the flag.'
    },
    {
      name:'Sandpiper', par:2, tee:[317,516], cup:[322,122], feather:[476,318],
      coast:[[76,201],[207,70],[432,70],[562,200],[562,447],[443,566],[198,566],[76,444]],
      sand:[[320,316,115,79],[149,193,42,32]],
      tip:'Sand slows the ball. Add power or skirt the bunker.'
    },
    {
      name:'The Narrows', par:3, tee:[154,484], cup:[459,160], feather:[349,317],
      coast:[[63,391],[126,328],[286,328],[286,195],[406,75],[534,75],[582,123],[582,211],[482,311],[405,311],[405,492],[333,564],[121,564],[63,506]],
      tip:'Use a soft touch to line up for the narrow channel.'
    },
    {
      name:'Beacon Bay', par:3, tee:[480,483], cup:[159,151], feather:[164,465],
      coast:[[60,146],[134,72],[487,72],[573,158],[573,486],[489,570],[143,570],[60,487]],
      bars:[[289,159,289,385],[385,328,573,328]],
      pegs:[[460,189,30],[181,331,28]],
      tip:'The striped rails reflect the ball. Try a bank shot.'
    },
    {
      name:'Twin Tides', par:3, tee:[118,471], cup:[511,158], feather:[315,318],
      coast:[[53,379],[192,240],[192,143],[261,74],[532,74],[579,121],[579,237],[451,365],[451,494],[388,557],[109,557],[53,501]],
      pegs:[[266,259,36],[374,376,36],[199,419,28],[439,207,26]],
      sand:[[338,486,70,32]],
      tip:'Round bumpers send the ball off at an angle. Watch the dotted line.'
    },
    {
      name:'Skerry Steps', par:4, tee:[498,489], cup:[159,134], feather:[162,352],
      coast:[[62,100],[102,60],[461,60],[574,173],[574,508],[522,560],[154,560],[62,468]],
      bars:[[62,242,384,242],[276,404,574,404]],
      sand:[[477,331,50,32],[206,484,60,32]],
      tip:'Weave around the rail ends. Sand can help you stop short.'
    },
    {
      name:'Crooked Cape', par:4, tee:[140,495], cup:[488,153], feather:[326,136],
      coast:[[53,144],[133,64],[507,64],[580,137],[580,242],[535,287],[410,287],[410,462],[310,562],[102,562],[53,513]],
      bars:[[230,64,230,339],[320,259,410,259]],
      pegs:[[143,225,30],[300,438,30]],
      tip:'Thread the opening between the rails, then turn towards the cup.'
    },
    {
      name:'Puffin Peak', par:4, tee:[323,512], cup:[318,130], feather:[487,171],
      coast:[[55,179],[165,69],[479,69],[585,175],[585,446],[461,570],[177,570],[55,448]],
      bars:[[249,411,391,411],[219,294,323,222],[323,222,421,294]],
      pegs:[[136,321,30],[505,321,30]],
      sand:[[316,338,62,34],[197,181,45,30],[455,447,53,38]],
      tip:'Either side leads home. Leave room for the last turn.'
    }
  ];
  const radius = 11, cupRadius = 18, featherRadius = 27;
  const fps = 120, drag = 330, range = 900;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const radians = d => d*Math.PI/180;
  const normalize = angle => ((angle%360)+360)%360;
  function aim(pos,target) {
    const x=target[0]-pos[0], y=target[1]-pos[1];
    return {angle:normalize(Math.atan2(x,-y)*180/Math.PI), power:clamp(Math.hypot(x,y)*100/range,1,100)};
  }
  function inSand(hole,x,y) {
    return (hole.sand||[]).some(([sx,sy,rx,ry])=>((x-sx)/rx)**2+((y-sy)/ry)**2<=1);
  }
  function obstacles(hole) {
    const walls=hole.coast.map((a,i)=>[...a,...hole.coast[(i+1)%hole.coast.length],0]);
    for (const rail of hole.bars||[]) walls.push([...rail,10]);
    for (const [x,y,r] of hole.pegs||[]) walls.push([x,y,x,y,r]);
    return walls.map(([x,y,x2,y2,r])=>{
      const dx=x2-x,dy=y2-y;
      return {x,y,dx,dy,len:dx*dx+dy*dy,min:r+radius};
    });
  }
  function begin(index) {
    if (!Number.isInteger(index)||!holes[index]) throw RangeError('Unknown hole');
    return {index, ball:holes[index].tee.slice(), strokes:0, feather:false, sunk:false};
  }

  // Record the fixed-step roll before animating it. The preview uses these
  // exact samples as well, so varying frame rates cannot alter the outcome.
  function shot(state,angle,power) {
    if (state.sunk || !Number.isFinite(angle) || !Number.isFinite(power) || power<=0 || power>100) return null;
    const hole=holes[state.index], walls=obstacles(hole);
    const v=Math.sqrt(2*drag*range*(power/100));
    let vx=Math.sin(radians(angle))*v, vy=-Math.cos(radians(angle))*v;
    let [x,y]=state.ball, feather=state.feather, sunk=false;
    const frames=[{x,y,feather}], events=[];
    for (let t=1;t<=fps*4;t++) {
      const speed=Math.hypot(vx,vy);
      if (speed<.01) break;
      const resistance=drag*(inSand(hole,x,y)?3.6:1);
      const dt=Math.min(1/fps,speed/resistance);
      const next=Math.max(0,speed-resistance*dt);
      const distance=(speed+next)*dt*.5;
      x+=vx*distance/speed;
      y+=vy*distance/speed;
      vx*=next/speed;
      vy*=next/speed;
      // Project outside every overlapping capsule before the next step.
      // At top speed one step is 6.43 units, less than the ball radius.
      let bounced=false;
      for (let pass=0;pass<3;pass++) {
        let corrected=false;
        for (const wall of walls) {
          const ax=x-wall.x, ay=y-wall.y;
          const f=wall.len ? clamp((ax*wall.dx+ay*wall.dy)/wall.len,0,1) : 0;
          const dx=ax-f*wall.dx, dy=ay-f*wall.dy;
          const d2=dx*dx+dy*dy;
          if (d2>=wall.min**2 || d2===0) continue;
          const d=Math.sqrt(d2), ux=dx/d, uy=dy/d;
          x+=ux*(wall.min-d+.001);
          y+=uy*(wall.min-d+.001);
          corrected=true;
          const normal=vx*ux+vy*uy;
          if (normal<0) {
            const impulse=normal*1.82;
            vx-=ux*impulse;
            vy-=uy*impulse;
            bounced=true;
          }
        }
        if (!corrected) break;
      }
      if (bounced) events.push({kind:'bounce',frame:t});
      if (!feather && Math.hypot(x-hole.feather[0],y-hole.feather[1])<=featherRadius) {
        feather=true;
        events.push({kind:'feather',frame:t});
      }
      if (Math.hypot(x-hole.cup[0],y-hole.cup[1])<cupRadius && Math.hypot(vx,vy)<375) {
        [x,y]=hole.cup;
        sunk=true;
        events.push({kind:'cup',frame:t});
      }
      frames.push({x,y,feather});
      if (sunk) break;
    }
    return {frames, events, result:{index:state.index,ball:[x,y],feather,sunk,strokes:state.strokes+1}};
  }
  function restore(index, list) {
    if (!Array.isArray(list) || list.length>300) return null;
    let state=begin(index);
    for (const move of list) {
      if (!Array.isArray(move) || move.length!==2 || !(move[0]>=0 && move[0]<360)) return null;
      const roll=shot(state,...move);
      if (!roll) return null;
      state=roll.result;
    }
    return state;
  }
  const api={holes,begin,shot,aim,normalize,inSand,restore,radius,cupRadius,featherRadius,fps,range};
  scope.Putt=api;
  if (typeof module!=='undefined') module.exports=api;
})(globalThis);
