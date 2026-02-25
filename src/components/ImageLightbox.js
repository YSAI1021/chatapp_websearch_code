import './ImageLightbox.css';

export default function ImageLightbox({ imageData, mimeType, onClose }) {
  const src = imageData && mimeType ? `data:${mimeType};base64,${imageData}` : null;

  const handleDownload = () => {
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = 'generated-image.png';
    a.click();
  };

  return (
    <div className="image-lightbox-overlay" onClick={onClose}>
      <div className="image-lightbox" onClick={(e) => e.stopPropagation()}>
        {src && <img src={src} alt="Generated" className="image-lightbox-img" />}
        <div className="image-lightbox-actions">
          <button type="button" className="image-lightbox-download" onClick={handleDownload}>
            💾 Download
          </button>
          <button type="button" className="image-lightbox-close" onClick={onClose}>
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
