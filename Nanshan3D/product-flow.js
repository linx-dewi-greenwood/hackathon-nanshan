// 逝者如食 · revenue/cash-flow engine v2. Pure functions can also run in Node.
// All numbers are scenario assumptions. No network, no payments or personal data.
const ProductFlow = (() => {
  const factors = [0.65,0.85,1,1,1,0.75,0.75,0.75,1,1,1,1];
  const fields = [
    ['initialBudget','启动资金（元）',0,1e9,1],
    ['setupCost','首次装修设备等投入（元）',0,1e9,1],
    ['deposit','押金等占用现金（元）',0,1e9,1],
    ['monthlyRent','每月房租（元）',0,1e8,1],
    ['laborCost','每月人工（元）',0,1e8,1],
    ['otherCost','每月其他固定费用（元）',0,1e8,1],
    ['averageOrderValue','平均每单收入（元）',0.01,1e7,0.01],
    ['grossMargin','毛利率（0–1）',0.0001,1,0.0001],
    ['dailyOrders','常态日均订单量',0,1e6,1],
    ['operatingDays','月营业天数',1,31,1]
  ];
  function normalize(plan) {
    if(!plan || typeof plan !== 'object') throw new TypeError('缺少经营参数');
    const p = {};
    for(const [key,label,min,max,step] of fields) {
      const n=plan[key];
      if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||
         (['dailyOrders','operatingDays'].includes(key)&&!Number.isInteger(n)))
        throw new RangeError(label+'超出范围或未填写');
      p[key]=n;
    }
    p.category=String(plan.category||'自定义门店').slice(0,80);
    p.unit=String(plan.unit||'单').slice(0,12);
    p.location=String(plan.location||'未指定铺位').slice(0,120);
    return p;
  }
  function simulate(plan) {
    const p=normalize(plan);
    const fixed=p.monthlyRent+p.laborCost+p.otherCost;
    const contribution=p.averageOrderValue*p.grossMargin;
    const openingCash=p.initialBudget-p.setupCost-p.deposit;
    const quotient=fixed/(p.operatingDays*contribution);
    const monthlyBreakEven=Math.ceil(quotient-Number.EPSILON*Math.max(1,quotient)*4);
    const rows=[{month:0,orders:0,revenue:0,grossProfit:0,fixedCost:0,net:0,balance:openingCash}];
    for(let i=0;i<12;i++){
      const orders=Math.round(p.dailyOrders*factors[i]);
      const revenue=orders*p.operatingDays*p.averageOrderValue;
      const grossProfit=revenue*p.grossMargin;
      const net=grossProfit-fixed;
      rows.push({month:i+1,orders,revenue,grossProfit,fixedCost:fixed,net,balance:rows[i].balance+net});
    }
    return {plan:p,rows,openingCash,fixed,contribution,breakEven:Math.max(0,monthlyBreakEven),
      firstDeficit:rows.find(r=>r.balance<0)?.month??null,endingCash:rows[12].balance};
  }
  function alternative(plan,kind) {
    const p=normalize(plan);
    if(kind==='setup') p.setupCost*=0.8;
    else if(kind==='orders') p.dailyOrders=Math.min(1e6,Math.ceil(p.dailyOrders*1.1));
    else if(kind==='rent') p.monthlyRent*=0.9; // deposit is fixed by existing agreement in this counterfactual
    else if(kind!=='none') throw new RangeError('未知对照方案');
    return p;
  }
  function analyze(plan) {
    const a=simulate(plan), p=a.plan;
    const signals=[];
    if(a.openingCash<0) signals.push({id:'opening',title:'启动资金不足',basis:'开业资金缺口 '+Math.round(-a.openingCash)+' 元',suggestion:'核实装修设备报价及押金'});
    else if(a.firstDeficit!==null) signals.push({id:'cash',title:'周转资金可能不足',basis:'按此假设第 '+a.firstDeficit+' 月首次出现资金缺口',suggestion:'检查现金储备及成本'});
    if(p.dailyOrders<a.breakEven) signals.push({id:'orders',title:'常态订单量低于保本量',basis:'预计 '+p.dailyOrders+'，保本 '+a.breakEven+' '+p.unit+'/日',suggestion:'实地核实客流、转化和价格'});
    if(p.setupCost>p.initialBudget*0.5&&p.setupCost>0) signals.push({id:'setup',title:'一次性投入占比较高',basis:'装修设备等投入超过启动资金的一半（演示规则）',suggestion:'核实报价、分阶段投入'});
    return {simulation:a,signals};
  }
  // Li's BusinessParams uses these six names. Funding and days MUST be supplied.
  function fromBusinessParams(params,extras) {
    return normalize({...params,...extras});
  }
  function fromExisting(){
    const {k,b,a,threshold}=calc();
    return normalize({category:kinds[k],unit:units[k],location:addr(store),
      initialBudget:budgets[b],setupCost:setup[k],deposit:2*store.rent,
      monthlyRent:store.rent,laborCost:wages[a],otherCost:over[k],
      averageOrderValue:sale[k],grossMargin:(sale[k]-cost[k])/sale[k],
      dailyOrders:Math.floor(threshold*0.9),operatingDays:days});
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const amount=n=>(n<0?'−':'')+'¥'+Math.round(Math.abs(n)).toLocaleString('zh-CN');
  const choice=(a,label,active)=>btn(a,label,'option '+(active?'on':''),'aria-pressed="'+active+'"');
  let state=null;
  function openPlan(plan, options={}) {
    const p=normalize(plan);
    state={plan:p,month:0,compare:'none',onBack:typeof options.onBack==='function'?options.onBack:null,
      context:options.context&&typeof options.context==='object'?options.context:null,service:null};
    render();
  }
  function chart(a,b,month){
    const vals=[0,...a.rows.map(r=>r.balance),...(b?b.rows.map(r=>r.balance):[])], lo=Math.min(...vals),hi=Math.max(...vals),span=Math.max(1,hi-lo);
    const x=i=>36+i*25,y=n=>12+(hi-n)/span*126;
    const line=(r,color)=>'<polyline points="'+r.rows.map((v,i)=>x(i)+','+y(v.balance)).join(' ')+'" stroke="'+color+'" stroke-width="2.6" stroke-linejoin="round" fill="none"/>';
    return '<svg viewBox="0 0 350 164" width="100%" role="img" aria-label="12个月现金余额趋势，负值为资金缺口">'+
      '<line x1="36" x2="336" y1="'+y(0)+'" y2="'+y(0)+'" stroke="#999" stroke-dasharray="4 4"/>'+
      '<text x="2" y="'+Math.max(10,y(0)-3)+'" font-size="10" fill="currentColor">0</text>'+
      '<line x1="'+x(month)+'" x2="'+x(month)+'" y1="10" y2="138" stroke="#aaa"/>'+
      line(a,'#437D64')+(b?line(b,'#C87937'):'')+
      '<circle cx="'+x(month)+'" cy="'+y(a.rows[month].balance)+'" r="4" fill="#437D64"/>'+
      (b?'<circle cx="'+x(month)+'" cy="'+y(b.rows[month].balance)+'" r="4" fill="#C87937"/>':'')+
      [0,3,6,9,12].map(i=>'<text x="'+x(i)+'" y="155" font-size="10" text-anchor="middle" fill="currentColor">'+i+'月</text>').join('')+'</svg>'+
      '<small>绿色：原方案'+(b?' · 橙色：调整方案':'')+' · 虚线：现金为零</small>';
  }
  function contextHtml(){
    if(!state.context)return '';
    const c=state.context;
    const notes=Array.isArray(c.notices)?c.notices.slice(0,6):[];
    return '<h3>商圈分析提供的线索</h3><small>'+esc(c.source||'来源尚未注明，请核实')+' · 原始商圈线索，不随经营参数自动更新。</small>'+
      notes.map(n=>notice(esc(n?.title||'待核实线索'),esc([n?.basis,n?.suggestion].filter(Boolean).join(' · ')))).join('');
  }
  function render(){
    if(!state)return;
    const {plan:p,month,compare}=state,{simulation:a,signals}=analyze(p);
    const b=compare==='none'?null:simulate(alternative(p,compare)), r=a.rows[month];
    const summary=a.firstDeficit===null?'12个月内未出现资金缺口':a.firstDeficit===0?'开业前存在资金缺口':'第 '+a.firstDeficit+' 月首次出现资金缺口';
    modal('经营一年 · 情景推演',
      '<small>'+esc(p.location)+' · '+esc(p.category)+' · '+p.operatingDays+' 天/月</small>'+
      '<div class="total">'+(month?'第 '+month+' 月末':'开业时')+'可用现金<b>'+amount(r.balance)+'</b>'+summary+'</div>'+
      chart(a,b,month)+
      '<label>经营月份 <b>'+month+'</b><input aria-label="经营月份" type="range" min="0" max="12" step="1" value="'+month+'" data-pf-month style="width:100%"></label>'+
      row('当月日均订单 / 保本量','<b>'+r.orders+' / '+a.breakEven+' '+esc(p.unit)+'</b>')+
      row('当月营业收入','<b>'+amount(r.revenue)+'</b>')+row('当月净现金流','<b>'+amount(r.net)+'</b>')+
      row('12月末现金','<b>'+amount(a.endingCash)+'</b>')+
      btn('pfEdit','核对或调整经营参数','outline')+
      '<h2>如果当初……</h2><div class="grid">'+['none','setup','orders','rent'].map((k,i)=>choice('pfCompare:'+k,['原方案','筹备投入少20%','日需求增加10%','月租少10%'][i],compare===k)).join('')+'</div>'+
      (b?row('调整后本月现金','<b>'+amount(b.rows[month].balance)+'</b>')+
        row('第12月现金差额','<b>'+amount(b.endingCash-a.endingCash)+'</b>')+
        '<small>仅改变一项假设。租金方案固定原押金，销量方案未计额外获客费用。</small>':'')+
      '<h2>经营风险提示</h2>'+ (signals.length?signals.map(n=>notice(n.title,n.basis+' · '+n.suggestion)).join(''): '<p>未触发当前演示规则，仍需现场核实。</p>')+
      contextHtml()+
      '<p class="muted">规则计算，非实时AI预测。订单量首两月为常态65%、85%，第6–8月75%；其余月份100%。未计未录入的税费、融资、业主工资等费用。负现金表示假设资金缺口，不预测倒闭日期。</p>'+
      mainbtn('pfService','我真的想开一家店')+btn('pfBack','返回上一步','outline'),'pfBack',true);
  }
  function edit(){
    if(!state)return;
    modal('核对经营参数','<p>这里可以修改自己的门店方案；数字均为假设。</p>'+
      '<form id="pf-fields"><label>门店品类<input name="category" maxlength="80" value="'+esc(state.plan.category)+'" required></label>'+
      fields.map(([k,label,min,max,step])=>'<label style="display:block;margin:10px 0">'+label+
      '<input style="display:block;width:100%;padding:8px;box-sizing:border-box" type="number" name="'+k+'" value="'+state.plan[k]+'" min="'+min+'" max="'+max+'" step="'+(k==='grossMargin'||!['dailyOrders','operatingDays'].includes(k)?'any':step)+'" required></label>').join('')+
      '<p id="pf-error" role="alert"></p>'+btn('pfApply','重新计算','primary','type="button"')+'</form>'+btn('pfResume','取消修改','outline'),'pfResume');
  }
  function apply(){
    const f=document.querySelector('#pf-fields');
    if(!f||!f.reportValidity())return;
    const p={...state.plan,category:f.elements.namedItem('category').value};
    for(const [k] of fields){const el=f.elements.namedItem(k);p[k]=el.value.trim()===''?NaN:Number(el.value);}
    try{state.plan=normalize(p);state.compare='none';render();}
    catch(e){document.querySelector('#pf-error').textContent=e.message;}
  }
  const services=[
    ['装修与空间布局咨询','带上铺面平面图、当前预算与装修报价，后续可与建筑设计方向同学沟通并获取待核实问题清单。'],
    ['同行经营经验交流','邀请经同意的经营者分享选址、排班、品类及经营成本经验。'],
    ['施工与供应商资源对接','根据明确需求，后续协助介绍设计、施工或设备供应商；费用及利益关系需另行确认。']
  ];
  function service(index){
    if(!state)return;
    state.service=Number.isInteger(index)&&services[index]?index:null;
    const a=simulate(state.plan);
    modal('真实开店 · 专业支持','<p>免费体验之后，可以了解更深入的服务。以下为待验证服务设想，尚未开通预约、收费或真实转介。</p>'+
      row('当前方案',esc(state.plan.category))+row('每日保本订单','<b>'+a.breakEven+' '+esc(state.plan.unit)+'</b>')+
      '<div class="grid">'+services.map(([t],i)=>choice('pfService:'+i,t,state.service===i)).join('')+'</div>'+
      (state.service===null?'':notice(services[state.service][0],services[state.service][1]))+
      btn('pfResume','返回经营推演','outline'),'pfResume');
  }
  function handle(action,arg){
    switch(action){
      case 'pfStart':openPlan(fromExisting(),{onBack:()=>result()});return true;
      case 'pfResume':render();return true;
      case 'pfBack':if(state?.onBack)state.onBack();else document.querySelector('dialog')?.close();return true;
      case 'pfCompare':if(state&&['none','setup','orders','rent'].includes(arg)){state.compare=arg;render()}return true;
      case 'pfEdit':edit();return true;
      case 'pfApply':apply();return true;
      case 'pfService':service(arg===''?NaN:Number(arg));return true;
      default:return false;
    }
  }
  if(typeof document!=='undefined')document.addEventListener('submit',e=>{
    if(e.target.id==='pf-fields'){e.preventDefault();apply();}
  });
  if(typeof document!=='undefined')document.addEventListener('change',e=>{
    if(state&&e.target.matches?.('[data-pf-month]')){
      const n=Number(e.target.value);
      if(Number.isInteger(n)&&n>=0&&n<=12){state.month=n;render();}
    }
  });
  return {normalize,simulate,alternative,analyze,fromBusinessParams,openPlan,handle};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ProductFlow;
