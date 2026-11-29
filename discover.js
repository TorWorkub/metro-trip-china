const shanghaiSights = "https://english.shanghai.gov.cn/en-144-hourtransfer-stayinShanghai/20240104/3b5c92d3c61a4cdc9aa65e1c970ed9a8.html";
const nanjingMuseums = "https://english.nanjing.gov.cn/IWantto/Travel/PlacestoGo/MuseumsGalleries/";
const nanjingHeritage = "https://english.nanjing.gov.cn/WhatsNew/InFocus/202405/t20240524_4674661.html";
const hangzhouOldTown = "https://www.ehangzhou.gov.cn/2020-04/09/c_242802.htm";

export const featuredPlaces = {
  nanjing: {
    "夫子庙景区": {
      category: "sight", source: nanjingHeritage,
      note: { th: "เดินจากวัดไปริมแม่น้ำฉินไหวและย่านร้านค้ารอบ ๆ ได้", en: "Walk from the temple to the Qinhuai River and the surrounding shopping lanes." },
    },
    "南京博物院": {
      category: "sight", exit: { station: "明故宫", label: "1" }, source: nanjingMuseums,
      note: { th: "พิพิธภัณฑ์ประวัติศาสตร์และศิลปะ มีอาคารจัดแสดงหลายโซน", en: "History and art collections spread across several exhibition buildings." },
    },
  },
  shanghai: {
    "外滩": {
      category: "sight", source: shanghaiSights,
      note: { th: "ทางเดินริมแม่น้ำหวงผู่ มองเห็นตึกฝั่งลู่เจียจุ่ย", en: "The Huangpu riverfront promenade with views across to Lujiazui." },
    },
    "豫园": {
      category: "sight", metro: "豫园", source: shanghaiSights,
      note: { th: "สวนจีนแบบคลาสสิก อยู่ติดกับย่านร้านค้าอวี้หยวน", en: "A classical Chinese garden next to the Yuyuan shopping lanes." },
    },
    "上海迪士尼度假区": {
      category: "sight", source: "https://www.shanghaidisneyresort.com/en/guest-services/pre-arrival-information/",
      note: { th: "ลงสถานีดิสนีย์รีสอร์ต แล้วเดินต่อจากสถานีไปทางเข้าสวนสนุก", en: "Follow the signs from Disney Resort station to the park entrance." },
    },
  },
  hangzhou: {
    "湖滨步行街": {
      category: "sight", source: "https://www.ehangzhou.gov.cn/2018-06/14/c_242880.htm",
      note: { th: "จุดเริ่มเดินเล่นฝั่งตะวันออกของทะเลสาบซีหู ใกล้ร้านอาหารย่านหูปิน", en: "A starting point for the east-shore walk at West Lake, near Hubin dining." },
    },
  },
};

