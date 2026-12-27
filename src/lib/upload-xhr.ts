type UploadJson = {
  error?: string;
  document?: { id: string };
};

export function uploadWithProgress(
  formData: FormData,
  onProgress: (percent: number) => void,
): Promise<{ ok: boolean; status: number; json: UploadJson }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      let json: UploadJson = {};
      try {
        json = JSON.parse(xhr.responseText) as UploadJson;
      } catch {
        json = { error: "Invalid server response" };
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        json,
      });
    };

    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(formData);
  });
}