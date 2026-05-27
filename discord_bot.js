const { Client, GatewayIntentBits } = require('discord.js');
const https = require('https');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const N8N_WEBHOOK = 'https://filzinger.app.n8n.cloud/webhook/5f03c797-0580-42d9-af7e-c25559dc3fd7';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

client.once('ready', () => {
  console.log(`Bot online: ${client.user.tag}`);
});

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  if (msg.channel.name !== 'goat-der-chatbot') return;

  console.log('Nachricht empfangen:', msg.content);

  try {
    const antwort = await sendToN8n(msg.content);
    console.log('Antwort von n8n:', antwort);

    if (antwort.length > 2000) {
      await msg.reply(antwort.slice(0, 1997) + '...');
    } else {
      await msg.reply(antwort);
    }
  } catch (err) {
    console.error('Fehler:', err.message);
    await msg.reply('Fehler beim Verbinden mit dem Server.');
  }
});

function sendToN8n(text) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ chatInput: text });
    const url = new URL(N8N_WEBHOOK);

    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 30000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('Raw response:', data);
        // n8n schickt plain text zurück
        if (data && data.trim()) {
          resolve(data.trim());
        } else {
          resolve('Keine Antwort erhalten.');
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout nach 30 Sekunden'));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

client.login(DISCORD_TOKEN);
