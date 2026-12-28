// Report-ready, high-resolution PNG charts. All rendering and export stay in the browser.
import {download,makeZip} from './files.mjs';
export const palette={pre:'#3569A1',post:'#B65347',neutral:'#9CA3AF',ink:'#262C34',grid:'#D7DCE2',navy:'#34465E',improved:'#3569A1',unchanged:'#A0A8B2',declined:'#B65347'};
const round=(n,d=2)=>Number.isFinite(n)?Number(n.toFixed(d)).toString():'—';
export function modeText(modes){return modes.length?modes.map(x=>round(x)).join(', '):'No repeated value'}
export function scoreFrequency(pairs,limit=14){
 const counts=new Map;
 for(const p of pairs) for(const [i,v] of [p.pre,p.post].entries()){
  const k=Number(v.toFixed(10));if(!counts.has(k))counts.set(k,[0,0]);counts.get(k)[i]++
 }
 const all=[...counts.entries()].sort((a,b)=>a[0]-b[0]);
 if(all.length<=limit)return {rows:all.map(([score,c])=>({label:round(score,3),counts:c})),limited:false};
 const ranked=[...all].sort((a,b)=>Math.max(...b[1])-Math.max(...a[1])||b[1][0]+b[1][1]-a[1][0]-a[1][1]||a[0]-b[0]);
 return {rows:ranked.slice(0,limit).sort((a,b)=>a[0]-b[0]).map(([score,c])=>({label:round(score,3),counts:c})),limited:true};
}
function frame(title,subtitle,footer,width=720,height=410){
 const cn=document.createElement('canvas'),scale=2;cn.width=width*scale;cn.height=height*scale;cn.style.aspectRatio=width+'/'+height;cn.setAttribute('role','img');cn.setAttribute('aria-label',title+'. '+subtitle+'. '+footer);
 const ctx=cn.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,width,height);
 const txt=(s,x,y,size=15,color=palette.ink,weight='normal',align='left')=>{ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(s),x,y)};
 txt(title,22,24,19,palette.ink,'bold');txt(subtitle,22,48,13,'#4B5563');ctx.strokeStyle=palette.grid;ctx.beginPath();ctx.moveTo(22,61);ctx.lineTo(width-22,61);ctx.stroke();
 // Footer is included in the actual image, not just HTML.
 txt(footer,22,height-16,12,'#4B5563');
 return {cn,ctx,txt,w:width,h:height};
}
function axis(g,max,ticks=4,x=70,y=76,w=g.w-95,h=g.h-145,unit=''){
 const {ctx,txt}=g;
 for(let i=0;i<=ticks;i++){const v=max*i/ticks,yy=y+h*(1-i/ticks);ctx.strokeStyle=palette.grid;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();txt(round(v,1)+(unit||''),x-9,yy,12,'#525B66','normal','right')}
 ctx.strokeStyle='#929AA5';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+h);ctx.lineTo(x+w,y+h);ctx.stroke();return {x,y,w,h,bottom:y+h,max};
}
function legend(g,items,y=g.h-42){
 let x=24;for(const [label,c] of items){g.ctx.fillStyle=c;g.ctx.fillRect(x,y-6,12,12);g.txt(label,x+18,y,12);g.ctx.font='12px Arial';x+=g.ctx.measureText(label).width+42;}
}
function bar(g,a,x,val,barWidth,color,withText=true,text=null){const y=a.bottom-(val/a.max)*a.h;g.ctx.fillStyle=color;g.ctx.fillRect(x-barWidth/2,y,barWidth,Math.max(0,a.bottom-y));if(withText)g.txt(text??round(val),x,Math.max(a.y-9,y-10),13,palette.ink,'bold','center')}
export function knowledgeGain(preMean,postMean,max){return {pre:preMean/max*100,post:postMean/max*100,gain:(postMean-preMean)/max*100}}
const signed=(v,d=2)=>(v>0?'+':'')+v.toFixed(d);
function knowledgeGainChart(a,max){
 const {pre,post,gain}=knowledgeGain(a.pre.mean,a.post.mean,max);
 const what=gain>1e-8?'Knowledge gain':gain<-1e-8?'Knowledge decline':'Knowledge change';
 const g=frame('Overall knowledge gain','Average pre-test and post-test performance | percentage of maximum','Matched participants only: n = '+a.n+' | Maximum = '+round(max)+' marks',720,410);
 const ax=axis(g,100,4,70,116,g.w-95,g.h-204,'%');const x=[ax.x+ax.w*.27,ax.x+ax.w*.73];
 // Change is an explicitly labelled difference, not a third score.
 g.ctx.fillStyle='#EDF1F5';g.ctx.fillRect(22,71,g.w-44,35);
 g.txt(what+': '+signed(gain)+' percentage points',g.w/2,88,17,gain<0?palette.declined:palette.navy,'bold','center');
 bar(g,ax,x[0],pre,110,palette.pre,true,pre.toFixed(2)+'%');bar(g,ax,x[1],post,110,palette.post,true,post.toFixed(2)+'%');
 g.txt('Pre-test',x[0],ax.bottom+19,14,palette.ink,'bold','center');g.txt('Post-test',x[1],ax.bottom+19,14,palette.ink,'bold','center');g.txt(round(a.pre.mean)+' / '+round(max)+' marks',x[0],ax.bottom+37,12,'#525B66','normal','center');g.txt(round(a.post.mean)+' / '+round(max)+' marks',x[1],ax.bottom+37,12,'#525B66','normal','center');return g.cn;
}
function centralTendencyChart(a,max){
 const g=frame('Central tendency: mean, median and mode','Matched pre-test and post-test scores (marks)','Matched n = '+a.n+' | Multiple dots represent tied modes; no repeated value = no mode.',720,410);
 const left=157,right=g.w-38,top=84,bottom=320,w=right-left,ticks=Number.isInteger(max)&&max<=10?max:5;
 for(let i=0;i<=ticks;i++){const x=left+w*i/ticks;g.ctx.strokeStyle=palette.grid;g.ctx.beginPath();g.ctx.moveTo(x,top);g.ctx.lineTo(x,bottom);g.ctx.stroke();g.txt(round(max*i/ticks,2),x,bottom+15,12,'#525B66','normal','center')}
 const data=[['Mean',[a.pre.mean],[a.post.mean]],['Median',[a.pre.median],[a.post.median]],['Mode',a.pre.mode,a.post.mode]];
 const dots=(values,row,colour,isMode)=>{if(!values.length){g.txt('No repeated value',left+10,row,13,'#606870','normal','left');return}for(const value of values){const x=left+value/max*w;g.ctx.fillStyle=colour;g.ctx.beginPath();g.ctx.arc(x,row,5.5,0,Math.PI*2);g.ctx.fill();if(!isMode||values.length<=5&&values.every(other=>other===value||Math.abs(other-value)/max*w>=42)){g.txt(round(value),x,row-13,12,colour,'bold','center')}}};
 data.forEach(([lab,pre,post],i)=>{const y=105+i*80;g.txt(lab,23,y+9,15,palette.ink,'bold');g.txt('Pre',111,y,11,palette.pre,'bold');g.txt('Post',111,y+29,11,palette.post,'bold');dots(pre,y,palette.pre,lab==='Mode');dots(post,y+29,palette.post,lab==='Mode');if(i<2){g.ctx.strokeStyle='#D7DCE2';g.ctx.beginPath();g.ctx.moveTo(22,y+53);g.ctx.lineTo(g.w-22,y+53);g.ctx.stroke()}});
 g.ctx.strokeStyle='#929AA5';g.ctx.beginPath();g.ctx.moveTo(left,bottom);g.ctx.lineTo(right,bottom);g.ctx.stroke();
 legend(g,[['Pre-test',palette.pre],['Post-test',palette.post]],g.h-44);
 return g.cn;
}
function freqChart(pairs,a){
 const {rows,limited}=scoreFrequency(pairs);const title='Mode and score frequency',sub='Most frequent scores: pre '+modeText(a.pre.mode)+'; post '+modeText(a.post.mode);
 const short=sub.length>91?'Multiple modes; see full list below the chart.':sub;
 const g=frame(title,short,'Matched n = '+pairs.length+(limited?' | Showing '+rows.length+' most frequent score values':' | Values in original marks'));
 const peak=Math.max(1,...rows.flatMap(r=>r.counts)),top=Math.ceil(peak/4)*4;
 const ax=axis(g,top,4,58,78,g.w-82,g.h-166);g.txt('Count',22,70,11,'#525B66');const step=ax.w/rows.length,bw=Math.min(27,step*.32);
 rows.forEach((r,i)=>{const x=ax.x+step*(i+.5);bar(g,ax,x-bw*.55,r.counts[0],bw,palette.pre,rows.length<=9&&r.counts[0]>0);bar(g,ax,x+bw*.55,r.counts[1],bw,palette.post,rows.length<=9&&r.counts[1]>0);g.txt(r.label,x,ax.bottom+17,rows.length>10?11:12,'#525B66','normal','center')});legend(g,[['Pre-test',palette.pre],['Post-test',palette.post]],g.h-45);return g.cn;
}
function changeChart(a){const g=frame('Individual knowledge changes','Participants whose scores improved, stayed the same or declined','Matched participants only: n = '+a.n);const vals=[a.improved,a.unchanged,a.declined],ax=axis(g,Math.max(4,Math.ceil(a.n/4)*4),4),labs=['Improved','Unchanged','Declined'],cols=[palette.improved,palette.unchanged,palette.declined];for(let i=0;i<3;i++){const x=ax.x+ax.w*(i+.5)/3;bar(g,ax,x,vals[i],90,cols[i],true,vals[i]+' ('+round(vals[i]/a.n*100,1)+'%)');g.txt(labs[i],x,ax.bottom+20,14,palette.ink,'bold','center')}return g.cn}
function differenceChart(a){const g=frame('Distribution of paired score changes','Post-test score minus pre-test score (marks)','Matched participants only: n = '+a.n);let counts=new Map;for(const d of a.d){const k=Number(d.toFixed(8));counts.set(k,(counts.get(k)||0)+1)}let rows=[...counts.entries()].sort((x,y)=>x[0]-y[0]);let limited=false;if(rows.length>14){const lo=rows[0][0],hi=rows.at(-1)[0],bins=12,step=(hi-lo)/bins||1,arr=Array.from({length:bins},(_,i)=>({key:lo+i*step,c:0}));for(const [d,n] of rows)arr[Math.min(bins-1,Math.floor((d-lo)/step))].c+=n;rows=arr.map(x=>[x.key,x.c]);limited=true}
 const peak=Math.max(1,...rows.map(x=>x[1])),ax=axis(g,Math.ceil(peak/4)*4,4,58,78,g.w-82,g.h-158);const step=ax.w/rows.length;
 rows.forEach(([d,n],i)=>{let x=ax.x+(i+.5)*step;bar(g,ax,x,n,Math.min(70,step*.63),d<0?palette.declined:d===0?palette.neutral:palette.improved,rows.length<=12&&n>0);g.txt((limited?'≥':'')+round(d,2),x,ax.bottom+18,rows.length>10?10:13,'#525B66','normal','center')});if(limited)g.txt('Labels show lower bounds of grouped marks',22,g.h-40,12,'#525B66');return g.cn;
}
function groupedHorizontal(title,subtitle,footer,rows){const h=Math.max(330,113+rows.length*55),g=frame(title,subtitle,footer,720,h);const axX=184,axW=500,y=82;for(let i=0;i<=4;i++){const x=axX+axW*i/4;g.ctx.strokeStyle=palette.grid;g.ctx.beginPath();g.ctx.moveTo(x,y-9);g.ctx.lineTo(x,h-70);g.ctx.stroke();g.txt(i*25+'%',x,h-53,12,'#525B66','normal','center')}
 rows.forEach((r,i)=>{const yy=y+i*55;let label=r.label;g.txt(label.length>23?label.slice(0,21)+'…':label,24,yy+14,12,palette.ink,'bold');for(const [j,v] of [r.pre,r.post].entries()){const cy=yy+j*19;g.ctx.fillStyle=j===0?palette.pre:palette.post;g.ctx.fillRect(axX,cy,axW*Math.max(0,Math.min(100,v))/100,14);const text=round(v,1)+'%';g.txt(text,Math.min(axX+axW-2,axX+axW*v/100+6),cy+7,11,v>90?'#FFFFFF':palette.ink,'bold',v>90?'right':'left')}});legend(g,[['Pre-test',palette.pre],['Post-test',palette.post]],h-34);return g.cn}
