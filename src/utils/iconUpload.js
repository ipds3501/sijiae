const MAX_FILE_BYTES = 5 * 1024 * 1024;

function loadImageElement(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal memproses file gambar.'));
    reader.readAsDataURL(blob);
  });
}

async function resizeImageToBlob(file, maxSize) {
  if (file.type === 'image/svg+xml') {
    return { blob: file, ext: 'svg', contentType: 'image/svg+xml' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const width = img.naturalWidth || maxSize;
    const height = img.naturalHeight || maxSize;
    const scale = Math.min(1, maxSize / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, ext: 'png', contentType: file.type || 'image/png' };
    }
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webpBlob = await canvasToBlob(canvas, 'image/webp', 0.86);
    if (webpBlob && webpBlob.type === 'image/webp') {
      return { blob: webpBlob, ext: 'webp', contentType: 'image/webp' };
    }

    const pngBlob = await canvasToBlob(canvas, 'image/png', 0.92);
    if (pngBlob) {
      return { blob: pngBlob, ext: 'png', contentType: 'image/png' };
    }

    return { blob: file, ext: 'png', contentType: file.type || 'image/png' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadAppIcon(file, supabaseClient) {
  if (!file) {
    throw new Error('Tidak ada file yang dipilih.');
  }
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (PNG, JPG, WebP, atau SVG).');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran file maksimal 5 MB.');
  }

  if (supabaseClient) {
    try {
      const { blob, ext, contentType } = await resizeImageToBlob(file, 256);
      const filePath = `icons/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadErr } = await supabaseClient.storage
        .from('app-icons')
        .upload(filePath, blob, { contentType, upsert: true });

      if (!uploadErr) {
        const { data } = supabaseClient.storage.from('app-icons').getPublicUrl(filePath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, mode: 'storage' };
        }
      }
    } catch {
      // Fallback ke inline Data URL terkompresi jika Storage belum tersedia
    }
  }

  if (file.type === 'image/svg+xml' && file.size <= 64 * 1024) {
    const dataUrl = await blobToDataUrl(file);
    return { url: dataUrl, mode: 'inline' };
  }

  const { blob } = await resizeImageToBlob(file, 128);
  const dataUrl = await blobToDataUrl(blob);
  return { url: dataUrl, mode: 'inline' };
}
