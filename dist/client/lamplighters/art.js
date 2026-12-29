// Artwork windows in native texels, grouped by chapter. Overscan at atlas
// boundaries is transparent so long wings and tall sprites keep their shape.
const Art=(()=>{
  const sheets={
    foes0:[
      [4,0,389,389],[417,-25,416,416],[841,-25,415,415],
      [-6,401,394,394],[393,376,445,431],[839,389,406,417],
      [-4,807,419,419],[399,819,415,415],[842,811,422,422]
    ],
    foes1:[
      [3,-2,415,415],[415,0,413,413],[838,-5,414,414],
      [1,416,402,402],[411,410,418,406],[844,408,403,403],
      [4,813,405,405],[412,806,416,416],[833,807,415,415]
    ],
    foes2:[
      [1,-1,413,413],[429,-2,411,411],[840,1,414,414],
      [3,413,410,410],[415,412,411,411],[842,412,410,410],
      [1,818,411,425],[409,819,418,427],[828,820,426,435]
    ],
    bosses:[
      [-3,-40,409,406],[413,-44,411,411],[832,-55,425,425],
      [-3,367,410,410],[409,373,411,404],[832,370,418,406],
      [-12,779,420,475],[409,779,408,475],[818,773,440,484]
    ]
  };
  const file=name=>'art/'+name+'.webp?v=4';
  // Each job can belong to any hero. The original promotion sheets use lapis
  // fabric as their dye channel. Hair, gold, skin and ivory retain their paint.
  // Only load the sheets and dye cells when promoted artwork is visible.
  const frames={
    cheer:[
      [[20,20,236,303],[279,24,227,299],[539,19,201,304],[786,31,209,292],[1028,20,236,303],[1288,31,224,292]],
      [[16,341,216,323],[272,347,214,319],[530,339,206,327],[780,353,211,313],[1020,342,238,323],[1277,353,235,311]],
      [[15,684,224,323],[279,688,212,319],[541,680,189,327],[783,695,203,312],[1024,683,232,324],[1282,692,228,315]]],
    contact:[
      [[20,5,217,325],[269,11,212,319],[526,5,209,325],[784,11,199,319],[1014,5,243,325],[1277,10,234,320]],
      [[13,347,222,316],[249,351,242,313],[515,343,225,321],[759,352,232,313],[1012,343,240,322],[1267,351,247,314]],
      [[39,678,199,335],[268,683,219,330],[537,678,204,335],[782,686,207,327],[1030,678,229,335],[1284,686,233,328]]],
    guard:[
      [[9,15,221,304],[268,28,206,290],[507,15,218,303],[779,31,207,287],[1006,15,234,303],[1265,26,239,292]],
      [[12,348,219,317],[250,356,224,309],[511,347,218,318],[774,361,213,305],[1015,351,224,316],[1269,361,239,306]],
      [[7,701,234,297],[247,710,243,288],[491,700,245,298],[755,711,237,287],[994,702,256,296],[1253,710,260,288]]],
    hit:[
      [[11,24,223,300],[265,39,211,285],[514,26,215,298],[772,38,211,286],[1020,26,237,298],[1291,39,219,285]],
      [[10,358,233,310],[262,368,237,300],[504,360,245,308],[758,373,239,295],[1008,363,254,305],[1276,374,247,294]],
      [[9,765,253,227],[260,770,245,222],[513,763,251,230],[758,777,248,216],[1010,764,257,229],[1270,774,255,219]]],
    pass:[
      [[16,6,220,322],[246,11,247,317],[507,5,225,323],[761,11,223,317],[1003,5,252,323],[1270,11,238,317]],
      [[10,343,216,320],[227,352,249,311],[502,343,226,320],[758,351,222,312],[992,344,249,319],[1261,351,236,312]],
      [[20,675,209,337],[249,685,238,328],[513,677,216,335],[765,687,216,325],[1008,681,244,331],[1269,686,239,326]]],
    stride:[
      [[9,6,229,320],[255,14,230,312],[508,6,224,320],[752,14,236,312],[999,6,253,320],[1275,11,233,316]],
      [[9,343,237,313],[236,353,262,304],[506,342,246,315],[758,351,250,306],[1009,344,257,313],[1270,351,258,306]],
      [[16,675,213,336],[249,683,246,328],[507,674,226,337],[753,686,244,325],[1012,678,240,333],[1273,685,248,326]]],
    strike:[
      [[5,8,223,311],[258,14,221,304],[510,9,225,310],[759,15,223,304],[992,9,263,310],[1277,14,230,305]],
      [[6,347,247,296],[252,354,262,289],[509,350,260,293],[764,356,249,287],[1003,350,277,293],[1271,356,261,287]],
      [[5,678,240,312],[247,688,253,302],[497,679,256,311],[760,691,243,299],[1002,681,266,310],[1259,690,264,300]]],
    upstep:[
      [[17,6,215,325],[254,11,213,320],[532,5,193,327],[783,11,200,316],[1020,6,230,326],[1274,11,231,319]],
      [[7,343,218,322],[235,349,245,316],[510,342,226,323],[765,350,220,315],[1004,343,246,322],[1266,350,238,315]],
      [[13,670,216,343],[274,675,206,340],[526,674,201,341],[778,679,204,334],[1018,674,231,341],[1272,679,244,334]]],
    walkers:[
      [[14,6,238,326],[280,11,223,320],[545,6,188,326],[778,12,227,319],[1023,5,255,327],[1297,11,214,320]],
      [[18,351,204,320],[292,352,187,319],[533,344,190,328],[793,353,182,318],[1023,343,205,329],[1290,351,196,320]],
      [[28,682,223,329],[287,687,205,324],[548,683,183,328],[786,690,214,321],[1028,686,243,325],[1297,689,214,322]]],
    heroes:[Array.from({length:6},(_,i)=>[i%3*512,Math.floor(i/3)*512,512,512])]
  };
  const dye=[
    [0x101233,0x1f2361,0x2546b8,0x396cf4,0x60c6ff],
    [0x270e27,0x620f35,0xbc1439,0xf13450,0xff97a1],
    [0x10263d,0x37577d,0x75b6d4,0xb9eff1,0xffffff],
    [0x1b0a35,0x451379,0x7d22be,0xbc42f5,0xf3a3ff],
    [0x06232a,0x09503c,0x117a55,0x1fb973,0x85f7ad],
    [0x2b1020,0x852311,0xc9500a,0xf67f12,0xffce5c]
  ].map(stops=>Array.from({length:256},(_,v)=>{
    const x=v/64,n=Math.floor(x);
    return [16,8,0].map(b=>(stops[n]>>>b&255)*(1-x+n)+(stops[n+1]>>>b&255)*(x-n))
  }));
  const wardrobe={},cells=new Map(),wardrobeCSS=new Set();
  function sheet(name){
    if(wardrobe[name])return wardrobe[name];
    if(typeof Image==='undefined')return null;
    const img=new Image();img.src=file('dawn-'+name);
    return wardrobe[name]=img
  }
  function prime(...names){for(const n of names)sheet(n)}
  // At full extension a boot, cloak or gauntlet can cross into the next
  // rectangular cell. Each trim pairs edge width (negative for right) with
  // the first affected scanline in this cell.
  const edges={
    hit:[null,null,[[[-8,198]],[[8,40]],[[-8,194]],[[8,30]]]],
    stride:[null,[[[-11,108]],[[11,203]]]],
    strike:[null,[null,[[-6,185]],[[7,115],[-7,184]],[[7,110],[-12,180]],[[12,116],[-11,210]],[[11,112]]],
      [null,[[-4,200]],[[4,88]],null,[[-10,152]],[[10,60]]]]
  };
  function dawn(name,row,id,rank){
    const ink=dye[rank],frame=frames[name]?.[row]?.[id];
    if(!ink||!frame)return null;
    const key=name+'-'+row+'-'+id+'-'+rank;
    if(cells.has(key))return cells.get(key);
    const image=sheet(name);
    if(!image?.complete||!image.naturalWidth)return null;
    const [x,y,w,h]=frame,c=document.createElement('canvas');
    c.width=w;c.height=h;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,x,y,w,h,0,0,w,h);
    for(const [width,top] of edges[name]?.[row]?.[id]||[]){
      ctx.clearRect(width<0?w+width:0,top,Math.abs(width),60)
    }
    const data=ctx.getImageData(0,0,w,h),pixels=data.data;
    const start=name==='heroes'?w*(h*.52|0)*4:0;
    for(let i=start;i<pixels.length;i+=4){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      if(!pixels[i+3]||b<=g+17||b<=r+19||r>=g+26)continue;
      const mix=Math.min(1,(b-g-17)/38,(b-r-19)/38,(g-r+26)/21);
      const rgb=ink[Math.min(255,(b*.84+g*.37)|0)];
      pixels[i]+=mix*(rgb[0]-r);pixels[i+1]+=mix*(rgb[1]-g);pixels[i+2]+=mix*(rgb[2]-b)
    }
    ctx.putImageData(data,0,0);
    if(cells.size>=88)cells.delete(cells.keys().next().value);
    const out={img:c,src:[0,0,w,h]};
    cells.set(key,out);return out
  }
  const steps=['pass','upstep','stride','contact'];
  let prepared=false;
  function dawnGait(id,row,phase,rank){
    if(!prepared){prime('walkers',...steps);prepared=true}
    if(phase>=0){
      const run=dawn(steps[Math.floor(phase*4)%4],row,id,rank);
      if(run)return run
    }
    return dawn('walkers',row,id,rank)
  }
  function regalia(name,id,rank){
    const [x,y,w,h]=frames[name][0][id],key='--'+name+'-'+id+'-'+rank;
    const image=sheet(name),style=typeof document==='undefined'?null:document.documentElement?.style;
    if(image&&style&&!wardrobeCSS.has(key)){
      wardrobeCSS.add(key);
      const ready=()=>{
        const cell=dawn(name,0,id,rank);
        if(!cell?.img.toDataURL)return;
        style.setProperty(key,'url('+cell.img.toDataURL('image/webp',.94)+') center / contain no-repeat')
      };
      if(image.complete)ready();
      else image.addEventListener('load',ready,{once:true})
    }
    const base='url('+file('dawn-'+name)+') '+100*x/(1536-w)+'% '+100*y/(1024-h)+'% / '+153600/w+'% '+102400/h+'% no-repeat';
    return 'background:var('+key+','+base+');'+(name==='walkers'?'aspect-ratio:'+w+'/'+h+';':'')
  }
  function costume(id,rank){return regalia('walkers',id,rank)}
  function sprite(type,id,rank=-1){
    if(!Number.isInteger(id)||id<0)return '';
    if(type==='hero'&&id<6&&dye[rank])return regalia('heroes',id,rank);
    if(type==='hero')return id<6?'background-image:url(art/heroes.webp);background-size:300% 200%;background-position:'+id%3*50+'% '+Math.floor(id/3)*100+'%;background-repeat:no-repeat;':'';
    const name=type==='boss'?'bosses':'foes'+Math.floor(id/9);
    if(type==='boss'?id>8:type!=='foe'||id>26)return '';
    const [x,y,w,h]=sheets[name][id%9],pct=n=>(n*100).toFixed(5)+'%';
    // The tips of one claw and one wing overlap in horizontal projection.
    const clip=type!=='foe'?'':id===6?'clip-path:polygon(0 0,100% 0,100% 41%,95% 47%,95% 100%,0 100%);':
      id===7?'clip-path:polygon(4% 0,100% 0,100% 100%,0 100%,0 39%,4% 35%);':'';
    return 'background-image:url('+file(name)+');background-size:'+pct(1254/w)+' '+pct(1254/h)+';background-position:'+pct(x/(1254-w))+' '+pct(y/(1254-h))+';background-repeat:no-repeat;'+clip;
  }
  return {sprite,file,costume,dawn,dawnGait,prime,window:(name,i)=>sheets[name][i%9]};
})();
