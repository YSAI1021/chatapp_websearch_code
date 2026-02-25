import './VideoCard.css';

export default function VideoCard({ video_url, title, thumbnail_url }) {
  const thumb = thumbnail_url || (video_url && video_url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/) ? `https://img.youtube.com/vi/${video_url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/)[1]}/hqdefault.jpg` : null);

  const handleClick = () => {
    if (video_url) window.open(video_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="video-card" onClick={handleClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && handleClick()}>
      {thumb && (
        <div className="video-card-thumb-wrap">
          <img src={thumb} alt="" className="video-card-thumb" />
          <span className="video-card-play" aria-hidden>▶</span>
        </div>
      )}
      <p className="video-card-title">{title || 'Video'}</p>
    </div>
  );
}
