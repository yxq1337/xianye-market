# 鲜野市集 · 微信小程序水果店

参考你给的水果店截图重做的原生微信小程序店铺：暖橙主色、奶油底色、三列鲜果卡片、黑色描边栏目、贴纸标签、中央购物车 tab、门店导航与会员登录。

> 演示店铺：商品、品牌、门店和客服信息均为虚构示例；下单只写入本机 storage，不接真实登录、微信支付或配送。水果图为原创插画，不使用参考截图里的商品照片和品牌素材。

## 打开项目

1. 微信开发者工具 → 导入项目
2. 目录选 `E:\Deepseek harness\xianye-market`
3. 演示可用 `touristappid`；正式开发请换成自己的 AppID
4. 编译后从首页开始逛

项目是原生 WXML / WXSS / JS，无 npm 依赖，无需构建。

## 已实现

### 首页
- 橙色水果市集 Hero：配送到家 / 满 ¥58 免运费 / 去挑水果
- 商户信息、门店插画、自取 / 配送两张描边选择卡、搜索入口
- “每天早上八点，新货到店”横幅
- HOT 爆品三列商品网格、精品水果礼盒、农场直供
- 右下角悬浮客服按钮、中央购物车自定义 tab bar

### 商品与购物
- 全部商品：分类筛选、搜索、三列商品网格
- 商品详情：商户条、配送提示、大图、价格/库存/销量、规格、数量、秒杀横滑、门店地址/电话、导航/拨打、底部加入购物车/立即购买
- 购物车：全选、单选、数量、删除、合计，优惠门槛提示
- 结算：同城配送 / 到店自取、联系人校验、地址记忆、运费计算、订单备注
- 订单：全部 / 待配送 / 已完成、标记完成、再来一篮、订单备注与地址
- 搜索：关键词搜索名称、标签、产地、分类；热门搜索、空结果状态

### 会员与门店
- 会员登录页：快捷登录 / 验证码登录（演示验证码固定 8888）/ 暂不登录 / 协议说明
- 会员中心：会员卡、订单统计、默认地址（默认脱敏，可展开）、菜单、退出登录、清除本机数据
- 门店：客服微信/电话、营业时间、地图导航、到店自取

### 工程
- 自定义导航栏适配状态栏/胶囊；自定义 5 项底部栏（中间购物车、导航到店动作）
- 安全区适配；中央购物车与宝贝结算栏错位避让
- 购物车/订单/地址/会员全部本地保存，损坏数据兜底
- 原创水果插画、图标、门店场景、Logo 均由脚本生成
- 51 个自动化测试通过；核心 `data` + `utils` 行覆盖率约 98%
- 所有 WXML / WXSS 已用微信开发者工具自带 `wcc` / `wcsc` 校验通过

## 目录

```text
xianye-market/
├── app.js / app.json / app.wxss
├── assets/
│   ├── hero.jpg / morning.jpg / store-scene.jpg / logo.png
│   ├── products/            # 24 张原创水果插画
│   └── icons/               # 线性图标
├── components/
│   ├── navbar/
│   ├── product-card/        # grid / rail 两种形态
│   ├── qty-stepper/
│   ├── empty-state/
│   └── service-fab/
├── custom-tab-bar/          # 5 个视觉项，中间购物车
├── data/products.js         # 商品、分类、搜索、秒杀/礼盒/农场
├── data/store.js            # 门店地址、坐标、电话、营业时间
├── pages/                   # home / shop / search / detail / cart / checkout / orders / profile / login
├── utils/                   # 购物袋、结算、校验、订单、存储、门店动作、tabbar 同步
├── tests/                   # Node 内置 test runner
├── tools/generate_assets.py # Pillow 插画/图标生成
└── DESIGN.md                # 视觉方向
```

## 本地测试

需要 Node.js 20+：

```bash
cd "E:/Deepseek harness/xianye-market"
node --test
# 含覆盖率：
node --test --experimental-test-coverage
```

覆盖金额分转元、购物袋、运费门槛、手机号/地址校验、订单快照/状态/损坏数据、商品数据完整性、搜索、WXML 结构/事件绑定、tab bar 顺序、主包体积等。

## 改商品 / 改门店

- 商品都在 `data/products.js`，金额单位是**分**（`1880` = ¥18.80）；价格、单位、规格、库存、销量、标签、描述、保存方式都可改。
- 商品图片放 `assets/products/`，或在 `tools/generate_assets.py` 的 `PRODUCT_ART` 里修改主 emoji / 配色后重新生成。
- 门店地址、经纬度、电话、营业时间、距离在 `data/store.js`。默认 `isDemo: true`，所以「导航到店 / 拨打电话」会显示演示提示，不会真的打开地图或拨号；换成真实门店信息后把 `isDemo` 改为 `false` 才会调用系统 API。
- 文案里的客服微信/电话为虚构内容，上线前替换。

生成插画：

```bash
C:/Python314/python.exe tools/generate_assets.py
```

脚本使用 Windows 彩色 emoji 字体 + 微软雅黑 / Bahnschrift，不依赖外部图片；若要换成实拍商品图，直接替换 `assets/products/*.jpg` 即可。首页 Hero、门店插画、早晨横幅也可以直接替换同名的 `assets/hero.jpg`、`assets/store-scene.jpg`、`assets/morning.jpg`。

## 本地数据

键名在 `utils/storage.js`：

- `xy:v1:cart` 购物车
- `xy:v1:orders` 订单，最多 30 条
- `xy:v1:address` 最近一次配送地址
- `xy:v1:member` 演示会员身份

「会员中心 → 清除本机数据」会一并删除。会员登录、地址和订单都只存在于本机。

## 上线前

1. 换成自己的 AppID。
2. 用后端 / 云开发提供商品、库存、价格与订单；金额以服务端为准。
3. 接入微信登录、手机号授权、地址簿、微信支付与订单状态同步。
4. 将门店坐标/电话/客服替换成真实信息，并补隐私协议、配送范围与售后规则。
5. 真实配送/自提要有门店接单或履约后台。

## 说明

- 参考截图中的品牌、Logo、商品照片与插画未直接复制；本项目使用原创「鲜野市集」品牌与脚本生成插画。
- 设计说明见 [DESIGN.md](./DESIGN.md)。
- 未接入任何硬编码密钥或外部 API。
