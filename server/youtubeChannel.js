const { spawn } = require('child_process');

function extractVideoId(url) {
  const m = url && url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})(?:\?|&|$)/);
  return m ? m[1] : null;
}

function getChannelVideosList(channelUrl, maxVideos) {
  return new Promise((resolve, reject) => {
    const args = [
      '--flat-playlist',
      '-j',
      '--no-warnings',
      '--playlist-end',
      String(maxVideos),
      channelUrl,
    ];
    const proc = spawn('yt-dlp', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    proc.stdout.setEncoding('utf8');
    proc.stderr.setEncoding('utf8');
    proc.stdout.on('data', (chunk) => out.push(chunk));
    proc.stderr.on('data', (chunk) => err.push(chunk));
    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(Buffer.concat(err).toString() || 'yt-dlp failed'));
      }
      const lines = out.join('').split('\n').filter((l) => l.trim());
      const entries = [];
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          const id = obj.id || extractVideoId(obj.url);
          if (id) entries.push({ id, title: obj.title, url: obj.url || `https://www.youtube.com/watch?v=${id}` });
        } catch (_) {}
      }
      resolve(entries.slice(0, maxVideos));
    });
  });
}

function getVideoMetadata(videoUrl) {
  return new Promise((resolve, reject) => {
    const args = ['-j', '--skip-download', '--no-warnings', videoUrl];
    const proc = spawn('yt-dlp', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    proc.stdout.setEncoding('utf8');
    proc.stderr.setEncoding('utf8');
    proc.stdout.on('data', (chunk) => (out += chunk));
    proc.stderr.on('data', (chunk) => (err += chunk));
    proc.on('close', (code) => {
      if (code !== 0) return reject(new Error(err || 'yt-dlp failed'));
      try {
        resolve(JSON.parse(out));
      } catch (e) {
        reject(e);
      }
    });
  });
}

async function fetchTranscript(videoId) {
  try {
    const { YoutubeTranscript } = require('youtube-transcript');
    const list = await YoutubeTranscript.fetchTranscript(videoId);
    if (Array.isArray(list) && list.length) {
      return list.map((o) => (o && o.text) || '').join(' ').trim();
    }
  } catch (_) {}
  return null;
}

async function fetchChannelData(channelUrl, maxVideos, onProgress) {
  const list = await getChannelVideosList(channelUrl, maxVideos);
  const videos = [];
  const total = list.length;
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    if (onProgress) onProgress(i + 1, total, entry.title);
    let meta;
    try {
      meta = await getVideoMetadata(entry.url);
    } catch (e) {
      videos.push({
        title: entry.title || 'Unknown',
        description: null,
        transcript: null,
        duration: null,
        release_date: null,
        view_count: null,
        like_count: null,
        comment_count: null,
        video_url: entry.url,
      });
      continue;
    }
    const videoId = meta.id || entry.id || extractVideoId(entry.url);
    const transcript = await fetchTranscript(videoId);
    videos.push({
      title: meta.title || entry.title || 'Unknown',
      description: meta.description || null,
      transcript,
      duration: meta.duration != null ? meta.duration : null,
      release_date: meta.upload_date
        ? `${meta.upload_date.slice(0, 4)}-${meta.upload_date.slice(4, 6)}-${meta.upload_date.slice(6, 8)}`
        : null,
      view_count: meta.view_count != null ? meta.view_count : null,
      like_count: meta.like_count != null ? meta.like_count : null,
      comment_count: meta.comment_count != null ? meta.comment_count : null,
      video_url: meta.webpage_url || entry.url || `https://www.youtube.com/watch?v=${videoId}`,
    });
  }
  return videos;
}

module.exports = { fetchChannelData };