// Coordinates use WGS84. OpenStreetMap supplies the map points. Page links
// identify the visit, hotel, or restaurant branch shown at each point.
export const discovery = {
  nanjing: [
    {
      id: "sun-yat-sen-mausoleum", category: "sight", zh: "中山陵", th: "สุสานซุนยัตเซ็น", en: "Dr. Sun Yat-sen's Mausoleum",
      lat: 32.06143, lon: 118.84843, shuttle: "下马坊", source: "https://zschina.nanjing.gov.cn/fjms/fwzn/jtxx/202303/t20230310_3859257.html",
      aliases: ["Sun Yat Sen Mausoleum", "Sun Yat-sen Mausoleum", "Zhongshanling", "Zhong Shan Ling", "ซุนยัดเซ็น", "ซุนยัตเซ็น", "จงซานหลิง", "孙中山陵"],
      note: { th: "ลง Metro สาย 2 ที่เซี่ยหม่าฝาง แล้วต่อรถรับส่งของเขตจงซานจากฝั่งถนนโป๋อ้ายไปยังสุสาน", en: "Take Line 2 to Xiamafang and transfer to the Zhongshan Scenic Area shuttle on Bo’ai Road." },
    },
    {
      id: "presidential-palace", category: "sight", zh: "南京总统府", th: "ทำเนียบประธานาธิบดีหนานจิง", en: "Nanjing Presidential Palace",
      lat: 32.04478, lon: 118.79112, exit: { station: "大行宫", label: "5" }, source: nanjingMuseums,
      note: { th: "อาคารรัฐบาลสมัยสาธารณรัฐจีนและสวนสวี่หยวน หมุดอยู่ฝั่งถนนฉางเจียง", en: "Republic-era government buildings and Xu Garden, with access from Changjiang Road." },
    },
    {
      id: "xuanwu-lake", category: "sight", zh: "玄武湖公园（玄武门）", th: "ทะเลสาบเสวียนอู่ ประตูเสวียนอู่", en: "Xuanwu Lake Park, Xuanwu Gate",
      lat: 32.07257, lon: 118.78240, exit: { station: "玄武门", label: "3" },
      source: "https://english.nanjing.gov.cn/IWantto/Travel/PlacestoGo/Parks/",
      note: { th: "เริ่มเดินรอบทะเลสาบจากประตูฝั่งตะวันตก ใกล้สถานี Metro สาย 1", en: "Start a lakeside walk at the west gate, near Metro Line 1." },
    },
    {
      id: "laomendong", category: "sight", zh: "老门东历史文化街区", th: "ย่านเมืองเก่าเหล่าเหมินตง", en: "Laomendong Historic District",
      lat: 32.01485, lon: 118.78279, aliases: ["Lao Men Dong", "เหล่าเหมินตง"], source: nanjingHeritage,
      note: { th: "ตรอกอาคารโบราณและร้านขนม หมุดอยู่ที่ซุ้มทางเข้าย่าน", en: "Historic lanes and snack shops. The pin marks the entrance arch." },
    },
    {
      id: "jimingsi", category: "sight", zh: "鸡鸣寺", th: "วัดจีหมิง", en: "Jiming Temple",
      lat: 32.06272, lon: 118.79030, metro: "鸡鸣寺", source: nanjingHeritage,
      note: { th: "วัดเก่าบนเนิน ใกล้กำแพงเมืองและทะเลสาบเสวียนอู่", en: "A hilltop temple near the city wall and Xuanwu Lake." },
    },
    {
      id: "jinling-hotel", category: "stay", zh: "金陵饭店", th: "โรงแรมจินหลิง หนานจิง", en: "Jinling Hotel Nanjing",
      lat: 32.04505, lon: 118.77780, metro: "新街口", source: "https://m.jinlingnanjing.cn/en",
      note: { th: "พักย่านซินเจียโข่ว ใกล้จุดเปลี่ยนสาย 1 และ 2", en: "In Xinjiekou, next to the interchange for Lines 1 and 2." },
    },
    {
      id: "aquacity-holiday-inn", category: "stay", zh: "南京水游城假日酒店", th: "ฮอลิเดย์ อินน์ หนานจิง อควาซิตี้", en: "Holiday Inn Nanjing Aqua City",
      lat: 32.02554, lon: 118.78112, metro: "三山街", source: "https://www.ihg.com/holidayinn/hotels/us/en/nanjing/nkgzr/hoteldetail/directions",
      note: { th: "อยู่ในโครงการอควาซิตี้ ถนนเจี้ยนคัง ใกล้ย่านวัดขงจื๊อ", en: "In the Aqua City complex on Jiankang Road, near the Confucius Temple district." },
    },
    {
      id: "kingsley-sheraton", category: "stay", zh: "南京金丝利喜来登酒店", th: "เชอราตัน หนานจิง คิงส์ลีย์", en: "Sheraton Nanjing Kingsley Hotel & Towers",
      lat: 32.04422, lon: 118.76596, metro: "汉中门", source: "https://www.marriott.com/en-us/hotels/nkgsi-sheraton-nanjing-kingsley-hotel-and-towers/overview/",
      note: { th: "อยู่บนถนนฮั่นจง ฝั่งตะวันตกของย่านซินเจียโข่ว", en: "On Hanzhong Road, west of the Xinjiekou shopping district." },
    },
    {
      id: "liji", category: "food", zh: "李记清真馆（大鼎巷）", th: "หลี่จี้ เกี๊ยวซ่าเนื้อ สาขาต้าติ่งเซี่ยง", en: "Li Ji Qing Zhen Guan (Dading Lane)",
      lat: 32.03129, lon: 118.77457, aliases: ["李记牛肉锅贴", "beef potstickers", "เกี๊ยวเนื้อ"], source: "https://guide.michelin.com/gb/en/jiang-su/nanjing_1029511/restaurant/li-ji-qing-zhen-guan",
      note: { th: "ร้านเกี๊ยวทอดไส้เนื้อและเสี่ยวหลงเปาเนื้อ", en: "Try beef potstickers and beef soup dumplings." },
    },
    {
      id: "fangpo", category: "food", zh: "芳婆糕团店（王府大街店）", th: "ฟางผัว ขนมข้าวเหนียว สาขาหวังฝู่", en: "Fang Po Rice Cakes (Wangfu Avenue)",
      lat: 32.04029, lon: 118.77376, aliases: ["ขนมข้าวเหนียว", "Fangpo", "rice cake"], source: "https://guide.michelin.com/en/article/travel/a-taste-of-nanjing-10-essential-foods-to-try-and-places-to-see",
      note: { th: "ร้านขนมท้องถิ่น ลองขนมข้าวเหนียวกลิ่นดอกหอมหมื่นลี้", en: "A local snack shop known for osmanthus rice cakes." },
    },
    {
      id: "plum-garden", category: "food", zh: "梅苑（金陵饭店）", th: "เหมยหยวน โรงแรมจินหลิง", en: "Plum Garden, Jinling Hotel",
      lat: 32.04505, lon: 118.77780, metro: "新街口", source: "https://guide.michelin.com/sg/en/jiang-su/nanjing_1029511/restaurant/plum-garden",
      note: { th: "อาหารหวยหยางในโรงแรมจินหลิง เหมาะกับมื้อแบบนั่งโต๊ะ", en: "A sit-down Huaiyang restaurant inside the Jinling Hotel." },
    },
    {
      id: "hanyuan-gaoloumen", category: "food", zh: "翰源鲜鱼坊(高楼门店)", th: "ร้านปลาสดฮั่นหยวน สาขาเกาโหลวเหมิน", en: "Han Yuan Xian Yu Fang (Gaoloumen)",
      lat: 32.063512, lon: 118.781354, amapId: "B0FFG7F8G7", area: "玄武区高楼门33-2号",
      aliases: ["翰源鲜鱼坊", "翰源鮮魚坊", "Hanyuan Fresh Fish", "ฮั่นหยวน"],
      source: "https://hk.trip.com/restaurant/china/nanjing/detail/han-yuan-xian-yu-fang-26912298/",
      note: { th: "ร้านหม้อไฟปลาอยู่ที่ถนนเกาโหลวเหมิน เลขที่ 33-2 ตรงข้ามโบสถ์เทียนเฉิง", en: "Fish hot pot at 33-2 Gaoloumen, opposite Tiancheng Church." },
    },
    {
      id: "nanjing-impressions-friendship-plaza", category: "food", zh: "南京大牌档(暂停营业)",
      th: "หนานจิงอิมเพรสชันส์ สาขาเฟรนด์ชิปพลาซ่า", en: "Nanjing Impressions (Friendship Plaza)", status: "temporarilyClosed",
      lat: 32.043678, lon: 118.776509, metro: "新街口", amapId: "B0FFIIOR75",
      area: "秦淮区汉中路27号友谊广场5楼C区",
      aliases: ["南京大牌档", "南京大牌档友谊广场", "南京大牌档(友谊广场店)", "Nanjing Impressions", "Nanjing Dapaidang", "หนานจิงต้าไผ่ตั่ง"],
      source: "https://ditu.amap.com/place/B0FFIIOR75", amapUrl: "https://ditu.amap.com/place/B0FFIIOR75",
      note: { th: "อยู่ชั้น 5 โซน C ของเฟรนด์ชิปพลาซ่า เลขที่ 27 ถนนฮั่นจง", en: "Level 5, Zone C of Friendship Plaza, 27 Hanzhong Road." },
    },
  ],
  shanghai: [
    {
      id: "jingan-temple", category: "sight", zh: "静安寺", th: "วัดจิ้งอัน", en: "Jing’an Temple",
      lat: 31.22541, lon: 121.44073, metro: "静安寺", aliases: ["Jing An Si"], source: shanghaiSights,
      note: { th: "วัดพุทธกลางย่านช้อปปิงถนนหนานจิงตะวันตก", en: "A Buddhist temple in the West Nanjing Road shopping district." },
    },
    {
      id: "oriental-pearl", category: "sight", zh: "东方明珠广播电视塔", th: "หอไข่มุกตะวันออก", en: "Oriental Pearl Tower",
      lat: 31.24149, lon: 121.49682, metro: "陆家嘴", source: "https://english.shanghai.gov.cn/en-ScenicSpots/20231205/19a5f5184eca45728fd57a4d4c8efc61.html",
      note: { th: "หอชมวิวในลู่เจียจุ่ย อยู่อีกฝั่งแม่น้ำจากเดอะบันด์", en: "Lujiazui’s observation tower, across the river from the Bund." },
    },
    {
      id: "xintiandi", category: "sight", zh: "上海新天地", th: "ย่านซินเทียนตี้", en: "Shanghai Xintiandi",
      lat: 31.22194, lon: 121.47050, metro: "一大会址·新天地", aliases: ["Xin Tian Di", "ซินเทียนตี้"], source: shanghaiSights,
      note: { th: "ย่านเดินเล่น ร้านอาหารและคาเฟ่ในอาคารสือคู่เหมิน", en: "Pedestrian lanes with cafés and restaurants in shikumen buildings." },
    },
    {
      id: "museum-east", category: "sight", zh: "上海博物馆东馆", th: "พิพิธภัณฑ์เซี่ยงไฮ้ อาคารตะวันออก", en: "Shanghai Museum East",
      lat: 31.22212, lon: 121.53436, exit: { station: "上海科技馆", label: "8" },
      source: "https://english.shanghai.gov.cn/en-MuseumsGalleries/20241205/756c96bd7dd940378b9ac056f11429e2.html",
      note: { th: "อาคารฝั่งผู่ตง มีโบราณวัตถุ เครื่องสำริด และเซรามิก", en: "The Pudong campus houses ancient artefacts, bronzes, and ceramics." },
    },
    {
      id: "city-centre-marriott", category: "stay", zh: "上海雅居乐万豪侯爵酒店", th: "แมริออท มาร์คีส์ เซี่ยงไฮ้ ซิตี้เซ็นเตอร์", en: "Shanghai Marriott Marquis City Centre",
      lat: 31.23846, lon: 121.46863, metro: "人民广场", source: "https://www.marriott.com/en-us/hotels/shamc-shanghai-marriott-marquis-city-centre/overview/",
      note: { th: "พักใกล้จัตุรัสประชาชนและถนนคนเดินหนานจิง", en: "Near People’s Square and Nanjing Road Pedestrian Street." },
    },
    {
      id: "andaz-xintiandi", category: "stay", zh: "上海新天地安达仕酒店", th: "อันดาซ เซี่ยงไฮ้ ซินเทียนตี้", en: "Andaz Xintiandi Shanghai",
      lat: 31.22408, lon: 121.47096, metro: "一大会址·黄陂南路", source: "https://www.hyatt.com/andaz/en-US/shaaz-andaz-xintiandi-shanghai/faqs",
      note: { th: "พักในย่านซินเทียนตี้ โรงแรมแนะนำสถานีหวงผีใต้ สาย 1", en: "In Xintiandi. The hotel recommends South Huangpi Road on Line 1." },
    },
    {
      id: "westin-bund", category: "stay", zh: "上海威斯汀大饭店", th: "เดอะ เวสทิน บันด์ เซ็นเตอร์ เซี่ยงไฮ้", en: "The Westin Bund Center Shanghai",
      lat: 31.23435, lon: 121.48246, source: "https://www.marriott.com/en-us/hotels/shawi-the-westin-bund-center-shanghai/overview/",
      note: { th: "อยู่บนถนนเหอหนานกลาง ระหว่างเดอะบันด์กับย่านอวี้หยวน", en: "On Middle Henan Road between the Bund and Yuyuan." },
    },
    {
      id: "jiajia-tangbao", category: "food", zh: "佳家汤包（黄河路店）", th: "เจียเจียทังเปา สาขาถนนหวงเหอ", en: "Jia Jia Tang Bao (Huanghe Road)",
      lat: 31.23628, lon: 121.46647, metro: "人民广场", aliases: ["เสี่ยวหลงเปา", "xiaolongbao", "Jiajia"],
      source: "https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260316/00b0c6d1698d406c8d532a6e169e1a1e.html",
      note: { th: "เสี่ยวหลงเปา สาขาเลขที่ 127 ถนนหวงเหอ ใกล้จัตุรัสประชาชน", en: "Soup dumplings at the No. 127 Huanghe Road branch, by People’s Square." },
    },
    {
      id: "da-hu-chun", category: "food", zh: "大壶春（四川中路店）", th: "ต้าหูชุน สาขาถนนซื่อชวนกลาง", en: "Da Hu Chun (Middle Sichuan Road)",
      lat: 31.23670, lon: 121.48477, aliases: ["เซิงเจียนเปา", "shengjianbao", "Dahuchun"],
      source: "https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260430/c012ba9f05414f3184be86244a03e950.html",
      note: { th: "ซาลาเปาทอดก้นกรอบ สาขาเลขที่ 136 ใกล้เดอะบันด์", en: "Pan-fried buns at the No. 136 branch near the Bund." },
    },
    {
      id: "nanxiang-yuyuan", category: "food", zh: "南翔馒头店（豫园店）", th: "หนานเสียงหมั่นโถว สาขาอวี้หยวน", en: "Nanxiang Steamed Bun Restaurant (Yuyuan)",
      lat: 31.22853, lon: 121.48710, metro: "豫园", aliases: ["เสี่ยวหลงเปา", "xiaolongbao", "Nanxiang Mantou"],
      source: "https://english.shanghai.gov.cn/en-TimeHonored-travelinshanghai/20240801/62cdccd8f1ed4354aa91d6294bd1ec96.html",
      note: { th: "ร้านเสี่ยวหลงเปาในย่านอวี้หยวน แวะระหว่างเที่ยวสวนได้", en: "A soup-dumpling stop in the Yuyuan lanes, beside the garden." },
    },
  ],
  hangzhou: [
    {
      id: "qinghefang", category: "sight", zh: "清河坊历史文化街区", th: "ถนนคนเดินเหอฟาง", en: "Hefang Street (Qinghefang)",
      lat: 30.24160, lon: 120.16481, metro: "吴山广场", aliases: ["Hefang Jie", "河坊街", "เหอฟาง"], source: hangzhouOldTown,
      note: { th: "ย่านถนนคนเดินเก่า มีร้านขนม ชา และของฝาก", en: "A historic pedestrian street for snacks, tea, and souvenirs." },
    },
    {
      id: "southern-song-street", category: "sight", zh: "南宋御街", th: "ถนนหลวงราชวงศ์ซ่งใต้", en: "Southern Song Imperial Street",
      lat: 30.24467, lon: 120.16616, metro: "定安路", aliases: ["Nansong Yujie"], source: hangzhouOldTown,
      note: { th: "เดินชมอาคารเก่าบนถนนจงซานกลาง แล้วเดินต่อถึงถนนเหอฟางได้", en: "Explore old buildings along Middle Zhongshan Road and continue on foot to Hefang Street." },
    },
    {
      id: "leifeng", category: "sight", zh: "雷峰塔", th: "เจดีย์เหลยเฟิง", en: "Leifeng Pagoda",
      lat: 30.23388, lon: 120.14501, metro: "吴山广场", source: "https://www.ehangzhou.gov.cn/2018-06/14/c_271619.htm",
      note: { th: "อยู่ริมทะเลสาบฝั่งใต้ ช่วงจาก Metro เดินค่อนข้างไกล เปิด Amap ดูรถเมล์หรือแท็กซี่ต่อได้", en: "On the south shore. It is a longer walk from the metro, so check Amap for a connecting bus or taxi." },
    },
    {
      id: "gongchen-bridge", category: "sight", zh: "拱宸桥", th: "สะพานก่งเฉิน คลองใหญ่", en: "Gongchen Bridge, Grand Canal",
      lat: 30.32052, lon: 120.13444, metro: "拱宸桥东", source: "https://www.ehangzhou.gov.cn/2024-06/26/c_290029.htm",
      note: { th: "สะพานหินข้ามคลองใหญ่ เดินข้ามไปย่านประวัติศาสตร์เฉียวซีได้", en: "Cross this stone bridge over the Grand Canal to the Qiaoxi historic district." },
    },
    {
      id: "grand-hyatt", category: "stay", zh: "杭州君悦酒店", th: "แกรนด์ ไฮแอท หางโจว", en: "Grand Hyatt Hangzhou",
      lat: 30.25705, lon: 120.15687, metro: "龙翔桥", source: "https://www.hyatt.com/grand-hyatt/en-US/hangz-grand-hyatt-hangzhou",
      note: { th: "อยู่ฝั่งตะวันออกของทะเลสาบซีหู เดินถึงทางเดินหูปินได้", en: "On West Lake’s east shore, a short walk from the Hubin promenade." },
    },
    {
      id: "canopy-west-lake", category: "stay", zh: "杭州西湖希尔顿嘉悦里酒店", th: "คาโนปี บาย ฮิลตัน หางโจว เวสต์เลค", en: "Canopy by Hilton Hangzhou West Lake",
      lat: 30.25236, lon: 120.16268, source: "https://www.hilton.com/en/hotels/hghwlpy-canopy-hangzhou-west-lake/",
      note: { th: "อยู่บนถนนกั๋วฮั่ว ระหว่างย่านหูปินกับเมืองเก่า", en: "On Guohuo Road, between the Hubin area and the old town." },
    },
    {
      id: "midtown-shangri-la", category: "stay", zh: "杭州城中香格里拉酒店", th: "มิดทาวน์ แชงกรี-ลา หางโจว", en: "Midtown Shangri-La Hangzhou",
      lat: 30.26224, lon: 120.15723, metro: "凤起路", source: "https://www.shangri-la.com/hangzhou/midtownshangrila/about/map-directions/",
      note: { th: "อยู่ข้างศูนย์การค้าเคอร์รีเซ็นเตอร์ ใกล้สถานีเฟิ่งฉี่ลู่", en: "By Kerry Centre, close to Fengqi Road station." },
    },
    {
      id: "zhiweiguan", category: "food", zh: "知味观（湖滨总店）", th: "จือเว่ยกวน สาขาหูปิน", en: "Zhi Wei Guan (Hubin)",
      lat: 30.25497, lon: 120.15883, metro: "龙翔桥", aliases: ["Zhiweiguan", "ติ่มซำ"], source: "https://www.ehangzhou.gov.cn/2018-08/15/c_271733.htm",
      note: { th: "ร้านเก่าแก่สำหรับชิมติ่มซำและของกินท้องถิ่นใกล้ทะเลสาบ", en: "A longstanding stop for dim sum and local snacks by the lake." },
    },
    {
      id: "kuiyuan-guan", category: "food", zh: "奎元馆（解放路店）", th: "ขุยหยวนก่วน บะหมี่สาขาถนนเจี่ยฟ่าง", en: "Kui Yuan Guan (Jiefang Road)",
      lat: 30.25321, lon: 120.16533, aliases: ["Kuiyuan", "บะหมี่", "noodles"], source: "https://ehangzhou.gov.cn/2021-06/01/c_277278.htm",
      note: { th: "ร้านบะหมี่หางโจว ลองบะหมี่กุ้งกับปลาไหล", en: "A Hangzhou noodle house known for noodles with shrimp and eel." },
    },
    {
      id: "lou-wai-lou", category: "food", zh: "楼外楼（孤山路店）", th: "โหลวไว่โหลว สาขาถนนกูซาน", en: "Lou Wai Lou (Gushan Road)",
      lat: 30.25265, lon: 120.13607, aliases: ["Louwailou", "ปลาทะเลสาบซีหู"], source: "https://www.ehangzhou.gov.cn/2022-03/01/c_279707.htm",
      note: { th: "ร้านอาหารหางโจวบนเกาะกูซาน ช่วงต่อจาก Metro เดินค่อนข้างไกล เปิด Amap ดูรถต่อได้", en: "Hangzhou cuisine on Gushan Island. The walk from the metro is longer, so check onward options in Amap." },
    },
  ],
};

