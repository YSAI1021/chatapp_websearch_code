import { useState, useRef } from 'react';
import './YouTubeChannelDownload.css';

const API = process.env.REACT_APP_API_URL || '';

function getChannelName(url) {
  try {
    const u = new URL(url);
    const path = u.pathname || '';
    const m = path.match(/\/@([^/]+)/) || path.match(/\/channel\/([^/]+)/) || path.match(/\/c\/([^/]+)/);
    return m ? m[1] : 'channel';
  } catch {
    return 'channel';
  }
}

export default function YouTubeChannelDownload() {
  const [channelUrl, setChannelUrl] = useState('https://www.youtube.com/@veritasium');
  const [maxVideos, setMaxVideos] = useState(10);
  const [progress, setProgress] = useState(null);
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  const handleDownload = async () => {
    setError(null);
    setVideos(null);
    setProgress({ current: 0, total: maxVideos, title: '' });
    setLoading(true);
    abortRef.current = new AbortController();

    try {
      const res = await fetch(`${API}/api/youtube/channel-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelUrl: channelUrl.trim(), maxVideos: Math.min(100, Math.max(1, maxVideos)) }),
        signal: abortRef.current.signal,
      });
      if (!res.ok) throw new Error(res.statusText || 'Request failed');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let lastVideos = null;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === 'progress') {
                setProgress({ current: data.current, total: data.total, title: data.title || '' });
              } else if (data.type === 'done') {
                lastVideos = data.videos;
              } else if (data.type === 'error') {
                setError(data.error);
              }
            } catch (_) {
              // ignore parse errors
            }
          }
        }
      }
      if (buffer.startsWith('data: ')) {
        try {
          const data = JSON.parse(buffer.slice(6));
          if (data.type === 'done') lastVideos = data.videos;
          if (data.type === 'error') setError(data.error);
        } catch (_) {}
      }
      setVideos(lastVideos || []);
      setProgress(null);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Download failed');
      setProgress(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadJson = () => {
    if (!videos || !videos.length) return;
    const name = getChannelName(channelUrl);
    const blob = new Blob([JSON.stringify(videos, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}_videos.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="youtube-download">
      <div className="youtube-download-card">
        <h2 className="youtube-download-title">YouTube Channel Download</h2>
        <p className="youtube-download-desc">Fetch video metadata and transcripts from a YouTube channel.</p>

        <div className="youtube-download-form">
          <label>
            <span>Channel URL</span>
            <input
              type="url"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              placeholder="https://www.youtube.com/@channelname"
              disabled={loading}
            />
          </label>
          <label>
            <span>Max Videos</span>
            <input
              type="number"
              min={1}
              max={100}
              value={maxVideos}
              onChange={(e) => setMaxVideos(Number(e.target.value) || 10)}
              disabled={loading}
            />
          </label>
          <button
            type="button"
            className="youtube-download-btn"
            onClick={handleDownload}
            disabled={loading}
          >
            {loading ? 'Downloading…' : 'Download Channel Data'}
          </button>
        </div>

        {error && <p className="youtube-download-error">{error}</p>}

        {progress && (
          <div className="youtube-download-progress-wrap">
            <p className="youtube-download-progress-text">
              Fetching video {progress.current} of {progress.total}… {progress.title ? `"${progress.title}"` : ''}
            </p>
            <div className="youtube-download-progress-bar">
              <div
                className="youtube-download-progress-fill"
                style={{ width: `${(100 * progress.current) / (progress.total || 1)}%` }}
              />
            </div>
          </div>
        )}

        {videos && videos.length > 0 && (
          <div className="youtube-download-result">
            <p className="youtube-download-result-text">
              Fetched {videos.length} video{videos.length !== 1 ? 's' : ''}.
            </p>
            <button type="button" className="youtube-download-json-btn" onClick={handleDownloadJson}>
              Download JSON
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
