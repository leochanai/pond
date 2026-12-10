/** Simplified Chinese copy for Playground. Keys are the English source text passed to `t()`. */
export const zhCNPlayground = {
  Playground: "乐园",
  Dreamina: "即梦",
  "Made in Playground with {provider} · {model}":
    "在乐园中用 {provider} · {model} 生成",
  "Image not found.": "找不到这张图片。",
  "Couldn't add the image to the Library.": "无法把图片存进资料库。",

  /** Page and composer. */
  "Couldn't Check Providers": "无法检查服务状态",
  "Try again in a moment.": "请稍后重试。",
  "Checking providers": "正在检查服务",
  "Make images with your own providers and add the ones you like to the Library. Connect one to start.":
    "用你自己的服务生成图片，把喜欢的存进资料库。先连接一个服务。",
  "Describe the image you want": "描述你想要的画面",
  Prompt: "提示词",
  "Aspect Ratio": "画面比例",
  "Remove Reference": "移除参考图",
  "Your prompt and reference image are sent to {provider}. It may charge your account.":
    "提示词和参考图会发送给{provider}，可能会产生费用。",
  Results: "生成结果",
  "Nothing Made Yet": "还没有生成过",

  /** Gallery and composer. */
  "{count} images": "{count} 张",
  "{count} images · {running} in progress": "{count} 张 · {running} 张生成中",
  "{running} in progress": "{running} 张生成中",
  "Not in Library": "未存入资料库",
  "Everything Is in the Library": "都已存入资料库",
  "Images you haven't added to the Library show up here.":
    "还没存进资料库的图片会显示在这里。",
  "Describe an image below. Add a reference from the Library or the computer to edit a picture.":
    "在下方描述画面。也可以从资料库或电脑选一张参考图，在它上面修改。",
  "{credit} credits": "{credit} 积分",
  "Editing from a reference": "基于参考图修改",
  "Open Image": "查看大图",

  /** Before and after. */
  "Original Image": "原图",
  "Hover to see the original. Click to compare.": "悬停看原图，点按对比",
  "Compare with Original": "与原图对比",
  "Slide to Compare": "滑动对比",
  "Side by Side": "并排",

  /** Model picker. */
  "Add Key": "添加密钥",
  "How to Install": "安装方法",
  "No {provider} key yet": "还没有 {provider} 密钥",
  "dreamina-canvas isn't installed": "未安装 dreamina-canvas",
  "Signed out of Dreamina": "即梦未登录",

  /** Reference picker. */
  "Add a Reference Image": "添加参考图",
  "Reference Image": "参考图",
  "Search Images": "搜索图片",
  "No Matching Images": "没有匹配的图片",
  "No Images Yet": "还没有图片",
  "Images you save to the Library show up here.":
    "存进资料库的图片会显示在这里。",
  "Untitled Image": "未命名图片",

  /** Results. */
  "Run Again": "再来一次",
  "Making image": "正在生成",
  "{seconds}s": "{seconds} 秒",
  "Add to Library": "存进资料库",
  "In Library": "已在资料库",
  "Use as Reference": "用作参考图",
  "Couldn't Add to Library": "无法存进资料库",
  "Couldn't Use as Reference": "无法用作参考图",

  /** Providers. */
  "Uses the OpenAI key from Settings › Providers.":
    "使用“设置 › 服务商”里的 OpenAI 密钥。",
  "Uses the Gemini key from Settings › Providers.":
    "使用“设置 › 服务商”里的 Gemini 密钥。",
  "Uses the dreamina-canvas command on this computer and your Dreamina credits.":
    "使用这台电脑上的 dreamina-canvas 命令和你的即梦积分。",
  Ready: "可用",
  "No Key": "未设置密钥",
  "Not Installed": "未安装",
  "Signed Out": "未登录",
  "Add Key in Settings": "去设置添加密钥",
  "Get a Key": "获取密钥",
  "Open Dreamina": "打开即梦",
  "Check Again": "重新检查",
  "Sign In to Dreamina": "登录即梦",
  "Confirm this code on the Dreamina page that opened:":
    "在打开的即梦页面上确认这个验证码：",
  "Open Page Again": "重新打开页面",
  "Waiting for sign-in": "正在等待登录",
  "Couldn't start sign-in. Run dreamina-canvas auth login in Terminal instead.":
    "无法开始登录。请改在终端里运行 dreamina-canvas auth login。",

  /** Why a generation failed. */
  "No API Key": "没有 API 密钥",
  "Add a key for this provider in Settings, then try again.":
    "请在设置里为这个服务添加密钥，然后重试。",
  "Key Not Accepted": "密钥无效",
  "The provider rejected the key. Check it in Settings.":
    "服务拒绝了这个密钥。请在设置里检查。",
  "Dreamina Canvas CLI Not Installed": "未安装即梦画布命令行工具",
  "Install the dreamina-canvas command, then try again.":
    "请先安装 dreamina-canvas 命令，然后重试。",
  "Signed Out of Dreamina": "即梦未登录",
  "Sign in to Dreamina, then try again.": "请先登录即梦，然后重试。",
  "Out of Credits": "额度不足",
  "Top up your account with the provider, then try again.":
    "请在服务商处充值，然后重试。",
  "Blocked by Content Review": "未通过内容审核",
  "The provider declined this prompt or image. Change it and try again.":
    "服务拒绝了这条提示词或这张图片。请修改后重试。",
  "Use This Model on the Web First": "请先在即梦网页版使用这个模型",
  "Dreamina asks you to make one image with this model on its website before the CLI can use it.":
    "即梦要求先在网页版用这个模型生成一次，命令行才能使用它。",
  "Too Many Requests": "请求太频繁",
  "The provider is limiting requests. Wait a minute and try again.":
    "服务正在限流。请等一分钟再试。",
  "Couldn't Read the Reference": "无法读取参考图",
  "Pick a PNG, JPEG or WebP image under 20 MB.":
    "请选择 20 MB 以内的 PNG、JPEG 或 WebP 图片。",
  "Took Too Long": "等待超时",
  "The provider didn't finish in time. Try again.":
    "服务没有按时完成。请重试。",
  "Couldn't Make the Image": "无法生成图片",
  "Something went wrong at the provider. Try again.":
    "服务端出了问题。请重试。",

  /** Nano Banana 3 edits. */
  "Transparent Background": "透明背景",
  "Needs a paid Gemini key": "需要付费的 Gemini 密钥",
  "Cut Out Subject": "抠出主体",
  "Cut out {subject}": "抠出{subject}",
  "Split into Layers": "拆成图层",
  "Layers: {elements}": "图层：{elements}",
  "Repaint Area": "圈选重画",
  "Repainted: {change}": "重画：{change}",
  "What to cut out (optional), such as the cat":
    "要抠出什么（可选），如：那只猫",
  "Name the layers (optional), such as sky, person, text":
    "写出图层名（可选），如：天空、人物、文字",
  "What should the painted area become?": "涂过的区域要变成什么？",
  "Brush Size": "笔刷大小",
  "Clear Brush": "清除笔迹",
  Repaint: "重画",
  "Cut Out": "抠图",
  Split: "拆分",
  Background: "背景",
  "Layer {number}": "图层 {number}",
  "{count} layers": "{count} 个图层",
  "Open Layers": "打开图层",
  Spread: "展开",
  Flat: "叠放",
  "Show Layer": "显示图层",
  "Hide Layer": "隐藏图层",
  "Add All to Library": "全部存进资料库",

  /** Image settings. */
  "Image Settings": "生成参数",
  Thinking: "思考",
  "Thinking: {level}": "思考{level}",
  Transparent: "透明",
  Low: "低",
  High: "高",
  Minimal: "最少",
  "Lower quality costs less and finishes sooner.": "画质越低，越便宜、越快。",
  "More thinking follows long or tricky prompts better, but takes longer.":
    "思考越多，越能照顾到长或复杂的提示词，但更慢。",
  "Each image is charged separately.": "每张图单独计费。",
  "Number of Images": "张数",
  "1024 px long edge": "长边 1024 px",
  "1536 px long edge": "长边 1536 px",
  "2048 px long edge": "长边 2048 px",
  "Up to 3840 px, slower": "最长 3840 px，较慢",
  "About $0.03 each": "约 $0.03 / 张",
  "About $0.05 each": "约 $0.05 / 张",
  "About $0.11 each": "约 $0.11 / 张",
  "About $0.34 each, takes minutes": "约 $0.34 / 张，需要几分钟",
  "For every account": "所有账号可用",
  "Dreamina members": "即梦会员可用",
  "Fast and cheap, up to 4K": "快且便宜，最高 4K",
  "Finest detail, up to 4K": "细节最好，最高 4K",
  "Up to 8K, with cutouts, layers and repainting":
    "最高 8K，可抠图、拆图层、圈选重画",
  "Up to 3K, paid with Dreamina credits": "最高 3K，消耗即梦积分",
  "Choose a Reference Image": "选择参考图",
  Choose: "选择",
  "Couldn't Open the Image": "无法打开图片",
  "Choose a PNG, JPEG, WebP or HEIC file under 40 MB.":
    "请选择 40 MB 以内的 PNG、JPEG、WebP 或 HEIC 图片。",
  "From Computer": "从电脑选择",
  "Images you save to the Library show up here. You can also pick one from the computer.":
    "存进资料库的图片会显示在这里，也可以从电脑选择。",
  "Improve the Prompt for {model} with {helper}":
    "用 {helper} 按 {model} 的写法优化提示词",
  "Improve Prompt": "优化提示词",
  "Choose a Text Model First": "先选一个文本模型",
  "Prompts are rewritten by the Assistant's model. Pick one in Settings.":
    "提示词由助手的模型改写，请在设置里选一个。",
  "Couldn't Improve the Prompt": "无法优化提示词",
  "Check the Assistant's model in Settings.": "请在设置里检查助手的模型。",
  "Prompt Improved": "提示词已优化",
  "Rewritten for {model}.": "已按 {model} 的写法改写。",
} satisfies Record<string, string>;
