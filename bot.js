// bot.js
const { Telegraf, Markup } = require('telegraf');

const BOT_TOKEN = process.env.BOT_TOKEN; // تو Render بذار
const bot = new Telegraf(BOT_TOKEN);

// وضعیت‌های گروه (دیتابیس ساده در حافظه)
const groupSettings = new Map();

// چک کردن ادمین بودن
async function isAdmin(ctx, userId) {
  try {
    const chatMember = await ctx.telegram.getChatMember(ctx.chat.id, userId);
    return ['creator', 'administrator'].includes(chatMember.status);
  } catch {
    return false;
  }
}

// پیام خوش‌آمدگویی
bot.on('new_chat_members', async (ctx) => {
  const settings = groupSettings.get(ctx.chat.id) || {};
  if (!settings.welcome) return;

  for (const member of ctx.message.new_chat_members) {
    if (member.id === ctx.botInfo.id) continue;
    await ctx.reply(`👋 به گروه خوش آمدی ${member.first_name}!\n📌 قوانین رو رعایت کن`, {
      reply_to_message_id: ctx.message.message_id
    });
  }
});

// ضدلینک (لینک‌های تلگرام، وبسایت، آیدی عددی)
bot.on('text', async (ctx) => {
  if (ctx.chat.type === 'private') return;
  
  const settings = groupSettings.get(ctx.chat.id) || {};
  if (!settings.antilink) return;

  const isUserAdmin = await isAdmin(ctx, ctx.from.id);
  if (isUserAdmin) return;

  const text = ctx.message.text;
  const linkPattern = /(https?:\/\/[^\s]+|t\.me\/[^\s]+|@[a-zA-Z0-9_]+|\b\d{5,}\b)/gi;
  
  if (linkPattern.test(text)) {
    await ctx.deleteMessage();
    await ctx.reply(`🚫 ${ctx.from.first_name} لینک نفرست! ضدلینک فعاله.`);
  }
});

// چت خودکار (پاسخ به هر پیام ساده)
bot.on('text', async (ctx) => {
  if (ctx.chat.type === 'private') return;
  
  const settings = groupSettings.get(ctx.chat.id) || {};
  if (!settings.chatbot) return;

  const userMsg = ctx.message.text;
  // پاسخ‌های هوشمند ساده
  let reply = "🤖 ربات: پیامت رو دریافت کردم!";
  if (userMsg.includes("سلام")) reply = "سلام عزیزم چطوری؟";
  else if (userMsg.includes("خوبی")) reply = "ممنون، تو خوبی؟";
  else if (userMsg.includes("ربات")) reply = "من ربات لورد حسیبم 😎";
  
  await ctx.reply(reply);
});

// منوی مدیریت (فقط آدمین)
bot.command('panel', async (ctx) => {
  if (!await isAdmin(ctx, ctx.from.id)) return ctx.reply("❌ فقط ادمین!");
  
  const settings = groupSettings.get(ctx.chat.id) || { antilink: false, welcome: false, chatbot: false };
  
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback(`🔗 ضدلینک: ${settings.antilink ? '✅ فعال' : '❌ غیرفعال'}`, 'toggle_antilink')],
    [Markup.button.callback(`👋 خوش‌آمدگویی: ${settings.welcome ? '✅ فعال' : '❌ غیرفعال'}`, 'toggle_welcome')],
    [Markup.button.callback(`💬 چت خودکار: ${settings.chatbot ? '✅ فعال' : '❌ غیرفعال'}`, 'toggle_chatbot')],
    [Markup.button.url("📢 کانال سازنده", "https://t.me/hasib_dark_hm786")]
  ]);
  
  await ctx.reply("🎛 *پنل مدیریت ربات*", { parse_mode: 'Markdown', ...keyboard });
});

// دکمه‌های تنظیمات
bot.action(/toggle_(.+)/, async (ctx) => {
  if (!await isAdmin(ctx, ctx.from.id)) return ctx.answerCbQuery("فقط ادمین!", true);
  
  const key = ctx.match[1];
  let settings = groupSettings.get(ctx.chat.id) || { antilink: false, welcome: false, chatbot: false };
  
  if (key === 'antilink') settings.antilink = !settings.antilink;
  else if (key === 'welcome') settings.welcome = !settings.welcome;
  else if (key === 'chatbot') settings.chatbot = !settings.chatbot;
  
  groupSettings.set(ctx.chat.id, settings);
  await ctx.answerCbQuery(`✅ ${key} تغییر کرد`);
  await ctx.deleteMessage();
  await bot.telegram.sendMessage(ctx.chat.id, `تنظیمات بروز شد. از /panel استفاده کن.`);
});

// استارت تکی
bot.start((ctx) => ctx.reply(`سلام ${ctx.from.first_name}\nربات مدیریت گروه لورد حسیب\nساختار: @hasib_dark_hm786`));

bot.launch();
console.log("ربات روشن شد...");