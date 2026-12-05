// بسم الله الرحمن الرحيم
// html-video-motoru: HTML sablonunu kare kare "zaman makinesi" gibi oynatip mp4'e cevirir.
//
// Kullanim:
//   node motor.js senaryolar/<ad>.json             -> cikti/<ad>.mp4 + cikti/<ad>-kapak.png
//   node motor.js senaryolar/<ad>.json --kareler   -> yalniz 6 onizleme karesi (video yok, hizli kontrol)
//
// Sozlesme (sablon tarafi): sayfa su globalleri tanimlar
//   window.SENARYO  motor tarafindan verilir (senaryo JSON'u)
//   window.SURE     toplam sure (sn)
//   window.KAPAK    kapak karesinin zamani (sn)
//   window.T(t)     sayfayi t. saniyedeki hale getirir (SENKRON, rastgelelik yok: ayni t = ayni kare)
//
// Senaryo alanlari: sablon (sablonlar/<sablon>.html), ad, genislik, yukseklik, fps,
//   muzik (istege bagli ses dosyasi yolu, senaryo dosyasina gore), muzikSes (0..1), ayrica sablona ozel alanlar.
// Gereksinim: Chrome/Chromium (CHROME_PATH ortam degiskeni ile yol ver) ve Node 18+.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const puppeteer = require('puppeteer-core');

function chromeBul() {
  const adaylar = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const bulunan = adaylar.find((p) => fs.existsSync(p));
  if (!bulunan) throw new Error('Chrome bulunamadi. CHROME_PATH ortam degiskenini ayarla.');
  return bulunan;
}

async function main() {
  const sp = process.argv[2];
  if (!sp) { console.log('kullanim: node motor.js senaryolar/<ad>.json [--kareler]'); process.exit(1); }
  const kareler = process.argv.includes('--kareler');
  const senaryoYolu = path.resolve(sp);
  const S = JSON.parse(fs.readFileSync(senaryoYolu, 'utf8'));
  const ad = String(S.ad || path.basename(sp, '.json')).replace(/[^\w.-]/g, '_');
  const W = S.genislik || 1080, H = S.yukseklik || 1920, FPS = S.fps || 30;
  const cikti = path.resolve(__dirname, 'cikti');
  fs.mkdirSync(cikti, { recursive: true });
  try { os.setPriority(10); } catch (_) {} // dusuk oncelik: makineyi kastirmasin

  const sablon = path.join(__dirname, 'sablonlar', String(S.sablon || '').replace(/[^\w-]/g, '') + '.html');
  if (!fs.existsSync(sablon)) throw new Error('sablon yok: ' + S.sablon);

  const br = await puppeteer.launch({ executablePath: chromeBul(), headless: true, args: ['--hide-scrollbars'] });
  try {
    const s = await br.newPage();
    await s.setViewport({ width: W, height: H });
    s.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
    await s.evaluateOnNewDocument((v) => { window.SENARYO = v; }, S);
    await s.goto('file:///' + sablon.replace(/\\/g, '/'), { waitUntil: 'load' });
    await s.evaluate(() => document.fonts.ready);
    const { sure, kapak } = await s.evaluate(() => ({ sure: window.SURE, kapak: window.KAPAK }));
    if (!(sure > 0)) throw new Error('sablon window.SURE tanimlamiyor');
    console.log('sure', sure, 'kapak', kapak);

    await s.evaluate((t) => window.T(t), kapak);
    await s.screenshot({ path: path.join(cikti, ad + '-kapak.png') });

    if (kareler) {
      const kd = path.join(cikti, '_kareler-' + ad);
      fs.mkdirSync(kd, { recursive: true });
      for (let i = 0; i < 6; i++) {
        await s.evaluate((t) => window.T(t), +(sure * (i + 0.5) / 6).toFixed(2));
        await s.screenshot({ path: path.join(kd, `k${i + 1}.png`) });
      }
      console.log('kareler', kd);
      return;
    }

    const sessiz = path.join(cikti, ad + '-sessiz.mp4');
    const ff = spawn(ffmpeg, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-threads', '2', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', sessiz],
      { stdio: ['pipe', 'ignore', 'inherit'] });
    const kapandi = new Promise((r) => ff.on('close', r));
    const n = Math.round(sure * FPS);
    for (let k = 0; k < n; k++) {
      await s.evaluate((t) => window.T(t), k / FPS);
      const b = await s.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await kapandi;

    const mp4 = path.join(cikti, ad + '.mp4');
    const muzik = S.muzik ? path.resolve(path.dirname(senaryoYolu), S.muzik) : null;
    if (muzik && fs.existsSync(muzik)) {
      const vol = S.muzikSes == null ? 0.7 : S.muzikSes;
      const af = `atrim=0:${sure},asetpts=PTS-STARTPTS,volume=${vol},afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0, sure - 1).toFixed(2)}:d=1`;
      execFileSync(ffmpeg, ['-loglevel', 'error', '-y', '-i', sessiz, '-i', muzik, '-af', af, '-map', '0:v', '-map', '1:a',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(sure), mp4]);
      fs.unlinkSync(sessiz);
    } else {
      if (S.muzik) console.log('uyari: muzik dosyasi bulunamadi, video sessiz uretildi:', S.muzik);
      fs.renameSync(sessiz, mp4);
    }
    console.log('hazir', mp4);
  } finally {
    await br.close();
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
