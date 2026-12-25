/* FileSure enhancements: optional metrics, narrative, processing audit, traceability, comparison and exports. */
(() => {
  const $ = s => document.querySelector(s);
  const esc2 = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const inr = n => typeof formatIndianINR === 'function' ? formatIndianINR(n) : `₹${Number(n).toLocaleString('en-IN')}`;
  const toRupees = (value, unit) => { const lakhs=normalizeAmount(value,unit); return lakhs===null?null:lakhs*100000; };
  const hasValue = v => v!==undefined && v!==null && String(v).trim()!=='';
  const money = lakhs => lakhs===null?'Not available':inr(lakhs*100000);
  const card = (label,value,foot='') => `<article class="metric-card"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></article>`;
  function getAccounts(){return (model?.accounts||[]).filter(a=>a.latest);}
  function renderHealth(){const arr=getAccounts(),latest=model.latest;let html='';if(latest){html+=card('LATEST REVENUE',money(latest.revenue),`FY ${esc2(latest.year)}`);html+=card('LATEST PROFIT',money(latest.profit),`FY ${esc2(latest.year)}`);html+=card('NET PROFIT MARGIN',latest.revenue?`${(latest.profit/latest.revenue*100).toFixed(2)}%`:'—','Profit ÷ revenue');}
    const f=arr.map(x=>x.latest); const assets=f.filter(x=>hasValue(x.total_assets)).at(-1); const liabilities=f.filter(x=>hasValue(x.total_liabilities)).at(-1);
    if(assets){const v=toRupees(assets.total_assets,assets.unit);html+=card('TOTAL ASSETS',v===null?'Not comparable':inr(v),`Source: ${esc2(assets.id||'Filing record')}`)}
    if(liabilities){const v=toRupees(liabilities.total_liabilities,liabilities.unit);html+=card('TOTAL LIABILITIES',v===null?'Not comparable':inr(v),`Source: ${esc2(liabilities.id||'Filing record')}`)}
    if(!html)html='<div class="empty-insight">No usable financial figures were found in this JSON file.</div>';
    $('#healthMetrics').innerHTML=html;
  }
  function renderNarrative(){const a=getAccounts(),latest=model.latest,prior=model.comparison;let items=[];
    if(latest){items.push(`The latest comparable accounts are for FY ${latest.year}, reporting revenue of ${money(latest.revenue)} and ${latest.profit<0?'a loss':'profit'} of ${inr(Math.abs(latest.profit)*100000)}.`);}
    if(latest&&prior&&prior.revenue>0){const change=(latest.revenue-prior.revenue)/Math.abs(prior.revenue)*100;items.push(`Revenue ${change>=0?'increased':'decreased'} by ${Math.abs(change).toFixed(1)}% compared with FY ${prior.year}${model.flaggedPrior?` (FY ${model.prior.year} is flagged and skipped)`:''}.`);}
    const loss=a.filter(x=>x.profit!==null&&x.profit<0);if(loss.length)items.push(`Losses are reported in ${loss.map(x=>x.year).join(', ')}. These are retained as reported, not treated as invalid values.`);
    if(model.missing?.length)items.push(`Accounts data is not present for ${model.missing.join(', ')}. These periods are shown as gaps rather than zero.`);
    const revised=a.filter(x=>x.filings.length>1);if(revised.length)items.push(`Multiple accounts filings exist for ${revised.map(x=>x.year).join(', ')}. The selected version is identified in the filing trail; earlier versions remain available.`);
    if(model.anomalies?.length)items.push(`${model.anomalies.length} data-quality observation(s) were identified. Review the data-quality section before relying on the figures.`);
    $('#businessNarrative').innerHTML=items.length?`<ul>${items.map(x=>`<li>${esc2(x)}</li>`).join('')}</ul>`:'<div class="empty-insight">There is not enough financial information in this file to generate a reliable company story.</div>';
  }
  function renderProcessing(){const raw=model.rawCount||0,unique=model.filings.length||0,duplicates=model.duplicateCount||0,accounts=model.accounts.length||0,valid=model.accounts.filter(x=>x.revenue!==null&&x.profit!==null).length,unmapped=model.filings.filter(x=>x.form==='Accounts'&&x._validYear&&(normalizeAmount(x.revenue,x.unit)===null||normalizeAmount(x.profit,x.unit)===null)).length;
    $('#processingMetrics').innerHTML=[card('RAW RECORDS',raw,'Records in uploaded JSON'),card('UNIQUE RECORDS',unique,`${duplicates} exact duplicate(s) excluded`),card('ACCOUNTS YEARS',accounts,'Financial years represented'),card('COMPARABLE ACCOUNTS',valid,'Revenue and profit both parsed'),card('UNIT ISSUES',unmapped,'Accounts with an unreadable unit or amount'),card('OBSERVATIONS',(model.anomalies||[]).length,'Cleaning and anomaly checks')].join('');
  }
  function populateSelect(el,selected){const years=getAccounts().map(x=>x.year);el.innerHTML=years.map(y=>`<option value="${esc2(y)}" ${y===selected?'selected':''}>FY ${esc2(y)}</option>`).join('');el.disabled=!years.length;}
  function renderTrace(){const a=getAccounts(),year=$('#traceYear').value,rec=a.find(x=>x.year===year);if(!rec){$('#traceDetails').innerHTML='<p>No accounts filing is available for this financial year.</p>';return;}const f=rec.latest;const rows=[['Filing reference',f.id||'Not supplied'],['Form',f.form||'Not supplied'],['Filed on',f.filed||'Not supplied'],['Financial year',rec.year],['Original revenue',`${f.revenue??'Not supplied'} ${f.unit||'(unit not supplied)'}`],['Original profit',`${f.profit??'Not supplied'} ${f.unit||'(unit not supplied)'}`],['Revenue used in calculations',rec.revenue===null?'Not calculated':money(rec.revenue)],['Profit used in calculations',rec.profit===null?'Not calculated':money(rec.profit)],['Revision note',f.note||'No revision note supplied']];
    $('#traceDetails').innerHTML=`<div class="trace-grid">${rows.map(([k,v])=>`<div class="trace-row"><span>${esc2(k)}</span><b>${esc2(v)}</b></div>`).join('')}</div><p class="trace-foot">The selected record is shown as supplied. Normalized values are used for calculations; the original values and unit remain unchanged.</p>`;
  }
  function renderCompare(){const a=getAccounts(),one=a.find(x=>x.year===$('#compareYearA').value),two=a.find(x=>x.year===$('#compareYearB').value);if(a.length<2||!one||!two){$('#compareResult').innerHTML='<p>At least two comparable financial years are needed.</p>';return;}if(one.year===two.year){$('#compareResult').innerHTML='<p>Choose two different financial years.</p>';return;}$('#compareResult').innerHTML=`<div class="compare-grid"><div><span>Revenue · FY ${esc2(one.year)}</span><b>${money(one.revenue)}</b></div><div><span>Revenue · FY ${esc2(two.year)}</span><b>${money(two.revenue)}</b></div><div><span>Profit · FY ${esc2(one.year)}</span><b>${money(one.profit)}</b></div><div><span>Profit · FY ${esc2(two.year)}</span><b>${money(two.profit)}</b></div></div><p class="trace-foot">Revenue change: ${changeText(one.revenue,two.revenue)} · Profit change: ${changeText(one.profit,two.profit)}</p>`;}
  function renderAll(){if(!window.model && typeof model==='undefined')return;renderHealth();renderNarrative();renderProcessing();const a=getAccounts();populateSelect($('#traceYear'),a[a.length-1]?.year);populateSelect($('#compareYearA'),model.comparison?.year||a[0]?.year);populateSelect($('#compareYearB'),model.latest?.year||a[a.length-1]?.year);renderTrace();renderCompare();}
  function downloadJSON(){const exportData={company:model.company,generatedAt:new Date().toISOString(),summary:{financialYears:model.accounts.map(a=>({year:a.year,filingId:a.latest?.id,originalRevenue:a.latest?.revenue,originalProfit:a.latest?.profit,originalUnit:a.latest?.unit,revenueINR:a.revenue===null?null:a.revenue*100000,profitINR:a.profit===null?null:a.profit*100000})),missingYears:model.missing,duplicateCount:model.duplicateCount,anomalies:model.anomalies},originalData:rawData};const blob=new Blob([JSON.stringify(exportData,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='filesure-company-analysis.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function makePdf(){
    if(!window.jspdf?.jsPDF) throw new Error('The PDF library could not load. Check your internet connection and try again.');
    const {jsPDF}=window.jspdf, doc=new jsPDF({unit:'mm',format:'a4'});
    const W=210,M=18,CW=W-2*M,BOT=276;
    const INK=[41,35,51],MUTED=[116,107,124],PUR=[142,71,159],PALE=[246,239,248],LINE=[230,222,233],GREEN=[27,138,107],RED=[194,59,80],AMBER=[255,242,220],BROWN=[138,90,10];
    let y=0;
    const plain=v=>String(v??'').replace(/₹/g,'INR ').replace(/[−–—]/g,'-').replace(/→/g,'->').replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
    // Built-in PDF fonts are Latin only, so other scripts are drawn as a picture.
    const latin=t=>!/[^\x20-\x7e\xa0-\xff\n]/.test(t);
    const font=(size,bold,color)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);};
    function text(value,x,top,{size=9.5,bold=false,color=INK,align='left',max}={}){
      const t=plain(value);
      if(latin(t)){font(size,bold,color);doc.text(t,x,top,{align});return;}
      const c=document.createElement('canvas'),g=c.getContext('2d'),face=`${bold?'bold ':''}48px sans-serif`;g.font=face;c.width=Math.ceil(g.measureText(t).width)+8;c.height=68;g.font=face;g.fillStyle=`rgb(${color.join(',')})`;g.fillText(t,4,48);
      let h=size*.5,w=h*c.width/c.height;const limit=max||CW;if(w>limit){h*=limit/w;w=limit;}
      doc.addImage(c.toDataURL('image/png'),'PNG',align==='right'?x-w:align==='center'?x-w/2:x,top-h*48/68,w,h);
    }
    const wrap=(value,size,width,bold=false)=>{const t=plain(value);if(!latin(t)){const g=document.createElement('canvas').getContext('2d');g.font=`${bold?'bold ':''}${size}pt sans-serif`;const fits=v=>g.measureText(v).width*25.4/96<=width;const out=[];let line='';for(const word of t.split(/\s+/)){const next=line?`${line} ${word}`:word;if(fits(next)){line=next;continue;}if(line)out.push(line);line='';for(const ch of word){if(line&&!fits(line+ch)){out.push(line);line='';}line+=ch;}}out.push(line);return out;}font(size,bold,INK);return doc.splitTextToSize(t,width);};
    const width=(t,size,bold)=>{font(size,bold,INK);return doc.getTextWidth(plain(t));};
    const box=(x,top,w,h,color,r=0)=>{doc.setFillColor(...color);if(r)doc.roundedRect(x,top,w,h,r,r,'F');else doc.rect(x,top,w,h,'F');};
    const rule=(top)=>box(M,top,CW,.25,LINE);
    const name=model.company;
    let short=name;while(short.length>4&&width(short,8,true)>110)short=short.slice(0,-2);if(short!==name)short=short.trimEnd()+'...';
    function newPage(){doc.addPage();text(short,M,13,{size:8,bold:true,color:MUTED,max:110});text('Company intelligence report',W-M,13,{size:8,color:MUTED,align:'right'});rule(16);y=26;}
    const need=h=>{if(y+h>BOT){newPage();return true;}return false;};
    const section=(title,keep)=>{y+=4;need(14+keep);box(M,y,1.2,6,PUR);text(title,M+4,y+4.7,{size:13,bold:true});y+=12;};
    // Table with wrapped cells and a header that repeats on every page.
    function table(cols,rows,{size=8.8,lead=4.2,pad=2.4}={}){
      const head=()=>{box(M,y,CW,7,PALE);cols.forEach(c=>text(c.label,c.x,y+4.7,{size:8,bold:true,color:MUTED,align:c.align}));y+=7;};
      need(21);head();
      rows.forEach(row=>{const cells=row.map((v,i)=>wrap(v,size,cols[i].w));const h=pad+Math.max(...cells.map(c=>c.length))*lead;
        if(need(h))head();
        cells.forEach((lines,i)=>lines.forEach((l,n)=>text(l,cols[i].x,y+4.4+n*lead,{size,color:cols[i].signed&&/^-./.test(l)?RED:INK,align:cols[i].align,max:cols[i].w})));
        y+=h;rule(y-.25);});
    }
    const money=lakhs=>lakhs===null?'Not available':inr(lakhs*100000);
    const years=model.allYears.map(yr=>getAccounts().find(a=>a.year===yr)||{year:yr,missing:true,revenue:null,profit:null});
    const latest=model.latest;

    // Cover
    box(0,0,W,4,PUR);
    text('FileSure',M,17,{size:15,bold:true,color:PUR});text('COMPANY INTELLIGENCE REPORT',W-M,17,{size:8,bold:true,color:MUTED,align:'right'});
    const titleLines=wrap(name,20,CW,true);y=31;titleLines.forEach(l=>{text(l,M,y,{size:20,bold:true});y+=8.5;});y-=1.5;
    const period=years.length?`FY ${years[0].year} to ${years.at(-1).year}`:'No financial years';
    text(`Generated ${new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}   |   ${model.filings.length} filing records   |   ${period}`,M,y,{size:9,color:MUTED});
    y+=7;
    const stale=!!(model.latestFiled&&model.latestFiled!==latest),m=netMargin(latest);
    const change=latest&&model.comparison?pct(latest.revenue,model.comparison.revenue):null;
    const cards=[[stale?'COMPARABLE REVENUE':'REVENUE',latest?money(latest.revenue):'-',change===null?'No prior comparison':`${change>=0?'+':''}${change.toFixed(1)}% vs FY ${model.comparison.year}`],
      [stale?'COMPARABLE PROFIT':'PROFIT',latest?money(latest.profit):'-',latest?`FY ${latest.year}`:'No comparable accounts'],
      ['NET PROFIT MARGIN',m===null?'-':`${m.toFixed(2)}%`,'Profit as a share of revenue']];
    const cw=(CW-8)/3;
    cards.forEach(([label,value,foot],i)=>{const x=M+i*(cw+4);box(x,y,cw,25,PALE,2);text(label,x+5,y+7,{size:7.5,bold:true,color:MUTED});let size=16;while(size>8&&width(value,size,true)>cw-10)size-=.5;text(value,x+5,y+16,{size,bold:true,color:PUR});text(foot,x+5,y+21.5,{size:7.5,color:MUTED});});
    y+=27;
    if(stale){y+=3;text(`FY ${model.latestFiled.year} has been filed, but its figures are incomplete.`,M,y,{size:8.5,color:BROWN});y+=2;}
    const acc=getAccounts().map(x=>x.latest);
    const balance=[['total_assets','Total assets'],['total_liabilities','Total liabilities']].map(([key,label])=>{const f=acc.filter(x=>hasValue(x[key])).at(-1);if(!f)return null;const v=normalizeAmount(f[key],f.unit);return `${label} (FY ${f.financial_year}): ${v===null?'Not comparable':money(v)}`;}).filter(Boolean);
    if(balance.length){y+=4;text(balance.join('     '),M,y,{size:9});y+=1;}

    // Story
    section('Business story',20);
    const story=[...document.querySelectorAll('#businessNarrative li')].map(li=>li.textContent);
    if(!story.length)story.push('Not enough information to generate a reliable business summary.');
    story.forEach(item=>{const lines=wrap(item,9.5,CW-6);need(lines.length*5+2);box(M+1,y-1.9,1.3,1.3,PUR,.65);lines.forEach(l=>{text(l,M+6,y);y+=5;});y+=1;});

    // Performance: chart, legend and table
    section('Financial performance',62);
    const nums=years.flatMap(a=>[a.revenue,a.profit]).filter(v=>v!==null);
    if(nums.length){
      need(47);
      const ticks=niceTicks(Math.min(0,...nums),Math.max(0,...nums)||1),lo=ticks[0],hi=ticks.at(-1),top=y,H=33,left=M+22,pw=CW-22,slot=pw/years.length,bw=Math.max(.8,Math.min(5,slot*.38));
      const Y=v=>top+H*(hi-v)/(hi-lo);
      ticks.forEach(v=>{box(left,Y(v),pw,.2,LINE);text(v===0?'0':inr(v*100000),left-3,Y(v)+1,{size:7,color:MUTED,align:'right'});});
      const every=Math.max(1,Math.ceil(13/slot));
      years.forEach((a,i)=>{const cx=left+slot*(i+.5);
        [[a.revenue,-bw-.3,PUR],[a.profit,.3,a.profit<0?RED:GREEN]].forEach(([v,dx,color])=>{if(v===null)return;const h=v===0?0:Math.max(.5,Math.abs(Y(v)-Y(0)));if(h)box(cx+dx,v>0?Y(0)-h:Y(0),bw,h,color);});
        if(a.missing&&slot>=12)text('No data',cx,Y(0)-3,{size:7,color:MUTED,align:'center'});
        if((years.length-1-i)%every===0)text(a.year,cx,top+H+5,{size:7,color:MUTED,align:'center'});});
      y=top+H+10;
      [['Revenue',PUR],['Profit',GREEN],['Loss',RED]].forEach(([label,color],i)=>{const x=left+i*22;box(x,y-2.3,2.5,2.5,color);text(label,x+4,y,{size:7.5,color:MUTED});});
      y+=7;
    }
    if(years.length)table([{label:'Financial year',x:M+3,w:35},{label:'Revenue',x:M+80,w:42,align:'right',signed:true},{label:'Profit / loss',x:M+128,w:42,align:'right',signed:true},{label:'Net margin',x:W-M-3,w:30,align:'right',signed:true}],
      years.map(a=>{const p=netMargin(a);return[a.year,a.missing?'No accounts filed':money(a.revenue),a.missing?'-':money(a.profit),p===null?'-':`${p.toFixed(1)}%`];}));
    else{text('No yearly accounts were found.',M,y);y+=6;}

    // Warnings
    y+=3;section('Data quality and anomalies',24);
    if(!model.anomalies.length){text('No anomalies were detected by the configured checks. This is not independent verification.',M,y);y+=6;}
    model.anomalies.forEach((a,i)=>{
      const title=wrap(a.title,10,CW-32,true),body=wrap(a.desc,9,CW-10);
      need(title.length*4.8+Math.min(body.length,8)*4.6+5);
      text(`${i+1}.`,M,y,{size:10,bold:true,color:PUR});
      const tw=width(a.level,7,true)+5,review=a.level==='REVIEW';box(W-M-tw,y-3.6,tw,5,review?AMBER:PALE,1);text(a.level,W-M-tw/2,y-.2,{size:7,bold:true,color:review?BROWN:PUR,align:'center'});
      title.forEach((l,n)=>{if(n)y+=4.8;text(l,M+7,y,{size:10,bold:true});});y+=5.8;
      body.forEach(l=>{need(4.6);text(l,M+7,y,{size:9,color:MUTED});y+=4.6;});y+=4;});

    // History starts on its own page
    newPage();y=20;
    section('Filing history',24);
    const X=[M+2,M+25,M+54,M+74,M+92];
    table([{label:'Filed on',x:X[0],w:21},{label:'Form',x:X[1],w:27},{label:'Year',x:X[2],w:18},{label:'Ref',x:X[3],w:16},{label:'Details',x:X[4],w:W-M-X[4]-2}],
      model.filings.slice().sort((a,b)=>(b._date?.getTime()||0)-(a._date?.getTime()||0)).map(f=>[dateLabel(f.filed),f.form,f.financial_year||'-',f.id??'-',filingDetail(f).replace(/ · /g,', ')]),
      {size:8.3});
    const note=wrap('Values are converted to a common basis for comparison and shown in Indian units. Missing values are not treated as zero. Flags are prompts to check the source, not findings of fraud or error.',8,CW-10);
    y+=7;const nh=10+note.length*4;need(nh);box(M,y,CW,nh,PALE,2);text('How to read this report',M+5,y+5.5,{size:8.5,bold:true});note.forEach((l,i)=>text(l,M+5,y+10.5+i*4,{size:8,color:MUTED}));

    const pages=doc.getNumberOfPages();
    for(let i=1;i<=pages;i++){doc.setPage(i);rule(283);text('FileSure  |  From user-supplied filings, not independently verified',M,289,{size:7.5,color:MUTED});text(`Page ${i} of ${pages}`,W-M,289,{size:7.5,color:MUTED,align:'right'});}
    return doc;
  }
  async function downloadPdf(){try{const doc=makePdf();const safe=(model.company||'company').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'company';doc.save(`filesure-${safe}-report.pdf`);if(typeof toast==='function')toast('PDF report downloaded.');}catch(err){if(typeof toast==='function')toast(err.message);else alert(err.message);}}
  async function sharePdf(){try{const doc=makePdf();const blob=doc.output('blob');const safe=(model.company||'company').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'company';const file=new File([blob],`filesure-${safe}-report.pdf`,{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:`${model.company} – FileSure report`,text:'Company financial and filing report generated by FileSure.'});}else{doc.save(file.name);toast('File sharing is not supported here. The PDF was downloaded so you can attach it to a message.');}}catch(err){if(err.name!=='AbortError')toast(`Could not share PDF: ${err.message}`);}}
  function bind(){['traceYear'].forEach(id=>$('#'+id).addEventListener('change',renderTrace));['compareYearA','compareYearB'].forEach(id=>$('#'+id).addEventListener('change',renderCompare));$('#downloadPdf').addEventListener('click',downloadPdf);$('#sharePdf').addEventListener('click',sharePdf);$('#exportJson').addEventListener('click',downloadJSON);window.addEventListener('filesure:rendered',renderAll);}
  bind();renderAll();
})();
