// Translations are presentation only. Route IDs, filter values and saved records use their original keys.
const StoreLanguage = (() => {
  const key = 'digo-store-language-v1';
  const supported = ['en', 'zh-CN'];
  let current;
  function detect() {
    try {
      const saved = localStorage.getItem(key);
      if (supported.includes(saved)) return saved;
    } catch {}
    for (const value of typeof navigator === 'undefined' ? [] : navigator.languages || [navigator.language]) {
      if (/^zh(?:-|$)/i.test(value)) return 'zh-CN';
      if (/^en(?:-|$)/i.test(value)) return 'en';
    }
    return 'en';
  }
  const get = () => current || (current = detect());
  function publish(locale) {
    current = locale;
    document.documentElement.lang = locale;
    window.dispatchEvent(new Event('digo-language'));
  }
  function set(locale) {
    if (!supported.includes(locale)) return;
    try { localStorage.setItem(key, locale); } catch {}
    publish(locale);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', e => { if (e.key === key || e.key === null) publish(detect()); });
  }
  const messages = {
    'Spend an hour with art':'留一小时看展','Explore a museum':'逛一座博物馆','Take a walk in the park':'到公园散步','Walk along the water':'沿着水岸走走','Wander through a market':'去集市逛逛','Explore a local landmark':'探访当地地标','Explore the town on foot':'步行逛街区',
    'Use my location':'用我的位置','Checking nearby routes…':'正在查找附近路线…','Transit times unavailable':'公交往返时间待确认','Starting area unavailable':'暂未获得出发位置','No confirmed trip fits this time':'暂未找到时间合适的往返路线','Nearby routes unavailable':'附近路线暂时无法核实','Scene idea':'场景灵感','Illustrative photo':'场景示意图','From ':'出发地：',' area':'附近','Current location':'当前位置','Approximate starting area':'估算位置','Ride by car':'乘车','Location unavailable. Using the approximate starting area.':'暂未获取设备位置，将继续使用可用的区域信息。','Route unavailable':'路线待确认',

    'Time':'时间','Place':'地点','Activity':'活动','With':'同行','Budget':'预算','Ride':'出行','Reserve':'预订',
    'Discover':'发现','Wardrobe':'衣橱','Days':'日程','Search':'搜索','Account':'账户','Closet':'我的衣物',
    'Weather':'天气','Now':'现在','Clear skies':'晴','Cloud':'多云','Fog':'雾','Rain':'雨','Snow':'雪','Storm':'雷雨',
    'Clear':'清除','Work':'工作','Date':'约会','Fun':'玩乐','Rest':'休息','Solo':'独自','Friends':'朋友','Partner':'伴侣','Family':'家人','Day':'全天',
    'Walk':'步行','Transit':'公共交通','Drive':'自驾','Table':'餐位','Tickets':'门票','Entry':'入场',
    'Body':'身形','Height':'身高','Shoulder':'肩宽','Chest':'胸围','Waist':'腰围','Hip':'臀围','Leg':'内腿长',
    'Size':'尺码','Buy':'购买','Top':'上衣','Bottom':'下装','Dress':'连衣裙','Tops':'上衣','Bottoms':'下装','Garment':'衣物类型',
    'Body measurements':'身形尺寸','Body form':'身形人台','Your face':'我的头像','Fitting room':'试穿间',
    'Buy, hold for one piece':'购买整套，长按可购买单件','Return to wardrobe':'返回试穿间','Register':'登记衣物','Register your own garment':'登记自己的衣物',
    'Set body measurements':'设置身形尺寸','Describe yourself':'描述你的身形','Dictate measurements':'语音输入身形尺寸','Apply description':'应用描述',
    'Photo unavailable':'暂无图片','Photo':'照片','Name':'名称','Piece':'单品','Add':'添加','Save':'保存','Apply':'应用','Remove':'移除','Add to wardrobe':'加入试穿间',
    'Directions ↗':'查看路线 ↗','Open ride ↗':'打开叫车应用 ↗','Open booking ↗':'前往预订 ↗','Booking details':'预订信息','Venue':'场所','Venue booking URL':'场所预订网址','Guests':'人数',
    'Maximum · USD':'金额上限 · 美元','Use cm':'使用厘米','Use inches':'使用英寸','Undated':'未定日期',
    'Checking routes…':'正在核对路线…','No verified places.':'暂无已核实可达的地点','Estimated one-way walk':'预计单程步行时间','Estimated one-way drive':'预计单程车程',
    'Weather unavailable':'暂无天气数据','No matches.':'没有找到匹配的结果','No pieces selected.':'还没有选衣物','No scenes fit these conditions.':'当前条件下没有合适的场景。',
    'Reference piece':'参考款','Piece details':'单品详情','Close details':'收起详情','Main navigation':'主导航','Conditions':'筛选条件','DIGO home':'DIGO 首页',
    'Scene pieces':'场景中的单品','Search scenes and pieces':'搜索场景和单品','Your days':'我的日程','NewDay':'新建日程','Add a day':'添加日程',
    'Press and hold':'长按','Looking for a certain scene?':'想找某个场景？','Press and hold on the circle':'长按圆圈','Slide along an arrow to a category':'沿箭头滑向一个类别','Browsing history cleared. Your saved pieces remain.':'浏览记录已清除，收藏的单品已保留。','Hold to choose a scene':'长按选场景','Open scene map':'打开场景地图','Scene map':'场景地图','Close the scene map':'关闭场景地图','Previous scene':'上一个场景','Next scene':'下一个场景',
    'All categories':'全部类别','All scenes':'全部场景','Back to everything':'返回全部场景','This scene':'当前场景','You are here':'当前位置',
    'Choose a category':'选择一个类别','Choose a scene':'选择一个场景','Keep holding · slide to a category':'继续按住，滑向一个类别','Let go on a scene':'滑到场景上松手',
    'Work & professional life':'职场与工作','Everyday life & leisure':'日常与休闲','Social & special occasions':'社交与特别时刻','Sport & wellness':'运动与健康','Travel & holidays':'旅行与度假',
    'The client meeting':'会见客户','The morning commute':'清晨通勤','Inside the atelier':'工作室里','A slow Sunday morning':'悠闲的周日清晨','Around the block':'街区散步',
    'An afternoon at the gallery':'画廊里的午后','An hour at home':'在家的一小时','Time to play':'亲子时光','A quiet afternoon':'安静的午后','A café date':'咖啡馆约会',
    'The garden ceremony':'花园婚礼','After the lights go down':'夜幕下的现场演出','Dinner with friends':'与朋友共进晚餐','Setting the table':'布置餐桌',
    'The coastal trail':'海岸徒步','A day on the slopes':'雪场一日','The city ride':'城市骑行','Morning in the studio':'晨间拉伸','A sunrise hike':'日出徒步',
    'On the alpine ridge':'高山山脊','The high traverse':'高山穿越','The snowy ascent':'雪中登高','Through the old town':'老城漫步','An island afternoon':'海岛午后',
    'An evening on the Amalfi Coast':'阿马尔菲海岸的傍晚','Winter in the city':'冬日城市','Visiting Casa das Canoas':'参观卡诺阿斯住宅','Inside the glass house':'走进玻璃屋','On the sunlit terrace':'阳光下的露台','Into the courtyard':'走进庭院',
    'No new pieces to buy.':'没有待购买的新衣物。','This selection includes a piece that is unavailable to buy.':'所选衣物中有暂时无法购买的单品。',
    'Open the dimmed piece to see why it is unavailable.':'点开变暗的单品，可查看原因。','Choose a size.':'请选择尺码。','Unable to open checkout.':'暂时无法打开结账页。',
    'Use keyboard dictation on this device.':'可以使用设备键盘的听写功能。','Dictation unavailable. You can type here.':'语音输入暂不可用，可以直接打字。','Dictation unavailable.':'语音输入暂不可用。',
    'DeepSeek unavailable. Enter measurements above.':'身形解析暂不可用，可在上方手动填写。','Could not read measurements. Try again.':'未能识别尺寸，请重试。',
    'Measurements updated.':'已更新身形尺寸。','No explicit measurements found.':'未识别到明确的尺寸。','Unable to read measurements.':'未能识别身形尺寸。',
    'Use an HTTPS booking link.':'请填写 HTTPS 预订链接。','Could not open this image.':'无法打开这张图片。','Could not keep this photo on your device.':'无法将头像保存在这台设备上。',
    'Outside the measured size chart':'超出实测尺码范围','Outside tested activities':'不在经测试适用的活动范围内','Hem extends past your inseam in wet weather':'雨雪天气下，裤脚可能拖地',
    'YOUR ACCOUNT':'我的账户','The care continues.':'订单与售后','Orders, thoughtful details, and support for the things you keep.':'查看订单和衣物养护服务。','Orders':'订单','Order history and account sync are not connected yet.':'订单历史和账户同步暂未接通。',
    'Care & accessories':'护养与配件','Open an owned piece in Wardrobe to keep its care information together.':'在衣橱中打开已有单品，即可查看养护资料。','Connection pending':'暂未接通','Open your wardrobe':'打开衣橱',
    'Your device, your choices.':'这台设备上的记录','No account is required to browse, save or prepare a plan. Cross-device sync is not available yet.':'浏览、收藏和安排行程无需账户，记录暂只保存在本机。','Clear browsing history':'清除浏览记录','Skip to content':'跳到正文',
    'Alpine blue':'高山蓝','Arctic silk':'冰灰白','Black':'黑色','Brushed Stainless Steel':'拉丝不锈钢','Burgundy':'酒红色','Buttercream':'奶油黄','Camel':'驼色','Cream':'奶油白','Dark jade':'深玉绿','Elm Green':'榆叶绿','Elm Green / Warm Sand':'榆叶绿／暖沙色','Ice blue':'冰蓝色','Indigo':'靛蓝色','Mirror Polished':'镜面抛光','Mongoose':'灰褐色','Moss':'苔绿色','Natural':'原色','Off-White / Dark Grape':'米白／深葡萄紫','Olive':'橄榄绿','Red paisley':'红色佩斯利花纹','Sage':'鼠尾草绿','Sand':'沙色','Stainless Steel':'不锈钢','Stone grey':'石灰色','Stone red':'石红色','White':'白色','Gray marl':'混灰色','Light beige':'浅米色',
    'Linen blend midi dress':'亚麻混纺中长连衣裙','Textured wool blend cardigan':'肌理羊毛混纺开衫','Wooden chair with backrest':'木质靠背椅','Foldable cordless table lamp':'折叠无线台灯','100% organic cotton':'100% 有机棉','52% linen · 48% viscose':'52% 亚麻 · 48% 粘胶纤维','Marble':'大理石','Brushed stainless steel':'拉丝不锈钢','Hidden':'已隐藏','Booking':'预订信息',
    'Try on':'试穿','Add to fitting room':'加入试穿间','Me':'我的','Brand name':'品牌名','See all from this brand':'看这个品牌全部','Also in these scenes':'也出现在这些场景','In the fitting room':'已在试穿间','Saved':'已收藏','Save scene':'收藏场景',
    'Try this look':'试这一身','Added to the fitting room.':'已放进试穿间。','Saved.':'已收藏。','This look is in the fitting room.':'这一身已放进试穿间。','This scene is outside the current conditions.':'这个场景不在当前条件范围内。',
    'Back to the scene':'回到场景','Brand pieces':'品牌单品','No pieces from this brand yet.':'这个品牌还没有单品。','Dresses':'连衣裙','Home':'家居',
    'Add a top':'添加上衣','Add a bottom':'添加下装','No tops from this scene or brand yet.':'同场景和同品牌里还没有上衣。','No bottoms from this scene or brand yet.':'同场景和同品牌里还没有下装。',
    'My wardrobe':'已买的衣橱','No orders yet.':'还没有订单。','Pieces you buy or register appear here.':'买过的和登记过的衣物会出现在这里。','Care and accessories follow the pieces you own.':'有了已买的衣物，这里会列出对应的护养和配件。','Ordering care and accessories is not connected yet.':'护养与配件的下单暂未接通。',
    'Body and face':'身形和头像','Saved scenes':'收藏的场景','Scenes you save appear here.':'收藏的场景会出现在这里。','Settings':'设置','Language':'语言','Scene':'场景',
    'Care':'护养','Accessories':'配件','Care notes for this piece are not available yet.':'这件的护养资料还没有。','Accessories for this piece are not available yet.':'这件的配件还没有。','Try it on':'去试穿',
    'DIGO — A life that feels like you':'DIGO · 发现你的生活场景'
  };
  function t(value, locale = get()) {
    const text = String(value ?? '');
    return locale === 'zh-CN' && Object.hasOwn(messages,text) ? messages[text] : text;
  }
  const garments = {'Lightweight Hoody':'轻量连帽衫','Polo Shirt':'Polo 衫','Royal Lightness® Dress':'Royal Lightness® 连衣裙','Turtleneck':'高领衫','Cardigan':'针织开衫','Crewneck':'圆领衫','Sweater':'针织衫','Jumpsuit':'连体裤','Dress':'连衣裙','Jacket':'夹克','Anorak':'套头防风衣','Washable Rug':'可水洗地毯','Portable Lamp':'便携灯','Tapestry Blanket':'挂毯毛毯','Side Table':'边几','Bean Bag':'懒人沙发','Candelabra':'烛台','Bowl':'碗'};
  function product(value, locale=get()) {
    if(locale!=='zh-CN') return value;
    if(Object.hasOwn(messages,value))return messages[value];
    for(const [word,translation] of Object.entries(garments)) {
      if(value===word || value.endsWith(' '+word))return value.slice(0,-word.length)+translation;
    }
    return value;
  }
  function choice(group, value) {
    if (get() !== 'zh-CN') return value;
    if (group === 'Time' && /^\d+h$/.test(value)) return value.slice(0,-1)+'小时';
    if (group === 'Ride' && value === 'Ride') return '叫车';
    if (group === 'Place' || group === 'Budget') return value;
    return t(value);
  }
  function reason(str) {
    if (get() !== 'zh-CN') return str;
    const rules = [
      [/^(\d+) min planned visit(?: \+ (\d+) min travel)?$/,(_,visit,travel)=>'预计停留 '+visit+' 分钟'+(travel?'，路程 '+travel+' 分钟':'')],
      [/^(\d+) min estimated travel$/,(_,n)=>'预计路程 '+n+' 分钟'],
      [/^Located in (.+)$/,(_,v)=>'地点在'+v], [/^(.+) scene$/,(_,v)=>t(v)+'场景'],
      [/^Planned for (.+)$/,(_,v)=>'适合'+v.split(' / ').map(s=>t(s)).join('、')+'同行'],
      [/^Visit exceeds \$(.+)$/,(_,n)=>'行程费用超过 '+n+' 美元'], [/^Price exceeds \$(.+)$/,(_,n)=>'价格超过 '+n+' 美元'],
      [/^Arrives (.+)$/,(_,v)=>'预计 '+v+' 到货'], [/^Size (.+) unavailable$/,(_,v)=>'暂无 '+v+' 码']
    ];
    for (const [pattern, format] of rules) if (pattern.test(str)) return str.replace(pattern,format);
    return t(str);
  }
  const selector = () => '<label class="store-lang"><span aria-hidden="true" class="store-lang-code">'+(get()==='en'?'EN':'中文')+'</span><svg aria-hidden="true" viewBox="0 0 12 12"><path d="m3 4.5 3 3 3-3"/></svg><select data-store-language aria-label="选择语言 / Select language"><option lang="zh-CN" value="zh-CN" '+(get()==='zh-CN'?'selected':'')+'>简体中文</option><option lang="en" value="en" '+(get()==='en'?'selected':'')+'>English</option></select></label>';
  return {get,set,t,choice,reason,selector,product};
})();
if (typeof module !== 'undefined') module.exports = StoreLanguage;