export const cityMetroNames = {
  nanjing: {
    "下马坊": { th: "เซี่ยหม่าฝาง", en: "Xiamafang" },
    "大行宫": { th: "ต้าสิงกง", en: "Daxinggong" },
    "鸡鸣寺": { th: "จีหมิงซื่อ", en: "Jimingsi" },
    "玄武门": { th: "เสวียนอู่เหมิน", en: "Xuanwumen" },
    "明故宫": { th: "หมิงกู้กง", en: "Minggugong" },
    "武定门": { th: "อู่ติ้งเหมิน", en: "Wudingmen" },
    "汉中门": { th: "ฮั่นจงเหมิน", en: "Hanzhongmen" },
    "三山街": { th: "ซานซานเจีย", en: "Sanshanjie" },
    "夫子庙": { th: "ฟูจื่อเมี่ยว", en: "Fuzimiao" },
    "张府园": { th: "จางฝู่หยวน", en: "Zhangfuyuan" },
  },
  shanghai: {
    "静安寺": { th: "วัดจิ้งอัน", en: "Jing’an Temple" },
    "南京东路": { th: "ถนนหนานจิงตะวันออก", en: "East Nanjing Road" },
    "豫园": { th: "อวี้หยวน", en: "Yuyuan Garden" },
    "上海科技馆": { th: "พิพิธภัณฑ์วิทยาศาสตร์เซี่ยงไฮ้", en: "Shanghai Science and Technology Museum" },
    "一大会址·新天地": { th: "ซินเทียนตี้", en: "Xintiandi" },
    "一大会址·黄陂南路": { th: "ถนนหวงผีใต้", en: "South Huangpi Road" },
  },
  hangzhou: {
    "吴山广场": { th: "จัตุรัสอู่ซาน", en: "Wushan Square" },
    "定安路": { th: "ถนนติ้งอัน", en: "Ding’an Road" },
    "凤起路": { th: "ถนนเฟิ่งฉี่", en: "Fengqi Road" },
    "拱宸桥东": { th: "ก่งเฉินเฉียวตะวันออก", en: "East Gongchen Bridge" },
    "黄龙体育中心": { th: "ศูนย์กีฬาหวงหลง", en: "Huanglong Sports Center" },
  },
};
