// api/notify.js
// Notifica via Resend quando Adele clicca Sì (o prova a cliccare No)
// nella lettera d'amore.

const ADMIN_EMAIL = 'giulagattu@gmail.com';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method === 'GET') return res.status(200).json({ ok: true, service: 'Lettera Adele notify API' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  const event = body.event === 'no' ? 'no' : 'yes';
  const noClicks = Math.max(0, Math.min(9999, parseInt(body.noClicks, 10) || 0));
  const now = new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' });
  const userAgent = clean(req.headers && req.headers['user-agent']) || '-';
  const pageUrl = clean(body.pageUrl) || '-';

  let subject;
  let lines;

  if (event === 'no') {
    subject = '👀 Adele ha provato a cliccare NO';
    lines = [
      'Adele ha provato a cliccare il pulsante NO. 😁',
      '',
      'Le è apparso il messaggio: "il no non funziona clicca si 😁😁"',
      `Clic su NO finora: ${noClicks}`,
      `Data e ora (Italia): ${now}`,
      `Pagina: ${pageUrl}`,
      `Dispositivo: ${userAgent}`
    ];
  } else {
    subject = '💌 Adele ha detto SÌ!';
    const noInfo = noClicks > 0
      ? `Ha provato a cliccare NO ${noClicks} ${noClicks === 1 ? 'volta' : 'volte'} prima di dire sì. 😁`
      : 'Non ha mai cliccato NO: ha detto sì al primo colpo. ❤';
    lines = [
      'Adele ha cliccato SÌ alla proposta di fidanzamento! 🎉',
      '',
      noInfo,
      `Clic su NO: ${noClicks}`,
      `Data e ora (Italia): ${now}`,
      `Pagina: ${pageUrl}`,
      `Dispositivo: ${userAgent}`
    ];
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'Lettera Adele <onboarding@resend.dev>';

  if (!apiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY non configurata su Vercel' });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: ADMIN_EMAIL,
        subject,
        text: lines.join('\n')
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(500).json({
        error: 'Email non inviata: ' + (data.message || data.error || response.status)
      });
    }

    return res.status(200).json({ ok: true, sentTo: ADMIN_EMAIL });
  } catch (err) {
    return res.status(500).json({ error: 'Errore invio email: ' + err.message });
  }
};

function clean(value) {
  return String(value || '').trim().slice(0, 500);
}
