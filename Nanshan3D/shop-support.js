// Read-only V7 adapter. These examples are illustrative, with no client files or contacts.
const shopSupport=(()=>{
  const services=[
    {name:'装修预算核对',short:'查预算',title:'开业前，哪笔钱能晚点花？',
     intro:'先把押金、设备和施工费拆开，避免把所有启动资金都算成可削减的装修费。',
     sample:'水吧区域有 7 ㎡，报价单却按延米计价。请施工方标出台面长宽，单列开孔、收边和安装费，再比较总价。',
     items:['列出开业预算和要留下的周转金','备好分项报价，标出税费与安装费','分开标记开业必需和可延期项目'],
     output:'分项报价疑问表、待确认费用和可延期项目建议',
     ask:'请帮我把开业必需项和可延期项分开，并标出可能重复收费或漏报的项目。'},
    {name:'空间布局初评',short:'看动线',title:'忙起来，顾客和上菜员在哪相遇？',
     intro:'对照铺面图走一遍进店、取料和送餐路线，先记录拥堵点，再讨论桌位调整。',
     sample:'一家火锅店的取料台紧邻卡座。让一人排队、一人端空托盘经过，记录哪里需要侧身让路，再比较两种摆位。',
     items:['准备带尺寸的平面图及入口照片','标出高峰期候位、取料和上菜路线','记录常见用餐人数及不可移动的设备'],
     output:'动线标注草图、冲突点与现场复尺清单',
     ask:'请帮我标出候位、取料和送餐的交叉点，比较调整桌位前后的通行空间。'},
    {name:'材料与供应商询价',short:'比材料',title:'同样的台面，为什么报价不同？',
     intro:'先统一材质、尺寸和施工范围，再向供应商询价。暂未提供真实商家转介。',
     sample:'一份台面报价只含板材，另一份含加工、运输和安装。补齐这些项目并统一计量单位，才能比较交付总价。',
     items:['列出材料用途、位置和用量','写清材质、厚度、样板与表面处理','确认运输、安装、交期及保修范围'],
     output:'材料规格对照表和可发给供应商的询价问题',
     ask:'请分别列明规格、计量单位、加工、运输和安装费用，并确认交期及售后范围。'}
  ];
  const money=n=>'¥'+Math.round(n).toLocaleString('zh-CN');
  function recommend(p,f){
    if(p.cash<0)return [0,'模拟现金缺口 '+money(-p.cash)+'，先核对开业支出和备用金。'];
    if(p.budget>0&&f.invested>=p.budget*.6)return [0,'开业投入约占预算 '+Math.round(f.invested/p.budget*100)+'%，含设备、押金和加盟首付。'];
    if(p.net<0)return [1,'本局经营亏损 '+money(-p.net)+'。可以从高峰动线开始排查，账本无法证明布局导致亏损。'];
    return [2,'本局剩余现金 '+money(p.cash)+'。下一次采购前，可以先统一报价口径。'];
  }
  let origin,rec,selected,done,price;
  const entry=from=>'<div class="os-entry">'+btn('support:open:'+from,'我真的想开店　→','outline')+'<small>核对预算、动线和材料，带走一份准备清单</small></div>';
  function draw(keep=false){
    const s=services[selected],checks=done[selected],n=checks.filter(Boolean).length;
    const options=(values,active,key)=>values.map((v,k)=>btn('support:'+key+':'+k,v,'','aria-pressed="'+(active===k)+'"')).join('');
    const content='<div class="os"><div class="os-hero"><small>经营模拟　/　下一步建议</small><h2>先做'+services[rec[0]].name+'</h2>'+rec[1]+'</div>'+
      '<div class="os-opts">'+options(services.map(x=>x.short),selected,'pick')+'</div>'+
      '<h3>'+s.title+'</h3><p>'+s.intro+'</p><div class="os-case"><b>餐饮铺位示例</b><br>'+s.sample+'</div>'+
      '<h3>免费准备清单　'+n+' / 3</h3>'+s.items.map((x,k)=>btn('support:tick:'+k,(checks[k]?'✓　':'○　')+x,'os-check','aria-pressed="'+checks[k]+'"')).join('')+
      btn('support:download','下载核对清单','outline')+
      '<div class="os-box"><small>拟提供的专业服务</small><h3>'+s.name+'</h3><p>预期交付 · '+s.output+'</p>'+mainbtn('support:interest','我想进一步咨询')+'</div>'+
      '<small>仅为模拟建议。未开通预约、收费或转介。选择只在本次页面内保留。</small></div>';
    modal('开店支持中心',content,'business:'+origin,keep);
  }
  const prices=['仅免费','¥49','¥99','¥199','¥299 及以上'];
  function interest(){
    const s=services[selected];
    modal('咨询需求单','<div class="os"><div class="os-hero"><small>咨询方向</small><h2>'+s.name+'</h2>'+s.ask+'</div><h3>希望收到</h3>'+s.output+
      '<h3>愿意为这次初评支付多少？</h3><small>选填，仅作个人预算记录。选择会写入下载的需求单，不会发送给团队。</small><div class="os-opts">'+
      prices.map((x,k)=>btn('support:price:'+k,x,'','aria-pressed="'+(price[selected]===k)+'"')).join('')+
      '</div>'+mainbtn('support:brief','下载咨询需求单')+btn('support:return','返回准备清单','outline')+
      '<small>请自行转交给设计师。没有提交预约或产生付款。</small></div>','support:return');
  }
  function documentText(brief){
    const s=services[selected];
    return [s.name+(brief?' · 咨询需求单':' · 准备清单'),...(brief?[s.ask,'希望收到 '+s.output,'初评意向预算 '+(prices[price[selected]]||'未填写')]:[]),
      ...s.items.map((x,k)=>(done[selected][k]?'☑ ':'□ ')+x),'核对示例',s.sample,'仅供沟通，未预约或付费。'].join('\r\n');
  }
  function action(key,arg){
    const k=Number(arg);
    if(key==='open'){
      if(!venture||!focused)return;
      origin=arg==='whatif'?'whatif':'report';
      rec=recommend(venture,finances(venture,focused));selected=rec[0];
      done=services.map(()=>[false,false,false]);price=[];return draw();
    }
    if(!done)return;
    if(key==='pick'&&Number.isInteger(k)&&services[k]){selected=k;return draw(true)}
    if(key==='tick'&&Number.isInteger(k)&&k>=0&&k<3){done[selected][k]=!done[selected][k];return draw(true)}
    if(key==='interest')return interest();
    if(key==='price'&&Number.isInteger(k)&&prices[k]){price[selected]=k;return interest()}
    if(key==='return')return draw();
    if(key==='download'||key==='brief'){
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+documentText(key==='brief')],{type:'text/plain;charset=utf-8'}));
      a.href=url;a.download=services[selected].name+(key==='brief'?'-需求单':'-清单')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
    }
  }
  return {entry,action,recommend,documentText};
})();
