export interface CompressedImage {
  file: File;
  originalBytes: number;
  uploadedBytes: number;
  width: number;
  height: number;
}

/** Resize and convert customer facing images in the browser before storage upload. */
export async function compressImageForUpload(
  input: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<CompressedImage> {
  if (!input.type.startsWith("image/")) throw new Error("فایل انتخاب‌شده تصویر نیست.");

  const image = await createImageBitmap(input);
  try {
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("مرورگر نتوانست تصویر را آماده کند.");
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("فشرده‌سازی تصویر انجام نشد.")),
        "image/webp",
        quality
      );
    });
    const type = blob.type || "image/png";
    const extension = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : "png";
    const baseName = input.name.replace(/\.[^.]+$/, "") || "image";
    const file = new File([blob], `${baseName}.${extension}`, { type, lastModified: Date.now() });
    return { file, originalBytes: input.size, uploadedBytes: file.size, width, height };
  } finally {
    image.close();
  }
}

export function formatFileSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`
    : `${Math.max(1, Math.round(bytes / 1024))} کیلوبایت`;
}