const canvases=new Map;
function asPng(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Could not create chart image.')),'image/png'))}
function add(container,id,canvas,caption){
 const e=document.getElementById(container);if(!e)return;e.replaceChildren();canvas.className='report-canvas';e.append(canvas);const p=document.createElement('p');p.className='chart-caption';p.textContent=caption;e.append(p);const actions=document.createElement('div');actions.className='chart-actions';const copy=document.createElement('button'),save=document.createElement('button'),status=document.createElement('span');copy.type=save.type='button';copy.className='outline small';save.className='outline small';copy.textContent='Copy chart';save.textContent='Download PNG';status.className='muted chart-status';status.setAttribute('role','status');actions.append(copy,save,status);e.append(actions);canvases.set(id,canvas);
 save.onclick=async()=>{try{download(await asPng(canvas),'EvidenceLab-'+id+'.png');status.textContent='PNG downloaded.'}catch(err){status.textContent=err.message}};
 copy.onclick=async()=>{try{if(!navigator.clipboard?.write||!globalThis.ClipboardItem)throw Error('Image clipboard unavailable');await navigator.clipboard.write([new ClipboardItem({'image/png':asPng(canvas)})]);status.textContent='Copied. Paste into Word or PowerPoint.'}catch{try{download(await asPng(canvas),'EvidenceLab-'+id+'.png');status.textContent='Clipboard blocked; PNG downloaded instead.'}catch{status.textContent='Could not copy. Please use Download PNG.'}}}
}
export function renderCharts(a,pairs,max,groups,items){canvases.clear();
 const kg=knowledgeGain(a.pre.mean,a.post.mean,max);
 add('knowledgeGainChart','overall-knowledge-gain',knowledgeGainChart(a,max),'Pre-test: '+kg.pre.toFixed(2)+'% | Post-test: '+kg.post.toFixed(2)+'% | Overall change: '+signed(kg.gain)+' percentage points.');
 add('centralTendencyChart','mean-median-mode',centralTendencyChart(a,max),'Mean: '+round(a.pre.mean)+' to '+round(a.post.mean)+' marks. Median: '+round(a.pre.median)+' to '+round(a.post.median)+' marks. Mode: '+modeText(a.pre.mode)+' (pre-test); '+modeText(a.post.mode)+' (post-test). A mode is the most frequent score; all equally frequent modes are listed.');
 add('changeChart','participant-changes',changeChart(a),'Improved: '+a.improved+' | Unchanged: '+a.unchanged+' | Declined: '+a.declined+'.');
 add('differenceChart','change-distribution',differenceChart(a),'The distribution helps assess whether a paired t-test is appropriate.');
 const sg=document.getElementById('subgroupCharts');if(sg)sg.replaceChildren();
 for(const col of [...new Set(groups.map(r=>r[0]))]){const full=groups.filter(r=>r[0]===col),rows=full.slice(0,18).map(r=>({label:r[1]+' (n='+r[2]+')',pre:r[3],post:r[4]})),id='subgroup-'+canvases.size;const e=document.createElement('div');e.id=id;e.className='subgroup-chart';sg.append(e);add(id,id,groupedHorizontal('Mean scores by '+col,'Percentage of maximum score | descriptive only','Matched sample: n = '+a.n+(full.length>18?' | First 18 categories; see table for all':''),rows),'Group differences are descriptive, not separate tests of statistical significance.')}
 if(items.length){const full=items.slice(0,18),rows=full.map(r=>({label:r[0],pre:r[4],post:r[5]}));add('itemChart','question-level-scores',groupedHorizontal('Knowledge by question','Average percentage of available marks','Matched sample: n = '+a.n+(items.length>18?' | First 18 questions; see table for all':''),rows),'Compare the item scores with the original question and scoring key.')}else document.getElementById('itemChart')?.replaceChildren();
}
export async function downloadAllCharts(){const files={};for(const [id,c] of canvases)files['EvidenceLab-'+id+'.png']=new Uint8Array(await (await asPng(c)).arrayBuffer());if(!Object.keys(files).length)throw Error('Run the analysis first.');download(makeZip(files),'EvidenceLab-charts.zip')}
