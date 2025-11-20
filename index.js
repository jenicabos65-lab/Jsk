const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  AttachmentBuilder,
  SlashCommandBuilder,
  Collection
} = require("discord.js");

const ms = require("ms");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// ----------------------
// Sistem intern entries
// ----------------------
const entries = new Collection();

// ----------------------
// Comanda /giveaway
// ----------------------
client.on("ready", async () => {
  console.log(`Botul este online ca ${client.user.tag}`);

  // Înregistrează comanda
  const data = new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Creează un giveaway exact ca în poza ta!")
    .addStringOption(o =>
      o.setName("titlu").setDescription("Titlul giveaway-ului").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("durata").setDescription("Ex: 1h, 2d, 30m").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("castigatori").setDescription("Număr câștigători").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("descriere").setDescription("Descriere scurtă").setRequired(true)
    );

  await client.application.commands.set([data]);
});

// ----------------------
// Când rulezi /giveaway
// ----------------------
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "giveaway") return;

  const title = interaction.options.getString("titlu");
  const duration = interaction.options.getString("durata");
  const winnersCount = interaction.options.getInteger("castigatori");
  const description = interaction.options.getString("descriere");

  const giveawayChannelId = "1435625990679433258";
  const channel = interaction.guild.channels.cache.get(giveawayChannelId);

  if (!channel)
    return interaction.reply({
      content: "⚠️ Canalul de giveaway nu există!",
      ephemeral: true
    });

  // Resursa imagine
  const imagePath = "/mnt/data/85A769F2-C911-49CD-A20D-107393D30390.png";
  const image = new AttachmentBuilder(imagePath, { name: "giftcard.png" });

  // Buton
  const button = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("join_giveaway")
      .setLabel("Apasă pe butonul de mai jos pentru a te înscrie la giveaway!")
      .setStyle(ButtonStyle.Success)
  );

  const embed = new EmbedBuilder()
    .setColor("#00FF66")
    .setTitle(`🎁 ${title}`)
    .setDescription(
      `**${description}**\n\n` +
      `🏆 **Câștigători:** ${winnersCount}\n` +
      `⏳ **Durată:** ${duration}\n\n` +
      `Entries: **0**\n\n` +
      `Apasă pe butonul de mai jos pentru a te înscrie!`
    )
    .setImage("attachment://giftcard.png");

  const msg = await channel.send({
    embeds: [embed],
    files: [image],
    components: [button]
  });

  entries.set(msg.id, new Set());

  await interaction.reply({
    content: "✅ Giveaway creat cu succes!",
    ephemeral: true
  });

  // Timer pentru terminare
  setTimeout(async () => {
    const participants = [...entries.get(msg.id)];

    if (participants.length === 0) {
      return channel.send("❌ Nimeni nu a participat la giveaway!");
    }

    const winners = [];
    for (let i = 0; i < winnersCount; i++) {
      const winner = participants[Math.floor(Math.random() * participants.length)];
      winners.push(winner);
    }

    const mentions = winners.map(id => `<@${id}>`).join(", ");

    channel.send(`🏆 Felicitări ${mentions}! Ați câștigat **${title}** 🎉`);

    // Trimite DM câștigătorilor
    for (const id of winners) {
      const user = await client.users.fetch(id).catch(() => null);
      if (user)
        user.send(`🎉 Ai câștigat giveaway-ul **${title}**!\nContactează staff-ul.`);
    }

    // DM admin
    const admin = interaction.guild.ownerId;
    const adminUser = await client.users.fetch(admin);
    adminUser.send(`🔔 Câștigătorii giveaway-ului **${title}** sunt: ${mentions}`);

  }, ms(duration));
});

// ----------------------
// Listener pentru buton
// ----------------------
client.on("interactionCreate", async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "join_giveaway") {
    const msgId = interaction.message.id;

    if (!entries.has(msgId)) entries.set(msgId, new Set());

    const set = entries.get(msgId);

    if (set.has(interaction.user.id)) {
      return interaction.reply({
        content: "⚠️ Ești deja înscris!",
        ephemeral: true
      });
    }

    set.add(interaction.user.id);

    // Update embed cu Entries:X
    const embed = interaction.message.embeds[0];
    const updated = EmbedBuilder.from(embed).setDescription(
      embed.description.replace(
        /Entries: \*\d+\*/,
        `Entries: **${set.size}**`
      )
    );

    await interaction.message.edit({ embeds: [updated] });

    interaction.reply({
      content: "🎉 Te-ai înscris la giveaway!",
      ephemeral: true
    });
  }
});

client.login("TOKENUL_TAU_AICI");
