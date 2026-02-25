// YouTube / channel JSON tools (used when channel JSON is loaded in chat)

export const YOUTUBE_TOOL_DECLARATIONS = [
  {
    name: 'generateImage',
    description: 'Generate an image from a text prompt, optionally using an anchor/reference image dragged into the chat.',
    parameters: {
      type: 'OBJECT',
      properties: {
        prompt: { type: 'STRING', description: 'Text description of the image to generate' },
        style: { type: 'STRING', description: "Optional style hint (e.g. 'photorealistic', 'cartoon', 'watercolor')" },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'plot_metric_vs_time',
    description: 'Plot any numeric field (views, likes, comments, duration, etc.) vs release date for the loaded channel JSON videos.',
    parameters: {
      type: 'OBJECT',
      properties: {
        metric: {
          type: 'STRING',
          description: "The numeric field to plot on the Y-axis, e.g. 'view_count', 'like_count', 'comment_count', 'duration'",
        },
        title: { type: 'STRING', description: 'Optional chart title' },
      },
      required: ['metric'],
    },
  },
  {
    name: 'play_video',
    description:
      'Display a clickable video card for a YouTube video. Call this when user asks to play, watch, open, or show a video. For "most viewed", sort the loaded JSON by view_count descending and pass the top result. For "first video", use index 0. NEVER use get_top_tweets for this — always use play_video.',
    parameters: {
      type: 'OBJECT',
      properties: {
        video_url: { type: 'STRING', description: 'The YouTube video URL' },
        title: { type: 'STRING', description: 'The video title' },
        thumbnail_url: { type: 'STRING', description: 'Optional thumbnail URL; if omitted, use https://img.youtube.com/vi/VIDEO_ID/hqdefault.jpg with VIDEO_ID extracted from video_url' },
      },
      required: ['video_url', 'title'],
    },
  },
  {
    name: 'compute_stats_json',
    description: 'Compute descriptive statistics (mean, median, std, min, max, count) for any numeric field in the loaded channel JSON.',
    parameters: {
      type: 'OBJECT',
      properties: {
        field: {
          type: 'STRING',
          description: "The numeric field name to analyze, e.g. 'view_count', 'like_count', 'comment_count', 'duration'",
        },
      },
      required: ['field'],
    },
  },
];

function computeStats(data, field) {
  const values = data.map((v) => Number(v[field])).filter((n) => !isNaN(n));
  if (!values.length) return { field, count: 0, mean: null, median: null, std: null, min: null, max: null };
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const median =
    sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  return {
    field,
    count: values.length,
    mean: +mean.toFixed(4),
    median: +median.toFixed(4),
    std: +std.toFixed(4),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

export function executeYouTubeTool(toolName, args, channelJson, anchorImage) {
  switch (toolName) {
    case 'compute_stats_json': {
      if (!Array.isArray(channelJson) || !channelJson.length) {
        return { error: 'No channel JSON loaded. Drag a channel JSON file into the chat first.' };
      }
      const field = args.field || 'view_count';
      return computeStats(channelJson, field);
    }

    case 'plot_metric_vs_time': {
      if (!Array.isArray(channelJson) || !channelJson.length) {
        return { error: 'No channel JSON loaded. Drag a channel JSON file into the chat first.' };
      }
      const metric = args.metric || 'view_count';
      const chartTitle = args.title || `${metric} vs release date`;
      const sorted = [...channelJson]
        .filter((v) => v.release_date)
        .sort((a, b) => new Date(a.release_date) - new Date(b.release_date));
      const data = sorted.map((v) => ({
        date: v.release_date,
        [metric]: v[metric] != null ? Number(v[metric]) : 0,
      }));
      return { _chartType: 'metric_vs_time', data, metric, title: chartTitle };
    }

    case 'play_video': {
      const videoUrl = args.video_url;
      const title = args.title || 'Video';
      let thumbnailUrl = args.thumbnail_url;
      if (!thumbnailUrl && videoUrl) {
        const m = videoUrl.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/);
        if (m) thumbnailUrl = `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg`;
      }
      return { _chartType: 'play_video', video_url: videoUrl, title, thumbnail_url: thumbnailUrl };
    }

    case 'generateImage': {
      return { _chartType: 'generateImage', prompt: args.prompt, style: args.style || null, anchorImage };
    }

    default:
      return { error: `Unknown YouTube tool: ${toolName}` };
  }
}
