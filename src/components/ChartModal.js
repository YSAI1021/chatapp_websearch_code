import { useRef } from 'react';
import html2canvas from 'html2canvas';
import './ChartModal.css';

export default function ChartModal({ chartTitle, children, onClose }) {
  const chartRef = useRef(null);

  const handleDownloadPng = async () => {
    if (!chartRef?.current) return;
    try {
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: 'rgba(15, 15, 35, 0.95)',
        scale: 2,
      });
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = (chartTitle || 'chart').replace(/\s+/g, '_') + '.png';
      a.click();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="chart-modal-overlay" onClick={onClose}>
      <div className="chart-modal" onClick={(e) => e.stopPropagation()}>
        <div className="chart-modal-header">
          <h3 className="chart-modal-title">{chartTitle || 'Chart'}</h3>
          <div className="chart-modal-actions">
            <button type="button" className="chart-modal-download" onClick={handleDownloadPng}>
              Download PNG
            </button>
            <button type="button" className="chart-modal-close" onClick={onClose}>
              ×
            </button>
          </div>
        </div>
        <div className="chart-modal-body" ref={chartRef}>
          {children}
        </div>
      </div>
    </div>
  );
}
