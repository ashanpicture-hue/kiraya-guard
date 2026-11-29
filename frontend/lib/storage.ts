// Firebase Storage removed — using localStorage only for now.
// Supabase can be added later if required.

export async function uploadFrame(
  storage: any,
  caseId: string,
  file: File
): Promise<string> {
  // Stub: store as data URL in localStorage
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const key = `kg_frame_${caseId}_${file.name}`;
      localStorage.setItem(key, dataUrl);
      resolve(dataUrl);
    };
    reader.readAsDataURL(file);
  });
}
